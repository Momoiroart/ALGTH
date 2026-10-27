import type { OpsCopy } from '../../i18n/ops.en';

/** A sign-in card, returned once by provision-teacher or reset-staff-password; kept in component state only. */
export type StaffCard = { user_id: string; email: string; temporary_password: string };
export function isStaffCard(value: unknown): value is StaffCard {
  const card = value as Partial<StaffCard> | null;
  return !!card && typeof card === 'object' && typeof card.user_id === 'string' && typeof card.email === 'string'
    && typeof card.temporary_password === 'string' && card.temporary_password.length > 0;
}

/** A row of staff_password_pending (C4, migration 20260930050000): an ID and a name, nothing else. */
export type PendingStaff = { user_id: string; display_name: string };
export const pendingRows = (data: unknown): PendingStaff[] => Array.isArray(data)
  ? data.filter((row): row is PendingStaff => !!row && typeof row === 'object' && typeof row.user_id === 'string' && typeof row.display_name === 'string')
  : [];

/** The database's answer for a function that is not installed: C4's migration has not run on this database yet. */
export function isMissingFunction(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return code === 'PGRST202' || code === '42883';
}

/**
 * What the staff panel shows for the pending list (Claude 30 Sep 07:46 REQUEST #4): nothing before C4 is installed,
 * the check while it runs, its Retry after another failure, or the list.
 */
export function pendingView(query: { isPending: boolean; isError: boolean; error: unknown; data?: PendingStaff[] }): 'hidden' | 'loading' | 'retry' | 'list' {
  if (query.isError) return isMissingFunction(query.error) ? 'hidden' : 'retry';
  return query.isPending || !query.data ? 'loading' : 'list';
}

/**
 * The pending list's Retry (Claude 08:39 P3 #6; 09:59 P3 #4; 12:03 P3 #9, #10): busy while its one read runs (the
 * button disabled, the list's loading text shown), then focus moves once, to the list's heading when it loaded, or back
 * to the Retry block when it failed again (after a list that once loaded, the block stays on screen while it runs, so no
 * change of view can tell). Focus moves only if it is still where the Retry left it (focusFree), so a new card that
 * appeared during a slow read keeps it. Nothing is left waiting, so a later read of the list (after New card or a new
 * teacher account) never pulls focus off a new card.
 */
export async function runPendingRetry(deps: {
  refetch: () => Promise<{ isSuccess: boolean }>; busy: (on: boolean) => void; focusFree: () => boolean; focus: (target: 'heading' | 'retry') => void;
}): Promise<void> {
  let loaded = false;
  deps.busy(true);
  try { loaded = (await deps.refetch()).isSuccess; } catch { /* a read that throws is a failed Retry too */ }
  deps.busy(false);
  if (deps.focusFree()) deps.focus(loaded ? 'heading' : 'retry');
}

/**
 * Focus is still where a Retry left it (Claude 12:03 P3 #9): on the Retry button or its block, or on no element (the
 * body: the pressed button was disabled while the list was read, or it left the page with its block when the list
 * loaded). Anywhere else, such as a new card, it stays.
 */
export function focusStillOnRetry(doc: Pick<Document, 'activeElement' | 'body'>, retryBlock: Pick<Node, 'contains'> | null): boolean {
  const active = doc.activeElement;
  return active === null || active === doc.body || (retryBlock !== null && retryBlock.contains(active));
}

/**
 * One staff last day save (Relief 13:57): its own busy state, like Remind in app, never the workspace's run, whose
 * disabled fieldset would fade Save and drop focus to the page. The data is read again only after a save.
 */
export async function saveLastDay(deps: { call: () => PromiseLike<{ error: unknown }>; busy: (on: boolean) => void;
  refetch: () => unknown; done: (error: unknown) => void }): Promise<void> {
  let error: unknown = null;
  deps.busy(true);
  try {
    error = (await deps.call()).error;
    if (!error) await deps.refetch();
  } catch (thrown) { error = thrown ?? new Error('save_failed'); }
  deps.busy(false);
  deps.done(error);
}

/**
 * New card (C4; Claude 30 Sep 07:46 and 07:50): once C4 is installed (the pending list loaded), on every teacher row
 * but the admin's own and other admins' (the Owner's (a)). A paused teacher gets one too: for a lost phone, the new
 * card comes before the resume, so the lost phone's session is gone before the account opens.
 */
export const canGiveNewCard = (ready: boolean, row: { self: boolean; isAdmin: boolean }) => ready && !row.self && !row.isAdmin;

/**
 * One New card request: the body is the teacher's ID only, and the answer counts only as a whole card for that teacher.
 * Anything else is not confirmed (the password may have changed); a refusal gets its own words.
 */
export async function requestNewCard(call: (name: string, body: Record<string, unknown>) => Promise<unknown>, userId: string, copy: OpsCopy, name: string)
  : Promise<{ card: StaffCard } | { error: string }> {
  try {
    const reply = await call('reset-staff-password', { user_id: userId }) as { card?: unknown } | null;
    const card = reply?.card;
    return isStaffCard(card) && card.user_id === userId ? { card } : { error: copy.newCardErrors.notConfirmed(name) };
  } catch (error) {
    return { error: newCardErrorText((error as { code?: unknown } | null)?.code, copy, name) };
  }
}

/** The New card panel's state (Claude 30 Sep 08:39 P3 #1): whose card is being made, the card shown once, the error. */
export type NewCardState = { busy: string | null; card: (StaffCard & { name: string }) | null; error: string };
export const NO_NEW_CARD: NewCardState = { busy: null, card: null, error: '' };
export type NewCardAction = { type: 'start'; userId: string } | { type: 'finish'; result: { card: StaffCard } | { error: string }; name: string }
  | { type: 'clear' } | { type: 'actorChanged' };
export function newCardReducer(state: NewCardState, action: NewCardAction): NewCardState {
  switch (action.type) {
    // A new request forgets the last card and error, so two passwords are never on screen together.
    case 'start': return { busy: action.userId, card: null, error: '' };
    case 'finish': return 'card' in action.result ? { busy: null, card: { ...action.result.card, name: action.name }, error: '' }
      : { busy: null, card: null, error: action.result.error };
    case 'clear': return { ...state, card: null };
    // Another admin signed in: nothing of the last one's stays.
    case 'actorChanged': return NO_NEW_CARD;
  }
}

/**
 * One New card, start to finish (08:39 P3 #1): nothing while another runs or when the confirm is declined; the answer
 * is kept only while the same admin is signed in; the pending list is read again either way.
 */
export async function runNewCard(deps: {
  state: NewCardState; confirm: (text: string) => boolean; call: (name: string, body: Record<string, unknown>) => Promise<unknown>;
  dispatch: (action: NewCardAction) => void; refetch: () => unknown; actorNow: () => string | undefined; copy: OpsCopy;
}, userId: string, name: string): Promise<void> {
  if (deps.state.busy !== null || !deps.confirm(deps.copy.newCardConfirm(name))) return;
  const requester = deps.actorNow();
  deps.dispatch({ type: 'start', userId });
  const result = await requestNewCard(deps.call, userId, deps.copy, name);
  deps.dispatch(deps.actorNow() === requester ? { type: 'finish', result, name } : { type: 'actorChanged' });
  void deps.refetch();
}

/** reset-staff-password's refusals, as the staff panel words them (Claude 07:46 REQUEST #3); the server's text never shows. */
export function newCardErrorText(code: unknown, copy: OpsCopy, name: string): string {
  switch (code) {
    case 'account_not_eligible': return copy.newCardErrors.notEligible;
    // A failed Auth step, or no answer at all: the password may have changed (08:39 P3 #2: named, and no promise about
    // the list).
    case 'operation_failed': case 'edge_failed': return copy.newCardErrors.notConfirmed(name);
    case 'try_again': return copy.newCardErrors.tryAgain;
    case 'admin_required': return copy.newCardErrors.adminOnly;
    case 'mfa_required': return copy.newCardErrors.mfa;
    default: return copy.newCardErrors.failed;
  }
}
