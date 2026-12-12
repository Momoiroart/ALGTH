import { readFileSync } from 'node:fs';
import { Box3, Group, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { expect, it } from 'vitest';
import { readBoard, startState, tap } from './rules';
import { planTasks } from './tasks-plan';
import { courtyardPicture, COURTYARD_THEME } from './courtyardStage';
import { buildKitActor } from '../../stage-kit/kitActor';
import { BLOCK_SIZE, BRACE_OFFSET, IMPACT_MS, PUSH_MS, pushFrame, pushRig } from '../../stage-kit/courtyardMotion';

it.each(planTasks)('$id keeps the board and every eastbound bridge in sync with the authored solution', task => {
  const board = readBoard(task);
  let state = startState(board);
  const start = courtyardPicture(board, state, 'right', 0);
  const bridges = start.cells.flat().filter(c => c.bridge);
  expect(bridges).toHaveLength(board.crates.length);
  for (const { x, y } of board.crates) {
    expect(start.cells[y][x + 1]).toMatchObject({ tile: false, bridge: { filled: false, pit: board.tile({ x: x + 1, y }) === 'pit' } });
  }
  for (const action of task.solution) {
    const step = tap(board, state, action);
    state = step.state;
    const { outcome } = step;
    const stage = courtyardPicture(board, state, 'right', 1,
      outcome.kind === 'pushed-crate' ? { x: outcome.to.x, start: 10 } : undefined);
    expect(stage.at).toEqual(state.at);
    expect(stage.cells.flat().filter(c => c.bridge?.filled)).toHaveLength(state.filledGaps.length);
    if (outcome.kind === 'pushed-crate') {
      expect(outcome.filled).toBe(true);
      expect(stage.pose).toBe('push');
      expect(stage.cells[outcome.to.y][outcome.to.x].bridge).toMatchObject({ filled: true, start: 10 });
    }
  }
  expect(state.won).toBe(true);
  expect(state.at).toEqual(board.flag);
  expect(courtyardPicture(board, startState(board), 'right', 2).cells).toEqual(start.cells);
});

it('slides only after contact, then drops once and settles before the next command', () => {
  expect(pushFrame(0)).toEqual({ reach: 0, travel: 0, depth: 0 });
  expect(pushFrame(140)).toEqual({ reach: 1, travel: 0, depth: 0 });
  expect(pushFrame(240).travel).toBeGreaterThan(.5);
  expect(pushFrame(320).depth).toBe(0);
  expect(pushFrame(IMPACT_MS)).toMatchObject({ travel: 1, depth: 1 });
  expect(pushFrame(PUSH_MS)).toEqual({ reach: 0, travel: 1, depth: 1 });
});

it('checks real Kit and block geometry, rear foot plant and release back to the mixer without WebGL', async () => {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(() => ({ name: 'EXT_texture_webp', loadTexture: async () => new Texture() }));
  const load = async (name: string, size: number) => {
    const bytes = readFileSync(new URL('../../../../../public/ck8-kit/' + name + '.glb', import.meta.url));
    const { scene, animations } = await loader.parseAsync(Uint8Array.from(bytes).buffer, '');
    const bounds = new Box3().setFromObject(scene);
    const center = bounds.getCenter(new Vector3());
    const scale = size / Math.max(...bounds.getSize(new Vector3()).toArray());
    scene.scale.multiplyScalar(scale);
    scene.position.sub(new Vector3(center.x, bounds.min.y, center.z).multiplyScalar(scale));
    return { holder: new Group().add(scene), object: scene, clips: animations };
  };
  const actor = buildKitActor(await load('characters/' + COURTYARD_THEME.kit.name, 1.32));
  const block = await load('props/' + COURTYARD_THEME.block!.name, BLOCK_SIZE);
  const face = new Box3().setFromObject(block.holder, true).min.x;
  const rig = pushRig(actor.body);
  const head = actor.body.getObjectByName('Head')!;
  const idle = head.quaternion.clone();
  actor.root.rotation.y = Math.PI / 2;
  actor.root.position.x = -1 + BRACE_OFFSET;
  const toe = () => actor.body.getObjectByName('RightToeBase')!.getWorldPosition(new Vector3());
  const anchor = toe();
  for (let ms = 0; ms <= PUSH_MS; ms += 20) {
    rig.restore();
    actor.root.position.y = rig.apply(pushFrame(ms).reach);
    actor.root.updateMatrixWorld(true);
    const bounds = new Box3().setFromObject(actor.root, true);
    expect(Math.abs(bounds.min.y)).toBeLessThan(.001);
    expect(Math.abs(toe().x - anchor.x)).toBeLessThan(.001);
    if (ms === 140) expect(Math.abs(face - bounds.max.x)).toBeLessThan(.003);
  }
  rig.restore();
  expect(head.quaternion.equals(idle)).toBe(true);
});
