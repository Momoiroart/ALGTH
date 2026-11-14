/**
 * Set up a new class (T1 P4 + P4·B), new look. One connected rail: Course & campus → Schedule → Teacher → Pay & confirm.
 * The rules live in classWizardModel / classWizardChoices / classWizardDefaults / classWizardCreate; this file draws them.
 * Course, campus, mode, teacher and room are big cards or chips, never drop-downs (PLAN_NOW P4). All words: i18n/class-wizard.
 */
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ArrowLeft, ArrowRight, Check, CircleCheck, Plus, RotateCcw, UserPlus, X } from 'lucide-react';
import { OrbitalLoader, Skeleton } from '@algorithmics/ui';
import { useAuth } from '../../auth/AuthProvider';
import { classWizardEn } from '../../../i18n/class-wizard.en';
import { classWizardTh } from '../../../i18n/class-wizard.th';
import { bahtFormatter } from '../domain';
import { invalidateCalendarQueries, rpc, type OpsData } from '../useOps';
import { bangkokToday, clearWizardDraft, DEFAULT_MEETINGS, defaultWizardDraft, MAX_CODE, MAX_NAME, MAX_PER_DAY, MAX_WIZARD_MEETINGS, readWizardDraft,
  saveWizardDraft, suggestedClassName, validDay, type FlexSlot, type WizardDraft, type WizardMode, type WizardProblem, type WizardSchedule,
  type WizardStep } from './classWizardModel';
import { createWizardClass, failureWordsKey, issueWords, noteWords, wizardCreateArgs, type CreateIssue, type CreateRpc } from './classWizardCreate';
import { campusChoices, defaultTeacher } from './classWizardChoices';
import { useClassWizardData } from './useClassWizardData';
import './class-wizard.css';

type Touch = 'campus' | 'count' | 'teacher' | 'name';
type FailWords = 'createPlanInvalid' | 'createUncertain' | 'createFailed';
type CreateState = { kind: 'idle' } | { kind: 'busy' } | { kind: 'issues'; issues: CreateIssue[] } | { kind: 'failed'; words: FailWords }
  | { kind: 'done'; classId: string; name: string; count: number; warnings: CreateIssue[] };

export const WIZARD_MODES: readonly WizardMode[] = ['weekly', 'oneDay', 'intensive', 'flexible'];
const MODE_TONE: Record<WizardMode, string> = { weekly: 'fits', oneDay: 'saved', intensive: 'look', flexible: 'tag' };
const LENGTHS = [45, 60, 90, 120, 150, 180];
const GAPS = [0, 10, 15, 30, 45, 60];
/** Monday first, like the mock (weekday numbers stay 0 = Sunday). */
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];
/** Which field a problem sits next to, and which step fixes it. */
const PROBLEM_FIELD: Record<WizardProblem, string> = { pickCourse: 'course', pickCampus: 'campus', nameMissing: 'name', codeTooLong: 'code',
  noMeetings: 'schedule', pickTeacher: 'teacher', teacherNotOnCourse: 'teacher', teacherClash: 'clash', timetableNotChecked: 'clash' };
const PROBLEM_STEP: Record<WizardProblem, WizardStep> = { pickCourse: 0, pickCampus: 0, nameMissing: 0, codeTooLong: 0, noMeetings: 1,
  pickTeacher: 2, teacherNotOnCourse: 2, teacherClash: 2, timetableNotChecked: 2 };
const newIds = () => ({ request: crypto.randomUUID(), classId: crypto.randomUUID() });
const store = (): Storage | null => { try { return window.localStorage; } catch { return null; } };
const ICON = { size: 18, strokeWidth: 1.75, 'aria-hidden': true } as const;

function Field({ id, label, help, error, children }: { id: string; label: string; help?: ReactNode; error?: ReactNode; children: ReactNode }) {
  return <div className="cw-field"><label htmlFor={id}>{label}</label>{children}{help ? <small id={`${id}-help`}>{help}</small> : null}{error}</div>;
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
}

export function ClassWizard({ data, locale, headingId, onOpenClass, onCreated }: ClassWizardProps) {
  const t = locale === 'th' ? classWizardTh : classWizardEn;
  const auth = useAuth();
  const queryClient = useQueryClient();
  const uid = useId();
  const actor = auth.session?.user.id ?? '';
  const [today] = useState(() => bangkokToday(new Date()));
  const [start] = useState(() => {
    const s = store(), saved = s && actor ? readWizardDraft(s, actor, Date.now()) : null;
    return { saved: !!saved, draft: saved ?? defaultWizardDraft(today, campusChoices(data.classes).activeBranches) };
  });
  const [draft, setDraft] = useState<WizardDraft>(start.draft);
  const [restored, setRestored] = useState(start.saved);
  const [touched, setTouched] = useState<ReadonlySet<Touch>>(() => new Set<Touch>(start.saved ? ['campus', 'count', 'teacher', 'name'] : []));
  const [tried, setTried] = useState<readonly boolean[]>([false, false, false, false]);
  const [otherCampus, setOtherCampus] = useState(false);
  const [dayOff, setDayOff] = useState('');
  const [create, setCreate] = useState<CreateState>({ kind: 'idle' });
  const ids = useRef(newIds());
  const headRef = useRef<HTMLHeadingElement>(null), doneRef = useRef<HTMLHeadingElement>(null), bodyRef = useRef<HTMLDivElement>(null);
  const firstStep = useRef(true);
  const wiz = useClassWizardData(data, draft);
  const step = draft.step, s = draft.schedule;
  const busy = create.kind === 'busy', done = create.kind === 'done';
  const locked = create.kind === 'failed' && create.words === 'createUncertain';
  const from = useMemo(() => wiz.defaults(today, wiz.course), [wiz, today]);
  const problems = wiz.problems(step);
  const baht = bahtFormatter(locale);
  const dayFmt = useMemo(() => new Intl.DateTimeFormat(locale === 'th' ? 'th-TH' : 'en-GB',
    { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Bangkok' }), [locale]);
  const dayLabel = (day: string) => validDay(day) ? dayFmt.format(new Date(`${day}T05:00:00Z`)) : day;

  // Keep the unfinished setup per person (7 days), once the admin has started; never after Create.
  useEffect(() => {
    if (done || !actor || (!draft.courseId && step === 0 && !touched.size)) return;
    const st = store(); if (st) saveWizardDraft(st, actor, draft, Date.now());
  }, [draft, actor, done, step, touched.size]);
  // Each new step: its heading takes focus, so a screen reader hears where it is.
  useEffect(() => { if (firstStep.current) { firstStep.current = false; return; } headRef.current?.focus(); }, [step]);
  useEffect(() => { if (done) doneRef.current?.focus(); }, [done]);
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
  // The weekly days the admin had before trying another mode: Intensive fills Mon-Fri, and that must not stick to a weekly class.
  const weeklyDays = useRef<number[] | null>(null);
  const pickMode = (mode: WizardMode) => {
    const free = !touched.has('count'), patch: Partial<WizardSchedule> = { mode };
    if (s.mode === 'weekly' && mode !== 'weekly') weeklyDays.current = s.weekdays;
    if (mode === 'weekly') {
      if (free) patch.count = usualCount(draft.courseId);
      if (s.mode !== 'weekly') patch.weekdays = weeklyDays.current ?? (s.mode === 'oneDay' ? s.weekdays : [s.weekdays[0] ?? 1]);
    }
    if (mode === 'intensive') { if (s.weekdays.length < 2) patch.weekdays = [1, 2, 3, 4, 5]; if (free) patch.count = 5; }
    if (mode === 'flexible') { if (!s.slots.length) patch.slots = [{ weekday: s.weekdays[0] ?? 1, time: s.time, minutes: s.minutes }]; if (free) patch.count = 4; }
    sched(patch);
  };
  const setSlot = (i: number, patch: Partial<FlexSlot>) => sched({ slots: s.slots.map((slot, j) => j === i ? { ...slot, ...patch } : slot) });
  const goStep = (n: WizardStep) => { setCreate(c => c.kind === 'issues' || c.kind === 'failed' ? { kind: 'idle' } : c); update({ step: n }); };
  const reset = () => {
    const st = store(); if (st && actor) clearWizardDraft(st, actor);
    ids.current = newIds();
    setDraft(defaultWizardDraft(today, wiz.activeBranches)); setTouched(new Set()); setTried([false, false, false, false]);
    setOtherCampus(false); setDayOff(''); setCreate({ kind: 'idle' }); setRestored(false);
  };
  const showProblems = () => {
    setTried(prev => prev.map((v, i) => i === step ? true : v));
    requestAnimationFrame(() => bodyRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
  };
  const next = () => { if (problems.length) showProblems(); else goStep((step + 1) as WizardStep); };

  const runCreate = async () => {
    if (wiz.problems(3).length) { showProblems(); return; }
    const args = wizardCreateArgs(draft, wiz.course, ids.current);
    if (!args) { setCreate({ kind: 'failed', words: 'createFailed' }); return; }
    setCreate({ kind: 'busy' });
    const result = await createWizardClass(rpc as unknown as CreateRpc, args);
    if (result.state === 'created') {
      const st = store(); if (st && actor) clearWizardDraft(st, actor);
      ids.current = newIds();
      setCreate({ kind: 'done', classId: result.classId, name: args.p_name, count: result.count, warnings: result.warnings });
      invalidateCalendarQueries(queryClient);
      void queryClient.invalidateQueries({ queryKey: ['class-meetings'] });
      onCreated();
      return;
    }
    if (result.state === 'issues') { ids.current = newIds(); setCreate({ kind: 'issues', issues: result.issues }); return; }
    // Uncertain: keep the same ids, so pressing Create again can never make a second class.
    if (!result.uncertain) ids.current = newIds();
    setCreate({ kind: 'failed', words: failureWordsKey(result) });
  };

  // Problems sit next to their field, only after Next or Create was pressed on this step.
  const fieldProblems = (field: string) => tried[step] ? problems.filter(p => PROBLEM_FIELD[p] === field) : [];
  const invalid = (field: string) => fieldProblems(field).length > 0 || undefined;
  const errId = (field: string) => `${uid}-${field}-err`;
  const describe = (field: string, ...help: string[]) => [...help, invalid(field) ? errId(field) : ''].filter(Boolean).join(' ') || undefined;
  const problemLine = (field: string) => {
    const list = fieldProblems(field);
    return list.length ? <p id={errId(field)} className="cw-problem"><AlertTriangle {...ICON} />{list.map(p => t.problem[p]).join(' ')}</p> : null;
  };

  const knownCampus = wiz.campuses.includes(draft.campus);
  const showOther = otherCampus || (!!draft.campus && !knownCampus);
  const meetings = wiz.meetings;
  const teacherName = wiz.teachers.find(x => x.id === draft.teacherId)?.name ?? '';
  const roomName = wiz.rooms.find(x => x.id === draft.roomId)?.name ?? '';
  const firstDayTimes = meetings.filter(m => m.day === meetings[0]?.day).map(m => m.time).join(', ');
  const scheduleWords = meetings.length
    ? [t.modes[s.mode].title, t.planCount(meetings.length), t.planRange(dayLabel(meetings[0].day), dayLabel(meetings[meetings.length - 1].day)),
      s.mode === 'flexible' ? s.slots.map(x => `${t.weekdayShort[x.weekday]} ${x.time}`).join(', ') : `${s.mode === 'intensive' ? firstDayTimes : s.time} · ${t.minutes(s.minutes)}`].join(' · ')
    : t.problem.noMeetings;
  const teacherFrom: keyof typeof t.from.teacher = !draft.courseId ? 'pickCourse' : wiz.timetableFailed ? 'notChecked'
    : !wiz.timetableReady ? 'checking' : defaultTeacher(wiz.teachers) ? 'free' : 'noneFree';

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
      <p className="cw-help">{t.courseHelp}</p>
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
      <Field id={`${uid}-code`} label={t.code} help={t.codeHelp} error={problemLine('code')}>
        <input id={`${uid}-code`} value={draft.code} maxLength={MAX_CODE + 10} autoComplete="off" spellCheck={false} className="cw-mono" aria-invalid={invalid('code')}
          aria-describedby={describe('code', `${uid}-code-help`)} onChange={e => update({ code: e.target.value })} />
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
      {[...new Set([...LENGTHS, value])].sort((a, b) => a - b).map(n => <option key={n} value={n}>{t.minutes(n)}{n === 90 ? ` · ${t.usual}` : ''}</option>)}
    </select>;
  const startField = (label: string) => <Field id={`${uid}-start`} label={label}>
    <input id={`${uid}-start`} type="date" value={s.startDate} onChange={e => sched({ startDate: e.target.value })} />
  </Field>;
  const timeFields = <>
    <Field id={`${uid}-time`} label={t.time}><input id={`${uid}-time`} type="time" step={300} value={s.time} onChange={e => sched({ time: e.target.value })} /></Field>
    <Field id={`${uid}-length`} label={t.length}>{lengthSelect(`${uid}-length`, s.minutes, minutes => sched({ minutes }))}</Field>
  </>;
  const countField = (label: string, max: number) => <Field id={`${uid}-count`} label={label}
    help={!touched.has('count') && s.mode === 'weekly' && draft.courseId
      ? (from.from.count === 'pastClasses' ? t.from.count.pastClasses(from.pastRounds) : t.from.count.standard(s.count)) : undefined}>
    <input id={`${uid}-count`} type="number" inputMode="numeric" min={1} max={max} value={s.count || ''}
      aria-describedby={!touched.has('count') && s.mode === 'weekly' && draft.courseId ? `${uid}-count-help` : undefined}
      onChange={e => { touch('count'); sched({ count: Math.max(0, Math.floor(Number(e.target.value) || 0)) }); }} />
  </Field>;
  const weekdayPills = <fieldset className="cw-group cw-group-tight">
    <legend>{t.weekdays}</legend>
    <div className="cw-chips">{WEEK_ORDER.map(d => <label key={d} className="cw-chip cw-day">
      <input type="checkbox" aria-label={t.weekdayLong[d]} checked={s.weekdays.includes(d)}
        onChange={e => sched({ weekdays: e.target.checked ? [...s.weekdays, d].sort((a, b) => a - b) : s.weekdays.filter(x => x !== d) })} />
      <span aria-hidden="true">{t.weekdayShort[d]}</span>
    </label>)}</div>
  </fieldset>;
  const modeFields = s.mode === 'oneDay' ? <div className="cw-row">{startField(t.date)}{timeFields}</div>
    : s.mode === 'weekly' ? <>
      <div className="cw-row">{startField(t.startDate)}{countField(t.weeklyCount, MAX_WIZARD_MEETINGS)}</div>
      {weekdayPills}
      <div className="cw-row">{timeFields}</div>
    </> : s.mode === 'intensive' ? <>
      <div className="cw-row">{startField(t.startDate)}{countField(t.intensiveCount, 30)}</div>
      {weekdayPills}
      <div className="cw-row">{timeFields}
        <Field id={`${uid}-per-day`} label={t.perDay}><select id={`${uid}-per-day`} value={s.perDay} onChange={e => sched({ perDay: Number(e.target.value) })}>
          {Array.from({ length: MAX_PER_DAY }, (_, i) => i + 1).map(n => <option key={n} value={n}>{n}</option>)}</select></Field>
        {s.perDay > 1 ? <Field id={`${uid}-gap`} label={t.gap}><select id={`${uid}-gap`} value={s.gapMinutes} onChange={e => sched({ gapMinutes: Number(e.target.value) })}>
          {[...new Set([...GAPS, s.gapMinutes])].sort((a, b) => a - b).map(n => <option key={n} value={n}>{t.minutes(n)}</option>)}</select></Field> : null}
      </div>
      {firstDayTimes ? <p className="cw-help">{t.perDayTimes(firstDayTimes)}</p> : null}
    </> : <>
      <div className="cw-row">{startField(t.startDate)}{countField(t.flexibleWeeks, 26)}</div>
      <fieldset className="cw-group cw-group-tight">
        <legend>{t.slots}</legend>
        <p className="cw-help">{t.slotsHelp}</p>
        <ol className="cw-slots">{s.slots.map((slot, i) => <li key={i} className="cw-slot">
          <Field id={`${uid}-slot-${i}-day`} label={t.slotDay}><select id={`${uid}-slot-${i}-day`} value={slot.weekday} onChange={e => setSlot(i, { weekday: Number(e.target.value) })}>
            {WEEK_ORDER.map(d => <option key={d} value={d}>{t.weekdayLong[d]}</option>)}</select></Field>
          <Field id={`${uid}-slot-${i}-time`} label={t.time}><input id={`${uid}-slot-${i}-time`} type="time" step={300} value={slot.time} onChange={e => setSlot(i, { time: e.target.value })} /></Field>
          <Field id={`${uid}-slot-${i}-len`} label={t.length}>{lengthSelect(`${uid}-slot-${i}-len`, slot.minutes, minutes => setSlot(i, { minutes }))}</Field>
          <button type="button" className="cw-icon-btn" aria-label={t.removeSlot(i + 1)} disabled={s.slots.length === 1}
            onClick={() => sched({ slots: s.slots.filter((_, j) => j !== i) })}><X {...ICON} /></button>
        </li>)}</ol>
        <button type="button" className="cw-btn cw-btn-outline" onClick={() => sched({ slots: [...s.slots, { ...(s.slots[s.slots.length - 1] ?? { weekday: 1, time: s.time, minutes: s.minutes }) }] })}>
          <Plus {...ICON} />{t.addSlot}</button>
      </fieldset>
    </>;
  const daysOff = s.mode === 'oneDay' ? null : <fieldset className="cw-group cw-group-tight">
    <legend>{t.daysOff}</legend>
    <div className="cw-inline">
      {/* The group title already shows; the field's own label stays for screen readers only, so the eye reads it once. */}
      <div className="cw-field"><label htmlFor={`${uid}-off`} className="cw-sr">{t.dayOffDate}</label>
        <input id={`${uid}-off`} type="date" value={dayOff} onChange={e => setDayOff(e.target.value)} /></div>
      <button type="button" className="cw-btn cw-btn-outline" disabled={!validDay(dayOff) || s.skipDates.includes(dayOff)}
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
        <span>{dayLabel(m.day)}</span><span className="cw-mono">{m.time}</span><span>{t.minutes(m.minutes)}</span></li>)}</ul>
      {meetings.length > 6 ? <p className="cw-help">{t.planMore(meetings.length - 6)}</p> : null}
    </> : <p id={errId('schedule')} className={tried[1] ? 'cw-problem' : 'cw-help'} aria-live="polite">
      {tried[1] ? <AlertTriangle {...ICON} /> : null}{t.problem.noMeetings}</p>}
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
  const clashPanel = <aside className="cw-side" aria-labelledby={`${uid}-clash`} data-state={wiz.clash.state}>
    <h4 id={`${uid}-clash`}>{t.steps[2].sub}</h4>
    {wiz.clash.state === 'checking' ? <OrbitalLoader label={t.clash.checking} size={36} />
      : wiz.clash.state === 'unavailable' ? <div className="cw-alert" role="alert"><AlertTriangle {...ICON} /><p>{t.clash.unavailable}</p>
        <button type="button" className="cw-btn cw-btn-outline" onClick={wiz.retryTimetable}><RotateCcw {...ICON} />{t.clash.retry}</button></div>
      : wiz.clash.state === 'clash' ? <div className="cw-clash" role="status">
        <ul>{wiz.clash.clashes.slice(0, 5).map((c, i) => <li key={`${c.day}-${c.time}-${i}`}><AlertTriangle {...ICON} /><span>
          {[c.teacher ? t.clash.teacher(dayLabel(c.day), c.time) : '', c.room ? t.clash.room(dayLabel(c.day), c.time) : ''].filter(Boolean).join(' ')}</span></li>)}</ul>
        {wiz.clash.clashes.length > 5 ? <p className="cw-help">{t.planMore(wiz.clash.clashes.length - 5)}</p> : null}
        <p className="cw-strong">{t.clash.fix}</p>
      </div>
      : <p className="cw-ok" role="status"><CircleCheck {...ICON} />{t.clash.clear}</p>}
    {problemLine('clash')}
  </aside>;
  const teacherStep = <div className="cw-split">
    <div className="cw-main">
      <fieldset className="cw-group">
        <legend>{t.teacher}</legend>
        <p className="cw-help">{touched.has('teacher') && teacherFrom === 'free' ? t.teacherHelp : t.from.teacher[teacherFrom]}</p>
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

  // ---- Step 4: Pay & confirm
  const pay = wiz.pay;
  const rows: [string, ReactNode, WizardStep][] = [
    [t.summaryRows.course, wiz.course?.name ?? t.none, 0], [t.summaryRows.campus, draft.campus || t.none, 0], [t.summaryRows.name, draft.name || t.none, 0],
    [t.summaryRows.code, draft.code.trim() || t.none, 0], [t.summaryRows.platform, draft.platform === 'ours' ? t.platformOurs : t.platformAlgonova, 0],
    [t.summaryRows.schedule, scheduleWords, 1], [t.summaryRows.teacher, teacherName || t.none, 2], [t.summaryRows.room, roomName || t.noRoom, 2],
  ];
  const confirmProblems = tried[3] ? problems : [];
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
          <ul className="cw-pay-lines">{pay.lines.map((l, i) => <li key={i}><span>{t.pay.each(baht.format(l.each), l.minutes)}</span><span className="cw-num">× {t.pay.count(l.count)}</span></li>)}</ul>
          <p className="cw-pay-total"><span>{t.pay.total}</span><strong className="cw-num">{baht.format(pay.total)}</strong></p>
          <p className="cw-help">{t.pay.rateFrom(dayLabel(pay.rateFrom))}</p>
          <p className="cw-help">{t.pay.bonusNote}</p>
        </> : <p className="cw-help">{t.pay[pay.state === 'ready' ? 'noRate' : pay.state]}</p>}
      </section>
      <section className="cw-side" aria-labelledby={`${uid}-check`} data-state={wiz.clash.state}>
        <h4 id={`${uid}-check`}>{t.steps[2].title}</h4>
        {wiz.clash.state === 'clear' ? <p className="cw-ok"><CircleCheck {...ICON} />{t.clash.clear}</p>
          : wiz.clash.state === 'checking' ? <OrbitalLoader label={t.clash.checking} size={32} />
          : wiz.clash.state === 'unavailable' ? <><p className="cw-problem"><AlertTriangle {...ICON} />{t.clash.unavailable}</p>
            <button type="button" className="cw-btn cw-btn-outline" onClick={wiz.retryTimetable}><RotateCcw {...ICON} />{t.clash.retry}</button></>
          : <p className="cw-problem"><AlertTriangle {...ICON} />{t.problem.teacherClash}</p>}
      </section>
    </div>
    {confirmProblems.length ? <div className="cw-alert cw-wide" role="alert"><AlertTriangle {...ICON} /><ul>{confirmProblems.map(p => <li key={p}>
      <span>{t.problem[p]}</span> <button type="button" className="cw-link" onClick={() => goStep(PROBLEM_STEP[p])}>{t.change}<span className="cw-sr"> {t.steps[PROBLEM_STEP[p]].title}</span></button>
    </li>)}</ul></div> : null}
    {create.kind === 'issues' ? <div className="cw-alert cw-wide" role="alert"><AlertTriangle {...ICON} /><div>
      <p><strong>{t.createIssue.title}</strong> {t.createIssue.fixThen}</p>
      <ul>{create.issues.map((x, i) => <li key={i}>{x.row ? <strong>{t.createIssue.meeting(x.row)}: </strong> : null}{issueWords(t.createIssue.reasons, x.reason)}</li>)}</ul>
    </div></div> : null}
    {create.kind === 'failed' ? <div className="cw-alert cw-wide" role="alert"><AlertTriangle {...ICON} /><p>{t[create.words]}</p></div> : null}
  </div>;

  const status = busy ? t.creating : problems.length ? (tried[step] ? t.stepFix(problems.length) : '') : step === 3 ? t.createReady : t.stepReady;

  return <div className="cw" data-step={step} data-done={done || undefined}>
    <header className="cw-head">
      <p className="cw-kicker">{done ? t.done.title : t.stepOf(step + 1)}</p>
      <h2 id={headingId}>{t.title}</h2>
    </header>
    {restored && !done ? <div className="cw-note" role="status"><RotateCcw {...ICON} /><p>{t.restored}</p>
      <button type="button" className="cw-btn cw-btn-quiet" onClick={reset}>{t.startOver}</button></div> : null}
    <nav className="cw-rail-wrap" aria-label={t.stepsLabel}>
      <ol className="cw-rail">{t.steps.map((x, i) => {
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
      {done ? null : <p className="cw-rail-now" aria-hidden="true">{t.steps[step].title}<small>{t.steps[step].sub}</small></p>}
    </nav>

    {create.kind === 'done' ? <div className="cw-done">
      <span className="cw-done-badge" aria-hidden="true"><CircleCheck size={40} strokeWidth={1.75} /></span>
      <h3 ref={doneRef} tabIndex={-1}>{t.done.title}</h3>
      <p className="cw-done-line">{t.done.line(create.name, create.count)}</p>
      {create.warnings.length ? <div className="cw-notes"><h4>{t.createIssue.notesTitle}</h4><ul>{create.warnings.map((w, i) => <li key={i}>
        {w.row ? <strong>{t.createIssue.meeting(w.row)}: </strong> : null}{noteWords(t.createIssue.notes, w.reason)}</li>)}</ul></div> : null}
      <button type="button" className="cw-btn cw-btn-primary cw-btn-big" onClick={() => onOpenClass(create.classId, '#accounts')}><UserPlus size={22} strokeWidth={1.75} aria-hidden="true" />{t.done.addPupils}</button>
      <div className="cw-done-more">
        <button type="button" className="cw-btn cw-btn-outline" onClick={() => onOpenClass(create.classId)}>{t.done.openClass}<ArrowRight {...ICON} /></button>
        <button type="button" className="cw-btn cw-btn-quiet" onClick={reset}><Plus {...ICON} />{t.done.another}</button>
      </div>
    </div> : <>
      <div className="cw-body" ref={bodyRef}>
        <div className="cw-step-head">
          <h3 ref={headRef} tabIndex={-1}>{t.steps[step].title}</h3>
          <p>{t.steps[step].sub}</p>
        </div>
        {step === 0 ? courseStep : step === 1 ? scheduleStep : step === 2 ? teacherStep : confirmStep}
      </div>
      <footer className="cw-foot">
        <p className="cw-status" aria-live="polite" data-tone={problems.length && tried[step] ? 'fix' : 'ok'}>
          {status && !busy ? (problems.length ? <AlertTriangle {...ICON} /> : <CircleCheck {...ICON} />) : null}{status}</p>
        <div className="cw-actions">
          {step > 0 ? <button type="button" className="cw-btn cw-btn-outline" disabled={locked || busy} onClick={() => goStep((step - 1) as WizardStep)}>
            <ArrowLeft {...ICON} />{t.back}</button> : null}
          {step < 3
            ? <button type="button" className="cw-btn cw-btn-primary" onClick={next}>{t.next(t.steps[step + 1].title)}<ArrowRight {...ICON} /></button>
            : <button type="button" className="cw-btn cw-btn-primary" onClick={() => void runCreate()} disabled={busy} aria-busy={busy || undefined}>
              {busy ? t.creating : t.create}<Check {...ICON} /></button>}
        </div>
      </footer>
    </>}
  </div>;
}
