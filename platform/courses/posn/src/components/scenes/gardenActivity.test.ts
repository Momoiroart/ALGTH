import * as THREE from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import { createGardenActivity, GARDEN_ACTIVITY_PARTS } from './gardenActivity.ts';
import { plotSpot, openRows, gardenWindowStart, windowPlots, windowBeds, windowSpot } from './gardenLayout.ts';
import { mountGarden3D } from './garden3d.ts';
import { createStage, type Stage } from './stage3d.ts';
import { loadModel } from './cast3d.ts';
import { buildGardenWorld } from './gardenWorld.ts';
import { boxed } from '../../box.ts';
import { traceLessons } from '../../lessons.ts';
import { deriveRounds, lessonLines, parseWorksheet, paperRows } from '../../trace-core.ts';
import { cRecipe, cFamily } from '../../stage/c.ts';
import { sceneModel } from '../../stage/scene.ts';
import { sceneFor } from './index.ts';
import { GardenScene, gardenPlotNavigation } from './GardenScene.tsx';

vi.mock('./stage3d.ts', () => ({ createStage: vi.fn() }));
vi.mock('./cast3d.ts', () => ({ loadModel: vi.fn() }));
vi.mock('./gardenWorld.ts', () => ({ buildGardenWorld: vi.fn(), softTexture: () => new THREE.Texture() }));
afterEach(() => vi.restoreAllMocks());
function library() {
  const root = new THREE.Group(), geometry = new THREE.BoxGeometry(.1, .2, .1);
  const texture = new THREE.Texture(), material = new THREE.MeshStandardMaterial({ color: 0x7ad08f, map: texture });
  for (const part of GARDEN_ACTIVITY_PARTS) {
    const group = new THREE.Group(); group.name = `activity-${part}`;
    const mesh = new THREE.Mesh(geometry, material); mesh.position.y = .1; group.add(mesh); root.add(group);
  }
  return { root, geometry, material, texture };
}
const instance = (root: THREE.Object3D, name: string) => root.getObjectByName(`activity-${name}`) as THREE.InstancedMesh;

it('draws no preauthored future plots and batches all sixteen requested slots without moving contacts', () => {
  const source = library(), kit = createGardenActivity(source.root);
  kit.flush(); expect(kit.root.children).toHaveLength(0);
  for (let i = 0; i < 16; i++) { const spot = plotSpot(i); kit.place('plot', spot.x, 0, spot.z); }
  kit.flush(); const mesh = instance(kit.root, 'plot');
  expect(kit.root.children).toHaveLength(1); expect(mesh.count).toBe(16);
  for (let i = 0; i < 16; i++) {
    const matrix = new THREE.Matrix4(); mesh.getMatrixAt(i, matrix);
    const at = new THREE.Vector3().setFromMatrixPosition(matrix), spot = plotSpot(i);
    expect(at.x).toBeCloseTo(spot.x); expect(at.y).toBeCloseTo(.1); expect(at.z).toBeCloseTo(spot.z);
  }
  kit.reset(); kit.place('plot', 0, 0, 0); kit.flush();
  expect(instance(kit.root, 'plot').count).toBe(1); expect(kit.root.children).toHaveLength(1);
  kit.dispose();
});

it('grows from the soil contact and cancels stale animation setters after a field rebuild', () => {
  const kit = createGardenActivity(library().root);
  const grow = kit.place('sprout', 2, .12, -3); grow(.01); kit.flush();
  const mesh = instance(kit.root, 'sprout'), matrix = new THREE.Matrix4();
  mesh.getMatrixAt(0, matrix); expect(matrix.elements[13]).toBeCloseTo(.121);
  grow(1); mesh.getMatrixAt(0, matrix); expect(matrix.elements[13]).toBeCloseTo(.22);
  const release = vi.spyOn(mesh, 'dispose'); kit.reset(); expect(release).toHaveBeenCalledOnce();
  expect(grow(.5)).toBe(false); kit.dispose();
});

it('keeps cached geometry/textures/colors and gives each mount private material and instance ownership', () => {
  const source = library(), a = createGardenActivity(source.root), b = createGardenActivity(source.root);
  for (const kit of [a, b]) { kit.place('seed', 0, 0, 0); kit.flush(); }
  const mesh = instance(a.root, 'seed'), material = mesh.material as THREE.MeshStandardMaterial;
  expect(mesh.geometry).toBe(source.geometry); expect(material.map).toBe(source.texture);
  expect(material.color.getHex()).toBe(source.material.color.getHex());
  expect(material).not.toBe(source.material); expect(material).not.toBe(instance(b.root, 'seed').material);
  const privateDispose = vi.spyOn(material, 'dispose'), geometryDispose = vi.spyOn(source.geometry, 'dispose'), textureDispose = vi.spyOn(source.texture, 'dispose'), originalDispose = vi.spyOn(source.material, 'dispose');
  a.dispose(); a.dispose(); expect(privateDispose).toHaveBeenCalledOnce();
  expect(geometryDispose).not.toHaveBeenCalled(); expect(textureDispose).not.toHaveBeenCalled(); expect(originalDispose).not.toHaveBeenCalled();
  expect(source.root.parent).toBeNull(); expect(source.root.children).toHaveLength(GARDEN_ACTIVITY_PARTS.length); b.dispose();
});

it('rejects incomplete or incompatible libraries rather than creating replacement props', () => {
  const missing = library(); missing.root.remove(missing.root.getObjectByName('activity-seed')!);
  expect(() => createGardenActivity(missing.root)).toThrow('garden-activity-node:activity-seed');
  const duplicate = library(); duplicate.root.add(duplicate.root.children[0]!.clone());
  expect(() => createGardenActivity(duplicate.root)).toThrow('garden-activity-node:activity-plot');
  const skinned = library(); const node = skinned.root.children[0]!; node.clear(); node.add(new THREE.SkinnedMesh(skinned.geometry, skinned.material));
  expect(() => createGardenActivity(skinned.root)).toThrow('garden-activity-static-primitive');
  const moved = library(); moved.root.children[0]!.position.y = 2;
  expect(() => createGardenActivity(moved.root)).toThrow('garden-activity-contact-transform:activity-plot');
});

it('rejects a configured library load failure and releases the stage for the existing flat fallback', async () => {
  const stage = { renderer: {}, dispose: vi.fn() } as unknown as Stage;
  vi.mocked(createStage).mockReturnValue(stage); vi.mocked(loadModel).mockRejectedValueOnce(new Error('missing activity'));
  await expect(mountGarden3D({} as HTMLCanvasElement, { tumtum: 'bear', mok: 'mist', activity: 'garden-activity.glb' }, vi.fn(), vi.fn())).rejects.toThrow('missing activity');
  expect(loadModel).toHaveBeenCalledWith('garden-activity.glb', stage.renderer); expect(stage.dispose).toHaveBeenCalledOnce();
});

it('shares authored lantern geometry while keeping independently animated focus/finale transforms', () => {
  const source = library(), kit = createGardenActivity(source.root);
  const focus = kit.object('lantern'), finale = kit.object('lantern');
  focus.position.set(1, 1.05, -2); finale.position.y = 2.2;
  expect(focus.position.y).toBe(1.05);
  expect((focus.children[0] as THREE.Mesh).geometry).toBe(source.geometry);
  expect((finale.children[0] as THREE.Mesh).material).toBe((focus.children[0] as THREE.Mesh).material);
  kit.reset(); expect(focus.children).toHaveLength(1); // Field rebuild cannot remove a floating lantern.
  kit.dispose(); expect(() => kit.object('lantern')).toThrow('disposed');
});

it.each(['environment', 'activity'] as const)('fails the complete authored scene on missing Mok with %s configured', async option => {
  const root = new THREE.Group(), stage = { root, scene: new THREE.Scene(), renderer: {}, toon: (color: number) => new THREE.MeshToonMaterial({ color }), dispose: vi.fn() } as unknown as Stage;
  const scenery = { dispose: vi.fn() } as unknown as ReturnType<typeof buildGardenWorld>;
  vi.mocked(createStage).mockReturnValue(stage); vi.mocked(buildGardenWorld).mockReturnValue(scenery);
  const asset = { scene: library().root, animations: [] } as unknown as Awaited<ReturnType<typeof loadModel>>;
  vi.mocked(loadModel).mockImplementation(async url => { if (url === 'mist') throw new Error('Mok unavailable'); return asset; });
  await expect(mountGarden3D({} as HTMLCanvasElement, { tumtum: 'bear', mok: 'mist', [option]: 'authored.glb' }, vi.fn(), vi.fn())).rejects.toThrow('Mok unavailable');
  expect(scenery.dispose).toHaveBeenCalledOnce(); expect(stage.dispose).toHaveBeenCalledOnce();
  expect(root.getObjectByName('garden-activity')).toBeUndefined();
});

it('retains every open row beyond the nominal sixteen-slot art inspection and the shipped curriculum maximum', async () => {
  const counts = await Promise.all(traceLessons.filter(lesson => lesson.module === 'posn-nested-loops').map(async raw => {
    const { lesson, trace } = boxed(raw, await raw.trace());
    const code = lessonLines(lesson), rounds = deriveRounds(trace, lesson.table, code);
    const sheet = parseWorksheet(JSON.stringify({ v: 1, rows: Array.from({ length: 120 }, () => lesson.table.columns.map(() => '1')) }), lesson.table);
    const rows = paperRows(rounds, lesson.table, sheet.rows);
    const world = sceneModel({ recipe: cRecipe(lesson, code), family: cFamily, rows, row: rows.length - 1, col: lesson.table.columns.length - 1, example: lesson.table.example, chars: new Set(), charTargets: lesson.table.columns.map(() => false) });
    const visible = openRows(world);
    const union = new Set<number>();
    for (const row of visible) {
      const start = gardenWindowStart(row, world.given), plots = windowPlots(world, start);
      expect(plots.length).toBeLessThanOrEqual(16); expect(plots.some(plot => plot.row === row)).toBe(true);
      for (const plot of plots) { union.add(plot.row); expect(plot.spot.z).toBeGreaterThanOrEqual(-25.5); expect(plot.spot.z).toBeLessThanOrEqual(0); }
      for (const bed of windowBeds(world, start)) expect(bed.key).toBe(world.beds[bed.index]!.key);
    }
    expect([...union].sort((a, b) => a - b)).toEqual(visible);
    return { id: raw.id, rows: visible.length, maxRows: lesson.table.maxRows, example: lesson.table.example, traceRows: rounds.rows.length, shape: world.shape };
  }));
  const max = Math.max(...counts.map(each => each.rows));
  expect(counts.find(each => each.id === 'posn-2567m-q8')).toMatchObject({ rows: 90, maxRows: 90, example: 1, shape: 'track' });
  const q8 = traceLessons.find(lesson => lesson.id === 'posn-2567m-q8')!;
  expect(sceneFor(q8.module, cRecipe(q8, lessonLines(q8))).Scene).toBe(GardenScene);
  expect(counts.find(each => each.id === 'posn-2564-q1')!.rows).toBeLessThanOrEqual(12);
  const kit = createGardenActivity(library().root);
  for (const count of [Math.max(32, max), max + 3]) {
    kit.reset();
    for (let i = 0; i < count; i++) { const spot = plotSpot(i); kit.place('plot', spot.x, 0, spot.z); }
    kit.flush(); expect(instance(kit.root, 'plot').count).toBe(count);
    expect(kit.root.children).toHaveLength(1);
  }
  kit.dispose();
});

it('keeps global X/heading and logical identities when focusing or replaying forward and backward across pages', () => {
  const given = 2;
  const world = { given, rounds: [], planted: [given, given + 15, given + 16, given + 31, given + 32, given + 99, given + 103], next: false, nextRow: given };
  for (const k of [15, 16, 31, 32, 99, 103, 32, 16, 15, 0]) {
    const row = given + k, start = gardenWindowStart(row, given), actual = windowSpot(k, start), original = plotSpot(k);
    expect(actual.x).toBe(original.x); expect(actual.heading).toBe(original.heading);
    expect(actual.z).toBeGreaterThanOrEqual(-25.5); expect(actual.z).toBeLessThanOrEqual(0);
    expect(windowPlots(world, start).map(plot => plot.row)).toContain(row);
    expect(windowPlots(world, start).every(plot => world.planted.includes(plot.row))).toBe(true);
  }
  const beforeWriting = { given, rounds: [], planted: [], next: true, nextRow: given };
  expect(windowPlots(beforeWriting, 0).map(plot => plot.row)).toEqual([given]);
  expect(windowPlots(beforeWriting, 16)).toEqual([]);
});

it('batches independently rising lanterns and frees their instance buffers on reset/dispose', () => {
  const kit = createGardenActivity(library().root), batch = kit.batch('lantern', 100);
  expect(batch.root.children).toHaveLength(1);
  const mesh = batch.root.children[0] as THREE.InstancedMesh, matrix = new THREE.Matrix4();
  batch.set(0, 1, .6, 2); batch.set(99, -1, 2.2, -4);
  mesh.getMatrixAt(0, matrix); expect(matrix.elements[13]).toBeCloseTo(.7);
  mesh.getMatrixAt(99, matrix); expect(matrix.elements[13]).toBeCloseTo(2.3);
  mesh.getMatrixAt(50, matrix); expect(matrix.elements[0]).toBe(0); // Not yet risen.
  const release = vi.spyOn(mesh, 'dispose'); kit.reset(); expect(release).not.toHaveBeenCalled();
  batch.dispose(); batch.dispose(); expect(release).toHaveBeenCalledOnce(); kit.dispose();
});

it('atomically rebases the actual mounted field, actor, camera and projected labels after focus dwell and replay jumps', async () => {
  vi.useFakeTimers();
  const raw = traceLessons.find(lesson => lesson.id === 'posn-2567m-q8')!;
  const { lesson, trace } = boxed(raw, await raw.trace()), code = lessonLines(lesson);
  const rounds = deriveRounds(trace, lesson.table, code);
  const sheet = parseWorksheet(JSON.stringify({ v: 1, rows: Array.from({ length: 120 }, () => lesson.table.columns.map(() => '1')) }), lesson.table);
  const rows = paperRows(rounds, lesson.table, sheet.rows);
  const world = sceneModel({ recipe: cRecipe(lesson, code), family: cFamily, rows, row: 1, col: 0, example: lesson.table.example, chars: new Set(), charTargets: lesson.table.columns.map(() => false) });
  const root = new THREE.Group(), scene = new THREE.Scene(); scene.add(root);
  const frames: (() => void)[] = [], layouts = vi.fn();
  const focus = vi.fn(), shadows: THREE.Object3D[] = [];
  const stage = { root, scene, renderer: {}, tier: 'low', toon: (color: number) => new THREE.MeshToonMaterial({ color }), dispose: vi.fn(),
    animate: vi.fn(), idle: vi.fn(), mood: vi.fn(), onFrame: (callback: () => void) => frames.push(callback), onTier: vi.fn(), render: vi.fn(), probe: vi.fn(), focus,
    shadow: (actor: THREE.Object3D) => shadows.push(actor), project: (point: THREE.Vector3) => ({ x: 150 + point.x * 20, y: 400 + point.z * 5 }),
  } as unknown as Stage;
  const scenery = { dispose: vi.fn(), idle: vi.fn(), lower: vi.fn(), celebrate: vi.fn() } as unknown as ReturnType<typeof buildGardenWorld>;
  vi.mocked(createStage).mockReturnValue(stage); vi.mocked(buildGardenWorld).mockReturnValue(scenery);
  const actor = new THREE.Group(); actor.add(new THREE.Mesh(new THREE.BoxGeometry(.3, .6, .3), new THREE.MeshStandardMaterial()));
  vi.mocked(loadModel).mockImplementation(async url => ({ scene: url === 'kit' ? library().root : actor, animations: [] }) as unknown as Awaited<ReturnType<typeof loadModel>>);
  const canvas = { dataset: {}, clientWidth: 800, clientHeight: 600 } as unknown as HTMLCanvasElement;
  const api = await mountGarden3D(canvas, { tumtum: 'bear', mok: 'mist', activity: 'kit' }, layouts, vi.fn());
  const idle = { phase: 'idle', act: null, verdict: null } as const;
  const check = (start: number) => {
    expect(canvas.dataset.gardenWindow).toBe(String(start));
    const field = instance(root, 'plot'); expect(field.count).toBeLessThanOrEqual(16);
    for (let i = 0; i < field.count; i++) { const matrix = new THREE.Matrix4(); field.getMatrixAt(i, matrix); expect(matrix.elements[14]).toBeGreaterThanOrEqual(-25.5); expect(matrix.elements[14]).toBeLessThanOrEqual(0); }
    expect(shadows[0]!.position.z).toBeGreaterThanOrEqual(-25.8); expect(shadows[0]!.position.z).toBeLessThanOrEqual(0);
    const camera = focus.mock.calls.at(-1)![0] as THREE.Vector3;
    expect(camera.z).toBeGreaterThanOrEqual(-26.9); expect(camera.z).toBeLessThanOrEqual(0);
    frames.forEach(callback => callback());
    const ids = Object.keys(layouts.mock.calls.at(-1)![0].plots).map(Number);
    expect(ids.length).toBeGreaterThan(0);
    expect(ids.every(row => row >= world.given + start && row < world.given + start + 16)).toBe(true);
    // The React overlay must retain these older projected rows even though the flat fallback shows only recent beds.
    // Replay may show a window that excludes table focus: keep one keyboard stop without marking another row current.
    const plots = layouts.mock.calls.at(-1)![0].plots;
    expect(gardenPlotNavigation(plots, ids[0]!)).toEqual({ rows: ids, current: ids[0], tabStop: ids[0] });
    expect(gardenPlotNavigation(plots, -1)).toEqual({ rows: ids, current: -1, tabStop: ids.at(-1) });
  };
  try {
    api.update(world, idle); check(0);
    for (const row of [17, 33, 89, 17, 1]) {
      const before = canvas.dataset.gardenWindow;
      api.update({ ...world, row }, idle); expect(canvas.dataset.gardenWindow).toBe(before);
      vi.advanceTimersByTime(250); check(gardenWindowStart(row, world.given));
    }
    api.replay(89); check(80);
    api.replay(17); check(16);
    api.replay(null); vi.advanceTimersByTime(250); check(0);
    for (const row of [2, 9, 3, 10, 4, 11]) api.replay(row);
    const puffs = root.children.filter(node => node.name === 'garden-puff') as THREE.InstancedMesh[];
    expect(puffs).toHaveLength(2); expect(puffs.every(puff => puff.count === 6)).toBe(true);
    const released = puffs.map(puff => vi.spyOn(puff, 'dispose'));
    api.replay(null);
    api.update({ ...world, row: 1 }, { phase: 'act', act: 'work', verdict: null, box: '89-0' }); check(80);
    api.dispose(); released.forEach(dispose => expect(dispose).toHaveBeenCalledOnce());
  } finally { vi.useRealTimers(); }
});
