import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import { FakeDocument, FakeNode, reactProps } from '../fake-dom';
import { FriendDemo } from './FriendDemo';
import { journeyEn } from './copy';
import { demoStepMs, type DemoFrame } from './demo';

const find = (node: FakeNode, check: (n: FakeNode) => boolean): FakeNode | null => check(node) ? node : node.childNodes.reduce<FakeNode | null>((hit, child) => hit ?? find(child, check), null);
let root: Root, container: FakeNode;
beforeEach(() => {
  vi.useFakeTimers(); (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.stubGlobal('window', { event: undefined, HTMLIFrameElement: class {} });
  container = new FakeDocument().createElement('div'); root = createRoot(container as unknown as HTMLElement);
});
afterEach(async () => { await act(async () => root.unmount()); vi.useRealTimers(); vi.unstubAllGlobals(); });
const show = (onFrame: (frame: DemoFrame | null) => void, calm = false, paused = false, unavailable = false) => act(async () => root.render(createElement(FriendDemo, { station: 2, t: journeyEn, locale: 'en', calm, paused, unavailable, onPause: vi.fn(), onFrame })));
const click = (text: string) => act(async () => {
  const node = find(container, n => n.nodeName === 'BUTTON' && n.textContent === text)!;
  (reactProps(node).onClick as () => void)();
});
it('keeps a toy from running against an unloaded island, then enables it after arrival', async () => {
  const onFrame = vi.fn(); await show(onFrame, false, false, true); await click(journeyEn.run);
  expect(onFrame.mock.lastCall![0]).toMatchObject({running: false, run: 0});
  expect(find(container, n => n.nodeName === 'BUTTON' && n.textContent === journeyEn.run)!.attributes).toHaveProperty('disabled');
  await show(onFrame); await click(journeyEn.run);
  expect(onFrame.mock.lastCall![0]).toMatchObject({running: true, run: 1});
  await show(onFrame, false, false, true); await act(async () => vi.advanceTimersByTime(demoStepMs(2) * 3));
  expect(onFrame.mock.lastCall![0].completed).toBe(0);
});
it('runs the fixed nested loop in bounded walk-and-plant steps, freezes on Pause, and clears on exit', async () => {
  const onFrame = vi.fn(); await show(onFrame); await click(journeyEn.run);
  await act(async () => vi.advanceTimersByTime(demoStepMs(2))); expect(onFrame.mock.lastCall![0].completed).toBe(1);
  await show(onFrame, false, true); await act(async () => vi.advanceTimersByTime(2000)); expect(onFrame.mock.lastCall![0].completed).toBe(1);
  await show(onFrame);
  for (let i = 0; i < 5; i++) await act(async () => vi.advanceTimersByTime(demoStepMs(2)));
  expect(onFrame.mock.lastCall![0]).toMatchObject({ completed: 6, running: false, count: 3 });
  await act(async () => root.unmount()); expect(onFrame.mock.lastCall![0]).toBeNull(); expect(vi.getTimerCount()).toBe(0);
});
it('calm mode shows the final state immediately and never starts a timer', async () => {
  const onFrame = vi.fn(); await show(onFrame, true); await click(journeyEn.run);
  expect(onFrame.mock.lastCall![0]).toMatchObject({ completed: 6, running: false }); expect(vi.getTimerCount()).toBe(0);
  expect(container.textContent).toContain(journeyEn.done); expect(container.textContent).not.toContain('✓');
});
it('keeps Run and bounded steppers focusable while refusing repeated or out-of-range actions', async () => {
  const onFrame = vi.fn(); await show(onFrame);
  const run = find(container, n => n.nodeName === 'BUTTON' && n.textContent === journeyEn.run)!;
  run.focus(); await act(async () => (reactProps(run).onClick as () => void)());
  expect(run.attributes).not.toHaveProperty('disabled'); expect(run.attributes['aria-disabled']).toBe('true');
  expect(container.ownerDocument?.activeElement).toBe(run);
  await act(async () => (reactProps(run).onClick as () => void)()); expect(onFrame.mock.lastCall![0].run).toBe(1);
  const less = find(container, n => n.attributes['aria-label'] === journeyEn.less)!;
  less.focus(); for (let n = 0; n < 3; n++) await act(async () => (reactProps(less).onClick as () => void)());
  expect(onFrame.mock.lastCall![0].count).toBe(1); expect(less.attributes).not.toHaveProperty('disabled');
  expect(less.attributes['aria-disabled']).toBe('true'); expect(container.ownerDocument?.activeElement).toBe(less);
});
it('freezes demo steps while the document is hidden, then resumes without a burst', async () => {
  const events = new Map<string, () => void>();
  const doc = { hidden: false, addEventListener: (name: string, fn: () => void) => events.set(name, fn), removeEventListener: (name: string) => events.delete(name) };
  vi.stubGlobal('document', doc);
  const onFrame = vi.fn(); await show(onFrame); await click(journeyEn.run);
  await act(async () => { doc.hidden = true; events.get('visibilitychange')!(); });
  await act(async () => vi.advanceTimersByTime(2000)); expect(onFrame.mock.lastCall![0].completed).toBe(0);
  await act(async () => { doc.hidden = false; events.get('visibilitychange')!(); });
  await act(async () => vi.advanceTimersByTime(demoStepMs(2))); expect(onFrame.mock.lastCall![0].completed).toBe(1);
  await act(async () => root.unmount()); expect(events.size).toBe(0); expect(vi.getTimerCount()).toBe(0);
});
