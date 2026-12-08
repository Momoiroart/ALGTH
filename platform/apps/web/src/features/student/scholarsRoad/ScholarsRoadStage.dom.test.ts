// @vitest-environment jsdom
// apps vitest include only takes .test.ts, so this DOM test uses createElement instead of JSX.
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const prefs = vi.hoisted(() => ({ lite: false, reducedMotion: false }));
vi.mock('../../../lib/devicePrefs', () => ({ useDevicePrefs: () => prefs }));
const stage = vi.hoisted(() => ({ mounted: 0, disposed: 0, handles: [] as unknown[], stop: vi.fn(), play: vi.fn() }));
vi.mock('./roadStage', () => ({
  mountRoadStage: (_host: HTMLElement, options: { onReady?: () => void }) => {
    stage.mounted++;
    options.onReady?.();
    const handle = { ready: true, focusGate: () => {}, setPaused: () => {}, playCutscene: () => { stage.play(); return stage.stop; }, dispose: () => { stage.disposed++; } };
    stage.handles.push(handle);
    return handle;
  },
}));
import { ScholarsRoadStage } from './ScholarsRoadStage';
import { ScholarsRoad } from './ScholarsRoad';

let host: HTMLDivElement;
let root: Root | undefined;
let mounted: unknown = 'unset';
const mount = () => {
  mounted = 'unset';
  act(() => {
    root = createRoot(host);
    root.render(createElement(ScholarsRoadStage, { gates: ['d1-hall', 'd2-academy'], locale: 'th', title: 'หอโคมไฟ', onStage: (handle: unknown) => { mounted = handle; } }));
  });
};

beforeEach(() => { host = document.createElement('div'); document.body.append(host); prefs.lite = false; prefs.reducedMotion = false; stage.mounted = 0; stage.disposed = 0; stage.handles = []; });
afterEach(() => { act(() => root?.unmount()); host.remove(); root = undefined; });

describe('ScholarsRoadStage', () => {
  it('stops the intro when the learner clicks Skip without removing the map', async () => {
    localStorage.clear();
    await act(async () => {
      root = createRoot(host);
      root.render(createElement(ScholarsRoad, { showStage: true, learnerId: 'skip-fixture', locale: 'en',
        papers: [{ slug: 'hkico-scratch-set4-final', set: 4, marked: true }] }));
    });
    expect(stage.play).toHaveBeenCalledTimes(1);
    const button = host.querySelector<HTMLButtonElement>('.road-tour-skip');
    expect(button?.textContent).toBe('Skip');
    act(() => button?.click());
    expect(stage.stop).toHaveBeenCalledTimes(1);
    expect(host.querySelector('.road-tour')).toBeNull();
    expect(stage.disposed).toBe(0);
  });
  it('mounts the 3D scene on the map page when the device allows it', async () => {
    mount();
    await act(async () => { await Promise.resolve(); });
    expect(host.querySelector('[data-testid=scholars-road-stage]')!.getAttribute('data-mode')).toBe('3d');
    expect(stage.mounted).toBe(1);
  });

  it('falls back to the still Stage25D for Lite and reduced motion, never a blank panel', async () => {
    prefs.lite = true;
    mount();
    await act(async () => { await Promise.resolve(); });
    expect(host.querySelector('[data-testid=scholars-road-stage]')!.getAttribute('data-mode')).toBe('still');
    expect(host.querySelector('[data-testid=stage25d]')).not.toBeNull();
    // The painted gate still is wired as the first layer; the file itself is produced by render-stills.mjs.
    expect(host.querySelector('.stage25d-layer')!.getAttribute('src')).toContain('course-wallpaper/hkico-road-still-d1-hall.webp');
    // Still mode reports no 3D handle (the harness used to read "booting" forever here).
    expect(mounted).toBeNull();
    expect(stage.mounted).toBe(0);
  });

  it('hands the mounted stage to the caller and null on unmount', async () => {
    mount();
    await act(async () => { await Promise.resolve(); });
    expect(mounted).toBe(stage.handles[0]);
    act(() => root?.unmount());
    root = undefined;
    expect(mounted).toBeNull();
  });

  it('disposes the scene on unmount', async () => {
    mount();
    await act(async () => { await Promise.resolve(); });
    expect(stage.mounted).toBe(1);
    act(() => root?.unmount());
    root = undefined;
    expect(stage.disposed).toBe(1);
  });
});
