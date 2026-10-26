import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { runProgram } from './program.ts';
import { collected, FIREFLIES, OPEN, ROCKS, worldOf } from './world.ts';
import type { Point } from './sprite.ts';
import type { Keys } from '../../scripts/py-steps-build.ts';
import { pyStepLessons } from '../pysteps/lessons.ts';

const read = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const places = (code: string, input: string): Point[] => (runProgram(code, input, 'scratch', true).frames ?? [])
  .flatMap(({ sprite, strokes, walks }) => [[sprite.x, sprite.y] as Point, ...strokes.flat(), ...walks.flat()]);
/** The fireflies a program lights by the end of its replay (the last frame's walks). */
const lights = (code: string, step: string) => {
  const run = runProgram(code, '', 'scratch', true);
  expect(run.error, code).toBeNull();
  return collected(FIREFLIES[step] ?? [], run.frames?.at(-1)?.walks ?? []).filter(Boolean).length;
};

describe('the Scratch lessons\' small worlds (M5)', () => {
  const lessons = pyStepLessons.filter(lesson => worldOf(lesson.id));
  it('has a world for each Scratch lesson of HKICO module 1', () => expect(lessons.map(lesson => lesson.id)).toEqual(['hkico-sc1-l1', 'hkico-sc1-l2', 'hkico-sc1-l3', 'hkico-sc1-l4']));
  for (const lesson of lessons) it(`${lesson.id}: no recorded program, starter, model or plan goes near the scenery`, () => {
    const keys = read(`../../pysteps-keys/${lesson.id}.json`) as Keys;
    const programs = Object.values(read(`../pysteps/${lesson.id}.programs.json`) as Record<string, { blocks: unknown }>).map(each => JSON.stringify(each.blocks));
    const starters = lesson.steps.flatMap(step => ('starter' in step.ask && typeof step.ask.starter === 'string' ? [step.ask.starter] : []));
    const inputs = ['', ...Object.values(keys.code ?? {}).flatMap(each => each.cases.map(one => [one.input].flat().join('\n')))];
    const codes = [...programs, ...starters, ...Object.values(keys.code ?? {}).flatMap(each => [each.reference, each.how ?? ''])].filter(Boolean);
    expect(codes.length).toBeGreaterThan(5);
    for (const code of codes) for (const input of inputs) for (const [x, y] of places(code, input)) {
      expect(Math.abs(x) <= OPEN.x && Math.abs(y) <= OPEN.y, `${x}, ${y}`).toBe(true);
      for (const [rx, ry, r] of ROCKS) expect(Math.hypot(x - rx, y - ry), `rock ${rx}, ${ry}`).toBeGreaterThan(r + 12);
    }
  });
  it('sc1-l4: the challenge\'s right answer lights every firefly, its starter none; the fix and write steps have none (Relief M5 major)', () => {
    const keys = read('../../pysteps-keys/hkico-sc1-l4.json') as Keys;
    const challenge = keys.code!.challenge!;
    expect(lights(challenge.reference, 'challenge')).toBe(FIREFLIES.challenge!.length);
    if (challenge.how) expect(lights(challenge.how, 'challenge')).toBe(FIREFLIES.challenge!.length);
    const step = pyStepLessons.find(lesson => lesson.id === 'hkico-sc1-l4')!.steps.find(each => each.id === 'challenge')!;
    expect('starter' in step.ask && lights(String(step.ask.starter), 'challenge')).toBe(0);
    expect(FIREFLIES.fix).toBeUndefined();
    expect(FIREFLIES.write).toBeUndefined();
  });
  it('lights only the fireflies a walk passes; a go to jumps and lights nothing on the way', () => {
    const flies: Point[] = [[0, 0], [30, 0], [60, 0]];
    expect(collected(flies, [[[0, 0], [35, 0]]])).toEqual([true, true, false]);
    expect(collected(flies, [[[0, 0]], [[60, 0]]])).toEqual([true, false, true]);
    expect(collected(flies, [[[0, 10], [60, 10]]])).toEqual([false, false, false]);
  });
});
