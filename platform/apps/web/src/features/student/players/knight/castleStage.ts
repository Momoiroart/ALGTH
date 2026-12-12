import type { StageDirection, StagePicture } from '../../stage-kit/types';
import type { StageTheme } from '../../stage-kit/stageScene';
import type { CastleAction } from '../../stage-kit/castleMotion';
import { CAMP_THEME } from './campStage';
import { pointKey, startState, tap, type Board, type Point, type State, type Tap } from './rules';
import type { FrostProgramItem } from './tasks-frost';

export const CASTLE_THEME: StageTheme = {
  id: 'ck-castle',
  kit: CAMP_THEME.kit, flag: CAMP_THEME.flag, flagCloth: CAMP_THEME.flagCloth,
  step: { group: 'props', name: 'ck-route-step' },
  castle: {
    key: { group: 'props', name: 'ck-castle-key' },
    door: { group: 'props', name: 'ck-castle-door' },
    wall: { group: 'props', name: 'ck-castle-wall' },
  },
  look: {
    clear: 0xafcfe3, fog: { color: 0xd3e1fb, near: 11, far: 24 }, exposure: 1.14,
    sun: { color: 0xffedca, intensity: 2.1, position: [-3.6, 7, 4] },
    rim: { color: 0xffc679, intensity: 1.35, position: [3, 5, -4] },
    sky: { top: 0xdde6ff, ground: 0x808cc4, intensity: 1.4 },
    tileTops: [0xbcb9da, 0xe0d8ef, 0xb3c4e4], edge: 0x716a98,
    reveal: 0xffdf88, mist: 0xd8e2fc, rock: 0x554ea0,
    kitAtFlag: [-.15, .18], walk: { tileSeconds: .28, stride: .393 },
    frame: {
      wide: { side: 1.6, rowScale: .86, rowPad: 1.9, floor: 4.1, lookZ: -.34 },
      narrow: { side: 1, rowScale: .85, rowPad: 1.7, floor: 3.7, lookZ: -.34 },
    },
  },
  grassTop: 0x90dbbf,
  props: [
    { group: 'props', name: 'ck-castle-arch', place: ({ rows }) => ({ x: 0, y: -.58, z: -rows / 2 - .74, size: 2.05 }) },
    { group: 'props', name: 'art-007-camp-lantern', place: ({ rows }) => ({ x: -1.34, y: -.53, z: -rows / 2 - .56, size: .96 }) },
  ],
};

export type CastleBeat = { at: Point; start: number; action: CastleAction };

export function castlePicture(board: Board, state: State, heading: StageDirection, run: number,
  preview: readonly Point[], beat?: CastleBeat): StagePicture {
  return {
    at: state.at, spawn: board.start, run, bumpBeat: state.bumps, won: state.won,
    facing: !state.taps && !beat && board.start.x > board.flag.x ? 'left' : heading,
    pose: state.won ? 'cheer' : 'idle', castleBeat: beat,
    walked: preview.map(pointKey),
    cells: Array.from({ length: board.height }, (_, y) => Array.from({ length: board.width }, (_, x) => {
      const p = { x, y }, kind = board.tile(p);
      if (kind === 'gap') return { tile: false };
      if (kind === 'key') return { tile: true, castleKey: { taken: state.collectedKeys.includes(pointKey(p)) } };
      if (kind === 'lock') {
        const open = state.openedLocks.includes(pointKey(p));
        const stairs = y > 0 && board.tile({ x, y: y - 1 }) !== 'gap';
        return { tile: true, castleDoor: { open, stairs }, ground: open ? 'grass' as const : undefined };
      }
      return { tile: true, flag: kind === 'flag' };
    })),
  };
}

// Use the actual rules for the prefix and preview. A gap, a closed gate or
// an early win ends the route before the learner commits their drag.
export function castlePreview(board: Board, prefix: readonly FrostProgramItem[], move: Tap, count: number) {
  let state = startState(board);
  for (const item of prefix) {
    const action = typeof item === 'string' ? item : item.tap;
    for (let i = 0; i < (typeof item === 'string' ? 1 : item.times); i++) {
      const next = tap(board, state, action);
      if (next.state.won || next.outcome.kind !== 'moved') return [];
      state = next.state;
    }
  }
  const path: Point[] = [];
  for (let i = 0; i < count; i++) {
    const next = tap(board, state, move);
    if (next.outcome.kind !== 'moved') break;
    state = next.state;
    path.push(state.at);
    if (state.won) break;
  }
  return path;
}
