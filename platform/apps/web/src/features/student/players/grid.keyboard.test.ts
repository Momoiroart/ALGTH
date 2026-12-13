// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { player } from './grid';
import { planTasks } from './knight/tasks-plan';

it.each([
  ['ck-l4', [], 'push'],
  ['ck-l4', planTasks.slice(0, 3).map(task => task.id), 'push'],
  ['ck-l5', [], 'sword'],
] as const)('queues only the stage shortcut for %s with completed stages %j', async (slug, complete, action) => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const onProgress = vi.fn();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  try {
    await act(async () => root.render(createElement(player.Player, { slug, locale: 'en', initialCode: JSON.stringify({ version: 1, complete, queue: [] }), note: '', onNoteChange: vi.fn(), onProgress, onPredict: vi.fn(), onHint: vi.fn(), onRun: vi.fn(), onComplete: vi.fn() } as never)));
    if (slug === 'ck-l4' || slug === 'ck-l5') await act(async () => document.querySelector<HTMLButtonElement>('.intro-skip')?.click());
    const key = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });
    await act(async () => host.dispatchEvent(key));
    expect(key.defaultPrevented).toBe(Boolean(action));
    if (action) expect(JSON.parse(onProgress.mock.lastCall?.[0].code).queue).toEqual([action]);
    else expect(onProgress).not.toHaveBeenCalled();
  } finally {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});

// AppSheet ac909c8d / 9c8f9119 / bdb86478: Space with a dock arrow focused is the stage shortcut, never that arrow again.
it.each([
  ['ck-l4', 'push'],
  ['ck-l6', 'sword'],
] as const)('Space on a focused dock arrow in %s queues only %s', async (slug, action) => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const onProgress = vi.fn();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  try {
    await act(async () => root.render(createElement(player.Player, { slug, locale: 'en', initialCode: JSON.stringify({ version: 1, complete: [], queue: [] }), note: '', onNoteChange: vi.fn(), onProgress, onPredict: vi.fn(), onHint: vi.fn(), onRun: vi.fn(), onComplete: vi.fn() } as never)));
    await act(async () => document.querySelector<HTMLButtonElement>('.intro-skip')?.click());
    const arrow = host.querySelector<HTMLButtonElement>('.ck-source [data-key="right"], .kit-move-dock .kit-move-key[data-key="right"], .kit-move-dock .kit-move-key[data-key="left"], .kit-move-dock .kit-move-key[data-key="up"], .kit-move-dock .kit-move-key[data-key="down"]');
    expect(arrow).not.toBeNull();
    arrow!.focus();
    const down = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });
    const up = new KeyboardEvent('keyup', { key: ' ', bubbles: true, cancelable: true });
    await act(async () => { arrow!.dispatchEvent(down); arrow!.dispatchEvent(up); });
    expect(down.defaultPrevented).toBe(true);
    expect(up.defaultPrevented).toBe(true);
    const queued = onProgress.mock.lastCall ? JSON.parse(onProgress.mock.lastCall?.[0].code).queue : [];
    expect(queued).toEqual(action ? [action] : []);
    if (slug !== 'ck-l6') return;
    const repeat = host.querySelector<HTMLButtonElement>('.ck-repeat-count button:last-child');
    expect(repeat).not.toBeNull();
    repeat!.focus();
    const space = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });
    await act(async () => repeat!.dispatchEvent(space));
    expect(JSON.parse(onProgress.mock.lastCall?.[0].code).queue).toEqual(action ? [action] : []);
    await act(async () => repeat!.click());
    expect(JSON.parse(onProgress.mock.lastCall?.[0].code).queue).toEqual([action]);
    const blockIncrease = host.querySelector<HTMLButtonElement>('.ck-repeat-block .kit-repeat-count button:last-child');
    await act(async () => blockIncrease!.click());
    expect(JSON.parse(onProgress.mock.lastCall?.[0].code).queue).toEqual([{ tap: action, times: 2 }]);
    const blockDecrease = host.querySelector<HTMLButtonElement>('.ck-repeat-block .kit-repeat-count button:first-child')!;
    blockDecrease.focus();
    await act(async () => blockDecrease.click());
    expect(JSON.parse(onProgress.mock.lastCall?.[0].code).queue).toEqual([action]);
    expect(document.activeElement).toBe(blockDecrease);
    await act(async () => blockDecrease.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true })));
    expect(JSON.parse(onProgress.mock.lastCall?.[0].code).queue).toEqual([{ tap: action, times: 2 }]);
    expect(document.activeElement).toBe(blockDecrease);
  } finally {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});
