// P2 + P10 (Owner 13 Nov GO): the HKICO course page as Pong's expedition. One stop per module (its desert place), the
// lessons in order with their game, who is in it and whether it is an exam day, the one next action, and the badges the
// learner's finished lessons earn. Presentation only, from the course map the server sent: never access or grading.
import { expeditionLesson, type ExpeditionLesson } from '@algorithmics/posn/expedition';
import { nextLesson, type MapLesson, type MapModule } from '../courseMapModel';
import { desertPlace, type DesertPlace } from '../chart/desertPlaces';

export const isDone = (lesson: Pick<MapLesson, 'state'>) => lesson.state === 'completed' || lesson.state === 'mastered';
export const isExam = (lesson: Pick<MapLesson, 'slug'>) => /-final$/i.test(lesson.slug);

export type RouteLesson = MapLesson & { number: number; game?: ExpeditionLesson };
/** done: every lesson finished. now: Pong is here (the next lesson's stop). behind: passed, with lessons still not finished. */
export type StopState = 'done' | 'now' | 'behind' | 'ahead';
export interface ExpeditionStop {
  module: MapModule; number: number; place: DesertPlace; topic: string;
  lessons: RouteLesson[]; done: number; total: number; state: StopState;
  /** P9: the real HKICO paper questions in the stop's lessons. */
  paper: number;
}
export type MainAction = { kind: 'start' | 'continue' | 'review'; lesson: RouteLesson };
export type BadgeKind = 'first' | 'place' | 'exam' | 'allExams';
export interface ExpeditionBadge { key: string; kind: BadgeKind; place?: DesertPlace; earned: boolean; exams?: number }
export interface Expedition {
  stops: ExpeditionStop[]; lessons: RouteLesson[]; now: number;
  done: number; total: number; main?: MainAction; badges: ExpeditionBadge[];
}

/** "HKICO Python · Loops" says the course twice on this page: the topic is the part after the dot. */
export const moduleTopic = (title: string) => title.includes(' · ') ? title.slice(title.indexOf(' · ') + 3) : title;

export function expedition(modules: readonly MapModule[], lessons: readonly MapLesson[], locale: string): Expedition {
  const ordered = [...modules].sort((a, b) => a.sortOrder - b.sortOrder);
  const moduleIndex = new Map(ordered.map((module, index) => [module.id, index]));
  const route: RouteLesson[] = lessons
    .filter(lesson => moduleIndex.has(lesson.moduleId))
    .sort((a, b) => moduleIndex.get(a.moduleId)! - moduleIndex.get(b.moduleId)! || a.sortOrder - b.sortOrder)
    .map((lesson, index) => ({ ...lesson, number: index + 1, game: expeditionLesson(lesson.slug) }));
  const next = nextLesson(route) as RouteLesson | undefined;
  const filled = ordered.map(module => route.filter(lesson => lesson.moduleId === module.id)).map(stopLessons =>
    ({ stopLessons, done: stopLessons.filter(isDone).length }));
  const finished = (index: number) => filled[index]!.stopLessons.length > 0 && filled[index]!.done === filled[index]!.stopLessons.length;
  // Pong stands at the next lesson's stop; with nothing open, at the first stop not finished, or at the last one.
  let now = next ? moduleIndex.get(next.moduleId)! : ordered.findIndex((_, index) => !finished(index));
  if (now < 0) now = Math.max(0, ordered.length - 1);
  const stops: ExpeditionStop[] = ordered.map((module, index) => {
    const { stopLessons, done } = filled[index]!;
    const title = module.title[locale] || module.title.en || '';
    return {
      module, number: index + 1, place: desertPlace(stopLessons.map(lesson => lesson.slug)), topic: moduleTopic(title),
      lessons: stopLessons, done, total: stopLessons.length, paper: stopLessons.reduce((sum, lesson) => sum + (lesson.game?.paper ?? 0), 0),
      state: finished(index) ? 'done' : index === now ? 'now' : index < now ? 'behind' : 'ahead',
    };
  });
  const finishedLessons = route.filter(isDone);
  const main: MainAction | undefined = next ? { kind: next.state === 'current' ? 'continue' : 'start', lesson: next }
    : finishedLessons.length ? { kind: 'review', lesson: finishedLessons[finishedLessons.length - 1]! } : undefined;
  const exams = route.filter(isExam);
  const badges: ExpeditionBadge[] = [
    { key: 'first', kind: 'first', earned: finishedLessons.length > 0 },
    ...stops.filter(stop => stop.total > 0).map(stop => ({ key: `place-${stop.module.id}`, kind: 'place' as const, place: stop.place, earned: stop.state === 'done' })),
    ...(exams.length ? [{ key: 'exam', kind: 'exam' as const, earned: exams.some(isDone) }] : []),
    ...(exams.length > 1 ? [{ key: 'all-exams', kind: 'allExams' as const, earned: exams.every(isDone), exams: exams.length }] : []),
  ];
  return { stops, lessons: route, now, done: finishedLessons.length, total: route.length, main, badges };
}
