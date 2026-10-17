import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { traceLessons } from '../../../../../../courses/posn/src/lessons';
import { posnModules } from '../../../../../../courses/posn/src/modules';
import type { LessonState } from '../courseMapModel';
import { getCompanionProgress } from './companionProgress';

const meadow = posnModules.find(module => module.slug === 'posn-loops')!;
const rowsFor = (id: string, state: LessonState = 'completed') => {
  const module = posnModules.find(module => module.id === id)!;
  return traceLessons.filter(lesson => lesson.module === module.slug).map(lesson => ({ moduleId: id, slug: lesson.id, state }));
};
const progress = (lessons: ReturnType<typeof rowsFor>) => getCompanionProgress({ moduleId: meadow.id, lessons });

describe('companion forms follow the full shipped module curriculum', () => {
  it('matches every real POSN topic, lesson and canonical seed module identity', () => {
    const seed = readFileSync(new URL('../../../../../../supabase/seed/20_learning.sql', import.meta.url), 'utf8');
    const scenes = ['meadow', 'garden', 'train'];
    // The island companions belong to the three C modules; the Python section (fastxpson) has no island host yet.
    for (const [index, module] of posnModules.filter(module => module.language !== 'python').entries()) {
      const lessons = rowsFor(module.id);
      expect(seed).toContain(`'${module.id}'`);
      expect(getCompanionProgress({ moduleId: module.id, lessons })).toMatchObject({
        scene: scenes[index], form: 'evolved', total: lessons.length, completed: lessons.length, eligible: true,
      });
      // Removing any one curriculum lesson must block evolution, even if all visible lessons are done.
      for (const omitted of lessons) expect(getCompanionProgress({ moduleId: module.id,
        lessons: lessons.filter(lesson => lesson !== omitted) }).form, omitted.slug).toBe('base');
    }
  });

  it('keeps a hidden or missing lesson in the denominator and never evolves an empty module', () => {
    const all = rowsFor(meadow.id);
    expect(progress(all.slice(1))).toMatchObject({ form: 'base', total: all.length, completed: all.length - 1 });
    expect(progress([])).toMatchObject({ form: 'base', total: all.length, completed: 0 });
  });

  it.each(['ready', 'current', 'locked'] as const)('does not count %s as completion', state => {
    const all = rowsFor(meadow.id);
    all[0]!.state = state;
    expect(progress(all)).toMatchObject({ form: 'base', completed: all.length - 1 });
  });

  it('accepts both authoritative completed and mastered states without requiring perfect marks', () => {
    const all = rowsFor(meadow.id, 'mastered'); all[0]!.state = 'completed';
    expect(progress(all).form).toBe('evolved');
    all[0]!.state = 'current';
    expect(progress(all).form).toBe('base'); // no cached/local-storage reward sticks after state changes
  });

  it('does not borrow another module completion, count duplicates twice or trust conflicting duplicates', () => {
    const all = rowsFor(meadow.id);
    const otherModule = { ...all[0]!, moduleId: 'other' };
    expect(progress([...all.slice(1), otherModule]).form).toBe('base');
    expect(progress([...all, all[0]!])).toMatchObject({ form: 'evolved', completed: all.length });
    expect(progress([...all, { ...all[0]!, state: 'locked' }]).form).toBe('base');
    expect(progress([...all, { ...all[0]!, slug: 'new-unrecognized-task' }]).form).toBe('base');
  });

  it('pairs the garden guides and keeps unrelated or unknown curricula ineligible', () => {
    expect(getCompanionProgress({ moduleId: posnModules[1]!.id, lessons: [] }).companions).toEqual(['tumtum', 'mok']);
    expect(progress([]).companions).toEqual(['wun']);
    expect(getCompanionProgress({ moduleId: posnModules[2]!.id, lessons: [] }).companions).toEqual(['tao']);
    for (const moduleId of ['unknown', 'e1000000-0000-4000-8000-000000000001']) {
      expect(getCompanionProgress({ moduleId, lessons: [{ moduleId, slug: 'find-the-platform', state: 'completed' }] }))
        .toMatchObject({ form: 'base', eligible: false, guide: undefined, companions: [] });
    }
  });
});
