// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CUE_EVENT } from '@algorithmics/course-sdk';
import { intros } from '../../intro/introMemory';
import { player } from '../grid';
import { castleTasks, CASTLE_VERSION } from './tasks-castle';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HOLD_TICK_MS } from './gameFeel';
import { KEY_AT, OPEN_AT, CASTLE_BEAT_MS } from '../../stage-kit/castleMotion';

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
const draft = (n: number, queue: string[] = []) => JSON.stringify({ version: 1, complete: castleTasks.slice(0, n - 1).map(t => t.id), queue });
const mount = async (locale: 'th' | 'en', initialCode: string, initialCompleted = false) => {
  root = createRoot(host);
  await act(async () => root.render(createElement(player.Player, {
    slug: 'ck-l7', locale, initialCode, initialCompleted, onProgress, onComplete, onRun,
    onHint: vi.fn(), onPredict: vi.fn(), note: '', onNoteChange: vi.fn(),
  } as never)));
  expect(get('[data-theme-id="ck-castle"]')).toBeTruthy();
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
  intros.forget('guest', 'ck.castle-keys');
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

const held = () => get('.ck-key-count > [aria-hidden]').textContent;
const doors = () => host.querySelectorAll('[data-kind=lock]').length;
const keys = () => host.querySelectorAll('[data-kind=key]').length;

it.each(['en', 'th'] as const)('teaches pickup then unlock in %s and keeps the queue outside the board', async locale => {
  await mount(locale, draft(1));
  expect(get('.intro-cutscene').textContent).toContain(locale === 'th' ? 'กุญแจ' : 'key');
  await intro('ck.castle-keys');
  const style = document.createElement('style');
  style.textContent = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../grid.css'), 'utf8');
  host.append(style);
  expect(getComputedStyle(get('.kit-gamezone-scene')).gridTemplateRows).toBe('auto minmax(0, 1fr)');
  expect(getComputedStyle(get('.kit-gamezone-header')).gridArea).toBe('1 / 1');
  expect(getComputedStyle(get('.kit-gamezone-board-slot')).gridArea).toBe('2 / 1');
  expect(get('.kit-gamezone-board-slot .kit-program')).toBeNull();
  expect(held()).toBe('0');
  await drop('right', 6);
  expect(queue()).toEqual(castleTasks[0].program);
  expect(onProgress).toHaveBeenCalledTimes(1);
  await play();
  await wait(360 + KEY_AT - 1);
  expect(keys()).toBe(1);
  await wait(1);
  expect(held()).toBe('1');
  expect(keys()).toBe(0);
  expect(get('.intro-coach').textContent).toContain(locale === 'th' ? 'ได้กุญแจ' : 'have a key');
  expect(cues).toContain('pick');
  await wait(3 * 360 + CASTLE_BEAT_MS - KEY_AT + OPEN_AT - 1);
  expect(doors()).toBe(1);
  await wait(1);
  expect(doors()).toBe(0);
  expect(held()).toBe('0');
  expect(get('.intro-coach')).toBeNull();
  expect(get('.ck-stage-wrap').dataset.feel).toBe('medium');
  expect(cues).toContain('clack');
  await wait(1500);
  await click('.ck-after [data-main]');
  expect(get('.intro-cutscene')).toBeNull();
  expect(onRun).not.toHaveBeenCalled();
});

it.each([510, 680, 2200, 2550])('restart at %i ms cancels key and door timers', async ms => {
  await mount('en', draft(1));
  await click('.intro-skip'); await drop('right', 6); await play(); await wait(ms);
  await click('.ck-actions button');
  const count = cues.length;
  await wait(4500);
  expect(cues).toHaveLength(count);
  expect([keys(), doors(), held()]).toEqual([1, 1, '0']);
  expect(get('.ck-after')).toBeNull();
  expect(queue()).toEqual([]);
});

it('taps and a held dock key revisit the same floor without collecting or spending a second time', async () => {
  await mount('en', draft(1));
  await click('.intro-skip');
  await press('right', 'pointerdown', 400); await wait(HOLD_TICK_MS); await press('right', 'pointerup', 400);
  await click(key('right'));
  expect(queue()).toEqual([{ tap: 'right', times: 2 }]);
  for (const name of ['left', 'right', 'right', 'right', 'right', 'left', 'right', 'right']) await click(key(name));
  await play(); await wait(6000);
  expect(cues.filter(c => c === 'pick')).toHaveLength(1);
  expect(cues.filter(c => c === 'clack')).toHaveLength(1);
  expect(get('.ck-after')).toBeTruthy();
});

it('finale: step into a gap, fix, pass three locks, finish once, reset, reload and win again', async () => {
  await mount('th', draft(12));
  await intro('ck.castle-keys');
  await click(key('down')); await play();
  expect(get('[data-step=wrong]')).toBeTruthy();
  expect(get('.intro-coach')).toBeTruthy();
  expect(onComplete).not.toHaveBeenCalled();
  await clear();
  const plan = async () => { await drop('right', 8); await drop('down', 2); };
  await plan();
  expect(queue()).toEqual(castleTasks[11].program);
  await play(); await wait(8200);
  expect([keys(), doors(), held()]).toEqual([0, 0, '0']);
  expect(cues.filter(c => c === 'pick')).toHaveLength(3);
  expect(cues.filter(c => c === 'clack')).toHaveLength(3);
  const finish = get('.ck-after [data-main]');
  await act(async () => { finish.click(); finish.click(); });
  expect(onRun).toHaveBeenCalledTimes(1);
  expect(onComplete).toHaveBeenCalledTimes(1);
  const proof = onComplete.mock.calls[0][0];
  expect(proof).toMatchObject({ lessonId: 'ck-l7', contentVersion: CASTLE_VERSION, passed: true, attempts: 2 });
  expect(proof.checks.map((c: { id: string }) => c.id)).toEqual(castleTasks.map(t => t.id));
  await click('.ck-after button:last-child');
  expect([keys(), doors(), held()]).toEqual([3, 3, '0']);
  const saved = onProgress.mock.lastCall![0].code;
  await act(async () => root.unmount());
  document.documentElement.dataset.motion = 'calm';
  await mount('th', saved, true);
  expect(get('.intro-cutscene')).toBeNull();
  await plan(); await play(); await wait(200);
  expect(get('.ck-after')).toBeTruthy();
  expect(get('.ck-after [data-main]')).toBeNull();
  expect(onRun).toHaveBeenCalledTimes(1);
  expect(onComplete).toHaveBeenCalledTimes(1);
});
