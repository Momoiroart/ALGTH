import type { Board, Point, State } from './rules';
import type { StageDirection, StagePicture } from '../../stage-kit/types';
import type { StageTheme } from '../../stage-kit/stageScene';
import { COURTYARD_THEME, courtyardPicture } from './courtyardStage';

export const GUARDIAN_THEME: StageTheme = {
  ...COURTYARD_THEME,
  id: 'ck-guardians',
  guardians: {
    actor: { group: 'characters', name: 'ck-stone-guardian' },
    token: { group: 'props', name: 'ck-sword' },
    pads: { group: 'props', name: 'ck-guardian-steps' },
  },
  rocks: [{ group: 'props', name: 'ck-boulders-b', format: 'gltf' }],
  look: {
    ...COURTYARD_THEME.look,
    clear: 0x512d40, fog: { color: 0x804755, near: 11, far: 26 }, exposure: 1.15,
    tileTops: [0xeac18a, 0xf3ce91, 0xe7ae72], edge: 0x884a47,
    sun: { color: 0xffead3, intensity: 2.32, position: [-3, 6, 4] },
    rim: { color: 0xff8a49, intensity: 1.18, position: [4, 4, -5] },
    sky: { top: 0xffe8da, ground: 0x88534a, intensity: 1.4 },
    mist: 0xffd88a,
  },
  // Keep only real obstacles and the rubble they leave. Side rocks could be mistaken for a blocked turn.
  props: [],
};

export type GuardianBeat = { at: Point; start: number };

export function towardGuardian(from: Point, to: Point): StageDirection {
  if (to.x !== from.x) return to.x > from.x ? 'right' : 'left';
  return to.y > from.y ? 'down' : 'up';
}

export function guardianPicture(board: Board, state: State, heading: StageDirection, run: number,
  push?: { x: number; start: number }, beat?: GuardianBeat): StagePicture {
  // L5 keeps the same bridge pairs as L4 in steps 7–9, and adds real
  // two-row paths in steps 4–6. Always use the target chosen by tap().
  const base = courtyardPicture(board, state, heading, run, push);
  const locked = state.clearedGuardians.length < board.guardians.length;
  return {
    ...base, pose: beat ? 'sword' : base.pose,
    cells: base.cells.map((row, y) => row.map((cell, x) => {
      const kind = board.tile({ x, y });
      if (kind === 'rock') return { tile: true, rock: true };
      if (kind === 'flag') return { ...cell, haze: locked };
      if (kind !== 'guardian') return cell;
      const start = beat?.at.x === x && beat.at.y === y ? beat.start : undefined;
      return { tile: true, guardian: { cleared: state.clearedGuardians.includes(`${x},${y}`), start } };
    })),
  };
}
