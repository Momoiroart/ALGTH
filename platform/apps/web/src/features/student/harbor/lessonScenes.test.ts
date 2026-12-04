// HARBOR-10328 (Owner #10328, plan #10321 §6 CK-02..CK-05): the Lobby's lesson banner is chosen from a registry keyed
// by course + lesson + content version. Only an exact match gets the layered scene; anything else keeps the course's
// existing cover and the real lesson title (never a guessed scene). Coding Knight first; Mars and HKICO later.
import { describe, expect, it } from 'vitest';
import { CK_COURSE_ID, CK_LANTERN_LESSON, lessonScene, lessonSceneCoverage } from './lessonScenes';
import type { MapLesson } from '../courseMapModel';

const lesson = (over: Partial<MapLesson> = {}): MapLesson => ({
  id: 'f1900000-0000-4000-8000-000000000101', slug: 'ck-l1', title: { en: 'Light the camp', th: 'จุดไฟให้แคมป์' },
  courseId: 'd1000000-0000-4000-8000-000000000009', moduleId: 'e1900000-0000-4000-8000-000000000001', sortOrder: 1,
  state: 'ready', contentVersion: 'ck-l1-2026-11-v2', ...over,
});

describe('lesson scene registry', () => {
  it('the Coding Knight pilot is the real lantern lesson (ids and version from migration 20261121095000)', () => {
    expect(CK_COURSE_ID).toBe('d1000000-0000-4000-8000-000000000009');
    expect(CK_LANTERN_LESSON).toEqual({ lessonId: 'f1900000-0000-4000-8000-000000000101', contentVersion: 'ck-l1-2026-11-v2' });
  });

  it('an exact course + lesson + version match gets the layered lantern scene, lit step by step in the lesson order', () => {
    const scene = lessonScene(lesson());
    expect(scene?.key).toBe('ck-lantern');
    expect(scene?.layers).toEqual(['far', 'mid', 'kit', 'fore', 'light']);
    // ck-l1 builds to "Four lanterns, one after another. The last one leads home." (players/knight/tasks.ts ck-t11),
    // so the banner lights four lanterns in a chain, each showing the next.
    expect(scene?.lanternSteps).toBe(4);
  });

  it('a different version, lesson or course never borrows the scene (falls back to the course cover)', () => {
    expect(lessonScene(lesson({ contentVersion: 'ck-l1-2026-10-v1' }))).toBeUndefined();
    expect(lessonScene(lesson({ id: 'f1900000-0000-4000-8000-000000000102', slug: 'ck-l2' }))).toBeUndefined();
    expect(lessonScene(lesson({ courseId: 'other-course' }))).toBeUndefined();
    expect(lessonScene(undefined)).toBeUndefined();
  });

  it('a lesson row without a version (older cache) gets no scene rather than a guess', () => {
    expect(lessonScene(lesson({ contentVersion: undefined }))).toBeUndefined();
  });

  it('coverage lists the pilot as covered and every other lesson of the course as still to do', () => {
    const others = [lesson(), lesson({ id: 'b', slug: 'ck-l2', contentVersion: 'ck-l2-2026-11-v1' }), lesson({ id: 'c', slug: 'ck-l3', contentVersion: 'v' })];
    expect(lessonSceneCoverage(others)).toEqual({ covered: ['ck-l1'], missing: ['ck-l2', 'ck-l3'] });
  });
});
