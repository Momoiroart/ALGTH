// CPU scene gate. Use real GLB/glTF bytes and Stage Kit transforms, no GPU or image decoding.
import { resolveObjectURL } from 'node:buffer';
import { readFileSync } from 'node:fs';
import { Box3, Vector3, type OrthographicCamera, type Scene } from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import { startStage } from '../../stage-kit/stageScene';
import { readBoard, startState, tap } from './rules';
import { dragonTasks } from './tasks-dragon';
import { DRAGON_EULER, DRAGON_OFFSET_Z, FLARE_MS, ROOF, SANCTUARY_Z, TORCH_MS, TOWER_BASE } from '../../stage-kit/dragonMotion';
import { towardGuardian } from './guardianStage';
import { dragonPreview, dragonPicture, DRAGON_THEME, usesTowerScene } from './dragonStage';

let scene: Scene, camera: OrthographicCamera;
let tick: (dt: number) => boolean;
vi.mock('three', async original => ({
  ...await original<typeof import('three')>(),
  WebGLRenderer: class {
    shadowMap = {};
    setClearColor() {}
    dispose() {}
    render(value: Scene, view: OrthographicCamera) { scene = value; camera = view; }
  },
}));
vi.mock('@algorithmics/stage3d', () => ({
  antialiasFor: () => false, StageQuality: class {},
  createRenderLoop: ({ draw }: { draw: () => void }) => ({
    wake: draw, idle: draw, animate: (step: typeof tick) => { tick = step; }, dispose() {},
  }),
}));

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const cases = dragonTasks.filter(task => usesTowerScene(readBoard(task))).map(task => ({ task, mode: 'full' as const }));
it.each([...cases, { task: dragonTasks[11], mode: 'still' as const }, { task: dragonTasks[0], mode: 'still' as const }])('$task.id $mode Torch, dragon greeting, tower framing and reset', async ({ task, mode }) => {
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
  const board = readBoard(task);
  let state = startState(board), now = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  const canvas = { clientWidth: 359, clientHeight: 210, dataset: {} } as HTMLCanvasElement;
  let picture = dragonPicture(board, state, 'right', 0, []);
  const controller = new AbortController();
  try {
    const stage = await startStage({ canvas, theme: DRAGON_THEME, cols: board.width, rows: board.height,
      mode, signal: controller.signal, picture: () => picture, ready() {}, lost() {} });
    expect(stage).toBeDefined();
    const get = (name: string) => scene.getObjectByName(name)!;
    const draw = (after: number) => {
      stage!.wake();
      const end = now + after;
      if (mode === 'full') {
        do {
          const dt = Math.min(1000 / 30, end - now);
          now += dt;
          tick(dt / 1000);
        } while (end - now > .00001);
      }
      now = end;
      scene.updateMatrixWorld(true);
    };
    expect(scene.background).toBeNull();
    expect(get('stage-shadow-ground').receiveShadow).toBe(true);
    expect(get('dragon-tower').visible).toBe(true);
    expect(get('dragon-tower').position.toArray()).toEqual([0, TOWER_BASE, SANCTUARY_Z]);
    const baby = get('lantern-dragon');
    expect(baby.position.toArray()).toEqual([0, ROOF, SANCTUARY_Z + DRAGON_OFFSET_Z]);
    expect([baby.rotation.x, baby.rotation.y, baby.rotation.z]).toEqual([...DRAGON_EULER]);
    const final = !!task.requiresTorchTargets;
    const ground = () => new Box3().setFromObject(baby, true).min.y;
    expect(ground()).toBeGreaterThanOrEqual(ROOF - 0.006);
    expect(ground()).toBeLessThanOrEqual(ROOF + 0.002);
    const projection = () => {
      camera.updateMatrixWorld(true);
      scene.updateMatrixWorld(true);
      for (const root of [baby, get('FlagCloth')]) {
        const bounds = new Box3().setFromObject(root, true);
        for (const p of [bounds.min, bounds.max]) {
          const point = p.clone().project(camera);
          expect(Math.abs(point.x), root.name + ' x').toBeLessThan(1);
          expect(Math.abs(point.y), root.name + ' y').toBeLessThan(1);
        }
      }
    };
    projection();
    const target = get('dragon-hearth');
    if (final) expect(target.visible).toBe(true);
    else if (board.crabs.length) expect(canvas.dataset.crabs).toBe('1');
    else expect(get('tower-torch')).toBeUndefined();
    const lead = task.program[0];
    if (typeof lead !== 'string') {
      const path = dragonPreview(board, [], lead.tap, lead.times);
      expect(path).toHaveLength(lead.times);
      picture = dragonPicture(board, state, 'right', 0, path);
      draw(0);
      expect(scene.children.filter(o => o.name === 'tower-preview')).toHaveLength(path.length);
    }
    for (const move of task.solution) {
      const result = tap(board, state, move);
      const event = result.outcome;
      if (event.kind === 'scared-crab') {
        const facing = towardGuardian(state.at, event.at);
        const beat = { at: event.at, start: now };
        picture = dragonPicture(board, state, facing, 1, [], beat);
        draw(190);
        if (mode === 'full') {
          expect(get('tower-torch').visible).toBe(true);
          const wrist = get('RightHand').getWorldPosition(new Vector3());
          const grip = get('tower-torch').localToWorld(new Vector3(0, .25, 0));
          expect(grip.distanceTo(wrist)).toBeLessThan(.001);
          expect(canvas.dataset.kitPose).toBe('torch');
        }
        expect(canvas.dataset.beacons).toBe('0');
        state = result.state;
        picture = dragonPicture(board, state, facing, 1, [], beat);
        draw(FLARE_MS - 190);
        expect(canvas.dataset.beacons).toBe(final ? '1' : '0');
        if (mode === 'full') {
          expect(canvas.dataset.dragonPose).toBe('breath');
          draw(450);
          if (final) expect(target.scale.x).toBeLessThan(1);
        }
        picture = dragonPicture(board, state, facing, 1, []);
        draw(TORCH_MS - FLARE_MS - 450);
        expect(get('tower-torch').visible).toBe(false);
        if (final) expect(target.visible).toBe(true);
        else { draw(920); expect(canvas.dataset.crabs).toBe('0'); }
        if (final) expect(target.scale.x).toBeLessThan(1);
      } else {
        expect(event.kind).toBe('moved');
        state = result.state;
        picture = dragonPicture(board, state, state.won ? 'down' : 'right', 1, []);
        draw(360);
      }
      expect(get('tower-preview')).toBeUndefined();
    }
    expect(state.won).toBe(true);
    expect(canvas.dataset.dragonPose).toBe('wing');
    if (mode === 'full') {
      for (let n = 0; n < 23; n++) draw(1000 / 30);
      expect(ground()).toBeGreaterThan(ROOF + .3);
      projection();
      for (let n = 0; n < 33; n++) draw(1000 / 30);
      expect(ground()).toBeGreaterThanOrEqual(ROOF - 0.006);
      expect(ground()).toBeLessThanOrEqual(ROOF + 0.002);
    }
    if (final) {
      expect(target.getObjectByName('dragon-hearth-fire')!.visible).toBe(true);
      expect(camera.zoom).toBe(1); // Preserve the route and selected M2 lens.
    }
    picture = dragonPicture(board, startState(board), 'right', 2, []);
    draw(0);
    expect(camera.zoom).toBe(1);
    expect(canvas.dataset.beacons).toBe('0');
    expect(canvas.dataset.kitAt).toBe(`${board.start.x},${board.start.y}`);
    if (final) {
      expect(target.visible).toBe(true);
      expect(target.scale.x).toBeCloseTo(1);
      expect(target.getObjectByName('dragon-hearth-fire')!.visible).toBe(false);
    }
  } finally { controller.abort(); }
});

it('previews the path through X only when a prior Torch was used in reach', () => {
  const board = readBoard(dragonTasks[11]);
  const before = { tap: 'right' as const, times: 6 };
  expect(dragonPreview(board, [], 'right', 12)).toHaveLength(6);
  expect(dragonPreview(board, [before, 'torch'], 'right', 12)).toHaveLength(6);
  expect(dragonPreview(board, ['torch'], 'right', 1)).toHaveLength(0);
});
