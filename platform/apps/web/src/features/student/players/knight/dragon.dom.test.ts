// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CUE_EVENT } from '@algorithmics/course-sdk';
import { intros } from '../../intro/introMemory';
import { player } from '../grid';
import { dragonTasks, DRAGON_VERSION } from './tasks-dragon';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HOLD_TICK_MS } from './gameFeel';
import { FLARE_MS, TORCH_MS } from '../../stage-kit/dragonMotion';

let root: Root;
let host: HTMLDivElement;
const onRun = vi.fn(), onComplete = vi.fn(), onProgress = vi.fn();
const cues: unknown[] = [];
const sound = (event: Event) => cues.push((event as CustomEvent).detail);
const get = (selector: string) => document.querySelector<HTMLButtonElement>(selector)!;
const click = async (selector: string) => act(async () => get(selector).click());
const key = (name: string) => `.kit-move-key[data-key="${name}"]`;
const wait = async (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const queue = () => JSON.parse(onProgress.mock.lastCall![0].code).queue;
const draft = (n: number, queue: string[] = []) => JSON.stringify({ version: 1, complete: dragonTasks.slice(0, n - 1).map(t => t.id), queue });
const mount = async (locale: 'th' | 'en', initialCode: string, initialCompleted = false) => {
  root = createRoot(host);
  await act(async () => root.render(createElement(player.Player, {
    slug: 'ck-l8', locale, initialCode, initialCompleted, onProgress, onComplete, onRun,
    onHint: vi.fn(), onPredict: vi.fn(), note: '', onNoteChange: vi.fn(),
  } as never)));
  expect(get('[data-tower] .kit-grid')).toBeTruthy();
};
const press = async (name: string, type: string, y: number) => {
  await act(async () => { get(key(name)).dispatchEvent(new PointerEvent(type, {
    bubbles: true, cancelable: true, pointerType: 'touch', pointerId: 1, isPrimary: true, clientX: 325, clientY: y,
  })); });
};
const drop = async (name: string, steps: number) => {
  get('.kit-program').getBoundingClientRect = () => new DOMRect(0, 0, 350, 100);
  await press(name, 'pointerdown', 400);
  await press(name, 'pointermove', 200);
  await press(name, 'pointermove', 50);
  await wait(HOLD_TICK_MS * (steps - 1));
  expect(get('.ck-frost-count').textContent).toBe('×' + steps);
  await press(name, 'pointerup', 50);
  await act(async () => { get(key(name)).dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 })); });
};
const intro = async (name: string) => {
  expect(get('.intro-cutscene').dataset.feature).toBe(name);
  await act(async () => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' })); });
  expect(onProgress).not.toHaveBeenCalled();
  await click('.intro-next'); await click('.intro-next');
  expect(get('.intro-coach').dataset.feature).toBe(name);
};
beforeEach(() => {
  vi.useFakeTimers(); vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); vi.clearAllMocks();
  cues.length = 0; window.addEventListener(CUE_EVENT, sound);
  for (const id of ['repeat','crab','hearth']) intros.forget('guest', 'ck.tower-' + id);
  host = document.body.appendChild(document.createElement('div'));
});
afterEach(async () => {
  await act(async () => root.unmount()); host.remove();
  window.removeEventListener(CUE_EVENT, sound);
  delete document.documentElement.dataset.motion;
  vi.unstubAllGlobals(); vi.useRealTimers();
});
const play = () => click('.kit-program-play');
const clear = () => click('.kit-program-clear');

const plan = async (index: number) => {
  for (const item of dragonTasks[index].program) {
    if (typeof item === 'string') await click(key(item));
    else await drop(item.tap, item.times);
  }
  expect(queue()).toEqual(dragonTasks[index].program);
};

it.each(['th', 'en'] as const)('teaches repeat then fire-crab contact, queue and torch timing (%s)', async locale => {
  await mount(locale, draft(1));
  await intro('ck.tower-repeat');
  const style = document.createElement('style');
  style.textContent = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../grid.css'), 'utf8');
  host.append(style);
  expect(getComputedStyle(get('.kit-gamezone-scene')).gridTemplateRows).toBe('auto minmax(0, 1fr)');
  expect(getComputedStyle(get('.kit-gamezone-header')).gridArea).toBe('1 / 1');
  expect(getComputedStyle(get('.kit-gamezone-board-slot')).gridArea).toBe('2 / 1');
  expect(get('.kit-gamezone-board-slot .kit-program')).toBeNull();
  expect(get('.ck-idea').textContent).toContain('6');
  await drop('right', 6);
  expect(get('.intro-coach')).toBeNull();
  await act(async () => root.unmount());
  onProgress.mockClear();
  await mount(locale, draft(4));
  await intro('ck.tower-crab');
  await click(key('torch')); await play();
  expect(get('[data-step=wrong]')).toBeTruthy();
  expect(get('.intro-coach')).toBeTruthy();
  await clear(); await drop('right', 4); await play(); await wait(1100);
  expect(host.textContent).toContain(locale === 'th' ? 'ปูไฟขวาง' : 'Fire crab ahead');
  await clear(); await plan(3); await play();
  await wait(3 * 360 + FLARE_MS - 1);
  expect(get('[data-kind=crab]')).toBeTruthy();
  expect(get('.intro-coach')).toBeTruthy();
  await wait(1);
  expect(get('[data-kind=crab]')).toBeNull();
  expect(get('.intro-coach')).toBeNull();
  expect(get('.ck-stage-wrap').dataset.feel).toBe('medium');
  expect(cues.filter(c => c === 'clack')).toHaveLength(1);
  await wait(TORCH_MS - FLARE_MS + 2000);
  await click('.ck-after [data-main]');
  expect(get('.intro-cutscene')).toBeNull();
});

it.each([FLARE_MS - 5, FLARE_MS + 100])('cancels Torch at %i ms without a stale sound, state or win', async delay => {
  await mount('en', draft(4)); await click('.intro-skip');
  await plan(3); await play(); await wait(1080 + delay);
  await click('.ck-actions button');
  expect(get('.ck-stage-wrap').dataset.feel).toBeUndefined();
  expect(get('.ck-stage-wrap').dataset.tower).toBe('rest');
  const count = cues.length;
  await wait(5000);
  expect(cues).toHaveLength(count);
  expect(get('.ck-after')).toBeNull();
  expect(get('[data-kind=crab]')).toBeTruthy();
  expect(get('.ck-stage-wrap').dataset.feel).toBeUndefined();
  expect(queue()).toEqual([]);
  expect(onRun).not.toHaveBeenCalled();
});

it('dock holds cap at 12; interrupted drags leave the queue unchanged', async () => {
  await mount('en', draft(1)); await click('.intro-skip');
  await press('right', 'pointerdown', 400); await wait(15 * HOLD_TICK_MS);
  expect(get('.ck-frost-count').textContent).toBe('×12');
  await press('right', 'pointerup', 400);
  await click(key('right'));
  expect(queue()).toEqual([{ tap: 'right', times: 12 }]);
  await press('left', 'pointerdown', 400); await press('left', 'pointermove', 200);
  await press('left', 'pointercancel', 200); await wait(700);
  expect(onProgress).toHaveBeenCalledTimes(1);
});

it('plays every tower step from an empty draft and awards once across restart, reload and replay', async () => {
  const reload = async (done: boolean) => {
    const saved = onProgress.mock.lastCall![0].code;
    await act(async () => root.unmount());
    await mount('th', saved, done);
  };
  await mount('th', draft(1));
  for (const [index, task] of dragonTasks.entries()) {
    const flat = [4, 5, 6, 7, 10, 11].includes(index + 1);
    expect(!!get('[data-theme-id="ck-dragon-tower"]'), task.id).toBe(!flat);
    if (flat) {
      expect(get('.stage-kit')).toBeNull();
      expect(get('.kit-grid [data-kind=crab] img')).toBeTruthy();
    }
    if (index === 0 || index === 3) await click('.intro-skip');
    if (index === 11) {
      expect(get('.intro-cutscene').dataset.feature).toBe('ck.tower-hearth');
      await click('.intro-next'); await click('.intro-next');
      await drop('right', 12); await play(); await wait(2700);
      expect(get('[data-step=wrong]')).toBeTruthy();
      expect(onComplete).not.toHaveBeenCalled();
      await clear();
    }
    await plan(index);
    if (index === 11) {
      await reload(false);
      expect(queue()).toEqual(task.program);
      await click('.intro-next'); await click('.intro-next');
    }
    await play(); await wait(6800);
    const saved = JSON.parse(onProgress.mock.lastCall![0].code);
    expect(saved.complete).toEqual(dragonTasks.slice(0, index + 1).map(item => item.id));
    expect(saved.stars[task.id]).toBe(3);
    if (index < 11) await click('.ck-after [data-main]');
  }
  expect(cues.filter(c => c === 'row')).toHaveLength(1);
  const finish = get('.ck-after [data-main]');
  await act(async () => { finish.click(); finish.click(); });
  expect(onRun).toHaveBeenCalledTimes(1);
  expect(onComplete).toHaveBeenCalledTimes(1);
  const proof = onComplete.mock.calls[0][0];
  expect(proof).toMatchObject({ lessonId: 'ck-l8', contentVersion: DRAGON_VERSION, passed: true });
  expect(proof.checks.map((c: { id: string }) => c.id)).toEqual(dragonTasks.map(t => t.id));
  await click('.ck-after button:last-child');
  expect(get('[data-kind=crab]')).toBeTruthy();
  await reload(true);
  expect(get('.intro-cutscene')).toBeNull();
  document.documentElement.dataset.motion = 'calm';
  await plan(11); await play(); await wait(200);
  expect(get('.ck-after')).toBeTruthy();
  expect(get('.ck-after [data-main]')).toBeNull();
  expect(onRun).toHaveBeenCalledTimes(1);
  expect(onComplete).toHaveBeenCalledTimes(1);
}, 20000);
