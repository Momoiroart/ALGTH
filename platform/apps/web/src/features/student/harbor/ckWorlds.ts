// Owner #11127 (concept A "The Overlook"): the eight Coding Knight worlds the Lobby banner's trail runs through, in the
// CK8 order, and which one Kit points to on Talk. Kept free of three.js so the card can name the world without loading
// the scene.
import type { MapLesson, MapModule } from '../courseMapModel';

export const CK_WORLDS = ['camp', 'meadow', 'cave', 'bridge', 'volcano', 'frost', 'castle', 'tower'] as const;
export type CkWorld = typeof CK_WORLDS[number];

/**
 * The world Kit points to on Talk: the one after the world the learner is in now (the module of their next lesson, in
 * the course's module order, world 1 = the camp). Nothing open or no module found: the first world ahead of the camp.
 * Everything done: the Dragon Tower.
 */
export function ckNextWorld(next: Pick<MapLesson, 'moduleId'> | undefined, modules: readonly MapModule[], courseId: string, allDone = false): number {
  if (allDone) return CK_WORLDS.length - 1;
  const order = modules.filter(unit => unit.courseId === courseId).sort((a, b) => a.sortOrder - b.sortOrder);
  const now = next ? Math.max(0, order.findIndex(unit => unit.id === next.moduleId)) : 0;
  return Math.min(CK_WORLDS.length - 1, now + 1);
}
