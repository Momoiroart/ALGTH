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
