// CPU scene gate. Use real GLB/glTF bytes and Stage Kit transforms, no GPU or image decoding.
import { resolveObjectURL } from 'node:buffer';
import { readFileSync } from 'node:fs';
import { Box3, Vector3, type Scene } from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import { startStage } from '../../stage-kit/stageScene';
import { readBoard, startState, tap } from './rules';
import { guardianTasks } from './tasks-guardians';
import { CHIME_MS, CLEAR_MS, TOKEN_SIZE } from '../../stage-kit/guardianMotion';
import { guardianPicture, GUARDIAN_THEME, towardGuardian } from './guardianStage';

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

const cases = guardianTasks.map(task => ({ task, mode: 'full' as const }));
it.each([...cases, { task: guardianTasks[11], mode: 'still' as const }])('$task.id $mode clears every rig, opens the pass and resets', async ({ task, mode }) => {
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
  let picture = guardianPicture(board, state, 'right', 0);
  const controller = new AbortController();
  try {
    const stage = await startStage({ canvas, theme: GUARDIAN_THEME, cols: board.width, rows: board.height,
      mode, signal: controller.signal, picture: () => picture, ready() {}, lost() {} });
    expect(stage).toBeDefined();
    const get = (name: string) => scene.getObjectByName(name)!;
    const draw = (after = 0) => {
      now += after;
      stage!.wake();
      if (mode === 'full') tick(.05);
      scene.updateMatrixWorld(true);
    };
    const guardian = (x: number) => get('guardian-' + x + ',0');
    expect(picture.cells[board.flag.y][board.flag.x].haze).toBe(true);
    expect(canvas.dataset.cleared).toBe('0');
    for (const point of board.guardians) {
      const figure = guardian(point.x);
      expect(figure.visible).toBe(true);
      expect(Math.abs(new Box3().setFromObject(figure, true).min.y)).toBeLessThan(.003);
    }
    for (const input of task.solution) {
      const result = tap(board, state, input);
      const { outcome } = result;
      if (outcome.kind === 'guardian-cleared') {
        const heading = towardGuardian(state.at, outcome.at);
        const beat = mode === 'full' ? { at: outcome.at, start: now } : undefined;
        const { x } = outcome.at;
        if (mode === 'full') {
          picture = guardianPicture(board, state, heading, 1, undefined, beat);
          draw(140);
          expect(get('guardian-action').visible).toBe(true);
          expect(canvas.dataset.kitPose).toBe('sword');
          expect(guardian(x).visible).toBe(true);
          expect(get('rubble-' + x + ',0').visible).toBe(false);
        }
        state = result.state;
        picture = guardianPicture(board, state, heading, 1, undefined, beat);
        draw(CHIME_MS - 140);
        expect(Number(canvas.dataset.cleared)).toBe(state.clearedGuardians.length);
        if (mode === 'full') {
          const position = guardian(x).position.clone();
          const kit = get('RightHand').parent!;
          expect(Math.abs(new Box3().setFromObject(guardian(x), true).min.y)).toBeLessThan(.001);
          // Distances in tiles are invariant under the camera and board heading.
          const tip = get('guardian-action').localToWorld(new Vector3(0, TOKEN_SIZE, 0));
          const hand = get('RightHand').getWorldPosition(new Vector3());
          const toward = position.clone().sub(hand).setY(0);
          expect(tip.clone().sub(hand).setY(0).dot(toward)).toBeGreaterThan(.1);
          expect(kit.name).toBe('RightForeArm');
          draw(120);
          const offset = guardian(x).position.clone().sub(position);
          if (heading === 'up') expect(offset.z).toBeLessThan(-.1);
          if (heading === 'left') expect(offset.x).toBeLessThan(-.1);
          if (heading === 'right') expect(offset.x).toBeGreaterThan(.1);
          expect(Math.abs(new Box3().setFromObject(guardian(x), true).min.y)).toBeLessThan(.002);
          draw(CLEAR_MS - CHIME_MS - 120);
        }
        expect(guardian(x).visible).toBe(false);
        const rubble = get('rubble-' + x + ',0');
        expect(rubble.visible).toBe(true);
        expect(new Box3().setFromObject(rubble, true).min.y).toBeCloseTo(0, 3);
        expect(get('guardian-action').visible).toBe(false);
      } else {
        expect(['moved', 'pushed-crate']).toContain(outcome.kind);
        state = result.state;
        picture = guardianPicture(board, state, 'right', 1);
        draw(360);
        if (outcome.kind === 'pushed-crate') expect(canvas.dataset.bridges).toBe('1');
      }
    }
    expect(state.won).toBe(true);
    expect(picture.cells[board.flag.y][board.flag.x].haze).toBe(false);
    expect(canvas.dataset.cleared).toBe(String(board.guardians.length));
    picture = guardianPicture(board, startState(board), 'right', 2);
    draw();
    expect(canvas.dataset.cleared).toBe('0');
    expect(canvas.dataset.kitAt).toBe('0,0');
    for (const point of board.guardians) expect(guardian(point.x).visible).toBe(true);
  } finally { controller.abort(); }
});
