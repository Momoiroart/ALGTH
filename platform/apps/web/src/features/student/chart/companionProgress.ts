import { lessonSlugs } from '@algorithmics/posn/catalog';
import type { MapLesson } from '../courseMapModel';
import { learningGuide, learningScene, moduleScene, type LearningScene } from './learningScenes';

export type Companion = 'wun' | 'tumtum' | 'tao' | 'mok';
export type CompanionProgress = {
  scene: LearningScene;
  guide: ReturnType<typeof learningGuide>;
  companions: readonly Companion[];
  form: 'base' | 'evolved';
  completed: number;
  total: number;
  eligible: boolean;
};

// Canonical topic IDs from the shipped POSN curriculum. Tests compare the whole registry with
// modules.ts and traceLessons; a hidden safe-map row must not shrink the completion denominator.
const moduleScenes: Readonly<Record<string, LearningScene>> = {
  'e1310000-0000-4000-8000-000000000004': 'meadow',
  'e1310000-0000-4000-8000-000000000005': 'garden',
  'e1310000-0000-4000-8000-000000000006': 'train',
};
const curricula = new Map(Object.entries(moduleScenes).map(([id, scene]) =>
  [id, { scene, slugs: [...lessonSlugs].filter(slug => learningScene(slug) === scene) }]));

/** Display-only form, derived afresh from authoritative lesson states. This never awards XP,
 * writes progress, changes access, or treats running a demo as completing a lesson.
 */
export function getCompanionProgress({ moduleId, lessons }: {
  moduleId: string;
  lessons: readonly Pick<MapLesson, 'moduleId' | 'slug' | 'state'>[];
}): CompanionProgress {
  const rows = lessons.filter(lesson => lesson.moduleId === moduleId);
  const curriculum = curricula.get(moduleId);
  if (!curriculum) return {
    scene: moduleScene(rows.map(lesson => lesson.slug)), guide: undefined, companions: [],
    form: 'base', completed: 0, total: 0, eligible: false,
  };
  const { scene, slugs } = curriculum;
  const completed = slugs.filter(slug => {
    const records = rows.filter(row => row.slug === slug);
    return records.length > 0 && records.every(row => row.state === 'completed' || row.state === 'mastered');
  }).length;
  // Unknown extra content is a changed curriculum, not proof that its tasks are finished.
  const complete = slugs.length > 0 && completed === slugs.length && rows.every(row => slugs.includes(row.slug));
  const guide = learningGuide(scene);
  return {
    scene, guide, companions: scene === 'garden' ? ['tumtum', 'mok'] : guide ? [guide] : [],
    form: complete ? 'evolved' : 'base', completed, total: slugs.length, eligible: !!guide,
  };
}
