import { useSearchParams } from 'react-router';
import { LearnerLink as Link } from './LearnerLink';
import { DockHero } from './dock/DockHero';
import { dockFriend, lobbyScope, playerKind } from './dock/model';
import { highlightLines } from './dock/speech';
import { ArrowRight, BookOpen, CheckCircle2, Globe2, Lock, Palette, Rocket, Sparkles, Star, Trophy } from 'lucide-react';
import { LEARNER_SLOT } from '@algorithmics/course-sdk';
import { useAuth } from '../auth/AuthProvider';
import { ThemePreferences } from '../shell/ThemePreferences';
import { DevicePreferences } from '../shell/DevicePreferences';
import { Avatar } from './Avatar';
import { LearnerText } from './LearnerText';
import { Onboarding } from './Onboarding';
import { PracticePapers } from './PracticePapers';
import { TrapDeck } from './TrapDeck';
import { WorldPlaces } from './WorldPlaces';
import { countLessons, finishedLessons, learnsElsewhere, lessonLink, mapLink, nextLesson, upcomingPath, useCourseMap, withClass, type CourseMap, type LessonState, type MapLesson } from './courseMap';
import { EmptyCourseMap, LearnsElsewhere } from './LearnsElsewhere';
import { useStudentCopy } from './copy';
import { levelFor, useHighlights, XP_PER_LEVEL, type Highlights } from './highlights';
import './student.css';

export function DataState({ loading = false, error = false, retry, empty }: { loading?: boolean; error?: boolean; retry?: () => void; empty?: string }) {
  const t = useStudentCopy();
  return <div className="data-state" role={error ? 'alert' : 'status'}><p>{loading ? t.loading : error ? t.loadError : empty}</p>{error && retry && <button onClick={retry}>{t.tryAgain}</button>}</div>;
}

// A lesson card on the Learn page: number, title, state, and one action (Walnut-style).
function LessonTile({ lesson, index, classId, kind }: { lesson: MapLesson; index: number; classId: string; kind?: string }) {
  const auth = useAuth(); const t = useStudentCopy();
  const label: Record<LessonState, string> = { mastered: t.stateMastered, completed: t.stateCompleted, current: t.stateCurrent, ready: t.stateReady, locked: t.stateLocked };
  const action: Record<LessonState, string> = { mastered: t.actionReview, completed: t.actionReview, current: t.actionContinue, ready: t.actionStart, locked: t.stateLocked };
  const icon = lesson.state === 'locked' ? <Lock size={16}/> : lesson.state === 'mastered' ? <Star size={16}/> : lesson.state === 'completed' ? <CheckCircle2 size={16}/> : <ArrowRight size={16}/>;
  const body = <><span className="lesson-number">{String(index + 1).padStart(2, '0')}</span><h3>{lesson.title[auth.locale] || lesson.slug}</h3><span className="lesson-state">{icon}{label[lesson.state]}</span><span className="lesson-action">{action[lesson.state]}</span></>;
  return lesson.state === 'locked'
    ? <div className="lesson-tile" data-state="locked" aria-disabled="true">{body}</div>
    : <Link lessonKind={kind} className="lesson-tile" data-cue="select" data-state={lesson.state} to={lessonLink(lesson.id, classId)}>{body}</Link>;
}

// My lessons (LuauLabs-style): units down the left side, the chosen unit's lessons in the middle.
// The unit lives in the URL (?unit=), so home unit cards and the back button land on the same view. So does the class
// picked here (?class=, only with more than one class): a lesson opened from it offers its next step in that class.
function CourseMapView() {
  const auth = useAuth(); const t = useStudentCopy(); const data = useCourseMap();
  const [params, setParams] = useSearchParams();
  if (data.isPending) return <DataState loading/>;
  if (data.isError) return <DataState error retry={() => void data.refetch()}/>;
  const map = data.data;
  // Every class learns on learn.algonova.id: say where the lessons are, not an empty map of zero counts.
  if (learnsElsewhere(map)) return <LearnsElsewhere t={t}/>;
  const picked = params.get('class') ?? '';
  const classId = map.classes.length > 1 && map.classes.some(item => item.id === picked) ? picked : '';
  const pickClass = (id: string) => setParams(current => withClass(current, id), { replace: true });
  const courseIds = classId ? map.classes.find(item => item.id === classId)?.courseIds ?? [] : map.courses.map(course => course.id);
  const modules = map.modules.filter(module => courseIds.includes(module.courseId));
  const moduleId = params.get('unit') ?? '';
  const activeModule = modules.some(module => module.id === moduleId) ? moduleId : '';
  const source = (classId ? map.byClass.get(classId) ?? [] : map.lessons).filter(lesson => courseIds.includes(lesson.courseId));
  const lessons = source.filter(lesson => !activeModule || lesson.moduleId === activeModule);
  const counts = countLessons(lessons);
  const unitTitle = (id: string) => { const module = map.modules.find(item => item.id === id); return module ? module.title[auth.locale] || module.title.en : ''; };
  const tab = (id: string, title: string, unitLessons: MapLesson[]) => {
    const unit = countLessons(unitLessons); const locked = unit.total > 0 && unit.locked === unit.total;
    return <Link key={id || 'all'} className="unit-tab" to={mapLink(classId, id)} aria-current={activeModule === id ? 'page' : undefined} data-locked={locked || undefined}>
      <span className="unit-tab-title">{title}</span>
      <small>{locked ? <><Lock size={14} aria-hidden="true"/>{t.unitLocked}</> : t.doneOf(unit.completed, unit.total)}</small>
      {!locked && <span className="unit-tab-bar" aria-hidden="true"><span style={{ width: `${unit.total ? unit.completed / unit.total * 100 : 0}%` }}/></span>}
    </Link>;
  };
  return <div className="course-map">
    <aside className="course-map-side">
      {map.classes.length > 1 && <label className="course-map-class">{t.className}<select value={classId} onChange={event => pickClass(event.target.value)}><option value="">{t.allClasses}</option>{map.classes.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
      <nav className="unit-tabs" aria-label={t.unitsNav}>
        {tab('', t.allUnits, source)}
        {modules.map(module => tab(module.id, module.title[auth.locale] || module.title.en, source.filter(lesson => lesson.moduleId === module.id)))}
      </nav>
    </aside>
    <div className="course-map-main">
      <section className="course-map-unit" aria-labelledby="unit-heading">
        <h2 id="unit-heading">{activeModule ? unitTitle(activeModule) : t.allUnits}</h2>
        <dl className="course-map-counts">
          <div><dt>{t.countTotal}</dt><dd>{counts.total}</dd></div><div><dt>{t.countLearning}</dt><dd>{counts.learning}</dd></div>
          <div><dt>{t.countCompleted}</dt><dd>{counts.completed}</dd></div><div><dt>{t.countLocked}</dt><dd>{counts.locked}</dd></div>
        </dl>
        {counts.locked > 0 && <p className="locked-note"><Lock size={16}/>{t.lockedNote}</p>}
        {!lessons.length ? <DataState empty={t.noLessons}/> : <div className="lesson-grid">{lessons.map((lesson, index) => <LessonTile key={lesson.id} lesson={lesson} index={index} classId={classId} kind={playerKind(map, lesson.courseId)}/>)}</div>}
      </section>
      {/* The POSN practice scorecard (idea 5): every paper's questions in the class picked, whatever the unit, so it sits
          after the unit's region, not in it (Relief's P3). */}
      <PracticePapers lessons={source} t={t} locale={auth.locale}/>
      {/* The POSN Trap deck (idea 6): the cards of the passed lessons in the class picked, every unit, like the scorecard. */}
      <TrapDeck lessons={source} t={t} locale={auth.locale} classId={classId} learner={auth.profile?.display_name}/>
    </div>
  </div>;
}

// Home: next lesson, overall progress as a picture, and a summary per unit (no long lesson lists).
function ProgressRing({ done, total }: { done: number; total: number }) {
  const r = 34; const length = 2 * Math.PI * r; const share = total ? done / total : 0;
  // The fill sweeps in from empty when the page opens (a one-time animation, off for reduced motion).
  return <svg className="progress-ring" viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r={r} className="track"/><circle cx="42" cy="42" r={r} className="fill" strokeDasharray={`${share * length} ${length}`} style={{ ['--ring-from' as string]: share * length }} transform="rotate(-90 42 42)"/></svg>;
}

function LevelBar({ xp }: { xp: number }) {
  const t = useStudentCopy(); const into = xp % XP_PER_LEVEL;
  return <div className="level-row"><b>{t.levelLabel(levelFor(xp))}</b><div className="xp-bar" role="img" aria-label={t.xpOf(into, XP_PER_LEVEL)}><span style={{ width: `${(into / XP_PER_LEVEL) * 100}%` }}/></div><small>{t.xpOf(into, XP_PER_LEVEL)}</small></div>;
}

// Below the units: the next few steps in order, and what the student has already finished or earned.
// Only real course and award data is shown here; nothing is promised that the platform does not award.
function PathCard({ map, classId }: { map: CourseMap; classId: string }) {
  const auth = useAuth(); const t = useStudentCopy(); const steps = upcomingPath(map.lessons);
  return <section className="home-panel path-card" aria-labelledby="path-title"><h2 id="path-title">{t.pathTitle}</h2>
    {!steps.length ? <p className="panel-note">{t.pathEnd}</p> : <ol className="path-steps">{steps.map(({ lesson, position }, index) => {
      const body = <><span className="path-dot" aria-hidden="true">{lesson.state === 'locked' ? <Lock size={16}/> : position}</span>
        <span className="path-text"><small>{t.pathStep(position, map.lessons.length)}{index === 0 && <b className="path-now">{t.pathNow}</b>}</small><strong>{lesson.title[auth.locale] || lesson.slug}</strong>{lesson.state === 'locked' && <small>{t.lockedHint}</small>}</span></>;
      return <li key={lesson.id} data-state={lesson.state}>{lesson.state === 'locked' ? <div className="path-step">{body}</div> : <Link className="path-step" data-cue="select" lessonKind={playerKind(map, lesson.courseId)} to={lessonLink(lesson.id, classId)}>{body}</Link>}</li>;
    })}</ol>}
  </section>;
}

function DiscoveriesCard({ map, highlights, classId }: { map: CourseMap; highlights?: Highlights; classId: string }) {
  const auth = useAuth(); const t = useStudentCopy(); const done = finishedLessons(map.lessons); const badges = highlights?.badges ?? [];
  const date = (value: string) => new Intl.DateTimeFormat(auth.locale === 'en' ? 'en-GB' : 'th-TH', { dateStyle: 'medium', timeZone: 'Asia/Bangkok' }).format(new Date(value));
  return <section className="home-panel discoveries-card" aria-labelledby="discoveries-title"><h2 id="discoveries-title">{t.discoveriesTitle}</h2>
    {!done.length && !badges.length ? <p className="panel-note"><Sparkles size={18} aria-hidden="true"/>{t.discoveriesEmpty}</p> : <>
      {badges.length > 0 && <><h3>{t.badgesTitle}</h3><ul className="badge-list">{badges.map(badge => <li key={badge.awardedAt + (badge.name.en ?? '')}><Trophy size={20} aria-hidden="true"/><span><strong>{badge.name[auth.locale] || badge.name.en}</strong><small>{date(badge.awardedAt)}</small></span></li>)}</ul></>}
      {done.length > 0 && <><h3>{t.recentTitle}</h3><ul className="finished-list">{done.map(lesson => <li key={lesson.id}><Link data-cue="select" lessonKind={playerKind(map, lesson.courseId)} to={lessonLink(lesson.id, classId)}>{lesson.state === 'mastered' ? <Star size={18} fill="currentColor" aria-label={t.mastered}/> : <CheckCircle2 size={18} aria-label={t.finished}/>}<span>{lesson.title[auth.locale] || lesson.slug}</span></Link></li>)}</ul></>}
    </>}
  </section>;
}

function HomeSummary({ map, highlights, classId }: { map: CourseMap; highlights?: Highlights; classId: string }) {
  const auth = useAuth(); const t = useStudentCopy();
  const next = nextLesson(map.lessons);
  const all = countLessons(map.lessons);
  const stars = map.lessons.filter(lesson => lesson.state === 'mastered').length;
  const unitName = (moduleId: string) => { const module = map.modules.find(item => item.id === moduleId); return module ? module.title[auth.locale] || module.title.en : ''; };
  if (!map.lessons.length) return <EmptyCourseMap map={map} t={t}/>;
  return <>
    <div className="home-grid">
      <section className="next-card">
        <span className="eyebrow">{t.nextUp}</span>
        <Rocket className="next-card-art" size={96} aria-hidden="true"/>
        {next ? <><small>{unitName(next.moduleId)}</small><h2>{next.title[auth.locale] || next.slug}</h2><Link className="primary-action big" data-cue="select" lessonKind={playerKind(map, next.courseId)} to={lessonLink(next.id, classId)}><ArrowRight size={22}/>{t.keepBuilding}</Link></>
          : <h2 className="all-done"><Star size={22}/>{t.allDone}</h2>}
      </section>
      <section className="progress-card" aria-label={t.doneOf(all.completed, all.total)}>
        <div className="ring-wrap"><ProgressRing done={all.completed} total={all.total}/><b>{all.completed}<small>/{all.total}</small></b></div>
        <div><p className="big-number">{t.doneOf(all.completed, all.total)}</p><p className="stars"><Star size={20} fill="currentColor"/>{t.starCount(stars)}</p></div>
      </section>
    </div>
    <div className="section-heading"><h2>{t.yourUnits}</h2><Link to={mapLink(classId)}>{t.seeAll}<ArrowRight size={16}/></Link></div>
    <div className="unit-grid">{map.modules.map(module => {
      const lessons = map.lessons.filter(lesson => lesson.moduleId === module.id);
      const count = countLessons(lessons); const unitStars = lessons.filter(lesson => lesson.state === 'mastered').length;
      const allLocked = count.locked === count.total; const complete = count.total > 0 && count.completed === count.total;
      return <Link key={module.id} className="unit-card" data-cue="select" data-state={allLocked ? 'locked' : complete ? 'done' : 'open'} to={mapLink(classId, module.id)}>
        <h3>{module.title[auth.locale] || module.title.en}</h3>
        {allLocked ? <p className="unit-status"><Lock size={16}/>{t.unitLocked}</p> : <>
          <div className="unit-bar" role="img" aria-label={t.doneOf(count.completed, count.total)}><span style={{ width: `${(count.completed / count.total) * 100}%` }}/></div>
          <p className="unit-status">{complete ? <><CheckCircle2 size={16}/>{t.unitDone}</> : t.doneOf(count.completed, count.total)}</p>
          <p className="unit-chips">{unitStars > 0 && <span><Star size={14} fill="currentColor"/>{unitStars}</span>}{count.learning > 0 && <span>{count.learning} {t.learningShort}</span>}{count.locked > 0 && <span><Lock size={14}/>{count.locked} {t.lockedShort}</span>}</p>
        </>}
      </Link>;
    })}</div>
    <div className="home-lower"><PathCard map={map} classId={classId}/><DiscoveriesCard map={map} highlights={highlights} classId={classId}/></div>
  </>;
}

export function StudentHome({ courseList = false }: { courseList?: boolean }) {
  const auth = useAuth(); const t = useStudentCopy(); const data = useCourseMap(); const highlights = useHighlights();
  const [params] = useSearchParams();
  const scope = data.data ? lobbyScope(data.data, params.get('class') ?? '') : undefined;
  const map = scope?.map, classId = scope?.classId ?? '';
  const next = map ? nextLesson(map.lessons) : undefined;
  const course = map?.courses.find(item => item.id === next?.courseId);
  if (courseList) return <div className="student-home"><div className="section-heading"><h1>{t.myLessons}</h1></div><CourseMapView/></div>;
  return <div className="student-home">
    <DockHero friend={dockFriend(course?.slug, next?.moduleId)} avatar={auth.student?.avatar} t={t} lines={highlightLines(map, highlights.data, auth.locale, t)}>
      <h1><LearnerText text={t.hello(LEARNER_SLOT)} name={auth.profile?.display_name} max={Infinity}/></h1>
      <p>{auth.student?.world_name}</p>{highlights.data && <LevelBar xp={highlights.data.xp}/>}
      <div className="student-actions"><Link to={mapLink(classId)}><BookOpen size={18}/>{t.letsLearn}</Link><Link to="/learn/world"><Globe2 size={18}/>{t.myWorld}</Link></div>
    </DockHero>
    {data.isPending ? <DataState loading/> : data.isError ? <DataState error retry={() => void data.refetch()}/> : scope && <HomeSummary map={scope.map} classId={classId} highlights={highlights.data}/>}
  </div>;
}

// My World: the hero card, then the places the learner's XP opens (idea 2; WorldPlaces), from Home's XP total.
export function StudentWorld() {
  const auth = useAuth(); const t = useStudentCopy(); const highlights = useHighlights();
  return <div className="student-world">
    <section className="student-hero world-preview"><Avatar value={auth.student?.avatar} label={t.explorer} size={145}/><div><h1>{t.worldTitle}</h1><p className="world-name">{auth.student?.world_name}</p><p>{t.worldBody}</p><div className="student-actions"><Link to="/learn/courses"><BookOpen size={18}/>{t.backToLessons}</Link></div></div></section>
    {highlights.isPending ? <DataState loading/> : highlights.isError ? <DataState error retry={() => void highlights.refetch()}/> : <WorldPlaces xp={highlights.data.xp} t={t} locale={auth.locale}/>}
  </div>;
}

export function StudentMe() {
  const t = useStudentCopy();
  // Wide screens: explorer editor and colours side by side, so the page uses its width.
  return <div className="me-page"><header className="lesson-header"><h1><Palette size={24}/> {t.makeItYours}</h1></header><Onboarding editing/><ThemePreferences/><DevicePreferences/></div>;
}
