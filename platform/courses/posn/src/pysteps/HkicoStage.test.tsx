// Component contract only: fake DOM and renderer stub, not a visual/3D/Lite gate.
import { document as page, find, reactProps, removeDom, resetDom, settle } from '../scratch-dom.test-helper.ts';
import { act, createElement } from 'react';
import { flushSync } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { num, program } from '../blocks/samples.ts';
import type { Locale } from '../types.ts';
import type { BlockRunResult } from '../blocks/program.ts';
import type { IslandReplay } from './HkicoStage.tsx';

vi.mock('../blocks/Stage3DSlot.tsx', async () => {
  const { createElement } = await import('react');
  return { DesertStage: (props: object) => createElement('div', { 'data-testid': 'stage-contract', ...props }) };
});
vi.mock('../blocks/SpriteStage.tsx', async () => {
  const { createElement } = await import('react');
  return { SpriteStage: (props: object) => createElement('div', { 'data-testid': 'flat-stage-contract', ...props }) };
});
vi.mock('../blocks/program.ts', async importOriginal => {
  const actual = await importOriginal<typeof import('../blocks/program.ts')>();
  return { ...actual, runProgram: vi.fn(actual.runProgram) };
});
const actual = await vi.importActual<typeof import('../blocks/program.ts')>('../blocks/program.ts');
const { runProgram } = await import('../blocks/program.ts');
const { HkicoStage } = await import('./HkicoStage.tsx');
const { islandCopy, hkicoIsland } = await import('./islands-hkico.ts');
const blocks = program([], { type: 'sprite_change_x', inputs: { DX: num(13) } }, { type: 'sprite_change_y', inputs: { DY: num(-8) } });
const run = actual.runProgram(JSON.stringify(blocks), '', 'scratch', true);
const replay = { program: blocks, steps: run.steps!, at: 0 };
let root: Root | undefined;
const render = async (next?: IslandReplay, locale: Locale = 'en', lesson = 'hkico-sc1-l1') => {
  root ??= createRoot(page.body.appendChild(page.createElement('div')) as unknown as HTMLElement);
  await act(async () => { root!.render(createElement(HkicoStage, { lesson, locale, replay: next })); await settle(); });
};
const stage = () => find(el => el.getAttribute('data-testid') === 'stage-contract');
beforeEach(() => { vi.mocked(runProgram).mockReset().mockImplementation(actual.runProgram); });
afterEach(async () => { await act(async () => root?.unmount()); root = undefined; resetDom(); });
afterAll(removeDom);

describe('HKICO stage presentation boundary', () => {
  it.each(['en', 'th'] as const)('does not execute or render a hidden route (%s)', async locale => {
    await render(undefined, locale);
    expect(runProgram).not.toHaveBeenCalled();
    expect(stage()).toBeNull();
    expect(page.body.textContent).toContain(hkicoIsland('hkico-sc1-l1')!.locked[locale]);
    expect(page.body.textContent).not.toContain('x:');
  });
  it('does nothing for an unregistered lesson even with a replay', async () => {
    await render(replay, 'en', 'unregistered');
    expect(runProgram).not.toHaveBeenCalled();
    expect(page.body.textContent).toBe('');
  });
  it.each(['hkico-bl1-l1', 'hkico-bl1-l4'])('draws no stage and runs nothing for the board island %s (C4)', async lesson => {
    expect(hkicoIsland(lesson)?.mechanic).toBe('board');
    await render(replay, 'th', lesson);
    await render({ ...replay, result: run, at: 2 }, 'en', lesson);
    expect(runProgram).not.toHaveBeenCalled();
    expect(page.body.textContent).toBe('');
  });
  it('forwards exact frames and ended state, rewinds without re-executing, and adds no goal or grading', async () => {
    await render(replay);
    expect(runProgram).toHaveBeenCalledTimes(1);
    expect(reactProps(stage()).run).toEqual(run.frames![0]);
    expect(reactProps(stage()).ended).toBe(false);
    expect(reactProps(stage()).goal).toBeUndefined();
    expect(reactProps(stage()).onCheck).toBeUndefined();
    await render({ ...replay, at: 2 });
    expect(reactProps(stage()).run).toEqual(run.frames![2]);
    expect(reactProps(stage()).ended).toBe(true);
    expect(page.body.textContent).toContain('x: 13, y: -8');
    await render({ ...replay, at: 1 }, 'th');
    expect(reactProps(stage()).run).toEqual(run.frames![1]);
    expect(reactProps(stage()).ended).toBe(false);
    expect(page.body.textContent).toContain(islandCopy.th.before);
    expect(runProgram).toHaveBeenCalledTimes(1);
    await render(replay);
    expect(page.body.textContent).not.toContain(islandCopy.en.change);
    await render();
    expect(stage()).toBeNull();
    expect(page.body.textContent).not.toContain('x:');
  });
  it.each(['error', 'cut', 'misaligned'] as const)('shows recovery instead of a successful route for %s', async fault => {
    const broken: BlockRunResult = fault === 'error' ? { ...run, kind: 'error', error: 'synthetic failure' }
      : fault === 'cut' ? { ...run, traceCut: true }
      : { ...run, steps: run.steps!.map(step => ({ ...step, line: 99 })) };
    vi.mocked(runProgram).mockReturnValueOnce(broken);
    await render(replay, 'th');
    expect(stage()).toBeNull();
    expect(page.body.textContent).toContain(islandCopy.th.unavailable);
  });
  it('uses the supplied authorized result by reference without executing again, including rewind', async () => {
    await render({ ...replay, result: run, at: 2 });
    expect(reactProps(stage()).run).toBe(run.frames![2]);
    expect(reactProps(stage()).ended).toBe(true);
    await render({ ...replay, result: run, at: 0 }, 'th');
    expect(reactProps(stage()).run).toBe(run.frames![0]);
    expect(reactProps(stage()).ended).toBe(false);
    expect(runProgram).not.toHaveBeenCalled();
    await render();
    expect(stage()).toBeNull();
    expect(page.body.textContent).not.toContain('x:');
  });
  it.each(['error', 'cut', 'misaligned'] as const)('does not rerun a supplied %s result to disguise failure', async fault => {
    const broken: BlockRunResult = fault === 'error' ? { ...run, kind: 'error', error: 'synthetic failure' }
      : fault === 'cut' ? { ...run, traceCut: true }
      : { ...run, steps: run.steps!.map(step => ({ ...step, line: 99 })) };
    await render({ ...replay, result: broken }, 'th');
    expect(stage()).toBeNull();
    expect(page.body.textContent).toContain(islandCopy.th.unavailable);
    expect(runProgram).not.toHaveBeenCalled();
  });
  it('cancels a pending public-run import when an authorized result replaces it', async () => {
    root = createRoot(page.body.appendChild(page.createElement('div')) as unknown as HTMLElement);
    await act(async () => {
      flushSync(() => root!.render(createElement(HkicoStage, { lesson: 'hkico-sc1-l1', locale: 'en', replay })));
      flushSync(() => root!.render(createElement(HkicoStage, { lesson: 'hkico-sc1-l1', locale: 'en', replay: { ...replay, result: run, at: 2 } })));
      await settle();
    });
    expect(runProgram).not.toHaveBeenCalled();
    expect(reactProps(stage()).run).toBe(run.frames![2]);
  });
  it('recovers from execution failure when a different public program is supplied', async () => {
    vi.mocked(runProgram).mockImplementationOnce(() => { throw new Error('synthetic'); });
    await render(replay);
    expect(page.body.textContent).toContain(islandCopy.en.unavailable);
    const next = program([], { type: 'sprite_change_x', inputs: { DX: num(4) } });
    const nextRun = actual.runProgram(JSON.stringify(next), '', 'scratch', true);
    await render({ program: next, steps: nextRun.steps!, at: 1 });
    expect(reactProps(stage()).run.sprite.x).toBe(4);
  });
  it('cancels the import continuation when authorization is removed before it resolves', async () => {
    root = createRoot(page.body.appendChild(page.createElement('div')) as unknown as HTMLElement);
    await act(async () => {
      flushSync(() => root!.render(createElement(HkicoStage, { lesson: 'hkico-sc1-l1', locale: 'en', replay })));
      flushSync(() => root!.render(createElement(HkicoStage, { lesson: 'hkico-sc1-l1', locale: 'en' })));
      await settle();
    });
    expect(runProgram).not.toHaveBeenCalled();
    expect(stage()).toBeNull();
  });
  it.each(['en', 'th'] as const)('keeps the desert for sc1-l1 and, from Q5, sc1-l2, and reads direction for the other Scratch islands (C3, %s)', async locale => {
    const flat = () => find(el => el.getAttribute('data-testid') === 'flat-stage-contract');
    await render({ ...replay, result: run, at: 2 }, locale);
    expect(stage()).not.toBeNull(); expect(flat()).toBeNull();
    expect(page.body.textContent).not.toContain(islandCopy[locale].direction);
    // Q5 (Owner 10 Nov 07:00, 26a, one lesson at a time): sc1-l2 (dock) and sc1-l3 (path) join the desert, their worlds
    // still passed on (sand compass, glowing stones); sc1-l4 keeps its flat stage until its own go.
    for (const [lesson, world, desert] of [['hkico-sc1-l2', 'dock', true], ['hkico-sc1-l3', 'path', true], ['hkico-sc1-l4', 'fireflies', false]] as const) {
      await render({ ...replay, result: run, at: 2 }, locale, lesson);
      const own = desert ? stage : flat, other = desert ? flat : stage;
      expect(other()).toBeNull();
      expect(reactProps(own()).world).toBe(world);
      expect(reactProps(own()).run).toBe(run.frames![2]);
      expect(reactProps(own()).ended).toBe(true);
      expect(reactProps(own()).vars).toBe(replay.steps[2].vars);
      // No goal, step (fireflies or lantern targets) or check reaches the island's stage.
      for (const key of ['goal', 'step', 'done', 'cheer', 'onCheck']) expect(reactProps(own())[key]).toBeUndefined();
      expect(page.body.textContent).toContain(hkicoIsland(lesson)!.mission[locale]);
      expect(page.body.textContent).toContain(`${islandCopy[locale].direction}90`);
      await render(undefined, locale, lesson);
      expect(own()).toBeNull();
      expect(page.body.textContent).toContain(hkicoIsland(lesson)!.locked[locale]);
    }
    expect(runProgram).not.toHaveBeenCalled();
  });
  it('cancels the import continuation on unmount', async () => {
    root = createRoot(page.body.appendChild(page.createElement('div')) as unknown as HTMLElement);
    await act(async () => {
      flushSync(() => root!.render(createElement(HkicoStage, { lesson: 'hkico-sc1-l1', locale: 'en', replay })));
      root!.unmount(); root = undefined;
      await settle();
    });
    expect(runProgram).not.toHaveBeenCalled();
  });
});
