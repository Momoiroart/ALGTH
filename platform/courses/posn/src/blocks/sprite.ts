// HKICO sprite stage (H0 part 2): Scratch-style motion, looks and pen blocks (our own Blockly definitions, English
// words, no Scratch branding), and runSprite, which runs a program on the 480×360 stage with Scratch's rules: (0, 0)
// is the centre, y goes up, direction 90 points right and 0 points up. It is the answer oracle for sprite questions.
import * as BlocklyCore from 'blockly/core';
import { javascriptGenerator, Order } from 'blockly/javascript';
import { runBlocks, traceBlocks, type BlockProgram, type BlockRun, type BlockStep } from './run.ts';

// Node (the lesson build script) loads Blockly's CommonJS build, which keeps everything on default (as run.ts).
const Blockly = (BlocklyCore as unknown as { default?: typeof BlocklyCore }).default ?? BlocklyCore;
const MOTION = '#4c97ff', LOOKS = '#9966ff', PEN = '#0fbd8c';
const statement = (type: string, message0: string, names: string[], colour: string, check: string | null = 'Number') => ({
  type, message0, colour, previousStatement: null, nextStatement: null, inputsInline: true,
  args0: names.map(name => ({ type: 'input_value', name, check })),
});
const reporter = (type: string, message0: string) => ({ type, message0, colour: MOTION, output: 'Number' });

Blockly.common.defineBlocksWithJsonArray([
  statement('sprite_move', 'move %1 steps', ['STEPS'], MOTION),
  statement('sprite_turn_right', 'turn right %1 degrees', ['DEGREES'], MOTION),
  statement('sprite_turn_left', 'turn left %1 degrees', ['DEGREES'], MOTION),
  statement('sprite_go_to', 'go to x: %1 y: %2', ['X', 'Y'], MOTION),
  statement('sprite_point', 'point in direction %1', ['DIRECTION'], MOTION),
  statement('sprite_change_x', 'change x by %1', ['DX'], MOTION),
  statement('sprite_change_y', 'change y by %1', ['DY'], MOTION),
  statement('sprite_say', 'say %1', ['MESSAGE'], LOOKS, null),
  statement('sprite_pen_down', 'pen down', [], PEN),
  statement('sprite_pen_up', 'pen up', [], PEN),
  reporter('sprite_x', 'x position'),
  reporter('sprite_y', 'y position'),
  reporter('sprite_direction', 'direction'),
]);

const calls: Record<string, [string, string[]]> = {
  sprite_move: ['move', ['STEPS']], sprite_turn_right: ['turn', ['DEGREES']], sprite_turn_left: ['turnLeft', ['DEGREES']],
  sprite_go_to: ['goTo', ['X', 'Y']], sprite_point: ['point', ['DIRECTION']], sprite_change_x: ['changeX', ['DX']],
  sprite_change_y: ['changeY', ['DY']], sprite_say: ['say', ['MESSAGE']], sprite_pen_down: ['penDown', []], sprite_pen_up: ['penUp', []],
};
for (const [type, [call, names]] of Object.entries(calls)) {
  javascriptGenerator.forBlock[type] = (block, generator) =>
    `window.sprite.${call}(${names.map(name => generator.valueToCode(block, name, Order.NONE) || (name === 'MESSAGE' ? "''" : '0')).join(', ')});\n`;
}
for (const [type, call] of [['sprite_x', 'x'], ['sprite_y', 'y'], ['sprite_direction', 'direction']]) {
  javascriptGenerator.forBlock[type] = () => [`window.sprite.${call}()`, Order.FUNCTION_CALL];
}

export type Point = [x: number, y: number];
export interface Sprite { x: number; y: number; direction: number; saying: string }
/** The run, the sprite where it stopped, everything it said, each pen stroke (pen down to pen up) as points, and its walks
 * (the places it went, pen or not; a go to jumps and starts a new walk). */
export interface SpriteRun extends BlockRun { sprite: Sprite; said: string[]; strokes: Point[][]; walks: Point[][] }

// Scratch's limitPrecision: a coordinate within 1e-9 of a whole number is that number (move 10 at 90 is x 10, not 9.99…).
const tidy = (value: number) => Math.abs(value - Math.round(value)) < 1e-9 ? Math.round(value) : value;
// Scratch keeps a direction in -179..180.
const wrap = (direction: number) => direction - Math.floor((direction + 179) / 360) * 360;
// Scratch reads a number argument as 0 when it is not a number.
const number = (value: unknown) => Number(value) || 0;

/** Runs a sprite program from (0, 0) pointing right, with `input` as the answers to its prompts.
 * shortcut: no stage fence (Scratch keeps a costume partly on stage), so lessons keep their sprites inside ±240/±180;
 * add a fence if a question ever sends the sprite off the stage. */
export function runSprite(program: BlockProgram, input: readonly string[] = []): SpriteRun {
  const { api, sprite, said, strokes, walks } = stage();
  const run = runBlocks(program, input, { sprite: api });
  const tidied = (lines: Point[][]) => lines.map(line => line.map(([x, y]): Point => [tidy(x), tidy(y)]));
  return { ...run, said, sprite: { ...sprite, x: tidy(sprite.x), y: tidy(sprite.y) }, strokes: tidied(strokes), walks: tidied(walks) };
}

/** The block runner's states for a sprite program: each shows x position, y position and direction, and the output is
 * everything the sprite has said. */
export function traceSprite(program: BlockProgram, input: readonly string[] = []): BlockStep[] {
  const { api, said } = stage();
  return traceBlocks(program, input, { extra: { sprite: api }, printed: said, watch: () => ({ 'x position': api.x(), 'y position': api.y(), direction: api.direction() }) });
}

/** A fresh stage: the sprite at (0, 0) pointing right, what it said, its pen strokes, and the api its blocks call. */
export function stage() {
  const sprite: Sprite = { x: 0, y: 0, direction: 90, saying: '' };
  const said: string[] = []; const strokes: Point[][] = []; const walks: Point[][] = [[[0, 0]]]; let pen = false;
  const moveTo = (x: number, y: number, jump = false) => {
    sprite.x = x; sprite.y = y; if (pen) strokes.at(-1)!.push([x, y]);
    if (jump) walks.push([[x, y]]); else walks.at(-1)!.push([x, y]);
  };
  const api = {
    move: (steps: unknown) => {
      const radians = (90 - sprite.direction) * Math.PI / 180;
      moveTo(sprite.x + number(steps) * Math.cos(radians), sprite.y + number(steps) * Math.sin(radians));
    },
    turn: (degrees: unknown) => { sprite.direction = wrap(sprite.direction + number(degrees)); },
    turnLeft: (degrees: unknown) => { sprite.direction = wrap(sprite.direction - number(degrees)); },
    point: (direction: unknown) => { sprite.direction = wrap(number(direction)); },
    goTo: (x: unknown, y: unknown) => moveTo(number(x), number(y), true),
    changeX: (dx: unknown) => moveTo(sprite.x + number(dx), sprite.y),
    changeY: (dy: unknown) => moveTo(sprite.x, sprite.y + number(dy)),
    say: (message: unknown) => { sprite.saying = String(message); said.push(sprite.saying); },
    penDown: () => { if (!pen) strokes.push([[sprite.x, sprite.y]]); pen = true; },
    penUp: () => { pen = false; },
    x: () => tidy(sprite.x), y: () => tidy(sprite.y), direction: () => sprite.direction,
  };
  return { api, sprite, said, strokes, walks };
}
