// CPU scene gate. Use real GLB/glTF bytes and Stage Kit transforms, no GPU or image decoding.
import { resolveObjectURL } from 'node:buffer';
import { readFileSync } from 'node:fs';
import { Box3, type Scene } from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import { startStage } from '../../stage-kit/stageScene';
import { readBoard, startState, tap } from './rules';
import { planTasks } from './tasks-plan';
import { courtyardPicture, COURTYARD_THEME } from './courtyardStage';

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
    picture = courtyardPicture(board, startState(board), 'right', 2);
    stage!.wake();
    if (mode === 'full') tick(.05);
    expect(bounds().min.x).toBeCloseTo(initial, 4);
    expect(bounds().min.y).toBeCloseTo(0, 4);
    expect(canvas.dataset.bridges).toBe('0');
  } finally { controller.abort(); }
});
