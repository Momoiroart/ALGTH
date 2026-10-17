import { describe, expect, it } from 'vitest';
import { MODEL_NAMES } from '../../auth/journey/models';
import { courseLook, moduleLook } from './islandLooks';

describe('island looks (the Owner 13 Oct: "prepare for future course and module too. at least for the upcoming exam list")', () => {
  it('gives each exam family on the list its own archipelago and flag', () => {
    expect(courseLook('posn').models).toEqual(['meadow', 'garden', 'train']);
    expect(courseLook('posn-practical').models).toEqual(['train', 'garden']);
    expect(courseLook('hkico-scratch').flag).toBe(courseLook('hkico-blockly').flag);
    expect(courseLook('python-start').models).toEqual(['garden', 'dock']);
    // POSN Python (its own course, the Owner 16 Oct) is Python's family; HKICO Python stays HKICO's.
    expect(courseLook('posn-python')).toEqual(courseLook('python'));
    expect(courseLook('hkico-python')).toEqual(courseLook('hkico'));
    expect(courseLook('luau').models).toEqual(['dock', 'beacon']);
    const flags = ['posn', 'posn-practical', 'hkico', 'python', 'luau'].map(slug => courseLook(slug).flag);
    expect(new Set(flags).size).toBe(flags.length);
  });

  it('gives a course or module nobody planned for a look of its own: real models, the same every visit', () => {
    const swift = courseLook('swift', 'course-swift');
    expect(courseLook('swift', 'course-swift')).toEqual(swift);
    expect(swift.models.length).toBeGreaterThan(0);
    for (const look of [swift, moduleLook('unknown', 'module-x', 0), moduleLook(undefined, 'module-y', 3)]) {
      for (const model of look.models) expect(MODEL_NAMES).toContain(model);
      expect(look.flag).toMatch(/^#[0-9a-f]{6}$/);
    }
    const colours = new Set(Array.from({ length: 12 }, (_, k) => courseLook(`new-course-${k}`).flag));
    expect(colours.size).toBeGreaterThan(3);
  });

  it('keeps the POSN friends on their islands and alternates Luau bridges', () => {
    expect(moduleLook('meadow', 'm1', 0).models).toEqual(['meadow']);
    expect(moduleLook('garden', 'm2', 1).models).toEqual(['garden']);
    expect(moduleLook('train', 'm3', 2).models).toEqual(['train']);
    expect([0, 1, 2].map(index => moduleLook('bridge', `b${index}`, index).models[0])).toEqual(['dock', 'beacon', 'dock']);
  });
});
