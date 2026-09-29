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

/** The pay-period lock is shown only where the school's switch allows it: no ops_settings row (the demo), or locks on. */
export const payLocksShown = (settings: readonly Row[] | undefined) => !settings?.length || settings.some((row) => row.pay_locks_enabled === true);

/** A pupil's refs shortened for telling two pupils of one name apart: 'reg:1a2b3c'. Never the whole ref. */
export const shortRef = (ref: unknown) => (typeof ref === 'string' && /^(reg|app|new):[0-9a-f]{16}$/.test(ref) ? ref.slice(0, 10) : '');

/** K11 as amended (29 Sep): the opaque ref of one "Add pupil (no login)" form, drawn once so a retry is idempotent. */
export function newPersonRef(random: (length: number) => ArrayLike<number> = (length) => crypto.getRandomValues(new Uint8Array(length))): string {
  return `new:${Array.from(random(8), (byte) => byte.toString(16).padStart(2, '0')).join('')}`;
}

/**
 * "name · class codes · short ref" for the add-existing picker (7.6), so two pupils with one name can be told apart
 * without showing a surname: their other classes' codes and a short ref, or the username of a pupil with a login.
 */
export function pupilChoice(userId: string, data: { profiles: Row[]; class_members: Row[]; classes: Row[]; student_profiles: Row[]; person_refs?: Row[] }): string {
  const name = data.profiles.find((row) => row.id === userId)?.display_name ?? '';
  const codes = data.class_members.filter((row) => row.student_id === userId)
    .map((row) => data.classes.find((c) => c.id === row.class_id)?.code).filter((code): code is string => typeof code === 'string' && code !== '');
  const ref = shortRef(data.person_refs?.find((row) => row.person_id === userId)?.source_ref);
  const username = data.student_profiles.find((row) => row.user_id === userId)?.username;
  return [name, [...new Set(codes)].sort().join(' '), ref || (typeof username === 'string' ? username : '')].filter(Boolean).join(' · ');
}
