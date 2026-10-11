import { describe, expect, it } from 'vitest';
import { ChartChanges, chartPath, chartUnits, chartWindow, pathPoint } from './model';
import type { MapLesson, LessonState } from '../courseMapModel';
export const lesson = (id: string, state: LessonState, moduleId = 'u1'): MapLesson => ({ id, state, moduleId, slug: id, title: { en: id, th: id }, courseId: 'c1', sortOrder: 1 });
const modules = ['u1', 'u2', 'u3', 'u4', 'u5'].map(id => ({ id, courseId: 'c1', sortOrder: 1, title: { en: id } }));
describe('island chart from safe map state only', () => {
  it('counts mixed completion without awarding mastery; empty units are never complete', () => {
    const units = chartUnits(modules, [lesson('a', 'completed'), lesson('b', 'mastered'), lesson('c', 'locked', 'u2'), lesson('d', 'current', 'u3'), lesson('e', 'ready', 'u4')]);
    expect(units.map(unit => [unit.state, unit.current])).toEqual([['done', false], ['locked', false], ['open', true], ['open', false], ['open', false]]);
    expect(units[0]!.done).toBe(2); expect(units[4]!.total).toBe(0);
    expect(chartWindow(units, '').map(unit => unit.id)).toEqual(['u2', 'u3', 'u4']);
    expect(chartWindow(units, 'u5').map(unit => unit.id)).toEqual(['u3', 'u4', 'u5']);
    expect(chartWindow(units, 'u5', true).map(unit => unit.id)).toEqual(['u5']);
  });
  it('keeps the current path node within eight decorations and never moves it to a selected locked unit', () => {
    const lessons = Array.from({ length: 30 }, (_, n) => lesson(String(n), n === 18 ? 'current' : n < 18 ? 'completed' : 'locked'));
    expect(chartPath(lessons, 'u1')).toHaveLength(8); expect(chartPath(lessons, 'u1').find(node => node.current)?.id).toBe('18');
    expect(chartPath([...lessons, lesson('other', 'ready', 'u2')], 'u2').some(node => node.current)).toBe(false);
    for (let n = 0; n < 100; n++) expect(Math.abs(pathPoint(n).x)).toBeLessThanOrEqual(1.25);
    expect(chartPath([], 'missing')).toEqual([]);
  });
});
describe('truthful one-time route changes', () => {
  it('does not celebrate first load, a new unknown lesson, mastery upgrade, unchanged refetch or removal', () => {
    const tracker = new ChartChanges();
    expect(tracker.observe('child', 'classA', [lesson('a', 'completed')])).toEqual({ completed: [], opened: [] });
    expect(tracker.observe('child', 'classA', [lesson('a', 'mastered'), lesson('b', 'ready')])).toEqual({ completed: [], opened: [] });
    expect(tracker.observe('child', 'classA', [])).toEqual({ completed: [], opened: [] });
  });
  it('reports only real known completion/unlock transitions, then consumes them', () => {
    const tracker = new ChartChanges(); tracker.observe('child', '', [lesson('a', 'current'), lesson('b', 'locked')]);
    const next = [lesson('a', 'completed'), lesson('b', 'ready')];
    expect(tracker.observe('child', '', next)).toEqual({ completed: ['a'], opened: ['b'] });
    expect(tracker.observe('child', '', next)).toEqual({ completed: [], opened: [] });
  });
  it('isolates class scopes, clears on another learner/signout, and bounds remembered scopes', () => {
    const tracker = new ChartChanges(); tracker.observe('a', 'classA', [lesson('same', 'locked')]);
    expect(tracker.observe('a', 'classB', [lesson('same', 'ready')]).opened).toEqual([]);
    expect(tracker.observe('a', 'classA', [lesson('same', 'ready')]).opened).toEqual(['same']);
    expect(tracker.observe('b', 'classA', [lesson('same', 'completed')]).completed).toEqual([]);
    tracker.observe('', '', []);
    expect(tracker.observe('b', 'classA', [lesson('same', 'completed')]).completed).toEqual([]);
    for (let i = 0; i < 9; i++) tracker.observe('b', `class${i}`, [lesson('same', 'locked')]);
    expect(tracker.observe('b', 'class0', [lesson('same', 'ready')]).opened).toEqual([]);
  });
});
