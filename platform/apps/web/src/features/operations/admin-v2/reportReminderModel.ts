import { reportableSessions } from '../reportModel';
import type { Row } from '../useOps';

/** Card 13: what the server gives (DATA_RULES 5a facts only) and the text the admin pastes into their own chat. */
export type ReminderFacts = { total: number; lines: { code: string | null; starts_at: string }[] };

/** Off unless the school's switch is on; a failed read (null) or no row (the demo) keeps it off. */
export const reminderShown = (settings: readonly Row[] | null | undefined) =>
  !!settings?.some((row) => row.report_reminder_enabled === true);

/** Anything else from the server is refused, so no extra field can reach the text. */
export function reminderFacts(value: unknown): ReminderFacts {
  const v = value as { total?: unknown; lines?: unknown } | null;
  if (!v || Object.keys(v).sort().join() !== 'lines,total' || !Number.isInteger(v.total) || !Array.isArray(v.lines) || v.lines.length > 20 || (v.total as number) < v.lines.length) throw new Error('reminder_failed');
  const lines = v.lines.map((line: { code?: unknown; starts_at?: unknown }) => {
    if (!line || Object.keys(line).sort().join() !== 'code,starts_at' || (line.code !== null && typeof line.code !== 'string')
      || typeof line.starts_at !== 'string' || !Number.isFinite(Date.parse(line.starts_at))) throw new Error('reminder_failed');
    return { code: line.code, starts_at: line.starts_at };
  });
  return { total: v.total as number, lines };
}

/** Card 13 Remind in app: the teacher's own ask is exactly {asked_at, sessions}, or null when there is none. */
export function askFacts(value: unknown): { asked_at: string; sessions: string[] } | null {
  if (value === null) return null;
  const v = value as { asked_at?: unknown; sessions?: unknown };
  if (!v || typeof v !== 'object' || Object.keys(v).sort().join() !== 'asked_at,sessions' || typeof v.asked_at !== 'string'
    || !Number.isFinite(Date.parse(v.asked_at)) || !Array.isArray(v.sessions) || !v.sessions.every(s => typeof s === 'string')) throw new Error('ask_failed');
  return { asked_at: v.asked_at, sessions: v.sessions };
}

/** The asked meetings still on this page's to-write list, in the order asked, so a report written here leaves at once. */
export const openAsked = (ask: { sessions: string[] } | null | undefined, toWrite: readonly Row[]) =>
  (ask?.sessions ?? []).flatMap(id => toWrite.filter(s => s.id === id));

/** Today's asked list with the Write reports (and server) rule: started, scheduled, no report beyond a plain draft. */
export const askedOnToday = (ask: { sessions: string[] } | null | undefined, sessions: Row[], logs: Row[], me: string | undefined, now: number) =>
  openAsked(ask, reportableSessions(sessions, logs, me, now).filter(s => !logs.some(l => l.session_id === s.id && l.author_id === me && !!l.review_reason)));

export function reminderText(locale: 'en' | 'th', facts: ReminderFacts, address: string) {
  const when = new Intl.DateTimeFormat(locale === 'th' ? 'th-TH' : 'en-GB', { timeZone: 'Asia/Bangkok', weekday: 'short', day: 'numeric',
    month: 'short', hour: '2-digit', minute: '2-digit', hour12: false });
  const more = facts.total - facts.lines.length;
  const rows = facts.lines.map((l) => `• ${l.code ?? (locale === 'th' ? '(ไม่มีรหัสคลาส)' : '(no class code)')} · ${when.format(new Date(l.starts_at))}`);
  return (locale === 'th' ? [
    `แจ้งเตือนจากฝ่ายธุรการ: มีรายงานการสอน ${facts.total} รายการที่ยังไม่ได้เขียน`, ...rows, ...(more > 0 ? [`และอีก ${more} รายการ`] : []),
    `รบกวนเขียนรายงานได้ที่: ${address}`, 'ขอบคุณ',
  ] : [
    `Reminder from the school office: ${facts.total === 1 ? '1 class report' : `${facts.total} class reports`} still to write.`, ...rows,
    ...(more > 0 ? [`…and ${more} more.`] : []), `Please write them here: ${address}`, 'Thank you!',
  ]).join('\n');
}
