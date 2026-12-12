// Coding Knight Lesson 3 "The crab cave" on the shared stage kit: the picture the lesson's rules hand to the kit
// (STAGE-ADAPTER-SPEC.md, same shape as campStage/oasisStage). Stage 8 is the representative stage: a lantern lights
// the hidden path, and a crab beside the flag blocks it until Kit stands next to it and raises the torch.
// The rules (rules.ts), stars, saves and XP are unchanged; this module only reads the shown state.
//
// Crab A (CP-CK2a-V2-G2-FINAL), two-clip game rig.
import { caveTasks } from './tasks-cave';
import type { SpriteClip } from '@algorithmics/ui';
import type { StageCellView, StageDirection, StagePicture } from '../../stage-kit/types';
import type { StageTheme } from '../../stage-kit/stageScene';
import { CAMP_THEME, campPose } from './campStage';
import type { Board, Point, State } from './rules';

/**
 * The dark crab cave (#7016 Spider Cave 3 as the style ref): cool blue rock under a low warm lantern, so the lit path
 * and the crab read first.
 */
export const CAVE_THEME: StageTheme = {
  id: 'ck-cave-dark',
  look: {
    clear: 0x1d2433,
    fog: { color: 0x536687, near: 10, far: 22 },
    exposure: 1.05,
    sun: { color: 0x9fb4ff, intensity: 1.65, position: [-4.2, 6.2, -3.4] },
    rim: { color: 0x7fd4ff, intensity: .48, position: [3.4, 3.2, -5.6] },
    sky: { top: 0xd2dafa, ground: 0x675776, intensity: 1.38 },
    tileTops: [0xb5b3bf, 0xbdb9c5, 0xaba9b7],
    edge: 0x474359,
    reveal: 0xffb35a,
    rock: 0x4d5870,
    mist: 0x55607a,
    kitAtFlag: [.08, .3],
    kitAtLantern: [-.32, .28],
  },
  kit: CAMP_THEME.kit,
  flag: CAMP_THEME.flag,
  flagCloth: CAMP_THEME.flagCloth,
  lantern: CAMP_THEME.lantern,
  crab: { group: 'characters', name: 'ck-cave-crab', size: .74, idle: 'Crab_Idle', retreat: 'Crab_TorchRetreat' },
  // The dark tunnel and side rocks are embedded in the painted wall. The flag is the only exit.
  props: [],
};

export const CAVE_STAGE_TASKS: ReadonlySet<string> = new Set(caveTasks.map(task => task.id));

/** The cell a lantern path ends at stays under fog, like the Camp: the flag hazes until a path to it is open. */
function flagHidden(board: Board, shown: State) {
  const { x, y } = board.flag;
  const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: x + dx!, y: y + dy! }))
    .filter(p => p.x >= 0 && p.y >= 0 && p.x < board.width && p.y < board.height && board.tile(p) !== 'gap' && board.tile(p) !== 'rock');
  return near.length > 0 && near.every(p => board.tile(p) === 'hidden' && !board.open(p, shown.lit));
}

export function caveCells(board: Board, shown: State): StageCellView[][] {
  const hideFlag = flagHidden(board, shown);
  return Array.from({ length: board.height }, (_, y) => Array.from({ length: board.width }, (_, x): StageCellView => {
    const p = { x, y }, kind = board.tile(p), id = `${x},${y}`;
    if (kind === 'gap') return { tile: false };
    if (kind === 'pit') return { tile: false, pit: true };
    if (kind === 'hidden') {
      const open = board.open(p, shown.lit);
      return { tile: true, sunk: !open, fog: !open };
    }
    if (kind === 'flag') return { tile: true, flag: true, haze: hideFlag };
    if (kind === 'lantern') return { tile: true, lantern: { lit: shown.lit.includes(id) } };
    if (kind === 'crab') return { tile: true, crab: { scared: shown.scared.includes(id) } };
    return { tile: true, rock: kind === 'rock' };
  }));
}

export function cavePicture(args: { board: Board; shown: State; clip: SpriteClip; walked: readonly string[]; run: number; bumpBeat: number; facing?: StageDirection; bumped: boolean; litFrom?: Point }): StagePicture {
  return {
    cells: caveCells(args.board, args.shown), at: args.shown.at, facing: args.facing, pose: campPose(args.clip, args.bumped),
    walked: args.walked, run: args.run, bumpBeat: args.bumpBeat, litFrom: args.litFrom, won: args.shown.won,
  };
}
