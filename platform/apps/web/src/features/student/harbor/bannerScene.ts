// Harbor story banner, Coding Knight Full mode: a small real-3D camp vignette that answers the Talk button's three beats
// (place → problem → result). Kit (rigged Meshy, 24 joints, clips kit_idle/kit_walk/kit_cheer/kit_plant/kit_torch), the
// ART-007 lantern, the ART-014 camp ground and arch, the chart camp tent, the ART-017 route steps, the flag and the ART-010
// Coding Knight tower island, in one tilted camera. Built on the Camp stage's patterns (desertStageScene: fit-to-size,
// lantern glass emissive, ART-019 ignition values) and the shared render loop (pauses off screen and in a hidden tab, steps
// down to Lite). Any failure leaves the cover picture underneath.
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { antialiasFor, createRenderLoop, type RenderLoop } from '@algorithmics/stage3d';
import { disposeModels } from '../../auth/journey/models';
// Existing Blender chart models (no new booking): the desert-map camp (tent, campfire, bedroll, sign) and the ART-010
// lantern-tower island the Harbor sea already shows (approved banner #7055: camp on the left, tower on the right).
import campTentUrl from '../chart/assets/desert-map-r1/camp.glb?url';
import towerIslandUrl from '../chart/assets/sea-map-r1/knight.glb?url';

export type BannerBeat = 0 | 1 | 2;
export type BannerState = 'loading' | 'ready' | 'fallback';
export type BannerScene = { setBeat(beat: BannerBeat): void; setPaused(paused: boolean): void; dispose(): void };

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

export const BANNER_TIMEOUT_MS = 20_000;
/** design.md elastic stepper / ART-019 cue length. */
const BEAT_MS = 420;
/** Each route step lights this much after the one before it, toward the flag. */
const STEP_STAGGER_MS = 90;
/** ART-007 contract: lit glass emissive, linear RGB, at strength 1.8; ART-019 settled point light 7.5. */
const LANTERN_EMBER = new THREE.Color().setRGB(1, .29, .04, THREE.LinearSRGBColorSpace);
const LANTERN_EMBER_STRENGTH = 1.8;
const LANTERN_LIGHT = 7.5;
const STEP_GLOW = new THREE.Color(0xff9a3c);
const STEP_GLOW_STRENGTH = .85;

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
/** Camera direction from its target: one tilted 2.5D view (about 31° down), a little from the left so blocks show sides. */
const VIEW_DIR = new THREE.Vector3(.1, .62, 1).normalize();
/** Frame margins in NDC (the Talk button sits top right, so the right and top keep a little more room). */
const MARGIN = { left: .06, right: .1, top: .1, bottom: .05 } as const;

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
const copyLook = (from: Look): Look => ({ ...from, sun: from.sun.clone(), sky: from.sky.clone(), ground: from.ground.clone(), air: from.air.clone() });
const easeOut = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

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

export function mountBanner(host: HTMLElement, init: { beat: BannerBeat; still: boolean },
  cb: { onState(state: BannerState): void; onAsset?(url: string): void }): BannerScene {
  const { still } = init;
  let beat: BannerBeat = init.beat;
  let paused = false;
  let state: BannerState = 'loading';
  let ended = false;
  const abort = new AbortController();
  const parsed: GLTF[] = [];
  const scene = new THREE.Scene();
  let renderer: THREE.WebGLRenderer | undefined;
  let loop: RenderLoop | undefined;
  let mixer: THREE.AnimationMixer | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** Applies the current beat once the scene exists (set below). */
  let showBeat: (animate: boolean) => void = () => {};
  let idleTick: ((dt: number) => void) | null = null;
  let resume: ((dt: number) => boolean) | null = null;

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.className = 'harbor-banner-canvas';
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  host.appendChild(canvas);
  host.dataset.beat = String(beat);

  const setState = (next: BannerState) => {
    if (state === next && next !== 'loading') return;
    state = next;
    host.dataset.state = next;
    cb.onState(next);
  };
  const teardown = () => {
    if (ended) return;
    ended = true;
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

  host.dataset.state = 'loading';
  cb.onState('loading');

  // No WebGL: fall back before downloading a single model.
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: antialiasFor(), alpha: false, powerPreference: 'low-power' });
  } catch {
    fallback();
    return { setBeat: next => { beat = next; host.dataset.beat = String(next); }, setPaused: () => {}, dispose: teardown };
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
    const rim = new THREE.DirectionalLight(0xb7bdff, .55);
    rim.position.set(3, 2.6, -5);
    const ambient = new THREE.HemisphereLight(0xffffff, 0xffffff, 1);
    scene.add(sun, sun.target, rim, ambient);

    // ART-014 sits at identity in board space; the sand mesh is the ground every prop stands on.
    const environment = assets.get('environment')!.scene;
    let sand: THREE.Object3D | undefined;
    environment.traverse(node => {
      if (!(node instanceof THREE.Mesh)) return;
      node.receiveShadow = true;
      node.castShadow = node.name !== 'ART014_SandGround';
      if (node.name === 'ART014_SandGround') sand = node;
    });
    scene.add(environment);
    scene.updateMatrixWorld(true);
    const probe = new THREE.Raycaster();
    const groundAt = (x: number, z: number) => {
      if (!sand) return 0;
      probe.set(new THREE.Vector3(x, 20, z), new THREE.Vector3(0, -1, 0));
      return probe.intersectObject(sand, false)[0]?.point.y ?? 0;
    };
    const stand = (object: THREE.Object3D, at: THREE.Vector2) => { object.position.set(at.x, groundAt(at.x, at.y), at.y); scene.add(object); return object; };

    // Kit: the baked-metal texture was lit against a studio environment; soften metalness as the Camp stage does.
    const kitAsset = assets.get('kit')!;
    const kitModel = kitAsset.scene;
    kitModel.traverse(node => {
      if (!(node instanceof THREE.Mesh)) return;
      (Array.isArray(node.material) ? node.material : [node.material]).forEach(paint => {
        if (paint instanceof THREE.MeshStandardMaterial) paint.metalness *= .45;
      });
    });
    const kit = stand(fit(kitModel, KIT_HEIGHT, 'banner-kit'), KIT_AT);
    const clip = (name: string) => kitAsset.animations.find(asset => asset.name === `kit_${name}`);
    const actor = new THREE.AnimationMixer(kitModel);
    mixer = actor;
    const action = (name: string, once: boolean) => {
      const found = clip(name);
      if (!found) return undefined;
      const made = actor.clipAction(found);
      if (once) { made.setLoop(THREE.LoopOnce, 1); made.clampWhenFinished = true; }
      return made;
    };
    const idle = action('idle', false);
    const torch = action('torch', true);
    const cheer = action('cheer', true);
    let playing: THREE.AnimationAction | undefined;
    const play = (next: THREE.AnimationAction | undefined, speed = 1) => {
      if (!next || next === playing) return;
      playing?.fadeOut(.12);
      next.reset().setEffectiveWeight(1).setEffectiveTimeScale(speed).fadeIn(.12).play();
      playing = next;
    };
    let oneShot = false;
    actor.addEventListener('finished', event => {
      if (event.action === torch && beat === 2 && cheer) play(cheer);
      else { play(idle); oneShot = false; }
    });
    /** Reduced motion: one held pose per beat, no clip runs. */
    const pose = (target: BannerBeat) => {
      actor.stopAllAction();
      playing = undefined;
      const held = target === 2 ? cheer ?? idle : idle;
      if (!held) return;
      held.reset().setEffectiveWeight(1).play();
      held.time = target === 2 && held === cheer ? held.getClip().duration * .5 : 0;
      held.paused = true;
      actor.update(0);
    };
    const faceCamera = .55;
    const faceLantern = Math.atan2(LANTERN_AT.x - KIT_AT.x, LANTERN_AT.y - KIT_AT.y);

    // ART-007 lantern: its own glass material carries the ember; the point light sits just in front of the chamber.
    const lanternObject = assets.get('lantern')!.scene;
    const glass = ownMaterial(lanternObject, 'ART007_LanternGlass');
    if (!glass) throw new Error('Missing ART-007 lantern glass');
    glass.emissive.copy(LANTERN_EMBER);
    const lantern = stand(fit(lanternObject, LANTERN_SIZE, 'banner-lantern'), LANTERN_AT);
    lantern.updateMatrixWorld(true);
    const glow = new THREE.PointLight(0xffac4a, 0, 4.4, 2);
    glow.name = 'banner-lantern-glow';
    glow.position.copy(lanternObject.localToWorld(new THREE.Vector3(0, .23, 0))).add(new THREE.Vector3(0, .15, .08));
    scene.add(glow);

    // ART-017 route steps toward the flag; each owns its inlay so the glow can run step by step.
    const stepTemplate = fit(assets.get('step')!.scene, STEP_SIZE, 'banner-step');
    const steps = ROUTE.map(([x, z], index) => {
      const step = index === 0 ? stepTemplate : stepTemplate.clone(true);
      const inlay = ownMaterial(step, 'Inlay tile') ?? new THREE.MeshStandardMaterial();
      inlay.emissive.copy(STEP_GLOW);
      inlay.emissiveIntensity = 0;
      const next = ROUTE[index + 1] ?? [FLAG_AT.x, FLAG_AT.y];
      step.rotation.y = Math.atan2(next[0] - x, next[1] - z);
      stand(step, new THREE.Vector2(x, z)).position.y += .01;
      return inlay;
    });
    const flag = stand(fit(assets.get('flag')!.scene, FLAG_SIZE, 'banner-flag'), FLAG_AT);
    flag.rotation.y = -.5;

    // The camp tent (desert-map camp.glb): its own sand disc is dropped and the tent floor (the disc's top) stands on the
    // ART-014 sand, turned a little so the tent shows its side; the campfire sits between the tent and Kit.
    const campModel = assets.get('camp')!.scene;
    const campFloor = dropMeshes(campModel, ['sand_top', 'sand_side']);
    const camp = stand(fit(campModel, CAMP_SIZE, 'banner-camp', campFloor), CAMP_AT);
    camp.rotation.y = .3;
    // Its campfire burns with the lantern (dark on the place and problem beats, lit on the result beat).
    const flames: { mesh: THREE.Mesh; flame: THREE.MeshStandardMaterial; strength: number }[] = [];
    for (const name of ['flame_glow', 'flame_core_glow']) {
      const flame = ownMaterial(campModel, name);
      if (!flame) continue;
      campModel.traverse(node => { if (node instanceof THREE.Mesh && node.material === flame) flames.push({ mesh: node, flame, strength: flame.emissiveIntensity }); });
    }

    // The ART-010 tower island: its grass top a low mesa above the sand, its rock base buried, behind the flag.
    const tower = stand(fit(assets.get('tower')!.scene, TOWER_SIZE, 'banner-tower', 0), TOWER_AT);
    tower.position.y += TOWER_LIFT;
    tower.rotation.y = -.35;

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
    [lantern, camp, flag].forEach(object => frameBox(object));
    frameBox(tower, groundAt(TOWER_AT.x, TOWER_AT.y));
    const frameCentre = new THREE.Box3().setFromPoints(framePoints).getCenter(new THREE.Vector3());

    const camera = new THREE.PerspectiveCamera(26, 430 / 180, .1, 60);
    const target = new THREE.Vector3();
    const right = new THREE.Vector3();
    const up = new THREE.Vector3();
    const point = new THREE.Vector3();
    const place = (distance: number) => {
      camera.position.copy(target).addScaledVector(VIEW_DIR, distance);
      camera.lookAt(target);
      camera.updateMatrixWorld(true);
      camera.updateProjectionMatrix();
    };
    const projected = () => {
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (const corner of framePoints) {
        point.copy(corner).project(camera);
        minX = Math.min(minX, point.x); maxX = Math.max(maxX, point.x);
        minY = Math.min(minY, point.y); maxY = Math.max(maxY, point.y);
      }
      return { minX, maxX, minY, maxY };
    };
    const resize = (width: number, height: number) => {
      if (width < 2 || height < 2) return;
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
    };
    resize(430, 180);

    // One mutable look, eased from where it is toward the current beat.
    const shown = copyLook(BEATS[beat]!);
    let from = copyLook(shown);
    let elapsed = BEAT_MS + STEP_STAGGER_MS * ROUTE.length;
    let igniting = false;
    let flicker = 0;
    const paint = (route: number[], ignition: number) => {
      sun.color.copy(shown.sun); sun.intensity = shown.sunPower;
      ambient.color.copy(shown.sky); ambient.groundColor.copy(shown.ground); ambient.intensity = shown.ambient;
      air.copy(shown.air); fog.color.copy(shown.air);
      glass.emissiveIntensity = LANTERN_EMBER_STRENGTH * shown.ember * (1 + .24 * ignition);
      glow.intensity = shown.ember * LANTERN_LIGHT * (1 + .045 * Math.sin(flicker * 7.3) * (still ? 0 : 1)) + 3.4 * ignition;
      steps.forEach((inlay, index) => { inlay.emissiveIntensity = STEP_GLOW_STRENGTH * route[index]!; });
      flames.forEach(({ mesh, flame, strength }) => { mesh.visible = shown.ember > .02; flame.emissiveIntensity = strength * shown.ember; });
      const yaw = THREE.MathUtils.lerp(faceCamera, faceLantern, shown.turn);
      kit.rotation.y = yaw;
    };
    const settle = () => {
      Object.assign(shown, copyLook(BEATS[beat]!));
      paint(steps.map(() => shown.route), 0);
    };
    // Advance the eased transition; true while anything still moves.
    const advance = (dt: number) => {
      elapsed += dt * 1000;
      const target = BEATS[beat]!;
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
      const moving = advance(dt);
      actor.update(Math.min(dt, .075));
      return moving || oneShot;
    };
    resume = busy;
    idleTick = dt => {
      if (ended || paused) return;
      flicker += dt;
      paint(steps.map(() => shown.route), 0);
      actor.update(Math.min(dt, .075));
    };

    showBeat = animate => {
      if (still || !animate) {
        settle();
        if (still) pose(beat);
        else { play(beat === 2 ? cheer ?? idle : idle); oneShot = beat === 2 && !!cheer; }
        loop?.wake();
        return;
      }
      from = copyLook(shown);
      igniting = BEATS[beat]!.ember > from.ember;
      elapsed = 0;
      if (beat === 2 && (torch || cheer)) { play(torch ?? cheer, torch ? 2 : 1); oneShot = true; }
      else { play(idle); oneShot = false; }
      if (!paused) loop?.animate(busy);
    };

    // Start in the end state of the initial beat (the cover picture showed it already).
    settle();
    if (still) pose(beat);
    else play(idle);

    const draw = () => surface.render(scene, camera);
    loop = createRenderLoop({
      canvas, renderer: surface, deferProbe: true, resize, draw,
      onReady: () => { if (!ended) { clearTimeout(timer); setState('ready'); } },
      onLost: fallback,
    });
    if (!still && !paused) loop.idle(idleTick);
    loop.probe();
  };

  void (async () => {
    try {
      const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
      const assets = new Map<AssetKey, GLTF>();
      await Promise.all((Object.entries(FILES) as [AssetKey, string][]).map(async ([key, url]) => {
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
        // Finish a transition or clip that the pause cut short.
        if (resume) loop.animate(resume);
      }
    },
    dispose: teardown,
  };
}
