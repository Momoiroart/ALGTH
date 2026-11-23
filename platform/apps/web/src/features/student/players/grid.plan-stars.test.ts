// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { player } from './grid';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); document.body.innerHTML = ''; });

it.each([
  // L4 stage 1 is 'P..F' (fewest 3): three Rights is the shortest program.
  [['right', 'right', 'right'], 'Gate reached! ★★★ in 3 steps (fewest 3).'],
  // A detour of 9 steps is past fewest + 2 and past 1.5x fewest + 2, so it earns 1 star.
  [['right', 'left', 'right', 'left', 'right', 'left', 'right', 'right', 'right'], 'Gate reached! ★ in 9 steps (fewest 3).'],
] as const)('an L4 Play win reports the stars and steps of the program that ran: %j', async (program, line) => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  await act(async () => root.render(createElement(player.Player, { slug: 'ck-l4', locale: 'en', initialCode: '', note: '', onNoteChange: vi.fn(), onProgress: vi.fn(), onPredict: vi.fn(), onHint: vi.fn(), onRun: vi.fn(async () => undefined), onComplete: vi.fn(async () => undefined) } as never)));
  for (const key of program) await act(async () => host.querySelector<HTMLButtonElement>(`.kit-move-key[data-key="${key}"]`)!.click());
  await act(async () => host.querySelector<HTMLButtonElement>('.kit-program-play')!.click());
  await act(async () => { vi.advanceTimersByTime(program.length * 400 + 1000); });
  expect(host.querySelector('.kit-face-say')?.textContent).toBe(line);
  await act(async () => root.unmount());
});
