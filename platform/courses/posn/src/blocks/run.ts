// HKICO block engine (H0): a saved Blockly program, the JavaScript Blockly makes from it, what that prints, and the
// program as plain text lines. runBlocks is the answer oracle for block lessons, as CPython is for HKICO Python.
// The print block's window.alert is the output and window.prompt reads the case input: the same calls the paper's
// JavaScript shows. Blocks always use Blockly's English words, like the paper (Owner decision 4, 19 Oct).
import * as BlocklyCore from 'blockly/core';
import 'blockly/blocks';
import * as En from 'blockly/msg/en';
import { javascriptGenerator, Order } from 'blockly/javascript';
import { interpret } from './interpret.ts';

// Node (the lesson build script) loads Blockly's CommonJS build, which keeps everything on default.
const Blockly = (BlocklyCore as unknown as { default?: typeof BlocklyCore }).default ?? BlocklyCore;
Blockly.setLocale(En as unknown as Record<string, string>);

// A plan's gap for the child to fill. It has no type, so it fits a number input too (a text "___" breaks a rendered
// workspace's connection check), and a program that still has one stops with this message.
Blockly.common.defineBlocksWithJsonArray([{ type: 'blank', message0: '___', output: null, colour: '#9e9e9e' }]);
javascriptGenerator.forBlock.blank = () => ["(() => { throw new Error('Fill in every ___ first.'); })()", Order.FUNCTION_CALL];

/** Blockly's JSON save (serialization.workspaces.save). */
export type BlockProgram = Parameters<typeof BlocklyCore.serialization.workspaces.load>[0];
export interface BlockRun { code: string; output: string[]; error?: string }
/** The state before each block runs (as the Python line runner's PyRunnerStep): the blockText line, the variables that have a
 * value (text in double quotes) and everything printed so far; the last step (line 0) is the end. */
export interface BlockStep { line: number; vars: Record<string, string>; out: string }

const LOOP_LIMIT = 10_000;

function withWorkspace<T>(program: BlockProgram, use: (workspace: BlocklyCore.Workspace) => T): T {
  const workspace = new Blockly.Workspace();
  try {
    Blockly.serialization.workspaces.load(program, workspace);
    return use(workspace);
  } finally {
    workspace.dispose();
  }
}

/** `at` collects each statement block's blockText line, from the same workspace (loaded blocks get fresh ids); `shown` maps
 * each variable's name in the JavaScript to the name the blocks show ("my score" is my_score in the code). */
function generate(program: BlockProgram, trap: string, prefix = '', at?: Map<string, number>, shown?: Map<string, string>) {
  const before = [javascriptGenerator.INFINITE_LOOP_TRAP, javascriptGenerator.STATEMENT_PREFIX] as const;
  javascriptGenerator.INFINITE_LOOP_TRAP = trap;
  javascriptGenerator.STATEMENT_PREFIX = prefix || null;
  try {
    return withWorkspace(program, workspace => {
      if (at) workspaceLines(workspace, at);
      const js = javascriptGenerator.workspaceToCode(workspace);
      // The generator's own name table, refilled as its init fills it, so each name matches the code it just wrote.
      const names = javascriptGenerator.nameDB_;
      if (shown && names) {
        names.setVariableMap(workspace.getVariableMap()); names.populateVariables(workspace);
        for (const variable of workspace.getVariableMap().getAllVariables()) shown.set(names.getName(variable.getId(), Blockly.Names.NameType.VARIABLE), variable.getName());
        names.reset();
      }
      return js;
    });
  } finally {
    [javascriptGenerator.INFINITE_LOOP_TRAP, javascriptGenerator.STATEMENT_PREFIX] = before;
  }
}

/** The JavaScript Blockly shows for the program. */
export const blockCode = (program: BlockProgram) => generate(program, '');

/** Runs the program with `input` as the answers to its prompts, in order. `extra` adds what other blocks call on
 * `window` (the sprite stage's `window.sprite`). */
export function runBlocks(program: BlockProgram, input: readonly string[] = [], extra: Record<string, unknown> = {}): BlockRun {
  return { code: blockCode(program), ...execute(generate(program, TRAP), input, extra) };
}

const TRAP = `if (--window.loopLeft < 0) throw new Error('The loop ran more than ${LOOP_LIMIT} times.');\n`;

function execute(js: string, input: readonly string[], extra: Record<string, unknown>, output: string[] = []) {
  const answers = [...input];
  const window = {
    ...extra,
    loopLeft: LOOP_LIMIT,
    alert: (value: unknown) => { output.push(String(value)); },
    prompt: () => {
      if (!answers.length) throw new Error('No input left for a prompt.');
      return answers.shift()!;
    },
  };
  try {
    // interpret.ts runs it: the site's content security policy refuses code compiled while the page runs
    interpret(js, { window });
    return { output };
  } catch (error) {
    return { output, error: error instanceof Error ? error.message : String(error) };
  }
}

/** Runs the program a block at a time for the block runner: the state before each block, then the end (line 0). The sprite
 * stage passes its `window` objects (`extra`, as runBlocks's), the values it adds to each state (`watch`: x position, y
 * position, direction) and the list its say block writes to (`printed`, the output shown). */
export function traceBlocks(program: BlockProgram, input: readonly string[] = [],
  { extra = {}, watch = () => ({}), printed = [] }: { extra?: Record<string, unknown>; watch?: () => Record<string, unknown>; printed?: string[] } = {}): BlockStep[] {
  const at = new Map<string, number>(); const shown = new Map<string, string>();
  const js = generate(program, TRAP, 'window.step(%1, __vars__);\n', at, shown);
  const names = /^var ([\w$, ]+);/m.exec(js)?.[1]!.split(', ') ?? [];
  const steps: BlockStep[] = [];
  const show = (value: unknown) => (typeof value === 'string' ? JSON.stringify(value) : String(value));
  const shownVars = (values: Record<string, unknown>, name = (key: string) => shown.get(key) ?? key) =>
    Object.entries(values).filter(([, value]) => value !== undefined).map(([key, value]) => [name(key), show(value)] as const);
  // A box the child named "direction" or "x position" keeps its own value; the stage still shows the sprite's (Relief M5
  // fix minor 2). watch() runs once per state: the stage takes a frame on each call.
  const state = (line: number, values: Record<string, unknown>) => {
    const vars = Object.fromEntries(shownVars(values));
    for (const [name, value] of shownVars(watch(), key => key)) if (!(name in vars)) vars[name] = value;
    return { line, vars, out: printed.map(each => `${each}\n`).join('') };
  };
  let last: () => Record<string, unknown> = () => ({});
  const step = (id: string, values: () => Record<string, unknown>) => { last = values; steps.push(state(at.get(id)!, values())); };
  execute(js.replaceAll('__vars__', `() => ({${names.join(', ')}})`), input, { ...extra, step }, printed);
  steps.push(state(0, last()));
  return steps;
}

// Blockly's own text marks a comparison with a right-to-left mark and a text block as “ word ”.
const clean = (line: string) => line.replace(/[\u200e\u200f]/g, '').replace(/“ (.*?) ”/g, '"$1"');

function stackLines(first: BlocklyCore.Block | null, depth: number, lines: string[], at?: Map<string, number>) {
  const pad = '  '.repeat(depth);
  for (let block = first; block; block = block.getNextBlock()) {
    at?.set(block.id, lines.length + 1);
    let words: string[] = [];
    for (const input of block.inputList) {
      for (const field of input.fieldRow) if (field.getText().trim()) words.push(field.getText().trim());
      const inner = input.connection?.targetBlock() ?? null;
      if (input.connection?.type === Blockly.ConnectionType.NEXT_STATEMENT) {
        lines.push(clean(pad + words.join(' ')));
        words = [];
        stackLines(inner, depth + 1, lines, at);
      } else if (inner) words.push(inner.toString());
    }
    if (words.length) lines.push(clean(pad + words.join(' ')));
  }
}

/** The program as indented text lines, for screen readers and the plan documents. */
export const blockText = (program: BlockProgram) => withWorkspace(program, workspace => workspaceLines(workspace));

/** Each statement block's blockText line (by block id) when `at` is given; the lines themselves. */
export function workspaceLines(workspace: BlocklyCore.Workspace, at?: Map<string, number>) {
  const lines: string[] = [];
  for (const top of workspace.getTopBlocks(true)) stackLines(top, 0, lines, at);
  return lines;
}
