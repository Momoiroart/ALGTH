import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { runProgram } from '../blocks/program.ts';
import { num, program, set, spriteSamples } from '../blocks/samples.ts';
import type { BlockProgram } from '../blocks/run.ts';
import type { PyRunnerStep } from './types.ts';
import { hkicoIsland, islandCopy, islandFrame } from './islands-hkico.ts';

const route = program(['x position'], set('x position', num(999)),
  { type: 'sprite_go_to', inputs: { X: num(-12), Y: num(7) } },
  { type: 'sprite_pen_down' },
  { type: 'sprite_change_x', inputs: { DX: num(20) } },
  { type: 'sprite_change_y', inputs: { DY: num(-4) } });
const result = runProgram(JSON.stringify(route), '', 'scratch', true);

describe('HKICO presentation registry', () => {
  it('is explicit and does not turn unknown or prototype names into lessons', () => {
    expect(hkicoIsland('hkico-sc1-l1')?.mechanic).toBe('coordinates');
    for (const id of ['unknown', 'hkico-sc1-l2', 'constructor', 'toString', '__proto__']) {
      expect(hkicoIsland(id)).toBeUndefined();
    }
  });
  it('has both languages for teaching, locked, loading and recovery states, without assessment fields', () => {
    const island = hkicoIsland('hkico-sc1-l1')!;
    expect(Object.keys(island).sort()).toEqual(['code', 'learn', 'locked', 'mechanic', 'mission', 'title']);
    expect(Object.keys(island.code!).sort()).toEqual(['fix', 'write']);
    for (const locale of ['en', 'th'] as const) {
      for (const key of ['title', 'mission', 'locked', 'learn'] as const) expect(island[key][locale].length).toBeGreaterThan(10);
      // C2 code-step story lines: plain story only, no numbers (no target or answer leaks into the island copy).
      for (const mode of ['fix', 'write'] as const) {
        expect(island.code![mode][locale].length).toBeGreaterThan(10);
        expect(island.code![mode][locale]).not.toMatch(/\d/);
      }
      expect(Object.keys(islandCopy[locale])).toEqual(Object.keys(islandCopy.en));
      expect(Object.values(islandCopy[locale]).every(value => value.length > 0)).toBe(true);
    }
    expect(island.learn.en).toContain('does not pass');
    expect(island.locked.th).toContain('ตรวจคำตอบ');
  });
});

describe('exact runtime frame selection', () => {
  it('uses sprite frames even when learner variables shadow coordinate labels', () => {
    expect(result.kind).toBe('ok');
    const steps = result.steps!;
    const frames = result.frames!;
    expect(steps.at(-1)?.vars['x position']).toBe('999');
    expect(islandFrame(frames, steps, steps, steps.length - 1)?.sprite).toMatchObject({ x: 8, y: 3 });
    expect(islandFrame(frames, steps, steps, 0)?.sprite).toMatchObject({ x: 0, y: 0 });
    // Frame 1 is before go-to; frame 2 is before pen-down, after go-to.
    expect(islandFrame(frames, steps, steps, 1)?.sprite).toMatchObject({ x: 0, y: 0 });
    expect(islandFrame(frames, steps, steps, 2)?.sprite).toMatchObject({ x: -12, y: 7 });
  });
  it('rewinds to the original path snapshots, including pen and loop turns', () => {
    for (const sample of spriteSamples) {
      const run = runProgram(JSON.stringify(sample.program), '', 'scratch', true);
      expect(run.kind).toBe('ok');
      const snapshots = JSON.stringify(run.frames);
      for (let at = run.steps!.length - 1; at >= 0; at--) {
        expect(islandFrame(run.frames!, run.steps!, run.steps!, at)).toBe(run.frames![at]);
      }
      expect(JSON.stringify(run.frames)).toBe(snapshots);
      expect(run.frames![0].strokes).toEqual([]);
      expect(run.frames![0].walks).toEqual([[[0, 0]]]);
      expect(run.frames!.at(-1)?.sprite).toMatchObject(sample.end);
    }
    expect(result.frames!.at(-1)!.strokes.length).toBeGreaterThan(0);
    expect(result.frames![0].strokes).toEqual([]);
  });
  it.each([-1, 0.5, NaN, Infinity, result.steps!.length])('rejects invalid index %s', at => {
    expect(islandFrame(result.frames!, result.steps!, result.steps!, at)).toBeUndefined();
  });
  it('fails closed for missing frames, a different count or line sequence', () => {
    expect(islandFrame(result.frames!.slice(1), result.steps!, result.steps!, 0)).toBeUndefined();
    expect(islandFrame(result.frames!, result.steps!, result.steps!.slice(1), 0)).toBeUndefined();
    const different = result.steps!.map((step, i) => i === 1 ? { ...step, line: 99 } : step);
    expect(islandFrame(result.frames!, result.steps!, different, 0)).toBeUndefined();
    expect(islandFrame([], [], [], 0)).toBeUndefined();
  });
  it('aligns the existing public Learn runner with its real block runtime (no private key imports)', () => {
    const programs = JSON.parse(readFileSync(new URL('./hkico-sc1-l1.programs.json', import.meta.url), 'utf8')) as Record<string, { blocks: BlockProgram }>;
    const runners = JSON.parse(readFileSync(new URL('./hkico-sc1-l1.runner.json', import.meta.url), 'utf8')) as Record<string, PyRunnerStep[]>;
    const run = runProgram(JSON.stringify(programs.place.blocks), '', 'scratch', true);
    expect(run.kind).toBe('ok');
    expect(run.traceCut).toBe(false);
    expect(run.frames).toHaveLength(runners.place.length);
    runners.place.forEach((step, at) => {
      const frame = islandFrame(run.frames!, run.steps!, runners.place, at);
      expect(frame).toBeDefined();
      expect(frame?.sprite.x).toBe(Number(step.vars['x position']));
      expect(frame?.sprite.y).toBe(Number(step.vars['y position']));
      expect(frame?.sprite.direction).toBe(Number(step.vars.direction));
    });
  });
});
