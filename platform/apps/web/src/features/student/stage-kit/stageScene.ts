// The shared 3D stage (Owner #11777: one stage kit for every CK world, later Mars and HKICO games). A fixed high-angle
// orthographic camera over raised tiles that stand in the theme's own diorama, Kit from Meshy, fog of war that the
// learner's actions clear, and lanterns that really light the scene. It reads a StagePicture every frame it draws and
// never decides a rule. Two modes: 'full' (tweens, idle life at 30 fps, shadows) and 'still' (Lite and reduced motion:
// the same scene and the same light, drawn only when the picture changes, every change shown at once).
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { StageQuality, antialiasFor, createRenderLoop, type LostReason } from '@algorithmics/stage3d';
import { disposeModels } from '../../auth/journey/models';
import { ck8KitAssetUrl } from '../assets/ck8KitAssets';
import { buildKitActor, type KitActor } from './kitActor';
import { dragonScene } from './dragonScene';
import { TOWER_BASE } from './dragonMotion';
import { livingScene } from './livingScene';
import { environmentFor } from './environments';
import { createWorld, worldAssets, type CameraView } from './world3d';
import { m2For, m2Assets, createM2 } from './world3d/m2';
import { approved, DATE_HEIGHT, fieldAssets, fieldFor, needOldBeds } from './world3d/fieldAssets';
import { createField } from './world3d/fields';
import { castleScene } from './castleScene';
import { snowPass, frozenWalls } from './frostScene';
import { stoneGuardians } from './stoneGuardians';
import { BLOCK_HEIGHT, BLOCK_SIZE, BRACE_OFFSET, PUSH_MS, pushFrame, pushRig } from './courtyardMotion';
import { groundTileAt, groundTiles, type GroundTile } from './groundTiles';
import type { StageAsset, StageBedKind, StageBedState, StageLanternStyle, StageLook, StagePicture, StagePoint } from './types';

export type { CameraView } from './world3d';
export type StageMode = 'full' | 'still';
export interface StageTheme {
  id: string;
  look: StageLook;
  kit: StageAsset;
  flag: StageAsset;
  /** The flag's cloth node (it waves), if the model has one. */
  flagCloth?: string;
  crab?: StageAsset & { size: number; idle: string; retreat: string };
  step?: StageAsset;
  /** Tile models (top + base, 0.98 x 0.2 x 0.98, top at y 0.2): cycled across the board. Without them, rounded blocks. */
  tiles?: readonly StageAsset[];
  /** Blocking rocks for rock cells, cycled. Without them, a faceted stone. */
  rocks?: readonly StageAsset[];
  lantern?: StageLanternStyle & { group: StageAsset['group']; format?: 'glb' | 'gltf' };
  /**
   * Seed-bed props: one model holding a root node per bed kind and state (`nodes`). A bed cell shows the node for its
   * state; `sprout` grows the dry node into the grown one in Full and snaps in the still path.
   */
  beds?: StageAsset & { size: number; nodes: Readonly<Record<StageBedKind, Readonly<Record<'dry' | 'grown', string>>>> };
  /** Tile-top colour when a cell's `ground` is grass (sand uses `look.tileTops`). Placeholder until authored tiles land. */
  grassTop?: number;
  /** Authored ground variants with their walkable tops already at y=0. */
  groundTiles?: Readonly<Record<GroundTile, StageAsset>>;
  grownPalm?: StageAsset;
  block?: StageAsset;
  tower?: { dragon: StageAsset; tower: StageAsset; torch: StageAsset; hearth: StageAsset };
  castle?: { key: StageAsset; door: StageAsset; wall: StageAsset };
  guardians?: { actor: StageAsset; token: StageAsset; pads: StageAsset };
  frost?: { ridge: StageAsset; tree: StageAsset; wall: readonly [StageAsset, StageAsset, StageAsset, StageAsset] };
  /** The theme's own set dressing, loaded with the stage and placed around the board. */
  props: readonly (StageAsset & { place: (board: { cols: number; rows: number }) => { x: number; y: number; z: number; size?: number; scale?: number | readonly [number, number, number]; turn?: number }; raw?: boolean })[];
}
export interface StageHandle {
  wake(): void;
  setCameraView(view: CameraView): void;
}
export interface StartStageOptions {
  canvas: HTMLCanvasElement;
  cameraView?: CameraView;
  cols: number;
  rows: number;
  theme: StageTheme;
  picture: () => StagePicture;
  mode: StageMode;
  signal: AbortSignal;
  ready: () => void;
  lost: (reason: LostReason) => void;
}

const easeBack = (x: number) => { const t = THREE.MathUtils.clamp(x, 0, 1) - 1; return 1 + 2.2 * t * t * t + 1.2 * t * t; };
const cellKey = (p: StagePoint) => `${p.x},${p.y}`;
const DIRECTION: Record<string, number> = { right: Math.PI / 2, left: -Math.PI / 2, up: Math.PI, down: 0 };

/** A soft cloud sprite drawn once per stage (an effect texture, not a model). */
function puffTexture() {
  const size = 128, art = document.createElement('canvas');
  art.width = art.height = size;
  const g = art.getContext('2d')!;
  // Broad, ultra-feathered mist wash so neighbouring cells fuse into continuous desert haze instead of per-cell ovals.
  const wash = g.createRadialGradient(size * .5, size * .52, 0, size * .5, size * .52, size * .49);
  wash.addColorStop(0, 'rgba(248,232,222,.26)'); wash.addColorStop(.46, 'rgba(224,205,219,.15)'); wash.addColorStop(.82, 'rgba(202,184,208,.04)'); wash.addColorStop(1, 'rgba(190,174,202,0)');
  g.fillStyle = wash; g.fillRect(0, 0, size, size);
  let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 14; i++) {
    const x = size * (.22 + rand() * .56), y = size * (.28 + rand() * .44), r = size * (.2 + rand() * .22);
    const fill = g.createRadialGradient(x, y, 0, x, y, r);
    fill.addColorStop(0, 'rgba(255,244,232,.19)'); fill.addColorStop(.52, 'rgba(222,205,222,.1)'); fill.addColorStop(1, 'rgba(190,176,204,0)');
    g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  const texture = new THREE.CanvasTexture(art); texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
function poolTexture() {
  const size = 128, art = document.createElement('canvas');
  art.width = art.height = size;
  const g = art.getContext('2d')!;
  const fill = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  fill.addColorStop(0, 'rgba(255,214,140,.9)'); fill.addColorStop(.45, 'rgba(255,170,80,.38)'); fill.addColorStop(1, 'rgba(255,150,60,0)');
  g.fillStyle = fill; g.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(art); texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function fit(asset: { scene: THREE.Object3D; animations: GLTF['animations'] }, size: number) {
  const object = clone(asset.scene);
  object.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(object);
  const center = bounds.getCenter(new THREE.Vector3());
  const range = bounds.getSize(new THREE.Vector3());
  const scale = size / Math.max(range.x, range.y, range.z);
  object.scale.multiplyScalar(scale);
  object.position.sub(new THREE.Vector3(center.x, bounds.min.y, center.z).multiplyScalar(scale));
  object.traverse(node => { if (node instanceof THREE.Mesh) node.castShadow = node.receiveShadow = true; });
  return { holder: new THREE.Group().add(object), object, clips: asset.animations };
}

/** The 9.375 s Kit clip looks around. Its last two seconds bring the raised hand back towards the crab
 * at torch contact (833 ms at 1.6x). In still mode start on the forward pose. Leave other themes alone. */
export function crabTorchClip(clip: THREE.AnimationClip, mode: StageMode) {
  if (clip.name !== 'kit_torch' || clip.duration < 9) return clip;
  return THREE.AnimationUtils.subclip(clip, clip.name, mode === 'still' ? 204 : 177, 226, 24);
}

// Crab A is prefit to .74. Normalize once in its rest axes, then rotate the holder, never the travel vector.
export function createStageCrab(asset: GLTF, style: NonNullable<StageTheme['crab']>, origin: THREE.Vector3) {
  const model = fit(asset, style.size);
  const { holder } = model;
  holder.rotation.y = THREE.MathUtils.degToRad(-32);
  holder.position.copy(origin);
  const mixer = new THREE.AnimationMixer(model.object);
  const action = (name: string) => {
    const clip = model.clips.find(candidate => candidate.name === name);
    if (!clip) throw new Error(`Missing crab animation: ${name}`);
    return mixer.clipAction(clip);
  };
  const idle = action(style.idle), retreat = action(style.retreat);
  retreat.setLoop(THREE.LoopOnce, 1);
  retreat.clampWhenFinished = true;
  idle.play();
  mixer.update(0);
  // Startle is baked into the retreat. The last low guard holds until the slide clears the tile.
  let scared = false, away = 0;
  function update(next: boolean, dt: number, snap: boolean) {
    if (next !== scared || snap) {
      scared = next;
      if (scared && !snap) {
        idle.fadeOut(.1);
        retreat.reset().fadeIn(.1).play();
      } else {
        retreat.stop();
        idle.reset().play();
      }
    }
    away = !scared ? 0 : snap ? 1 : away + dt / .9;
    // At 60 Hz the 54th tick can land a few ulps short of the end.
    if (away >= 1 - 1e-9) away = 1;
    holder.position.z = origin.z - .9 * away;
    holder.scale.setScalar(1 - .5 * away);
    holder.visible = away < 1;
    mixer.update(snap ? 0 : dt);
    return scared && holder.visible;
  }
  return { holder, mixer, idle, retreat, update };
}

export async function startStage(options: StartStageOptions): Promise<StageHandle | undefined> {
  const { canvas, cols, rows, theme, picture, mode, signal } = options;
  const full = mode === 'full';
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const scene = new THREE.Scene();
  const loaded: GLTF[] = [];
  const owned: THREE.Object3D[] = [];
  const crabs: { point: StagePoint; actor: ReturnType<typeof createStageCrab> }[] = [];
  let renderer: THREE.WebGLRenderer | undefined;
  let stopLoop = () => {};
  let kit: KitActor | undefined;
  let guardians: ReturnType<typeof stoneGuardians> | undefined;
  let life: ReturnType<typeof livingScene>;
  let tower: ReturnType<typeof dragonScene> | undefined;
  const textures: THREE.Texture[] = [];
  const dispose = () => {
    signal.removeEventListener('abort', dispose);
    stopLoop();
    guardians?.dispose();
    tower?.dispose();
    life?.dispose();
    if (kit) { kit.mixer.stopAllAction(); kit.mixer.uncacheRoot(kit.body); }
    for (const { actor } of crabs) {
      actor.mixer.stopAllAction();
      actor.mixer.uncacheRoot(actor.mixer.getRoot());
    }
    disposeModels([scene, ...owned, ...loaded.map(asset => asset.scene)]);
    textures.forEach(texture => texture.dispose());
    renderer?.dispose();
  };
  signal.addEventListener('abort', dispose, { once: true });

  const load = async (asset: StageAsset) => {
    const response = await fetch(ck8KitAssetUrl(asset.group, asset.name, asset.format), { signal, credentials: 'omit' });
    if (!response.ok) throw new Error(`Stage model unavailable: ${asset.name}`);
    const bytes = await response.arrayBuffer();
    const model = await loader.parseAsync(asset.format === 'gltf' ? new TextDecoder().decode(bytes) : bytes, new URL('.', response.url).href);
    loaded.push(model);
    return model;
  };
  try {
    const site = fieldFor(theme.id);
    const chapter = m2For(theme.id);
    const landscape = chapter ? m2Assets(chapter) : site ? fieldAssets(site) : worldAssets(theme.id);
    const useBedFallback = !site || needOldBeds();
    const [kitAsset, flagAsset, stepAsset, lanternAsset, tileAssets, rockAssets, propAssets, crabAsset, bedAsset, groundAssets, grownPalm] = await Promise.all([
      load(theme.kit), load(theme.flag), theme.step ? load(theme.step) : Promise.resolve(undefined),
      theme.lantern ? load({ group: theme.lantern.group, name: theme.lantern.asset, format: theme.lantern.format }) : Promise.resolve(undefined),
      Promise.all((theme.tiles ?? []).map(load)), Promise.all((theme.rocks ?? []).map(load)), Promise.all((landscape ?? theme.props).map(load)),
      theme.crab && (!theme.tower || picture().cells.some(row => row.some(c => c.crab))) ? load(theme.crab) : undefined,
      theme.beds && useBedFallback ? load(theme.beds) : Promise.resolve(undefined),
      Promise.all(groundTiles.map(kind => !site && theme.groundTiles ? load(theme.groundTiles[kind]) : undefined)),
      theme.grownPalm && useBedFallback ? load(theme.grownPalm) : Promise.resolve(undefined),
    ]);
    const castleAssets = theme.castle && await Promise.all([load(theme.castle.key), load(theme.castle.door), load(theme.castle.wall)]);
    const hearth = theme.tower && picture().tower?.finale;
    const towerAssets = theme.tower && await Promise.all([
      load(theme.tower.dragon), load(theme.tower.tower),
      hearth || crabAsset ? load(theme.tower.torch) : undefined,
      hearth ? load(theme.tower.hearth) : undefined,
    ]);
    const brightStage = !!(theme.castle || theme.frost || theme.tower);
    const frostAssets = theme.frost && await Promise.all([
      load(theme.frost.ridge), load(theme.frost.tree),
      ...(picture().cells.some(row => row.some(cell => cell.ice)) ? theme.frost.wall.map(load) : []),
    ]);
    const guardianAssets = theme.guardians && await Promise.all([load(theme.guardians.actor), load(theme.guardians.token), load(theme.guardians.pads)]);
    const blockAsset = theme.block && picture().cells.some(row => row.some(cell => cell.bridge)) ? await load(theme.block) : undefined;
    if (signal.aborted) return;
    const look = theme.look;

    const world = landscape ? undefined : environmentFor(theme.id);
    const surface = new THREE.WebGLRenderer({ canvas, antialias: antialiasFor(), powerPreference: 'low-power', alpha: !!world });
    renderer = surface;
    // A Color on scene.background would force an opaque clear, even on an alpha canvas.
    surface.setClearColor(look.clear, world ? 0 : 1);
    surface.toneMapping = THREE.ACESFilmicToneMapping;
    surface.toneMappingExposure = look.exposure;
    surface.shadowMap.enabled = true;
    // three r186 removed PCFSoftShadowMap and fell back to PCF with a warning: name the type it really uses.
    surface.shadowMap.type = THREE.PCFShadowMap;
    scene.fog = new THREE.Fog(look.fog.color, look.fog.near, look.fog.far);
    const sun = new THREE.DirectionalLight(look.sun.color, look.sun.intensity);
    sun.position.set(...look.sun.position);
    sun.castShadow = true;
    sun.shadow.mapSize.set(full ? 1024 : 512, full ? 1024 : 512);
    const span = Math.max(cols, rows) / 2 + 2.2;
    Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: .5, far: 24 });
    // Keep the outer scenery in the shadow map even on wide boards.
    if (world) sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = .03; sun.shadow.bias = -.0004;
    const rim = new THREE.DirectionalLight(look.rim.color, look.rim.intensity);
    rim.position.set(...look.rim.position);
    scene.add(sun, rim, new THREE.HemisphereLight(look.sky.top, look.sky.ground, look.sky.intensity));

    const at = ({ x, y }: StagePoint) => new THREE.Vector3(x - (cols - 1) / 2, 0, y - (rows - 1) / 2);

    // Resting base of the authored Oasis meshes, the bridge, the tower or a standard ledge.
    const floorY = chapter ? -.21 : theme.groundTiles ? -.438 : theme.block ? -BLOCK_HEIGHT : theme.tower ? TOWER_BASE : -.52;
    if (frostAssets) snowPass(scene, cols, rows, frostAssets[0], frostAssets[1], fit, floorY);
    const settings = {
      scene, sun, cols, rows, full, kit: look.kitSize ?? 1.32, cameraView: options.cameraView ?? 'story',
      cave: theme.id === 'ck-cave-dark', models: propAssets, fit,
    };
    const field = site && createField(site, settings);
    const m2 = chapter && createM2(chapter, settings);
    const original = !chapter && !site && landscape ? createWorld(settings) : undefined;
    const basin = m2 ?? field ?? original;
    if (world) {
      const catcher = new THREE.Mesh(
        new THREE.PlaneGeometry(48, 48).rotateX(-Math.PI / 2),
        new THREE.ShadowMaterial({ color: world.shadow, opacity: world.opacity, depthWrite: false, fog: false }),
      );
      catcher.name = 'stage-shadow-ground';
      catcher.position.y = floorY;
      catcher.receiveShadow = true;
      catcher.renderOrder = -1; // Below translucent lantern light and fog.
      scene.add(catcher);
    } else if (!basin && theme.props.some(prop => prop.raw)) {
      // Matte ground apron below the raw terrain slab so wide viewports never expose an unlit void beyond the mesh edge.
      const apron = new THREE.Mesh(
        new THREE.PlaneGeometry(48, 48).rotateX(-Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: look.clear, roughness: .96, metalness: 0 }),
      );
      apron.position.y = -1.18;
      apron.receiveShadow = true;
      scene.add(apron);
    }
    if (!basin) theme.props.forEach((prop, i) => {
      const asset = propAssets[i]!;
      const where = prop.place({ cols, rows });
      const s = where.scale;
      if (prop.raw) {
        asset.scene.traverse(node => {
          if (!(node instanceof THREE.Mesh)) return;
          const ground = /ground/i.test(node.name);
          node.receiveShadow = true; node.castShadow = !ground;
          // A darker sand under the board so the walkable tiles read as the lighter path (Camp stage 12 pilot).
          if (ground && look.groundTint !== undefined && node.material instanceof THREE.MeshStandardMaterial) {
            node.material = node.material.clone(); node.material.color.multiplyScalar(look.groundTint);
          }
        });
        asset.scene.position.set(where.x, where.y, where.z);
        if (s === undefined || typeof s === 'number') asset.scene.scale.setScalar(s ?? 1);
        else asset.scene.scale.set(s[0], s[1], s[2]);
        asset.scene.rotation.y = where.turn ?? 0;
        scene.add(asset.scene);
        return;
      }
      const placed = fit(asset, where.size ?? 1).holder;
      placed.position.set(where.x, where.y, where.z);
      placed.rotation.y = where.turn ?? 0;
      if (s === undefined || typeof s === 'number') placed.scale.multiplyScalar(s ?? 1);
      else placed.scale.multiply(new THREE.Vector3(s[0], s[1], s[2]));
      scene.add(placed);
    });

    // Raised tiles: a dark ledge and a lighter top, the same rounded blocks as the approved #7016 stages.
    const ledgeGeometry = new RoundedBoxGeometry(.99, .42, .99, 1, .05);
    const topGeometry = new RoundedBoxGeometry(.97, .2, .97, 2, .07);
    const edge = new THREE.MeshStandardMaterial({ color: look.edge, roughness: .9 });
    const tops = look.tileTops.map(color => new THREE.MeshStandardMaterial({ color, roughness: .84 }));
    const revealPaint = new THREE.MeshStandardMaterial({ color: look.tileTops[0], roughness: .8, emissive: look.reveal, emissiveIntensity: .22 });
    const stone = new THREE.DodecahedronGeometry(.36, 1);
    const stonePaint = new THREE.MeshStandardMaterial({ color: look.rock, roughness: .92, flatShading: true });
    // Grass ground (Oasis): the same rounded block with a green top; sand keeps the theme's tops. Placeholder colour only
    // until the authored ck-oasis-tile-* set lands.
    const grassPaint = theme.grassTop === undefined ? undefined : new THREE.MeshStandardMaterial({ color: theme.grassTop, roughness: .86 });
    type Tile = { point: StagePoint; group: THREE.Group; rise: number; riseAt: number; sunk: boolean; top?: THREE.Mesh; sand?: THREE.Material; grass: boolean; index: number; groundKind?: GroundTile; groundSig?: string };
    const tiles = new Map<string, Tile>();
    const first = picture();
    basin?.markPits(first);
    // Authored tiles (Tripo, Art-Director batch 1): the top sits at y 0.2 in the model, so it is lowered to y 0 here,
    // with a dark plinth under it so the board reads as one raised path. A revealed tile gets a warm ember tint.
    tileAssets.forEach(asset => asset.scene.traverse(node => { if (node instanceof THREE.Mesh) { node.castShadow = node.receiveShadow = true; } }));
    const revealTint = (root: THREE.Object3D) => root.traverse(node => {
      if (!(node instanceof THREE.Mesh) || !(node.material instanceof THREE.MeshStandardMaterial)) return;
      node.material = node.material.clone(); node.material.emissive.setHex(look.reveal); node.material.emissiveIntensity = .2;
    });
    // The plinth hangs from the tile top's underside (y -0.2); a taller one reaches the clearing so the board stands on it.
    const plinthHeight = look.plinth?.height ?? .34;
    const plinth = new RoundedBoxGeometry(1, plinthHeight, 1, 1, .05);
    const plinthPaint = look.plinth?.color === undefined ? edge : new THREE.MeshStandardMaterial({ color: look.plinth.color, roughness: .92 });
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const cell = first.cells[y]?.[x];
      if (!cell?.tile) continue;
      const point = { x, y };
      const group = new THREE.Group();
      const ledge = new THREE.Mesh(tileAssets.length ? plinth : ledgeGeometry, tileAssets.length ? plinthPaint : edge);
      ledge.position.y = tileAssets.length ? -.2 - plinthHeight / 2 : -.31; ledge.castShadow = ledge.receiveShadow = true;
      // Authored ground blocks (Oasis) carry their own skirt down to the ground: no extra ledge under them.
      if (theme.block) ledge.scale.y = (BLOCK_HEIGHT - .31) / .21;
      if (!field && !theme.groundTiles) group.add(ledge);
      let blockTop: THREE.Mesh | undefined, sandPaint: THREE.Material | undefined;
      if (tileAssets.length) {
        const top = tileAssets[(x * 3 + y * 5) % tileAssets.length]!.scene.clone(true);
        top.position.y = -.2; top.rotation.y = ((x + y) % 4) * Math.PI / 2;
        if (cell.sunk) revealTint(top);
        group.add(top); owned.push(top);
      } else if (!field && !theme.groundTiles) {
        sandPaint = cell.sunk ? revealPaint : tops[(x + y * 2) % tops.length]!;
        const top = new THREE.Mesh(topGeometry, cell.ground === 'grass' && grassPaint ? grassPaint : sandPaint); top.position.y = cell.guardian ? -.15 : -.1;
        top.castShadow = !!world || !!basin; top.receiveShadow = true;
        group.add(top);
        blockTop = top;
      }
      if (cell.rock && !field) {
        if (rockAssets.length) {
          const rock = fit(rockAssets[(x + y) % rockAssets.length]!, .86).holder.clone(true);
          rock.rotation.y = ((x * 7 + y * 3) % 6) * 1.05;
          group.add(rock); owned.push(rock);
        } else {
          const rock = new THREE.Mesh(stone, stonePaint);
          rock.position.y = .2; rock.scale.set(1, .82, .95); rock.rotation.y = (x * 7 + y * 3) % 5; rock.castShadow = true;
          group.add(rock);
        }
      }
      group.position.copy(at(point));
      const sunk = !!cell.sunk;
      tiles.set(cellKey(point), { point, group, rise: sunk ? 0 : 1, riseAt: -1, sunk, top: blockTop, sand: sandPaint, grass: cell.ground === 'grass', index: tiles.size });
      scene.add(group);
    }

    // Authored ground blocks (Oasis): one InstancedMesh per kind, so the whole floor is at most 4 draw calls and every
    // board cell is exactly one whole block (sand, grass, grass-edge, grass-corner). Each frame a cell's block shows in
    // the mesh of its current kind and is hidden (zero scale) in the others.
    const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
    const groundMeshes = theme.groundTiles && !field ? groundTiles.map((kind, i) => {
      const asset = groundAssets[i]!;
      let source: THREE.Mesh | undefined;
      asset.scene.updateMatrixWorld(true);
      asset.scene.traverse(node => { if (!source && node instanceof THREE.Mesh) source = node; });
      if (!source) throw new Error(`Stage ground tile has no mesh: ${kind}`);
      const blocks = new THREE.InstancedMesh(source.geometry.clone().applyMatrix4(source.matrixWorld), source.material, Math.max(1, tiles.size));
      for (let n = 0; n < tiles.size; n++) blocks.setMatrixAt(n, hidden);
      blocks.castShadow = blocks.receiveShadow = true;
      blocks.frustumCulled = false;
      scene.add(blocks); owned.push(blocks);
      return blocks;
    }) : [];
    const blockMatrix = new THREE.Matrix4(), blockTurn = new THREE.Quaternion(), blockScale = new THREE.Vector3(1, 1, 1), yAxis = new THREE.Vector3(0, 1, 0);

    // Seed beds: every state node of the bed model is cloned once per bed cell and only the current state is shown.
    // `sprout` grows the grown node from the ground (Full) or shows it at once (still), so the step reads as growth.
    type Bed = { point: StagePoint; dry: THREE.Object3D; grown: THREE.Object3D; sprout?: THREE.Object3D; state: StageBedState; grow: number };
    const beds = new Map<string, Bed>();
    if (theme.beds) {
      const bedTheme = theme.beds;
      const nodeOf = (name: string) => {
        const node = bedAsset?.scene.getObjectByName(name);
        if (!node) throw new Error(`Stage bed node missing: ${name}`);
        return node;
      };
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const cell = first.cells[y]?.[x];
        if (!cell?.bed) continue;
        const point = { x, y };
        const names = bedTheme.nodes[cell.bed.kind];
        const fallback = (name: string) => {
          const node = grownPalm?.scene.getObjectByName(name) ?? nodeOf(name);
          const date = site === 'oasis' && cell.bed?.kind === 'palm' && name === names.grown;
          const legacy = fit({ scene: node, animations: [] }, date ? .74 : bedTheme.size).holder;
          if (!date) return legacy;
          // Only the old combined plant needs resizing. Keep growth on the outer group.
          legacy.scale.y = DATE_HEIGHT / new THREE.Box3().setFromObject(legacy).max.y;
          return new THREE.Group().add(legacy);
        };
        const parts = field?.planting(cell.bed.kind) ?? { dry: fallback(names.dry), grown: fallback(names.grown) };
        for (const holder of [parts.dry, parts.grown]) {
          holder.position.copy(at(point));
          if (site !== 'oasis') {
            holder.position.x += cell.bed.kind === 'flower' ? -.15 : .15;
            holder.position.z -= .15;
          }
          scene.add(holder); owned.push(holder);
        }
        beds.set(cellKey(point), { point, ...parts, state: cell.bed.state, grow: cell.bed.state === 'dry' ? 0 : 1 });
      }
    }

    if (crabAsset && theme.crab) {
      for (const { point } of tiles.values()) {
        if (!first.cells[point.y]?.[point.x]?.crab) continue;
        const actor = createStageCrab(crabAsset, theme.crab, at(point));
        if (chapter) actor.holder.rotation.y = THREE.MathUtils.degToRad(-14);
        scene.add(actor.holder);
        crabs.push({ point, actor });
      }
    }

    // Lanterns: one model per lantern tile, its glass glows and a real light (created up front: no shader recompiles).
    type Lantern = { point: StagePoint; glass?: THREE.MeshStandardMaterial; light: THREE.PointLight; pool: THREE.Mesh; spill?: THREE.MeshBasicMaterial; level: number; flare: number };
    const lanterns = new Map<string, Lantern>();
    const pool = poolTexture(); textures.push(pool);
    const poolGeometry = new THREE.PlaneGeometry(3.1, 3.1).rotateX(-Math.PI / 2);
    const ember = new THREE.Color().setRGB(...(theme.lantern?.ember ?? [1, .45, .1]), THREE.LinearSRGBColorSpace);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const cell = first.cells[y]?.[x];
      if (!cell?.lantern || !lanternAsset || !theme.lantern) continue;
      const point = { x, y };
      const model = fit(lanternAsset, .95);
      const instance = model.holder.clone(true);
      // Owner #a66be092 feedback: the lantern pedestal sits squarely on its tile's center (its base fits inside the
      // tile); Kit sidesteps diagonally beside it instead, so the glass stays visible from the #7016 angle.
      instance.position.copy(at(point));
      scene.add(instance); owned.push(instance);
      let glass: THREE.MeshStandardMaterial | undefined;
      instance.traverse(node => {
        if (!(node instanceof THREE.Mesh) || !(node.material instanceof THREE.MeshStandardMaterial) || node.material.name !== theme.lantern!.glass) return;
        glass ??= node.material.clone(); node.material = glass;
      });
      glass?.emissive.copy(ember); if (glass) glass.emissiveIntensity = .08;
      const light = new THREE.PointLight(0xffb15a, 0, 4.6, 1.6);
      light.position.copy(instance.position).add(new THREE.Vector3(0, .62, .1));
      const poolMesh = new THREE.Mesh(poolGeometry, new THREE.MeshBasicMaterial({ map: pool, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
      poolMesh.position.copy(at(point)).add(new THREE.Vector3(0, .015, 0));
      scene.add(light, poolMesh);
      // ShadowMaterial receives no diffuse light. Carry the lantern's warmth onto the
      // painted floor with a soft, depth-tested pool, leaving the real point light on the actors.
      let spill: THREE.MeshBasicMaterial | undefined;
      if (world && theme.crab) {
        spill = new THREE.MeshBasicMaterial({ map: pool, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false });
        const glow = new THREE.Mesh(poolGeometry, spill);
        glow.name = 'cave-lantern-spill';
        glow.position.copy(at(point));
        glow.position.y = floorY + .005;
        glow.scale.setScalar(1.35);
        scene.add(glow);
      }
      lanterns.set(cellKey(point), { point, glass, light, pool: poolMesh, spill, level: 0, flare: 0 });
    }

    // Fog of war: soft cloud puffs over every fogged cell, a lighter haze over a goal seen from afar.
    const puff = puffTexture(); textures.push(puff);
    type Fog = { sprites: THREE.Sprite[]; level: number; target: number; clearAt: number; base: number[] };
    const fogs = new Map<string, Fog>();
    // Each fogged cell keeps its fog over itself (Owner #8674: the start road and the goal stay readable).
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const cell = first.cells[y]?.[x];
      if (!cell?.fog && !cell?.haze) continue;
      const sprites: THREE.Sprite[] = [], base: number[] = [];
      for (let i = 0; i < 3; i++) {
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: look.mist, transparent: true, depthWrite: false, opacity: 0 }));
        const k = (x * 31 + y * 17 + i * 7) % 11 / 11;
        sprite.position.copy(at({ x, y })).add(new THREE.Vector3((k - .5) * .42, .1 + i * .12, ((k * 7) % 1 - .5) * .26));
        sprite.renderOrder = 3;
        sprites.push(sprite); base.push(sprite.position.x);
        scene.add(sprite);
      }
      const level = cell.fog ? 1 : .42;
      fogs.set(cellKey({ x, y }), { sprites, level, target: level, clearAt: -1, base });
    }
    const hasFog = fogs.size > 0;

    // The goal flag (its cloth waves) and the footprints Kit leaves.
    const flagModel = fit(flagAsset, .95);
    const flagCell = (() => { for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (first.cells[y]?.[x]?.flag) return { x, y }; return undefined; })();
    const flag = flagModel.holder;
    if (flagCell) {
      // The rotated pole's base reaches .059 past its pivot. Keep the full foot inside the .485 tile edge.
      flag.position.copy(at(flagCell)).add(theme.tower ? new THREE.Vector3(.4, 0, -.18) : new THREE.Vector3(.06, 0, -.08));
      if (theme.tower || basin) flag.rotation.y = -Math.PI / 2;
      m2?.placeFlag(flag, flagCell);
      scene.add(flag);
    }
    const cloth = theme.flagCloth ? flagModel.object.getObjectByName(theme.flagCloth) : undefined;
    const clothTurn = cloth?.rotation.y ?? 0;
    const steps = new Map<string, THREE.Object3D>();
    const stepModel = stepAsset?.scene;
    stepModel?.traverse(node => { if (node instanceof THREE.Mesh) { node.receiveShadow = true; node.castShadow = !!world || !!basin; } });

    // One mesh per bridge, kept through reset. Its upper face becomes the walking surface.
    const bridges: { point: StagePoint; block: THREE.Group }[] = [];
    if (blockAsset) first.cells.forEach((row, y) => row.forEach((cell, x) => {
      if (!cell.bridge) return;
      let block: THREE.Group;
      if (site === 'court' && approved.has('crate')) {
        const mesh = clone(blockAsset.scene);
        mesh.traverse(node => { if (node instanceof THREE.Mesh) node.castShadow = node.receiveShadow = true; });
        block = new THREE.Group().add(mesh);
      } else {
        block = fit(blockAsset, BLOCK_SIZE).holder;
        block.scale.y = BLOCK_HEIGHT / new THREE.Box3().setFromObject(block).max.y;
      }
      const point = { x, y };
      block.name = `bridge-${cellKey(point)}`;
      bridges.push({ point, block });
      scene.add(block);
      if (!field && cell.bridge.pit) {
        const well = new THREE.Mesh(ledgeGeometry, new THREE.MeshStandardMaterial({ color: look.sky.ground }));
        well.position.copy(at(point)); well.position.y = -BLOCK_HEIGHT - .2;
        well.castShadow = well.receiveShadow = true;
        scene.add(well);
      }
    }));

    // Kit.
    const kitModel = fit(kitAsset, look.kitSize ?? 1.32);
    if (theme.crab) kitModel.clips = kitModel.clips.map(clip => crabTorchClip(clip, mode));
    // A pivot between the holder and the rig: a bump leans and steps Kit back without touching the rig's own offset.
    const pivot = new THREE.Group();
    kitModel.holder.remove(kitModel.object); pivot.add(kitModel.object); kitModel.holder.add(pivot);
    const actor = buildKitActor(kitModel, !!theme.crab && !full);
    kit = actor;
    if (guardianAssets) guardians = stoneGuardians(scene, first, actor, at, fit, guardianAssets[0], guardianAssets[1], guardianAssets[2], rockAssets[0]);
    const ice = frostAssets && frostAssets.length > 2
      ? frozenWalls(scene, first, actor, at, fit, frostAssets.slice(2)) : undefined;
    const castle = castleAssets && castleScene(scene, first, actor, at, fit, castleAssets, floorY);
    if (towerAssets) {
      const [dragon, turret, torch, target] = towerAssets;
      tower = dragonScene(scene, first, actor, at, fit, { dragon, tower: turret, torch, target });
    }
    const brace = blockAsset || guardians || ice || castle || tower ? pushRig(actor.body) : undefined;
    const kitSpot = (p: StagePoint) => {
      const spot = at(p);
      const planting = first.cells[p.y]?.[p.x]?.bed;
      if (field && planting) {
        spot.x += planting.kind === 'flower' ? .36 : -.38;
        spot.z += .34;
      }
      if (bridges.some(({ point }) => point.x === p.x + 2 && point.y === p.y)) spot.x += BRACE_OFFSET;
      // On a lantern tile Kit steps a little to the front-left, beside the lantern, not in front of its glass.
      if (lanterns.has(cellKey(p))) { const [dx, dz] = look.kitAtLantern ?? [-.22, .22]; spot.add(new THREE.Vector3(dx, 0, dz)); }
      // On the flag tile Kit stands in front of the pole, so the waving cloth never covers him.
      else if (look.kitAtFlag && flagCell && p.x === flagCell.x && p.y === flagCell.y) spot.add(new THREE.Vector3(look.kitAtFlag[0], 0, look.kitAtFlag[1]));
      return spot;
    };
    actor.root.position.copy(kitSpot(first.at));
    let facing = first.facing ? DIRECTION[first.facing]! : .5;
    actor.root.rotation.y = facing;
    scene.add(actor.root);
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(.3, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x241a2c, transparent: true, opacity: look.kitShadow ?? .2, depthWrite: false }));
    shadow.position.y = .012; scene.add(shadow);

    // Keep the original camp motes. Painted stages share a single capped weather and feedback system.
    const camera = new THREE.OrthographicCamera(-4, 4, 3, -3, .1, 40);
    if (full && (world || m2)) life = livingScene(scene, theme.id, first, floorY, at, rim, basin?.camera ?? camera);
    const motes = full && !world ? new THREE.InstancedMesh(new THREE.SphereGeometry(.024, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffe2b3, transparent: true, opacity: .7, depthWrite: false }), 26) : undefined;
    const dummy = new THREE.Object3D();
    if (motes) scene.add(motes);

    let lastSize = { width: canvas.clientWidth || 1, height: canvas.clientHeight || 1 };
    const resize = (width: number, height: number) => {
      lastSize = { width, height };
      if (basin) return basin.resize(width, height);
      const aspect = Math.max(.3, width / Math.max(1, height));
      const narrow = aspect < 1.45;
      // The #7016 angle: high and oblique, so tile sides and props read as a diorama, not a map.
      camera.position.set(.7, 5.6, narrow ? 7.4 : 7);
      // Fit the board with room for its scenery: narrow keeps the verified mobile crop; wide adds headroom for back props.
      // A theme may tighten this (look.frame); without one every stage keeps the defaults below.
      const fitting = look.frame?.[narrow ? 'narrow' : 'wide'] ?? (narrow
        ? { side: 1.15, rowScale: .82, rowPad: 1.7, floor: 4.4, lookZ: -.1 }
        : { side: 2.2, rowScale: .84, rowPad: 2.38, floor: 5.05, lookZ: -.22 });
      camera.lookAt(0, narrow ? -.15 : -.1, fitting.lookZ);
      const view = Math.max((cols + fitting.side) / aspect, rows * fitting.rowScale + fitting.rowPad, fitting.floor);
      Object.assign(camera, { left: -view * aspect / 2, right: view * aspect / 2, top: view / 2, bottom: -view / 2 });
      camera.updateProjectionMatrix();
    };

    // State the picture drives.
    let elapsed = 0, run = first.run, bumpBeat = first.bumpBeat, bumpAt = -10, winAt = first.won ? 0 : -10;
    let lastPose = first.pose;
    const syncSteps = (walked: readonly string[]) => {
      if (!stepModel) return;
      steps.forEach((step, id) => { if (!walked.includes(id)) { scene.remove(step); steps.delete(id); } });
      for (const id of walked) {
        if (steps.has(id)) continue;
        const [x, y] = id.split(',').map(Number) as [number, number];
        const step = stepModel.clone();
        if (brightStage) { step.name = tower ? 'tower-preview' : castle ? 'castle-preview' : 'frost-preview'; step.scale.multiplyScalar(1.35); }
        step.position.copy(at({ x, y })).add(new THREE.Vector3(0, world ? 0 : .012, .16));
        steps.set(id, step); scene.add(step);
      }
    };

    /** Applies the picture; returns true while something still moves. `snap` shows every change at once. */
    const update = (dt: number, snap: boolean): boolean => {
      elapsed += dt;
      const now = picture();
      const reset = now.run !== run;
      run = now.run;
      let busy = false;
      // Tiles: a revealed tile rises from under the sand, in a wave from the lantern that was lit.
      for (const tile of tiles.values()) {
        const cell = now.cells[tile.point.y]?.[tile.point.x];
        const sunk = !!cell?.sunk;
        if (sunk !== tile.sunk) {
          tile.sunk = sunk;
          const from = now.litFrom ?? tile.point;
          tile.riseAt = sunk ? -1 : elapsed + .12 * Math.hypot(tile.point.x - from.x, tile.point.y - from.y);
        }
        const goal = sunk ? 0 : 1;
        if (snap || reset) tile.rise = goal;
        else if (tile.rise !== goal) {
          if (goal === 0) tile.rise = 0;
          else if (elapsed >= tile.riseAt) tile.rise = Math.min(1, tile.rise + dt / .55);
          busy = true;
        }
        const lift = goal === 1 && !snap ? easeBack(tile.rise) : tile.rise;
        tile.group.position.y = -.78 * (1 - lift);
        tile.group.visible = tile.rise > .001;
        // Ground: a cell turns green (or back to sand on a new run) the frame the picture says so.
        if (groundMeshes.length) {
          const { kind, quarter } = groundTileAt(now.cells, tile.point);
          const shown = tile.group.visible, lift = tile.group.position.y;
          const sig = `${kind}:${quarter}:${shown ? lift.toFixed(4) : 'off'}`;
          if (sig !== tile.groundSig) {
            if (tile.groundKind && tile.groundKind !== kind) {
              const old = groundMeshes[groundTiles.indexOf(tile.groundKind)]!;
              old.setMatrixAt(tile.index, hidden); old.instanceMatrix.needsUpdate = true;
            }
            const blocks = groundMeshes[groundTiles.indexOf(kind)]!;
            if (shown) {
              blockTurn.setFromAxisAngle(yAxis, -quarter * Math.PI / 2);
              blockMatrix.compose(tile.group.position, blockTurn, blockScale);
              blocks.setMatrixAt(tile.index, blockMatrix);
            } else blocks.setMatrixAt(tile.index, hidden);
            blocks.instanceMatrix.needsUpdate = true;
            tile.groundKind = kind; tile.groundSig = sig;
          }
        }
        const grass = cell?.ground === 'grass';
        if (tile.top && grassPaint && tile.sand && grass !== tile.grass) { tile.grass = grass; tile.top.material = grass ? grassPaint : tile.sand; }
      }
      // Beds: dry until planted; a sprout grows the planted model up from the soil, a new run resets it.
      for (const bed of beds.values()) {
        const state = now.cells[bed.point.y]?.[bed.point.x]?.bed?.state ?? 'dry';
        if (state !== bed.state) { bed.state = state; if (state === 'dry') bed.grow = 0; }
        const goal = state === 'dry' ? 0 : 1;
        if (snap || reset) bed.grow = goal;
        else if (bed.grow !== goal) { bed.grow = Math.min(goal, bed.grow + dt / .42); busy = true; }
        const g = goal === 1 && !snap ? easeBack(bed.grow) : bed.grow;
        bed.dry.visible = bed.sprout ? !goal : g < .5;
        bed.grown.visible = g >= .5 || goal === 1;
        if (bed.sprout) {
          const kind = now.cells[bed.point.y][bed.point.x].bed!.kind;
          if (kind === 'well') bed.sprout.scale.y = .5 + .5 * g;
          else {
            const start = .32 / (kind === 'palm' ? DATE_HEIGHT : .52);
            bed.sprout.scale.setScalar(start + (1 - start) * g);
          }
        } else bed.grown.scale.setScalar(Math.max(.001, goal === 1 ? g : 0));
      }
      // Fog: clears over revealed cells (puffs swell and fade), comes back on a new run.
      for (const [id, fog] of fogs) {
        const [x, y] = id.split(',').map(Number) as [number, number];
        const cell = now.cells[y]?.[x];
        // On a win the leftover mist off the path thins (look.wonFog), so it does not read as a smudge on the finale.
        fog.target = (cell?.fog ? 1 : cell?.haze ? .42 : 0) * (now.won ? look.wonFog ?? 1 : 1);
        if (snap || reset) fog.level = fog.target;
        else if (Math.abs(fog.level - fog.target) > .004) {
          const speed = fog.target < fog.level ? 1.6 : 2.4;
          fog.level += Math.sign(fog.target - fog.level) * Math.min(Math.abs(fog.target - fog.level), dt * speed);
          busy = true;
        }
        fog.sprites.forEach((sprite, i) => {
          const material = sprite.material as THREE.SpriteMaterial;
          material.opacity = Math.min(1, fog.level) * (i === 0 ? .46 : i === 1 ? .42 : .34);
          const swell = 1 + (1 - fog.level) * .6;
          // Overlapping wide mist ribbons join adjacent fog cells into continuous haze without dense per-cell blobs.
          const size = i === 0 ? 2.15 : i === 1 ? 1.62 : 1.38;
          sprite.scale.set(size * swell, size * .66 * swell, 1);
          sprite.position.x = fog.base[i]! + (full ? Math.sin(elapsed * .35 + i * 2 + x) * .08 : 0);
          sprite.visible = material.opacity > .01;
        });
      }
      // Lanterns: glass, light and the warm pool on the sand; all flare once on a win.
      const winning = now.won && !snap && elapsed - winAt < 1.2;
      if (now.won && winAt < 0) winAt = elapsed;
      if (!now.won) winAt = -10;
      for (const lantern of lanterns.values()) {
        const lit = !!now.cells[lantern.point.y]?.[lantern.point.x]?.lantern?.lit;
        const goal = lit ? 1 : 0;
        if (snap || reset) lantern.level = goal;
        else if (lantern.level !== goal) { lantern.level += Math.sign(goal - lantern.level) * Math.min(Math.abs(goal - lantern.level), dt * 3.2); busy = true; }
        if (lit && lantern.flare === 0 && !snap) lantern.flare = 1;
        if (!lit) lantern.flare = 0;
        const pulse = lantern.flare > 0 && lantern.flare < 1.6 ? Math.sin(Math.PI * Math.min(1, lantern.flare)) : 0;
        if (lantern.flare > 0 && lantern.flare < 1.6 && !snap) { lantern.flare += dt * 1.4; busy = true; }
        const win = winning ? Math.sin(Math.PI * Math.min(1, (elapsed - winAt) / 1.2)) : 0;
        if (winning) busy = true;
        const flicker = full && lit ? Math.sin(elapsed * 9 + lantern.point.x) * .05 : 0;
        // A softer, irregular second beat in the cave glass, shared by flame, spill and nearby actors.
        const flame = full && lit && theme.crab ? Math.sin(elapsed * 4.7) * .04 + Math.sin(elapsed * 12.4) * .018 : 0;
        const level = lantern.level * (1 + flicker + flame) + (pulse + win) * .6;
        if (lantern.spill) lantern.spill.opacity = .36 * Math.min(1.25, level);
        lantern.light.intensity = (theme.lantern?.light ?? 6) * level;
        if (lantern.glass) lantern.glass.emissiveIntensity = .08 + 2.2 * level;
        (lantern.pool.material as THREE.MeshBasicMaterial).opacity = .55 * Math.min(1.4, level);
      }
      if (crabs.length) {
        let visible = 0;
        for (const { actor, point } of crabs) {
          const scared = !!now.cells[point.y]?.[point.x]?.crab?.scared;
          if (actor.update(scared, dt, snap || reset)) busy = true;
          if (actor.holder.visible) visible++;
        }
        canvas.dataset.crabs = String(visible);
      }
      // The flag waves; through haze it still shows where the goal is.
      if (cloth && full) cloth.rotation.y = clothTurn + Math.sin(elapsed * 3.1) * .2 + Math.sin(elapsed * 7.3) * .05;
      syncSteps(now.walked);
      // Kit: walks tile to tile, turns, leans back on a bump, cheers on a win.
      if (now.bumpBeat !== bumpBeat) { bumpBeat = now.bumpBeat; bumpAt = elapsed; }
      const target = kitSpot(now.at);
      if (now.facing) facing = DIRECTION[now.facing]!;
      if (reset && brightStage && now.spawn) {
        actor.root.position.copy(kitSpot(now.spawn));
        actor.root.rotation.y = facing;
        bumpAt = now.bumpBeat ? elapsed : -10;
      }
      if (reset && theme.block) {
        // The scene can finish loading mid-program. Every authored courtyard starts on the left.
        actor.root.position.copy(kitSpot({ x: 0, y: 0 }));
        actor.root.rotation.y = DIRECTION.right;
        bumpAt = now.bumpBeat ? elapsed : -10;
      }
      if (snap || (reset && !theme.block && !brightStage)) { actor.root.position.copy(target); actor.root.rotation.y = facing; }
      const gap = target.clone().sub(actor.root.position); gap.y = 0;
      const moving = gap.lengthSq() > .0008;
      let walkCycles = 0;
      if (moving && !snap) {
        if (look.walk) {
          // Feet-locked: one steady speed (a little faster only when taps run ahead of him), clip paced to that speed.
          const distance = Math.sqrt(gap.lengthSq());
          const speed = Math.max(1 / look.walk.tileSeconds, distance / (look.walk.tileSeconds * 1.5));
          actor.root.position.addScaledVector(gap.normalize(), Math.min(distance, speed * dt));
          walkCycles = speed / (look.walk.stride * (look.kitSize ?? 1.32));
        } else actor.root.position.lerp(target, 1 - Math.exp(-15 * dt));
        busy = true;
      }
      const turn = Math.atan2(Math.sin(facing - actor.root.rotation.y), Math.cos(facing - actor.root.rotation.y));
      if (Math.abs(turn) > .01 && !snap) { actor.root.rotation.y += turn * (1 - Math.exp(-14 * dt)); busy = true; }
      else actor.root.rotation.y = facing;
      const bumpAge = elapsed - bumpAt;
      const bump = !snap && bumpAge < .42 ? Math.sin(bumpAge / .42 * Math.PI) * (1 - bumpAge / .42) : 0;
      if (bump) busy = true;
      let pressing = false;
      let reach = 0;
      for (const { point, block } of bridges) {
        const bridge = now.cells[point.y][point.x].bridge!;
        const age = snap || bridge.start === undefined ? PUSH_MS : performance.now() - bridge.start;
        const frame = pushFrame(bridge.filled ? age : 0);
        block.position.copy(at(point));
        block.position.x += frame.travel - 1;
        block.position.y = -BLOCK_HEIGHT * frame.depth;
        if (bridge.filled && age < PUSH_MS) {
          busy = true;
          pressing = true;
          reach = frame.reach;
          actor.root.position.copy(target);
          actor.root.rotation.y = facing;
        }
      }
      const response = guardians?.update(now, elapsed, snap, facing, basin?.camera ?? camera);
      const frostAction = ice?.update(now, snap);
      const action = response?.active ?? frostAction?.active;
      const keyAction = castle?.update(now, snap);
      const winAge = now.won ? elapsed - winAt : 0;
      const response8 = tower?.update(now, elapsed, snap, camera, winAge);
      if (tower && now.won && winAge < 2.4 && !snap) busy = true;
      if (action || keyAction || response8?.frame) {
        busy = true;
        actor.root.position.copy(target);
        actor.root.rotation.y = facing;
      }
      pivot.position.z = -.14 * bump;
      pivot.rotation.x = -.2 * bump;
      shadow.position.set(actor.root.position.x, .012, actor.root.position.z);
      const pose = moving && !snap ? 'walk' : now.pose === 'cheer' || now.won ? 'cheer' : now.pose === 'torch' || (!snap && now.pose === 'plant') ? now.pose : 'idle';
      // The team actor fades between poses. A still has just one frame,
      // so finish the transition immediately on the tower's still path.
      if (tower && snap && pose !== actor.clip) {
        actor.mixer.stopAllAction();
        actor.play(pose);
        const clip = kitModel.clips.find(item => item.name === 'kit_' + pose);
        if (clip) actor.mixer.existingAction(clip)?.stopFading().setEffectiveWeight(1);
      } else if (pose !== actor.clip || (now.pose !== lastPose && pose !== 'idle' && pose !== 'walk')) actor.play(pose, now.pose !== lastPose);
      lastPose = now.pose;
      if (pose === 'walk' && walkCycles > 0) actor.walkRate(walkCycles);
      brace?.restore();
      if (snap) { actor.mixer.setTime(pose === 'cheer' ? 10 : 0); }
      else actor.mixer.update(dt);
      if (brace) {
        if (action) {
          pivot.position.y = brace.apply(action.stance);
          (guardians ?? ice)?.pose(action);
        } else if (keyAction && now.castleBeat) {
          pivot.position.y = brace.apply(keyAction.stance);
          castle?.pose(now.castleBeat.at, keyAction);
        } else if (response8?.frame) {
          pivot.position.y = brace.apply(response8.frame.stance);
          tower!.pose(response8.frame);
        } else if (tower && pose === 'cheer') {
          pivot.position.y = tower.cheer(snap ? 750 : winAge * 1000);
        } else pivot.position.y = pressing ? brace.apply(reach) : 0;
      }
      if (pose === 'cheer' || pose === 'torch') busy = busy || !snap && elapsed - Math.max(bumpAt, 0) < 1.4;
      original?.update(actor, elapsed);
      field?.update(now, elapsed, canvas);
      m2?.update(now, elapsed, canvas);
      life?.update(now, elapsed, canvas.dataset.tier === 'low');
      if (motes) {
        for (let i = 0; i < motes.count; i++) {
          const t = elapsed * (.22 + (i % 5) * .03) + i * 1.7;
          dummy.position.set(Math.sin(i * 2.31) * (cols / 2 + 1.2) + Math.sin(t) * .3, .3 + (i % 6) * .26 + Math.sin(t * .7) * .12, Math.cos(i * 1.77) * (rows / 2 + .9) + Math.cos(t * .8) * .2);
          dummy.scale.setScalar(.6 + (i % 3) * .3); dummy.updateMatrix(); motes.setMatrixAt(i, dummy.matrix);
        }
        motes.instanceMatrix.needsUpdate = true;
      }
      canvas.dataset.kitAt = cellKey(now.at);
      canvas.dataset.kitPose = keyAction?.action ?? (response8?.frame ? 'torch' : action ? 'sword' : pressing ? 'push' : pose);
      if (response8) {
        canvas.dataset.beacons = String(response8.lit);
        canvas.dataset.dragonPose = response8.clip;
      }
      if (frostAction) canvas.dataset.ice = frostAction.state;
      if (response) canvas.dataset.cleared = String(response.cleared);
      if (bridges.length) canvas.dataset.bridges = String(bridges.filter(({ block }) => block.position.y <= -BLOCK_HEIGHT).length);
      canvas.dataset.fog = String([...fogs.values()].filter(fog => fog.level > .5).length);
      canvas.dataset.lit = String([...lanterns.values()].filter(lantern => lantern.level > .5).length);
      canvas.dataset.risen = String([...tiles.values()].filter(tile => tile.rise > .99).length);
      return busy;
    };

    const quality = full ? undefined : new StageQuality();
    let animating = false;
    const loop = createRenderLoop({
      canvas, renderer: surface, deferProbe: true, quality, onReady: options.ready, onLost: options.lost,
      focusedFramesOnly: !!basin && full,
      resize, draw: () => surface.render(scene, basin?.camera ?? camera),
    });
    stopLoop = loop.dispose;
    resize(lastSize.width, lastSize.height);
    update(0, true);
    if (full) {
      loop.idle(seconds => { if (!animating) update(Math.min(seconds, .075), false); });
    } else loop.wake();
    if (!hasFog && !lanterns.size) canvas.dataset.fog = '0';
    return {
      setCameraView(view) {
        if (signal.aborted || !basin) return;
        basin.setCameraView(view);
        loop.wake();
      },
      wake() {
        if (signal.aborted) return;
        if (!full) { update(0, true); loop.wake(); return; }
        if (animating) return;
        animating = true;
        loop.animate(dt => {
          const busy = update(Math.min(dt, .05), false);
          if (!busy) animating = false;
          return busy;
        });
      },
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
