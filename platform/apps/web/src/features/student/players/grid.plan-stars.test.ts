// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { player } from './grid';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); document.body.innerHTML = ''; });

it('faces Pong: idle at rest, oops on blocked run, then happy on win', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const src = () => host.querySelector('.kit-face-pic img')?.getAttribute('src') ?? '';
  try {
    await act(async () => root.render(createElement(player.Player, { slug: 'ck-l4', locale: 'en', initialCode: '', note: '', onProgress: vi.fn() } as never)));
    expect(src()).toContain('pong-face-idle');
    // A left command is queued first; it blocks at the board edge when played.
    await act(async () => host.querySelector<HTMLButtonElement>('.kit-move-key[data-key="left"]')!.click());
    await act(async () => host.querySelector<HTMLButtonElement>('.kit-program-play')!.click());
    expect(src()).toContain('pong-face-oops');
    // Rebuild the queue with the winning program and run it: look → happy.
    await act(async () => host.querySelector<HTMLButtonElement>('.kit-program-strip li button')!.click());
    for (let i = 0; i < 3; i++) await act(async () => host.querySelector<HTMLButtonElement>('.kit-move-key[data-key="right"]')!.click());
    const play = async () => { await act(async () => host.querySelector<HTMLButtonElement>('.kit-program-play')!.click()); };
    await play();
    expect(src()).toContain('pong-face-look');
    await act(async () => { vi.advanceTimersByTime(1200); });
    expect(src()).toContain('pong-face-happy');
  } finally { await act(async () => root.unmount()); }
});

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

it('edits a Repeat block in place and runs it as one program item', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const onProgress = vi.fn();
  try {
    const initialCode = JSON.stringify({ version: 1, complete: [], queue: [{ tap: 'right', times: 2 }] });
    await act(async () => root.render(createElement(player.Player, { slug: 'ck-l6', locale: 'en', initialCode, onProgress } as never)));
    const edit = () => host.querySelector<HTMLSelectElement>('.ck-repeat-edits select');
    expect(edit()).not.toBeNull();
    expect(host.textContent).toContain('Repeat 2 ×');
    await act(async () => { edit()!.value = '5'; edit()!.dispatchEvent(new Event('change', { bubbles: true })); });
    expect(host.textContent).toContain('Repeat 5 ×');
    await act(async () => { edit()!.value = '6'; edit()!.dispatchEvent(new Event('change', { bubbles: true })); });
    expect(host.textContent).toContain('Repeat 6 ×');
    expect(JSON.parse(onProgress.mock.calls.at(-1)?.[0]?.code ?? '{}').queue).toEqual([{ tap: 'right', times: 6 }]);
    await act(async () => host.querySelector<HTMLButtonElement>('.kit-program-play')!.click());
    await act(async () => { vi.advanceTimersByTime(6000); });
    expect(host.querySelector('.ck-after')).not.toBeNull();
  } finally { await act(async () => root.unmount()); }
});

it('keeps the program after a short run that does not reach the flag', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const onProgress = vi.fn();
  try {
    const initialCode = JSON.stringify({ version: 1, complete: [], queue: [{ tap: 'right', times: 2 }] });
    await act(async () => root.render(createElement(player.Player, { slug: 'ck-l6', locale: 'en', initialCode, onProgress } as never)));
    await act(async () => host.querySelector<HTMLButtonElement>('.kit-program-play')!.click());
    await act(async () => { vi.advanceTimersByTime(2000); });
    expect(host.textContent).toContain('Not at the flag yet');
    const finalDraft = JSON.parse(onProgress.mock.calls.at(-1)?.[0]?.code ?? '{}');
    expect(finalDraft).toMatchObject({ version: 1, complete: [], queue: [{ tap: 'right', times: 2 }] });
  } finally { await act(async () => root.unmount()); }
});

it('retries a failed finale save without recording the run twice', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const onRun = vi.fn(async () => {});
  const onComplete = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined);
  try {
    const initialCode = JSON.stringify({ version: 1, complete: Array.from({ length: 12 }, (_, i) => `ck8-t${i + 1}`), queue: [] });
    await act(async () => root.render(createElement(player.Player, { slug: 'ck-l8', locale: 'en', initialCode, onProgress: vi.fn(), onRun, onComplete } as never)));
    const finish = () => host.querySelector<HTMLButtonElement>('.ck-after button[data-main]');
    expect(finish()).not.toBeNull();
    await act(async () => finish()!.click());
    expect(onRun).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(host.querySelector('.ck-after [role=status]')).not.toBeNull();
    await act(async () => finish()!.click());
    expect(onRun).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledTimes(2);
    expect(finish()).toBeNull();
  } finally { await act(async () => root.unmount()); }
});

it.each([false, true])('resumes a finished board set without replay (already submitted: %s)', async (initialCompleted) => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const onRun = vi.fn(async () => {});
  const onComplete = vi.fn(async () => {});
  try {
    const initialCode = JSON.stringify({ version: 1, complete: Array.from({ length: 12 }, (_, i) => `ck8-t${i + 1}`), queue: [] });
    await act(async () => root.render(createElement(player.Player, { slug: 'ck-l8', locale: 'en', initialCode, initialCompleted, onProgress: vi.fn(), onRun, onComplete } as never)));
    const finish = host.querySelector<HTMLButtonElement>('.ck-after button[data-main]');
    expect(Boolean(finish)).toBe(!initialCompleted);
    if (finish) await act(async () => finish.click());
    expect(onRun).toHaveBeenCalledTimes(initialCompleted ? 0 : 1);
    expect(onComplete).toHaveBeenCalledTimes(initialCompleted ? 0 : 1);
  } finally { await act(async () => root.unmount()); }
});

it.each([false, true])('requires Torch before the finale flag opens (torch: %s)', async (torch) => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  try {
    const queue = [{ tap: 'right', times: 6 }, ...(torch ? ['torch'] : []), { tap: 'right', times: 6 }];
    const initialCode = JSON.stringify({ version: 1, complete: Array.from({ length: 11 }, (_, i) => `ck8-t${i + 1}`), queue });
    await act(async () => root.render(createElement(player.Player, { slug: 'ck-l8', locale: 'en', initialCode, onProgress: vi.fn() } as never)));
    await act(async () => host.querySelector<HTMLButtonElement>('.kit-program-play')!.click());
    await act(async () => { vi.advanceTimersByTime(8000); });
    expect(Boolean(host.querySelector('.ck-after'))).toBe(torch);
    if (!torch) expect(host.textContent).toContain('Light the Dragon Hearth with the torch');
  } finally { await act(async () => root.unmount()); }
});
