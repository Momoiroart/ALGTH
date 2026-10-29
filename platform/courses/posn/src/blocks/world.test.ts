import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { runProgram, type BlockRunResult } from './program.ts';
import { num, program } from './samples.ts';
import { bumped, collected, FIREFLIES, OPEN, ROCKS, worldOf } from './world.ts';
import type { Point } from './sprite.ts';
import type { Keys } from '../../scripts/py-steps-build.ts';
import { pyStepLessons } from '../pysteps/lessons.ts';

const read = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const places = (run: BlockRunResult): Point[] => (run.frames ?? [])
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
    const clean = [...programs, ...Object.values(keys.code ?? {}).flatMap(each => [each.reference, each.how ?? ''])].filter(Boolean);
    expect(clean.length).toBeGreaterThan(5);
    for (const code of [...clean, ...starters]) for (const input of inputs) {
      const run = runProgram(code, input, 'scratch', true);
      // A run that stops early leaves frames that never reach the scenery, so every recorded program, model and plan must run
      // to its end (Relief M5 minor 2); a starter may stop only at a ___ gap the child fills.
      if (clean.includes(code)) expect(run.kind, `${code} | ${input}`).toBe('ok');
      else expect([null, 'Fill in every ___ first.'], code).toContain(run.error);
      // A timeout has no error text and a cut replay is still 'ok', so neither may pass as a whole run (Relief M5 fix minor 3).
      expect([run.timedOut, !!run.traceCut], `${code} | ${input}`).toEqual([false, false]);
      for (const [x, y] of places(run)) {
        expect(Math.abs(x) <= OPEN.x && Math.abs(y) <= OPEN.y, `${x}, ${y}`).toBe(true);
        for (const [rx, ry, r] of ROCKS) expect(Math.hypot(x - rx, y - ry), `rock ${rx}, ${ry}`).toBeGreaterThan(r + 12);
      }
      // Card 7: and no walk between those points runs into a rock either.
      expect(bumped(run.frames?.at(-1)?.walks ?? []), `${code} | ${input}`).toEqual([]);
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
  it('card 7: a walk bumps the rocks its segments pass within 8 steps of, not one 20 steps clear', () => {
    const [x, y, r] = ROCKS[4]!;
    expect(bumped([[[x - 40, y], [x + 40, y]]])).toEqual([4]);
    // Both ends are far from the rock; the segment between them is not.
    expect(bumped([[[x, y - 40], [x, y + 40]]])).toEqual([4]);
    expect(bumped([[[x - 40, y + r + 20], [x + 40, y + r + 20]]])).toEqual([]);
    expect(bumped([[[x, y - 40]], [[x, y + 40]]])).toEqual([]);
    expect(bumped([])).toEqual([]);
  });
  it('a real go to block in a run jumps: the fireflies on both walks light, the one on the jump does not (Relief M5 minor 3)', () => {
    const code = JSON.stringify(program([], { type: 'sprite_move', inputs: { STEPS: num(30) } },
      { type: 'sprite_go_to', inputs: { X: num(60), Y: num(40) } }, { type: 'sprite_move', inputs: { STEPS: num(20) } }));
    const run = runProgram(code, '', 'scratch', true);
    expect(run.kind).toBe('ok');
    const walks = run.frames!.at(-1)!.walks;
    expect(walks).toEqual([[[0, 0], [30, 0]], [[60, 40], [80, 40]]]);
    expect(collected([[15, 0], [45, 20], [70, 40]], walks)).toEqual([true, false, true]);
  });
});
