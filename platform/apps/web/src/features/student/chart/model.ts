import { countLessons, nextLesson, type MapLesson, type MapModule } from '../courseMapModel';

export type ChartUnit = { id: string; total: number; done: number; state: 'locked' | 'open' | 'done'; current: boolean };
export function chartUnits(modules: MapModule[], lessons: MapLesson[]): ChartUnit[] {
  const current = nextLesson(lessons)?.moduleId;
  return modules.map(unit => {
    const count = countLessons(lessons.filter(lesson => lesson.moduleId === unit.id));
    return { id: unit.id, total: count.total, done: count.completed, current: unit.id === current,
      state: count.total && count.completed === count.total ? 'done' : count.total && count.locked === count.total ? 'locked' : 'open' };
  });
}
/** Bound the decoration, never the real unit list. Low keeps one island; Medium/High three. */
export function chartWindow(units: ChartUnit[], selected: string, low = false) {
  const at = Math.max(0, units.findIndex(unit => unit.id === selected || (!selected && unit.current)));
  const start = low ? at : Math.max(0, Math.min(at - 1, units.length - 3));
  return units.slice(start, start + (low ? 1 : 3)).map(unit => ({ ...unit, index: units.indexOf(unit) }));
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
