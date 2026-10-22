import { denseBranchIdentity, type DenseDayEntry, type DenseDayInput } from '../denseDayModel';
import { safeRoom } from '../dayLanesModel';
import { calendarWeek, isCalendarDate } from '../weekCalendarModel';
import { buildRoomBoard, isActionableIssue, type BoardIssue } from './roomBoardModel';
import { inBranchScope, toBranchKeys, type BranchKeys } from './branchCompareModel';

export interface PeriodCounts {
  overlap: number;
  cover: number;
  cancelled: number;
  shared: number;
  permitted: number;
  mixed: number;
  approved: number;
  /** All review items, including neutral shared/permitted overlaps. */
  total: number;
  actionable: number;
}
export interface PeriodDay {
  date: string;
  supported: boolean;
  /** True only for a completely loaded Bangkok day, not merely a supported date. */
  available: boolean;
  records: number | null;
  counts: PeriodCounts | null;
  issues: BoardIssue[];
  primaryIssueId: string | null;
  agenda: DenseDayEntry[];
  /** Scheduled meetings intersecting each hour, 00:00 through 23:00. */
  heat: number[];
  /** Busiest hour against active rooms in scope; null when the day is not loaded or no room is in scope. */
  workload: { level: WorkloadLevel; peak: number; rooms: number } | null;
  /** Teacher overlaps plus cover gaps: a prompt to choose a teacher, never an automatic reassignment. */
  teacherSwitch: number | null;
}
export type WorkloadLevel = 'free' | 'quiet' | 'busy' | 'veryBusy';
/** 0 free, up to 1/3 of rooms quiet, up to 2/3 busy, above 2/3 very busy. */
export const workloadLevel = (peak: number, rooms: number): WorkloadLevel =>
  peak === 0 ? 'free' : peak * 3 <= rooms ? 'quiet' : peak * 3 <= rooms * 2 ? 'busy' : 'veryBusy';

export type WeekendBalanceStatus = 'quiet' | 'overloaded' | 'satHeavy' | 'sunHeavy' | 'balanced';

export interface WeekendBalance {
  sat: number;
  sun: number;
  total: number;
  status: WeekendBalanceStatus;
}

/** Classifies weekend workload balance across Saturday and Sunday. */
export function calculateWeekendBalance(sat: number, sun: number): WeekendBalance {
  const total = sat + sun;
  let status: WeekendBalanceStatus = 'balanced';
  if (total === 0) {
    status = 'quiet';
  } else if (total >= 8) {
    status = 'overloaded';
  } else if (sat >= 3 && (sun === 0 || sat >= sun * 2)) {
    status = 'satHeavy';
  } else if (sun >= 3 && (sat === 0 || sun >= sat * 2)) {
    status = 'sunHeavy';
  }
  return { sat, sun, total, status };
}

export interface PeriodRow {
  id: string;
  name: string;
  branch: { key: string; name: string };
  cells: { date: string; records: number | null; issueCount: number | null; actionableCount: number | null; approvedCount: number | null }[];
  weekendBalance?: WeekendBalance;
}
export interface PeriodBoard {
  days: PeriodDay[];
  rows: PeriodRow[];
  branches: { key: string; name: string }[];
  maxCellCount: number;
}
export interface PeriodOptions {
  view: 'week' | 'month';
  allSessions?: DenseDayInput['sessions'];
  branchKey?: string | BranchKeys;
  lens?: 'rooms' | 'teachers';
  coverage?: { from: string; to: string };
  unavailable?: boolean;
}
const DAY = 86_400_000;

/** Preview-only projection. Loaded records are distinct from unknown dates;
 * authorized hidden meetings remain conflict context, never visible totals. */
export function buildPeriodBoard(input: DenseDayInput, options: PeriodOptions): PeriodBoard {
  if (!isCalendarDate(input.selectedDate)) throw new RangeError('Invalid calendar date');
  const year = Number(input.selectedDate.slice(0, 4)), month = Number(input.selectedDate.slice(5, 7));
  const dates = options.view === 'week' ? calendarWeek(input.selectedDate).days
    : Array.from({ length: new Date(Date.UTC(year, month, 0)).getUTCDate() }, (_, index) => ({
      date: `${input.selectedDate.slice(0, 7)}-${String(index + 1).padStart(2, '0')}`, available: true,
    }));
  const from = Date.parse(options.coverage?.from ?? ''), to = Date.parse(options.coverage?.to ?? '');
  const lens = options.lens ?? 'rooms', branch = toBranchKeys(options.branchKey);
  const definitions = new Map<string, Omit<PeriodRow, 'cells'>>();
  const dailyRows = new Map<string, Map<string, { records: number; issueCount: number; actionableCount: number; approvedCount: number }>>();
  // Room choices remain available even when the period has no meetings.
  const branches = new Map<string, { key: string; name: string }>();
  let scopeRooms = 0;
  for (const room of input.rooms) {
    const identity = denseBranchIdentity(safeRoom(room).branch);
    branches.set(identity.key, identity);
    if (room.active !== false && inBranchScope(branch, identity.key)) scopeRooms++;
    if (lens === 'rooms' && room.active !== false && inBranchScope(branch, identity.key))
      definitions.set(String(room.id), { id: String(room.id), name: safeRoom(room).name, branch: identity });
  }
  const days = dates.map(({ date, available: supported }): PeriodDay => {
    const midnight = Date.parse(`${date}T00:00:00+07:00`);
    const available = supported && !options.unavailable && Number.isFinite(from) && Number.isFinite(to)
      && from <= midnight && to >= midnight + DAY;
    if (!available) return { date, supported, available: false, records: null, counts: null, issues: [], primaryIssueId: null, agenda: [], heat: [], workload: null, teacherSwitch: null };
    const dayInput = { ...input, selectedDate: date };
    const display = buildRoomBoard(dayInput, lens, branch);
    const context = options.allSessions && options.allSessions !== input.sessions
      ? buildRoomBoard({ ...dayInput, sessions: options.allSessions }, lens, branch) : display;
    const agenda = display.rows.flatMap(row => row.meetings.map(meeting => meeting.entry))
      .sort((a, b) => Date.parse(a.session.starts_at) - Date.parse(b.session.starts_at) || String(a.session.id).localeCompare(String(b.session.id)));
    const visible = new Set(agenda.map(entry => entry.session.id));
    const issues = context.issues.filter(issue => issue.entries.some(entry => visible.has(entry.session.id)))
      .sort((a, b) => Number(isActionableIssue(b)) - Number(isActionableIssue(a)) || a.start - b.start || a.id.localeCompare(b.id));
    const counts: PeriodCounts = {
      overlap: issues.filter(issue => issue.kind === 'teacher').length,
      cover: issues.filter(issue => issue.kind === 'cover').length,
      shared: issues.filter(issue => issue.kind === 'shared').length,
      permitted: issues.filter(issue => issue.kind === 'permitted').length,
      mixed: issues.filter(issue => issue.kind === 'mixed').length,
      approved: issues.filter(issue => !isActionableIssue(issue)).length,
      cancelled: agenda.filter(entry => entry.session.status === 'cancelled').length,
      total: issues.length, actionable: issues.filter(isActionableIssue).length,
    };
    const cells = new Map<string, { records: number; issueCount: number; actionableCount: number; approvedCount: number }>();
    for (const row of display.rows) {
      definitions.set(row.id, { id: row.id, name: row.name, branch: row.branch });
      const ids = new Set(row.meetings.map(meeting => meeting.entry.session.id));
      const rowIssues = issues.filter(issue => issue.entries.some(entry => ids.has(entry.session.id)));
      cells.set(row.id, { records: ids.size, issueCount: rowIssues.length, actionableCount: rowIssues.filter(isActionableIssue).length,
        approvedCount: rowIssues.filter(issue => !isActionableIssue(issue)).length });
    }
    for (const entry of agenda) branches.set(entry.branchKey, { key: entry.branchKey, name: entry.branchName });
    dailyRows.set(date, cells);
    const live = agenda.filter(entry => entry.session.status === 'scheduled');
    const heat = Array.from({ length: 24 }, (_, hour) => live.filter(entry =>
      Date.parse(entry.session.starts_at) < midnight + (hour + 1) * 3_600_000
      && Date.parse(entry.session.ends_at) > midnight + hour * 3_600_000).length);
    return { date, supported, available, records: agenda.length, counts, issues,
      primaryIssueId: issues.find(isActionableIssue)?.id ?? null, agenda, heat,
      workload: scopeRooms ? { level: workloadLevel(Math.max(0, ...heat), scopeRooms), peak: Math.max(0, ...heat), rooms: scopeRooms } : null,
      teacherSwitch: counts.overlap + counts.cover };
  });
  const rows = [...definitions.values()].sort((a, b) => a.branch.name.localeCompare(b.branch.name)
    || a.name.localeCompare(b.name, undefined, { numeric: true }) || a.id.localeCompare(b.id)).map(row => {
    const cells = days.map(day => ({ date: day.date,
      records: day.available ? dailyRows.get(day.date)?.get(row.id)?.records ?? 0 : null,
      issueCount: day.available ? dailyRows.get(day.date)?.get(row.id)?.issueCount ?? 0 : null,
      actionableCount: day.available ? dailyRows.get(day.date)?.get(row.id)?.actionableCount ?? 0 : null,
      approvedCount: day.available ? dailyRows.get(day.date)?.get(row.id)?.approvedCount ?? 0 : null,
    }));
    let weekendBalance: WeekendBalance | undefined;
    if (lens === 'teachers') {
      let sat = 0;
      let sun = 0;
      for (const cell of cells) {
        if (cell.records !== null) {
          const dayOfWeek = new Date(`${cell.date}T12:00:00+07:00`).getUTCDay();
          if (dayOfWeek === 6) sat += cell.records;
          else if (dayOfWeek === 0) sun += cell.records;
        }
      }
      weekendBalance = calculateWeekendBalance(sat, sun);
    }
    return { ...row, cells, weekendBalance };
  });
  return { days, rows, branches: [...branches.values()].sort((a, b) => a.name.localeCompare(b.name)),
    maxCellCount: Math.max(0, ...rows.flatMap(row => row.cells.map(cell => cell.records ?? 0))) };
}
