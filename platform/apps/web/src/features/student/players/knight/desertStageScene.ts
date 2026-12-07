import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { antialiasFor, createRenderLoop } from '@algorithmics/stage3d';
import type { GridCell, SpriteClip } from '@algorithmics/ui';
import { disposeModels } from '../../../auth/journey/models';
import { ck8KitAssetUrl } from '../../assets/ck8KitAssets';
import { buildStageKit } from './expeditionStageKit';
import { createLanternCue } from './lanternCue';
import type { Board, Point, State } from './rules';

export type DesertPicture = {
  shown: State;
  clip: SpriteClip;
  cells: GridCell[][];
  /** Cells Kit has walked off this run, in order (the same list the HTML board marks). */
  walked: readonly string[];
};

// #7906 S1 pack: ART-014 environment, ART-007 lantern and ART-017 route step replace the a980f8c0 procedural set.
const files = {
  kit: ['characters', 'kit-meshy-web'],
  camp: ['models', 'desert-camp-tripo-web'],
  environment: ['models', 'art-014-camp-environment'],
  lantern: ['props', 'art-007-camp-lantern'],
  step: ['props', 'ck-route-step'],
  flag: ['props', 'ck-desert-flag'],
} as const;
/** ART-007 contract: lit glass emissive, linear RGB, at strength 1.8. */
const LANTERN_EMBER = new THREE.Color().setRGB(1, .29, .04, THREE.LinearSRGBColorSpace);
const LANTERN_EMBER_STRENGTH = 1.8;

function stageObject(asset: GLTF, size: number) {
  const object = asset.scene;
  object.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(object);
  const center = bounds.getCenter(new THREE.Vector3());
  const range = bounds.getSize(new THREE.Vector3());
  const scale = size / Math.max(range.x, range.y, range.z);
  object.scale.multiplyScalar(scale);
  object.position.sub(new THREE.Vector3(center.x, bounds.min.y, center.z).multiplyScalar(scale));
  object.traverse(node => {
    if (node instanceof THREE.Mesh) node.castShadow = node.receiveShadow = true;
  });
  const holder = new THREE.Group().add(object);
  return { holder, object, clips: asset.animations };
}

const material = (color: number) => new THREE.MeshStandardMaterial({ color, roughness: .87 });

function stoneGrain() {
  const swatch = document.createElement('canvas');
  swatch.width = swatch.height = 96;
  const context = swatch.getContext('2d')!;
  context.fillStyle = '#eee7de';
  context.fillRect(0, 0, 96, 96);
  let random = 17;
  const next = () => (random = (random * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 740; i++) {
    context.fillStyle = i % 3 === 0 ? '#79694f20' : '#fff8d92a';
    context.fillRect(next() * 96, next() * 96, 1 + next() * 3, 1 + next());
  }
  const texture = new THREE.CanvasTexture(swatch);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export async function startDesertStage(canvas: HTMLCanvasElement, board: Board, picture: () => DesertPicture,
  signal: AbortSignal, ready: () => void, lost: () => void) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const assets = new Map<keyof typeof files, GLTF>();
  const scene = new THREE.Scene();
  let renderer: THREE.WebGLRenderer | undefined;
  let stopLoop = () => {};
  let kit: ReturnType<typeof buildStageKit> | undefined;
  const dispose = () => {
    signal.removeEventListener('abort', dispose);
    stopLoop();
    kit?.mixer.stopAllAction();
    if (kit) kit.mixer.uncacheRoot(kit.mixer.getRoot());
    disposeModels([scene, ...[...assets.values()].map(asset => asset.scene)]);
    assets.clear();
    renderer?.dispose();
  };

  signal.addEventListener('abort', dispose, { once: true });
  try {
    await Promise.allSettled(Object.entries(files).map(async ([key, [group, name]]) => {
      const response = await fetch(ck8KitAssetUrl(group, name), { signal, credentials: 'omit' });
      if (!response.ok) throw new Error('Desert scene model unavailable');
      const model = await loader.parseAsync(await response.arrayBuffer(), new URL('.', response.url).href);
      if (signal.aborted) disposeModels([model.scene]);
      else assets.set(key as keyof typeof files, model);
    }));
    if (signal.aborted) return;
    if (assets.size !== Object.keys(files).length) throw new Error('Desert scene models unavailable');

    const surface = new THREE.WebGLRenderer({ canvas, antialias: antialiasFor(), powerPreference: 'low-power' });
    renderer = surface;
    surface.setClearColor(0x765475);
    surface.toneMapping = THREE.ACESFilmicToneMapping;
    surface.toneMappingExposure = 1.14;
    surface.shadowMap.enabled = true;
    surface.shadowMap.type = THREE.PCFShadowMap;
    scene.fog = new THREE.Fog(0x9f747c, 8.7, 19);
    const sunlight = new THREE.DirectionalLight(0xffcb99, 2.55);
    sunlight.position.set(-4, 5.8, 1.6);
    sunlight.castShadow = true;
    sunlight.shadow.mapSize.set(512, 512);
    Object.assign(sunlight.shadow.camera, { left: -5.4, right: 5.4, top: 4.7, bottom: -4.7, near: .5, far: 18 });
    sunlight.shadow.normalBias = .035;
    const twilight = new THREE.DirectionalLight(0xb1b9ff, .95);
    twilight.position.set(3.1, 2.7, -5.5);
    scene.add(sunlight, twilight, new THREE.HemisphereLight(0xc6caef, 0x815266, 1.6));

    const coordinate = ({ x, y }: Point) => new THREE.Vector3(x - (board.width - 1) / 2, 0, y - (board.height - 1) / 2);
    const put = (geometry: THREE.BufferGeometry, paint: THREE.Material, x: number, y: number, z: number) => {
      const mesh = new THREE.Mesh(geometry, paint);
      mesh.position.set(x, y, z);
      mesh.receiveShadow = true;
      scene.add(mesh);
      return mesh;
    };
    // ART-014 owns the ground, perimeter rock, far sandstone and arch; it sits at identity in board space.
    const environment = assets.get('environment')!.scene;
    environment.traverse(node => {
      if (node instanceof THREE.Mesh) { node.receiveShadow = true; node.castShadow = node.name !== 'ART014_SandGround'; }
    });
    scene.add(environment);
    const pigment = new THREE.Color();

    const stone = new THREE.DodecahedronGeometry(.4, 0);
    const strata = stone.attributes.position!;
    const tint = new Float32Array(strata.count * 3);
    for (let index = 0; index < strata.count; index++) {
      const bands = .70 + .19 * Math.sin(strata.getY(index) * 23 + strata.getX(index) * 1.7);
      pigment.setRGB(bands, bands * .89, bands * .87).toArray(tint, index * 3);
    }
    stone.setAttribute('color', new THREE.BufferAttribute(tint, 3));
    const rough = new THREE.MeshStandardMaterial({ color: 0xc09a78, roughness: .92, vertexColors: true, map: stoneGrain() });

    const camp = stageObject(assets.get('camp')!, 3.15).holder;
    camp.name = 'Tripo desert camp';
    camp.position.set(1.58, -.52, -2.78);
    camp.rotation.y = -.45;
    scene.add(camp);

    const flag = stageObject(assets.get('flag')!, .93).holder;
    flag.position.copy(coordinate(board.flag));
    flag.visible = false;
    scene.add(flag);
    const lanternTile = board.lanterns[0]!;
    // ART-007: one model instance for every state; its own glass material carries the lit ember.
    const lanternModel = stageObject(assets.get('lantern')!, .78);
    const lantern = lanternModel.holder;
    // QA #8436: beside Kit on the camera's right, a little toward the lens, so the lit chamber is never behind Kit's body
    // when Kit stands on the lantern tile (the phone camera looks down -z from +z).
    lantern.position.copy(coordinate(lanternTile)).add(new THREE.Vector3(.36, 0, .06));
    scene.add(lantern);
    let glass: THREE.MeshStandardMaterial | undefined;
    lanternModel.object.traverse(node => {
      if (!(node instanceof THREE.Mesh) || !(node.material instanceof THREE.MeshStandardMaterial)) return;
      if (node.material.name !== 'ART007_LanternGlass') return;
      glass ??= node.material.clone();
      node.material = glass;
    });
    if (!glass) throw new Error('Missing ART-007 lantern glass');
    glass.emissive.copy(LANTERN_EMBER);
    glass.emissiveIntensity = 0;
    // ART-019: the light sits just above and in front of the actual chamber (model 0, .23, 0).
    lantern.updateMatrixWorld(true);
    const chamber = lanternModel.object.localToWorld(new THREE.Vector3(0, .23, 0));
    const glow = new THREE.PointLight(0xffac4a, 0, 4.25, 2);
    glow.position.copy(chamber).add(new THREE.Vector3(0, .15, .06));
    scene.add(glow);
    const cue = createLanternCue(picture().cells[lanternTile.y]?.[lanternTile.x]?.lit === true);

    const ledge = new RoundedBoxGeometry(.99, .41, .99, 1, .05);
    const path = new RoundedBoxGeometry(.985, .19, .985, 2, .065);
    const under = material(0x85594c), paving = [material(0xdcb58c), material(0xe2bd92), material(0xd5a97e)];
    const grain = rough.map;
    [under, ...paving].forEach(paint => { paint.map = grain; });
    const reveal = new THREE.MeshStandardMaterial({ color: 0xe4a468, roughness: .85, emissive: 0xff7733 });
    const tiles: { point: Point; group: THREE.Group }[] = [];
    for (let y = 0; y < board.height; y++) {
      for (let x = 0; x < board.width; x++) {
        const point = { x, y }, kind = board.tile(point);
        if (kind === 'gap') continue;
        const p = coordinate(point);
        const base = put(ledge, under, 0, -.30, 0);
        const top = put(path, kind === 'hidden' ? reveal : paving[(x + y * 2) % paving.length]!, 0, -.095, 0);
        const group = new THREE.Group().add(base, top);
        group.position.copy(p);
        base.castShadow = true;
        if (kind === 'rock') {
          const blocking = put(stone, rough, 0, .17, 0);
          blocking.scale.set(1.05, .88, 1.02);
          blocking.castShadow = true;
          group.add(blocking);
        }
        tiles.push({ point, group });
        scene.add(group);
      }
    }

    const actor = buildStageKit(stageObject(assets.get('kit')!, 1.08));
    kit = actor;
    actor.root.position.copy(coordinate(picture().shown.at));
    actor.root.rotation.y = .72;
    scene.add(actor.root);
    const contactPad = put(new THREE.CircleGeometry(.35, 28), new THREE.MeshBasicMaterial({
      color: 0x4a3b52, transparent: true, opacity: .64, depthWrite: false,
    }), actor.root.position.x, .012, actor.root.position.z);
    contactPad.rotation.x = -Math.PI / 2;
    const kitRing = put(new THREE.RingGeometry(.29, .34, 28), new THREE.MeshBasicMaterial({
      color: 0xffe4ab, transparent: true, opacity: .9, depthWrite: false,
    }), actor.root.position.x, .018, actor.root.position.z);
    kitRing.rotation.x = -Math.PI / 2;
    // ART-017: a footprint marks each cell Kit has walked off; Light, bumps and repeats add none.
    const stepModel = assets.get('step')!.scene;
    stepModel.traverse(node => { if (node instanceof THREE.Mesh) node.receiveShadow = true; });
    // The footprints follow the player's walked list, so taps faster than a frame never drop a step (QA #8436 rerun).
    const trail = new Map<string, THREE.Object3D>();
    const syncTrail = (walked: readonly string[]) => {
      trail.forEach((step, id) => { if (!walked.includes(id)) { scene.remove(step); trail.delete(id); } });
      for (const id of walked) {
        if (trail.has(id)) continue;
        const [x, y] = id.split(',').map(Number) as [number, number];
        const step = stepModel.clone();
        step.position.copy(coordinate({ x, y })).add(new THREE.Vector3(0, .012, .18));
        trail.set(id, step);
        scene.add(step);
      }
    };
    const camera = new THREE.OrthographicCamera(-4.8, 4.8, 3, -3, .1, 30);

    const resize = (width: number, height: number) => {
      const aspect = Math.max(.25, width / Math.max(1, height));
      const narrow = aspect < 1.45;
      camera.position.set(narrow ? .18 : .55, narrow ? 7.05 : 6.35, narrow ? 6.65 : 7.6);
      camera.lookAt(0, -.12, narrow ? -.39 : -.73);
      actor.root.scale.setScalar(narrow ? 1.13 : 1);
      const half = Math.max((board.width + (narrow ? .65 : 1.55)) / (2 * aspect), 2.55);
      Object.assign(camera, { left: -half * aspect, right: half * aspect, top: half, bottom: -half });
      camera.updateProjectionMatrix();
    };
    let last = picture().shown.taps;
    let clock = 0;
    let facing = actor.root.rotation.y;

    const loop = createRenderLoop({
      canvas, renderer: surface, deferProbe: true, onReady: ready, onLost: lost, resize,
      draw: () => surface.render(scene, camera),
    });
    stopLoop = loop.dispose;
    resize(canvas.clientWidth, canvas.clientHeight);
    loop.idle(seconds => {
      const dt = Math.min(seconds, .075);
      const { shown, cells, clip, walked } = picture();
      const target = coordinate(shown.at);
      const reset = shown.taps < last;
      last = shown.taps;
      clock += seconds * 1000;
      const isLit = cells[lanternTile.y]?.[lanternTile.x]?.lit === true;
      const glowing = cue(isLit, clock, { reset });
      const goal = cells[board.flag.y]?.[board.flag.x]?.kind === 'flag';
      flag.visible = goal;
      glow.intensity = glowing.light;
      glass!.emissiveIntensity = LANTERN_EMBER_STRENGTH * glowing.emberScale;
      reveal.emissiveIntensity = glowing.pathEmission;
      for (const { point, group } of tiles) group.visible = cells[point.y]?.[point.x]?.kind !== 'gap';

      syncTrail(walked);
      if (reset) {
        actor.root.position.copy(target);
        facing = actor.root.rotation.y = .72;
      }
      const dx = target.x - actor.root.position.x, dz = target.z - actor.root.position.z;
      const moving = dx * dx + dz * dz > .002;
      if (moving) facing = Math.atan2(dx, dz);
      actor.root.position.lerp(target, 1 - Math.exp(-17 * dt));
      contactPad.position.x = kitRing.position.x = actor.root.position.x;
      contactPad.position.z = kitRing.position.z = actor.root.position.z;
      const angle = facing - actor.root.rotation.y;
      actor.root.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-12 * dt));
      actor.switchTo(moving ? 'walk' : glowing.pose === 'torch' ? 'torch' : clip === 'cheer' ? 'cheer' : 'idle', reset);
      actor.mixer.update(dt);
    });
  } catch (error) {
    dispose();
    throw error;
  }
}
