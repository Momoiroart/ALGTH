// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import type { RenderLoopOptions } from '@algorithmics/stage3d';
import { mountBanner, type BannerState } from './bannerScene';

const mocks = vi.hoisted(() => ({
  options: null as RenderLoopOptions | null, noWebGL: false,
  render: vi.fn(), rendererDispose: vi.fn(), contextLoss: vi.fn(), loopDispose: vi.fn(),
  idle: vi.fn(), animate: vi.fn(), wake: vi.fn(), probe: vi.fn(),
}));
vi.mock('three', async original => {
  const real = await original<typeof THREE>();
  return { ...real, WebGLRenderer: class {
    constructor() { if (mocks.noWebGL) throw new Error('Error creating WebGL context.'); }
    shadowMap = { enabled: false, type: 0 }; toneMapping = 0; toneMappingExposure = 1;
    info = { render: { triangles: 0, calls: 0 } };
    setClearColor() {} setPixelRatio() {} setSize() {}
    render(...args: unknown[]) { mocks.render(...args); }
    dispose() { mocks.rendererDispose(); } forceContextLoss() { mocks.contextLoss(); }
  } };
});
vi.mock('@algorithmics/stage3d', () => ({
  antialiasFor: () => false,
  createRenderLoop: (options: RenderLoopOptions) => {
    mocks.options = options;
    return { tier: 'medium', idle: mocks.idle, animate: mocks.animate, wake: mocks.wake, probe: mocks.probe,
      dispose: () => { mocks.loopDispose(); options.renderer.forceContextLoss(); options.renderer.dispose(); } };
  },
}));
vi.mock('three/addons/libs/meshopt_decoder.module.js', () => ({ MeshoptDecoder: {} }));
// The fake fetch body is the asset URL; the fake parser builds a tiny stand-in with the real node, material and clip names.
vi.mock('three/addons/loaders/GLTFLoader.js', async () => {
  const T = await import('three');
  const box = (name: string, material = 'paint') => {
    const mesh = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ name: material }));
    mesh.name = name;
    return mesh;
  };
  return { GLTFLoader: class {
    setMeshoptDecoder() { return this; }
    async parseAsync(bytes: ArrayBuffer) {
      const url = new TextDecoder().decode(bytes);
      const scene = new T.Group();
      let animations: THREE.AnimationClip[] = [];
      if (url.includes('kit-meshy-web')) {
        scene.add(box('char1'));
        animations = ['walk', 'idle', 'cheer', 'plant', 'torch'].map(name => new T.AnimationClip(`kit_${name}`, 1, []));
      } else if (url.includes('art-007')) scene.add(box('Glowing panels', 'ART007_LanternGlass'));
      else if (url.includes('art-014')) {
        const ground = box('ART014_SandGround');
        ground.scale.set(20, .2, 16);
        ground.position.y = -.2;
        scene.add(ground);
      } else if (url.includes('route-step')) scene.add(box('Inlay tile', 'Inlay tile'));
      else if (url.includes('desert-map-r1/camp')) {
        // The chart camp place: a tent on its own sand disc (the banner stands the tent on the ART-014 sand instead).
        const disc = box('camp_1', 'sand_top');
        disc.scale.set(4, .07, 3.4);
        disc.position.y = .42;
        const side = box('camp_2', 'sand_side');
        side.scale.set(4.4, .5, 3.8);
        side.position.y = .2;
        const tent = box('camp_3', 'tent_orange');
        tent.position.set(-.5, .95, -.35);
        const flame = box('camp_4', 'flame_glow');
        flame.scale.setScalar(.3);
        flame.position.set(.75, .78, .45);
        (flame.material as THREE.MeshStandardMaterial).emissiveIntensity = 2;
        scene.add(disc, side, tent, flame);
      } else if (url.includes('sea-map-r1/knight')) {
        const tower = box('ck_lantern_isle', 'ck_stone');
        tower.scale.set(1.4, 4.5, 1.4);
        tower.position.y = 1.65;
        scene.add(tower);
      } else scene.add(box('Flagstaff'));
      return { scene, animations };
    }
  } };
});

let host: HTMLElement;
let states: BannerState[];
let assets: string[];
const settle = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
const okFetch = () => vi.fn(async (url: string) => new Response(new TextEncoder().encode(url)));
const cb = () => ({ onState: (state: BannerState) => { states.push(state); }, onAsset: (url: string) => { assets.push(url); } });
const drawnScene = () => {
  mocks.options!.draw();
  return mocks.render.mock.lastCall![0] as THREE.Scene;
};
const lanternGlass = (scene: THREE.Scene) => {
  let glass: THREE.MeshStandardMaterial | undefined;
  scene.traverse(node => {
    if (node instanceof THREE.Mesh && node.material instanceof THREE.MeshStandardMaterial && node.material.name === 'ART007_LanternGlass') glass = node.material;
  });
  return glass!;
};
const lanternLight = (scene: THREE.Scene) => scene.getObjectByName('banner-lantern-glow') as THREE.PointLight;

beforeEach(() => {
  vi.clearAllMocks();
  mocks.options = null; mocks.noWebGL = false;
  states = []; assets = [];
  host = document.body.appendChild(document.createElement('div'));
});
afterEach(() => { host.remove(); vi.useRealTimers(); vi.unstubAllGlobals(); });

it('falls back with no canvas and frees the renderer when a model is missing (404)', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => url.includes('kit-meshy-web') ? new Response('', { status: 404 }) : new Response(new TextEncoder().encode(url))));
  mountBanner(host, { beat: 0, still: false }, cb());
  expect(host.dataset.state).toBe('loading');
  expect(host.querySelector('canvas')?.getAttribute('aria-hidden')).toBe('true');
  await settle();
  expect(states).toEqual(['loading', 'fallback']);
  expect(host.dataset.state).toBe('fallback');
  expect(host.querySelector('canvas')).toBeNull();
  expect(mocks.rendererDispose).toHaveBeenCalled();
  expect(assets.some(url => url.endsWith('ck8-kit/characters/kit-meshy-web.glb'))).toBe(true);
});

it('falls back without downloading anything when WebGL is unavailable', () => {
  mocks.noWebGL = true;
  const fetch = okFetch();
  vi.stubGlobal('fetch', fetch);
  mountBanner(host, { beat: 0, still: false }, cb());
  expect(states.at(-1)).toBe('fallback');
  expect(host.querySelector('canvas')).toBeNull();
  expect(fetch).not.toHaveBeenCalled();
});

it('falls back after 20 s when the models never arrive', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('fetch', vi.fn((_url: string, init: RequestInit) => new Promise((_resolve, reject) => {
    init.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
  })));
  mountBanner(host, { beat: 0, still: false }, cb());
  await vi.advanceTimersByTimeAsync(19_000);
  expect(host.dataset.state).toBe('loading');
  await vi.advanceTimersByTimeAsync(1_500);
  expect(host.dataset.state).toBe('fallback');
  expect(host.querySelector('canvas')).toBeNull();
  expect(states.filter(state => state === 'fallback')).toHaveLength(1);
});

it('loads only the seven banner models, reports each, and turns ready on the first frame', async () => {
  const fetch = okFetch();
  vi.stubGlobal('fetch', fetch);
  mountBanner(host, { beat: 0, still: false }, cb());
  await settle();
  expect(assets.filter(url => url.includes('/ck8-kit/')).map(url => url.split('/ck8-kit/')[1]).sort()).toEqual([
    'characters/kit-meshy-web.glb', 'models/art-014-camp-environment.glb', 'props/art-007-camp-lantern.glb',
    'props/ck-desert-flag.glb', 'props/ck-route-step.glb',
  ]);
  // The existing chart models: the camp tent (desert-map-r1) and the ART-010 Coding Knight tower island (sea-map-r1).
  expect(assets.filter(url => !url.includes('/ck8-kit/')).map(url => url.split('/assets/')[1]).sort())
    .toEqual(['desert-map-r1/camp.glb', 'sea-map-r1/knight.glb']);
  expect(fetch).toHaveBeenCalledTimes(7);
  expect(host.dataset.state).toBe('loading');
  mocks.options!.onReady!();
  expect(host.dataset.state).toBe('ready');
  expect(states).toEqual(['loading', 'ready']);
  expect(mocks.probe).toHaveBeenCalled();
});

it('stands the camp tent on the camp sand (its own sand disc dropped) and the tower island behind the flag', async () => {
  vi.stubGlobal('fetch', okFetch());
  mountBanner(host, { beat: 0, still: true }, cb());
  await settle();
  const scene = drawnScene();
  const materials: string[] = [];
  scene.traverse(node => { if (node instanceof THREE.Mesh) materials.push((node.material as THREE.Material).name); });
  expect(materials).toContain('tent_orange');
  expect(materials).toContain('ck_stone');
  expect(materials).not.toContain('sand_top');
  expect(materials).not.toContain('sand_side');
  const box = (name: string) => new THREE.Box3().setFromObject(scene.getObjectByName(name)!);
  const kit = box('banner-kit'), camp = box('banner-camp'), tower = box('banner-tower'), flag = box('banner-flag');
  // The tent floor sits on the sand (ground top is y -0.1 in the stand-in), not floating on its old disc height.
  expect(box('banner-camp').min.y).toBeGreaterThan(-.2);
  expect(box('banner-camp').min.y).toBeLessThan(.05);
  // Camp back-left of Kit; the tower island to the right of and behind the flag; the tower is the tallest landmark.
  expect(camp.getCenter(new THREE.Vector3()).x).toBeLessThan(kit.getCenter(new THREE.Vector3()).x);
  expect(camp.getCenter(new THREE.Vector3()).z).toBeLessThan(kit.getCenter(new THREE.Vector3()).z);
  expect(tower.getCenter(new THREE.Vector3()).x).toBeGreaterThan(flag.getCenter(new THREE.Vector3()).x);
  expect(tower.getCenter(new THREE.Vector3()).z).toBeLessThan(flag.getCenter(new THREE.Vector3()).z);
  expect(tower.max.y).toBeGreaterThan(kit.max.y);
});

it.each([[430, 180], [358, 150], [387, 290], [358, 110]])('frames the camp at %i×%i: Kit large centre-left, everything in view, little empty foreground', async (width, height) => {
  vi.stubGlobal('fetch', okFetch());
  mountBanner(host, { beat: 0, still: true }, cb());
  await settle();
  mocks.options!.resize!(width, height);
  const scene = drawnScene();
  const camera = mocks.render.mock.lastCall![1] as THREE.PerspectiveCamera;
  camera.updateMatrixWorld(true);
  const ndc = (name: string) => {
    const box = new THREE.Box3().setFromObject(scene.getObjectByName(name)!);
    // The tower island's rock base is buried in the sand: only the part above the ground counts.
    if (name === 'banner-tower') box.min.y = Math.max(box.min.y, -.1);
    const out = new THREE.Box2();
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
      const p = new THREE.Vector3(x, y, z).project(camera);
      out.expandByPoint(new THREE.Vector2(p.x, p.y));
    }
    return out;
  };
  const kit = ndc('banner-kit');
  const parts = ['banner-kit', 'banner-lantern', 'banner-camp', 'banner-tower', 'banner-flag'].map(ndc);
  for (const part of parts) {
    expect(part.min.x).toBeGreaterThanOrEqual(-1.001); expect(part.max.x).toBeLessThanOrEqual(1.001);
    expect(part.min.y).toBeGreaterThanOrEqual(-1.001); expect(part.max.y).toBeLessThanOrEqual(1.001);
  }
  // Kit is the hero: centre-left (not on the far left edge) and at least a quarter of the banner's height
  // (a third on the 430×180 desktop banner).
  const kitX = (kit.min.x + kit.max.x) / 2;
  expect(kitX).toBeGreaterThan(-.7);
  expect(kitX).toBeLessThan(0);
  expect((kit.max.y - kit.min.y) / 2).toBeGreaterThan(width / height > 2.2 && width / height < 2.6 ? .33 : .25);
  // Little empty sand in front: the lowest piece of the camp reaches the bottom 12 % of the banner.
  expect(Math.min(...parts.map(part => part.min.y))).toBeLessThan(-.76);
});

it('setBeat updates data-beat at once, also while loading, and lights the lantern only on the result beat', async () => {
  vi.stubGlobal('fetch', okFetch());
  const banner = mountBanner(host, { beat: 1, still: true }, cb());
  expect(host.dataset.beat).toBe('1');
  banner.setBeat(0);
  expect(host.dataset.beat).toBe('0');
  await settle();
  mocks.options!.onReady!();
  let scene = drawnScene();
  const campfire = () => scene.getObjectByName('camp_4') as THREE.Mesh;
  expect(lanternGlass(scene).emissiveIntensity).toBe(0);
  expect(lanternLight(scene).intensity).toBe(0);
  expect(campfire().visible).toBe(false);
  banner.setBeat(2);
  expect(host.dataset.beat).toBe('2');
  scene = drawnScene();
  expect(lanternGlass(scene).emissiveIntensity).toBeGreaterThan(1);
  expect(lanternLight(scene).intensity).toBeGreaterThan(1);
  expect(campfire().visible).toBe(true);
  expect((campfire().material as THREE.MeshStandardMaterial).emissiveIntensity).toBeCloseTo(2);
  banner.setBeat(1);
  scene = drawnScene();
  expect(lanternGlass(scene).emissiveIntensity).toBe(0);
});

it('dusk on the problem beat is dimmer than the daylight place beat (still mode jumps to the end state)', async () => {
  vi.stubGlobal('fetch', okFetch());
  const banner = mountBanner(host, { beat: 0, still: true }, cb());
  await settle();
  const sun = () => drawnScene().getObjectByName('banner-sun') as THREE.DirectionalLight;
  const day = sun().intensity;
  banner.setBeat(1);
  expect(sun().intensity).toBeLessThan(day);
  expect(mocks.idle).not.toHaveBeenCalledWith(expect.any(Function));
});

it('animated beats ease through the render loop instead of jumping', async () => {
  vi.stubGlobal('fetch', okFetch());
  const banner = mountBanner(host, { beat: 0, still: false }, cb());
  await settle();
  const scene = drawnScene();
  banner.setBeat(2);
  const tick = mocks.animate.mock.lastCall![0] as (dt: number, now: number) => boolean;
  expect(tick(.1, 100)).toBe(true);
  const midway = lanternGlass(scene).emissiveIntensity;
  expect(midway).toBeGreaterThan(0);
  let running = true;
  for (let i = 0; i < 80 && running; i++) running = tick(.05, 150 + i * 50);
  expect(lanternGlass(scene).emissiveIntensity).toBeCloseTo(1.8, 1);
});

it('a lost WebGL context falls back, removes the canvas and frees the GPU', async () => {
  vi.stubGlobal('fetch', okFetch());
  mountBanner(host, { beat: 0, still: false }, cb());
  await settle();
  mocks.options!.onReady!();
  mocks.options!.onLost!();
  expect(host.dataset.state).toBe('fallback');
  expect(host.querySelector('canvas')).toBeNull();
  expect(mocks.loopDispose).toHaveBeenCalledTimes(1);
  expect(mocks.rendererDispose).toHaveBeenCalled();
});

it('setPaused stops and restarts the idle motion', async () => {
  vi.stubGlobal('fetch', okFetch());
  const banner = mountBanner(host, { beat: 0, still: false }, cb());
  await settle();
  banner.setPaused(true);
  expect(mocks.idle).toHaveBeenLastCalledWith(null);
  banner.setPaused(false);
  expect(mocks.idle).toHaveBeenLastCalledWith(expect.any(Function));
});

it('dispose is idempotent, removes the canvas, and a late load or beat after it does nothing', async () => {
  vi.stubGlobal('fetch', okFetch());
  const banner = mountBanner(host, { beat: 0, still: false }, cb());
  banner.dispose();
  banner.dispose();
  expect(host.querySelector('canvas')).toBeNull();
  await settle();
  expect(mocks.options).toBeNull();
  expect(mocks.rendererDispose).toHaveBeenCalledTimes(1);
  banner.setBeat(2);
  banner.setPaused(true);
  expect(states).toEqual(['loading']);
});
