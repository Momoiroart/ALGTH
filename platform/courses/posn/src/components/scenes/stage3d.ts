// IslandStage3D (v3 plan §2.1, §2.3, §1.7): the 3D stage every lesson island builds on. A perspective camera at a low eye
// height looking a little down, soft blob contact shadows under the characters (D10), a toon material ramp and a camera
// that eases to a focus point (F3). The quality tiers and the draw-on-demand loop are the shared ones (@algorithmics/
// stage3d, the student-side motion plan §4.1), so the islands, the login journey and the lobby keep one set of rules and
// one measured ceiling per page. Each island brings its own sky, haze, light and scenery (gardenWorld.ts) and its react
// mapping. Plain three.js, loaded lazily on the full-mode path only; Lite and reduced motion never get here.
import * as THREE from 'three';
import { antialiasFor, createRenderLoop, type Tier } from '@algorithmics/stage3d';
import { celShade, lookRenderer, pageLook, softRamp, stylizeScene, type Look } from './stylized.ts';

export type { Tier } from '@algorithmics/stage3d';
/** The focus move (plan §2.2: 600 ms, eased). */
export const FOCUS_MS = 600;

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export interface Stage {
  scene: THREE.Scene; camera: THREE.PerspectiveCamera; renderer: THREE.WebGLRenderer;
  /** The island's own group: an island puts its props here. */
  root: THREE.Group;
  tier: Tier;
  /** The look (stylized.ts): 'cel' in the look lab, else 'classic'. */
  look: Look;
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
  /** Called after every drawn frame (every resize and camera move), so DOM overlays can follow. */
  onFrame(listener: () => void): void;
  /** Starts the deferred device probe once the island's models are in (deferProbe). */
  probe(): void;
  /** Called when the tier drops after the island was built (Low drops the extras it left out at build time). */
  onTier(listener: (tier: Tier) => void): void;
  render(): void;
  dispose(): void;
}

export function createStage(canvas: HTMLCanvasElement, options: { onReady?: () => void; onLost?: () => void; deferProbe?: boolean } = {}): Stage {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: antialiasFor(), alpha: false, powerPreference: 'low-power' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // The look lab (stylized.ts): ?look=cel gives AgX colour, a soft two-tone ramp and a rim of light; otherwise today's look.
  const style = pageLook(); lookRenderer(renderer, style); let stylized = false;

  // The scene; each island brings its own sky, haze, light and scenery (gardenWorld.ts for the Moon Garden).
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 240);
  let ramp: THREE.DataTexture;
  if (style === 'cel') ramp = softRamp();
  else { ramp = new THREE.DataTexture(new Uint8Array([95, 175, 255]), 3, 1, THREE.RedFormat); ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true; }
  const materials: THREE.Material[] = [];
  const toon = (color: number) => { const made = new THREE.MeshToonMaterial({ color, gradientMap: ramp }); if (style === 'cel') celShade(made); materials.push(made); return made; };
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
  const blobGeo = new THREE.PlaneGeometry(1, 1);
  const shadows: { mesh: THREE.Mesh; target: THREE.Object3D }[] = [];

  // The camera rig: a point to look at, reached over FOCUS_MS from wherever the camera is.
  // About 25° down (plan §2.1: 30-35° at the plot itself, since the camera looks a little past it): the horizon stays in view.
  const offset = new THREE.Vector3(0, 2.9, 6.3);
  const look = new THREE.Vector3(0, 0, -2); const lookFrom = look.clone(); const lookTo = look.clone();
  let dist = 1, distFrom = 1, distTo = 1; let moveId = 0;
  const placeCamera = () => { camera.position.copy(look).addScaledVector(offset, dist); camera.lookAt(look.x, look.y + 0.4, look.z); };
  placeCamera();

  const listeners: (() => void)[] = [];
  const tierListeners: ((tier: Tier) => void)[] = [];
  const loop = createRenderLoop({
    canvas, renderer,
    draw: () => { for (const each of shadows) each.mesh.position.set(each.target.position.x, 0.03, each.target.position.z); renderer.render(scene, camera); },
    resize: (width, height) => { camera.aspect = width / height; camera.updateProjectionMatrix(); },
    onReady: options.onReady, onLost: options.onLost, deferProbe: options.deferProbe,
    onTier: tier => { for (const listener of tierListeners) listener(tier); },
    onFrame: () => { for (const listener of listeners) listener(); },
  });

  return {
    scene, camera, renderer, root, look: style, get tier() { return loop.tier; }, toon,
    shadow(target, radius) {
      const mesh = new THREE.Mesh(blobGeo, blobMat); mesh.rotation.x = -Math.PI / 2; mesh.scale.setScalar(radius * 2); scene.add(mesh);
      shadows.push({ mesh, target });
    },
    focus(point, now = false, distance = 1, ms = FOCUS_MS) {
      lookTo.copy(point); distTo = distance; const id = ++moveId;
      if (now) { look.copy(point); lookFrom.copy(point); dist = distFrom = distance; placeCamera(); loop.wake(); return; }
      lookFrom.copy(look); distFrom = dist; const start = performance.now();
      // The move is one tick; a newer focus ends the older one (only the newest move writes the camera).
      loop.animate((_, at) => {
        if (id !== moveId) return false;
        const t = Math.min(1, (at - start) / ms); const e = ease(t);
        look.lerpVectors(lookFrom, lookTo, e); dist = distFrom + (distTo - distFrom) * e; placeCamera();
        return t < 1;
      });
    },
    animate: loop.animate,
    idle: loop.idle,
    project(point) {
      const p = point.clone().project(camera);
      if (p.z > 1) return null;
      return { x: Math.round((p.x + 1) / 2 * (canvas.clientWidth || 1)), y: Math.round((1 - p.y) / 2 * (canvas.clientHeight || 1)) };
    },
    onFrame(listener) { listeners.push(listener); },
    render: loop.wake,
    // The cel look restyles the finished island (its authored world too) just before the device probe measures it.
    probe: () => { if (style === 'cel' && !stylized) { stylized = true; stylizeScene(scene, toon); } loop.probe(); },
    onTier(listener) { tierListeners.push(listener); },
    dispose() {
      for (const each of shadows) scene.remove(each.mesh);
      blobGeo.dispose(); materials.forEach(each => each.dispose()); ramp.dispose(); blob.dispose();
      loop.dispose();
    },
  };
}
