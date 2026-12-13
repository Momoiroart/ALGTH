import { describe, expect, it } from 'vitest';
import { runRover, flagStacks, starterBlocks, type RoverBlock } from '../blocks/rover.ts';
import { m1l1Missions, marsCheckIds } from './m1l1.ts';
import type { BlockProgram } from '../blocks/run.ts';

type Saved = { type: string; x?: number; y?: number; next?: { block: Saved } };
const chain = (types: readonly string[]): Saved | undefined => types.length
  ? { type: types[0]!, ...(types.length > 1 ? { next: { block: chain(types.slice(1))! } } : {}) } : undefined;
const program = (...stacks: (readonly string[])[]): BlockProgram =>
  ({ blocks: { languageVersion: 0, blocks: stacks.map((s, i) => ({ ...chain(s)!, x: 0, y: i * 100 })) } }) as BlockProgram;
const F: RoverBlock = 'rover_forward', L: RoverBlock = 'rover_left', R: RoverBlock = 'rover_right', D: RoverBlock = 'rover_drop', G: RoverBlock = 'rover_flag';
const mission = (id: string) => m1l1Missions.find(m => m.id === id)!;
/** A mission's starter as saved Blockly JSON (starters may now hold a repeat block with its own body). */
const starter = (id: string) => starterBlocks(mission(id).starter) as unknown as BlockProgram;

describe('Mars M1L1 missions', () => {
  const answers: Record<string, RoverBlock[]> = {
    straight: [G, F, F, F, F, D],
    turn: [G, F, F, F, L, F, F, D],
    zigzag: [G, F, F, L, F, F, R, F, F, L, F, R, F, D],
    fix: [G, F, F, L, F, F, L, F, F, D],
    build: [G, F, F, L, F, F, R, F, F, D],
  };

  it('every mission has a known answer within its block limit', () => {
    for (const m of m1l1Missions) {
      const answer = answers[m.id]!;
      const run = runRover(program(answer), m.map, m.maxBlocks);
      expect(run.miss, m.id).toBeNull();
      expect(run.passed, m.id).toBe(true);
      expect(answer.length, m.id).toBeLessThanOrEqual(m.maxBlocks);
    }
  });

  it('the build mission takes either dock', () => {
    const m = mission('build');
    expect(runRover(program([G, F, F, R, F, F, F, D]), m.map).passed).toBe(false); // third step south leaves the lane
    expect(runRover(program([G, F, F, R, F, F, L, F, F, F, L, F, D]), m.map)).toMatchObject({ passed: true, end: [5, -1] });
  });

  it('the fix-it starter fails and shows where it went wrong', () => {
    const m = mission('fix');
    const run = runRover(starter('fix'), m.map);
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
