import { expect, it } from 'vitest';
import { InstancedMesh, Mesh, OrthographicCamera, Scene, DirectionalLight, Vector3 } from 'three';
import type { StageCellView, StagePicture } from './types';
import { livingScene, stageBeats } from './livingScene';
import { IMPACT_MS } from './courtyardMotion';

const pic = (cell: Partial<StageCellView> = {}): StagePicture => ({
  cells: [[{ tile: true }, { tile: true, ...cell }]], at: { x: 0, y: 0 }, run: 1,
  bumpBeat: 0, pose: 'idle', won: false, walked: [],
});
const changes: [string, Partial<StageCellView>, Partial<StageCellView>][] = [
  ['lamp', { lantern: { lit: false } }, { lantern: { lit: true } }],
  ['torch', { crab: { scared: false } }, { crab: { scared: true } }],
  ['torch', { hearth: { lit: false } }, { hearth: { lit: true } }],
  ['plant', { bed: { kind: 'flower', state: 'dry' } }, { bed: { kind: 'flower', state: 'sprout' } }],
  ['plant', { bed: { kind: 'well', state: 'dry' } }, { bed: { kind: 'well', state: 'grown' } }],
  ['guardian', { guardian: { cleared: false } }, { guardian: { cleared: true } }],
  ['ice', { ice: { broken: false } }, { ice: { broken: true } }],
  ['key', { castleKey: { taken: false } }, { castleKey: { taken: true } }],
  ['unlock', { castleDoor: { open: false, stairs: true } }, { castleDoor: { open: true, stairs: true } }],
];
it.each(changes)('fires %s at the affected tile only once, never on reset', (cue, before, after) => {
  expect(stageBeats(pic(before), pic(after), 0)).toEqual([{ cue, point: { x: 1, y: 0 }, delay: 0 }]);
  expect(stageBeats(pic(after), pic(after), 10)).toEqual([]);
  expect(stageBeats(pic(before), { ...pic(after), run: 2 }, 10)).toEqual([]);
});

it('holds push dust for landing, leaves a glimmer on steps and celebrates only on a new win', () => {
  const land = pic({ bridge: { pit: true, filled: true, start: 123 } });
  expect(stageBeats(pic(), land, 133)[0]).toMatchObject({ cue: 'push', delay: (IMPACT_MS - 10) / 1000 });
  const step = { ...pic(), at: { x: 1, y: 0 } };
  expect(stageBeats(pic(), step, 0)[0]).toMatchObject({ cue: 'step', point: { x: 0, y: 0 } });
  const won = { ...step, won: true };
  expect(stageBeats(pic(), won, 0).map(b => b.cue)).toEqual(['win']);
  expect(stageBeats(won, { ...won }, 100)).toEqual([]);
  expect(stageBeats(pic({ bed: { kind: 'palm', state: 'sprout' } }), pic({ bed: { kind: 'palm', state: 'grown' } }), 0)).toEqual([]);
});

it('uses a fixed pool, cancels a pending push on restart and drains after celebration', () => {
  const scene = new Scene(), rim = new DirectionalLight();
  const start = pic({ bridge: { pit: true, filled: false } });
  const life = livingScene(scene, 'ck-courtyard', start, -.55, p => new Vector3(p.x, 0, p.y), rim, new OrthographicCamera())!;
  const sparks = scene.getObjectByName('stage-sparkles') as InstancedMesh;
  const wave = scene.getObjectByName('stage-bloom') as Mesh;
  const size = scene.children.length;
  const matrix = sparks.instanceMatrix;
  life.update(start, 0, false);
  const pushed = pic({ bridge: { pit: true, filled: true, start: performance.now() } });
  life.update(pushed, .1, false);
  expect(wave.visible).toBe(false);
  life.update({ ...start, run: 2 }, .2, false);
  life.update({ ...start, run: 2 }, 1, false);
  expect(sparks.count).toBe(0);
  const again = { ...pushed, run: 2 };
  life.update(again, 1.1, false); life.update(again, 1.62, false);
  expect(sparks.count).toBe(8);
  expect(wave.position.toArray()).toEqual([1, -.54, 0]);
  const win = { ...again, won: true };
  life.update(win, 1.7, false); life.update(win, 2, false);
  expect(sparks.count).toBe(16);
  life.update(win, 2.1, true);
  expect(sparks.count).toBe(10);
  life.update(win, 4, false);
  expect(sparks.visible || wave.visible).toBe(false);
  expect(sparks.instanceMatrix).toBe(matrix);
  expect(scene.children.length).toBe(size);
  life.dispose();
  expect(rim.intensity).toBe(1);
});
