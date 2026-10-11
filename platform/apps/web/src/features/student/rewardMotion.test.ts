import { act, createElement, StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeDocument, type FakeNode } from '../auth/fake-dom';
import { useAwardMotion, useNewRewards } from './rewardMotion';
import type { Highlights } from './highlights';

const prefs = vi.hoisted(() => ({ lite: false, reducedMotion: false }));
vi.mock('../../lib/devicePrefs', () => ({ useDevicePrefs: () => prefs }));
let root: Root, container: FakeNode;
beforeEach(() => {
  vi.useFakeTimers(); prefs.lite = false; prefs.reducedMotion = false;
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.stubGlobal('window', { event: undefined, HTMLIFrameElement: class {} });
  container = new FakeDocument().createElement('div'); root = createRoot(container as unknown as HTMLElement);
});
afterEach(async () => { await act(async () => root.unmount()); vi.useRealTimers(); vi.unstubAllGlobals(); });
const tick = (ms: number) => act(async () => { vi.advanceTimersByTime(ms); });
function Award({ value, eligible = true }: { value: object; eligible?: boolean }) { return createElement('p', null, String(useAwardMotion(value, eligible))); }
const show = (value: object, eligible = true) => act(async () => root.render(createElement(StrictMode, null, createElement(Award, { value, eligible }))));

describe('saved-result motion lifecycle', () => {
  it('survives StrictMode effect replay, expires once, and does not replay after preference changes or remount', async () => {
    const value = {}; await show(value); expect(container.textContent).toBe('true');
    await tick(901); expect(container.textContent).toBe('false');
    prefs.lite = true; await show(value); prefs.lite = false; await show(value); expect(container.textContent).toBe('false');
    await act(async () => root.render(null)); await show(value); expect(container.textContent).toBe('false');
  });
  it('consumes calm arrivals without replaying them when motion returns', async () => {
    const value = {}; prefs.reducedMotion = true; await show(value); expect(container.textContent).toBe('false');
    prefs.reducedMotion = false; await show(value); expect(container.textContent).toBe('false');
    await show({}); expect(container.textContent).toBe('true');
    await tick(400); prefs.lite = true; await show({}); expect(container.textContent).toBe('false');
  });
  it('keeps repeated or unconfirmed hand-ins still', async () => {
    const value = {}; await show(value, false); expect(container.textContent).toBe('false');
    await show(value); expect(container.textContent).toBe('true');
  });
  it('announces only new saved rewards and stops their motion, preserving the final text', async () => {
    const learner = 'synthetic-hook-learner';
    const first: Highlights = { xp: 90, badges: [], compliments: [] };
    const next: Highlights = { ...first, xp: 100 };
    function Rewards({ value }: { value: Highlights }) { const result = useNewRewards(learner, value); return createElement('p', null, `${result.fresh.places.join(',')}:${result.moving}`); }
    const render = (value: Highlights) => act(async () => root.render(createElement(StrictMode, null, createElement(Rewards, { value }))));
    await render(first); expect(container.textContent).toBe(':true');
    await render(next); expect(container.textContent).toBe('garden:true');
    await tick(901); expect(container.textContent).toBe('garden:false');
    await act(async () => root.render(null)); await render(next); expect(container.textContent).toBe(':true');
  });
});
