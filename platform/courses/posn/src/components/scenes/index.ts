// The game slot (the Owner, 9 Oct 21:50: every module gets its own game that suits its topic). GameStage is the shared
// frame: the round, the loop check, the message, the path of rounds and the far goal, with the no-leak rules (a value is
// never shown before the child writes it; a mark says fits or look again, never the right value). A module fills the
// frame's scene with its own characters and moves, from these props only, and gives the marker that walks the path.
// Loops: the slimes (SlimeScene). Nested loops: the garden rows (GardenScene). Arrays and strings: the letter train
// (TrainScene). The next modules add theirs here, one at a time.
import type { ComponentType, KeyboardEvent } from 'react';
import type { Cue } from '@algorithmics/course-sdk';
import type { PlayerCopy } from '../../copy.ts';
import type { Locale } from '../../types.ts';
import type { CellView, StageCell, StageRecipe } from '../../stage/model.ts';
import { GardenMarker, GardenScene } from './GardenScene.tsx';
import { TrainMarker, TrainScene } from './TrainScene.tsx';
import { SlimeMarker, SlimeScene } from './SlimeScene.tsx';

export interface GameSceneProps {
  t: PlayerCopy; locale: Locale; recipe: StageRecipe;
  /** The child's own rows (examples first): a scene draws only what the child wrote, never the computer's run. */
  rows: readonly (readonly string[])[];
  /** The code as printed (one line each): a scene may draw what the code itself shows, such as an array's letters. */
  code: readonly string[];
  /** The variables, in the order they appear, and each one's value at the chosen cell ('' while unwritten). */
  names: readonly string[]; at: (name: string) => string;
  /** The chosen round (an index into the rows, examples first) and column; examples are given, never picked. */
  row: number; col: number; example: number;
  /** The variable being written (an index into names, -1 for none), its unit and its settled view (filled sum, mark). */
  target: number; current: StageCell; view: CellView | undefined;
  /** What the settled value changed (+3, -1, 0) when it fits; where a copied value comes from (an index into names). */
  change: number | null; source: number; now: string;
  /** The loop is over (the characters cheer). */
  ended: boolean;
  /** A box the stage cannot check: saved (any value) or fits the child's own pattern; the cheer's words say which. */
  soft: 'saved' | 'pattern' | null;
  /** Each round the child has walked (every checked value in it fits): the journey's done stones. */
  walked: readonly boolean[];
  /** The loop's check with the child's values, and whether it holds (null until it can be worked out): the journey's gate. */
  gate: { text: string; holds: boolean | null } | null;
  roundOf: (row: number) => string;
  onPick: (row: number, col: number) => void;
  /** For a scene with its own round tracker (ownTrack): the frame's arrow-key step and the pop on a finished round. */
  onStep: (event: KeyboardEvent, row: number) => void;
  stoneRef: (row: number) => (node: HTMLButtonElement | null) => void;
}
export interface GameScene {
  Scene: ComponentType<GameSceneProps>;
  /** The marker that walks the path of rounds, happy once its round fits. */
  Marker: ComponentType<{ happy: boolean }>;
  /** The module's own sounds (the Owner, 9 Oct 18:36: each game suits its topic): a value that fits, a finished round. */
  fitsCue?: Cue; roundCue?: Cue;
  /** The scene draws the rounds itself (the slimes' stones): the frame shows no second path (brief B5), only the far goal. */
  ownTrack?: boolean;
}

const slimes: GameScene = { Scene: SlimeScene, Marker: SlimeMarker, ownTrack: true };
const garden: GameScene = { Scene: GardenScene, Marker: GardenMarker, fitsCue: 'seed', roundCue: 'row' };
const train: GameScene = { Scene: TrainScene, Marker: TrainMarker, fitsCue: 'clack', roundCue: 'whistle' };
const scenes: Record<string, GameScene> = { 'posn-loops': slimes, 'posn-nested-loops': garden, 'posn-arrays-strings': train };

/** The module's scene; a module without its own yet uses the loops scene until its game is built. */
export const sceneFor = (module: string | undefined): GameScene => (module && scenes[module]) || slimes;
