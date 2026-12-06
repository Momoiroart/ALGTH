import { describe, expect, it } from 'vitest';
import { runRover, flagStacks, type RoverBlock } from '../blocks/rover.ts';
import { m1l1Missions, marsCheckIds } from './m1l1.ts';
import type { BlockProgram } from '../blocks/run.ts';

type Saved = { type: string; x?: number; y?: number; next?: { block: Saved } };
const chain = (types: readonly string[]): Saved | undefined => types.length
  ? { type: types[0]!, ...(types.length > 1 ? { next: { block: chain(types.slice(1))! } } : {}) } : undefined;
const program = (...stacks: (readonly string[])[]): BlockProgram =>
  ({ blocks: { languageVersion: 0, blocks: stacks.map((s, i) => ({ ...chain(s)!, x: 0, y: i * 100 })) } }) as BlockProgram;
const F: RoverBlock = 'rover_forward', L: RoverBlock = 'rover_left', R: RoverBlock = 'rover_right', D: RoverBlock = 'rover_drop', G: RoverBlock = 'rover_flag';
const mission = (id: string) => m1l1Missions.find(m => m.id === id)!;

describe('Mars M1L1 missions', () => {
  const answers: Record<string, RoverBlock[]> = {
    straight: [G, F, F, F, F, D],
    turn: [G, F, F, F, L, F, F, D],
    zigzag: [G, F, L, F, R, F, L, F, R, F, D].slice(0, 0),
    fix: [G, F, F, L, F, F, D],
    build: [G, F, F, L, F, F, R, F, D].slice(0, 0),
  };
  // zigzag: (0,0)e → (1,0) → left n → (1,1) → right e → (2,1) → left n → (2,2) → right e → (3,2) dock
  answers.zigzag = [G, F, L, F, R, F, L, F, R, F, D];
  // build: dock (3,2): (0,0)→(2,0), left n → (2,1),(2,2)? (2,2) is not a tile; use (3,1) then left to (3,2)
  answers.build = [G, F, F, L, F, R, F, L, F, D];

  it('every mission has a known answer within its block limit', () => {
    for (const m of m1l1Missions) {
      const answer = answers[m.id]!;
      const run = runRover(program(answer), m.map, m.build ? Infinity : m.maxBlocks);
      expect(run.miss, m.id).toBeNull();
      expect(run.passed, m.id).toBe(true);
      if (!m.build) expect(answer.length, m.id).toBeLessThanOrEqual(m.maxBlocks);
    }
  });

  it('the build mission takes either dock', () => {
    const m = mission('build');
    expect(runRover(program([G, F, F, R, F, F, D]), m.map).passed).toBe(false); // (2,-1) then (2,-2) is off the path
    expect(runRover(program([G, F, F, R, F, L, F, F, D]), m.map)).toMatchObject({ passed: true, end: [4, -1] });
  });

  it('the fix-it starter fails and shows where it went wrong', () => {
    const m = mission('fix');
    const run = runRover(program(m.starter), m.map);
    expect(run).toMatchObject({ passed: false, miss: 'off-path' });
    expect(run.steps.at(-1)!.did).toBe('bump');
  });

  it('names each kind of miss', () => {
    const m = mission('straight');
    expect(runRover(program([F, F, F, F, D]), m.map).miss).toBe('no-flag');
    expect(runRover(program([G, F, F, D]), m.map).miss).toBe('dropped-early');
    expect(runRover(program([G, F, F, F]), m.map).miss).toBe('not-at-dock');
    expect(runRover(program([G, F, F, F, F]), m.map).miss).toBe('no-drop');
    expect(runRover(program([G, F, F, F, F, F, D]), m.map).miss).toBe('off-path');
    // A right route with two wasted turns: 8 blocks against a limit of 6.
    expect(runRover(program([G, L, R, F, F, F, F, D]), m.map, 6).miss).toBe('too-many');
  });

  it('runs only the flag stack: a loose block never moves the Rover', () => {
    const m = mission('straight');
    const run = runRover(program([G, F, F, F, F, D], [F, F]), m.map);
    expect(run.passed).toBe(true);
    expect(flagStacks(program([G, F], [F])).blocks).toBe(2);
  });

  it('a second run starts again from the start tile', () => {
    const m = mission('straight');
    runRover(program([G, F, F]), m.map);
    expect(runRover(program([G, F, F, F, F, D]), m.map).passed).toBe(true);
  });

  it('check ids are the mission ids, build last', () => {
    expect(marsCheckIds('mars-m1l1')).toEqual(['straight', 'turn', 'zigzag', 'fix', 'build']);
  });

  it('every mission has Thai and English words', () => {
    for (const m of m1l1Missions) for (const lang of ['en', 'th'] as const) {
      expect(m.copy[lang].title.length).toBeGreaterThan(5);
      expect(m.copy[lang].goal.length).toBeGreaterThan(5);
    }
  });
});
