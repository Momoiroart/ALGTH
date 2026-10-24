import { useEffect, useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { SupabaseClient } from '@supabase/supabase-js';
import { ArrowRight, BookOpen, CalendarCheck2, CalendarDays, Check, CheckCircle2, Code2, Globe2, Lock, MessageSquareText, Moon, Quote, Sparkles, Sprout, Trophy, Users, type LucideIcon } from 'lucide-react';
import { getSupabaseClient } from '../../lib/backend-client';
import { useAuth } from '../auth/AuthProvider';
import { Avatar } from '../student/Avatar';
import { AlgonovaLink } from '../student/LearnsElsewhere';
import { placeIcon } from '../student/WorldPlaces';
import { worldPlaces } from '../student/worldGrowth';
import { useFamilyCopy } from './copy';
import { FamilyCalendar } from './FamilyCalendar';
import { childCourseTotals, childLearnsElsewhere, childStatus, completedThisWeek, groupMoments, nextOpenLesson, openLessonIds, weekDays, type ChildStatus } from './familyModel';
import './family.css';

// The family page is read in a spare minute: who, how is it going, what's next, what did the teacher
// say — in that order, on the first screen. Details (courses, schedule, activity) follow below.
type Label = Record<string, string>;
const label = (value: Label | null | undefined, locale: string, fallback = '') => value?.[locale] || value?.en || fallback;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** A child's class memberships, every class included. A class on learn.algonova.id stays in the class names, the
 * schedule and the calendar; its learning side is already empty, because the course rule gives it no class_courses or
 * lesson access, so course totals and open lessons need no platform filter. RLS limits rows to what the parent may see. */
export const childClassMembers = (client: Pick<SupabaseClient, 'from'>, childId: string) =>
  client.from('class_members').select('class_id').eq('student_id', childId);

/** The child's classes with where each one learns, so a child whose every class is on learn.algonova.id is told so. A
 * backend without migration 20260930010000 has no learning_platform column (42703; every class learns here), so the
 * names are then read without it instead of failing. The class's own branch (the same migration) colours a meeting
 * with no room in the calendar, as on the staff calendar. */
export async function childClasses(client: Pick<SupabaseClient, 'from'>, classIds: string[]) {
  const result = await client.from('classes').select('id,name,status,learning_platform,branch').in('id', classIds);
  if (result.error?.code !== '42703') return result;
  return await client.from('classes').select('id,name,status').in('id', classIds);
}

/** Verified children of the signed-in parent. */
function useChildren() {
  const auth = useAuth();
  return useQuery({ queryKey: ['family-children', auth.session?.user.id], enabled: !!auth.profile, queryFn: async () => {
    const client = await getSupabaseClient();
    const links = await client.from('guardian_links').select('student_id').eq('guardian_id', auth.session!.user.id).not('verified_at', 'is', null);
    if (links.error) throw links.error;
    const ids = links.data.map(row => row.student_id as string); if (!ids.length) return [];
    const [profiles, students] = await Promise.all([
      client.from('profiles').select('id,display_name').in('id', ids),
      client.from('student_profiles').select('user_id,avatar,world_name').in('user_id', ids),
    ]);
    if (profiles.error || students.error) throw new Error('children');
    return profiles.data.map(row => ({ ...row, ...students.data.find(s => s.user_id === row.id) }));
  } });
}

/** Everything shown for one child. Course totals are scoped to that child's own classes. */
function useChildDetails(childId: string | undefined) {
  const auth = useAuth();
  return useQuery({ queryKey: ['family-detail', auth.session?.user.id, childId], enabled: !!childId, queryFn: async () => {
    const client = await getSupabaseClient(); const id = childId!;
    const weekAgo = new Date(Date.now() - WEEK_MS).toISOString();
    const [progress, xp, events, weekRuns, awards, members, notes] = await Promise.all([
      client.from('lesson_progress').select('lesson_id,status,time_spent_seconds,completed_at,hints_used').eq('student_id', id),
      client.from('xp_ledger').select('amount,created_at').eq('student_id', id),
      client.from('activity_events').select('id,kind,lesson_id,created_at').eq('student_id', id).order('created_at', { ascending: false }).limit(30),
      // The count is exact; the times mark the days on the 7-day strip. shortcut: only the latest 1000 run times are read, enough for one child in a week.
      client.from('activity_events').select('created_at', { count: 'exact' }).eq('student_id', id).eq('kind', 'run').gte('created_at', weekAgo).order('created_at', { ascending: false }).limit(1000),
      client.from('student_achievements').select('achievement_id,awarded_at,achievements(name)').eq('student_id', id),
      childClassMembers(client, id),
      client.from('teacher_notes').select('id,body,created_at').eq('student_id', id).eq('share_with_parents', true).order('created_at', { ascending: false }).limit(20),
    ]);
    if (progress.error || xp.error || events.error || weekRuns.error || awards.error || members.error) throw new Error('learning');
    const classIds = members.data.map(row => row.class_id as string);
    const none = { data: [], error: null };
    const [classCourses, access, classes, sessions] = classIds.length ? await Promise.all([
      client.from('class_courses').select('class_id,course_id').in('class_id', classIds),
      client.from('class_lesson_access').select('class_id,lesson_id,state,open_at').in('class_id', classIds),
      childClasses(client, classIds),
      client.from('sessions').select('id,class_id,starts_at').in('class_id', classIds).eq('status', 'scheduled').gte('starts_at', new Date().toISOString()).order('starts_at').limit(10),
    ]) : [none, none, none, none];
    if (classCourses.error || access.error) throw new Error('courses');
    const courseIds = [...new Set(classCourses.data.map(row => row.course_id as string))];
    const [courses, lessons] = courseIds.length ? await Promise.all([
      client.from('courses').select('id,title,slug').in('id', courseIds),
      client.from('lessons').select('id,course_id,title,sort_order,module:modules(sort_order)').in('course_id', courseIds),
    ]) : [none, none];
    if (courses.error || lessons.error) throw new Error('courses');
    // Course order is module by module (POSN Python M5 at 250 has lessons 5xx after M4 at 245 with 8xx), as on the course map.
    const lessonRows = (lessons.data as { id: string; course_id: string; title: Label; sort_order: number; module: { sort_order: number } | null }[]).map(({ module, ...lesson }) => ({ ...lesson, module_sort: module?.sort_order ?? 0 }));
    return {
      progress: progress.data, xp: xp.data.reduce((sum, row) => sum + row.amount, 0), xpRows: xp.data, events: events.data, weekRuns: weekRuns.count ?? 0, runTimes: weekRuns.data.map(row => row.created_at as string),
      awards: awards.data, notes: notes.data ?? [], notesUnavailable: !!notes.error,
      courses: courses.data as { id: string; title: Label; slug: string }[], lessons: lessonRows,
      totals: childCourseTotals(classIds, classCourses.data, access.data, lessonRows, progress.data, courses.data.map(course => course.id)),
      open: openLessonIds(classIds, access.data),
      classIds, classes: (classes.data ?? []) as { id: string; name: string; learning_platform?: string | null; branch?: string | null }[], classesUnavailable: !!classes.error,
      sessions: sessions.data ?? [], sessionsUnavailable: !!sessions.error,
    };
  } });
}

function InviteForm() {
  const auth = useAuth(); const t = useFamilyCopy(); const cache = useQueryClient();
  const [token, setToken] = useState(''); const [busy, setBusy] = useState(false); const [state, setState] = useState<'idle' | 'done' | 'error'>('idle');
  const accept = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setState('idle');
    try {
      const client = await getSupabaseClient();
      const { data, error } = await client.functions.invoke('accept-parent-invite', { body: { token: token.trim() } });
      if (error || data?.ok !== true) throw new Error('invite');
      setToken(''); setState('done');
      await cache.invalidateQueries({ queryKey: ['family-children', auth.session?.user.id] }); await auth.refresh();
    } catch { setState('error'); } finally { setBusy(false); }
  };
  return <details className="family-invite"><summary>{t.linkChild}</summary><form onSubmit={event => void accept(event)}>
    <p>{t.inviteHelp}</p>
    <label>{t.inviteCode}<input value={token} onChange={event => setToken(event.target.value)} required pattern="[a-f0-9]{48}" autoComplete="off" spellCheck={false}/></label>
    <button disabled={busy}>{busy ? t.linking : t.linkButton}</button>
    {state !== 'idle' && <p role={state === 'error' ? 'alert' : 'status'}>{state === 'done' ? t.linked : t.inviteFailed}</p>}
  </form></details>;
}

const statusIcon: Record<ChildStatus, LucideIcon> = { active: Sparkles, starting: Sprout, quiet: Moon, waiting: CalendarDays, elsewhere: Globe2 };

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Counts a number up from 0 when it first appears (instant with reduced motion). */
function useCountUp(target: number, duration = 700) {
  const [value, setValue] = useState(() => (reducedMotion() ? target : 0));
  useEffect(() => {
    if (reducedMotion()) { setValue(target); return; }
    let frame = 0; const start = performance.now();
    const step = (now: number) => { const share = Math.min(1, (now - start) / duration); setValue(Math.round(target * (1 - (1 - share) ** 3))); if (share < 1) frame = requestAnimationFrame(step); };
    frame = requestAnimationFrame(step); return () => cancelAnimationFrame(frame);
  }, [target, duration]);
  return value;
}

/** Scroll to a section and let it glow briefly, so the parent sees where they landed. */
function goTo(id: string) {
  const target = document.getElementById(id); if (!target) return;
  target.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
  target.classList.remove('family-flash'); void target.offsetWidth; target.classList.add('family-flash');
}

function Tile({ icon: Icon, title, value, sub, target, art }: { icon: LucideIcon; title: string; value: string; sub?: string; target: string; art?: React.ReactNode }) {
  const t = useFamilyCopy();
  return <button type="button" className="family-tile" onClick={() => goTo(target)} aria-describedby={undefined} title={t.goTo(title)}>
    <span className="family-tile-title"><Icon size={18} aria-hidden="true"/>{title}<ArrowRight className="family-tile-go" size={16} aria-hidden="true"/></span>
    <span className="family-tile-body">{art}<span><strong>{value}</strong>{sub && <small>{sub}</small>}</span></span>
  </button>;
}

function TileRing({ share }: { share: number }) {
  const r = 18; const length = 2 * Math.PI * r;
  return <svg className="family-tile-ring" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r={r}/><circle cx="22" cy="22" r={r} className="fill" strokeDasharray={`${share * length} ${length}`} style={{ ['--ring-from' as string]: share * length }} transform="rotate(-90 22 22)"/></svg>;
}

export function FamilyPage() {
  const auth = useAuth(); const t = useFamilyCopy(); const children = useChildren(); const [chosen, setChosen] = useState('');
  const childId = children.data?.some(child => child.id === chosen) ? chosen : children.data?.[0]?.id;
  const child = children.data?.find(item => item.id === childId);
  const details = useChildDetails(childId); const data = details.data;
  const locale = auth.locale === 'en' ? 'en-GB' : 'th-TH';
  const date = (value: string) => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Bangkok' }).format(new Date(value));
  const day = (value: string) => new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Bangkok' }).format(new Date(value));
  const retry = (refetch: () => unknown, message: string) => <div role="alert"><p>{message}</p><button onClick={() => void refetch()}>{t.tryAgain}</button></div>;
  const courseName = (id: string) => { const course = data?.courses.find(item => item.id === id); return label(course?.title, auth.locale, course?.slug); };
  const className = (id: string) => data?.classes.find(c => c.id === id)?.name || t.classFallback;
  const classBranch = (id: string) => data?.classes.find(c => c.id === id)?.branch;

  // Numbers that count up need hooks at the top level, so they are computed before the summary.
  const weekCount = data ? completedThisWeek(data.progress) : 0;
  const openCount = data ? data.totals.reduce((sum, total) => sum + total.open, 0) : 0;
  const doneCount = data ? data.totals.reduce((sum, total) => sum + total.completed, 0) : 0;
  const weekShown = useCountUp(weekCount); const percentShown = useCountUp(openCount ? Math.round(doneCount / openCount * 100) : 0);
  const [party, setParty] = useState(0); const [waving, setWaving] = useState(false);
  let summary = null;
  if (data) {
    const completed = new Set(data.progress.filter(row => row.status === 'completed').map(row => row.lesson_id));
    const week = weekCount; const open = openCount; const done = doneCount;
    const elsewhere = childLearnsElsewhere(data.classes, data.totals.length);
    const status = childStatus({ openLessons: open, completedTotal: completed.size, completedWeek: week, runsWeek: data.weekRuns, learnsElsewhere: elsewhere });
    const StatusIcon = statusIcon[status]; const next = data.sessions[0]; const note = data.notes[0];
    const moments = groupMoments(data.events);
    const courses = [...data.totals].sort((a, b) => courseName(a.courseId).localeCompare(courseName(b.courseId)));
    // The last 7 days: a day counts when a lesson was finished, XP was earned or code was run. Hints are kept per
    // lesson, so "without a hint" covers only the lessons finished this week.
    const since = Date.now() - WEEK_MS; const recent = (value: string | null) => !!value && Date.parse(value) >= since;
    const weekDone = data.progress.filter(row => row.status === 'completed' && recent(row.completed_at));
    const days = weekDays([...weekDone.map(row => row.completed_at), ...data.xpRows.map(row => row.created_at), ...data.runTimes]);
    const weekXp = data.xpRows.filter(row => recent(row.created_at)).reduce((sum, row) => sum + row.amount, 0);
    const weekday = (key: string, style: 'short' | 'long') => new Intl.DateTimeFormat(locale, style === 'short' ? { weekday: 'short', timeZone: 'UTC' } : { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${key}T00:00:00Z`));
    const placeLocale = auth.locale === 'en' ? 'en' : 'th';
    summary = <div className="family-layout">
      <section className="family-status" data-status={status} aria-labelledby="family-status-title">
        {status === 'active'
          ? <button type="button" className="family-status-icon" onClick={() => setParty(value => value + 1)} aria-label={t.celebrate}><StatusIcon size={26} aria-hidden="true"/></button>
          : <span className="family-status-icon" aria-hidden="true"><StatusIcon size={26}/></span>}
        {status === 'active' && <span key={party} className="family-confetti" aria-hidden="true">{Array.from({ length: 8 }, (_, i) => <i key={i}/>)}</span>}
        <div><h2 id="family-status-title">{t.status[status].title}</h2><p>{t.status[status].body(week, data.weekRuns)}</p></div>
      </section>
      <div className="family-tiles">
        <Tile icon={BookOpen} title={t.tileWeek} value={t.tileWeekValue(weekShown)} sub={t.tileWeekSub(data.weekRuns)} target="family-week"/>
        <Tile icon={CheckCircle2} title={t.tileCourse} value={open ? `${percentShown}%` : '–'} sub={open ? t.tileCourseSub(done, open) : elsewhere ? t.tileCourseElsewhere : t.tileCourseNone} target="family-courses" art={open ? <TileRing share={done / open}/> : undefined}/>
        {/* A failed request says so; it never pretends there is nothing scheduled or nothing written. */}
        <Tile icon={CalendarDays} title={t.tileNext} value={data.sessionsUnavailable ? t.tileUnavailable : next ? day(next.starts_at) : t.tileNextNone} sub={!data.sessionsUnavailable && next ? className(next.class_id) : undefined} target="family-calendar"/>
        <Tile icon={MessageSquareText} title={t.tileNote} value={data.notesUnavailable ? t.tileUnavailable : note ? note.body : t.tileNoteNone} sub={!data.notesUnavailable && note ? date(note.created_at) : undefined} target="family-reports"/>
      </div>
      <section className="family-panel family-week" id="family-week" aria-labelledby="family-week-title"><h2 id="family-week-title"><CalendarCheck2 size={20} aria-hidden="true"/>{t.weekTitle}</h2>
        <ol className="family-week-days" aria-label={t.weekDays}>{days.map(item => {
          const name = item.today ? `${weekday(item.key, 'long')}, ${t.today}` : weekday(item.key, 'long');
          return <li key={item.key} data-learned={item.learned || undefined} data-today={item.today || undefined}>
            <span aria-hidden="true">{weekday(item.key, 'short')}</span>
            <span className="family-week-dot" role="img" aria-label={item.learned ? t.dayLearned(name) : t.dayRest(name)}>{item.learned && <Check size={18} aria-hidden="true"/>}</span>
          </li>;
        })}</ol>
        <ul className="family-week-facts">
          <li>{t.weekLearnedDays(days.filter(item => item.learned).length)}</li>
          <li>{t.weekXp(weekXp)}</li>
          {weekDone.length > 0 && <li>{t.weekNoHint(weekDone.filter(row => row.hints_used === 0).length, weekDone.length)}</li>}
        </ul>
      </section>
      {/* Teacher reports, then course status, one under the other; the class calendar runs down the side. */}
      <section className="family-panel family-reports" id="family-reports"><h2><MessageSquareText size={20} aria-hidden="true"/>{t.teacherWord}</h2>
        {data.notesUnavailable ? <p role="status">{t.notesUnavailable}</p> : !data.notes.length ? <p>{t.noNotes}</p> : <>
          <ul className="family-notes">{data.notes.slice(0, 3).map(item => <li key={item.id}><Quote className="family-quote" size={22} aria-hidden="true"/><p>{item.body}</p><small>{date(item.created_at)}</small></li>)}</ul>
          {data.notes.length > 3 && <details><summary>{t.allNotes(data.notes.length)}</summary><ul className="family-notes">{data.notes.slice(3).map(item => <li key={item.id}><p>{item.body}</p><small>{date(item.created_at)}</small></li>)}</ul></details>}
        </>}
      </section>
      <section className="family-panel family-courses" id="family-courses"><h2><BookOpen size={20} aria-hidden="true"/>{t.courses}</h2>
        {!courses.length ? elsewhere ? <><p>{t.elsewhereCourses}</p><AlgonovaLink label={t.elsewhereLink} newTab={t.newTab}/></> : <p>{t.noCourses}</p> : courses.map(total => {
          const upNext = nextOpenLesson(total.courseId, data.lessons, data.open, completed);
          return <div className="family-course" key={total.courseId}>
            <h3>{courseName(total.courseId)}</h3>
            {!total.open ? <p>{t.noneOpen}</p> : <>
              <div className="family-bar" role="progressbar" aria-valuemin={0} aria-valuemax={total.open} aria-valuenow={total.completed} aria-label={courseName(total.courseId)}><span style={{ width: `${total.completed / total.open * 100}%` }}/></div>
              <p>{t.courseCount(total.completed, total.open)}</p>
              <p className="family-next">{upNext ? t.nowOn(label(upNext.title, auth.locale, t.discoveryFallback)) : t.allOpenDone}</p>
            </>}
          </div>;
        })}
      </section>
      <div className="family-side">
        {data.classesUnavailable && <p role="status">{t.classesUnavailable}</p>}
        <FamilyCalendar classIds={data.classIds} className={className} classBranch={classBranch} studentId={childId}/>
      </div>
      <div className="family-more">
        {/* The same three places the child sees in My World, opened by the same XP total. */}
        <section className="family-panel family-world" aria-labelledby="family-world-title"><h2 id="family-world-title"><Globe2 size={20} aria-hidden="true"/>{t.worldTitle(child?.display_name ?? '')}</h2>
          <p className="family-world-sub">{[child?.world_name, t.worldXp(data.xp)].filter(Boolean).join(' · ')}</p>
          <ol className="family-world-places">{worldPlaces(data.xp).map(place => {
            const Icon = placeIcon[place.id];
            return <li key={place.id} data-state={place.state}>
              <span className="family-world-icon" aria-hidden="true"><Icon size={22}/></span>
              <div><strong>{place.name[placeLocale]}</strong>
                <small>{place.state === 'unlocked' ? <><CheckCircle2 size={14} aria-hidden="true"/>{t.placeOpen}</> : place.state === 'next' ? t.placeToGo(place.toGo) : <><Lock size={14} aria-hidden="true"/>{t.placeAt(place.xp)}</>}</small>
              </div>
            </li>;
          })}</ol>
        </section>
        <section className="family-panel"><h2><Trophy size={20} aria-hidden="true"/>{t.achievements}</h2>
          {!data.awards.length ? <p>{t.noAchievements}</p> : <ul className="family-badges">{data.awards.map(item => <li key={item.achievement_id}><Trophy size={16} aria-hidden="true"/>{label((item.achievements as unknown as { name: Label })?.name, auth.locale, item.achievement_id)}<small>{date(item.awarded_at)}</small></li>)}</ul>}
        </section>
        <section className="family-panel family-timeline" id="family-moments"><h2><Code2 size={20} aria-hidden="true"/>{t.moments}</h2>
          {!moments.length ? <p>{t.noMoments}</p> : <>
            <ol>{moments.slice(0, 5).map(group => <Moment key={group.event.id} event={group.event} count={group.count} lessons={data.lessons} date={date}/>)}</ol>
            {moments.length > 5 && <details><summary>{t.allMoments(moments.length)}</summary><ol>{moments.slice(5).map(group => <Moment key={group.event.id} event={group.event} count={group.count} lessons={data.lessons} date={date}/>)}</ol></details>}
          </>}
        </section>
      </div>
    </div>;
  }

  return <div className="family-page">
    <header className="family-heading"><span className="eyebrow"><Users size={18}/>{t.eyebrow}</span><h1>{t.title}</h1></header>
    {children.isPending ? <p role="status">{t.loadingFamily}</p>
      : children.isError ? retry(children.refetch, t.familyFailed)
      : !children.data.length ? <div className="family-empty"><Users size={36}/><h2>{t.emptyTitle}</h2><p>{t.emptyBody}</p></div>
      : <>
        {children.data.length > 1 && <div className="family-child-picker" role="group" aria-label={t.chooseChild}>{children.data.map(item => <button key={item.id} type="button" aria-pressed={item.id === childId} onClick={() => setChosen(item.id)}>{item.display_name}</button>)}</div>}
        <section className="family-child-hero">
          <button type="button" className="family-explorer" data-waving={waving || undefined} aria-label={t.sayHi(child?.display_name ?? '')} onClick={() => { setWaving(true); window.setTimeout(() => setWaving(false), 1400); }}>
            {waving && <span className="family-hi" role="status">{t.hi}</span>}
            <Avatar value={child?.avatar as Record<string, unknown>} decorative size={88} bare/>
          </button>
          <div><h2>{child?.display_name}</h2>
            <p>{[child?.world_name, data?.classes.map(c => c.name).join(', ')].filter(Boolean).join(' · ')}</p>
            {data && <p className="family-level"><span>{t.levelXp(Math.floor(data.xp / 200) + 1, data.xp)}</span><span>{t.totalMinutes(Math.floor(data.progress.reduce((sum, row) => sum + row.time_spent_seconds, 0) / 60))}</span></p>}
          </div>
        </section>
        {details.isPending ? <p role="status">{t.loadingDetails}</p> : details.isError ? retry(details.refetch, t.detailsFailed) : summary}
      </>}
    <InviteForm/>
  </div>;
}

function Moment({ event, count, lessons, date }: { count: number; event: { id: string; kind: string; lesson_id: string | null; created_at: string }; lessons: { id: string; title: Label }[]; date: (value: string) => string }) {
  const auth = useAuth(); const t = useFamilyCopy();
  return <li><span className="family-timeline-dot" aria-hidden="true"/><div>
    <strong>{event.kind === 'lesson_completed' ? t.completedLesson : event.kind === 'run' ? t.triedCode : t.activity}{count > 1 && <span className="family-count">×{count}</span>}</strong>
    <p>{label(lessons.find(l => l.id === event.lesson_id)?.title, auth.locale, t.discoveryFallback)}</p>
    <time dateTime={event.created_at}>{date(event.created_at)}</time>
  </div></li>;
}
