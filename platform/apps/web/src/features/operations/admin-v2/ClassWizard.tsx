/**
 * Set up a new class (T1 P4 + P4·B), new look. One connected rail: Course & campus → Schedule → Teacher → Pay & confirm.
 * The rules live in classWizardModel / classWizardChoices / classWizardDefaults / classWizardCreate; this file draws them.
 * Course, campus, mode, teacher and room are big cards or chips, never drop-downs (PLAN_NOW P4). All words: i18n/class-wizard.
 * P4 finish (19 Nov): drawn with the P4 kit in @algorithmics/ui (StepRail, WizardFrame, WizardNav, ChoiceGroup + chips,
 * cards and mode cards, TextField, DateField, SummaryPanel, PayPreview, ClashWarning, Confirmation, WizardButton), inside
 * .kit-staff so every piece reads the pine staff tokens. Still local until the kit has them: the time box, the count box,
 * the flexible-time rows, the meeting list beside the schedule and the day-off tags (REQUEST to Claude).
 */
import { Fragment, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ArrowLeft, ArrowRight, CalendarDays, Check, CircleCheck, Flame, Minus, Pencil, Plus, RotateCcw, Save, Sun, UserPlus, UserRound, Wallet, X } from 'lucide-react';
import { ChoiceCard, ChoiceChip, ChoiceGroup, ClashWarning, Confirmation, CourseCard, createMotion, DateField, formatKitTime, kitTimes, MeetingList, ModeCard, NumberField,
  OrbitalLoader, PayPreview, SelectField, Skeleton, StepRail, SummaryPanel, TextField, WizardButton, WizardFrame, WizardNav, type GsapLike, type KickerTone,
  type SelectOption, type WizardStep as KitStep } from '@algorithmics/ui';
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
import { courseLessonError, saveCourseLesson } from './CourseLessonDialog';
import { coursePageEn, coursePageTh } from './catalog-pages.i18n';
import './catalog-pages.css';
import './class-wizard.css';

type Touch = 'campus' | 'count' | 'teacher' | 'name' | 'start';
type FailWords = 'createPlanInvalid' | 'createUncertain' | 'createFailed';
type CreateState = { kind: 'idle' } | { kind: 'busy' } | { kind: 'issues'; issues: CreateIssue[] } | { kind: 'failed'; words: FailWords }
  | { kind: 'done'; classId: string; name: string; count: number; warnings: CreateIssue[] };
/** The model's problems, plus two the screen adds: a first day that has already passed (P4 fix 7), and a meeting
 * today at a time that has already passed (gate b8e9dcd0 code 2). */
type Issue = WizardProblem | 'pastDate' | 'pastTime';

export const WIZARD_MODES: readonly WizardMode[] = ['weekly', 'oneDay', 'intensive', 'flexible'];
const MODE_TONE: Record<WizardMode, KickerTone> = { weekly: 'fits', oneDay: 'saved', intensive: 'look', flexible: 'primary' };
const LENGTHS = [45, 60, 90, 120, 150, 180];
const GAPS = [0, 10, 15, 30, 45, 60];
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
/** Staff icons: lucide stroke 1.75 (design.md). */
const ICON = { size: 18, strokeWidth: 1.75, 'aria-hidden': true } as const;
/** The Next words. A narrow button breaks after "Next:" or at a break the i18n step name marks with U+200B (Thai has no
 *  spaces: "ค่าสอน|และยืนยัน"), never inside a word such as "ครูผู้สอน" (gate b8e9dcd0 round 4, F-b). */
function nextLabel(words: string, title: string): ReactNode {
  const at = words.lastIndexOf(title);
  if (at < 0) return words;
  const pieces = title.split(String.fromCodePoint(0x200b));
  return <span>{words.slice(0, at)}<span className="cw-next-step">{pieces.map((piece, i) =>
    <Fragment key={i}>{i ? <wbr /> : null}<span className="cw-next-piece">{piece}</span></Fragment>)}</span>{words.slice(at + title.length)}</span>;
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
  const titleRef = useRef<HTMLHeadingElement>(null), headRef = useRef<HTMLHeadingElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null), rootRef = useRef<HTMLDivElement>(null);
  const firstStep = useRef(true), wasActive = useRef(false);
  const wiz = useClassWizardData(data, draft, active);
  const [linkTarget, setLinkTarget] = useState<{ id: string; title: string } | null>(null);
  const [soldPick, setSoldPick] = useState('');
  const [linkError, setLinkError] = useState('');
  const [linkBusy, setLinkBusy] = useState(false);
  const [linkStale, setLinkStale] = useState(false);
  const linkDialog = useRef<HTMLDialogElement>(null);
  const linking = useRef(false);
  const linkErrorRef = useRef<HTMLParagraphElement>(null);
  const linkable = wiz.linkableCourses ?? [];
  const selectedSold = linkable.find(course => course.id === soldPick);
  useEffect(() => { if (linkTarget && !linkDialog.current?.open) linkDialog.current?.showModal(); }, [linkTarget]);
  useEffect(() => { if (linkError) linkErrorRef.current?.focus(); }, [linkError]);
  const openLink = (target: { id: string; title: string }) => {
    setSoldPick(''); setLinkError(''); setLinkStale(false); setLinkTarget(target);
  };
  const linkLessons = async () => {
    if (!linkTarget || !selectedSold || linkStale || linking.current || wiz.catalogFailed) return;
    linking.current = true; setLinkBusy(true); setLinkError('');
    const key = ['operational-course-catalog', auth.session?.user.id, auth.profile?.org_id];
    try {
      await saveCourseLesson(selectedSold, linkTarget.id);
      await queryClient.invalidateQueries({ queryKey: key });
      linkDialog.current?.close();
    } catch (error) {
      const code = (error as { code?: string } | null)?.code;
      if (code === '40001' || code === '42501') { setLinkStale(true); void queryClient.invalidateQueries({ queryKey: key }); }
      setLinkError(courseLessonError(error, locale === 'th' ? coursePageTh : coursePageEn));
    } finally { linking.current = false; setLinkBusy(false); }
  };
  const selectedReady = !!wiz.lessonCourse?.rate && wiz.lessonCourse.teacherCount > 0 && !wiz.catalogFailed;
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
  // Thai dates are said the Thai way, with the Buddhist year (gate b8e9dcd0 V4).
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
  const dayLabel = (day: string) => validDay(day) ? dayFmt.format(new Date(`${day}T05:00:00Z`)).replace(/ /g, '\u00a0') : day;
  const rateDay = (day: string) => validDay(day) ? rateFmt.format(new Date(`${day}T05:00:00Z`)).replace(/ /g, '\u00a0') : day;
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
  // One page scroll everywhere (gate b8e9dcd0 V1): the kit footer sticks to the bottom of the window, so a field the
  // keyboard reaches must stop above it. class-wizard.css reads --cw-foot-h, measured here each time the footer changes
  // size (a status line, a longer language, a wrapped button), so the gap is never a guess (codes 4, 5, 8).
  useLayoutEffect(() => {
    const root = rootRef.current;
    const foot = root?.querySelector?.<HTMLElement>('.kit-wz-nav');
    if (!root || !foot || typeof ResizeObserver === 'undefined' || typeof foot.getBoundingClientRect !== 'function') return;
    const place = () => root.style.setProperty('--cw-foot-h', `${Math.ceil(foot.getBoundingClientRect().height)}px`);
    place();
    const watch = new ResizeObserver(place);
    watch.observe(foot);
    return () => watch.disconnect();
  }, [active, done]);
  // Each new step: its heading takes focus, so a screen reader hears where it is; the new circle springs in.
  useEffect(() => {
    const stop = stepInDot(rootRef.current?.querySelector?.('.kit-wz-step[data-state="now"] .kit-wz-dot'));
    if (firstStep.current) firstStep.current = false; else headRef.current?.focus?.();
    return stop;
  }, [step]);
  // The teacher default: the first teacher free at every meeting, until the admin picks one.
  useEffect(() => {
    if (!draft.courseId || touched.has('teacher') || !wiz.timetableReady || locked) return;
    if (wiz.teachers.some(x => x.id === draft.teacherId && x.busy === 0)) return;
    const id = defaultTeacher(wiz.teachers);
    if (id !== draft.teacherId) setDraft(d => ({ ...d, teacherId: id }));
  }, [draft.courseId, draft.teacherId, touched, wiz.teachers, wiz.timetableReady, locked]);

  const named = (next: WizardDraft): WizardDraft => {
    if (touched.has('name')) return next;
    // P4·C: the suggested name uses the lesson course's title (the one "Course" the admin picked), not the sold name.
    const c = wiz.courses.find(x => x.id === next.courseId);
    const title = wiz.lessonCourses.find(x => !!c && x.sold?.id === c.id)?.title ?? c?.name;
    return c && title ? { ...next, name: suggestedClassName(title, next.schedule, t.weekdayShort) } : next;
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
    // Focus the first problem. Its words must show above the sticky footer too (short school laptops, phones): when
    // they sit under it, the choice nearest the words takes focus and the words scroll into view.
    // Both the box and its words are brought above the footer (and below the top bar) on every size; on a phone the
    // browser's own focus scroll leaves them under the sticky footer (gate 3fc9418e item 1).
    requestAnimationFrame(() => {
      const first = bodyRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-problem-focus]');
      if (!first) return;
      const ids = (first.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
      const words = ids.map(id => document.getElementById(id)).filter((el): el is HTMLElement => !!el).pop();
      const group = first.closest('.kit-wz-group');
      const near = words && group ? [...group.querySelectorAll<HTMLElement>('[aria-invalid="true"]')].pop() ?? first : first;
      near.focus({ preventScroll: true });
      const footTop = rootRef.current?.querySelector('.kit-wz-nav')?.getBoundingClientRect().top ?? window.innerHeight;
      const top = Math.min(near.getBoundingClientRect().top, words?.getBoundingClientRect().top ?? Infinity);
      const bottom = Math.max(near.getBoundingClientRect().bottom, words?.getBoundingClientRect().bottom ?? -Infinity);
      const room = footTop - 16;
      // Fits between the top of the screen and the footer: scroll so the pair ends just above the footer, or starts at
      // the top when it is above the screen. Taller than the room: its top goes to the top.
      if (top >= 16 && bottom <= room) return;
      const by = bottom - top > room - 16 || top < 16 ? top - 16 : bottom - room;
      window.scrollBy({ top: by, behavior: 'auto' });
    });
  };
  const checkSelectedCourse = () => {
    if (selectedReady) return true;
    if (step !== 0) goStep(0);
    return false;
  };
  const next = () => {
    if (issuesNow(step).length) { showProblems(); return; }
    if (checkSelectedCourse()) goStep((step + 1) as WizardStep);
  };

  const runCreate = async () => {
    if (!checkSelectedCourse()) return;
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

  // Problems sit next to their field, only after Next or Create was pressed on this step. One exception: a schedule that
  // makes no meetings comes from the admin's own picks (22:00 with 2 a day runs past midnight), so it shows at once rather
  // than behind a ready-looking Next (P4 critique A, late state).
  const shownNow = (p: Issue) => tried[step] || p === 'noMeetings';
  const shownProblems = problems.filter(shownNow);
  const fieldProblems = (field: string) => shownProblems.filter(p => PROBLEM_FIELD[p] === field);
  const invalid = (field: string) => fieldProblems(field).length > 0 || undefined;
  const errId = (field: string) => `${uid}-${field}-err`;
  /** The problem words for a field (the kit draws them with its own look), or nothing. */
  const problemWords = (field: string): ReactNode => {
    const list = fieldProblems(field);
    return list.length ? <span className="cw-problem-parts">{list.map(p => <span key={p}>{words(p)}</span>)}</span> : undefined;
  };
  /** A panel's problem line (the clash panel is no kit field): the warning picture, then the words. */
  const problemLine = (field: string) => {
    const said = problemWords(field);
    return said ? <p id={errId(field)} className="kit-wz-field-error"><AlertTriangle {...ICON} /><span>{said}</span></p> : null;
  };
  const warn = <AlertTriangle {...ICON} />;
  /** A choice group's problem line: the picture first, then the words (kit ChoiceGroup `problem`; never colour alone). */
  const groupProblem = (field: string): ReactNode => { const w = problemWords(field); return w ? <>{warn}{w}</> : undefined; };
  const tick = <Check size={18} strokeWidth={2.25} aria-hidden="true" />;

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

  // ---- Step 1: Course & campus
  const courseStep = <>
    {/* Only when this step filled something in: it holds the campus and the course, and the course is never picked for
        the admin (P4·C review 6: the line showed with no campus on record). */}
    {from.from.campus === 'mostUsed' && draft.campus ? <p className="cw-from-all">{t.from.changeAny}</p> : null}
    <ChoiceGroup legend={t.campus} name={`${uid}-campus`} layout="chips" tick={tick} invalid={!!invalid('campus')} problem={groupProblem('campus')}
      hint={!touched.has('campus') && wiz.campuses.length ? t.from.campus[from.from.campus] : t.campusHelp}>
      {wiz.campuses.map(c => <ChoiceChip key={c} label={c} value={c} checked={!showOther && draft.campus === c}
        onChange={() => { touch('campus'); setOtherCampus(false); update({ campus: c }); }} />)}
      <ChoiceChip key="__other" label={t.otherCampus} value="__other" checked={showOther}
        onChange={() => { touch('campus'); setOtherCampus(true); update({ campus: knownCampus ? '' : draft.campus }); }} />
    </ChoiceGroup>
    {showOther ? <TextField label={t.otherCampusName} value={draft.campus} maxLength={80} onChange={campus => update({ campus })} /> : null}

    <ChoiceGroup legend={t.course} name={`${uid}-course`} layout="cards" tick={tick} invalid={!!invalid('course')} problem={groupProblem('course')}
      hint={<span className="cw-course-help">{t.courseLessonHelp}</span>}>
      {wiz.loading ? <div className="cw-loading">
        <OrbitalLoader label={t.loading} size={40} />
        <Skeleton shape="card" label={t.loading} /><Skeleton shape="card" label={t.loading} />
      </div> : wiz.catalogFailed ? <div className="cw-alert" role="alert">{warn}<p>{t.catalogFailed}</p>
        <WizardButton variant="outline" icon={<RotateCcw {...ICON} />} onClick={wiz.retryCatalog}>{t.retry}</WizardButton></div>
      : !wiz.lessonCourses.length ? <p className="cw-empty">{t.noLessonCourses}</p>
      // P4·C: ONE course = the course with the lessons (Owner order), on Claude's CourseCard kit piece (P4-o). Picking
      // it picks the sold course behind it (pay, teachers); an unready one carries its own Set up button inside the card.
      : wiz.lessonCourses.map(c => {
        const amount = c.rate ? Number(c.rate.amount) : 0;
        const payAmount = Number.isInteger(amount) ? baht.format(amount).replace(/\.00$/, '') : baht.format(amount);
        const payText = c.rate ? t.courseReadyPay(payAmount, Number(c.rate.per_minutes), c.teacherCount) : '';
        const ready = !!c.sold && !!c.rate && c.teacherCount > 0;
        return <CourseCard key={c.id} value={c.id} disabled={!ready}
          checked={ready && draft.courseId === c.sold?.id} onChange={() => { if (ready && c.sold) pickCourse(c.sold.id); }}
          title={c.title} count={t.courseLessons(c.lessonCount)}
          line={!ready && payText ? payText : undefined}
          ready={ready ? { icon: <Check size={16} strokeWidth={2.25} aria-hidden="true" />, text: payText } : undefined}
          missing={ready ? undefined : {
            text: !c.sold ? t.courseNotReady : !c.rate ? t.courseMissingRate : t.courseMissingTeachers,
            button: !c.sold && linkable.length ? <WizardButton variant="outline" onClick={() => openLink(c)}>{t.courseLink}</WizardButton>
              : <WizardButton variant="outline" href="/admin/courses#lesson-setup">{t.courseSetUp}</WizardButton>,
          }} />;
      })}
    </ChoiceGroup>

    <div className="cw-pair">
      <TextField label={t.name} value={draft.name} maxLength={MAX_NAME} help={t.nameHelp} error={problemWords('name')} errorIcon={warn}
        onChange={name => { touch('name'); setDraft(d => ({ ...d, name })); }} />
      {/* The code is kept in small letters; the box shows it the way it is saved. */}
      <TextField label={t.code} value={draft.code} maxLength={MAX_CODE + 10} help={t.codeHelp} error={problemWords('code')} errorIcon={warn}
        onChange={code => update({ code: code.toLowerCase() })} />
    </div>

    <ChoiceGroup legend={t.platform} name={`${uid}-platform`} layout="cards" tick={tick}>
      <ChoiceCard value="ours" checked={draft.platform === 'ours'} onChange={() => update({ platform: 'ours' })} title={t.platformOurs} line={t.platformOursLine} />
      <ChoiceCard value="algonova" checked={draft.platform === 'algonova'} onChange={() => update({ platform: 'algonova' })} title={t.platformAlgonova} line={t.platformAlgonovaLine} />
    </ChoiceGroup>
  </>;

  // ---- Step 2: Schedule (P4·B: four modes)
  // Lengths, meetings a day and breaks are chips, never drop-downs (kit note: a length is a ChoiceGroup of chips).
  const lengthChips = (name: string, value: number, onPick: (n: number) => void) =>
    <ChoiceGroup legend={t.length} name={`${uid}-${name}`} layout="chips" tick={tick}>
      {[...new Set([...LENGTHS, value])].sort((a, b) => a - b).map(n => <ChoiceChip key={n} value={String(n)} checked={value === n}
        label={n === 90 ? t.lengthUsual(t.minutes(n)) : t.minutes(n)} onChange={() => onPick(n)} />)}
    </ChoiceGroup>;
  // The date box shows the day in the page's language; the line below it also names the weekday (P4 fix 15).
  const startField = (label: string) => <DateField label={label} value={s.startDate} locale={locale} pickLabel={t.pickDate} icon={<CalendarDays {...ICON} />}
    placeholder={t.pickDay} min={today} help={validDay(s.startDate) ? t.dateWords(longDay(s.startDate), yearOf(s.startDate)) : undefined}
    error={problemWords('start') ?? (noMeetingsCause === 'start' ? t.problem.noMeetings : undefined)} errorIcon={warn}
    onChange={day => { touch('start'); sched({ startDate: day }); }} />;
  // Kit P4-j fields (KIT_GATE PASS 20 Nov 01:06). A schedule-level problem (no meetings: past midnight, a bad time, the
  // count, the 60 cap) is said next to the box that caused it, and again in "The meetings".
  const noMeetingWords = noMeetingsWhy === 'cap' ? t.scheduleCap : noMeetingsWhy === 'late' ? t.scheduleLate : t.problem.noMeetings;
  // 06:00-22:00 every 15 minutes (kit kitTimes, "10:00 น." / "10:00"). A kept time off that list stays in it, so the kit
  // SelectField takes the list rather than TimeField (TimeField's list is fixed).
  const timeOptions = (value: string): SelectOption[] => {
    const list = kitTimes(locale);
    return validTime(value) && !list.some(o => o.value === value)
      ? [...list, { value, label: formatKitTime(value, locale) }].sort((a, b) => a.value.localeCompare(b.value)) : list;
  };
  const timeField = <SelectField label={t.time} name={`${uid}-time`} value={validTime(s.time) ? s.time : ''} placeholder={t.pickTime}
    options={timeOptions(s.time)} onChange={time => sched({ time })} errorIcon={warn}
    error={problemWords('time') ?? (timeWrong ? noMeetingWords : undefined)} />;
  const countFrom = !touched.has('count') && s.mode === 'weekly' && !!draft.courseId;
  const countField = (label: string) => <NumberField label={label} name={`${uid}-count`} value={s.count || null} min={1} max={COUNT_MAX[s.mode]}
    help={countFrom ? (from.from.count === 'pastClasses' ? t.from.count.pastClasses(from.pastRounds) : t.from.count.standard(s.count)) : undefined}
    error={countWrong ? noMeetingWords : undefined} errorIcon={warn}
    less={{ label: t.countLess(label), icon: <Minus {...ICON} /> }} more={{ label: t.countMore(label), icon: <Plus {...ICON} /> }}
    onChange={n => { touch('count'); sched({ count: Math.min(COUNT_MAX[s.mode], Math.max(0, n ?? 0)) }); }} />;
  const weekdayChips = <ChoiceGroup legend={t.weekdays} name={`${uid}-days`} layout="chips" multiple tick={tick}
    invalid={noMeetingsCause === 'days'} problemId={noMeetingsCause === 'days' ? errId('schedule') : undefined}>
    {WEEK_ORDER.map(d => <ChoiceChip key={d} value={String(d)} label={t.weekdayShort[d]} fullLabel={t.weekdayLong[d]} checked={s.weekdays.includes(d)}
      onChange={(_, on) => sched({ weekdays: on ? [...s.weekdays, d].sort((a, b) => a - b) : s.weekdays.filter(x => x !== d) })} />)}
  </ChoiceGroup>;
  const modeFields = s.mode === 'oneDay' ? <><div className="cw-row">{startField(t.date)}{timeField}</div>{lengthChips('length', s.minutes, minutes => sched({ minutes }))}</>
    : s.mode === 'weekly' ? <>
      <div className="cw-row">{startField(t.startDate)}{countField(t.weeklyCount)}</div>
      {weekdayChips}
      <div className="cw-row">{timeField}</div>
      {lengthChips('length', s.minutes, minutes => sched({ minutes }))}
    </> : s.mode === 'intensive' ? <>
      <div className="cw-row">{startField(t.startDate)}{countField(t.intensiveCount)}</div>
      {weekdayChips}
      <div className="cw-row">{timeField}</div>
      {lengthChips('length', s.minutes, minutes => sched({ minutes }))}
      <ChoiceGroup legend={t.perDay} name={`${uid}-perday`} layout="chips" tick={tick}>
        {Array.from({ length: MAX_PER_DAY }, (_, i) => i + 1).map(n => <ChoiceChip key={n} value={String(n)} label={String(n)} checked={s.perDay === n}
          onChange={() => sched({ perDay: n })} />)}
      </ChoiceGroup>
      {s.perDay > 1 ? <ChoiceGroup legend={t.gap} name={`${uid}-gap`} layout="chips" tick={tick}>
        {[...new Set([...GAPS, s.gapMinutes])].sort((a, b) => a - b).map(n => <ChoiceChip key={n} value={String(n)} label={t.minutes(n)} checked={s.gapMinutes === n}
          onChange={() => sched({ gapMinutes: n })} />)}
      </ChoiceGroup> : null}
      {meetings.length ? <p className="kit-wz-help">{t.perDayTimes(firstDayTimes)}</p> : null}
    </> : <>
      <div className="cw-row">{startField(t.startDate)}{countField(t.flexibleWeeks)}</div>
      <fieldset className="kit-wz-group">
        <legend className="kit-wz-legend">{t.slots}</legend>
        <p className="kit-wz-hint">{t.slotsHelp}</p>
        <ol className="cw-slots">{s.slots.map((slot, i) => <li key={i} className="cw-slot">
          <SelectField label={t.slotDay} name={`${uid}-slot-${i}-day`} value={String(slot.weekday)} onChange={v => setSlot(i, { weekday: Number(v) })}
            options={WEEK_ORDER.map(d => ({ value: String(d), label: t.weekdayLong[d] }))} />
          <SelectField label={t.time} name={`${uid}-slot-${i}-time`} value={validTime(slot.time) ? slot.time : ''} placeholder={t.pickTime}
            options={timeOptions(slot.time)} onChange={time => setSlot(i, { time })} errorIcon={warn}
            error={pastSlots.includes(i) ? problemWords('time') : timeWrong && !validTime(slot.time) ? noMeetingWords : undefined} />
          <SelectField label={t.length} name={`${uid}-slot-${i}-len`} value={String(slot.minutes)} onChange={v => setSlot(i, { minutes: Number(v) })}
            options={[...new Set([...LENGTHS, slot.minutes])].sort((a, b) => a - b).map(n => ({ value: String(n), label: n === 90 ? t.lengthUsual(t.minutes(n)) : t.minutes(n) }))} />
          <button type="button" className="cw-icon-btn" aria-label={t.removeSlot(i + 1)} disabled={s.slots.length === 1}
            onClick={() => sched({ slots: s.slots.filter((_, j) => j !== i) })}><X {...ICON} /></button>
        </li>)}</ol>
        <WizardButton variant="outline" icon={<Plus {...ICON} />}
          onClick={() => sched({ slots: [...s.slots, { ...(s.slots[s.slots.length - 1] ?? { weekday: 1, time: s.time, minutes: s.minutes }) }] })}>{t.addSlot}</WizardButton>
      </fieldset>
    </>;
  // One day has no days off: the box hides, and days off added in another mode wait in the setup for it (gate 2dbc910e C/D).
  const dayOffReady = validDay(dayOff) && !s.skipDates.includes(dayOff);
  const daysOff = s.mode === 'oneDay' ? null : <fieldset className="kit-wz-group cw-days-off">
    <legend className="kit-wz-legend">{t.daysOff}</legend>
    <div className="cw-inline">
      <DateField label={t.dayOffDate} value={dayOff} locale={locale} pickLabel={t.pickDate} icon={<CalendarDays {...ICON} />} placeholder={t.pickDay}
        help={validDay(dayOff) ? t.dateWords(longDay(dayOff), yearOf(dayOff)) : t.dayOffHint} onChange={setDayOff} />
      <WizardButton variant="outline" icon={<Plus {...ICON} />} disabled={!dayOffReady}
        onClick={() => { sched({ skipDates: [...s.skipDates, dayOff].sort() }); setDayOff(''); }}>{t.addDayOff}</WizardButton>
    </div>
    {s.skipDates.length ? <ul className="cw-offs">{s.skipDates.map(d => <li key={d} className="cw-tag">{dayLabel(d)}
      <button type="button" className="cw-icon-btn cw-icon-small" aria-label={t.removeDayOff(dayLabel(d))} onClick={() => sched({ skipDates: s.skipDates.filter(x => x !== d) })}><X {...ICON} /></button>
    </li>)}</ul> : null}
  </fieldset>;
  // "The meetings" is the kit MeetingList (P4-j): the count and dates, then day | time | length rows. With no meetings its
  // line says why (the words the day chips and boxes point to), in the problem tone once it is a problem.
  const plan = <div className="cw-plan">
    <MeetingList title={t.planList} level={4} more={t.planMore} columns={t.planColumns}
      line={meetings.length
        ? <span className="cw-plan-line" aria-live="polite"><strong>{t.planCount(meetings.length)}</strong>
          <span>{t.planRange(dayLabel(meetings[0].day), dayLabel(meetings[meetings.length - 1].day))}</span></span>
        : <span id={errId('schedule')} className={invalid('schedule') ? 'kit-wz-field-error' : 'cw-plan-none'} aria-live="polite">
          {invalid('schedule') ? warn : null}<span>{noMeetingWords}</span></span>}
      rows={meetings.map((m, i) => ({ key: `${m.day}-${m.time}-${i}`, day: dayLabel(m.day), time: t.clock(m.time), length: t.minutes(m.minutes) }))} />
  </div>;
  const modeIcon: Record<WizardMode, ReactNode> = { weekly: <CalendarDays {...ICON} />, oneDay: <Sun {...ICON} />, intensive: <Flame {...ICON} />, flexible: <UserRound {...ICON} /> };
  const scheduleStep = <>
    <ChoiceGroup legend={t.mode} name={`${uid}-mode`} layout="modes" tick={tick}>
      {WIZARD_MODES.map(mode => <ModeCard key={mode} mode={mode} icon={modeIcon[mode]} kicker={t.modes[mode].tag} kickerTone={MODE_TONE[mode]}
        title={t.modes[mode].title} line={t.modes[mode].line} checked={s.mode === mode} onChange={() => pickMode(mode)} />)}
    </ChoiceGroup>
    <div className="cw-split">
      <div className="cw-panel">{modeFields}{daysOff}</div>
      {plan}
    </div>
  </>;

  // ---- Step 3: Teacher and room, with the clash check next to them
  const clashState = meetings.length ? wiz.clash.state : 'none';
  const clashId = `${uid}-clash-warning`;
  const clashWarning = (fix?: ReactNode, announce?: boolean) => <ClashWarning id={clashId} icon={warn} announce={announce} title={t.problem.teacherClash}
    meeting={<ul className="cw-clash-list">{clashLines.slice(0, 5).map((line, i) => <li key={i}>{line}</li>)}</ul>}
    cause={clashLines.length > 5 ? t.planMore(clashLines.length - 5) : t.clash.fix} fix={fix} />;
  const clashPanel = <aside className="cw-side" aria-labelledby={`${uid}-clash`} data-state={clashState}>
    <h4 id={`${uid}-clash`}>{t.steps[2].sub}</h4>
    {clashState === 'none' ? <p className="kit-wz-help">{t.problem.noMeetings}</p>
      : clashState === 'checking' ? <OrbitalLoader label={t.clash.checking} size={36} />
      : clashState === 'unavailable' ? <div className="cw-alert" role="alert">{warn}<p>{t.clash.unavailable}</p>
        <WizardButton variant="outline" icon={<RotateCcw {...ICON} />} onClick={wiz.retryTimetable}>{t.clash.retry}</WizardButton></div>
      : clashState === 'clash' ? clashWarning()
      : <p className="cw-ok" role="status"><CircleCheck {...ICON} />{t.clash.clear}</p>}
    {problemLine('clash')}
  </aside>;
  const teacherStep = <div className="cw-split">
    <div className="cw-main">
      <ChoiceGroup legend={t.teacher} name={`${uid}-teacher`} layout="cards" tick={tick} invalid={!!invalid('teacher')} problem={groupProblem('teacher')}
        problemId={clashState === 'clash' ? clashId : undefined}
        hint={touched.has('teacher') && (teacherFrom === 'free' || (teacherFrom === 'adminFree' && pickedFree)) ? t.teacherHelp : t.from.teacher[teacherFrom]}>
        {!draft.courseId ? null : !wiz.teachers.length ? <p className="cw-empty">{t.noTeachers}</p>
          : wiz.teachers.map(x => <ChoiceCard key={x.id} value={x.id} checked={draft.teacherId === x.id} title={x.name}
            onChange={() => { touch('teacher'); update({ teacherId: x.id }); }}
            line={<span className="cw-card-line" data-tone={x.busy === null ? 'wait' : x.busy === 0 ? 'free' : 'busy'}>
              {x.busy === null ? t.from.teacher.checking : x.busy === 0 ? t.teacherFree : t.teacherBusyCount(x.busy)}</span>} />)}
      </ChoiceGroup>
      <ChoiceGroup legend={t.room} name={`${uid}-room`} layout="chips" tick={tick}>
        <ChoiceChip value="" label={t.noRoom} checked={!draft.roomId} onChange={() => update({ roomId: '' })} />
        {wiz.rooms.map(r => <ChoiceChip key={r.id} value={r.id} checked={draft.roomId === r.id} onChange={() => update({ roomId: r.id })}
          label={r.busy ? `${r.name} · ${t.roomBusy}` : r.name} />)}
      </ChoiceGroup>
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
  const canEdit = !locked && !busy;
  const rows: [string, string, ReactNode, WizardStep][] = [
    ['course', t.summaryRows.course, wiz.lessonCourse?.title ?? wiz.course?.name ?? t.none, 0], ['campus', t.summaryRows.campus, draft.campus || t.none, 0],
    ['name', t.summaryRows.name, draft.name || t.none, 0], ['code', t.summaryRows.code, draft.code.trim().toLowerCase() || t.none, 0],
    ['platform', t.summaryRows.platform, draft.platform === 'ours' ? t.platformOurs : t.platformAlgonova, 0],
    ['schedule', t.summaryRows.schedule, scheduleWords, 1], ['teacher', t.summaryRows.teacher, teacherName || t.none, 2], ['room', t.summaryRows.room, roomName || t.noRoom, 2],
  ];
  const confirmProblems = tried[3] ? problems.filter(p => p !== 'teacherClash') : [];
  // Create with a clash: the reason is said here and the way back takes focus (gate 2dbc910e M). It is the kit's own
  // outline button look; it carries data-problem-focus, which WizardButton cannot pass on.
  const clashBack = <button type="button" className="kit-wz-btn" data-variant="outline" disabled={!canEdit} onClick={() => goStep(2)}
    data-problem-focus={tried[3] || undefined} aria-describedby={tried[3] ? errId('clash-confirm') : undefined}>
    <span className="kit-wz-btn-icon" aria-hidden="true"><ArrowLeft {...ICON} /></span><span>{t.clash.changeTeacher}</span></button>;
  const confirmStep = <div className="cw-split">
    <div className="cw-main">
      <SummaryPanel title={t.summary} editIcon={<Pencil {...ICON} />} rows={rows.map(([key, label, value, to]) => ({ key, label, value,
        ...(canEdit ? { editLabel: t.change, editName: t.changeRow(label), onEdit: () => goStep(to) } : {}) }))} />
    </div>
    <div className="cw-side-stack">
      <PayPreview title={t.pay.title} icon={<Wallet {...ICON} />}
        lines={pay.state === 'ready' && pay.total !== null ? pay.lines.map((l, i) => ({ key: String(i), label: t.pay.each(baht.format(l.each), l.minutes), amount: t.pay.count(l.count) })) : []}
        total={pay.state === 'ready' && pay.total !== null ? { label: t.pay.total, amount: baht.format(pay.total) } : undefined}
        source={pay.state === 'ready' ? <span className="cw-pay-source"><span>{t.pay.rateFrom(rateDay(pay.rateFrom))}</span><span>{t.pay.bonusNote}</span></span> : null}
        missing={pay.state === 'ready' && pay.total !== null ? undefined : <>{warn}<span>{t.pay[pay.state === 'ready' ? 'noRate' : pay.state]}</span></>} />
      <section className="cw-side" aria-labelledby={`${uid}-check`} data-state={clashState}>
        <h4 id={`${uid}-check`}>{t.steps[2].sub}</h4>
        {clashState === 'none' ? <p className="kit-wz-help">{t.problem.noMeetings}</p>
          : clashState === 'clear' ? <p className="cw-ok"><CircleCheck {...ICON} />{t.clash.clear}</p>
          : clashState === 'checking' ? <OrbitalLoader label={t.clash.checking} size={32} />
          : clashState === 'unavailable' ? <><p className="kit-wz-field-error">{warn}<span>{t.clash.unavailable}</span></p>
            <WizardButton variant="outline" icon={<RotateCcw {...ICON} />} onClick={wiz.retryTimetable}>{t.clash.retry}</WizardButton></>
          : <>
            {clashWarning(clashBack, tried[3])}
            {tried[3] ? <p id={errId('clash-confirm')} className="cw-sr">{t.problem.teacherClash}</p> : null}
          </>}
      </section>
    </div>
    {confirmProblems.length ? <div className="cw-alert cw-wide" role="alert">{warn}<ul>{confirmProblems.map(p => <li key={p}>
      <span>{words(p)}</span> <WizardButton variant="quiet" onClick={() => goStep(PROBLEM_STEP[p])}>{t.change}<span className="cw-sr"> {t.steps[PROBLEM_STEP[p]].title}</span></WizardButton>
    </li>)}</ul></div> : null}
    {create.kind === 'issues' ? <div className="cw-alert cw-wide" role="alert">{warn}<div>
      <p><strong>{t.createIssue.title}</strong> {t.createIssue.fixThen}</p>
      <ul>{create.issues.map((x, i) => <li key={i}>{x.row ? t.createIssue.meetingLine(x.row, issueWords(t.createIssue.reasons, x.reason)) : issueWords(t.createIssue.reasons, x.reason)}</li>)}</ul>
    </div></div> : null}
    {create.kind === 'failed' ? <div className="cw-alert cw-wide" role="alert">{warn}<p>{t[create.words]}</p></div> : null}
  </div>;

  // "Save for later" (V3, mock W): the setup also keeps itself as it changes; this keeps it on the spot. "Saved" shows only
  // when the browser really kept it; otherwise the status line says it could not (gate 5755dbf1 L4). The result is said in
  // the status line, which a screen reader hears (L5), until the setup changes. Its words stay on every screen size (gate
  // fab6bedc 1: no icon-only Save on phones).
  const isSaved = savedDraft === draft;
  const saveNow = () => {
    const st = store(), ok = !!st && !!actor && saveWizardDraft(st, actor, draft, Date.now());
    setSavedDraft(ok ? draft : null);
    setSaveNote({ ok, draft });
  };
  const note = saveNote && saveNote.draft === draft ? saveNote : null;

  const replied = create.kind === 'issues' || create.kind === 'failed';
  const fixing = shownProblems.length > 0;
  const saveLine = !busy && !fixing && note ? (note.ok ? t.savedNote : t.saveFailed) : '';
  // On the schedule step "All set" names the count and the first day, so a short laptop that hides the boxes under the
  // footer still shows what Next will take forward (P4 critique A, 1366×657 at 110%); the full list stays in "The meetings".
  // Phones keep the short words: there the plan words made the footer taller (probe-foot.cjs, 375 EN, 390/375 TH).
  const readyWords: ReactNode = step === 1 && meetings.length
    ? <><span className="cw-ready-plan">{t.scheduleReady(t.planCount(meetings.length), dayLabel(meetings[0].day), meetings.length === 1)}</span>
      <span className="cw-ready-short">{t.stepReady}</span></> : t.stepReady;
  const status: ReactNode = busy ? t.creating : saveLine || (problems.length ? (fixing ? t.stepFix(shownProblems.length) : '')
    : step === 3 ? (replied ? '' : t.createReady) : readyWords);
  const statusTone = busy ? 'busy' : fixing || (!!saveLine && !note?.ok) ? 'missing' : 'ok';

  const railSteps: KitStep[] = t.steps.map((x, i) => {
    const state = done || i < step ? 'done' : i === step ? 'now' : 'ahead';
    return { key: String(i), name: x.title, sub: x.sub, state, stateLabel: t.stepState[state] };
  });
  const rail = <StepRail label={t.stepsLabel} steps={railSteps} count={t.stepOf(Math.min(step, 3) + 1)} doneIcon={<Check size={20} strokeWidth={2.25} aria-hidden="true" />}
    onGo={done || locked ? undefined : key => goStep(Number(key) as WizardStep)} disabled={busy} />;
  const nav = <WizardNav sticky statusTone={statusTone}
    save={<WizardButton variant="outline" icon={isSaved ? <Check {...ICON} /> : <Save {...ICON} />} disabled={busy || locked} onClick={saveNow}>{isSaved ? t.saved : t.save}</WizardButton>}
    // With problems shown, the count is a button: it takes the admin to the first problem (gate 3fc9418e item 1: on a phone
    // the problem sat under the footer and only the count showed).
    status={status ? fixing && !busy
      ? <button type="button" className="cw-fix-jump" onClick={showProblems}>{warn}<span>{status}</span></button>
      : <>{busy ? null : statusTone === 'missing' ? warn : <CircleCheck {...ICON} />}<span>{status}</span></> : null}
    back={step > 0 ? <WizardButton variant="outline" icon={<ArrowLeft {...ICON} />} disabled={locked || busy} onClick={() => goStep((step - 1) as WizardStep)}>{t.back}</WizardButton> : undefined}
    next={step < 3
      ? <WizardButton variant="primary" big iconAfter={<ArrowRight {...ICON} />} onClick={next}>{nextLabel(t.next(t.steps[step + 1].title), t.steps[step + 1].title)}</WizardButton>
      : <WizardButton variant="primary" big iconAfter={<Check {...ICON} />} busy={busy} onClick={() => void runCreate()}>{busy ? t.creating : t.create}</WizardButton>} />;

  return <div className="cw kit-staff" ref={rootRef} data-step={step} data-done={done || undefined}>
    <header className="cw-head">
      {back}
      <h2 id={headingId} ref={titleRef} tabIndex={-1}>{t.title}</h2>
    </header>
    {restored && !done ? <div className="cw-note" role="status"><RotateCcw {...ICON} /><p>{t.restored}</p>
      <WizardButton variant="quiet" onClick={reset}>{t.startOver}</WizardButton></div> : null}

    {/* Keys: the done screen and the step frame never share DOM nodes, so the done buttons are never born from the busy
        footer's disabled buttons (they showed disabled for ~240 ms after Create, P4 finish probe). */}
    {create.kind === 'done' ? <div className="cw-done" key="done">
      {rail}
      <Confirmation icon={<CircleCheck size={32} strokeWidth={1.75} aria-hidden="true" />} title={t.done.title} line={t.done.line(create.name, create.count)}
        details={create.warnings.length ? <div className="cw-notes"><h3>{t.createIssue.notesTitle}</h3><ul>{create.warnings.map((w, i) => <li key={i}>
          {w.row ? t.createIssue.meetingLine(w.row, noteWords(t.createIssue.notes, w.reason)) : noteWords(t.createIssue.notes, w.reason)}</li>)}</ul></div> : undefined}
        actions={<>
          <WizardButton variant="primary" big icon={<UserPlus size={22} strokeWidth={1.75} aria-hidden="true" />} onClick={() => onOpenClass(create.classId, '#accounts')}>{t.done.addPupils}</WizardButton>
          <WizardButton variant="outline" iconAfter={<ArrowRight {...ICON} />} onClick={() => onOpenClass(create.classId)}>{t.done.openClass}</WizardButton>
          <WizardButton variant="quiet" icon={<Plus {...ICON} />} onClick={reset}>{t.done.another}</WizardButton>
        </>} />
    </div> : <WizardFrame key="frame" busy={busy} rail={rail} nav={nav}>
      <div className="cw-body" ref={bodyRef}>
        {/* Where you are, for a screen reader: focused on each new step. The rail shows the same on screen. */}
        <h3 ref={headRef} tabIndex={-1} className="cw-sr">{t.stepTitle(step + 1, t.steps[step].title)}</h3>
        {step === 0 ? courseStep : step === 1 ? scheduleStep : step === 2 ? teacherStep : confirmStep}
      </div>
    </WizardFrame>}
    {linkTarget && <dialog ref={linkDialog} className="course-editor course-lesson-dialog cw-link-dialog" aria-labelledby={`${uid}-link-title`} aria-describedby={`${uid}-link-help`}
      onCancel={event => { if (linking.current) event.preventDefault(); }} onClose={() => setLinkTarget(null)}>
      <header><h2 id={`${uid}-link-title`}>{t.courseLinkTitle(linkTarget.title)}</h2></header>
      <form onSubmit={event => { event.preventDefault(); void linkLessons(); }}>
        <p id={`${uid}-link-help`}>{t.courseLinkHelp}</p>
        <SelectField label={t.courseLinkPick} value={soldPick} placeholder={t.courseLinkPlaceholder}
          options={linkable.map(course => ({ value: course.id, label: course.name }))} disabled={linkBusy || linkStale}
          onChange={value => { setSoldPick(value); setLinkError(''); }} />
        {linkError && <p ref={linkErrorRef} tabIndex={-1} role="alert">{linkError}</p>}
        <footer>
          <WizardButton variant="outline" disabled={linkBusy} onClick={() => linkDialog.current?.close()}>{t.courseLinkCancel}</WizardButton>
          <WizardButton type="submit" variant="primary" disabled={!selectedSold || linkStale || wiz.catalogFailed} busy={linkBusy}>{linkBusy ? t.courseLinkSaving : t.courseLink}</WizardButton>
        </footer>
      </form>
    </dialog>}
  </div>;
}
