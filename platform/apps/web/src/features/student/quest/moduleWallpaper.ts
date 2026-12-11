// Owner #11777 Quest Picker Q4 ก / Q5 ข (#11749 "แบนเนอร์โมดูล = ฉากเคลื่อนไหวเป็นชั้นแบบ Wallpaper Engine เหมือนแบนเนอร์
// คอร์ส Lobby"): one module banner per Coding Knight module on the Lobby wallpaper recipe (courseWallpaper.ts): one fixed
// eye-level poster camera, at least four layers that slide past each other with the pointer, the phone's tilt or a slow
// idle sway, particles and moving light. Kit stands in front with the module's guest beside him (M1 the stone guardian
// and a cave crab, M2 the baby dragon); Talk walks place → problem → result and the guest answers each beat.
//   M1 "the lantern camp to the stone guardians": desert dusk, far mesas, the oasis palms, the crab cave mouth, the camp's
//      lanterns that light one per Talk; warm sand blowing past.
//   M2 "the snowy peaks to the dragon tower": cold blue dusk, snow ridges, the castle arch, the dragon tower with its
//      lit window; snow falling.
// Models: Kit (public/course-wallpaper/ck-kit.glb, Owner #11366 rig with idle / talk / cape) and the guest files that
// ALGTH-Art-Director delivers (quest-*.glb). While one is missing or fails, a built-in stand-in of the same shape and
// colour is drawn, so the banner never waits. Lite and reduced motion use still pictures of this same scene.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { WALLPAPER_FRAME_MS, antialiasFor, createRenderLoop, type RenderLoop, type Tier } from '@algorithmics/stage3d';
import { disposeModels } from '../../auth/journey/models';
import { CARD_VERTEX, CLOUD_FRAGMENT, MOUND_FRAGMENT, RAY_FRAGMENT, ridgeShape } from '../harbor/bannerWallpaper';
import type { BannerState } from '../harbor/bannerScene';
import { BANNER_ANCHOR, BANNER_CANVAS, anchorPart, coverWindow } from './bannerCrop';

export type ModuleWallpaperKey = 'ck-m1' | 'ck-m2';
export type ModuleWallpaper = {
  /** Talk: beat 0 place, 1 problem, 2 result. Each beat lights more of the scene and the guest reacts. */
  talk(beat: number): void;
  setPaused(paused: boolean): void;
  dispose(): void;
};

const modelUrl = (name: string) => `${import.meta.env.BASE_URL}course-wallpaper/${name}.glb`;
export const MODULE_WALLPAPER_MODELS: Record<ModuleWallpaperKey, Record<'kit' | 'guest' | 'guest2', string | undefined>> = {
  'ck-m1': { kit: modelUrl('ck-kit'), guest: modelUrl('quest-guardian'), guest2: modelUrl('quest-crab') },
  'ck-m2': { kit: modelUrl('ck-kit'), guest: modelUrl('quest-baby-dragon'), guest2: undefined },
};
export const MODULE_WALLPAPER_TIMEOUT_MS = 20_000;
export const MODULE_PARALLAX = { x: .32, y: .1, follow: 2.2 } as const;
const IDLE_SWAY = { x: .55, y: .3, period: 16 } as const;

type Palette = {
  zenith: string; band: string; horizon: string; sun: string; sunDir: [number, number, number];
  ridges: [string, string]; ground: string; groundFar: string; cloudTop: string; cloudUnder: string; ray: string;
  mound: [string, string, string]; rim: string; haze: string; key: string; keyPower: number;
  ambientSky: string; ambientGround: string; ambient: number; motes: [string, string]; glow: number;
};
const PALETTES: Record<ModuleWallpaperKey, Palette> = {
  // Desert dusk: indigo zenith, rose band, peach horizon, the low sun at the back right; sand and lantern gold.
  'ck-m1': {
    zenith: '#2b2f66', band: '#9a5f8f', horizon: '#f6b07a', sun: '#ffd9a0', sunDir: [.7, .14, -1],
    ridges: ['#c28d84', '#93617a'], ground: '#d9a66c', groundFar: '#e2b47e', cloudTop: '#ffd2b0', cloudUnder: '#a2638a',
    ray: '#ffd8a0', mound: ['#8a5a4c', '#94604f', '#7d5546'], rim: '#ffb46a', haze: '#e7a58c', key: '#ffd6b0', keyPower: 2.4,
    ambientSky: '#ffc8bc', ambientGround: '#5a3f5a', ambient: 1.25, motes: ['#ffd38a', '#f2b067'], glow: 0xffb050,
  },
  // Snowy peaks at blue dusk: deep navy zenith, lilac band, pale ice horizon; snow, the tower window warm against the cold.
  'ck-m2': {
    zenith: '#1d2a56', band: '#6a6aa8', horizon: '#cfe0f4', sun: '#eaf2ff', sunDir: [-.7, .18, -1],
    ridges: ['#a9b8d8', '#7f8fbe'], ground: '#eef3fb', groundFar: '#dbe6f6', cloudTop: '#f4f7ff', cloudUnder: '#8f94c8',
    ray: '#dfeaff', mound: ['#9fb0d4', '#a8b8da', '#93a4cc'], rim: '#ffffff', haze: '#b9c6e6', key: '#e9f0ff', keyPower: 2.2,
    ambientSky: '#dfe8ff', ambientGround: '#5a628e', ambient: 1.35, motes: ['#ffffff', '#dfe9ff'], glow: 0xffb870,
  },
};
export const MODULE_TALK_STEPS = 3;

const SKY_FRAGMENT = /* glsl */`
uniform vec3 uZenith; uniform vec3 uBand; uniform vec3 uHorizon; uniform vec3 uSun; uniform vec3 uSunDir; uniform float uTime;
varying vec3 vDir;
float hash3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
void main() {
  vec3 d = normalize(vDir);
  float h = clamp(d.y, -0.2, 1.0);
  vec3 colour = mix(uHorizon, uBand, smoothstep(0.02, 0.24, h));
  colour = mix(colour, uZenith, smoothstep(0.22, 0.7, h));
  float toward = max(0.0, dot(d, normalize(uSunDir)));
  colour += uSun * (pow(toward, 8.0) * 0.5 + pow(toward, 90.0) * 0.9);
  // A few slow stars high up (dusk).
  vec3 cell = floor(d * 120.0); float seed = hash3(cell);
  float star = step(0.996, seed) * smoothstep(0.3, 0.55, h);
  colour += vec3(1.0) * star * (0.55 + 0.45 * sin(uTime * (0.5 + seed) + seed * 40.0)) * 0.7;
  gl_FragColor = vec4(colour, 1.0);
  #include <colorspace_fragment>
}`;
const SKY_VERTEX = /* glsl */`
varying vec3 vDir;
void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

function fit(object: THREE.Object3D, size: number, name: string, by: 'max' | 'height' = 'max') {
  object.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(object);
  const centre = bounds.getCenter(new THREE.Vector3());
  const range = bounds.getSize(new THREE.Vector3());
  const scale = size / Math.max(by === 'height' ? range.y : Math.max(range.x, range.y, range.z), 1e-6);
  object.scale.multiplyScalar(scale);
  object.position.sub(new THREE.Vector3(centre.x, bounds.min.y, centre.z).multiplyScalar(scale));
  object.traverse(node => { if (node instanceof THREE.Mesh) node.castShadow = node.receiveShadow = true; });
  const wrapper = new THREE.Group().add(object);
  wrapper.name = name;
  return wrapper;
}
const paint = (colour: string, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color: colour, roughness: .85, ...extra });

/** Stand-in Kit: silver armour, a purple plume and cape, a sword at his side. */
export function standInKit() {
  const kit = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.22, .45, 6, 12), paint('#c9ccd6', { metalness: .5, roughness: .45 })); body.position.y = .55;
  const head = new THREE.Mesh(new THREE.SphereGeometry(.2, 16, 12), paint('#d7dae2', { metalness: .55, roughness: .4 })); head.position.y = 1.08;
  const plume = new THREE.Mesh(new THREE.ConeGeometry(.08, .3, 10), paint('#7a4bd6')); plume.position.set(0, 1.33, -.02);
  const cape = new THREE.Mesh(new THREE.PlaneGeometry(.5, .7), paint('#6b3ec4', { side: THREE.DoubleSide })); cape.position.set(0, .62, -.2);
  const sword = new THREE.Mesh(new THREE.BoxGeometry(.04, .55, .02), paint('#e8ecf4', { metalness: .8, roughness: .25 })); sword.position.set(.3, .5, .05);
  kit.add(body, head, plume, cape, sword);
  return kit;
}
/** Stand-in stone guardian: a mossy stone figure, its eye glow off until Talk. */
export function standInGuardian() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.DodecahedronGeometry(.55, 1), paint('#8c8f84')); body.scale.set(1, 1.25, .9); body.position.y = .66;
  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(.32, 1), paint('#97998e')); head.position.y = 1.45;
  const moss = new THREE.Mesh(new THREE.SphereGeometry(.34, 12, 8, 0, Math.PI * 2, 0, Math.PI / 3), paint('#6f9a4c')); moss.position.y = 1.62;
  g.add(body, head, moss);
  return g;
}
export function standInCrab() {
  const c = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.SphereGeometry(.28, 16, 10), paint('#d46a3c')); shell.scale.set(1.3, .55, 1); shell.position.y = .2;
  for (const s of [-1, 1]) {
    const claw = new THREE.Mesh(new THREE.SphereGeometry(.1, 10, 8), paint('#e07a48')); claw.position.set(s * .42, .24, .18); c.add(claw);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(.04, 8, 6), paint('#20232c')); eye.position.set(s * .09, .38, .2); c.add(eye);
  }
  c.add(shell);
  return c;
}
export function standInBabyDragon() {
  const d = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(.32, 16, 12), paint('#4fa6a0')); body.scale.set(1, .9, 1.25); body.position.y = .38;
  const head = new THREE.Mesh(new THREE.SphereGeometry(.22, 16, 12), paint('#5bb8b0')); head.position.set(0, .78, .22);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(.24, 12, 10), paint('#f3d89a')); belly.scale.set(.8, .9, .5); belly.position.set(0, .36, .2);
  for (const s of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.ConeGeometry(.2, .45, 3), paint('#3d8a86', { side: THREE.DoubleSide })); wing.rotation.set(0, 0, s * 1.2); wing.position.set(s * .38, .62, -.05); d.add(wing);
    const horn = new THREE.Mesh(new THREE.ConeGeometry(.04, .14, 6), paint('#f6e6c4')); horn.position.set(s * .1, 1, .18); d.add(horn);
  }
  d.add(body, head, belly);
  return d;
}

type Layout = {
  eye: THREE.Vector3; target: THREE.Vector3; fov: number; minHorizontalFov: number;
  kit: { at: THREE.Vector2; height: number; yaw: number };
  guest: { at: THREE.Vector2; height: number; yaw: number };
  guest2?: { at: THREE.Vector2; height: number; yaw: number };
  props: 'camp' | 'castle'; lights: THREE.Vector3[];
};
/** Kit at the front left, the guest beside him (right), the module's places behind them. */
const LAYOUTS: Record<ModuleWallpaperKey, Layout> = {
  'ck-m1': {
    eye: new THREE.Vector3(.4, 1.1, 5.4), target: new THREE.Vector3(.2, .8, -1.6), fov: 30, minHorizontalFov: 56,
    kit: { at: new THREE.Vector2(-.9, 2.2), height: 1.25, yaw: .35 },
    guest: { at: new THREE.Vector2(1.3, .9), height: 1.7, yaw: -.45 },
    guest2: { at: new THREE.Vector2(.35, 1.25), height: .32, yaw: -.35 },
    props: 'camp',
    lights: [new THREE.Vector3(-2.4, .9, -.6), new THREE.Vector3(-1.4, .9, -1.4), new THREE.Vector3(-.3, .9, -2.1)],
  },
  'ck-m2': {
    eye: new THREE.Vector3(.4, 1.15, 5.4), target: new THREE.Vector3(.2, .9, -1.6), fov: 30, minHorizontalFov: 56,
    kit: { at: new THREE.Vector2(-.9, 2.2), height: 1.25, yaw: .35 },
    guest: { at: new THREE.Vector2(1.05, 1.8), height: .9, yaw: -.55 },
    props: 'castle',
    lights: [new THREE.Vector3(-2.6, 1.3, -1.8), new THREE.Vector3(-.4, 2.3, -3.4), new THREE.Vector3(2.6, 3.1, -4.6)],
  },
};

/** Cast-only layout: over the painted layers the live cast must stand where Art paints it, with heads, feet and Talk
 *  lights inside every layer box the banner draws (bannerCrop BANNER_BOXES, castOnlyLayout.test.ts). Projected with the
 *  module camera (eye/target/fov/minHorizontalFov as in LAYOUTS) onto Art's 1800x700 frame; points per module below.
 *  Art paints char / shadows / beat overlays to these. The full 3D scene (no layer set) keeps LAYOUTS unchanged. */
export const CAST_ONLY_LAYOUTS: Record<ModuleWallpaperKey, Pick<Layout, 'kit' | 'guest' | 'guest2' | 'lights'>> = {
  // Art 7fb43d83: v1 (Kit z 1.15, guardian z .4) spanned heads y 134 to feet y 646, more than a desktop strip shows.
  // v3 (Owner re-staging, Director f21670f1, Art staging-plan.json 03:09 / m1-v3c-cave-frame 03:14): a story along the
  // track into depth. Kit near the start lantern, three-quarter up the path (yaw 45 deg, one eye to camera); the guardian
  // farther up beside the cave mouth, turned toward Kit; the crab low on the far path edge; Talk lights along the track.
  // Feet Kit (976,582), guardian (1280,488), crab (881,540) on 1800x700.
  // Director a7589cce: the Talk lights sit low on the sand track as glow pools, never at Kit's face, and the last bright
  // point lands inside the cave mouth: (1084,510) beside Kit's feet, (1239,464) up the track, (1481,410) in the visible cave cavity (Art handoff C16CAEB1).
  'ck-m1': {
    kit: { at: new THREE.Vector2(.55, .45), height: 1.25, yaw: THREE.MathUtils.degToRad(45) },
    guest: { at: new THREE.Vector2(2.35, -2.05), height: 1.7, yaw: THREE.MathUtils.degToRad(-35.8) },
    guest2: { at: new THREE.Vector2(.15, -.4), height: .32, yaw: THREE.MathUtils.degToRad(25.2) },
    lights: [new THREE.Vector3(1.05, .15, -.35), new THREE.Vector3(2.0, .2, -1.55), new THREE.Vector3(3.7, .4, -2.6)],
  },
  'ck-m2': {
    kit: { at: new THREE.Vector2(1.0, -.2), height: 1.25, yaw: .35 },
    guest: { at: new THREE.Vector2(2.2, -.6), height: .9, yaw: -.55 },
    lights: [new THREE.Vector3(.2, 1.1, .2), new THREE.Vector3(.5, 1.4, -1.0), new THREE.Vector3(.8, 1.7, -2.2)],
  },
};

export function mountModuleWallpaper(host: HTMLElement, key: ModuleWallpaperKey, init: { still: boolean; beat?: number;
  /** Director d4bccf61: over Art's painted layers the scene draws only the cast (Kit, guest, contact shadows, Talk lights)
   *  on a transparent canvas; the sky, ridges, ground, places, rays and motes come from the painted bg / mid / fg. */
  castOnly?: boolean },
  cb: { onState(state: BannerState): void }): ModuleWallpaper {
  const { still, castOnly = false } = init;
  const palette = PALETTES[key], layout: Layout = castOnly ? { ...LAYOUTS[key], guest2: undefined, ...CAST_ONLY_LAYOUTS[key] } : LAYOUTS[key];
  let state: BannerState = 'loading', ended = false, paused = false, beat = Math.max(0, Math.min(MODULE_TALK_STEPS - 1, init.beat ?? 0));
  const abort = new AbortController();
  const scene = new THREE.Scene();
  const parsed: THREE.Object3D[] = [];
  let renderer: THREE.WebGLRenderer | undefined, loop: RenderLoop | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let applyTalk: () => void = () => {};
  const unlisten: (() => void)[] = [];
  const lean = { x: 0, y: 0 };

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.className = 'quest-banner-canvas';
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  host.appendChild(canvas);
  host.dataset.wallpaper = key;
  const setState = (next: BannerState) => { if (state === next && next !== 'loading') return; state = next; host.dataset.state = next; cb.onState(next); };
  const teardown = () => {
    if (ended) return; ended = true;
    unlisten.splice(0).forEach(off => off());
    abort.abort(); clearTimeout(timer);
    disposeModels([scene, ...parsed]); parsed.length = 0;
    if (loop) loop.dispose(); else if (renderer) { renderer.forceContextLoss(); renderer.dispose(); }
    loop = undefined; renderer = undefined; canvas.remove();
  };
  const fallback = () => { if (ended) return; teardown(); setState('fallback'); };
  host.dataset.state = 'loading'; cb.onState('loading');
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: antialiasFor(), alpha: castOnly, powerPreference: 'low-power', preserveDrawingBuffer: false });
    if (castOnly) renderer.setClearColor(0x000000, 0);
    host.dataset.cast = castOnly ? 'only' : 'scene';
  } catch {
    fallback();
    return { talk: () => {}, setPaused: () => {}, dispose: teardown };
  }
  timer = setTimeout(() => { if (state === 'loading') fallback(); }, MODULE_WALLPAPER_TIMEOUT_MS);

  type Loaded = { scene: THREE.Object3D; clips: THREE.AnimationClip[] };
  const build = (models: Map<string, Loaded>, surface: THREE.WebGLRenderer) => {
    surface.toneMapping = THREE.ACESFilmicToneMapping;
    surface.toneMappingExposure = 1.05;
    surface.shadowMap.enabled = true;
    surface.shadowMap.type = THREE.PCFShadowMap;
    const haze = new THREE.Color(palette.haze);
    if (!castOnly) scene.background = haze.clone();
    scene.fog = new THREE.Fog(haze, 10, 34);

    const layers = { far: new THREE.Group(), mid: new THREE.Group(), hero: new THREE.Group(), fore: new THREE.Group(), light: new THREE.Group() };
    Object.entries(layers).forEach(([name, group]) => { group.name = `module-layer-${name}`; scene.add(group); });
    // Cast only: the painted layers are the world, so the 3D far / mid / fore groups stay built (one code path) but hidden.
    if (castOnly) { layers.far.visible = false; layers.mid.visible = false; layers.fore.visible = false; }
    const view = new THREE.Vector3().subVectors(layout.target, layout.eye).setY(0).normalize();
    const yaw = Math.atan2(-view.x, -view.z);
    const across = new THREE.Vector3(-view.z, 0, view.x);
    const into = (ahead: number, side: number, y: number) => layout.eye.clone().addScaledVector(view, ahead).addScaledVector(across, side).setY(y);

    // ---- Light ----
    const sunDir = new THREE.Vector3(...palette.sunDir).normalize();
    const sun = new THREE.DirectionalLight(palette.key, palette.keyPower);
    sun.position.copy(sunDir).multiplyScalar(-1).setY(6).add(new THREE.Vector3(0, 0, 4));
    sun.castShadow = true; sun.shadow.mapSize.set(512, 512);
    Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 3, bottom: -3, near: .5, far: 18 });
    sun.shadow.normalBias = .035; sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true;
    const ambient = new THREE.HemisphereLight(palette.ambientSky, palette.ambientGround, palette.ambient);
    const rim = new THREE.DirectionalLight(palette.sun, .8); rim.position.set(3, 2.5, -5);
    scene.add(sun, sun.target, ambient, rim);

    // ---- Far: sky, clouds, two ridges ----
    const skyMaterial = new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX, fragmentShader: SKY_FRAGMENT, side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        uZenith: { value: new THREE.Color(palette.zenith) }, uBand: { value: new THREE.Color(palette.band) },
        uHorizon: { value: new THREE.Color(palette.horizon) }, uSun: { value: new THREE.Color(palette.sun) },
        uSunDir: { value: sunDir.clone().setY(Math.abs(sunDir.y)) }, uTime: { value: 0 },
      },
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(45, 32, 16), skyMaterial);
    sky.name = 'module-sky'; sky.position.copy(layout.eye); sky.renderOrder = -10; sky.frustumCulled = false;
    sky.visible = !castOnly;
    scene.add(sky);
    [{ ahead: 30, low: .6, high: key === 'ck-m2' ? 5.2 : 2.6, seed: key === 'ck-m2' ? 17 : 29 }, { ahead: 21, low: .2, high: key === 'ck-m2' ? 3 : 1.5, seed: key === 'ck-m2' ? 61 : 43 }]
      .forEach(({ ahead, low, high, seed }, index) => {
        const ridge = new THREE.Mesh(ridgeShape(seed, 70, low, high), new THREE.MeshBasicMaterial({ color: palette.ridges[index], fog: false }));
        ridge.name = `module-ridge-${index + 1}`; ridge.position.copy(into(ahead, 0, -1.1)); ridge.rotation.y = yaw; ridge.renderOrder = -9 + index;
        layers.far.add(ridge);
      });
    const clouds = [{ ahead: 34, side: -8, y: 6, w: 12, h: 1.6, seed: 1.7, speed: .4 }, { ahead: 36, side: 9, y: 7.3, w: 14, h: 1.8, seed: 4.6, speed: .3 }]
      .map(({ ahead, side, y, w, h, seed, speed }, index) => {
        const cloud = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({
          vertexShader: CARD_VERTEX, fragmentShader: CLOUD_FRAGMENT, transparent: true, depthWrite: false, fog: false,
          uniforms: { uTop: { value: new THREE.Color(palette.cloudTop) }, uUnder: { value: new THREE.Color(palette.cloudUnder) }, uSeed: { value: seed }, uOpacity: { value: .7 } },
        }));
        cloud.name = `module-cloud-${index + 1}`; cloud.rotation.y = yaw; cloud.renderOrder = -8;
        layers.far.add(cloud);
        return { cloud, ahead, side, y, speed };
      });
    const placeClouds = (t: number) => clouds.forEach(({ cloud, ahead, side, y, speed }) => {
      cloud.position.copy(into(ahead, ((side + t * speed + 30) % 60 + 60) % 60 - 30, y));
    });
    placeClouds(0);

    // ---- Mid: ground and the module's places ----
    const ground = new THREE.Mesh(new THREE.CircleGeometry(30, 48), paint(palette.ground, { roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.name = 'module-ground';
    const gp = ground.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < gp.count; i++) { const x = gp.getX(i), y = gp.getY(i); gp.setZ(i, Math.max(0, -y - 3) * .06 + Math.sin(x * .7) * Math.cos(y * .5) * .05); }
    ground.geometry.computeVertexNormals();
    layers.mid.add(ground);
    const groundFar = new THREE.Mesh(new THREE.PlaneGeometry(80, 1.6), new THREE.MeshBasicMaterial({ color: palette.groundFar, fog: false }));
    groundFar.position.copy(into(19, 0, -.55)); groundFar.rotation.y = yaw; layers.far.add(groundFar);

    const lamps: THREE.MeshStandardMaterial[] = [];
    const lampPaint = () => { const m = new THREE.MeshStandardMaterial({ color: '#ffe2a0', emissive: new THREE.Color(palette.glow), emissiveIntensity: .15 }); lamps.push(m); return m; };
    if (layout.props === 'camp') {
      // The oasis (water and palms) back left, the crab cave mouth back right, the camp's three lanterns along the trail.
      const pool = new THREE.Mesh(new THREE.CircleGeometry(.9, 24), paint('#4fa6c6', { roughness: .2, metalness: .1 }));
      pool.rotation.x = -Math.PI / 2; pool.position.set(-2.8, .02, -2.4); pool.scale.set(1.4, 1, 1); layers.mid.add(pool);
      for (const [x, z, h] of [[-3.5, -2.9, 1.6], [-2.1, -3.1, 1.3], [-3.1, -1.7, 1.1]] as const) {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.05, .08, h, 6), paint('#8a6a45')); trunk.position.set(x, h / 2, z); trunk.rotation.z = .12; layers.mid.add(trunk);
        const leaves = new THREE.Mesh(new THREE.ConeGeometry(.55, .35, 7), paint('#4f8f4a')); leaves.position.set(x + .08, h + .05, z); leaves.rotation.x = Math.PI; layers.mid.add(leaves);
      }
      const hill = new THREE.Mesh(new THREE.SphereGeometry(1.5, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), paint('#b07c56')); hill.position.set(2.8, 0, -3.2); hill.scale.set(1.4, .9, 1); layers.mid.add(hill);
      const mouth = new THREE.Mesh(new THREE.CircleGeometry(.55, 20, 0, Math.PI), new THREE.MeshBasicMaterial({ color: '#2a1d28' })); mouth.position.set(2.5, .02, -1.95); mouth.rotation.y = yaw - .3; layers.mid.add(mouth);
      const tent = new THREE.Mesh(new THREE.ConeGeometry(.6, .8, 4), paint('#e8d3a8')); tent.position.set(-.6, .4, -1.8); tent.rotation.y = .5; layers.mid.add(tent);
    } else {
      // The castle arch back left, the dragon tower far right with its window, snow ridges between.
      const arch = new THREE.Group();
      for (const s of [-1, 1]) { const pillar = new THREE.Mesh(new THREE.BoxGeometry(.4, 1.8, .4), paint('#b7bfd6')); pillar.position.set(s * .7, .9, 0); arch.add(pillar); }
      const top = new THREE.Mesh(new THREE.TorusGeometry(.7, .2, 8, 16, Math.PI), paint('#b7bfd6')); top.position.y = 1.8; arch.add(top);
      const door = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.6), paint('#6b4a3a')); door.position.set(0, .8, -.05); arch.add(door);
      arch.position.set(-2.6, 0, -2.4); arch.rotation.y = .3; layers.mid.add(arch);
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(.45, .6, 3.4, 12), paint('#a3a9c4')); tower.position.set(2.8, 1.7, -4.2); layers.mid.add(tower);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(.7, 1, 12), paint('#5b4e8e')); roof.position.set(2.8, 3.9, -4.2); layers.mid.add(roof);
      for (const [x, z, s] of [[-1, -3.6, .9], [.9, -3, .7], [-3.8, -1, .6]] as const) {
        const drift = new THREE.Mesh(new THREE.SphereGeometry(s, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), paint('#f6f9ff')); drift.position.set(x, 0, z); drift.scale.y = .5; layers.mid.add(drift);
      }
    }
    // Director 476e37c2: over Art's painted layers the trail and cave light are painted ('under' beats, below the cast),
    // so the cast-only scene draws no bulbs, posts or point lights of its own: floating dots and a warm wash over the
    // guardian competed with the paint. The full 3D banner keeps its lamps.
    const lights = (castOnly ? [] : layout.lights).map((at, index) => {
      const glow = new THREE.PointLight(palette.glow, 0, 3.4, 2); glow.position.copy(at); layers.light.add(glow);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), lampPaint()); bulb.position.copy(at); layers.light.add(bulb);
      if (layout.props === 'camp') { const post = new THREE.Mesh(new THREE.CylinderGeometry(.025, .03, at.y, 6), paint('#6b5340')); post.position.set(at.x, at.y / 2, at.z); layers.mid.add(post); }
      return { glow, bulb, index };
    });
    host.dataset.lamps = String(lights.length);

    // ---- Hero: Kit and the module's guest ----
    const kitSource = models.get('kit');
    const kit = fit(kitSource?.scene ?? standInKit(), layout.kit.height, 'module-kit', 'height');
    kit.position.set(layout.kit.at.x, 0, layout.kit.at.y); kit.rotation.y = layout.kit.yaw; layers.hero.add(kit);
    const guestSource = models.get('guest');
    const guest = fit(guestSource?.scene ?? (key === 'ck-m1' ? standInGuardian() : standInBabyDragon()), layout.guest.height, 'module-guest', 'height');
    guest.position.set(layout.guest.at.x, 0, layout.guest.at.y); guest.rotation.y = layout.guest.yaw; layers.hero.add(guest);
    let guest2: THREE.Object3D | undefined;
    if (layout.guest2) {
      guest2 = fit(models.get('guest2')?.scene ?? standInCrab(), layout.guest2.height, 'module-guest-2', 'height');
      guest2.position.set(layout.guest2.at.x, 0, layout.guest2.at.y); guest2.rotation.y = layout.guest2.yaw; layers.hero.add(guest2);
    }
    // Feet on the ground (Owner #11366): a soft contact shadow under each figure.
    const shadow = (at: THREE.Vector2, r: number) => {
      const s = new THREE.Mesh(new THREE.CircleGeometry(r, 24), new THREE.MeshBasicMaterial({ color: '#2a1d30', transparent: true, opacity: .32, depthWrite: false }));
      s.rotation.x = -Math.PI / 2; s.position.set(at.x, .012, at.y); s.scale.y = .6; layers.hero.add(s);
    };
    shadow(layout.kit.at, layout.kit.height * .28); shadow(layout.guest.at, layout.guest.height * (key === 'ck-m1' ? .4 : .45));
    if (layout.guest2) shadow(layout.guest2.at, layout.guest2.height * .9);

    // Clips: Kit idle + cape, talk on each beat; the guest plays idle and a reaction clip (react / Crab_TorchRetreat …).
    const mixers: THREE.AnimationMixer[] = [];
    const play = (source: Loaded | undefined, idleNames: string[], reactNames: string[]) => {
      if (!source?.clips.length) return undefined;
      const mixer = new THREE.AnimationMixer(source.scene); mixers.push(mixer);
      const find = (names: string[]) => source.clips.find(clip => names.some(name => clip.name.toLowerCase() === name.toLowerCase()));
      const idle = find(idleNames); const react = find(reactNames);
      if (idle) mixer.clipAction(idle).play();
      const reaction = react ? mixer.clipAction(react) : undefined;
      if (reaction) { reaction.setLoop(THREE.LoopOnce, 1); reaction.clampWhenFinished = false; }
      return { mixer, reaction, cape: find(['cape']) && mixer.clipAction(find(['cape'])!).play() };
    };
    const kitAnim = play(kitSource, ['idle'], ['talk']);
    // Guardian (react), baby dragon (wing: it flaps on Talk), crab (Crab_TorchRetreat).
    const guestAnim = play(guestSource, ['idle', 'Crab_Idle'], ['react', 'wing', 'prepare', 'Crab_TorchRetreat']);
    const guest2Anim = play(models.get('guest2'), ['Crab_Idle', 'idle'], ['Crab_TorchRetreat', 'react']);

    // ---- Foreground: out-of-focus mounds at the bottom corners ----
    const mounds = [
      { ahead: 1.6, side: -1.05, drop: .84, w: .85, h: .42, seed: 3.1 }, { ahead: 1.8, side: 1.3, drop: .88, w: .7, h: .38, seed: 8.4 }, { ahead: 2.4, side: 1.45, drop: .96, w: 1.1, h: .45, seed: 5.6 },
    ].map(({ ahead, side, drop, w, h, seed }, index) => {
      const mound = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), new THREE.ShaderMaterial({
        vertexShader: CARD_VERTEX, fragmentShader: MOUND_FRAGMENT, transparent: true, depthWrite: false, fog: false,
        uniforms: { uColour: { value: new THREE.Color(palette.mound[index]) }, uRim: { value: new THREE.Color(palette.rim) }, uSeed: { value: seed }, uSoft: { value: .06 }, uSpiky: { value: 0 } },
      }));
      mound.position.copy(into(ahead, side, layout.eye.y - drop)); mound.rotation.y = yaw; mound.renderOrder = 20 - index;
      layers.fore.add(mound);
      return mound;
    });

    // ---- God rays and motes (sand / snow) ----
    const rayRoot = into(10, key === 'ck-m2' ? -7.5 : 7, 3.8);
    const rays = [-.3, -.15, 0, .14].map((tilt, index) => {
      const ray = new THREE.Mesh(new THREE.PlaneGeometry(.7 + index * .35, 12).translate(0, -6, 0), new THREE.ShaderMaterial({
        vertexShader: CARD_VERTEX, fragmentShader: RAY_FRAGMENT, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
        uniforms: { uColour: { value: new THREE.Color(palette.ray) }, uStrength: { value: .14 } },
      }));
      ray.position.copy(rayRoot); ray.rotation.set(0, yaw, (key === 'ck-m2' ? 1.15 : -1.15) + tilt); ray.renderOrder = -7;
      ray.visible = !castOnly;
      layers.light.add(ray);
      return ray;
    });
    const golden = (i: number, k: number) => (i * .6180339 + k * .3819660) % 1;
    const MOTES = still ? 0 : key === 'ck-m2' ? 90 : 50;
    const motePositions = new Float32Array(Math.max(1, MOTES) * 3), moteColours = new Float32Array(Math.max(1, MOTES) * 3);
    const moteGeometry = new THREE.BufferGeometry();
    moteGeometry.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
    moteGeometry.setAttribute('color', new THREE.BufferAttribute(moteColours, 3));
    const motes = new THREE.Points(moteGeometry, new THREE.PointsMaterial({ size: key === 'ck-m2' ? .05 : .035, vertexColors: true, transparent: true, opacity: .85, depthWrite: false, fog: false }));
    motes.frustumCulled = false; motes.visible = MOTES > 0; layers.fore.add(motes);
    const mA = new THREE.Color(palette.motes[0]), mB = new THREE.Color(palette.motes[1]);
    for (let i = 0; i < MOTES; i++) { const c = golden(i, 6) > .5 ? mA : mB; moteColours.set([c.r, c.g, c.b], i * 3); }
    const drift = (t: number) => {
      for (let i = 0; i < MOTES; i++) {
        const a = golden(i, 0), b = golden(i, 1), c = golden(i, 2);
        if (key === 'ck-m2') { // snow falls, drifting a little
          const fall = (b + t * (.06 + c * .05)) % 1;
          motePositions.set([-4.5 + a * 9 + Math.sin(t * .7 + i) * .15, 3.2 - fall * 3.4, -2.5 + c * 5.5], i * 3);
        } else { // sand blows across, low
          const travel = (a + t * (.04 + c * .04)) % 1;
          motePositions.set([4 - travel * 9, .08 + b * 1.4 + Math.sin(t * 1.1 + i) * .05, -2.5 + c * 5.5], i * 3);
        }
      }
      if (MOTES) moteGeometry.attributes.position!.needsUpdate = true;
    };
    drift(0);

    // ---- Camera ----
    const camera = new THREE.PerspectiveCamera(layout.fov, 430 / 180, .1, 80);
    const restCamera = new THREE.Vector3(), restRight = new THREE.Vector3(), restUp = new THREE.Vector3();
    const resize = (width: number, height: number) => {
      if (width < 2 || height < 2) return;
      // Art 7fb43d83: over painted layers the cast camera is Art's 1800x700 frame, cropped to the same window the
      // cover-fitted layers show (bannerCrop.ts, anchor from the CSS), so the 3D feet land on the painted shadows.
      camera.aspect = castOnly ? BANNER_CANVAS.w / BANNER_CANVAS.h : width / height;
      const wide = THREE.MathUtils.degToRad(layout.minHorizontalFov) / 2, tall = THREE.MathUtils.degToRad(layout.fov) / 2;
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.max(tall, Math.atan(Math.tan(wide) / camera.aspect)));
      if (castOnly) {
        const style = getComputedStyle(host);
        const crop = coverWindow(width, height, { x: anchorPart(style.getPropertyValue('--layer-x'), BANNER_ANCHOR.x), y: anchorPart(style.getPropertyValue('--layer-y'), BANNER_ANCHOR.y) });
        camera.setViewOffset(BANNER_CANVAS.w, BANNER_CANVAS.h, crop.x, crop.y, crop.w, crop.h);
        host.dataset.crop = `${Math.round(crop.x)},${Math.round(crop.y)},${Math.round(crop.w)},${Math.round(crop.h)}`;
      }
      camera.position.copy(layout.eye); camera.lookAt(layout.target);
      camera.updateMatrixWorld(true); camera.updateProjectionMatrix();
      restCamera.copy(camera.position);
      restRight.setFromMatrixColumn(camera.matrixWorld, 0); restUp.setFromMatrixColumn(camera.matrixWorld, 1);
    };
    resize(430, 180);
    const leaned = { x: 0, y: 0 };
    const applyLean = () => {
      // Cast only: the camera stays on Art's frame; the live layer moves with the char layer's CSS parallax instead.
      if (castOnly) return;
      camera.position.copy(restCamera).addScaledVector(restRight, leaned.x * MODULE_PARALLAX.x).addScaledVector(restUp, leaned.y * MODULE_PARALLAX.y);
      camera.lookAt(layout.target); camera.updateMatrixWorld(true);
      host.dataset.lean = `${leaned.x.toFixed(2)},${leaned.y.toFixed(2)}`;
    };

    // ---- Talk: place (one light), problem (two, the guest reacts), result (all lit, the guest reacts again) ----
    let clock = 0, talkedAt = -10;
    const guestRest = { y: guest.position.y, yaw: guest.rotation.y };
    const paintLights = (t: number) => {
      const lit = beat + 1;
      lights.forEach(light => {
        const on = light.index < lit;
        const breathe = still ? 0 : .15 * Math.max(0, Math.sin(t * (1.2 + light.index * .3) + light.index));
        light.glow.intensity = on ? 2.4 + breathe * 2 : .1;
        (light.bulb.material as THREE.MeshStandardMaterial).emissiveIntensity = on ? 1.6 + breathe : .12;
      });
    };
    applyTalk = () => {
      host.dataset.talk = String(beat);
      talkedAt = clock;
      kitAnim?.reaction?.reset().play();
      if (beat > 0) { guestAnim?.reaction?.reset().play(); guest2Anim?.reaction?.reset().play(); }
      paintLights(clock);
      if (still) { mixers.forEach(m => m.update(1.2)); }
      loop?.wake();
    };

    const tick = (dt: number) => {
      if (ended || paused) return;
      clock += dt;
      const t = clock;
      paintLights(t);
      mixers.forEach(m => m.update(still ? 0 : dt));
      if (still) return;
      skyMaterial.uniforms.uTime!.value = t;
      placeClouds(t);
      rays.forEach((ray, index) => { (ray.material as THREE.ShaderMaterial).uniforms.uStrength!.value = .18 + .1 * Math.sin(t * (.21 + index * .05) + index * 1.9); });
      drift(t);
      // The guest without its own clips still answers a Talk: a small hop and a turn toward Kit.
      if (!guestAnim) {
        const since = t - talkedAt;
        const hop = since < .9 && beat > 0 ? Math.sin(Math.min(1, since / .9) * Math.PI) : 0;
        guest.position.y = guestRest.y + hop * .12 + Math.sin(t * 1.6) * .01;
        guest.rotation.y = guestRest.yaw + Math.sin(t * .4) * .05 + hop * .4;
      }
      sun.intensity = palette.keyPower * (1 + Math.sin(t * .45) * .05);
      const sway = { x: Math.sin(t * Math.PI * 2 / IDLE_SWAY.period) * IDLE_SWAY.x, y: Math.sin(t * Math.PI * 4 / IDLE_SWAY.period) * IDLE_SWAY.y };
      const follow = 1 - Math.exp(-dt * MODULE_PARALLAX.follow);
      leaned.x += (THREE.MathUtils.clamp(lean.x + sway.x, -1, 1) - leaned.x) * follow;
      leaned.y += (THREE.MathUtils.clamp(lean.y + sway.y, -1, 1) - leaned.y) * follow;
      applyLean();
      mounds.forEach((mound, index) => { mound.rotation.z = Math.sin(t * .6 + index) * .01; });
    };
    paintLights(0);
    if (still) { mixers.forEach(m => m.update(1.2)); }
    if (!still) {
      const onPointer = (event: PointerEvent) => {
        if (event.pointerType === 'touch') return;
        const halfW = Math.max(1, window.innerWidth / 2), halfH = Math.max(1, window.innerHeight / 2);
        lean.x = THREE.MathUtils.clamp((event.clientX - halfW) / halfW, -1, 1);
        lean.y = THREE.MathUtils.clamp(-(event.clientY - halfH) / halfH, -1, 1);
      };
      const onTilt = (event: DeviceOrientationEvent) => {
        if (event.gamma == null || event.beta == null) return;
        lean.x = THREE.MathUtils.clamp(event.gamma / 25, -1, 1);
        lean.y = THREE.MathUtils.clamp((45 - event.beta) / 35, -1, 1);
      };
      addEventListener('pointermove', onPointer, { passive: true });
      addEventListener('deviceorientation', onTilt, { passive: true });
      unlisten.push(() => removeEventListener('pointermove', onPointer), () => removeEventListener('deviceorientation', onTilt));
    }
    const applyTier = (tier: Tier) => {
      host.dataset.tier = tier;
      sun.castShadow = tier !== 'lite';
      if (tier === 'lite') surface.setPixelRatio(1);
    };
    let contextLost = false;
    canvas.addEventListener('webglcontextlost', () => { contextLost = true; });
    loop = createRenderLoop({
      canvas, renderer: surface, deferProbe: true, resize, draw: () => surface.render(scene, camera),
      idleFrameMs: WALLPAPER_FRAME_MS,
      onReady: () => { if (!ended) { clearTimeout(timer); setState('ready'); } },
      onTier: applyTier,
      onLost: reason => {
        if (ended) return;
        if (reason === 'slow') { host.dataset.slow = 'true'; fallback(); return; }
        if (contextLost || loop?.tier !== 'lite') { fallback(); return; }
        applyTier('lite');
        queueMicrotask(() => { if (!ended) loop?.wake(); });
      },
    });
    applyTalk();
    if (!still && !paused) loop.idle(tick);
    else tick(0);
    loop.probe();
  };

  void (async () => {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const models = new Map<string, Loaded>();
    // A missing or broken model is not a failure: its stand-in is drawn instead.
    await Promise.all(Object.entries(MODULE_WALLPAPER_MODELS[key]).map(async ([role, url]) => {
      if (!url) return;
      try {
        const response = await fetch(url, { signal: abort.signal, credentials: 'omit' });
        if (!response.ok) return;
        const model = await loader.parseAsync(await response.arrayBuffer(), new URL('.', new URL(url, document.baseURI)).href);
        if (ended) { disposeModels([model.scene]); return; }
        parsed.push(model.scene); models.set(role, { scene: model.scene, clips: model.animations });
      } catch { /* stand-in */ }
    }));
    if (ended || !renderer) return;
    try { build(models, renderer); } catch { fallback(); }
  })();

  return {
    talk(next) {
      if (ended) return;
      beat = Math.max(0, Math.min(MODULE_TALK_STEPS - 1, Math.round(next)));
      applyTalk();
    },
    setPaused(next) {
      if (ended || next === paused) return;
      paused = next;
      loop?.wake();
    },
    dispose: teardown,
  };
}
