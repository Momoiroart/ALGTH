// Owner #11081/#11127 (concept A "The Overlook"): the Lobby's Coding Knight banner tells Kit setting off on an adventure.
// Kit stands on a grassy cliff in front, his back half turned, cape blowing, and looks out over a valley where one
// winding trail runs from his first camp below the cliff through the eight Coding Knight worlds in order: Meadow Pond,
// Spider Cave, Autumn Bridge (by the waterfall), Volcano, Frost Peaks, Castle and the Dragon Tower on the horizon with a
// small dragon circling it. The lantern is only a small thing on Kit's belt; nothing stands between Kit and the worlds.
//
// Same recipe as the Mars / HKICO wallpapers (courseWallpaper.ts, Owner #10986): one eye-level poster camera, layers that
// slide past each other with the pointer, the phone's tilt or a slow idle sway, mist between the layers, and a Talk beat.
// Talk: Kit looks back over his shoulder and raises his sword at the next world; a line of gold light runs along the
// trail from the camp to the world of the learner's next lesson, and that world glows.
//
// The models are project-owned (evidence/r6-asset-register.md): Kit and the castle, volcano, tower and dragon from Meshy,
// the camp and cliff from Tripo, the cave, autumn tree, frost peaks and bridge from the approved CK8 asset kit, all from
// our own concept images (#10644), checked with blender-asset-qa and packed for the web. A missing model draws a simple
// stand-in of the same colour, so the banner never waits. Reduced motion and Lite use still pictures of this scene.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { WALLPAPER_FRAME_MS, antialiasFor, createRenderLoop, type RenderLoop, type Tier } from '@algorithmics/stage3d';
import { disposeModels } from '../../auth/journey/models';
import { CARD_VERTEX, CLOUD_FRAGMENT, MOUND_FRAGMENT, NOISE, RAY_FRAGMENT } from './bannerWallpaper';
import type { BannerState } from './bannerScene';
import { CK_WORLDS } from './ckWorlds';

/** The eight Coding Knight worlds in the order the trail reaches them (CK8 plan): W1 camp .. W8 Dragon Tower. */
export const OVERLOOK_WORLDS = CK_WORLDS;
export type OverlookWorld = typeof OVERLOOK_WORLDS[number];

export type CkOverlook = {
  /** Talk: Kit turns and points; the trail lights up to world `next` (0 = the camp .. 7 = the Dragon Tower). */
  talk(next: number): void;
  setPaused(paused: boolean): void;
  dispose(): void;
};

const modelUrl = (name: string) => `${import.meta.env.BASE_URL}course-wallpaper/${name}.glb`;
export const OVERLOOK_MODELS = {
  kit: modelUrl('ck-kit'), cliff: modelUrl('ck-cliff'), camp: modelUrl('ck-camp'), cave: modelUrl('ck-cave'),
  tree: modelUrl('ck-autumn-tree'), bridge: modelUrl('ck-bridge'), volcano: modelUrl('ck-volcano'), frost: modelUrl('ck-frost'),
  castle: modelUrl('ck-castle'), tower: modelUrl('ck-dragon-tower'), dragon: modelUrl('ck-dragon'),
} as const;
export const OVERLOOK_TIMEOUT_MS = 20_000;
/** Same feel as Mars and HKICO: travel at the screen edge and how fast the view follows. */
export const OVERLOOK_PARALLAX = { x: .34, y: .1, follow: 2.2 } as const;
const IDLE_SWAY = { x: .55, y: .3, period: 16 } as const;

/** Golden-hour palette from concept A: peach-gold sky, lilac far hills, warm haze. */
const PAL = {
  zenith: '#8f7fb8', band: '#f0a888', horizon: '#ffd49a', sun: '#ffe9b8', haze: '#e9b49e', far: '#b99bb6', farNear: '#a98aa6',
  valley: '#7fa45a', valleyFar: '#a9b07a', trail: '#e8c98f', key: '#ffe0b8', ambientSky: '#ffd9c4', ambientGround: '#6b5a4a',
  cloudTop: '#fff0e0', cloudUnder: '#e2a7a0', ray: '#ffdca8', mound: ['#7c9a4e', '#6f8f46', '#86a258'] as const, rim: '#ffd59a',
  gold: '#ffc94a',
} as const;

const SKY_FRAGMENT = /* glsl */`
uniform vec3 uZenith; uniform vec3 uBand; uniform vec3 uHorizon; uniform vec3 uSun; uniform vec3 uSunDir;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float h = clamp(d.y, -0.2, 1.0);
  vec3 colour = mix(uHorizon, uBand, smoothstep(0.0, 0.2, h));
  colour = mix(colour, uZenith, smoothstep(0.2, 0.75, h));
  float toward = max(0.0, dot(d, normalize(uSunDir)));
  colour += uSun * (pow(toward, 7.0) * 0.55 + pow(toward, 120.0) * 1.1);
  gl_FragColor = vec4(colour, 1.0);
  #include <colorspace_fragment>
}`;
const SKY_VERTEX = /* glsl */`
varying vec3 vDir;
void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
/** A soft round puff (smoke, mist, spray): bright centre, noisy edge, `uOpacity` overall. */
const PUFF_FRAGMENT = /* glsl */`
uniform vec3 uColour; uniform float uOpacity; uniform float uSeed;
varying vec2 vUv;
${NOISE}
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float edge = 1.0 - length(p) + (noise2(vUv * 4.0 + uSeed) - 0.5) * 0.35;
  float alpha = smoothstep(0.0, 0.6, edge) * uOpacity;
  gl_FragColor = vec4(uColour, alpha);
  #include <colorspace_fragment>
}`;
/** The waterfall: a falling ribbon with streaks that run down it. */
const FALL_FRAGMENT = /* glsl */`
uniform float uTime;
varying vec2 vUv;
${NOISE}
void main() {
  float across = 1.0 - abs(vUv.x * 2.0 - 1.0);
  float streak = noise2(vec2(vUv.x * 22.0, vUv.y * 3.0 + uTime * 1.6));
  vec3 colour = mix(vec3(0.62, 0.82, 0.92), vec3(1.0), smoothstep(0.45, 0.9, streak));
  gl_FragColor = vec4(colour, smoothstep(0.0, 0.35, across) * 0.92);
  #include <colorspace_fragment>
}`;
/** The trail's gold light: lit from the camp up to `uReach` (0..1 along the trail), a bright head and a soft glow. */
const TRAIL_FRAGMENT = /* glsl */`
uniform vec3 uBase; uniform vec3 uGold; uniform float uReach; uniform float uTime;
varying vec2 vUv;
void main() {
  float across = 1.0 - abs(vUv.y * 2.0 - 1.0);
  float lit = smoothstep(uReach + 0.004, uReach - 0.02, vUv.x) * step(0.001, uReach);
  float head = exp(-pow((vUv.x - uReach) * 60.0, 2.0)) * step(0.001, uReach);
  float shimmer = 0.85 + 0.15 * sin(vUv.x * 120.0 - uTime * 4.0);
  vec3 colour = mix(uBase, uGold * 1.25, lit * shimmer) + uGold * head * 1.5;
  gl_FragColor = vec4(colour, smoothstep(0.0, 0.45, across) * (0.92 + lit * 0.08));
  #include <colorspace_fragment>
}`;

/** Scale `object` so its largest side is `size`, its foot at the wrapper's origin. */
function fit(object: THREE.Object3D, size: number, name: string, by: 'max' | 'height' = 'max') {
  object.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(object);
  const centre = bounds.getCenter(new THREE.Vector3());
  const range = bounds.getSize(new THREE.Vector3());
  const scale = size / Math.max(by === 'height' ? range.y : Math.max(range.x, range.y, range.z), 1e-6);
  object.scale.multiplyScalar(scale);
  object.position.sub(new THREE.Vector3(centre.x, bounds.min.y, centre.z).multiplyScalar(scale));
  const wrapper = new THREE.Group().add(object);
  wrapper.name = name;
  return wrapper;
}
const paint = (colour: string, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color: colour, roughness: .85, ...extra });
/** Stand-ins (shown until a model loads or when one is missing): simple shapes in each world's colour. */
function standIn(kind: string): THREE.Object3D {
  const g = new THREE.Group();
  const cone = (r: number, h: number, c: string) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), paint(c)); m.position.y = h / 2; return m; };
  if (kind === 'volcano') g.add(cone(1, 1, '#8a5a4e'));
  else if (kind === 'frost') g.add(cone(.7, 1.2, '#e8eef8'));
  else if (kind === 'tower') g.add(cone(.25, 2, '#6a5a86'));
  else if (kind === 'castle') { const b = new THREE.Mesh(new THREE.BoxGeometry(1, .7, .7), paint('#cfc3c8')); b.position.y = .35; g.add(b, cone(.2, .6, '#5a6aa8')); }
  else if (kind === 'kit') { const b = new THREE.Mesh(new THREE.CapsuleGeometry(.3, .6, 4, 10), paint('#5a3f9a')); b.position.y = .6; g.add(b); }
  else { const b = new THREE.Mesh(new THREE.DodecahedronGeometry(.5, 0), paint(kind === 'tree' ? '#e0602e' : '#8a8a7a')); b.position.y = .35; b.scale.y = .7; g.add(b); }
  return g;
}

/** Where everything stands (board units; the camera looks down -Z over the valley from behind Kit's right shoulder). */
// Placed by casting concept A's screen positions onto the valley floor (r6-ck-adventure/unproject.mjs): Kit on the cliff
// at the lower left third, the camp below him, the near worlds left and right of the trail, the far ones up the valley.
export const OVERLOOK_LAYOUT = {
  eye: new THREE.Vector3(.4, 3.4, 5.2), target: new THREE.Vector3(.2, .2, -7), fov: 34, minHorizontalFov: 64,
  kit: { at: new THREE.Vector3(-1.15, 1.25, 1.35), height: 1.3, yaw: .35 },
  cliff: { at: new THREE.Vector3(-1.55, 0, 1.05), size: 4.2, yaw: .3 },
  // The trail through the worlds, camp first, winding up the valley (each world's stop is how far along it lies).
  trail: [[-1.0, .02, -1.3], [-.5, .02, -2.4], [-.9, .02, -3.6], [-2.0, .02, -4.6], [-1.2, .02, -5.8], [.5, .02, -6.4], [1.6, .02, -7.2],
    [.4, .02, -8.8], [-1.6, .03, -10.2], [-.4, .04, -12.2], [2.3, .05, -13.4], [5.0, .06, -12.6], [8.6, .07, -13.8]] as [number, number, number][],
  worlds: {
    camp: { at: [-.2, 0, -2.6], size: 1.35, yaw: -.3, stop: .07 },
    meadow: { at: [-2.95, 0, -5.0], size: 1.9, yaw: 0, stop: .16 },
    cave: { at: [-5.6, 0, -7.6], size: 2.6, yaw: .7, stop: .26 },
    bridge: { at: [2.8, 0, -5.9], size: 2.0, yaw: -.5, stop: .38 },
    volcano: { at: [-3.6, 0, -11.4], size: 4.0, yaw: .2, stop: .52 },
    frost: { at: [2.0, 0, -17.5], size: 6.5, yaw: 0, stop: .66 },
    castle: { at: [5.6, 0, -12.4], size: 3.6, yaw: -.5, stop: .82 },
    tower: { at: [10.0, 0, -15.6], size: 4.6, yaw: 0, stop: .99 },
  } satisfies Record<OverlookWorld, { at: [number, number, number]; size: number; yaw: number; stop: number }>,
  sunDir: [.2, .16, -1] as [number, number, number],
} as const;

export function mountCkOverlook(host: HTMLElement, init: { still: boolean }, cb: { onState(state: BannerState): void }): CkOverlook {
  const { still } = init;
  const L = OVERLOOK_LAYOUT;
  let state: BannerState = 'loading', ended = false, paused = false;
  let talkTo = -1, talkSince = 0;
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
  canvas.className = 'harbor-banner-canvas';
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  host.appendChild(canvas);
  host.dataset.wallpaper = 'ck-overlook';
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
    renderer = new THREE.WebGLRenderer({ canvas, antialias: antialiasFor(), alpha: false, powerPreference: 'low-power' });
  } catch {
    fallback();
    return { talk: () => {}, setPaused: () => {}, dispose: teardown };
  }
  timer = setTimeout(() => { if (state === 'loading') fallback(); }, OVERLOOK_TIMEOUT_MS);

  const build = (models: Map<string, { scene: THREE.Object3D; clips: THREE.AnimationClip[] }>, surface: THREE.WebGLRenderer) => {
    surface.toneMapping = THREE.ACESFilmicToneMapping;
    surface.toneMappingExposure = 1.05;
    surface.shadowMap.enabled = true;
    surface.shadowMap.type = THREE.PCFShadowMap;
    const haze = new THREE.Color(PAL.haze);
    scene.background = haze.clone();
    // Distance fog: far worlds fade into the warm haze, so the layers read as depth (concept A's aerial perspective).
    scene.fog = new THREE.Fog(haze, 14, 44);
    const layers = { far: new THREE.Group(), mid: new THREE.Group(), hero: new THREE.Group(), fore: new THREE.Group(), light: new THREE.Group() };
    Object.entries(layers).forEach(([name, group]) => { group.name = `overlook-layer-${name}`; scene.add(group); });
    const model = (key: keyof typeof OVERLOOK_MODELS) => models.get(key)?.scene;
    const cliffSource = model('cliff');

    // ---- Light: low golden sun ahead and a little right, soft sky fill, warm rim from behind the far hills ----
    const sunDir = new THREE.Vector3(...L.sunDir).normalize();
    const sun = new THREE.DirectionalLight(PAL.key, 2.4);
    sun.position.set(-2.5, 7, 6); sun.target.position.set(0, 0, -3);
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: .5, far: 30 });
    sun.shadow.normalBias = .03; sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true;
    const ambient = new THREE.HemisphereLight(PAL.ambientSky, PAL.ambientGround, 1.25);
    const rim = new THREE.DirectionalLight(PAL.sun, 1.1); rim.position.set(1, 3, -12);
    scene.add(sun, sun.target, ambient, rim);

    // ---- Far: sky, sun glow, clouds, two hill ranges ----
    const sky = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 16), new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX, fragmentShader: SKY_FRAGMENT, side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uZenith: { value: new THREE.Color(PAL.zenith) }, uBand: { value: new THREE.Color(PAL.band) }, uHorizon: { value: new THREE.Color(PAL.horizon) },
        uSun: { value: new THREE.Color(PAL.sun) }, uSunDir: { value: sunDir } },
    }));
    sky.name = 'overlook-sky'; sky.position.copy(L.eye); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
    const hills = [{ z: -24, colour: PAL.far, h: 2.6, seed: 3 }, { z: -19, colour: PAL.farNear, h: 1.7, seed: 9 }].map(({ z, colour, h, seed }, index) => {
      const shape = new THREE.Shape(); shape.moveTo(-40, -3);
      for (let x = -40; x <= 40; x += 1.5) shape.lineTo(x, h * (.45 + .3 * Math.sin(x * .23 + seed) + .25 * Math.sin(x * .61 + seed * 2)));
      shape.lineTo(40, -3); shape.closePath();
      const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color: colour, fog: false }));
      mesh.position.set(0, -.2, z); mesh.renderOrder = -9 + index; mesh.name = `overlook-hills-${index + 1}`;
      layers.far.add(mesh); return mesh;
    });
    void hills;
    const clouds = [{ x: -9, y: 7.5, z: -30, w: 12, h: 1.6, seed: 1.3, speed: .3 }, { x: 6, y: 9, z: -32, w: 14, h: 1.8, seed: 4.1, speed: .22 },
      { x: 15, y: 6.4, z: -29, w: 9, h: 1.3, seed: 7.7, speed: .36 }].map(({ x, y, z, w, h, seed, speed }, index) => {
      const cloud = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({
        vertexShader: CARD_VERTEX, fragmentShader: CLOUD_FRAGMENT, transparent: true, depthWrite: false, fog: false,
        uniforms: { uTop: { value: new THREE.Color(PAL.cloudTop) }, uUnder: { value: new THREE.Color(PAL.cloudUnder) }, uSeed: { value: seed }, uOpacity: { value: .75 } },
      }));
      cloud.name = `overlook-cloud-${index + 1}`; cloud.renderOrder = -8; layers.far.add(cloud);
      return { cloud, x, y, z, speed };
    });
    const placeClouds = (t: number) => clouds.forEach(({ cloud, x, y, z, speed }) => cloud.position.set(((x + t * speed + 30) % 60 + 60) % 60 - 30, y, z));
    placeClouds(0);

    // ---- Valley floor: green near, sun-washed far; a gorge under the bridge with the waterfall ----
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(70, 50, 70, 50), paint(PAL.valley, { roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.position.z = -12; ground.receiveShadow = true; ground.name = 'overlook-valley';
    const gp = ground.geometry.getAttribute('position') as THREE.BufferAttribute;
    const colours = new Float32Array(gp.count * 3); const near = new THREE.Color(PAL.valley), far = new THREE.Color(PAL.valleyFar), c = new THREE.Color();
    for (let i = 0; i < gp.count; i++) {
      const x = gp.getX(i), y = gp.getY(i); // plane y = -world z (before the turn) around z -12
      const wz = -12 - y;
      gp.setZ(i, Math.sin(x * .35) * Math.cos(wz * .3) * .12 + Math.max(0, -wz - 14) * .04);
      c.copy(near).lerp(far, THREE.MathUtils.clamp((-wz - 2) / 16, 0, 1)); colours.set([c.r, c.g, c.b], i * 3);
    }
    ground.geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
    (ground.material as THREE.MeshStandardMaterial).vertexColors = true; (ground.material as THREE.MeshStandardMaterial).color.set('#ffffff');
    ground.geometry.computeVertexNormals(); layers.mid.add(ground);

    // ---- The trail: one ribbon along a smooth curve through every world, lit by Talk ----
    const curve = new THREE.CatmullRomCurve3(L.trail.map(([x, y, z]) => new THREE.Vector3(x, y, z)), false, 'centripetal');
    const SEG = 260, widthAt = (u: number) => .3 * (1 - u * .55);
    const pos = new Float32Array((SEG + 1) * 2 * 3), uv = new Float32Array((SEG + 1) * 2 * 2), idx: number[] = [];
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i <= SEG; i++) {
      const u = i / SEG, p = curve.getPointAt(u), tangent = curve.getTangentAt(u), side = new THREE.Vector3().crossVectors(up, tangent).normalize().multiplyScalar(widthAt(u));
      const a = p.clone().add(side), b = p.clone().sub(side);
      pos.set([a.x, a.y + .015, a.z, b.x, b.y + .015, b.z], i * 6); uv.set([u, 0, u, 1], i * 4);
      if (i < SEG) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const trailGeometry = new THREE.BufferGeometry();
    trailGeometry.setAttribute('position', new THREE.BufferAttribute(pos, 3)); trailGeometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); trailGeometry.setIndex(idx);
    const trailMaterial = new THREE.ShaderMaterial({
      vertexShader: CARD_VERTEX, fragmentShader: TRAIL_FRAGMENT, transparent: true, depthWrite: false, fog: false,
      uniforms: { uBase: { value: new THREE.Color(PAL.trail) }, uGold: { value: new THREE.Color(PAL.gold) }, uReach: { value: 0 }, uTime: { value: 0 } },
    });
    const trail = new THREE.Mesh(trailGeometry, trailMaterial); trail.name = 'overlook-trail'; trail.renderOrder = 2; layers.mid.add(trail);

    // ---- The eight worlds ----
    const worlds = new Map<OverlookWorld, THREE.Object3D>();
    const place = (key: OverlookWorld, object: THREE.Object3D | undefined, fallbackKind: string) => {
      const spot = L.worlds[key];
      const world = fit(object ?? standIn(fallbackKind), spot.size, `overlook-world-${key}`);
      world.position.set(...spot.at); world.rotation.y = spot.yaw;
      world.traverse(node => { if (node instanceof THREE.Mesh) { node.castShadow = key === 'camp' || key === 'meadow' || key === 'cave' || key === 'bridge'; node.receiveShadow = true; } });
      (spot.at[2] < -7 ? layers.far : layers.mid).add(world); worlds.set(key, world);
      return world;
    };
    place('camp', model('camp'), 'camp');
    // Meadow Pond: a round lily pond with reeds and flowers (built here: water, rim, lily pads, reeds).
    const meadow = new THREE.Group();
    const water = new THREE.Mesh(new THREE.CircleGeometry(.55, 28), paint('#7ec8d8', { roughness: .15, metalness: .1, emissive: new THREE.Color('#3a6a80'), emissiveIntensity: .25 }));
    water.rotation.x = -Math.PI / 2; water.position.y = .035; water.scale.set(1.25, .85, 1);
    const rimRing = new THREE.Mesh(new THREE.RingGeometry(.53, .66, 28), paint('#6f9a48')); rimRing.rotation.x = -Math.PI / 2; rimRing.position.y = .03; rimRing.scale.set(1.25, .85, 1);
    meadow.add(water, rimRing);
    for (let i = 0; i < 7; i++) { const pad = new THREE.Mesh(new THREE.CircleGeometry(.07, 10), paint(i % 3 ? '#4f8a3a' : '#f2a8c8')); pad.rotation.x = -Math.PI / 2; pad.position.set(Math.cos(i * 2.4) * .4, .045, Math.sin(i * 2.4) * .25); meadow.add(pad); }
    for (let i = 0; i < 9; i++) { const reed = new THREE.Mesh(new THREE.ConeGeometry(.018, .28, 4), paint('#5d8a3a')); reed.position.set(-.7 + (i % 3) * .06, .14, -.1 + Math.floor(i / 3) * .08); meadow.add(reed); }
    place('meadow', meadow, 'meadow');
    place('cave', model('cave'), 'cave');
    const bridge = new THREE.Group();
    const bridgeModel = model('bridge'); if (bridgeModel) bridge.add(fit(bridgeModel, 1.25, 'overlook-bridge-deck'));
    const trees = model('tree');
    [[-.9, -.2, .9], [.95, .25, 1], [-1.2, .5, .75]].forEach(([x, z, s], i) => {
      const tree = trees ? fit(i ? trees.clone(true) : trees, .95 * s!, `overlook-autumn-${i}`) : standIn('tree');
      tree.position.set(x!, 0, z!); bridge.add(tree);
    });
    place('bridge', bridge, 'bridge');
    place('volcano', model('volcano'), 'volcano');
    // The CK8 icy ridge is a grey sculpt: its upper slopes are painted snow white and the lower ones cold lilac.
    const frostWorld = place('frost', model('frost'), 'frost');
    frostWorld.updateMatrixWorld(true);
    const frostBox = new THREE.Box3().setFromObject(frostWorld);
    frostWorld.traverse(node => {
      if (!(node instanceof THREE.Mesh)) return;
      const geometry = node.geometry as THREE.BufferGeometry, position = geometry.getAttribute('position') as THREE.BufferAttribute;
      const colour = new Float32Array(position.count * 3), snow = new THREE.Color('#f6f8ff'), rock = new THREE.Color('#7f8fc0'), mix = new THREE.Color(), v = new THREE.Vector3();
      for (let i = 0; i < position.count; i++) {
        v.fromBufferAttribute(position, i).applyMatrix4(node.matrixWorld);
        const up = THREE.MathUtils.clamp((v.y - frostBox.min.y) / Math.max(.01, frostBox.max.y - frostBox.min.y), 0, 1);
        mix.copy(rock).lerp(snow, THREE.MathUtils.smoothstep(up, .22, .5)); colour.set([mix.r, mix.g, mix.b], i * 3);
      }
      geometry.setAttribute('color', new THREE.BufferAttribute(colour, 3));
      node.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 });
    });
    place('castle', model('castle'), 'castle');
    place('tower', model('tower'), 'tower');

    // The waterfall beside the bridge: it pours off a rock ledge (a second cut of the cliff rock) into a pool of spray.
    const bridgeSpot = L.worlds.bridge.at;
    const ledge = fit(cliffSource ? cliffSource.clone(true) : standIn('cliff'), 1.9, 'overlook-fall-ledge');
    ledge.position.set(bridgeSpot[0] + 1.9, 0, bridgeSpot[2] - .6); ledge.rotation.y = -.9;
    ledge.traverse(node => { if (node instanceof THREE.Mesh) { node.castShadow = true; node.receiveShadow = true; } });
    layers.mid.add(ledge); ledge.updateMatrixWorld(true);
    const ledgeBox = new THREE.Box3().setFromObject(ledge);
    const fallHeight = ledgeBox.max.y - .02;
    const fall = new THREE.Mesh(new THREE.PlaneGeometry(.38, 1).translate(0, -.5, 0), new THREE.ShaderMaterial({
      vertexShader: CARD_VERTEX, fragmentShader: FALL_FRAGMENT, transparent: true, depthWrite: false, uniforms: { uTime: { value: 0 } },
    }));
    fall.position.set(ledgeBox.min.x + .35, fallHeight, ledgeBox.max.z - .05); fall.scale.y = fallHeight; fall.name = 'overlook-waterfall'; layers.mid.add(fall);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(.45, 20), paint('#86cde0', { roughness: .15, emissive: new THREE.Color('#4a8aa0'), emissiveIntensity: .3 }));
    pool.rotation.x = -Math.PI / 2; pool.position.set(fall.position.x, .03, fall.position.z + .25); pool.scale.set(1.3, .8, 1); layers.mid.add(pool);

    // ---- Forest and rolling hills: the valley between the worlds is wooded, as in concept A ----
    // An independent hash per channel (a golden-ratio sequence with offsets puts every tree on a few straight lines).
    const golden = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
    const trailPoints = curve.getSpacedPoints(80);
    const clear = (x: number, z: number) => trailPoints.every(p => Math.hypot(p.x - x, p.z - z) > .55)
      && (Object.values(L.worlds) as { at: readonly number[]; size: number }[]).every(spot => Math.hypot(spot.at[0]! - x, spot.at[2]! - z) > spot.size * .62)
      && Math.hypot(ledgeBox.getCenter(new THREE.Vector3()).x - x, ledgeBox.getCenter(new THREE.Vector3()).z - z) > 1.2;
    const PINES = 170;
    const pineGeometry = new THREE.ConeGeometry(.16, .62, 6).translate(0, .38, 0);
    const pineTrunk = new THREE.CylinderGeometry(.03, .04, .12, 5).translate(0, .06, 0);
    const pines = new THREE.InstancedMesh(pineGeometry, paint('#ffffff'), PINES), trunks = new THREE.InstancedMesh(pineTrunk, paint('#6b4a32'), PINES);
    const dummy = new THREE.Object3D(); let placed = 0;
    const pineColour = new THREE.Color();
    for (let i = 0; placed < PINES && i < PINES * 6; i++) {
      const x = -9 + golden(i, 1) * 20, z = -4.2 - golden(i, 2) * 13;
      if (!clear(x, z)) continue;
      const s = (.55 + golden(i, 3) * .5) * (1 + Math.max(0, -z - 6) * .05);
      dummy.position.set(x, 0, z); dummy.scale.set(s, s * (.9 + golden(i, 4) * .4), s); dummy.rotation.y = golden(i, 5) * 6; dummy.updateMatrix();
      pines.setMatrixAt(placed, dummy.matrix); trunks.setMatrixAt(placed, dummy.matrix);
      pineColour.set(golden(i, 6) > .8 ? '#e0703a' : golden(i, 6) > .6 ? '#7aa548' : '#4f8a46'); pines.setColorAt(placed, pineColour);
      placed++;
    }
    pines.count = trunks.count = placed; pines.castShadow = trunks.castShadow = false; pines.receiveShadow = true;
    pines.name = 'overlook-forest'; layers.mid.add(pines, trunks);
    const hillPaint = paint('#79a052', { roughness: 1 });
    [[-8.5, -4.5, 2.6, .55], [7.5, -3.6, 2.2, .45], [-.8, -10.2, 2.4, .4], [4.4, -9.2, 1.8, .35], [-9, -14, 4, .9], [8, -19.5, 4.5, 1.1]].forEach(([x, z, r, h], i) => {
      const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), hillPaint);
      hill.position.set(x!, -.02, z!); hill.scale.set(r!, h!, r! * .75); hill.receiveShadow = true; hill.name = `overlook-hill-${i + 1}`; layers.mid.add(hill);
    });

    // ---- Puffs: volcano smoke, campfire smoke, valley mist bands ----
    const puff = (colour: string, opacity: number, seed: number, w: number, h: number) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({
      vertexShader: CARD_VERTEX, fragmentShader: PUFF_FRAGMENT, transparent: true, depthWrite: false, fog: false,
      uniforms: { uColour: { value: new THREE.Color(colour) }, uOpacity: { value: opacity }, uSeed: { value: seed } },
    }));
    const volcanoTop = new THREE.Vector3(L.worlds.volcano.at[0], L.worlds.volcano.size * .62, L.worlds.volcano.at[2]);
    const smoke = Array.from({ length: still ? 3 : 6 }, (_, i) => { const m = puff(i % 2 ? '#b8a0a8' : '#d4b8b0', .55, i * 1.7, 1.6, 1.6); m.renderOrder = 4; layers.far.add(m); return m; });
    const campAt = new THREE.Vector3(...L.worlds.camp.at);
    const campSmoke = Array.from({ length: still ? 1 : 3 }, (_, i) => { const m = puff('#e8ddd8', .35, i * 3.1, .3, .3); m.renderOrder = 5; layers.mid.add(m); return m; });
    const fireLight = new THREE.PointLight(0xff9a48, 1.6, 2.2, 2); fireLight.position.copy(campAt).add(new THREE.Vector3(.18, .3, .1)); layers.light.add(fireLight);
    const mists = [{ y: .45, z: -9, w: 22, h: 1.3, seed: 2 }, { y: .9, z: -14.5, w: 30, h: 1.7, seed: 5 }, { y: 1.4, z: -20, w: 40, h: 2.2, seed: 8 }]
      .map(({ y, z, w, h, seed }, i) => { const m = puff('#fbe4d8', .38, seed, w, h); m.position.set(0, y, z); m.renderOrder = 3; m.name = `overlook-mist-${i + 1}`; layers.far.add(m); return { m, y, z }; });
    const fallSpray = puff('#ffffff', .55, 4, .7, .4); fallSpray.position.set(fall.position.x, .05, fall.position.z + .05); layers.mid.add(fallSpray);

    // ---- The dragon: circles the Dragon Tower, wings beating ----
    const towerAt = new THREE.Vector3(...L.worlds.tower.at);
    const dragonModel = model('dragon');
    const dragon = fit(dragonModel ?? standIn('dragon'), .95, 'overlook-dragon');
    dragon.traverse(node => { if (node instanceof THREE.Mesh) node.castShadow = false; });
    layers.far.add(dragon);
    const placeDragon = (t: number) => {
      const a = t * .45;
      dragon.position.set(towerAt.x - .6 + Math.cos(a) * 1.7, L.worlds.tower.size * .62 + Math.sin(t * 1.3) * .15, towerAt.z + Math.sin(a) * 1.0);
      dragon.rotation.set(Math.sin(t * 5.5) * .05, -a - Math.PI / 2 + Math.PI, Math.sin(a) * .2);
      dragon.scale.set(1, 1 + Math.sin(t * 6) * .05, 1);
    };
    placeDragon(0);

    // ---- God rays from the sun ----
    const rays = [-.2, -.08, .05, .17].map((tilt, index) => {
      const ray = new THREE.Mesh(new THREE.PlaneGeometry(1.4 + index * .5, 22).translate(0, -11, 0), new THREE.ShaderMaterial({
        vertexShader: CARD_VERTEX, fragmentShader: RAY_FRAGMENT, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
        uniforms: { uColour: { value: new THREE.Color(PAL.ray) }, uStrength: { value: .1 } },
      }));
      ray.position.set(1.5, 9, -22); ray.rotation.set(0, 0, tilt); ray.renderOrder = -7; ray.name = `overlook-ray-${index + 1}`;
      layers.light.add(ray); return ray;
    });

    // ---- Hero: the cliff and Kit on it ----
    const cliff = fit(cliffSource ? cliffSource.clone(true) : standIn('cliff'), L.cliff.size, 'overlook-cliff');
    cliff.rotation.y = L.cliff.yaw;
    cliff.traverse(node => { if (node instanceof THREE.Mesh) { node.castShadow = true; node.receiveShadow = true; } });
    // The ledge's grass top is where Kit stands: lift the cliff until its top meets his feet.
    cliff.position.set(L.cliff.at.x, 0, L.cliff.at.z); cliff.updateMatrixWorld(true);
    const cliffTop = new THREE.Box3().setFromObject(cliff).max.y;
    cliff.position.y = L.kit.at.y - cliffTop + .04;
    layers.hero.add(cliff);
    cliff.updateMatrixWorld(true);
    // Kit stands on the cliff's grass top (measured from the model, so he never floats or sinks).
    const cliffBox = new THREE.Box3().setFromObject(cliff);
    const kitSource = models.get('kit');
    const kit = fit(kitSource?.scene ?? standIn('kit'), L.kit.height, 'overlook-kit', 'height');
    kit.position.set(L.kit.at.x, cliffBox.max.y - .06, L.kit.at.z); kit.rotation.y = Math.PI + L.kit.yaw;
    kit.traverse(node => { if (node instanceof THREE.Mesh) { node.castShadow = true; node.receiveShadow = false; node.frustumCulled = false; } });
    layers.hero.add(kit);
    const mixer = kitSource ? new THREE.AnimationMixer(kitSource.scene) : undefined;
    // The exporter samples every bone into every clip: the cape clip keeps only the cape bones and the body clips leave
    // them out, so the cape keeps blowing while Kit turns (otherwise the two would average each other back to rest).
    const capeTrack = (track: THREE.KeyframeTrack) => /^cape_/.test(track.name);
    const clip = (name: string) => {
      const found = kitSource?.clips.find(entry => entry.name === name);
      if (!found) return undefined;
      const own = found.clone();
      own.tracks = own.tracks.filter(track => name === 'cape' ? capeTrack(track) : !capeTrack(track));
      return own;
    };
    const idleClip = clip('idle'), capeClip = clip('cape'), talkClip = clip('talk');
    const idle = idleClip && mixer?.clipAction(idleClip);
    const cape = capeClip && mixer?.clipAction(capeClip);
    const point = talkClip && mixer?.clipAction(talkClip);
    if (point) { point.setLoop(THREE.LoopOnce, 1); point.clampWhenFinished = true; }
    idle?.play(); cape?.play();
    mixer?.update(still ? 1.3 : 0);

    // ---- Foreground: soft grass and flowers at the bottom corners ----
    const mounds = [
      { x: -2.45, y: 1.2, z: 3.3, w: 1.5, h: .55, seed: 3.1, colour: PAL.mound[0] },
      { x: 2.3, y: 1.05, z: 3.0, w: 1.7, h: .5, seed: 8.4, colour: PAL.mound[1] },
    ].map(({ x, y, z, w, h, seed, colour }, index) => {
      const mound = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), new THREE.ShaderMaterial({
        vertexShader: CARD_VERTEX, fragmentShader: MOUND_FRAGMENT, transparent: true, depthWrite: false, fog: false,
        uniforms: { uColour: { value: new THREE.Color(colour) }, uRim: { value: new THREE.Color(PAL.rim) }, uSeed: { value: seed }, uSoft: { value: .06 }, uSpiky: { value: .55 } },
      }));
      mound.position.set(x, y, z); mound.renderOrder = 20 - index; mound.name = `overlook-fore-${index + 1}`; layers.fore.add(mound);
      return mound;
    });
    const flowers = [[-2.2, 1.45, 3.25, '#a77ad8'], [-1.95, 1.33, 3.3, '#ffffff'], [2.05, 1.3, 3.05, '#c79ae8'], [2.45, 1.38, 3.0, '#fff4d0']].map(([x, y, z, colour]) => {
      const f = new THREE.Mesh(new THREE.CircleGeometry(.07, 8), new THREE.MeshBasicMaterial({ color: colour as string, fog: false, transparent: true, opacity: .9 }));
      f.position.set(x as number, y as number, z as number); f.renderOrder = 22; layers.fore.add(f); return f;
    });

    // ---- Camera (same fixed poster camera and parallax as Mars / HKICO) ----
    const camera = new THREE.PerspectiveCamera(L.fov, 430 / 180, .1, 120);
    const restCamera = new THREE.Vector3(), restRight = new THREE.Vector3(), restUp = new THREE.Vector3();
    const resize = (width: number, height: number) => {
      if (width < 2 || height < 2) return;
      camera.aspect = width / height;
      const wide = THREE.MathUtils.degToRad(L.minHorizontalFov) / 2, tall = THREE.MathUtils.degToRad(L.fov) / 2;
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.max(tall, Math.atan(Math.tan(wide) / camera.aspect)));
      camera.position.copy(L.eye); camera.lookAt(L.target);
      camera.updateMatrixWorld(true); camera.updateProjectionMatrix();
      restCamera.copy(camera.position);
      restRight.setFromMatrixColumn(camera.matrixWorld, 0); restUp.setFromMatrixColumn(camera.matrixWorld, 1);
      // The rays face the camera.
      rays.forEach(ray => { ray.quaternion.copy(camera.quaternion); });
      clouds.forEach(({ cloud }) => cloud.quaternion.copy(camera.quaternion));
    };
    resize(430, 180);
    const leaned = { x: 0, y: 0 };
    const applyLean = () => {
      camera.position.copy(restCamera).addScaledVector(restRight, leaned.x * OVERLOOK_PARALLAX.x).addScaledVector(restUp, leaned.y * OVERLOOK_PARALLAX.y);
      camera.lookAt(L.target); camera.updateMatrixWorld(true);
      host.dataset.lean = `${leaned.x.toFixed(2)},${leaned.y.toFixed(2)}`;
    };
    const facing = (mesh: THREE.Object3D) => mesh.quaternion.copy(camera.quaternion);

    // ---- Talk: Kit turns and raises the sword; the gold light runs to the next world, which glows ----
    let clock = 0;
    const glow = new THREE.PointLight(0xffd36a, 0, 4, 1.6); glow.name = 'overlook-next-glow'; layers.light.add(glow);
    const beacon = puff(PAL.gold, 0, 6, 1, 1); beacon.renderOrder = 6; (beacon.material as THREE.ShaderMaterial).blending = THREE.AdditiveBlending; layers.light.add(beacon);
    applyTalk = () => {
      if (talkTo < 0) return;
      talkSince = clock;
      host.dataset.talk = OVERLOOK_WORLDS[talkTo];
      const spot = L.worlds[OVERLOOK_WORLDS[talkTo]];
      glow.position.set(spot.at[0], spot.size * .6, spot.at[2] + .4);
      beacon.position.set(spot.at[0], spot.size * .55, spot.at[2] + .2); beacon.scale.setScalar(spot.size * 1.4);
      if (point) {
        idle?.fadeOut(.25);
        point.reset().setEffectiveWeight(1).fadeIn(.25).play();
        if (still) mixer?.update(2);
      }
      loop?.wake();
    };
    const paintTalk = (t: number) => {
      const reachEnd = talkTo < 0 ? 0 : L.worlds[OVERLOOK_WORLDS[talkTo]].stop;
      const k = talkTo < 0 ? 0 : still ? 1 : THREE.MathUtils.clamp((t - talkSince - .45) / 1.6, 0, 1);
      trailMaterial.uniforms.uReach!.value = reachEnd * (1 - (1 - k) ** 2);
      trailMaterial.uniforms.uTime!.value = t;
      const arrive = talkTo < 0 ? 0 : still ? 1 : THREE.MathUtils.clamp((t - talkSince - 1.8) / .6, 0, 1);
      const pulse = still ? 1 : .8 + .2 * Math.sin(t * 2.4);
      glow.intensity = 5 * arrive * pulse;
      (beacon.material as THREE.ShaderMaterial).uniforms.uOpacity!.value = .55 * arrive * pulse;
    };

    const tick = (dt: number) => {
      if (ended || paused) return;
      clock += dt;
      const t = clock;
      mixer?.update(still ? 0 : dt);
      paintTalk(t);
      facing(beacon);
      if (still) {
        smoke.forEach((m, i) => { m.position.copy(volcanoTop).add(new THREE.Vector3(i * .25, .6 + i * .7, 0)); m.scale.setScalar(1 + i * .5); facing(m); });
        campSmoke.forEach(m => { m.position.copy(campAt).add(new THREE.Vector3(.18, .5, .1)); facing(m); });
        mists.forEach(({ m }) => facing(m)); facing(fallSpray);
        return;
      }
      placeClouds(t); placeDragon(t);
      (fall.material as THREE.ShaderMaterial).uniforms.uTime!.value = t;
      smoke.forEach((m, i) => {
        const life = ((t * .18 + i / smoke.length) % 1);
        m.position.copy(volcanoTop).add(new THREE.Vector3(Math.sin(i * 2 + t * .3) * .3 + life * .8, .3 + life * 3.2, 0));
        m.scale.setScalar(.6 + life * 2.2); (m.material as THREE.ShaderMaterial).uniforms.uOpacity!.value = .6 * Math.sin(life * Math.PI);
        facing(m);
      });
      campSmoke.forEach((m, i) => {
        const life = ((t * .3 + i / campSmoke.length) % 1);
        m.position.copy(campAt).add(new THREE.Vector3(.18 + life * .12, .3 + life * .9, .1)); m.scale.setScalar(.6 + life * 1.6);
        (m.material as THREE.ShaderMaterial).uniforms.uOpacity!.value = .4 * Math.sin(life * Math.PI); facing(m);
      });
      fireLight.intensity = 1.4 + Math.sin(t * 9) * .2 + Math.sin(t * 13.7) * .15;
      mists.forEach(({ m, y }, i) => { m.position.x = Math.sin(t * .05 + i * 2) * 2.5; m.position.y = y + Math.sin(t * .2 + i) * .08; facing(m); });
      facing(fallSpray); (fallSpray.material as THREE.ShaderMaterial).uniforms.uOpacity!.value = .45 + Math.sin(t * 3) * .1;
      rays.forEach((ray, index) => { (ray.material as THREE.ShaderMaterial).uniforms.uStrength!.value = .12 + .08 * Math.sin(t * (.21 + index * .05) + index * 1.9); });
      mounds.forEach((mound, index) => { mound.rotation.z = Math.sin(t * .9 + index) * .02; });
      flowers.forEach((flower, index) => { flower.position.y += Math.sin(t * 1.7 + index) * .0004; });
      const sway = { x: Math.sin(t * Math.PI * 2 / IDLE_SWAY.period) * IDLE_SWAY.x, y: Math.sin(t * Math.PI * 4 / IDLE_SWAY.period) * IDLE_SWAY.y };
      const follow = 1 - Math.exp(-dt * OVERLOOK_PARALLAX.follow);
      leaned.x += (THREE.MathUtils.clamp(lean.x + sway.x, -1, 1) - leaned.x) * follow;
      leaned.y += (THREE.MathUtils.clamp(lean.y + sway.y, -1, 1) - leaned.y) * follow;
      applyLean();
    };
    tick(0);
    if (talkTo >= 0) applyTalk();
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
    if (!still && !paused) loop.idle(tick);
    else tick(0);
    loop.probe();
  };

  void (async () => {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const models = new Map<string, { scene: THREE.Object3D; clips: THREE.AnimationClip[] }>();
    // A missing or broken model is not a failure: its stand-in is drawn instead.
    await Promise.all(Object.entries(OVERLOOK_MODELS).map(async ([role, url]) => {
      try {
        const response = await fetch(url, { signal: abort.signal, credentials: 'omit' });
        if (!response.ok) return;
        const gltf = await loader.parseAsync(await response.arrayBuffer(), new URL('.', new URL(url, document.baseURI)).href);
        if (ended) { disposeModels([gltf.scene]); return; }
        parsed.push(gltf.scene); models.set(role, { scene: gltf.scene, clips: gltf.animations });
      } catch { /* stand-in */ }
    }));
    if (ended || !renderer) return;
    // AI-made models often carry a metal map; with no environment to reflect, metal reads black (Kit's helmet). Keep
    // them mostly diffuse so the sun and sky light them.
    models.forEach(({ scene: root }) => root.traverse(node => {
      if (!(node instanceof THREE.Mesh)) return;
      for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
        if (material instanceof THREE.MeshStandardMaterial) { material.metalness = Math.min(material.metalness, .25); material.metalnessMap = null; material.roughness = Math.max(material.roughness, .5); material.needsUpdate = true; }
      }
    }));
    try { build(models, renderer); } catch { fallback(); }
  })();

  return {
    talk(next) {
      if (ended) return;
      talkTo = THREE.MathUtils.clamp(Math.round(next), 0, OVERLOOK_WORLDS.length - 1);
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
