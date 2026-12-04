// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import type { RenderLoopOptions, Tier } from '@algorithmics/stage3d';
import { HARBOR_SAIL_MS, HARBOR_TIMEOUT_MS, mountHarbor, type HarborAnchor, type HarborSceneState } from './harborScene';

// jsdom replaces the global URL, so resolve the token file through node:path.
const tokenCss = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../../../../../../packages/ui/src/tokens.css'), 'utf8');
const tokens = new Map([...tokenCss.matchAll(/(--[\w-]+):\s*(#[0-9a-f]{3,6});/gi)].map(match => [match[1]!, match[2]!]));

const mocks = vi.hoisted(() => ({
  webglFails: false, pageTier: null as Tier | null, loopTier: 'medium' as Tier, options: null as RenderLoopOptions | null,
  render: vi.fn(), rendererDispose: vi.fn(), contextLoss: vi.fn(),
  loopDispose: vi.fn(), idle: vi.fn(), animate: vi.fn(), wake: vi.fn(), probe: vi.fn(),
  worldDispose: vi.fn(), worldTick: vi.fn(),
  load: vi.fn(), modelsDispose: vi.fn(), desertLoad: vi.fn(), desertDispose: vi.fn(),
  journey: null as Promise<unknown> | null, desert: null as Promise<unknown> | null,
}));
vi.mock('three', async original => {
  const real = await original<typeof THREE>();
  return { ...real, WebGLRenderer: class {
    domElement: HTMLCanvasElement;
    shadowMap = { enabled: false, type: 0 }; capabilities = { getMaxAnisotropy: () => 4 };
    constructor(options: { canvas: HTMLCanvasElement }) { if (mocks.webglFails) throw new Error('Error creating WebGL context.'); this.domElement = options.canvas; }
    setClearColor() {} setSize() {} setPixelRatio() {} getPixelRatio() { return 1; }
    render(...args: unknown[]) { mocks.render(...args); } dispose() { mocks.rendererDispose(); } forceContextLoss() { mocks.contextLoss(); }
  } };
});
vi.mock('@algorithmics/stage3d', () => ({
  pageQuality: { get tier() { return mocks.pageTier; } }, antialiasFor: () => false,
  createRenderLoop: (options: RenderLoopOptions) => { mocks.options = options;
    return { tier: mocks.loopTier, dispose: mocks.loopDispose, idle: mocks.idle, animate: mocks.animate, wake: mocks.wake, probe: mocks.probe }; },
}));
vi.mock('@algorithmics/stage3d/world', async () => { const T = await import('three');
  return { livingWorld: () => ({ group: new T.Group(), tick: mocks.worldTick, revealSun: () => {}, dispose: mocks.worldDispose }) }; });
vi.mock('../../auth/journey/models', () => ({
  modelUrl: (name: string) => `/assets/journey/${name}.glb`,
  loadModels: (_renderer: unknown, names: string[]) => { mocks.load(names); return { promise: mocks.journey!, dispose: mocks.modelsDispose }; },
}));
vi.mock('../chart/desertModels', () => ({
  desertModelUrl: (name: string) => `/assets/chart/${name}.glb`,
  loadDesertModels: (names: string[]) => { mocks.desertLoad(names); return { promise: mocks.desert!, dispose: mocks.desertDispose }; },
}));

const model = (name: string) => {
  const root = new THREE.Group(); root.name = name;
  root.add(new THREE.Mesh(new THREE.BoxGeometry(2, 1, 2), new THREE.MeshStandardMaterial()));
  return { scene: root, animations: [] };
};
const assets = (names: string[]) => Object.fromEntries(names.map(name => [name, model(name)]));
const approved = [
  { id: 'c-hkico', slug: 'hkico-python' }, { id: 'c-ck', slug: 'coding-knight' },
  { id: 'c-posn', slug: 'posn-python' }, { id: 'c-luau', slug: 'luau' },
];
let host: HTMLDivElement;
const flush = async () => { for (let k = 0; k < 6; k++) await Promise.resolve(); };
const mount = (overrides: Partial<{ still: boolean; selected: string }> = {}) => {
  const states: HarborSceneState[] = [], anchors: HarborAnchor[][] = [], urls: string[] = [];
  const scene = mountHarbor(host, { courses: approved, selected: 'c-ck', still: false, ...overrides },
    { onState: state => states.push(state), onAnchors: points => anchors.push(points), onAsset: url => urls.push(url) });
  return { scene, states, anchors, urls };
};

beforeEach(() => {
  vi.useFakeTimers(); vi.clearAllMocks();
  Object.assign(mocks, { webglFails: false, pageTier: null, loopTier: 'medium', options: null });
  mocks.journey = Promise.resolve(assets(['dock', 'beacon', 'boat', 'garden', 'train']));
  mocks.desert = Promise.resolve(assets(['headland', 'oasis']));
  vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: (token: string) => tokens.get(token) ?? '' }));
  host = document.createElement('div'); document.body.appendChild(host);
});
afterEach(() => { host.remove(); vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('mountHarbor fallback', () => {
  it('reports fallback and leaves no canvas when WebGL cannot be created', () => {
    mocks.webglFails = true;
    const { scene, states } = mount();
    expect(states).toEqual(['loading', 'fallback']);
    expect(host.dataset.state).toBe('fallback');
    expect(host.querySelector('canvas')).toBeNull();
    expect(mocks.load).not.toHaveBeenCalled(); expect(mocks.desertLoad).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
    expect(() => { scene.select('c-luau'); scene.setPaused(true); scene.dispose(); scene.dispose(); }).not.toThrow();
    expect(states).toEqual(['loading', 'fallback']);
  });

  it('reports fallback before allocating a renderer when a colour token is missing', () => {
    vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: () => '' }));
    const { states } = mount();
    expect(states).toEqual(['loading', 'fallback']);
    expect(host.querySelector('canvas')).toBeNull(); expect(mocks.rendererDispose).not.toHaveBeenCalled();
  });

  it('keeps the picture version on a device already measured as Lite', () => {
    mocks.pageTier = 'lite';
    const { states } = mount();
    expect(states).toEqual(['loading', 'fallback']); expect(mocks.load).not.toHaveBeenCalled();
  });

  it('falls back, removes the canvas and frees the GPU when a GLB fails', async () => {
    mocks.journey = Promise.reject(new Error('journey-model-unavailable'));
    const { states } = mount();
    expect(host.querySelectorAll('canvas')).toHaveLength(1);
    await flush();
    expect(states).toEqual(['loading', 'fallback']);
    expect(host.querySelector('canvas')).toBeNull();
    expect(mocks.modelsDispose).toHaveBeenCalledTimes(1); expect(mocks.desertDispose).toHaveBeenCalledTimes(1);
    expect(mocks.contextLoss).toHaveBeenCalledTimes(1); expect(mocks.rendererDispose).toHaveBeenCalledTimes(1);
    expect(mocks.options).toBeNull(); expect(vi.getTimerCount()).toBe(0);
  });

  it('falls back after 20 s when the models never arrive', () => {
    mocks.journey = new Promise(() => {}); mocks.desert = new Promise(() => {});
    const { states } = mount();
    vi.advanceTimersByTime(HARBOR_TIMEOUT_MS - 1); expect(states).toEqual(['loading']);
    vi.advanceTimersByTime(1);
    expect(states).toEqual(['loading', 'fallback']); expect(host.querySelector('canvas')).toBeNull();
  });

  it('falls back when the render loop loses its context or measures Lite', async () => {
    const { states } = mount(); await flush();
    mocks.options!.onLost!();
    expect(states).toEqual(['loading', 'fallback']); expect(host.querySelector('canvas')).toBeNull();
    expect(mocks.loopDispose).toHaveBeenCalledTimes(1); expect(mocks.worldDispose).toHaveBeenCalledTimes(1);
  });
});

describe('mountHarbor Full', () => {
  it('loads only the existing models it shows, reports every GLB url, anchors and ready', async () => {
    const { scene, states, anchors, urls } = mount();
    const canvas = host.querySelector('canvas')!;
    expect(canvas.getAttribute('aria-hidden')).toBe('true'); expect(host.dataset.state).toBe('loading');
    expect(mocks.load.mock.calls[0]![0]).toEqual(['dock', 'beacon', 'boat', 'garden', 'train']);
    expect(mocks.desertLoad.mock.calls[0]![0]).toEqual(['oasis', 'headland']);
    expect(urls).toEqual(['dock', 'beacon', 'boat', 'garden', 'train'].map(n => `/assets/journey/${n}.glb`).concat(['oasis', 'headland'].map(n => `/assets/chart/${n}.glb`)));
    // Anchors exist before the models arrive (the DOM buttons never wait for WebGL) and follow the approved layout.
    const first = Object.fromEntries(anchors[0]!.map(point => [point.id, point]));
    expect(Object.keys(first)).toEqual(['c-hkico', 'c-ck', 'c-posn', 'c-luau']);
    expect(first['c-hkico']!.x).toBeLessThan(first['c-ck']!.x); expect(first['c-ck']!.x).toBeLessThan(first['c-luau']!.x);
    expect(first['c-hkico']!.y).toBeLessThan(first['c-posn']!.y); expect(first['c-ck']!.y).toBeLessThan(first['c-posn']!.y);
    for (const point of anchors[0]!) { expect(point.x).toBeGreaterThan(0); expect(point.x).toBeLessThan(100); expect(point.y).toBeGreaterThan(0); expect(point.y).toBeLessThanOrEqual(96); }
    // Each island's projected width (tap box size), and the whole island inside the stage, never cut at the edge.
    for (const point of anchors[0]!) { expect(point.w).toBeGreaterThan(4); expect(point.x - point.w / 2).toBeGreaterThanOrEqual(0); expect(point.x + point.w / 2).toBeLessThanOrEqual(100); }

    await flush();
    expect(mocks.options).not.toBeNull(); expect(mocks.probe).toHaveBeenCalledTimes(1);
    expect(states).toEqual(['loading']);
    mocks.options!.draw(); mocks.options!.onReady!();
    expect(states).toEqual(['loading', 'ready']); expect(host.dataset.state).toBe('ready');
    const [drawn, camera] = mocks.render.mock.calls[0] as [THREE.Scene, THREE.OrthographicCamera];
    // A real 3D scene: the islands are model clones, the camera looks down at about 56°.
    expect(drawn.getObjectByName('harbor-island-knight')!.children.length).toBe(1);
    expect(drawn.getObjectByName('harbor-beacon')).toBeTruthy();
    const pitch = Math.atan2(camera.position.y, camera.position.z) * 180 / Math.PI;
    expect(pitch).toBeGreaterThan(50); expect(pitch).toBeLessThan(60);
    expect((drawn.getObjectByName('harbor-route') as THREE.InstancedMesh).count).toBeGreaterThan(4);

    // Choosing raises that island and redraws the route; resize re-reports anchors.
    scene.select('c-luau'); expect(canvas.dataset.selected).toBe('c-luau');
    mocks.options!.resize!(390, 260); expect(anchors.length).toBeGreaterThan(2);

    scene.dispose(); scene.dispose();
    expect(mocks.modelsDispose).toHaveBeenCalledTimes(1); expect(mocks.desertDispose).toHaveBeenCalledTimes(1);
    expect(mocks.loopDispose).toHaveBeenCalledTimes(1); expect(mocks.worldDispose).toHaveBeenCalledTimes(1);
    expect(host.querySelector('canvas')).toBeNull(); expect(vi.getTimerCount()).toBe(0);
    expect(states).toEqual(['loading', 'ready']);
  });

  // The approved picture (Lobby-motion-1440): the dock island is about as big as a course island, its beacon stands on it
  // (not on a separate islet), and the boat is easy to see, about half an island wide, moored on the chosen route.
  const loaded = async (courses: { id: string; slug: string }[], tall: boolean, size: [number, number]) => {
    const scene = mountHarbor(host, { courses, selected: courses[0]!.id, still: true, tall }, { onState: () => {}, onAnchors: () => {} });
    await flush(); mocks.options!.resize!(...size); mocks.render.mockClear(); mocks.options!.draw();
    const [drawn, camera] = mocks.render.mock.calls[0] as [THREE.Scene, THREE.OrthographicCamera];
    drawn.updateMatrixWorld(true);
    const bounds = (name: string) => new THREE.Box3().setFromObject(drawn.getObjectByName(name)!);
    return { scene, drawn, camera, bounds };
  };
  const width = (box: THREE.Box3) => box.max.x - box.min.x;
  const reach = (box: THREE.Box3) => Math.max(box.max.x - box.min.x, box.max.z - box.min.z);
  const onScreen = (box: THREE.Box3, camera: THREE.OrthographicCamera) => {
    camera.updateMatrixWorld();
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
      const p = new THREE.Vector3(x, y, z).project(camera);
      expect(Math.abs(p.x)).toBeLessThanOrEqual(1); expect(Math.abs(p.y)).toBeLessThanOrEqual(1);
    }
  };

  it('sizes the dock like a course island with its beacon on it, and a boat about half an island wide', async () => {
    const { scene, drawn, bounds } = await loaded(approved, false, [1440, 900]);
    const island = width(bounds('harbor-island-garden')), dock = bounds('harbor-dock');
    expect(width(dock) / island).toBeGreaterThanOrEqual(0.8); expect(width(dock) / island).toBeLessThanOrEqual(1.2);
    expect(reach(dock) / island).toBeLessThanOrEqual(1.2);
    // The beacon is part of the dock island: inside its footprint, not an islet of its own beside it.
    const beacon = drawn.getObjectByName('harbor-beacon')!, dockAt = drawn.getObjectByName('harbor-dock')!.position;
    const beaconAt = beacon.getWorldPosition(new THREE.Vector3());
    expect(Math.hypot(beaconAt.x - dockAt.x, beaconAt.z - dockAt.z)).toBeLessThan(island / 2);
    expect(reach(new THREE.Box3().setFromObject(beacon)) / island).toBeLessThan(0.5);
    const boat = reach(bounds('harbor-boat')) / island;
    expect(boat).toBeGreaterThanOrEqual(0.35); expect(boat).toBeLessThanOrEqual(0.6);
    scene.dispose();
  });

  it('keeps the dock and the boat on the phone sea, the boat in open water on the route', async () => {
    const many = Array.from({ length: 9 }, (_, k) => ({ id: `c-${k}`, slug: k % 2 ? 'hkico-python' : 'posn-python' }));
    const { scene, drawn, camera, bounds } = await loaded(many, true, [350, 900]);
    onScreen(bounds('harbor-dock'), camera); onScreen(bounds('harbor-boat'), camera);
    const island = width(bounds('harbor-island-oasis')), dock = drawn.getObjectByName('harbor-dock')!.position, boat = drawn.getObjectByName('harbor-boat')!.position;
    // Clear of the dock island's shore (half the dock plus most of half the boat), never parked on it.
    expect(Math.hypot(boat.x - dock.x, boat.z - dock.z)).toBeGreaterThan(island * 0.5 + island * 0.18);
    // On the dashed route: the route's own instanced dashes pass by the boat.
    const dashes = drawn.getObjectByName('harbor-route') as THREE.InstancedMesh, m = new THREE.Matrix4(), at = new THREE.Vector3();
    let nearest = Infinity;
    for (let k = 0; k < dashes.count; k++) { dashes.getMatrixAt(k, m); at.setFromMatrixPosition(m); nearest = Math.min(nearest, Math.hypot(at.x - boat.x, at.z - boat.z)); }
    expect(nearest).toBeLessThan(0.7);
    scene.dispose();
  });

  // Design review P1 (learn-harbor-01 C2): the approved Lobby-motion-1440 sea is filled by its islands (no empty band),
  // each island about a fifth of the sea wide, standing on a faint shallow edge, never a big pale disc.
  const nine = Array.from({ length: 9 }, (_, k) => ({ id: `c-${k}`, slug: ['coding-knight', 'hkico-python', 'posn-python', 'luau'][k % 4]! }));
  const SEA_1440: [number, number] = [742, 490], SEA_2548: [number, number] = [1470, 864];
  const fresh = () => {
    mocks.journey = Promise.resolve(assets(['dock', 'beacon', 'boat', 'garden', 'train']));
    mocks.desert = Promise.resolve(assets(['headland', 'oasis']));
  };
  const ndc = (box: THREE.Box3, camera: THREE.OrthographicCamera) => {
    camera.updateMatrixWorld();
    const out = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
      const p = new THREE.Vector3(x, y, z).project(camera);
      out.minX = Math.min(out.minX, p.x); out.maxX = Math.max(out.maxX, p.x); out.minY = Math.min(out.minY, p.y); out.maxY = Math.max(out.maxY, p.y);
    }
    return out;
  };
  const islandsOf = (drawn: THREE.Scene) => drawn.children.filter(node => node.name.startsWith('harbor-island-'));
  const share = (box: ReturnType<typeof ndc>) => (box.maxX - box.minX) / 2;

  it('frames the islands and the dock to fill the sea, centred, with no empty band (1440 and 2548, 4 and 9 courses)', async () => {
    for (const [courses, size] of [[nine, SEA_1440], [approved, SEA_1440], [nine, SEA_2548], [approved, SEA_2548]] as const) {
      fresh();
      const { scene, drawn, camera } = await loaded([...courses], false, size);
      const boxes = [...islandsOf(drawn), drawn.getObjectByName('harbor-dock')!].map(node => ndc(new THREE.Box3().setFromObject(node), camera));
      const all = boxes.reduce((a, b) => ({ minX: Math.min(a.minX, b.minX), maxX: Math.max(a.maxX, b.maxX), minY: Math.min(a.minY, b.minY), maxY: Math.max(a.maxY, b.maxY) }));
      const label = `${courses.length} courses at ${size.join('x')}`;
      expect(all.minX, label).toBeGreaterThanOrEqual(-1); expect(all.maxX, label).toBeLessThanOrEqual(1);
      expect(all.minY, label).toBeGreaterThanOrEqual(-1); expect(all.maxY, label).toBeLessThanOrEqual(1);
      expect((all.maxX - all.minX) / 2, label).toBeGreaterThanOrEqual(0.8);
      expect((all.maxY - all.minY) / 2, label).toBeGreaterThanOrEqual(0.8);
      expect(Math.abs((all.maxX + all.minX) / 2), label).toBeLessThanOrEqual(0.12);
      expect(Math.abs((all.maxY + all.minY) / 2), label).toBeLessThanOrEqual(0.12);
      scene.dispose();
    }
  });

  it('keeps the anchors under their islands after the reframe', async () => {
    const reported: HarborAnchor[][] = [];
    const scene = mountHarbor(host, { courses: nine, selected: 'c-0', still: true }, { onState: () => {}, onAnchors: points => reported.push(points) });
    await flush(); mocks.options!.resize!(...SEA_1440); mocks.render.mockClear(); mocks.options!.draw();
    const [drawn, camera] = mocks.render.mock.calls[0] as [THREE.Scene, THREE.OrthographicCamera];
    drawn.updateMatrixWorld(true);
    const last = reported.at(-1)!;
    islandsOf(drawn).forEach((node, k) => {
      const box = ndc(new THREE.Box3().setFromObject(node), camera), point = last[k]!;
      expect(point.id).toBe(nine[k]!.id);
      expect(Math.abs(point.x - ((box.minX + box.maxX) / 2 + 1) * 50)).toBeLessThan(0.5);
      expect(Math.abs(point.y - Math.min(96, (1 - box.minY) * 50))).toBeLessThan(0.5);
      expect(Math.abs(point.w - (box.maxX - box.minX) * 50)).toBeLessThan(0.5);
    });
    scene.dispose();
  });

  it('a long, low island (like the lantern headland, about 2.4 x 1 x 1) still reads as big as its neighbours', async () => {
    // The real headland is a long spit (dock at one end, tower at the other); fitting its longest side to the footprint
    // left it about half the size of the round islands on the phone map (5684efcc capture). Its footprint follows area.
    const long = new THREE.Group(); long.add(new THREE.Mesh(new THREE.BoxGeometry(2.4, 1, 1), new THREE.MeshStandardMaterial()));
    mocks.desert = Promise.resolve({ headland: { scene: long, animations: [] }, oasis: model('oasis') });
    const { scene, drawn, camera } = await loaded(approved, false, SEA_1440);
    const islands = islandsOf(drawn);
    const area = (node: THREE.Object3D) => { const b = ndc(new THREE.Box3().setFromObject(node), camera); return (b.maxX - b.minX) * (b.maxY - b.minY); };
    // Course order: hkico (oasis), coding-knight (headland), posn (garden), luau (train); compare with the plain oasis/garden.
    expect(area(islands[1]!) / area(islands[2]!)).toBeGreaterThanOrEqual(0.75);
    scene.dispose();
  });
  it('sizes the islands to the approved proportion, capped so neighbours never overlap', async () => {
    for (const [courses, size, low] of [[approved, SEA_1440, 0.18], [approved, SEA_2548, 0.18], [nine, SEA_1440, 0.15], [nine, SEA_2548, 0.15]] as const) {
      fresh();
      const { scene, drawn, camera } = await loaded([...courses], false, size);
      const label = `${courses.length} courses at ${size.join('x')}`;
      const boxes = [...islandsOf(drawn), drawn.getObjectByName('harbor-dock')!].map(node => ndc(new THREE.Box3().setFromObject(node), camera));
      // The chosen island (the first) is raised and grown; the others carry the plain size.
      boxes.slice(1, courses.length).forEach(box => { expect(share(box), label).toBeGreaterThanOrEqual(low); expect(share(box), label).toBeLessThanOrEqual(0.23); });
      for (let a = 0; a < boxes.length; a++) for (let b = a + 1; b < boxes.length; b++) {
        const A = boxes[a]!, B = boxes[b]!;
        const overlap = Math.max(0, Math.min(A.maxX, B.maxX) - Math.max(A.minX, B.minX)) * Math.max(0, Math.min(A.maxY, B.maxY) - Math.max(A.minY, B.minY));
        const smaller = Math.min((A.maxX - A.minX) * (A.maxY - A.minY), (B.maxX - B.minX) * (B.maxY - B.minY));
        expect(overlap / smaller, `${label}: ${a} vs ${b}`).toBeLessThanOrEqual(0.1);
      }
      scene.dispose();
    }
  });

  it('shows only a faint shallow edge hugging each island, and a gold ring on the chosen one', async () => {
    const { scene, drawn } = await loaded(approved, false, SEA_1440);
    const islands = islandsOf(drawn), shallows = drawn.children.filter(node => node.name === 'harbor-shallows') as THREE.Mesh[];
    expect(shallows).toHaveLength(islands.length + 1);
    const plain = width(new THREE.Box3().setFromObject(islands[1]!));
    for (const edge of shallows) {
      expect((edge.material as THREE.MeshBasicMaterial).opacity).toBeLessThanOrEqual(0.1);
      // Hugging the shore: at most a touch wider than the island (the dock's edge a touch wider than the dock).
      expect(width(new THREE.Box3().setFromObject(edge))).toBeLessThanOrEqual(plain * 1.15 * 1.12);
    }
    const ring = drawn.getObjectByName('harbor-chosen-ring') as THREE.Mesh, chosen = islands[0]!;
    expect(ring.visible).toBe(true); expect((ring.material as THREE.MeshBasicMaterial).opacity).toBeGreaterThanOrEqual(0.5);
    expect(Math.hypot(ring.position.x - chosen.position.x, ring.position.z - chosen.position.z)).toBeLessThan(0.1);
    const ratio = width(new THREE.Box3().setFromObject(ring)) / width(new THREE.Box3().setFromObject(chosen));
    expect(ratio).toBeGreaterThanOrEqual(1.05); expect(ratio).toBeLessThanOrEqual(1.3);
    scene.dispose();
  });

  it('skips the beacon on the low tier', async () => {
    mocks.pageTier = 'low';
    const { scene } = mount();
    expect(mocks.load.mock.calls[0]![0]).toEqual(['dock', 'boat', 'garden', 'train']);
    await flush(); scene.dispose();
  });

  it('sails the boat over about 800 ms, then resolves', async () => {
    const { scene } = mount(); await flush(); mocks.options!.onReady!();
    let resolved = false;
    const voyage = scene.sail('c-ck').then(() => { resolved = true; });
    const tick = mocks.animate.mock.calls.at(-1)![0] as (dt: number) => boolean;
    // Frames are capped at 100 ms each, so eight frames make the 800 ms voyage.
    for (let frame = 0; frame < 7; frame++) expect(tick(0.1)).toBe(true);
    await flush(); expect(resolved).toBe(false);
    expect(tick(0.1)).toBe(false);
    await voyage; expect(resolved).toBe(true);
    scene.dispose();
  });

  it('ends the voyage on time even when no frames are drawn (hidden tab)', async () => {
    const { scene } = mount(); await flush(); mocks.options!.onReady!();
    let resolved = false; void scene.sail('c-posn').then(() => { resolved = true; });
    vi.advanceTimersByTime(HARBOR_SAIL_MS + 400); await flush();
    expect(resolved).toBe(true); scene.dispose();
  });

  it('reduced motion: the same 3D scene, no idle life, and sail resolves at once', async () => {
    const { scene } = mount({ still: true }); await flush(); mocks.options!.onReady!();
    expect(mocks.idle).not.toHaveBeenCalledWith(expect.any(Function));
    const before = mocks.animate.mock.calls.length;
    await scene.sail('c-luau');
    expect(mocks.animate.mock.calls.length).toBe(before);
    scene.dispose();
  });

  it('pauses its life and resumes it', async () => {
    const { scene } = mount(); await flush(); mocks.options!.onReady!();
    expect(mocks.idle).toHaveBeenLastCalledWith(expect.any(Function));
    scene.setPaused(true); expect(mocks.idle).toHaveBeenLastCalledWith(null);
    scene.setPaused(false); expect(mocks.idle).toHaveBeenLastCalledWith(expect.any(Function));
    scene.dispose();
  });

  it('dispose during loading frees the request and never reports fallback', async () => {
    const { scene, states } = mount();
    scene.dispose(); await flush();
    expect(states).toEqual(['loading']); expect(mocks.options).toBeNull(); expect(host.querySelector('canvas')).toBeNull();
    expect(mocks.modelsDispose).toHaveBeenCalledTimes(1); expect(vi.getTimerCount()).toBe(0);
  });
});
