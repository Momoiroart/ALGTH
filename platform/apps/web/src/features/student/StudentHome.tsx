import { useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, BookOpen, CheckCircle2, Globe2, Lock, Palette, Sparkles, Star } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider';
import { ThemePreferences } from '../shell/ThemePreferences';
import { Avatar } from './Avatar';
import { Onboarding } from './Onboarding';
import { countLessons, nextLesson, useCourseMap, type LessonState, type MapLesson } from './courseMap';
import { useStudentCopy } from './copy';
import './student.css';

export function DataState({ loading = false, error = false, retry, empty }: { loading?: boolean; error?: boolean; retry?: () => void; empty?: string }) {
  const t = useStudentCopy();
  return <div className="data-state" role={error ? 'alert' : 'status'}><p>{loading ? t.loading : error ? t.loadError : empty}</p>{error && retry && <button onClick={retry}>{t.tryAgain}</button>}</div>;
}

function LessonTile({ lesson, index }: { lesson: MapLesson; index: number }) {
  const auth = useAuth(); const t = useStudentCopy();
  const label: Record<LessonState, string> = { mastered: t.stateMastered, completed: t.stateCompleted, current: t.stateCurrent, ready: t.stateReady, locked: t.stateLocked };
  const icon = lesson.state === 'locked' ? <Lock size={16}/> : lesson.state === 'mastered' ? <Star size={16}/> : lesson.state === 'completed' ? <CheckCircle2 size={16}/> : <ArrowRight size={16}/>;
  const body = <><span className="lesson-number">{String(index + 1).padStart(2, '0')}</span><h3>{lesson.title[auth.locale] || lesson.slug}</h3><span className="lesson-state">{icon}{label[lesson.state]}</span>{lesson.state === 'locked' && <small>{t.lockedHint}</small>}</>;
  return lesson.state === 'locked'
    ? <div className="lesson-tile" data-state="locked" aria-disabled="true">{body}</div>
    : <Link className="lesson-tile" data-state={lesson.state} to={`/learn/lesson/${lesson.id}`}>{body}</Link>;
}

function CourseMapView() {
  const auth = useAuth(); const t = useStudentCopy(); const data = useCourseMap();
  const [classId, setClassId] = useState(''); const [moduleId, setModuleId] = useState('');
  if (data.isPending) return <DataState loading/>;
  if (data.isError) return <DataState error retry={() => void data.refetch()}/>;
  const map = data.data;
  const courseIds = classId ? map.classes.find(item => item.id === classId)?.courseIds ?? [] : map.courses.map(course => course.id);
  const modules = map.modules.filter(module => courseIds.includes(module.courseId));
  const activeModule = modules.some(module => module.id === moduleId) ? moduleId : '';
  const source = classId ? map.byClass.get(classId) ?? [] : map.lessons;
  const lessons = source.filter(lesson => courseIds.includes(lesson.courseId) && (!activeModule || lesson.moduleId === activeModule));
  const counts = countLessons(lessons);
  return <>
    <div className="course-map-filters">
      <label>{t.className}<select value={classId} onChange={event => setClassId(event.target.value)}><option value="">{t.allClasses}</option>{map.classes.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <label>{t.unit}<select value={activeModule} onChange={event => setModuleId(event.target.value)}><option value="">{t.allUnits}</option>{modules.map(module => <option key={module.id} value={module.id}>{module.title[auth.locale] || module.title.en}</option>)}</select></label>
    </div>
    <dl className="course-map-counts">
      <div><dt>{t.countTotal}</dt><dd>{counts.total}</dd></div><div><dt>{t.countLearning}</dt><dd>{counts.learning}</dd></div>
      <div><dt>{t.countCompleted}</dt><dd>{counts.completed}</dd></div><div><dt>{t.countLocked}</dt><dd>{counts.locked}</dd></div>
    </dl>
    {!lessons.length ? <DataState empty={t.noLessons}/> : <div className="lesson-grid">{lessons.map((lesson, index) => <LessonTile key={lesson.id} lesson={lesson} index={index}/>)}</div>}
  </>;
}

export function StudentHome({ courseList = false }: { courseList?: boolean }) {
  const auth = useAuth(); const t = useStudentCopy(); const data = useCourseMap();
  const next = data.data && nextLesson(data.data.lessons);
  return <div className="student-home">{!courseList && <section className="student-hero"><Avatar value={auth.student?.avatar} label={t.explorer} size={145}/><div><span className="eyebrow"><Sparkles size={16}/>{t.nextDiscovery}</span><h1>{t.hello(auth.profile?.display_name ?? '')}</h1><p>{auth.student?.world_name}</p><div className="student-actions">{next ? <Link className="primary-action" to={`/learn/lesson/${next.id}`}><ArrowRight size={18}/>{t.keepBuilding}</Link> : data.data?.lessons.length ? <span className="all-done"><Star size={18}/>{t.allDone}</span> : null}<Link to="/learn/courses"><BookOpen size={18}/>{t.letsLearn}</Link><Link to="/learn/world"><Globe2 size={18}/>{t.myWorld}</Link></div></div></section>}<div className="section-heading"><h2>{t.myLessons}</h2></div>
    <CourseMapView/>
  </div>;
}

export function StudentWorld() {
  const auth = useAuth(); const t = useStudentCopy();
  return <section className="student-hero world-preview"><Avatar value={auth.student?.avatar} label={t.explorer} size={145}/><div><h1>{t.worldTitle}</h1><p className="world-name">{auth.student?.world_name}</p><p>{t.worldBody}</p><div className="student-actions"><Link to="/learn/courses"><BookOpen size={18}/>{t.backToLessons}</Link></div></div></section>;
}

export function StudentMe() {
  const t = useStudentCopy();
  return <div><header className="lesson-header"><h1><Palette size={24}/> {t.makeItYours}</h1></header><ThemePreferences/><Onboarding editing/></div>;
}
