import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthProvider';
import { getSupabaseClient } from '../../lib/backend-client';
import { operationalCoursesEn, type OperationalCourseCopy } from '../../i18n/operational-courses.en';
import { operationalCoursesTh } from '../../i18n/operational-courses.th';
import { readAllRows, uuidKeys } from './pagedRead';
import { COURSE_NAME_SUGGESTIONS, courseDraft, courseDraftError, courseSaveArgs, loadOperationalLabels, type CourseDraft, type CourseKind, type OperationalCourse } from './operationalCourses';
import type { Row } from './useOps';
import './operational-courses.css';
import { CoursePayEditor, CourseRateSummary, CoursePayLabel, useCoursePayCopy } from './CoursePayEditor';
import { confirmedCourseRate, coursePayDraft, hasCoursePay } from './coursePayDefaults';
import { bangkokDay } from './calendarModel';
import { bahtFormatter } from './domain';
import { Link, useLocation } from 'react-router';
import { AlertTriangle, CheckCircle2, Plus } from 'lucide-react';
import { coursePageEn, coursePageTh } from './admin-v2/catalog-pages.i18n';
import { courseAttention, courseUsage } from './admin-v2/courseAttention';
import { lessonCourseChoices, lessonCourseId } from './admin-v2/lessonCourseChoices';
import { CourseLessonDialog, saveCourseLesson } from './admin-v2/CourseLessonDialog';
import './admin-v2/school-today.css';
import './admin-v2/class-page.css';
import './admin-v2/catalog-pages.css';

export const useCourseCopy = () => useAuth().locale === 'en' ? operationalCoursesEn : operationalCoursesTh;
export function courseError(error: unknown, copy: OperationalCourseCopy): string {
  const code = (error as { code?: string })?.code;
  return code === '40001' ? copy.changed : code === '23505' ? copy.duplicate : code === '55000' ? copy.booked
    : code === '22023' || code === '23514' ? copy.invalid : code === '42501' ? copy.denied : copy.failed;
}
export async function loadCourseCatalog(client: Awaited<ReturnType<typeof getSupabaseClient>>) {
  const labels = await loadOperationalLabels(client);
  const none = [] as Row[];
  if (labels.operational_courses === null) return { courses: null, links: none, teachers: none, rates: none, classLinks: none, classCourses: none, lessons: none, lessonCourses: none, sessions: none };
  const [links, roles, admins, rates, allClassCourses, lessons, lessonCourses, allSessions, classes] = await Promise.all([
    readAllRows<Row>(() => client.from('operational_course_teachers').select('*'), uuidKeys('org_id', 'course_id', 'teacher_id')),
    readAllRows<Row>(() => client.from('user_roles').select('user_id,org_id,role').eq('role', 'teacher'), uuidKeys('org_id', 'user_id')),
    // Admins who also teach: the class wizard never picks one as its starting teacher.
    readAllRows<Row>(() => client.from('user_roles').select('user_id,org_id,role').eq('role', 'admin'), uuidKeys('org_id', 'user_id')),
    readAllRows<Row>(() => client.from('pay_rates').select('*'), uuidKeys('id')),
    // Lessons and future meetings only feed the counts and problems on this page.
    readAllRows<Row>(() => client.from('class_courses').select('org_id,class_id,course_id'), uuidKeys('org_id', 'class_id', 'course_id')),
    readAllRows<Row>(() => client.from('lessons').select('id,course_id'), uuidKeys('id')),
    // published: the class wizard offers only published lesson courses with lessons (Claude's read contract, 20 Nov 07:19).
    readAllRows<Row>(() => client.from('courses').select('id,title,slug,published'), uuidKeys('id')),
    readAllRows<Row>(() => client.from('sessions').select('id,class_id,pay_kind,course_levels').eq('status', 'scheduled').gte('starts_at', new Date().toISOString()), uuidKeys('id')),
    readAllRows<Row>(() => client.from('classes').select('id,status,declined_at'), uuidKeys('id')),
  ]);
  // Archived and declined classes never count as using a course or raise a problem.
  const running = new Set(classes.filter(row => row.status !== 'archived' && !row.declined_at).map(row => row.id));
  const live = (rows: Row[] = []) => rows.filter(row => running.has(row.class_id));
  const classCourses = live(allClassCourses), sessions = live(allSessions);
  // Only teachers and retained selections, never pupil or parent profiles.
  const ids = [...new Set([...roles.map(r => r.user_id), ...links.map(link => link.teacher_id)])];
  const profiles: Row[] = [];
  for (let offset = 0; offset < ids.length; offset += 100) {
    profiles.push(...await readAllRows<Row>(() => client.from('profiles').select('id,display_name,status').in('id', ids.slice(offset, offset + 100)), uuidKeys('id')));
  }
  // Include previously selected teachers after pause/role removal, so a rename
  // does not silently remove them. They still cannot make new bookings inactive.
  const teachers: Row[] = profiles.filter(p => roles.some(r => r.user_id === p.id) || links.some(link => link.teacher_id === p.id))
    .map(p => ({ ...p, available: p.status === 'active' && roles.some(r => r.user_id === p.id), admin: admins.some(r => r.user_id === p.id) }));
  return { courses: labels.operational_courses ?? [], links, teachers, rates, classLinks: live(labels.class_operational_courses), classCourses, lessons, lessonCourses, sessions };
}

/** `preview` = the admin's new workspace: attention band, status segments and a course table. */
export function CourseCatalogWorkspace({ preview = false }: { preview?: boolean }) {
  const auth = useAuth(), copy = useCourseCopy(), payCopy = useCoursePayCopy(), client = useQueryClient();
  const cp = auth.locale === 'en' ? coursePageEn : coursePageTh;
  const key = ['operational-course-catalog', auth.session?.user.id, auth.profile?.org_id];
  const query = useQuery({ queryKey: key, enabled: !!auth.profile && auth.roles.includes('admin'),
    queryFn: async () => loadCourseCatalog(await getSupabaseClient()) });
  const [draft, setDraft] = useState<CourseDraft | null>(null);
  const [saved, setSaved] = useState(false);
  const [payDraft, setPayDraft] = useState<OperationalCourse | null>(null), [paySaved, setPaySaved] = useState<OperationalCourse | null>(null);
  const [search, setSearch] = useState(''), [status, setStatus] = useState('active'), [page, setPage] = useState(1);
  const [focusId, setFocusId] = useState('');
  const [recoverAfterRefresh, setRecoverAfterRefresh] = useState(false);
  const [linking, setLinking] = useState(false), [linkError, setLinkError] = useState(''), [linked, setLinked] = useState('');
  // P4·C: the course whose lesson course is being picked, and the lesson course a new course is added for.
  const [lessonDraft, setLessonDraft] = useState<OperationalCourse | null>(null), lessonTo = useRef<string | null>(null);
  const location = useLocation(), setup = useRef<HTMLHeadingElement>(null);
  // Classes a new catalog course was added for; linked once the save confirms.
  const closing = useRef(false), conflictPending = useRef(false), linkTo = useRef<string[]>([]);
  const list = useRef<HTMLElement>(null), add = useRef<HTMLButtonElement>(null), retry = useRef<HTMLButtonElement>(null), pageStatus = useRef<HTMLSpanElement>(null), band = useRef<HTMLHeadingElement>(null);
  const id = useId();
  const restoreFocus = (onlyIfLost = false) => requestAnimationFrame(() => {
    if (onlyIfLost && document.activeElement !== document.body) return;
    if (query.isError) retry.current?.focus();
    else (Array.from(list.current?.querySelectorAll<HTMLButtonElement>('button') ?? []).find(b => b.dataset.courseId === focusId) ?? add.current)?.focus();
  });
  const refreshAfterConflict = () => {
    if (conflictPending.current) {
      conflictPending.current = false;
      void client.invalidateQueries({ queryKey: key }).then(() => setRecoverAfterRefresh(true));
    }
  };
  const close = () => { closing.current = true; linkTo.current = []; lessonTo.current = null; setDraft(null); refreshAfterConflict(); };
  const linkClasses = async (courseId: string, courseName: string, classIds: string[]) => {
    setLinking(true); setLinkError(''); setLinked('');
    const supabase = await getSupabaseClient();
    const results = await Promise.all(classIds.map(p_class => supabase.rpc('set_class_operational_course', { p_class, p_course: courseId, p_expected_course: null }).then(r => r, () => null)));
    // 55000 (restricted teachers) and 40001 (class got another course) won't pass on a retry, so say what blocks them.
    const reasons = results.map(r => !r ? cp.linkFailed : !r.error ? null : r.error.code === '55000' ? cp.linkTeachers : r.error.code === '40001' ? cp.linkChanged : cp.linkFailed);
    const blocked = [cp.linkTeachers, cp.linkChanged, cp.linkFailed].map(say => [say, reasons.filter(r => r === say).length] as const).filter(([, n]) => n);
    const ok = reasons.filter(r => !r).length;
    setLinking(false); setLinkError(blocked.map(([say, n]) => say(n)).join(' ')); setLinked(ok ? cp.linked(ok, courseName) : '');
    void client.invalidateQueries({ queryKey: ['operations'] });
    await client.invalidateQueries({ queryKey: key });
  };
  // The fixed card leaves the band, so keep keyboard focus on the band heading.
  const focusBand = () => requestAnimationFrame(() => band.current?.focus());
  const closePay = () => { closing.current = true; setPayDraft(null); refreshAfterConflict(); };
  const closeLesson = () => { closing.current = true; setLessonDraft(null); refreshAfterConflict(); };
  const keepCourse = (course: OperationalCourse) => client.setQueryData(key, (old: Awaited<ReturnType<typeof loadCourseCatalog>> | undefined) => old
    ? { ...old, courses: [...(old.courses ?? []).filter(c => c.id !== course.id), course] } : old);
  useEffect(() => { if (!draft && !payDraft && !lessonDraft && closing.current) { closing.current = false; restoreFocus(); } }, [draft, payDraft, lessonDraft]);
  // The class setup wizard's "Set up pay and teachers" button lands here (#lesson-setup): bring that list into view.
  const ready = !!query.data;
  useEffect(() => {
    if (ready && location.hash === '#lesson-setup') requestAnimationFrame(() => { setup.current?.scrollIntoView({ block: 'start' }); setup.current?.focus(); });
  }, [ready, location.hash]);
  useEffect(() => {
    if (!recoverAfterRefresh || draft || payDraft || lessonDraft || query.isFetching) return;
    setRecoverAfterRefresh(false);
    restoreFocus(true);
  }, [recoverAfterRefresh, draft, payDraft, lessonDraft, query.isFetching]);
  // Keep a pending form mounted on a read failure, with its own close/retry
  // controls still usable. The list is stale and cannot launch another edit.
  if (!auth.roles.includes('admin')) return null;
  if (query.isPending && !query.data) return <p role="status">{copy.tab}…</p>;
  const courses = query.data?.courses ?? [];
  const found = courses.filter(c => (!status || c.status === status) && c.name.toLocaleLowerCase(auth.locale).includes(search.trim().toLocaleLowerCase(auth.locale)))
    .sort((a, b) => a.name.localeCompare(b.name, auth.locale) || a.id.localeCompare(b.id));
  const pages = Math.max(1, Math.ceil(found.length / 25)), current = Math.min(page, pages);
  const editCourse = (course: OperationalCourse) => { setFocusId(course.id); setSaved(false); setPaySaved(null); setLinked(''); setDraft(courseDraft(course, query.data!.links, course.id)); };
  const editPay = (course: OperationalCourse) => { setFocusId(`pay:${course.id}`); setSaved(false); setPaySaved(null); setLinked(''); setPayDraft(course); };
  const editLesson = (course: OperationalCourse) => { setFocusId(`lesson:${course.id}`); setSaved(false); setPaySaved(null); setLinked(''); setLinkError(''); setLessonDraft(course); };
  const day = bangkokDay(Date.now());
  const teachersText = (course: OperationalCourse) => course.restrict_teachers ? copy.teacherCount(query.data!.links.filter(link => link.course_id === course.id).length) : copy.everyone;
  const rateSummary = (course: OperationalCourse) => hasCoursePay(course) && <CourseRateSummary draft={coursePayDraft(course)} rates={query.data?.rates ?? []} day={day} />;
  const actions = (course: OperationalCourse) => <div className="course-catalog-actions"><button type="button" data-course-id={course.id} aria-label={copy.editNamed(course.name)} disabled={query.isError} onClick={() => editCourse(course)}>{copy.edit}</button>
    {hasCoursePay(course) && <button type="button" data-course-id={`pay:${course.id}`} aria-label={payCopy.editNamed(course.name)} disabled={query.isError} onClick={() => editPay(course)}>{payCopy.edit}</button>}
    {'lesson_course_id' in course && <button type="button" data-course-id={`lesson:${course.id}`} aria-label={cp.lessonNamed(course.lesson_course_id ? cp.lessonChange : cp.lessonPick, course.name)}
      disabled={query.isError} onClick={() => editLesson(course)}>{course.lesson_course_id ? cp.lessonChange : cp.lessonPick}</button>}
  </div>;
  const shown = found.slice((current - 1) * 25, current * 25);
  const data = query.data, classLinks = data?.classLinks ?? [], classCourses = data?.classCourses ?? [];
  const usage = courseUsage(courses, classLinks, classCourses, data?.lessons ?? [], data?.sessions ?? []);
  const lessonCourseName = (courseId: string) => {
    const match = data?.lessonCourses?.find(c => lessonCourseId(c.id) === courseId);
    return String(match?.title?.[auth.locale] || match?.title?.en || match?.slug || cp.unnamed);
  };
  // Published lesson courses with lessons, in the Owner's order, each with the course that teaches it (if any).
  const choices = data?.courses ? lessonCourseChoices(data.lessonCourses ?? [], data.lessons ?? [], courses, auth.locale, {
    day, rates: data.rates ?? [], links: data.links, teachers: data.teachers,
  }) : [];
  const notReady = choices.filter(c => !c.sold);
  const attention = preview && data ? courseAttention(courses, data.links, data.rates ?? [], day, usage, classLinks, classCourses, lessonCourseName) : [];
  const problemsOf = new Map(attention.map(item => [item.key, item.problems]));
  const lessonCell = (course: OperationalCourse) => {
    const linkedId = lessonCourseId(course.lesson_course_id);
    const choice = choices.find(c => c.id === linkedId);
    if (linkedId) return <span className="admin-course-lesson"><strong>{choice?.title ?? lessonCourseName(linkedId)}</strong>
      <small>{cp.lessonCount(choice?.lessonCount ?? 0)}</small></span>;
    const problems = problemsOf.get(course.id);
    if (problems?.includes('lessonLink')) return warn(cp.problems.lessonLink);
    return problems?.includes('lessons') ? warn(cp.noLessons) : <span className="admin-course-num">{cp.lessonCount(usage.get(course.id)?.lessons ?? 0)}</span>;
  };
  const warn = (text: ReactNode) => <span className="admin-course-warn"><AlertTriangle size={16} aria-hidden="true" />{text}</span>;
  const addNamed = (name: string, classIds: string[]) => { setFocusId(''); setSaved(false); setPaySaved(null); setLinked(''); setDraft({ ...courseDraft(undefined, [], crypto.randomUUID()), name }); linkTo.current = classIds; };
  const issue = ({ key, name, course, problems, classIds }: (typeof attention)[number]) => {
    // A catalog course with this lesson course's name already exists: link the classes instead of adding a duplicate.
    const same = course ? undefined : courses.find(c => c.status === 'active' && c.name.trim().toLocaleLowerCase(auth.locale) === name.trim().toLocaleLowerCase(auth.locale));
    const fix = same ? cp.linkClasses(classIds.length) : cp.fix[problems[0]], label = cp.fixNamed(fix, name);
    return <li key={key} className="school-today-issue" data-kind={problems[0]}>
      <strong>{name}</strong><span>{problems.map(p => cp.problems[p]).join(' · ')}{['catalog', 'payType', 'pay'].includes(problems[0]) ? ` · ${cp.usedBy(classIds.length)}` : ''}</span>
      {problems[0] === 'lessons' && !query.isError ? <Link to={`/admin/classes?class=${encodeURIComponent(classIds[0])}#lesson-access`} aria-label={label}>{fix}</Link>
        : <button type="button" aria-label={label} disabled={query.isError || (!!same && linking)} onClick={() => same ? void linkClasses(same.id, same.name, classIds).then(focusBand)
          : !course ? addNamed(name, classIds) : problems[0] === 'lessonLink' ? editLesson(course)
          : problems[0] === 'pay' || problems[0] === 'payType' ? editPay(course) : editCourse(course)}>{fix}</button>}
    </li>;
  };
  const payCell = (course: OperationalCourse) => {
    if (!hasCoursePay(course)) return <span className="ops-muted">{cp.noPay}</span>;
    const pay = coursePayDraft(course), rate = pay.kind ? confirmedCourseRate(pay, data?.rates ?? [], day) : null, differs = usage.get(course.id)?.payDiffers ?? 0, problems = problemsOf.get(course.id);
    return <>{rate ? <span className="admin-course-chip"><CoursePayLabel draft={pay} />{cp.payRate(bahtFormatter(auth.locale).format(Number(rate.amount)), Number(rate.per_minutes))}</span>
      : problems?.includes('payType') ? warn(cp.problems.payType)
      : problems?.includes('pay') ? warn(<><CoursePayLabel draft={pay} /> · {cp.noRate}</>) : <span className="ops-muted">{cp.noRate}</span>}
      {differs > 0 && <small className="admin-course-differs">{cp.payDiffers(differs)}</small>}</>;
  };
  const statusCount = (value: string) => courses.filter(c => !value || c.status === value).length;
  return <section ref={list} className={preview ? 'ops-course-catalog admin-courses' : 'ops-course-catalog'} aria-labelledby={`${id}-title`}>
    <header className="course-catalog-header"><div><h2 id={`${id}-title`} className={preview ? 'school-today-sr-only' : undefined}>{copy.title}</h2><p>{preview && query.data?.courses ? cp.listLine(courses.length, attention.length) : copy.help}</p></div>
      <button ref={add} type="button" className={preview ? 'primary admin-classes-primary' : 'primary'} disabled={!query.data?.courses || query.isError} onClick={() => {
        setFocusId(''); setSaved(false); setPaySaved(null); setLinked(''); setDraft(courseDraft(undefined, [], crypto.randomUUID()));
      }}>{preview && <Plus size={18} aria-hidden="true" />}{copy.add}</button></header>
    {(saved || paySaved || linked) && <p role="status" className="ops-message">{paySaved ? <>{payCopy.saved} <strong>{paySaved.name}: <CoursePayLabel draft={coursePayDraft(paySaved)} /></strong></> : [saved && copy.saved, linked].filter(Boolean).join(' ')}</p>}
    {linkError && <p role="alert" className="course-form-error">{linkError}</p>}
    {query.isError && <div role="alert" className="ops-refresh-error"><p>{copy.loadError}</p><button ref={retry} type="button" disabled={query.isFetching} onClick={() => void query.refetch().then(r => { if (!r.isError) requestAnimationFrame(() => add.current?.focus()); })}>{copy.retry}</button></div>}
    {query.data?.courses === null ? <p role="status">{copy.unavailable}</p> : query.data && <>
      {preview && <div className="school-today">{attention.length ? <section className="school-today-band" data-state="issues" aria-labelledby={`${id}-band`}>
        <h2 ref={band} id={`${id}-band`} tabIndex={-1}>{cp.needYou(attention.length)}</h2><p>{cp.needHint}</p>
        <ul className="school-today-issues">{attention.slice(0, 4).map(issue)}</ul>
        {attention.length > 4 && <details><summary>{cp.more(attention.length - 4)}</summary><ul className="school-today-issues">{attention.slice(4).map(issue)}</ul></details>}
      </section> : <section className="school-today-band" data-state="clear" aria-labelledby={`${id}-band`}>
        <h2 ref={band} id={`${id}-band`} tabIndex={-1}><CheckCircle2 size={22} aria-hidden="true" />{cp.allClear}</h2><p>{cp.allClearHint}</p>
      </section>}</div>}
      {preview && !!notReady.length && <section id="lesson-setup" className="admin-course-setup" aria-labelledby={`${id}-setup`}>
        <h2 ref={setup} id={`${id}-setup`} tabIndex={-1}>{cp.setupTitle(notReady.length)}</h2><p>{cp.setupHint}</p>
        <ul>{notReady.map(c => <li key={c.id}><span><strong>{c.title}</strong><small>{cp.lessonCount(c.lessonCount)}</small></span>
          <button type="button" aria-label={cp.setupAddNamed(c.title)} disabled={query.isError} onClick={() => { addNamed(c.title, []); lessonTo.current = c.id; }}>{cp.setupAdd}</button></li>)}</ul>
      </section>}
      <div className="course-catalog-filters"><label className="ops-field">{copy.search}<input type="search" value={search} maxLength={120} onChange={e => { setSearch(e.target.value); setPage(1); }} /></label>
        {preview ? <div className="admin-segments" role="group" aria-label={copy.status}>{(['active', 'archived', ''] as const).map(value => <button key={value || 'all'} type="button" aria-pressed={status === value}
          onClick={() => { setStatus(value); setPage(1); }}>{value === 'active' ? copy.active : value === 'archived' ? copy.archived : copy.all}<span>{statusCount(value)}</span></button>)}</div>
          : <label className="ops-field">{copy.status}<select value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}><option value="">{copy.all}</option><option value="active">{copy.active}</option><option value="archived">{copy.archived}</option></select></label>}</div>
      <p role="status">{copy.count(found.length)}</p>
      {preview ? !!found.length && <table className="admin-course-table">
        <thead><tr><th scope="col">{cp.columns.course}</th><th scope="col">{cp.columns.lessons}</th><th scope="col">{cp.columns.pay}</th><th scope="col">{cp.columns.classes}</th><th scope="col">{cp.columns.teachers}</th><th scope="col"><span className="school-today-sr-only">{cp.columns.actions}</span></th></tr></thead>
        <tbody>{shown.map(course => { const use = usage.get(course.id); return <tr key={course.id} data-status={course.status}>
          <th scope="row"><strong>{course.name}</strong><small>{copy.kinds[course.kind]} · {course.status === 'active' ? copy.active : copy.archived}</small></th>
          <td data-label={cp.columns.lessons}>{lessonCell(course)}</td>
          <td data-label={cp.columns.pay}>{payCell(course)}</td>
          <td data-label={cp.columns.classes}><span className="admin-course-num">{cp.classCount(use?.classIds.length ?? 0)}</span></td>
          <td data-label={cp.columns.teachers}>{teachersText(course)}</td>
          <td>{actions(course)}</td>
        </tr>; })}</tbody>
      </table> : <ul className="course-catalog-list">{shown.map(course => <li key={course.id}>
        <div><strong>{course.name}</strong><span>{copy.kinds[course.kind]} · {course.status === 'active' ? copy.active : copy.archived}</span>
          {rateSummary(course)}</div>
        <span>{teachersText(course)}</span>
        {actions(course)}
      </li>)}</ul>}
      {!found.length && query.data && <p>{copy.empty}</p>}
      {pages > 1 && <nav className="ops-toolbar" aria-label={copy.pagination}><button type="button" disabled={current === 1} onClick={() => { setPage(current - 1); if (current === 2) pageStatus.current?.focus(); }}>{copy.previous}</button><span ref={pageStatus} className="course-catalog-page-status" role="status" tabIndex={-1}>{copy.page(current, pages)}</span><button type="button" disabled={current === pages} onClick={() => { setPage(current + 1); if (current === pages - 1) pageStatus.current?.focus(); }}>{copy.next}</button></nav>}
      {!preview && <p className="ops-muted">{copy.noLessons}</p>}
    </>}
    {draft && <CourseEditor initial={draft} teachers={query.data?.teachers ?? []} copy={copy} onClose={close} onConflict={() => {
      conflictPending.current = true;
      void client.invalidateQueries({ queryKey: key, refetchType: 'none' });
    }} onReload={async () => {
      const result = await query.refetch();
      if (result.isError || !result.data?.courses) throw new Error('Catalog reload failed');
      const course = result.data.courses.find(c => c.id === draft.id);
      if (!course) throw new Error('Course unavailable');
      conflictPending.current = false;
      return courseDraft(course, result.data.links, course.id);
    }} onSave={async value => {
      const result = await (await getSupabaseClient()).rpc('save_operational_course', courseSaveArgs(value));
      if (result.error) throw result.error;
      if (!result.data?.id) throw new Error('No receipt');
      // The RPC response confirms the write. A later refresh failure is a read
      // error; it must never resend the mutation or misreport the save as failed.
      const course = result.data as OperationalCourse;
      client.setQueryData(key, (old: Awaited<ReturnType<typeof loadCourseCatalog>> | undefined) => old ? {
        ...old, courses: [...(old.courses ?? []).filter(c => c.id !== course.id), course],
        links: [...old.links.filter(link => link.course_id !== course.id), ...(value.restricted ? value.teachers : []).map(teacher_id => ({ course_id: course.id, teacher_id, org_id: course.org_id }))],
      } : old);
      const toLink = linkTo.current, toLesson = lessonTo.current;
      if (toLink.length) await linkClasses(course.id, course.name, toLink);
      // Added from "not ready for new classes": link its lesson course too. The course is saved either way.
      if (toLesson) await saveCourseLesson(course, toLesson).then(keepCourse, () => setLinkError(cp.lessonAddFailed(course.name)));
      setSaved(true); close();
      void client.invalidateQueries({ queryKey: key });
      void client.invalidateQueries({ queryKey: ['operations'] });
      void client.invalidateQueries({ queryKey: ['calendar-metadata'] });
    }} />}
    {lessonDraft && <CourseLessonDialog course={lessonDraft} choices={choices} cp={cp} close={copy.close} cancel={copy.cancel} save={copy.save} saving={copy.saving}
      onClose={closeLesson} onConflict={() => { conflictPending.current = true; void client.invalidateQueries({ queryKey: key, refetchType: 'none' }); }}
      onSaved={course => {
        keepCourse(course);
        const title = choices.find(c => c.id === course.lesson_course_id)?.title;
        setLinked(title ? cp.lessonSaved(course.name, title) : cp.lessonCleared(course.name));
        void client.invalidateQueries({ queryKey: key });
      }} />}
    {payDraft && <CoursePayEditor course={payDraft} rates={query.data?.rates ?? []} onClose={closePay} onConflict={() => {
      conflictPending.current = true;
      void client.invalidateQueries({ queryKey: key, refetchType: 'none' });
    }} onReload={async () => {
      const result = await query.refetch();
      if (result.isError || !result.data?.courses) throw new Error('Catalog reload failed');
      const fresh = result.data.courses.find(c => c.id === payDraft.id);
      if (!fresh || !hasCoursePay(fresh)) throw new Error('Course unavailable');
      conflictPending.current = false;
      return fresh;
    }} onSaved={course => {
      client.setQueryData(key, (old: Awaited<ReturnType<typeof loadCourseCatalog>> | undefined) => old ? { ...old, courses: [...(old.courses ?? []).filter(c => c.id !== course.id), course] } : old);
      setPaySaved(course); closePay();
      void client.invalidateQueries({ queryKey: key });
      void client.invalidateQueries({ queryKey: ['operations'] });
      void client.invalidateQueries({ queryKey: ['calendar-metadata'] });
    }} />}
  </section>;
}

export function CourseEditor({ initial, teachers, copy, onSave, onClose, onReload, onConflict }: {
  initial: CourseDraft; teachers: Row[]; copy: OperationalCourseCopy; onSave: (value: CourseDraft) => Promise<void>; onClose: () => void;
  onReload?: () => Promise<CourseDraft>; onConflict?: () => void;
}) {
  const [draft, setDraft] = useState(initial), [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [invalid, setInvalid] = useState<'name' | 'teachers' | null>(null);
  const saving = useRef(false), dialog = useRef<HTMLDialogElement>(null), errorRef = useRef<HTMLParagraphElement>(null), nameRef = useRef<HTMLInputElement>(null);
  const [conflict, setConflict] = useState(false);
  const reloadRef = useRef<HTMLButtonElement>(null), retained = useRef(new Set(initial.teachers));
  const id = useId();
  const canReload = !!onReload;
  useEffect(() => { dialog.current?.showModal(); nameRef.current?.focus(); }, []);
  // Focus only after the error exists in the committed DOM and the controls
  // have been re-enabled; a fast rejected promise can beat an inline RAF.
  useEffect(() => {
    if (error && !busy) (conflict && canReload ? reloadRef.current : invalid === 'name' ? nameRef.current : errorRef.current)?.focus();
  }, [error, busy, invalid, conflict, canReload]);
  const selected = new Set(draft.teachers);
  const visibleTeachers = teachers.filter(t => (t.available || retained.current.has(t.id) || selected.has(t.id)) && String(t.display_name).toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))
    .sort((a, b) => String(a.display_name).localeCompare(String(b.display_name)) || a.id.localeCompare(b.id));
  return <dialog ref={dialog} className="course-editor" aria-labelledby={`${id}-title`} onCancel={e => { if (saving.current) e.preventDefault(); }} onClose={onClose}>
    <header><h2 id={`${id}-title`}>{initial.revision ? copy.edit : copy.add}</h2><button type="button" disabled={busy} onClick={() => dialog.current?.close()}>{copy.close}</button></header>
    <form noValidate onSubmit={async e => {
      e.preventDefault(); if (saving.current || conflict) return;
      const issue = courseDraftError(draft); setInvalid(issue); setError('');
      if (issue) { setError(issue === 'name' ? copy.nameError : copy.teachersError); return; }
      saving.current = true; setBusy(true);
      try { await onSave(draft); } catch (reason) {
        if ((reason as { code?: string })?.code === '40001') { setConflict(true); onConflict?.(); }
        setError(courseError(reason, copy));
      }
      finally { saving.current = false; setBusy(false); }
    }}>
      <fieldset disabled={busy} className="ops-workspace">
        <label className="ops-field">{copy.name}<input ref={nameRef} value={draft.name} maxLength={120} required autoComplete="off" list={`${id}-names`} aria-invalid={invalid === 'name' || undefined} aria-describedby={invalid === 'name' ? `${id}-error` : undefined} onChange={e => setDraft({ ...draft, name: e.target.value })} /></label>
        <datalist id={`${id}-names`}>{COURSE_NAME_SUGGESTIONS.map(name => <option key={name} value={name} />)}</datalist>
        <div className="course-catalog-filters"><label className="ops-field">{copy.kind}<select value={draft.kind} onChange={e => setDraft({ ...draft, kind: e.target.value as CourseKind })}>{Object.entries(copy.kinds).map(([value, name]) => <option value={value} key={value}>{name}</option>)}</select></label>
          <label className="ops-field">{copy.status}<select value={draft.status} onChange={e => setDraft({ ...draft, status: e.target.value as CourseDraft['status'] })}><option value="active">{copy.active}</option><option value="archived">{copy.archived}</option></select></label></div>
        {draft.status === 'archived' && <p className="ops-muted">{copy.archiveHelp}</p>}
        <label className="ops-field">{copy.teachers}<select value={draft.restricted ? 'selected' : 'all'} onChange={e => setDraft({ ...draft, restricted: e.target.value === 'selected' })}><option value="all">{copy.everyone}</option><option value="selected">{copy.selected}</option></select></label>
        {draft.restricted && <fieldset className="course-teachers" aria-describedby={`${id}-teacher-help`}>
          <legend>{copy.teacherCount(draft.teachers.length)}</legend><p id={`${id}-teacher-help`}>{copy.teacherHelp}</p>
          <label className="ops-field">{copy.findTeacher}<input type="search" value={search} onChange={e => setSearch(e.target.value)} /></label>
          <div className="course-teacher-list">{visibleTeachers.map(t => <label key={t.id} className="ops-check"><input type="checkbox" checked={selected.has(t.id)} onChange={e => setDraft({ ...draft, teachers: e.target.checked ? [...draft.teachers, t.id] : draft.teachers.filter(value => value !== t.id) })} /><span>{t.display_name}{!t.available && <small>{copy.keepTeacher}</small>}</span></label>)}</div>
          {!visibleTeachers.length && <p>{copy.noTeachers}</p>}
          {draft.teachers.filter(value => !teachers.some(t => t.id === value)).map(value => <label key={value} className="ops-check"><input type="checkbox" checked onChange={() => setDraft({ ...draft, teachers: draft.teachers.filter(v => v !== value) })} />{copy.unavailableTeacher}</label>)}
        </fieldset>}
      </fieldset>
      {error && <p ref={errorRef} id={`${id}-error`} tabIndex={-1} role="alert" className="course-form-error">{error}</p>}
      <footer><button type="button" disabled={busy} onClick={() => dialog.current?.close()}>{copy.cancel}</button>
        {conflict && onReload && <button ref={reloadRef} type="button" disabled={busy} aria-describedby={`${id}-error`} onClick={async () => {
          if (saving.current) return; saving.current = true; setBusy(true);
          try {
            const fresh = await onReload(); setDraft(fresh); retained.current = new Set(fresh.teachers);
            setSearch(''); setConflict(false); setError(''); setInvalid(null);
            requestAnimationFrame(() => nameRef.current?.focus());
          } catch { setError(copy.loadError); }
          finally { saving.current = false; setBusy(false); }
        }}>{busy ? copy.reloading : copy.reload}</button>}
        <button className="primary" disabled={busy || conflict}>{busy && !conflict ? copy.saving : copy.save}</button></footer>
    </form>
  </dialog>;
}
