import { describe, expect, it } from 'vitest';
import { buildPyTrace, pyValue, readPyEvidence } from '../scripts/py-trace-build.ts';
import { enclosingLoop } from './narrate.ts';
import { codeLines, deriveRounds, literal, show } from './trace-core.ts';
import type { TraceTable } from './types.ts';

// The Python twin of the compiled-C evidence (the Owner 11 Oct: "Teach them in Python"): a real CPython run of the
// paper's printed code, recorded by scripts/py-trace.py and built by the pure py-trace-build.ts.
const root = new URL('../', import.meta.url);

describe('Python traces (fastxpson): recorded from a real CPython run', () => {
  const evidence = readPyEvidence(root, 'posn-py2568-q33');
  const trace = buildPyTrace(evidence);

  it('builds posn1-68 Q33 from its recorded run: the program as printed, its real output and every step', () => {
    expect(trace.compiler).toMatch(/^CPython 3\.\d+\.\d+$/);
    expect(trace.stdout).toBe('6\n');
    expect(trace.vars).toEqual(['x']);
    expect(trace.steps.map(step => `${step.line}:${step.kind}${step.cond === undefined ? '' : step.cond ? '+' : '-'}`)).toEqual([
      '1:decl', '2:cond+', '3:assign', '4:cond-', '6:assign',
      '2:cond+', '3:assign', '4:cond+', '5:jump',
      '2:cond+', '3:assign', '4:cond+', '5:jump',
      '2:cond-', '7:out',
    ]);
    // Each step highlights the statement's own text: the test of a while/if, the whole of a simple statement.
    const code = codeLines(evidence.display);
    const text = (i: number) => code[trace.steps[i]!.line - 1]!.slice(...trace.steps[i]!.hl);
    expect([text(1), text(2), text(3), text(8), text(14)]).toEqual(['x < 5', 'x = x + 3', 'x % 3 == 0', 'continue', 'print(x)']);
    expect(trace.steps.filter(step => step.set?.x).map(step => show(step.set!.x))).toEqual(['1', '4', '0', '3', '6']);
  });

  it('derives the table rounds from the while check, as for C', () => {
    const table = { round: { line: 2, hl: 'x < 5', var: 'x' }, example: 0, columns: [{ id: 'x3', var: 'x', line: 3, code: 'x = x + 3' }] } as unknown as TraceTable;
    const rounds = deriveRounds(trace, table, codeLines(evidence.display));
    expect(rounds.rows.map(round => round.cells.x3?.value)).toEqual(['4', '3', '6']);
    expect(rounds.exit?.value).toBe('6');
  });

  it('reads every recorded value type and shows it as Python prints it', () => {
    const hex = (text: string) => Buffer.from(text, 'utf8').toString('hex');
    expect(pyValue('t', 'i:-7')).toEqual({ t: 'int', v: -7 });
    expect(show(pyValue('t', 'f:32.0'))).toBe('32.0');
    expect(show(pyValue('t', 'f:2.5'))).toBe('2.5');
    expect(show(pyValue('t', 'b:1'))).toBe('True');
    expect(show(pyValue('t', `s:${hex('aBc')}`))).toBe('aBc');
    expect(literal(pyValue('t', `s:${hex("it's")}`))).toBe("'it\\'s'");
    expect(show(pyValue('t', `l:${hex(JSON.stringify(['i:1', `s:${hex('a')}`, 'b:0']))}`))).toBe("[1, 'a', False]");
    expect(() => pyValue('t', 'x:1')).toThrow(/unknown value type/);
  });

  it('refuses evidence that does not add up', () => {
    expect(() => buildPyTrace({ ...evidence, out: '7\n' })).toThrow(/do not add up/);
    expect(() => buildPyTrace({ ...evidence, events: 'S 2 cond 78203c2035\n' })).toThrow(/without cond=/);
    expect(() => buildPyTrace({ ...evidence, events: `S 9 assign ${Buffer.from('y = 1').toString('hex')} y=i:1\n` })).toThrow(/no printed line 9/);
  });

  it('finds the loop a continue or break belongs to by its indentation', () => {
    const code = codeLines(evidence.display);
    expect(enclosingLoop(code, 5)).toBe(2);
    expect(enclosingLoop(codeLines('for i in range(3):\n    while i:\n        break\n    continue'), 3)).toBe(2);
    expect(enclosingLoop(codeLines('for i in range(3):\n    while i:\n        break\n    continue'), 4)).toBe(1);
  });
});
