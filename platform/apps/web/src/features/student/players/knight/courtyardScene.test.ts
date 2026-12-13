// CPU scene gate. Use real GLB/glTF bytes and Stage Kit transforms, no GPU or image decoding.
import { resolveObjectURL } from 'node:buffer';
import { readFileSync } from 'node:fs';
import { Box3, type Camera, type InstancedMesh, type MeshStandardMaterial, Plane, type PointLight, Ray, type Scene, Vector3 } from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import { BLOCK_HEIGHT, BLOCK_SIZE } from '../../stage-kit/courtyardMotion';
import { startStage } from '../../stage-kit/stageScene';
import { approved, COURT_RICHNESS_SLOTS, crateAsset, DATE_HEIGHT, fieldAssets, fieldFiles, M1_CORE_SLOTS } from '../../stage-kit/world3d/fieldAssets';
import { COURT_LAYOUT } from '../../stage-kit/world3d/courtyardScenery';
import { readBoard, startState, tap } from './rules';
import { planTasks } from './tasks-plan';
import { courtyardPicture, COURTYARD_THEME } from './courtyardStage';

let scene: Scene;
let activeCamera: Camera;
let tick: (dt: number) => boolean;
vi.mock('three', async original => ({
  ...await original<typeof import('three')>(),
  WebGLRenderer: class {
    shadowMap = {};
    setClearColor() {}
    dispose() {}
    render(value: Scene, camera: Camera) { scene = value; activeCamera = camera; }
  },
}));
vi.mock('@algorithmics/stage3d', () => ({
  antialiasFor: () => false, StageQuality: class {},
  createRenderLoop: ({ draw }: { draw: () => void }) => ({
    wake: draw, idle: draw, animate: (step: typeof tick) => { tick = step; }, dispose() {},
  }),
}));

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it.each(['full', 'still'] as const)('ck4-t6 %s loads the shipped kit and moves the same block into and out of the pit', async mode => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({
    createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, beginPath() {}, arc() {}, fill() {},
  }) }) });
  vi.stubGlobal('self', globalThis);
  vi.stubGlobal('createImageBitmap', async () => ({ width: 1, height: 1, close() {} }));
  vi.stubGlobal('ProgressEvent', class {});
  vi.stubGlobal('fetch', async (input: string | Request) => {
    const url = new URL(typeof input === 'string' ? input : input.url, 'http://localhost/');
    if (url.protocol === 'blob:') {
      const blob = resolveObjectURL(url.href)!;
      return new Response(await blob.arrayBuffer());
    }
    const file = url.pathname.split('/ck8-kit/')[1];
    const bytes = readFileSync(new URL('../../../../../public/ck8-kit/' + file, import.meta.url));
    const response = new Response(Uint8Array.from(bytes));
    return Object.defineProperty(response, 'url', { value: url.href });
  });
  const board = readBoard(planTasks[5]);
  let state = startState(board), now = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  const canvas = { clientWidth: 359, clientHeight: 210, dataset: {} } as HTMLCanvasElement;
  let picture = courtyardPicture(board, state, 'right', 0);
  const controller = new AbortController();
  try {
    const stage = await startStage({ canvas, theme: COURTYARD_THEME, cols: board.width, rows: board.height,
      mode, signal: controller.signal, picture: () => picture, ready() {}, lost() {} });
    expect(stage).toBeDefined();
    const block = scene.getObjectByName('bridge-3,0')!;
    expect(scene.getObjectByName('Round pit')).toBeDefined();
    expect(scene.getObjectByName('Broken span')).toBeUndefined();
    const bounds = () => { scene.updateMatrixWorld(true); return new Box3().setFromObject(block, true); };
    expect(bounds().min.y).toBeCloseTo(0, 4);
    const initial = bounds().min.x;
    state = tap(board, state, 'right').state;
    picture = courtyardPicture(board, state, 'right', 1);
    stage!.wake();
    if (mode === 'full') for (let i = 0; i < 8; i++) tick(.05);
    state = tap(board, state, 'push').state;
    picture = courtyardPicture(board, state, 'right', 1, { x: 3, start: 0 });
    stage!.wake();
    if (mode === 'full') {
      now = 140; tick(.05);
      expect(canvas.dataset.kitPose).toBe('push');
      expect(bounds().min.x).toBeCloseTo(initial, 4);
      now = 240; tick(.05);
      expect(bounds().min.x - initial).toBeGreaterThan(.5);
      expect(bounds().min.y).toBeCloseTo(0, 4);
      now = 420; tick(.05);
    }
    expect(bounds().max.y).toBeCloseTo(0, 4);
    expect(bounds().min.x - initial).toBeCloseTo(1, 4);
    expect(canvas.dataset.bridges).toBe('1');
    expect(canvas.dataset.braziers).toBe('1');
    stage!.setCameraView('birdseye');
    expect(bounds().max.y).toBeCloseTo(0, 4);
    picture = courtyardPicture(board, startState(board), 'right', 2);
    stage!.wake();
    if (mode === 'full') tick(.05);
    expect(bounds().min.x).toBeCloseTo(initial, 4);
    expect(bounds().min.y).toBeCloseTo(0, 4);
    expect(canvas.dataset.bridges).toBe('0');
    expect(canvas.dataset.braziers).toBe('0');
  } finally { controller.abort(); }
});

function stubBrowserGlobals() {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({
    createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, beginPath() {}, arc() {}, fill() {},
  }) }) });
  vi.stubGlobal('self', globalThis);
  vi.stubGlobal('createImageBitmap', async () => ({ width: 1, height: 1, close() {} }));
  vi.stubGlobal('ProgressEvent', class {});
  vi.stubGlobal('fetch', async (input: string | Request) => {
    const url = new URL(typeof input === 'string' ? input : input.url, 'http://localhost/');
    if (url.protocol === 'blob:') {
      const blob = resolveObjectURL(url.href)!;
      return new Response(await blob.arrayBuffer());
    }
    const file = url.pathname.split('/ck8-kit/')[1];
    const bytes = readFileSync(new URL('../../../../../public/ck8-kit/' + file, import.meta.url));
    const response = new Response(Uint8Array.from(bytes));
    return Object.defineProperty(response, 'url', { value: url.href });
  });
}

it('builds L4-v2 courtyard layout, keeps Z ±0.90 walk lane clear, and grounds every prop', async () => {
  stubBrowserGlobals();
  const board = readBoard(planTasks[11]);
  const state = startState(board);
  const canvas = { clientWidth: 1440, clientHeight: 844, dataset: {} } as HTMLCanvasElement;
  const picture = courtyardPicture(board, state, 'right', 0);
  const controller = new AbortController();
  try {
    await startStage({
      canvas, theme: COURTYARD_THEME, cols: board.width, rows: board.height,
      mode: 'full', signal: controller.signal, picture: () => picture, ready() {}, lost() {},
    });
    scene.updateMatrixWorld(true);
    for (const name of [
      'Courtyard paving', 'Courtyard moss', 'Courtyard border', 'court-fg-curb',
      'court-wall-0', 'court-wall-1', 'court-wall-2', 'court-wall-3', 'court-wall-4', 'court-wall-5', 'court-wall-6', 'court-wall-7',
      'court-parapet-left', 'court-parapet-right',
      'court-tower-0', 'court-tower-1', 'court-banner-0', 'court-banner-1',
      'court-arch-0', 'court-arch-1', 'court-arch-2',
      'court-keep', 'court-supply-cart', 'court-barrel-0', 'court-barrel-1', 'court-barrel-2',
      'court-dummy', 'court-shield-rack', 'court-brazier-0', 'court-brazier-1',
      'court-planter-0', 'court-planter-1', 'court-planter-2', 'court-planter-3',
      'court-planter-4', 'court-planter-5', 'court-planter-6',
      'court-planter-fg-0', 'court-planter-fg-1', 'court-planter-fg-2', 'court-planter-fg-3',
    ]) {
      expect(scene.getObjectByName(name), name).toBeDefined();
    }
    for (const removed of [
      'court-fg-trim', 'court-barrel-3', 'court-barrel-fg-0', 'court-planter-7',
      // Cut by Owner 13 Dec: compass emblem and cream/emerald diamond rails did not blend.
      'Courtyard compass', 'court-border-north', 'court-border-south',
    ]) {
      expect(scene.getObjectByName(removed), `${removed} removed`).toBeUndefined();
    }
    const border = scene.getObjectByName('Courtyard border')!;
    expect(border.children.map(c => c.name)).toEqual(['court-fg-curb']);
    const threshold = border.children[0].children.find(node => (node as InstancedMesh).isInstancedMesh);
    expect((threshold as InstancedMesh)?.count, 'south terrace inlays preserved').toBe(9);
    const paving = scene.getObjectByName('Courtyard paving')!;
    const foreMesh = paving.children[0] as InstancedMesh;
    const paverMat = foreMesh.material as MeshStandardMaterial;
    expect(paverMat.map, 'stone albedo').toBeDefined();
    expect(paverMat.bumpMap, 'stone bumpMap').toBeDefined();
    expect(paverMat.roughnessMap, 'stone roughnessMap').toBeDefined();
    for (let i = 0; i < 3; i++) {
      const b = scene.getObjectByName(`court-barrel-${i}`)!;
      expect(b.position.x).toBeLessThan(-2);
      expect(b.position.z).toBeLessThan(-2);
    }

    COURT_LAYOUT.archesXZ.forEach(([ax, az], idx) => {
      const arch = scene.getObjectByName(`court-arch-${idx}`)!;
      expect(arch.position.x).toBeCloseTo(ax, 4);
      expect(arch.position.z).toBeCloseTo(az, 4);
    });

    const reserveClear = [
      'court-fg-curb',
      'court-wall-0', 'court-wall-1', 'court-wall-2', 'court-wall-3', 'court-wall-4', 'court-wall-5', 'court-wall-6', 'court-wall-7',
      'court-tower-0', 'court-tower-1', 'court-banner-0', 'court-banner-1',
      'court-arch-0', 'court-arch-1', 'court-arch-2',
      'court-keep', 'court-supply-cart', 'court-barrel-0', 'court-barrel-1', 'court-barrel-2',
      'court-dummy', 'court-shield-rack', 'court-brazier-0', 'court-brazier-1',
      'court-planter-0', 'court-planter-1', 'court-planter-2', 'court-planter-3',
      'court-planter-4', 'court-planter-5', 'court-planter-6',
      'court-planter-fg-0', 'court-planter-fg-1', 'court-planter-fg-2', 'court-planter-fg-3',
    ];
    for (const name of reserveClear) {
      const box = new Box3().setFromObject(scene.getObjectByName(name)!, true);
      expect(box.max.z <= COURT_LAYOUT.reserveZ[0] || box.min.z >= COURT_LAYOUT.reserveZ[1], `${name} overlaps Z ±0.90`).toBe(true);
    }
    const leftWing = new Box3().setFromObject(scene.getObjectByName('court-parapet-left')!, true);
    const rightWing = new Box3().setFromObject(scene.getObjectByName('court-parapet-right')!, true);
    expect(leftWing.min.z).toBeLessThanOrEqual(-7.2);
    expect(leftWing.max.z).toBeGreaterThanOrEqual(4.0);
    expect(rightWing.min.z).toBeLessThanOrEqual(-7.2);
    expect(rightWing.max.z).toBeGreaterThanOrEqual(4.0);
    // Wing walls sit >5.5m outside the widest 11-tile walk lane (X in [-5.5, +5.5]).
    expect(leftWing.max.x).toBeLessThanOrEqual(-11.0);
    expect(rightWing.min.x).toBeGreaterThanOrEqual(11.0);
    const curbBox = new Box3().setFromObject(scene.getObjectByName('court-fg-curb')!, true);
    expect(curbBox.min.x).toBeLessThanOrEqual(-12.0);
    expect(curbBox.max.x).toBeGreaterThanOrEqual(12.0);
    const rearMesh = paving.children[1] as InstancedMesh;
    expect(foreMesh.count).toBe(27 * 14);
    expect(rearMesh.count).toBe(5 * 25);

    for (const name of [
      'court-parapet-left', 'court-parapet-right', 'court-arch-0', 'court-arch-1', 'court-arch-2',
      'court-supply-cart', 'court-barrel-0', 'court-barrel-1', 'court-barrel-2',
      'court-dummy', 'court-shield-rack', 'court-brazier-0', 'court-brazier-1',
      'court-planter-0', 'court-planter-1', 'court-planter-2', 'court-planter-3',
      'court-planter-4', 'court-planter-5', 'court-planter-6',
      'court-planter-fg-0', 'court-planter-fg-1', 'court-planter-fg-2', 'court-planter-fg-3',
    ]) {
      const box = new Box3().setFromObject(scene.getObjectByName(name)!, true);
      expect(box.min.y, `${name} min.y`).toBeCloseTo(-0.21, 2);
    }
    for (const name of [
      'court-wall-0', 'court-wall-1', 'court-wall-2', 'court-wall-3', 'court-wall-4', 'court-wall-5', 'court-wall-6', 'court-wall-7',
      'court-tower-0', 'court-tower-1',
    ]) {
      const box = new Box3().setFromObject(scene.getObjectByName(name)!, true);
      expect(box.min.y, `${name} min.y`).toBeCloseTo(-0.25, 2);
    }
    const keepBox = new Box3().setFromObject(scene.getObjectByName('court-keep')!, true);
    expect(keepBox.min.y).toBeCloseTo(COURT_LAYOUT.keepGroundY, 2);
  } finally { controller.abort(); }
});

it('seals L4 courtyard walls and paving across wide 1920x900 and 2560x1080 (21:9) screens on S9', async () => {
  stubBrowserGlobals();
  const board = readBoard(planTasks[8]); // S9: 11 cols (longest L4 stage, matches Owner screenshot)
  const picture = courtyardPicture(board, startState(board), 'right', 0);
  const groundPlane = new Plane(new Vector3(0, 1, 0), 0.21);
  for (const [w, h] of [[1920, 844], [2560, 1024], [1440, 844], [390, 788]] as const) {
    for (const cameraView of ['story', 'birdseye'] as const) {
      const canvas = { clientWidth: w, clientHeight: h, dataset: {} } as HTMLCanvasElement;
      const controller = new AbortController();
      try {
        await startStage({
          canvas, theme: COURTYARD_THEME, cols: board.width, rows: board.height,
          mode: 'still', cameraView, signal: controller.signal, picture: () => picture, ready() {}, lost() {},
        });
        scene.updateMatrixWorld(true);
        activeCamera.updateMatrixWorld(true);
        const wallBoxes = [
          ...COURT_LAYOUT.wallsX.map((_, i) => new Box3().setFromObject(scene.getObjectByName(`court-wall-${i}`)!, true)),
          new Box3().setFromObject(scene.getObjectByName('court-parapet-left')!, true),
          new Box3().setFromObject(scene.getObjectByName('court-parapet-right')!, true),
        ];
        const pavingBox = new Box3().setFromObject(scene.getObjectByName('Courtyard paving')!, true);
        expect(pavingBox.min.x).toBeLessThanOrEqual(-16.0);
        expect(pavingBox.max.x).toBeGreaterThanOrEqual(19.5);
        expect(pavingBox.max.z).toBeGreaterThanOrEqual(15.0);

        const hit = new Vector3();
        const tmp = new Vector3();
        let courtyardLeaks = 0;
        for (let ix = -12; ix <= 12; ix++) {
          for (let iy = -12; iy <= 12; iy++) {
            const p = new Vector3(ix / 12, iy / 12, 0.5).unproject(activeCamera);
            const ray = new Ray(activeCamera.position, p.sub(activeCamera.position).normalize());
            if (!ray.intersectPlane(groundPlane, hit)) continue;
            if (hit.z < COURT_LAYOUT.wallZ) continue;
            const gDist = activeCamera.position.distanceTo(hit);
            const occluded = wallBoxes.some(wb => ray.intersectBox(wb, tmp) && activeCamera.position.distanceTo(tmp) < gDist);
            if (occluded) continue;
            const insideWings = hit.x >= COURT_LAYOUT.parapetsX[0] - 0.35 && hit.x <= COURT_LAYOUT.parapetsX[1] + 0.35;
            const onPaving = hit.x >= pavingBox.min.x && hit.x <= pavingBox.max.x && hit.z >= pavingBox.min.z && hit.z <= pavingBox.max.z;
            if (!insideWings || !onPaving) courtyardLeaks++;
          }
        }
        expect(courtyardLeaks, `${w}x${h} ${cameraView} courtyard leaks`).toBe(0);
      } finally { controller.abort(); }
    }
  }
});

it('keeps Stage 1 right brazier clear of the goal flag in 17.3 deg Story view and nearby props', async () => {
  stubBrowserGlobals();
  const board = readBoard(planTasks[0]);
  const canvas = { clientWidth: 1440, clientHeight: 844, dataset: {} } as HTMLCanvasElement;
  const picture = courtyardPicture(board, startState(board), 'right', 0);
  const controller = new AbortController();
  try {
    await startStage({
      canvas, theme: COURTYARD_THEME, cols: board.width, rows: board.height,
      mode: 'still', cameraView: 'story', signal: controller.signal, picture: () => picture, ready() {}, lost() {},
    });
    scene.updateMatrixWorld(true);
    activeCamera.updateMatrixWorld(true);
    const pole = scene.getObjectByName('FlagPole')!;
    const brazier = scene.getObjectByName('court-brazier-1')!;
    const flagCenter = new Box3().setFromObject(pole, true).getCenter(new Vector3());
    const brazierCenter = new Box3().setFromObject(brazier, true).getCenter(new Vector3());
    const pf = flagCenter.project(activeCamera);
    const pb = brazierCenter.project(activeCamera);
    const px = Math.hypot((pf.x - pb.x) * 1440 / 2, (pf.y - pb.y) * 844 / 2);
    expect(px).toBeGreaterThanOrEqual(85);
    const [bx, bz] = COURT_LAYOUT.braziersXZ[1];
    expect(Math.hypot(bx - COURT_LAYOUT.dummy.x, bz - COURT_LAYOUT.dummy.z) - 0.525 - 0.375).toBeGreaterThan(0.9);
  } finally { controller.abort(); }
});

it.each(['full', 'still'] as const)('ck4-t12 %s brightens braziers sequentially as each gap is filled and resets cleanly', async mode => {
  stubBrowserGlobals();
  const board = readBoard(planTasks[11]);
  let state = startState(board), now = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  const canvas = { clientWidth: 1440, clientHeight: 844, dataset: {} } as HTMLCanvasElement;
  let picture = courtyardPicture(board, state, 'right', 0);
  const controller = new AbortController();
  try {
    const stage = await startStage({
      canvas, theme: COURTYARD_THEME, cols: board.width, rows: board.height,
      mode, signal: controller.signal, picture: () => picture, ready() {}, lost() {},
    });
    const flame0 = scene.getObjectByName('court-brazier-flame-0')!;
    const flame1 = scene.getObjectByName('court-brazier-flame-1')!;
    const light0 = scene.getObjectByName('court-brazier-light-0') as PointLight;
    const light1 = scene.getObjectByName('court-brazier-light-1') as PointLight;
    expect(canvas.dataset.braziers).toBe('0');
    expect(light0.intensity).toBeLessThan(3);
    expect(light1.intensity).toBeLessThan(3);
    expect(flame0.scale.x).toBeLessThan(1);
    expect(flame1.scale.x).toBeLessThan(1);

    state = tap(board, state, 'right').state;
    state = tap(board, state, 'push').state;
    picture = courtyardPicture(board, state, 'right', 1, { x: 3, start: 0 });
    stage!.wake();
    if (mode === 'full') { now = 420; tick(.05); }
    expect(canvas.dataset.braziers).toBe('1');
    expect(light0.intensity).toBeGreaterThanOrEqual(4);
    expect(flame0.scale.x).toBeGreaterThan(1.1);
    expect(light1.intensity).toBeLessThan(3);
    expect(flame1.scale.x).toBeLessThan(1);

    for (const k of ['right', 'right', 'right', 'right', 'push'] as const) state = tap(board, state, k).state;
    picture = courtyardPicture(board, state, 'right', 1, { x: 7, start: 500 });
    stage!.wake();
    if (mode === 'full') { now = 920; tick(.05); }
    expect(canvas.dataset.braziers).toBe('2');
    expect(light0.intensity).toBeGreaterThanOrEqual(4);
    expect(light1.intensity).toBeGreaterThanOrEqual(4);
    expect(flame0.scale.x).toBeGreaterThan(1.1);
    expect(flame1.scale.x).toBeGreaterThan(1.1);

    picture = courtyardPicture(board, startState(board), 'right', 2);
    stage!.wake();
    if (mode === 'full') { now = 1000; tick(.05); }
    expect(canvas.dataset.braziers).toBe('0');
    expect(light0.intensity).toBeLessThan(3);
    expect(light1.intensity).toBeLessThan(3);
    expect(flame0.scale.x).toBeLessThan(1);
    expect(flame1.scale.x).toBeLessThan(1);
  } finally { controller.abort(); }
});

it('mounts all 10 Core + 7 Richness GLB sockets in approved manifests', () => {
  expect(M1_CORE_SLOTS).toHaveLength(10);
  expect(COURT_RICHNESS_SLOTS).toHaveLength(7);
  for (const slot of [...M1_CORE_SLOTS, ...COURT_RICHNESS_SLOTS]) {
    expect(fieldFiles[slot]).toMatch(/^ck-(oasis|court)-/);
  }
  expect(DATE_HEIGHT).toBe(1.75);
  expect(BLOCK_SIZE).toBe(0.96);
  expect(BLOCK_HEIGHT).toBe(0.55);
  expect(approved.size).toBe(17);
  expect(crateAsset.name).toBe('ck-court-crate');
  expect(fieldAssets('court').map(a => a.name)).toEqual([
    'ck-mesa-g2', 'ck-court-wall', 'ck-court-tower', 'ck-court-banner',
    'ck-court-keep', 'ck-court-supply-cart', 'ck-court-barrel',
    'ck-court-dummy', 'ck-court-shield-rack', 'ck-court-brazier', 'ck-court-planter',
  ]);
  expect(fieldAssets('oasis').map(a => a.name)).toEqual([
    'ck-sand-rocks-g2', 'ck-mesa-g2', 'ck-palm-g2',
    'ck-oasis-date-bed', 'ck-oasis-date-palm', 'ck-oasis-rose-bed',
    'ck-oasis-rose', 'ck-oasis-well', 'ck-oasis-reeds',
  ]);
});
