import { countLessons, nextLesson, type MapLesson, type MapModule } from '../courseMapModel';
import { moduleScene, type LearningScene } from './learningScenes';
import type { ModelName } from '../../auth/journey/models';
import { getCompanionProgress, type Companion } from './companionProgress';

export type ChartUnit = { id: string; total: number; done: number; state: 'locked' | 'open' | 'done'; current: boolean; scene?: LearningScene;
  /** The islands drawn together as this stop (islandLooks.ts), a colour wash over them, and the stop's flag (cel look). */
  cluster?: readonly ModelName[]; tint?: string; flag?: string; earned?: readonly Companion[] };
/** Where each island of a cluster sits around the stop, and its scale (a cluster stays about one island's footprint and a half). */
export function clusterSpot(count: number, index: number) {
  if (count <= 1) return { x: 0, z: 0, scale: 1 };
  const turn = -Math.PI / 2 + index * Math.PI * 2 / count;
  return { x: Math.cos(turn) * 2, z: Math.sin(turn) * 1.6 + .4, scale: count > 2 ? .56 : .66 };
}
/** Stable geography, in reading order. Selecting an island never rearranges its neighbours. */
export function atlasPositions(count: number, columns = 3, aspect?: number) {
  const cols = Math.max(1, Math.min(columns, count));
  const rows = Math.ceil(count / cols);
  // Fill the bounded overview horizontally as well as vertically, leaving room for native module labels.
  const spacing = aspect ? Math.max(7, ((rows - 1) * 14 * .8 + 8) * aspect / cols) : 7;
  return Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / cols), column = index % cols;
    return { x: (column - (cols - 1) / 2) * spacing + (row % 2 ? .8 : -.8), z: (row - (rows - 1) / 2) * 14 };
  });
}

/** Keep all islands on the map; only close scenery needs full mesh detail. */
export function detailedIslands(units: ChartUnit[], selected: string, low = false) {
  const at = Math.max(0, units.findIndex(unit => unit.id === selected));
  return new Set(units.map((unit, index) => ({ id: unit.id, distance: Math.abs(index - at) }))
    .sort((a, b) => a.distance - b.distance).slice(0, low ? 1 : 6).map(unit => unit.id));
}
export function chartUnits(modules: MapModule[], lessons: MapLesson[]): ChartUnit[] {
  const current = nextLesson(lessons)?.moduleId;
  return modules.map(unit => {
    const count = countLessons(lessons.filter(lesson => lesson.moduleId === unit.id));
    const progress = getCompanionProgress({ moduleId: unit.id, lessons });
    return { id: unit.id, earned: progress.form === 'evolved' ? progress.companions : [], total: count.total, done: count.completed, current: unit.id === current, scene: moduleScene(lessons.filter(lesson => lesson.moduleId === unit.id).map(lesson => lesson.slug)),
      state: count.total && count.completed === count.total ? 'done' : count.total && count.locked === count.total ? 'locked' : 'open' };
  });
}
export const pathPoint = (index: number) => ({ x: Math.sin(index * Math.PI / 2) * 1.25, z: index * .7 });
export function chartPath(lessons: MapLesson[], unit: string) {
  const source = lessons.filter(lesson => lesson.moduleId === unit), current = nextLesson(lessons)?.id;
  const at = Math.max(0, source.findIndex(lesson => lesson.id === current));
  const start = Math.max(0, Math.min(at - 3, source.length - 8));
  return source.slice(start, start + 8).map(lesson => ({ id: lesson.id, locked: lesson.state === 'locked', done: lesson.state === 'completed' || lesson.state === 'mastered', current: lesson.id === current }));
}
export type ChartView = { units: ChartUnit[]; selected: string; path: ReturnType<typeof chartPath>; changed?: { key: number; opened: string[]; completed: string[] } };
export const CHANGE_MS = 900;
export type MapChange = { completed: string[]; opened: string[] };
const emptyChange = (): MapChange => ({ completed: [], opened: [] });
/** Session-only IDs and two flags, no answers, marks, mastery, XP or persistence. One learner, up to eight class scopes. */
export class ChartChanges {
  private learner = '';
  private scopes = new Map<string, Map<string, { done: boolean; open: boolean }>>();
  observe(learner: string, scope: string, lessons: MapLesson[]): MapChange {
    if (learner !== this.learner) { this.scopes.clear(); this.learner = learner; }
    if (!learner) { this.scopes.clear(); return emptyChange(); }
    const previous = this.scopes.get(scope), next = new Map<string, { done: boolean; open: boolean }>();
    const changes = emptyChange();
    for (const lesson of lessons) {
      const flags = { done: lesson.state === 'completed' || lesson.state === 'mastered', open: lesson.state !== 'locked' };
      next.set(lesson.id, flags);
      const old = previous?.get(lesson.id);
      if (old && !old.done && flags.done) changes.completed.push(lesson.id);
      if (old && !old.open && flags.open) changes.opened.push(lesson.id);
    }
    this.scopes.delete(scope); this.scopes.set(scope, next);
    if (this.scopes.size > 8) this.scopes.delete(this.scopes.keys().next().value!);
    return changes;
  }
}
