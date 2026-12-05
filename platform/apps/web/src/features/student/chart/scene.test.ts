import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import type { RenderLoopOptions, Tier } from '@algorithmics/stage3d';
import type { ChartView } from './model';
import { mountChart, sceneInk } from './scene';

const tokenCss = readFileSync(new URL('../../../../../../packages/ui/src/tokens.css', import.meta.url), 'utf8');
const mapTokens = new Map([...tokenCss.matchAll(/(--[\w-]+):\s*(#[0-9a-f]{6});/gi)].map(match => [match[1]!, match[2]!]));

const mocks = vi.hoisted(() => ({ options: null as RenderLoopOptions | null, tier: 'medium' as Tier,
  dispose: vi.fn(), modelsDispose: vi.fn(), rendererDispose: vi.fn(), contextDispose: vi.fn(), render: vi.fn(), idle: vi.fn(), animate: vi.fn(), wake: vi.fn(), probe: vi.fn(), load: vi.fn(), ready: vi.fn(), fail: vi.fn(),
  assets: {} as Record<string, { scene: THREE.Object3D; animations: THREE.AnimationClip[] }> }));
vi.mock('three', async original => ({ ...await original<typeof THREE>(), PMREMGenerator: class {
  fromScene() {return {texture:new THREE.Texture(),dispose:vi.fn()};} dispose() {}
}, WebGLRenderer: class {
  getPixelRatio() { return 1; } setPixelRatio() {} getSize(v: THREE.Vector2) { return v.set(640, 400); }
  capabilities={getMaxAnisotropy:()=>4};
  shadowMap = {enabled:false,type:0};
  setClearColor() {} render(...args: unknown[]) { mocks.render(...args); } dispose() { mocks.rendererDispose(); } forceContextLoss() { mocks.contextDispose(); }
} }));
vi.mock('@algorithmics/stage3d', () => ({ pageQuality:{tier:'medium'}, antialiasFor: () => false, createRenderLoop: (options: RenderLoopOptions) => { mocks.options = options; return { tier: mocks.tier, dispose: mocks.dispose, idle: mocks.idle, animate: mocks.animate, wake: mocks.wake, probe: mocks.probe }; } }));
vi.mock('../../auth/journey/models', () => ({ outlineCharacter: () => undefined, loadModels: (...args: unknown[]) => { mocks.load(...args); return { promise: Promise.resolve(mocks.assets), dispose: mocks.modelsDispose }; } }));
const desert = vi.hoisted(() => ({ load: vi.fn(), dispose: vi.fn() }));
vi.mock('./desertModels', async () => { const T = await import('three'); return { loadDesertModels: (names: string[]) => { desert.load(names);
  const assets = Object.fromEntries(names.map(name => { const root = new T.Group(); root.name = `desert-${name}`; root.add(new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial()));
    return [name, { scene: root, animations: [] }]; }));
  return { promise: Promise.resolve(assets), dispose: desert.dispose }; } }; });
let canvas: { getContext: () => null; dataset: Record<string, string>; setAttribute: ReturnType<typeof vi.fn>; remove: ReturnType<typeof vi.fn> }, host: HTMLElement;
const initial: ChartView = { units: ['u1', 'u2', 'u3', 'u4'].map(id => ({ id, total: 1, done: id === 'u1' ? 1 : 0, current: id === 'u2', state: id === 'u1' ? 'done' : id === 'u2' ? 'open' : 'locked' })), selected: 'u2', path: [{ id: 'l', current: true, locked: false, done: false }] };
beforeEach(() => {
  vi.stubGlobal('addEventListener', vi.fn()); vi.stubGlobal('removeEventListener', vi.fn());
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: (token: string) => mapTokens.get(token) ?? '' }));
  vi.stubGlobal('location', { search: '?look=classic' });
  vi.stubGlobal('sessionStorage', { getItem: () => 'classic', setItem() {} });
  vi.useFakeTimers(); vi.clearAllMocks(); mocks.tier = 'medium'; mocks.options = null;
  canvas = { getContext: () => null, dataset: {}, setAttribute: vi.fn(), remove: vi.fn() }; vi.stubGlobal('document', { createElement: () => canvas });
  host = { appendChild: vi.fn() } as unknown as HTMLElement;
  mocks.assets = Object.fromEntries(['meadow', 'garden', 'train', 'beacon', 'dock', 'boat', 'wun', 'tao', 'tumtum', 'mok'].map(name => {
    const root = new THREE.Group(); root.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial()));
    return [name, { scene: root, animations: [] }];
  }));
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
const load = async () => { await Promise.resolve(); await Promise.resolve(); };
it('reads the shared map palette and rejects missing CSS before allocating a renderer', () => {
  expect(sceneInk(host, '--map-sand')).toBe(mapTokens.get('--map-sand'));
  expect(() => sceneInk(host, '--missing-map-token')).toThrow('Missing map colour token');
  vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: () => '' }));
  expect(() => mountChart(host, 'wun', initial, mocks.ready, mocks.fail)).toThrow('Missing map colour token');
  expect(host.appendChild).not.toHaveBeenCalled();
  expect(mocks.load).not.toHaveBeenCalled();
});
it('mounts when minified CSS shortens the surface token to #fff', async () => {
  vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: (token: string) => token === '--surface' ? ' #fff ' : mapTokens.get(token) ?? '' }));
  expect(sceneInk(host, '--surface')).toBe('#fff');
  const chart = mountChart(host, 'wun', initial, mocks.ready, mocks.fail);
  try { await load(); expect(host.appendChild).toHaveBeenCalled(); expect(mocks.fail).not.toHaveBeenCalled(); }
  finally { chart.dispose(); }
});
it.each(['#ff', '#ffff', '#ffffffff', '#ggg', 'red'])('rejects unsupported map colour %s', value => {
  vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: () => value }));
  expect(() => sceneInk(host, '--surface')).toThrow('Missing map colour token');
});
it('retains all module positions, the real current marker and a valid initial camera without WebGL', async () => {
  const scene = mountChart(host, 'wun', initial, mocks.ready, mocks.fail); await load();
  expect(canvas.dataset.units).toBe('u1 u2 u3 u4'); expect(canvas.dataset.currentUnit).toBe('u2');
  expect(mocks.load.mock.calls[0]![1]).toEqual(['dock', 'boat']);
  mocks.options!.draw(); const camera = mocks.render.mock.calls[0]![1] as THREE.PerspectiveCamera;
  expect(camera.position.length()).toBeGreaterThan(10);
  scene.update({ ...initial, selected: 'u4' }); expect(canvas.dataset.units).toBe('u1 u2 u3 u4'); expect(canvas.dataset.currentUnit).toBe('u2');
  mocks.options!.onTier!('low'); expect(canvas.dataset.units).toBe('u1 u2 u3 u4');
  scene.setPaused(true); expect(mocks.idle).toHaveBeenLastCalledWith(null);
  scene.dispose(); scene.dispose(); expect(mocks.modelsDispose).toHaveBeenCalledTimes(1); expect(mocks.dispose).toHaveBeenCalledTimes(1); expect(vi.getTimerCount()).toBe(0);
});
it('zooms geographically to a selected unit and restores the same overview on Back', async () => {
  const anchors = vi.fn();
  const scene = mountChart(host, 'wun', { ...initial, selected: '' }, mocks.ready, mocks.fail, anchors); await load();
  mocks.options!.draw();
  const camera = mocks.render.mock.calls[0]![1] as THREE.OrthographicCamera;
  const initialPosition = camera.position.clone();
  const overview = anchors.mock.calls.at(-1)![0];
  expect(camera.zoom).toBe(1); expect(canvas.dataset.view).toBe('world');
  expect(overview).toHaveLength(4);
  scene.update({ ...initial, selected: 'u4' });
  const tick = mocks.animate.mock.calls.at(-1)![0] as (dt: number) => boolean;
  expect(tick(.1)).toBe(true);
  const midway = camera.position.clone(), midwayZoom = camera.zoom;
  // React can deliver fresh lesson arrays and a consumed change notification during navigation.
  scene.update({ ...initial, selected: 'u4', units: initial.units.map(unit => ({ ...unit })) });
  expect(camera.zoom).toBe(midwayZoom); expect(camera.position.distanceTo(midway)).toBeLessThan(.001);
  expect(tick(.1)).toBe(true);
  for (let frame = 0; frame < 5; frame++) tick(.1);
  expect(camera.zoom).toBeGreaterThan(1.4); expect(camera.position.distanceTo(initialPosition)).toBeGreaterThan(2);
  expect(canvas.dataset.view).toBe('island'); expect(canvas.dataset.currentUnit).toBe('u2');
  scene.update({ ...initial, selected: '' });
  const back = mocks.animate.mock.calls.at(-1)![0] as (dt: number) => boolean;
  for (let frame = 0; frame < 7; frame++) back(.1);
  expect(camera.zoom).toBe(1); expect(camera.position.distanceTo(initialPosition)).toBeLessThan(.001);
  expect(anchors.mock.calls.at(-1)![0]).toEqual(overview);
  scene.dispose();
});
it.each([{ width: 610, height: 520, columns: 3, count: 8 }, { width: 358, height: 520, columns: 2, count: 8 }, { width: 358, height: 520, columns: 2, count: 16 }])('separates $count compact overview controls at $width px map width and keeps zoom alive across resize', async ({ width, height, columns, count }) => {
  vi.stubGlobal('location', { search: '' });
  vi.stubGlobal('sessionStorage', { getItem: () => null, setItem() {} });
  const anchors = vi.fn();
  const units = Array.from({ length: count }, (_, index) => ({ ...initial.units[0]!, id: `unit-${index}` }));
  const view = { ...initial, units, selected: '' };
  const scene = mountChart(host, 'wun', view, mocks.ready, mocks.fail, anchors, undefined, { paper: false }); await load();
  mocks.options!.resize!(width, height);
  const positions = anchors.mock.calls.at(-1)![0] as { x: number; y: number }[];
  expect((positions[columns]!.y - positions[0]!.y) * height / 100).toBeGreaterThan(count > 10 ? 60 : 110);
  expect((positions[1]!.x - positions[0]!.x) * width / 100).toBeGreaterThan(width * (columns === 2 ? .42 : .28));
  scene.update({ ...view, selected: 'unit-4' });
  const tick = mocks.animate.mock.calls.at(-1)![0] as (dt: number) => boolean;
  tick(.1); mocks.options!.draw();
  const camera = mocks.render.mock.calls.at(-1)![1] as THREE.OrthographicCamera;
  const before = camera.position.clone();
  mocks.options!.resize!(width, 500);
  expect(camera.position.distanceTo(before)).toBeLessThan(.001);
  const resizedTick = mocks.animate.mock.calls.at(-1)![0] as (dt: number) => boolean;
  expect(resizedTick(.1)).toBe(true);
  for (let frame = 0; frame < 6; frame++) resizedTick(.1);
  expect(camera.position.distanceTo(before)).toBeGreaterThan(.1);
  scene.dispose();
});
it('disposes pending requests/renderers and refuses late async mounts', async () => {
  const scene = mountChart(host, 'tao', initial, mocks.ready, mocks.fail); scene.dispose(); await load();
  expect(mocks.options).toBeNull(); expect(mocks.modelsDispose).toHaveBeenCalledTimes(1); expect(mocks.rendererDispose).toHaveBeenCalledTimes(1); expect(mocks.contextDispose).toHaveBeenCalledTimes(1);
});
it('releases the renderer if decoder setup throws before returning a request', () => {
  mocks.load.mockImplementationOnce(() => { throw new Error('synthetic-decoder-failure'); });
  expect(() => mountChart(host, 'wun', initial, mocks.ready, mocks.fail)).toThrow('synthetic-decoder-failure');
  expect(mocks.rendererDispose).toHaveBeenCalledTimes(1); expect(mocks.contextDispose).toHaveBeenCalledTimes(1); expect(vi.getTimerCount()).toBe(0);
});
it('times out a pending asset load at 20 seconds without resurrecting the scene', async () => {
  mountChart(host, 'tao', initial, mocks.ready, mocks.fail);
  vi.advanceTimersByTime(20_000); await load();
  expect(mocks.fail).toHaveBeenCalledTimes(1); expect(mocks.options).toBeNull(); expect(mocks.modelsDispose).toHaveBeenCalledTimes(1); expect(vi.getTimerCount()).toBe(0);
});
it('falls back on context loss and cancels all owned resources', async () => {
  const scene = mountChart(host, 'tumtum', initial, mocks.ready, mocks.fail); await load(); mocks.options!.onLost!('probe');
  expect(mocks.fail).toHaveBeenCalledTimes(1); expect(mocks.dispose).toHaveBeenCalledTimes(1); scene.dispose(); expect(mocks.modelsDispose).toHaveBeenCalledTimes(1);
});
it('runs genuine unlock/completion beats once, under 900 ms, and stops a paused beat', async () => {
  const scene = mountChart(host, 'wun', initial, mocks.ready, mocks.fail); await load();
  const changed = { key: 1, opened: ['u3'], completed: ['u1'] };
  const next = { ...initial, units: initial.units.map(unit => unit.id === 'u3' ? { ...unit, state: 'open' as const } : unit), changed };
  scene.update(next); expect(mocks.animate).toHaveBeenCalledTimes(1);
  const tick = mocks.animate.mock.calls[0]![0] as (dt: number) => boolean;
  expect(tick(.4)).toBe(true); expect(tick(.45)).toBe(false);
  scene.update(next); expect(mocks.animate).toHaveBeenCalledTimes(1);
  scene.update({ ...next, changed: { ...changed, key: 2 } });
  const pausedTick = mocks.animate.mock.calls[1]![0] as (dt: number) => boolean;
  scene.setPaused(true); expect(pausedTick(.01)).toBe(false); scene.dispose();
});
const posn: ChartView = { units: ['meadow','garden','train'].map((scene,index)=>({id:`p${index}`,scene:scene as 'meadow'|'garden'|'train',total:1,done:0,current:index===0,state:'open'})),selected:'',path:[] };
it('shows all three authored POSN islands on Low, with no arbitrary guide in overview', async()=>{
  mocks.tier='low'; const scene=mountChart(host,'tao',posn,mocks.ready,mocks.fail);await load();
  expect(mocks.load.mock.calls[0]![1]).toEqual(['meadow','garden','train','boat','wun','tumtum','mok','tao']);
  expect(canvas.dataset.guide).toBe('');expect(canvas.dataset.view).toBe('world');
  mocks.options!.draw();const world=mocks.render.mock.calls.at(-1)![0] as THREE.Scene;
  let meshes=0;world.traverseVisible(node=>{if((node as THREE.Mesh).isMesh)meshes++;});expect(meshes).toBeGreaterThanOrEqual(7);scene.dispose();
});
it('keeps the highlighted heavy course within the overview mesh ceiling without reframing', async () => {
  const mesh = mocks.assets.garden!.scene.children[0] as THREE.Mesh;
  mesh.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(90_000 * 9), 3));
  const dock = mocks.assets.dock!.scene.children[0] as THREE.Mesh;
  dock.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(10_000 * 9), 3));
  const units: ChartView['units'] = Array.from({ length: 8 }, (_, i) => ({ ...initial.units[0]!, id: `course-${i + 1}`, scene: i === 7 ? 'garden' : undefined }));
  const overview: ChartView = { units, selected: '', path: [] };
  const anchors = vi.fn();
  const chart = mountChart(host, 'wun', overview, mocks.ready, mocks.fail, anchors, undefined, { freeNavigation: true });
  try {
    await load(); chart.orbit(.1, .1); chart.pan(.1, .1); mocks.options!.draw();
    const [world, camera] = mocks.render.mock.calls.at(-1)! as [THREE.Scene, THREE.Camera];
    const pose = camera.matrixWorld.clone();
    chart.update({ ...overview, highlighted: 'course-8' }); mocks.options!.draw();
    expect(anchors.mock.calls.at(-1)![0].filter((anchor: { detailed: boolean }) => anchor.detailed).map((anchor: { id: string }) => anchor.id))
      .toEqual(['course-1', 'course-2', 'course-8']);
    let triangles = 0;
    world.traverseVisible(node => { if (node instanceof THREE.Mesh) triangles += (node.geometry.index?.count ?? node.geometry.attributes.position!.count) / 3; });
    expect(triangles).toBeLessThanOrEqual(120_000);
    expect(camera.matrixWorld.equals(pose)).toBe(true);
    expect(host.appendChild).toHaveBeenCalledTimes(1);
  } finally { chart.dispose(); }
});
it('introduces selected Garden pair only after arrival, including completed/no-current paths',async()=>{
  const arrived=vi.fn(),scene=mountChart(host,'wun',posn,mocks.ready,mocks.fail,undefined,arrived);await load();
  expect(arrived).toHaveBeenLastCalledWith('');scene.update({...posn,selected:'p1'});
  expect(canvas.dataset.guide).toBe('');const tick=mocks.animate.mock.calls.at(-1)![0] as (dt:number)=>boolean;
  tick(.1);expect(arrived).toHaveBeenCalledTimes(1);
  for(let i=0;i<6;i++)tick(.1);
  expect(arrived).toHaveBeenLastCalledWith('p1');expect(canvas.dataset.guide).toBe('tumtum mok');expect(canvas.dataset.settled).toBe('true');
  scene.update({...posn,selected:'p1',units:posn.units.map(u=>({...u}))});expect(arrived).toHaveBeenCalledTimes(2);
  scene.dispose();
});
it('cancels an obsolete arrival when another island is selected and settles paused navigation immediately',async()=>{
  const arrived=vi.fn(),scene=mountChart(host,'wun',posn,mocks.ready,mocks.fail,undefined,arrived);await load();
  scene.update({...posn,selected:'p1'});const old=mocks.animate.mock.calls.at(-1)![0] as (dt:number)=>boolean;
  scene.update({...posn,selected:'p2'});expect(old(.1)).toBe(false);scene.setPaused(true);
  expect(arrived).toHaveBeenLastCalledWith('p2');expect(canvas.dataset.guide).toBe('tao');expect(arrived.mock.calls.some(call=>call[0]==='p1')).toBe(false);scene.dispose();
});
it('keeps current packed overview and Garden pair below the 60k Low geometry ceiling without outline duplicates',()=>{
  const triangles=(file:string)=>{
    const bytes=readFileSync(new URL(`../../auth/journey/assets/${file}`,import.meta.url));
    const json=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString()) as {meshes:{primitives:{indices?:number;attributes:{POSITION:number}}[]}[];accessors:{count:number}[]};
    return json.meshes.reduce((sum,mesh)=>sum+mesh.primitives.reduce((n,p)=>n+json.accessors[p.indices??p.attributes.POSITION]!.count/3,0),0);
  };
  const overview=['meadow','garden','train'].reduce((sum,name)=>sum+triangles(`island-world-r12/${name}.glb`),0)+triangles('runtime/boat.glb')+1000;
  const garden=triangles('island-world-r12/garden.glb')+triangles('characters-r2/tumtum.glb')+triangles('characters-r2/mok.glb')+1000;
  expect(overview).toBeLessThanOrEqual(60000);expect(garden).toBeLessThanOrEqual(60000);
});

it('cycles authored lore clips on Medium and freezes all life while paused',async()=>{
  for(const [name,activity] of [['wun','count'],['tumtum','plant'],['tao','timetable']]) {
    mocks.assets[name!]!.animations=[new THREE.AnimationClip('idle',2,[]),new THREE.AnimationClip(activity!,.6,[])];
  }
  const scene=mountChart(host,'wun',posn,mocks.ready,mocks.fail);await load();
  expect(canvas.dataset.overviewGuides).toBe('wun tumtum mok tao');expect(canvas.dataset.guide).toBe('');
  const tick=mocks.idle.mock.calls.at(-1)![0] as (dt:number)=>void;
  for(let i=0;i<12;i++)tick(.1);
  expect(canvas.dataset.activities).toContain('wun:working');
  const before=canvas.dataset.lifeTick;scene.setPaused(true);tick(.1);expect(canvas.dataset.lifeTick).toBe(before);
  scene.setPaused(false);tick(.1);expect(canvas.dataset.lifeTick).not.toBe(before);
  mocks.options!.onTier!('low');expect(canvas.dataset.overviewGuides).toBe('');expect(canvas.dataset.tier).toBe('low');
  scene.dispose();
});

it('ships the real authored lore clips and disposes shadow render targets once',async()=>{
  for(const [name,clip] of [['wun','count'],['tumtum','plant'],['tao','timetable']]) {
    const bytes=readFileSync(new URL(`../../auth/journey/assets/characters-r2/${name}.glb`,import.meta.url));
    const json=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString()) as {animations:{name:string;channels:unknown[]}[]};
    expect(json.animations.find(a=>a.name===clip)?.channels.length).toBeGreaterThan(0);
  }
  const scene=mountChart(host,'wun',posn,mocks.ready,mocks.fail);await load();mocks.options!.draw();
  const world=mocks.render.mock.calls.at(-1)![0] as THREE.Scene;
  const light=world.children.find(node=>node instanceof THREE.DirectionalLight && node.castShadow) as THREE.DirectionalLight;
  const disposed=vi.spyOn(light.shadow,'dispose');scene.dispose();scene.dispose();expect(disposed).toHaveBeenCalledTimes(1);
});

it('keeps the sea equal to the background independently of scene exposure',async()=>{
  const scene=mountChart(host,'wun',posn,mocks.ready,mocks.fail);await load();mocks.options!.draw();
  const world=mocks.render.mock.calls.at(-1)![0] as THREE.Scene;
  const sea=world.getObjectByName('chart-sea') as THREE.Mesh<THREE.PlaneGeometry,THREE.MeshBasicMaterial>;
  expect(sea.material.isMeshBasicMaterial).toBe(true);expect(sea.material.toneMapped).toBe(false);
  expect(sea.material.color.equals(world.background as THREE.Color)).toBe(true);scene.dispose();
});

const sands: ChartView = { units: ['camp', 'tent', 'oasis'].map((place, index) => ({ id: `d${index}`, total: 2, done: index === 0 ? 2 : 0, current: index === 1,
  state: index === 0 ? 'done' : 'open', cluster: [place as 'camp' | 'tent' | 'oasis'], ground: 'sand' as const })), selected: '', path: [] };
it('crosses the HKICO desert on Pong\'s rider: sand equal to the background, no edge mesas, no boat fetched', async () => {
  const scene = mountChart(host, 'wun', sands, mocks.ready, mocks.fail, undefined, undefined, { desert: true }); await load(); await load();
  expect(mocks.fail).not.toHaveBeenCalled();
  expect(mocks.load.mock.calls[0]![1]).not.toContain('boat');
  expect(desert.load).toHaveBeenCalledWith(['camp', 'tent', 'oasis', 'rider']);
  mocks.options!.draw(); const world = mocks.render.mock.calls.at(-1)![0] as THREE.Scene;
  expect(world.getObjectByName('chart-sea')).toBeUndefined();
  const sand = world.getObjectByName('chart-sand') as THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  expect(sand.material.color.equals(world.background as THREE.Color)).toBe(true);
  const mesas: THREE.Object3D[] = []; world.traverse(node => { if (node.name === 'chart-mesa') mesas.push(node); });
  expect(mesas).toHaveLength(0);
  const rider = world.getObjectByName('chart-rider')!; expect(rider.visible).toBe(true);
  expect(world.getObjectByName('chart-ship')).toBeUndefined();
  scene.dispose(); scene.dispose(); expect(desert.dispose).toHaveBeenCalledTimes(1);
});
it('puts grouped HKICO stops on one sand island beside sea islands, with both the boat and the rider ready', async () => {
  const mixed: ChartView = { units: [...posn.units.map(unit => ({ ...unit, current: false })), ...sands.units.map(unit => ({ ...unit, group: 'hkico' }))], selected: '', path: [] };
  const scene = mountChart(host, 'wun', mixed, mocks.ready, mocks.fail, undefined, undefined, { freeNavigation: true }); await load(); await load();
  expect(mocks.load.mock.calls[0]![1]).toContain('boat'); expect(desert.load).toHaveBeenCalledWith(['camp', 'tent', 'oasis', 'rider']);
  mocks.options!.draw(); const world = mocks.render.mock.calls.at(-1)![0] as THREE.Scene;
  expect(world.getObjectByName('chart-sea')).toBeDefined(); expect(world.getObjectByName('chart-mesa')).toBeUndefined();
  const pads: THREE.Object3D[] = []; world.traverse(node => { if (node.name === 'chart-sand-island' && node.visible) pads.push(node); });
  expect(pads).toHaveLength(1);
  expect(world.getObjectByName('chart-rider')!.visible).toBe(true); expect(world.getObjectByName('chart-ship')!.visible).toBe(false);
  scene.dispose();
});

it.each([{ width: 1118, height: 405 }, { width: 546, height: 540 }])('frames every sea island and the shared HKICO ground inside $width x $height without shrinking grouped places', async ({ width, height }) => {
  const mixed: ChartView = { units: [...posn.units.map(unit => ({ ...unit, current: false })), ...sands.units.map(unit => ({ ...unit, group: 'hkico' }))], selected: '', path: [] };
  const anchors = vi.fn();
  const runtime = mountChart(host, 'wun', mixed, mocks.ready, mocks.fail, anchors, undefined, { paper: false, freeNavigation: true, lift: true });
  await load(); await load(); mocks.options!.resize!(width, height); mocks.options!.draw();
  expect(mocks.fail).not.toHaveBeenCalled();
  const world = mocks.render.mock.calls.at(-1)![0] as THREE.Scene;
  const camera = mocks.render.mock.calls.at(-1)![1] as THREE.OrthographicCamera;
  const islands = world.getObjectByName('chart-islands')!;
  islands.updateMatrixWorld(true);
  islands.children.filter(node => node.visible).forEach(node => {
    const bounds = new THREE.Box3().setFromObject(node);
    for (const x of [bounds.min.x, bounds.max.x]) for (const y of [bounds.min.y, bounds.max.y]) for (const z of [bounds.min.z, bounds.max.z]) {
      const point = new THREE.Vector3(x, y, z).project(camera);
      expect(Math.abs(point.x)).toBeLessThanOrEqual(.91);
      expect(point.y).toBeGreaterThanOrEqual(-.91); expect(point.y).toBeLessThanOrEqual(.76);
    }
  });
  const projected = anchors.mock.calls.at(-1)![0] as { id: string; x: number; w: number }[];
  const grouped = projected.filter(point => point.id.startsWith('d'));
  // Check usable CSS pixels, not a fixed percentage: 20% of a wide laptop stage is a different physical gap.
  expect((grouped[1]!.x - grouped[0]!.x) * width / 100).toBeGreaterThan(120);
  expect((grouped[2]!.x - grouped[1]!.x) * width / 100).toBeGreaterThan(120);
  grouped.forEach(point => expect(point.w * width / 100).toBeGreaterThan(60));
  runtime.dispose();
});

it('bounds manual exploration, keeps projected destinations current and resets exactly while paused',async()=>{
  const anchors=vi.fn(), scene=mountChart(host,'wun',posn,mocks.ready,mocks.fail,anchors);await load();
  mocks.options!.draw();const world=mocks.render.mock.calls.at(-1)![0] as THREE.Scene;
  const camera=mocks.render.mock.calls.at(-1)![1] as THREE.OrthographicCamera;
  const start=camera.position.clone(), points=anchors.mock.calls.at(-1)![0];
  expect(world.environment).toBeInstanceOf(THREE.Texture);
  scene.setPaused(true);scene.orbit(.25,.1);
  expect(camera.position.distanceTo(start)).toBeGreaterThan(2);
  expect(anchors.mock.calls.at(-1)![0]).not.toEqual(points);
  scene.orbit(100,100);const limit=camera.position.clone();scene.orbit(100,100);
  expect(camera.position.distanceTo(limit)).toBeLessThan(.001);
  scene.orbit(NaN,0);expect(camera.position.distanceTo(limit)).toBeLessThan(.001);
  scene.resetCamera();expect(camera.position.distanceTo(start)).toBeLessThan(.001);
  expect(anchors.mock.calls.at(-1)![0]).toEqual(points);scene.dispose();
});

it('mounts default cel with a paper composer and releases its targets and living world', async () => {
  vi.stubGlobal('location', { search: '' });
  vi.stubGlobal('sessionStorage', { getItem: () => null, setItem() {} });
  const render = vi.spyOn(EffectComposer.prototype, 'render').mockImplementation(function(this: EffectComposer) {
    const pass = this.passes[0] as unknown as { scene: THREE.Scene; camera: THREE.Camera };
    this.renderer.render(pass.scene, pass.camera);
  });
  const dispose = vi.spyOn(EffectComposer.prototype, 'dispose');
  try {
    const scene = mountChart(host, 'wun', initial, mocks.ready, mocks.fail); await load();
    expect(mocks.fail).not.toHaveBeenCalled(); mocks.options!.draw();
    expect(render).toHaveBeenCalled();
    const composer = render.mock.instances[0]! as EffectComposer;
    expect(composer.renderer).toMatchObject({ toneMapping: THREE.AgXToneMapping, toneMappingExposure: 1.3 });
    const world = (mocks.render.mock.calls.at(-1)![0] as THREE.Scene).getObjectByName('living-world')!;
    expect(world).toBeDefined();
    const target = vi.spyOn(composer.renderTarget1, 'dispose');
    scene.dispose(); scene.dispose();
    expect(dispose).toHaveBeenCalledOnce(); expect(target).toHaveBeenCalledOnce(); expect(world.parent).toBeNull();
  } finally { render.mockRestore(); dispose.mockRestore(); }
});
it('pans the course chart, rotates beyond the old limit and resets without losing destinations', async () => {
  vi.stubGlobal('location', { search: '' });
  vi.stubGlobal('sessionStorage', { getItem: () => null, setItem() {} });
  const anchors = vi.fn();
  const scene = mountChart(host, 'wun', {...initial, selected: ''}, mocks.ready, mocks.fail, anchors, undefined, {paper:false, freeNavigation:true});
  await load(); mocks.options!.draw();
  const camera = mocks.render.mock.calls.at(-1)![1] as THREE.OrthographicCamera;
  const start = camera.position.clone(), initialAnchors = anchors.mock.calls.at(-1)![0];
  scene.pan(.15,.1); mocks.options!.draw();
  expect(camera.position.distanceTo(start)).toBeGreaterThan(1);
  expect(anchors.mock.calls.at(-1)![0]).not.toEqual(initialAnchors);
  scene.resetCamera(); scene.orbit(Math.PI,0); mocks.options!.draw();
  expect(camera.position.z).toBeLessThan(0);
  scene.orbit(Math.PI,0); mocks.options!.draw();
  expect(camera.position.distanceTo(start)).toBeLessThan(.001);
  scene.orbit(0,100); mocks.options!.draw();
  expect(camera.position.y).toBeGreaterThan(0); expect(camera.position.z).toBeGreaterThan(0);
  scene.pan(Infinity, NaN); scene.resetCamera(); mocks.options!.draw();
  expect(camera.position.distanceTo(start)).toBeLessThan(.001);
  expect(anchors.mock.calls.at(-1)![0]).toEqual(initialAnchors);
  scene.dispose();
});
