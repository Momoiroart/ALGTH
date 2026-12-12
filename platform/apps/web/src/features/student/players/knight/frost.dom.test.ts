// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CUE_EVENT } from '@algorithmics/course-sdk';
import { intros } from '../../intro/introMemory';
import { player } from '../grid';
import { frostTasks, FROST_VERSION } from './tasks-frost';
import { frostCopy } from './copy-frost';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HOLD_TICK_MS } from './gameFeel';
import { CHIME_MS } from '../../stage-kit/guardianMotion';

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
const draft = (n: number, queue: string[] = []) => JSON.stringify({ version: 1, complete: frostTasks.slice(0, n - 1).map(t => t.id), queue });
const mount = async (locale: 'th' | 'en', initialCode: string, initialCompleted = false) => {
  root = createRoot(host);
  await act(async () => root.render(createElement(player.Player, {
    slug: 'ck-l6', locale, initialCode, initialCompleted, onProgress, onComplete, onRun,
    onHint: vi.fn(), onPredict: vi.fn(), note: '', onNoteChange: vi.fn(),
  } as never)));
  expect(get('[data-theme-id="ck-frost"]')).toBeTruthy();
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
  for (const name of ['ck.frost-repeat', 'ck.frost-ice']) intros.forget('guest', name);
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

it.each(['en', 'th'] as const)('counts only time held over the strip, commits once and teaches Repeat in %s', async locale => {
  await mount(locale, draft(1));
  await intro('ck.frost-repeat');
  await drop('right', 6);
  expect(onProgress).toHaveBeenCalledTimes(1);
  expect(queue()).toEqual(frostTasks[0].program);
  expect(get('.intro-coach')).toBeNull();
  await play(); await wait(2400);
  expect(get('.ck-after [data-main]')).toBeTruthy();
  await click('.ck-after [data-main]');
  expect(get('.intro-cutscene')).toBeNull();
});

it('keeps the queue out of the scene and preserves two independent counts on the step 4 corner', async () => {
  await mount('en', draft(4)); await click('.intro-skip');
  const style = document.createElement('style');
  style.textContent = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../grid.css'), 'utf8') + readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../../stage-kit/stage-kit.css'), 'utf8');
  expect(get('.kit-gamezone-scene').matches('.ck [data-frost] .kit-gamezone-scene[data-header]')).toBe(true);
  host.append(style);
  const scene = getComputedStyle(get('.kit-gamezone-scene'));
  expect(scene.display).toBe('grid');
  expect(scene.gridTemplateRows).toBe('auto minmax(0, 1fr)');
  expect(getComputedStyle(get('.kit-gamezone-header')).gridArea).toBe('1 / 1');
  expect(getComputedStyle(get('.kit-gamezone-board-slot')).gridArea).toBe('2 / 1');
  expect(get('.kit-gamezone-header').nextElementSibling).toBe(get('.kit-gamezone-board-slot'));
  expect(get('.kit-gamezone-board-slot .kit-program')).toBeNull();
  const backdrop = get('.kit-gamezone[data-world="frost"] .ck-stage-environment[data-environment="ck-frost"]');
  expect(getComputedStyle(backdrop).gridArea).toBe('2 / 1');
  await drop('right', 4);
  await click('.ck-repeat-count button:last-child'); await click(key('down'));
  expect(queue()).toEqual(frostTasks[3].program);
  expect(get('.ck-repeat-count output').textContent).toBe('1');
  await play(); await wait(2500);
  expect(get('.ck-after')).toBeTruthy();
});

it('cancels a touch over the strip and stops ticking at the repeat editor limit', async () => {
  await mount('en', draft(2)); await click('.intro-skip');
  get('.kit-program').getBoundingClientRect = () => new DOMRect(0, 0, 350, 100);
  await press('right', 'pointerdown', 400); await press('right', 'pointermove', 50);
  await wait(HOLD_TICK_MS * 15);
  expect(get('.ck-frost-count').textContent).toBe('×12');
  const sounds = cues.length;
  await press('right', 'pointercancel', 50); await wait(650);
  expect(cues).toHaveLength(sounds);
  expect(get('.ck-frost-count').textContent).toBe('×1');
  expect(get('.ck-ghost')).toBeNull();
  expect(onProgress).not.toHaveBeenCalled();
});

it.each(['en', 'th'] as const)('ice %s: fails, retries, cancels before contact, breaks the wall once and resets', async locale => {
  await mount(locale, draft(7)); await intro('ck.frost-ice');
  await click(key('sword')); await play();
  expect(host.textContent).toContain(frostCopy[locale].say.noGuardian);
  expect(get('.intro-coach')).toBeTruthy();
  await clear(); await drop('right', 3); await play(); await wait(800);
  expect(get('[data-step="wrong"]')).toBeTruthy();
  expect(get('[data-kind="guardian"]')).toBeTruthy();
  await clear();
  const plan = async () => { await drop('right', 2); await click(key('sword')); await drop('right', 4); };
  await plan(); await play(); await wait(720 + CHIME_MS - 1);
  expect(get('[data-kind="guardian"]')).toBeTruthy();
  await click('.ck-actions button'); await wait(1000);
  expect(cues).not.toContain('clack');
  await plan(); expect(queue()).toEqual(frostTasks[6].program);
  await play(); await wait(720 + CHIME_MS);
  expect(get('[data-kind="guardian"]')).toBeNull();
  expect(get('.intro-coach')).toBeNull();
  expect(get('.ck-stage-wrap').dataset.feel).toBe('medium');
  expect(cues.filter(c => c === 'clack')).toHaveLength(1);
  await wait(2200); await click('.ck-after button:last-child');
  expect(get('[data-kind="guardian"]')).toBeTruthy();
  expect(get('.intro-cutscene')).toBeNull();
});

it('finale: fail, fix, win, click Finish twice, replay, reload and win without a second completion', async () => {
  await mount('th', draft(12)); await intro('ck.frost-ice');
  await drop('right', 4); await click(key('down')); await play(); await wait(1600);
  expect(get('[data-step="wrong"]')).toBeTruthy();
  expect(onRun).not.toHaveBeenCalled();
  await clear();
  const plan = async () => { await drop('right', 4); await click(key('sword')); await drop('down', 2); };
  await plan(); expect(queue()).toEqual(frostTasks[11].program);
  await play(); await wait(3200);
  const finish = get('.ck-after [data-main]');
  await act(async () => { finish.click(); finish.click(); });
  expect(onRun).toHaveBeenCalledTimes(1);
  expect(onComplete).toHaveBeenCalledTimes(1);
  const proof = onComplete.mock.calls[0][0];
  expect(proof).toMatchObject({ lessonId: 'ck-l6', contentVersion: FROST_VERSION, passed: true, attempts: 2 });
  expect(proof.checks.map((c: { id: string }) => c.id)).toEqual(frostTasks.map(t => t.id));
  await click('.ck-after button:last-child');
  expect(get('[data-kind="guardian"]')).toBeTruthy();
  const saved = onProgress.mock.lastCall![0].code;
  await act(async () => root.unmount());
  document.documentElement.dataset.motion = 'calm';
  await mount('th', saved, true);
  expect(get('.intro-cutscene')).toBeNull();
  await plan(); await play(); await wait(100);
  expect(get('.ck-after')).toBeTruthy();
  expect(get('.ck-after [data-main]')).toBeNull();
  expect(onRun).toHaveBeenCalledTimes(1);
  expect(onComplete).toHaveBeenCalledTimes(1);
});
