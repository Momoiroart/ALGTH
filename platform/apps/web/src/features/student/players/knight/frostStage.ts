import type { StageTheme } from '../../stage-kit/stageScene';
import type { StageDirection, StagePicture } from '../../stage-kit/types';
import { CAMP_THEME } from './campStage';
import { ghostPath } from './gameFeel';
import { startState, tap, type Board, type Point, type State } from './rules';
import type { FrostProgramItem } from './tasks-frost';

export const FROST_THEME: StageTheme = {
  id: 'ck-frost',
  kit: CAMP_THEME.kit, flag: CAMP_THEME.flag, flagCloth: CAMP_THEME.flagCloth,
  step: { group: 'props', name: 'ck-route-step' },
  frost: {
    ridge: { group: 'props', name: 'ck-frost-ridge' },
    tree: { group: 'props', name: 'ck-frost-snow-pine' },
    wall: [
      { group: 'props', name: 'ck-frost-ice-intact' },
      { group: 'props', name: 'ck-frost-ice-cracked' },
      { group: 'props', name: 'ck-frost-ice-broken' },
      { group: 'props', name: 'ck-sword' },
    ],
  },
  look: {
    clear: 0xb9def4, fog: { color: 0xe1f4ff, near: 10, far: 22 }, exposure: 1.15,
    sun: { color: 0xfff4da, intensity: 2.22, position: [-4, 7, 2] },
    rim: { color: 0xb4e7ff, intensity: .86, position: [4, 4, -5] },
    sky: { top: 0xe6f5ff, ground: 0xabcde4, intensity: 1.52 },
    tileTops: [0xf7fbff, 0xd4eeff, 0xe6f8ff], edge: 0x4888ac,
    reveal: 0xffdf88, mist: 0xe1f4ff, rock: 0x347b9f,
    kitAtFlag: [-.14, .18], walk: { tileSeconds: .28, stride: .393 },
    frame: {
      wide: { side: 1.6, rowScale: .86, rowPad: 1.9, floor: 4.1, lookZ: -.34 },
      narrow: { side: 1, rowScale: .85, rowPad: 1.7, floor: 3.7, lookZ: -.34 },
    },
  },
  props: [],
};

// A hold previews the planned insertion, not the previous attempt's last
// position. Never promise a walk through a wall the plan hasn't opened.
export function frostPreview(board: Board, prefix: readonly FrostProgramItem[], move: string, count: number) {
  let state = startState(board);
  for (const item of prefix) {
    const key = typeof item === 'string' ? item : item.tap;
    const times = typeof item === 'string' ? 1 : item.times;
    for (let i = 0; i < times; i++) {
      const next = tap(board, state, key);
      if (next.state.won || next.state.bumps > state.bumps) return [];
      state = next.state;
    }
  }
  const path: Point[] = [];
  for (const point of ghostPath(state.at, move, count, board.width, board.height)) {
    if (board.tile(point) === 'guardian' && !state.clearedGuardians.includes(`${point.x},${point.y}`)) break;
    path.push(point);
    if (board.tile(point) === 'flag') break;
  }
  return path;
}

export function frostPicture(board: Board, state: State, heading: StageDirection, run: number,
  preview: readonly Point[], beat?: { at: Point; start: number }): StagePicture {
  return {
    at: state.at, spawn: board.start, run, bumpBeat: state.bumps, won: state.won,
    facing: !state.taps && !beat && board.start.x > board.flag.x ? 'left' : heading,
    pose: state.won ? 'cheer' : beat ? 'sword' : 'idle',
    walked: preview.map(p => `${p.x},${p.y}`),
    cells: Array.from({ length: board.height }, (_, y) => Array.from({ length: board.width }, (_, x) => {
      const kind = board.tile({ x, y });
      if (kind === 'guardian') return { tile: true, ice: {
        broken: state.clearedGuardians.includes(`${x},${y}`),
        start: beat?.at.x === x && beat.at.y === y ? beat.start : undefined,
      } };
      return { tile: true, flag: kind === 'flag' };
    })),
  };
}
