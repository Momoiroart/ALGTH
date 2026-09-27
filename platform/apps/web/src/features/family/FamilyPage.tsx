import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, CalendarDays, Clock3, Code2, Sparkles, Trophy, Users } from 'lucide-react';
import { getSupabaseClient } from '../../lib/backend-client';
import { useAuth } from '../auth/AuthProvider';
import { Avatar } from '../student/Avatar';
import { useFamilyCopy } from './copy';
import { childCourseTotals, completedThisWeek } from './familyModel';
import './family.css';

type Label = Record<string, string>;
const label = (value: Label | null | undefined, locale: string, fallback = '') => value?.[locale] || value?.en || fallback;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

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
      client.from('lesson_progress').select('lesson_id,status,time_spent_seconds,completed_at').eq('student_id', id),
      client.from('xp_ledger').select('amount').eq('student_id', id),
      client.from('activity_events').select('id,kind,lesson_id,created_at').eq('student_id', id).order('created_at', { ascending: false }).limit(30),
      client.from('activity_events').select('id', { count: 'exact', head: true }).eq('student_id', id).eq('kind', 'run').gte('created_at', weekAgo),
      client.from('student_achievements').select('achievement_id,awarded_at,achievements(name)').eq('student_id', id),
      client.from('class_members').select('class_id').eq('student_id', id),
      client.from('teacher_notes').select('id,body,created_at').eq('student_id', id).eq('share_with_parents', true).order('created_at', { ascending: false }).limit(20),
    ]);
    if (progress.error || xp.error || events.error || weekRuns.error || awards.error || members.error) throw new Error('learning');
    const classIds = members.data.map(row => row.class_id as string);
    const none = { data: [], error: null };
    const [classCourses, access, classes, sessions] = classIds.length ? await Promise.all([
      client.from('class_courses').select('class_id,course_id').in('class_id', classIds),
      client.from('class_lesson_access').select('class_id,lesson_id,state,open_at').in('class_id', classIds),
      client.from('classes').select('id,name').in('id', classIds),
      client.from('sessions').select('id,class_id,starts_at').in('class_id', classIds).eq('status', 'scheduled').gte('starts_at', new Date().toISOString()).order('starts_at').limit(10),
    ]) : [none, none, none, none];
    if (classCourses.error || access.error) throw new Error('courses');
    const courseIds = [...new Set(classCourses.data.map(row => row.course_id as string))];
    const [courses, lessons] = courseIds.length ? await Promise.all([
      client.from('courses').select('id,title,slug').in('id', courseIds),
      client.from('lessons').select('id,course_id,title').in('course_id', courseIds),
    ]) : [none, none];
    if (courses.error || lessons.error) throw new Error('courses');
    return {
      progress: progress.data, xp: xp.data.reduce((sum, row) => sum + row.amount, 0), events: events.data, weekRuns: weekRuns.count ?? 0,
      awards: awards.data, notes: notes.data ?? [], notesUnavailable: !!notes.error,
      courses: courses.data as { id: string; title: Label; slug: string }[], lessons: lessons.data as { id: string; course_id: string; title: Label }[],
      // A course the parent may not read (e.g. unpublished) has no title to show, so it is left out.
      totals: childCourseTotals(classIds, classCourses.data, access.data, lessons.data, progress.data).filter(total => courses.data.some(course => course.id === total.courseId)),
      classes: classes.data ?? [], classesUnavailable: !!classes.error,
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

export function FamilyPage() {
  const auth = useAuth(); const t = useFamilyCopy(); const children = useChildren(); const [chosen, setChosen] = useState('');
  const childId = children.data?.some(child => child.id === chosen) ? chosen : children.data?.[0]?.id;
  const child = children.data?.find(item => item.id === childId);
  const details = useChildDetails(childId); const data = details.data;
  const date = (value: string) => new Intl.DateTimeFormat(auth.locale === 'en' ? 'en-GB' : 'th-TH', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Bangkok' }).format(new Date(value));
  const courseName = (id: string) => { const course = data?.courses.find(item => item.id === id); return label(course?.title, auth.locale, course?.slug); };
  const retry = (refetch: () => unknown, message: string) => <div role="alert"><p>{message}</p><button onClick={() => void refetch()}>{t.tryAgain}</button></div>;

  return <div className="family-page">
    <header className="family-heading"><span className="eyebrow"><Users size={18}/>{t.eyebrow}</span><h1>{t.title}</h1><p>{t.intro}</p></header>
    <InviteForm/>
    {children.isPending ? <p role="status">{t.loadingFamily}</p>
      : children.isError ? retry(children.refetch, t.familyFailed)
      : !children.data.length ? <div className="family-empty"><Users size={36}/><h2>{t.emptyTitle}</h2><p>{t.emptyBody}</p></div>
      : <>
        {children.data.length > 1 && <label className="family-child-picker">{t.yourChild}<select value={childId} onChange={event => setChosen(event.target.value)}>{children.data.map(item => <option value={item.id} key={item.id}>{item.display_name}</option>)}</select></label>}
        <section className="family-child-hero"><Avatar value={child?.avatar as Record<string, unknown>} label={t.childExplorer} size={100}/><div><h2>{child?.display_name}</h2><p>{child?.world_name}</p></div></section>
        {details.isPending ? <p role="status">{t.loadingDetails}</p> : details.isError ? retry(details.refetch, t.detailsFailed) : data && <>
          <dl className="family-metrics">
            <div><dt><Sparkles size={19}/>{t.level}</dt><dd>{Math.floor(data.xp / 200) + 1}<small>{data.xp} XP</small></dd></div>
            <div><dt><BookOpen size={19}/>{t.lessonsCompleted}</dt><dd>{data.progress.filter(row => row.status === 'completed').length}</dd></div>
            <div><dt><Clock3 size={19}/>{t.minutes}</dt><dd>{Math.floor(data.progress.reduce((sum, row) => sum + row.time_spent_seconds, 0) / 60)}</dd></div>
          </dl>
          <WeekSummary lessons={completedThisWeek(data.progress)} runs={data.weekRuns}/>
          <div className="family-grid">
            <section className="family-panel"><h2>{t.courses}</h2>
              {!data.totals.length ? <p>{t.noCourses}</p> : [...data.totals].sort((a, b) => courseName(a.courseId).localeCompare(courseName(b.courseId))).map(total => {
                const course = data.courses.find(item => item.id === total.courseId);
                const share = total.open ? Math.round(total.completed / total.open * 100) : 0;
                return <div className="family-course" key={total.courseId}>
                  <h3>{label(course?.title, auth.locale, course?.slug)}</h3>
                  <p>{total.open ? t.courseCount(total.completed, total.open) : t.noneOpen}</p>
                  {total.open > 0 && <div className="family-bar" role="progressbar" aria-valuemin={0} aria-valuemax={total.open} aria-valuenow={total.completed} aria-label={label(course?.title, auth.locale, course?.slug)}><span style={{ width: `${share}%` }}/></div>}
                </div>;
              })}
            </section>
            <section className="family-panel"><h2><Trophy size={20}/>{t.achievements}</h2>
              {!data.awards.length ? <p>{t.noAchievements}</p> : <ul>{data.awards.map(item => <li key={item.achievement_id}>{label((item.achievements as unknown as { name: Label })?.name, auth.locale, item.achievement_id)}<small>{date(item.awarded_at)}</small></li>)}</ul>}
            </section>
            <section className="family-panel"><h2><CalendarDays size={20}/>{t.comingUp}</h2>
              {data.sessionsUnavailable ? <p role="status">{t.scheduleUnavailable}</p>
                : !data.sessions.length ? <p>{t.noSessions}</p>
                : <>{data.classesUnavailable && <p role="status">{t.classesUnavailable}</p>}<ul>{data.sessions.map(item => <li key={item.id}><strong>{data.classes.find(c => c.id === item.class_id)?.name || t.classFallback}</strong><time dateTime={item.starts_at}>{date(item.starts_at)}</time></li>)}</ul></>}
            </section>
            <section className="family-panel"><h2>{t.teacherWord}</h2>
              {data.notesUnavailable ? <p role="status">{t.notesUnavailable}</p> : !data.notes.length ? <p>{t.noNotes}</p> : <ul>{data.notes.map(note => <li key={note.id}><p>{note.body}</p><small>{date(note.created_at)}</small></li>)}</ul>}
            </section>
          </div>
          <section className="family-panel family-timeline"><h2>{t.moments}</h2>
            {!data.events.length ? <p>{t.noMoments}</p> : <ol>{data.events.map(event => <li key={event.id}><span className="family-timeline-dot" aria-hidden="true"/><div>
              <strong>{event.kind === 'lesson_completed' ? t.completedLesson : event.kind === 'run' ? t.triedCode : t.activity}</strong>
              <p>{label(data.lessons.find(l => l.id === event.lesson_id)?.title, auth.locale, t.discoveryFallback)}</p>
              <time dateTime={event.created_at}>{date(event.created_at)}</time>
            </div></li>)}</ol>}
          </section>
        </>}
      </>}
  </div>;
}

function WeekSummary({ lessons, runs }: { lessons: number; runs: number }) {
  const t = useFamilyCopy();
  return <section className="family-week" aria-labelledby="family-week-title"><h2 id="family-week-title">{t.weekTitle}</h2>
    {!lessons && !runs ? <p>{t.weekQuiet}</p> : <ul>
      <li><BookOpen size={20} aria-hidden="true"/>{t.weekLessons(lessons)}</li>
      <li><Code2 size={20} aria-hidden="true"/>{t.weekRuns(runs)}</li>
    </ul>}
  </section>;
}
