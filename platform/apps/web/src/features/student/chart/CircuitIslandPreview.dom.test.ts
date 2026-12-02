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
  requestFrame = vi.fn(() => 1);
  vi.stubGlobal('requestAnimationFrame', requestFrame);
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  observe = vi.fn(); disconnect = vi.fn();
  vi.stubGlobal('ResizeObserver', class { observe = observe; disconnect = disconnect; });
  host = document.createElement('div'); document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root?.unmount());
  root = undefined; host.remove(); vi.unstubAllGlobals();
});
async function renderPreview() {
  await act(async () => { root!.render(createElement(CircuitIslandPreview, { title: 'Circuit Isle', t: studentEn })); });
  await act(async () => { await vi.dynamicImportSettled(); });
}
const preview = () => host.querySelector('[role="group"]')!;
const buttons = () => [...host.querySelectorAll('button')].map(button => button.textContent);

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
    expect(preview().getAttribute('data-ready')).toBe('true');
    expect(buttons()).toEqual([studentEn.circuitActivate, studentEn.chartPause]);
    expect(mocks.renderers[0]!.render).toHaveBeenCalled();
    expect(requestFrame).toHaveBeenCalledTimes(1);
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
