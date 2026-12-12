import { useNavigate, useSearchParams } from 'react-router';
import { HKICO_PAPERS_COURSE, HKICO_PAPERS_VERSION, restrictedPapers, SUPPLIED_SCRATCH_VERSION } from '@algorithmics/posn/catalog';
import { useAuth } from '../../auth/AuthProvider';
import { lessonLink, mapLink, restrictedClass, useCourseMap } from '../courseMap';
import type { CourseMap } from '../courseMapModel';
import { DataState } from '../StudentHome';
import { useStudentCopy } from '../copy';
import { ScholarsRoad } from './ScholarsRoad';
import { deriveRank } from './cultivation/rank';

export function roadEntries(map: Pick<CourseMap, 'lessons' | 'byClass'>, picked: string) {
  return restrictedPapers.flatMap(paper => {
    const open = (rows: CourseMap['lessons'] = []) => rows.find(row => row.id === paper.lessonId && row.slug === paper.slug && row.contentVersion === paper.contentVersion && row.state !== 'locked');
    const classId = paper.contentVersion === SUPPLIED_SCRATCH_VERSION ? restrictedClass(picked, paper.lessonId, map) ?? '' : '';
    const row = paper.contentVersion === HKICO_PAPERS_VERSION ? open(map.lessons)
      : classId ? open(map.byClass.get(classId)) : undefined;
    return row ? [{ paper, href: lessonLink(row.id, classId), done: row.state === 'completed' || row.state === 'mastered' }] : [];
  });
}

export default function ScholarsRoadPage() {
  const auth = useAuth();
  const t = useStudentCopy();
  const query = useCourseMap();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  if (query.isPending) return <DataState loading/>;
  if (query.isError) return <DataState error retry={() => void query.refetch()}/>;
  const picked = params.get('class') ?? '';
  const entries = roadEntries(query.data, picked);
  if (!entries.length) return <DataState empty={t.noLessons}/>;
  const course = query.data.courses.find(course => course.slug === HKICO_PAPERS_COURSE);
  return <ScholarsRoad key={auth.session?.user.id} locale={auth.locale} learnerId={auth.session?.user.id}
    rank={auth.session ? deriveRank(auth.session.user.id, query.data.lessons) : undefined}
    papers={entries.map(entry => entry.paper)} completed={entries.filter(entry => entry.done).map(entry => entry.paper.slug)}
    showStage onOpenPaper={slug => {
      const entry = entries.find(entry => entry.paper.slug === slug);
      if (entry) navigate(entry.href);
    }} onClose={() => navigate(mapLink(picked, '', course?.id))}/>;
}
