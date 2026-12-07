import { describe, expect, it } from 'vitest';
import { checkRoute, flagStacks, planTurns, runRoute, runRover, starterBlocks, type Cell } from '../blocks/rover.ts';
import { m1l3Missions } from './m1l3.ts';
import { marsLessons, marsCheckIds } from './m1l1.ts';
import type { BlockProgram } from '../blocks/run.ts';

type Saved = { type: string; x?: number; y?: number; next?: { block: Saved } };
const chain = (types: readonly string[]): Saved | undefined => types.length
  ? { type: types[0]!, ...(types.length > 1 ? { next: { block: chain(types.slice(1))! } } : {}) } : undefined;
const program = (...stacks: (readonly string[])[]): BlockProgram =>
  ({ blocks: { languageVersion: 0, blocks: stacks.map((s, i) => ({ ...chain(s)!, x: 0, y: i * 100 })) } }) as BlockProgram;
const F = 'rover_forward', L = 'rover_left', R = 'rover_right', D = 'rover_drop', G = 'rover_flag';
const mission = (id: string) => m1l3Missions.find(m => m.id === id)!;

describe('Mars M1L3 missions', () => {
  const answers: Record<string, string[]> = {
    'arrange-north': [G, F, F, R, F, F, F, D],
    'plan-two-turns': [G, F, L, F, R, F, D],
    'plan-long': [G, F, F, F, F, L, F, F, L, F, D],
    'plan-fix': [G, F, L, F, F, D],
    'build-plan': [G, F, F, L, F, R, F, L, F, D],
  };

  it('every mission has a known answer within its block limit', () => {
    for (const m of m1l3Missions) {
      const answer = answers[m.id]!;
      const run = runRover(program(answer), m.map, m.maxBlocks);
      expect(run.miss, m.id).toBeNull();
      expect(run.passed, m.id).toBe(true);
      expect(answer.length, m.id).toBeLessThanOrEqual(m.maxBlocks);
    }
  });

  it('every shown plan is a legal route and matches the reference run path', () => {
    for (const m of m1l3Missions) {
      if (!m.route) continue;
      expect(checkRoute(m.map, m.route), m.id).toBe(true);
      expect(runRoute(runRover(program(answers[m.id]!), m.map, m.maxBlocks)), m.id).toEqual(m.route);
      expect(m.route.at(-1), m.id).toEqual(m.map.docks[0]);
    }
  });

  it('the build finale carries no plan (the student plans their own)', () => {
    expect(mission('build-plan').route).toBeUndefined();
    expect(mission('arrange-north').route).toBeDefined();
  });

  it('planTurns counts each change of direction once', () => {
    expect(planTurns([[0, 0], [1, 0], [2, 0], [3, 0]])).toBe(0);
    expect(planTurns(mission('plan-two-turns').route as Cell[])).toBe(2);
    expect(planTurns(mission('plan-long').route as Cell[])).toBe(2);
    expect(planTurns(mission('arrange-north').route as Cell[])).toBe(1);
  });

  it('checkRoute rejects a wrong start, a gap and an off-path tile', () => {
    const m = mission('plan-two-turns');
    expect(checkRoute(m.map, [[1, 0], [1, 1]])).toBe(false); // wrong start
    expect(checkRoute(m.map, [[0, 0], [2, 0]])).toBe(false); // a jump
    expect(checkRoute(m.map, [[0, 0], [0, 1]])).toBe(false); // off the path
    expect(checkRoute(m.map, [])).toBe(false);
  });

  it('the fix starter turns too late and is off the path', () => {
    const m = mission('plan-fix');
    const run = runRover(program(m.starter as string[]), m.map, m.maxBlocks);
    expect(run).toMatchObject({ passed: false, miss: 'off-path' });
    expect(run.steps.at(-1)!.did).toBe('bump');
    expect(runRoute(runRover(program(answers['plan-fix']!), m.map, m.maxBlocks))).toEqual(m.route);
  });

  it('the starter loads as saved Blockly JSON and the repeat path is not touched', () => {
    const { blocks } = starterBlocks(mission('plan-fix').starter);
    expect((blocks.blocks[0] as { type: string }).type).toBe('rover_flag');
    expect(flagStacks(program([G, F, L, F, F, D])).blocks).toBe(6);
  });

  it('check ids are the mission ids and every mission has Thai and English words', () => {
    expect(marsCheckIds('mars-m1l3')).toEqual(['arrange-north', 'plan-two-turns', 'plan-long', 'plan-fix', 'build-plan']);
    expect(marsLessons['mars-m1l3'].missions).toHaveLength(5);
    for (const m of m1l3Missions) for (const lang of ['en', 'th'] as const) {
      expect(m.copy[lang].title.length).toBeGreaterThan(5);
      expect(m.copy[lang].goal.length).toBeGreaterThan(5);
      expect(m.copy[lang].coach.length).toBeGreaterThan(5);
    }
  });
});
