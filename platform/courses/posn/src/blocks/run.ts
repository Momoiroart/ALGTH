// HKICO block engine (H0): a saved Blockly program, the JavaScript Blockly makes from it, what that prints, and the
// program as plain text lines. runBlocks is the answer oracle for block lessons, as CPython is for HKICO Python.
// The print block's window.alert is the output and window.prompt reads the case input: the same calls the paper's
// JavaScript shows. Blocks always use Blockly's English words, like the paper (Owner decision 4, 19 Oct).
import * as Blockly from 'blockly/core';
import 'blockly/blocks';
import * as En from 'blockly/msg/en';
import { javascriptGenerator } from 'blockly/javascript';

Blockly.setLocale(En as unknown as Record<string, string>);

/** Blockly's JSON save (serialization.workspaces.save). */
export type BlockProgram = Parameters<typeof Blockly.serialization.workspaces.load>[0];
export interface BlockRun { code: string; output: string[]; error?: string }

const LOOP_LIMIT = 10_000;

function withWorkspace<T>(program: BlockProgram, use: (workspace: Blockly.Workspace) => T): T {
  const workspace = new Blockly.Workspace();
  try {
    Blockly.serialization.workspaces.load(program, workspace);
    return use(workspace);
  } finally {
    workspace.dispose();
  }
}

function generate(program: BlockProgram, trap: string) {
  const before = javascriptGenerator.INFINITE_LOOP_TRAP;
  javascriptGenerator.INFINITE_LOOP_TRAP = trap;
  try {
    return withWorkspace(program, workspace => javascriptGenerator.workspaceToCode(workspace));
  } finally {
    javascriptGenerator.INFINITE_LOOP_TRAP = before;
  }
}

/** The JavaScript Blockly shows for the program. */
export const blockCode = (program: BlockProgram) => generate(program, '');

/** Runs the program with `input` as the answers to its prompts, in order. `extra` adds what other blocks call on
 * `window` (the sprite stage's `window.sprite`). */
export function runBlocks(program: BlockProgram, input: readonly string[] = [], extra: Record<string, unknown> = {}): BlockRun {
  const code = blockCode(program);
  const output: string[] = [];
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
    new Function('window', generate(program, `if (--window.loopLeft < 0) throw new Error('The loop ran more than ${LOOP_LIMIT} times.');\n`))(window);
    return { code, output };
  } catch (error) {
    return { code, output, error: error instanceof Error ? error.message : String(error) };
  }
}

// Blockly's own text marks a comparison with a right-to-left mark and a text block as “ word ”.
const clean = (line: string) => line.replace(/[\u200e\u200f]/g, '').replace(/“ (.*?) ”/g, '"$1"');

function stackLines(first: Blockly.Block | null, depth: number, lines: string[]) {
  const pad = '  '.repeat(depth);
  for (let block = first; block; block = block.getNextBlock()) {
    let words: string[] = [];
    for (const input of block.inputList) {
      for (const field of input.fieldRow) if (field.getText().trim()) words.push(field.getText().trim());
      const inner = input.connection?.targetBlock() ?? null;
      if (input.connection?.type === Blockly.ConnectionType.NEXT_STATEMENT) {
        lines.push(clean(pad + words.join(' ')));
        words = [];
        stackLines(inner, depth + 1, lines);
      } else if (inner) words.push(inner.toString());
    }
    if (words.length) lines.push(clean(pad + words.join(' ')));
  }
}

/** The program as indented text lines, for screen readers and the plan documents. */
export const blockText = (program: BlockProgram) => withWorkspace(program, workspace => {
  const lines: string[] = [];
  for (const top of workspace.getTopBlocks(true)) stackLines(top, 0, lines);
  return lines;
});
