// Director r5 (Owner #10762 "CK, Mars, HKICO banners as true layered Wallpaper Engine scenes"): the Mars and HKICO Lobby
// banners on the Coding Knight recipe (bannerWallpaper.ts): one fixed eye-level poster camera, at least four layers that
// slide past each other with the pointer, the phone's tilt or a slow idle sway, particles and moving light, and a Talk
// beat. Mars is the Owner-chosen A Basecamp: a rust-orange sky with a far dust storm, mesas, the habitat dome with its
// signal mast and slow status lights, and the Rover as the hero in front, red dust drifting past. HKICO (no approved
// design yet, Lantern Isles theme) is the exam island in the morning: the exam hall on its plinth, flags, soft sun rays,
// and practice sheets and leaves blowing across.
//
// The hero models are project-owned Tripo image-to-3D models from our own concept images (evidence/r5-asset-register);
// while one is missing or fails, a built-in stand-in of the same shape and colour is drawn, so the banner never waits.
// Reduced motion and Lite use still pictures rendered from this same scene (render-course-wallpaper.mjs).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { WALLPAPER_FRAME_MS, antialiasFor, createRenderLoop, type RenderLoop, type Tier } from '@algorithmics/stage3d';
import { disposeModels } from '../../auth/journey/models';
import { CARD_VERTEX, CLOUD_FRAGMENT, MOUND_FRAGMENT, NOISE, RAY_FRAGMENT, ridgeShape } from './bannerWallpaper';
import type { BannerState } from './bannerScene';

export type CourseWallpaperKey = 'mars' | 'hkico';
export type CourseWallpaper = {
  /** Talk: one beat further (Mars: the base lights its beacons and the Rover's mast looks up; HKICO: the hall's lanterns). */
  talk(step: number): void;
  setPaused(paused: boolean): void;
  dispose(): void;
};

const modelUrl = (name: string) => `${import.meta.env.BASE_URL}course-wallpaper/${name}.glb`;
export const COURSE_WALLPAPER_MODELS: Record<CourseWallpaperKey, Record<string, string>> = {
  mars: { hero: modelUrl('mars-rover'), home: modelUrl('mars-dome') },
  hkico: { home: modelUrl('hkico-hall') },
};
export const COURSE_WALLPAPER_STEPS: Record<CourseWallpaperKey, number> = { mars: 3, hkico: 3 };
export const COURSE_WALLPAPER_TIMEOUT_MS = 20_000;
/** Same feel as the Coding Knight banner: travel at the screen edge (board units) and how fast the view follows. */
export const COURSE_PARALLAX = { x: .34, y: .1, follow: 2.2 } as const;
const IDLE_SWAY = { x: .55, y: .3, period: 16 } as const;

type Palette = {
  zenith: string; band: string; horizon: string; sun: string; sunDir: [number, number, number];
  ridges: [string, string]; ground: string; groundFar: string; cloudTop: string; cloudUnder: string;
  ray: string; mound: [string, string, string]; rim: string; haze: string; key: string; keyPower: number;
  ambientSky: string; ambientGround: string; ambient: number; dust: string; dust2: string;
};
const PALETTES: Record<CourseWallpaperKey, Palette> = {
  // A Basecamp: butterscotch to rust sky, a pale low sun at the right, the storm a dark band on the left horizon.
  mars: {
    zenith: '#5b2a2e', band: '#b4553a', horizon: '#f0a76a', sun: '#ffe2b8', sunDir: [.75, .16, -1],
    ridges: ['#b45a3c', '#8a3a2b'], ground: '#b8603f', groundFar: '#c9744c', cloudTop: '#f1b48a', cloudUnder: '#a5523d',
    // Foreground mounds halfway to the haze (r5b, QA baa6987: the near rocks at the bottom right read as dark lumps).
    ray: '#ffd2a0', mound: ['#9b5a42', '#a25c43', '#92563f'], rim: '#e8885a', haze: '#d98a62', key: '#ffd8b0', keyPower: 2.3,
    ambientSky: '#ffc8a6', ambientGround: '#6b3226', ambient: 1.15, dust: '#e0805a', dust2: '#ffb38a',
  },
  // Exam island morning: pale blue sky, peach horizon, soft gold sun at the back left, green-gold hills.
  hkico: {
    zenith: '#5d8fd0', band: '#a8c8ec', horizon: '#ffe0b8', sun: '#fff1cc', sunDir: [-.8, .2, -1],
    ridges: ['#a9c6c9', '#86ab98'], ground: '#8fb66a', groundFar: '#7fb8cc', cloudTop: '#ffffff', cloudUnder: '#c9d6ea',
    ray: '#fff0c4', mound: ['#3f6a40', '#355c38', '#5a7a46'], rim: '#ffe3a0', haze: '#cfe0ee', key: '#fff0d6', keyPower: 2.6,
    ambientSky: '#e6f0ff', ambientGround: '#6c8a52', ambient: 1.3, dust: '#fffaf0', dust2: '#f2c66a',
  },
};

const SKY_FRAGMENT = /* glsl */`
uniform vec3 uZenith; uniform vec3 uBand; uniform vec3 uHorizon; uniform vec3 uSun; uniform vec3 uSunDir; uniform float uTime;
uniform float uStorm;
varying vec3 vDir;
${NOISE}
void main() {
  vec3 d = normalize(vDir);
  float h = clamp(d.y, -0.2, 1.0);
  vec3 colour = mix(uHorizon, uBand, smoothstep(0.02, 0.24, h));
  colour = mix(colour, uZenith, smoothstep(0.22, 0.7, h));
  float toward = max(0.0, dot(d, normalize(uSunDir)));
  colour += uSun * (pow(toward, 8.0) * 0.5 + pow(toward, 90.0) * 0.9);
  // Mars: a far dust storm, a dark rolling band low on the left horizon that churns slowly.
  if (uStorm > 0.0) {
    float az = atan(d.x, -d.z);
    float churn = noise2(vec2(az * 6.0 + uTime * 0.05, h * 14.0 - uTime * 0.08)) * 0.6 + noise2(vec2(az * 15.0 - uTime * 0.07, h * 30.0)) * 0.4;
    float band = smoothstep(0.42 + churn * 0.18, 0.1, h) * smoothstep(0.9, -0.2, az);
    vec3 storm = mix(vec3(0.3, 0.12, 0.09), vec3(0.62, 0.3, 0.2), churn);
    colour = mix(colour, storm, band * uStorm * (0.65 + 0.35 * churn));
  }
  gl_FragColor = vec4(colour, 1.0);
  #include <colorspace_fragment>
}`;
const SKY_VERTEX = /* glsl */`
varying vec3 vDir;
void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

/** Scale `object` so its largest side is `size`, its foot at the wrapper's origin. */
function fit(object: THREE.Object3D, size: number, name: string) {
  object.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(object);
  const centre = bounds.getCenter(new THREE.Vector3());
  const range = bounds.getSize(new THREE.Vector3());
  const scale = size / Math.max(range.x, range.y, range.z, 1e-6);
  object.scale.multiplyScalar(scale);
  object.position.sub(new THREE.Vector3(centre.x, bounds.min.y, centre.z).multiplyScalar(scale));
  object.traverse(node => { if (node instanceof THREE.Mesh) node.castShadow = node.receiveShadow = true; });
  const wrapper = new THREE.Group().add(object);
  wrapper.name = name;
  return wrapper;
}

const paint = (colour: string, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color: colour, roughness: .85, ...extra });

/** Stand-in Rover (shown until the Tripo model loads or when it is missing): cream body, rust panels, six wheels, mast eyes. */
export function standInRover() {
  const rover = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(.9, .32, .6), paint('#f1e4cc')); body.position.y = .42;
  const panel = new THREE.Mesh(new THREE.BoxGeometry(.8, .04, .5), paint('#3a4f7a', { metalness: .3, roughness: .4 })); panel.position.y = .6;
  const side = new THREE.Mesh(new THREE.BoxGeometry(.92, .12, .62), paint('#c25b35')); side.position.y = .3;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(.03, .04, .42, 8), paint('#e9dcc4')); mast.position.set(.3, .82, 0);
  const head = new THREE.Mesh(new THREE.BoxGeometry(.24, .12, .14), paint('#f1e4cc')); head.position.set(.3, 1.06, 0);
  rover.add(body, panel, side, mast, head);
  for (const x of [-.32, 0, .32]) for (const z of [-.34, .34]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, .1, 14), paint('#6b3b2a'));
    wheel.rotation.x = Math.PI / 2; wheel.position.set(x, .14, z); rover.add(wheel);
  }
  return rover;
}
/** Stand-in habitat dome with an airlock, a mast and its beacon. */
export function standInDome() {
  const dome = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.SphereGeometry(.7, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), paint('#efe1c4'));
  const lock = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .5, 14), paint('#e3d2b0')); lock.rotation.z = Math.PI / 2; lock.position.set(.75, .22, .1);
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(.95, 1.05, .12, 10), paint('#9c4a30')); pad.position.y = -.06;
  dome.add(shell, lock, pad);
  return dome;
}
/** Stand-in exam hall: a stone plinth, a timber hall and a curved teal roof. */
export function standInHall() {
  const hall = new THREE.Group();
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.08, .3, 16), paint('#c9bda3')); plinth.position.y = .15;
  const grass = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, .04, 16), paint('#86ad5c')); grass.position.y = .31;
  const walls = new THREE.Mesh(new THREE.BoxGeometry(1, .7, .8), paint('#efe3cb')); walls.position.y = .68;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(.95, .45, 4), paint('#3f8c8a')); roof.position.y = 1.25; roof.rotation.y = Math.PI / 4;
  hall.add(plinth, grass, walls, roof);
  return hall;
}

type Layout = {
  eye: THREE.Vector3; target: THREE.Vector3; fov: number; minHorizontalFov: number;
  hero?: { at: THREE.Vector2; size: number; yaw: number }; home: { at: THREE.Vector2; size: number; yaw: number };
  mast?: { at: THREE.Vector2; height: number }; flags: THREE.Vector2[]; lights: THREE.Vector3[];
};
const LAYOUTS: Record<CourseWallpaperKey, Layout> = {
  // Eye level a little above the Rover's mast, from the near right; the dome sits back left with its mast, the storm
  // rolls on the far left horizon behind it.
  mars: {
    eye: new THREE.Vector3(2.3, 1.15, 5.4), target: new THREE.Vector3(-.6, .75, -1.8), fov: 32, minHorizontalFov: 58,
    hero: { at: new THREE.Vector2(1.75, 2.25), size: 1.5, yaw: -.75 },
    home: { at: new THREE.Vector2(-1.55, -.95), size: 2.7, yaw: -.15 },
    flags: [],
    lights: [new THREE.Vector3(-.4, .55, -.3), new THREE.Vector3(-1.55, 1.25, .2), new THREE.Vector3(-2.7, .55, -.4)],
  },
  // The hall stands centre left on its plinth up a gentle rise; the path of practice sheets leads to it from the near right.
  hkico: {
    eye: new THREE.Vector3(2.4, 1.25, 5.6), target: new THREE.Vector3(-.5, .95, -1.6), fov: 32, minHorizontalFov: 58,
    home: { at: new THREE.Vector2(-.25, -.55), size: 3.3, yaw: -.4 },
    flags: [new THREE.Vector2(1.7, -2.1), new THREE.Vector2(-3.1, -1.7)],
    lights: [new THREE.Vector3(-.95, 1.6, .15), new THREE.Vector3(-.2, 1.6, .35), new THREE.Vector3(.45, 1.1, .9)],
  },
};

export function mountCourseWallpaper(host: HTMLElement, key: CourseWallpaperKey, init: { still: boolean },
  cb: { onState(state: BannerState): void }): CourseWallpaper {
  const { still } = init;
  const palette = PALETTES[key], layout = LAYOUTS[key];
  let state: BannerState = 'loading', ended = false, paused = false, talked = 0;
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
    renderer = new THREE.WebGLRenderer({ canvas, antialias: antialiasFor(), alpha: false, powerPreference: 'low-power' });
  } catch {
    fallback();
    return { talk: () => {}, setPaused: () => {}, dispose: teardown };
  }
  timer = setTimeout(() => { if (state === 'loading') fallback(); }, COURSE_WALLPAPER_TIMEOUT_MS);

  const build = (models: Map<string, THREE.Object3D>, surface: THREE.WebGLRenderer) => {
    surface.toneMapping = THREE.ACESFilmicToneMapping;
    surface.toneMappingExposure = 1.05;
    surface.shadowMap.enabled = true;
    surface.shadowMap.type = THREE.PCFShadowMap;
    const haze = new THREE.Color(palette.haze);
    scene.background = haze.clone();
    scene.fog = new THREE.Fog(haze, 10, 34);

    const layers = { far: new THREE.Group(), mid: new THREE.Group(), hero: new THREE.Group(), fore: new THREE.Group(), light: new THREE.Group() };
    Object.entries(layers).forEach(([name, group]) => { group.name = `wallpaper-layer-${name}`; scene.add(group); });

    const view = new THREE.Vector3().subVectors(layout.target, layout.eye).setY(0).normalize();
    const yaw = Math.atan2(-view.x, -view.z);
    const across = new THREE.Vector3(-view.z, 0, view.x);
    const into = (ahead: number, side: number, y: number) => layout.eye.clone().addScaledVector(view, ahead).addScaledVector(across, side).setY(y);

    // ---- Light ----
    const sunDir = new THREE.Vector3(...palette.sunDir).normalize();
    const sun = new THREE.DirectionalLight(palette.key, palette.keyPower);
    sun.name = 'wallpaper-sun';
    sun.position.copy(sunDir).multiplyScalar(-1).setY(6).add(new THREE.Vector3(0, 0, 4));
    sun.target.position.set(0, 0, 0);
    sun.castShadow = true;
    sun.shadow.mapSize.set(512, 512);
    Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 3, bottom: -3, near: .5, far: 18 });
    sun.shadow.normalBias = .035;
    // One shadow pass when something changes, not one per frame: the scene's casters only sway a little.
    sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true;
    const ambient = new THREE.HemisphereLight(palette.ambientSky, palette.ambientGround, palette.ambient);
    const rim = new THREE.DirectionalLight(palette.sun, .7); rim.position.set(-3, 2.5, -5);
    scene.add(sun, sun.target, ambient, rim);

    // ---- Far: sky (storm on Mars), clouds, two ridges ----
    const skyMaterial = new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX, fragmentShader: SKY_FRAGMENT, side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        uZenith: { value: new THREE.Color(palette.zenith) }, uBand: { value: new THREE.Color(palette.band) },
        uHorizon: { value: new THREE.Color(palette.horizon) }, uSun: { value: new THREE.Color(palette.sun) },
        uSunDir: { value: sunDir.clone().setY(Math.abs(sunDir.y)) }, uTime: { value: 0 }, uStorm: { value: key === 'mars' ? 1 : 0 },
      },
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(45, 32, 16), skyMaterial);
    sky.name = 'wallpaper-sky'; sky.position.copy(layout.eye); sky.renderOrder = -10; sky.frustumCulled = false;
    scene.add(sky);
    [{ ahead: 30, low: .6, high: key === 'mars' ? 3.8 : 2.6, seed: key === 'mars' ? 11 : 23 }, { ahead: 21, low: .2, high: key === 'mars' ? 2.2 : 1.6, seed: key === 'mars' ? 41 : 57 }]
      .forEach(({ ahead, low, high, seed }, index) => {
        const ridge = new THREE.Mesh(ridgeShape(seed, 70, low, high), new THREE.MeshBasicMaterial({ color: palette.ridges[index], fog: false }));
        ridge.name = `wallpaper-ridge-${index + 1}`; ridge.position.copy(into(ahead, 0, -1.1)); ridge.rotation.y = yaw; ridge.renderOrder = -9 + index;
        layers.far.add(ridge);
      });
    const clouds = (key === 'mars'
      ? [{ ahead: 34, side: -6, y: 6.2, w: 14, h: 1.3, seed: 2.2, speed: .5 }, { ahead: 36, side: 12, y: 7.4, w: 12, h: 1.1, seed: 5.1, speed: .36 }]
      : [{ ahead: 34, side: -9, y: 5.6, w: 11, h: 1.9, seed: 1.3, speed: .4 }, { ahead: 36, side: 7, y: 7.2, w: 14, h: 2.1, seed: 4.1, speed: .3 },
        { ahead: 32, side: 17, y: 4.9, w: 9, h: 1.5, seed: 7.7, speed: .55 }]
    ).map(({ ahead, side, y, w, h, seed, speed }, index) => {
      const cloud = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({
        vertexShader: CARD_VERTEX, fragmentShader: CLOUD_FRAGMENT, transparent: true, depthWrite: false, fog: false,
        uniforms: { uTop: { value: new THREE.Color(palette.cloudTop) }, uUnder: { value: new THREE.Color(palette.cloudUnder) }, uSeed: { value: seed }, uOpacity: { value: key === 'mars' ? .5 : .85 } },
      }));
      cloud.name = `wallpaper-cloud-${index + 1}`; cloud.rotation.y = yaw; cloud.renderOrder = -8;
      layers.far.add(cloud);
      return { cloud, ahead, side, y, speed };
    });
    const placeClouds = (t: number) => clouds.forEach(({ cloud, ahead, side, y, speed }) => {
      cloud.position.copy(into(ahead, ((side + t * speed + 30) % 60 + 60) % 60 - 30, y));
    });
    placeClouds(0);

    // ---- Mid: the ground, the home (dome / hall), the mast, boulders, flags ----
    const ground = new THREE.Mesh(new THREE.CircleGeometry(30, 48), paint(palette.ground, { roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.name = 'wallpaper-ground';
    // A gentle rise behind (vertex height by distance), so the horizon is not a ruler-straight line.
    const groundPosition = ground.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < groundPosition.count; i++) {
      const x = groundPosition.getX(i), y = groundPosition.getY(i);
      groundPosition.setZ(i, Math.max(0, -y - 3) * .05 + Math.sin(x * .7) * Math.cos(y * .5) * .05);
    }
    ground.geometry.computeVertexNormals();
    layers.mid.add(ground);
    const groundFar = new THREE.Mesh(new THREE.PlaneGeometry(80, 1.6), new THREE.MeshBasicMaterial({ color: palette.groundFar, fog: false }));
    groundFar.position.copy(into(19, 0, -.55)); groundFar.rotation.y = yaw; groundFar.name = 'wallpaper-ground-far';
    layers.far.add(groundFar);

    const stand = (object: THREE.Object3D, at: THREE.Vector2, parent: THREE.Object3D) => { object.position.set(at.x, 0, at.y); parent.add(object); return object; };
    const home = stand(fit(models.get('home') ?? (key === 'mars' ? standInDome() : standInHall()), layout.home.size, 'wallpaper-home'), layout.home.at, layers.mid);
    home.rotation.y = layout.home.yaw;
    const hero = layout.hero ? stand(fit(models.get('hero') ?? standInRover(), layout.hero.size, 'wallpaper-hero'), layout.hero.at, layers.hero) : undefined;
    if (hero && layout.hero) hero.rotation.y = layout.hero.yaw;

    // Boulders scattered on the ground (Mars: rust rocks; HKICO: stepping stones up to the hall).
    // Mars (r5b, QA baa6987): the boulders sit near the ground's rust with a little haze glow, so the near right ones
    // read as soft rocks, not dark lumps.
    const rockPaint = key === 'mars' ? paint('#b0603f', { emissive: new THREE.Color(palette.haze), emissiveIntensity: .18 }) : paint('#b9ad95');
    const rocks: [number, number, number][] = key === 'mars'
      ? [[-.4, 1.4, .22], [2.9, .4, .3], [-3.2, 1.1, .4], [.6, -.2, .14], [-2.2, 2.5, .18], [3.6, -1.6, .5]]
      : [[.95, 1.7, .16], [.55, 1.05, .15], [.15, .45, .14], [-.2, -.05, .13], [3.4, -1.2, .4], [-3.3, -.4, .45]];
    rocks.forEach(([x, z, size], index) => {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(size, 0), rockPaint);
      rock.position.set(x, size * (key === 'hkico' && index < 4 ? .15 : .45), z); rock.scale.y = key === 'hkico' && index < 4 ? .3 : .65;
      rock.rotation.set(index, index * 2.1, 0); rock.castShadow = rock.receiveShadow = true; layers.mid.add(rock);
    });

    // Mars: the signal mast with a dish that turns slowly and a red beacon that pulses (never a fast blink).
    let dish: THREE.Object3D | undefined;
    const beaconPaint = new THREE.MeshStandardMaterial({ color: '#ff5a3d', emissive: new THREE.Color('#ff3a1d'), emissiveIntensity: 1.2 });
    if (layout.mast) {
      const mast = new THREE.Group(); mast.name = 'wallpaper-mast';
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(.03, .05, layout.mast.height, 8), paint('#e8dcc6', { metalness: .3 }));
      pole.position.y = layout.mast.height / 2;
      dish = new THREE.Group(); dish.position.y = layout.mast.height * .78;
      const plate = new THREE.Mesh(new THREE.SphereGeometry(.26, 16, 6, 0, Math.PI * 2, 0, Math.PI / 3.2), paint('#f3ead8', { side: THREE.DoubleSide }));
      plate.rotation.x = Math.PI / 2.4; plate.position.z = .08; dish.add(plate);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(.06, 10, 8), beaconPaint); beacon.position.y = layout.mast.height + .05;
      mast.add(pole, dish, beacon); mast.position.set(layout.mast.at.x, 0, layout.mast.at.y); layers.mid.add(mast);
    }

    // HKICO: tall cloth banners on poles, rippling in the morning wind.
    const flags = layout.flags.map((at, index) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(.025, .03, 1.8, 8), paint('#7a5232'));
      pole.position.set(at.x, .9, at.y); layers.mid.add(pole);
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(.42, .95, 10, 6).translate(.21, 0, 0), paint(index ? '#e9c14f' : '#d9503f', { side: THREE.DoubleSide, roughness: .9 }));
      cloth.position.set(at.x + .03, 1.28, at.y); cloth.rotation.y = yaw + (index ? .35 : -.35); cloth.castShadow = true; layers.mid.add(cloth);
      const rest = Float32Array.from((cloth.geometry.getAttribute('position') as THREE.BufferAttribute).array as ArrayLike<number>);
      return { cloth, rest };
    });
    const waveFlags = (t: number) => flags.forEach(({ cloth, rest }, index) => {
      const position = cloth.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < position.count; i++) {
        const along = rest[i * 3]! / .42;
        position.setZ(i, rest[i * 3 + 2]! + Math.sin(along * 5 - t * 3.2 + index) * .05 * along);
      }
      position.needsUpdate = true;
    });

    // Status lights (Mars: dome windows and the airlock; HKICO: the hall's paper lanterns). Dim at rest, Talk lights them.
    const lights = layout.lights.map((at, index) => {
      const glow = new THREE.PointLight(key === 'mars' ? 0xffa45a : 0xffc070, 0, 3.2, 2);
      glow.position.copy(at); glow.name = `wallpaper-light-${index + 1}`; layers.light.add(glow);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(.05, 10, 8), new THREE.MeshBasicMaterial({ color: key === 'mars' ? '#ffb36a' : '#ffd08a', transparent: true, opacity: .25 }));
      bulb.position.copy(at); layers.light.add(bulb);
      return { glow, bulb, on: 0, since: 0 };
    });

    // ---- Light layer: god rays ----
    const rayRoot = key === 'mars' ? into(11, 7, 3.4) : into(10, -7.5, 3.8);
    const rays = [-.3, -.15, 0, .14].map((tilt, index) => {
      const ray = new THREE.Mesh(new THREE.PlaneGeometry(.7 + index * .35, 12).translate(0, -6, 0), new THREE.ShaderMaterial({
        vertexShader: CARD_VERTEX, fragmentShader: RAY_FRAGMENT, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
        uniforms: { uColour: { value: new THREE.Color(palette.ray) }, uStrength: { value: .14 } },
      }));
      ray.name = `wallpaper-ray-${index + 1}`; ray.position.copy(rayRoot); ray.rotation.set(0, yaw, (key === 'mars' ? -1.15 : 1.15) + tilt); ray.renderOrder = -7;
      layers.light.add(ray);
      return ray;
    });

    // ---- Foreground: soft out-of-focus rocks / shrubs at the bottom corners ----
    // Mars blurs its edges more, like the CK banner's out-of-focus frame (r5b); HKICO keeps its approved edges.
    const blur = key === 'mars' ? 2.4 : 1;
    const mounds = [
      { ahead: 1.6, side: -.95, drop: .82, w: .85, h: .42, seed: 3.1, soft: .025, spiky: key === 'hkico' ? .5 : 0 },
      { ahead: 1.8, side: 1.25, drop: .86, w: .7, h: .4, seed: 8.4, soft: .035, spiky: key === 'hkico' ? .6 : 0 },
      { ahead: 2.4, side: 1.4, drop: .95, w: 1.1, h: .45, seed: 5.6, soft: .03, spiky: 0 },
    ].map(({ ahead, side, drop, w, h, seed, soft, spiky }, index) => {
      const mound = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), new THREE.ShaderMaterial({
        vertexShader: CARD_VERTEX, fragmentShader: MOUND_FRAGMENT, transparent: true, depthWrite: false, fog: false,
        uniforms: { uColour: { value: new THREE.Color(palette.mound[index]) }, uRim: { value: new THREE.Color(palette.rim) }, uSeed: { value: seed }, uSoft: { value: soft * blur }, uSpiky: { value: spiky } },
      }));
      mound.name = `wallpaper-fore-${index + 1}`; mound.position.copy(into(ahead, side, layout.eye.y - drop)); mound.rotation.y = yaw; mound.renderOrder = 20 - index;
      layers.fore.add(mound);
      return { mound, spiky };
    });

    // ---- Particles (none when still): Mars red dust, HKICO paper sheets and leaves ----
    const golden = (i: number, k: number) => (i * .6180339 + k * .3819660) % 1;
    const DUST = still ? 0 : key === 'mars' ? 70 : 26;
    const dustPositions = new Float32Array(Math.max(1, DUST) * 3), dustColours = new Float32Array(Math.max(1, DUST) * 3);
    const dustGeometry = new THREE.BufferGeometry();
    dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    dustGeometry.setAttribute('color', new THREE.BufferAttribute(dustColours, 3));
    const dust = new THREE.Points(dustGeometry, new THREE.PointsMaterial({ size: key === 'mars' ? .045 : .03, vertexColors: true, transparent: true, opacity: .8, depthWrite: false, fog: false }));
    dust.name = 'wallpaper-dust'; dust.frustumCulled = false; dust.visible = DUST > 0;
    layers.fore.add(dust);
    const dustA = new THREE.Color(palette.dust), dustB = new THREE.Color(palette.dust2);
    for (let i = 0; i < DUST; i++) { const c = golden(i, 6) > .5 ? dustA : dustB; dustColours.set([c.r, c.g, c.b], i * 3); }
    // HKICO: paper sheets (small white cards) tumbling across on the breeze.
    const SHEETS = still || key !== 'hkico' ? 0 : 9;
    const sheetPaint = new THREE.MeshStandardMaterial({ color: '#fffaf0', side: THREE.DoubleSide, roughness: .9 });
    const leafPaint = new THREE.MeshStandardMaterial({ color: '#d9a43a', side: THREE.DoubleSide, roughness: .9 });
    const sheets = Array.from({ length: SHEETS }, (_, i) => {
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(i % 3 === 2 ? .07 : .12, i % 3 === 2 ? .045 : .16), i % 3 === 2 ? leafPaint : sheetPaint);
      sheet.name = `wallpaper-sheet-${i + 1}`; layers.light.add(sheet); return sheet;
    });
    const blow = (t: number) => {
      for (let i = 0; i < DUST; i++) {
        const a = golden(i, 0), b = golden(i, 1), c = golden(i, 2);
        const travel = (a + t * (key === 'mars' ? .05 + c * .05 : .02 + c * .02)) % 1;
        dustPositions[i * 3] = 4 - travel * 9;
        dustPositions[i * 3 + 1] = .08 + b * (key === 'mars' ? 1.6 : 2.2) + Math.sin(t * 1.1 + i) * .06;
        dustPositions[i * 3 + 2] = -2.5 + c * 5.5 + Math.sin(t * .6 + i * 2.1) * .1;
      }
      if (DUST) dustGeometry.attributes.position!.needsUpdate = true;
      sheets.forEach((sheet, i) => {
        const travel = (golden(i, 3) + t * (.045 + golden(i, 4) * .03)) % 1;
        sheet.position.set(3.8 - travel * 8.5, .25 + golden(i, 5) * 1.8 + Math.sin(t * 1.4 + i * 2) * .18, -1.6 + golden(i, 7) * 4.4);
        sheet.rotation.set(t * (1.1 + golden(i, 8)) + i, t * .7 + i * 2, Math.sin(t * 1.7 + i) * .8);
      });
    };
    blow(0);

    // ---- Camera ----
    const camera = new THREE.PerspectiveCamera(layout.fov, 430 / 180, .1, 80);
    const restCamera = new THREE.Vector3(), restRight = new THREE.Vector3(), restUp = new THREE.Vector3();
    const resize = (width: number, height: number) => {
      if (width < 2 || height < 2) return;
      camera.aspect = width / height;
      const wide = THREE.MathUtils.degToRad(layout.minHorizontalFov) / 2, tall = THREE.MathUtils.degToRad(layout.fov) / 2;
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.max(tall, Math.atan(Math.tan(wide) / camera.aspect)));
      camera.position.copy(layout.eye); camera.lookAt(layout.target);
      camera.updateMatrixWorld(true); camera.updateProjectionMatrix();
      restCamera.copy(camera.position);
      restRight.setFromMatrixColumn(camera.matrixWorld, 0); restUp.setFromMatrixColumn(camera.matrixWorld, 1);
    };
    resize(430, 180);
    const leaned = { x: 0, y: 0 };
    const applyLean = () => {
      camera.position.copy(restCamera).addScaledVector(restRight, leaned.x * COURSE_PARALLAX.x).addScaledVector(restUp, leaned.y * COURSE_PARALLAX.y);
      camera.lookAt(layout.target); camera.updateMatrixWorld(true);
      host.dataset.lean = `${leaned.x.toFixed(2)},${leaned.y.toFixed(2)}`;
    };

    // ---- Talk beats: each press lights one more status light / lantern; the last one lights the whole scene warmer ----
    let clock = 0;
    const heroRest = hero ? { y: hero.position.y, yaw: hero.rotation.y } : undefined;
    applyTalk = () => {
      lights.forEach((light, index) => { if (index < talked && !light.on) { light.on = 1; light.since = clock; } });
      host.dataset.talk = String(talked);
      paintLights(clock);
      loop?.wake();
    };
    const paintLights = (t: number) => {
      lights.forEach((light, index) => {
        const rise = light.on ? still ? 1 : Math.min(1, (t - light.since) / .42) : 0;
        // At rest every light breathes dimly (status lights blinking slowly, 3-5 s); a lit one burns steady.
        const idle = still ? .25 : .18 + .12 * Math.max(0, Math.sin(t * (1.3 + index * .35) + index * 2));
        light.glow.intensity = 2.6 * rise + idle * .8;
        (light.bulb.material as THREE.MeshBasicMaterial).opacity = Math.min(1, .25 + idle + rise * .75);
      });
      const done = talked >= lights.length ? 1 : 0;
      beaconPaint.emissiveIntensity = still ? 1.2 : .6 + .9 * Math.max(0, Math.sin(t * 1.6)) ** 2 + done * .6;
    };

    const tick = (dt: number) => {
      if (ended || paused) return;
      clock += dt;
      const t = clock;
      paintLights(t);
      if (still) return;
      skyMaterial.uniforms.uTime!.value = t;
      placeClouds(t);
      rays.forEach((ray, index) => { (ray.material as THREE.ShaderMaterial).uniforms.uStrength!.value = .2 + .12 * Math.sin(t * (.21 + index * .05) + index * 1.9); });
      mounds.forEach(({ mound, spiky }, index) => { mound.rotation.z = spiky ? Math.sin(t * .9 + index) * .025 : 0; });
      waveFlags(t);
      blow(t);
      if (dish) dish.rotation.y = t * .35;
      if (hero && heroRest) {
        // The Rover idles: its body bobs a little on its suspension and it turns a few degrees, looking around.
        hero.position.y = heroRest.y + Math.sin(t * 2.1) * .006;
        hero.rotation.y = heroRest.yaw + Math.sin(t * .4) * .06 + (talked ? Math.sin(Math.min(1, (t % 9) / 1.2) * Math.PI) * .05 : 0);
      }
      sun.intensity = palette.keyPower * (1 + Math.sin(t * .45) * .05);
      const sway = { x: Math.sin(t * Math.PI * 2 / IDLE_SWAY.period) * IDLE_SWAY.x, y: Math.sin(t * Math.PI * 4 / IDLE_SWAY.period) * IDLE_SWAY.y };
      const follow = 1 - Math.exp(-dt * COURSE_PARALLAX.follow);
      leaned.x += (THREE.MathUtils.clamp(lean.x + sway.x, -1, 1) - leaned.x) * follow;
      leaned.y += (THREE.MathUtils.clamp(lean.y + sway.y, -1, 1) - leaned.y) * follow;
      applyLean();
    };
    paintLights(0);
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
      // As the Coding Knight banner (HARBOR-10328): a Lite measurement (the warm-up frames of a fresh scene can measure Lite
      // on a capable PC) only draws less; only a real context loss falls back to the still picture.
      onLost: reason => {
        if (ended) return;
        // Director QA c93f413 item 5: still under 30 fps after the warm-up: the still picture of this scene.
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
    const models = new Map<string, THREE.Object3D>();
    // A missing or broken hero model is not a failure: its stand-in is drawn instead.
    await Promise.all(Object.entries(COURSE_WALLPAPER_MODELS[key]).map(async ([role, url]) => {
      try {
        const response = await fetch(url, { signal: abort.signal, credentials: 'omit' });
        if (!response.ok) return;
        const model = await loader.parseAsync(await response.arrayBuffer(), new URL('.', new URL(url, document.baseURI)).href);
        if (ended) { disposeModels([model.scene]); return; }
        parsed.push(model.scene); models.set(role, model.scene);
      } catch { /* stand-in */ }
    }));
    if (ended || !renderer) return;
    try { build(models, renderer); } catch { fallback(); }
  })();

  return {
    talk(step) {
      if (ended) return;
      talked = Math.max(talked, Math.min(COURSE_WALLPAPER_STEPS[key], Math.round(step)));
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
