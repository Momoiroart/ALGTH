// The block workspace's runner without the workspace: no React and no DOM, so the lesson build script (py-steps-build)
// and the unit tests run a block code step's model, how and starter on its cases exactly as Run and Check do.
import { blockText, runBlocks, traceBlocks, type BlockProgram, type BlockStep } from './run.ts';
import { runSprite, stage, type Sprite, type Point } from './sprite.ts';
import type { BlockLook } from './BlockView.tsx';
import type { RunResult } from '../pycode/runtime/client.ts';
import { TRACE_MAX_STEPS } from '../pycode/runtime/execute.ts';

/** The program in the text a child saves (Blockly's JSON save); null when it is not a program. */
export function readProgram(code: string): BlockProgram | null {
  try {
    const value = JSON.parse(code) as unknown;
    return value && typeof value === 'object' && !Array.isArray(value) ? value as BlockProgram : null;
  } catch { return null; }
}
/** The program as text lines (blockText), one per statement block: the replay log and the cast read these. */
export const programLines = (code: string) => {
  const program = readProgram(code);
  if (!program) return '';
  try { return blockText(program).join('\n'); } catch { return ''; }
};

/** A stage frame: the sprite, its pen strokes and its walks as one block is about to run (the last frame is the end). */
export interface StageFrame { sprite: Sprite; strokes: Point[][]; walks: Point[][] }
export type BlockRunResult = RunResult & { frames?: StageFrame[] };

const LOOP = 'The loop ran more than';
const outOf = (lines: readonly string[]) => lines.map(line => `${line}\n`).join('');
/** Where a Scratch-look run stopped, as the last line of its output (a case checks it like a printed line). */
export const spriteEnd = (sprite: Pick<Sprite, 'x' | 'y' | 'direction'>) => `x: ${sprite.x}, y: ${sprite.y}, direction: ${sprite.direction}`;
/** spriteEnd read back from a case's expected lines (the stage's goal); undefined when the last line is not one. */
export const spriteGoal = (lines?: readonly string[]): Pick<Sprite, 'x' | 'y' | 'direction'> | undefined => {
  const end = lines?.[lines.length - 1]?.match(/^x: (-?[\d.]+), y: (-?[\d.]+), direction: (-?[\d.]+)$/);
  return end ? { x: Number(end[1]), y: Number(end[2]), direction: Number(end[3]) } : undefined;
};

export type SpriteMiss = 'place' | 'turn' | 'say' | 'notyet';
/** Stage mock v2 (Relief 27 Oct 18:44 #5): a Not yet's first part of the end that differs, from a test's screen and its
 * expected lines: where it stopped, then which way it faces, else what it said ('notyet' without an end line to read). */
export const missOf = (miss?: { got: string; want: readonly string[] }): SpriteMiss => {
  const got = miss && spriteGoal(miss.got.replace(/\n$/, '').split('\n')), want = spriteGoal(miss?.want);
  if (!got || !want) return 'notyet';
  return got.x !== want.x || got.y !== want.y ? 'place' : got.direction !== want.direction ? 'turn' : 'say';
};

/** Runs a block program on the case input (`input` as Run and Check give it: one answer per line). trace: the replay's
 * steps (and a Scratch look's stage frames), as runPython's traced run. A loop past the limit is a timeout, as Python's. */
export function runProgram(code: string, input: string, look: BlockLook, trace = false): BlockRunResult {
  const answers = input === '' ? [] : input.split('\n');
  const base = { out: '', error: null, line: null, timedOut: false, truncated: false };
  const program = readProgram(code);
  if (!program) return { ...base, kind: 'error', error: 'The blocks could not be read.' };
  try {
    let steps: BlockStep[] | undefined; let frames: StageFrame[] | undefined; let output: string[]; let error: string | undefined;
    if (look === 'scratch') {
      const run = runSprite(program, answers);
      output = [...run.said, spriteEnd(run.sprite)]; error = run.error;
      if (trace) {
        // the replay: a stage frame with each step (watch runs once per step, the end included)
        const { api, sprite, said, strokes, walks } = stage();
        const shots: StageFrame[] = [];
        steps = traceBlocks(program, answers, { extra: { sprite: api }, printed: said, watch: () => {
          shots.push({ sprite: { ...sprite, x: api.x(), y: api.y() }, strokes: strokes.map(stroke => [...stroke]), walks: walks.map(walk => [...walk]) });
          return { 'x position': api.x(), 'y position': api.y(), direction: api.direction() };
        } });
        frames = shots;
        // the replay's last screen is the whole output, where it stopped included
        steps[steps.length - 1] = { ...steps.at(-1)!, out: outOf(output) };
      }
    } else {
      const run = runBlocks(program, answers);
      output = run.output; error = run.error;
      if (trace) steps = traceBlocks(program, answers);
    }
    const timedOut = !!error?.startsWith(LOOP);
    // the block that was running when it stopped: the last step before the end
    const line = error && steps && steps.length > 1 ? steps.at(-2)!.line || null : null;
    const cut = !!steps && steps.length > TRACE_MAX_STEPS;
    return {
      ...base, kind: timedOut ? 'timeout' : error ? 'error' : 'ok', out: outOf(output), timedOut, error: timedOut ? null : error ?? null, line,
      ...(steps ? { steps: cut ? steps.slice(0, TRACE_MAX_STEPS) : steps, traceCut: cut, frames: cut ? frames?.slice(0, TRACE_MAX_STEPS) : frames } : {}),
    };
  } catch (caught) {
    return { ...base, kind: 'error', error: caught instanceof Error ? caught.message : String(caught) };
  }
}

/** A code step's case runner for the build script and the tests (pycode-build's Runner): Check's untraced run. */
export const blockRunner = (look: BlockLook) => (code: string, input: readonly string[]) => {
  const started = performance.now();
  const run = runProgram(code, input.join('\n'), look);
  return { out: run.out, error: run.timedOut ? 'timeout' : run.error, ms: performance.now() - started };
};
