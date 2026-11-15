/**
 * Class setup wizard rules (P4 + P4·B), kept out of the screen so each rule is tested on its own.
 * Seams: wizardMeetings (the four schedule modes), defaultWizardDraft, stepProblems, meetingClashes,
 * saveWizardDraft / readWizardDraft, payPreview. The screen only calls these.
 */
import { meetingSpan } from '../bookingRoomUse';
import { confirmedCourseRate, coursePayDraft } from '../coursePayDefaults';
import type { OperationalCourse } from '../operationalCourses';
import type { Row } from '../useOps';
import type { MeetingDraft } from '../irregularBookingModel';
import { setupAvailability, type SetupAvailability, type SetupRoomUse } from './guidedSetupScheduleModel';

export type WizardMode = 'weekly' | 'oneDay' | 'intensive' | 'flexible';
/** A pupil's own fixed weekly time (0 = Sunday). */
export interface FlexSlot { weekday: number; time: string; minutes: number }
export interface WizardSchedule {
  mode: WizardMode;
  /** Weekly: first possible day. One day: the date. Intensive: first day. */
  startDate: string;
  /** Weekly and intensive: which weekdays count (0 = Sunday). */
  weekdays: number[];
  /** Weekly: number of meetings. Intensive: number of teaching days. */
  count: number;
  time: string;
  minutes: number;
  /** Intensive: meetings on each day. */
  perDay: number;
  /** Intensive: break between meetings on the same day. */
  gapMinutes: number;
  /** Flexible: each pupil's own fixed time. */
  slots: FlexSlot[];
  /** Days with no class (holidays); weekly and intensive move past them. */
  skipDates: string[];
}
export interface WizardMeeting { day: string; time: string; minutes: number }

const DAY_MS = 86_400_000;
export const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
const weekday = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay();

/** Matches the 60-meeting limit the booking hand-off accepts. */
export const MAX_WIZARD_MEETINGS = 60;
export const MIN_MINUTES = 15, MAX_MINUTES = 480;
/** How far ahead a plan may reach looking for its days (a year plus room for holidays). */
const SEARCH_DAYS = 400;
export const validDay = (day: string) => /^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isFinite(Date.parse(`${day}T00:00:00Z`))
  && new Date(`${day}T00:00:00Z`).toISOString().slice(0, 10) === day;
export const validTime = (time: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
export const validMinutes = (minutes: number) => Number.isInteger(minutes) && minutes >= MIN_MINUTES && minutes <= MAX_MINUTES;

/** The days a weekly or intensive plan teaches on: chosen weekdays from startDate, holidays skipped. */
function teachingDays(s: WizardSchedule, count: number): string[] {
  if (!validDay(s.startDate) || !Number.isInteger(count) || count < 1) return [];
  const skip = new Set(s.skipDates), days: string[] = [];
  // One weekday and 60 meetings needs 60 weeks (420 days), more than SEARCH_DAYS: the window grows with the count and the
  // days off, so a full Weekly plan is found instead of read as "no meetings" (gate b8e9dcd0 code 9).
  const limit = Math.max(SEARCH_DAYS, (count + skip.size + 1) * 7);
  for (let i = 0, day = s.startDate; i < limit && days.length < count; i++, day = addDays(day, 1)) {
    if (s.weekdays.includes(weekday(day)) && !skip.has(day)) days.push(day);
  }
  return days.length === count ? days : [];
}

/** Flexible: `count` is weeks; each distinct slot meets once a week from startDate. */
function flexibleMeetings(s: WizardSchedule): WizardMeeting[] {
  const slots = [...new Map(s.slots.map(slot => [`${slot.weekday}|${slot.time}|${slot.minutes}`, slot])).values()];
  if (!slots.length || !validDay(s.startDate) || !Number.isInteger(s.count) || s.count < 1
    || slots.some(slot => !Number.isInteger(slot.weekday) || slot.weekday < 0 || slot.weekday > 6 || !validTime(slot.time) || !validMinutes(slot.minutes))) return [];
  const skip = new Set(s.skipDates), out: WizardMeeting[] = [];
  for (let i = 0; i < s.count * 7; i++) {
    const day = addDays(s.startDate, i);
    if (skip.has(day)) continue;
    for (const slot of slots.filter(slot => slot.weekday === weekday(day)).sort((a, b) => a.time.localeCompare(b.time))) out.push({ day, time: slot.time, minutes: slot.minutes });
  }
  return out.length <= MAX_WIZARD_MEETINGS ? out : [];
}

export function wizardMeetings(s: WizardSchedule): WizardMeeting[] {
  if (s.mode === 'flexible') return flexibleMeetings(s);
  if (!validTime(s.time) || !validMinutes(s.minutes)) return [];
  // One day has no days off: those kept from another mode wait in the draft and never remove the picked day (gate 2dbc910e C/D).
  if (s.mode === 'oneDay') return validDay(s.startDate) ? [{ day: s.startDate, time: s.time, minutes: s.minutes }] : [];
  if (s.mode === 'intensive') {
    if (!Number.isInteger(s.perDay) || s.perDay < 1 || s.perDay > MAX_PER_DAY || !Number.isInteger(s.gapMinutes) || s.gapMinutes < 0 || s.gapMinutes > MAX_GAP
      || s.count * s.perDay > MAX_WIZARD_MEETINGS) return [];
    const start = toMinutes(s.time);
    const times = Array.from({ length: s.perDay }, (_, i) => start + i * (s.minutes + s.gapMinutes));
    if (times.at(-1)! + s.minutes > 24 * 60) return [];
    return teachingDays(s, s.count).flatMap(day => times.map(t => ({ day, time: fromMinutes(t), minutes: s.minutes })));
  }
  if (s.count > MAX_WIZARD_MEETINGS) return [];
  return teachingDays(s, s.count).map(day => ({ day, time: s.time, minutes: s.minutes }));
}
export const MAX_PER_DAY = 4, MAX_GAP = 240;

/** The four steps on the rail: Course & campus, Schedule, Teacher, Pay & confirm. */
export const WIZARD_STEPS = ['course', 'schedule', 'teacher', 'confirm'] as const;
export type WizardStep = 0 | 1 | 2 | 3;
export type LearningPlatform = 'ours' | 'algonova';
export interface WizardDraft { step: WizardStep; courseId: string; campus: string; name: string; code: string; platform: LearningPlatform; teacherId: string; roomId: string; schedule: WizardSchedule }
export const MAX_NAME = 100, MAX_CODE = 40;
const validName = (name: string) => !!name.trim() && name.trim().length <= MAX_NAME && !/[\u0000-\u001f\u007f-\u009f]/.test(name);

/** A name the admin can keep or change: course · weekday time (weekly) or course · date. weekdayNames is i18n, Sunday first. */
export function suggestedClassName(courseName: string, s: WizardSchedule, weekdayNames: readonly string[]): string {
  const when = s.mode === 'weekly' && s.weekdays.length ? `${s.weekdays.map(d => weekdayNames[d]).join('/')} ${s.time}` : s.startDate;
  return `${courseName.trim()} · ${when}`.slice(0, MAX_NAME);
}

/** The school runs on Bangkok time (UTC+7, no daylight saving). */
export const bangkokToday = (now: Date) => new Date(now.getTime() + 7 * 3_600_000).toISOString().slice(0, 10);
/** Today's date and the clock time (HH:MM) in Bangkok, read at the moment of a press (gate 5755dbf1 L1). */
export function bangkokClock(now: Date): { day: string; time: string } {
  const iso = new Date(now.getTime() + 7 * 3_600_000).toISOString();
  return { day: iso.slice(0, 10), time: iso.slice(11, 16) };
}
/** True when the plan has a meeting today that has already started. */
export function hasPastMeeting(s: WizardSchedule, today: string, nowTime: string): boolean {
  return wizardMeetings(s).some(m => m.day === today && m.time < nowTime);
}
/** First day for a reopened draft whose untouched first day has passed: today, or tomorrow when a meeting today
 * would already have started (gate 5755dbf1 L2). */
export function freshStartDay(s: WizardSchedule, today: string, nowTime: string): string {
  return hasPastMeeting({ ...s, startDate: today }, today, nowTime) ? addDays(today, 1) : today;
}
/** Intensive: the last meeting of the day ends after midnight (gate 5755dbf1 L7). */
export function endsAfterMidnight(s: WizardSchedule): boolean {
  if (s.mode !== 'intensive' || !validTime(s.time) || !Number.isInteger(s.perDay) || s.perDay < 1) return false;
  return toMinutes(s.time) + (s.perDay - 1) * (s.minutes + s.gapMinutes) + s.minutes > 24 * 60;
}
/** Usual length when a course names no session count (operational_courses has none). */
export const DEFAULT_MEETINGS = 4;

/** Problem codes are i18n keys under `classWizard.problem.*`. */
export type WizardProblem = 'pickCourse' | 'pickCampus' | 'nameMissing' | 'codeTooLong' | 'noMeetings' | 'pickTeacher' | 'teacherNotOnCourse' | 'teacherClash' | 'timetableNotChecked';
/** allowedTeachers: null = any teacher (course not restricted). clashCount: from meetingClashes.
 * checked: false while the timetable is loading or failed (default true). */
export interface StepContext { allowedTeachers: string[] | null; clashCount: number; checked?: boolean }

/** What stops Next on this step; on the last step, everything that stops Create. */
export function stepProblems(draft: WizardDraft, step: WizardStep, ctx: StepContext): WizardProblem[] {
  const out: WizardProblem[] = [];
  if (step === 0 || step === 3) {
    if (!draft.courseId) out.push('pickCourse');
    if (!draft.campus.trim()) out.push('pickCampus');
    if (!validName(draft.name)) out.push('nameMissing');
    if (draft.code.trim().length > MAX_CODE) out.push('codeTooLong');
  }
  if ((step === 1 || step === 3) && !wizardMeetings(draft.schedule).length) out.push('noMeetings');
  if (step === 2 || step === 3) {
    if (!draft.teacherId) out.push('pickTeacher');
    else if (ctx.allowedTeachers && !ctx.allowedTeachers.includes(draft.teacherId)) out.push('teacherNotOnCourse');
    else if (ctx.clashCount > 0) out.push('teacherClash');
    else if (ctx.checked === false) out.push('timetableNotChecked');
  }
  return out;
}

export interface MeetingClash { day: string; time: string; teacher: boolean; room: boolean }
/** Checks every meeting against booked rooms and teachers (setupAvailability) and against the plan's own
 * earlier meetings. Never reports 'clear' while loading, after a failed load, or on rows without a teacher. */
export function meetingClashes(uses: readonly SetupRoomUse[] | undefined, meetings: readonly WizardMeeting[], teacherId: string, roomId: string, ready: boolean, failed = false)
  : { state: SetupAvailability; clashes: MeetingClash[] } {
  if (!ready || !uses) return { state: failed ? 'unavailable' : 'checking', clashes: [] };
  const clashes: MeetingClash[] = [];
  let checking = false;
  meetings.forEach((meeting, i) => {
    const found = setupAvailability(uses, meeting.day, { time: meeting.time, minutes: meeting.minutes, roomId }, teacherId, true);
    if (found.state === 'checking') checking = true;
    const span = meetingSpan(meeting);
    const ownOverlap = !!span && meetings.slice(0, i).some(other => { const o = meetingSpan(other); return !!o && o.start < span.end && o.end > span.start; });
    const teacher = found.teacher === 'clash' || ownOverlap, room = !!roomId && (found.busyRoomIds.has(roomId) || ownOverlap);
    if (teacher || room) clashes.push({ day: meeting.day, time: meeting.time, teacher, room });
  });
  return { state: clashes.length ? 'clash' : checking ? 'checking' : 'clear', clashes };
}

/** The rows the existing chosen-date booking plan takes after Create (onCreated(id, true, rows)). */
export const wizardBookingRows = (draft: WizardDraft): MeetingDraft[] =>
  wizardMeetings(draft.schedule).map(m => ({ ...m, teacher: draft.teacherId, room: draft.roomId }));

export interface PayLine { each: number; minutes: number; count: number }
export interface PayPreview { state: 'ready' | 'noCourse' | 'noPayKind' | 'noRate' | 'noMeetings'; count: number; total: number | null; lines: PayLine[]; rateFrom: string }
const round2 = (value: number) => Math.round(value * 100) / 100;
/** Base pay per meeting from confirmed SalaryRevision rows (confirmedCourseRate), scaled by length the way
 * packages/pay computeSessionPay does and rounded per meeting. Bonuses depend on the day's attendance, so they are left out. */
export function payPreview(course: OperationalCourse | undefined, rates: Row[], meetings: readonly WizardMeeting[]): PayPreview {
  const none = (state: PayPreview['state']): PayPreview => ({ state, count: meetings.length, total: null, lines: [], rateFrom: '' });
  if (!course) return none('noCourse');
  if (!course.default_pay_kind) return none('noPayKind');
  if (!meetings.length) return none('noMeetings');
  const draft = coursePayDraft(course), lines: PayLine[] = [];
  let total = 0, rateFrom = '';
  for (const meeting of meetings) {
    const rate = confirmedCourseRate(draft, rates, meeting.day);
    if (!rate) return none('noRate');
    const each = round2(Number(rate.amount) * meeting.minutes / rate.per_minutes);
    total += each;
    if (rate.valid_from > rateFrom) rateFrom = rate.valid_from;
    const line = lines.find(l => l.each === each && l.minutes === meeting.minutes);
    if (line) line.count++; else lines.push({ each, minutes: meeting.minutes, count: 1 });
  }
  return { state: 'ready', count: meetings.length, total: round2(total), lines, rateFrom };
}

/** Draft recovery: IDs and schedule only (no names, no secrets), per person, kept 7 days. */
export type DraftStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const DRAFT_TTL = 7 * DAY_MS;
const draftKey = (actorKey: string) => `class-wizard-draft:${actorKey}`;
const MODES: readonly WizardMode[] = ['weekly', 'oneDay', 'intensive', 'flexible'];
const isStr = (v: unknown): v is string => typeof v === 'string';
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isDay = (v: unknown) => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 6;

/** Rebuilds a draft from unknown JSON with only known fields, or null when anything is off. */
function cleanDraft(raw: unknown): WizardDraft | null {
  const d = raw as Partial<WizardDraft> | null, s = d?.schedule as Partial<WizardSchedule> | undefined;
  if (!d || ![0, 1, 2, 3].includes(d.step as number) || ![d.courseId, d.campus, d.name, d.code, d.teacherId, d.roomId].every(isStr)
    || !['ours', 'algonova'].includes(d.platform as string) || !s
    || !MODES.includes(s.mode as WizardMode) || !isStr(s.startDate) || !isStr(s.time) || ![s.count, s.minutes, s.perDay, s.gapMinutes].every(isNum)
    || !Array.isArray(s.weekdays) || !s.weekdays.every(isDay) || !Array.isArray(s.skipDates) || !s.skipDates.every(isStr)
    || !Array.isArray(s.slots) || !s.slots.every(slot => slot && isDay(slot.weekday) && isStr(slot.time) && isNum(slot.minutes))) return null;
  return { step: d.step as WizardStep, courseId: d.courseId!, campus: d.campus!, name: d.name!, code: d.code!, platform: d.platform!, teacherId: d.teacherId!, roomId: d.roomId!,
    schedule: { mode: s.mode!, startDate: s.startDate, weekdays: [...s.weekdays], count: s.count!, time: s.time, minutes: s.minutes!, perDay: s.perDay!,
      gapMinutes: s.gapMinutes!, slots: s.slots.map(slot => ({ weekday: slot.weekday, time: slot.time, minutes: slot.minutes })), skipDates: [...s.skipDates] } };
}
/** True only when the draft was written (gate 5755dbf1 L4: never say Saved when it was not). */
export function saveWizardDraft(storage: DraftStorage, actorKey: string, draft: WizardDraft, now: number): boolean {
  const clean = cleanDraft(draft);
  if (!clean) return false;
  try { storage.setItem(draftKey(actorKey), JSON.stringify({ v: 1, savedAt: now, draft: clean })); return true; } catch { return false; /* storage blocked */ }
}
export function clearWizardDraft(storage: DraftStorage, actorKey: string) {
  try { storage.removeItem(draftKey(actorKey)); } catch { /* storage blocked */ }
}
export function readWizardDraft(storage: DraftStorage, actorKey: string, now: number): WizardDraft | null {
  let raw: string | null;
  try { raw = storage.getItem(draftKey(actorKey)); } catch { return null; }
  if (raw === null) return null;
  try {
    const saved = JSON.parse(raw) as { v?: unknown; savedAt?: unknown; draft?: unknown };
    const draft = saved?.v === 1 && isNum(saved.savedAt) && now - saved.savedAt <= DRAFT_TTL && saved.savedAt <= now + 60_000 ? cleanDraft(saved.draft) : null;
    if (draft) return draft;
  } catch { /* damaged JSON is cleared below */ }
  clearWizardDraft(storage, actorKey);
  return null;
}

/** Next Monday after today, Weekly, 90 minutes; campus = the one most active classes use (ties: by name). */
export function defaultWizardDraft(today: string, activeBranches: string[]): WizardDraft {
  const start = addDays(today, ((8 - weekday(today)) % 7) || 7);
  const counts = new Map<string, number>();
  for (const branch of activeBranches.map(b => b.trim()).filter(Boolean)) counts.set(branch, (counts.get(branch) ?? 0) + 1);
  const campus = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? '';
  return { step: 0, courseId: '', campus, name: '', code: '', platform: 'ours', teacherId: '', roomId: '',
    schedule: { mode: 'weekly', startDate: start, weekdays: [1], count: DEFAULT_MEETINGS, time: '10:00', minutes: 90, perDay: 1, gapMinutes: 15, slots: [], skipDates: [] } };
}
const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const fromMinutes = (total: number) => `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
