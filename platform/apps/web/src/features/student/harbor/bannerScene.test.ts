// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import type { RenderLoopOptions } from '@algorithmics/stage3d';
import { BANNER_PARALLAX, KIT_POINT_AIM, KIT_POINT_HIT_S, mountBanner, type BannerState } from './bannerScene';

const mocks = vi.hoisted(() => ({
  options: null as RenderLoopOptions | null, noWebGL: false, tier: 'medium' as string, pixelRatio: 0,
  render: vi.fn(), rendererDispose: vi.fn(), contextLoss: vi.fn(), loopDispose: vi.fn(),
  idle: vi.fn(), animate: vi.fn(), wake: vi.fn(), probe: vi.fn(),
}));
vi.mock('three', async original => {
  const real = await original<typeof THREE>();
  return { ...real, WebGLRenderer: class {
    constructor() { if (mocks.noWebGL) throw new Error('Error creating WebGL context.'); }
    shadowMap = { enabled: false, type: 0 }; toneMapping = 0; toneMappingExposure = 1;
    info = { render: { triangles: 0, calls: 0 } };
    setClearColor() {} setPixelRatio(ratio: number) { mocks.pixelRatio = ratio; } setSize() {}
    render(...args: unknown[]) { mocks.render(...args); }
    dispose() { mocks.rendererDispose(); } forceContextLoss() { mocks.contextLoss(); }
  } };
});
vi.mock('@algorithmics/stage3d', () => ({
  WALLPAPER_FRAME_MS: 1000 / 30,
  antialiasFor: () => false,
  createRenderLoop: (options: RenderLoopOptions) => {
    mocks.options = options;
    return { get tier() { return mocks.tier; }, idle: mocks.idle, animate: mocks.animate, wake: mocks.wake, probe: mocks.probe,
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
      if (url.includes('kit-meshy-web') || url.includes('harbor/kit-point')) {
        scene.add(box('char1'));
        animations = ['walk', 'idle', 'cheer', 'plant', 'torch'].map(name => new T.AnimationClip(`kit_${name}`, 1, []));
        // A2 Kit (Engineer pack): the original rig plus the 0.7 s pointing clip.
        if (url.includes('kit-point')) animations.push(new T.AnimationClip('kit_point', .7, []));
      } else if (url.includes('art-007')) scene.add(box('Glowing panels', 'ART007_LanternGlass'));
      else if (url.includes('art-014')) {
        const ground = box('ART014_SandGround');
        ground.scale.set(20, .2, 16);
        ground.position.y = -.2;
        // The far sandstone wall behind the camp and the rock dressing around it (real ART-014 node names).
        const far = box('ART014_FarSandstone');
        far.position.set(0, .5, -6.5);
        const rocks = box('ART014_RockDressing');
        rocks.position.set(-4.5, .3, 2.5);
        scene.add(ground, far, rocks);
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
  mocks.options = null; mocks.noWebGL = false; mocks.tier = 'medium'; mocks.pixelRatio = 0;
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
  mocks.options!.onLost!('context');
  expect(host.dataset.state).toBe('fallback');
  expect(host.querySelector('canvas')).toBeNull();
  expect(mocks.loopDispose).toHaveBeenCalledTimes(1);
  expect(mocks.rendererDispose).toHaveBeenCalled();
});

// HARBOR-10328 bug: the loop reports a measured Lite tier through onLost (its 60-frame probe, or a page ceiling another
// view measured). The banner used to treat that as a failure and removed the scene ~1-1.7 s after ready.
it('a measured Lite tier after ready keeps the scene: still ready, canvas kept, shadows off, DPR 1', async () => {
  vi.stubGlobal('fetch', okFetch());
  mountBanner(host, { beat: 0, still: false }, cb());
  await settle();
  mocks.options!.onReady!();
  mocks.tier = 'lite';
  mocks.options!.onLost!('probe');
  await settle();
  expect(host.dataset.state).toBe('ready');
  expect(states).toEqual(['loading', 'ready']);
  expect(host.querySelector('canvas')).not.toBeNull();
  expect(mocks.loopDispose).not.toHaveBeenCalled();
  expect(host.dataset.tier).toBe('lite');
  expect(mocks.pixelRatio).toBe(1);
  const scene = drawnScene();
  expect((scene.getObjectByName('banner-sun') as THREE.DirectionalLight).castShadow).toBe(false);
  // The loop stops booking frames when it reports Lite; the banner books the next one itself.
  expect(mocks.wake).toHaveBeenCalled();
});

it('a lost WebGL context still falls back when the tier is Lite', async () => {
  vi.stubGlobal('fetch', okFetch());
  mountBanner(host, { beat: 0, still: false }, cb());
  await settle();
  mocks.options!.onReady!();
  mocks.tier = 'lite';
  mocks.options!.canvas.dispatchEvent(new Event('webglcontextlost'));
  mocks.options!.onLost!('context');
  expect(host.dataset.state).toBe('fallback');
  expect(host.querySelector('canvas')).toBeNull();
});

// Director QA c93f413 item 5: a banner that keeps drawing under 30 fps hands over to its still picture (Lite).
it('slow (under 30 fps after the warm-up) shows the still picture: fallback, canvas gone, data-slow', async () => {
  vi.stubGlobal('fetch', okFetch());
  mountBanner(host, { beat: 0, still: false }, cb());
  await settle();
  mocks.options!.onReady!();
  mocks.options!.onLost!('slow');
  expect(host.dataset.state).toBe('fallback');
  expect(host.dataset.slow).toBe('true');
  expect(host.querySelector('canvas')).toBeNull();
});

it('a step down to Low drops the shadow map size but keeps shadows', async () => {
  vi.stubGlobal('fetch', okFetch());
  mountBanner(host, { beat: 0, still: false }, cb());
  await settle();
  mocks.options!.onReady!();
  mocks.options!.onTier!('low');
  const sun = drawnScene().getObjectByName('banner-sun') as THREE.DirectionalLight;
  expect(sun.castShadow).toBe(true);
  expect(sun.shadow.mapSize.x).toBe(256);
  expect(host.dataset.state).toBe('ready');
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

// HARBOR-10328 CK-02..CK-04: the ck-l1 lesson scene ("Four lanterns, one after another", ck-t11).
const lessonScene = { key: 'ck-lantern', lanternSteps: 4 } as const;
const lanterns = (scene: THREE.Scene) => [1, 2, 3, 4].map(n => scene.getObjectByName(`banner-lantern-${n}`)!);
const lanternLit = (scene: THREE.Scene, n: number) => {
  let glass: THREE.MeshStandardMaterial | undefined;
  scene.getObjectByName(`banner-lantern-${n}`)!.traverse(node => {
    if (node instanceof THREE.Mesh && (node.material as THREE.Material).name === 'ART007_LanternGlass') glass = node.material as THREE.MeshStandardMaterial;
  });
  const light = scene.getObjectByName(`banner-lantern-glow-${n}`) as THREE.PointLight;
  return glass!.emissiveIntensity > 1 && light.intensity > 1;
};
const litCount = (scene: THREE.Scene) => [1, 2, 3, 4].filter(n => lanternLit(scene, n)).length;

it('lesson mode loads the A2 pointing Kit and one lantern file, and stands four lanterns in a left-to-right chain', async () => {
  const fetch = okFetch();
  vi.stubGlobal('fetch', fetch);
  mountBanner(host, { beat: 0, still: true, scene: lessonScene }, cb());
  await settle();
  const files = assets.map(url => url.split('/').slice(-2).join('/'));
  expect(files).toContain('harbor/kit-point.glb');
  expect(files).not.toContain('characters/kit-meshy-web.glb');
  expect(files.filter(file => file === 'props/art-007-camp-lantern.glb')).toHaveLength(1);
  const scene = drawnScene();
  const camera = mocks.render.mock.lastCall![1] as THREE.PerspectiveCamera;
  camera.updateMatrixWorld(true);
  const chain = lanterns(scene);
  expect(chain.every(Boolean)).toBe(true);
  // Each lantern owns its glass (lighting one never lights another) and its own point light.
  const glasses = new Set<THREE.Material>();
  chain.forEach(lantern => lantern.traverse(node => { if (node instanceof THREE.Mesh) glasses.add(node.material as THREE.Material); }));
  expect(glasses.size).toBe(4);
  // A→B→C→D reads left to right on screen, all in view.
  const xs = chain.map(lantern => lantern.getWorldPosition(new THREE.Vector3()).project(camera));
  for (let i = 1; i < 4; i++) expect(xs[i]!.x).toBeGreaterThan(xs[i - 1]!.x);
  xs.forEach(p => { expect(Math.abs(p.x)).toBeLessThan(1); expect(Math.abs(p.y)).toBeLessThan(1); });
  expect(litCount(scene)).toBe(0);
});

it('lesson mode groups the scene into far, mid, kit, fore and light layers', async () => {
  vi.stubGlobal('fetch', okFetch());
  mountBanner(host, { beat: 0, still: true, scene: lessonScene }, cb());
  await settle();
  const scene = drawnScene();
  const layer = (name: string) => scene.getObjectByName(`banner-layer-${name}`)!;
  const inLayer = (object: string, name: string) => {
    let node: THREE.Object3D | null = scene.getObjectByName(object)!;
    while (node && node !== layer(name)) node = node.parent;
    return node === layer(name);
  };
  expect(inLayer('ART014_FarSandstone', 'far')).toBe(true);
  expect(inLayer('ART014_SandGround', 'mid')).toBe(true);
  expect(inLayer('banner-camp', 'mid')).toBe(true);
  expect(inLayer('banner-tower', 'mid')).toBe(true);
  expect(inLayer('banner-kit', 'kit')).toBe(true);
  expect(inLayer('ART014_RockDressing', 'fore')).toBe(true);
  expect(inLayer('banner-lantern-glow-1', 'light')).toBe(true);
  expect(inLayer('banner-lantern-1', 'light')).toBe(true);
});

it('lesson mode idle drifts the layers at different rates; still mode never registers the drift', async () => {
  vi.stubGlobal('fetch', okFetch());
  mountBanner(host, { beat: 0, still: false, scene: lessonScene }, cb());
  await settle();
  const scene = drawnScene();
  const idle = mocks.idle.mock.calls.map(call => call[0]).filter(Boolean).at(-1) as (dt: number) => void;
  for (let i = 0; i < 30; i++) idle(1 / 24);
  const shift = (name: string) => scene.getObjectByName(`banner-layer-${name}`)!.position.length();
  expect(shift('far')).toBeGreaterThan(0);
  expect(shift('fore')).toBeGreaterThan(0);
  expect(shift('far')).not.toBeCloseTo(shift('fore'), 4);
  // The ground layer is the anchor: what stands on it does not slide.
  expect(shift('mid')).toBe(0);
});

it('lightTo(n): Kit turns and points at lantern n, which lights at the point apex; lit lanterns stay lit', async () => {
  vi.stubGlobal('fetch', okFetch());
  const banner = mountBanner(host, { beat: 0, still: false, scene: lessonScene }, cb());
  await settle();
  const scene = drawnScene();
  const run = (seconds: number) => {
    const tick = mocks.animate.mock.lastCall![0] as (dt: number, now: number) => boolean;
    for (let t = 0; t < seconds; t += .02) tick(.02, t * 1000);
  };
  const kit = scene.getObjectByName('banner-kit')!;
  const rest = kit.rotation.y;
  // Kit's pointing arm (his yaw plus the clip's aim) faces lantern n.
  const aimAt = (n: number) => {
    const to = scene.getObjectByName(`banner-lantern-${n}`)!.getWorldPosition(new THREE.Vector3()).sub(kit.getWorldPosition(new THREE.Vector3()));
    const bearing = Math.atan2(to.x, to.z);
    const pointing = kit.rotation.y + KIT_POINT_AIM;
    return Math.abs(Math.atan2(Math.sin(bearing - pointing), Math.cos(bearing - pointing)));
  };
  banner.lightTo(1);
  expect(mocks.animate).toHaveBeenCalled();
  run(KIT_POINT_HIT_S - .08);
  expect(litCount(scene)).toBe(0);
  run(.2);
  expect(lanternLit(scene, 1)).toBe(true);
  expect(litCount(scene)).toBe(1);
  expect(aimAt(1)).toBeLessThan(THREE.MathUtils.degToRad(8));
  // After the point Kit turns back to his resting three-quarter view (face to the camera), the lantern still burning.
  run(1.4);
  expect(kit.rotation.y).toBeCloseTo(rest, 2);
  expect(lanternLit(scene, 1)).toBe(true);
  banner.lightTo(2);
  run(KIT_POINT_HIT_S + .12);
  expect(lanternLit(scene, 1)).toBe(true);
  expect(lanternLit(scene, 2)).toBe(true);
  expect(aimAt(2)).toBeLessThan(THREE.MathUtils.degToRad(8));
  run(1.4);
  banner.lightTo(1);
  run(1.2);
  expect(litCount(scene)).toBe(2);
});

it('the Lobby camp lights each queued lantern in order and ends at the flag', async () => {
  vi.stubGlobal('fetch', okFetch());
  const onLit = vi.fn();
  const banner = mountBanner(host, { beat: 0, still: false, scene: { ...lessonScene, composition: 'harbor' } }, { ...cb(), onLit });
  await settle();
  const scene = drawnScene();
  const camera = mocks.render.mock.lastCall![1] as THREE.PerspectiveCamera;
  // Owner #10762 poster view: A stands by Kit in front, and the path winds away from him (each lantern deeper into the
  // scene and higher in the frame), toward the flag in the arch; all four stay in the frame.
  const world = lanterns(scene).map(lantern => lantern.getWorldPosition(new THREE.Vector3()));
  const chain = world.map(p => p.clone().project(camera));
  expect(chain).toHaveLength(4);
  for (let i = 1; i < chain.length; i++) {
    expect(world[i]!.distanceTo(camera.position)).toBeGreaterThan(world[i - 1]!.distanceTo(camera.position));
    expect(chain[i]!.y).toBeGreaterThan(chain[i - 1]!.y);
  }
  expect(chain.every(p => Math.abs(p.x) < 1 && Math.abs(p.y) < 1)).toBe(true);
  expect(scene.getObjectByName('banner-flag')).toBeDefined();
  expect(scene.getObjectByName('banner-tower')).toBeUndefined();

  for (const count of [1, 2, 3, 4]) banner.lightTo(count);
  expect(litCount(scene)).toBe(0);
  const tick = mocks.animate.mock.lastCall![0] as (dt: number, now: number) => boolean;
  for (let t = 0; t <= 4; t += .02) tick(.02, t * 1000);
  expect(onLit.mock.calls).toEqual([[1], [2], [3], [4]]);
  expect(litCount(scene)).toBe(4);
});

it('the Lobby Kit points at the next dark lantern, then at the flag, which sits inside the frame and lights last', async () => {
  vi.stubGlobal('fetch', okFetch());
  const banner = mountBanner(host, { beat: 0, still: false, scene: { ...lessonScene, composition: 'harbor' } }, cb());
  await settle();
  const scene = drawnScene();
  const camera = mocks.render.mock.lastCall![1] as THREE.PerspectiveCamera;
  camera.updateMatrixWorld(true);
  const kit = scene.getObjectByName('banner-kit')!;
  const offBy = (name: string) => {
    const to = scene.getObjectByName(name)!.getWorldPosition(new THREE.Vector3()).sub(kit.getWorldPosition(new THREE.Vector3()));
    const bearing = Math.atan2(to.x, to.z);
    const pointing = kit.rotation.y + KIT_POINT_AIM;
    return Math.abs(Math.atan2(Math.sin(bearing - pointing), Math.cos(bearing - pointing)));
  };
  const flag = scene.getObjectByName('banner-flag')!;
  const flagBox = new THREE.Box3().setFromObject(flag);
  for (const x of [flagBox.min.x, flagBox.max.x]) for (const y of [flagBox.min.y, flagBox.max.y]) {
    const p = new THREE.Vector3(x, y, flag.position.z).project(camera);
    expect(Math.abs(p.x)).toBeLessThan(.9);
    expect(Math.abs(p.y)).toBeLessThan(.9);
  }
  // Before any talk Kit already shows the way to lantern A.
  expect(offBy('banner-lantern-1')).toBeLessThan(THREE.MathUtils.degToRad(2));
  const glow = scene.getObjectByName('banner-flag-glow') as THREE.PointLight;
  expect(glow.intensity).toBe(0);
  for (const count of [1, 2, 3, 4]) banner.lightTo(count);
  const tick = mocks.animate.mock.lastCall![0] as (dt: number, now: number) => boolean;
  for (let t = 0; t <= 5; t += .02) tick(.02, t * 1000);
  expect(litCount(scene)).toBe(4);
  expect(offBy('banner-flag')).toBeLessThan(THREE.MathUtils.degToRad(2));
  expect(glow.intensity).toBeGreaterThan(0);
});

// Owner #10624: the Lobby banner is a living wallpaper, not a clip that plays once and stops.
it('the Lobby banner keeps moving on its own: Kit breathes, the flag waves, sand blows, the fire flickers', async () => {
  vi.stubGlobal('fetch', okFetch());
  mountBanner(host, { beat: 0, still: false, scene: { ...lessonScene, composition: 'harbor' } }, cb());
  await settle();
  const scene = drawnScene();
  const idle = mocks.idle.mock.calls.map(call => call[0]).filter(Boolean).at(-1) as (dt: number) => void;
  expect(idle).toBeTypeOf('function');
  const kit = scene.getObjectByName('banner-kit')!;
  const motes = scene.getObjectByName('banner-sand-motes') as THREE.Points;
  expect(motes.visible).toBe(true);
  const sample = () => ({ kit: kit.position.y, mote: (motes.geometry.attributes.position as THREE.BufferAttribute).getX(0) });
  idle(.1); const a = sample();
  idle(.7); const b = sample();
  expect(b.kit).not.toBeCloseTo(a.kit, 6);
  expect(b.mote).not.toBeCloseTo(a.mote, 6);
  // No lantern lit by itself: the lantern event still waits for Talk.
  expect(litCount(scene)).toBe(0);
});

it('the Lobby banner follows the pointer with a delay (parallax), and stops listening when disposed', async () => {
  vi.stubGlobal('fetch', okFetch());
  const banner = mountBanner(host, { beat: 0, still: false, scene: { ...lessonScene, composition: 'harbor' } }, cb());
  await settle();
  drawnScene();
  const camera = mocks.render.mock.lastCall![1] as THREE.PerspectiveCamera;
  const idle = mocks.idle.mock.calls.map(call => call[0]).filter(Boolean).at(-1) as (dt: number) => void;
  // Left alone, the view sways slowly by itself (never past the parallax travel).
  for (let i = 0; i < 40; i++) idle(.05);
  const swayed = Number(host.dataset.lean!.split(',')[0]);
  expect(Math.abs(swayed)).toBeGreaterThan(.05);
  expect(Math.abs(swayed)).toBeLessThan(1);
  // The pointer at the right edge pulls it right, eased (a small step first, then further), within the travel.
  dispatchEvent(new PointerEvent('pointermove', { clientX: innerWidth, clientY: innerHeight / 2, pointerType: 'mouse' }));
  idle(.05);
  const first = Number(host.dataset.lean!.split(',')[0]);
  for (let i = 0; i < 60; i++) idle(.05);
  const settled = Number(host.dataset.lean!.split(',')[0]);
  expect(first).toBeGreaterThan(swayed); expect(settled).toBeGreaterThan(first);
  expect(settled).toBeLessThanOrEqual(1);
  expect(camera.position.x).toBeGreaterThan(0);
  void BANNER_PARALLAX;
  const remove = vi.spyOn(globalThis, 'removeEventListener');
  banner.dispose();
  expect(remove).toHaveBeenCalledWith('pointermove', expect.any(Function));
  expect(remove).toHaveBeenCalledWith('deviceorientation', expect.any(Function));
});

// Owner #10762 / Director #10765: a real layered wallpaper, not a game camera.
it('the Lobby banner is a layered wallpaper: eye-level camera, sky, two ridges, clouds, god rays, foreground frame, particles', async () => {
  vi.stubGlobal('fetch', okFetch());
  mountBanner(host, { beat: 0, still: false, scene: { ...lessonScene, composition: 'harbor' } }, cb());
  await settle();
  const scene = drawnScene();
  const camera = mocks.render.mock.lastCall![1] as THREE.PerspectiveCamera;
  // Eye level: the camera looks almost straight ahead (a few degrees down), never down onto the camp.
  const look = camera.getWorldDirection(new THREE.Vector3());
  expect(THREE.MathUtils.radToDeg(Math.asin(-look.y))).toBeLessThan(10);
  // Kit is the nearest figure and fills a large part of the frame's height.
  const kit = new THREE.Box3().setFromObject(scene.getObjectByName('banner-kit')!);
  const top = new THREE.Vector3(kit.getCenter(new THREE.Vector3()).x, kit.max.y, kit.getCenter(new THREE.Vector3()).z).project(camera);
  const foot = new THREE.Vector3(kit.getCenter(new THREE.Vector3()).x, kit.min.y, kit.getCenter(new THREE.Vector3()).z).project(camera);
  expect((top.y - foot.y) / 2).toBeGreaterThan(.45);
  for (const name of ['banner-sky', 'banner-ridge-1', 'banner-ridge-2', 'banner-cloud-1', 'banner-ray-1', 'banner-fore-1', 'banner-fire-light', 'banner-fire-embers', 'banner-fireflies']) {
    expect(scene.getObjectByName(name), name).toBeDefined();
  }
  // At least four layers that move differently: far (ridges, clouds), mid (camp, flag), kit, fore (frame), plus light.
  const parentOf = (name: string) => scene.getObjectByName(name)!.parent!.name;
  expect(parentOf('banner-ridge-1')).toBe('banner-layer-far');
  expect(parentOf('banner-fore-1')).toBe('banner-layer-fore');
  expect(parentOf('banner-kit')).toBe('banner-layer-kit');
  expect(parentOf('banner-camp')).toBe('banner-layer-mid');
  // Idle: the clouds drift and the embers rise on their own (no lantern lights by itself).
  const idle = mocks.idle.mock.calls.map(call => call[0]).filter(Boolean).at(-1) as (dt: number) => void;
  const cloud = scene.getObjectByName('banner-cloud-1')!;
  const embers = scene.getObjectByName('banner-fire-embers') as THREE.Points;
  idle(.1); const a = { cloud: cloud.position.clone(), ember: (embers.geometry.attributes.position as THREE.BufferAttribute).getY(0) };
  idle(1.5); const b = { cloud: cloud.position.clone(), ember: (embers.geometry.attributes.position as THREE.BufferAttribute).getY(0) };
  expect(b.cloud.distanceTo(a.cloud)).toBeGreaterThan(0);
  expect(b.ember).not.toBeCloseTo(a.ember, 4);
  expect(litCount(scene)).toBe(0);
});

it('parallax moves the near layers more than the far ones on screen', async () => {
  vi.stubGlobal('fetch', okFetch());
  mountBanner(host, { beat: 0, still: false, scene: { ...lessonScene, composition: 'harbor' } }, cb());
  await settle();
  const scene = drawnScene();
  const camera = mocks.render.mock.lastCall![1] as THREE.PerspectiveCamera;
  const idle = mocks.idle.mock.calls.map(call => call[0]).filter(Boolean).at(-1) as (dt: number) => void;
  const screenX = (name: string) => scene.getObjectByName(name)!.getWorldPosition(new THREE.Vector3()).project(camera).x;
  idle(.05);
  const before = { near: screenX('banner-fore-1'), kit: screenX('banner-kit'), far: screenX('banner-ridge-2') };
  dispatchEvent(new PointerEvent('pointermove', { clientX: innerWidth, clientY: innerHeight / 2, pointerType: 'mouse' }));
  for (let i = 0; i < 60; i++) idle(.05);
  const shift = (name: 'near' | 'kit' | 'far', key: string) => Math.abs(screenX(key) - before[name]);
  expect(shift('near', 'banner-fore-1')).toBeGreaterThan(shift('kit', 'banner-kit'));
  expect(shift('kit', 'banner-kit')).toBeGreaterThan(shift('far', 'banner-ridge-2'));
});

it('the reduced-motion Lobby banner shows no motes and registers no idle motion', async () => {
  vi.stubGlobal('fetch', okFetch());
  mountBanner(host, { beat: 0, still: true, scene: { ...lessonScene, composition: 'harbor' } }, cb());
  await settle();
  const scene = drawnScene();
  expect(scene.getObjectByName('banner-sand-motes')).toBeUndefined();
  expect(mocks.idle).not.toHaveBeenCalledWith(expect.any(Function));
});

it('the reduced-motion Lobby Kit holds the point at the flag once every lantern burns', async () => {
  vi.stubGlobal('fetch', okFetch());
  const banner = mountBanner(host, { beat: 0, still: true, scene: { ...lessonScene, composition: 'harbor' } }, cb());
  await settle();
  banner.lightTo(4);
  const scene = drawnScene();
  const kit = scene.getObjectByName('banner-kit')!;
  const to = scene.getObjectByName('banner-flag')!.getWorldPosition(new THREE.Vector3()).sub(kit.getWorldPosition(new THREE.Vector3()));
  const miss = Math.atan2(to.x, to.z) - (kit.rotation.y + KIT_POINT_AIM);
  expect(Math.abs(Math.atan2(Math.sin(miss), Math.cos(miss)))).toBeLessThan(THREE.MathUtils.degToRad(2));
  expect(mocks.animate).not.toHaveBeenCalled();
});

it('lightTo in still mode snaps the lanterns on with no clip or animation', async () => {
  vi.stubGlobal('fetch', okFetch());
  const banner = mountBanner(host, { beat: 0, still: true, scene: lessonScene }, cb());
  await settle();
  banner.lightTo(3);
  const scene = drawnScene();
  expect(litCount(scene)).toBe(3);
  expect(lanternLit(scene, 4)).toBe(false);
  expect(mocks.animate).not.toHaveBeenCalled();
  expect(mocks.idle).not.toHaveBeenCalledWith(expect.any(Function));
});

it('lightTo before the models arrive lights those lanterns once the scene is built', async () => {
  vi.stubGlobal('fetch', okFetch());
  const banner = mountBanner(host, { beat: 0, still: false, scene: lessonScene }, cb());
  banner.lightTo(2);
  await settle();
  expect(litCount(drawnScene())).toBe(2);
});

it('without a lesson scene the banner keeps today\'s camp: no layers, one lantern, and lightTo does nothing', async () => {
  vi.stubGlobal('fetch', okFetch());
  const banner = mountBanner(host, { beat: 0, still: true }, cb());
  await settle();
  banner.lightTo(3);
  const scene = drawnScene();
  expect(scene.getObjectByName('banner-layer-far')).toBeUndefined();
  expect(scene.getObjectByName('banner-lantern-1')).toBeUndefined();
  expect(scene.getObjectByName('banner-lantern')).toBeDefined();
  expect(lanternGlass(scene).emissiveIntensity).toBe(0);
});
