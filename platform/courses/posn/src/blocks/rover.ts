// Mars Academy (Owner #10114/#10118, #11811): the Rover's grid blocks on the shared block engine. The program is Blockly's
// own JSON save; runBlocks (run.ts, unchanged) runs it with `window.rover`, as the Scratch look runs `window.sprite`.
// Only the stack under "when flag clicked" runs, so a loose block on the workspace never moves the Rover. Moves are on a
// grid of path tiles: the Rover stops where the program took it, or at the first tile it could not drive onto.
import * as BlocklyCore from 'blockly/core';
import { javascriptGenerator } from 'blockly/javascript';
import { runBlocks, type BlockProgram } from './run.ts';

const Blockly = (BlocklyCore as unknown as { default?: typeof BlocklyCore }).default ?? BlocklyCore;

export type RoverBlock = 'rover_flag' | 'rover_forward' | 'rover_left' | 'rover_right' | 'rover_drop';
/** The Scratch palette roles: events yellow, motion blue, the action rust (A Basecamp). */
export const ROVER_COLOURS = { events: '#ffbf00', motion: '#4c97ff', action: '#c25b35' } as const;
/** Block words per locale: the block definitions take them at define time (defineRoverBlocks). */
export const ROVER_WORDS = {
  en: { rover_flag: 'when %1 clicked', rover_forward: '%1 drive forward 1', rover_left: '%1 turn left', rover_right: '%1 turn right', rover_drop: '%1 drop battery' },
  th: { rover_flag: 'เมื่อคลิก %1', rover_forward: '%1 เดินหน้า 1 ช่อง', rover_left: '%1 เลี้ยวซ้าย', rover_right: '%1 เลี้ยวขวา', rover_drop: '%1 วางแบตเตอรี่' },
} as const satisfies Record<'en' | 'th', Record<RoverBlock, string>>;

const svg = (body: string) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${body}</svg>`);
const arrow = (d: string) => svg(`<path d="${d}" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`);
export const ROVER_ICONS: Record<RoverBlock, string> = {
  rover_flag: svg('<path d="M6 3v18" stroke="#2e7d32" stroke-width="2.6" stroke-linecap="round"/><path d="M6 4h11l-2.5 4L17 12H6z" fill="#4cbf56" stroke="#2e7d32" stroke-width="1.4" stroke-linejoin="round"/>'),
  rover_forward: arrow('M12 20V5M6 11l6-6 6 6'),
  rover_left: arrow('M18 20v-7a5 5 0 0 0-5-5H5M9 4L5 8l4 4'),
  rover_right: arrow('M6 20v-7a5 5 0 0 1 5-5h8M15 4l4 4-4 4'),
  rover_drop: svg('<rect x="7" y="5" width="10" height="15" rx="2" fill="#c9e7f0" stroke="#fff" stroke-width="2"/><rect x="10" y="2.5" width="4" height="3" rx="1" fill="#fff"/><path d="M12 9l-2 4h4l-2 4" stroke="#2f6f84" stroke-width="1.8" fill="none" stroke-linejoin="round"/>'),
};

let defined: 'en' | 'th' | null = null;
/** Defines (or redefines, on a language change) the Rover blocks; their words are the lesson's language. */
export function defineRoverBlocks(locale: 'en' | 'th' = 'en') {
  if (defined === locale) return;
  const words = ROVER_WORDS[locale];
  const icon = (type: RoverBlock, size = 22) => ({ type: 'field_image', src: ROVER_ICONS[type], width: size, height: size, alt: '' });
  const step = (type: RoverBlock, colour: string) => ({ type, message0: words[type], args0: [icon(type)], previousStatement: null, nextStatement: null, colour });
  Blockly.common.defineBlocksWithJsonArray([
    { type: 'rover_flag', message0: words.rover_flag, args0: [{ ...icon('rover_flag', 26), alt: locale === 'th' ? 'ธงเขียว' : 'green flag' }], nextStatement: null, colour: ROVER_COLOURS.events, hat: 'cap' },
    step('rover_forward', ROVER_COLOURS.motion), step('rover_left', ROVER_COLOURS.motion), step('rover_right', ROVER_COLOURS.motion),
    step('rover_drop', ROVER_COLOURS.action),
  ]);
  defined = locale;
}
defineRoverBlocks('en');

const calls: Record<Exclude<RoverBlock, 'rover_flag'>, string> = { rover_forward: 'forward', rover_left: 'left', rover_right: 'right', rover_drop: 'drop' };
for (const [type, call] of Object.entries(calls)) javascriptGenerator.forBlock[type] = () => `window.rover.${call}();\n`;
// The hat block starts its stack; the run keeps only flag stacks (flagStacks).
javascriptGenerator.forBlock.rover_flag = () => '';

export type Facing = 'n' | 'e' | 's' | 'w';
/** A grid cell: x to the right, y away from the camera (north). */
export type Cell = readonly [x: number, y: number];
/** docks: where a battery may go (the build mission has two; any one passes). */
export interface RoverMap { tiles: readonly Cell[]; start: Cell; facing: Facing; docks: readonly Cell[] }
export type RoverStep = { at: Cell; facing: Facing; did: 'start' | 'forward' | 'left' | 'right' | 'drop' | 'bump' };
export type RoverMiss = 'no-flag' | 'off-path' | 'not-at-dock' | 'no-drop' | 'dropped-early' | 'too-many' | 'error';
export interface RoverRun { steps: RoverStep[]; end: Cell; facing: Facing; dropped: Cell | null; passed: boolean; miss: RoverMiss | null; blocks: number; error?: string }

const AHEAD: Record<Facing, Cell> = { n: [0, 1], e: [1, 0], s: [0, -1], w: [-1, 0] };
const LEFT: Record<Facing, Facing> = { n: 'w', w: 's', s: 'e', e: 'n' };
const RIGHT: Record<Facing, Facing> = { n: 'e', e: 's', s: 'w', w: 'n' };
const same = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];

type SavedBlock = { type: string; next?: { block?: SavedBlock }; [key: string]: unknown };
/** The program with only the stacks that start with the green flag (a loose block never runs), and how many blocks those use. */
export function flagStacks(program: BlockProgram): { program: BlockProgram; blocks: number; flags: number } {
  const all = ((program as { blocks?: { blocks?: SavedBlock[] } }).blocks?.blocks ?? []);
  const kept = all.filter(block => block?.type === 'rover_flag');
  let blocks = 0;
  for (const top of kept) for (let b: SavedBlock | undefined = top; b; b = b.next?.block) blocks++;
  return { program: { ...(program as object), blocks: { languageVersion: 0, blocks: kept } } as BlockProgram, blocks, flags: kept.length };
}

/** Runs a Rover program on a map. Passed: it ends on a dock and drops the battery there, within `maxBlocks`. */
export function runRover(program: BlockProgram, map: RoverMap, maxBlocks = Infinity): RoverRun {
  const { program: flagged, blocks, flags } = flagStacks(program);
  let at: Cell = map.start, facing = map.facing, dropped: Cell | null = null, bumped = false, early = false;
  const steps: RoverStep[] = [{ at, facing, did: 'start' }];
  const onDock = (cell: Cell) => map.docks.some(dock => same(dock, cell));
  const onPath = (cell: Cell) => map.tiles.some(tile => same(tile, cell)) || onDock(cell);
  const rover = {
    forward: () => {
      if (bumped || dropped) return;
      const next: Cell = [at[0] + AHEAD[facing][0], at[1] + AHEAD[facing][1]];
      if (!onPath(next)) { bumped = true; steps.push({ at, facing, did: 'bump' }); return; }
      at = next; steps.push({ at, facing, did: 'forward' });
    },
    left: () => { if (bumped || dropped) return; facing = LEFT[facing]; steps.push({ at, facing, did: 'left' }); },
    right: () => { if (bumped || dropped) return; facing = RIGHT[facing]; steps.push({ at, facing, did: 'right' }); },
    drop: () => {
      if (bumped || dropped) return;
      if (!onDock(at)) early = true;
      dropped = at; steps.push({ at, facing, did: 'drop' });
    },
  };
  const base = { steps, end: at, facing, dropped, blocks };
  if (!flags) return { ...base, passed: false, miss: 'no-flag' };
  const run = runBlocks(flagged, [], { rover });
  const result = { ...base, end: at, facing, dropped: dropped as Cell | null };
  if (run.error) return { ...result, passed: false, miss: 'error', error: run.error };
  const miss: RoverMiss | null = bumped ? 'off-path' : early ? 'dropped-early' : !onDock(at) ? 'not-at-dock'
    : !dropped ? 'no-drop' : blocks > maxBlocks ? 'too-many' : null;
  return { ...result, passed: miss === null, miss };
}
