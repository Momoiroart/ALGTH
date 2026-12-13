// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CUE_EVENT } from '@algorithmics/course-sdk';
import { intros } from '../../intro/introMemory';
import { player } from '../grid';
import { guardianTasks, GUARDIAN_VERSION } from './tasks-guardians';
import { guardianCopy } from './copy-guardians';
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
const draft = (n: number, queue: string[] = []) => JSON.stringify({ version: 1, complete: guardianTasks.slice(0, n - 1).map(t => t.id), queue });
const mount = async (locale: 'th' | 'en', initialCode: string, initialCompleted = false) => {
  root = createRoot(host);
  await act(async () => root.render(createElement(player.Player, {
    slug: 'ck-l5', locale, initialCode, initialCompleted, onProgress, onComplete, onRun,
    onHint: vi.fn(), onPredict: vi.fn(), note: '', onNoteChange: vi.fn(),
  } as never)));
  expect(get('[data-theme-id="ck-guardians"]')).toBeTruthy();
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
  intros.forget('guest', 'ck.stone-guardian');
  host = document.body.appendChild(document.createElement('div'));
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  window.removeEventListener(CUE_EVENT, sound);
  delete document.documentElement.dataset.motion;
  delete document.documentElement.dataset.lite;
  vi.unstubAllGlobals(); vi.useRealTimers();
});

const play = () => click('.kit-program-play');
const clear = () => click('.kit-program-clear');
const rubble = () => document.querySelectorAll('[data-guardian-state="rubble"]').length;
const add = async (actions: readonly string[]) => { for (const action of actions) await click(key(action)); };

it.each(['en', 'th'] as const)('first encounter %s: fail, edit, drag, contact, walk through and replay', async locale => {
  await mount(locale, draft(1));
  expect(get('.intro-cutscene').textContent).toContain(locale === 'th' ? 'ผู้พิทักษ์' : 'guardian');
  await tutorial('ck.stone-guardian');
  await drag('sword'); await play();
  expect(host.textContent).toContain(guardianCopy[locale].say.noGuardian);
  expect(get('.intro-coach')).toBeTruthy();
  expect(rubble()).toBe(0);
  expect(get('.intro-coach').textContent).toContain(locale === 'th' ? 'แก้คำสั่ง' : 'Edit');
  await clear(); await add(['right', 'right']); await play(); await wait(365);
  expect(get('.kit-program-strip [data-step="wrong"]')).toBeTruthy();
  expect(host.textContent).toContain(locale === 'th' ? 'ผู้พิทักษ์ขวางอยู่' : 'Guardian ahead!');
  expect(get('.intro-coach')).toBeTruthy();
  await clear(); await click(key('right')); await drag('sword'); await add(['right', 'right']);
  expect(queue()).toEqual(guardianTasks[0].solution);
  await play(); await wait(360 + CHIME_MS - 1);
  expect(rubble()).toBe(0);
  expect(get('.intro-coach')).toBeTruthy();
  await wait(1);
  expect(rubble()).toBe(1);
  expect(get('.intro-coach')).toBeNull();
  expect(cues.filter(c => c === 'stamp')).toHaveLength(1);
  expect(get('.ck-stage-wrap').dataset.feel).toBe('medium');
  await wait(1250);
  expect(get('.ck-after [data-main]').textContent).toBe(guardianCopy[locale].nextTask);
  await click('.ck-after button:last-child');
  expect(rubble()).toBe(0);
  expect(get('.intro-cutscene')).toBeNull();
  expect(onRun).not.toHaveBeenCalled();
  expect(onComplete).not.toHaveBeenCalled();
});

it('reset cancels both the pending contact and the next instruction', async () => {
  await mount('en', draft(1, [...guardianTasks[0].solution]));
  await click('.intro-skip');
  await play(); await wait(360 + CHIME_MS - 20); await click('.ck-journey button.ck-btn');
  await wait(2000);
  expect(cues).not.toContain('stamp');
  await add(guardianTasks[0].solution); await play(); await wait(360 + CHIME_MS + 20);
  expect(rubble()).toBe(1);
  await click('.ck-journey button.ck-btn'); await wait(2000);
  expect(rubble()).toBe(0);
  expect(get('.ck-after')).toBeNull();
  expect(get('.intro-cutscene')).toBeNull();
});

it.each(['lite', 'calm'])('replays a saved Sword and Push combo in %s', async mode => {
  if (mode === 'lite') document.documentElement.dataset.lite = '';
  else document.documentElement.dataset.motion = 'calm';
  await mount('th', draft(7, [...guardianTasks[6].solution]));
  await click('.intro-skip'); await play(); await wait(3800);
  expect(get('.ck-after')).toBeTruthy();
  expect(get('[data-fresh]')).toBeTruthy();
  expect(rubble()).toBe(1);
  expect(get('.ck-stage-wrap').dataset.feel).toBeUndefined();
});

it('finale: fail the locked pass, repair the plan, press Finish twice, reset and reload without a second award', async () => {
  await mount('th', draft(12));
  await tutorial('ck.stone-guardian');
  await add(['right', 'right']); await play(); await wait(370);
  expect(host.textContent).toContain(guardianCopy.th.say.gateClosed!(3));
  expect(onComplete).not.toHaveBeenCalled();
  await clear(); await add(guardianTasks[11].solution);
  await play(); await wait(5900);
  expect(rubble()).toBe(3);
  expect(cues.filter(c => c === 'stamp')).toHaveLength(3);
  const finish = get('.ck-after [data-main]');
  await act(async () => { finish.click(); finish.click(); });
  expect(onRun).toHaveBeenCalledTimes(1);
  expect(onComplete).toHaveBeenCalledTimes(1);
  const proof = onComplete.mock.calls[0][0];
  expect(proof).toMatchObject({ lessonId: 'ck-l5', passed: true, attempts: 2, contentVersion: GUARDIAN_VERSION });
  expect(proof.checks.map((c: { id: string }) => c.id)).toEqual(guardianTasks.map(t => t.id));
  await click('.ck-after button:last-child');
  expect(rubble()).toBe(0);
  const saved = onProgress.mock.lastCall![0].code;
  await act(async () => root.unmount());
  await mount('th', saved, true);
  expect(get('.intro-cutscene')).toBeNull();
  await add(guardianTasks[11].solution); await play(); await wait(5900);
  expect(rubble()).toBe(3);
  expect(get('.ck-after [data-main]')).toBeNull();
  expect(onRun).toHaveBeenCalledTimes(1);
  expect(onComplete).toHaveBeenCalledTimes(1);
});
