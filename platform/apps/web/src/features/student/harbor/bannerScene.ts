// Harbor story banner, Coding Knight Full mode: a small real-3D camp vignette that answers the Talk button's three beats
// (place → problem → result). Kit (rigged Meshy, 24 joints, clips kit_idle/kit_walk/kit_cheer/kit_plant/kit_torch), the
// ART-007 lantern, the ART-014 camp ground and arch, the chart camp tent, the ART-017 route steps, the flag and the ART-010
// Coding Knight tower island, in one tilted camera. Built on the Camp stage's patterns (desertStageScene: fit-to-size,
// lantern glass emissive, ART-019 ignition values) and the shared render loop (pauses off screen and in a hidden tab, steps
// down to Lite). Any failure leaves the cover picture underneath; a slow measured tier only draws less.
//
// Lesson mode (HARBOR-10328 CK-02..CK-04, `scene: { key: 'ck-lantern' }` from lessonScenes.ts): the ck-l1 "Light the camp"
// scene. Four ART-007 lanterns stand in a left-to-right chain (ck-t11 A→B→C→D); the A2 Kit (kit-point.glb, the same rig
// plus `kit_point`) points at each lantern in turn as the talk steps through (`lightTo`), and the scene is grouped into
// far / mid / kit / fore / light layers that drift at their own pace while idle.
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { WALLPAPER_FRAME_MS, antialiasFor, createRenderLoop, type RenderLoop, type Tier } from '@algorithmics/stage3d';
import { disposeModels } from '../../auth/journey/models';
import { buildWallpaper, type Wallpaper } from './bannerWallpaper';
// Existing Blender chart models (no new booking): the desert-map camp (tent, campfire, bedroll, sign) and the ART-010
// lantern-tower island the Harbor sea already shows (approved banner #7055: camp on the left, tower on the right).
import campTentUrl from '../chart/assets/desert-map-r1/camp.glb?url';
import towerIslandUrl from '../chart/assets/sea-map-r1/knight.glb?url';

export type BannerBeat = 0 | 1 | 2;
export type BannerState = 'loading' | 'ready' | 'fallback';
/** The lesson's own banner scene (lessonScenes.ts); without it the banner shows the course's camp. */
export type BannerLessonScene = { key: 'ck-lantern'; lanternSteps: number; composition?: 'harbor' };
export type BannerScene = {
  setBeat(beat: BannerBeat): void;
  setPaused(paused: boolean): void;
  /** Lesson mode: `count` lanterns are lit; Kit points at the newest one, then it lights. Lit lanterns stay lit. */
  lightTo(count: number): void;
  dispose(): void;
};

// The kit's public files (the same ones the Camp stage loads); fetched only when the banner mounts in Full mode.
// The 24k-triangle Tripo camp is left out on purpose: ART-014 already carries the ground, rocks and arch for a 430×180 view.
const assetUrl = (path: string) => `${import.meta.env.BASE_URL}ck8-kit/${path}.glb`;
const FILES = {
  kit: assetUrl('characters/kit-meshy-web'),
  environment: assetUrl('models/art-014-camp-environment'),
  lantern: assetUrl('props/art-007-camp-lantern'),
  step: assetUrl('props/ck-route-step'),
  flag: assetUrl('props/ck-desert-flag'),
  camp: campTentUrl,
  tower: towerIslandUrl,
} as const;
type AssetKey = keyof typeof FILES;
/** Lesson mode uses the A2 Kit (original 24-joint rig and `kit_point`) plus one shared lantern model. */
const LESSON_FILES: Partial<Record<AssetKey, string>> = {
  kit: assetUrl('harbor/kit-point'),
  environment: FILES.environment, lantern: FILES.lantern, step: FILES.step, camp: FILES.camp, tower: FILES.tower,
};

const LOBBY_FILES = {
  kit: LESSON_FILES.kit!, environment: FILES.environment, lantern: FILES.lantern,
  step: FILES.step, camp: FILES.camp, flag: FILES.flag,
} as const;

export const BANNER_TIMEOUT_MS = 20_000;
/** design.md elastic stepper / ART-019 cue length. */
const BEAT_MS = 420;
/** Each route step lights this much after the one before it, toward the flag. */
const STEP_STAGGER_MS = 90;
/** ART-007 contract: lit glass emissive, linear RGB, at strength 1.8; ART-019 settled point light 7.5. */
const LANTERN_EMBER = new THREE.Color().setRGB(1, .29, .04, THREE.LinearSRGBColorSpace);
const LANTERN_EMBER_STRENGTH = 1.8;
const LANTERN_LIGHT = 7.5;
/** ART-019: the ember rises in 110 ms. */
const EMBER_RISE_MS = 110;
const STEP_GLOW = new THREE.Color(0xff9a3c);
const STEP_GLOW_STRENGTH = .85;
const CAMP_PATH_GLOW = .32;
/**
 * `kit_point` (A2 readback, 0.7 s at 30 fps): the right arm reaches level at 0.30 s and holds to 0.45 s, then returns to
 * rest. Measured on the GLB (.scratch/harbor-10328/kit-point-aim.mjs): at the hold the shoulder→hand line points this many
 * radians from Kit's forward (+Z) about +Y (toward his right side); the Engineer readback gives the same within 1°.
 */
export const KIT_POINT_AIM = -.94;
/** The lantern lights when the arm reaches the apex (the "impact" frame of the point). */
export const KIT_POINT_HIT_S = .3;
/** Kit turns to face the next lantern in this long (ease-out), while the clip winds up. */
const TURN_MS = 180;
/** After the point, Kit turns back to his resting view in this long (ease-out). */
const RETURN_MS = 320;

// Vignette layout in ART-014 board space (x right, z toward the camera). The clear sand is x -3..3, z -2..3; the big rocks
// stand at the left and right edges and the arch at x -3..-0.4, z -4..-2.6. Camp tent back-left, Kit centre-left with the
// lantern at his right hand, the route curving right and back to the flag, the tower island behind the flag.
const CAMP_AT = new THREE.Vector2(-2.05, -1.05);
const CAMP_SIZE = 2.5;
const KIT_AT = new THREE.Vector2(-.95, .72);
const KIT_HEIGHT = 1.55;
const LANTERN_AT = new THREE.Vector2(-.22, 1.02);
const LANTERN_SIZE = .9;
const ROUTE: readonly [number, number][] = [[.34, 1.02], [.84, .92], [1.3, .7], [1.68, .4], [1.98, .05]];
const STEP_SIZE = .46;
const FLAG_AT = new THREE.Vector2(2.2, -.3);
const FLAG_SIZE = 1.1;
const TOWER_AT = new THREE.Vector2(2.85, -1.5);
/** The island's widest side, in board units; its grass top stands this far above the sand (a low mesa). */
const TOWER_SIZE = 2.4;
const TOWER_LIFT = .16;

// Lesson mode layout. ck-t11 (Engineer pack mapping, grid [row, col] zero-based): A [0,2], B [2,4], C [4,6], D [1,6]. The
// banner keeps that order as a readable left-to-right chain: one lantern per column step, and each lantern's grid row
// pushes it a little toward the camera (row 0 at the back), so the chain zig-zags in depth the way the lesson route does.
const LESSON_ROWS: readonly number[] = [0, 2, 4, 1];
const LESSON_CHAIN_X: readonly number[] = [-2.1, -.95, .2, 1.2];
const lessonLanternAt = (index: number) => new THREE.Vector2(LESSON_CHAIN_X[index] ?? 1.2 + (index - 3) * 1.05, .5 + (LESSON_ROWS[index] ?? 0) * .25);
const LESSON_LANTERN_SIZE = .8;
/** Kit stands right of the chain so his pointing (right) arm reaches back along it while he faces the camera three-quarter. */
const LESSON_KIT_AT = new THREE.Vector2(2.45, 1.4);
/** Kit's resting yaw before the first lantern: turned a little toward the chain. */
const LESSON_KIT_REST = -.4;

// Owner #10762 / Director #10765: the Lobby banner is a poster, not a game camera. An eye-level view from the near right:
// Kit stands large in front, the lantern path winds away from him to the flag in the sandstone arch, the camp burns at
// the left, and the dusk sky, two far mesa ridges and the sandstone wall stand behind. The path ends at the arch.
// Kit's point clip aims his right arm about 54° right of his face, so lantern A stands to his left at his own depth: he
// faces the viewer three-quarter while he points, and turns toward profile only as the path goes deeper.
const LOBBY_KIT_AT = new THREE.Vector2(3.05, 1.75);
/** Director #10620: the flag stands in front of the arch's opening, facing the viewer, large enough to read on a phone. */
const LOBBY_FLAG_AT = new THREE.Vector2(-1.7, -2.4);
const LOBBY_FLAG_SIZE = 1.9;
const LOBBY_CAMP_AT = new THREE.Vector2(-3.6, -2.2);
/** The wallpaper camera at rest (board units): eye level, right of the path, looking past Kit into the arch. */
const WALLPAPER = { eye: new THREE.Vector3(3, 1.3, 6.4), target: new THREE.Vector3(.4, .4, -2.6), fov: 31, minHorizontalFov: 58 } as const;
/** The point clip's arm is level from 0.30 s to 0.45 s; Kit holds it here to show the way. */
export const KIT_POINT_HOLD_S = .36;
/** Each Talk press: the arm dips to this clip time and jabs back up to the hold over KIT_POINT_HIT_S, then the lantern lights. */
const KIT_JAB_FROM_S = .14;
/** A warm light at the flag once the whole route is lit, so the eye ends there. */
const FLAG_LIGHT = 3.2;
/** A beside Kit, then B, C, D winding away into the scene (an S toward the arch, so the eye follows it to the flag). */
const LOBBY_LANTERNS = [
  new THREE.Vector2(1.4, 1.35), new THREE.Vector2(-.5, .9),
  new THREE.Vector2(-2.2, -.2), new THREE.Vector2(-1.1, -1.4),
] as const;
// Owner #10624 "like an animated wallpaper" (Lobby camp only): the scene never stops moving, gently. Kit breathes, the
// flag ripples in the wind, the campfire flickers, sand motes blow across, the low sun breathes, and the camera follows
// the mouse (or the tilt of a phone) a little, with a delay, so the near layer slides past the far one. All of it stops
// in reduced motion (that path shows the still pictures instead) and costs no extra frames: it runs on the idle tick.
/** Parallax: the camera's sideways and upward travel (board units) at the edge of the screen, and how fast it follows.
 *  The eye-level camera is close to Kit and the foreground, so near layers slide clearly past the far ones. */
export const BANNER_PARALLAX = { x: .32, y: .1, follow: 2.2 } as const;
const BREATH = { amount: .014, period: 3.4 } as const;
/** The idle sway (share of the parallax travel) and its cycle in seconds: slow enough never to pull the eye from Start. */
const IDLE_SWAY = { x: .55, y: .3, period: 16 } as const;
const SAND_MOTES = 40;
/** Idle drift per layer (board units of sway and seconds per cycle): the far wall moves most, the ground layer is the anchor. */
const DRIFT: Record<'far' | 'mid' | 'kit' | 'fore' | 'light', { x: number; y: number; period: number }> = {
  far: { x: .09, y: .02, period: 11 }, mid: { x: 0, y: 0, period: 1 }, kit: { x: .012, y: 0, period: 9 },
  fore: { x: -.045, y: .008, period: 7.5 }, light: { x: .006, y: .004, period: 6 },
};
/** Embers rising from each lit lantern, per tier. */
const EMBERS_PER_LANTERN: Record<Tier, number> = { high: 12, medium: 10, low: 5, lite: 0 };
const EMBER_POOL = 12;

/** Camera direction from its target: one tilted 2.5D view (about 31° down), a little from the left so blocks show sides. */
const VIEW_DIR = new THREE.Vector3(.1, .62, 1).normalize();
const LOBBY_VIEW_DIR = new THREE.Vector3(-.06, .48, 1).normalize();
/** Frame margins in NDC (the Talk button sits top right, so the right and top keep a little more room). */
const BASE_MARGIN = { left: .06, right: .1, top: .1, bottom: .05 } as const;

type Look = {
  sun: THREE.Color; sunPower: number; sky: THREE.Color; ground: THREE.Color; ambient: number; air: THREE.Color;
  /** Lantern lit 0–1 and route glow 0–1. */
  ember: number; route: number;
  /** Kit's turn: 0 = toward the camera, 1 = toward the lantern. */
  turn: number;
};
const look = (sun: number, sunPower: number, sky: number, ground: number, ambient: number, air: number, ember: number, route: number, turn: number): Look => ({
  sun: new THREE.Color(sun), sunPower, sky: new THREE.Color(sky), ground: new THREE.Color(ground), ambient, air: new THREE.Color(air), ember, route, turn,
});
const BEATS: readonly Look[] = [
  // 0 place: warm daylight on the sand, lantern unlit (the cover picture's palette).
  look(0xffd3a3, 2.6, 0xfff0d8, 0xc8966a, 1.55, 0xf2d9b2, 0, 0, 0),
  // 1 problem: dusk falls, cooler and dimmer; the lantern is dark and Kit turns to it.
  look(0xff9468, .8, 0x8e8ad0, 0x5a4262, .85, 0xa892b6, 0, 0, 1),
  // 2 result: still dusk, but the lantern burns and the route glows toward the flag.
  look(0xffa776, .95, 0xa29ad6, 0x6c4a5e, 1, 0xb79ab4, 1, 1, .45),
];
const CAMP_DUSK = look(0xffc7a9, 1.05, 0xbec9ec, 0x5d465b, 1.15, 0x8d779b, 0, 0, 1);
/** Wallpaper dusk haze: between the peach horizon and the violet band. */
const WALLPAPER_HAZE = new THREE.Color(0xc98d8f);
const copyLook = (from: Look): Look => ({ ...from, sun: from.sun.clone(), sky: from.sky.clone(), ground: from.ground.clone(), air: from.air.clone() });
const easeOut = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;
/** Shortest signed angle from `from` to `to`. */
const turnBetween = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** Scale `object` so its largest side is `size` and wrap it so the wrapper's origin is its foot: by default the lowest
 *  point, or the model's own `floor` height (a model whose base is meant to sink into the ground). */
function fit(object: THREE.Object3D, size: number, name: string, floor?: number) {
  object.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(object);
  const center = bounds.getCenter(new THREE.Vector3());
  const range = bounds.getSize(new THREE.Vector3());
  const scale = size / Math.max(range.x, range.y, range.z, 1e-6);
  object.scale.multiplyScalar(scale);
  object.position.sub(new THREE.Vector3(center.x, floor ?? bounds.min.y, center.z).multiplyScalar(scale));
  object.traverse(node => { if (node instanceof THREE.Mesh) node.castShadow = node.receiveShadow = true; });
  const wrapper = new THREE.Group().add(object);
  wrapper.name = name;
  return wrapper;
}

/** Drop every mesh painted with one of `names` (freeing it); returns the top of what was dropped, if anything was. */
function dropMeshes(root: THREE.Object3D, names: readonly string[]) {
  const dropped: THREE.Mesh[] = [];
  root.traverse(node => {
    if (node instanceof THREE.Mesh && !Array.isArray(node.material) && names.includes(node.material.name)) dropped.push(node);
  });
  root.updateMatrixWorld(true);
  const top = dropped.length ? new THREE.Box3().setFromObject(dropped[0]!).max.y : undefined;
  dropped.forEach(mesh => { mesh.removeFromParent(); mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose(); });
  return top;
}

/** Clone and own every material named `name` under `root` (shared GLB materials stay untouched). */
function ownMaterial(root: THREE.Object3D, name: string) {
  let owned: THREE.MeshStandardMaterial | undefined;
  root.traverse(node => {
    if (!(node instanceof THREE.Mesh) || !(node.material instanceof THREE.MeshStandardMaterial) || node.material.name !== name) return;
    owned ??= node.material.clone();
    node.material = owned;
  });
  return owned;
}

/** Keep the original right-arm aim. The other hand rests while Kit's face follows the pointing gesture. */
function campPoint(clip: THREE.AnimationClip, idle: THREE.AnimationClip | undefined) {
  const gesture = clip.clone();
  const tilt = new THREE.Euler();
  const turn = new THREE.Quaternion();
  const rotation = new THREE.Quaternion();
  for (const track of gesture.tracks) {
    const size = track.getValueSize();
    if (/^Left(?:Shoulder|Arm|ForeArm|Hand)\./.test(track.name)) {
      const rest = idle?.tracks.find(candidate => candidate.name === track.name)?.values.subarray(0, size);
      if (rest) for (let i = 0; i < track.values.length; i += size) track.values.set(rest, i);
    } else if (track.name === 'Head.quaternion') {
      track.times.forEach((time, index) => {
        const weight = Math.min(1, time / KIT_POINT_HIT_S, (clip.duration - time) / .22);
        tilt.set(-.14 * weight, -.46 * weight, 0);
        turn.setFromEuler(tilt);
        const offset = index * size;
        rotation.fromArray(track.values, offset).premultiply(turn).toArray(track.values, offset);
      });
    }
  }
  return gesture;
}

export function mountBanner(host: HTMLElement, init: { beat: BannerBeat; still: boolean; scene?: BannerLessonScene },
  cb: { onState(state: BannerState): void; onAsset?(url: string): void; onLit?(count: number): void }): BannerScene {
  const { still } = init;
  const lesson = init.scene?.key === 'ck-lantern' ? init.scene : undefined;
  const lobby = lesson?.composition === 'harbor';
  const view = lobby ? LOBBY_VIEW_DIR : VIEW_DIR;
  const lanternAt = (index: number) => lobby ? LOBBY_LANTERNS[index]! : lessonLanternAt(index);
  const lanternCount = lesson ? Math.max(1, Math.min(4, Math.round(lesson.lanternSteps))) : 0;
  let beat: BannerBeat = init.beat;
  let paused = false;
  let state: BannerState = 'loading';
  let ended = false;
  /** Lesson mode: how many lanterns the talk asked for (kept while loading, applied once the scene exists). */
  let wantedLit = 0;
  const abort = new AbortController();
  const parsed: GLTF[] = [];
  const scene = new THREE.Scene();
  let renderer: THREE.WebGLRenderer | undefined;
  let loop: RenderLoop | undefined;
  let mixer: THREE.AnimationMixer | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** Applies the current beat once the scene exists (set below). */
  let showBeat: (animate: boolean) => void = () => {};
  /** Lesson mode: lights up to `wantedLit` once the scene exists (set below). */
  let showLit: () => void = () => {};
  let idleTick: ((dt: number) => void) | null = null;
  /** Parallax goal from the pointer or the device tilt (-1..1 each), and the listeners to remove on teardown. */
  const lean = { x: 0, y: 0 };
  const unlisten: (() => void)[] = [];
  /** Starts the busy tick unless it already runs (a beat and a lantern never run two ticks, which would double the speed). */
  let kick: () => void = () => {};

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.className = 'harbor-banner-canvas';
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  host.appendChild(canvas);
  host.dataset.beat = String(beat);
  if (lesson) host.dataset.lesson = lesson.key;

  const setState = (next: BannerState) => {
    if (state === next && next !== 'loading') return;
    state = next;
    host.dataset.state = next;
    cb.onState(next);
  };
  const teardown = () => {
    if (ended) return;
    ended = true;
    unlisten.splice(0).forEach(off => off());
    abort.abort();
    clearTimeout(timer);
    mixer?.stopAllAction();
    if (mixer) mixer.uncacheRoot(mixer.getRoot());
    disposeModels([scene, ...parsed.map(asset => asset.scene)]);
    parsed.length = 0;
    // The loop releases the context and the renderer itself; before the loop exists, do it here.
    if (loop) loop.dispose();
    else if (renderer) { renderer.forceContextLoss(); renderer.dispose(); }
    loop = undefined; renderer = undefined;
    canvas.remove();
  };
  const fallback = () => {
    if (ended) return;
    teardown();
    setState('fallback');
  };
  /** A device too slow for the living banner: the same still picture as Lite (the card keeps it under the canvas). */
  const slowFallback = () => { host.dataset.slow = 'true'; fallback(); };
  const lightTo = (count: number) => {
    if (!lesson || ended) return;
    const next = Math.max(0, Math.min(lanternCount, Math.round(count)));
    if (next <= wantedLit) return;
    wantedLit = next;
    showLit();
  };

  host.dataset.state = 'loading';
  cb.onState('loading');

  // No WebGL: fall back before downloading a single model.
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: antialiasFor(), alpha: false, powerPreference: 'low-power' });
  } catch {
    fallback();
    return { setBeat: next => { beat = next; host.dataset.beat = String(next); }, setPaused: () => {}, lightTo: () => {}, dispose: teardown };
  }
  timer = setTimeout(() => { if (state === 'loading') fallback(); }, BANNER_TIMEOUT_MS);

  const build = (assets: Map<AssetKey, GLTF>, surface: THREE.WebGLRenderer) => {
    surface.toneMapping = THREE.ACESFilmicToneMapping;
    surface.toneMappingExposure = 1.08;
    surface.shadowMap.enabled = true;
    surface.shadowMap.type = THREE.PCFShadowMap;

    const air = new THREE.Color();
    scene.background = air;
    const fog = new THREE.Fog(air, 9, 20);
    scene.fog = fog;
    const sun = new THREE.DirectionalLight(0xffffff, 1);
    sun.name = 'banner-sun';
    sun.position.set(-3.6, 6, 3.2);
    sun.target.position.set(.4, 0, 0);
    sun.castShadow = true;
    sun.shadow.mapSize.set(512, 512);
    Object.assign(sun.shadow.camera, { left: -4.2, right: 4.2, top: 2.8, bottom: -2.8, near: .5, far: 16 });
    sun.shadow.normalBias = .035;
    const rim = new THREE.DirectionalLight(0xb7bdff, lobby ? .82 : .55);
    rim.position.set(3, 2.6, -5);
    const ambient = new THREE.HemisphereLight(0xffffff, 0xffffff, 1);
    scene.add(sun, sun.target, rim, ambient);

    // Lesson mode layers, back to front (plan #10253 parallax). Without a lesson scene everything stands in the scene itself.
    const layer = (name: keyof typeof DRIFT) => {
      if (!lesson) return scene;
      const group = new THREE.Group();
      group.name = `banner-layer-${name}`;
      scene.add(group);
      return group;
    };
    const layers = lesson ? { far: layer('far'), mid: layer('mid'), kit: layer('kit'), fore: layer('fore'), light: layer('light') } : undefined;

    // ART-014 sits at identity in board space; the sand mesh is the ground every prop stands on.
    const environment = assets.get('environment')!.scene;
    let sand: THREE.Object3D | undefined;
    environment.traverse(node => {
      if (!(node instanceof THREE.Mesh)) return;
      node.receiveShadow = true;
      node.castShadow = node.name !== 'ART014_SandGround';
      if (node.name === 'ART014_SandGround') sand = node;
    });
    (layers?.mid ?? scene).add(environment);
    if (layers) {
      // The far sandstone wall goes to the back layer and the rock dressing to the front one (attach keeps them in place).
      scene.updateMatrixWorld(true);
      const far = environment.getObjectByName('ART014_FarSandstone');
      const rocks = environment.getObjectByName('ART014_RockDressing');
      if (far) layers.far.attach(far);
      if (rocks) layers.fore.attach(rocks);
    }
    scene.updateMatrixWorld(true);
    const probe = new THREE.Raycaster();
    const groundAt = (x: number, z: number) => {
      if (!sand) return 0;
      probe.set(new THREE.Vector3(x, 20, z), new THREE.Vector3(0, -1, 0));
      return probe.intersectObject(sand, false)[0]?.point.y ?? 0;
    };
    const stand = (object: THREE.Object3D, at: THREE.Vector2, parent: THREE.Object3D = scene) => {
      object.position.set(at.x, groundAt(at.x, at.y), at.y); parent.add(object); return object;
    };

    // Kit: the baked-metal texture was lit against a studio environment; soften metalness as the Camp stage does.
    const kitAsset = assets.get('kit')!;
    const kitModel = kitAsset.scene;
    kitModel.traverse(node => {
      if (!(node instanceof THREE.Mesh)) return;
      (Array.isArray(node.material) ? node.material : [node.material]).forEach(paint => {
        if (paint instanceof THREE.MeshStandardMaterial) paint.metalness *= .45;
      });
    });
    const kitAt = lobby ? LOBBY_KIT_AT : lesson ? LESSON_KIT_AT : KIT_AT;
    const kit = stand(fit(kitModel, lobby ? 1.9 : KIT_HEIGHT, 'banner-kit'), kitAt, layers?.kit);
    const clip = (name: string) => kitAsset.animations.find(asset => asset.name === `kit_${name}`);
    const actor = new THREE.AnimationMixer(kitModel);
    mixer = actor;
    const action = (name: string, once: boolean) => {
      const found = clip(name);
      if (!found) return undefined;
      const motion = lobby && name === 'point' ? campPoint(found, clip('idle')) : found;
      const made = actor.clipAction(motion);
      if (once) { made.setLoop(THREE.LoopOnce, 1); made.clampWhenFinished = true; }
      return made;
    };
    const idle = action('idle', false);
    const torch = action('torch', true);
    const cheer = action('cheer', true);
    // Lobby (Director #10620): Kit never rests with his arms down or spread. He holds the point's level arm at the
    // lantern to light next, then at the flag, and each Talk press lifts the arm into that hold again.
    const pointClip = clip('point');
    const hold = lobby && pointClip ? actor.clipAction(campPoint(pointClip, clip('idle'))) : undefined;
    const point = lesson && !hold ? action('point', true) : undefined;
    let playing: THREE.AnimationAction | undefined;
    /** Shows the held point (the arm at `time` of the clip) as Kit's only pose. */
    const holdPose = (time = KIT_POINT_HOLD_S) => {
      if (!hold) return false;
      if (playing !== hold) {
        actor.stopAllAction();
        hold.reset().setEffectiveWeight(1).play();
        playing = hold;
      }
      hold.paused = true;
      hold.time = time;
      actor.update(0);
      return true;
    };
    const play = (next: THREE.AnimationAction | undefined, speed = 1) => {
      if (!next || next === playing) return;
      playing?.fadeOut(.12);
      next.reset().setEffectiveWeight(1).setEffectiveTimeScale(speed).fadeIn(.12).play();
      playing = next;
    };
    let oneShot = false;
    actor.addEventListener('finished', event => {
      if (event.action === torch && beat === 2 && cheer) play(cheer);
      // The last lantern lit: Kit cheers once (the talk's reward beat), then settles.
      else if (event.action === point && lit >= lanternCount && cheer) play(cheer);
      else { play(idle); oneShot = false; }
    });
    /** Reduced motion: one held pose per beat, no clip runs. */
    const pose = (target: BannerBeat) => {
      if (lobby && holdPose()) return;
      actor.stopAllAction();
      playing = undefined;
      const held = target === 2 && !lesson ? cheer ?? idle : idle;
      if (!held) return;
      held.reset().setEffectiveWeight(1).play();
      held.time = target === 2 && held === cheer ? held.getClip().duration * .5 : 0;
      held.paused = true;
      actor.update(0);
    };
    const faceCamera = .55;
    const faceLantern = Math.atan2(LANTERN_AT.x - KIT_AT.x, LANTERN_AT.y - KIT_AT.y);

    // Default mode: one ART-007 lantern at Kit's hand, the route to the flag. Lesson mode: four lanterns in a chain with one
    // route step on each link. Every lantern owns its glass material and point light so it lights on its own.
    type Lantern = { body: THREE.Object3D; glass: THREE.MeshStandardMaterial; glow: THREE.PointLight; at: THREE.Vector3; ember: number; since: number; on: boolean };
    const lanternTemplate = assets.get('lantern')!.scene;
    const makeLantern = (object: THREE.Object3D, at: THREE.Vector2, size: number, name: string, glowName: string, parent?: THREE.Object3D): Lantern => {
      const glass = ownMaterial(object, 'ART007_LanternGlass');
      if (!glass) throw new Error('Missing ART-007 lantern glass');
      glass.emissive.copy(LANTERN_EMBER);
      glass.emissiveIntensity = 0;
      const body = stand(fit(object, size, name), at, parent);
      body.updateMatrixWorld(true);
      const glow = new THREE.PointLight(0xffac4a, 0, 4.4, 2);
      glow.name = glowName;
      glow.position.copy(object.localToWorld(new THREE.Vector3(0, .23, 0))).add(new THREE.Vector3(0, .15, .08));
      (parent ?? scene).add(glow);
      return { body, glass, glow, at: glow.position.clone(), ember: 0, since: 0, on: false };
    };
    const chain: Lantern[] = lesson
      ? Array.from({ length: lanternCount }, (_, index) => makeLantern(index === 0 ? lanternTemplate : lanternTemplate.clone(true),
        lanternAt(index), lobby ? .91 : LESSON_LANTERN_SIZE, `banner-lantern-${index + 1}`, `banner-lantern-glow-${index + 1}`, layers!.light))
      : [];
    const single = lesson ? undefined : makeLantern(lanternTemplate, LANTERN_AT, LANTERN_SIZE, 'banner-lantern', 'banner-lantern-glow');
    const lantern = single?.body;
    const glass = single?.glass;
    const glow = single?.glow;

    // ART-017 route steps; each owns its inlay so the glow can run step by step. Default: toward the flag. Lesson: one on
    // each link of the chain, glowing when the lantern it leads to lights.
    const stepArt = assets.get('step')!.scene;
    if (lobby) {
      dropMeshes(stepArt, ['Footprint 1', 'Footprint 2']);
      ownMaterial(stepArt, 'Bevel')?.color.setHex(0x8f614e);
      ownMaterial(stepArt, 'Inlay tile')?.color.setHex(0x956d56);
    }
    const stepTemplate = fit(stepArt, lobby ? STEP_SIZE * .82 : STEP_SIZE, 'banner-step');
    const stepAt = (x: number, z: number, toward: readonly [number, number], index: number, parent?: THREE.Object3D) => {
      const step = index === 0 ? stepTemplate : stepTemplate.clone(true);
      const inlay = ownMaterial(step, 'Inlay tile') ?? new THREE.MeshStandardMaterial();
      inlay.emissive.copy(STEP_GLOW);
      inlay.emissiveIntensity = 0;
      step.rotation.y = Math.atan2(toward[0] - x, toward[1] - z);
      stand(step, new THREE.Vector2(x, z), parent).position.y += .01;
      return inlay;
    };
    const path = lobby ? [kitAt, ...chain.map((_, index) => lanternAt(index)), LOBBY_FLAG_AT] : chain.map((_, index) => lanternAt(index));
    const steps = lesson
      ? path.slice(1).map((to, index) => {
        const from = path[index]!;
        return stepAt((from.x + to.x) / 2, (from.y + to.y) / 2, [to.x, to.y], index, lobby ? layers!.mid : layers!.fore);
      })
      : ROUTE.map(([x, z], index) => stepAt(x, z, ROUTE[index + 1] ?? [FLAG_AT.x, FLAG_AT.y], index));
    const flagAt = lobby ? LOBBY_FLAG_AT : FLAG_AT;
    const flag = !lesson || lobby
      ? stand(fit(assets.get('flag')!.scene, lobby ? LOBBY_FLAG_SIZE : FLAG_SIZE, 'banner-flag'), flagAt, layers?.mid)
      : undefined;
    // Lobby: the cloth faces the wallpaper camera so it reads as a flag, never edge-on.
    if (flag) flag.rotation.y = lobby ? Math.atan2(WALLPAPER.eye.x - flagAt.x, WALLPAPER.eye.z - flagAt.y) : -.5;
    // Lobby: the route ends in a warm pool of light at the flag once every lantern burns.
    const flagGlow = lobby ? new THREE.PointLight(0xffb15a, 0, 3.6, 2) : undefined;
    if (flagGlow && flag) {
      flagGlow.name = 'banner-flag-glow';
      flagGlow.position.set(flagAt.x + .25, groundAt(flagAt.x, flagAt.y) + .7, flagAt.y + .45);
      (layers?.light ?? scene).add(flagGlow);
    }
    // Lobby wallpaper: the flag's cloth ripples in the wind (its own vertices, from the hoist outwards).
    let waveFlag: (t: number) => void = () => {};
    const cloth = lobby ? flag?.getObjectByName('Flag fabric') as THREE.Mesh | undefined : undefined;
    if (cloth) {
      const position = cloth.geometry.getAttribute('position') as THREE.BufferAttribute;
      const rest = Float32Array.from(position.array as ArrayLike<number>);
      let minX = Infinity, maxX = -Infinity;
      for (let i = 0; i < position.count; i++) { minX = Math.min(minX, rest[i * 3]!); maxX = Math.max(maxX, rest[i * 3]!); }
      const span = Math.max(1e-4, maxX - minX);
      waveFlag = t => {
        for (let i = 0; i < position.count; i++) {
          const along = (rest[i * 3]! - minX) / span;
          position.setZ(i, rest[i * 3 + 2]! + Math.sin(along * 5.5 - t * 3.6) * .06 * along + Math.sin(t * 1.3) * .015 * along);
        }
        position.needsUpdate = true;
      };
      waveFlag(0);
    }

    // The camp tent (desert-map camp.glb): its own sand disc is dropped and the tent floor (the disc's top) stands on the
    // ART-014 sand, turned a little so the tent shows its side; the campfire sits between the tent and Kit.
    const campModel = assets.get('camp')!.scene;
    const campFloor = dropMeshes(campModel, ['sand_top', 'sand_side']);
    const camp = stand(fit(campModel, lobby ? 2.1 : CAMP_SIZE, 'banner-camp', campFloor), lobby ? LOBBY_CAMP_AT : CAMP_AT, layers?.mid);
    camp.rotation.y = lobby ? .75 : .3;
    // Its campfire burns with the lantern (dark on the place and problem beats, lit on the result beat).
    const flames: { mesh: THREE.Mesh; flame: THREE.MeshStandardMaterial; strength: number }[] = [];
    for (const name of ['flame_glow', 'flame_core_glow']) {
      const flame = ownMaterial(campModel, name);
      if (!flame) continue;
      campModel.traverse(node => { if (node instanceof THREE.Mesh && node.material === flame) flames.push({ mesh: node, flame, strength: flame.emissiveIntensity }); });
    }

    // The ART-010 tower island: its grass top a low mesa above the sand, its rock base buried, behind the flag.
    const towerAsset = assets.get('tower');
    const tower = towerAsset && stand(fit(towerAsset.scene, TOWER_SIZE, 'banner-tower', 0), TOWER_AT, layers?.mid);
    if (tower) {
      tower.position.y += TOWER_LIFT;
      tower.rotation.y = -.35;
    }

    // Lobby: the wallpaper's sky, ridges, clouds, god rays, foreground frame and particles (bannerWallpaper.ts).
    let paper: Wallpaper | undefined;
    if (lobby && layers) {
      scene.updateMatrixWorld(true);
      const fire = new THREE.Vector3();
      const fireBox = new THREE.Box3();
      flames.forEach(({ mesh }) => fireBox.expandByObject(mesh));
      if (fireBox.isEmpty()) fire.copy(camp.position); else fireBox.getCenter(fire);
      paper = buildWallpaper(scene, layers, {
        eye: WALLPAPER.eye, target: WALLPAPER.target, fire, still,
        path: [kitAt, ...LOBBY_LANTERNS.slice(0, lanternCount), LOBBY_FLAG_AT],
      });
    }

    // Lesson mode light layer: embers rising from each lit lantern (fewer on a slower tier, none on Lite or reduced motion).
    let embersShown = EMBERS_PER_LANTERN.medium;
    const embers = chain.map((entry, index) => {
      const positions = new Float32Array(EMBER_POOL * 3);
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const points = new THREE.Points(geometry, new THREE.PointsMaterial({
        color: 0xffb35a, size: .05, transparent: true, opacity: .85, depthWrite: false, blending: THREE.AdditiveBlending,
      }));
      points.name = `banner-embers-${index + 1}`;
      points.visible = false;
      points.frustumCulled = false;
      layers!.light.add(points);
      // Each ember keeps its own phase so they rise one after another, never in a block.
      const phase = Array.from({ length: EMBER_POOL }, (_, i) => (i * .618 + index * .31) % 1);
      return { points, positions, phase, origin: entry.at };
    });

    // Frame by what is there, not by a fixed board width: every piece stays in view at any banner shape, and the lowest
    // piece sits on the bottom margin so spare height goes to the dunes behind, never to empty sand in front.
    scene.updateMatrixWorld(true);
    const framePoints: THREE.Vector3[] = [];
    const frameBox = (object: THREE.Object3D, floor?: number, turns = false) => {
      const box = new THREE.Box3().setFromObject(object);
      if (floor !== undefined) box.min.y = Math.max(box.min.y, floor);
      if (turns) {
        // Kit turns between beats: frame the box he fills at any turn (his footprint's circle around his feet).
        const reach = Math.hypot(Math.max(box.max.x - object.position.x, object.position.x - box.min.x),
          Math.max(box.max.z - object.position.z, object.position.z - box.min.z));
        box.min.x = object.position.x - reach; box.max.x = object.position.x + reach;
        box.min.z = object.position.z - reach; box.max.z = object.position.z + reach;
      }
      for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
        framePoints.push(new THREE.Vector3(x, y, z));
      }
    };
    frameBox(kit, undefined, true);
    [lantern, ...chain.map(entry => entry.body), camp, flag].forEach(object => { if (object) frameBox(object); });
    if (tower) frameBox(tower, groundAt(TOWER_AT.x, TOWER_AT.y));
    const frameCentre = new THREE.Box3().setFromPoints(framePoints).getCenter(new THREE.Vector3());

    const camera = new THREE.PerspectiveCamera(26, 430 / 180, .1, 60);
    const target = new THREE.Vector3();
    const right = new THREE.Vector3();
    const up = new THREE.Vector3();
    const point3 = new THREE.Vector3();
    const place = (distance: number) => {
      camera.position.copy(target).addScaledVector(view, distance);
      camera.lookAt(target);
      camera.updateMatrixWorld(true);
      camera.updateProjectionMatrix();
    };
    const projected = () => {
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (const corner of framePoints) {
        point3.copy(corner).project(camera);
        minX = Math.min(minX, point3.x); maxX = Math.max(maxX, point3.x);
        minY = Math.min(minY, point3.y); maxY = Math.max(maxY, point3.y);
      }
      return { minX, maxX, minY, maxY };
    };
    /** Lobby: the fixed eye-level poster camera; a narrow banner widens the lens so the poster keeps its width. */
    const resizeWallpaper = (width: number, height: number) => {
      camera.aspect = width / height;
      const wide = THREE.MathUtils.degToRad(WALLPAPER.minHorizontalFov) / 2;
      const tall = THREE.MathUtils.degToRad(WALLPAPER.fov) / 2;
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.max(tall, Math.atan(Math.tan(wide) / camera.aspect)));
      target.copy(WALLPAPER.target);
      camera.position.copy(WALLPAPER.eye);
      camera.lookAt(target);
      camera.updateMatrixWorld(true);
      camera.updateProjectionMatrix();
      fog.near = 9; fog.far = 30;
      restCamera.copy(camera.position); restTarget.copy(target);
      restRight.setFromMatrixColumn(camera.matrixWorld, 0); restUp.setFromMatrixColumn(camera.matrixWorld, 1);
    };
    const resize = (width: number, height: number) => {
      if (width < 2 || height < 2) return;
      if (lobby) { resizeWallpaper(width, height); return; }
      const MARGIN = BASE_MARGIN;
      camera.aspect = width / height;
      const roomX = 2 - MARGIN.left - MARGIN.right;
      const roomY = 2 - MARGIN.top - MARGIN.bottom;
      const centreX = (MARGIN.left - MARGIN.right) / 2;
      const bottom = -1 + MARGIN.bottom;
      const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      target.copy(frameCentre);
      let distance = 14;
      // Converges in a few rounds: scale to the binding side, then slide the view so the pieces are centred across and
      // rest on the bottom margin.
      for (let round = 0; round < 10; round++) {
        place(distance);
        let box = projected();
        distance = THREE.MathUtils.clamp(distance * Math.max((box.maxX - box.minX) / roomX, (box.maxY - box.minY) / roomY), 3, 40);
        place(distance);
        box = projected();
        right.setFromMatrixColumn(camera.matrixWorld, 0);
        up.setFromMatrixColumn(camera.matrixWorld, 1);
        const halfHeight = distance * tan;
        target.addScaledVector(right, ((box.minX + box.maxX) / 2 - centreX) * halfHeight * camera.aspect)
          .addScaledVector(up, (box.minY - bottom) * halfHeight);
      }
      place(distance);
      // The haze starts just behind the camp, as it did at the old fixed distance.
      fog.near = distance + 2.5;
      fog.far = distance + 13;
      restCamera.copy(camera.position); restTarget.copy(target);
      right.setFromMatrixColumn(camera.matrixWorld, 0); up.setFromMatrixColumn(camera.matrixWorld, 1);
      restRight.copy(right); restUp.copy(up);
    };
    /** The framed camera at rest; parallax moves it from here (the margins keep every piece in view). */
    const restCamera = new THREE.Vector3(), restTarget = new THREE.Vector3(), restRight = new THREE.Vector3(), restUp = new THREE.Vector3();
    const leaned = { x: 0, y: 0 };
    const applyLean = () => {
      // The eye moves and keeps looking at the scene's middle distance, so the near layers (Kit, the foreground frame)
      // slide past the far ones (ridges, sky), as in a Wallpaper Engine parallax scene.
      camera.position.copy(restCamera).addScaledVector(restRight, leaned.x * BANNER_PARALLAX.x).addScaledVector(restUp, leaned.y * BANNER_PARALLAX.y);
      camera.lookAt(restTarget);
      camera.updateMatrixWorld(true);
      // Readable state for tests and QA: how far the view leans (-1..1).
      host.dataset.lean = `${leaned.x.toFixed(2)},${leaned.y.toFixed(2)}`;
    };
    resize(430, 180);

    // Lobby wallpaper: sand motes blowing across the camp in the low sun (one draw; fewer on a slow tier, none still).
    const moteCount = lobby && !still ? SAND_MOTES : 0;
    const motePositions = new Float32Array(Math.max(1, moteCount) * 3);
    const moteSeed = Array.from({ length: moteCount }, (_, i) => [((i * 0.6180339) % 1), ((i * 0.3819660 + .2) % 1), ((i * 0.7548776 + .5) % 1)] as const);
    const moteGeometry = new THREE.BufferGeometry(); moteGeometry.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
    const motes = new THREE.Points(moteGeometry, new THREE.PointsMaterial({ color: 0xffd9a8, size: .035, transparent: true, opacity: .75, depthWrite: false }));
    motes.name = 'banner-sand-motes'; motes.frustumCulled = false; motes.visible = moteCount > 0;
    if (moteCount) (layers?.fore ?? scene).add(motes);
    const blowMotes = (t: number) => {
      for (let i = 0; i < moteCount; i++) {
        const [a, b, c] = moteSeed[i]!;
        const travel = (a + t * (.035 + c * .03)) % 1;
        motePositions[i * 3] = 3.2 - travel * 6.6;
        motePositions[i * 3 + 1] = .12 + b * 1.1 + Math.sin(t * 1.3 + i) * .05;
        motePositions[i * 3 + 2] = -2.4 + c * 4.2 + Math.sin(t * .7 + i * 2.1) * .08;
      }
      moteGeometry.attributes.position!.needsUpdate = true;
    };
    if (moteCount) blowMotes(0);
    // Kit's breathing: a slow lift of the whole figure (his clip holds the point; this keeps him alive between talks).
    const kitRestY = kit.position.y, kitRestScale = kit.scale.y;
    const wallpaper = (t: number, dt: number) => {
      if (!lobby || still) return;
      const breath = Math.sin(t * Math.PI * 2 / BREATH.period);
      kit.position.y = kitRestY + breath * BREATH.amount * .6;
      kit.scale.y = kitRestScale * (1 + breath * BREATH.amount * .5);
      waveFlag(t);
      blowMotes(t);
      paper?.tick(t);
      // The low sun breathes a little, so the light on the sand is never frozen.
      sun.intensity = shown.sunPower * (1 + Math.sin(t * .45) * .05);
      // Parallax follows the pointer/tilt with a delay (Wallpaper Engine's "delay": no jerk, no snap). Left alone, the view
      // sways on its own in a slow figure eight (Wallpaper Engine "shake" of the whole scene), so 30 idle seconds always
      // show the layers sliding past each other; a moving pointer takes over smoothly.
      const sway = { x: Math.sin(t * Math.PI * 2 / IDLE_SWAY.period) * IDLE_SWAY.x, y: Math.sin(t * Math.PI * 4 / IDLE_SWAY.period) * IDLE_SWAY.y };
      const follow = 1 - Math.exp(-dt * BANNER_PARALLAX.follow);
      leaned.x += (THREE.MathUtils.clamp(lean.x + sway.x, -1, 1) - leaned.x) * follow;
      leaned.y += (THREE.MathUtils.clamp(lean.y + sway.y, -1, 1) - leaned.y) * follow;
      applyLean();
    };
    if (lobby && !still) {
      const onPointer = (event: PointerEvent) => {
        if (event.pointerType === 'touch') return;
        // Leans by where the pointer is on the window (as a wallpaper does), so it never jumps at the banner's edge.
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

    // ---- Lesson mode: lanterns, Kit's point, layer drift ----
    /** How many lanterns burn now (lesson mode). */
    let lit = 0;
    let clock = 0;
    /** The lantern Kit is pointing at (index), the time since the point began, and the yaw he turns from and to. */
    let pointing: { index: number; t: number; from: number; to: number } | null = null;
    let kitYaw = LESSON_KIT_REST;
    /** The yaw that puts the clip's pointing arm on lantern `index`. */
    const yawToward = (index: number) => {
      const to = chain[index]!.body.position;
      return Math.atan2(to.x - kitAt.x, to.z - kitAt.y) - KIT_POINT_AIM;
    };
    /** Lobby: the yaw that puts the pointing arm on the flag at the end of the route. */
    const yawTowardFlag = () => Math.atan2(flagAt.x - kitAt.x, flagAt.y - kitAt.y) - KIT_POINT_AIM;
    /** Lobby: Kit always shows the way, at the next dark lantern or, once all burn, at the flag. */
    const restingYaw = () => {
      if (!lobby) return LESSON_KIT_REST;
      return lit >= lanternCount ? yawTowardFlag() : yawToward(lit);
    };
    kitYaw = restingYaw();
    const ignite = (index: number, now: number, snap: boolean) => {
      const entry = chain[index]!;
      if (entry.on) return;
      entry.on = true; entry.since = now;
      if (snap) entry.ember = 1;
      lit = Math.max(lit, index + 1);
      if (lobby) cb.onLit?.(lit);
    };
    const paintLesson = () => {
      chain.forEach((entry, index) => {
        if (entry.on && entry.ember < 1) entry.ember = still ? 1 : easeOut((clock - entry.since) * 1000 / EMBER_RISE_MS);
        const age = (clock - entry.since) * 1000 / BEAT_MS;
        const ignition = entry.on && !still && age < 1 ? Math.sin(Math.PI * age) * (1 - age) : 0;
        entry.glass.emissiveIntensity = LANTERN_EMBER_STRENGTH * entry.ember * (1 + .24 * ignition);
        const strength = lobby ? 3.3 : LANTERN_LIGHT;
        entry.glow.intensity = entry.ember * strength * (1 + .045 * Math.sin(clock * 7.3 + index * 1.7) * (still ? 0 : 1)) + 3.4 * ignition;
        // The step that leads to this lantern glows with it.
        const inlay = steps[lobby ? index : index - 1];
        if (inlay) inlay.emissiveIntensity = (lobby ? CAMP_PATH_GLOW : STEP_GLOW_STRENGTH) * (entry.on ? still ? 1 : easeOut(age) : 0);
      });
      if (lobby) {
        const last = chain[lanternCount - 1]!;
        const arrival = lit === lanternCount ? still ? 1 : easeOut((clock - last.since) * 1000 / BEAT_MS) : 0;
        steps[lanternCount]!.emissiveIntensity = CAMP_PATH_GLOW * arrival;
        if (flagGlow) flagGlow.intensity = FLAG_LIGHT * arrival;
      }
      // Lobby wallpaper: the campfire always burns low and flickers, and grows as the lanterns light.
      const warmth = lobby ? .35 + .65 * lit / Math.max(1, lanternCount) : lit / Math.max(1, lanternCount);
      const flickerNow = lobby && !still ? .82 + .12 * Math.sin(clock * 9.1) + .06 * Math.sin(clock * 23.7) : 1;
      flames.forEach(({ mesh, flame, strength }) => { mesh.visible = warmth > .02; flame.emissiveIntensity = strength * warmth * flickerNow; });
      kit.rotation.y = kitYaw;
    };
    const drift = (dt: number) => {
      clock += dt;
      // The Lobby wallpaper gets its depth from the camera's parallax and each layer's own motion (bannerWallpaper).
      if (!layers || still || lobby) return;
      for (const name of ['far', 'kit', 'fore', 'light'] as const) {
        const { x, y, period } = DRIFT[name];
        const phase = clock * Math.PI * 2 / period;
        layers[name].position.set(x * Math.sin(phase), y * Math.sin(phase * .7 + 1), 0);
      }
      embers.forEach(({ points, positions, phase, origin }, index) => {
        const show = chain[index]!.on && embersShown > 0;
        points.visible = show;
        if (!show) return;
        points.geometry.setDrawRange(0, embersShown);
        for (let i = 0; i < embersShown; i++) {
          const life = (clock * .45 + phase[i]!) % 1;
          positions[i * 3] = origin.x + Math.sin((phase[i]! + clock * .3) * 6.28) * .09 * life;
          positions[i * 3 + 1] = origin.y + life * .75;
          positions[i * 3 + 2] = origin.z + Math.cos((phase[i]! + clock * .23) * 6.28) * .05 * life;
        }
        (points.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      });
    };
    /** The point lasts its clip; then Kit turns back to his resting three-quarter view (juice returns to rest). */
    const pointEnd = point?.getClip().duration ?? .7;
    let returning: { t: number; from: number } | null = null;
    /** Advances Kit's point and his turn back; true while either still runs. */
    const advancePoint = (dt: number) => {
      if (returning) {
        returning.t += dt;
        const done = easeOut(returning.t * 1000 / RETURN_MS);
        kitYaw = returning.from + turnBetween(returning.from, restingYaw()) * done;
        if (returning.t * 1000 < RETURN_MS) return true;
        returning = null;
        return lit < wantedLit;
      }
      if (!pointing) return false;
      pointing.t += dt;
      kitYaw = pointing.from + turnBetween(pointing.from, pointing.to) * easeOut(pointing.t * 1000 / TURN_MS);
      if (hold) {
        // Lobby: the held arm dips and jabs back to level at the lantern; it lights at the top, then Kit turns on.
        const jab = Math.sin(Math.PI * Math.min(1, pointing.t / KIT_POINT_HIT_S));
        holdPose(KIT_POINT_HOLD_S - (KIT_POINT_HOLD_S - KIT_JAB_FROM_S) * jab);
        if (pointing.t >= KIT_POINT_HIT_S) ignite(pointing.index, clock, false);
        if (chain[pointing.index]!.on && (clock - chain[pointing.index]!.since) * 1000 >= BEAT_MS) {
          pointing = null;
          if (lit >= wantedLit) returning = { t: 0, from: kitYaw };
        }
        return true;
      }
      if (pointing.t >= KIT_POINT_HIT_S) ignite(pointing.index, clock, false);
      const age = (clock - chain[pointing.index]!.since) * 1000;
      if (chain[pointing.index]!.on && age >= BEAT_MS && pointing.t >= pointEnd) {
        pointing = null;
        // The talk already asked for the next lantern: point straight at it instead of turning back first.
        if (lit >= wantedLit) returning = { t: 0, from: kitYaw };
      }
      return true;
    };
    /** Point at the next unlit lantern the talk asked for; any earlier ones the talk skipped light at once. */
    const nextPoint = () => {
      if (pointing || lit >= wantedLit) return false;
      returning = null;
      if (!lobby) for (let index = lit; index < wantedLit - 1; index++) ignite(index, clock, true);
      const index = lobby ? lit : wantedLit - 1;
      pointing = { index, t: 0, from: kitYaw, to: yawToward(index) };
      // A new step while the last point still plays starts the point again from the wind-up.
      if (point) { if (playing === point) point.reset().play(); else play(point); oneShot = true; }
      return true;
    };
    showLit = () => {
      if (!lesson) return;
      if (still) {
        // Reduced motion: the lanterns snap on and Kit holds his resting pose (no turn, no clip).
        for (let index = lit; index < wantedLit; index++) ignite(index, clock, true);
        if (lobby) kitYaw = restingYaw();
        paintLesson();
        loop?.wake();
        return;
      }
      if (!lobby) {
        if (pointing) ignite(pointing.index, clock, true);
        pointing = null;
      }
      nextPoint();
      kick();
    };

    // ---- The beat look (both modes) ----
    // One mutable look, eased from where it is toward the current beat.
    const shown = copyLook(BEATS[beat]!);
    let from = copyLook(shown);
    let elapsed = BEAT_MS + STEP_STAGGER_MS * ROUTE.length;
    let igniting = false;
    let flicker = 0;
    const paint = (route: number[], ignition: number) => {
      sun.color.copy(shown.sun); sun.intensity = shown.sunPower;
      ambient.color.copy(shown.sky); ambient.groundColor.copy(shown.ground); ambient.intensity = shown.ambient;
      // Lobby: the haze takes the horizon's peach so the far sandstone melts into the sky.
      air.copy(shown.air); fog.color.copy(lobby ? WALLPAPER_HAZE : shown.air);
      if (lesson) { paintLesson(); return; }
      glass!.emissiveIntensity = LANTERN_EMBER_STRENGTH * shown.ember * (1 + .24 * ignition);
      glow!.intensity = shown.ember * LANTERN_LIGHT * (1 + .045 * Math.sin(flicker * 7.3) * (still ? 0 : 1)) + 3.4 * ignition;
      steps.forEach((inlay, index) => { inlay.emissiveIntensity = STEP_GLOW_STRENGTH * route[index]!; });
      flames.forEach(({ mesh, flame, strength }) => { mesh.visible = shown.ember > .02; flame.emissiveIntensity = strength * shown.ember; });
      const yaw = THREE.MathUtils.lerp(faceCamera, faceLantern, shown.turn);
      kit.rotation.y = yaw;
    };
    const settle = () => {
      Object.assign(shown, copyLook(lobby ? CAMP_DUSK : BEATS[beat]!));
      paint(steps.map(() => shown.route), 0);
    };
    // Advance the eased transition; true while anything still moves.
    const advance = (dt: number) => {
      elapsed += dt * 1000;
      const target = lobby ? CAMP_DUSK : BEATS[beat]!;
      const t = easeOut(elapsed / BEAT_MS);
      shown.sun.lerpColors(from.sun, target.sun, t); shown.sky.lerpColors(from.sky, target.sky, t);
      shown.ground.lerpColors(from.ground, target.ground, t); shown.air.lerpColors(from.air, target.air, t);
      shown.sunPower = THREE.MathUtils.lerp(from.sunPower, target.sunPower, t);
      shown.ambient = THREE.MathUtils.lerp(from.ambient, target.ambient, t);
      shown.turn = THREE.MathUtils.lerp(from.turn, target.turn, t);
      // The ember rises fast (ART-019: 110 ms) and the steps follow one after another toward the flag.
      shown.ember = THREE.MathUtils.lerp(from.ember, target.ember, easeOut(elapsed / (target.ember > from.ember ? 110 : BEAT_MS)));
      shown.route = THREE.MathUtils.lerp(from.route, target.route, t);
      const route = steps.map((_, index) => THREE.MathUtils.lerp(from.route, target.route,
        easeOut((elapsed - (target.route > from.route ? index * STEP_STAGGER_MS : 0)) / BEAT_MS)));
      const progress = Math.min(1, elapsed / BEAT_MS);
      const ignition = igniting && progress < 1 ? Math.sin(Math.PI * progress) * (1 - progress) : 0;
      paint(route, ignition);
      return elapsed < BEAT_MS + STEP_STAGGER_MS * (steps.length - 1);
    };
    const busy = (dt: number) => {
      if (ended || paused) return false;
      flicker += dt;
      drift(dt);
      let moving = advancePoint(dt);
      if (!moving && lit < wantedLit) moving = nextPoint();
      moving = advance(dt) || moving;
      actor.update(Math.min(dt, .075));
      wallpaper(clock, dt);
      return moving || oneShot;
    };
    let animating = false;
    kick = () => {
      if (animating || paused || ended || !loop) return;
      animating = true;
      loop.animate(dt => {
        const more = busy(dt);
        if (!more) animating = false;
        return more;
      });
    };
    idleTick = dt => {
      if (ended || paused) return;
      flicker += dt;
      drift(dt);
      paint(steps.map(() => shown.route), 0);
      actor.update(Math.min(dt, .075));
      wallpaper(clock, dt);
    };

    showBeat = animate => {
      if (still || !animate) {
        settle();
        if (still) pose(beat);
        else if (!lesson) { play(beat === 2 ? cheer ?? idle : idle); oneShot = beat === 2 && !!cheer; }
        loop?.wake();
        return;
      }
      from = copyLook(shown);
      igniting = BEATS[beat]!.ember > from.ember;
      elapsed = 0;
      // Lesson mode: the beat sets the light only; Kit's clips follow the lanterns (lightTo).
      if (!lesson) {
        if (beat === 2 && (torch || cheer)) { play(torch ?? cheer, torch ? 2 : 1); oneShot = true; }
        else { play(idle); oneShot = false; }
      }
      kick();
    };

    // Start in the end state of the initial beat (the cover picture showed it already), with any lanterns the talk already
    // lit while the models loaded burning at once.
    if (lesson) for (let index = 0; index < wantedLit; index++) ignite(index, clock, true);
    if (lobby) kitYaw = restingYaw();
    settle();
    if (still) pose(beat);
    else if (!(lobby && holdPose())) play(idle);

    // A measured tier only changes how much the banner draws; it never removes the scene (HARBOR-10328: the loop reports a
    // Lite measurement through onLost, and the warm-up frames of a fresh scene can measure Lite on a capable PC).
    const applyTier = (tier: Tier) => {
      host.dataset.tier = tier;
      sun.castShadow = tier !== 'lite';
      const shadowSize = tier === 'high' || tier === 'medium' ? 512 : 256;
      if (sun.shadow.mapSize.x !== shadowSize) {
        sun.shadow.mapSize.set(shadowSize, shadowSize);
        sun.shadow.map?.dispose(); sun.shadow.map = null;
      }
      embersShown = EMBERS_PER_LANTERN[tier];
      if (tier === 'lite') surface.setPixelRatio(1);
    };
    let contextLost = false;
    // Registered before the loop's own listener, so a real context loss is known when onLost arrives.
    canvas.addEventListener('webglcontextlost', () => { contextLost = true; });
    const draw = () => surface.render(scene, camera);
    loop = createRenderLoop({
      canvas, renderer: surface, deferProbe: true, resize, draw,
      // The living wallpaper idles at 30 fps on display frames (the 24 fps timer plus the draw measured ~23 fps).
      idleFrameMs: lobby ? WALLPAPER_FRAME_MS : undefined,
      onReady: () => { if (!ended) { clearTimeout(timer); setState('ready'); } },
      onTier: applyTier,
      onLost: reason => {
        if (ended) return;
        // Director QA c93f413 item 5: still under 30 fps after the warm-up: the still picture of this same scene.
        if (reason === 'slow') { slowFallback(); return; }
        if (contextLost || loop?.tier !== 'lite') { fallback(); return; }
        applyTier('lite');
        // The loop stops booking frames when it reports Lite (and ignores a wake from inside its frame): book one after it.
        queueMicrotask(() => { if (!ended) loop?.wake(); });
      },
    });
    embersShown = EMBERS_PER_LANTERN[loop.tier];
    if (!still && !paused) loop.idle(idleTick);
    loop.probe();
  };

  void (async () => {
    try {
      const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
      const assets = new Map<AssetKey, GLTF>();
      await Promise.all((Object.entries(lobby ? LOBBY_FILES : lesson ? LESSON_FILES : FILES) as [AssetKey, string][]).map(async ([key, url]) => {
        cb.onAsset?.(url);
        const response = await fetch(url, { signal: abort.signal, credentials: 'omit' });
        if (!response.ok) throw new Error(`Banner model unavailable: ${key}`);
        const bytes = await response.arrayBuffer();
        // Kit's WebP textures sit next to its GLB.
        const base = new URL('.', new URL(url, document.baseURI)).href;
        const model = await loader.parseAsync(bytes, base);
        // A model that lands after a fallback or dispose is freed at once.
        if (ended) { disposeModels([model.scene]); return; }
        parsed.push(model);
        assets.set(key, model);
      }));
      if (ended || !renderer) return;
      build(assets, renderer);
    } catch {
      fallback();
    }
  })();

  return {
    setBeat(next) {
      if (next === beat) return;
      beat = next;
      host.dataset.beat = String(next);
      if (!ended) showBeat(true);
    },
    setPaused(next) {
      if (ended || next === paused) return;
      paused = next;
      if (!loop) return;
      if (paused) loop.idle(null);
      else if (!still && idleTick) {
        loop.idle(idleTick);
        // Finish a transition, clip or lantern that the pause cut short.
        kick();
      }
    },
    lightTo,
    dispose: teardown,
  };
}
