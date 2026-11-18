/**
 * Set up a new class (T1 P4 + P4·B), new look. One connected rail: Course & campus → Schedule → Teacher → Pay & confirm.
 * The rules live in classWizardModel / classWizardChoices / classWizardDefaults / classWizardCreate; this file draws them.
 * Course, campus, mode, teacher and room are big cards or chips, never drop-downs (PLAN_NOW P4). All words: i18n/class-wizard.
 * Layout (P4 fix 10): one page title, then one card whose header IS the rail ("Step N of 4" sits in it), so the step's own
 * fields start right under the rail, as in t1-wizard.png and w11-wizard.png.
 */
import { Fragment, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ArrowLeft, ArrowRight, CalendarDays, Check, CircleCheck, Plus, RotateCcw, Save, UserPlus, X } from 'lucide-react';
import { createMotion, OrbitalLoader, Skeleton, type GsapLike } from '@algorithmics/ui';
import { useAuth } from '../../auth/AuthProvider';
import { classWizardEn } from '../../../i18n/class-wizard.en';
import { classWizardTh } from '../../../i18n/class-wizard.th';
import { bahtFormatter } from '../domain';
import { invalidateCalendarQueries, rpc, type OpsData } from '../useOps';
import { bangkokClock, bangkokToday, clearWizardDraft, DEFAULT_MEETINGS, defaultWizardDraft, endsAfterMidnight, freshStartDay, hasPastMeeting, MAX_CODE,
  MAX_NAME, MAX_PER_DAY, MAX_WIZARD_MEETINGS, readWizardDraft, saveWizardDraft, suggestedClassName, validDay, validTime, type FlexSlot, type WizardDraft, type WizardMode, type WizardProblem, type WizardSchedule,
  type WizardStep } from './classWizardModel';
import { createWizardClass, failureWordsKey, issueWords, noteWords, wizardCreateArgs, type CreateIssue, type CreateRpc } from './classWizardCreate';
import { campusChoices, defaultTeacher } from './classWizardChoices';
import { useClassWizardData } from './useClassWizardData';
import './class-wizard.css';

type Touch = 'campus' | 'count' | 'teacher' | 'name' | 'start';
type FailWords = 'createPlanInvalid' | 'createUncertain' | 'createFailed';
type CreateState = { kind: 'idle' } | { kind: 'busy' } | { kind: 'issues'; issues: CreateIssue[] } | { kind: 'failed'; words: FailWords }
  | { kind: 'done'; classId: string; name: string; count: number; warnings: CreateIssue[] };
/** The model's problems, plus two the screen adds: a first day that has already passed (P4 fix 7), and a meeting
 * today at a time that has already passed (gate b8e9dcd0 code 2). */
type Issue = WizardProblem | 'pastDate' | 'pastTime';

export const WIZARD_MODES: readonly WizardMode[] = ['weekly', 'oneDay', 'intensive', 'flexible'];
const MODE_TONE: Record<WizardMode, string> = { weekly: 'fits', oneDay: 'saved', intensive: 'look', flexible: 'tag' };
const LENGTHS = [45, 60, 90, 120, 150, 180];
const GAPS = [0, 10, 15, 30, 45, 60];
/** Start times offered: every 15 minutes from 06:00 to 22:00, 24-hour, the same in both languages (gate 5755dbf1 L6). */
const TIMES = Array.from({ length: 65 }, (_, i) => `${String(6 + Math.floor(i / 4)).padStart(2, '0')}:${String((i % 4) * 15).padStart(2, '0')}`);
const WEEKDAYS_MON_FRI = [1, 2, 3, 4, 5];
/** Monday first, like the mock (weekday numbers stay 0 = Sunday). */
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];
/** Which field a problem sits next to, and which step fixes it. */
const PROBLEM_FIELD: Record<Issue, string> = { pickCourse: 'course', pickCampus: 'campus', nameMissing: 'name', codeTooLong: 'code',
  noMeetings: 'schedule', pickTeacher: 'teacher', teacherNotOnCourse: 'teacher', teacherClash: 'clash', timetableNotChecked: 'clash', pastDate: 'start', pastTime: 'time' };
const PROBLEM_STEP: Record<Issue, WizardStep> = { pickCourse: 0, pickCampus: 0, nameMissing: 0, codeTooLong: 0, noMeetings: 1,
  pickTeacher: 2, teacherNotOnCourse: 2, teacherClash: 2, timetableNotChecked: 2, pastDate: 1, pastTime: 1 };
const COUNT_MAX: Record<WizardMode, number> = { weekly: MAX_WIZARD_MEETINGS, oneDay: 1, intensive: 30, flexible: 26 };
const newIds = () => ({ request: crypto.randomUUID(), classId: crypto.randomUUID() });
const store = (): Storage | null => { try { return window.localStorage; } catch { return null; } };
const ICON = { size: 18, strokeWidth: 1.75, 'aria-hidden': true } as const;
const ids = (...list: (string | false | undefined)[]) => list.filter(Boolean).join(' ') || undefined;
/** The Next words. A narrow button breaks after "Next:" or at a break the i18n step name marks with U+200B (Thai has no
 *  spaces: "ค่าสอน|และยืนยัน"), never inside a word such as "ครูผู้สอน" (gate b8e9dcd0 round 4, F-b). */
function nextLabel(words: string, title: string): ReactNode {
  const at = words.lastIndexOf(title);
  if (at < 0) return words;
  const pieces = title.split(String.fromCodePoint(0x200b));
  return <span>{words.slice(0, at)}<span className="cw-next-step">{pieces.map((piece, i) =>
    <Fragment key={i}>{i ? <wbr /> : null}<span className="cw-next-piece">{piece}</span></Fragment>)}</span>{words.slice(at + title.length)}</span>;
}

function Field({ id, label, help, error, children, labelClass }: { id: string; label: string; help?: ReactNode; error?: ReactNode; children: ReactNode; labelClass?: string }) {
  return <div className="cw-field"><label htmlFor={id} id={`${id}-label`} className={labelClass}>{label}</label>{children}{help ? <small id={`${id}-help`}>{help}</small> : null}{error}</div>;
}

/** A date box that shows the day in the page's language ("15 พ.ย. 2569" / "15 Nov 2026"), never the browser's own
 *  mm/dd/yyyy; the browser's calendar opens from it (gate 5755dbf1 L6). The real date input sits behind, out of the tab order. */
function DateBox({ id, value, shown, placeholder, min, invalid, describedBy, onPick }: { id: string; value: string; shown: string; placeholder: string;
  min?: string; invalid?: boolean; describedBy?: string; onPick: (day: string) => void }) {
  const pickRef = useRef<HTMLInputElement>(null);
  const open = () => {
    const el = pickRef.current;
    try { if (el && typeof el.showPicker === 'function') { el.showPicker(); return; } } catch { /* an older browser: focus and click below */ }
    try { el?.focus(); el?.click(); } catch { /* nothing more to try */ }
  };
  return <div className="cw-date">
    <button type="button" id={id} className="cw-date-box" aria-labelledby={`${id}-label ${id}-value`} aria-describedby={describedBy}
      aria-invalid={invalid || undefined} data-empty={!value || undefined} onClick={open}>
      <span id={`${id}-value`} className="cw-date-value">{value ? shown : placeholder}</span>
      <CalendarDays {...ICON} />
    </button>
    <input ref={pickRef} id={`${id}-pick`} className="cw-date-pick" type="date" tabIndex={-1} aria-hidden="true" min={min} value={value}
      onChange={e => onPick(e.target.value)} />
  </div>;
}

/** The kit's 420 ms elastic stepper on the circle that just became "now" (design.md motion). Calm devices: no movement. */
function stepInDot(dot: Element | null | undefined) {
  if (!dot || typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {};
  let live = true;
  void import('gsap').then(m => { if (live) createMotion((m.gsap ?? m.default) as unknown as GsapLike).stepIn(dot); }).catch(() => {});
  return () => { live = false; };
}

export interface ClassWizardProps {
  data: OpsData;
  locale: 'en' | 'th';
  /** The page's own heading id for this area (the section is labelled by it). */
  headingId: string;
  /** Opens a class page; '#accounts' opens its pupils. */
  onOpenClass: (id: string, hash?: string) => void;
  /** Reloads the page data after a class was made. */
  onCreated: () => void;
  /** The way back to the class list, drawn beside the page title. */
  back?: ReactNode;
  /** False while the wizard view is hidden: no reads, and the title takes focus each time it opens. */
  active?: boolean;
}

export function ClassWizard({ data, locale, headingId, onOpenClass, onCreated, back, active = true }: ClassWizardProps) {
  const t = locale === 'th' ? classWizardTh : classWizardEn;
  const auth = useAuth();
  const queryClient = useQueryClient();
  const uid = useId();
  const actor = auth.session?.user.id ?? '';
  const [today, setToday] = useState(() => bangkokToday(new Date()));
  const [start] = useState(() => {
    const s = store(), saved = s && actor ? readWizardDraft(s, actor, Date.now()) : null;
    return { saved: !!saved, draft: saved ?? defaultWizardDraft(today, campusChoices(data.classes).activeBranches) };
  });
  const [draft, setDraft] = useState<WizardDraft>(start.draft);
  const [restored, setRestored] = useState(start.saved);
  // A restored setup keeps its own first day: it counts as chosen, so a passed one is flagged, never moved (gate b8e9dcd0 code 2).
  const [touched, setTouched] = useState<ReadonlySet<Touch>>(() => new Set<Touch>(start.saved ? ['campus', 'count', 'teacher', 'name', 'start'] : []));
  // The setup last kept by "Save for later" (V3): the button says "Saved" while nothing has changed since.
  const [savedDraft, setSavedDraft] = useState<WizardDraft | null>(start.saved ? start.draft : null);
  // What the last press of "Save for later" did, said in the status line until the setup changes (gate 5755dbf1 L4, L5).
  const [saveNote, setSaveNote] = useState<{ ok: boolean; draft: WizardDraft } | null>(null);
  const [tried, setTried] = useState<readonly boolean[]>([false, false, false, false]);
  const [otherCampus, setOtherCampus] = useState(false);
  const [dayOff, setDayOff] = useState('');
  const [create, setCreate] = useState<CreateState>({ kind: 'idle' });
  const newRequest = useRef(newIds());
  const titleRef = useRef<HTMLHeadingElement>(null), headRef = useRef<HTMLHeadingElement>(null), doneRef = useRef<HTMLHeadingElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null), railRef = useRef<HTMLOListElement>(null);
  const rootRef = useRef<HTMLDivElement>(null), footRef = useRef<HTMLElement>(null);
  const firstStep = useRef(true), wasActive = useRef(false);
  const wiz = useClassWizardData(data, draft, active);
  const step = draft.step, s = draft.schedule;
  const busy = create.kind === 'busy', done = create.kind === 'done';
  const locked = create.kind === 'failed' && create.words === 'createUncertain';
  const from = useMemo(() => wiz.defaults(today, wiz.course), [wiz, today]);
  // Bangkok's clock now, as HH:MM, for a meeting today that would start in the past. Next and Create read the clock
  // again when pressed, so a page left open past the start time still stops (gate 5755dbf1 L1).
  const nowTime = bangkokClock(new Date()).time;
  const issuesFor = (n: WizardStep, at: { day: string; time: string } = { day: today, time: nowTime }): Issue[] => {
    if (n !== 1 && n !== 3) return wiz.problems(n);
    const pastStart = validDay(s.startDate) && s.startDate < at.day;
    const pastTime = !pastStart && hasPastMeeting(s, at.day, at.time);
    return [...wiz.problems(n), ...(pastStart ? ['pastDate' as const] : pastTime ? ['pastTime' as const] : [])];
  };
  /** Reads the clock at the press: a new day is taken in, and the problems are worked out for this very minute. */
  const issuesNow = (n: WizardStep) => {
    const at = bangkokClock(new Date());
    if (at.day !== today) setToday(at.day);
    return issuesFor(n, at);
  };
  const problems = issuesFor(step);
  const words = (p: Issue) => p === 'pastDate' ? t.pastDate : p === 'pastTime' ? t.pastTime : t.problem[p];
  const baht = bahtFormatter(locale);
  // Thai dates are said the Thai way, with the Buddhist year (gate b8e9dcd0 V4); the date box itself follows the browser.
  const dateLocale = locale === 'th' ? 'th-TH' : 'en-GB';
  const dayFmt = useMemo(() => new Intl.DateTimeFormat(dateLocale,
    { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Bangkok' }), [dateLocale]);
  const longDayFmt = useMemo(() => new Intl.DateTimeFormat(dateLocale,
    { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Bangkok' }), [dateLocale]);
  // A pay rate may start in an earlier year, so its date says the year (P4 round 2 fix 7).
  const rateFmt = useMemo(() => new Intl.DateTimeFormat(dateLocale, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Bangkok' }), [dateLocale]);
  // Thai 'conjunction' glues "และ" to the next item ("10:00และ11:45"); 'unit' keeps the spaces ("10:00 และ 11:45").
  const listFmt = useMemo(() => new Intl.ListFormat(locale === 'th' ? 'th' : 'en', { style: 'long', type: locale === 'th' ? 'unit' : 'conjunction' }), [locale]);
  // A short date never breaks across two lines (P4 round 2 fix 4).
  const dayLabel = (day: string) => validDay(day) ? dayFmt.format(new Date(`${day}T05:00:00Z`)).replace(/ /g, ' ') : day;
  const rateDay = (day: string) => validDay(day) ? rateFmt.format(new Date(`${day}T05:00:00Z`)).replace(/ /g, ' ') : day;
  const longDay = (day: string) => longDayFmt.format(new Date(`${day}T05:00:00Z`));
  const yearOf = (day: string) => Number(day.slice(0, 4));
  const dayNames = (days: readonly number[]) => listFmt.format(WEEK_ORDER.filter(d => days.includes(d)).map(d => t.weekdayLong[d]));

  // Keep the unfinished setup per person (7 days), once the admin has started; never after Create.
  useEffect(() => {
    if (done || !actor || (!draft.courseId && step === 0 && !touched.size)) return;
    const st = store(); if (st) saveWizardDraft(st, actor, draft, Date.now());
  }, [draft, actor, done, step, touched.size]);
  // Each time the wizard opens: today is read again (it may be a new day), and the page title takes focus (P4 fix 8).
  // A first day the admin never chose that has now passed moves to today, or to tomorrow when a meeting today would
  // already have started (gate 2dbc910e E, gate 5755dbf1 L2); one they chose stays and is flagged.
  useEffect(() => {
    if (active && !wasActive.current) {
      const now = bangkokClock(new Date());
      setToday(now.day);
      if (!touched.has('start')) setDraft(d => {
        const first = d.schedule.startDate;
        if (!validDay(first) || first > now.day || (first === now.day && !hasPastMeeting(d.schedule, now.day, now.time))) return d;
        return named({ ...d, schedule: { ...d.schedule, startDate: freshStartDay(d.schedule, now.day, now.time) } });
      });
      titleRef.current?.focus?.();
    }
    wasActive.current = active;
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps -- only on opening; touched and named are this render's
  // One page scroll everywhere (gate b8e9dcd0 V1): the buttons row sticks to the bottom of the window, so a field the
  // keyboard reaches must stop above it. class-wizard.css reads --cw-foot-h, measured here each time the row changes size
  // (a fix line, a longer language, a wrapped button), so the gap is never a guess (codes 4, 5, 8).
  useLayoutEffect(() => {
    const root = rootRef.current, foot = footRef.current;
    if (!root || !foot || typeof ResizeObserver === 'undefined' || typeof foot.getBoundingClientRect !== 'function') return;
    const place = () => root.style.setProperty('--cw-foot-h', `${Math.ceil(foot.getBoundingClientRect().height)}px`);
    place();
    const watch = new ResizeObserver(place);
    watch.observe(foot);
    return () => watch.disconnect();
  }, [active, done]);
  // Each new step: its heading takes focus, so a screen reader hears where it is; the new circle springs in.
  useEffect(() => {
    const stop = stepInDot(railRef.current?.querySelector?.('li[data-state="now"] .cw-dot'));
    if (firstStep.current) firstStep.current = false; else headRef.current?.focus?.();
    return stop;
  }, [step]);
  useEffect(() => { if (done) doneRef.current?.focus?.(); }, [done]);
  // The teacher default: the first teacher free at every meeting, until the admin picks one.
  useEffect(() => {
    if (!draft.courseId || touched.has('teacher') || !wiz.timetableReady || locked) return;
    if (wiz.teachers.some(x => x.id === draft.teacherId && x.busy === 0)) return;
    const id = defaultTeacher(wiz.teachers);
    if (id !== draft.teacherId) setDraft(d => ({ ...d, teacherId: id }));
  }, [draft.courseId, draft.teacherId, touched, wiz.teachers, wiz.timetableReady, locked]);

  const named = (next: WizardDraft): WizardDraft => {
    if (touched.has('name')) return next;
    const c = wiz.courses.find(x => x.id === next.courseId);
    return c ? { ...next, name: suggestedClassName(c.name, next.schedule, t.weekdayShort) } : next;
  };
  const update = (patch: Partial<WizardDraft>) => setDraft(d => named({ ...d, ...patch }));
  const sched = (patch: Partial<WizardSchedule>) => setDraft(d => named({ ...d, schedule: { ...d.schedule, ...patch } }));
  const touch = (k: Touch) => setTouched(prev => prev.has(k) ? prev : new Set([...prev, k]));
  const usualCount = (courseId: string) => {
    const c = wiz.courses.find(x => x.id === courseId);
    return c ? wiz.defaults(today, c).draft.schedule.count : DEFAULT_MEETINGS;
  };
  const pickCourse = (id: string) => {
    const count = !touched.has('count') && s.mode === 'weekly' ? usualCount(id) : s.count;
    setDraft(d => named({ ...d, courseId: id, schedule: { ...d.schedule, count } }));
  };
  // What each mode had before the admin tried another one, so trying a mode never leaves its days behind:
  // the weekly days, the intensive days (Mon-Fri at first), and each mode's own count (gate 2dbc910e B).
  // Days off stay in the setup the whole time; One day just does not show or use them (gate 2dbc910e C/D).
  const weeklyDays = useRef<number[] | null>(null), intensiveDays = useRef<number[] | null>(null);
  const counts = useRef<Partial<Record<WizardMode, number>>>({});
  const pickMode = (mode: WizardMode) => {
    if (mode === s.mode) return;
    const free = !touched.has('count'), patch: Partial<WizardSchedule> = { mode };
    counts.current[s.mode] = s.count;
    if (s.mode === 'weekly') weeklyDays.current = s.weekdays;
    if (s.mode === 'intensive') intensiveDays.current = s.weekdays;
    if (mode === 'weekly') {
      if (free) patch.count = usualCount(draft.courseId);
      patch.weekdays = weeklyDays.current ?? (s.mode === 'oneDay' ? s.weekdays : [s.weekdays[0] ?? 1]);
    }
    if (mode === 'intensive') { patch.weekdays = intensiveDays.current ?? WEEKDAYS_MON_FRI; if (free) patch.count = 5; }
    if (mode === 'flexible') { if (!s.slots.length) patch.slots = [{ weekday: s.weekdays[0] ?? 1, time: s.time, minutes: s.minutes }]; if (free) patch.count = 4; }
    // A typed count comes back with its own mode, and never goes past what the new mode allows.
    if (!free && counts.current[mode] !== undefined) patch.count = counts.current[mode];
    if (mode !== 'oneDay') patch.count = Math.min(COUNT_MAX[mode], patch.count ?? s.count);
    sched(patch);
  };
  const setSlot = (i: number, patch: Partial<FlexSlot>) => sched({ slots: s.slots.map((slot, j) => j === i ? { ...slot, ...patch } : slot) });
  const goStep = (n: WizardStep) => { setCreate(c => c.kind === 'issues' || c.kind === 'failed' ? { kind: 'idle' } : c); update({ step: n }); };
  const reset = () => {
    const st = store(); if (st && actor) clearWizardDraft(st, actor);
    newRequest.current = newIds();
    weeklyDays.current = null; intensiveDays.current = null; counts.current = {};
    setDraft(defaultWizardDraft(today, wiz.activeBranches)); setTouched(new Set()); setTried([false, false, false, false]);
    setOtherCampus(false); setDayOff(''); setCreate({ kind: 'idle' }); setRestored(false); setSavedDraft(null); setSaveNote(null);
  };
  const showProblems = () => {
    setTried(prev => prev.map((v, i) => i === step ? true : v));
    requestAnimationFrame(() => bodyRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-problem-focus]')?.focus());
  };
  const next = () => { if (issuesNow(step).length) showProblems(); else goStep((step + 1) as WizardStep); };

  const runCreate = async () => {
    if (issuesNow(3).length) { showProblems(); return; }
    const args = wizardCreateArgs(draft, wiz.course, newRequest.current);
    if (!args) { setCreate({ kind: 'failed', words: 'createFailed' }); return; }
    setCreate({ kind: 'busy' });
    const result = await createWizardClass(rpc as unknown as CreateRpc, args);
    if (result.state === 'created') {
      const st = store(); if (st && actor) clearWizardDraft(st, actor);
      newRequest.current = newIds();
      setCreate({ kind: 'done', classId: result.classId, name: args.p_name, count: result.count, warnings: result.warnings });
      invalidateCalendarQueries(queryClient);
      void queryClient.invalidateQueries({ queryKey: ['class-meetings'] });
      onCreated();
      return;
    }
    if (result.state === 'issues') { newRequest.current = newIds(); setCreate({ kind: 'issues', issues: result.issues }); return; }
    // Uncertain: keep the same ids, so pressing Create again can never make a second class.
    if (!result.uncertain) newRequest.current = newIds();
    setCreate({ kind: 'failed', words: failureWordsKey(result) });
  };

  // Problems sit next to their field, only after Next or Create was pressed on this step.
  const fieldProblems = (field: string) => tried[step] ? problems.filter(p => PROBLEM_FIELD[p] === field) : [];
  const invalid = (field: string) => fieldProblems(field).length > 0 || undefined;
  const errId = (field: string) => `${uid}-${field}-err`;
  const describe = (field: string, ...help: string[]) => ids(...help, invalid(field) && errId(field));
  const problemLine = (field: string) => {
    const list = fieldProblems(field);
    return list.length ? <p id={errId(field)} className="cw-problem"><AlertTriangle {...ICON} /><span>{list.map(p => <span key={p} className="cw-problem-part">{words(p)}</span>)}</span></p> : null;
  };

  const knownCampus = wiz.campuses.includes(draft.campus);
  const showOther = otherCampus || (!!draft.campus && !knownCampus);
  const meetings = wiz.meetings;
  const teacherName = wiz.teachers.find(x => x.id === draft.teacherId)?.name ?? '';
  const roomName = wiz.rooms.find(x => x.id === draft.roomId)?.name ?? '';
  const firstDayTimes = listFmt.format(meetings.filter(m => m.day === meetings[0]?.day).map(m => m.time));
  const teacherFrom: keyof typeof t.from.teacher = !draft.courseId ? 'pickCourse' : wiz.timetableFailed ? 'notChecked'
    : !wiz.timetableReady ? 'checking' : defaultTeacher(wiz.teachers) ? 'free'
    // Only a teacher who is also an admin is free: say so, rather than "nobody is free" (gate b8e9dcd0 code 3).
    : wiz.teachers.some(x => x.busy === 0) ? 'adminFree' : 'noneFree';
  const pickedFree = wiz.teachers.some(x => x.id === draft.teacherId && x.busy === 0);
  // Which schedule box made "no meetings" (P4 fix 9): the days, the count, the 60-meeting limit (gate 2dbc910e A), a day that
  // runs past midnight or a time that is not a time (gate 5755dbf1 L7), or else the date.
  const slotCount = new Set(s.slots.map(x => `${x.weekday}|${x.time}|${x.minutes}`)).size;
  const overCap = s.mode === 'weekly' ? s.count > MAX_WIZARD_MEETINGS : s.mode === 'intensive' ? s.count * s.perDay > MAX_WIZARD_MEETINGS
    : s.mode === 'flexible' && s.count * slotCount > MAX_WIZARD_MEETINGS;
  const badTime = s.mode === 'flexible' ? s.slots.some(x => !validTime(x.time)) : !validTime(s.time);
  const noMeetingsWhy = meetings.length ? null
    : (s.mode === 'weekly' || s.mode === 'intensive') && !s.weekdays.length ? 'days' : s.mode !== 'oneDay' && s.count < 1 ? 'count'
    : s.mode !== 'oneDay' && overCap ? 'cap' : endsAfterMidnight(s) ? 'late' : badTime ? 'time' : 'start';
  const noMeetingsCause = invalid('schedule') ? noMeetingsWhy : null;
  const countWrong = noMeetingsCause === 'count' || noMeetingsCause === 'cap';
  const timeWrong = noMeetingsCause === 'late' || noMeetingsCause === 'time';
  // A meeting today that has already started: the time box that made it is marked, not the first-day box (gate 5755dbf1 L3).
  const pastTimeShown = !!invalid('time');
  const todayWeekday = new Date(`${today}T00:00:00Z`).getUTCDay();
  const pastSlots = pastTimeShown && s.startDate === today ? s.slots.flatMap((x, i) => x.weekday === todayWeekday && x.time < nowTime ? [i] : []) : [];
  // Each clash as its own line, with the meeting number (P4 fix 6).
  const clashLines = wiz.clash.clashes.flatMap(c => {
    const n = meetings.findIndex(m => m.day === c.day && m.time === c.time) + 1;
    const said = [c.teacher ? t.clash.teacher(dayLabel(c.day), c.time) : null, c.room ? t.clash.room(dayLabel(c.day), c.time) : null]
      .filter((x): x is string => !!x);
    return said.map(w => n ? t.createIssue.meetingLine(n, w) : w);
  });

  const radioCard = (name: string, checked: boolean, onPick: () => void, field: string, body: ReactNode, className = 'cw-card', key?: string) =>
    <label key={key} className={className}>
      <input type="radio" name={`${uid}-${name}`} checked={checked} onChange={onPick} aria-invalid={invalid(field)} aria-describedby={invalid(field) ? errId(field) : undefined} />
      {body}
    </label>;

  // ---- Step 1: Course & campus
  const courseStep = <>
    <p className="cw-from-all">{t.from.changeAny}</p>
    <fieldset className="cw-group">
      <legend>{t.campus}</legend>
      <p className="cw-help" id={`${uid}-campus-help`}>{!touched.has('campus') && wiz.campuses.length ? t.from.campus[from.from.campus] : t.campusHelp}</p>
      <div className="cw-chips">
        {wiz.campuses.map(c => radioCard('campus', !showOther && draft.campus === c, () => { touch('campus'); setOtherCampus(false); update({ campus: c }); }, 'campus',
          <span>{c}</span>, 'cw-chip', c))}
        {radioCard('campus', showOther, () => { touch('campus'); setOtherCampus(true); update({ campus: knownCampus ? '' : draft.campus }); }, 'campus',
          <span><Plus {...ICON} />{t.otherCampus}</span>, 'cw-chip', '__other')}
      </div>
      {showOther ? <Field id={`${uid}-campus-name`} label={t.otherCampusName}>
        <input id={`${uid}-campus-name`} value={draft.campus} maxLength={80} autoComplete="off" aria-invalid={invalid('campus')} aria-describedby={describe('campus')}
          onChange={e => update({ campus: e.target.value })} />
      </Field> : null}
      {problemLine('campus')}
    </fieldset>

    <fieldset className="cw-group">
      <legend>{t.course}</legend>
      <p className="cw-help cw-course-help">{t.courseHelp}</p>
      {wiz.loading ? <div className="cw-loading">
        <OrbitalLoader label={t.loading} size={40} />
        <div className="cw-cards" aria-hidden="true"><Skeleton shape="card" label={t.loading} /><Skeleton shape="card" label={t.loading} /><Skeleton shape="card" label={t.loading} /></div>
      </div> : wiz.catalogFailed ? <div className="cw-alert" role="alert"><AlertTriangle {...ICON} /><p>{t.catalogFailed}</p>
        <button type="button" className="cw-btn cw-btn-outline" onClick={wiz.retryCatalog}><RotateCcw {...ICON} />{t.retry}</button></div>
      : !wiz.courses.length ? <p className="cw-empty">{t.noCourses}</p>
      : <div className="cw-cards">{wiz.courses.map(c => radioCard('course', draft.courseId === c.id, () => pickCourse(c.id), 'course', <>
          <span className="cw-card-kicker">{t.courseKind[c.kind]}</span>
          <strong className="cw-card-title">{c.name}</strong>
          <span className="cw-card-line">{c.restrict_teachers ? t.courseTeachers.some : t.courseTeachers.any}</span>
          <CircleCheck className="cw-card-tick" size={22} strokeWidth={1.75} aria-hidden="true" />
        </>, 'cw-card', c.id))}</div>}
      {problemLine('course')}
    </fieldset>

    <div className="cw-pair">
      <Field id={`${uid}-name`} label={t.name} help={t.nameHelp} error={problemLine('name')}>
        <input id={`${uid}-name`} value={draft.name} maxLength={MAX_NAME} autoComplete="off" aria-invalid={invalid('name')}
          aria-describedby={describe('name', `${uid}-name-help`)} onChange={e => { touch('name'); const name = e.target.value; setDraft(d => ({ ...d, name })); }} />
      </Field>
      {/* The code is kept in small letters; the box shows it the way it is saved. */}
      <Field id={`${uid}-code`} label={t.code} help={t.codeHelp} error={problemLine('code')}>
        <input id={`${uid}-code`} value={draft.code} maxLength={MAX_CODE + 10} autoComplete="off" spellCheck={false} autoCapitalize="none" aria-invalid={invalid('code')}
          aria-describedby={describe('code', `${uid}-code-help`)} onChange={e => update({ code: e.target.value.toLowerCase() })} />
      </Field>
    </div>

    <fieldset className="cw-group">
      <legend>{t.platform}</legend>
      <div className="cw-cards cw-cards-two">
        {radioCard('platform', draft.platform === 'ours', () => update({ platform: 'ours' }), 'platform', <>
          <strong className="cw-card-title">{t.platformOurs}</strong><span className="cw-card-line">{t.platformOursLine}</span>
          <CircleCheck className="cw-card-tick" size={22} strokeWidth={1.75} aria-hidden="true" /></>, 'cw-card', 'ours')}
        {radioCard('platform', draft.platform === 'algonova', () => update({ platform: 'algonova' }), 'platform', <>
          <strong className="cw-card-title">{t.platformAlgonova}</strong><span className="cw-card-line">{t.platformAlgonovaLine}</span>
          <CircleCheck className="cw-card-tick" size={22} strokeWidth={1.75} aria-hidden="true" /></>, 'cw-card', 'algonova')}
      </div>
    </fieldset>
  </>;

  // ---- Step 2: Schedule (P4·B: four modes)
  const lengthSelect = (id: string, value: number, onPick: (n: number) => void) =>
    <select id={id} value={value} onChange={e => onPick(Number(e.target.value))}>
      {[...new Set([...LENGTHS, value])].sort((a, b) => a - b).map(n => <option key={n} value={n}>{n === 90 ? t.lengthUsual(t.minutes(n)) : t.minutes(n)}</option>)}
    </select>;
  // The date box shows the day in the page's language; the long form below it also names the weekday (P4 fix 15).
  const startField = (label: string) => <Field id={`${uid}-start`} label={label} help={validDay(s.startDate) ? t.dateWords(longDay(s.startDate), yearOf(s.startDate)) : undefined}
    error={problemLine('start')}>
    <DateBox id={`${uid}-start`} value={s.startDate} shown={rateDay(s.startDate)} placeholder={t.pickDay} min={today}
      onPick={day => { touch('start'); sched({ startDate: day }); }} invalid={invalid('start') || noMeetingsCause === 'start'}
      describedBy={ids(validDay(s.startDate) && `${uid}-start-help`, invalid('start') && errId('start'), noMeetingsCause === 'start' && errId('schedule'))} />
  </Field>;
  // 24-hour times in steps of 15 minutes, read the same way in both languages ("10:00 น." / "10:00"); a kept time off the list stays.
  const timeSelect = (id: string, value: string, onPick: (time: string) => void, wrong: boolean, describedBy?: string) =>
    <select id={id} value={validTime(value) ? value : ''} onChange={e => onPick(e.target.value)} aria-invalid={wrong || undefined} aria-describedby={describedBy}>
      {validTime(value) ? null : <option value="" disabled>{t.pickTime}</option>}
      {[...new Set([...TIMES, ...(validTime(value) ? [value] : [])])].sort().map(x => <option key={x} value={x}>{t.clock(x)}</option>)}
    </select>;
  const timeFields = <>
    <Field id={`${uid}-time`} label={t.time} error={problemLine('time')}>
      {timeSelect(`${uid}-time`, s.time, time => sched({ time }), pastTimeShown || timeWrong,
        ids(pastTimeShown && errId('time'), timeWrong && errId('schedule')))}
    </Field>
    <Field id={`${uid}-length`} label={t.length}>{lengthSelect(`${uid}-length`, s.minutes, minutes => sched({ minutes }))}</Field>
  </>;
  const countFrom = !touched.has('count') && s.mode === 'weekly' && !!draft.courseId;
  const countField = (label: string) => <Field id={`${uid}-count`} label={label}
    help={countFrom ? (from.from.count === 'pastClasses' ? t.from.count.pastClasses(from.pastRounds) : t.from.count.standard(s.count)) : undefined}>
    <input id={`${uid}-count`} type="number" inputMode="numeric" min={1} max={COUNT_MAX[s.mode]} value={s.count || ''}
      aria-invalid={countWrong || undefined} aria-describedby={ids(countFrom && `${uid}-count-help`, countWrong && errId('schedule'))}
      onChange={e => { touch('count'); sched({ count: Math.min(COUNT_MAX[s.mode], Math.max(0, Math.floor(Number(e.target.value) || 0))) }); }} />
  </Field>;
  const weekdayPills = <fieldset className="cw-group cw-group-tight">
    <legend>{t.weekdays}</legend>
    <div className="cw-chips">{WEEK_ORDER.map(d => <label key={d} className="cw-chip cw-day">
      <input type="checkbox" aria-label={t.weekdayLong[d]} checked={s.weekdays.includes(d)}
        aria-invalid={noMeetingsCause === 'days' || undefined} aria-describedby={noMeetingsCause === 'days' ? errId('schedule') : undefined}
        onChange={e => sched({ weekdays: e.target.checked ? [...s.weekdays, d].sort((a, b) => a - b) : s.weekdays.filter(x => x !== d) })} />
      <span aria-hidden="true">{t.weekdayShort[d]}</span>
    </label>)}</div>
  </fieldset>;
  const modeFields = s.mode === 'oneDay' ? <div className="cw-row">{startField(t.date)}{timeFields}</div>
    : s.mode === 'weekly' ? <>
      <div className="cw-row">{startField(t.startDate)}{countField(t.weeklyCount)}</div>
      {weekdayPills}
      <div className="cw-row">{timeFields}</div>
    </> : s.mode === 'intensive' ? <>
      <div className="cw-row">{startField(t.startDate)}{countField(t.intensiveCount)}</div>
      {weekdayPills}
      <div className="cw-row">{timeFields}
        <Field id={`${uid}-per-day`} label={t.perDay}><select id={`${uid}-per-day`} value={s.perDay} onChange={e => sched({ perDay: Number(e.target.value) })}>
          {Array.from({ length: MAX_PER_DAY }, (_, i) => i + 1).map(n => <option key={n} value={n}>{n}</option>)}</select></Field>
        {s.perDay > 1 ? <Field id={`${uid}-gap`} label={t.gap}><select id={`${uid}-gap`} value={s.gapMinutes} onChange={e => sched({ gapMinutes: Number(e.target.value) })}>
          {[...new Set([...GAPS, s.gapMinutes])].sort((a, b) => a - b).map(n => <option key={n} value={n}>{t.minutes(n)}</option>)}</select></Field> : null}
      </div>
      {meetings.length ? <p className="cw-help">{t.perDayTimes(firstDayTimes)}</p> : null}
    </> : <>
      <div className="cw-row">{startField(t.startDate)}{countField(t.flexibleWeeks)}</div>
      <fieldset className="cw-group cw-group-tight">
        <legend>{t.slots}</legend>
        <p className="cw-help">{t.slotsHelp}</p>
        <ol className="cw-slots">{s.slots.map((slot, i) => <li key={i} className="cw-slot">
          <Field id={`${uid}-slot-${i}-day`} label={t.slotDay}><select id={`${uid}-slot-${i}-day`} value={slot.weekday} onChange={e => setSlot(i, { weekday: Number(e.target.value) })}>
            {WEEK_ORDER.map(d => <option key={d} value={d}>{t.weekdayLong[d]}</option>)}</select></Field>
          <Field id={`${uid}-slot-${i}-time`} label={t.time} error={pastSlots[0] === i ? problemLine('time') : null}>
            {timeSelect(`${uid}-slot-${i}-time`, slot.time, time => setSlot(i, { time }), pastSlots.includes(i) || (timeWrong && !validTime(slot.time)),
              ids(pastSlots.includes(i) && errId('time'), timeWrong && !validTime(slot.time) && errId('schedule')))}
          </Field>
          <Field id={`${uid}-slot-${i}-len`} label={t.length}>{lengthSelect(`${uid}-slot-${i}-len`, slot.minutes, minutes => setSlot(i, { minutes }))}</Field>
          <button type="button" className="cw-icon-btn" aria-label={t.removeSlot(i + 1)} disabled={s.slots.length === 1}
            onClick={() => sched({ slots: s.slots.filter((_, j) => j !== i) })}><X {...ICON} /></button>
        </li>)}</ol>
        <button type="button" className="cw-btn cw-btn-outline" onClick={() => sched({ slots: [...s.slots, { ...(s.slots[s.slots.length - 1] ?? { weekday: 1, time: s.time, minutes: s.minutes }) }] })}>
          <Plus {...ICON} />{t.addSlot}</button>
      </fieldset>
    </>;
  // One day has no days off: the box hides, and days off added in another mode wait in the setup for it (gate 2dbc910e C/D).
  const dayOffReady = validDay(dayOff) && !s.skipDates.includes(dayOff);
  const daysOff = s.mode === 'oneDay' ? null : <fieldset className="cw-group cw-group-tight">
    <legend>{t.daysOff}</legend>
    <div className="cw-inline">
      {/* The group title already shows; the field's own label stays for screen readers only, so the eye reads it once. */}
      <Field id={`${uid}-off`} label={t.dayOffDate} labelClass="cw-sr" help={validDay(dayOff) ? t.dateWords(longDay(dayOff), yearOf(dayOff)) : t.dayOffHint}>
        <DateBox id={`${uid}-off`} value={dayOff} shown={rateDay(dayOff)} placeholder={t.pickDay} onPick={setDayOff} describedBy={`${uid}-off-help`} />
      </Field>
      <button type="button" className="cw-btn cw-btn-outline cw-add-off" disabled={!dayOffReady}
        onClick={() => { sched({ skipDates: [...s.skipDates, dayOff].sort() }); setDayOff(''); }}><Plus {...ICON} />{t.addDayOff}</button>
    </div>
    {s.skipDates.length ? <ul className="cw-chips cw-offs">{s.skipDates.map(d => <li key={d} className="cw-tag">{dayLabel(d)}
      <button type="button" className="cw-icon-btn cw-icon-small" aria-label={t.removeDayOff(dayLabel(d))} onClick={() => sched({ skipDates: s.skipDates.filter(x => x !== d) })}><X {...ICON} /></button>
    </li>)}</ul> : null}
  </fieldset>;
  const plan = <aside className="cw-side" aria-labelledby={`${uid}-plan`}>
    <h4 id={`${uid}-plan`}>{t.planList}</h4>
    {meetings.length ? <>
      <p className="cw-plan-count" aria-live="polite"><strong>{t.planCount(meetings.length)}</strong>
        <span>{t.planRange(dayLabel(meetings[0].day), dayLabel(meetings[meetings.length - 1].day))}</span></p>
      <ul className="cw-plan-list">{meetings.slice(0, 6).map((m, i) => <li key={`${m.day}-${m.time}-${i}`}>
        <span>{dayLabel(m.day)}</span><span className="cw-num">{t.clock(m.time)}</span><span>{t.minutes(m.minutes)}</span></li>)}</ul>
      {meetings.length > 6 ? <p className="cw-help">{t.planMore(meetings.length - 6)}</p> : null}
    </> : <p id={errId('schedule')} className={tried[1] ? 'cw-problem' : 'cw-help'} aria-live="polite">
      {tried[1] ? <AlertTriangle {...ICON} /> : null}{noMeetingsWhy === 'cap' ? t.scheduleCap : noMeetingsWhy === 'late' ? t.scheduleLate : t.problem.noMeetings}</p>}
  </aside>;
  const scheduleStep = <>
    <fieldset className="cw-group">
      <legend>{t.mode}</legend>
      <div className="cw-cards cw-modes">{WIZARD_MODES.map(mode => radioCard('mode', s.mode === mode, () => pickMode(mode), 'mode', <>
        <span className="cw-pill" data-tone={MODE_TONE[mode]}>{t.modes[mode].tag}</span>
        <strong className="cw-card-title">{t.modes[mode].title}</strong>
        <span className="cw-card-line">{t.modes[mode].line}</span>
        <CircleCheck className="cw-card-tick" size={22} strokeWidth={1.75} aria-hidden="true" />
      </>, 'cw-card', mode))}</div>
    </fieldset>
    <div className="cw-split">
      <div className="cw-panel">{modeFields}{daysOff}</div>
      {plan}
    </div>
  </>;

  // ---- Step 3: Teacher and room, with the clash check next to them
  const clashState = meetings.length ? wiz.clash.state : 'none';
  const clashPanel = <aside className="cw-side" aria-labelledby={`${uid}-clash`} data-state={clashState}>
    <h4 id={`${uid}-clash`}>{t.steps[2].sub}</h4>
    {clashState === 'none' ? <p className="cw-help">{t.problem.noMeetings}</p>
      : clashState === 'checking' ? <OrbitalLoader label={t.clash.checking} size={36} />
      : clashState === 'unavailable' ? <div className="cw-alert" role="alert"><AlertTriangle {...ICON} /><p>{t.clash.unavailable}</p>
        <button type="button" className="cw-btn cw-btn-outline" onClick={wiz.retryTimetable}><RotateCcw {...ICON} />{t.clash.retry}</button></div>
      : clashState === 'clash' ? <div className="cw-clash" role="status">
        <ul>{clashLines.slice(0, 5).map((line, i) => <li key={i}><AlertTriangle {...ICON} /><span>{line}</span></li>)}</ul>
        {clashLines.length > 5 ? <p className="cw-help">{t.planMore(clashLines.length - 5)}</p> : null}
        <p className="cw-strong">{t.clash.fix}</p>
      </div>
      : <p className="cw-ok" role="status"><CircleCheck {...ICON} />{t.clash.clear}</p>}
    {problemLine('clash')}
  </aside>;
  const teacherStep = <div className="cw-split">
    <div className="cw-main">
      <fieldset className="cw-group">
        <legend>{t.teacher}</legend>
        <p className="cw-help">{touched.has('teacher') && (teacherFrom === 'free' || (teacherFrom === 'adminFree' && pickedFree)) ? t.teacherHelp : t.from.teacher[teacherFrom]}</p>
        {!draft.courseId ? null : !wiz.teachers.length ? <p className="cw-empty">{t.noTeachers}</p>
          : <div className="cw-cards">{wiz.teachers.map(x => radioCard('teacher', draft.teacherId === x.id, () => { touch('teacher'); update({ teacherId: x.id }); }, 'teacher', <>
            <strong className="cw-card-title">{x.name}</strong>
            <span className="cw-card-line" data-tone={x.busy === null ? 'wait' : x.busy === 0 ? 'free' : 'busy'}>
              {x.busy === null ? t.from.teacher.checking : x.busy === 0 ? t.teacherFree : t.teacherBusyCount(x.busy)}</span>
            <CircleCheck className="cw-card-tick" size={22} strokeWidth={1.75} aria-hidden="true" />
          </>, 'cw-card', x.id))}</div>}
        {problemLine('teacher')}
      </fieldset>
      <fieldset className="cw-group">
        <legend>{t.room}</legend>
        <div className="cw-chips">
          {radioCard('room', !draft.roomId, () => update({ roomId: '' }), 'room', <span>{t.noRoom}</span>, 'cw-chip', '__none')}
          {wiz.rooms.map(r => radioCard('room', draft.roomId === r.id, () => update({ roomId: r.id }), 'room',
            <span>{r.name}{r.busy ? <small className="cw-chip-note">{t.roomBusy}</small> : null}</span>, 'cw-chip', r.id))}
        </div>
      </fieldset>
    </div>
    {clashPanel}
  </div>;

  // ---- Step 4: Pay & confirm. The schedule row says everything that will be made: mode, count, dates, days, times, days off (P4 fix 5).
  const scheduleLines: ReactNode[] = meetings.length ? [
    t.modes[s.mode].title,
    t.planCount(meetings.length),
    t.planRange(dayLabel(meetings[0].day), dayLabel(meetings[meetings.length - 1].day)),
    ...(s.mode === 'weekly' || s.mode === 'intensive' ? [t.onDays(dayNames(s.weekdays))] : []),
    ...(s.mode === 'flexible'
      ? s.slots.map((x, i) => <span key={`slot-${i}`} className="cw-summary-slot"><span>{t.onDays(t.weekdayLong[x.weekday])}</span><span>{t.timeLine(x.time, x.minutes)}</span></span>)
      : [t.timeLine(s.mode === 'intensive' ? firstDayTimes : s.time, s.minutes)]),
    ...(s.mode === 'oneDay' ? [] : [s.skipDates.length ? t.daysOffList(listFmt.format(s.skipDates.map(dayLabel))) : t.noDaysOff]),
  ] : [t.problem.noMeetings];
  const scheduleWords = <ul className="cw-summary-lines">{scheduleLines.map((line, i) => <li key={i}>{line}</li>)}</ul>;
  const pay = wiz.pay;
  const rows: [string, ReactNode, WizardStep][] = [
    [t.summaryRows.course, wiz.course?.name ?? t.none, 0], [t.summaryRows.campus, draft.campus || t.none, 0], [t.summaryRows.name, draft.name || t.none, 0],
    [t.summaryRows.code, draft.code.trim().toLowerCase() || t.none, 0], [t.summaryRows.platform, draft.platform === 'ours' ? t.platformOurs : t.platformAlgonova, 0],
    [t.summaryRows.schedule, scheduleWords, 1], [t.summaryRows.teacher, teacherName || t.none, 2], [t.summaryRows.room, roomName || t.noRoom, 2],
  ];
  const confirmProblems = tried[3] ? problems.filter(p => p !== 'teacherClash') : [];
  const confirmStep = <div className="cw-split">
    <div className="cw-main">
      <h4 className="cw-sub">{t.summary}</h4>
      <dl className="cw-summary">{rows.map(([label, value, to], i) => <div key={i} className="cw-summary-row">
        <dt>{label}</dt><dd>{value}</dd>
        <dd className="cw-summary-act"><button type="button" className="cw-link" disabled={locked || busy} onClick={() => goStep(to)}>
          {t.change}<span className="cw-sr"> {label}</span></button></dd>
      </div>)}</dl>
    </div>
    <div className="cw-side-stack">
      <section className="cw-side cw-pay" aria-labelledby={`${uid}-pay`}>
        <h4 id={`${uid}-pay`}>{t.pay.title}</h4>
        {pay.state === 'ready' && pay.total !== null ? <>
          <ul className="cw-pay-lines">{pay.lines.map((l, i) => <li key={i}><span>{t.pay.each(baht.format(l.each), l.minutes)}</span><span className="cw-num">{t.pay.count(l.count)}</span></li>)}</ul>
          <p className="cw-pay-total"><span>{t.pay.total}</span><strong className="cw-num">{baht.format(pay.total)}</strong></p>
          <p className="cw-help">{t.pay.rateFrom(rateDay(pay.rateFrom))}</p>
          <p className="cw-help">{t.pay.bonusNote}</p>
        </> : <p className="cw-help">{t.pay[pay.state === 'ready' ? 'noRate' : pay.state]}</p>}
      </section>
      <section className="cw-side" aria-labelledby={`${uid}-check`} data-state={clashState}>
        <h4 id={`${uid}-check`}>{t.steps[2].sub}</h4>
        {clashState === 'none' ? <p className="cw-help">{t.problem.noMeetings}</p>
          : clashState === 'clear' ? <p className="cw-ok"><CircleCheck {...ICON} />{t.clash.clear}</p>
          : clashState === 'checking' ? <OrbitalLoader label={t.clash.checking} size={32} />
          : clashState === 'unavailable' ? <><p className="cw-problem"><AlertTriangle {...ICON} />{t.clash.unavailable}</p>
            <button type="button" className="cw-btn cw-btn-outline" onClick={wiz.retryTimetable}><RotateCcw {...ICON} />{t.clash.retry}</button></>
          : <>
            <ul className="cw-clash-list">{clashLines.map((line, i) => <li key={i} className="cw-problem"><AlertTriangle {...ICON} /><span>{line}</span></li>)}</ul>
            {/* Create with a clash: the reason is said here and the fix button takes focus (gate 2dbc910e M). */}
            {tried[3] ? <p id={errId('clash-confirm')} role="alert" className="cw-problem"><AlertTriangle {...ICON} /><span>{t.problem.teacherClash}</span></p> : null}
            <button type="button" className="cw-btn cw-btn-outline" disabled={locked || busy} onClick={() => goStep(2)}
              data-problem-focus={tried[3] || undefined} aria-describedby={tried[3] ? errId('clash-confirm') : undefined}><ArrowLeft {...ICON} />{t.clash.changeTeacher}</button>
          </>}
      </section>
    </div>
    {confirmProblems.length ? <div className="cw-alert cw-wide" role="alert"><AlertTriangle {...ICON} /><ul>{confirmProblems.map(p => <li key={p}>
      <span>{words(p)}</span> <button type="button" className="cw-link" onClick={() => goStep(PROBLEM_STEP[p])}>{t.change}<span className="cw-sr"> {t.steps[PROBLEM_STEP[p]].title}</span></button>
    </li>)}</ul></div> : null}
    {create.kind === 'issues' ? <div className="cw-alert cw-wide" role="alert"><AlertTriangle {...ICON} /><div>
      <p><strong>{t.createIssue.title}</strong> {t.createIssue.fixThen}</p>
      <ul>{create.issues.map((x, i) => <li key={i}>{x.row ? t.createIssue.meetingLine(x.row, issueWords(t.createIssue.reasons, x.reason)) : issueWords(t.createIssue.reasons, x.reason)}</li>)}</ul>
    </div></div> : null}
    {create.kind === 'failed' ? <div className="cw-alert cw-wide" role="alert"><AlertTriangle {...ICON} /><p>{t[create.words]}</p></div> : null}
  </div>;

  // "Save for later" (V3, mock W): the setup also keeps itself as it changes; this keeps it on the spot. "Saved" shows only
  // when the browser really kept it; otherwise the status line says it could not (gate 5755dbf1 L4). The result is said in
  // the status line, which a screen reader hears (L5), until the setup changes.
  const isSaved = savedDraft === draft;
  const saveNow = () => {
    const st = store(), ok = !!st && !!actor && saveWizardDraft(st, actor, draft, Date.now());
    setSavedDraft(ok ? draft : null);
    setSaveNote({ ok, draft });
  };
  const note = saveNote && saveNote.draft === draft ? saveNote : null;

  const replied = create.kind === 'issues' || create.kind === 'failed';
  const fixing = problems.length > 0 && tried[step];
  const saveLine = !busy && !fixing && note ? (note.ok ? t.savedNote : t.saveFailed) : '';
  const status = busy ? t.creating : saveLine || (problems.length ? (tried[step] ? t.stepFix(problems.length) : '')
    : step === 3 ? (replied ? '' : t.createReady) : t.stepReady);
  const statusTone = fixing || (!!saveLine && !note?.ok) ? 'fix' : 'ok';

  return <div className="cw" ref={rootRef} data-step={step} data-done={done || undefined}>
    <header className="cw-head">
      {back}
      <h2 id={headingId} ref={titleRef} tabIndex={-1}>{t.title}</h2>
    </header>
    {restored && !done ? <div className="cw-note" role="status"><RotateCcw {...ICON} /><p>{t.restored}</p>
      <button type="button" className="cw-btn cw-btn-quiet" onClick={reset}>{t.startOver}</button></div> : null}
    <div className="cw-shell">
      <nav className="cw-rail-wrap" aria-label={t.stepsLabel}>
        {done ? null : <h3 ref={headRef} tabIndex={-1} className="cw-rail-head">
          <span className="cw-sr">{t.stepTitle(step + 1, t.steps[step].title)}</span>
          <span className="cw-kicker" aria-hidden="true">{t.stepOf(step + 1)}</span>
          <span className="cw-rail-now" aria-hidden="true">{t.steps[step].title}</span>
        </h3>}
        <ol className="cw-rail" ref={railRef}>{t.steps.map((x, i) => {
          const state = done || i < step ? 'done' : i === step ? 'now' : 'next';
          const inner = <>
            <span className="cw-dot" aria-hidden="true">{state === 'done' ? <Check size={18} strokeWidth={2.5} /> : i + 1}</span>
            <span className="cw-rail-text"><strong>{x.title}</strong><small>{x.sub}</small></span>
            {state === 'next' ? null : <span className="cw-sr"> ({t.stepState[state]})</span>}
          </>;
          return <li key={i} data-state={state} aria-current={state === 'now' ? 'step' : undefined}>
            {state === 'done' && !done && !locked && !busy
              ? <button type="button" className="cw-rail-item" onClick={() => goStep(i as WizardStep)}>{inner}</button>
              : <span className="cw-rail-item">{inner}</span>}
          </li>;
        })}</ol>
      </nav>

      {create.kind === 'done' ? <div className="cw-done">
        <div className="cw-done-head">
          <span className="cw-done-badge" aria-hidden="true"><CircleCheck size={32} strokeWidth={1.75} /></span>
          <div>
            <h3 ref={doneRef} tabIndex={-1}>{t.done.title}</h3>
            <p className="cw-done-line">{t.done.line(create.name, create.count)}</p>
          </div>
        </div>
        <div className="cw-done-acts">
          <button type="button" className="cw-btn cw-btn-primary cw-btn-big" onClick={() => onOpenClass(create.classId, '#accounts')}><UserPlus size={22} strokeWidth={1.75} aria-hidden="true" />{t.done.addPupils}</button>
          <button type="button" className="cw-btn cw-btn-outline" onClick={() => onOpenClass(create.classId)}>{t.done.openClass}<ArrowRight {...ICON} /></button>
          <button type="button" className="cw-btn cw-btn-quiet" onClick={reset}><Plus {...ICON} />{t.done.another}</button>
        </div>
        {create.warnings.length ? <div className="cw-notes"><h4>{t.createIssue.notesTitle}</h4><ul>{create.warnings.map((w, i) => <li key={i}>
          {w.row ? t.createIssue.meetingLine(w.row, noteWords(t.createIssue.notes, w.reason)) : noteWords(t.createIssue.notes, w.reason)}</li>)}</ul></div> : null}
      </div> : <>
        <div className="cw-body" ref={bodyRef}>
          {step === 0 ? courseStep : step === 1 ? scheduleStep : step === 2 ? teacherStep : confirmStep}
        </div>
        <footer className="cw-foot" ref={footRef}>
          <div className="cw-foot-left">
            <button type="button" className="cw-btn cw-btn-outline cw-save" onClick={saveNow} disabled={busy || locked} data-saved={isSaved || undefined}>
              {isSaved ? <Check {...ICON} /> : <Save {...ICON} />}<span className="cw-save-words">{isSaved ? t.saved : t.save}</span></button>
            <p className="cw-status" aria-live="polite" data-tone={statusTone}>
              {status && !busy ? (statusTone === 'fix' ? <AlertTriangle {...ICON} /> : <CircleCheck {...ICON} />) : null}{status}</p>
          </div>
          <div className="cw-actions">
            {step > 0 ? <button type="button" className="cw-btn cw-btn-outline" disabled={locked || busy} onClick={() => goStep((step - 1) as WizardStep)}>
              <ArrowLeft {...ICON} />{t.back}</button> : null}
            {step < 3
              ? <button type="button" className="cw-btn cw-btn-primary" onClick={next}>{nextLabel(t.next(t.steps[step + 1].title), t.steps[step + 1].title)}<ArrowRight {...ICON} /></button>
              : <button type="button" className="cw-btn cw-btn-primary" onClick={() => void runCreate()} disabled={busy} aria-busy={busy || undefined}>
                {busy ? t.creating : t.create}<Check {...ICON} /></button>}
          </div>
        </footer>
      </>}
    </div>
  </div>;
}
