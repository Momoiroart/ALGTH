import { document as page, find, removeDom, resetDom } from '../scratch-dom.test-helper';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { SandBoatLoader } from './SandBoatLoader';
import { sandBoatLoadingCopy as copy } from './sandBoatLoadingCopy';

const motion = vi.hoisted(() => ({ load: vi.fn(), to: vi.fn(), kill: vi.fn() }));
vi.mock('@algorithmics/course-sdk', () => ({ loadMotion: motion.load }));
let root: Root | null = null;
let reduced = false;
let change: (() => void) | undefined;
const removeListener = vi.fn();
beforeEach(() => {
  vi.useFakeTimers(); vi.clearAllMocks(); reduced = false; change = undefined;
  motion.to.mockReturnValue({ kill: motion.kill });
  motion.load.mockResolvedValue({ to: motion.to });
  Object.assign(window, { matchMedia: () => ({ get matches() { return reduced; }, addEventListener: (_: string, cb: () => void) => { change = cb; }, removeEventListener: removeListener }) });
  root = createRoot(page.body.appendChild(page.createElement('div')) as unknown as HTMLElement);
});
afterEach(async () => {
  await act(async () => root?.unmount()); root = null;
  vi.useRealTimers(); resetDom(); page.documentElement.removeAttribute('data-motion');
});
afterAll(removeDom);
const show = (locale: 'en' | 'th' = 'en', phase: 'lesson' | 'runtime' = 'lesson') => act(async () => root!.render(createElement(SandBoatLoader, { locale, phase })));
const advance = (ms: number) => act(async () => { vi.advanceTimersByTime(ms); });

describe('real pending-operation feedback (fake DOM, not visual acceptance)', () => {
  it('does not flash before 200ms; unmount clears both timers', async () => {
    await show(); await advance(199);
    expect(page.body.textContent).toBe('');
    expect(find(node => node.tagName === 'svg')).toBeNull();
    await act(async () => root!.unmount()); root = null;
    expect(vi.getTimerCount()).toBe(0);
    await advance(20000); expect(motion.load).not.toHaveBeenCalled();
  });
  it('shows indeterminate progress and a truthful tip, never a percentage or saved claim', async () => {
    await show(); await advance(200);
    expect(page.body.textContent).toContain(copy.en.lesson);
    expect(page.body.textContent).toContain(copy.en.tip);
    const progress = find(node => node.tagName === 'PROGRESS');
    expect(progress?.hasAttribute('value')).toBe(false);
    expect(progress?.getAttribute('aria-label')).toBe(copy.en.progress);
    expect(page.body.textContent).not.toMatch(/saved|\d+%/i);
    expect(motion.to).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ duration: 2.4, repeat: 1, yoyo: true }));
  });
  it('localizes the runtime label and the slow-wait recovery message', async () => {
    await show('th', 'runtime'); await advance(200);
    expect(page.body.textContent).toContain(copy.th.runtime);
    await advance(14800); expect(page.body.textContent).toContain(copy.th.waiting);
    expect(page.body.textContent).not.toContain(copy.th.runtime);
  });
  it('keeps a static boat for initial reduced motion without loading GSAP', async () => {
    reduced = true; await show(); await advance(200);
    expect(page.body.textContent).toContain(copy.en.lesson);
    expect(motion.load).not.toHaveBeenCalled();
  });
  it('keeps a static boat for calm mode', async () => {
    page.documentElement.setAttribute('data-motion', 'calm');
    await show(); await advance(200); expect(motion.load).not.toHaveBeenCalled();
  });
  it('kills motion when the device preference changes and removes listeners on unmount', async () => {
    await show(); await advance(200);
    reduced = true; await act(async () => change?.());
    expect(motion.kill).toHaveBeenCalledTimes(1);
    await act(async () => root!.unmount()); root = null;
    expect(removeListener).toHaveBeenCalledWith('change', expect.any(Function));
    expect(vi.getTimerCount()).toBe(0);
  });
  it('ignores a motion module that resolves after unmount', async () => {
    let resolve!: (value: { to: typeof motion.to }) => void;
    motion.load.mockReturnValue(new Promise(done => { resolve = done; }));
    await show(); await advance(200);
    await act(async () => root!.unmount()); root = null;
    await act(async () => resolve({ to: motion.to }));
    expect(motion.to).not.toHaveBeenCalled();
  });
  it('retains readable status if optional GSAP loading fails', async () => {
    motion.load.mockResolvedValue(null); await show(); await advance(200);
    expect(page.body.textContent).toContain(copy.en.lesson);
    expect(motion.to).not.toHaveBeenCalled();
  });
  it('wires existing lesson and runtime pending states without changing error/retry paths', () => {
    const lesson = readFileSync(new URL('../../../../apps/web/src/features/student/LessonPage.tsx', import.meta.url), 'utf8');
    const task = readFileSync(new URL('../pycode/CodeTask.tsx', import.meta.url), 'utf8');
    expect(lesson).toContain('return <SandBoatLoader key={lessonId} locale={auth.locale}/>');
    expect(lesson).toContain('if (query.isError || player.isError) return <DataState error retry=');
    expect(task).toContain('<SandBoatLoader locale={locale} phase="runtime"/>');
    // P1·B: a code step's editor opening shows the boat too, in the lesson flow and the older layouts alike.
    const player = readFileSync(new URL('../PyStepsPlayer.tsx', import.meta.url), 'utf8');
    expect(player.split('<Suspense fallback={<SandBoatLoader locale={locale} label={t.loadingTask}/>}>').length - 1).toBe(2);
    expect(player).not.toContain('className="py-code-loading"');
    expect(task).toContain("run.kind === 'unavailable' ? <p role=\"alert\">{t.pyUnavailable}</p>");
  });
});
