// @vitest-environment jsdom
// Cave stage 8 on the shared stage kit (no WebGL in jsdom: the playable fallback board under the same StageView).
import { playQueue } from './playQueue.test-helper';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { player, WIN_BEAT_MS } from '../grid';
import { setDevicePref } from '../../../../lib/devicePrefs';
import { actionCommitAt } from './actionFeel';
import { intros } from '../../intro/introMemory';
import * as cave from './caveStage';
import { caveTasks, CAVE_VERSION } from './tasks-cave';
import { TORCH_FEATURE } from './CaveIntros';

const before8 = JSON.stringify({ v: 2, stars: Object.fromEntries(Array.from({ length: 7 }, (_, i) => [`ck3-t${i + 1}`, 3])) });

type CaveSession = {
  host: HTMLElement;
  press: (...keys: string[]) => Promise<void>;
  progress: ReturnType<typeof vi.fn>;
  complete: ReturnType<typeof vi.fn>;
  reload: (code: string, completed?: boolean) => Promise<void>;
};

async function withCave(locale: 'en' | 'th', initialCode: string, run: (scene: CaveSession) => Promise<void>) {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  document.documentElement.dataset.motion = 'calm';
  localStorage.clear(); intros.forget('guest', TORCH_FEATURE);
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  const progress = vi.fn();
  const complete = vi.fn(), onRun = vi.fn();
  let session = 0;
  const reload = async (code: string, completed = false) => {
    await act(async () => root.render(createElement(player.Player, { key: ++session, slug: 'ck-l3', locale, initialCode: code, initialCompleted: completed, note: '', onNoteChange: vi.fn(), onProgress: progress, onPredict: vi.fn(), onHint: vi.fn(), onRun, onComplete: complete } as never)));
  };
  try {
    await reload(initialCode);
    const press = async (...keys: string[]) => { for (const key of keys) await act(async () => host.querySelector<HTMLButtonElement>(`.ck-source [data-key=${key}]`)!.click()); };
    await run({ host, press, progress, complete, reload });
  } finally {
    await act(async () => root.unmount()); host.remove(); vi.useRealTimers(); vi.unstubAllGlobals();
    delete document.documentElement.dataset.motion;
    setDevicePref('lite', false);
    vi.restoreAllMocks();
  }
}

it('puts stage 8 on the cave theme of the stage kit, waits for Play, and plays to the flag', () => withCave('en', before8, async ({ host, press }) => {
  expect(host.querySelector('.stage-kit')?.getAttribute('data-theme-id')).toBe('ck-cave-dark');
  expect(host.querySelector('.ck-desert-stage')?.getAttribute('data-stage-theme')).toBe('cave');
  expect(host.querySelector('.ck-go')?.hasAttribute('disabled')).toBe(true);
  // Skip the torch intro so the route below is the stage itself.
  await click('.intro-skip');
  await press('right', 'right', 'light', 'down', 'down');
  await press('right'); // the crab blocks: a bump step in the ribbon
  await playQueue(host);
  expect(host.querySelector('.ck-track [data-last]')?.hasAttribute('data-miss')).toBe(true);
  await click('.ck-bin');
  await press('torch');
  await playQueue(host);
  await act(async () => { vi.advanceTimersByTime(actionCommitAt('torch', true) + 50); });
  expect(host.querySelectorAll('[data-scared]')).toHaveLength(1);
  await act(async () => { vi.advanceTimersByTime(1500); });
  await press('right', 'right');
  await playQueue(host);
  await waitWin();
  expect(host.querySelector('.ck-after')).not.toBeNull();
}));

it.each([['en', 'New: the torch'], ['th', 'ใหม่: คบเพลิง']] as const)('introduces the torch once when resuming at stage 8 (%s)', (locale, title) => withCave(locale, before8, async ({ press, host, reload }) => {
  await act(async () => setDevicePref('lite', true));
  await reload(before8);
  expect(host.querySelector('.stage-kit')?.getAttribute('data-stage-mode')).toBe('still');
  expect(host.querySelector('.stage-kit')?.getAttribute('data-stage')).toBe('off');
  expect(host.querySelector('canvas')).toBeNull();
  expect(host.querySelector('[data-kind=crab] img')?.getAttribute('src')).toBe('/ck8-kit/cave/crab-idle.webp');
  await act(async () => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' })); });
  expect(host.querySelector('.ck-track button')).toBeNull();
  await act(async () => { vi.advanceTimersByTime(8001); });
  expect(document.querySelector('.intro-cutscene[data-feature="ck.torch"]')?.textContent).toContain(title);
  for (const frame of ['idle', 'torch']) {
    expect(document.querySelector('.intro-shot img')?.getAttribute('src')).toBe('/ck8-kit/cave/crab-' + frame + '.webp');
    await click('.intro-next');
  }
  expect(document.querySelector('.intro-coach-say')?.textContent).toContain(locale === 'en' ? 'Drag' : 'ลาก');
  await press('torch');
  expect(host.querySelector('[data-scared]')).toBeNull();
  expect(intros.seen('guest', TORCH_FEATURE)).toBe(false);
  expect(document.querySelector('.intro-coach[data-feature="ck.torch"]')).not.toBeNull();
  await press('right', 'right', 'light', 'down', 'down');
  await dragTorch(host);
  expect(host.querySelectorAll('.ck-track button')).toHaveLength(7);
  await playQueue(host);
  expect(host.querySelector('.ck-track [data-miss]')).not.toBeNull();
  await click('.ck-track button:first-child');
  await click('.ck-bin');
  await playQueue(host);
  expect(host.querySelector('[data-scared] img')?.getAttribute('src')).toBe('/ck8-kit/cave/crab-torch.webp');
  await act(async () => { vi.advanceTimersByTime(actionCommitAt('torch', true) + 600); });
  expect(document.querySelector('[data-feature="ck.torch"]')).toBeNull();
  expect(intros.seen('guest', TORCH_FEATURE)).toBe(true);
  await reload(before8);
  expect(document.querySelector('[data-feature="ck.torch"]')).toBeNull();
}));

const click = async (selector: string) => act(async () => document.querySelector<HTMLButtonElement>(selector)!.click());
const waitWin = async () => act(async () => { vi.advanceTimersByTime(WIN_BEAT_MS); });

async function dragTorch(host: HTMLElement) {
  const button = host.querySelector<HTMLButtonElement>('[data-key=torch]')!;
  const ribbon = host.querySelector('.ck-track')!;
  vi.spyOn(ribbon, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 420, 390, 60));
  for (const [type, y] of [['pointerdown', 600], ['pointermove', 540], ['pointermove', 450], ['pointerup', 450]] as const) {
    await act(async () => {
      button.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, pointerType: 'touch', isPrimary: true, button: 0, clientX: 190, clientY: y }));
    });
  }
  // A compatibility click following a touch drop must not play a second step.
  await act(async () => { button.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 })); });
}

it('teaches at first use on stage 1 and remembers Skip when stage 8 opens', () => withCave('en', '', async ({ host, reload }) => {
  expect(host.querySelector('.stage-kit')?.getAttribute('data-theme-id')).toBe('ck-cave-dark');
  expect(document.querySelector('.intro-cutscene[data-feature="ck.torch"]')).not.toBeNull();
  await click('.intro-next');
  await click('.intro-next');
  expect(document.querySelector('.intro-coach-say')?.textContent).toContain('Press Play');
  await click('.intro-skip');
  await reload(before8);
  expect(document.querySelector('[data-feature="ck.torch"]')).toBeNull();
}));

it('waits for torch contact in Full and cancels an interrupted contact on reset', () => withCave('en', before8, async ({ host, press }) => {
  await click('.intro-skip');
  delete document.documentElement.dataset.motion;
  const picture = vi.spyOn(cave, 'cavePicture');
  const crab = () => host.querySelector('[data-kind=crab] img')?.getAttribute('src');
  const route = ['right', 'right', 'light', 'down', 'down', 'torch'];
  await press(...route);
  await playQueue(host);
  expect(picture.mock.lastCall?.[0]).toMatchObject({ facing: 'right', clip: 'torch' });
  await act(async () => { vi.advanceTimersByTime(actionCommitAt('torch', false) - 1); });
  expect(crab()).toBe('/ck8-kit/cave/crab-idle.webp');
  await click('.ck-journey .ck-btn');
  await act(async () => { vi.advanceTimersByTime(1000); });
  expect(host.querySelector('[data-scared]')).toBeNull();
  await press(...route);
  await playQueue(host);
  await act(async () => { vi.advanceTimersByTime(actionCommitAt('torch', false)); });
  expect(crab()).toBe('/ck8-kit/cave/crab-torch.webp');
}));

it('saves stage 8, resets, resumes at 9 and requests the lesson award once even after replay and reload', () => withCave('en', before8, async ({ host, press, progress, complete, reload }) => {
  await click('.intro-next'); await click('.intro-next');
  await press('right', 'right', 'light', 'down', 'down', 'right');
  expect(progress).not.toHaveBeenCalled();
  expect(document.querySelector('.intro-coach')).not.toBeNull();
  await playQueue(host);
  expect(host.querySelector('[data-miss]')).not.toBeNull();
  await click('.ck-bin');
  await press('torch', 'right', 'right');
  await playQueue(host);
  await waitWin();
  const saved = (): string => progress.mock.lastCall![0].code;
  expect(JSON.parse(saved()).stars['ck3-t8']).toBe(3);
  expect(complete).not.toHaveBeenCalled();
  await click('.ck-after button:not([data-main])');
  expect(host.querySelector('[data-scared], [data-lit], .ck-track button')).toBeNull();
  expect(document.querySelector('[data-feature="ck.torch"]')).toBeNull();
  await reload(saved());

  // Real 9–11 routes. Lesson XP is never paid for a single stage.
  const last = 'right right light down down torch right right right right light down down left torch left left left left light down down torch right right right right right right';
  for (const path of [
    'right torch right right right light down down right',
    'right right light down down right torch right right right light down down left left torch left left left left',
    last,
  ]) {
    await press(...path.split(' '));
    await playQueue(host);
    await waitWin();
    expect(complete).not.toHaveBeenCalled();
    await click('.ck-after [data-main]');
  }
  expect(complete).toHaveBeenCalledTimes(1);
  expect(complete.mock.calls[0]![0]).toMatchObject({
    lessonId: 'ck-l3', contentVersion: CAVE_VERSION, passed: true,
    checks: caveTasks.map(({ id }) => ({ id, passed: true })),
  });
  // The actual page supplies initialCompleted from the persisted lesson status.
  await reload(saved(), true);
  await press(...last.split(' '));
  await playQueue(host);
  await waitWin();
  expect(host.querySelector('.ck-after')).not.toBeNull();
  expect(host.querySelector('.ck-after [data-main]')).toBeNull();
  expect(complete).toHaveBeenCalledTimes(1);
}));
