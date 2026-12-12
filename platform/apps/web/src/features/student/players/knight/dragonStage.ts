import type { StageTheme } from '../../stage-kit/stageScene';
import type { StageDirection, StagePicture } from '../../stage-kit/types';
import { CAMP_THEME } from './campStage';
import { pointKey, startState, tap, type Board, type Point, type State, type Tap } from './rules';
import type { FrostProgramItem } from './tasks-frost';

export const DRAGON_THEME: StageTheme = {
  id: 'ck-dragon-tower',
  kit: CAMP_THEME.kit, flag: CAMP_THEME.flag, flagCloth: CAMP_THEME.flagCloth,
  step: { group: 'props', name: 'ck-route-step' },
  tower: {
    dragon: { group: 'characters', name: 'ck-lantern-dragon' },
    tower: { group: 'props', name: 'ck-dragon-tower' },
    torch: { group: 'props', name: 'ck-fire-torch' },
    hearth: { group: 'props', name: 'art-007-camp-lantern' },
  },
  look: {
    clear: 0xbc6160, fog: { color: 0xffb577, near: 10, far: 25 }, exposure: 1.14,
    sun: { color: 0xffe6c2, intensity: 2.5, position: [-4, 7, 4] },
    rim: { color: 0xffae5b, intensity: 1.5, position: [4, 4, -5] },
    sky: { top: 0xe1dbff, ground: 0xb8686a, intensity: 1.35 },
    tileTops: [0xe2b099, 0xf4c894, 0xffd4a8], edge: 0x6d4561,
    reveal: 0xffde79, mist: 0xffc989, rock: 0x4d466b,
    kitAtFlag: [-.29, .2], walk: { tileSeconds: .28, stride: .393 },
    frame: {
      wide: { side: 1.6, rowScale: .88, rowPad: 3.25, floor: 4.9, lookZ: -.5 },
      narrow: { side: 1, rowScale: .84, rowPad: 3.15, floor: 4.35, lookZ: -.5 },
    },
  },
  grassTop: 0xffe499,
  props: [
    { group: 'props', name: 'ck-castle-wall', place: ({ rows }) => ({ x: 0, y: -.91, z: -rows / 2 - .62, size: 1.85 }) },
    { group: 'props', name: 'ck-boulders-b', format: 'gltf', place: ({ rows, cols }) => ({ x: -cols / 2, y: -.92, z: rows / 2 + .58, size: 1.24 }) },
  ],
};

// Only the finale uses X for a hearth. Other X boards keep the team's
// playable GridBoard until a fire-crab model has been approved.
export function usesTowerScene(board: Board) {
  return board.crabs.length === 0 || board.requiresTorchTargets === true;
}

export function dragonPicture(board: Board, state: State, heading: StageDirection, run: number,
  preview: readonly Point[], beat?: { at: Point; start: number }): StagePicture {
  const finale = !!board.requiresTorchTargets;
  const west = board.start.x > board.flag.x;
  return {
    at: state.at, spawn: board.start, run, bumpBeat: state.bumps, won: state.won,
    facing: state.won ? 'down' : !state.taps && !beat && west ? 'left' : heading,
    pose: state.won ? 'cheer' : 'idle',
    tower: { flag: board.flag, finale, beat },
    walked: preview.map(pointKey),
    cells: Array.from({ length: board.height }, (_, y) => Array.from({ length: board.width }, (_, x) => {
      const point = { x, y }, kind = board.tile(point);
      if (kind === 'gap') return { tile: false };
      if (kind === 'crab' && finale) {
        const lit = state.scared.includes(pointKey(point));
        return { tile: true, hearth: { lit }, ground: lit ? 'grass' as const : undefined };
      }
      return { tile: true, flag: kind === 'flag', haze: kind === 'flag' && finale && state.scared.length < board.crabs.length };
    })),
  };
}

// A queued Torch may have opened a path. Use the same rules as Play instead
// of extending footprints blindly through an obstacle or past the flag.
export function dragonPreview(board: Board, prefix: readonly FrostProgramItem[], move: Tap, count: number) {
  let state = startState(board);
  for (const item of prefix) {
    const action = typeof item === 'string' ? item : item.tap;
    for (let i = 0; i < (typeof item === 'string' ? 1 : item.times); i++) {
      const next = tap(board, state, action);
      if (next.state.won || (next.outcome.kind !== 'moved' && next.outcome.kind !== 'scared-crab')) return [];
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
