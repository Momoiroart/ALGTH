import { describe, expect, it } from 'vitest';
import { CAVE_STAGE_TASKS, caveCells, cavePicture } from './caveStage';
import { readBoard, startState, tap, type State, type Tap } from './rules';
import { caveTasks } from './tasks-cave';

const board = (id: string) => readBoard(caveTasks.find(task => task.id === id)!);
function play(id: string, taps: readonly Tap[]): State {
  const b = board(id);
  let state = startState(b);
  for (const what of taps) state = tap(b, state, what).state;
  return state;
}
// ck3-t8 'P.A###' / '##a###' / '##aXF#', fewest 8 (BFS on the real rules: right right light down down torch right right).
const ROUTE: Tap[] = ['right', 'right', 'light', 'down', 'down', 'torch', 'right', 'right'];

describe('cave stage adapter (stage 8 representative)', () => {
  it('1. maps stage 8: gaps are no tile; the path and the flag wait under fog; the crab blocks beside the flag', () => {
    const b = board('ck3-t8'), cells = caveCells(b, startState(b));
    expect(cells[0]![3]).toEqual({ tile: false });
    expect(cells[0]![2]).toEqual({ tile: true, lantern: { lit: false } });
    expect(cells[1]![2]).toEqual({ tile: true, sunk: true, fog: true });
    expect(cells[2]![3]).toEqual({ tile: true, crab: { scared: false } });
    expect(cells[2]![4]).toMatchObject({ tile: true, flag: true });
  });

  it('2. follows the real route: light opens the path, the torch scares the crab, the flag wins in the fewest taps', () => {
    const b = board('ck3-t8');
    expect(ROUTE).toHaveLength(caveTasks.find(t => t.id === 'ck3-t8')!.fewest);
    const lit = play('ck3-t8', ROUTE.slice(0, 3));
    expect(caveCells(b, lit)[1]![2]).toEqual({ tile: true, sunk: false, fog: false });
    expect(caveCells(b, lit)[0]![2]).toEqual({ tile: true, lantern: { lit: true } });
    const torched = play('ck3-t8', ROUTE.slice(0, 6));
    expect(caveCells(b, torched)[2]![3]).toEqual({ tile: true, crab: { scared: true } });
    const won = play('ck3-t8', ROUTE);
    expect(won.won).toBe(true);
    expect(cavePicture({ board: b, shown: won, clip: 'cheer', walked: [], run: 1, bumpBeat: 0, bumped: false })).toMatchObject({ won: true, pose: 'cheer', at: b.flag });
  });

  it('3. the torch is needed: walking into the crab is blocked and Kit stays put', () => {
    const b = board('ck3-t8');
    const before = play('ck3-t8', ROUTE.slice(0, 5));
    const r = tap(b, before, 'right');
    expect(r.outcome).toEqual({ kind: 'blocked', by: 'crab' });
    expect(r.state.at).toEqual(before.at);
    expect(cavePicture({ board: b, shown: r.state, clip: 'idle', walked: [], run: 1, bumpBeat: 1, bumped: true }).pose).toBe('bump');
  });

  it('renders every cave board, marks pits separately and keeps the stage 8 retreat clear', () => {
    expect([...CAVE_STAGE_TASKS]).toEqual(caveTasks.map(task => task.id));
    for (const task of caveTasks) {
      const map = readBoard(task);
      const cells = caveCells(map, startState(map));
      for (const pit of map.pits) expect(cells[pit.y][pit.x]).toEqual({ tile: false, pit: true });
    }
    const b = board('ck3-t8');
    expect(b.tile({ x: 3, y: 1 })).toBe('gap');
  });
});
