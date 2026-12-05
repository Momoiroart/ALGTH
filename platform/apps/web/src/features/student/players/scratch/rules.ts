// Mars M1 (Engineer2 pack, base d12869a2): a Scratch-style block program on a 480×360 stage, origin at the centre.
// Pass = after the green flag, a `say` runs while the rover stands exactly on the target (run-cases.json).
export type Block =
  | { block: 'greenFlag' }
  | { block: 'changeX' | 'changeY'; by: number }
  | { block: 'goTo'; x: number; y: number }
  | { block: 'say' };
export type BlockKind = Block['block'];
export type Point = [number, number];
export interface MarsLesson {
  id: 'M1L1' | 'M1L2'; slug: 'mars-m1l1' | 'mars-m1l2';
  start: Point; target: Point; marker: 'dock' | 'beacon'; showAxes: boolean;
  blocks: BlockKind[]; starter: Block[];
}
export type RunReason = 'pass' | 'no-start' | 'said-away' | 'no-signal';
export interface RunStep { at: Point; block: number; said: boolean }
export interface RunResult { trace: RunStep[]; end: Point; passed: boolean; reason: RunReason }

/** Stage bounds from lessons.json: X −240…240, Y −180…180. */
export const BOUNDS = { x: 240, y: 180 } as const;
const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));
export const clampPoint = ([x, y]: Point): Point => [clamp(x, BOUNDS.x), clamp(y, BOUNDS.y)];

/** A typed number: '-' and the minus sign '−' (U+2212) both mean negative; anything else is null. */
export function parseNumber(text: string): number | null {
  const clean = text.trim().replace(/−/g, '-');
  if (!/^-?\d+(\.\d+)?$/.test(clean)) return null;
  return Number(clean);
}

export function run(lesson: MarsLesson, program: readonly Block[]): RunResult {
  let at: Point = [...lesson.start];
  const trace: RunStep[] = [];
  if (program[0]?.block !== 'greenFlag') return { trace, end: at, passed: false, reason: 'no-start' };
  let onTarget = false, saidAway = false;
  program.forEach((step, index) => {
    if (step.block === 'changeX') at = clampPoint([at[0] + step.by, at[1]]);
    else if (step.block === 'changeY') at = clampPoint([at[0], at[1] + step.by]);
    else if (step.block === 'goTo') at = clampPoint([step.x, step.y]);
    const said = step.block === 'say';
    if (said) {
      if (at[0] === lesson.target[0] && at[1] === lesson.target[1]) onTarget = true;
      else saidAway = true;
    }
    trace.push({ at, block: index, said });
  });
  return { trace, end: at, passed: onTarget, reason: onTarget ? 'pass' : saidAway ? 'said-away' : 'no-signal' };
}
