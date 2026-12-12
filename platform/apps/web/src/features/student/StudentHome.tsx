import { useEffect, useRef } from 'react';
import { HKICO_PAPERS_COURSE } from '@algorithmics/posn/catalog';
import { Link as MapLink, useSearchParams } from 'react-router';
import { LearnerLink as Link } from './LearnerLink';
import { LessonPath } from './chart/IslandChart';
import { ModuleSea } from './chart/ModuleSea';
import { CourseDestinations } from './chart/CourseDestinations';
import { dockFriend, lobbyScope, playerKind } from './dock/model';
import { BookOpen, ChevronLeft, Lock, Palette } from 'lucide-react';
import { RevisedFriendArt as FriendArt } from '../auth/journey/RevisedFriendArt';
import { useAuth } from '../auth/AuthProvider';
import { ThemePreferences } from '../shell/ThemePreferences';
import { DevicePreferences, DeviceSettings, NewLookCard } from '../shell/DevicePreferences';
import { useDevicePrefs } from '../../lib/devicePrefs';
import { Avatar } from './Avatar';
import { Onboarding } from './Onboarding';
import { PracticePapers } from './PracticePapers';
import { TrapDeck } from './TrapDeck';
import { trapDeck } from './trapDeckModel';
import { WorldPlaces } from './WorldPlaces';
import { countLessons, learnsElsewhere, mapLink, nextLesson, useCourseMap, withClass } from './courseMap';
import { courseSelection, withQuestClass } from './courseMapModel';
import { LearnsElsewhere } from './LearnsElsewhere';
import { useStudentCopy } from './copy';
import { useHighlights } from './highlights';
import { useNewRewards } from './rewardMotion';
import { StudentLobby } from './StudentLobby';
import { knightWorldTitle } from './assets/assetRegistry';
import { isDesertCourse } from './chart/desertPlaces';
import { HkicoExpedition } from './expedition/HkicoExpedition';
import { LessonAtlas } from './atlas/LessonAtlas';
import { ExpandedAtlas } from './atlas/ExpandedAtlas';
import { expansionFor, marsStops, paperStops } from './atlas/expansion';
import { atlasFor } from './atlas/atlasWorlds';
import { ScholarBanner } from './quest/ScholarBanner';
import { QuestPicker } from './quest/QuestPicker';
import { webglAvailable } from './harbor/useHarborScene';
import { isCalm } from '@algorithmics/course-sdk';
import './student.css';
import './meMotion.css';

export function DataState({ loading = false, error = false, retry, empty }: { loading?: boolean; error?: boolean; retry?: () => void; empty?: string }) {
  const t = useStudentCopy();
  return <div className="data-state friendly-data-state" data-loading={loading || undefined} role={error ? 'alert' : 'status'}>
    <div className="state-friend" aria-hidden="true"><FriendArt friend="wun"/></div>
    <div><p>{loading ? t.loading : error ? t.loadError : empty}</p>{error && retry && <button onClick={retry}>{t.tryAgain}</button>}</div>
    {loading && <div className="learner-skeleton" aria-hidden="true"><span/><span/><span/></div>}
  </div>;
}

// My lessons: choose a course, then its module islands and real lesson controls.
// The unit lives in the URL (?unit=), so home unit cards and the back button land on the same view. So does the class
// picked here (?class=, only with more than one class): a lesson opened from it offers its next step in that class.
function CourseMapView() {
  const auth = useAuth(); const t = useStudentCopy(); const data = useCourseMap(); const prefs = useDevicePrefs();
  const [params, setParams] = useSearchParams();
  const heading = useRef<HTMLHeadingElement>(null);
  const requestedUnit = params.get('unit');
  useEffect(() => {
    if (!requestedUnit || data.isPending) return;
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, [requestedUnit, data.isPending]);
  // Owner #11777 / QA 10 Dec: an old link with only ?unit= (no course) inferred its course and drew the Quest Picker
  // under the old learner sidebar. Name the course in the URL instead, so every Quest entry gets the Harbor masthead
  // (PlatformApp keys it on ?course=). Replace, so Back does not return to the old URL. HKICO and &view=3d keep theirs.
  const legacyCourse = data.data && requestedUnit && !params.has('course') && params.get('view') !== '3d'
    ? courseSelection(data.data, params).course : undefined;
  const legacyQuestCourse = legacyCourse && !isDesertCourse(legacyCourse.slug) ? legacyCourse.id : '';
  useEffect(() => {
    if (!legacyQuestCourse) return;
    setParams(current => {
      if (current.has('course')) return current;
      const next = new URLSearchParams({ course: legacyQuestCourse });
      current.forEach((value, key) => next.append(key, value));
      return next;
    }, { replace: true });
  }, [legacyQuestCourse, setParams]);
  const pageHeading = <div className="section-heading"><h1>{t.myLessons}</h1></div>;
  if (data.isPending) return <>{pageHeading}<DataState loading/></>;
  if (data.isError) return <>{pageHeading}<DataState error retry={() => void data.refetch()}/></>;
  const map = data.data;
  // Every class learns on learn.algonova.id: say where the lessons are, not an empty map of zero counts.
  if (learnsElsewhere(map)) return <>{pageHeading}<LearnsElsewhere t={t}/></>;
  const { classId, courses, course, modules, activeModule, source } = courseSelection(map, params);
  const pickClass = (id: string) => setParams(current => withClass(current, id), { replace: true });
  const hasPractice = course?.slug === 'posn';
  const hasReview = trapDeck(source).total > 0;
  const lessons = source.filter(lesson => lesson.moduleId === activeModule);
  const counts = countLessons(lessons);
  const unitTitle = (id: string) => { const module = map.modules.find(item => item.id === id); return module ? knightWorldTitle(id, source.filter(lesson => lesson.moduleId === id).map(lesson => lesson.slug), t) ?? (module.title[auth.locale] || module.title.en) : ''; };
  const current = nextLesson(source);
  const friend = dockFriend(course?.slug, activeModule || current?.moduleId);
  // P2 + P10 (Owner 13 Nov GO): an HKICO course is one page, Pong's expedition; ?unit= opens that stop in place.
  const desert = !!course && isDesertCourse(course.slug);
  // S1 Quest List Picker (Owner #8674/#8735): inside a course the picker is the page and carries its own h1; the 3D
  // module chart stays behind &view=3d, and an HKICO course keeps Pong's expedition.
  const quest = !!course && !desert && params.get('view') !== '3d';
  const pickQuestClass = (id: string) => setParams(current => withQuestClass(map, current, id));
  const unitView = !!activeModule && !desert && !quest;
  const classPicker = map.classes.length > 1 && <aside className="course-map-side">
    <label className="course-map-class">{t.className}<select value={classId} onChange={event => pickClass(event.target.value)}><option value="">{t.allClasses}</option>{map.classes.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
  </aside>;
  // The POSN practice scorecard and the trap deck follow the course, whichever view shows it.
  const practice = (hasPractice || hasReview) && <details className="course-map-practice">
    <summary>{hasPractice ? `${t.practiceTitle} · ${t.trapDeckTitle}` : t.trapDeckTitle}</summary>
    {hasPractice && <PracticePapers lessons={source} t={t} locale={auth.locale}/>}
    {/* Every supported course collects its passed lessons across all units; the catalog decides support, not a course ID. */}
    <TrapDeck lessons={source} t={t} locale={auth.locale} classId={classId} learner={auth.profile?.display_name}/>
  </details>;
  const expansion = course && expansionFor(course, activeModule);
  if (expansion && course && params.get('view') === 'atlas') {
    // Official papers are organization-scoped across three modules. Mars follows the selected class.
    const stops = expansion === 'hkico' ? paperStops(map.lessons) : marsStops(lessons);
    return <ExpandedAtlas world={expansion} stops={stops} classId={classId} locale={auth.locale} t={t}
      calm={prefs.lite || prefs.reducedMotion || isCalm()} kind={playerKind(map, course.id)}/>;
  }
  const atlas = course && params.get('view') === 'atlas' && activeModule && atlasFor(course.slug, lessons);
  if (course && atlas) return <LessonAtlas world={atlas} lessons={lessons} classId={classId}
    locale={auth.locale} t={t} kind={playerKind(map, course.id)} calm={prefs.lite || prefs.reducedMotion || isCalm()}/>;
  if (course && quest) return <div className="course-map island-course-map" data-view="quest">
    <div className="course-map-main">
      <QuestPicker key={JSON.stringify([classId, course.id])} map={map} course={course} modules={modules} lessons={source} classId={classId} locale={auth.locale} t={t}
        unit={activeModule || ''} calm={prefs.lite || prefs.reducedMotion || isCalm()} still={prefs.reducedMotion || isCalm()}
        scene={prefs.lite ? false : webglAvailable} kind={playerKind(map, course.id)} scopedCourses={courses} onClass={pickQuestClass}/>
      {practice}
    </div>
  </div>;
  return <>{pageHeading}<div className="course-map island-course-map">
    {/* Only with a class to pick: an empty side would add a blank grid row above the map. */}
    {classPicker}
    <div className="course-map-main">
      {!course ? (!courses.length ? <DataState empty={t.noLessons}/> :
        <CourseDestinations courses={courses} modules={map.modules} lessons={classId ? map.byClass.get(classId) ?? [] : map.lessons} classId={classId} locale={auth.locale} t={t} kind={courseId => playerKind(map, courseId)} classes={map.classes}/>) : <>
      {/* One back control, one level up (Owner Image #3, 23 Oct): from a unit to the island map, from the map to the courses. */}
      <nav className="course-selection-bar" aria-label={t.courseName}>
        <MapLink className="course-back" to={unitView ? mapLink(classId, '', course.id) : mapLink(classId)}>
          <span className="course-back-icon" aria-hidden="true"><ChevronLeft size={20}/></span>{unitView ? t.backToIslands : t.backToCourses}
        </MapLink>
        <span className="course-selected-title">{course.title[auth.locale] || course.title.en}</span>
      </nav>
      {expansion === 'hkico' && <ScholarBanner to={mapLink(classId, '', course.id) + '&view=atlas'}
        locale={auth.locale} t={t} calm={prefs.lite || prefs.reducedMotion || isCalm()}/>}
      {course.slug === HKICO_PAPERS_COURSE && <MapLink className="road-entry" to={`/learn/hkico-road${classId ? `?${new URLSearchParams({ class: classId })}` : ''}`}>
        {auth.locale === 'en' ? "Open the Scholar's Road" : 'เปิดเส้นทางสอบหลวง'}
      </MapLink>}
      {desert && <HkicoExpedition key={course.id} modules={modules} lessons={source} classId={classId} courseId={course.id} courseSlug={course.slug} unit={activeModule || ''} kind={courseId => playerKind(map, courseId)} learner={auth.session?.user.id ?? ''} locale={auth.locale} friend={friend} t={t}/>}
      {!desert && !activeModule && <ModuleSea key={course.id} modules={modules} lessons={source} classId={classId} courseId={course.id} learner={auth.session?.user.id ?? ''} locale={auth.locale} friend={friend} t={t} kind={courseId => playerKind(map, courseId)}/>}
      {unitView && <section className="course-map-unit" aria-labelledby="unit-heading">
        <h2 ref={heading} tabIndex={-1} id="unit-heading">{unitTitle(activeModule)}</h2>
        <dl className="course-map-counts">
          <div><dt>{t.countTotal}</dt><dd>{counts.total}</dd></div><div><dt>{t.countLearning}</dt><dd>{counts.learning}</dd></div>
          <div><dt>{t.countCompleted}</dt><dd>{counts.completed}</dd></div><div><dt>{t.countLocked}</dt><dd>{counts.locked}</dd></div>
        </dl>
        {counts.locked > 0 && <p className="locked-note"><Lock size={16}/>{t.lockedNote}</p>}
        {!lessons.length ? <DataState empty={t.noLessons}/> : <LessonPath lessons={lessons} classId={classId} locale={auth.locale} friend={friend} t={t} currentId={current?.id} kind={courseId => playerKind(map, courseId)}/>}
      </section>}
      {!modules.length && <DataState empty={t.noLessons}/>}
      {/* The POSN practice scorecard (idea 5): every paper's questions in the class picked, whatever the unit, so it sits
          after the unit's region, not in it (Relief's P3). */}
      {practice}
      </>}
    </div>
  </div></>;
}

export function StudentHome({ courseList = false }: { courseList?: boolean }) {
  const auth = useAuth(); const t = useStudentCopy(); const data = useCourseMap(); const highlights = useHighlights();
  const rewards = useNewRewards(courseList ? '' : auth.session?.user.id ?? '', !courseList && highlights.isSuccess ? highlights.data : undefined);
  const [params] = useSearchParams();
  const scope = data.data ? lobbyScope(data.data, params.get('class') ?? '') : undefined;
  const classId = scope?.classId ?? '';
  // CourseMapView owns the page heading: "My lessons", or the quest picker's own h1 inside a course.
  if (courseList) return <div className="student-home"><CourseMapView/></div>;
  return <div className="student-home">
    <p className="learner-reward-status" role="status">{(rewards.fresh.badges.length > 0 || rewards.fresh.places.length > 0) && t.newDiscoveries(rewards.fresh.badges.length, rewards.fresh.places.length)}</p>
    {data.isPending ? <DataState loading/> : data.isError ? <DataState error retry={() => void data.refetch()}/> : scope && <StudentLobby map={scope.map} classId={classId} highlights={highlights.data} t={t} newRewards={rewards.fresh.badges.length + rewards.fresh.places.length}/>}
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
  const t = useStudentCopy(); const { look } = useDevicePrefs();
  // Wide screens: explorer editor and colours side by side, so the page uses its width. The new-look switch sits on top (v2 brief section 10).
  return <div className="me-page"><header className="lesson-header"><h1><Palette size={24}/> {t.makeItYours}</h1></header><NewLookCard/><Onboarding editing/><ThemePreferences/>{look ? <DeviceSettings/> : <DevicePreferences/>}</div>;
}
