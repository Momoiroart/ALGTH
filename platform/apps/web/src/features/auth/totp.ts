/**
 * O52 (card 4 part 2): an optional authenticator-app code for admins, on Supabase Auth's built-in TOTP (free and local).
 * The Owner: "Make it just an option for them not the onlyway of signing in." An admin who added a device types its
 * 6-digit code after the password; an admin without one signs in as before. Students, parents and teachers are never asked.
 */
import type { Role } from './AuthProvider';

export const ADMIN_CODE_PATH = '/sign-in/code';
export const TWO_STEP_PATH = '/account/two-step';
export const CODE_LENGTH = 6;
/** Supabase's limit is set to 2 in config.toml ([auth.mfa] max_enrolled_factors): a phone and a backup. */
export const MAX_DEVICES = 2;
/** The friendly names given at enrolment (unique per person in Supabase); shown in the person's language. */
export const DEVICE_NAMES = ['phone', 'backup'] as const;

/**
 * Who is asked for a code (pure): an admin whose session is at aal1 while a verified device would lift it to aal2,
 * i.e. an admin who added a device and has not typed its code in this session. An admin with no device (nextLevel aal1)
 * is never asked, and no other role is.
 */
export function adminCodeNeeded(roles: readonly Role[], aal: { currentLevel: string | null; nextLevel: string | null }): boolean {
  return roles.includes('admin') && aal.currentLevel === 'aal1' && aal.nextLevel === 'aal2';
}
/** What was typed or pasted, digits only: "123 456" and "123-456" both count. */
export const cleanCode = (value: string) => value.replace(/\D/g, '');

export type CodeProblem = 'short' | 'wrong' | 'locked' | 'network';
/** Why a code failed, as signInFailure reads statuses: 429 too many tries, another 4xx the code, else the connection. */
export function codeFailure(status: number | undefined): Exclude<CodeProblem, 'short'> {
  if (status === 429) return 'locked';
  return status !== undefined && status >= 400 && status < 500 ? 'wrong' : 'network';
}
/** Why adding or removing a device failed: no answer or a server error is the connection; any other refusal is "failed". */
export function deviceFailure(error: unknown): 'failed' | 'network' {
  const status = (error as { status?: unknown } | null)?.status;
  return typeof status === 'number' && status >= 400 && status < 500 ? 'failed' : 'network';
}
export class CodeError extends Error { constructor(readonly problem: CodeProblem) { super(problem); } }

type MfaError = { status?: number } | null;
export type CodeMfa = {
  listFactors(): Promise<{ data: { totp: { id: string }[] } | null; error: MfaError }>;
  challengeAndVerify(params: { factorId: string; code: string }): Promise<{ error: MfaError }>;
};
/**
 * Checks a sign-in code against each device the admin added (a phone and a backup: the person does not have to say
 * which one the code came from). The first that accepts it lifts the session to aal2. A wrong code tries the next
 * device; too many tries or no connection stops at once. Throws CodeError.
 */
export async function verifyAdminCode(mfa: CodeMfa, typed: string): Promise<void> {
  const code = cleanCode(typed);
  if (code.length !== CODE_LENGTH) throw new CodeError('short');
  const listed = await mfa.listFactors();
  if (listed.error || !listed.data) throw new CodeError(codeFailure(listed.error?.status));
  let problem: CodeProblem = 'wrong';
  for (const factor of listed.data.totp) {
    const { error } = await mfa.challengeAndVerify({ factorId: factor.id, code });
    if (!error) return;
    problem = codeFailure(error.status);
    if (problem !== 'wrong') break;
  }
  throw new CodeError(problem);
}

export type DeviceFactor = { id: string; friendly_name?: string; factor_type: string; status: string };
/** The name for a new device (pure): the first of phone/backup not used by a verified device; null when 2 are in use. */
export function nextDeviceName(verified: readonly DeviceFactor[]): (typeof DEVICE_NAMES)[number] | null {
  if (verified.length >= MAX_DEVICES) return null;
  return DEVICE_NAMES.find(name => !verified.some(factor => factor.friendly_name === name)) ?? null;
}
/** Unfinished enrolments (a QR shown, never confirmed) still count toward the limit of 2 and hold their name: they go first. */
export const leftoverFactors = (all: readonly DeviceFactor[]) => all.filter(factor => factor.factor_type === 'totp' && factor.status !== 'verified');
/** The setup key in groups of 4, easier to type by hand. */
export const groupedKey = (secret: string) => secret.replace(/\s/g, '').replace(/(.{4})(?=.)/g, '$1 ');
