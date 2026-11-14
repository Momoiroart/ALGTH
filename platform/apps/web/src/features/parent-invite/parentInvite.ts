// P3 parent path (GPT; PLAN_NOW P3). The rules behind the invite page; the screen itself waits for the kit (door
// choice, sign-in field, password field with show/hide, three-step list, child progress card, "Coming soon" badge).
//
// The school's email (supabase/templates/invite.html, sent by invite-parent) opens
//   /invite?code=<48 hex invite code>&token_hash=<one-time Auth hash>&type=invite
// and the page then: signs the parent in once with that hash (verifyOtp; the web client is PKCE, so GoTrue's own
// #access_token link cannot be used) -> "Set your password" (updateUser on that fresh session) -> links the child with
// the code (accept-parent-invite) -> the child's progress (/family).
// The password comes BEFORE the link: a parent who stops half-way already has a password and can sign in later with
// the code; the other order would leave a linked account nobody can sign in to.
// No child data is read here: /family stays behind RoleGate parent, and its reads go through RLS (guardian_links).

export const FAMILY_HOME = '/family';
export const INVITE_CODE = /^[a-f0-9]{48}$/;
// GoTrue's token hash is hex; any other shape, or an unbounded one, is not ours.
const TOKEN_HASH = /^[A-Za-z0-9_-]{16,256}$/;
const LINK_KEYS = ['code', 'token_hash', 'type'];

export type InviteLink = { code: string | null; tokenHash: string | null };

/** The invite code and, for an invite link only, the one-time sign-in hash, from location.search. */
export function readInviteLink(search: string): InviteLink {
  const params = new URLSearchParams(search);
  const typed = (params.get('code') ?? '').trim().toLowerCase();
  const tokenHash = params.get('token_hash') ?? '';
  return {
    code: INVITE_CODE.test(typed) ? typed : null,
    tokenHash: params.get('type') === 'invite' && TOKEN_HASH.test(tokenHash) ? tokenHash : null,
  };
}

/** location.search without the code and the hash, so a reload, a bookmark or a shared screen does not carry them. */
export function cleanInviteSearch(search: string): string {
  const params = new URLSearchParams(search);
  for (const key of LINK_KEYS) params.delete(key);
  const rest = params.toString();
  return rest ? `?${rest}` : '';
}

export type InviteStepName =
  | 'checking'     // the account is still loading: nothing is shown yet
  | 'welcome'      // signed out, no link: the three lines + sign in (no child data)
  | 'verifying'    // signing in with the email link
  | 'linkExpired'  // the link is old or used, or the sign-in was lost: ask the teacher for a new one
  | 'setPassword'  // "Set your password"
  | 'saving'
  | 'enterCode'    // signed in, no code yet
  | 'linking'
  | 'linkFailed'
  | 'staff'        // staff accounts are never parents (Owner 28 Sep)
  | 'done';        // go to FAMILY_HOME
export type PasswordSaveProblem = 'weak' | 'session' | 'failed';
export type InviteState = { step: InviteStepName; problem: PasswordSaveProblem | null; hasCode: boolean };
export type InviteEvent =
  | { type: 'verified' } | { type: 'verifyFailed' }
  | { type: 'save' } | { type: 'saved' } | { type: 'saveFailed'; problem: PasswordSaveProblem }
  | { type: 'linked' } | { type: 'linkFailed'; staff: boolean };

/** Where the page starts, once per visit. */
export function firstInviteStep(input: { authLoading: boolean; signedIn: boolean; staff: boolean; link: InviteLink }): InviteStepName {
  if (input.authLoading) return 'checking';
  if (input.link.tokenHash) return 'verifying';
  if (!input.signedIn) return 'welcome';
  if (input.staff) return 'staff';
  return input.link.code ? 'linking' : 'enterCode';
}

/** One step forward. An event that does not belong to the current step (a double press, a late reply) changes nothing. */
export function inviteStep(state: InviteState, event: InviteEvent): InviteState {
  const to = (step: InviteStepName, problem: PasswordSaveProblem | null = null): InviteState => ({ ...state, step, problem });
  switch (state.step) {
    case 'verifying':
      if (event.type === 'verified') return to('setPassword');
      if (event.type === 'verifyFailed') return to('linkExpired');
      return state;
    case 'setPassword':
      return event.type === 'save' ? to('saving') : state;
    case 'saving':
      if (event.type === 'saved') return to(state.hasCode ? 'linking' : 'enterCode');
      if (event.type === 'saveFailed') return event.problem === 'session' ? to('linkExpired') : to('setPassword', event.problem);
      return state;
    case 'linking':
      if (event.type === 'linked') return to('done');
      if (event.type === 'linkFailed') return to(event.staff ? 'staff' : 'linkFailed');
      return state;
    default:
      return state;
  }
}

export const MIN_PASSWORD_LENGTH = 10;
export const MAX_PASSWORD_BYTES = 72;
export type NewPasswordProblem = 'length' | 'tooLong' | 'characters' | 'mismatch';
// The server's rule (auth-core password(), GoTrue minimum_password_length 10): checked here first so the parent hears
// it next to the field, before anything is sent.
export function newPasswordProblem(password: string, confirm: string): NewPasswordProblem | null {
  if ([...password].length < MIN_PASSWORD_LENGTH) return 'length';
  if (new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES) return 'tooLong';
  if (/[\u0000-\u001f]/.test(password)) return 'characters';
  return password === confirm ? null : 'mismatch';
}

type AuthError = { code?: string; name?: string; status?: number } | null | undefined;
/** The three calls the page makes, injected so the rules are tested without a network. */
export type InviteAuth = {
  verifyOtp(value: { token_hash: string; type: 'invite' }): Promise<{ error: AuthError | unknown }>;
  updateUser(value: { password: string }): Promise<{ error: AuthError }>;
  acceptCode(code: string): Promise<{ ok: true } | { ok: false; body: unknown }>;
};

export async function verifyInviteLink(auth: InviteAuth, tokenHash: string): Promise<InviteEvent> {
  try { return (await auth.verifyOtp({ token_hash: tokenHash, type: 'invite' })).error ? { type: 'verifyFailed' } : { type: 'verified' }; }
  catch { return { type: 'verifyFailed' }; }
}

const SESSION_CODES = ['session_not_found', 'session_expired', 'reauthentication_needed', 'reauthentication_not_valid', 'bad_jwt', 'no_authorization'];
export async function savePassword(auth: InviteAuth, password: string): Promise<InviteEvent> {
  if (newPasswordProblem(password, password)) return { type: 'saveFailed', problem: 'weak' };
  try {
    const { error } = await auth.updateUser({ password });
    if (!error) return { type: 'saved' };
    // The account already has exactly this password (a second try after a lost reply): nothing left to do.
    if (error.code === 'same_password') return { type: 'saved' };
    if (error.code === 'weak_password' || error.name === 'AuthWeakPasswordError') return { type: 'saveFailed', problem: 'weak' };
    if (SESSION_CODES.includes(error.code ?? '') || error.name === 'AuthSessionMissingError' || error.status === 401 || error.status === 403) return { type: 'saveFailed', problem: 'session' };
    return { type: 'saveFailed', problem: 'failed' };
  } catch { return { type: 'saveFailed', problem: 'failed' }; }
}

export async function linkChild(auth: InviteAuth, code: string): Promise<InviteEvent> {
  try {
    const reply = await auth.acceptCode(code);
    if (reply.ok) return { type: 'linked' };
    const body = reply.body as { error?: unknown } | null;
    return { type: 'linkFailed', staff: typeof body === 'object' && body !== null && body.error === 'staff_account' };
  } catch { return { type: 'linkFailed', staff: false }; }
}
