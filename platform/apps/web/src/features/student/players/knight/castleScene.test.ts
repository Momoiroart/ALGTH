// CPU scene gate. Use real GLB/glTF bytes and Stage Kit transforms, no GPU or image decoding.
import { resolveObjectURL } from 'node:buffer';
import { readFileSync } from 'node:fs';
import { Box3, Vector3, type Scene } from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import { startStage } from '../../stage-kit/stageScene';
import { readBoard, startState, tap } from './rules';
import { castleTasks } from './tasks-castle';
import { CASTLE_BEAT_MS, GATE_OPEN_RAD, KEY_AT, OPEN_AT } from '../../stage-kit/castleMotion';
import { castlePreview, castlePicture, CASTLE_THEME } from './castleStage';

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

const cases = castleTasks.map(task => ({ task, mode: 'full' as const }));
it.each([...cases, { task: castleTasks[11], mode: 'still' as const }])('$task.id $mode checks the real key and moving gate, then resets', async ({ task, mode }) => {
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
  let picture = castlePicture(board, state, 'right', 0, []);
  const controller = new AbortController();
  try {
    const stage = await startStage({ canvas, theme: CASTLE_THEME, cols: board.width, rows: board.height,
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
    expect(get('castle-battlement').visible).toBe(true);
    const positions = task.rows.flatMap((row, y) => [...row].flatMap((letter, x) =>
      letter === 'K' || letter === 'L' ? [{ kind: letter, name: `castle-${letter === 'K' ? 'key' : 'door'}-${x},${y}`, x, y }] : []));
    const initial = () => {
      for (const { kind, name, x, y } of positions) {
        const node = get(name);
        expect(node.visible).toBe(true);
        if (kind === 'K') {
          const plinth = get(`castle-plinth-${x},${y}`);
          expect(plinth.visible).toBe(true);
          expect(new Box3().setFromObject(plinth, true).min.y).toBeCloseTo(0, 4);
          expect(new Box3().setFromObject(node, true).min.y).toBeGreaterThan(0.15);
        } else {
          expect(new Box3().setFromObject(node, true).min.y).toBeCloseTo(0, 4);
          expect(node.getObjectByName('Lock')!.visible).toBe(true);
          expect(node.getObjectByName('Hinge_L')!.rotation.y).toBeCloseTo(0, 4);
          expect(node.getObjectByName('Hinge_R')!.rotation.y).toBeCloseTo(0, 4);
        }
      }
      expect(get('castle-in-hand').visible).toBe(false);
      expect(canvas.dataset.kitAt).toBe(`${board.start.x},${board.start.y}`);
    };
    initial();
    const first = task.program[0];
    if (typeof first !== 'string') {
      const marks = castlePreview(board, [], first.tap, first.times);
      expect(marks).toHaveLength(first.times);
      picture = castlePicture(board, state, 'right', 0, marks);
      draw(0);
      expect(scene.children.filter(node => node.name === 'castle-preview')).toHaveLength(marks.length);
    }
    for (const move of task.solution) {
      if (move !== 'right' && move !== 'left' && move !== 'up' && move !== 'down') throw new Error(move);
      const result = tap(board, state, move);
      expect(result.outcome.kind).toBe('moved');
      const next = result.state;
      const took = next.collectedKeys.length > state.collectedKeys.length;
      const opened = next.openedLocks.length > state.openedLocks.length;
      if (took || opened) {
        const action = took ? 'take' : 'unlock';
        const contact = took ? KEY_AT : OPEN_AT;
        const item = get(`castle-${took ? 'key' : 'door'}-${next.at.x},${next.at.y}`);
        const beat = mode === 'full' ? { action, at: next.at, start: now } as const : undefined;
        picture = castlePicture(board, state, move, 1, [], beat);
        draw(0);
        picture = castlePicture(board, { ...next, at: state.at }, move, 1, [], beat);
        draw(contact);
        if (mode === 'full') {
          expect(canvas.dataset.kitPose).toBe(action);
          expect(get('castle-in-hand').visible).toBe(true);
          const wrist = get('RightHand').getWorldPosition(new Vector3());
          const held = new Box3().setFromObject(get('castle-in-hand'), true);
          expect(held.distanceToPoint(wrist)).toBeLessThan(.04);
          if (opened) {
            draw(220);
            expect(item.getObjectByName('Lock')!.visible).toBe(false);
            expect(item.getObjectByName('Hinge_L')!.rotation.y).toBeGreaterThan(0.5);
            expect(item.getObjectByName('Hinge_R')!.rotation.y).toBeLessThan(-0.5);
            expect(new Box3().setFromObject(item, true).min.y).toBeCloseTo(0, 4);
          } else {
            draw(220);
            expect(new Box3().setFromObject(get('castle-in-hand'), true).max.y).toBeGreaterThan(held.max.y);
          }
          draw(CASTLE_BEAT_MS - contact - 220);
        }
        if (took) {
          expect(item.visible).toBe(false);
          expect(get(`castle-plinth-${next.at.x},${next.at.y}`).visible).toBe(true);
        } else {
          expect(item.visible).toBe(true);
          expect(item.getObjectByName('Lock')!.visible).toBe(false);
          expect(item.getObjectByName('Hinge_L')!.rotation.y).toBeCloseTo(GATE_OPEN_RAD, 3);
          expect(item.getObjectByName('Hinge_R')!.rotation.y).toBeCloseTo(-GATE_OPEN_RAD, 3);
        }
        expect(get('castle-in-hand').visible).toBe(false);
      }
      state = next;
      picture = castlePicture(board, state, move, 1, []);
      draw(360);
      expect(get('castle-preview')).toBeUndefined();
      for (const { kind, name, x, y } of positions) {
        const key = `${x},${y}`;
        if (kind === 'K') {
          expect(get(name).visible, name).toBe(!state.collectedKeys.includes(key));
          expect(get(`castle-plinth-${key}`).visible).toBe(true);
        } else {
          const isOpen = state.openedLocks.includes(key);
          const gate = get(name);
          expect(gate.visible, name).toBe(true);
          expect(gate.getObjectByName('Lock')!.visible, name).toBe(!isOpen);
          expect(gate.getObjectByName('Hinge_L')!.rotation.y).toBeCloseTo(isOpen ? GATE_OPEN_RAD : 0, 3);
          expect(gate.getObjectByName('Hinge_R')!.rotation.y).toBeCloseTo(isOpen ? -GATE_OPEN_RAD : 0, 3);
        }
      }
    }
    expect(state.won).toBe(true);
    expect(state.openedLocks.length + state.collectedKeys.length).toBe(positions.length);
    picture = castlePicture(board, startState(board), 'right', 2, []);
    draw(0);
    initial();
  } finally { controller.abort(); }
});

it('stops the preview at a locked door or a gap and honors a detour via the key', () => {
  const board = readBoard({ ...castleTasks[0], rows: ['PLF', 'K##'] });
  expect(castlePreview(board, [], 'right', 2)).toEqual([]);
  expect(castlePreview(board, ['down'], 'right', 1)).toEqual([]);
  expect(castlePreview(board, ['down', 'up'], 'right', 2)).toEqual([{ x: 1, y: 0 }, { x: 2, y: 0 }]);
});
