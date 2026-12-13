import { describe, expect, it } from 'vitest';
import { flagStacks, runRover, starterBlocks } from '../blocks/rover.ts';
import { m1l4Missions } from './m1l4.ts';
import { marsLessons, marsCheckIds } from './m1l1.ts';
import type { BlockProgram } from '../blocks/run.ts';

type Saved = { type: string; fields?: { TIMES: number }; x?: number; y?: number; inputs?: Record<string, unknown>; next?: { block: Saved } };
type Step = string | { touch: Step[] } | { times: number };
// A touch hat in saved form: its DO input holds the inner chain.
const saved = (steps: readonly Step[]): Saved | undefined => steps.length ? savedOne(steps[0]!, steps.slice(1)) : undefined;
const savedOne = (step: Step, rest: readonly Step[]): Saved => typeof step === 'string'
  ? { type: step, ...(rest.length ? { next: { block: saved(rest)! } } : {}) }
  : 'times' in step ? { type: 'rover_repeat', fields: { TIMES: step.times }, inputs: { STACK: { block: { type: 'rover_forward' } } }, ...(rest.length ? { next: { block: saved(rest)! } } : {}) }
  : { type: 'rover_touch', inputs: { DO: saved(step.touch) ? { block: saved(step.touch)! } : undefined }, ...(rest.length ? { next: { block: saved(rest)! } } : {}) };
const program = (...stacks: readonly Step[][]): BlockProgram =>
  ({ blocks: { languageVersion: 0, blocks: stacks.map((s, i) => ({ ...saved(s)!, x: 0, y: i * 100 })) } }) as BlockProgram;
const G: Step = 'rover_flag', F: Step = 'rover_forward', L: Step = 'rover_left', R: Step = 'rover_right', D: Step = 'rover_drop';
const touch = (body: Step[]) => ({ touch: body });
const mission = (id: string) => m1l4Missions.find(m => m.id === id)!;
const run = (steps: Step[][], id: string) => {
  const m = mission(id);
  return runRover(program(...steps), m.map, m.maxBlocks, { requireEvent: m.requiresEvent, minEvents: m.minEvents });
};

describe('Mars M1L4 missions', () => {
  it('every mission has a known answer within its block limit and fires its events', () => {
    const answers: Record<string, Step[][]> = {
      'signal-drop': [[G, F, F], [touch([D])]],
      'signal-twice': [[G, { times: 8 }, D], [touch([L])]],
      'signal-turn': [[G, { times: 10 }, D], [touch([R])]],
      'signal-fix': [[G, F, F, L, F, F, R, F, F], [touch([D])]],
      'build-events': [[G, { times: 7 }, D], [touch([R, F, L])]],
    };
    for (const m of m1l4Missions) {
      const result = run(answers[m.id]!, m.id);
      expect(result.miss, m.id).toBeNull();
      expect(result.passed, m.id).toBe(true);
      expect(result.events, m.id).toBeGreaterThanOrEqual(m.minEvents ?? 1);
    }
  });

  it('the touch event fires once per beacon the Rover steps on', () => {
    expect(run([[G, F, F], [touch([D])]], 'signal-drop').events).toBe(1);
    const twice = run([[G, { times: 8 }, D], [touch([L])]], 'signal-twice');
    expect(twice.events).toBe(2);
    expect(twice.steps.filter(s => s.did === 'touch').map(s => s.touched)).toEqual([1, 2]);
    // The event fires exactly when the Rover arrives on the beacon tile.
    expect(twice.steps.filter(s => s.did === 'touch').map(s => s.at)).toEqual([[3, 0], [3, 2]]);
  });

  it('an event turn changes the direction the flag stack drives next', () => {
    const turned = run([[G, { times: 10 }, D], [touch([R])]], 'signal-turn');
    expect(turned).toMatchObject({ passed: true, end: [0, -2], facing: 'n' });
    expect(turned.steps.map(s => s.facing)).toContain('s');
  });

  it('reaching the dock without an event is refused with no-event', () => {
    const m = mission('signal-drop');
    const result = runRover(program([G, F, F, D]), m.map, m.maxBlocks, { requireEvent: true });
    expect(result).toMatchObject({ passed: false, miss: 'no-event', events: 0 });
    expect(result.end).toEqual([2, 0]); // the flag alone does drive it onto the dock
  });

  it('the fix starter reaches the dock but has no event, and the fix passes', () => {
    const m = mission('signal-fix');
    const starter = runRover(program(m.starter as string[]), m.map, m.maxBlocks, { requireEvent: true });
    expect(starter).toMatchObject({ passed: false, miss: 'no-event', events: 0 });
    expect(starter.end).toEqual([4, 2]);
    expect(run([[G, F, F, L, F, F, R, F, F], [touch([D])]], 'signal-fix').passed).toBe(true);
  });

  it('a mission that asks for two events fails on one', () => {
    const m = mission('signal-twice');
    const noHat = runRover(program([G, { times: 3 }, L, { times: 2 }, L, { times: 3 }, D]), m.map, m.maxBlocks, { minEvents: m.minEvents });
    expect(noHat.events).toBe(0);
    expect(noHat.miss).toBe('no-event');
    const oneHat = run([[G, { times: 8 }, D], [touch([L])]], 'signal-twice');
    expect(oneHat.events).toBe(2);
    expect(oneHat.passed).toBe(true);
    // Raise the bar to three and the same passing program fails: the rule counts real events.
    expect(runRover(program([G, { times: 8 }, D], [touch([L])]), m.map, m.maxBlocks, { minEvents: 3 }).miss).toBe('no-event');
  });

  it('an event stack cannot re-trigger itself into an endless loop', () => {
    // The touch handler drives forward onto the next beacon; the guard stops it re-entering.
    const result = run([[G, F, F, F], [touch([L, F, F])]], 'signal-twice');
    expect(result.events).toBeGreaterThanOrEqual(1);
    expect(result.error).toBeUndefined();
  });
  it('flagStacks keeps both hats and hoists the touch stack first', () => {
    const { program: kept, blocks, flags } = flagStacks(program([G, F, D], [touch([D])]));
    const tops = (kept as { blocks: { blocks: { type: string }[] } }).blocks.blocks;
    expect(tops.map(b => b.type)).toEqual(['rover_touch', 'rover_flag']);
    expect(flags).toBe(1);
    expect(blocks).toBe(4); // flag + forward + drop, and the touch hat + its drop
  });

  it('a loose block still never runs, and the starter loads as saved JSON', () => {
    expect(runRover(program([G, F, F, D], [F]), mission('signal-drop').map).passed).toBe(true);
    const { blocks } = starterBlocks(mission('signal-fix').starter);
    expect((blocks.blocks[0] as { type: string }).type).toBe('rover_flag');
  });

  it('check ids are the mission ids and every mission has Thai and English words', () => {
    expect(marsCheckIds('mars-m1l4')).toEqual(['signal-drop', 'signal-twice', 'signal-turn', 'signal-fix', 'build-events']);
    expect(marsLessons['mars-m1l4'].missions).toHaveLength(5);
    for (const m of m1l4Missions) for (const lang of ['en', 'th'] as const) {
      expect(m.copy[lang].title.length).toBeGreaterThan(5);
      expect(m.copy[lang].goal.length).toBeGreaterThan(5);
      expect(m.copy[lang].coach.length).toBeGreaterThan(5);
    }
  });
});
