import type { BlockRunResult } from '../blocks/program.ts';
import type { PyStepsLesson } from '../pysteps/types.ts';

export type Subject = PyStepsLesson['language'];
export type Replay = { result: BlockRunResult; lines: string[]; position: number; reached?: number };

export interface TraceChange {
  name: string;
  value: string;
  removed?: boolean;
}

export interface TraceRow {
  step: number;
  number: number;
  code: string;
  changes: TraceChange[];
  printed: string;
  kind?: 'error' | 'timeout';
}

const MAX_PRINTED = 80;
const SPRITE_END_LINE = /^x: -?[\d.]+, y: -?[\d.]+, direction: -?[\d.]+$/;

// Both engines snapshot before each line and use line 0 for the final state.
// Show the effect of the selected line, never a future line's output.
export function countSteps(result: BlockRunResult) {
  const steps = result.steps;
  return steps?.length ? steps.length - Number(steps.at(-1)?.line === 0) : 0;
}

function diffVars(before: Readonly<Record<string, string>>, after: Readonly<Record<string, string>>): TraceChange[] {
  const changes: TraceChange[] = [];
  for (const [name, value] of Object.entries(after)) {
    if (before[name] !== value) changes.push({ name, value });
  }
  for (const name of Object.keys(before)) {
    if (!(name in after)) changes.push({ name, value: '', removed: true });
  }
  return changes;
}

function addedText(beforeOut: string, afterOut: string, stripSpriteEnd: boolean): string {
  if (afterOut.length <= beforeOut.length || !afterOut.startsWith(beforeOut)) return '';
  const added = afterOut.slice(beforeOut.length);
  const rawLines = (added.endsWith('\n') ? added.slice(0, -1) : added).split('\n');
  const filtered = stripSpriteEnd ? rawLines.filter(line => !SPRITE_END_LINE.test(line)) : rawLines;
  if (!filtered.length) return '';
  if (filtered.length === 1 && filtered[0] === '') return '';
  const text = filtered.join(' ↵ ');
  return text.length > MAX_PRINTED ? `${text.slice(0, MAX_PRINTED - 1)}…` : text;
}

export function inspectRun({ result, lines, position, reached }: Replay) {
  const steps = result.steps ?? [];
  const count = countSteps(result);
  const clamped = count > 0 ? Math.max(1, Math.min(position, count)) : 0;
  const maxReached = count > 0 ? Math.max(clamped, Math.min(reached ?? clamped, count)) : 0;
  const end = clamped >= count;
  const output = end ? result.out : steps[clamped]?.out ?? '';
  const vars = steps[clamped]?.vars ?? steps[clamped - 1]?.vars ?? {};
  const isScratch = !!result.frames?.length;

  const allRows: TraceRow[] = [];
  for (let i = 0; i < count; i++) {
    const before = steps[i]!;
    const after = steps[i + 1];
    const afterVars = after?.vars ?? before.vars;
    const afterOut = after?.out ?? (i === count - 1 ? result.out : before.out);
    const changes = diffVars(before.vars, afterVars);
    let printed = addedText(before.out, afterOut, isScratch && i === count - 1);
    if (!printed && isScratch && result.frames) {
      const prevSay = result.frames[i]?.sprite.saying ?? '';
      const nextSay = result.frames[Math.min(i + 1, result.frames.length - 1)]?.sprite.saying ?? '';
      if (nextSay && nextSay !== prevSay) {
        printed = nextSay.length > MAX_PRINTED ? `${nextSay.slice(0, MAX_PRINTED - 1)}…` : nextSay;
      }
    }
    const kind = i === count - 1
      ? (result.kind === 'timeout' ? 'timeout' : result.kind === 'error' ? 'error' : undefined)
      : undefined;
    allRows.push({
      step: i + 1,
      number: before.line,
      code: (lines[before.line - 1] ?? '').trim(),
      changes,
      printed,
      ...(kind ? { kind } : {}),
    });
  }

  const rows = allRows.slice(0, clamped);
  const history = allRows.slice(0, maxReached);
  const current = clamped > 0 ? allRows[clamped - 1] : undefined;
  const changedVars = current ? current.changes.filter(c => !c.removed).map(c => c.name) : [];

  return {
    count,
    position: clamped,
    rows,
    history,
    current,
    output,
    vars,
    changedVars,
    end,
    frame: result.frames?.[end ? result.frames.length - 1 : clamped],
  };
}

export async function executePractice(language: Subject, code: string, input: string, step: boolean): Promise<Replay> {
  let result: BlockRunResult, source: string;
  if (language === 'python') {
    const { runPython } = await import('../pycode/runtime/client.ts');
    source = code;
    result = await runPython(code, input, { trace: true });
  } else {
    const { runProgram, programLines } = await import('../blocks/program.ts');
    source = programLines(code);
    result = runProgram(code, input.replace(/\r/g, '').replace(/\n+$/, ''), language, true);
  }
  const count = countSteps(result);
  const pos = step && count ? 1 : count;
  return { result, lines: source.split('\n'), position: pos, reached: pos };
}