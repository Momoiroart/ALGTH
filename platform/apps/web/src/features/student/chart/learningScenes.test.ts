import { describe, expect, it } from 'vitest';
import { traceLessons } from '../../../../../../courses/posn/src/lessons';
import { lessons } from '../../../../../../courses/luau/src/lessons';
import { learningScene, learningGuide, moduleScene } from './learningScenes';

describe('lesson art follows the actual playable scenario', () => {
  it('matches all shipped POSN lesson modules, even opaque exam slugs', () => {
    const actual = { 'posn-loops':'meadow', 'posn-py-loops':'unknown', 'posn-nested-loops':'garden', 'posn-arrays-strings':'train' };
    for (const lesson of traceLessons) expect(learningScene(lesson.id), lesson.id).toBe(actual[lesson.module as keyof typeof actual]);
  });
  it('uses the actual bridge world for every Luau lesson, without an unrelated island host', () => {
    for (const lesson of lessons) { expect(learningScene(lesson.id), lesson.id).toBe('bridge'); expect(learningGuide(learningScene(lesson.id))).toBeUndefined(); }
  });
  it('is stable when lessons move and leaves unknown or mixed content neutral', () => {
    expect(learningGuide(learningScene('posn-2564-q2'))).toBe('tao');
    expect(learningGuide(learningScene('posn-2564-q1'))).toBe('tumtum');
    expect(learningGuide(learningScene('posn-2560-q1'))).toBe('wun');
    expect(learningScene('future-lesson')).toBe('unknown');
    expect(moduleScene(['posn-2564-q1','posn-2564-q2'])).toBe('unknown');
    expect(moduleScene(['posn-2560-q1','posn-2560-q2'])).toBe('meadow');
  });
});
