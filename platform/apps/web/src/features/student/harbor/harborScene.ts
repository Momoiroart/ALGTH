// S1 Harbor Lobby, Full mode (Owner-approved Harbor round 2, #7055/#7064; Lobby-motion-1440 and Lobby-390 pictures): the
// learner's course islands as real 3D on one sea under an orthographic camera. The dock island (as big as a course
// island, its beacon standing on it) sits bottom-left with the boat moored on the chosen route; the chosen island stands raised on a gold ring and a dashed gold
// route runs to it from the dock. Presentation only: the DOM lobby owns every name button, access and navigation; this
// canvas is aria-hidden and only reports where each island stands (anchors) so the buttons sit under their islands.
// Any failure (missing token, no WebGL, a GLB that does not load, 20 s, a lost context, a Lite device) reports 'fallback'
// and leaves nothing behind, so the page keeps its picture version.
import * as THREE from 'three';
import { antialiasFor, createRenderLoop, pageQuality, type RenderLoop, type Tier } from '@algorithmics/stage3d';
import { livingWorld, type LivingWorld } from '@algorithmics/stage3d/world';
import { loadModels, modelUrl, type ModelName } from '../../auth/journey/models';
import { desertModelUrl, loadDesertModels, type ChartModel } from '../chart/desertModels';
import { HARBOR_ISLAND_RADIUS as R, HARBOR_SEA, harborLayout, routePoints, type HarborCourse, type HarborLayout, type HarborModel } from './harborLayout';
import { harborWater, type HarborWater } from './harborWater';
import { buildMarsIsland, islandLife, type IslandLife } from './harborIslands';

/** x, y: under the island; w: the island's projected width; all in % of the host (the DOM tap box is sized from w). */
export type HarborAnchor = { id: string; x: number; y: number; w: number };
export type HarborSceneState = 'loading' | 'ready' | 'fallback';
export type HarborScene = { select(id: string): void; sail(id: string): Promise<void>; setPaused(paused: boolean): void;
  /** Owner #10624: fly the camera in to one island (its close-up life shows) or back to the whole sea (null). */
  focus(id: string | null): void; dispose(): void };

/** The fly-in and fly-out (Owner #10624 "~1 s"). */
export const HARBOR_ZOOM_MS = 1000;
/** The close-up frames the island with this much sea round it (share of the island's projected size, each side). */
const CLOSE_MARGIN = 0.12;
/** The close view shows at most this share of the whole sea's height (the island then fills most of the stage). */
const CLOSE_SHARE = 0.42;
const easeInOut = (t: number) => t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

/** How long the boat sails to the island (matches SAIL_MS / --duration-voyage in the lobby). */
export const HARBOR_SAIL_MS = 800;
/** The last safety net: a scene that has not loaded by then gives way to the picture version. */
export const HARBOR_TIMEOUT_MS = 20_000;
/** The camera's tilt down from the horizon (the approved picture's gentle 2.5D view). */
const PITCH = THREE.MathUtils.degToRad(56);
// Reuse the Blender poster's camera direction for the wharf, ramp and tower in Lite and Full.
const HEADLAND_VIEW = { x: 1.3, y: 1.55, z: 2 };
const LOBBY_PITCH = Math.atan2(HEADLAND_VIEW.y, Math.hypot(HEADLAND_VIEW.x, HEADLAND_VIEW.z));
const HEADLAND_TURN = -Math.atan2(HEADLAND_VIEW.x, HEADLAND_VIEW.z);
/** Where the boat lies on the chosen route before a voyage (the picture's boat, between dock and island). */
const MOORED_T = 0.42;
/** The chosen island's lift and growth. */
const LIFT = 0.38, GROW = 0.07;
/** Footprints (world units): a course island; the dock island a touch bigger (the picture's dock with its wooden pier);
 * the beacon standing on the dock island; the boat about 0.45 of an island so it reads at a glance. */
const ISLAND = R * 1.9, DOCK = R * 2.1, BEACON = R * 0.7, BOAT = ISLAND * 0.45;
/** Framing (design review learn-harbor-01 C2, the approved Lobby-motion-1440 sea): an island about a fifth of the sea wide;
 * never closer to a neighbour than this share of their distance (so islands and their names never overlap); the margin
 * round the islands (more below for the names under them); how far the sea may stretch or squeeze toward the stage's shape. */
const FILL = 0.2, NEIGHBOUR = 0.9, PAD = 0.05, PAD_NAMES = 0.09, DEPTH_RANGE = [0.85, 1.8] as const;
/** The faint shallow edge hugging each island and the chosen island's gold ring, in island footprints (radius). */
const SHALLOWS = [0.44, 0.54] as const, CHOSEN_RING = [0.5, 0.58] as const;
const LOBBY_SHALLOWS = [0.48, 0.515] as const, LOBBY_CHOSEN_RING = [0.537, 0.552] as const;
type Projection = { cos: number; sin: number };

type View = { minU: number; maxU: number; minV: number; maxV: number };
const emptyView = (): View => ({ minU: Infinity, maxU: -Infinity, minV: Infinity, maxV: -Infinity });
/** Grow a view by a world box as the tilted camera sees it: u to the right (world x), v up the screen. */
function viewOf(box: THREE.Box3, view: View, projection: Projection) {
  for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
    const v = y * projection.cos - z * projection.sin;
    view.minU = Math.min(view.minU, x); view.maxU = Math.max(view.maxU, x); view.minV = Math.min(view.minV, v); view.maxV = Math.max(view.maxV, v);
  }
  return view;
}
/** An island's estimated bounds before its model is in: its footprint, half as tall. */
function footprintBox(x: number, z: number, foot: number, box: THREE.Box3) {
  box.min.set(x - foot / 2, 0, z - foot / 2); box.max.set(x + foot / 2, foot / 2, z + foot / 2); return box;
}
/** The view plus its margin (and, on a stacked phone sea, room at the sides for each column's centred name). */
function padded(view: View, side: number): View {
  const du = view.maxU - view.minU, dv = view.maxV - view.minV;
  return { minU: view.minU - du * PAD - side, maxU: view.maxU + du * PAD + side, minV: view.minV - dv * PAD_NAMES, maxV: view.maxV + dv * PAD };
}
/** Half the frame's height that shows a padded view whole on a stage of this shape. */
const halfFor = (view: View, aspect: number) => Math.max((view.maxV - view.minV) / 2, (view.maxU - view.minU) / 2 / aspect);
/** The same layout on a deeper or shallower sea (every z scales; routePoints reads the new depth). */
function stretched(base: HarborLayout, depth: number): HarborLayout {
  const k = depth / base.depth;
  return { ...base, depth, islands: base.islands.map(spot => ({ ...spot, z: spot.z * k })),
    dock: { x: base.dock.x, z: base.dock.z * k }, boat: { x: base.boat.x, z: base.boat.z * k } };
}
function estimate(layout: HarborLayout, scale: number, projection: Projection) {
  const view = emptyView(), box = new THREE.Box3();
  for (const spot of layout.islands) viewOf(footprintBox(spot.x, spot.z, ISLAND * scale, box), view, projection);
  return padded(viewOf(footprintBox(layout.dock.x, layout.dock.z, DOCK * scale, box), view, projection), 0);
}
/** The largest scale at which no two neighbours (islands and the dock) come closer than NEIGHBOUR of their distance. */
function neighbourCap(layout: HarborLayout) {
  const spots = [...layout.islands.map(spot => ({ ...spot, foot: ISLAND })), { ...layout.dock, foot: DOCK }];
  let cap = Infinity;
  for (let a = 0; a < spots.length; a++) for (let b = a + 1; b < spots.length; b++) {
    const A = spots[a]!, B = spots[b]!;
    cap = Math.min(cap, NEIGHBOUR * Math.hypot(A.x - B.x, A.z - B.z) * 2 / (A.foot + B.foot));
  }
  return cap;
}
const bisect = (lo: number, hi: number, below: (value: number) => boolean) => {
  for (let k = 0; k < 28; k++) { const mid = (lo + hi) / 2; if (below(mid)) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
};
/** The island scale that makes an island FILL of the frame's width, capped by its nearest neighbour. */
function scaleFor(layout: HarborLayout, aspect: number, projection: Projection) {
  const share = (scale: number) => ISLAND * scale / (2 * halfFor(estimate(layout, scale, projection), aspect) * aspect);
  return Math.min(neighbourCap(layout), bisect(0.6, 2.4, scale => share(scale) < FILL));
}
/** The sea depth whose islands fill the stage's shape (as tall as they are wide on screen), within DEPTH_RANGE. */
function depthFor(base: HarborLayout, aspect: number, scale: number, projection: Projection) {
  const tallEnough = (depth: number) => { const view = estimate(stretched(base, depth), scale, projection); return (view.maxV - view.minV) * aspect >= view.maxU - view.minU; };
  const [lo, hi] = [base.depth * DEPTH_RANGE[0], base.depth * DEPTH_RANGE[1]];
  if (tallEnough(lo)) return lo;
  if (!tallEnough(hi)) return hi;
  return bisect(lo, hi, depth => !tallEnough(depth));
}
/** Wide stage: the sea depth and island scale that fill it (a few rounds, as each depends on the other). */
function harborFit(base: HarborLayout, aspect: number, projection: Projection) {
  let depth = base.depth, scale = 1;
  for (let round = 0; round < 4; round++) { scale = scaleFor(stretched(base, depth), aspect, projection); depth = depthFor(base, aspect, scale, projection); }
  return { depth, scale: scaleFor(stretched(base, depth), aspect, projection) };
}

/** WebGL cannot read CSS variables: resolve the shared map tokens once at mount. Missing CSS is a scene failure. */
const TOKENS = {
  sea: '--map-harbor-sea', deep: '--map-harbor-sea-deep', lamp: '--map-lamp', lane: '--map-sea-lane',
  key: '--map-key-light', fill: '--map-fill-light', sky: '--map-sky', bounce: '--map-ground-bounce',
} as const;
function ink(host: Element, token: string) {
  const value = getComputedStyle(host).getPropertyValue(token).trim();
  if (!/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value)) throw new Error(`Missing harbour colour token: ${token}`);
  return value;
}

/**
 * A locked island's material (QA c93f413 item 1): opaque, desaturated toward cool grey and a third darker, so the island
 * reads clearly as "not open yet" and never lets the sea show through. The Lite picture shows the same faded island.
 */
const LOCKED_TINT = new THREE.Color('#7d8ba3');
export function fadeLocked(material: THREE.Material) {
  const paint = material as THREE.Material & { color?: THREE.Color; emissiveIntensity?: number };
  if (paint.color instanceof THREE.Color) {
    const hsl = { h: 0, s: 0, l: 0 }; paint.color.getHSL(hsl);
    paint.color.setHSL(hsl.h, hsl.s * .35, hsl.l * .72).lerp(LOCKED_TINT, .25);
  }
  if (typeof paint.emissiveIntensity === 'number') paint.emissiveIntensity *= .3;
  // Only the fade's own transparency is removed: a part that was see-through in the model (glass) stays as it was.
  return material;
}

/** The model that stands for each course island, and which loader owns it. */
const JOURNEY: Partial<Record<HarborModel, ModelName>> = { garden: 'garden', train: 'train' };
// HARBOR-10328 CK-01: the Lobby sea's Coding Knight island is the new lantern headland (A1 v2); the chart keeps knight.glb.
const DESERT: Partial<Record<HarborModel, ChartModel>> = { knight: 'headland', oasis: 'oasis', 'hkico-hall': 'hkico-hall' };

export function mountHarbor(host: HTMLElement, init: { courses: HarborCourse[]; selected: string; still: boolean; tall?: boolean; lobby?: boolean },
  cb: { onState(state: HarborSceneState): void; onAnchors(points: HarborAnchor[]): void; onAsset?(url: string): void }): HarborScene {
  const base = harborLayout(init.courses, { tall: init.tall, lobby: init.lobby });
  const lockedIds = new Set(init.courses.filter(course => course.locked).map(course => course.id));
  const pitch = init.lobby ? LOBBY_PITCH : PITCH;
  const projection = { cos: Math.cos(pitch), sin: Math.sin(pitch) };
  const coastAspect = (model?: HarborModel) => init.lobby && model === 'knight' ? 0.72 : 1;
  /** The layout on the sea this stage shows (a wide stage stretches its depth to fill), and the islands' scale on it. */
  let layout = base, spread = 1;
  let state: HarborSceneState = 'loading', ended = false, disposed = false, paused = false, ready = false;
  const report = (next: HarborSceneState) => { if (state === next && next !== 'loading') return; state = next; host.dataset.state = next; cb.onState(next); };
  report('loading');

  let selected = layout.islands.some(spot => spot.id === init.selected) ? init.selected : layout.islands[0]?.id ?? '';
  const still = init.still;
  const owned: { dispose(): void }[] = [];
  const own = <T extends { dispose(): void }>(made: T) => { owned.push(made); return made; };
  const pendingSails = new Set<() => void>();
  let canvas: HTMLCanvasElement | undefined, renderer: THREE.WebGLRenderer | undefined, loop: RenderLoop | undefined, living: LivingWorld | undefined;
  let water: HarborWater | undefined;
  const lives = new Map<string, IslandLife>();
  let requests: { dispose(): void }[] = [], light: THREE.DirectionalLight | undefined;
  let timeout: ReturnType<typeof setTimeout> | undefined;

  function dispose() {
    if (disposed) return; disposed = true;
    clearTimeout(timeout);
    pendingSails.forEach(finish => finish()); pendingSails.clear();
    living?.dispose(); living = undefined;
    water?.dispose(); water = undefined;
    lives.forEach(life => life.dispose()); lives.clear();
    requests.forEach(request => request.dispose()); requests = [];
    owned.forEach(item => item.dispose()); owned.length = 0;
    light?.dispose(); // frees its shadow map too
    if (loop) loop.dispose(); else if (renderer) { renderer.forceContextLoss(); renderer.dispose(); }
    loop = undefined; renderer = undefined;
    canvas?.remove(); canvas = undefined;
  }
  /** Every failure ends here: free everything first, then tell the page to keep its picture version. */
  function fail() { if (ended || disposed) return; ended = true; dispose(); report('fallback'); }

  // The parts the API needs before the try (assigned inside it).
  let select: (id: string) => void = () => {}, sail: (id: string) => Promise<void> = () => Promise.resolve(), setPaused: (value: boolean) => void = value => { paused = value; };
  let focus: (id: string | null) => void = () => {};

  try {
    // A device this page already measured as too slow for 3D keeps the picture version and fetches nothing.
    if (pageQuality.tier === 'lite') throw new Error('harbour-lite');
    const tokens = init.lobby ? { ...TOKENS, sea: '--map-lobby-sea', deep: '--map-lobby-sea-deep', lane: '--map-lobby-sea-shallows' } : TOKENS;
    const C = Object.fromEntries(Object.entries(tokens).map(([name, token]) => [name, ink(host, token)])) as Record<keyof typeof TOKENS, string>;
    const foamInk = init.lobby ? ink(host, '--map-lobby-sea-foam') : C.lane;
    const lagoonInk = init.lobby ? ink(host, '--map-lobby-sea-lagoon') : C.lane;
    const midInk = init.lobby ? ink(host, '--map-lobby-sea-mid') : C.sea;
    canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true');
    canvas.className = 'harbor-canvas'; canvas.dataset.harbor = layout.islands.map(spot => spot.model).join(' ');
    Object.assign(canvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block' });
    const glCanvas = canvas;
    const gl = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: antialiasFor(), alpha: !!init.lobby, powerPreference: 'low-power' });
    renderer = gl;
    gl.outputColorSpace = THREE.SRGBColorSpace; gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1;
    gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.setClearColor(C.deep, init.lobby ? 0 : 1);
    let tier: Tier = pageQuality.tier ?? 'medium';

    // Share the water field with the picture map through the transparent lobby canvas; shadows, foam and route are 3D.
    const scene = new THREE.Scene();
    if (!init.lobby) scene.background = new THREE.Color(C.deep);
    const camera = new THREE.OrthographicCamera(-14, 14, 9, -9, 0.1, 220);
    // Warm key from the upper left (the picture's islands shade to the lower right), a cool fill and the sea's bounce.
    const key = new THREE.DirectionalLight(C.key, 2.6); light = key;
    key.position.set(-9, 18, 7); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.03;
    Object.assign(key.shadow.camera, { left: -16, right: 16, top: 12, bottom: -12, near: 0.5, far: 60 });
    const fill = new THREE.DirectionalLight(C.fill, 0.45); fill.position.set(10, 6, -8);
    scene.add(key, key.target, fill, new THREE.HemisphereLight(C.sky, C.bounce, 0.7));

    // The islands' shadows fall on the sea (the sea disc itself comes from the living world).
    const catcher = new THREE.Mesh(own(new THREE.PlaneGeometry(HARBOR_SEA.width + 12, HARBOR_SEA.depth + 12).rotateX(-Math.PI / 2)),
      own(new THREE.ShadowMaterial({ opacity: init.lobby ? 0.14 : 0.22 })));
    catcher.receiveShadow = true; catcher.name = 'harbor-shadows'; scene.add(catcher);
    // Owner #10624: the Lobby's living sea (three tones from the shallows out, foam on every shore, crests and glints),
    // drawn under everything; the island shores are set once the layout is known (setShores below).
    if (init.lobby) {
      water = harborWater({ size: Math.max(HARBOR_SEA.width, HARBOR_SEA.depth) * 3, deep: C.deep, mid: midInk, shallow: lagoonInk, foam: foamInk });
      water.mesh.position.y = -0.02; scene.add(water.mesh);
    }

    // A faint shallow-water edge hugging each island's shore (the approved sea has no disc round it) and the chosen
    // island's gold ring just outside its shore. Both sized in island footprints and scaled with the islands.
    const [shoreInner, shoreOuter] = init.lobby ? LOBBY_SHALLOWS : SHALLOWS;
    const [selectionInner, selectionOuter] = init.lobby ? LOBBY_CHOSEN_RING : CHOSEN_RING;
    const haloGeo = own(new THREE.RingGeometry(ISLAND * shoreInner, ISLAND * shoreOuter, 48).rotateX(-Math.PI / 2));
    const haloMat = own(new THREE.MeshBasicMaterial({ color: C.lane, transparent: true, opacity: init.lobby ? 0.13 : 0.08, depthWrite: false, toneMapped: false }));
    const ringGeo = own(new THREE.RingGeometry(ISLAND * selectionInner, ISLAND * selectionOuter, 48).rotateX(-Math.PI / 2));
    const ringMat = own(new THREE.MeshBasicMaterial({ color: C.lamp, transparent: true, opacity: init.lobby ? 0.56 : 0.7, depthWrite: false, toneMapped: false }));
    const ring = new THREE.Mesh(ringGeo, ringMat); ring.name = 'harbor-chosen-ring'; ring.position.y = 0.04; ring.renderOrder = 2; scene.add(ring);

    // The sea's wave marks (the picture's small arcs), one instanced draw drifting gently.
    const waveGeo = own(new THREE.TorusGeometry(0.3, 0.028, 3, 10, Math.PI * 0.55).rotateX(-Math.PI / 2));
    const waveMat = own(new THREE.MeshBasicMaterial({ color: C.lane, transparent: true, opacity: 0.2, depthWrite: false, toneMapped: false }));
    const clear = (x: number, z: number, room: number) => [...layout.islands, layout.dock].every(spot => Math.hypot(spot.x - x, spot.z - z) > room);
    // The Lobby's water draws its own crests, so it keeps only a few of these arcs.
    const WAVES = init.lobby ? 22 : 56, waveSpots: { x: number; z: number; phase: number }[] = [];
    /** Scatter the wave marks over open water (again whenever the sea is re-laid for a new stage shape). */
    const scatterWaves = () => {
      let seed = 0x5eed; waveSpots.length = 0;
      const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
      for (let tries = 0; tries < 400 && waveSpots.length < WAVES; tries++) {
        const x = (rand() - 0.5) * (HARBOR_SEA.width + 6), z = (rand() - 0.5) * (layout.depth + 4);
        if (clear(x, z, R * 1.35 * spread)) waveSpots.push({ x, z, phase: rand() * Math.PI * 2 });
      }
    };
    scatterWaves();
    const waves = own(new THREE.InstancedMesh(waveGeo, waveMat, WAVES)); waves.name = 'harbor-waves'; waves.renderOrder = 1; scene.add(waves);
    const place = new THREE.Matrix4();
    const drawWaves = (time: number) => {
      waves.count = tier === 'low' ? Math.min(waveSpots.length, 24) : waveSpots.length;
      waveSpots.forEach((spot, k) => { place.makeTranslation(spot.x + Math.sin(time * 0.35 + spot.phase) * 0.18, 0.02, spot.z); waves.setMatrixAt(k, place); });
      waves.instanceMatrix.needsUpdate = true;
    };
    drawWaves(0);

    // Owner #10624 "active and alive": small fish leap out of open water now and then, each with a splash ring (Lobby).
    const FISH = init.lobby ? 5 : 0;
    const fishGeo = own(new THREE.ConeGeometry(0.09, 0.34, 5).rotateZ(-Math.PI / 2));
    const fishMat = own(new THREE.MeshStandardMaterial({ color: init.lobby ? ink(host, '--map-lobby-sea-lagoon') : C.lane, roughness: 0.5, flatShading: true }));
    const fish = own(new THREE.InstancedMesh(fishGeo, fishMat, Math.max(1, FISH))); fish.name = 'harbor-fish'; fish.count = FISH; scene.add(fish);
    const splashGeo = own(new THREE.RingGeometry(0.14, 0.19, 18).rotateX(-Math.PI / 2));
    const splashMat = own(new THREE.MeshBasicMaterial({ color: init.lobby ? ink(host, '--map-lobby-sea-foam') : C.lane, transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false }));
    const splashes = own(new THREE.InstancedMesh(splashGeo, splashMat, Math.max(1, FISH))); splashes.name = 'harbor-splashes'; splashes.count = FISH; splashes.renderOrder = 1; scene.add(splashes);
    const fishSpots: { x: number; z: number; phase: number; heading: number }[] = [];
    const scatterFish = () => {
      let seed = 0xf15e; fishSpots.length = 0;
      const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
      for (let tries = 0; tries < 300 && fishSpots.length < FISH; tries++) {
        const x = (rand() - 0.5) * HARBOR_SEA.width * 0.9, z = (rand() - 0.5) * layout.depth * 0.9;
        if (clear(x, z, R * 1.5 * spread)) fishSpots.push({ x, z, phase: rand() * 7, heading: rand() * Math.PI * 2 });
      }
    };
    scatterFish();
    const hidden = new THREE.Matrix4().makeScale(0, 0, 0), up = new THREE.Vector3(0, 1, 0), turn = new THREE.Quaternion(), tilt = new THREE.Quaternion(), pos = new THREE.Vector3(), scl = new THREE.Vector3();
    const drawFish = (t: number) => {
      if (!FISH) return;
      fishSpots.forEach((spot, k) => {
        // A leap every 7 s per fish, staggered: 0.9 s in the air, then the splash ring spreads for 1.2 s.
        const cycle = (t + spot.phase) % 7;
        if (cycle < 0.9) {
          const a = cycle / 0.9;
          pos.set(spot.x + Math.cos(spot.heading) * (a - 0.5) * 0.9, Math.sin(a * Math.PI) * 0.55, spot.z + Math.sin(spot.heading) * (a - 0.5) * 0.9);
          turn.setFromAxisAngle(up, -spot.heading); tilt.setFromAxisAngle(new THREE.Vector3(0, 0, 1), (0.5 - a) * 2.2);
          place.compose(pos, turn.multiply(tilt), scl.setScalar(spread)); fish.setMatrixAt(k, place);
        } else fish.setMatrixAt(k, hidden);
        const splash = cycle - 0.85;
        if (splash > 0 && splash < 1.2) {
          place.compose(pos.set(spot.x + Math.cos(spot.heading) * 0.45, 0.025, spot.z + Math.sin(spot.heading) * 0.45), turn.identity(), scl.setScalar(spread * (0.6 + splash * 1.4)));
          splashes.setMatrixAt(k, place);
        } else splashes.setMatrixAt(k, hidden);
      });
      fish.instanceMatrix.needsUpdate = true; splashes.instanceMatrix.needsUpdate = true;
    };
    drawFish(2.3);

    // The dashed gold route from the dock to the chosen island: instanced flat dashes laid by arc length.
    const DASH = 0.62, MAX_DASHES = 96;
    const dashGeo = own(new THREE.PlaneGeometry(0.36, 0.11).rotateX(-Math.PI / 2));
    const dashMat = own(new THREE.MeshBasicMaterial({ color: C.lamp, toneMapped: false }));
    const dashes = own(new THREE.InstancedMesh(dashGeo, dashMat, MAX_DASHES)); dashes.name = 'harbor-route'; dashes.renderOrder = 3; dashes.count = 0; scene.add(dashes);
    let track: { x: number; z: number; at: number }[] = [], trackLength = 0, march = 0;
    let trackDockAnchor = false;
    const arrivalGap = () => trackDockAnchor ? BOAT * 0.42 * spread : R * 1.25 * spread;
    const setTrack = () => {
      const holder = holders.get(selected);
      const dockAnchor = init.lobby ? holder?.getObjectByName('CK_DockApproach') : undefined;
      const dockLocal = dockAnchor && holder?.worldToLocal(dockAnchor.getWorldPosition(new THREE.Vector3()));
      const lifted = spread * (1 + GROW);
      const arrival = dockLocal && holder ? { x: holder.position.x + dockLocal.x * lifted, z: holder.position.z + dockLocal.z * lifted } : undefined;
      trackDockAnchor = !!arrival;
      const points = routePoints(layout, selected, 96, arrival); let at = 0;
      track = points.map((point, k) => { if (k) at += Math.hypot(point.x - points[k - 1]!.x, point.z - points[k - 1]!.z); return { ...point, at }; });
      trackLength = at;
    };
    const along = (distance: number) => {
      const d = THREE.MathUtils.clamp(distance, 0, trackLength);
      let k = 1; while (k < track.length - 1 && track[k]!.at < d) k++;
      const a = track[k - 1]!, b = track[k] ?? a, span = Math.max(1e-6, b.at - a.at), t = (d - a.at) / span;
      return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, heading: Math.atan2(-(b.z - a.z), b.x - a.x) };
    };
    const drawRoute = () => {
      const end = layout.islands.find(spot => spot.id === selected);
      let count = 0;
      if (end && track.length) {
        const rotate = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), size = new THREE.Vector3(1, 1, 1), at = new THREE.Vector3();
        for (let d = march % DASH; d <= trackLength && count < MAX_DASHES; d += DASH) {
          const point = along(d);
          // Dashes stop at each shore (under an island they would only z-fight with its base).
          const tooNearLanding = trackDockAnchor ? d > trackLength - 0.16 * spread : Math.hypot(point.x - end.x, point.z - end.z) < R * 1.1 * spread;
          if (Math.hypot(point.x - layout.dock.x, point.z - layout.dock.z) < DOCK * spread / 2 || tooNearLanding) continue;
          place.compose(at.set(point.x, 0.06, point.z), rotate.setFromAxisAngle(up, point.heading), size); dashes.setMatrixAt(count++, place);
        }
      }
      dashes.count = count; dashes.instanceMatrix.needsUpdate = true;
    };

    // The islands, the dock group and the boat: empty holders now (anchors and framing work before the models arrive).
    const holders = new Map<string, THREE.Group>(), lift = new Map<string, number>();
    const shallows = new Map<string, THREE.Mesh>();
    for (const spot of layout.islands) {
      const holder = new THREE.Group(); holder.name = `harbor-island-${spot.model}`; holder.position.set(spot.x, 0, spot.z); scene.add(holder);
      holders.set(spot.id, holder); lift.set(spot.id, 0);
      const halo = new THREE.Mesh(haloGeo, haloMat); halo.name = 'harbor-shallows'; halo.position.set(spot.x, 0.03, spot.z); halo.renderOrder = 1; scene.add(halo);
      halo.scale.z = coastAspect(spot.model);
      shallows.set(spot.id, halo);
    }
    // The Lobby's water reads its shores from the islands and the dock (their footprint, a long headland squeezed).
    const setShores = () => water?.setIslands([
      ...layout.islands.map(spot => ({ x: spot.x, z: spot.z, radius: ISLAND * 0.4 * spread, aspect: coastAspect(spot.model) })),
      { x: layout.dock.x, z: layout.dock.z, radius: DOCK * 0.36 * spread, aspect: 1 },
    ]);
    const dock = new THREE.Group(); dock.name = 'harbor-dock'; dock.position.set(layout.dock.x, 0, layout.dock.z); scene.add(dock);
    const dockHalo = new THREE.Mesh(haloGeo, haloMat); dockHalo.name = 'harbor-shallows'; dockHalo.position.set(layout.dock.x, 0.03, layout.dock.z);
    dockHalo.scale.setScalar(DOCK / ISLAND); scene.add(dockHalo);
    const boat = new THREE.Group(); boat.name = 'harbor-boat'; scene.add(boat);
    let boatAt = { x: layout.boat.x, z: layout.boat.z, heading: 0 };
    /** How far along the route the boat moors: the picture's share of the voyage, but always in open water, clear of
     * the dock's shore and short of the island's (a near island on the phone sea has a short route). */
    const moorAt = () => Math.min(Math.max(trackLength * MOORED_T, (DOCK / 2 + BOAT * 0.45) * spread), Math.max(0, trackLength - arrivalGap()));
    const mooring = () => {
      if (!track.length) return { x: layout.boat.x, z: layout.boat.z, heading: 0 };
      return along(moorAt());
    };
    /** Where a voyage ends: on the route, just off the island's shore. */
    const landing = () => along(Math.max(0, trackLength - arrivalGap()));
    const placeBoat = (time: number) => {
      const bob = still || paused ? 0 : Math.sin(time * 2.1) * 0.05;
      boat.position.set(boatAt.x, 0.02 + bob, boatAt.z); boat.rotation.set(0, boatAt.heading, still ? 0 : Math.sin(time * 1.7) * 0.04);
    };

    const applyLift = () => {
      holders.forEach((holder, id) => { const amount = lift.get(id) ?? 0; holder.position.y = amount * LIFT; holder.scale.setScalar(spread * (1 + amount * GROW)); });
      const chosen = layout.islands.find(spot => spot.id === selected);
      ring.visible = !!chosen; ring.scale.set(spread * (1 + GROW), 1, spread * (1 + GROW) * coastAspect(chosen?.model)); if (chosen) ring.position.set(chosen.x, 0.04, chosen.z);
    };

    // Framing (design review learn-harbor-01 C2): the camera fits what is on the sea, the islands and the dock, with a
    // small margin, centred on any stage shape, so there is no empty band. A wide stage first re-lays the sea to its shape
    // and sizes the islands to the approved share (capped by their neighbours); a stacked phone sea keeps its own layout.
    let width = 640, height = 400;
    /** The whole-sea framing, the island the camera is flying to or at (null: the sea), and how far it has flown (0–1). */
    let overview = { u: 0, v: 0, half: 9 }, focused: string | null = null, zoomed = 0;
    const anchors = () => {
      camera.updateMatrixWorld();
      const box = new THREE.Box3(), corner = new THREE.Vector3();
      cb.onAnchors(layout.islands.map(spot => {
        const holder = holders.get(spot.id)!;
        // Under the island: the lowest projected point of its real bounds (a footprint estimate until the model is in).
        box.setFromObject(holder);
        if (box.isEmpty()) footprintBox(spot.x, spot.z, ISLAND * spread, box);
        let bottom = -Infinity, left = Infinity, right = -Infinity;
        for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
          corner.set(x, y, z).project(camera); bottom = Math.max(bottom, (1 - corner.y) * 50); left = Math.min(left, (corner.x + 1) * 50); right = Math.max(right, (corner.x + 1) * 50);
        }
        return { id: spot.id, x: +((left + right) / 2).toFixed(2), y: +Math.min(96, bottom).toFixed(2), w: +Math.max(0, right - left).toFixed(2) };
      }));
    };
    /** Move everything that stands on the sea to a re-laid sea (new depth, new island scale). */
    const relayout = (depth: number, scale: number) => {
      layout = stretched(base, depth); spread = scale; ++motion;
      for (const spot of layout.islands) {
        const holder = holders.get(spot.id)!; holder.position.set(spot.x, holder.position.y, spot.z);
        const edge = shallows.get(spot.id)!; edge.position.set(spot.x, 0.03, spot.z); edge.scale.set(scale, scale, scale * coastAspect(spot.model));
      }
      dock.position.set(layout.dock.x, 0, layout.dock.z); dock.scale.setScalar(scale);
      dockHalo.position.set(layout.dock.x, 0.03, layout.dock.z); dockHalo.scale.setScalar(scale * DOCK / ISLAND);
      boat.scale.setScalar(scale);
      Object.assign(key.shadow.camera, { top: Math.max(12, layout.depth * 0.6 + 1), bottom: -Math.max(12, layout.depth * 0.6 + 1) });
      key.shadow.camera.updateProjectionMatrix();
      scatterWaves(); drawWaves(time); setShores(); scatterFish();
      setTrack(); drawRoute(); boatAt = mooring(); applyLift(); placeBoat(time);
    };
    const frame = (w: number, h: number) => {
      width = Math.max(1, w); height = Math.max(1, h);
      const aspect = width / height;
      if (!init.tall) {
        const fit = harborFit(base, aspect, projection);
        if (Math.abs(fit.depth - layout.depth) > 1e-3 || Math.abs(fit.scale - spread) > 1e-4) relayout(fit.depth, fit.scale);
      }
      // The real bounds once the models are in (a tall lighthouse is never cut), their footprints until then.
      const view = emptyView(), box = new THREE.Box3();
      const add = (object: THREE.Object3D, x: number, z: number, foot: number) => {
        box.setFromObject(object); if (box.isEmpty()) footprintBox(x, z, foot, box); viewOf(box, view, projection);
      };
      for (const spot of layout.islands) add(holders.get(spot.id)!, spot.x, spot.z, ISLAND * spread);
      add(dock, layout.dock.x, layout.dock.z, DOCK * spread);
      // A stacked zig-zag keeps room at the sides for each column's centred name (about 1.4 islands wide).
      const fit = padded(view, init.tall ? 2.4 : 0), half = halfFor(fit, aspect);
      overview = { u: (fit.minU + fit.maxU) / 2, v: (fit.minV + fit.maxV) / 2, half };
      camera.position.set(0, projection.sin * 60, projection.cos * 60); camera.lookAt(0, 0, 0);
      applyView();
    };
    /** The close view of one island: its own bounds (with its close-up life) and a ring of sea round it. */
    const closeView = (id: string) => {
      const holder = holders.get(id); const spot = layout.islands.find(each => each.id === id);
      if (!holder || !spot) return overview;
      // The island model only (its close-up life layer can reach out over the sea).
      const view = emptyView(), box = new THREE.Box3();
      holder.children.forEach(child => { if (!child.name.startsWith('island-detail')) box.expandByObject(child); });
      if (box.isEmpty()) footprintBox(spot.x, spot.z, ISLAND * spread, box);
      viewOf(box, view, projection);
      const du = view.maxU - view.minU, dv = view.maxV - view.minV;
      const fit = { minU: view.minU - du * CLOSE_MARGIN, maxU: view.maxU + du * CLOSE_MARGIN, minV: view.minV - dv * CLOSE_MARGIN * 1.2, maxV: view.maxV + dv * CLOSE_MARGIN };
      // Close means close: the island with a little sea round it, and never more than CLOSE_SHARE of the whole sea.
      const half = Math.min(halfFor(fit, width / height), overview.half * CLOSE_SHARE);
      return { u: (fit.minU + fit.maxU) / 2, v: (fit.minV + fit.maxV) / 2, half };
    };
    /** Place the camera between the overview (0) and the focused island's close view (1). */
    const applyView = () => {
      const aspect = width / height, target = focused ? closeView(focused) : overview, k = zoomed;
      const u = overview.u + (target.u - overview.u) * k, v = overview.v + (target.v - overview.v) * k;
      const half = overview.half * (target.half / overview.half) ** k;
      Object.assign(camera, { left: u - half * aspect, right: u + half * aspect, top: v + half, bottom: v - half });
      camera.updateProjectionMatrix();
      // Readable state for tests and QA: how far the camera has flown and how much of the sea it shows.
      if (canvas) { canvas.dataset.zoom = k.toFixed(2); canvas.dataset.view = (half / overview.half).toFixed(2); }
      lives.forEach((each, id) => { each.detail.visible = !!focused && id === focused && k > 0.35; });
      anchors(); loop?.wake();
    };

    // Life between busy frames: the sea, the wave marks, the marching route and the moored boat's bob (none when still).
    // Still mode shows one calm moment of the living sea (foam, glints and one leaping fish caught mid-air).
    let time = still ? 2.3 : 0;
    water?.tick(time);
    const life = (delta: number) => {
      if (paused || disposed || still) return;
      const dt = Math.min(0.1, delta); time += dt;
      living?.tick(dt); drawWaves(time); water?.tick(time); drawFish(time);
      if (focused) lives.get(focused)?.tick(time);
      march = (march + dt * 0.5) % DASH; drawRoute();
      placeBoat(time);
    };
    focus = (id: string | null) => {
      if (disposed) return;
      if (id && !layout.islands.some(spot => spot.id === id)) return;
      const goingIn = !!id;
      if (goingIn) { focused = id; select(id!); }
      glCanvas.dataset.focus = id ?? '';
      const from = zoomed, to = goingIn ? 1 : 0, token = ++zoomMotion;
      const done = () => { if (!goingIn) focused = null; applyView(); if (focused) lives.get(focused)?.tick(time); };
      if (still || paused || !loop) { zoomed = to; done(); return; }
      // Timed by the clock, not by frames: on a slow device the flight still lands in about a second (fewer frames).
      let start = -1;
      loop.animate((_delta, now) => {
        if (disposed || token !== zoomMotion) return false;
        if (start < 0) start = now;
        const share = Math.min(1, (now - start) / HARBOR_ZOOM_MS);
        zoomed = from + (to - from) * easeInOut(share); applyView();
        if (share >= 1) { zoomed = to; done(); return false; }
        return true;
      });
    };
    let zoomMotion = 0;
    const wantLife = () => !paused && !still && ready;
    let motion = 0;
    /** Ease the chosen island up (others down) and the boat to its mooring on the new route. */
    const settle = () => {
      const token = ++motion, target = mooring();
      const snap = () => { lift.forEach((_, id) => lift.set(id, id === selected ? 1 : 0)); boatAt = target; applyLift(); placeBoat(time); loop?.wake(); };
      if (still || paused || !loop) { snap(); return; }
      const from = { ...boatAt };
      let elapsed = 0;
      loop.animate(delta => {
        if (disposed || token !== motion) return false;
        elapsed += Math.min(0.1, delta) * 1000;
        const share = Math.min(1, elapsed / 420), eased = 1 - (1 - share) ** 3;
        lift.forEach((value, id) => lift.set(id, value + ((id === selected ? 1 : 0) - value) * Math.min(1, eased + 0.08)));
        const turn = Math.atan2(Math.sin(target.heading - from.heading), Math.cos(target.heading - from.heading));
        boatAt = { x: from.x + (target.x - from.x) * eased, z: from.z + (target.z - from.z) * eased, heading: from.heading + turn * eased };
        applyLift(); placeBoat(time);
        if (share >= 1) { snap(); return false; }
        return true;
      });
    };

    select = (id: string) => {
      if (disposed || !layout.islands.some(spot => spot.id === id)) return;
      if (id !== selected) { selected = id; glCanvas.dataset.selected = id; setTrack(); drawRoute(); settle(); }
    };
    sail = (id: string) => {
      if (disposed) return Promise.resolve();
      select(id);
      const land = () => { ++motion; lift.forEach((_, key) => lift.set(key, key === selected ? 1 : 0)); boatAt = landing(); applyLift(); placeBoat(time); loop?.wake(); };
      if (still || paused || !loop || !ready || !track.length) { land(); return Promise.resolve(); }
      return new Promise<void>(resolve => {
        const token = ++motion, start = moorAt(), end = Math.max(start, trackLength - arrivalGap());
        let elapsed = 0, done = false;
        const finish = () => { if (done) return; done = true; clearTimeout(guard); pendingSails.delete(finish); if (!disposed && token === motion) land(); resolve(); };
        // A hidden tab or an offscreen stage stops frames: the voyage still ends on time, so the lesson always opens.
        const guard = setTimeout(finish, HARBOR_SAIL_MS + 400);
        pendingSails.add(finish);
        loop!.animate(delta => {
          if (done || disposed || token !== motion) { finish(); return false; }
          elapsed += Math.min(0.1, delta) * 1000;
          const share = Math.min(1, elapsed / HARBOR_SAIL_MS), eased = share < 0.5 ? 2 * share * share : 1 - (-2 * share + 2) ** 2 / 2;
          boatAt = along(start + (end - start) * eased); placeBoat(time);
          if (share >= 1) { finish(); return false; }
          return true;
        });
      });
    };
    setPaused = (value: boolean) => {
      paused = value;
      if (value) { pendingSails.forEach(finish => finish()); }
      loop?.idle(wantLife() ? life : null); placeBoat(time); loop?.wake();
    };

    setTrack(); drawRoute(); lift.set(selected, 1); boatAt = mooring(); applyLift(); placeBoat(0);
    glCanvas.dataset.selected = selected;
    frame(host.clientWidth || 640, host.clientHeight || 400);
    gl.setSize(width, height, false);
    host.appendChild(glCanvas);

    // Models: the existing journey islands (dock, beacon, garden, train, boat) and the authored course islands.
    const used = [...new Set(layout.islands.map(spot => spot.model))];
    const lowAtStart = tier === 'low';
    const journeyNames = [...new Set<ModelName>(['dock', ...(lowAtStart ? [] : ['beacon' as const]), 'boat',
      ...used.flatMap(model => JOURNEY[model] ? [JOURNEY[model]!] : [])])];
    const desertNames = used.flatMap(model => DESERT[model] ?? []);
    journeyNames.forEach(name => cb.onAsset?.(modelUrl(name)));
    desertNames.forEach(name => cb.onAsset?.(desertModelUrl(name)));
    const journey = loadModels(gl, journeyNames); requests.push(journey);
    const desert = desertNames.length ? loadDesertModels(desertNames) : null; if (desert) requests.push(desert);
    timeout = setTimeout(fail, HARBOR_TIMEOUT_MS);

    /** Fit a model to a footprint, stand it on the sea and turn it to the picture's three-quarter view. */
    const prepare = (root: THREE.Object3D, footprint: number, turn = -Math.PI / 4) => {
      const maxAniso = Math.min(4, gl.capabilities.getMaxAnisotropy());
      root.traverse(node => {
        if (!(node instanceof THREE.Mesh)) return;
        node.castShadow = true; node.receiveShadow = true;
        for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
          if (!(material instanceof THREE.MeshStandardMaterial)) continue;
          if (material.map) material.map.anisotropy = maxAniso;
          if (/glow|lamp|lantern|light/i.test(material.name)) { material.emissive.copy(material.color); material.emissiveIntensity = 0.4; }
        }
      });
      root.rotation.set(0, turn, 0); root.position.set(0, 0, 0); root.scale.setScalar(1); root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(root), size = box.getSize(new THREE.Vector3());
      const scale = footprint / Math.max(0.01, size.x, size.z); root.scale.setScalar(scale); root.updateMatrixWorld(true);
      box.setFromObject(root); const centre = box.getCenter(new THREE.Vector3());
      root.position.set(-centre.x, -box.min.y, -centre.z);
      const pivot = new THREE.Group(); pivot.add(root); return pivot;
    };
    /** The top of a prepared model's ground: its broadest mesh (the island's rock base), where things can stand on it. */
    const groundTop = (pivot: THREE.Object3D) => {
      pivot.updateMatrixWorld(true);
      let top = 0, broadest = -1; const box = new THREE.Box3();
      pivot.traverse(node => {
        if (!(node instanceof THREE.Mesh)) return;
        box.setFromObject(node); const area = (box.max.x - box.min.x) * (box.max.z - box.min.z);
        if (area > broadest) { broadest = area; top = box.max.y; }
      });
      return top;
    };

    Promise.all([journey.promise, desert?.promise ?? Promise.resolve(null)]).then(([models, places]) => {
      if (disposed) return;
      clearTimeout(timeout);
      const source = (model: HarborModel): THREE.Object3D => {
        // Mars (A Basecamp direction): built in code from primitives, nothing to download.
        if (model === 'mars') { const mars = buildMarsIsland(); owned.push({ dispose: () => mars.traverse(node => { if (node instanceof THREE.Mesh) { node.geometry.dispose(); (node.material as THREE.Material).dispose(); } }) }); return mars; }
        const name = JOURNEY[model];
        if (name) return (models as Record<string, { scene: THREE.Object3D }>)[name]!.scene;
        const chartName = DESERT[model];
        const place = chartName && places?.[chartName];
        if (!place) throw new Error('harbour-model-missing');
        return place.scene;
      };
      const prepared = new Map<HarborModel, THREE.Object3D>();
      for (const model of used) {
        prepared.set(model, prepare(source(model), ISLAND, init.lobby && model === 'knight' ? HEADLAND_TURN : undefined));
      }
      // Each course gets its own clone (shared buffers; the loaders free them once).
      layout.islands.forEach(spot => {
        const base = prepared.get(spot.model)!, holder = holders.get(spot.id)!;
        const island = base.parent ? base.clone(true) : base; holder.add(island);
        // HSR-style hierarchy (Owner #10624): an island whose every lesson is locked stands faded and cool. QA c93f413
        // item 1 (the island vanished): the fade always assigned an ARRAY of materials, and three.js draws a mesh with a
        // material array only through its geometry groups, which these models do not have, so nothing was drawn. A
        // single material stays single now; the fade is also opaque (greyer and darker, never see-through).
        if (lockedIds.has(spot.id)) island.traverse(node => {
          if (!(node instanceof THREE.Mesh)) return;
          const fade = (material: THREE.Material) => { const faded = material.clone(); owned.push(faded); return fadeLocked(faded); };
          node.material = Array.isArray(node.material) ? node.material.map(fade) : fade(node.material);
          node.userData.lockedFade = true;
        });
        // The Lobby's close-up life of each island (hidden until the camera flies in).
        // The old oasis effects (a glowing pond, loose sheets and gulls) do not belong on the hall.
        if (init.lobby && spot.model !== 'hkico-hall') {
          holder.updateMatrixWorld(true);
          const each = islandLife(spot.model, island, ISLAND);
          holder.add(each.detail); lives.set(spot.id, each);
        }
      });
      // The dock island, as big as a course island; its beacon stands on it at the back (screen up-left), its own rock
      // base sunk into the dock's ground so it reads as one island, never a separate islet.
      const dockIsland = prepare(models.dock.scene, DOCK); dock.add(dockIsland);
      let beacon: THREE.Object3D | undefined;
      if ('beacon' in models && models.beacon) {
        beacon = prepare(models.beacon.scene, BEACON); beacon.name = 'harbor-beacon';
        const sink = groundTop(beacon) * 0.8;
        beacon.position.set(-DOCK * 0.17, groundTop(dockIsland) - sink, -DOCK * 0.17); dock.add(beacon);
      }
      const craft = models.boat.scene; craft.traverse(node => { if (node instanceof THREE.Mesh) { node.castShadow = true; node.receiveShadow = true; } });
      craft.updateMatrixWorld(true);
      // Sized by its length on the water (not its mast), about 0.45 of an island.
      const craftSize = new THREE.Box3().setFromObject(craft).getSize(new THREE.Vector3());
      craft.scale.setScalar(BOAT / Math.max(0.01, craftSize.x, craftSize.z)); boat.add(craft);
      applyLift(); setTrack(); drawRoute(); boatAt = mooring(); placeBoat(time);

      const applyTier = (next: Tier) => {
        tier = next; gl.shadowMap.enabled = tier !== 'low'; key.castShadow = tier !== 'low';
        if (beacon) beacon.visible = tier !== 'low';
        glCanvas.dataset.tier = tier; drawWaves(time); loop?.wake();
      };
      loop = createRenderLoop({ canvas: glCanvas, renderer: gl, draw: () => gl.render(scene, camera), deferProbe: true,
        onReady: () => { ready = true; report('ready'); loop?.idle(wantLife() ? life : null); },
        onLost: fail, resize: frame, onTier: applyTier });
      applyTier(loop.tier);
      // The living sea (the shared world, harbour colour, seen from above): built once the camera is framed.
      living = livingWorld({ centre: new THREE.Vector3(0, 0, 0), radius: Math.hypot(HARBOR_SEA.width, layout.depth) / 2, tier, camera, ...(init.lobby ? {} : { sea: -0.05, seaColor: C.sea }),
        seed: 0x4a7b, overhead: true, islets: false, clouds: false, still,
        keepClear: (x, z) => !clear(x, z, R * 1.3 * spread) });
      scene.add(living.group);
      setShores();
      frame(width, height);
      // A focus asked for while the models loaded flies in now.
      if (focused) { const id = focused; focused = null; zoomed = 0; focus(id); }
      loop.idle(wantLife() ? life : null); loop.probe();
    }).catch(fail);
  } catch {
    fail();
  }

  return {
    select: id => { if (!ended) select(id); },
    sail: id => ended ? Promise.resolve() : sail(id),
    setPaused: value => { if (!ended) setPaused(value); },
    focus: id => { if (!ended) focus(id); },
    dispose,
  };
}
