// IslandStage3D (v3 plan §2.1, §2.3, §1.7): the 3D stage every lesson island builds on. A perspective camera at a low eye
// height looking a little down, soft blob contact shadows under the characters (D10), a toon material ramp and a camera
// that eases to a focus point (F3). The quality tiers and the draw-on-demand loop are the shared ones (@algorithmics/
// stage3d, the student-side motion plan §4.1), so the islands, the login journey and the lobby keep one set of rules and
// one measured ceiling per page. Each island brings its own sky, haze, light and scenery (gardenWorld.ts) and its react
// mapping. Plain three.js, loaded lazily on the full-mode path only; Lite and reduced motion never get here.
import * as THREE from 'three';
import { antialiasFor, createRenderLoop, type Tier } from '@algorithmics/stage3d';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { celMood, celShade, lookRenderer, pageLook, softRamp, stylizeScene, type Look } from '@algorithmics/stage3d/look';
import { freeLook, livingWorld, type LivingWorld, type WorldOptions } from '@algorithmics/stage3d/world';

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
  /** Scales every focus distance from now on (the cel look frames each island: closer on the slimes and the train, wider on the planting). */
  zoom(scale: number): void;
  /** Keeps the width the view shows at `aspect` on narrower canvases (the camera steps back instead of cropping the sides). */
  fit(aspect: number): void;
  /** The living world around the island (far islands, sea, clouds, sun, birds, grass), ticked with every frame. */
  world(options: Omit<WorldOptions, 'tier' | 'camera'>): LivingWorld;
  /** Eases the view up by `pitch` radians (0: the play view), over `ms`: a finale looks up at the sky. */
  tilt(pitch: number, ms?: number): void;
  /** The cel look's mood, 0 gloomy dusk to 1 bright, eased over `ms` (no-op in the classic look). */
  mood(t: number, ms?: number): void;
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
  // The cel look on High: soft shadows (stylizeScene) and lantern bloom through a composer; Medium and Low draw plainly.
  let composer: EffectComposer | null = null; let restyled: { dispose(): void }[] = []; let zoomBy = 1;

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
  // The free look (cel): a drag turns the rig around the point in view and tilts it a little; it springs back on release.
  let widthFit = 1, fitAspect = 0;
  let yaw = 0, pitch = 0, raised = 0; const turned = new THREE.Vector3(); const up = new THREE.Vector3(0, 1, 0);
  const placeCamera = () => {
    turned.copy(offset).applyAxisAngle(up, yaw); camera.position.copy(look).addScaledVector(turned, dist * widthFit);
    camera.lookAt(look.x, look.y + 0.4 + Math.tan(pitch + raised) * turned.length() * dist, look.z);
  };
  placeCamera();

  const worlds: LivingWorld[] = []; let worldAt = 0; let tiltId = 0; let moodNow: number | null = null, moodId = 0;
  const listeners: (() => void)[] = [];
  const tierListeners: ((tier: Tier) => void)[] = [];
  const loop = createRenderLoop({
    canvas, renderer,
    draw: () => { if (worlds.length) { const now = performance.now(); const dt = worldAt ? Math.min(0.1, (now - worldAt) / 1000) : 0; worldAt = now; for (const each of worlds) each.tick(dt); }
      for (const each of shadows) each.mesh.position.set(each.target.position.x, 0.03, each.target.position.z); if (composer) composer.render(); else renderer.render(scene, camera); },
    resize: (width, height) => { camera.aspect = width / height; camera.updateProjectionMatrix(); widthFit = fitAspect ? Math.max(1, fitAspect / camera.aspect) : 1; placeCamera(); composer?.setSize(width, height); },
    onReady: options.onReady, onLost: options.onLost, deferProbe: options.deferProbe,
    onTier: tier => { if (tier !== 'high' && composer) { composer.dispose(); composer = null; renderer.shadowMap.enabled = false; } for (const listener of tierListeners) listener(tier); },
    onFrame: () => { for (const listener of listeners) listener(); },
  });

  const looking = style === 'cel' ? freeLook(canvas, (turn, tilt) => { yaw = turn; pitch = tilt; placeCamera(); loop.wake(); }) : null;

  return {
    scene, camera, renderer, root, look: style, get tier() { return loop.tier; }, toon,
    zoom(scale) { zoomBy = scale; },
    fit(aspect) { fitAspect = aspect; widthFit = Math.max(1, aspect / (camera.aspect || aspect)); placeCamera(); loop.wake(); },
    mood(to, ms = 1400) {
      if (style !== 'cel') return;
      // Before the restyle (the probe) only the value is kept; the restyle applies it.
      if (!stylized || moodNow === null || ms <= 0) { moodId++; moodNow = to; if (stylized) { celMood(scene, renderer, to); loop.wake(); } return; }
      const from = moodNow, start = performance.now(); const id = ++moodId;
      loop.animate((_, now) => { if (id !== moodId) return false; const t = Math.min(1, (now - start) / ms); moodNow = from + (to - from) * ease(t); celMood(scene, renderer, moodNow); return t < 1; });
    },
    tilt(to, ms = 1200) {
      const from = raised, start = performance.now(); const id = ++tiltId;
      loop.animate((_, now) => { if (id !== tiltId) return false; const t = Math.min(1, (now - start) / ms); raised = from + (to - from) * ease(t); placeCamera(); return t < 1; });
    },
    world(options) { const made = livingWorld({ ...options, tier: loop.tier, camera }); scene.add(made.group); worlds.push(made); return made; },
    shadow(target, radius) {
      const mesh = new THREE.Mesh(blobGeo, blobMat); mesh.rotation.x = -Math.PI / 2; mesh.scale.setScalar(radius * 2); scene.add(mesh);
      shadows.push({ mesh, target });
    },
    focus(point, now = false, distance = 1, ms = FOCUS_MS) {
      lookTo.copy(point); distTo = distance * zoomBy; const id = ++moveId;
      if (now) { look.copy(point); lookFrom.copy(point); dist = distFrom = distance * zoomBy; placeCamera(); loop.wake(); return; }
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
    probe: () => {
      if (style === 'cel' && !stylized) {
        stylized = true; const high = loop.tier === 'high';
        restyled = stylizeScene(scene, toon, high);
        if (moodNow !== null) celMood(scene, renderer, moodNow);
        if (high) {
          renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
          const width = canvas.clientWidth || 1, height = canvas.clientHeight || 1;
          composer = new EffectComposer(renderer); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(width, height);
          composer.addPass(new RenderPass(scene, camera));
          // Only what glows (lanterns, lamps, the gate) passes the threshold: a soft halo, not a hazy screen.
          composer.addPass(new UnrealBloomPass(new THREE.Vector2(width, height), 0.42, 0.55, 0.86));
          composer.addPass(new OutputPass());
        }
      }
      loop.probe();
    },
    onTier(listener) { tierListeners.push(listener); },
    dispose() {
      for (const each of shadows) scene.remove(each.mesh);
      blobGeo.dispose(); materials.forEach(each => each.dispose()); ramp.dispose(); blob.dispose(); restyled.forEach(each => each.dispose()); composer?.dispose(); worlds.forEach(each => each.dispose()); looking?.dispose();
      loop.dispose();
    },
  };
}
