import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * One password rule for every role (students, parents, teachers, admins). Hosted Auth (GoTrue) has a
 * single minimum for the whole project (MIGRATION_PLAN 8.1: 10), and platform/supabase/config.toml keeps
 * the local stack the same. The page, the provider and the input's minLength all read this constant.
 */
export const MIN_PASSWORD_LENGTH = 10;
/** GoTrue hashes with bcrypt, which takes at most 72 bytes. A Thai letter is 3 bytes in UTF-8. */
export const MAX_PASSWORD_BYTES = 72;
/** The top of the strength meter: at this length the password is "nice and long". */
export const LONG_PASSWORD_LENGTH = 16;
/** The change-student-password Edge Function refuses U+0000-U+001F (auth-core.mjs password()). A typed
 * password never has one, but a pasted one can keep a tab, so the page says so before sending it. */
const CONTROL_CHARACTER = /[\u0000-\u001f]/;

/** Each problem is also the auth copy key for its message. */
export type PasswordProblem = 'empty' | 'short' | 'long' | 'hiddenCharacter' | 'mismatch' | 'pwned' | 'weak' | 'passwordPending';
/** The field an error belongs to: its message sits under that field, and focus moves there. */
export type PasswordField = 'password' | 'confirm' | 'form';

export const passwordProblemField: Record<PasswordProblem, PasswordField> = {
  empty: 'password', short: 'password', long: 'password', hiddenCharacter: 'password', pwned: 'password', weak: 'password',
  mismatch: 'confirm', passwordPending: 'form',
};

/**
 * Whether editing a box makes the message on screen out of date, so the page removes it (the meter must
 * never contradict it). The new password clears its own problems and a mismatch (either box can fix a
 * mismatch); the second box clears only a mismatch. "Not confirmed" stays until the next Save.
 */
export function clearsProblem(edited: 'password' | 'confirm', problem: PasswordProblem): boolean {
  if (problem === 'mismatch') return true;
  return edited === 'password' && passwordProblemField[problem] === 'password';
}

/** A failed password change. `message` is the problem too, so older `error.message` checks still work. */
export class PasswordChangeError extends Error {
  readonly problem: PasswordProblem;
  constructor(problem: PasswordProblem) { super(problem); this.name = 'PasswordChangeError'; this.problem = problem; }
}

const bytes = (value: string) => new TextEncoder().encode(value).length;

/** The rules checked before any network call, in the order a person meets them. Code units are never more
 * than UTF-8 bytes, so a password this accepts is never "too short" for GoTrue (which counts bytes). */
export function passwordRuleProblem(password: string): 'empty' | 'short' | 'long' | 'hiddenCharacter' | null {
  if (!password) return 'empty';
  if (password.length < MIN_PASSWORD_LENGTH) return 'short';
  if (bytes(password) > MAX_PASSWORD_BYTES) return 'long';
  if (CONTROL_CHARACTER.test(password)) return 'hiddenCharacter';
  return null;
}

/** The first-password form check: the new password's rules first, then the second box. */
export function firstPasswordProblem(password: string, confirm: string): PasswordProblem | null {
  return passwordRuleProblem(password) ?? (password === confirm ? null : 'mismatch');
}

/** The meter's state, by length only. Each state except 'empty' is also the key of its word in the copy. */
export type PasswordStrength = 'empty' | 'tooShort' | 'enough' | 'nice' | 'tooLong';
/** Meter value (min 0, max 3, low 2, high 2.5, optimum 3): 1 is red, 2 amber, 3 green. Too long is red
 * again, so the meter never shows green for a password the page will refuse. */
export const strengthMeterValue: Record<PasswordStrength, 0 | 1 | 2 | 3> = { empty: 0, tooShort: 1, enough: 2, nice: 3, tooLong: 1 };

export function passwordStrength(password: string): PasswordStrength {
  if (!password) return 'empty';
  if (password.length < MIN_PASSWORD_LENGTH) return 'tooShort';
  if (bytes(password) > MAX_PASSWORD_BYTES) return 'tooLong';
  return password.length < LONG_PASSWORD_LENGTH ? 'enough' : 'nice';
}

const REASONS = ['length', 'characters', 'pwned'] as const;
type WeakReason = (typeof REASONS)[number];
const knownReasons = (value: unknown): WeakReason[] =>
  Array.isArray(value) ? value.filter((item): item is WeakReason => (REASONS as readonly unknown[]).includes(item)) : [];

/**
 * GoTrue's weak_password reasons, or null when the failure is something else. Two shapes:
 * - supabase-js AuthWeakPasswordError (code 'weak_password', `reasons`), from a direct Auth call;
 * - an Edge Function reply `{ error: 'weak_password', reasons: [...] }` (supabase-js keeps the Response
 *   on the FunctionsHttpError's `context`).
 * Only the known reason words are kept; provider messages are never read or shown.
 */
export async function weakPasswordReasons(error: unknown): Promise<WeakReason[] | null> {
  if (!error || typeof error !== 'object') return null;
  const record = error as { code?: unknown; name?: unknown; reasons?: unknown; context?: unknown };
  if (record.code === 'weak_password' || record.name === 'AuthWeakPasswordError') return knownReasons(record.reasons);
  const context = record.context as { clone?: () => { json: () => Promise<unknown> } } | undefined;
  if (typeof context?.clone !== 'function') return null;
  try {
    const body = await context.clone().json() as { error?: unknown; reasons?: unknown } | null;
    return body?.error === 'weak_password' ? knownReasons(body.reasons) : null;
  } catch { return null; }
}

/**
 * What to tell the person after a refused change. Anything that is not a weak password stays "pending".
 * Its text also suggests choosing another password: until the Edge Function passes GoTrue's reasons
 * through, a leaked password arrives here as a plain 409 operation_failed.
 */
export async function passwordFailure(error: unknown): Promise<PasswordProblem> {
  if (error instanceof PasswordChangeError) return error.problem;
  const reasons = await weakPasswordReasons(error);
  if (!reasons) return 'passwordPending';
  if (reasons.includes('length')) return 'short';
  if (reasons.includes('pwned')) return 'pwned';
  return 'weak';
}

/**
 * The first-password change: the rules first (no network call on a refusal), then the
 * change-student-password Edge Function, then a read-back that the first-login flag is cleared.
 * Refusals throw a PasswordChangeError; passwordFailure() reads anything else as "pending".
 */
export async function changeFirstPassword(getClient: () => Promise<SupabaseClient>, userId: string, password: string): Promise<void> {
  const problem = passwordRuleProblem(password);
  if (problem) throw new PasswordChangeError(problem);
  const client = await getClient();
  const { data, error } = await client.functions.invoke('change-student-password', { body: { password } });
  if (error) throw new PasswordChangeError(await passwordFailure(error));
  if (data?.ok !== true) throw new PasswordChangeError('passwordPending');
  const verified = await client.from('student_profiles').select('must_change_password').eq('user_id', userId).maybeSingle();
  if (verified.error || verified.data?.must_change_password !== false) throw new PasswordChangeError('passwordPending');
}
