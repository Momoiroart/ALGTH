import { readFileSync } from 'node:fs';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type * as Three from 'three';
import { JourneyQuality, JourneyRail } from './rail';
import { EVENING_EXPOSURE, mountJourney, ROUTE_TRIANGLE_RESERVE, secondLook, type JourneyScene, type JourneyView } from './scene';
import { STOP_MODELS, type StopAssets, type StopIndex } from './assetManager';
import { disposeModels, MODEL_NAMES, type JourneyModels } from './models';
import { MEADOW_SLIME_SPOTS } from './stationLife';

// Use real scene graph/math/geometry with a renderer double: no browser or GPU claims.
const rendered = vi.hoisted(() => ({ antialias: false, ratios: [] as number[], disposals: 0, contexts: 0, scene: null as unknown, camera: null as unknown, renderer: null as Three.WebGLRenderer | null }));
vi.mock('three', async importOriginal => {
  const real = await importOriginal<typeof Three>();
  return { ...real, TextureLoader: class { load() { return new real.Texture(); } }, WebGLRenderer: class {
    constructor(options: { antialias: boolean }) { rendered.antialias = options.antialias; rendered.renderer = this as unknown as Three.WebGLRenderer; }
    shadowMap = { enabled: false };
    outputColorSpace = ''; info = { render: { triangles: 0, calls: 0 } };
    setClearColor() {} setSize() {}
    setPixelRatio(n: number) { rendered.ratios.push(n); }
    render(scene: Three.Scene, camera: Three.Camera) { scene.updateMatrixWorld(); camera.updateMatrixWorld(); rendered.scene = scene; rendered.camera = camera; }
    dispose() { rendered.disposals++; } forceContextLoss() { rendered.contexts++; }
  } };
});

describe('journey scene scheduling and disposal with a renderer double', () => {
  let routeAsset: GLTF;
  beforeAll(async () => {
    await MeshoptDecoder.ready;
    const bytes = readFileSync(new URL('./assets/island-world-r12/route.glb', import.meta.url));
    routeAsset = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
  });
  afterAll(() => disposeModels([routeAsset.scene]));
  let callbacks: Map<number, FrameRequestCallback>, sequence: number, canvas: { dataset: Record<string, string>; remove: ReturnType<typeof vi.fn> };
  let media: { matches: boolean; addEventListener: ReturnType<typeof vi.fn>; removeEventListener: ReturnType<typeof vi.fn> }[];
  let mounted: JourneyScene[];
  beforeEach(() => {
    vi.stubGlobal('location', { search: '?look=classic' });
    vi.stubGlobal('sessionStorage', { getItem: () => 'classic', setItem() {} });
    vi.useFakeTimers(); callbacks = new Map(); sequence = 0; mounted = []; media = [];
    Object.assign(rendered, { ratios: [], disposals: 0, contexts: 0, scene: null, camera: null });
    canvas = { dataset: {}, remove: vi.fn() };
    const node = { ...canvas, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }), setAttribute: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn() };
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
  const settle = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
  const frame = async (time: number) => { const pending = [...callbacks.values()]; callbacks.clear(); pending.forEach(f => f(time)); await settle(); };
  const mount = async (quality = new JourneyQuality(), width = 1200, height = 800, view: JourneyView = { calm: false, paused: false, sheet: false, focus: null, held: false }) => {
    const host = { dataset: {}, clientWidth: width, clientHeight: height, getBoundingClientRect: () => ({ width, height }), appendChild: vi.fn(), removeAttribute: vi.fn() };
    const rail = new JourneyRail(), ready = vi.fn();
    const real = await import('three');
    const assets = Object.fromEntries(MODEL_NAMES.map(name => {
      if (name === 'route') return [name, routeAsset];
      const scene = new real.Group(), geometry = new real.BoxGeometry(1, 2, 1); geometry.name = 'test-model-geometry'; scene.add(new real.Mesh(geometry, new real.MeshStandardMaterial()));
      return [name, { scene, animations: [] }];
    })) as unknown as JourneyModels;
    const dispose = vi.fn(), failed = vi.fn(), layout = vi.fn(), loading = vi.fn();
    const manager = { core: Promise.resolve({boat: assets.boat, traveller: assets.traveller, route: assets.route}), prepare: vi.fn(), release: vi.fn(), retry: vi.fn(), cancelPending: vi.fn(), activate: vi.fn(async (index: StopIndex) => ({index, models: Object.fromEntries(STOP_MODELS[index].map(name => [name, assets[name]]))}) as StopAssets), dispose };
    const scene = mountJourney(host as unknown as HTMLElement, rail, { read: () => view, station: vi.fn(), layout, failed, ready, loading }, quality, () => manager);
    mounted.push(scene); await settle(); return { scene, rail, ready, quality, dispose, failed, host, layout, loading, manager };
  };
  it('mounts the default cel world and disposes it with the renderer', async () => {
    vi.stubGlobal('location', { search: '' });
    vi.stubGlobal('sessionStorage', { getItem: () => null, setItem() {} });
    const THREE = await import('three');
    const p = await mount(); await frame(100);
    expect(p.failed).not.toHaveBeenCalled();
    expect(rendered.renderer).toMatchObject({ toneMapping: THREE.AgXToneMapping, toneMappingExposure: 1.3 });
    const world = (rendered.scene as Three.Scene).getObjectByName('living-world')!;
    expect(world).toBeDefined();
    p.scene.dispose();
    expect(world.parent).toBeNull();
    expect(rendered.disposals).toBe(1);
  });
  it('keeps the explicit classic colour response and directional fill without shadow passes across the tour', async () => {
    const THREE = await import('three');
    const p = await mount(); await frame(100);
    expect(rendered.renderer).toMatchObject({ outputColorSpace: THREE.SRGBColorSpace, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.15 });
    const scene = rendered.scene as Three.Scene;
    const lights = scene.children.filter(node => node instanceof THREE.Light) as Three.Light[];
    expect(lights.filter(light => light instanceof THREE.DirectionalLight).map(light => light.intensity)).toEqual([2.7, .7]);
    expect(lights.find(light => light instanceof THREE.HemisphereLight)?.intensity).toBe(1.35);
    for (const stop of [1, 2, 3, 4, 5]) {
      p.rail.go(stop, true); p.scene.wake(); await frame(100 + stop * 100);
      expect(rendered.renderer!.shadowMap.enabled).toBe(false);
      expect(lights.every(light => !light.castShadow)).toBe(true);
    }
  });
  it('uses the visible sign-in pane without a portrait sheet offset and restores the tour on Back', async () => {
    const quality = new JourneyQuality(); quality.limit('low');
    const view: JourneyView = {calm: false, paused: true, sheet: true, signIn: true, focus: null, held: false};
    const p = await mount(quality, 620, 824, view);
    p.rail.go(2, true); await frame(100); await frame(200);
    const camera = rendered.camera as Three.PerspectiveCamera;
    expect(camera.view?.enabled ?? false).toBe(false);
    const position = camera.position.clone();
    expect(p.host.dataset).toMatchObject({activeStop: '2', journeyRender: 'webgl2'});
    view.sheet = false; view.signIn = false; p.scene.wake(); await frame(300);
    expect(camera.view?.enabled).toBe(true);
    expect(camera.position.distanceTo(position)).toBeGreaterThan(1);
    expect(rendered.disposals).toBe(0);
  });
  it('eases the warm painted sky into the blue starry dusk of the target picture on sign-in, and back on Back', async () => {
    const THREE = await import('three');
    vi.stubGlobal('location', { search: '?look=cel' }); vi.stubGlobal('sessionStorage', { getItem: () => 'cel', setItem() {} });
    const quality = new JourneyQuality(); quality.limit('low');
    const view: JourneyView = {calm: false, paused: false, sheet: true, signIn: true, focus: null, held: false};
    const p = await mount(quality, 620, 824, view);
    const scene = () => rendered.scene as Three.Scene;
    const horizon = () => ((scene().getObjectByName('journey-dusk-sky') as Three.Mesh).material as Three.ShaderMaterial).uniforms.horizon!.value as Three.Color;
    for (let f = 1; f < 120; f++) { p.scene.wake(); await frame(100 + f * 16.67); }
    expect(horizon().getHexString()).toBe(new THREE.Color('#b7c3c9').getHexString());
    expect((scene().fog as Three.FogExp2).color.getHexString()).toBe(new THREE.Color('#b7c3c9').getHexString());
    // Dusk exposure: the island's colours read deep, not washed pale, behind the sign-in form (gate S #5).
    expect(rendered.renderer!.toneMappingExposure).toBeCloseTo(EVENING_EXPOSURE, 3);
    view.sheet = false; view.signIn = false;
    for (let f = 120; f < 240; f++) { p.scene.wake(); await frame(100 + f * 16.67); }
    expect(horizon().getHexString()).toBe(new THREE.Color('#ffd2ae').getHexString());
    expect(rendered.renderer!.toneMappingExposure).toBeCloseTo(1.3, 3);
  });
  it('keeps the voyage alive on one failed stop and retries only that stop', async () => {
    const quality = new JourneyQuality(); quality.limit('low'); const p = await mount(quality); await frame(100);
    p.manager.activate.mockRejectedValueOnce(new Error('offline'));
    p.rail.go(2, true); p.scene.wake(); await frame(200);
    expect(p.loading).toHaveBeenLastCalledWith({index: 2, status: 'failed', arrived: true});
    expect(p.failed).not.toHaveBeenCalled(); expect(p.dispose).not.toHaveBeenCalled();
    expect((rendered.scene as Three.Scene).getObjectByName('boat-traveller')).toBeDefined();
    p.scene.retryStop(); await settle(); await frame(300);
    expect(p.loading).toHaveBeenLastCalledWith({index: 2, status: 'ready', arrived: true});
    expect(p.manager.retry).toHaveBeenCalledWith(2); expect(p.ready).toHaveBeenCalledOnce();
  });
  it('fetches during departure but releases the outgoing world before destination activation', async () => {
    const quality = new JourneyQuality(); quality.limit('low'); const p = await mount(quality); await frame(100);
    p.manager.activate.mockClear(); p.manager.release.mockClear();
    p.rail.go(2); p.scene.wake(); await frame(116);
    expect(p.manager.prepare).toHaveBeenCalledWith(2); expect(p.manager.activate).not.toHaveBeenCalled();
    expect(p.loading).toHaveBeenLastCalledWith({index: 2, status: 'loading', arrived: false});
    for (let f = 2; f < 100; f++) await frame(100 + f * 16.67);
    expect(p.manager.release.mock.invocationCallOrder[0]).toBeLessThan(p.manager.activate.mock.invocationCallOrder[0]!);
    expect(p.loading).toHaveBeenLastCalledWith({index: 2, status: 'ready', arrived: true});
  });
  it('keeps the water-level voyage without a destination island until its complete assets arrive', async () => {
    const quality = new JourneyQuality(); quality.limit('low');
    const p = await mount(quality); await frame(100);
    const activate = p.manager.activate.getMockImplementation()!;
    const meadow = await activate(1);
    let complete!: (value: StopAssets) => void;
    p.manager.activate.mockImplementationOnce(() => new Promise(resolve => { complete = resolve; }));
    p.rail.go(1, true); p.scene.wake(); await frame(200);
    for (let time = 300; time <= 2000; time += 100) { p.scene.wake(); await frame(time); }
    expect(p.loading).toHaveBeenLastCalledWith({index: 1, status: 'loading', arrived: true});
    expect(p.host.dataset).not.toHaveProperty('activeStop');
    const world = rendered.scene as Three.Scene;
    expect(world.getObjectByName('wun-friend')).toBeUndefined();
    expect((rendered.camera as Three.Camera).position.y).toBeCloseTo(2, 3);
    // Only the voyage's boat and explorer fixture meshes remain visible, not a bare island.
    let visibleModels = 0;
    world.traverseVisible(node => { if ((node as Three.Mesh).geometry?.name === 'test-model-geometry') visibleModels++; });
    expect(visibleModels).toBe(2);
    complete(meadow); await settle(); p.scene.wake(); await frame(2100);
    expect(p.loading).toHaveBeenLastCalledWith({index: 1, status: 'ready', arrived: true});
    expect(world.getObjectByName('wun-friend')).toBeDefined();
    expect((rendered.camera as Three.Camera).position.y).toBeGreaterThan(2);
    expect(p.failed).not.toHaveBeenCalled();
  });
  it('times out a local stop without failing the sign-in scene or accepting a late mount', async () => {
    const quality = new JourneyQuality(); quality.limit('low'); const p = await mount(quality); await frame(100);
    let complete!: (value: StopAssets) => void;
    p.manager.activate.mockImplementationOnce(() => new Promise(resolve => { complete = resolve; }));
    p.rail.go(4, true); p.scene.wake(); await frame(200);
    vi.advanceTimersByTime(20_000); await settle();
    expect(p.loading).toHaveBeenLastCalledWith({index: 4, status: 'failed', arrived: true});
    expect(p.manager.cancelPending).toHaveBeenCalled(); expect(p.failed).not.toHaveBeenCalled();
    complete({index: 4, models: {}} as StopAssets); await settle(); await frame(20_300);
    expect((rendered.scene as Three.Scene).getObjectByName('mok-friend')).toBeUndefined();
    expect(p.loading).toHaveBeenLastCalledWith({index: 4, status: 'failed', arrived: true});
  });
  it('smooths edges on first/high quality, respecting an existing low ceiling', async () => {
    await mount(); expect(rendered.antialias).toBe(true);
    const low = new JourneyQuality(); low.limit('low');
    await mount(low); expect(rendered.antialias).toBe(false);
  });
  it('bounds the actual route scaffolding without reserving mutually exclusive islands together', async () => {
    const quality = new JourneyQuality(); quality.limit('low');
    const view: JourneyView = {calm: false, paused: false, sheet: false, focus: null, held: false, met: [1, 2, 3, 4]};
    const p = await mount(quality, 1200, 800, view); await frame(100);
    const totals: number[] = [];
    for (let index = 0; index < 6; index++) {
      p.rail.go(index, true); p.scene.wake(); await frame(200 + index * 100); p.scene.wake(); await frame(216 + index * 100);
      const world = rendered.scene as Three.Scene;
      // Three ripples can coexist; count their maximum even when no pointer event occurred.
      let triangles = 3 * 48;
      world.traverseVisible(node => {
        const mesh = node as Three.Mesh;
        if (mesh.isMesh && mesh.geometry.name !== 'test-model-geometry') triangles += (mesh.geometry.index?.count ?? mesh.geometry.attributes.position!.count) / 3 * ((mesh as Three.InstancedMesh).isInstancedMesh ? (mesh as Three.InstancedMesh).count : 1);
      });
      totals.push(triangles); expect(triangles, `stop ${index} route/effects`).toBeLessThanOrEqual(ROUTE_TRIANGLE_RESERVE);
    }
    expect(totals[3]).toBe(4482);
  });
  it('retains the authored coast during sheets and releases only its instance buffer before the core owner', async () => {
    const view: JourneyView = {calm: true, paused: true, sheet: false, focus: null, held: false};
    const p = await mount(new JourneyQuality(), 1200, 800, view); await frame(100);
    const world = rendered.scene as Three.Scene, route = world.getObjectByName('authored-route')!;
    const buoys = route.getObjectByName('channel-buoys') as Three.InstancedMesh;
    const instances = vi.spyOn(buoys, 'dispose'), geometry = vi.spyOn(buoys.geometry, 'dispose');
    expect(world.getObjectByName('channel-posts')).toBeUndefined(); expect(buoys.count).toBe(32);
    view.sheet = true; view.focus = 0; p.scene.wake(); await frame(116);
    expect(buoys.visible).toBe(false); expect(route.getObjectByName('route-coast')!.visible).toBe(true);
    p.scene.dispose(); p.scene.dispose();
    expect(route.parent).toBeNull(); expect(instances).toHaveBeenCalledOnce(); expect(geometry).not.toHaveBeenCalled();
    expect(instances.mock.invocationCallOrder[0]).toBeLessThan(p.dispose.mock.invocationCallOrder[0]!);
    geometry.mockRestore();
  });
  it('keeps the measured Low ceiling and skips the probe after disposing and remounting', async () => {
    const first = await mount(); for (let f = 1; f <= 60; f++) await frame(f * 16.67);
    expect(first.ready).toHaveBeenCalledOnce(); expect(first.quality.tier).toBe('high');
    first.quality.limit('low'); first.scene.dispose();
    const second = await mount(first.quality); await frame(1100);
    expect(second.ready).toHaveBeenCalledOnce(); expect(canvas.dataset.tier).toBe('low');
    expect(rendered.ratios.at(-1)).toBe(1); expect(first.quality.probeFrames).toBe(60);
    expect(rendered.disposals).toBe(1); expect(rendered.contexts).toBe(1);
  });
  it('ignores idle wake gaps, samples continuous camera travel, and updates DPR without a host resize', async () => {
    const quality = new JourneyQuality(); quality.limit('high'); quality.probeFrames = 60;
    const record = vi.spyOn(quality, 'recordBusy'), p = await mount(quality); await frame(100);
    vi.advanceTimersByTime(50); await frame(150); expect(record).not.toHaveBeenCalled();
    p.rail.go(5); p.scene.wake(); await frame(200); await frame(216.67); expect(record).toHaveBeenCalledOnce();
    expect(record.mock.calls[0]![0]).toBeCloseTo(16.67);
    vi.stubGlobal('devicePixelRatio', 0.8);
    const resolution = media[1]!; (resolution.addEventListener.mock.calls[0]![1] as () => void)();
    expect(rendered.ratios.at(-1)).toBe(0.8); expect(resolution.removeEventListener).toHaveBeenCalledOnce();
    p.scene.dispose(); expect(callbacks.size).toBe(0); expect(vi.getTimerCount()).toBe(0); expect(canvas.remove).toHaveBeenCalledOnce(); expect(p.dispose).toHaveBeenCalledOnce();
  });
  it('leaves the garden free of the redundant moon gate', async () => {
    await mount(); await frame(100);
    expect((rendered.scene as Three.Scene).getObjectByName('moon-gate')).toBeUndefined();
  });
  it('keeps the lantern small and the seamless sky around the camera throughout travel', async () => {
    const p = await mount(); await frame(100);
    p.rail.go(5); p.scene.wake();
    for (let f = 1; f < 150; f++) {
      await frame(100 + f * 16.67);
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
    const p = await mount(quality, 390, 778); await frame(100);
    for (const [index, name] of [[1, 'wun'], [2, 'tumtum'], [3, 'tao'], [4, 'mok']] as const) {
      p.rail.go(index, true); p.scene.wake();
      for (let f = 1; f < 120; f++) { p.scene.wake(); await frame((index * 120 + f) * 16.67); }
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
  it.each([[1440, 824], [834, 1036]])('keeps Meet Wun clear of every front-fan face at %dx%d', async (width, height) => {
    const THREE = await import('three'), quality = new JourneyQuality(); quality.limit('low');
    const p = await mount(quality, width, height); await frame(100);
    p.rail.go(1, true); p.scene.wake();
    for (let f = 1; f < 120; f++) { p.scene.wake(); await frame(100 + f * 16.67); }
    const scene = rendered.scene as Three.Scene, camera = rendered.camera as Three.PerspectiveCamera;
    const island = scene.getObjectByName('wun-friend')!.parent!;
    const anchor = p.layout.mock.calls.at(-1)![0];
    for (const [x, z] of MEADOW_SLIME_SPOTS) {
      const corners: Three.Vector3[] = [];
      for (const dx of [-.25, .25]) for (const y of [.52, .93]) for (const dz of [.1, .4]) {
        corners.push(island.localToWorld(new THREE.Vector3(x + dx, y, z + dz)).project(camera));
      }
      const xs = corners.map(v => (1 + v.x) * width / 2), ys = corners.map(v => (1 - v.y) * height / 2);
      // Actual control has a 20px downward CSS offset; allow a 180x44 bilingual box.
      const overlaps = anchor.x + 90 > Math.min(...xs) && anchor.x - 90 < Math.max(...xs)
        && anchor.y + 64 > Math.min(...ys) && anchor.y + 20 < Math.max(...ys);
      expect(overlaps, `button must not cover slime ${x},${z}`).toBe(false);
    }
  });
  it.each([[834, 1036], [390, 778]])('keeps Tao and the carriage inspection point above the compact panel at %dx%d', async (width, height) => {
    const THREE = await import('three'), quality = new JourneyQuality(); quality.limit('low');
    const p = await mount(quality, width, height, { calm: false, paused: false, sheet: true, focus: 3, held: false });
    p.rail.go(3, true); p.scene.wake(); await frame(84); p.scene.wake(); await frame(100);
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
  it.each([[1920, 1004], [820, 1104], [390, 778]])('keeps full authored buoy bounds clear of Mok at %dx%d', async (width, height) => {
    const THREE = await import('three');
    const p = await mount(new JourneyQuality(), width, height); p.rail.go(4, true); await frame(84); p.scene.wake(); await frame(100);
    const scene = rendered.scene as Three.Scene, camera = rendered.camera as Three.Camera;
    const mok = scene.getObjectByName('mok-friend')!, center = mok.getWorldPosition(new THREE.Vector3()).project(camera);
    const posts = scene.getObjectByName('channel-buoys') as Three.InstancedMesh, transform = new THREE.Matrix4();
    let visible = 0;
    for (let i = 0; i < posts.count; i++) {
      posts.getMatrixAt(i, transform);
      const scale = new THREE.Vector3().setFromMatrixScale(transform);
      if (scale.y < .1) continue;
      visible++;
      // Check every packed vertex, including the wider base, rather than a post centre.
      const vertices = posts.geometry.getAttribute('position');
      for (let vertex = 0; vertex < vertices.count; vertex++) {
        const point = new THREE.Vector3().fromBufferAttribute(vertices, vertex).applyMatrix4(transform).applyMatrix4(posts.matrixWorld).project(camera);
        if (point.z > -1 && point.z < center.z && Math.abs(point.x - center.x) < .35) expect(point.y).toBeLessThan(center.y - .4);
      }
    }
    expect(visible).toBeGreaterThan(0); // Preserve distant route detail.
  });
  it('places a real Mok mesh at the fog stop and hides it at other stops', async () => {
    const p = await mount(); await frame(100);
    expect((rendered.scene as Three.Scene).getObjectByName('mok-friend')).toBeUndefined();
    p.rail.go(4, true); p.scene.wake(); await frame(110); p.scene.wake(); await frame(126);
    const mok = (rendered.scene as Three.Scene).getObjectByName('mok-friend')!;
    expect(mok).toBeDefined();
    let meshes = 0, sprites = 0;
    mok.traverse(node => { if ((node as Three.Mesh).isMesh) meshes++; if ((node as Three.Sprite).isSprite) sprites++; });
    expect(meshes).toBeGreaterThan(0); expect(sprites).toBe(0);
    p.rail.go(4); p.scene.wake();
    for (let f = 1; f < 150; f++) await frame(100 + f * 16.67);
    expect(mok.visible).toBe(true);
    expect(mok.position.y).toBeGreaterThan(.55); expect(mok.position.y).toBeLessThan(.95);
    p.rail.go(5); p.scene.wake();
    for (let f = 1; f < 150; f++) await frame(2600 + f * 16.67);
    expect(mok.parent).toBeNull();
  });
  it('keeps hoop motion below the 90 degree ceiling with independently sampled frame clocks', async () => {
    const quality = new JourneyQuality(); quality.limit('low'); const p = await mount(quality); await frame(100);
    p.rail.go(5); p.scene.wake();
    const samples: [number, number][] = [];
    for (let f = 1; f <= 150; f++) {
      const at = 100 + f * 16.67; await frame(at);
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

describe('the second look before Lite (P1/S item 4: a slow first look kept 1366 on the still grid)', () => {
  it('draws at most half size, no more pixels than a half-size laptop, never under 0.3 across', () => {
    expect(secondLook(1366, 692, 1)).toBe(.5);
    expect(secondLook(1920, 1004, 1)).toBeCloseTo(Math.sqrt(240_000 / (1920 * 1004)), 6);
    expect(secondLook(3840, 2000, 1.25)).toBe(.3);
    expect(secondLook(0, 0, 1)).toBe(.5);
  });
  it('the probe asks for it only once per page, on a fine pointer, before failing to Lite', () => {
    const source = readFileSync(new URL('./scene.ts', import.meta.url), 'utf8');
    expect(source).toMatch(/if \(!coarse && !drawScale\.has\(quality\) && \(hopeless \|\| frames\.length === 60 && probeTier\([^)]*\) === 'lite'\)\)/);
    expect(source).toContain("if ((drawScale.get(quality) ?? 1) < 1) tier = 'low';");
  });
});
