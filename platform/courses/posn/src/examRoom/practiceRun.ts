import type { BlockRunResult } from '../blocks/program.ts';
import type { PyStepsLesson } from '../pysteps/types.ts';

export type Subject = PyStepsLesson['language'];
export type Replay = { result: BlockRunResult; lines: string[]; position: number };

// Both engines snapshot before each line and use line 0 for the final state.
// Show the effect of the selected line, never a future line's output.
export function countSteps(result: BlockRunResult) {
  const steps = result.steps;
  return steps?.length ? steps.length - Number(steps.at(-1)?.line === 0) : 0;
}

export function inspectRun({ result, lines, position }: Replay) {
  const steps = result.steps ?? [];
  const count = countSteps(result);
  const end = position >= count;
  const output = end ? result.out : steps[position]?.out ?? '';
  const vars = steps[position]?.vars ?? steps[position - 1]?.vars ?? {};
  const rows = steps.slice(Math.max(0, position - 3), position).map(step => ({
    number: step.line, code: lines[step.line - 1] ?? '',
  }));
  return { count, rows, output, vars, end, frame: result.frames?.[end ? result.frames.length - 1 : position] };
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
  return { result, lines: source.split('\n'), position: step && count ? 1 : count };
}
