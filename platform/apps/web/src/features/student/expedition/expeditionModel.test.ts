import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { LessonState, MapLesson, MapModule } from '../courseMapModel';
import { expedition, isExam, moduleTopic } from './expeditionModel';

const mod = (id: string, sortOrder: number, en: string): MapModule => ({ id, courseId: 'c', sortOrder, title: { en: `HKICO Python · ${en}`, th: `HKICO Python · ${en} TH` } });
const les = (slug: string, moduleId: string, sortOrder: number, state: LessonState): MapLesson =>
  ({ id: slug, slug, moduleId, sortOrder, state, courseId: 'c', title: { en: slug, th: slug } });
// Given out of order on purpose: the route follows sortOrder, not the server's row order.
const modules = [mod('m2', 2, 'Loops'), mod('m1', 1, 'Basics')];
const lessons = (s: [LessonState, LessonState, LessonState, LessonState]) => [
  les('hkico-py2-l1', 'm2', 1, s[2]), les('hkico-py2-final', 'm2', 2, s[3]),
  les('hkico-py1-final', 'm1', 2, s[1]), les('hkico-py1-l1', 'm1', 1, s[0]),
];

describe('the HKICO expedition model', () => {
  it('numbers the lessons along the route, module by module, and finds each one its game', () => {
    const trip = expedition(modules, lessons(['ready', 'locked', 'locked', 'locked']), 'en');
    expect(trip.lessons.map(lesson => [lesson.slug, lesson.number])).toEqual([['hkico-py1-l1', 1], ['hkico-py1-final', 2], ['hkico-py2-l1', 3], ['hkico-py2-final', 4]]);
    expect(trip.stops.map(stop => [stop.number, stop.place, stop.topic])).toEqual([[1, 'camp', 'Basics'], [2, 'tent', 'Loops']]);
    expect(trip.lessons[1]!.game?.game).toBe('exam');
    expect(expedition(modules, lessons(['ready', 'locked', 'locked', 'locked']), 'th').stops[0]!.topic).toBe('Basics TH');
  });
  it('starts a ready lesson, continues a current one and puts Pong at its stop', () => {
    const fresh = expedition(modules, lessons(['ready', 'locked', 'locked', 'locked']), 'en');
    expect(fresh.main).toMatchObject({ kind: 'start', lesson: { number: 1 } });
    expect(fresh.stops.map(stop => stop.state)).toEqual(['now', 'ahead']);
    const midway = expedition(modules, lessons(['completed', 'mastered', 'current', 'locked']), 'en');
    expect(midway.main).toMatchObject({ kind: 'continue', lesson: { number: 3 } });
    expect(midway.stops.map(stop => stop.state)).toEqual(['done', 'now']);
    expect([midway.done, midway.total]).toEqual([2, 4]);
  });
  it('says a stop passed with lessons left is behind, not done', () => {
    const skipped = expedition(modules, lessons(['completed', 'locked', 'ready', 'locked']), 'en');
    expect(skipped.stops.map(stop => stop.state)).toEqual(['behind', 'now']);
  });
  it('offers a review of the last finished lesson when nothing is open, and no button before any lesson opens', () => {
    const waiting = expedition(modules, lessons(['completed', 'locked', 'locked', 'locked']), 'en');
    expect(waiting.main).toMatchObject({ kind: 'review', lesson: { number: 1 } });
    expect(waiting.stops[waiting.now]!.number).toBe(1);
    expect(expedition(modules, lessons(['locked', 'locked', 'locked', 'locked']), 'en').main).toBeUndefined();
    const finished = expedition(modules, lessons(['completed', 'completed', 'mastered', 'completed']), 'en');
    expect(finished.main).toMatchObject({ kind: 'review', lesson: { number: 4 } });
    expect(finished.now).toBe(1);
  });
  it('earns badges from finished lessons only: first step, each place, the first exam and every exam', () => {
    const badges = (s: Parameters<typeof lessons>[0]) => Object.fromEntries(expedition(modules, lessons(s), 'en').badges.map(badge => [badge.key, badge.earned]));
    expect(badges(['ready', 'locked', 'locked', 'locked'])).toEqual({ first: false, 'place-m1': false, 'place-m2': false, exam: false, 'all-exams': false });
    expect(badges(['completed', 'mastered', 'current', 'locked'])).toEqual({ first: true, 'place-m1': true, 'place-m2': false, exam: true, 'all-exams': false });
    expect(badges(['completed', 'completed', 'completed', 'completed'])).toEqual({ first: true, 'place-m1': true, 'place-m2': true, exam: true, 'all-exams': true });
    expect(expedition(modules, lessons(['ready', 'locked', 'locked', 'locked']), 'en').badges.find(badge => badge.kind === 'allExams')?.exams).toBe(2);
  });
  it('P9: adds up each stop\'s real HKICO paper questions from its lessons', () => {
    const trip = expedition(modules, lessons(['ready', 'locked', 'locked', 'locked']), 'en');
    expect(trip.lessons.map(lesson => lesson.game?.paper)).toEqual([1, 5, 1, 5]);
    expect(trip.stops.map(stop => stop.paper)).toEqual([6, 6]);
  });
  it('drops the repeated course name from a module title and knows an exam day by its slug', () => {
    expect(moduleTopic('HKICO Python · Loops')).toBe('Loops'); expect(moduleTopic('Loops')).toBe('Loops');
    expect(isExam({ slug: 'hkico-py3-final' })).toBe(true); expect(isExam({ slug: 'hkico-py3-l2' })).toBe(false);
  });
  it('keeps the 3D map behind a button and gives the page one main action', () => {
    const view = readFileSync(new URL('./HkicoExpedition.tsx', import.meta.url), 'utf8');
    expect(view.match(/data-main-action=""/g)).toHaveLength(1);
    // Relief 05:23 review 1: with a main button, ?unit= focuses it without scrolling the card away.
    expect(view).toContain("if (main) { main.focus({ preventScroll: true }); return; }");
    // Relief 06:31 item 1: with none, the stop comes into view, gliding only under full motion, then takes focus.
    expect(view).toContain("stop.scrollIntoView?.({ block: 'start', behavior: glide ? 'smooth' : 'instant' })");
    expect(view).toContain("(prefers-reduced-motion: no-preference)");
    expect(view).toContain("[data-motion=calm],[data-lite],[data-reduced]");
    expect(view).toContain('stop.focus({ preventScroll: true })');
    // Relief 06:31 low a: a stop the learner opened stays open across a re-render.
    expect(view).toContain('open={opened[stop.module.id] ?? (');
    expect(view).toMatch(/mapOpen && <IslandChart/);
  });
});
