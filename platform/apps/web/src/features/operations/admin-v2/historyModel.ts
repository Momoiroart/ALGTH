/** H3 browse-history screen: the shapes of Claude's H0e reads (FOUNDATION-CONTRACT, 20261024140000_history_reads.sql) and their limits. */
export type Counts = { present: number; absent: number; unknown: number };
export type Preview = { id: string; preview: string; length: number };
export type Page<T, C> = { rows: T[]; next: C | null };
export type HistoryClass = { id: string; code: string | null; branch: string | null; course: { id: string; name: string } | null;
  starts_on: string | null; ends_on: string | null; class_id: string | null; class_name: string | null; current: boolean; meetings: number };
export type HistoryMeeting = { id: string; starts_at: string; ends_at: string | null; class: { id: string; code: string | null };
  room: { id: string; name: string } | null; kind: string | null; reports: number; reported_present: number | null; reported_total: number | null;
  people: Counts; source_rows: number };
export type HistoryReport = { id: string; submitted_at: string | null; author: { person_id: string | null; name: string | null; kind: 'linked' | 'former' | 'erased' };
  lessons: string[]; reported_present: number | null; reported_total: number | null; class_note: Preview | null;
  attendance: { person_id: string; name: string | null; status: 'present' | 'absent' | 'unknown'; comment: Preview | null }[] };
// history_meeting's report list replaces the page row's report count (jsonb || keeps the right-hand key).
export type HistoryMeetingDetail = Omit<HistoryMeeting, 'reports'> & { reports: HistoryReport[] };
export type MonthCount = { month: string; meetings: number; reports: number; people: Counts; source_rows: number; notes: { class: number; comment: number } };
export type ClassCursor = { code: string; id: string };
export type MeetingCursor = { starts_at: string; id: string };

export const PAGE_SIZE = 50;
export const MAX_SEARCH = 60;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const days = (from: string, to: string) => (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000;

/** The reads' own range check: real dates in 2000..2099, from <= to, and to - from < 400 days. */
export const validRange = (from: string, to: string) => DATE.test(from) && DATE.test(to) && !Number.isNaN(days(from, to))
  && new Date(`${from}T00:00:00Z`).toISOString().startsWith(from) && new Date(`${to}T00:00:00Z`).toISOString().startsWith(to)
  && from >= '2000-01-01' && to <= '2099-12-31' && days(from, to) >= 0 && days(from, to) < 400;

/** Six calendar months ending today (Bangkok day), so each month count is a whole month except the current one. */
export function defaultRange(today: string) {
  const [y, m] = today.split('-').map(Number), start = new Date(Date.UTC(y, m - 6, 1));
  return { from: start.toISOString().slice(0, 10), to: today };
}

/** A class id from the address bar goes to the read only when it is a lowercase uuid. */
export const validId = (id: string | null): id is string => !!id && UUID.test(id);

/** The reads refuse by SQLSTATE: 42501 for no admin with two-step verification (or another school's row), 22023 for a bad argument. */
export type HistoryErrorKey = 'denied' | 'invalid';
export const historyErrorKey = (error: unknown): HistoryErrorKey | undefined => {
  const code = (error as { code?: unknown } | null)?.code;
  return code === '42501' ? 'denied' : code === '22023' ? 'invalid' : undefined;
};

/** A recorded total the sheet left blank stays unknown; it is never shown as 0. */
export const shownCount = (value: number | null | undefined, unknown: string, locale: 'en' | 'th') =>
  value == null ? unknown : value.toLocaleString(locale === 'th' ? 'th-TH' : 'en-GB');

export const bangkokTime = (iso: string, locale: 'en' | 'th') => new Intl.DateTimeFormat(locale === 'th' ? 'th-TH' : 'en-GB',
  { timeZone: 'Asia/Bangkok', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));

/** The next page's cursor, or undefined at the end (the shape useInfiniteQuery expects). */
export const nextCursor = <C,>(page: Page<unknown, C>) => page.next ?? undefined;
