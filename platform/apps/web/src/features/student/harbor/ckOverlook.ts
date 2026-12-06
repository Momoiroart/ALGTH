// Owner #11081/#11127 (concept A "The Overlook"), rebuilt for Owner #11209 ("it looks like 3D models dropped into a
// mock-up"): the Lobby's Coding Knight banner as a layered wallpaper, the way the approved Mars and HKICO banners work.
// Few big things, one sunset palette, haze between the layers, and layers that really sit apart so the pointer slides them
// past each other:
//   sky (sun, clouds) Â· far range (Frost Peaks, the Castle, the Dragon Tower in haze) Â· the Volcano Â· the Autumn Bridge
//   gorge with its waterfall Â· the valley (camp, Meadow Pond, Spider Cave in its hill, the winding trail) Â· the cliff
//   Kit stands on Â· out-of-focus flowers at the bottom corners.
// The painted layers are our own Meshy (Nano Banana Pro) plates made from concept A (evidence/r6-asset-register.md),
// keyed to transparency. 3D is kept for what moves or stands close: Kit (Meshy, rigged in Blender) with his cape, the
// dragon circling the tower; smoke, mist, the waterfall, the campfire and the lanterns are animated cards.
// Talk: Kit looks back over his shoulder and raises his sword; a line of gold light runs along the trail from the camp to
// the world of the learner's next lesson, and that world glows. Reduced motion and Lite use still pictures of this scene.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { WALLPAPER_FRAME_MS, antialiasFor, createRenderLoop, type RenderLoop, type Tier } from '@algorithmics/stage3d';
import { disposeModels } from '../../auth/journey/models';
import { CARD_VERTEX, CLOUD_FRAGMENT, NOISE, RAY_FRAGMENT } from './bannerWallpaper';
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

const assetUrl = (name: string) => `${import.meta.env.BASE_URL}course-wallpaper/${name}`;
export const OVERLOOK_MODELS = { kit: assetUrl('ck-kit.glb'), dragon: assetUrl('ck-dragon.glb') } as const;
export const OVERLOOK_TIMEOUT_MS = 20_000;
/** Camera travel at the screen edge (board units, the camera slides without turning) and how fast it follows. */
export const OVERLOOK_PARALLAX = { x: .5, y: .16, follow: 2.2 } as const;
const IDLE_SWAY = { x: .55, y: .3, period: 16 } as const;

type PlateKey = 'sky' | 'far' | 'volcano' | 'gorge' | 'valley' | 'cliff' | 'fore';
type Plate = {
  file: string; depth: number;
  /** Plate width as a share of the card width at its depth; plate point (u, v) sits on card point (x, y) at rest. */
  s: number; u: number; v: number; x: number; y: number;
  /** The part of the plate shown (u0, v0, u1, v1) and how soft its cut edges are; haze: how far it melts into the haze. */
  crop: [number, number, number, number]; feather: number; haze: number;
};
/** The layers, far to near. Depths in board units from the camera; the card's height is fixed by the field of view. */
export const OVERLOOK_PLATES: Record<PlateKey, Plate> = {
  sky: { file: 'ck-plate-sky.webp', depth: 90, s: 1.22, u: .3, v: .8, x: .28, y: .44, crop: [0, 0, 1, 1], feather: 0, haze: 0 },
  far: { file: 'ck-plate-far.webp', depth: 55, s: 1.3, u: .5, v: .25, x: .36, y: .37, crop: [0, 0, 1, 1], feather: 0, haze: .1 },
  volcano: { file: 'ck-plate-midfar.webp', depth: 34, s: .8, u: .47, v: .18, x: .45, y: .25, crop: [.08, 0, .6, .72], feather: .16, haze: .05 },
  gorge: { file: 'ck-plate-midfar.webp', depth: 27, s: .62, u: .78, v: .45, x: .87, y: .43, crop: [.62, .2, .92, .66], feather: .1, haze: .03 },
  valley: { file: 'ck-plate-midnear.webp', depth: 17, s: .9, u: .5, v: .5, x: .58, y: .6, crop: [0, .3, 1, 1], feather: .06, haze: 0 },
  // The wide grassy cliff Kit stands on, with the camp on the terrace below its edge (one plate, Director r6b item 2).
  cliff: { file: 'ck-plate-cliff.webp', depth: 8.6, s: .75, u: .33, v: .55, x: .24, y: .76, crop: [0, .18, 1, 1], feather: .01, haze: 0 },
  fore: { file: 'ck-plate-fore.webp', depth: 4, s: 1.05, u: .5, v: 1, x: .5, y: 1.55, crop: [0, 0, 1, 1], feather: 0, haze: 0 },
};
export const OVERLOOK_PLATE_URLS = [...new Set(Object.values(OVERLOOK_PLATES).map(plate => assetUrl(plate.file)))];
/** Where the eight worlds are on their plates (the trail's stops), in order, and the bends of the trail between them. */
const STOP: Record<OverlookWorld, [PlateKey, number, number]> = {
  camp: ['cliff', .7, .72], meadow: ['valley', .38, .66], cave: ['valley', .74, .566], bridge: ['gorge', .74, .42],
  volcano: ['volcano', .47, .14], frost: ['far', .61, .2], castle: ['far', .76, .26], tower: ['far', .9, .14],
};
// The painted trail on the valley plate, camp first: up past the pond, a short way off it into the Spider Cave's mouth,
// back onto the trail and up the valley; then over the gorge bridge, past the Volcano and along the far range.
const TRAIL: [PlateKey, number, number, OverlookWorld?][] = [
  ['cliff', .7, .72, 'camp'], ['cliff', .82, .8], ['valley', .41, .93], ['valley', .47, .86], ['valley', .53, .8, 'meadow'], ['valley', .61, .755],
  ['valley', .665, .715], ['valley', .685, .68], ['valley', .7, .645], ['valley', .713, .612], ['valley', .727, .587], ['valley', .74, .566, 'cave'], ['valley', .7, .6], ['valley', .64, .62],
  ['valley', .54, .6], ['valley', .46, .575], ['valley', .44, .55], ['valley', .48, .52], ['valley', .55, .46], ['valley', .58, .4], ['valley', .55, .34],
];
// The painted trail ends where the valley meets the far haze; the worlds past it (the bridge and beyond) are reached by
// running the whole trail, and their own glow then lights up where they stand.
export const OVERLOOK_LAYOUT = {
  fov: 30, refAspect: 2.16,
  /** Kit on the cliff top (card point of his feet), his height as a share of the card, depth and turn. */
  /** yaw: idle, back three-quarter toward the valley (concept A); talkYaw: on Talk he turns to the viewer. */
  /** foot: the point on the cliff plate (u, v) under Kit's soles, on solid grass behind the lip; he stands at the cliff's depth so
   *  the camera's slide (parallax, idle sway) moves him with the ground. */
  kit: { foot: [.27, .53] as [number, number], height: .48, yaw: 2.15, talkYaw: 1.12 },
  dragon: { size: .06, depth: 52 },
  /** Card points: the crater, the campfire, the cave lanterns, the waterfall (top, bottom). */
  crater: ['volcano', .47, .09] as [PlateKey, number, number], fire: ['cliff', .697, .745] as [PlateKey, number, number], campLamp: ['cliff', .688, .485] as [PlateKey, number, number],
  lanterns: [['valley', .67, .57], ['valley', .748, .6]] as [PlateKey, number, number][],
  fall: { plate: 'gorge' as PlateKey, u: .865, top: .5, bottom: .64, width: .03 },
  sun: { x: .28, y: .62 },
} as const;

const PAL = { haze: '#f2b2a4', hazeFar: '#c9a6d8', key: '#ffd9b8', rim: '#ffb066', ambientSky: '#ffc9c4', ambientGround: '#5a3f6a', gold: '#ffc94a', smoke: '#c7a0a6', mist: '#ffd6cc', ray: '#ffd9a8', shadow: '#3c2040' } as const;

const PLATE_FRAGMENT = /* glsl */`
uniform sampler2D uMap; uniform vec4 uCrop; uniform float uFeather; uniform vec3 uHaze; uniform float uHazeAmount;
varying vec2 vUv;
float edge(float a, float lo, float hi, float f) {
  float l = lo <= 0.0 ? 1.0 : smoothstep(lo, lo + f, a);
  float h = hi >= 1.0 ? 1.0 : smoothstep(hi, hi - f, a);
  return l * h;
}
void main() {
  vec2 uv = vec2(mix(uCrop.x, uCrop.z, vUv.x), mix(1.0 - uCrop.w, 1.0 - uCrop.y, vUv.y));
  vec4 texel = texture2D(uMap, uv);
  float v = 1.0 - uv.y;
  float mask = edge(uv.x, uCrop.x, uCrop.z, uFeather) * edge(v, uCrop.y, uCrop.w, uFeather);
  vec3 colour = mix(texel.rgb, uHaze, uHazeAmount);
  gl_FragColor = vec4(colour, texel.a * mask);
  #include <colorspace_fragment>
}`;
const PUFF_FRAGMENT = /* glsl */`
uniform vec3 uColour; uniform float uOpacity; uniform float uSeed; uniform float uStretch;
varying vec2 vUv;
${NOISE}
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  p.y /= uStretch;
  float edge = 1.0 - length(p) + (noise2(vUv * 4.0 + uSeed) - 0.5) * 0.4;
  gl_FragColor = vec4(uColour, smoothstep(0.0, 0.7, edge) * uOpacity);
  #include <colorspace_fragment>
}`;
/** A soft ground shadow: an ellipse dark in the middle, fading out (uSoft: how wide the fade is). */
const SHADOW_FRAGMENT = /* glsl */`
uniform vec3 uColour; uniform float uOpacity; uniform float uSoft;
varying vec2 vUv;
void main() {
  float d = length(vUv * 2.0 - 1.0);
  gl_FragColor = vec4(uColour, smoothstep(1.0, 1.0 - uSoft, d) * uOpacity);
  #include <colorspace_fragment>
}`;
/** A glow: bright centre, soft falloff (fire, lanterns, the next world on Talk). Additive. */
const GLOW_FRAGMENT = /* glsl */`
uniform vec3 uColour; uniform float uOpacity;
varying vec2 vUv;
void main() {
  float d = length(vUv * 2.0 - 1.0);
  float a = (exp(-d * d * 6.0) * 0.8 + exp(-d * d * 40.0) * 0.6) * uOpacity;
  gl_FragColor = vec4(uColour * a, a);
}`;
/** The waterfall: streaks running down a soft ribbon over the painted fall. */
const FALL_FRAGMENT = /* glsl */`
uniform float uTime;
varying vec2 vUv;
${NOISE}
void main() {
  float across = 1.0 - abs(vUv.x * 2.0 - 1.0);
  float streak = noise2(vec2(vUv.x * 18.0, vUv.y * 4.0 + uTime * 1.8));
  vec3 colour = mix(vec3(0.95, 0.86, 0.9), vec3(1.0), smoothstep(0.5, 0.9, streak));
  float a = smoothstep(0.0, 0.5, across) * smoothstep(0.0, 0.15, vUv.y) * smoothstep(1.0, 0.9, vUv.y) * (0.25 + 0.45 * smoothstep(0.45, 0.85, streak));
  gl_FragColor = vec4(colour, a);
  #include <colorspace_fragment>
}`;
/** The trail's gold light: lit from the camp up to uReach (0..1 along the trail), a bright running head, transparent elsewhere. */
const TRAIL_FRAGMENT = /* glsl */`
uniform vec3 uGold; uniform float uReach; uniform float uTime; uniform float uHead;
varying vec2 vUv;
void main() {
  float across = 1.0 - abs(vUv.y * 2.0 - 1.0);
  // A soft round end (no arrow tip): the light fades over the last stretch before it stops.
  float lit = smoothstep(uReach + 0.002, uReach - 0.012, vUv.x) * step(0.001, uReach);
  float head = exp(-pow((vUv.x - uReach) * 50.0, 2.0)) * step(0.001, uReach) * uHead;
  float shimmer = 0.8 + 0.2 * sin(vUv.x * 140.0 - uTime * 5.0);
  float a = smoothstep(0.0, 0.7, across) * (lit * 0.85 * shimmer + head);
  gl_FragColor = vec4(uGold * (1.0 + head * 0.8) * a, a);
}`;

/** Scale `object` so its height (or largest side) is `size`, its foot at the wrapper's origin (measured on `only` when given). */
function fit(object: THREE.Object3D, size: number, name: string, by: 'max' | 'height' = 'max', only?: (node: THREE.Object3D) => boolean) {
  object.updateMatrixWorld(true);
  const bounds = new THREE.Box3();
  if (only) object.traverse(node => { if (only(node)) bounds.expandByObject(node); });
  if (bounds.isEmpty()) bounds.setFromObject(object);
  const centre = bounds.getCenter(new THREE.Vector3());
  const range = bounds.getSize(new THREE.Vector3());
  const scale = size / Math.max(by === 'height' ? range.y : Math.max(range.x, range.y, range.z), 1e-6);
  object.scale.multiplyScalar(scale);
  object.position.sub(new THREE.Vector3(centre.x, bounds.min.y, centre.z).multiplyScalar(scale));
  const wrapper = new THREE.Group().add(object);
  wrapper.name = name;
  return wrapper;
}

export function mountCkOverlook(host: HTMLElement, init: { still: boolean }, cb: { onState(state: BannerState): void }): CkOverlook {
  const { still } = init;
  const L = OVERLOOK_LAYOUT;
  let state: BannerState = 'loading', ended = false, paused = false;
  let talkTo = -1, talkSince = 0;
  const abort = new AbortController();
  const scene = new THREE.Scene();
  const parsed: THREE.Object3D[] = [];
  const textures: THREE.Texture[] = [];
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
    textures.splice(0).forEach(texture => texture.dispose());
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

  const build = (maps: Map<string, THREE.Texture>, models: Map<string, { scene: THREE.Object3D; clips: THREE.AnimationClip[] }>, surface: THREE.WebGLRenderer) => {
    surface.toneMapping = THREE.ACESFilmicToneMapping;
    surface.toneMappingExposure = 1.0;
    scene.background = new THREE.Color(PAL.haze);
    const camera = new THREE.PerspectiveCamera(L.fov, L.refAspect, .1, 200);
    const halfH = (depth: number) => depth * Math.tan(THREE.MathUtils.degToRad(L.fov) / 2);
    let aspect: number = L.refAspect;
    /** A card point (x right, y down, 0..1) at a depth, as a board point seen from the resting camera. */
    const cardPoint = (x: number, y: number, depth: number) => new THREE.Vector3((x - .5) * 2 * halfH(depth) * aspect, (.5 - y) * 2 * halfH(depth), -depth);

    // ---- The painted layers ----
    const plates = new Map<PlateKey, THREE.Mesh>();
    const plateGeometry = new THREE.PlaneGeometry(1, 1);
    (Object.entries(OVERLOOK_PLATES) as [PlateKey, Plate][]).forEach(([key, plate], index) => {
      const map = maps.get(assetUrl(plate.file))!;
      const material = new THREE.ShaderMaterial({
        vertexShader: CARD_VERTEX, fragmentShader: PLATE_FRAGMENT, transparent: key !== 'sky', depthWrite: false, depthTest: false, toneMapped: false,
        uniforms: { uMap: { value: map }, uCrop: { value: new THREE.Vector4(...plate.crop) }, uFeather: { value: Math.max(plate.feather, .0001) },
          uHaze: { value: new THREE.Color(plate.depth > 40 ? PAL.hazeFar : PAL.haze) }, uHazeAmount: { value: plate.haze } },
      });
      const mesh = new THREE.Mesh(plateGeometry, material);
      mesh.name = `overlook-layer-${key}`; mesh.renderOrder = index * 10; mesh.frustumCulled = false;
      scene.add(mesh); plates.set(key, mesh);
    });
    /** A plate point (u, v of the whole picture) as a board point on that plate (`ahead` brings it nearer the camera). */
    const platePoint = (key: PlateKey, u: number, v: number, ahead = 0) => {
      const plate = OVERLOOK_PLATES[key], map = maps.get(assetUrl(plate.file))!;
      const image = map.image as { width: number; height: number };
      const width = plate.s * 2 * halfH(plate.depth) * aspect, height = width * image.height / image.width;
      const anchor = cardPoint(plate.x, plate.y, plate.depth);
      const p = new THREE.Vector3(anchor.x + (u - plate.u) * width, anchor.y - (v - plate.v) * height, -plate.depth + ahead);
      if (ahead) p.multiplyScalar((plate.depth - ahead) / plate.depth).setZ(-plate.depth + ahead);
      return p;
    };
    const placePlates = () => (Object.entries(OVERLOOK_PLATES) as [PlateKey, Plate][]).forEach(([key, plate]) => {
      const image = maps.get(assetUrl(plate.file))!.image as { width: number; height: number };
      const width = plate.s * 2 * halfH(plate.depth) * aspect, height = width * image.height / image.width;
      const [u0, v0, u1, v1] = plate.crop;
      const mesh = plates.get(key)!;
      mesh.scale.set(width * (u1 - u0), height * (v1 - v0), 1);
      const anchor = cardPoint(plate.x, plate.y, plate.depth);
      mesh.position.set(anchor.x + ((u0 + u1) / 2 - plate.u) * width, anchor.y - ((v0 + v1) / 2 - plate.v) * height, -plate.depth);
    });

    // ---- Light for the 3D pieces: low sun behind the valley (warm rim on Kit), soft pink sky fill, warm key from the camera side ----
    const key = new THREE.DirectionalLight(PAL.key, 3.2); key.position.set(-5, 4, 3);
    // Soft warm fill from the viewer's side so Kit's back (he faces the valley) is not lost in shadow.
    const fill = new THREE.DirectionalLight('#ffc8b0', 1.1); fill.position.set(2, 2, 8); scene.add(fill);
    const rim = new THREE.DirectionalLight(PAL.rim, 3.2); rim.position.set(4, 3, -12);
    const ambient = new THREE.HemisphereLight(PAL.ambientSky, PAL.ambientGround, 1.9);
    scene.add(key, rim, ambient);

    // ---- Cards: god rays, clouds, mist bands, smoke, the waterfall, glows ----
    const card = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, order: number, additive = false) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
        vertexShader: CARD_VERTEX, fragmentShader, uniforms, transparent: true, depthWrite: false, depthTest: false, toneMapped: false,
        ...(additive ? { blending: THREE.AdditiveBlending } : {}),
      }));
      mesh.renderOrder = order; mesh.frustumCulled = false; scene.add(mesh); return mesh;
    };
    const puff = (colour: string, opacity: number, seed: number, order: number, stretch = 1) =>
      card(PUFF_FRAGMENT, { uColour: { value: new THREE.Color(colour) }, uOpacity: { value: opacity }, uSeed: { value: seed }, uStretch: { value: stretch } }, order);
    const glowCard = (colour: string, order: number) => card(GLOW_FRAGMENT, { uColour: { value: new THREE.Color(colour) }, uOpacity: { value: 0 } }, order, true);
    const rays = [-.22, -.1, .04, .16].map((tilt, index) => {
      const ray = card(RAY_FRAGMENT, { uColour: { value: new THREE.Color(PAL.ray) }, uStrength: { value: .1 } }, 5, true);
      ray.name = `overlook-ray-${index + 1}`; return { ray, tilt, width: .05 + index * .015 };
    });
    const clouds = [{ x: .1, y: .1, w: .22, seed: 1.3, speed: .004 }, { x: .62, y: .06, w: .28, seed: 4.1, speed: .003 }].map(entry => {
      const cloud = card(CLOUD_FRAGMENT, { uTop: { value: new THREE.Color('#ffe2d0') }, uUnder: { value: new THREE.Color('#d98aa0') }, uSeed: { value: entry.seed }, uOpacity: { value: .5 } }, 3);
      cloud.name = 'overlook-cloud'; return { cloud, ...entry };
    });
    const MIST = [{ depth: 42, y: .47, h: .22, order: 25, seed: 2, opacity: .32 }, { depth: 30, y: .44, h: .12, order: 28, seed: 5, opacity: .3 },
      { depth: 22, y: .64, h: .16, order: 35, seed: 8, opacity: .32 }, { depth: 12, y: .9, h: .14, order: 45, seed: 11, opacity: .18 }];
    const mists = MIST.map((entry, i) => { const m = puff(PAL.mist, entry.opacity, entry.seed, entry.order, .35); m.name = `overlook-mist-${i + 1}`; return { m, ...entry }; });
    const smoke = Array.from({ length: still ? 3 : 7 }, (_, i) => puff(i % 2 ? '#b892a0' : '#d6b3b4', .5, i * 1.7, 22));
    const fall = card(FALL_FRAGMENT, { uTime: { value: 0 } }, 31); fall.name = 'overlook-waterfall';
    const spray = puff('#fff2f2', .4, 3, 32);
    const campSmoke = Array.from({ length: still ? 1 : 3 }, (_, i) => puff('#efdcd6', .3, i * 3.1, 53));
    const fireGlow = glowCard('#ffb04a', 54); const campLampGlow = glowCard('#ffc860', 54);
    const lanternGlows = L.lanterns.map(() => glowCard('#ffc860', 43));
    const nextGlow = glowCard(PAL.gold, 57); nextGlow.name = 'overlook-next-glow';
    // Pollen drifting in the low sun in front of the valley.
    const MOTES = still ? 0 : 26;
    const motes = Array.from({ length: MOTES }, (_, i) => { const m = glowCard('#ffe3a8', 48); return { m, seed: i * 12.9898 }; });

    // ---- The trail's gold light: one ribbon through the stops on their plates, lit on Talk ----
    const trailMaterial = new THREE.ShaderMaterial({
      vertexShader: CARD_VERTEX, fragmentShader: TRAIL_FRAGMENT, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, blending: THREE.AdditiveBlending,
      uniforms: { uGold: { value: new THREE.Color(PAL.gold) }, uReach: { value: 0 }, uTime: { value: 0 }, uHead: { value: 1 } },
    });
    const trail = new THREE.Mesh(new THREE.BufferGeometry(), trailMaterial); trail.name = 'overlook-trail'; trail.renderOrder = 56; trail.frustumCulled = false; scene.add(trail);
    const stops = new Map<OverlookWorld, number>();
    const buildTrail = () => {
      const points = TRAIL.map(([plate, u, v]) => platePoint(plate, u, v, .2));
      // Every point is on its own plate, at its own depth: the curve is drawn through the points as seen on screen (x, y
      // over depth) with the depth eased along it, then each sample goes back out to its depth. Curving in 3D instead
      // swings wide between plates far apart. The light marches along the screen path, so it keeps an even pace, and
      // each world's stop is measured on the drawn curve (the sample nearest that world's point).
      // (Depth is scaled down in that space so the samples are spread by the distance on screen.)
      const DEPTH_SCALE = .002;
      const flat = points.map(p => new THREE.Vector3(p.x / -p.z, p.y / -p.z, -p.z * DEPTH_SCALE));
      const curve = new THREE.CatmullRomCurve3(flat, false, 'centripetal');
      const SEG = 480, pos = new Float32Array((SEG + 1) * 6), uv = new Float32Array((SEG + 1) * 4), idx: number[] = [];
      const spacing = curve.getSpacedPoints(SEG).map(f => { const depth = f.z / DEPTH_SCALE; return new THREE.Vector3(f.x * depth, f.y * depth, -depth); });
      const along = spacing.map(p => new THREE.Vector2(p.x / -p.z, p.y / -p.z));
      const cum = [0]; for (let i = 1; i <= SEG; i++) cum.push(cum[i - 1]! + along[i]!.distanceTo(along[i - 1]!));
      let from = 0;
      TRAIL.forEach(([, , , world], i) => {
        if (!world) return;
        const target = new THREE.Vector2(points[i]!.x / -points[i]!.z, points[i]!.y / -points[i]!.z);
        let best = from;
        for (let k = from; k <= SEG; k++) if (along[k]!.distanceTo(target) < along[best]!.distanceTo(target)) best = k;
        from = best; stops.set(world, cum[best]! / cum[SEG]!);
      });
      host.dataset.trailStops = [...stops.values()].map(v => v.toFixed(3)).join(',');
      for (let i = 0; i <= SEG; i++) {
        const p = spacing[i]!, a = along[Math.max(0, i - 1)]!, b = along[Math.min(SEG, i + 1)]!;
        const dir = new THREE.Vector2().subVectors(b, a).normalize();
        const width = (.006 + .006 * (1 - cum[i]! / cum[SEG]!)) * -p.z;
        pos.set([p.x - dir.y * width, p.y + dir.x * width, p.z, p.x + dir.y * width, p.y - dir.x * width, p.z], i * 6);
        uv.set([cum[i]! / cum[SEG]!, 0, cum[i]! / cum[SEG]!, 1], i * 4);
        if (i < SEG) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      }
      trail.geometry.dispose();
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geometry.setIndex(idx);
      trail.geometry = geometry;
    };

    // ---- Kit on the cliff: three-quarter turn toward the valley, cape blowing, warm rim from the sun ----
    const kitSource = models.get('kit');
    const kitDepth = OVERLOOK_PLATES.cliff.depth;
    const kitHeight = L.kit.height * 2 * halfH(kitDepth);
    // The turn pivots under his feet (the body's centre), not the centre of a box that includes the sword: turning on Talk
    // then never slides his soles across the grass.
    const kit = kitSource ? fit(kitSource.scene, kitHeight, 'overlook-kit', 'height', node => node instanceof THREE.SkinnedMesh) : new THREE.Group();
    kit.rotation.y = still && talkTo >= 0 ? L.kit.talkYaw : L.kit.yaw;
    let kitTurn = kit.rotation.y;
    // The layers draw in a fixed far-to-near order (no depth test), so the models join that order: they are marked
    // transparent (fully opaque) to sort with the layers, and keep their own depth test among their own parts.
    const inLayerOrder = (root: THREE.Object3D, order: number) => root.traverse(node => {
      if (!(node instanceof THREE.Mesh)) return;
      node.frustumCulled = false; node.renderOrder = order;
      for (const material of Array.isArray(node.material) ? node.material : [node.material]) { material.transparent = true; material.depthWrite = true; }
    });
    inLayerOrder(kit, 65);
    // Sunset grade on Kit (Director #11240 item 3): his grey armour takes the scene's warm tint, and the low sun behind
    // him lights his outline (a view-angle rim added to the emissive light, so it reads in every pose).
    const rimColour = new THREE.Color(PAL.rim);
    kit.traverse(node => {
      if (!(node instanceof THREE.Mesh)) return;
      for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
        if (!(material instanceof THREE.MeshStandardMaterial)) continue;
        // Kit's atlas is 2K with each UV island padded 8 px (r6-ck-adventure/pad_atlas.py), so mip levels no longer pull
        // the next island's colour into his seams (the speckle in Director r6b item 3).
        material.color.multiply(new THREE.Color('#ffe6dc')); material.emissive = new THREE.Color('#4a2a3a'); material.emissiveIntensity = .3;
        material.onBeforeCompile = shader => {
          shader.uniforms.uRim = { value: rimColour }; shader.uniforms.uFootY = footY; shader.uniforms.uKitTall = kitTall;
          // Kit's world height, for the darker, cooler boots where they meet the grass (ground occlusion).
          shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nvarying float vCkY;')
            .replace('#include <project_vertex>', '#include <project_vertex>\n  vCkY = (modelMatrix * vec4(transformed, 1.0)).y;');
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', '#include <common>\nuniform vec3 uRim; uniform float uFootY; uniform float uKitTall; varying float vCkY;')
            .replace('#include <map_fragment>', '#include <map_fragment>\n  float ground = smoothstep(0.0, 0.1, (vCkY - uFootY) / uKitTall);\n  diffuseColor.rgb *= mix(vec3(0.5, 0.38, 0.46), vec3(1.0), ground);')
            .replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n  float facing = dot(nonPerturbedNormal, geometryViewDir);\n  float rimEdge = smoothstep(0.62, 0.98, 1.0 - abs(facing)) * smoothstep(-0.05, 0.12, facing);\n  totalEmissiveRadiance += uRim * rimEdge * (0.55 + 0.75 * smoothstep(-0.2, 0.7, nonPerturbedNormal.x)) * smoothstep(0.02, 0.12, (vCkY - uFootY) / uKitTall);');
        };
        material.customProgramCacheKey = () => 'ck-kit-rim-ground';
        material.needsUpdate = true;
      }
    });
    scene.add(kit);
    // ---- Kit on the ground (Owner #11366: "the feet are floating") ----
    // A soft contact shadow under his soles and his longer shadow cast toward the viewer (the sun is low behind him), both
    // in a warm sunset purple, drawn on the cliff just after it; and a thin band of the cliff's own grass drawn again in
    // front of him, so the blades cover the edge of his boots.
    const contact = card(SHADOW_FRAGMENT, { uColour: { value: new THREE.Color(PAL.shadow) }, uOpacity: { value: .78 }, uSoft: { value: .6 } }, 52); contact.name = 'overlook-kit-contact';
    const cast = card(SHADOW_FRAGMENT, { uColour: { value: new THREE.Color(PAL.shadow) }, uOpacity: { value: .42 }, uSoft: { value: .9 } }, 51); cast.name = 'overlook-kit-shadow';
    const lip = new THREE.Mesh(plateGeometry, (plates.get('cliff')!.material as THREE.ShaderMaterial).clone());
    lip.name = 'overlook-kit-grass'; lip.renderOrder = 66; lip.frustumCulled = false; scene.add(lip);
    const footY = { value: 0 }, kitTall = { value: kitHeight };
    /** Lays the ground pieces under Kit's feet (a board point on the cliff plate). */
    const placeGround = (feet: THREE.Vector3) => {
      const w = kitHeight * .42;
      contact.position.set(feet.x, feet.y - kitHeight * .004, feet.z + .01); contact.scale.set(w, w * .2, 1);
      // Cast away from the low sun: down-screen (toward the viewer) and a little left, longer than he is wide.
      cast.position.set(feet.x - w * .42, feet.y - kitHeight * .03, feet.z + .01); cast.rotation.z = -.22; cast.scale.set(w * 1.9, w * .34, 1);
      const [fu, fv] = L.kit.foot, half = .055;
      const crop: [number, number, number, number] = [fu - half, fv - .013, fu + half, fv + .012];
      const plate = OVERLOOK_PLATES.cliff, image = maps.get(assetUrl(plate.file))!.image as { width: number; height: number };
      const width = plate.s * 2 * halfH(plate.depth) * aspect, height = width * image.height / image.width;
      const anchor = cardPoint(plate.x, plate.y, plate.depth);
      lip.scale.set(width * (crop[2] - crop[0]), height * (crop[3] - crop[1]), 1);
      lip.position.set(anchor.x + ((crop[0] + crop[2]) / 2 - plate.u) * width, anchor.y - ((crop[1] + crop[3]) / 2 - plate.v) * height, -plate.depth + .02);
      const uniforms = (lip.material as THREE.ShaderMaterial).uniforms;
      uniforms.uCrop!.value.set(...crop); uniforms.uFeather!.value = .009;
      footY.value = feet.y;
    };
    const mixer = kitSource ? new THREE.AnimationMixer(kitSource.scene) : undefined;
    // The exporter samples every bone into every clip: the cape clip keeps only the cape bones and the body clips leave
    // them out, so the cape keeps blowing while Kit turns.
    const capeTrack = (track: THREE.KeyframeTrack) => /^cape_/.test(track.name);
    const clip = (name: string) => {
      const found = kitSource?.clips.find(entry => entry.name === name);
      if (!found) return undefined;
      const own = found.clone();
      own.tracks = own.tracks.filter(track => (name === 'cape' ? capeTrack(track) : !capeTrack(track)) && !/\.scale$/.test(track.name));
      return own;
    };
    const idleClip = clip('idle'), capeClip = clip('cape'), talkClip = clip('talk');
    const idle = idleClip && mixer?.clipAction(idleClip);
    const cape = capeClip && mixer?.clipAction(capeClip);
    const point = talkClip && mixer?.clipAction(talkClip);
    if (point) { point.setLoop(THREE.LoopOnce, 1); point.clampWhenFinished = true; }
    idle?.play(); cape?.play();
    // A bigger cape that catches the wind: the cape chains are scaled up and a gust is laid over the clip.
    const capeBones: THREE.Object3D[] = [];
    kitSource?.scene.traverse(node => { if (/^cape_[lr]\.[123]$/.test(node.name)) capeBones.push(node); });
    const gust = new THREE.Quaternion(), gustAxis = new THREE.Vector3(1, 0, 0), sideAxis = new THREE.Vector3(0, 0, 1), side = new THREE.Quaternion();
    const blowCape = (t: number) => capeBones.forEach(bone => {
      const level = Number(bone.name.slice(-1)), left = bone.name.includes('_l');
      if (level === 1) bone.scale.set(1.55, 1.35, 1.55);
      const wave = Math.sin(t * 2.2 - level * .8 + (left ? 0 : .7)) * .5 + .5;
      gust.setFromAxisAngle(gustAxis, (.18 + .1 * level) * (.55 + .45 * wave));
      side.setFromAxisAngle(sideAxis, (left ? -1 : 1) * .06 * level * wave);
      bone.quaternion.multiply(gust).multiply(side);
    });
    mixer?.update(still ? 1.3 : 0); blowCape(still ? 1.3 : 0);

    // ---- The dragon circling the Dragon Tower ----
    const dragonSource = models.get('dragon')?.scene;
    const dragonSize = L.dragon.size * 2 * halfH(L.dragon.depth) * L.refAspect;
    const dragon = dragonSource ? fit(dragonSource, dragonSize, 'overlook-dragon') : new THREE.Group();
    inLayerOrder(dragon, 12);
    dragon.traverse(node => {
      if (!(node instanceof THREE.Mesh)) return;
      // Far away in the haze: lilac and soft, like the tower it circles.
      for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
        if (material instanceof THREE.MeshStandardMaterial) { material.color.lerp(new THREE.Color(PAL.hazeFar), .45); material.emissive = new THREE.Color('#6a4a7a'); material.emissiveIntensity = .35; }
      }
    });
    scene.add(dragon);

    // ---- Resting camera, layout per card shape ----
    const restCamera = new THREE.Vector3();
    let towerTop = new THREE.Vector3(), craterAt = new THREE.Vector3(), fireAt = new THREE.Vector3(), campLampAt = new THREE.Vector3();
    const lanternAt: THREE.Vector3[] = [];
    const fallTop = new THREE.Vector3(), fallBottom = new THREE.Vector3();
    const layout = () => {
      placePlates();
      // Kit's soles on the painted grass, at the cliff's depth (same point on every card shape).
      const feet = platePoint('cliff', ...L.kit.foot);
      kit.position.copy(feet); placeGround(feet);
      towerTop = platePoint('far', .9, .1, 3);
      craterAt = platePoint(...L.crater, .5);
      fireAt = platePoint(...L.fire, .2); campLampAt = platePoint(...L.campLamp, .2);
      L.lanterns.forEach((at, i) => { lanternAt[i] = platePoint(...at, .3); });
      fallTop.copy(platePoint(L.fall.plate, L.fall.u, L.fall.top, .2)); fallBottom.copy(platePoint(L.fall.plate, L.fall.u, L.fall.bottom, .2));
      const fallWidth = L.fall.width * 2 * halfH(OVERLOOK_PLATES.gorge.depth) * aspect;
      fall.position.copy(fallTop).add(fallBottom).multiplyScalar(.5); fall.scale.set(fallWidth, fallTop.y - fallBottom.y, 1);
      spray.position.copy(fallBottom); spray.scale.set(fallWidth * 3.2, fallWidth * 1.6, 1);
      mists.forEach(({ m, depth, y, h }) => { const c = cardPoint(.5, y, depth); m.position.copy(c); m.scale.set(2 * halfH(depth) * aspect * 1.6, 2 * halfH(depth) * h, 1); });
      const sun = cardPoint(L.sun.x, L.sun.y, 80);
      rays.forEach(({ ray, tilt, width }) => { ray.position.copy(sun); ray.rotation.z = tilt; ray.scale.set(width * 2 * halfH(80) * aspect, 2 * halfH(80) * .9, 1); });
      clouds.forEach(({ cloud, w }) => { cloud.scale.set(w * 2 * halfH(85) * aspect, w * .3 * 2 * halfH(85) * aspect, 1); });
      buildTrail();
    };
    // Rays hang down from the sun.
    rays.forEach(({ ray }) => ray.geometry.translate(0, -.5, 0));
    // Supersample (Director r6b item 3): the card is small, so it draws at up to 2x its pixels and Kit's armour edges and
    // texture stay smooth like the painted layers. The shared loop sets its own capped ratio on a resize or a tier change, so
    // this banner asks again before each frame (a no-op unless it changed). Lite keeps 1x; other views are unchanged.
    const supersample = () => {
      const want = host.dataset.tier === 'lite' ? 1 : Math.min(2, Math.max(1, window.devicePixelRatio || 1) * 1.6);
      if (Math.abs(surface.getPixelRatio() - want) > .01) surface.setPixelRatio(want);
    };
    const resize = (width: number, height: number) => {
      if (width < 2 || height < 2) return;
      aspect = width / height;
      supersample();
      camera.aspect = aspect; camera.fov = L.fov; camera.position.set(0, 0, 0); camera.lookAt(0, 0, -1);
      camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
      restCamera.copy(camera.position);
      layout();
    };
    resize(457, 212);
    const leaned = { x: 0, y: 0 };
    const applyLean = () => {
      camera.position.set(restCamera.x + leaned.x * OVERLOOK_PARALLAX.x, restCamera.y + leaned.y * OVERLOOK_PARALLAX.y, 0);
      camera.updateMatrixWorld(true);
      host.dataset.lean = `${leaned.x.toFixed(2)},${leaned.y.toFixed(2)}`;
    };

    // ---- Talk ----
    let clock = 0;
    applyTalk = () => {
      if (talkTo < 0) return;
      talkSince = clock;
      host.dataset.talk = OVERLOOK_WORLDS[talkTo];
      const [plate, u, v] = STOP[OVERLOOK_WORLDS[talkTo]!];
      nextGlow.position.copy(platePoint(plate, u, v, .4));
      const size = .12 * 2 * halfH(OVERLOOK_PLATES[plate].depth) * aspect * (plate === 'valley' ? .9 : 1);
      nextGlow.scale.set(size, size, 1);
      if (point) {
        idle?.fadeOut(.25);
        point.reset().setEffectiveWeight(1).fadeIn(.25).play();
        if (still) { mixer?.update(2); blowCape(1.3); kit.rotation.y = kitTurn = L.kit.talkYaw; }
      }
      loop?.wake();
    };
    const paintTalk = (t: number) => {
      const reachEnd = talkTo < 0 ? 0 : stops.get(OVERLOOK_WORLDS[talkTo]!) ?? 1;
      const k = talkTo < 0 ? 0 : still ? 1 : THREE.MathUtils.clamp((t - talkSince - .45) / 1.8, 0, 1);
      trailMaterial.uniforms.uReach!.value = Math.max(.002, reachEnd) * (1 - (1 - k) ** 2) * (talkTo < 0 ? 0 : 1);
      trailMaterial.uniforms.uTime!.value = t;
      // The running head fades once the light reaches the world, so the trail ends in the next world's glow.
      trailMaterial.uniforms.uHead!.value = 1 - THREE.MathUtils.smoothstep(k, .85, 1);
      const arrive = talkTo < 0 ? 0 : still ? 1 : THREE.MathUtils.clamp((t - talkSince - 2.1) / .6, 0, 1);
      (nextGlow.material as THREE.ShaderMaterial).uniforms.uOpacity!.value = .95 * arrive * (still ? 1 : .8 + .2 * Math.sin(t * 2.4));
    };

    const placeSmoke = (t: number) => smoke.forEach((m, i) => {
      // Rises and drifts right, then fades well below the top of the card (Director r6 item 7).
      const life = still ? (i + .5) / smoke.length * .7 : (t * .12 + i / smoke.length) % 1;
      const s = (.7 + life * 1.6) * 2 * halfH(34) * .07;
      m.position.copy(craterAt).add(new THREE.Vector3(life * 1.6 + Math.sin(i * 2 + t * .3) * .25, .2 + life * 2.0, 0));
      m.scale.set(s, s, 1);
      (m.material as THREE.ShaderMaterial).uniforms.uOpacity!.value = .8 * Math.min(1, life * 6) * Math.pow(1 - life, .8);
    });
    const placeCamp = (t: number) => {
      const flicker = still ? 1 : .85 + Math.sin(t * 9) * .1 + Math.sin(t * 13.7) * .08;
      const g = .05 * 2 * halfH(17) * aspect, gc = .03 * 2 * halfH(OVERLOOK_PLATES.cliff.depth) * aspect;
      campLampGlow.position.copy(campLampAt); campLampGlow.scale.set(gc * .6, gc * .6, 1); (campLampGlow.material as THREE.ShaderMaterial).uniforms.uOpacity!.value = .75 * (still ? 1 : .9 + .1 * Math.sin(t * 4));
      fireGlow.position.copy(fireAt); fireGlow.scale.set(gc * flicker, gc * flicker, 1); (fireGlow.material as THREE.ShaderMaterial).uniforms.uOpacity!.value = .9 * flicker;
      lanternGlows.forEach((glow, i) => {
        const f = still ? 1 : .8 + .2 * Math.sin(t * 5 + i * 2);
        glow.position.copy(lanternAt[i]!); glow.scale.set(g * .55, g * .55, 1); (glow.material as THREE.ShaderMaterial).uniforms.uOpacity!.value = .8 * f;
      });
      campSmoke.forEach((m, i) => {
        const life = still ? .4 : (t * .25 + i / campSmoke.length) % 1;
        m.position.copy(fireAt).add(new THREE.Vector3(life * .3, .05 + life * .9, 0)); const s = gc * (.3 + life * .9); m.scale.set(s, s, 1);
        (m.material as THREE.ShaderMaterial).uniforms.uOpacity!.value = .35 * Math.sin(life * Math.PI);
      });
    };
    const placeDragon = (t: number) => {
      const a = t * .5;
      dragon.position.set(towerTop.x - .6 + Math.cos(a) * 1.8, towerTop.y + .2 + Math.sin(t * 1.3) * .2, towerTop.z + Math.sin(a) * 1.8);
      dragon.rotation.set(Math.sin(t * 5.5) * .05, -a + Math.PI, Math.sin(a) * .2);
      dragon.scale.set(1, 1 + Math.sin(t * 6) * .06, 1);
    };
    const placeSky = (t: number) => {
      clouds.forEach(({ cloud, x, y, speed }) => { const at = cardPoint(((x + t * speed) % 1.4 + 1.4) % 1.4 - .2, y, 85); cloud.position.copy(at); });
      rays.forEach(({ ray }, index) => { (ray.material as THREE.ShaderMaterial).uniforms.uStrength!.value = still ? .12 : .1 + .07 * Math.sin(t * (.21 + index * .05) + index * 1.9); });
      mists.forEach(({ m, depth, y }, i) => { const c = cardPoint(.5 + Math.sin(t * .04 + i * 2) * .12, y + Math.sin(t * .17 + i) * .01, depth); m.position.copy(c); });
    };
    const placeMotes = (t: number) => motes.forEach(({ m, seed }, i) => {
      const h = (k: number) => { const s = Math.sin(seed + k * 78.233) * 43758.5453; return s - Math.floor(s); };
      const depth = 6 + h(1) * 9, x = (h(2) + t * .006 * (.5 + h(3))) % 1, y = .35 + h(4) * .55 + Math.sin(t * .6 + i) * .015;
      m.position.copy(cardPoint(x, y, depth)); const s = .012 * 2 * halfH(depth) * aspect * (.6 + h(5)); m.scale.set(s, s, 1);
      (m.material as THREE.ShaderMaterial).uniforms.uOpacity!.value = .45 * (.5 + .5 * Math.sin(t * 1.3 + i * 1.7));
    });

    const tick = (dt: number) => {
      if (ended || paused) return;
      clock += dt;
      const t = clock;
      if (!still) {
        mixer?.update(dt); blowCape(t);
        // Kit looks out over the valley; on Talk he turns to the viewer over half a second, then holds.
        const goal = talkTo >= 0 ? L.kit.talkYaw : L.kit.yaw;
        kitTurn += (goal - kitTurn) * (1 - Math.exp(-dt * 6)); kit.rotation.y = kitTurn;
      }
      paintTalk(t);
      placeSmoke(t); placeCamp(t); placeSky(still ? 0 : t);
      (fall.material as THREE.ShaderMaterial).uniforms.uTime!.value = t;
      (spray.material as THREE.ShaderMaterial).uniforms.uOpacity!.value = .35 + (still ? 0 : Math.sin(t * 3) * .08);
      if (still) { placeDragon(2.2); return; }
      placeDragon(t); placeMotes(t);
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
        const halfW = Math.max(1, window.innerWidth / 2), halfY = Math.max(1, window.innerHeight / 2);
        lean.x = THREE.MathUtils.clamp((event.clientX - halfW) / halfW, -1, 1);
        lean.y = THREE.MathUtils.clamp(-(event.clientY - halfY) / halfY, -1, 1);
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
      if (tier === 'lite') surface.setPixelRatio(1);
    };
    let contextLost = false;
    canvas.addEventListener('webglcontextlost', () => { contextLost = true; });
    loop = createRenderLoop({
      canvas, renderer: surface, deferProbe: true, resize, draw: () => { supersample(); surface.render(scene, camera); },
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
    const textureLoader = new THREE.TextureLoader();
    const maps = new Map<string, THREE.Texture>();
    // The painted layers are the scene: without one of them the card keeps its still picture.
    const plateLoads = OVERLOOK_PLATE_URLS.map(async url => {
      const texture = await textureLoader.loadAsync(url);
      texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4; texture.generateMipmaps = true;
      textures.push(texture); maps.set(url, texture);
    });
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const models = new Map<string, { scene: THREE.Object3D; clips: THREE.AnimationClip[] }>();
    // A missing model is not a failure: the scene goes on without it.
    const modelLoads = Object.entries(OVERLOOK_MODELS).map(async ([role, url]) => {
      try {
        const response = await fetch(url, { signal: abort.signal, credentials: 'omit' });
        if (!response.ok) return;
        const gltf = await loader.parseAsync(await response.arrayBuffer(), new URL('.', new URL(url, document.baseURI)).href);
        if (ended) { disposeModels([gltf.scene]); return; }
        parsed.push(gltf.scene); models.set(role, { scene: gltf.scene, clips: gltf.animations });
      } catch { /* left out */ }
    });
    try { await Promise.all(plateLoads); } catch { fallback(); return; }
    await Promise.all(modelLoads);
    if (ended || !renderer) return;
    // AI-made models often carry a metal map; with no environment to reflect, metal reads black (Kit's helmet).
    models.forEach(({ scene: root }) => root.traverse(node => {
      if (!(node instanceof THREE.Mesh)) return;
      for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
        if (material instanceof THREE.MeshStandardMaterial) { material.metalness = Math.min(material.metalness, .3); material.metalnessMap = null; material.roughness = Math.max(material.roughness, .45); material.needsUpdate = true; }
      }
    }));
    try { build(maps, models, renderer); } catch { fallback(); }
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
