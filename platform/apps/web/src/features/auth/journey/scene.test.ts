import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type * as Three from 'three';
import { JourneyQuality, JourneyRail } from './rail';
import { mountJourney, type JourneyScene, type JourneyView } from './scene';
import { MODEL_NAMES, type JourneyModels } from './models';

// Use real scene graph/math/geometry with a renderer double: no browser or GPU claims.
const rendered = vi.hoisted(() => ({ antialias: false, ratios: [] as number[], disposals: 0, contexts: 0, scene: null as unknown, camera: null as unknown }));
vi.mock('three', async importOriginal => {
  const real = await importOriginal<typeof Three>();
  return { ...real, TextureLoader: class { load() { return new real.Texture(); } }, WebGLRenderer: class {
    constructor(options: { antialias: boolean }) { rendered.antialias = options.antialias; }
    outputColorSpace = ''; info = { render: { triangles: 0, calls: 0 } };
    setClearColor() {} setSize() {}
    setPixelRatio(n: number) { rendered.ratios.push(n); }
    render(scene: Three.Scene, camera: Three.Camera) { scene.updateMatrixWorld(); camera.updateMatrixWorld(); rendered.scene = scene; rendered.camera = camera; }
    dispose() { rendered.disposals++; } forceContextLoss() { rendered.contexts++; }
  } };
});

describe('journey scene scheduling and disposal with a renderer double', () => {
  let callbacks: Map<number, FrameRequestCallback>, sequence: number, canvas: { dataset: Record<string, string>; remove: ReturnType<typeof vi.fn> };
  let media: { matches: boolean; addEventListener: ReturnType<typeof vi.fn>; removeEventListener: ReturnType<typeof vi.fn> }[];
  let mounted: JourneyScene[];
  beforeEach(() => {
    vi.useFakeTimers(); callbacks = new Map(); sequence = 0; mounted = []; media = [];
    Object.assign(rendered, { ratios: [], disposals: 0, contexts: 0, scene: null, camera: null });
    canvas = { dataset: {}, remove: vi.fn() };
    const node = { ...canvas, getContext: () => ({}), setAttribute: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn() };
    vi.stubGlobal('document', { hidden: false, createElement: () => node, addEventListener: vi.fn(), removeEventListener: vi.fn() });
    vi.stubGlobal('window', { addEventListener: vi.fn(), removeEventListener: vi.fn() });
    vi.stubGlobal('navigator', { hardwareConcurrency: 12, deviceMemory: 8 }); vi.stubGlobal('devicePixelRatio', 2);
    vi.stubGlobal('matchMedia', () => { const m = { matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }; media.push(m); return m; });
    vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => { const id = ++sequence; callbacks.set(id, f); return id; });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => callbacks.delete(id));
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
    vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} });
  });
  afterEach(() => { mounted.forEach(s => s.dispose()); vi.useRealTimers(); vi.unstubAllGlobals(); });
  const frame = (time: number) => { const pending = [...callbacks.values()]; callbacks.clear(); pending.forEach(f => f(time)); };
  const mount = async (quality = new JourneyQuality(), width = 1200, height = 800, view: JourneyView = { calm: false, paused: false, sheet: false, focus: null, held: false }) => {
    const host = { dataset: {}, clientWidth: width, clientHeight: height, getBoundingClientRect: () => ({ width, height }), appendChild: vi.fn(), removeAttribute: vi.fn() };
    const rail = new JourneyRail(), ready = vi.fn();
    const real = await import('three');
    const assets = Object.fromEntries(MODEL_NAMES.map(name => {
      const scene = new real.Group(); scene.add(new real.Mesh(new real.BoxGeometry(1, 2, 1), new real.MeshStandardMaterial()));
      return [name, { scene, animations: [] }];
    })) as unknown as JourneyModels;
    const dispose = vi.fn(), failed = vi.fn(), layout = vi.fn();
    const scene = mountJourney(host as unknown as HTMLElement, rail, { read: () => view, station: vi.fn(), layout, failed, ready }, quality, () => ({ promise: Promise.resolve(assets), dispose }));
    mounted.push(scene); await Promise.resolve(); return { scene, rail, ready, quality, dispose, failed, host, layout };
  };
  it('smooths edges on first/high quality, respecting an existing low ceiling', async () => {
    await mount(); expect(rendered.antialias).toBe(true);
    const low = new JourneyQuality(); low.limit('low');
    await mount(low); expect(rendered.antialias).toBe(false);
  });
  it('keeps the measured Low ceiling and skips the probe after disposing and remounting', async () => {
    const first = await mount(); for (let f = 1; f <= 60; f++) frame(f * 16.67);
    expect(first.ready).toHaveBeenCalledOnce(); expect(first.quality.tier).toBe('high');
    first.quality.limit('low'); first.scene.dispose();
    const second = await mount(first.quality); frame(1100);
    expect(second.ready).toHaveBeenCalledOnce(); expect(canvas.dataset.tier).toBe('low');
    expect(rendered.ratios.at(-1)).toBe(1); expect(first.quality.probeFrames).toBe(60);
    expect(rendered.disposals).toBe(1); expect(rendered.contexts).toBe(1);
  });
  it('ignores idle wake gaps, samples continuous camera travel, and updates DPR without a host resize', async () => {
    const quality = new JourneyQuality(); quality.limit('high'); quality.probeFrames = 60;
    const record = vi.spyOn(quality, 'recordBusy'), p = await mount(quality); frame(100);
    vi.advanceTimersByTime(50); frame(150); expect(record).not.toHaveBeenCalled();
    p.rail.go(5); p.scene.wake(); frame(200); frame(216.67); expect(record).toHaveBeenCalledOnce();
    expect(record.mock.calls[0]![0]).toBeCloseTo(16.67);
    vi.stubGlobal('devicePixelRatio', 0.8);
    const resolution = media[1]!; (resolution.addEventListener.mock.calls[0]![1] as () => void)();
    expect(rendered.ratios.at(-1)).toBe(0.8); expect(resolution.removeEventListener).toHaveBeenCalledOnce();
    p.scene.dispose(); expect(callbacks.size).toBe(0); expect(vi.getTimerCount()).toBe(0); expect(canvas.remove).toHaveBeenCalledOnce(); expect(p.dispose).toHaveBeenCalledOnce();
  });
  it('leaves the garden free of the redundant moon gate', async () => {
    await mount(); frame(100);
    expect((rendered.scene as Three.Scene).getObjectByName('moon-gate')).toBeUndefined();
  });
  it('keeps the lantern small and the seamless sky around the camera throughout travel', async () => {
    const p = await mount(); frame(100);
    p.rail.go(5); p.scene.wake();
    for (let f = 1; f < 150; f++) {
      frame(100 + f * 16.67);
      const scene = rendered.scene as Three.Scene, camera = rendered.camera as Three.Camera;
      const lantern = scene.getObjectByName('boat-lantern-glow')!;
      expect(lantern.scale.x).toBeCloseTo(.09);
      const sky = scene.getObjectByName('journey-dusk-sky') as Three.Mesh;
      expect(sky.position.distanceTo(camera.position)).toBeLessThan(.001);
      expect(sky.material).toMatchObject({ depthWrite: false, fog: false });
    }
  });
  it('frames phone friends and their greeting below the HUD and above the caption', async () => {
    const THREE = await import('three');
    const quality = new JourneyQuality(); quality.limit('low');
    const p = await mount(quality, 390, 778); frame(100);
    for (const [index, name] of [[1, 'wun'], [2, 'tumtum'], [3, 'tao'], [4, 'mok']] as const) {
      p.rail.go(index, true); p.scene.wake();
      for (let f = 1; f < 120; f++) { p.scene.wake(); frame((index * 120 + f) * 16.67); }
      const scene = rendered.scene as Three.Scene, camera = rendered.camera as Three.PerspectiveCamera;
      const body = scene.getObjectByName(`${name}-friend`)!;
      const box = new THREE.Box3().setFromObject(body), points: Three.Vector3[] = [];
      for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) points.push(new THREE.Vector3(x, y, z).project(camera));
      const screenY = points.map(v => (1 - v.y) * 778 / 2);
      expect(Math.min(...screenY), `${name} below HUD`).toBeGreaterThan(110);
      expect(Math.max(...screenY), `${name} above caption`).toBeLessThan(420);
      const anchor = p.layout.mock.calls.at(-1)![0];
      expect(anchor.visible).toBe(true);
      // CSS puts the 44px control 20px beneath this ground anchor.
      expect(anchor.y + 20).toBeGreaterThan(Math.max(...screenY) - 20);
      expect(anchor.y + 64).toBeLessThan(436);
    }
  });
  it.each([[834, 1036], [390, 778]])('keeps Tao and the carriage inspection point above the compact panel at %dx%d', async (width, height) => {
    const THREE = await import('three'), quality = new JourneyQuality(); quality.limit('low');
    const p = await mount(quality, width, height, { calm: false, paused: false, sheet: true, focus: 3, held: false });
    p.rail.go(3, true); p.scene.wake(); frame(100);
    const scene = rendered.scene as Three.Scene, camera = rendered.camera as Three.PerspectiveCamera;
    expect(scene.getObjectByName('navigation-hoops')!.visible).toBe(false);
    const island = scene.getObjectByName('tao-friend')!.parent!;
    for (const x of [-1.5, 1]) for (const y of [.4, 2.5]) {
      const point = island.localToWorld(new THREE.Vector3(x, y, 2.7)).project(camera);
      expect((point.x + 1) * width / 2).toBeGreaterThan(12);
      expect((point.x + 1) * width / 2).toBeLessThan(width - 12);
      expect((1 - point.y) * height / 2).toBeGreaterThan(100);
      expect((1 - point.y) * height / 2).toBeLessThan(height * .58 - 8);
    }
  });
  it.each([[1920, 1004], [820, 1104], [390, 778]])('keeps channel posts clear of Mok at %dx%d', async (width, height) => {
    const THREE = await import('three');
    const p = await mount(new JourneyQuality(), width, height); p.rail.go(4, true); frame(100);
    const scene = rendered.scene as Three.Scene, camera = rendered.camera as Three.Camera;
    const mok = scene.getObjectByName('mok-friend')!, center = mok.getWorldPosition(new THREE.Vector3()).project(camera);
    const posts = scene.getObjectByName('channel-posts') as Three.InstancedMesh, transform = new THREE.Matrix4();
    let visible = 0;
    for (let i = 0; i < posts.count; i++) {
      posts.getMatrixAt(i, transform);
      const position = new THREE.Vector3().setFromMatrixPosition(transform), scale = new THREE.Vector3().setFromMatrixScale(transform);
      if (scale.y < .1) continue;
      visible++;
      // A tall post in the central friend's projected column must be behind them.
      const top = position.clone().add(new THREE.Vector3(0, scale.y / 2, 0)).project(camera);
      if (top.z > -1 && top.z < center.z && Math.abs(top.x - center.x) < .35) expect(top.y).toBeLessThan(center.y - .4);
    }
    expect(visible).toBeGreaterThan(0); // Preserve distant route detail.
  });
  it('places a real Mok mesh at the fog stop and hides it at other stops', async () => {
    const p = await mount(); frame(100);
    const mok = (rendered.scene as Three.Scene).getObjectByName('mok-friend')!;
    expect(mok).toBeDefined(); expect(mok.visible).toBe(false);
    let meshes = 0, sprites = 0;
    mok.traverse(node => { if ((node as Three.Mesh).isMesh) meshes++; if ((node as Three.Sprite).isSprite) sprites++; });
    expect(meshes).toBeGreaterThan(0); expect(sprites).toBe(0);
    p.rail.go(4); p.scene.wake();
    for (let f = 1; f < 150; f++) frame(100 + f * 16.67);
    expect(mok.visible).toBe(true);
    expect(mok.position.y).toBeGreaterThan(.6); expect(mok.position.y).toBeLessThan(.9);
    p.rail.go(5); p.scene.wake();
    for (let f = 1; f < 150; f++) frame(2600 + f * 16.67);
    expect(mok.visible).toBe(false);
  });
  it('keeps hoop motion below the 90 degree ceiling with independently sampled frame clocks', async () => {
    const quality = new JourneyQuality(); quality.limit('low'); const p = await mount(quality); frame(100);
    p.rail.go(5); p.scene.wake();
    const samples: [number, number][] = [];
    for (let f = 1; f <= 150; f++) {
      const at = 100 + f * 16.67; frame(at);
      // Another rAF reader can run before or after the scene in adjacent frames.
      samples.push([at + (f % 13 === 0 ? -8 : 8), Number((p.host.dataset as Record<string, string>).hoopSpin)]);
    }
    let peak = 0;
    for (let i = 0, j = 0; i < samples.length; i++) {
      while (j < samples.length && samples[j]![0] - samples[i]![0] < 200) j++;
      if (j >= samples.length) break;
      peak = Math.max(peak, Math.abs(samples[j]![1] - samples[i]![1]) / ((samples[j]![0] - samples[i]![0]) / 1000) * 180 / Math.PI);
    }
    expect(peak).toBeGreaterThan(1); expect(peak).toBeLessThanOrEqual(90);
  });
});
