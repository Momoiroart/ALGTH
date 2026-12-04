// S1 Harbor Lobby, Full mode (Owner-approved Harbor round 2, #7055/#7064; Lobby-motion-1440 and Lobby-390 pictures): the
// learner's course islands as real 3D on one teal sea, seen down a gentle 56° tilt. The dock island (as big as a course
// island, its beacon standing on it) sits bottom-left with the boat moored on the chosen route; the chosen island stands raised on a gold ring and a dashed gold
// route runs to it from the dock. Presentation only: the DOM lobby owns every name button, access and navigation; this
// canvas is aria-hidden and only reports where each island stands (anchors) so the buttons sit under their islands.
// Any failure (missing token, no WebGL, a GLB that does not load, 20 s, a lost context, a Lite device) reports 'fallback'
// and leaves nothing behind, so the page keeps its picture version.
import * as THREE from 'three';
import { antialiasFor, createRenderLoop, pageQuality, type RenderLoop, type Tier } from '@algorithmics/stage3d';
import { livingWorld, type LivingWorld } from '@algorithmics/stage3d/world';
import { loadModels, modelUrl, type ModelName } from '../../auth/journey/models';
import { desertModelUrl, loadDesertModels } from '../chart/desertModels';
import { HARBOR_ISLAND_RADIUS as R, HARBOR_SEA, harborLayout, routePoints, type HarborCourse, type HarborLayout, type HarborModel } from './harborLayout';

/** x, y: under the island; w: the island's projected width; all in % of the host (the DOM tap box is sized from w). */
export type HarborAnchor = { id: string; x: number; y: number; w: number };
export type HarborSceneState = 'loading' | 'ready' | 'fallback';
export type HarborScene = { select(id: string): void; sail(id: string): Promise<void>; setPaused(paused: boolean): void; dispose(): void };

/** How long the boat sails to the island (matches SAIL_MS / --duration-voyage in the lobby). */
export const HARBOR_SAIL_MS = 800;
/** The last safety net: a scene that has not loaded by then gives way to the picture version. */
export const HARBOR_TIMEOUT_MS = 20_000;
/** The camera's tilt down from the horizon (the approved picture's gentle 2.5D view). */
const PITCH = THREE.MathUtils.degToRad(56);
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
const COS = Math.cos(PITCH), SIN = Math.sin(PITCH);

type View = { minU: number; maxU: number; minV: number; maxV: number };
const emptyView = (): View => ({ minU: Infinity, maxU: -Infinity, minV: Infinity, maxV: -Infinity });
/** Grow a view by a world box as the tilted camera sees it: u to the right (world x), v up the screen. */
function viewOf(box: THREE.Box3, view: View) {
  for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
    const v = y * COS - z * SIN;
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
function estimate(layout: HarborLayout, scale: number) {
  const view = emptyView(), box = new THREE.Box3();
  for (const spot of layout.islands) viewOf(footprintBox(spot.x, spot.z, ISLAND * scale, box), view);
  return padded(viewOf(footprintBox(layout.dock.x, layout.dock.z, DOCK * scale, box), view), 0);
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
function scaleFor(layout: HarborLayout, aspect: number) {
  const share = (scale: number) => ISLAND * scale / (2 * halfFor(estimate(layout, scale), aspect) * aspect);
  return Math.min(neighbourCap(layout), bisect(0.6, 2.4, scale => share(scale) < FILL));
}
/** The sea depth whose islands fill the stage's shape (as tall as they are wide on screen), within DEPTH_RANGE. */
function depthFor(base: HarborLayout, aspect: number, scale: number) {
  const tallEnough = (depth: number) => { const view = estimate(stretched(base, depth), scale); return (view.maxV - view.minV) * aspect >= view.maxU - view.minU; };
  const [lo, hi] = [base.depth * DEPTH_RANGE[0], base.depth * DEPTH_RANGE[1]];
  if (tallEnough(lo)) return lo;
  if (!tallEnough(hi)) return hi;
  return bisect(lo, hi, depth => !tallEnough(depth));
}
/** Wide stage: the sea depth and island scale that fill it (a few rounds, as each depends on the other). */
function harborFit(base: HarborLayout, aspect: number) {
  let depth = base.depth, scale = 1;
  for (let round = 0; round < 4; round++) { scale = scaleFor(stretched(base, depth), aspect); depth = depthFor(base, aspect, scale); }
  return { depth, scale: scaleFor(stretched(base, depth), aspect) };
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

/** The model that stands for each course island, and which loader owns it. */
const JOURNEY: Partial<Record<HarborModel, ModelName>> = { garden: 'garden', train: 'train' };
// HARBOR-10328 CK-01: the Lobby sea's Coding Knight island is the new lantern headland (A1 v2); the chart keeps knight.glb.
const DESERT = { knight: 'headland', oasis: 'oasis' } as const;

export function mountHarbor(host: HTMLElement, init: { courses: HarborCourse[]; selected: string; still: boolean; tall?: boolean },
  cb: { onState(state: HarborSceneState): void; onAnchors(points: HarborAnchor[]): void; onAsset?(url: string): void }): HarborScene {
  const base = harborLayout(init.courses, { tall: init.tall });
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
  let requests: { dispose(): void }[] = [], light: THREE.DirectionalLight | undefined;
  let timeout: ReturnType<typeof setTimeout> | undefined;

  function dispose() {
    if (disposed) return; disposed = true;
    clearTimeout(timeout);
    pendingSails.forEach(finish => finish()); pendingSails.clear();
    living?.dispose(); living = undefined;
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

  try {
    // A device this page already measured as too slow for 3D keeps the picture version and fetches nothing.
    if (pageQuality.tier === 'lite') throw new Error('harbour-lite');
    const C = Object.fromEntries(Object.entries(TOKENS).map(([name, token]) => [name, ink(host, token)])) as Record<keyof typeof TOKENS, string>;
    canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true');
    canvas.className = 'harbor-canvas'; canvas.dataset.harbor = layout.islands.map(spot => spot.model).join(' ');
    Object.assign(canvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block' });
    const glCanvas = canvas;
    const gl = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: antialiasFor(), alpha: false, powerPreference: 'low-power' });
    renderer = gl;
    gl.outputColorSpace = THREE.SRGBColorSpace; gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1;
    gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.setClearColor(C.deep);
    let tier: Tier = pageQuality.tier ?? 'medium';

    const scene = new THREE.Scene(); scene.background = new THREE.Color(C.deep);
    const camera = new THREE.OrthographicCamera(-14, 14, 9, -9, 0.1, 220);
    // Warm key from the upper left (the picture's islands shade to the lower right), a cool fill and the sea's bounce.
    const key = new THREE.DirectionalLight(C.key, 2.6); light = key;
    key.position.set(-9, 18, 7); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.03;
    Object.assign(key.shadow.camera, { left: -16, right: 16, top: 12, bottom: -12, near: 0.5, far: 60 });
    const fill = new THREE.DirectionalLight(C.fill, 0.45); fill.position.set(10, 6, -8);
    scene.add(key, key.target, fill, new THREE.HemisphereLight(C.sky, C.bounce, 0.7));

    // The islands' shadows fall on the sea (the sea disc itself comes from the living world).
    const catcher = new THREE.Mesh(own(new THREE.PlaneGeometry(HARBOR_SEA.width + 12, HARBOR_SEA.depth + 12).rotateX(-Math.PI / 2)),
      own(new THREE.ShadowMaterial({ opacity: 0.22 })));
    catcher.receiveShadow = true; catcher.name = 'harbor-shadows'; scene.add(catcher);

    // A faint shallow-water edge hugging each island's shore (the approved sea has no disc round it) and the chosen
    // island's gold ring just outside its shore. Both sized in island footprints and scaled with the islands.
    const haloGeo = own(new THREE.RingGeometry(ISLAND * SHALLOWS[0], ISLAND * SHALLOWS[1], 48).rotateX(-Math.PI / 2));
    const haloMat = own(new THREE.MeshBasicMaterial({ color: C.lane, transparent: true, opacity: 0.08, depthWrite: false, toneMapped: false }));
    const ringGeo = own(new THREE.RingGeometry(ISLAND * CHOSEN_RING[0], ISLAND * CHOSEN_RING[1], 48).rotateX(-Math.PI / 2));
    const ringMat = own(new THREE.MeshBasicMaterial({ color: C.lamp, transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false }));
    const ring = new THREE.Mesh(ringGeo, ringMat); ring.name = 'harbor-chosen-ring'; ring.position.y = 0.04; ring.renderOrder = 2; scene.add(ring);

    // The sea's wave marks (the picture's small arcs), one instanced draw drifting gently.
    const waveGeo = own(new THREE.TorusGeometry(0.3, 0.028, 3, 10, Math.PI * 0.55).rotateX(-Math.PI / 2));
    const waveMat = own(new THREE.MeshBasicMaterial({ color: C.lane, transparent: true, opacity: 0.2, depthWrite: false, toneMapped: false }));
    const clear = (x: number, z: number, room: number) => [...layout.islands, layout.dock].every(spot => Math.hypot(spot.x - x, spot.z - z) > room);
    const WAVES = 56, waveSpots: { x: number; z: number; phase: number }[] = [];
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

    // The dashed gold route from the dock to the chosen island: instanced flat dashes laid by arc length.
    const DASH = 0.62, MAX_DASHES = 96;
    const dashGeo = own(new THREE.PlaneGeometry(0.36, 0.11).rotateX(-Math.PI / 2));
    const dashMat = own(new THREE.MeshBasicMaterial({ color: C.lamp, toneMapped: false }));
    const dashes = own(new THREE.InstancedMesh(dashGeo, dashMat, MAX_DASHES)); dashes.name = 'harbor-route'; dashes.renderOrder = 3; dashes.count = 0; scene.add(dashes);
    let track: { x: number; z: number; at: number }[] = [], trackLength = 0, march = 0;
    const setTrack = () => {
      const points = routePoints(layout, selected, 96); let at = 0;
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
          if (Math.hypot(point.x - layout.dock.x, point.z - layout.dock.z) < DOCK * spread / 2 || Math.hypot(point.x - end.x, point.z - end.z) < R * 1.1 * spread) continue;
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
      shallows.set(spot.id, halo);
    }
    const dock = new THREE.Group(); dock.name = 'harbor-dock'; dock.position.set(layout.dock.x, 0, layout.dock.z); scene.add(dock);
    const dockHalo = new THREE.Mesh(haloGeo, haloMat); dockHalo.name = 'harbor-shallows'; dockHalo.position.set(layout.dock.x, 0.03, layout.dock.z);
    dockHalo.scale.setScalar(DOCK / ISLAND); scene.add(dockHalo);
    const boat = new THREE.Group(); boat.name = 'harbor-boat'; scene.add(boat);
    let boatAt = { x: layout.boat.x, z: layout.boat.z, heading: 0 };
    /** How far along the route the boat moors: the picture's share of the voyage, but always in open water, clear of
     * the dock's shore and short of the island's (a near island on the phone sea has a short route). */
    const moorAt = () => Math.min(Math.max(trackLength * MOORED_T, (DOCK / 2 + BOAT * 0.45) * spread), Math.max(0, trackLength - R * 1.25 * spread));
    const mooring = () => {
      if (!track.length) return { x: layout.boat.x, z: layout.boat.z, heading: 0 };
      return along(moorAt());
    };
    /** Where a voyage ends: on the route, just off the island's shore. */
    const landing = () => along(Math.max(0, trackLength - R * 1.25 * spread));
    const placeBoat = (time: number) => {
      const bob = still || paused ? 0 : Math.sin(time * 2.1) * 0.05;
      boat.position.set(boatAt.x, 0.02 + bob, boatAt.z); boat.rotation.set(0, boatAt.heading, still ? 0 : Math.sin(time * 1.7) * 0.04);
    };

    const applyLift = () => {
      holders.forEach((holder, id) => { const amount = lift.get(id) ?? 0; holder.position.y = amount * LIFT; holder.scale.setScalar(spread * (1 + amount * GROW)); });
      const chosen = layout.islands.find(spot => spot.id === selected);
      ring.visible = !!chosen; ring.scale.setScalar(spread * (1 + GROW)); if (chosen) ring.position.set(chosen.x, 0.04, chosen.z);
    };

    // Framing (design review learn-harbor-01 C2): the camera fits what is on the sea, the islands and the dock, with a
    // small margin, centred on any stage shape, so there is no empty band. A wide stage first re-lays the sea to its shape
    // and sizes the islands to the approved share (capped by their neighbours); a stacked phone sea keeps its own layout.
    let width = 640, height = 400;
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
        const edge = shallows.get(spot.id)!; edge.position.set(spot.x, 0.03, spot.z); edge.scale.setScalar(scale);
      }
      dock.position.set(layout.dock.x, 0, layout.dock.z); dock.scale.setScalar(scale);
      dockHalo.position.set(layout.dock.x, 0.03, layout.dock.z); dockHalo.scale.setScalar(scale * DOCK / ISLAND);
      boat.scale.setScalar(scale);
      Object.assign(key.shadow.camera, { top: Math.max(12, layout.depth * 0.6 + 1), bottom: -Math.max(12, layout.depth * 0.6 + 1) });
      key.shadow.camera.updateProjectionMatrix();
      scatterWaves(); drawWaves(time);
      setTrack(); drawRoute(); boatAt = mooring(); applyLift(); placeBoat(time);
    };
    const frame = (w: number, h: number) => {
      width = Math.max(1, w); height = Math.max(1, h);
      const aspect = width / height;
      if (!init.tall) {
        const fit = harborFit(base, aspect);
        if (Math.abs(fit.depth - layout.depth) > 1e-3 || Math.abs(fit.scale - spread) > 1e-4) relayout(fit.depth, fit.scale);
      }
      // The real bounds once the models are in (a tall lighthouse is never cut), their footprints until then.
      const view = emptyView(), box = new THREE.Box3();
      const add = (object: THREE.Object3D, x: number, z: number, foot: number) => {
        box.setFromObject(object); if (box.isEmpty()) footprintBox(x, z, foot, box); viewOf(box, view);
      };
      for (const spot of layout.islands) add(holders.get(spot.id)!, spot.x, spot.z, ISLAND * spread);
      add(dock, layout.dock.x, layout.dock.z, DOCK * spread);
      // A stacked zig-zag keeps room at the sides for each column's centred name (about 1.4 islands wide).
      const fit = padded(view, init.tall ? 2.4 : 0), half = halfFor(fit, aspect);
      const u = (fit.minU + fit.maxU) / 2, v = (fit.minV + fit.maxV) / 2;
      Object.assign(camera, { left: u - half * aspect, right: u + half * aspect, top: v + half, bottom: v - half });
      camera.position.set(0, SIN * 60, COS * 60); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
      anchors(); loop?.wake();
    };

    // Life between busy frames: the sea, the wave marks, the marching route and the moored boat's bob (none when still).
    let time = 0;
    const life = (delta: number) => {
      if (paused || disposed || still) return;
      const dt = Math.min(0.1, delta); time += dt;
      living?.tick(dt); drawWaves(time);
      march = (march + dt * 0.5) % DASH; drawRoute();
      placeBoat(time);
    };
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
        const token = ++motion, start = moorAt(), end = Math.max(start, trackLength - R * 1.25 * spread);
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

    // Models: the existing journey islands (dock, beacon, garden, train, boat) and the chart's knight and oasis islands.
    const used = [...new Set(layout.islands.map(spot => spot.model))];
    const lowAtStart = tier === 'low';
    const journeyNames = [...new Set<ModelName>(['dock', ...(lowAtStart ? [] : ['beacon' as const]), 'boat',
      ...used.flatMap(model => JOURNEY[model] ? [JOURNEY[model]!] : [])])];
    const desertNames = used.flatMap(model => model === 'knight' || model === 'oasis' ? [DESERT[model]] : []);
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
        const name = JOURNEY[model];
        if (name) return (models as Record<string, { scene: THREE.Object3D }>)[name]!.scene;
        const place = (places as Record<string, { scene: THREE.Object3D }> | null)?.[DESERT[model as 'knight' | 'oasis']];
        if (!place) throw new Error('harbour-model-missing');
        return place.scene;
      };
      const prepared = new Map<HarborModel, THREE.Object3D>();
      for (const model of used) prepared.set(model, prepare(source(model), ISLAND));
      // Each course gets its own clone (shared buffers; the loaders free them once).
      layout.islands.forEach(spot => { const base = prepared.get(spot.model)!; holders.get(spot.id)!.add(base.parent ? base.clone(true) : base); });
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
      applyLift(); placeBoat(time);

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
      living = livingWorld({ centre: new THREE.Vector3(0, 0, 0), radius: Math.hypot(HARBOR_SEA.width, layout.depth) / 2, tier, camera, sea: -0.05,
        seaColor: C.sea, seed: 0x4a7b, overhead: true, islets: false, clouds: false, still,
        keepClear: (x, z) => !clear(x, z, R * 1.3 * spread) });
      scene.add(living.group);
      frame(width, height);
      loop.idle(wantLife() ? life : null); loop.probe();
    }).catch(fail);
  } catch {
    fail();
  }

  return {
    select: id => { if (!ended) select(id); },
    sail: id => ended ? Promise.resolve() : sail(id),
    setPaused: value => { if (!ended) setPaused(value); },
    dispose,
  };
}
