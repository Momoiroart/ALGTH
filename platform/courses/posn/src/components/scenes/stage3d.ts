// IslandStage3D (v3 plan §2.1, §2.3, §1.7): the shared 3D stage every lesson island builds on. A perspective camera at a
// low eye height with a ~32° pitch, exponential fog that fades distance (playbook D3), warm key and cool fill light, the
// island with water round it, far hills and near reeds at real distances so they move at different speeds (D6), soft blob
// contact shadows under the characters (D10), a camera that eases to a focus point (F3), quality tiers from the device and
// a 60-frame probe, and rendering only when something changes. Each island adds its own props and its react mapping.
// Plain three.js (no R3F), loaded lazily on the full-mode path only; Lite and reduced motion never get here.
import * as THREE from 'three';

export type Tier = 'high' | 'medium' | 'low';
/** Device pixel ratio cap per tier (plan §1.7). */
export const DPR: Record<Tier, number> = { high: 1.5, medium: 1.25, low: 1 };
const IDLE_FRAME_MS = 1000 / 24;
/** The focus move (plan §2.2: 600 ms, eased). */
export const FOCUS_MS = 600;

/** The starting tier from what the device says about itself; unknown memory counts as a school PC (Medium). */
export function pickTier(env: { cores?: number; memory?: number; coarse?: boolean }): Tier {
  if (env.coarse) return 'low';
  if ((env.cores ?? 0) >= 8 && (env.memory ?? 0) >= 8) return 'high';
  return 'medium';
}
/** One step down (the probe never steps up during a session). */
export const lower = (tier: Tier): Tier => (tier === 'high' ? 'medium' : 'low');

/** The 95th percentile of frame times, in ms. */
export function p95(frames: readonly number[]): number {
  if (!frames.length) return 0;
  const sorted = [...frames].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))]!;
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export interface Stage {
  scene: THREE.Scene; camera: THREE.PerspectiveCamera; renderer: THREE.WebGLRenderer;
  /** The island's own group: an island puts its props here. */
  root: THREE.Group;
  tier: Tier;
  toon(color: number): THREE.MeshToonMaterial;
  /** A soft round shadow under `target`, following it every frame. */
  shadow(target: THREE.Object3D, radius: number): void;
  /** Eases the camera to look at `point` from the rig's offset times `distance` (1: the play view; less: a close-up), immediately when `now`. */
  focus(point: THREE.Vector3, now?: boolean, distance?: number, ms?: number): void;
  /** Runs `tick` every frame while it returns true (an animation); the stage renders at full rate meanwhile. */
  animate(tick: (dt: number, now: number) => boolean): void;
  /** Breathing between beats: a tick called at most 24 times a second while nothing else moves. */
  idle(tick: ((dt: number) => void) | null): void;
  /** Screen position of a world point, in CSS px from the canvas's top left (null when behind the camera). */
  project(point: THREE.Vector3): { x: number; y: number } | null;
  /** Called after every resize and every camera move, so DOM overlays can follow. */
  onFrame(listener: () => void): void;
  render(): void;
  dispose(): void;
}

export function createStage(canvas: HTMLCanvasElement, options: { onReady?: () => void } = {}): Stage {
  const nav = (typeof navigator === 'undefined' ? {} : navigator) as { hardwareConcurrency?: number; deviceMemory?: number };
  let tier = pickTier({ cores: nav.hardwareConcurrency, memory: nav.deviceMemory, coarse: typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches });
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: tier === 'high', alpha: false, powerPreference: 'low-power' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const applyRatio = () => renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR[tier]));
  applyRatio();

  // The sky, the haze and the light: warm key from the low sun, cool fill from the sky (plan §2.1).
  const SKY = 0xcfe6f2;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SKY);
  scene.fog = new THREE.FogExp2(SKY, 0.055);
  scene.add(new THREE.HemisphereLight(0xdcefff, 0x8a6440, 1.15));
  const key = new THREE.DirectionalLight(0xffe2b8, 1.7); key.position.set(-5, 9, 6); scene.add(key);
  const fill = new THREE.DirectionalLight(0xb9d4ff, 0.55); fill.position.set(6, 4, -4); scene.add(fill);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);
  const ramp = new THREE.DataTexture(new Uint8Array([95, 175, 255]), 3, 1, THREE.RedFormat);
  ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
  const materials: THREE.Material[] = [];
  const toon = (color: number) => { const made = new THREE.MeshToonMaterial({ color, gradientMap: ramp }); materials.push(made); return made; };
  const geometries: THREE.BufferGeometry[] = [];
  const keep = <G extends THREE.BufferGeometry>(made: G) => { geometries.push(made); return made; };

  // The world around the island: water, the island's grassy top with a soil rim, far hills in the haze, near reeds.
  const water = new THREE.Mesh(keep(new THREE.CircleGeometry(80, 48)), toon(0x7fb7c9)); water.rotation.x = -Math.PI / 2; water.position.y = -0.35; scene.add(water);
  const island = new THREE.Mesh(keep(new THREE.CylinderGeometry(9, 10.5, 0.7, 40)), toon(0x9cc77b)); island.position.set(0, -0.35, -9); island.scale.set(1, 1, 1.9); scene.add(island);
  const hills = new THREE.Group();
  for (const [x, z, r, h] of [[-16, -34, 7, 6], [-4, -42, 9, 8], [12, -36, 8, 7], [24, -30, 6, 5]] as const) {
    const hill = new THREE.Mesh(keep(new THREE.ConeGeometry(r, h, 7)), toon(0x8fa9b8)); hill.position.set(x, h / 2 - 0.4, z); hills.add(hill);
  }
  scene.add(hills);
  const reed = keep(new THREE.ConeGeometry(0.06, 1.1, 5)); const reedMat = toon(0x5f8f4e);
  const reeds = new THREE.InstancedMesh(reed, reedMat, 24);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 24; i++) { const side = i % 2 ? 1 : -1; dummy.position.set(side * (3.2 + (i % 5) * 0.35), 0.2, 2.2 - (i % 6) * 0.5); dummy.rotation.set(0.12 * side, 0, 0.08 * side); dummy.updateMatrix(); reeds.setMatrixAt(i, dummy.matrix); }
  scene.add(reeds);
  const root = new THREE.Group(); scene.add(root);

  // Blob shadows: one soft disc texture, drawn once.
  const blob = (() => {
    const size = 64; const data = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2);
      const a = Math.max(0, 1 - d) ** 1.6 * 150; const i = (y * size + x) * 4; data[i] = 40; data[i + 1] = 30; data[i + 2] = 20; data[i + 3] = a;
    }
    const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat); tex.needsUpdate = true; return tex;
  })();
  const blobMat = new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false }); materials.push(blobMat);
  const blobGeo = keep(new THREE.PlaneGeometry(1, 1));
  const shadows: { mesh: THREE.Mesh; target: THREE.Object3D }[] = [];

  // The camera rig: a point to look at, reached over FOCUS_MS from wherever the camera is.
  // About 25° down (plan §2.1: 30-35° at the plot itself, since the camera looks a little past it): the horizon stays in view.
  const offset = new THREE.Vector3(0, 2.9, 6.3);
  const look = new THREE.Vector3(0, 0, -2); const lookFrom = look.clone(); const lookTo = look.clone();
  let moveAt = -Infinity; let dist = 1, distFrom = 1, distTo = 1, moveMs = FOCUS_MS;
  const placeCamera = (at: THREE.Vector3) => { camera.position.copy(at).addScaledVector(offset, dist); camera.lookAt(at.x, at.y + 0.4, at.z); };
  placeCamera(look);

  const listeners: (() => void)[] = [];
  const ticks: ((dt: number, now: number) => boolean)[] = [];
  let idleTick: ((dt: number) => void) | null = null;
  let frame = 0; let timer: ReturnType<typeof setTimeout> | undefined; let last = 0; let visible = true; let ready = false;
  // A tick or a focus() inside a step must not start a second loop (review: each far puff leaked one); dispose ends all.
  let stepping = false; let disposed = false;
  // The probe (plan §1.7): the first 60 frames, then a step down when p95 stays over 28 ms for 2 s; never back up.
  const probe: number[] = []; let slowSince = 0;
  const watch = (gap: number, now: number) => {
    probe.push(gap); if (probe.length > 60) probe.shift();
    if (probe.length < 60) return;
    if (p95(probe) > 28) { slowSince ||= now; if (now - slowSince > 2000 && tier !== 'low') { tier = lower(tier); applyRatio(); probe.length = 0; slowSince = 0; canvas.dataset.tier = tier; } }
    else slowSince = 0;
  };
  const render = () => {
    const started = performance.now();
    for (const each of shadows) { each.mesh.position.set(each.target.position.x, 0.03, each.target.position.z); }
    renderer.render(scene, camera);
    canvas.dataset.renderMs = (performance.now() - started).toFixed(1);
    canvas.dataset.tris = String(renderer.info.render.triangles); canvas.dataset.calls = String(renderer.info.render.calls);
    for (const listener of listeners) listener();
    if (!ready) { ready = true; options.onReady?.(); }
  };
  const moving = (now: number) => now - moveAt < moveMs;
  const step = (now: number) => {
    frame = 0; timer = undefined;
    if (disposed || !visible || (typeof document !== 'undefined' && document.hidden)) return;
    stepping = true;
    try {
      const gap = last ? now - last : 0; last = now;
      if (moving(now)) { const t = ease((now - moveAt) / moveMs); look.lerpVectors(lookFrom, lookTo, t); dist = distFrom + (distTo - distFrom) * t; placeCamera(look); }
      else if (moveAt > -Infinity) { look.copy(lookTo); dist = distTo; placeCamera(look); }
      for (let i = ticks.length - 1; i >= 0; i--) if (!ticks[i]!(gap / 1000, now)) ticks.splice(i, 1);
      const busy = moving(now) || ticks.length > 0;
      if (!busy && idleTick) idleTick(gap / 1000);
      render();
      if (busy && gap) { watch(gap, now); canvas.dataset.fps = String(Math.round(1000 / gap)); }
      if (busy) frame = requestAnimationFrame(step);
      else if (idleTick) timer = setTimeout(() => step(performance.now()), IDLE_FRAME_MS);
    } finally { stepping = false; }
  };
  const wake = () => {
    // Inside a step the running loop books the next frame itself (a new tick or move makes it busy).
    if (stepping || disposed || !visible || (typeof document !== 'undefined' && document.hidden)) return;
    if (frame) cancelAnimationFrame(frame); if (timer) clearTimeout(timer); frame = 0; timer = undefined; last = 0;
    step(performance.now());
  };
  const observer = new IntersectionObserver(entries => { visible = entries.some(entry => entry.isIntersecting); if (visible) wake(); }, { threshold: 0 });
  observer.observe(canvas);
  const onVisibility = () => { if (!document.hidden) wake(); };
  document.addEventListener('visibilitychange', onVisibility);
  const resize = () => {
    const width = canvas.clientWidth || 1, height = canvas.clientHeight || 1;
    renderer.setSize(width, height, false); camera.aspect = width / height; camera.updateProjectionMatrix(); wake();
  };
  const resizer = new ResizeObserver(resize); resizer.observe(canvas);
  canvas.dataset.tier = tier;

  return {
    scene, camera, renderer, root, get tier() { return tier; }, toon,
    shadow(target, radius) {
      const mesh = new THREE.Mesh(blobGeo, blobMat); mesh.rotation.x = -Math.PI / 2; mesh.scale.setScalar(radius * 2); scene.add(mesh);
      shadows.push({ mesh, target });
    },
    focus(point, now = false, distance = 1, ms = FOCUS_MS) {
      lookTo.copy(point); distTo = distance; moveMs = ms;
      if (now) { look.copy(point); lookFrom.copy(point); dist = distFrom = distance; moveAt = -Infinity; placeCamera(look); wake(); return; }
      lookFrom.copy(look); distFrom = dist; moveAt = performance.now(); wake();
    },
    animate(tick) { ticks.push(tick); wake(); },
    idle(tick) { idleTick = tick; wake(); },
    project(point) {
      const p = point.clone().project(camera);
      if (p.z > 1) return null;
      return { x: Math.round((p.x + 1) / 2 * (canvas.clientWidth || 1)), y: Math.round((1 - p.y) / 2 * (canvas.clientHeight || 1)) };
    },
    onFrame(listener) { listeners.push(listener); },
    render: wake,
    dispose() {
      if (frame) cancelAnimationFrame(frame); if (timer) clearTimeout(timer);
      observer.disconnect(); resizer.disconnect(); document.removeEventListener('visibilitychange', onVisibility);
      for (const each of shadows) scene.remove(each.mesh);
      geometries.forEach(each => each.dispose()); materials.forEach(each => each.dispose()); ramp.dispose(); blob.dispose(); reeds.dispose();
      // Release the WebGL context now (the phone's pinned strip mounts its own garden each time it pins).
      disposed = true; renderer.forceContextLoss(); renderer.dispose();
    },
  };
}
