import * as THREE from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import { mountMeadowEnvironment } from './meadowWorld.ts';
import { mountMeadow3D, ringSpot } from './meadow3d.ts';
import { createStage, type Stage } from './stage3d.ts';
import { loadCast, loadModel, type CastMember } from './cast3d.ts';
import { buildDusk } from './dusk.ts';

vi.mock('./stage3d.ts', () => ({ createStage: vi.fn() }));
vi.mock('./cast3d.ts', () => ({ loadCast: vi.fn(), loadModel: vi.fn() }));
vi.mock('./dusk.ts', async original => ({ ...await original<typeof import('./dusk.ts')>(), buildDusk: vi.fn() }));
afterEach(() => vi.restoreAllMocks());

function asset() {
  const scene = new THREE.Group(), root = new THREE.Group(); root.name = 'meadow-environment'; scene.add(root);
  const texture = new THREE.Texture(), material = new THREE.MeshStandardMaterial({ color: 0x67ac7b, map: texture });
  const ground = new THREE.Mesh(new THREE.BoxGeometry(18, .5, 14), material);
  ground.name = 'meadow-ground'; ground.position.set(0, -.25, -1); root.add(ground);
  const rich = new THREE.Group(); rich.name = 'meadow-rich'; root.add(rich);
  const tag = new THREE.Group(); tag.name = 'meadow-message-tag'; scene.add(tag);
  tag.add(new THREE.Mesh(new THREE.BoxGeometry(.3, .22, .045), material));
  return { scene, animations: [], ground, tag, rich, texture, material };
}
function stage(tier = 'medium') {
  const scene = new THREE.Scene(), root = new THREE.Group(); scene.add(root);
  const frames: (() => void)[] = [], tiers: ((tier: string) => void)[] = [];
  const animations: ((dt: number, now: number) => boolean)[] = [];
  const result = { scene, root, tier, renderer: {}, camera: new THREE.PerspectiveCamera(),
    toon: (color: number) => new THREE.MeshToonMaterial({ color }), shadow: vi.fn(), focus: vi.fn(), idle: vi.fn(),
    onFrame: (fn: () => void) => frames.push(fn), onTier: (fn: (tier: string) => void) => tiers.push(fn),
    animate: (fn: (dt: number, now: number) => boolean) => animations.push(fn),
    project: (point: THREE.Vector3) => ({ x: point.x * 20, y: point.z * 20 }),
    render: vi.fn(), probe: vi.fn(), dispose: vi.fn(),
  } as unknown as Stage;
  return { stage: result, frames, tiers, animations };
}
function cast(): CastMember { return { root: new THREE.Group(), play: vi.fn(() => 0), advance: vi.fn(), dispose: vi.fn() }; }
const tick = async () => { for (let i = 0; i < 16; i++) await Promise.resolve(); };

it('keeps the authored coordinates and cache resources, with private materials and separate hidden message tag', () => {
  const a = asset(), s = stage(), originalBackground = new THREE.Color('pink'); s.stage.scene.background = originalBackground;
  const world = mountMeadowEnvironment(s.stage, a);
  const ground = world.root.getObjectByName('meadow-ground') as THREE.Mesh;
  expect(ground.position.toArray()).toEqual([0, -.25, -1]);
  expect(ground.geometry).toBe(a.ground.geometry); expect(ground.material).not.toBe(a.material);
  expect((ground.material as THREE.MeshStandardMaterial).map).toBe(a.texture);
  expect(world.root.getObjectByName('meadow-message-tag')).toBeUndefined(); expect(world.tag.visible).toBe(false);
  expect(world.tag.parent).toBe(s.stage.scene); expect(a.scene.parent).toBeNull();
  const geometry = vi.spyOn(a.ground.geometry, 'dispose'), texture = vi.spyOn(a.texture, 'dispose'), sourceMaterial = vi.spyOn(a.material, 'dispose');
  const privateMaterial = vi.spyOn(ground.material as THREE.Material, 'dispose');
  world.lower(); expect(world.root.getObjectByName('meadow-rich')!.visible).toBe(false); expect(a.rich.visible).toBe(true);
  world.dispose(); world.dispose();
  expect(privateMaterial).toHaveBeenCalledOnce(); expect(geometry).not.toHaveBeenCalled(); expect(texture).not.toHaveBeenCalled(); expect(sourceMaterial).not.toHaveBeenCalled();
  expect(world.root.parent).toBeNull(); expect(world.tag.parent).toBeNull(); expect(s.stage.scene.background).toBe(originalBackground);
});

it('starts Low without secondary scenery and rejects incomplete, duplicated, misplaced or undersized authored files', () => {
  const s = stage('low'), made = mountMeadowEnvironment(s.stage, asset());
  expect(made.root.getObjectByName('meadow-rich')!.visible).toBe(false); made.dispose();
  for (const mutate of [
    (a: ReturnType<typeof asset>) => a.tag.removeFromParent(),
    (a: ReturnType<typeof asset>) => a.scene.add(a.tag.clone()),
    (a: ReturnType<typeof asset>) => { a.tag.position.y = .27; },
    (a: ReturnType<typeof asset>) => a.tag.clear(),
    (a: ReturnType<typeof asset>) => { a.ground.scale.x = .5; },
    (a: ReturnType<typeof asset>) => { a.ground.position.y = 0; },
    (a: ReturnType<typeof asset>) => a.scene.getObjectByName('meadow-environment')!.add(a.tag),
  ]) {
    const a = asset(); mutate(a);
    expect(() => mountMeadowEnvironment(s.stage, a)).toThrow(/meadow-environment/);
    expect(s.stage.scene.children).toHaveLength(1);
  }
});

it.each(['missing', 'invalid', 'actor'])('fails the whole configured scene on %s asset failure, without procedural replacement', async failure => {
  const s = stage(), a = asset(); vi.mocked(createStage).mockReturnValue(s.stage); vi.mocked(buildDusk).mockClear();
  vi.mocked(loadModel).mockImplementation(async url => {
    if (failure === 'missing' && url === 'environment' || failure === 'actor' && url === 'wun') throw new Error('unavailable');
    if (failure === 'invalid') a.tag.removeFromParent();
    return a as unknown as Awaited<ReturnType<typeof loadModel>>;
  });
  await expect(mountMeadow3D({} as HTMLCanvasElement, { wun: 'wun', slime: 'slime', environment: 'environment' }, vi.fn(), vi.fn())).rejects.toThrow();
  expect(buildDusk).not.toHaveBeenCalled(); expect(s.stage.dispose).toHaveBeenCalledOnce();
  expect(s.stage.scene.getObjectByName('meadow-environment')).toBeUndefined();
});

it('preserves actual slime lanes, projected labels and neutral message delivery in the authored environment', async () => {
  const a = asset(), s = stage(), actors: CastMember[] = [], layouts = vi.fn();
  vi.mocked(createStage).mockReturnValue(s.stage); vi.mocked(buildDusk).mockClear();
  vi.mocked(loadModel).mockResolvedValue(a as unknown as Awaited<ReturnType<typeof loadModel>>);
  vi.mocked(loadCast).mockImplementation(async () => { const made = cast(); actors.push(made); return made; });
  const api = await mountMeadow3D({} as HTMLCanvasElement, { wun: 'wun', slime: 'slime', environment: 'environment' }, layouts, vi.fn());
  const view = { count: 4, actor: 1, moods: ['idle', 'idle', 'idle', 'idle'] as const, phase: 'idle' as const };
  api.update(view); await tick(); s.frames.forEach(frame => frame());
  expect(buildDusk).not.toHaveBeenCalled(); expect(actors).toHaveLength(5);
  expect(actors[0]!.root.position.toArray()).toEqual([0, 0, -1.6]);
  for (let i = 0; i < 4; i++) { const at = ringSpot(i, 4, false); expect(actors[i + 1]!.root.position.toArray()).toEqual([at.x, 0, at.z]); }
  expect(layouts.mock.calls.at(-1)![0].slimes).toHaveLength(4);
  api.update({ ...view, phase: 'act', operation: 'copy', source: 0 });
  const tag = s.stage.scene.getObjectByName('meadow-message-tag')!;
  expect(tag.visible).toBe(true); expect(tag.position.x).toBe(actors[1]!.root.position.x);
  s.animations.at(-1)!(.34, performance.now());
  expect(tag.position.x).toBe(actors[2]!.root.position.x); expect(actors[2]!.play).toHaveBeenCalledWith('hop', { speed: 800 / 420 });
  api.update({ ...view, phase: 'react', moods: ['idle', 'look', 'idle', 'idle'] });
  api.update(view); expect(tag.visible).toBe(false);
  s.tiers.forEach(lower => lower('low')); expect(s.stage.scene.getObjectByName('meadow-rich')!.visible).toBe(false);
  api.dispose(); expect(actors.every(actor => vi.mocked(actor.dispose).mock.calls.length === 1)).toBe(true);
});

it.each([false, true])('never applies obsolete beats when a slime resolves late (unmounted=%s)', async unmounted => {
  const a = asset(), s = stage(), guide = cast(), late = cast(), lost = vi.fn(); let resolve!: (cast: CastMember) => void;
  vi.mocked(createStage).mockReturnValue(s.stage);
  vi.mocked(loadModel).mockResolvedValue(a as unknown as Awaited<ReturnType<typeof loadModel>>);
  vi.mocked(loadCast).mockResolvedValueOnce(guide).mockImplementationOnce(() => new Promise(done => { resolve = done; }));
  const api = await mountMeadow3D({} as HTMLCanvasElement, { wun: 'wun', slime: 'slime', environment: 'environment' }, vi.fn(), vi.fn(), lost);
  const view = { count: 1, actor: 0, moods: ['idle'] as const, phase: 'act' as const };
  api.update(view); api.update({ ...view, phase: 'idle' }); if (unmounted) api.dispose(); resolve(late); await tick();
  expect(late.play).not.toHaveBeenCalled(); expect(guide.play).not.toHaveBeenCalled();
  if (!unmounted) { expect(late.dispose).not.toHaveBeenCalled(); api.dispose(); }
  expect(late.dispose).toHaveBeenCalledOnce();
  expect(lost).not.toHaveBeenCalled(); expect(s.stage.dispose).toHaveBeenCalledOnce();
});

it('discards a superseded count build without replacing the latest cast or labels', async () => {
  const a = asset(), s = stage(), guide = cast(), stale = cast(), current = cast(), layouts = vi.fn();
  let resolve!: (cast: CastMember) => void;
  vi.mocked(createStage).mockReturnValue(s.stage);
  vi.mocked(loadModel).mockResolvedValue(a as unknown as Awaited<ReturnType<typeof loadModel>>);
  vi.mocked(loadCast).mockResolvedValueOnce(guide).mockImplementationOnce(() => new Promise(done => { resolve = done; })).mockResolvedValueOnce(current);
  const api = await mountMeadow3D({} as HTMLCanvasElement, { wun: 'wun', slime: 'slime', environment: 'environment' }, layouts, vi.fn());
  api.update({ count: 4, actor: 3, moods: ['idle', 'idle', 'idle', 'idle'], phase: 'idle' });
  api.update({ count: 1, actor: 0, moods: ['idle'], phase: 'idle' }); await tick();
  s.frames.forEach(frame => frame()); expect(layouts.mock.calls.at(-1)![0].slimes).toHaveLength(1);
  resolve(stale); await tick(); s.frames.forEach(frame => frame());
  expect(layouts.mock.calls.at(-1)![0].slimes).toHaveLength(1); expect(stale.dispose).toHaveBeenCalledOnce(); expect(current.dispose).not.toHaveBeenCalled();
  api.dispose(); expect(current.dispose).toHaveBeenCalledOnce();
});

it('acts each stepped line of the Python step player once per new key; the box sign hangs on the slime, never on the flying tag (the Owner 20 Oct P1, Relief 09:33)', async () => {
  const a = asset(), s = stage(), actors: CastMember[] = [];
  vi.mocked(createStage).mockReturnValue(s.stage);
  vi.mocked(loadModel).mockResolvedValue(a as unknown as Awaited<ReturnType<typeof loadModel>>);
  vi.mocked(loadCast).mockImplementation(async () => { const made = cast(); actors.push(made); return made; });
  const canvas = { dataset: {} as Record<string, string> } as unknown as HTMLCanvasElement;
  const api = await mountMeadow3D(canvas, { wun: 'wun', slime: 'slime', environment: 'environment' }, vi.fn(), vi.fn());
  const view = { count: 3, actor: 1, moods: ['idle', 'idle', 'idle'] as const, phase: 'idle' as const };
  api.update(view); await tick();
  const [wun, , second] = actors; const tag = s.stage.scene.getObjectByName('meadow-message-tag')!;
  api.update({ ...view, line: { key: '1:var:p@1', kind: 'var', actor: 1 } });
  expect(second!.play).toHaveBeenCalledWith('hop', expect.anything()); expect(tag.visible).toBe(false);
  expect(canvas.dataset.actorBeat).toBe('1:var:p@1');
  api.update({ ...view, cheer: 1, line: { key: '1:var:p@1', kind: 'var', actor: 1 } });
  expect(vi.mocked(second!.play).mock.calls.filter(call => call[0] === 'hop')).toHaveLength(1);
  api.update({ ...view, line: { key: '2:test:true', kind: 'test', actor: -1, ok: true } });
  expect(tag.visible).toBe(false); expect(wun!.play).toHaveBeenCalledWith('fits', { speed: 1 });
  api.update({ ...view, line: { key: '3:test:false', kind: 'test', actor: -1, ok: false } });
  expect(wun!.play).toHaveBeenCalledWith('look', { speed: 1 });
  api.update({ ...view, line: { key: '4:print', kind: 'print', actor: -1 } });
  expect(wun!.play).toHaveBeenCalledWith('speak', { speed: 2.5 });
  api.dispose();
});

it('writes Wun\'s whole screen box on the canvas for the gate, "x y w h" to 0.1 px, only when it changes (Relief 31 Oct 19:32)', async () => {
  const a = asset(), s = stage(), actors: CastMember[] = [];
  vi.mocked(createStage).mockReturnValue(s.stage);
  vi.mocked(loadModel).mockResolvedValue(a as unknown as Awaited<ReturnType<typeof loadModel>>);
  vi.mocked(loadCast).mockImplementation(async () => { const made = cast(); if (!actors.length) { const body = new THREE.Mesh(new THREE.BoxGeometry(1, 2, 1)); body.position.y = 1; made.root.add(body); } actors.push(made); return made; });
  // A flat screen: x from the world x, y from the height (2 m of Wun is 80.5 px), depth ignored.
  (s.stage as { project: Stage['project'] }).project = point => ({ x: 100 + point.x * 50.12, y: 300 - point.y * 40.25 });
  const writes: string[] = []; const dataset = {} as Record<string, string>;
  Object.defineProperty(dataset, 'wunBox', { get: () => writes.at(-1), set: (value: string) => { writes.push(value); } });
  const api = await mountMeadow3D({ dataset } as unknown as HTMLCanvasElement, { wun: 'wun', slime: 'slime', environment: 'environment' }, vi.fn(), vi.fn());
  // Before the slimes are in (no layout yet) the box is there already.
  s.frames.forEach(frame => frame());
  expect(dataset.wunBox).toBe('74.9 219.5 50.1 80.5');
  api.update({ count: 2, actor: 0, moods: ['idle', 'idle'], phase: 'idle' }); await tick();
  s.frames.forEach(frame => frame()); s.frames.forEach(frame => frame());
  expect(writes).toEqual(['74.9 219.5 50.1 80.5']);
  // Wun leaps: the box follows, written once more.
  actors[0]!.root.position.y = 0.5; s.frames.forEach(frame => frame()); s.frames.forEach(frame => frame());
  expect(writes).toEqual(['74.9 219.5 50.1 80.5', '74.9 199.4 50.1 80.5']);
  api.dispose();
});

it('a slime popped on every quick line returns to its rest size: overlapping pops never grow it (Relief 18:14 P1, the brown screen)', async () => {
  const a = asset(), s = stage(), actors: CastMember[] = [];
  vi.mocked(createStage).mockReturnValue(s.stage);
  vi.mocked(loadModel).mockResolvedValue(a as unknown as Awaited<ReturnType<typeof loadModel>>);
  vi.mocked(loadCast).mockImplementation(async () => { const made = cast(); actors.push(made); return made; });
  let clock = 0; const now = vi.spyOn(performance, 'now').mockImplementation(() => clock);
  const run = (at: number) => { for (let i = s.animations.length - 1; i >= 0; i--) if (!s.animations[i]!(16, at)) s.animations.splice(i, 1); };
  const api = await mountMeadow3D({ dataset: {} } as unknown as HTMLCanvasElement, { wun: 'wun', slime: 'slime', environment: 'environment' }, vi.fn(), vi.fn());
  const view = { count: 3, actor: 0, moods: ['idle', 'idle', 'idle'] as const, phase: 'idle' as const };
  api.update(view); await tick();
  const slot0 = actors[1]!.root; const rest = slot0.scale.x;
  // A recursion lesson: slot 0 (n) acts every line, faster than one 380 ms pop.
  for (let line = 0; line < 12; line++) { api.update({ ...view, line: { key: `${line}:var:n`, kind: 'var', actor: 0 } }); clock += 120; run(clock); }
  clock += 5000; run(clock);
  expect(slot0.scale.x).toBeCloseTo(rest, 6); expect(slot0.scale.y).toBeCloseTo(rest, 6);
  now.mockRestore(); api.dispose();
});
