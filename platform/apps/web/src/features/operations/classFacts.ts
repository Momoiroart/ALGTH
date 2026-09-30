import { backendConfig } from '../../lib/backend-client';
import { isLoopbackUrl } from '../../lib/backend-config';
import type { Row } from './useOps';

/**
 * R9 (MIGRATION_PLAN 7.6): what the admin class screens show about a class, and the browser-only class search.
 * Functions over PostgREST rows and the configured backend URL; nothing here reads the network, the page URL or storage.
 */
const DAYS = { en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], th: ['จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.', 'อา.'] } as const;

/** The class learns on learn.algonova.id (K1): its lessons, progress and logins live there, not here. */
export const isAlgonova = (row: Row | undefined) => row?.learning_platform === 'algonova';

const clock = (minutes: number) => `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

/** 'Sat 10:00–11:30, Sun 09:00–10:30' from a K4 weekly pattern; '' when there is none or it is malformed. */
export function weeklyText(pattern: unknown, locale: 'th' | 'en'): string {
  if (!Array.isArray(pattern)) return '';
  return pattern.flatMap((slot) => {
    const day = Number(slot?.day), minutes = Number(slot?.minutes), match = /^(\d{2}):(\d{2})$/.exec(String(slot?.start ?? ''));
    if (!Number.isInteger(day) || day < 1 || day > 7 || !match || !Number.isInteger(minutes) || minutes <= 0) return [];
    const start = Number(match[1]) * 60 + Number(match[2]);
    return [`${DAYS[locale][day - 1]} ${clock(start)}–${clock(start + minutes)}`];
  }).join(', ');
}

const formatDate = (date: string, locale: 'th' | 'en') => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return '';
  return new Intl.DateTimeFormat(locale === 'th' ? 'th-TH' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${date}T00:00:00Z`));
};
/** '3 Oct 2026 – 20 Dec 2026', or 'from 3 Oct 2026' for an open class; '' without a start. */
export function dateRange(startsOn: unknown, endsOn: unknown, locale: 'th' | 'en', from: string): string {
  const start = typeof startsOn === 'string' ? formatDate(startsOn, locale) : '';
  const end = typeof endsOn === 'string' ? formatDate(endsOn, locale) : '';
  if (!start) return end ? `– ${end}` : '';
  return end ? `${start} – ${end}` : `${from} ${start}`;
}

/** The picker label: the class code first when there is one. */
export const classLabel = (row: Row) => (row.code ? `${row.code} · ${row.name}` : String(row.name ?? ''));

export type ClassFilter = { query: string; branch: string; platform: 'all' | 'ours' | 'algonova' };
export const NO_FILTER: ClassFilter = { query: '', branch: '', platform: 'all' };
const fold = (value: unknown) => String(value ?? '').normalize('NFC').toLocaleLowerCase('th');

/** Browser-only search (never in a query string or a route): code, name or branch contains every typed word. */
export function matchesClass(row: Row, filter: ClassFilter): boolean {
  if (filter.branch && (row.branch ?? '') !== filter.branch) return false;
  if (filter.platform !== 'all' && (row.learning_platform ?? 'ours') !== filter.platform) return false;
  const haystack = `${fold(row.code)} ${fold(row.name)} ${fold(row.branch)}`;
  return fold(filter.query).split(/\s+/).filter(Boolean).every((word) => haystack.includes(word));
}

/** The branches the classes use, for the branch filter. */
export const branchesOf = (classes: readonly Row[]) =>
  [...new Set(classes.map((row) => row.branch).filter((branch): branch is string => typeof branch === 'string' && branch !== ''))].sort();

/**
 * 7.6: while pay is shadow, teachers do not see My income on a hosted school site. The local demo and the local
 * real-data stack keep it (loopback backends), so the tests and walkthroughs still reach it.
 */
export const teacherIncomeShown = (url = backendConfig?.url) => !url || isLoopbackUrl(url);

/**
 * The ops_settings rows as the admin data keeps them (Claude 04:25 R9 P3 #4): an older backend without the table
 * (42P01, PGRST205) has no switch, so it gives [] and behaves as before; any other failed read gives null, which
 * hides the pay lock (fail closed).
 */
export function opsSettingsRows(result: { data: Row[] | null; error: { code?: string } | null }): Row[] | null {
  if (!result.error) return result.data ?? [];
  return result.error.code === '42P01' || result.error.code === 'PGRST205' ? [] : null;
}

/**
 * The pay-period lock is shown only where the school's switch allows it: no ops_settings row (the demo), or locks on.
 * A failed read (null) hides it (fail closed).
 */
export const payLocksShown = (settings: readonly Row[] | null | undefined) =>
  settings !== null && (!settings?.length || settings.some((row) => row.pay_locks_enabled === true));

/** A field's aria-describedby: its help, and its form's note while one shows (Claude 06:21 web #4). */
export const describedByFor = (ids: string, form: string, help: string, note: { form: string } | null) =>
  note?.form === form ? `${help} ${ids}-${form}-note` : help;

/** The pause or resume confirm, naming the person (Claude 05:07 P3). */
export const freezeConfirmText = (copy: { pauseConfirm: string; resumeConfirm: string }, frozen: boolean, name: string) =>
  (frozen ? copy.pauseConfirm : copy.resumeConfirm).replace('{name}', name || '—');

/** A teacher in a select: the name, and ' · Paused' for a paused account (Claude 05:07 P2 #1), as the class form shows. */
// The paused marker comes first, so a narrow select never cuts it off (Claude 30 Sep 07:10 web P3).
export const teacherOptionText = (profile: Row, paused: string) => profile.status === 'frozen' ? `${paused} · ${profile.display_name ?? ''}` : String(profile.display_name ?? '');

/** The teachers a meeting can move to (update_session): active teachers, and the meeting's own teacher even when paused. */
export const sessionTeacherOptions = (profiles: Row[], roles: Row[], current: string) => profiles.filter((p) => p.id === current
  || (p.status === 'active' && roles.some((r) => r.user_id === p.id && r.role === 'teacher')));

/**
 * A failed pause or resume: 'it may have half happened' only when the outcome is unsure (no answer, or the Auth step
 * failed); a definite refusal (an admin, a no-login pupil, no access) is worded by friendlyError (Claude 30 Sep 07:10).
 */
export const freezeFailureText = (error: unknown, copy: { pauseFailed: string; resumeFailed: string }, frozen: boolean) => {
  const code = (error as { code?: unknown } | null)?.code;
  return code === 'operation_failed' || code === 'edge_failed' ? (frozen ? copy.pauseFailed : copy.resumeFailed) : undefined;
};
/** The run options of a pause or resume in ClassesTab: freezeFailureText's wording, and a reload after any failure. */
export const freezeRunOptions = (copy: { pauseFailed: string; resumeFailed: string }, frozen: boolean) =>
  ({ failureMessage: (error: unknown) => freezeFailureText(error, copy, frozen), reloadOnFailure: true });

/** A pupil's refs shortened for telling two pupils of one name apart: 'reg:1a2b3c'. Never the whole ref. */
export const shortRef = (ref: unknown) => (typeof ref === 'string' && /^(reg|app|new):[0-9a-f]{16}$/.test(ref) ? ref.slice(0, 10) : '');

/** K11 as amended (29 Sep): the opaque ref of one "Add pupil (no login)" form, drawn once so a retry is idempotent. */
export function newPersonRef(random: (length: number) => ArrayLike<number> = (length) => crypto.getRandomValues(new Uint8Array(length))): string {
  return `new:${Array.from(random(8), (byte) => byte.toString(16).padStart(2, '0')).join('')}`;
}

/**
 * "name · class codes · short ref" for the add-existing picker (7.6), so two pupils with one name can be told apart
 * without showing a surname: their other classes' codes and a short ref, or the username of a pupil with a login. A
 * pupil without a login ends with the given label (' · No login').
 */
export function pupilChoice(userId: string, data: { profiles: Row[]; class_members: Row[]; classes: Row[]; student_profiles: Row[]; person_refs?: Row[] },
  noLogin = ''): string {
  const profile = data.profiles.find((row) => row.id === userId), name = profile?.display_name ?? '';
  const codes = data.class_members.filter((row) => row.student_id === userId)
    .map((row) => data.classes.find((c) => c.id === row.class_id)?.code).filter((code): code is string => typeof code === 'string' && code !== '');
  const ref = shortRef(data.person_refs?.find((row) => row.person_id === userId)?.source_ref);
  const username = data.student_profiles.find((row) => row.user_id === userId)?.username;
  return [name, [...new Set(codes)].sort().join(' '), ref || (typeof username === 'string' ? username : ''),
    profile?.status === 'roster_only' ? noLogin : ''].filter(Boolean).join(' · ');
}

/** One "Add pupil (no login)" attempt in progress: its new: ref belongs to this name in this class only. */
export type PendingPupil = { ref: string; classId: string; name: string };

/**
 * "Add pupil (no login)" (7.6; Claude 02:18 R9 P3 #9): E5 records the pupil under a new: ref, then the class membership
 * is written. The ref is kept after any failure, so pressing Add again for the same name and class reuses it and E5
 * returns the same pupil; a different name or class draws a new ref, so it can never join the pupil recorded before.
 * 'recorded' means E5 kept the pupil but the membership write failed.
 */
export async function addPupilWithoutLogin(input: {
  pending: PendingPupil | null; classId: string; name: string;
  record: (ref: string, name: string) => Promise<string | null>;
  join: (personId: string) => PromiseLike<{ error: unknown }>;
  draw?: () => string;
}): Promise<{ pending: PendingPupil | null; outcome: 'added' | 'recorded' | 'failed'; error?: unknown }> {
  const same = input.pending?.classId === input.classId && input.pending.name === input.name;
  const attempt = same && input.pending ? input.pending : { ref: (input.draw ?? newPersonRef)(), classId: input.classId, name: input.name };
  let person: string | null;
  try { person = await input.record(attempt.ref, attempt.name); } catch (error) { return { pending: attempt, outcome: 'failed', error }; }
  if (!person) return { pending: attempt, outcome: 'failed', error: { code: 'edge_failed' } };
  const joined = await Promise.resolve(input.join(person)).catch((error: unknown) => ({ error }));
  if (joined.error) return { pending: attempt, outcome: 'recorded', error: joined.error };
  return { pending: null, outcome: 'added' };
}
