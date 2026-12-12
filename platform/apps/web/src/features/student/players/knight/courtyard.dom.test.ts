// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CUE_EVENT } from '@algorithmics/course-sdk';
import { intros } from '../../intro/introMemory';
import { player } from '../grid';
import { planTasks, PLAN_VERSION } from './tasks-plan';
import { planCopy } from './copy-plan';
import { IMPACT_MS } from '../../stage-kit/courtyardMotion';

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
const draft = (n: number, queue: string[] = []) => JSON.stringify({ version: 1, complete: planTasks.slice(0, n - 1).map(t => t.id), queue });
const mount = async (locale: 'th' | 'en', initialCode: string, initialCompleted = false) => {
  root = createRoot(host);
  await act(async () => root.render(createElement(player.Player, {
    slug: 'ck-l4', locale, initialCode, initialCompleted, onProgress, onComplete, onRun,
    onHint: vi.fn(), onPredict: vi.fn(), note: '', onNoteChange: vi.fn(),
  } as never)));
  expect(get('[data-theme-id="ck-courtyard"]')).toBeTruthy();
};
const drag = async (name: string) => {
  const target = get(key(name));
  const strip = get('.kit-program');
  strip.getBoundingClientRect = () => new DOMRect(0, 0, 350, 100);
  for (const [type, y] of [['pointerdown', 450], ['pointermove', 350], ['pointermove', 50], ['pointerup', 50]] as const) {
    await act(async () => { target.dispatchEvent(new PointerEvent(type, {
      bubbles: true, cancelable: true, button: 0, pointerId: 7, pointerType: 'mouse', isPrimary: true, clientX: 325, clientY: y,
    })); });
  }
  // The browser follows a pointer release with detail=1. Detail=0 is a keyboard activation.
  await act(async () => { target.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 })); });
};
const tutorial = async (feature: string) => {
  expect(get('.intro-cutscene').dataset.feature).toBe(feature);
  await act(async () => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' })); });
  expect(onProgress).not.toHaveBeenCalled();
  await click('.intro-next'); await click('.intro-next');
  expect(get('.intro-coach').dataset.feature).toBe(feature);
};
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.clearAllMocks();
  cues.length = 0;
  window.addEventListener(CUE_EVENT, sound);
  for (const name of ['ck.play-all', 'ck.push-bridge']) intros.forget('guest', name);
  host = document.body.appendChild(document.createElement('div'));
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  window.removeEventListener(CUE_EVENT, sound);
  delete document.documentElement.dataset.motion;
  vi.unstubAllGlobals(); vi.useRealTimers();
});

it.each(['en', 'th'] as const)('Play-all waits for a real program, then advances to step 2 (%s)', async locale => {
  await mount(locale, draft(1));
  await tutorial('ck.play-all');
  await drag('right'); await click(key('right')); await click(key('right'));
  expect(queue()).toEqual(['right', 'right', 'right']);
  expect(get('.kit-grid').getAttribute('aria-label')).toContain(planCopy[locale].reading(1, 1));
  expect(get('.intro-coach')).toBeTruthy();
  await click('.kit-program-play'); await wait(1080);
  expect(get('.intro-coach')).toBeNull();
  expect(get('.ck-after')).toBeTruthy();
  await click('.ck-after [data-main]');
  expect(get('.ck-chip').textContent).toBe(planCopy[locale].taskOf(2, 12));
  expect(get('.intro-cutscene')).toBeNull();
});

it.each(['en', 'th'] as const)('finale %s: collide, edit, push twice, win, save once, replay and reload', async locale => {
  await mount(locale, draft(12));
  await tutorial('ck.push-bridge');
  await drag('right'); await click(key('right'));
  await click('.kit-program-play'); await wait(370);
  expect(host.textContent).toContain(planCopy[locale].say.blockedCrate);
  expect(get('.intro-coach')).toBeTruthy();
  expect(onRun).not.toHaveBeenCalled();
  await click('.kit-program-clear');
  await click(key('right')); await drag('push');
  for (const tap of planTasks[11].solution.slice(2)) await click(key(tap));
  expect(queue()).toEqual(planTasks[11].solution);
  expect(get('.intro-coach')).toBeTruthy();
  await click('.kit-program-play'); await wait(360 + IMPACT_MS);
  expect(get('.intro-coach')).toBeNull();
  expect(get('.ck-stage-wrap').dataset.feel).toBe('medium');
  expect(cues).toContain('clack');
  await wait(4600);
  expect(document.querySelectorAll('[data-fresh]')).toHaveLength(2);
  expect(cues.filter(c => c === 'clack')).toHaveLength(2);
  expect(get('.ck-after [data-main]').textContent).toBe(planCopy[locale].finish);
  const finish = get('.ck-after [data-main]');
  await act(async () => { finish.click(); finish.click(); });
  expect(onRun).toHaveBeenCalledTimes(1);
  expect(onComplete).toHaveBeenCalledTimes(1);
  const evidence = onComplete.mock.calls[0][0];
  expect(evidence).toMatchObject({ passed: true, contentVersion: PLAN_VERSION, lessonId: 'ck-l4', attempts: 2 });
  expect(evidence.checks.map((c: { id: string }) => c.id)).toEqual(planTasks.map(t => t.id));
  await click('.ck-after button:last-child');
  expect(document.querySelectorAll('[data-kind="crate"]')).toHaveLength(2);
  expect(get('[data-fresh]')).toBeNull();
  const saved = onProgress.mock.lastCall![0].code;
  await act(async () => root.unmount());
  await mount(locale, saved, true);
  expect(get('.intro-cutscene')).toBeNull();
  for (const tap of planTasks[11].solution) await click(key(tap));
  await click('.kit-program-play'); await wait(5200);
  expect(get('.ck-after')).toBeTruthy();
  expect(get('.ck-after [data-main]')).toBeNull();
  expect(onRun).toHaveBeenCalledTimes(1);
  expect(onComplete).toHaveBeenCalledTimes(1);
});

it('introduces Push at step 4, keeps coaching after a failed push and skips the next visit', async () => {
  await mount('en', draft(3, [...planTasks[2].solution]));
  await click('.intro-skip');
  await click('.kit-program-play'); await wait(1900);
  await click('.ck-after [data-main]');
  expect(get('.intro-cutscene').dataset.feature).toBe('ck.push-bridge');
  await click('.intro-next'); await click('.intro-next');
  await click(key('push')); await click('.kit-program-play');
  expect(host.textContent).toContain(planCopy.en.say.noCrate);
  expect(get('.intro-coach')).toBeTruthy();
  await click('.kit-program-clear');
  for (const tap of planTasks[3].solution) await click(key(tap));
  await click('.kit-program-play'); await wait(2200);
  expect(get('.intro-coach')).toBeNull();
  expect(get('[data-fresh]')).toBeTruthy();
  await act(async () => root.unmount());
  await mount('en', draft(4));
  expect(get('.intro-cutscene')).toBeNull();
});

it('restores a saved pit plan, cancels impact on reset and replaces the pit in calm mode', async () => {
  await mount('en', draft(6, [...planTasks[5].solution]));
  await click('.intro-skip');
  expect(get('[data-kind="pit"]')).toBeTruthy();
  await click('.kit-program-play'); await wait(730);
  await click('.ck-actions button'); await wait(1200);
  expect(cues).not.toContain('clack');
  expect(get('[data-kind="pit"]')).toBeTruthy();
  document.documentElement.dataset.motion = 'calm';
  for (const tap of planTasks[5].solution) await click(key(tap));
  await click('.kit-program-play'); await wait(100);
  expect(get('[data-kind="pit"]')).toBeNull();
  expect(get('[data-fresh]')).toBeTruthy();
  expect(get('.ck-stage-wrap').dataset.feel).toBeUndefined();
  expect(get('.ck-after')).toBeTruthy();
});
