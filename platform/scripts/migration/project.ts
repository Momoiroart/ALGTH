import { createHash, createHmac } from 'node:crypto';
import type { CourseLevel, SessionKind } from '../../packages/pay/src/index.ts';
import { parseSessionTime, parseTimestamp } from '../import/history.ts';
import type { Code } from './codes.ts';
import { checkLayout, ROLES, type Role } from './layout.ts';
import { Counts } from './output.ts';
import {
  addDays, bangkokParts, codeTokens, displayName, formatHm, isCodeShape, isoWeekday, labelKey, normalizeCode,
  normalizePhone, parseDdMonyy, parseStartTime, parseTimeRange, parseWeekdays, pidTokens, roomKey, statusHint,
  suggestBranch, suggestKind, suggestPayLevel, type IsoDate,
} from './parse.ts';
import { keyedRef } from './refs.ts';
import { teacherFullName, teacherLabelHoldsContact } from './privacy.ts';
import { holdsContact } from './screen.ts';
import { TABS, type TabKey } from './tabs.ts';
import type { Cell, Tab } from './workbook.ts';

/**
 * R4 projection (MIGRATION_PLAN 7.7 and 7.9; DATA_RULES rules 11-19). Pure: parsed records in, workbook tabs, a
 * minimized load plan and counts out. Only the allow-listed columns below are read; everything else in a record
 * is never touched. Dates come from the options, never from the clock, and a date that cannot be read is flagged,
 * never guessed or dropped.
 */
type Records = readonly (readonly string[])[];
export type Inputs = Readonly<Record<Role, Records>>;
export type ProjectOptions = { goLive: IsoDate; asOf: IsoDate; driftFrom: IsoDate; key: Uint8Array };
/** The previous run for the Sunday diff: row hashes from its load plan and the decisions read back from its workbook. */
export type Previous = {
  hashes: ReadonlyMap<string, string>;
  decisions: Readonly<Partial<Record<TabKey, ReadonlyMap<string, Readonly<Record<string, string>>>>>>;
};

export type Slot = { day: number; start: string; minutes: number };
/** The readable parts of a class's schedule, so the admin's fixes can complete it field by field. */
export type SlotParts = { days: number[]; start: string | null; minutes: number | null };
export type PlanClass = {
  row_id: string; code: string; course_row: string | null; branch_row: string | null; room_row: string | null;
  teacher_row: string | null; pattern: Slot[]; parts: SlotParts; starts_on: IsoDate | null; ends_on: IsoDate | null;
  /** The written end date is implausible or unreadable: loaded open unless the admin decides 'keep'. */
  end_suspect: boolean; members: string[]; suggested: boolean; hash: string;
};
export type PlanTeacher = { row_id: string; ref: string | null; email: string | null; label: string; hash: string };
export type PlanPupil = { row_id: string; display_name: string | null; hash: string };
export type PlanRow = { row_id: string; hash: string };
export type PlanRoom = PlanRow & { branch_row: string | null };
export type LoadPlan = {
  version: 1; go_live: IsoDate; as_of: IsoDate; drift_from: IsoDate;
  classes: PlanClass[]; teachers: PlanTeacher[]; pupils: PlanPupil[];
  rooms: PlanRoom[]; branches: PlanRow[]; courses: PlanRow[]; clashes: PlanRow[];
};
export type Projection = { tabs: Tab[]; plan: LoadPlan; counts: Counts };

// The allow-listed columns (0-based), from the field map in MIGRATION_PLAN 7.9.
const C = { status: 2, teacher: 5, course: 6, start: 7, code: 8, days: 11, room: 17, time: 18, branch: 19, course2: 20, roster: 21, end: 25, startTime: 29, phone: 42 } as const;
const R = { pid: 1, answers: [2, 3, 4, 6, 7], childName: 7, englishName: 13 } as const;
const A = { email: 2, key: 6, email2: 42, phones: [3, 25, 49] } as const;
const F = { submitted: 4, label: 6, session: 8 } as const;
const USUAL_MINUTES: ReadonlySet<number> = new Set([60, 90, 120, 180]);
const DAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// A label that holds a link, an email or a run of 7+ digits (a phone) is never written (rule 12).
// A written date shows in the workbook only as the date read from it (YYYY-MM-DD), else '?' (Claude P3 #4): the
// written text itself never reaches the workbook.
const shownDate = (written: string) => { const text = written.trim(); return !text ? '' : parseDdMonyy(text) ?? '?'; };
/** A label shown in the workbook, or '' when it may hold a link, meeting ID, passcode or contact (rule 12). */
const shownLabel = (label: string) => holdsContact(label) ? '' : label;
// A code of the observed shape (1-2 letters and 2-3 digits) cannot hold a contact, so it is never withheld: pw12 and
// id101 are class codes (Claude 04:22 P3 #4).
const codeHoldsContact = (code: string) => !isCodeShape(code) && holdsContact(code);
const shownCode = (code: string) => codeHoldsContact(code) ? '' : code;
const SCHEDULE_PROBLEMS: readonly Code[] = ['weekday_derived', 'multi_day', 'pattern_missing', 'unusual_duration', 'start_date_suspect', 'end_date_suspect', 'slot_drift'];

const cell = (row: readonly string[], index: number) => (row[index] ?? '').trim();
/** A row ID from source text, keyed with the ref key (Claude P3 #5): a withheld label (a phone, a meeting ID) cannot be
 * found again by hashing guesses. Stable across runs with the one ref key. */
const keyedId = (key: Uint8Array, value: string) => createHmac('sha256', key).update(`algth:row-id:v1\u0000${value}`, 'utf8').digest('hex').slice(0, 12);
const hashOf = (value: object) => createHash('sha256').update(JSON.stringify(value), 'utf8').digest('hex').slice(0, 16);
/**
 * The parts of a class each decision tab depends on (review P3: a Sunday re-projection keeps the admin's decisions
 * where their inputs did not change). run/skip and code fixes follow the class itself; schedule fixes its schedule.
 * The previous run's values are recomputed from its load plan, keyed '<row_id>#running' and '<row_id>#schedule'.
 */
export const tabHashes = (row: Omit<PlanClass, 'hash' | 'members' | 'suggested' | 'room_row' | 'parts'> & { parts?: SlotParts }) => ({
  running: hashOf({ row_id: row.row_id, code: row.code, course_row: row.course_row, branch_row: row.branch_row, teacher_row: row.teacher_row,
    starts_on: row.starts_on, ends_on: row.ends_on }),
  schedule: hashOf({ row_id: row.row_id, pattern: row.pattern, parts: row.parts ?? null, starts_on: row.starts_on, ends_on: row.ends_on,
    end_suspect: row.end_suspect }),
});
const pidKey = (pid: string) => pid.normalize('NFC').trim().toUpperCase();
const dayNames = (days: readonly number[]) => days.map(day => DAY[day - 1]).join('+');
/** A keyed ref, or null when the ID cannot be one (too long, hidden characters): the row is flagged, the run goes on. */
const refOrNull = (kind: 'reg' | 'app' | 'tel', id: string, key: Uint8Array) => { try { return keyedRef(kind, id, key); } catch { return null; } };
function push<K, V>(map: Map<K, V[]>, key: K, value: V) {
  const list = map.get(key);
  if (list) list.push(value); else map.set(key, [value]);
}
/** Most common value; ties go to the first seen. */
function mode<T>(values: readonly T[]): T | undefined {
  const seen = new Map<T, number>();
  let best: T | undefined, bestCount = 0;
  for (const value of values) {
    const count = (seen.get(value) ?? 0) + 1;
    seen.set(value, count);
    if (count > bestCount) { best = value; bestCount = count; }
  }
  return best;
}

type Report = { date: IsoDate; minutes: number; weekday: number };
type Time = { start: number; minutes: number | null };
type ClassEntry = {
  rowId: string; code: string; codeProblem: Code | null; course: string; courseKey: string; level: CourseLevel | null;
  kind: SessionKind; start: IsoDate | null; writtenStart: string; end: IsoDate | null; writtenEnd: string; endSuspect: boolean;
  days: number[]; time: Time | null; room: string; roomKey: string; branch: string; branchKey: string; label: string;
  teacherRow: string | null; pids: string[]; hint: 'closed' | 'open' | 'unknown'; last: IsoDate | null; since: Report[];
  suggested: boolean; problems: Code[]; drift: { days: number[]; start: number; share: string } | null;
};

/** A class keyed by its own code: unique and of an observed shape. Every other row goes to the codes tab (7.7, rule 12). */
const keyedByCode = (entry: Pick<ClassEntry, 'codeProblem'>) => entry.codeProblem === null;
/** How other tabs refer to a class: its code, or its row ID when the code is missing, shared or odd. */
const reference = (entry: ClassEntry) => keyedByCode(entry) ? entry.code : entry.rowId;

export function project(inputs: Inputs, options: ProjectOptions, previous?: Previous): Projection {
  const { goLive, asOf, driftFrom, key } = options;
  const counts = new Counts();
  for (const role of ROLES) {
    checkLayout(role, inputs[role]);
    counts.add(`${role}.rows`, inputs[role].length - 1);
  }
  const classRows = inputs.classdb.slice(1);

  // Codes: a code on more than two rows is a placeholder; on two rows, a duplicate; an unobserved shape is odd.
  const codeCount = new Map<string, number>();
  for (const row of classRows) {
    const code = normalizeCode(cell(row, C.code));
    if (code) codeCount.set(code, (codeCount.get(code) ?? 0) + 1);
  }
  // Reports link to codes of the observed shape only (shared ones too, for the codes tab), so an odd code such as
  // "1" or "python" can never steal a report from a real class.
  const linkable = new Set([...codeCount.keys()].filter(isCodeShape));

  // Teaching Feedback, week 1: only the submission time, class label and class date and time are read (rule 11).
  const reports = new Map<string, Report[]>();
  for (const row of inputs.feedback.slice(1)) {
    const submitted = parseTimestamp(cell(row, F.submitted)).value;
    const session = submitted ? parseSessionTime(cell(row, F.session), submitted).value : null;
    const parts = session ? bangkokParts(session) : null;
    if (!parts) continue;
    // A class date after tomorrow (as of) is a typing slip: it must not count as the latest report (review P3).
    if (parts.date > addDays(asOf, 1)) { counts.add('reports.skipped'); continue; }
    const linked = new Set(codeTokens(cell(row, F.label)).filter(token => linkable.has(token)));
    if (linked.size !== 1) continue;
    push(reports, [...linked][0], parts);
    counts.add('feedback.linked');
  }

  // Teacher applications, joined by phone in memory only; phones never leave this function (rule 12).
  const applications = new Map<string, { key: string; email: string | null }[]>();
  for (const row of inputs.applications.slice(1)) {
    const appKey = cell(row, A.key);
    const email = [cell(row, A.email), cell(row, A.email2)].map(value => value.toLowerCase()).find(value => value.length <= 254 && EMAIL.test(value)) ?? null;
    const phones = new Set(A.phones.map(index => normalizePhone(cell(row, index))).filter((phone): phone is string => phone !== null));
    for (const phone of phones) push(applications, phone, { key: appKey, email });
  }
  const teacherFor = (phone: string | null) => {
    const unmatched = { rowId: phone ? refOrNull('tel', phone, key) : null, ref: null, email: null, problems: ['teacher_unmatched'] as Code[] };
    if (!phone) return unmatched;
    const apps = (applications.get(phone) ?? []).filter(app => app.key);
    const app = apps.at(-1), ref = app ? refOrNull('app', app.key, key) : null;
    if (!app || !ref) return unmatched;
    const problems: Code[] = [];
    if (new Set(apps.map(entry => pidKey(entry.key))).size > 1) problems.push('teacher_multiple_applications');
    if (!app.email) problems.push('teacher_no_login_email');
    return { rowId: ref, ref, email: app.email, problems };
  };

  // Registrations: rows that hold form answers, by student ID (rule 13: a display name only).
  const registrations = new Map<string, (readonly string[])[]>();
  for (const row of inputs.registrations.slice(1)) {
    const pid = cell(row, R.pid);
    if (pid && R.answers.some(index => cell(row, index))) push(registrations, pidKey(pid), row);
  }

  // Classes.
  const teachers = new Map<string, { ref: string | null; email: string | null; labels: string[]; classes: number; running: number; problems: Set<Code> }>();
  const entries: ClassEntry[] = [];
  const contentIds = new Map<string, number>();
  for (const row of classRows) {
    const code = normalizeCode(cell(row, C.code));
    const count = code ? codeCount.get(code)! : 0;
    const codeProblem: Code | null = !code ? 'missing_code' : count > 2 ? 'placeholder_code' : count === 2 ? 'duplicate_code' : !isCodeShape(code) ? 'code_shape' : null;
    // Dates: a written date that cannot be read, or a start outside 2010-2030 (a Buddhist 2-digit year read as 20yy),
    // is flagged and not used by the rules; an end that is unreadable, before the start or oddly far is treated as open.
    const writtenStart = cell(row, C.start), writtenEnd = cell(row, C.end);
    const parsedStart = parseDdMonyy(writtenStart), end = parseDdMonyy(writtenEnd);
    const start = parsedStart !== null && parsedStart >= '2010-01-01' && parsedStart <= '2030-12-31' ? parsedStart : null;
    const startSuspect = start === null && /\d/.test(writtenStart);
    const endSuspect = (end === null && /\d/.test(writtenEnd))
      || (end !== null && (end < '2020-01-01' || end > '2030-12-31' || (start !== null && (end < start || end > addDays(start, 731)))));
    let days = parseWeekdays(cell(row, C.days)), derived = false;
    if (!days.length && start) { days = [isoWeekday(start)]; derived = true; }
    const range = parseTimeRange(cell(row, C.time));
    const startOnly = range ? null : parseStartTime(cell(row, C.startTime));
    // K4 takes 15-480 minutes: a range outside that keeps its start but no length (pattern_missing).
    const time: Time | null = range ? { start: range.start, minutes: range.minutes >= 15 && range.minutes <= 480 ? range.minutes : null }
      : startOnly !== null ? { start: startOnly, minutes: null } : null;
    const course = cell(row, C.course) || cell(row, C.course2);
    const bothCourses = `${cell(row, C.course)} ${cell(row, C.course2)}`;
    const teacher = teacherFor(normalizePhone(cell(row, C.phone)));
    const hint = statusHint(cell(row, C.status));
    // A shared code's reports cannot tell its rows apart, so they count only for its rows started within the last year.
    const evidence = linkable.has(code) && (keyedByCode({ codeProblem }) || start === null || start >= addDays(asOf, -365)) ? reports.get(code) ?? [] : [];
    const last = evidence.reduce<IsoDate | null>((max, report) => max === null || report.date > max ? report.date : max, null);
    const ended = end !== null && !endSuspect && end < goLive;
    const startRecent = start !== null && start >= driftFrom;
    const suggested = !ended && hint !== 'closed' && ((last !== null && last >= addDays(asOf, -21)) || (start !== null && start >= addDays(goLive, -28)));
    // Shown when reported in the last 6 weeks, started recently, suggested, or open with an unreadable start.
    const candidate = (last !== null && last >= addDays(asOf, -42)) || startRecent || suggested || (startSuspect && !ended && hint !== 'closed');
    const problems: Code[] = [];
    if (codeProblem) problems.push(codeProblem);
    // An odd class code is shown on the codes tab: withheld and flagged when it may hold a contact (Claude P3 #3).
    if (code && codeHoldsContact(code)) problems.push('name_review');
    if (derived) problems.push('weekday_derived');
    if (days.length > 1) problems.push('multi_day');
    if (!days.length || !time || time.minutes === null) problems.push('pattern_missing');
    if (range && !USUAL_MINUTES.has(range.minutes)) problems.push('unusual_duration');
    if (startSuspect) problems.push('start_date_suspect');
    if (endSuspect) problems.push('end_date_suspect');
    if (ended) problems.push('class_ended');
    problems.push(...teacher.problems);
    // slot_drift: 3+ reports since the drift date and most of them off the recorded weekday or start (30 min).
    const since = keyedByCode({ codeProblem }) ? evidence.filter(report => report.date >= driftFrom) : [];
    let drift: ClassEntry['drift'] = null;
    if (since.length >= 3 && time && days.length) {
      const matching = since.filter(report => days.includes(report.weekday) && Math.abs(report.minutes - time.start) <= 30).length;
      if (matching * 2 < since.length) {
        // The suggestion (review P3): every weekday with at least a third of the reports (a multi-day class keeps its
        // days), else the most common one; and the start that the most of their reports fall within 30 minutes of.
        const perDay = new Map<number, number>();
        for (const report of since) perDay.set(report.weekday, (perDay.get(report.weekday) ?? 0) + 1);
        const frequent = [...perDay].filter(([, n]) => n * 3 >= since.length).map(([day]) => day).sort((a, b) => a - b);
        const suggestedDays = frequent.length ? frequent : [Number(mode(since.map(report => String(report.weekday))))];
        const onDays = since.filter(report => suggestedDays.includes(report.weekday));
        const near = (minutes: number) => onDays.filter(report => Math.abs(report.minutes - minutes) <= 30).length;
        const start = onDays.map(report => report.minutes).reduce((best, minutes) => near(minutes) > near(best) ? minutes : best, onDays[0].minutes);
        drift = { days: suggestedDays, start, share: `${near(start)} of ${since.length}` };
        problems.push('slot_drift');
      }
    }
    if (!candidate) {
      if (!keyedByCode({ codeProblem }) && !ended) counts.add('classes.hidden');
      continue;
    }
    // A unique, well-formed code keys the class; other rows get a content ID (allow-listed fields only).
    let rowId = `cls:${code}`;
    if (!keyedByCode({ codeProblem })) {
      const base = `row:${keyedId(key, JSON.stringify([code, writtenStart, writtenEnd, days, time, course, teacher.rowId]))}`;
      const seen = (contentIds.get(base) ?? 0) + 1;
      contentIds.set(base, seen);
      rowId = seen === 1 ? base : `${base}-${seen}`;
    }
    const rawLabel = cell(row, C.teacher), label = teacherLabelHoldsContact(rawLabel) ? '' : rawLabel;
    if (label !== rawLabel || teacherFullName(label)) problems.push('name_review');
    entries.push({
      rowId, code, codeProblem, course, courseKey: labelKey(course), level: suggestPayLevel(bothCourses), kind: suggestKind(bothCourses),
      start, writtenStart, end, writtenEnd, endSuspect, days, time, room: cell(row, C.room), roomKey: roomKey(cell(row, C.room)),
      branch: cell(row, C.branch), branchKey: labelKey(cell(row, C.branch)), label,
      teacherRow: teacher.rowId, pids: pidTokens(cell(row, C.roster)), hint, last, since, suggested, problems, drift,
    });
    if (teacher.rowId) {
      const entry = teachers.get(teacher.rowId) ?? { ref: teacher.ref, email: teacher.email, labels: [], classes: 0, running: 0, problems: new Set<Code>() };
      if (label) entry.labels.push(label);
      entry.classes++;
      if (suggested && keyedByCode({ codeProblem })) entry.running++;
      teacher.problems.forEach(problem => entry.problems.add(problem));
      if (problems.includes('name_review')) entry.problems.add('name_review');
      teachers.set(teacher.rowId, entry);
    }
  }
  counts.add('classes.candidates', entries.length);
  counts.add('classes.suggested', entries.filter(entry => entry.suggested).length);

  // Diff against the previous run and carried decisions.
  const diffOf = (rowId: string, hash: string) => {
    if (!previous) return '';
    const before = previous.hashes.get(rowId);
    const state = before === undefined ? 'new' : before === hash ? 'same' : 'changed';
    counts.add(state);
    return state;
  };
  const carriedDecisions = (tab: TabKey, rowId: string) => {
    const decisions = previous?.decisions[tab]?.get(rowId);
    if (decisions && Object.keys(decisions).length) { counts.add('carried'); return decisions; }
    return undefined;
  };
  const carried = (tab: TabKey, rowId: string, diff: string) => diff === 'same' ? carriedDecisions(tab, rowId) : undefined;
  const problemCells = (problems: Iterable<Code>) => {
    const list = [...new Set(problems)];
    list.forEach(problem => counts.add(`problems.${problem}`));
    return list.join(' ');
  };

  // The class codes of a group, so the admin can tell rows apart when their label is withheld (Claude 04:22 P3 #9):
  // the first 5 in order, then '+N'. A code that is withheld stays out.
  const codesOf = (group: ClassEntry[]) => {
    const list = [...new Set(group.map(entry => shownCode(entry.code)).filter(Boolean))].sort();
    return list.length > 5 ? `${list.slice(0, 5).join(' ')} +${list.length - 5}` : list.join(' ');
  };
  // Rooms, branches and courses: one row per normalized source label; the admin picks canonical names (rule 12).
  const labelRows = (tab: 'rooms' | 'branches' | 'courses', prefix: string, keyOf: (entry: ClassEntry) => string, missing: Code,
    planExtra: (group: ClassEntry[]) => Record<string, string | null> = () => ({})) => {
    const groups = new Map<string, ClassEntry[]>();
    for (const entry of entries) { const group = keyOf(entry); if (group) push(groups, group, entry); }
    const ids = new Map<string, string>(), plan: (PlanRow & Record<string, string | null>)[] = [], rows: Record<string, Cell>[] = [];
    for (const [source, group] of groups) {
      const extra = planExtra(group);
      const rowId = `${prefix}:${keyedId(key, `${tab}\u0000${source}`)}`, hash = hashOf({ row_id: rowId, ...extra }), diff = diffOf(rowId, hash);
      ids.set(source, rowId);
      plan.push({ row_id: rowId, ...extra, hash });
      const decisions = carried(tab, rowId, diff);
      const rawLabel = (tab === 'rooms' ? mode(group.map(entry => entry.room)) : tab === 'branches' ? mode(group.map(entry => entry.branch)) : mode(group.map(entry => entry.course))) ?? '';
      // Rule 12: a label that may hold a meeting link, ID, passcode or contact is withheld and flagged.
      const label = shownLabel(rawLabel), withheld = label !== rawLabel;
      // D4: a branch label that points at one of the four branches comes pre-filled; the admin confirms it.
      const suggestion = tab === 'branches' && !decisions ? suggestBranch(rawLabel) : null;
      const unmapped = !decisions?.[tab === 'rooms' ? 'room' : tab === 'branches' ? 'branch' : 'course'] && !suggestion;
      const flags: Code[] = [...(unmapped ? [missing] : []), ...(withheld ? ['name_review' as const] : [])];
      const row: Record<string, Cell> = { row_id: rowId, label, classes: group.length, codes: codesOf(group), problems: problemCells(flags), diff, ...decisions };
      if (suggestion) row.branch = suggestion;
      if (tab === 'rooms') row.branch = shownLabel(mode(group.map(entry => entry.branch)) ?? '');
      if (tab === 'courses') {
        const level = mode(group.map(entry => entry.level)) ?? null, kind = mode(group.map(entry => entry.kind)) ?? 'regular';
        Object.assign(row, { suggested_level: level ?? '', suggested_kind: kind });
        if (!decisions) Object.assign(row, { pay_level: level ?? '', kind });
      }
      rows.push(row);
    }
    counts.add(tab, rows.length);
    return { ids, plan, rows };
  };
  const branches = labelRows('branches', 'branch', entry => entry.branchKey, 'branch_unmapped');
  // A room is its label within a branch: "Room 1" at two branches is two rooms. Its branch row is the branches tab's.
  const roomOf = (entry: ClassEntry) => entry.roomKey ? `${entry.branchKey}|${entry.roomKey}` : '';
  const rooms = labelRows('rooms', 'room', roomOf, 'room_unmapped', group => ({ branch_row: branches.ids.get(group[0].branchKey) ?? null }));
  const courses = labelRows('courses', 'course', entry => entry.courseKey, 'course_unmapped');

  // Pupils on candidate rosters, one row each, keyed by the keyed ref of the student ID (K11). An ID that cannot be a
  // ref is skipped and counted, never a reason to stop the run.
  const pupils = new Map<string, { name: string | null; problems: Code[]; classes: string[]; running: boolean }>();
  const membersOf = (entry: ClassEntry) => [...new Set(entry.pids.flatMap(pid => {
    const rowId = refOrNull('reg', pid, key);
    if (!rowId) { counts.add('pupils.skipped'); return []; }
    const running = entry.suggested && keyedByCode(entry);
    const existing = pupils.get(rowId);
    if (existing) { existing.classes.push(reference(entry)); existing.running ||= running; return [rowId]; }
    const rows = registrations.get(pidKey(pid)) ?? [];
    const names = rows.map(row => displayName(cell(row, R.childName), cell(row, R.englishName)));
    const chosen = names.at(-1);
    const problems: Code[] = [];
    if (!rows.length) problems.push('pupil_unregistered');
    if (rows.length > 1) problems.push('pupil_duplicate_registration');
    if (chosen && (chosen.review || !chosen.name)) problems.push('name_review');
    pupils.set(rowId, { name: chosen?.name ?? null, problems, classes: [reference(entry)], running });
    return [rowId];
  }))];   // two spellings of one student ID are one member

  // Classes: the load plan entry, then the running (or codes) row and, when needed, a schedule row.
  const planClasses: PlanClass[] = [], running: Record<string, Cell>[] = [], codes: Record<string, Cell>[] = [], schedule: Record<string, Cell>[] = [];
  for (const entry of entries) {
    const pattern: Slot[] = entry.time?.minutes != null ? entry.days.map(day => ({ day, start: formatHm(entry.time!.start), minutes: entry.time!.minutes! })) : [];
    const parts: SlotParts = { days: entry.days, start: entry.time ? formatHm(entry.time.start) : null, minutes: entry.time?.minutes ?? null };
    const members = membersOf(entry);
    counts.add('memberships', members.length);
    const plan = {
      row_id: entry.rowId, code: keyedByCode(entry) ? entry.code : '',
      course_row: courses.ids.get(entry.courseKey) ?? null, branch_row: branches.ids.get(entry.branchKey) ?? null,
      room_row: rooms.ids.get(roomOf(entry)) ?? null, teacher_row: entry.teacherRow, pattern, parts,
      starts_on: entry.start, ends_on: entry.end, end_suspect: entry.endSuspect, members, suggested: entry.suggested,
    };
    const hash = hashOf(plan), diff = diffOf(entry.rowId, hash), sections = tabHashes(plan);
    // A class's decisions carry per tab: its run/skip and code fix while the class is the same, its schedule fixes while
    // its schedule is the same, even when something else about it changed.
    const carriedFor = (tab: TabKey, part: 'running' | 'schedule') =>
      previous?.hashes.get(`${entry.rowId}#${part}`) === sections[part] ? carriedDecisions(tab, entry.rowId) : undefined;
    planClasses.push({ ...plan, hash });
    const shared = {
      row_id: entry.rowId, code: shownCode(entry.code), course: shownLabel(entry.course), branch: shownLabel(entry.branch), teacher: entry.label,
      days: dayNames(entry.days), start: entry.time ? formatHm(entry.time.start) : '', starts_on: shownDate(entry.writtenStart),
      ends_on: shownDate(entry.writtenEnd), suggested: entry.suggested ? 'yes' : 'no', diff,
    };
    // A schedule row while a schedule problem exists, or while the admin's fixes from the previous run still apply;
    // codes-tab rows get one too, so a class the admin runs with a code fix can have its schedule fixed.
    const scheduleProblems = entry.problems.filter(problem => SCHEDULE_PROBLEMS.includes(problem));
    const fixes = carriedFor('schedule', 'schedule');
    if (scheduleProblems.length || fixes) {
      schedule.push({
        row_id: entry.rowId, code: shownCode(entry.code), days: dayNames(entry.days), start: entry.time ? formatHm(entry.time.start) : '',
        minutes: entry.time?.minutes ?? '', starts_on: shownDate(entry.writtenStart), ends_on: shownDate(entry.writtenEnd), problems: scheduleProblems.join(' '),
        drift_days: entry.drift ? entry.drift.days.map(day => DAY[day - 1]).join('+') : '', drift_start: entry.drift ? formatHm(entry.drift.start) : '',
        drift_share: entry.drift?.share ?? '', diff, ...fixes,
      });
    }
    if (!keyedByCode(entry)) {
      codes.push({ ...shared, problems: problemCells(entry.problems), decision: 'skip', ...carriedFor('codes', 'running') });
      continue;
    }
    running.push({
      ...shared, room: shownLabel(entry.room), minutes: entry.time?.minutes ?? '', last_report: entry.last ?? '', reports_since: entry.since.length,
      status_hint: entry.hint, problems: problemCells(entry.problems), decision: entry.suggested ? 'run' : 'skip', ...carriedFor('running', 'running'),
    });
  }

  // Teachers of candidate classes: email and label only, never phones (rule 12). 'load' is pre-filled only for a
  // teacher of a suggested running class (rule 14: teachers of confirmed running classes only).
  const planTeachers: PlanTeacher[] = [], teacherRows: Record<string, Cell>[] = [];
  for (const [rowId, teacher] of teachers) {
    const label = mode(teacher.labels) ?? '';
    const hash = hashOf({ row_id: rowId, ref: teacher.ref, email: teacher.email, label }), diff = diffOf(rowId, hash);
    planTeachers.push({ row_id: rowId, ref: teacher.ref, email: teacher.email, label, hash });
    teacherRows.push({
      row_id: rowId, label, email: teacher.email ?? '', classes: teacher.classes, problems: problemCells(teacher.problems), diff,
      decision: teacher.email && teacher.running && !teacher.problems.size ? 'load' : '', ...carried('teachers', rowId, diff),
    });
  }
  counts.add('teachers', teacherRows.length);

  const planPupils: PlanPupil[] = [], rosterRows: Record<string, Cell>[] = [];
  for (const [rowId, pupil] of pupils) {
    const hash = hashOf({ row_id: rowId, display_name: pupil.name }), diff = diffOf(rowId, hash);
    planPupils.push({ row_id: rowId, display_name: pupil.name, hash });
    rosterRows.push({
      row_id: rowId, display_name: pupil.name ?? '', classes: pupil.classes.join(' '), problems: problemCells(pupil.problems), diff,
      decision: pupil.running && !pupil.problems.length ? 'load' : '', ...carried('roster', rowId, diff),
    });
  }
  counts.add('pupils', rosterRows.length);

  // Weekly teacher and room clashes among suggested classes, over their own date ranges from go-live.
  const planClashes: PlanRow[] = [], clashRows: Record<string, Cell>[] = [];
  const active = entries.filter(entry => entry.suggested && keyedByCode(entry) && entry.time?.minutes != null)
    .sort((a, b) => a.code < b.code ? -1 : a.code > b.code ? 1 : 0);
  const span = (entry: ClassEntry) => ({ from: entry.start && entry.start > goLive ? entry.start : goLive, to: entry.end && !entry.endSuspect ? entry.end : '9999-12-31' });
  for (let i = 0; i < active.length; i++) for (let j = i + 1; j < active.length; j++) {
    const a = active[i], b = active[j], wa = span(a), wb = span(b);
    if (wa.from > wb.to || wb.from > wa.to) continue;
    const aStart = a.time!.start, aEnd = aStart + a.time!.minutes!, bStart = b.time!.start, bEnd = bStart + b.time!.minutes!;
    if (!(aStart < bEnd && bStart < aEnd)) continue;
    for (const day of a.days.filter(day => b.days.includes(day))) {
      const types = [a.teacherRow && a.teacherRow === b.teacherRow ? 'teacher' : '', roomOf(a) && roomOf(a) === roomOf(b) ? 'room' : ''].filter(Boolean);
      for (const type of types) {
        const rowId = `clash:${keyedId(key, JSON.stringify([a.rowId, b.rowId, type, day]))}`, hash = hashOf({ row_id: rowId }), diff = diffOf(rowId, hash);
        planClashes.push({ row_id: rowId, hash });
        clashRows.push({ row_id: rowId, type, code_a: a.code, code_b: b.code, day: DAY[day - 1], start_a: formatHm(aStart), end_a: formatHm(aEnd), start_b: formatHm(bStart), end_b: formatHm(bEnd), diff });
      }
    }
  }
  counts.add('clashes', clashRows.length);

  const tab = (name: TabKey, rows: Record<string, Cell>[]): Tab => ({ ...TABS[name], rows });
  const tabs = [tab('running', running), tab('codes', codes), tab('teachers', teacherRows), tab('rooms', rooms.rows), tab('branches', branches.rows),
    tab('courses', courses.rows), tab('schedule', schedule), tab('clashes', clashRows), tab('roster', rosterRows)];
  counts.add('tabs', tabs.length);
  const plan: LoadPlan = {
    version: 1, go_live: goLive, as_of: asOf, drift_from: driftFrom, classes: planClasses, teachers: planTeachers, pupils: planPupils,
    rooms: rooms.plan as PlanRoom[], branches: branches.plan, courses: courses.plan, clashes: planClashes,
  };
  return { tabs, plan, counts };
}
