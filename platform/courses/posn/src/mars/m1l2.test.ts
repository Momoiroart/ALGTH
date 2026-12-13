import { describe, expect, it } from 'vitest';
import { flagStacks, runRover, starterBlocks } from '../blocks/rover.ts';
import { m1l2Missions } from './m1l2.ts';
import { marsLessons, marsCheckIds } from './m1l1.ts';
import type { BlockProgram } from '../blocks/run.ts';

type Saved = { type: string; x?: number; y?: number; fields?: Record<string, unknown>; inputs?: Record<string, unknown>; next?: { block: Saved } };
type Step = string | { repeat: number; body: Step[] };
// A repeat block in saved form: TIMES is the number field, STACK the inner chain.
const saved = (steps: readonly Step[]): Saved | undefined => steps.length ? savedOne(steps[0]!, steps.slice(1)) : undefined;
const savedOne = (step: Step, rest: readonly Step[]): Saved => typeof step === 'string'
  ? { type: step, ...(rest.length ? { next: { block: saved(rest)! } } : {}) }
  : { type: 'rover_repeat', fields: { TIMES: step.repeat }, inputs: { STACK: saved(step.body) ? { block: saved(step.body)! } : undefined }, ...(rest.length ? { next: { block: saved(rest)! } } : {}) };
const program = (...stacks: readonly Step[][]): BlockProgram =>
  ({ blocks: { languageVersion: 0, blocks: stacks.map((s, i) => ({ ...saved(s)!, x: 0, y: i * 100 })) } }) as BlockProgram;
const G: Step = 'rover_flag', F: Step = 'rover_forward', L: Step = 'rover_left', R: Step = 'rover_right', D: Step = 'rover_drop';
const rep = (times: number, body: Step[] = [F]) => ({ repeat: times, body });
const laps = (run: ReturnType<typeof runRover>) => run.steps.filter(s => s.did === 'lap');
const mission = (id: string) => m1l2Missions.find(m => m.id === id)!;

describe('Mars M1L2 missions', () => {
  const answers: Record<string, Step[]> = {
    'repeat-straight': [G, rep(5), D],
    'repeat-turn': [G, rep(4), L, rep(3), D],
    'repeat-count': [G, rep(4), R, rep(2), R, rep(4), D],
    'repeat-fix': [G, rep(3, [F, F, L, F, R]), D],
    'build-loops': [G, rep(3), R, rep(2), R, rep(3), L, F, D],
  };

  it('every mission has a known answer within its block limit', () => {
    for (const m of m1l2Missions) {
      const answer = answers[m.id]!;
      const run = runRover(program(answer), m.map, m.maxBlocks);
      expect(run.miss, m.id).toBeNull();
      expect(run.passed, m.id).toBe(true);
      // The repeat block folds its laps into one block.
      expect(answer.length, m.id).toBeLessThanOrEqual(m.maxBlocks);
    }
  });

  it('the repeat block flat-expands to its laps', () => {
    const m = mission('repeat-straight');
    const run = runRover(program([G, rep(5), D]), m.map, m.maxBlocks);
    expect(run.end).toEqual([5, 0]);
    expect(laps(run).map(s => s.lap)).toEqual([1, 2, 3, 4, 5]);
    expect(laps(run).every(s => s.laps === 5)).toBe(true);
    expect(run.steps.filter(s => s.did === 'forward')).toHaveLength(5);
  });

  it('three repeats with different counts each mark their own laps', () => {
    const m = mission('repeat-count');
    const run = runRover(program([G, rep(4), R, rep(2), R, rep(4), D]), m.map, m.maxBlocks);
    expect(run).toMatchObject({ passed: true, end: [0, -2] });
    expect(laps(run).map(s => `${s.lap}/${s.laps}`)).toEqual(['1/4', '2/4', '3/4', '4/4', '1/2', '2/2', '1/4', '2/4', '3/4', '4/4']);
  });

  it('a wrong count misses by name', () => {
    const m = mission('repeat-count');
    expect(runRover(program([G, rep(4), R, rep(1)]), m.map).miss).toBe('not-at-dock');
    const road = mission('repeat-straight');
    expect(runRover(program([G, rep(3)]), road.map).miss).toBe('not-at-dock');
    expect(runRover(program([G, rep(9), D]), road.map).miss).toBe('off-path');
    expect(runRover(program([G, rep(1), D]), mission('repeat-turn').map).miss).toBe('dropped-early');
  });

  it('the fix-it starter drops too early; the fix passes', () => {
    const m = mission('repeat-fix');
    const run = runRover(program(m.starter as Step[]), m.map, m.maxBlocks);
    expect(run).toMatchObject({ passed: false, miss: 'dropped-early' });
    expect(laps(run).map(s => s.lap)).toEqual([1, 2]);
    expect(runRover(program(answers['repeat-fix']!), m.map, m.maxBlocks).passed).toBe(true);
  });

  it('the repeat TIMES value clamps to 1-10 without throwing', () => {
    const m = mission('repeat-straight');
    expect(() => runRover(program([G, rep(0), D]), m.map)).not.toThrow();
    expect(runRover(program([G, rep(0), D]), m.map).steps.filter(s => s.did === 'forward')).toHaveLength(1);
    expect(() => runRover(program([G, rep(25), D]), m.map)).not.toThrow();
    const many = runRover(program([G, rep(25), D]), m.map);
    expect(many.miss).toBe('off-path');
    // Ten is the cap: the run never asks the Rover for more than ten laps.
    expect(laps(many).length).toBeGreaterThan(1);
    expect(laps(many).length).toBeLessThanOrEqual(10);
  });

  it('the repeat counts as one block and keeps its body in the flag stack', () => {
    const counted = flagStacks(program([G, rep(5), D]));
    expect(counted.blocks).toBe(3);
    expect(counted.flags).toBe(1);
    const run = runRover(program([G, rep(5), D], [F]), mission('repeat-straight').map);
    expect(run.passed).toBe(true); // the loose forward block never runs
  });

  it('the build finale takes either dock', () => {
    const m = mission('build-loops');
    expect(runRover(program([G, rep(3), R, rep(2), R, rep(3), L, F, D]), m.map)).toMatchObject({ passed: true, end: [0, -3] });
    expect(runRover(program([G, rep(3), L, rep(2), R, rep(3), R, F, D]), m.map)).toMatchObject({ passed: true, end: [6, 1] });
  });

  it('a starter with a repeat block loads as saved Blockly JSON', () => {
    const { blocks } = starterBlocks(mission('repeat-fix').starter);
    const flag = blocks.blocks[0] as { type: string; next: { block: { type: string; fields: { TIMES: number }; inputs: { STACK: { block: { type: string } } } } } };
    expect(flag.type).toBe('rover_flag');
    const repeat = flag.next.block;
    expect(repeat.type).toBe('rover_repeat');
    expect(repeat.fields.TIMES).toBe(2);
    expect(repeat.inputs.STACK.block.type).toBe('rover_forward');
    const run = runRover({ blocks } as unknown as BlockProgram, mission('repeat-fix').map, mission('repeat-fix').maxBlocks);
    expect(run.miss).toBe('dropped-early');
  });

  it('check ids are the mission ids and every mission has Thai and English words', () => {
    expect(marsCheckIds('mars-m1l2')).toEqual(['repeat-straight', 'repeat-turn', 'repeat-count', 'repeat-fix', 'build-loops']);
    expect(marsLessons['mars-m1l2'].missions).toHaveLength(5);
    for (const m of m1l2Missions) for (const lang of ['en', 'th'] as const) {
      expect(m.copy[lang].title.length).toBeGreaterThan(5);
      expect(m.copy[lang].goal.length).toBeGreaterThan(5);
    }
  });
});
