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
    await act(async () => host.querySelector<HTMLButtonElement>('.kit-program-strip li > button:last-child')!.click());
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
  [['right', 'right', 'right'], 'Gate reached! ★★★ 3 steps'],
  // A detour of 9 steps is past fewest + 2 and past 1.5x fewest + 2, so it earns 1 star.
  [['right', 'left', 'right', 'left', 'right', 'left', 'right', 'right', 'right'], 'Gate reached! ★ 9 steps'],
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
    const increase = () => host.querySelector<HTMLButtonElement>('.ck-repeat-block .kit-repeat-count button:last-child');
    expect(increase()).not.toBeNull();
    const count = () => host.querySelector('.kit-program-strip li output')?.textContent;
    expect(count()).toBe('2');
    for (let i = 0; i < 3; i++) await act(async () => increase()!.click());
    expect(count()).toBe('5');
    await act(async () => increase()!.click());
    expect(count()).toBe('6');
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

// HARBOR-10328 ck-l7 proof (5 Dec): Next step showed as soon as the knight reached the flag, while the run's last step
// (which commits the win) was still pending. Tapping it then must neither carry the old win over nor lose this task's win.
it('Next step waits for the win to be saved: a quick tap does nothing, and the task is recorded', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const onProgress = vi.fn();
  try {
    await act(async () => root.render(createElement(player.Player, { slug: 'ck-l4', locale: 'en', initialCode: '', note: '', onProgress } as never)));
    for (let i = 0; i < 3; i++) await act(async () => host.querySelector<HTMLButtonElement>('.kit-move-key[data-key="right"]')!.click());
    await act(async () => host.querySelector<HTMLButtonElement>('.kit-program-play')!.click());
    // Step time in 10 ms slices so we stop the moment the win card shows (the commit step is then still pending).
    for (let i = 0; i < 400 && !host.querySelector('.ck-after [data-main]'); i++) await act(async () => { vi.advanceTimersByTime(10); });
    const next = () => host.querySelector<HTMLButtonElement>('.ck-after [data-main]');
    const winsSaved = () => onProgress.mock.calls.filter(call => (JSON.parse(call[0].code) as { complete: string[] }).complete.length > 0).length;
    expect(winsSaved()).toBe(0);
    // A quick tap now must not move on (and so must not drop the pending win).
    await act(async () => next()!.click());
    await act(async () => { vi.advanceTimersByTime(2000); });
    const saved = JSON.parse(onProgress.mock.calls.at(-1)![0].code) as { complete: string[] };
    expect(saved.complete).toHaveLength(1);
    expect(next()!.disabled).toBe(false);
    await act(async () => next()!.click());
    await act(async () => { vi.advanceTimersByTime(2000); });
    expect(host.querySelector('.ck-after')).toBeNull();
    expect(host.querySelector<HTMLButtonElement>('.kit-move-key[data-key="right"]')!.disabled).toBe(false);
  } finally { await act(async () => root.unmount()); }
});

// HARBOR-10328 ck-l7 single pass (5 Dec, b5e2a438): after the last task's win, Finish pressed as soon as it can be
// pressed sent nothing (no record_lesson_run / complete_lesson), though the trail showed 12/12.
it('Finish pressed right after the last task is won records the run and completes the lesson', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const onRun = vi.fn(async () => {}), onComplete = vi.fn(async () => {});
  try {
    const initialCode = JSON.stringify({ version: 1, complete: Array.from({ length: 11 }, (_, i) => `ck4-t${i + 1}`), queue: [] });
    await act(async () => root.render(createElement(player.Player, { slug: 'ck-l4', locale: 'en', initialCode, onProgress: vi.fn(), onRun, onComplete } as never)));
    // Task 12 'P.M#..M#F': right, push, right x4, push, right x3.
    const key = async (k: string) => act(async () => host.querySelector<HTMLButtonElement>(`.kit-move-key[data-key="${k}"]`)!.click());
    for (const k of ['right', 'push', 'right', 'right', 'right', 'right', 'push', 'right', 'right', 'right']) await key(k);
    await act(async () => host.querySelector<HTMLButtonElement>('.kit-program-play')!.click());
    const finish = () => host.querySelector<HTMLButtonElement>('.ck-after button[data-main]');
    for (let i = 0; i < 800 && !(finish() && !finish()!.disabled); i++) await act(async () => { vi.advanceTimersByTime(10); });
    expect(finish()).not.toBeNull();
    await act(async () => finish()!.click());
    await act(async () => { vi.advanceTimersByTime(100); });
    expect(onRun).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledTimes(1);
  } finally { await act(async () => root.unmount()); }
});
