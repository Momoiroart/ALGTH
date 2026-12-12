import type { Board, State } from './rules';
import type { StagePicture, StageDirection } from '../../stage-kit/types';
import type { StageTheme } from '../../stage-kit/stageScene';
import { CAMP_THEME } from './campStage';

export const COURTYARD_THEME: StageTheme = {
  id: 'ck-courtyard',
  kit: CAMP_THEME.kit, flag: CAMP_THEME.flag, flagCloth: CAMP_THEME.flagCloth,
  // Internal fit sample from the indexed W4 local kit. Art replaces the GLB before release.
  block: { group: 'props', name: 'ck-courtyard-block' },
  look: {
    clear: 0x465c56, fog: { color: 0x779184, near: 12, far: 26 }, exposure: 1.08,
    sun: { color: 0xffdfac, intensity: 2.35, position: [-4, 7, 3] },
    rim: { color: 0xffbc74, intensity: .74, position: [3, 4, -5] },
    sky: { top: 0xe9eedc, ground: 0xcf9455, intensity: 1.46 },
    tileTops: [0xe2d1aa, 0xddcba2, 0xe8d9b5], edge: 0x877461,
    rock: 0x786c5c, mist: 0xbccfbf, reveal: 0xffb35a,
    kitAtFlag: [-.18, .18], walk: { tileSeconds: .27, stride: .393 },
    frame: {
      wide: { side: 1.6, rowScale: 1, rowPad: 2, floor: 3.8, lookZ: -.22 },
      narrow: { side: 1, rowScale: 1, rowPad: 2, floor: 3.5, lookZ: -.1 },
    },
  },
  // The straight lane ends at its flag. A detached arch or lantern would imply a second exit.
  props: [],
};

// Every L4 bridge has a single adjacent source to its west. Preserve that stable
// pair even when the scene loads after Play or a second crate has fallen.
export function courtyardPicture(board: Board, state: State, facing: StageDirection, run: number, push?: { x: number; start: number }): StagePicture {
  return {
    at: state.at, run, facing, bumpBeat: state.bumps, walked: [], won: state.won,
    pose: state.won ? 'cheer' : push ? 'push' : 'idle',
    cells: Array.from({ length: board.height }, (_, y) =>
      Array.from({ length: board.width }, (_, x) => {
        const tile = board.tile({ x, y });
        if (tile === 'gap' || tile === 'pit') return {
          tile: false, bridge: { pit: tile === 'pit', filled: state.filledGaps.includes(`${x},${y}`), start: push?.x === x ? push.start : undefined },
        };
        return { tile: true, flag: tile === 'flag' };
      })),
  };
}
