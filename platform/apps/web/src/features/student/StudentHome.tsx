import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { ArrowRight, BookOpen, Globe2, Palette, Sparkles } from 'lucide-react';
import { getSupabaseClient } from '../../lib/backend-client';
import { useAuth } from '../auth/AuthProvider';
import { ThemePreferences } from '../shell/ThemePreferences';
import { Avatar } from './Avatar';
import { Onboarding } from './Onboarding';
import { useStudentCopy } from './copy';
import './student.css';

export function DataState({ loading = false, error = false, retry, empty }: { loading?: boolean; error?: boolean; retry?: () => void; empty?: string }) {
  const t = useStudentCopy();
  return <div className="data-state" role={error ? 'alert' : 'status'}><p>{loading ? t.loading : error ? t.loadError : empty}</p>{error && retry && <button onClick={retry}>{t.tryAgain}</button>}</div>;
}
export function useStudentLessons() {
  const auth = useAuth();
  return useQuery({ queryKey: ['student-lessons', auth.session?.user.id], enabled: !!auth.profile,
    queryFn: async () => {
      const client = await getSupabaseClient();
      const [courses, lessons, classes] = await Promise.all([
        client.from('courses').select('id,slug,title,description').eq('published', true),
        client.from('lessons').select('id,course_id,slug,title,sort_order').order('sort_order'),
        client.from('classes').select('id,name').eq('status', 'active'),
      ]);
      if (courses.error || lessons.error || classes.error) throw new Error('load');
      return { courses: courses.data, lessons: lessons.data, classes: classes.data };
    },
  });
}
export function StudentHome({ courseList = false }: { courseList?: boolean }) {
  const auth = useAuth(); const t = useStudentCopy(); const data = useStudentLessons();
  return <div className="student-home">{!courseList && <section className="student-hero"><Avatar value={auth.student?.avatar} label={t.explorer} size={145}/><div><span className="eyebrow"><Sparkles size={16}/>{t.nextDiscovery}</span><h1>{t.hello(auth.profile?.display_name ?? '')}</h1><p>{auth.student?.world_name}</p><div className="student-actions"><Link to="/learn/courses"><BookOpen size={18}/>{t.letsLearn}</Link><Link to="/learn/world"><Globe2 size={18}/>{t.myWorld}</Link></div></div></section>}<div className="section-heading"><h2>{t.myLessons}</h2><span>{data.data?.classes.map(item => item.name).join(' · ')}</span></div>
    {data.isPending ? <DataState loading/> : data.isError ? <DataState error retry={() => void data.refetch()}/> : !data.data.lessons.length ? <DataState empty={t.noLessons}/> : <div className="lesson-grid">{data.data.lessons.map((lesson, index) => { const course = data.data.courses.find(item => item.id === lesson.course_id); return <Link key={lesson.id} className="lesson-tile" to={`/learn/lesson/${lesson.id}`}><span className="lesson-number">{String(index + 1).padStart(2,'0')}</span><small>{course?.title[auth.locale] || course?.slug}</small><h3>{lesson.title[auth.locale] || lesson.slug}</h3><span>{t.explore} <ArrowRight size={16}/></span></Link>; })}</div>}
  </div>;
}
export function StudentMe() {
  const t = useStudentCopy();
  return <div><header className="lesson-header"><h1><Palette size={24}/> {t.makeItYours}</h1></header><ThemePreferences/><Onboarding editing/></div>;
}
