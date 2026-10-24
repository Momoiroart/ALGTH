// D1: a Python error in one sentence a child can act on (TH/EN in pysteps/copy.ts `why`), read from the error's last line
// as Pyodide 3.14 writes it. An error with no rule here gets the plain "Python stopped with an error (on line n)".
import { fill } from '../trace-core.ts';
import type { PyCopy } from '../pysteps/copy.ts';

type Why = keyof PyCopy['why'];
const RULES: readonly [RegExp, Why][] = [
  [/^RuntimeError: STEP_CAP$/, 'stepCap'],
  [/^TypeError: (can only concatenate str|unsupported operand type\(s\) for .*'str'|'.+' not supported between instances of .*'str')/, 'textNumber'],
  [/^NameError: name '(?<name>[^']+)' is not defined/, 'name'],
  [/^ValueError: invalid literal for int\(\) with base \d+: (?<value>.*)$/, 'intLiteral'],
  [/^ZeroDivisionError\b/, 'zero'],
  [/^(IndentationError|TabError)\b/, 'indent'],
  [/^SyntaxError\b/, 'syntax'],
  [/^EOFError\b/, 'eof'],
];

export function explain(error: string | null, line: number | null, t: PyCopy): string {
  const last = (error ?? '').trim().split('\n').at(-1)!.trim();
  for (const [pattern, why] of RULES) {
    const found = pattern.exec(last);
    if (found) return fill(t.why[why], { name: found.groups?.name ?? '', value: found.groups?.value ?? '' });
  }
  return line ? fill(t.errorAt, { n: line }) : t.errorPlain;
}
