// CPU scene gate. Use real GLB/glTF bytes and Stage Kit transforms, no GPU or image decoding.
import { resolveObjectURL } from 'node:buffer';
import { readFileSync } from 'node:fs';
import { Box3, type Scene } from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import { startStage } from '../../stage-kit/stageScene';
import { readBoard, startState, tap } from './rules';
import { frostTasks } from './tasks-frost';
import { CHIME_MS, CLEAR_MS } from '../../stage-kit/guardianMotion';
import { towardGuardian } from './guardianStage';
import { frostPreview, frostPicture, FROST_THEME } from './frostStage';

let scene: Scene;
let tick: (dt: number) => boolean;
vi.mock('three', async original => ({
  ...await original<typeof import('three')>(),
  WebGLRenderer: class {
    shadowMap = {};
    setClearColor() {}
    dispose() {}
    render(value: Scene) { scene = value; }
  },
}));
vi.mock('@algorithmics/stage3d', () => ({
  antialiasFor: () => false, StageQuality: class {},
  createRenderLoop: ({ draw }: { draw: () => void }) => ({
    wake: draw, idle: draw, animate: (step: typeof tick) => { tick = step; }, dispose() {},
  }),
}));

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const cases = frostTasks.map(task => ({ task, mode: 'full' as const }));
it.each([...cases, { task: frostTasks[11], mode: 'still' as const }])('$task.id $mode loads the snow scene, follows the plan and resets', async ({ task, mode }) => {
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
  let picture = frostPicture(board, state, 'right', 0, []);
  const controller = new AbortController();
  try {
    const stage = await startStage({ canvas, theme: FROST_THEME, cols: board.width, rows: board.height,
      mode, signal: controller.signal, picture: () => picture, ready() {}, lost() {} });
    expect(stage).toBeDefined();
    const get = (name: string) => scene.getObjectByName(name)!;
    const draw = (after: number) => {
      now += after; stage!.wake();
      if (mode === 'full') tick(.05);
      scene.updateMatrixWorld(true);
    };
    expect(scene.background).toBeNull();
    expect(get('stage-shadow-ground').receiveShadow).toBe(true);
    expect(get('frost-ridge').visible).toBe(true);
    expect(get('snow-pine').visible).toBe(true);
    expect(canvas.dataset.kitAt).toBe(`${board.start.x},${board.start.y}`);
    if (board.guardians.length) {
      expect(canvas.dataset.ice).toBe('intact');
      expect(new Box3().setFromObject(get('ice-intact'), true).min.y).toBeCloseTo(0, 4);
    } else expect(get('ice-intact')).toBeUndefined();
    const lead = task.program[0];
    if (typeof lead !== 'string') {
      const marks = frostPreview(board, [], lead.tap, lead.times);
      expect(marks).toHaveLength(lead.times);
      picture = frostPicture(board, state, 'right', 0, marks);
      draw(0);
      expect(scene.children.filter(node => node.name === 'frost-preview')).toHaveLength(marks.length);
    }
    for (const input of task.solution) {
      const result = tap(board, state, input);
      const { outcome } = result;
      if (outcome.kind === 'guardian-cleared') {
        const facing = towardGuardian(state.at, outcome.at);
        const beat = mode === 'full' ? { at: outcome.at, start: now } : undefined;
        if (mode === 'full') {
          picture = frostPicture(board, state, facing, 1, [], beat);
          draw(140);
          expect(canvas.dataset.kitPose).toBe('sword');
          expect(canvas.dataset.ice).toBe('intact');
          expect(get('ice-action').visible).toBe(true);
        }
        state = result.state;
        picture = frostPicture(board, state, facing, 1, [], beat);
        draw(CHIME_MS - 140);
        if (mode === 'full') {
          expect(canvas.dataset.ice).toBe('cracked');
          expect(get('ice-cracked').visible).toBe(true);
          expect(get('ice-intact').visible).toBe(false);
          draw(120);
          expect(canvas.dataset.ice).toBe('broken');
          expect(new Box3().setFromObject(get('ice-broken'), true).max.y).toBeGreaterThan(1);
          draw(CLEAR_MS - CHIME_MS - 120);
        }
        expect(canvas.dataset.ice).toBe('broken');
        expect(get('ice-action').visible).toBe(false);
        expect(new Box3().setFromObject(get('ice-broken'), true).min.y).toBeCloseTo(0, 4);
      } else {
        expect(outcome.kind).toBe('moved');
        state = result.state;
        picture = frostPicture(board, state, 'right', 1, []);
        draw(360);
      }
      expect(get('frost-preview')).toBeUndefined();
    }
    expect(state.won).toBe(true);
    picture = frostPicture(board, startState(board), 'right', 2, []);
    draw(0);
    expect(canvas.dataset.kitAt).toBe(`${board.start.x},${board.start.y}`);
    if (board.guardians.length) expect(canvas.dataset.ice).toBe('intact');
  } finally { controller.abort(); }
});

it('previews from the insertion point and stops before locked ice', () => {
  const corner = readBoard(frostTasks[3]);
  expect(frostPreview(corner, [{ tap: 'right', times: 4 }], 'down', 4)).toEqual([{ x: 4, y: 1 }, { x: 4, y: 2 }]);
  const wall = readBoard(frostTasks[6]);
  expect(frostPreview(wall, [], 'right', 6)).toEqual([{ x: 1, y: 0 }, { x: 2, y: 0 }]);
  expect(frostPreview(wall, [{ tap: 'right', times: 2 }, 'sword'], 'right', 5)).toHaveLength(4);
});
