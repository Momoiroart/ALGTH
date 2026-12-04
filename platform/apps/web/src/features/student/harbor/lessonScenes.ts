// HARBOR-10328 (Owner #10328, plan #10321 §6 CK-02..CK-05): which layered banner scene a lesson gets in the Lobby.
// Keyed by course + lesson + content version from the real course map: only an exact match gets a scene, so a recut or
// unknown lesson keeps the course's existing cover with its real title (no guessed scene). Coding Knight first;
// Mars (M1L1/M1L2) and HKICO real exam sets join in order once their lessons exist on the base.
import type { MapLesson } from '../courseMapModel';

/** Coding Knight course (migration 20261121095000_coding_knight_l1.sql). */
export const CK_COURSE_ID = 'd1000000-0000-4000-8000-000000000009';
/** The pilot: ck-l1 "Light the camp" (same migration; version = players/knight/tasks.ts KNIGHT_VERSION). */
export const CK_LANTERN_LESSON = { lessonId: 'f1900000-0000-4000-8000-000000000101', contentVersion: 'ck-l1-2026-11-v2' } as const;

export type SceneLayer = 'far' | 'mid' | 'kit' | 'fore' | 'light';
export type LessonScene = {
  key: 'ck-lantern';
  /** Back to front; each layer moves at its own pace (plan #10253 parallax reference). */
  layers: readonly SceneLayer[];
  /** Lanterns the talk lights one after another, as the lesson does ("Four lanterns, one after another", ck-t11). */
  lanternSteps: number;
};

const SCENES: readonly { courseId: string; lessonId: string; contentVersion: string; scene: LessonScene }[] = [
  { courseId: CK_COURSE_ID, ...CK_LANTERN_LESSON, scene: { key: 'ck-lantern', layers: ['far', 'mid', 'kit', 'fore', 'light'], lanternSteps: 4 } },
];

/** The layered scene for exactly this lesson and version, or undefined (keep the course cover). */
export function lessonScene(lesson: Pick<MapLesson, 'id' | 'courseId' | 'contentVersion'> | undefined): LessonScene | undefined {
  if (!lesson?.contentVersion) return undefined;
  return SCENES.find(entry => entry.courseId === lesson.courseId && entry.lessonId === lesson.id && entry.contentVersion === lesson.contentVersion)?.scene;
}

/** Which of these lessons already have their own scene (plan: register real lessons after the pilot). */
export function lessonSceneCoverage(lessons: readonly Pick<MapLesson, 'id' | 'slug' | 'courseId' | 'contentVersion'>[]) {
  const covered: string[] = [], missing: string[] = [];
  for (const lesson of lessons) (lessonScene(lesson) ? covered : missing).push(lesson.slug);
  return { covered, missing };
}
