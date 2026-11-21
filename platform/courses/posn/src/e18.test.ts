// E18 a misprint on the paper, on 2561 Q5's own MSVC evidence (exams/posn-2561-q5.*): the paper prints the checks on
// lines 10 and 12 as "= =", which does not compile. The code is shown as printed; exams/posn-2561-q5.misprint declares
// both misprints, and trace-build accepts the paper's compile errors only there, only when fixing them gives exactly
// exams/posn-2561-q5.paper-fixed.txt, and only when that copy compiles. The player says under the code how the program
// reads them. Each refusal below changes one piece of the real evidence in memory.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { buildTrace, lf, readEvidence, type TraceEvidence } from '../scripts/trace-build.ts';
import { misprintNotes } from './copy.ts';
import { traceLessons } from './lessons.ts';
import { TracePlayground } from './TracePlayground.tsx';
import { lessonLines } from './trace-core.ts';

const root = new URL('../', import.meta.url);
const id = 'posn-2561-q5';
const evidence = readEvidence(root, id);
const lesson = traceLessons.find(entry => entry.id === id)!;
const build = (change: Partial<TraceEvidence>) => () => buildTrace({ ...evidence, ...change });
const text = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&quot;/g, '"');

describe('E18 the evidence: the printed code fails only where it has a declared misprint', () => {
  it('the paper fails to compile on lines 10 and 12 only; the fixed copy compiles; the trace carries both misprints', () => {
    expect([...lf(evidence.paperLog).matchAll(/\((\d+)\): error/g)].map(match => Number(match[1]))).toEqual([10, 12]);
    expect(lf(evidence.paperFixedLog!)).not.toMatch(/\berror\b/);
    const trace = buildTrace(evidence);
    expect(trace.misprints).toEqual([{ line: 10, printed: '= =', intended: '==' }, { line: 12, printed: '= =', intended: '==' }]);
    // The code is shown as printed, misprints included, and each check is highlighted as printed.
    expect(lessonLines(lesson).filter(line => line.includes('= ='))).toEqual(['            if((z+x)%4 = = 1)', '            if((x+y*z)%4 = = 0)']);
    expect(trace.steps.filter(step => step.kind === 'cond' && step.line === 10).every(step => lessonLines(lesson)[9].slice(step.hl[0], step.hl[1]) === '(z+x)%4 = = 1')).toBe(true);
  });
  it('a paper that does not compile still fails without a misprint file', () => {
    expect(build({ misprint: undefined })).toThrow(/the code as printed does not compile/);
  });
  it('refuses a misprint file that is malformed or empty, or that comes without the fixed copy', () => {
    expect(build({ misprint: '10|= =\n' })).toThrow(/is not line\|printed\|intended/);
    expect(build({ misprint: 'ten|= =|==\n' })).toThrow(/is not line\|printed\|intended/);
    expect(build({ misprint: '\n' })).toThrow(/declares no misprint/);
    expect(build({ paperFixed: undefined })).toThrow(/needs posn-2561-q5\.paper-fixed\.txt/);
  });
  it('refuses an error on a line with no declared misprint, and a misprint on a line that compiles as printed', () => {
    expect(build({ paperLog: `${evidence.paperLog}build\\${id}.paper.c(9): error C2065: 'q': undeclared identifier\n` })).toThrow(/errors on lines with no declared misprint: 9/);
    expect(build({ misprint: '10|= =|==\n' })).toThrow(/errors on lines with no declared misprint: 12/);
    expect(build({ misprint: `${evidence.misprint}9|x+y|x+y\n` })).toThrow(/line 9 compiles as printed/);
  });
  it('refuses a printed text that is not on its line exactly once, a fixed copy with any other change, and one that does not compile', () => {
    expect(build({ misprint: '10|= = =|==\n12|= =|==\n' })).toThrow(/misprint "= = =" is not on printed line 10 exactly once/);
    // "(" is on line 10 three times ("if((z+x)"): which one is meant would be a guess.
    expect(build({ misprint: `10|(|(\n${evidence.misprint}` })).toThrow(/misprint "\(" is not on printed line 10 exactly once/);
    expect(build({ paperFixed: `${lf(evidence.paperFixed!).replace('z = x+y;', 'z = x+y+1;')}` })).toThrow(/is not the printed code with exactly its declared misprints fixed/);
    expect(build({ paperFixed: `${lf(evidence.paperFixed!).replace(/==/g, '=')}` })).toThrow(/is not the printed code with exactly its declared misprints fixed/);
    expect(build({ paperFixedLog: `${evidence.paperFixedLog}build\\${id}.paper-fixed.c(10): error C2059: syntax error\n` })).toThrow(/with its misprints fixed does not compile/);
  });
});

describe('E18 the player: a note under the code says how the program reads a misprint', () => {
  it('one note for each printed text, its lines listed (EN and TH)', () => {
    const two = [{ line: 10, printed: '= =', intended: '==' }, { line: 12, printed: '= =', intended: '==' }];
    expect(misprintNotes('en', two)).toEqual(['Misprint on the paper: lines 10 and 12 print “= =”, which is not C. The program reads each as “==”.']);
    expect(misprintNotes('th', two)).toEqual(['ข้อสอบพิมพ์ผิด: บรรทัด 10 และ 12 พิมพ์ว่า “= =” ซึ่งไม่ใช่ภาษา C โปรแกรมอ่านแต่ละที่เป็น “==”']);
    expect(misprintNotes('en', [two[0]])).toEqual(['Misprint on the paper: line 10 prints “= =”, which is not C. The program reads it as “==”.']);
    expect(misprintNotes('en', [two[0], { line: 3, printed: 'prinft', intended: 'printf' }, two[1]])).toHaveLength(2);
    expect(misprintNotes('en', [])).toEqual([]);
    expect(misprintNotes('en')).toEqual([]);
  });
  it('the page shows the note under the code, as a note, in English and Thai; a paper without misprints shows none', async () => {
    const trace = await lesson.trace();
    for (const [locale, note] of [['en', 'Misprint on the paper: lines 10 and 12 print “= =”'], ['th', 'ข้อสอบพิมพ์ผิด: บรรทัด 10 และ 12 พิมพ์ว่า “= =”']] as const) {
      const html = renderToStaticMarkup(createElement(TracePlayground, { lesson, locale, trace }));
      // The code block holds nested markup (the zoom wrapper), so read from it up to the task zone, not to its first </div>.
      const start = html.indexOf('<div class="trace-code"');
      const end = html.indexOf('data-zone="task"', start);
      expect(start, locale).toBeGreaterThan(-1);
      expect(end, locale).toBeGreaterThan(start);
      const code = html.slice(start, end);
      expect(code).toContain('<p class="trace-help trace-misprint" role="note">');
      expect(text(code)).toContain(note);
    }
    const plain = traceLessons.find(entry => entry.id === 'posn-2564-q3')!;
    expect(renderToStaticMarkup(createElement(TracePlayground, { lesson: plain, locale: 'en', trace: await plain.trace() }))).not.toContain('trace-misprint');
  });
});
