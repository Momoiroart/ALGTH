import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { mountTrain3D, type TrainSnapshot, type TrainView } from './train3d.ts';
import { mountTrainEnvironment } from './trainWorld.ts';
import { loadCast, loadModel } from './cast3d.ts';
import { createStage, type Stage } from './stage3d.ts';
import { arrayLiterals } from './TrainScene.tsx';
import { traceLessons } from '../../lessons.ts';
import { lessonLines } from '../../trace-core.ts';

vi.mock('./cast3d.ts', () => ({ loadCast: vi.fn(), loadModel: vi.fn() }));
vi.mock('./stage3d.ts', () => ({ createStage: vi.fn() }));

async function geometryAsset(name: string) {
  // The engine and cart are the shared models (A3: one pack for the login and the lesson); the rest are the lesson's own.
  const shared: Record<string, string> = { 'train-engine': 'engine', 'train-cart': 'cart' };
  const bytes = readFileSync(new URL(shared[name] ? `../../../../../packages/lantern-art/assets/models/${shared[name]}.glb` : `./island-assets/${name}.glb`, import.meta.url));
  const length = bytes.readUInt32LE(12), doc = JSON.parse(bytes.toString('utf8', 20, 20 + length));
  const bin = bytes.subarray(28 + length);
  delete doc.images; delete doc.textures; delete doc.samplers; doc.materials = [];
  for (const mesh of doc.meshes) for (const primitive of mesh.primitives) delete primitive.material;
  doc.extensionsRequired = doc.extensionsRequired.filter((extension: string) => extension !== 'KHR_texture_basisu' && extension !== 'EXT_texture_webp');
  const json = Buffer.from(JSON.stringify(doc)), padded = Buffer.alloc(Math.ceil(json.length / 4) * 4, 32); padded.set(json);
  const packed = Buffer.alloc(28 + padded.length + bin.length);
  packed.write('glTF'); packed.writeUInt32LE(2, 4); packed.writeUInt32LE(packed.length, 8);
  packed.writeUInt32LE(padded.length, 12); packed.write('JSON', 16); padded.copy(packed, 20);
  packed.writeUInt32LE(bin.length, 20 + padded.length); packed.write('BIN\0', 24 + padded.length); bin.copy(packed, 28 + padded.length);
  await MeshoptDecoder.ready;
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(packed.buffer.slice(packed.byteOffset, packed.byteOffset + packed.byteLength), '');
}

let assets: Record<string, Awaited<ReturnType<typeof geometryAsset>>>;
beforeAll(async () => { assets = Object.fromEntries(await Promise.all(['tao', 'train-engine', 'train-cart', 'train-environment-r12'].map(async name => [name, await geometryAsset(name)]))); });
afterEach(() => vi.restoreAllMocks());
function authored() {
  const scene = new THREE.Group(), environment = new THREE.Group(); environment.name = 'train-environment'; scene.add(environment);
  const material = new THREE.MeshStandardMaterial({ color: 0x66aa88 });
  const mesh = (name: string, dimensions: [number, number, number], position: [number, number, number], parent: THREE.Object3D) => {
    const made = new THREE.Mesh(new THREE.BoxGeometry(...dimensions), material); made.name = name; made.position.set(...position); parent.add(made); return made;
  };
  mesh('train-ground', [28, .5, 14], [3, -.5 / 2, -2], environment);
  mesh('train-detector', [2.1, 2, .2], [0, 1, -.62], environment);
  mesh('train-rich', [1, 1, 1], [6, 1, -4], environment);
  mesh('train-cargo', [.36, .26, .30], [0, 0, 0], scene);
  mesh('train-detector-lamp', [.26, .26, .26], [0, 0, 0], scene);
  return { scene, animations: [] };
}
function fakeStage() {
  const scene = new THREE.Scene(), root = new THREE.Group(); scene.add(root);
  let now = 1000;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  const frames: (() => void)[] = [], animations: ((dt: number, now: number) => boolean)[] = [];
  const stage = { scene, root, tier: 'low', renderer: {}, camera: new THREE.PerspectiveCamera(),
    toon: (color: number) => new THREE.MeshToonMaterial({ color }), shadow: vi.fn(), focus: vi.fn(), idle: vi.fn(),
    onFrame: (callback: () => void) => frames.push(callback), onTier: vi.fn(),
    animate: (callback: (dt: number, now: number) => boolean) => animations.push(callback),
    project: (point: THREE.Vector3) => ({ x: point.x, y: point.y }), render: vi.fn(), probe: vi.fn(),
    dispose: vi.fn(() => { animations.length = 0; frames.length = 0; }),
  } as unknown as Stage;
  const tick = (ms = 0) => {
    now += ms;
    for (const animation of [...animations]) if (!animation(ms / 1000, now)) { const index = animations.indexOf(animation); if (index >= 0) animations.splice(index, 1); }
    frames.forEach(callback => callback());
  };
  vi.mocked(createStage).mockReturnValue(stage);
  return { stage, tick };
}
const urls = { tao: 'tao', engine: 'train-engine', carriage: 'train-cart', environment: 'authored' };
const initial: TrainView = { cars: ['A', 'K', 'F', 'C'], slot: 0, mood: 'idle', phase: 'idle', round: 1, stops: 0, ticket: '', cargo: ['A', '', '', ''], lanterns: ['', '', '', ''] };
function loaders(stage: Stage, environment: { scene: THREE.Object3D; animations: THREE.AnimationClip[] } = authored()) {
  vi.mocked(loadModel).mockReset().mockImplementation(async name => (name === 'authored' ? environment : assets[name]) as Awaited<ReturnType<typeof loadModel>>);
  const cast = { root: assets.tao!.scene.clone(true), play: vi.fn(() => 600), advance: vi.fn(), dispose: vi.fn() };
  vi.mocked(loadCast).mockReset().mockImplementation(async () => { stage.scene.add(cast.root); return cast; });
  return cast;
}
function triangles(scene: THREE.Object3D) {
  let count = 0;
  scene.traverseVisible(node => { const mesh = node as THREE.Mesh; if (!mesh.isMesh) return; const instances = (mesh as THREE.InstancedMesh).isInstancedMesh ? (mesh as THREE.InstancedMesh).count : 1; count += (mesh.geometry.index?.count ?? mesh.geometry.attributes.position!.count) / 3 * instances; });
  return count;
}

it('keeps the Low cap with the authored world, using actual shipped four-car assets rather than the guest five-car estimate', async () => {
  const lessons = traceLessons.filter(lesson => lesson.module === 'posn-arrays-strings');
  const counts = lessons.map(lesson => arrayLiterals(lessonLines(lesson))[0]?.items.length ?? 0);
  expect(Math.max(...counts)).toBe(4);
  const { stage } = fakeStage(); loaders(stage, assets['train-environment-r12']!);
  const api = await mountTrain3D({ dataset: {} } as HTMLCanvasElement, urls, vi.fn(), vi.fn());
  api.update({ cars: ['A', 'K', 'F', 'C'], slot: 0, mood: 'idle', phase: 'idle', round: 1, stops: 0, ticket: '', cargo: ['A', 'B', 'C', 'D'], lanterns: ['', '', '', ''] });
  // The renderer double omits the shared stage's two-triangle Tao blob shadow.
  expect(triangles(stage.scene) + 2).toBe(49_439);
  expect(triangles(stage.scene) + 2).toBeLessThanOrEqual(60_000);
  api.dispose();
});

it.each(['missing', 'invalid'] as const)('requires the authored world: a %s one rejects for the flat fallback and leaves nothing mounted', async failure => {
  const { stage } = fakeStage(), asset = authored(); loaders(stage, asset);
  if (failure === 'invalid') asset.scene.getObjectByName('train-detector')!.position.x = .3;
  await expect(mountTrain3D({ dataset: {} } as HTMLCanvasElement, failure === 'missing' ? { ...urls, environment: '' } : urls, vi.fn(), vi.fn())).rejects.toThrow(/train-environment-/);
  expect(loadModel).toHaveBeenCalledTimes(failure === 'missing' ? 0 : 1); expect(loadCast).not.toHaveBeenCalled();
  expect(stage.scene.getObjectByName('train-environment')).toBeUndefined(); expect(triangles(stage.scene)).toBe(0); expect(stage.dispose).toHaveBeenCalledTimes(1);
});

it('clones materials, shares cached scenery geometry and owns only template buffers', () => {
  const { stage } = fakeStage(), asset = authored();
  const source = asset.scene.getObjectByName('train-ground') as THREE.Mesh;
  const geometryDisposed = vi.spyOn(source.geometry, 'dispose'), materialDisposed = vi.spyOn(source.material as THREE.Material, 'dispose');
  const mounted = mountTrainEnvironment(stage, asset), ground = mounted.root.getObjectByName('train-ground') as THREE.Mesh;
  expect(ground.geometry).toBe(source.geometry); expect(ground.material).not.toBe(source.material);
  expect(mounted.root.getObjectByName('train-rich')!.visible).toBe(false);
  expect(mounted.root.getObjectByName('train-cargo')).toBeUndefined();
  const privateDisposed = vi.spyOn(ground.material as THREE.Material, 'dispose');
  const crateDisposed = vi.spyOn(mounted.crateGeometry, 'dispose');
  expect(mounted.crateGeometry).not.toBe((asset.scene.getObjectByName('train-cargo') as THREE.Mesh).geometry);
  mounted.dispose(); mounted.dispose();
  expect(privateDisposed).toHaveBeenCalledTimes(1); expect(crateDisposed).toHaveBeenCalledTimes(1);
  expect(geometryDisposed).not.toHaveBeenCalled(); expect(materialDisposed).not.toHaveBeenCalled();
  expect(stage.scene.children).not.toContain(mounted.root);
});

it.each(['ground', 'detector', 'cargo', 'uv', 'duplicate', 'transform'] as const)('rejects incompatible authored %s without silently creating scenery', failure => {
  const { stage } = fakeStage(), asset = authored();
  if (failure === 'ground') asset.scene.getObjectByName('train-ground')!.scale.x = .5;
  if (failure === 'detector') asset.scene.getObjectByName('train-detector')!.position.x = .3;
  if (failure === 'cargo') asset.scene.getObjectByName('train-cargo')!.scale.x = 2;
  if (failure === 'uv') (asset.scene.getObjectByName('train-cargo') as THREE.Mesh).geometry.deleteAttribute('uv');
  if (failure === 'duplicate') asset.scene.add(asset.scene.getObjectByName('train-cargo')!.clone());
  if (failure === 'transform') asset.scene.position.y = 1;
  expect(() => mountTrainEnvironment(stage, asset)).toThrow(/train-environment-/);
  expect(stage.scene.children).toHaveLength(1);
});

it('a failed world rejects for the flat fallback without loading actors', async () => {
  const { stage } = fakeStage(); loaders(stage);
  vi.mocked(loadModel).mockRejectedValueOnce(new Error('offline'));
  await expect(mountTrain3D({ dataset: {} } as HTMLCanvasElement, urls, vi.fn(), vi.fn())).rejects.toThrow('offline');
  expect(loadModel).toHaveBeenCalledTimes(1); expect(loadCast).not.toHaveBeenCalled(); expect(stage.dispose).toHaveBeenCalledTimes(1);
});

it('unwinds the authored world if an actor asset fails before casting', async () => {
  const { stage } = fakeStage(), asset = authored(); loaders(stage, asset);
  vi.mocked(loadModel).mockImplementation(async name => { if (name === 'train-cart') throw new Error('bad cart'); return (name === 'authored' ? asset : assets[name]) as Awaited<ReturnType<typeof loadModel>>; });
  await expect(mountTrain3D({ dataset: {} } as HTMLCanvasElement, urls, vi.fn(), vi.fn())).rejects.toThrow('bad cart');
  expect(loadCast).not.toHaveBeenCalled(); expect(stage.scene.getObjectByName('train-environment')).toBeUndefined(); expect(stage.dispose).toHaveBeenCalledTimes(1);
});

it('preserves four cars, child cargo, detector timing, recovery and departure with authored scenery', async () => {
  const { stage, tick } = fakeStage(), cast = loaders(stage), canvas = { dataset: {} } as HTMLCanvasElement;
  const layout = vi.fn();
  const api = await mountTrain3D(canvas, urls, layout, vi.fn());
  expect(vi.mocked(loadModel).mock.calls.map(call => call[0]).sort()).toEqual(['authored', 'tao', 'train-cart', 'train-engine']);
  api.update(initial); tick(); expect(canvas.dataset.crates).toBe('A,,,'); expect(layout.mock.lastCall![0].cars).toHaveLength(4);
  api.update({ ...initial, phase: 'act', ticket: '7' }); tick(45); expect(canvas.dataset.detector).toBe('scan'); expect(canvas.dataset.crates).toBe('7,,,');
  expect(cast.play).toHaveBeenCalledWith('load', { speed: 2.2 });
  tick(360);
  api.update({ ...initial, phase: 'react', mood: 'look', ticket: '7' }); tick(60);
  expect(canvas.dataset.roll).toBe('1'); expect(canvas.dataset.detector).toBe('look'); expect(canvas.dataset.crates).toBe('7,,,');
  tick(380); expect(canvas.dataset.roll).toBe('0');
  api.update({ ...initial, cargo: ['7', '', '', ''], lanterns: ['look', '', '', ''] }); tick(1000);
  api.update({ ...initial, phase: 'act', ticket: '8' }); tick(360);
  api.update({ ...initial, phase: 'react', mood: 'fits' }); tick(45); expect(canvas.dataset.detector).toBe('beep');
  api.update({ ...initial, slot: 1, cargo: ['8', '', '', ''], lanterns: ['fits', '', '', ''] }); tick(240);
  expect(layout.mock.lastCall![0].cars[1].x).toBeCloseTo(1.46); // Hold keeps the previous car under the gate.
  tick(700); tick(450); expect(layout.mock.lastCall![0].cars[1].x).toBeCloseTo(0);
  api.update({ ...initial, slot: 1, stops: 1, cargo: ['8', '', '', ''], lanterns: ['fits', '', '', ''] }); tick(300);
  expect(canvas.dataset.pull).toBe('1'); expect(canvas.dataset.crates).toBe('8,,,');
  tick(600); expect(canvas.dataset.crates).toBe(',,,');
  tick(800); expect(canvas.dataset.pull).toBe('0'); expect(canvas.dataset.detector).toBe('');
  api.dispose(); api.dispose(); api.update(initial);
  expect(cast.dispose).toHaveBeenCalledTimes(1); expect(stage.dispose).toHaveBeenCalledTimes(1);
});

it('keeps the measured four-car cast plus the authored allocations within Low without reducing cars', () => {
  const fixed = triangles(assets.tao!.scene) + triangles(assets['train-engine']!.scene) + 4 * triangles(assets['train-cart']!.scene);
  expect(fixed).toBe(36_323);
  // Authoring contract, not acceptance of a future GLB: 14k environment, four150tri crates + one150tri lamp,
  // two shadow triangles and 1k spare visual FX. Actual final GLB must be checked before URL activation.
  expect(fixed + 14_000 + 5 * 150 + 2 + 1_000).toBeLessThanOrEqual(60_000);
});

it('hands a pending departure main-to-pin, resumes pin-to-main after loading, and never replays a completed departure', async () => {
  let saved: TrainSnapshot | null = null;
  const mount = async () => {
    const { stage, tick } = fakeStage(); loaders(stage);
    const canvas = { dataset: {} } as HTMLCanvasElement, layout = vi.fn();
    const api = await mountTrain3D(canvas, urls, layout, vi.fn(), vi.fn(), () => saved);
    return { api, tick, canvas, layout };
  };
  const main = await mount(); main.api.update(initial); main.tick(500);
  saved = main.api.snapshot(); main.api.dispose();
  // Tab completes the round while the main canvas is giving ownership to the pin.
  const completed = { ...initial, stops: 1, cargo: ['A', '8', '2', '0'] };
  const pin = await mount(); pin.tick(5000); // Cold loading must not consume the presentation.
  pin.api.update(completed); pin.tick(300);
  expect(pin.canvas.dataset.pull).toBe('1'); expect(pin.canvas.dataset.crates).toBe('A,,,');
  const left = pin.layout.mock.lastCall![0].cars[0].x;
  saved = pin.api.snapshot(); pin.api.dispose();
  expect(saved?.pullElapsed).toBe(300);
  expect(JSON.parse(JSON.stringify(saved))).toEqual(saved); // Plain logical state, no GPU resources.
  const back = await mount(); back.tick(5000); back.api.update(completed); back.tick();
  expect(back.canvas.dataset.pull).toBe('1');
  expect(back.layout.mock.lastCall![0].cars[0].x).toBeCloseTo(left);
  back.tick(600); expect(back.canvas.dataset.crates).toBe(',,,');
  saved = back.api.snapshot(); back.api.dispose();
  const arriving = await mount(); arriving.api.update(completed); arriving.tick(700);
  expect(arriving.canvas.dataset.pull).toBe('0'); expect(arriving.canvas.dataset.crates).toBe(',,,');
  saved = arriving.api.snapshot(); arriving.api.dispose();
  const revisit = await mount(); revisit.api.update(completed); revisit.tick(100);
  expect(revisit.canvas.dataset.pull).toBe('0'); expect(revisit.canvas.dataset.crates).toBe(',,,'); revisit.api.dispose();
  // A new lesson/practice owns a fresh context, even if the previous stop had cargo.
  saved = null;
  const fresh = await mount(); fresh.api.update({ ...initial, cargo: ['', '', '', ''] }); fresh.tick();
  expect(fresh.canvas.dataset.pull).toBe('0'); expect(fresh.canvas.dataset.crates).toBe(',,,'); fresh.api.dispose();
});

it('reads the handoff after asynchronous model loading, including a StrictMode-style abandoned mount', async () => {
  let saved: TrainSnapshot | null = null;
  const first = fakeStage(); loaders(first.stage);
  const original = await mountTrain3D({ dataset: {} } as HTMLCanvasElement, urls, vi.fn(), vi.fn());
  original.update(initial);
  const next = fakeStage(); loaders(next.stage);
  const canvas = { dataset: {} } as HTMLCanvasElement;
  const replacement = await mountTrain3D(canvas, urls, vi.fn(), vi.fn(), vi.fn(), () => saved);
  // The old React effect cleans up after replacement loading began but before its first update.
  saved = original.snapshot(); original.dispose();
  replacement.update({ ...initial, stops: 1 }); next.tick(100);
  expect(canvas.dataset.pull).toBe('1');
  saved = replacement.snapshot(); replacement.dispose();
  const abandoned = fakeStage(); loaders(abandoned.stage);
  const unused = await mountTrain3D({ dataset: {} } as HTMLCanvasElement, urls, vi.fn(), vi.fn(), vi.fn(), () => saved);
  expect(unused.snapshot()).toBeNull(); unused.dispose();
  expect(saved?.pullElapsed).toBe(100);
});
