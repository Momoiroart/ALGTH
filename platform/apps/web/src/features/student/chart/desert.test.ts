import { readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { atlasPositions, GROUP_SCALE, unitPositions } from './model';
import { DESERT_MODELS, desertCoursePlace, desertPlace, isDesertCourse, isDesertModel } from './desertPlaces';
import { DESERT_FLAGS, desertLook } from './islandLooks';
import { courseRank, courseUnits } from './CourseChart';
import type { CourseMap, MapLesson } from '../courseMapModel';

// C10b (Owner 10 Nov 07:00, 15c-36a): only HKICO crosses the desert, and the all-courses map puts its courses on one island.
describe('the HKICO desert map', () => {
  it('chooses the desert for HKICO courses only', () => {
    expect(isDesertCourse('hkico-scratch')).toBe(true); expect(isDesertCourse('HKICO-python')).toBe(true);
    for (const slug of ['posn', 'luau', 'robotics', 'fastx-posn', '', undefined]) expect(isDesertCourse(slug)).toBe(false);
    expect(isDesertModel('camp')).toBe(true); expect(isDesertModel('boat')).toBe(false);
  });
  it('gives each module one of the expedition places by its lessons, with a safe default', () => {
    expect(desertPlace(['hkico-py1-l1'])).toBe('camp'); expect(desertPlace(['x', 'hkico-py3-l2'])).toBe('oasis');
    expect(desertPlace(['hkico-py5-l1'])).toBe('yard'); expect(desertPlace([])).toBe('camp');
    expect(desertCoursePlace('hkico-scratch')).toBe('camp'); expect(desertCoursePlace('hkico-blockly')).toBe('oasis');
  });
  it('puts Scratch and Blockly modules where the all-courses map puts their course (Relief 05:23 review 5)', () => {
    expect(desertPlace(['hkico-sc1-l1'])).toBe(desertCoursePlace('hkico-scratch'));
    expect(desertPlace(['hkico-bl1-l1'])).toBe(desertCoursePlace('hkico-blockly'));
  });
  it('flags done, current and ahead places in their own colours', () => {
    expect(desertLook('tent', { done: true, current: false })).toEqual({ models: ['tent'], flag: DESERT_FLAGS.done });
    expect(desertLook('tent', { done: false, current: true }).flag).toBe(DESERT_FLAGS.current);
    expect(desertLook('tent', { done: false, current: false }).flag).toBe(DESERT_FLAGS.ahead);
    expect(new Set(Object.values(DESERT_FLAGS)).size).toBe(3);
  });
});

describe('grouped stops (20a)', () => {
  it('keeps ungrouped units exactly on the atlas at full size', () => {
    const units = [{}, {}, {}, {}];
    expect(unitPositions(units).map(({ x, z }) => ({ x, z }))).toEqual(atlasPositions(4));
    expect(unitPositions(units).every(spot => spot.scale === 1)).toBe(true);
  });
  it('keeps one shared desert island but gives each place its own berth, away from sea courses', () => {
    const units = [{}, { group: 'hkico' }, {}, { group: 'hkico' }, { group: 'hkico' }];
    const spots = unitPositions(units);
    expect(spots[3]!.slot).toBe(spots[1]!.slot); expect(spots[4]!.slot).toBe(spots[1]!.slot);
    expect(spots[0]!.slot).not.toEqual(spots[1]!.slot); expect(spots[2]!.slot).not.toEqual(spots[1]!.slot);
    expect([1, 3, 4].every(index => spots[index]!.scale === GROUP_SCALE)).toBe(true);
    expect(GROUP_SCALE).toBeGreaterThanOrEqual(.8);
    expect([spots[1]!.x, spots[3]!.x, spots[4]!.x]).toEqual([-10, 0, 10]);
    expect(spots[1]!.z).toBe(spots[3]!.z); expect(spots[3]!.z).toBe(spots[4]!.z);
    expect(Math.abs(spots[0]!.z - spots[1]!.z)).toBeGreaterThanOrEqual(14);
    expect(Math.abs(spots[2]!.z - spots[1]!.z)).toBeGreaterThanOrEqual(14);
    expect(unitPositions(units, 3, 3)).toEqual(unitPositions(units, 3, 1));
    expect(unitPositions([{ group: 'solo' }])[0]!.scale).toBe(1);
  });
});

describe('the all-courses map', () => {
  it('groups the HKICO courses as sand stops of one island and keeps the others at sea', () => {
    const courses = [{ id: 'c1', slug: 'posn' }, { id: 'c2', slug: 'hkico-scratch' }, { id: 'c3', slug: 'hkico-blockly' }, { id: 'c4', slug: 'hkico-python' }] as CourseMap['courses'];
    const lesson = (id: string, courseId: string, state: MapLesson['state']) => ({ id, slug: id, moduleId: `m-${courseId}`, courseId, state, sortOrder: 0, title: { en: id } }) as MapLesson;
    const units = courseUnits(courses, [lesson('a', 'c2', 'completed'), lesson('b', 'c3', 'current'), lesson('c', 'c4', 'locked')]);
    // The Owner's order (rule 2): HKICO first (Python, Blockly, Scratch), then POSN.
    expect(units.map(unit => unit.id)).toEqual(['c4', 'c3', 'c2', 'c1']);
    expect(units.map(unit => [unit.group, unit.ground])).toEqual([['hkico', 'sand'], ['hkico', 'sand'], ['hkico', 'sand'], [undefined, undefined]]);
    expect(units.slice(0, 3).map(unit => unit.cluster)).toEqual([['workshop'], ['oasis'], ['camp']]);
    expect(units[0]!.flag).toBe(DESERT_FLAGS.ahead); expect(units[1]!.flag).toBe(DESERT_FLAGS.current); expect(units[2]!.flag).toBe(DESERT_FLAGS.done);
    expect(new Set(unitPositions(units).slice(0, 3).map(spot => spot.slot)).size).toBe(1);
  });
  it('stands the courses in the Owner\'s order: HKICO, fastx POSN, POSN, Luau, others, robotics last', () => {
    const slugs = ['robotics-1', 'luau', 'other-course', 'posn', 'posn-python', 'hkico-scratch', 'hkico-set67', 'hkico-blockly', 'hkico-python'];
    const courses = slugs.map(slug => ({ id: slug, slug })) as CourseMap['courses'];
    expect(courseUnits(courses, []).map(unit => unit.id)).toEqual(['hkico-python', 'hkico-blockly', 'hkico-scratch', 'hkico-set67', 'posn-python', 'posn', 'luau', 'other-course', 'robotics-1']);
    expect(courseRank('HKICO-Python')).toBe(0);
  });
});

const assets = new URL('./assets/desert-map-r1/', import.meta.url);
// The Coding Knight lantern island is a Blender chart model kept with the sea-map art (Owner findings 4/7, 1 Dec).
const modelUrl = (name: string) => new URL(`${name}.glb`, name === 'knight' ? new URL('./assets/sea-map-r1/', import.meta.url) : assets);
function glb(name: string) {
  const bytes = readFileSync(modelUrl(name));
  expect(bytes.toString('ascii', 0, 4)).toBe('glTF');
  const json = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString('utf8')) as {
    accessors: { count: number }[]; meshes: { primitives: { indices?: number; attributes: { POSITION: number } }[] }[]; images?: unknown[];
  };
  const primitives = json.meshes.flatMap(mesh => mesh.primitives);
  const triangles = primitives.reduce((sum, item) => sum + (item.indices === undefined ? json.accessors[item.attributes.POSITION]!.count : json.accessors[item.indices]!.count) / 3, 0);
  return { bytes: statSync(modelUrl(name)).size, triangles, calls: primitives.length, images: json.images?.length ?? 0 };
}
describe('desert asset budget', () => {
  it('ships every desert model small, with one texture at most and inside the Low geometry ceiling', () => {
    const models = DESERT_MODELS.map(name => ({ name, ...glb(name) }));
    // The places are vertex-coloured; only the rider keeps Pong's one skin texture.
    for (const model of models) { expect(model.bytes, model.name).toBeLessThan(400 * 1024); expect(model.images, model.name).toBe(model.name === 'rider' ? 1 : 0); }
    // Six places plus the rider, all on screen at once on the widest course.
    expect(models.reduce((sum, model) => sum + model.triangles, 0)).toBeLessThan(60_000);
    // The same ceiling as the sea atlas's six detailed islands (budget.test.ts).
    expect(models.reduce((sum, model) => sum + model.calls, 0)).toBeLessThan(90);
    expect(models.reduce((sum, model) => sum + model.bytes, 0)).toBeLessThan(1.2 * 1024 * 1024);
  });
});
