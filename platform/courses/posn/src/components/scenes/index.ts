// The game slot (the Owner, 9 Oct 21:50: every module gets its own game that suits its topic). GameStage is the shared
// frame: the round, the loop check, the message, the path of rounds and the far goal, with the no-leak rules (a value is
// never shown before the child writes it; a mark says fits or look again, never the right value). A module fills the
// frame's scene with its own characters and moves, from these props only, and gives the marker that walks the path.
// Loops: the slimes (SlimeScene). Nested loops: the garden rows (GardenScene). Arrays and strings: the letter train
// (TrainScene). The next modules add theirs here, one at a time.
import type { ComponentType, ReactNode } from 'react';
import type { Cue } from '@algorithmics/course-sdk';
import type { PlayerCopy } from '../../copy.ts';
import type { Locale } from '../../types.ts';
import type { CellView, StageCell, StageRecipe } from '../../stage/model.ts';
import { shapeOf, type SceneModel, type SceneShape } from '../../stage/scene.ts';
import type { BeatPhase } from './beat.ts';
import type { FriendState } from '@algorithmics/lantern-art/friendState';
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
  /** Chooses a round without moving focus: the arrow keys on a scene's own stones (Relief 12:06). */
  onChoose: (row: number, col: number) => void;
  /** The frame's handle on a round's stone (it pops the one just walked), for a scene with its own tracker (ownTrack). */
  stoneRef: (row: number) => (node: HTMLButtonElement | null) => void;
  /**
   * The engine's model (stage/scene.ts): the child's committed rounds, Mok, the goal, holders, the tray and the line. A new
   * scene reads this and the primitives (primitives.tsx), never the run; the props above stay for today's three scenes.
   */
  model: SceneModel;
  /**
   * The chosen box's beat (beat.ts Director): highlight, act (the neutral act: the same for any value), react (the
   * verdict), idle. A scene animates it with CSS on data-beat; a fits/look act belongs on react, never on act.
   */
  phase: BeatPhase;
  /** The neutral act playing (world.ts actOf: step, outer, work), null when idle. */
  act?: string | null;
  /** The verdict shown from react on: fits, look, soft-saved or soft-pattern; null before react. */
  verdict?: string | null;
  /** The phone's pinned copy: plays the beat without sound and without effects that start outside the scene. */
  quiet?: boolean;
  /** The box whose commit is playing (the focus may have moved on) and its table cell's element id, null when idle. */
  commit?: { row: number; col: number; cellId: string } | null;
  /** The learner's own explorer (decorative); undefined draws no stand-in. */
  explorer?: ReactNode;
  /** "Run my answers" (the Owner 13:35): the round the run is on, while it runs (a 3D island re-plays it); null otherwise. */
  replay?: number | null;
  /** The chosen round's settled views (one per column: its mark) and which boxes have settled (a box being typed has not). */
  views?: readonly CellView[];
  settled?: (column: number) => boolean;
  /** A saved pass on this visit (its hand-in number; 0 for none): a 3D island plays its finale once per pass. */
  finale?: number;
  /** Rounds the child finished right on this visit (it grows at that round's react): the scene's characters cheer. */
  cheer?: number;
  /** The lesson's goal is reached (the jump's answer is right): the big celebration, with `ended`. */
  won?: boolean;
  /** A saved pass whose right hand-in is on the sheet (this visit or an earlier one): Lite shows the scene finished, still. */
  finished?: boolean;
  /** The scene's friend state (Student v2 P2), sent under the new look only: undefined keeps the old look's scene. */
  friend?: FriendState;
}
export interface GameScene {
  Scene: ComponentType<GameSceneProps>;
  /** The marker that walks the path of rounds, happy once its round fits. */
  Marker: ComponentType<{ happy: boolean }>;
  /** The module's own sounds (the Owner, 9 Oct 18:36: each game suits its topic): a value that fits, a finished round. */
  fitsCue?: Cue; roundCue?: Cue;
  /** The scene draws the rounds itself (the slimes' stones): the frame shows no second path (brief B5), only the far goal. */
  ownTrack?: boolean;
  /** Drawn afresh for each chosen round (the slimes drop in again); a scene that animates only what changes leaves it off. */
  freshPerRound?: boolean;
}

const slimes: GameScene = { Scene: SlimeScene, Marker: SlimeMarker, ownTrack: true, roundCue: 'slimeRound' };
const garden: GameScene = { Scene: GardenScene, Marker: GardenMarker, ownTrack: true, fitsCue: 'seed', roundCue: 'row' };
// A fitting box beeps like a detector (the Owner 20:5x); the train whistles as it leaves a stop (TrainScene); a finished
// round clacks on.
const train: GameScene = { Scene: TrainScene, Marker: TrainMarker, fitsCue: 'beep', roundCue: 'clack' };
const scenes: Record<string, GameScene> = { 'posn-loops': slimes, 'posn-nested-loops': garden, 'posn-arrays-strings': train };

/** A module without its own island yet gets the scene for its recipe's shape (brief R1: chosen by shape). */
const byShape: Record<SceneShape, GameScene> = { track: slimes, grid: garden, pointer: train };

/** The module's island scene, else the one for the recipe's shape (a new course needs no entry here to get a game). */
export const sceneFor = (module: string | undefined, recipe?: StageRecipe): GameScene =>
  (module && scenes[module]) || (recipe ? byShape[shapeOf(recipe)] : slimes);
