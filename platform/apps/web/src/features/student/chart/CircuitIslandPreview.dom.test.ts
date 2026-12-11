// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Group, Mesh, MeshStandardMaterial, BoxGeometry, Texture } from 'three';
import { studentEn } from '../../../i18n/student.en';
import { CircuitIslandPreview } from './CircuitIslandPreview';

const mocks = vi.hoisted(() => ({
  prefs: { lite: false, reducedMotion: false },
  load: vi.fn(),
  renderers: [] as Array<{
    domElement: HTMLCanvasElement;
    setPixelRatio: ReturnType<typeof vi.fn>;
    setSize: ReturnType<typeof vi.fn>;
    render: ReturnType<typeof vi.fn>;
    dispose: ReturnType<typeof vi.fn>;
  }>,
  compose: vi.fn(),
  bind: vi.fn(),
}));
vi.mock('../../../lib/devicePrefs', () => ({ useDevicePrefs: () => mocks.prefs }));
vi.mock('three', async importOriginal => {
  const actual = await importOriginal<typeof import('three')>();
  return {
    ...actual,
    WebGLRenderer: class {
      domElement = document.createElement('canvas');
      setPixelRatio = vi.fn();
      setSize = vi.fn();
      render = vi.fn();
      dispose = vi.fn();
      constructor() { mocks.renderers.push(this); }
    },
  };
});
vi.mock('three/addons/loaders/GLTFLoader.js', () => ({
  GLTFLoader: class { loadAsync = mocks.load; },
}));
vi.mock('./assets/ck8-circuit/island-composition.mjs', () => ({ createCircuitIsland: mocks.compose }));
vi.mock('./assets/ck8-circuit/circuit-state.mjs', () => ({ bindCircuitState: mocks.bind }));

function deferred() {
  let resolve!: (value: { scene: Group }) => void;
  let reject!: (reason: Error) => void;
  const promise = new Promise<{ scene: Group }>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

// Real Three scene nodes exercise instanceof/traversal and geometry/material/texture ownership.
function asset() {
  const texture = new Texture();
  const material = new MeshStandardMaterial({ map: texture });
  const geometry = new BoxGeometry(1, 1, 1);
  const scene = new Group();
  scene.add(new Mesh(geometry, material));
  // A sibling sharing resources must not cause double disposal.
  scene.add(new Mesh(geometry, material));
  return {
    scene,
    geometry: vi.spyOn(geometry, 'dispose'),
    material: vi.spyOn(material, 'dispose'),
    texture: vi.spyOn(texture, 'dispose'),
  };
}
function expectDisposed(value: ReturnType<typeof asset>) {
  expect(value.geometry).toHaveBeenCalledTimes(1);
  expect(value.material).toHaveBeenCalledTimes(1);
  expect(value.texture).toHaveBeenCalledTimes(1);
}

let root: Root | undefined;
let host: HTMLDivElement;
let power: ReturnType<typeof deferred>;
let bridge: ReturnType<typeof deferred>;
let requestFrame: ReturnType<typeof vi.fn>;
let observe: ReturnType<typeof vi.fn>;
let disconnect: ReturnType<typeof vi.fn>;
let frames: Map<number, FrameRequestCallback>;
let intersect: ((visible: boolean, ratio?: number) => void) | undefined;
let thresholds: number[];
let resize: (() => void) | undefined;
let hidden: boolean;

beforeEach(() => {
  vi.clearAllMocks();
  mocks.renderers.length = 0;
  mocks.prefs = { lite: false, reducedMotion: false };
  power = deferred(); bridge = deferred();
  mocks.load.mockReset().mockImplementationOnce(() => power.promise).mockImplementationOnce(() => bridge.promise);
  mocks.compose.mockImplementation((powerScene: Group, bridgeScene: Group) => {
    const island = new Group(); island.add(powerScene, bridgeScene);
    return { root: island, powerNode: powerScene, relayNode: powerScene, bridge: bridgeScene };
  });
  mocks.bind.mockImplementation(() => ({ set: vi.fn(), dispose: vi.fn() }));
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  frames = new Map(); intersect = undefined; resize = undefined; hidden = false;
  vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden);
  let frameId = 0;
  requestFrame = vi.fn((callback: FrameRequestCallback) => {
    frames.set(++frameId, callback);
    return frameId;
  });
  vi.stubGlobal('requestAnimationFrame', requestFrame);
  vi.stubGlobal('cancelAnimationFrame', (id: number) => { frames.delete(id); });
  observe = vi.fn(); disconnect = vi.fn();
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback: ResizeObserverCallback) { resize = () => callback([], this as unknown as ResizeObserver); }
    observe = observe;
    disconnect = disconnect;
  });
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
      thresholds = typeof options?.threshold === 'number' ? [options.threshold] : options?.threshold ?? [0];
      intersect = (visible, ratio = visible ? 1 : 0) => callback([{ isIntersecting: visible, intersectionRatio: ratio } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
    }
    observe() { /* The test drives intersection entry delivery. */ }
    disconnect() { /* The browser would stop delivering entries. */ }
  });
  host = document.createElement('div'); document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root?.unmount());
  root = undefined; host.remove(); delete document.documentElement.dataset.motion;
  vi.restoreAllMocks(); vi.unstubAllGlobals();
});
async function renderPreview() {
  await act(async () => { root!.render(createElement(CircuitIslandPreview, { title: 'Circuit Isle', t: studentEn })); });
  await act(async () => { await vi.dynamicImportSettled(); });
}
const preview = () => host.querySelector('[role="group"]')!;
const buttons = () => [...host.querySelectorAll('button')].map(button => button.textContent);
const click = (label: string) => [...host.querySelectorAll('button')].find(button => button.textContent === label)!.click();

async function loadPreview() {
  await renderPreview();
  await act(async () => { power.resolve(asset()); bridge.resolve(asset()); });
  return mocks.renderers[0]!;
}
function tick(now: number) {
  for (const [id, draw] of [...frames]) {
    if (frames.delete(id)) draw(now);
  }
}
function setHidden(value: boolean) {
  hidden = value;
  document.dispatchEvent(new Event('visibilitychange'));
}

describe('CircuitIslandPreview frame lifecycle', () => {
  it('observes a positive-area threshold so edge contact does not stall or keep drawing', async () => {
    const renderer = await loadPreview();
    const threshold = thresholds.find(value => value > 0 && value < .01);
    expect(threshold).toBeDefined();
    await act(async () => { intersect?.(true, 0); tick(1000); });
    expect(renderer.render).not.toHaveBeenCalled();
    await act(async () => { intersect?.(true, .01); tick(1016); });
    expect(renderer.render).toHaveBeenCalledTimes(1);
    await act(async () => { intersect?.(true, 0); tick(1032); });
    expect(renderer.render).toHaveBeenCalledTimes(1);
    expect(frames.size).toBe(0);
  });
  it('keeps the poster and does not draw or queue frames before intersection, even on resize', async () => {
    const renderer = await loadPreview();
    await act(async () => { intersect?.(false); resize?.(); tick(1000); });
    expect(renderer.render.mock.calls.length).toBe(0);
    expect(frames.size).toBe(0);
    expect(preview().getAttribute('data-ready')).toBe('false');
    expect(host.querySelector('img')).not.toBeNull();

    await act(async () => { intersect?.(true); });
    expect(host.querySelector('img')).not.toBeNull();
    await act(async () => { tick(1016); });
    expect(renderer.render).toHaveBeenCalledTimes(1);
    expect(preview().getAttribute('data-ready')).toBe('true');
    expect(host.querySelector('img')).toBeNull();
  });

  it.each(['outside the viewport', 'in a hidden tab'] as const)('cancels drawing %s and restarts one loop without advancing the clock', async (reason) => {
    const setVisible = (visible: boolean) => {
      if (reason === 'in a hidden tab') setHidden(!visible);
      else intersect?.(visible);
    };
    const renderer = await loadPreview();
    await act(async () => { intersect?.(true); tick(1000); tick(1016); });
    const pose = mocks.bind.mock.results[0]!.value.set;
    expect(pose).toHaveBeenLastCalledWith('idle', .016, false);
    expect(frames.size).toBe(1);
    const draws = renderer.render.mock.calls.length;

    await act(async () => { setVisible(false); });
    expect(frames.size).toBe(0);
    await act(async () => { resize?.(); tick(5000); });
    expect(renderer.render).toHaveBeenCalledTimes(draws);

    await act(async () => { setVisible(true); setVisible(true); resize?.(); });
    expect(frames.size).toBe(1);
    await act(async () => { tick(10000); });
    expect(renderer.render).toHaveBeenCalledTimes(draws + 1);
    expect(pose).toHaveBeenLastCalledWith('idle', .016, false);
    expect(frames.size).toBe(1);
  });

  it.each(['pause', 'reduced', 'calm'] as const)('uses only one-shot frames for Activate and resize with %s motion', async (mode) => {
    if (mode === 'reduced') mocks.prefs.reducedMotion = true;
    if (mode === 'calm') document.documentElement.dataset.motion = 'calm';
    const renderer = await loadPreview();
    await act(async () => { intersect?.(true); tick(1000); });
    if (mode === 'pause') {
      await act(async () => { click(studentEn.chartPause); });
      await act(async () => { tick(1016); });
    }
    expect(frames.size).toBe(0);
    const draws = renderer.render.mock.calls.length;

    await act(async () => { click(studentEn.circuitActivate); tick(1032); });
    expect(renderer.render).toHaveBeenCalledTimes(draws + 1);
    expect(mocks.bind.mock.results[0]!.value.set).toHaveBeenLastCalledWith('activate', 0, true);
    expect(frames.size).toBe(0);

    await act(async () => { resize?.(); tick(1048); });
    expect(renderer.render).toHaveBeenCalledTimes(draws + 2);
    expect(frames.size).toBe(0);
  });
});

// Director 3560e6d8: the shell is statically reachable from StudentHome, so it must hold no three.js code; the scene is a
// chunk of its own (circuitIslandMount.ts) that is fetched only when a preview mounts outside Lite.
describe('CircuitIslandPreview lazy scene', () => {
  it('keeps three.js out of the shell: only the scene module names WebGLRenderer, and the shell imports it dynamically', async () => {
    const { readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const shell = readFileSync(join(__dirname, 'CircuitIslandPreview.tsx'), 'utf8');
    const scene = readFileSync(join(__dirname, 'circuitIslandMount.ts'), 'utf8');
    expect(shell).not.toMatch(/WebGLRenderer|from 'three'|import\('three'\)|GLTFLoader/);
    expect(shell).not.toMatch(/^import [^;]*circuitIslandMount/m);
    expect(shell).toContain("import('./circuitIslandMount')");
    expect(scene).toContain('new T.WebGLRenderer');
    const parent = readFileSync(join(__dirname, 'ModuleIslandScene.tsx'), 'utf8');
    expect(parent).not.toMatch(/circuitIslandMount|WebGLRenderer/);
  });

  it('Lite shows the poster and never fetches the scene or three.js', async () => {
    mocks.prefs.lite = true;
    await renderPreview();
    expect(mocks.renderers).toHaveLength(0);
    expect(mocks.load).not.toHaveBeenCalled();
    expect(preview().getAttribute('data-mode')).toBe('fallback');
    expect(host.querySelector('img')).not.toBeNull();
    expect(host.querySelector('canvas')).toBeNull();
    expect(buttons()).toEqual([]);
  });

  // React's act() flushes effects and awaits pending microtasks, so in jsdom the scene chunk is already loaded when the
  // render act() returns. The unmount race is therefore driven inside ONE act: render, unmount, then let imports settle.
  it('unmounting before the scene chunk arrives starts no renderer', async () => {
    await act(async () => {
      root!.render(createElement(CircuitIslandPreview, { title: 'Circuit Isle', t: studentEn }));
      root!.unmount();
    });
    root = undefined;
    await act(async () => { await vi.dynamicImportSettled(); });
    expect(mocks.renderers).toHaveLength(0);
    expect(mocks.load).not.toHaveBeenCalled();
  });
});

describe('CircuitIslandPreview resource lifecycle', () => {
  it('disposes an already-loaded GLTF when its sibling rejects', async () => {
    await renderPreview();
    expect(mocks.load).toHaveBeenCalledTimes(2);
    const loaded = asset();
    await act(async () => { power.resolve(loaded); });
    expect(loaded.geometry).not.toHaveBeenCalled();
    await act(async () => { bridge.reject(new Error('bridge download failed')); });
    expectDisposed(loaded);
    expect(mocks.renderers[0]!.dispose).toHaveBeenCalledTimes(1);
    expect(host.querySelector('canvas')).toBeNull();
    expect(preview().getAttribute('data-mode')).toBe('fallback');
    expect(buttons()).toEqual([studentEn.tryAgain]);
    expect(mocks.compose).not.toHaveBeenCalled();
    expect(requestFrame).not.toHaveBeenCalled();
    await act(async () => root!.unmount()); root = undefined;
    expectDisposed(loaded);
  });

  it('disposes both GLTFs that resolve after unmount without composing or rendering', async () => {
    await renderPreview();
    expect(mocks.load).toHaveBeenCalledTimes(2);
    const renderer = mocks.renderers[0]!;
    await act(async () => root!.unmount()); root = undefined;
    expect(renderer.dispose).toHaveBeenCalledTimes(1);
    const first = asset(), second = asset();
    await act(async () => { power.resolve(first); });
    expectDisposed(first);
    await act(async () => { bridge.resolve(second); });
    expectDisposed(first); expectDisposed(second);
    expect(mocks.compose).not.toHaveBeenCalled();
    expect(renderer.render).not.toHaveBeenCalled();
    expect(requestFrame).not.toHaveBeenCalled();
    expect(host.querySelector('canvas')).toBeNull();
  });

  it('hides Activate and Pause when a ready preview switches to Lite', async () => {
    await renderPreview();
    const first = asset(), second = asset();
    await act(async () => { power.resolve(first); bridge.resolve(second); });
    await act(async () => { intersect?.(true); tick(1000); });
    expect(preview().getAttribute('data-ready')).toBe('true');
    expect(buttons()).toEqual([studentEn.circuitActivate, studentEn.chartPause]);
    expect(mocks.renderers[0]!.render).toHaveBeenCalled();
    expect(frames.size).toBe(1);
    mocks.prefs = { ...mocks.prefs, lite: true };
    await renderPreview();
    expect(buttons()).toEqual([]);
    expect(preview().getAttribute('data-mode')).toBe('fallback');
    expect(preview().getAttribute('data-ready')).toBe('false');
    expect(host.querySelector('img')).not.toBeNull();
    expect(host.querySelector('canvas')).toBeNull();
    expect(mocks.renderers[0]!.dispose).toHaveBeenCalledTimes(1);
    expect(disconnect).toHaveBeenCalledTimes(1);
    expectDisposed(first); expectDisposed(second);
  });

  it('never starts rendering when the WebGL context is lost during loading', async () => {
    await renderPreview();
    expect(mocks.load).toHaveBeenCalledTimes(2);
    const renderer = mocks.renderers[0]!;
    const lost = new Event('webglcontextlost', { cancelable: true });
    await act(async () => { renderer.domElement.dispatchEvent(lost); });
    expect(lost.defaultPrevented).toBe(true);
    expect(renderer.dispose).toHaveBeenCalledTimes(1);
    const first = asset(), second = asset();
    await act(async () => { power.resolve(first); bridge.resolve(second); });
    expectDisposed(first); expectDisposed(second);
    expect(mocks.compose).not.toHaveBeenCalled();
    expect(mocks.bind).not.toHaveBeenCalled();
    expect(renderer.render).not.toHaveBeenCalled();
    expect(requestFrame).not.toHaveBeenCalled();
    expect(observe).not.toHaveBeenCalled();
    expect(preview().getAttribute('data-ready')).toBe('false');
    expect(preview().getAttribute('data-mode')).toBe('fallback');
    expect(buttons()).toEqual([studentEn.tryAgain]);
    expect(host.querySelector('canvas')).toBeNull();
  });
});
