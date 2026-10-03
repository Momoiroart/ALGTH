// E19 answers about the grid a program prints, on a small MSVC-compiled fixture (test-only, not a lesson):
//   exams/fixture-e19.*: two for loops print (r*5 + c*c*3 + 2) % 7 for r, c = 0 … 2, a row per line: 2 5 0 / 0 3 5 /
//   5 1 3. Its determinant is 133, the sum of its numbers 24, its centre 3, and it has three 5s.
// Each part of the question has its own box, marked on its own (check `${id}:k`); every value is computed from the
// compiled run's output, never typed. Every value below comes from the compiled run or its stdout.
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { buildTrace, lf, readEvidence } from '../scripts/trace-build.ts';
import { copyFor } from './components/shared.ts';
import { conditionProblems } from './conditions.ts';
import { gridPartName } from './copy.ts';
import { determinant, gridProblems, gridValue, numberGrid, printedGrid, readCell } from './grid.ts';
import { answerChecks, answerFacts } from './sets.ts';
import { checkLabel, TracePlayground } from './TracePlayground.tsx';
import { emptyWorksheet, lessonLines, serializeWorksheet } from './trace-core.ts';
import type { Copy, GridAnswer, GridAsk, Locale, TraceLesson, TraceTable, Worksheet } from './types.ts';

const root = new URL('../', import.meta.url);
const id = 'fixture-e19';
const trace = buildTrace(readEvidence(root, id));
const display = lf(readFileSync(new URL(`exams/${id}.display.txt`, root), 'utf8')).replace(/\n$/, '');
const c = (en: string, th: string): Copy => ({ en, th });
const answer: GridAnswer = {
  kind: 'grid',
  parts: [
    { label: '1.1', ask: { of: 'det' } }, { label: '1.2', ask: { of: 'sum' } },
    { label: '', ask: { of: 'centre', what: 'number' } }, { label: '', ask: { of: 'count', text: '5' } },
  ],
};
const table: TraceTable = {
  round: { line: 7, hl: 'c < 3', var: 'c' },
  outer: { line: 5, hl: 'r < 3', var: 'r' },
  columns: [
    { id: 'r', var: 'r', line: 5, code: 'r', at: 'start', guide: '' },
    { id: 'c', var: 'c', line: 7, code: 'c', at: 'start', guide: '' },
    { id: 'cell', var: '', line: 8, code: 'printf(" %d", (r*5 + c*c*3 + 2) % 7);', at: 'out', guard: true, guide: '' },
  ],
  example: 1, startRows: 3, maxRows: 12,
};
const lesson: TraceLesson = {
  format: 'trace', id, module: 'posn-fixture', order: 1, time: 5,
  title: c('Fixture', 'ตัวอย่างทดสอบ'),
  paper: { id: 'fixture', year: 2569, questions: 1, points: 4, minutes: 10, name: c('Test fixture', 'ตัวอย่างทดสอบ') },
  number: 1, points: 4,
  prompt: c('The program prints a grid. Find:', 'โปรแกรมพิมพ์ตารางตัวเลข จงหา'),
  citation: c('Test fixture', 'ตัวอย่างทดสอบ'), source: c('Test fixture compiled with MSVC.', 'ตัวอย่างทดสอบที่คอมไพล์ด้วย MSVC'),
  code: display, spacing: 'edges-free', answerInput: 'text', answer, table, quiz: [],
  conditions: [{ line: 5, hl: 'r < 3', role: 'loop' }],
  hints: [c('Write the grid row by row.', 'ลองเขียนตารางทีละแถว'), c('Expand along the first row.', 'กระจายตามแถวแรก')],
  worked: c('The determinant is {part1} and the sum is {part2}.', 'ค่าดีเทอร์มิแนนต์คือ {part1} และผลรวมคือ {part2}'),
  habits: [c('Check each row.', 'ตรวจทีละแถว')],
  recap: { did: c('Traced it.', 'ไล่โค้ดแล้ว'), changed: c('A grid.', 'ตาราง'), bigIdea: c('Rows are lines.', 'แถวคือบรรทัด'), tryAtHome: c('Try %5.', 'ลอง %5') },
  notePrompt: c('What did you notice?', 'สังเกตเห็นอะไร?'), predict: c('Will it be right first time?', 'จะถูกตั้งแต่ครั้งแรกไหม?'),
  narration: {}, lineNotes: {}, forbidden: [],
  starter: serializeWorksheet(emptyWorksheet(table)),
  trace: () => Promise.resolve(trace),
};
/** The page's text with tags dropped and entities read (&lt; -> <). */
const text = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"');
const render = (extra: Record<string, unknown> = {}) =>
  renderToStaticMarkup(createElement(TracePlayground, { lesson, locale: 'en', trace, ...extra } as Parameters<typeof TracePlayground>[0]));
const handedIn = (written: string, locale: Locale = 'en') => {
  const sheet: Worksheet = { v: 1, answer: written, rows: [], last: { answer: written, rows: [] }, trap: '', watched: false };
  return render({ locale, initialAttempts: 1, initialCode: serializeWorksheet(sheet) });
};

describe('the fixture is real compiled evidence', () => {
  it('fixture-e19 was compiled warning-free by MSVC; stdout is the clean program’s; the table passes conditionProblems', () => {
    expect(trace.compiler).toMatch(/Microsoft .*C\/C\+\+ Optimizing Compiler Version 19\./);
    expect(trace.stdout).toBe(lf(readFileSync(new URL(`exams/${id}.out`, root), 'latin1')));
    expect(trace.stdout).toBe(' 2 5 0\n 0 3 5\n 5 1 3\n');
    expect(conditionProblems(lesson, trace, lessonLines(lesson))).toEqual([]);
  });
});

describe('E19 the printed grid and its values', () => {
  it('each printed line is a row and its words the cells; an empty last line is no row', () => {
    expect(printedGrid(trace)).toEqual([['2', '5', '0'], ['0', '3', '5'], ['5', '1', '3']]);
    expect(printedGrid({ stdout: 'A  B\r\nC  D' })).toEqual([['A', 'B'], ['C', 'D']]);
    expect(() => numberGrid([['1', 'B']])).toThrow(/"B" is not a whole number/);
  });
  it('the determinant, exactly, of a square grid only', () => {
    expect(determinant([[7]])).toBe(7);
    expect(determinant([[1, 2], [3, 4]])).toBe(-2);
    expect(determinant(numberGrid(printedGrid(trace)))).toBe(133);
    expect(determinant([[2, 0, 0, 0], [0, 3, 0, 0], [0, 0, 4, 0], [1, 1, 1, 5]])).toBe(120);
    expect(() => determinant([[1, 2, 3], [4, 5, 6]])).toThrow(/square grid/);
  });
  it('each ask: det, sum, centre (an odd grid only) and count', () => {
    const grid = printedGrid(trace);
    expect(answer.parts.map(part => gridValue(part.ask, grid))).toEqual(['133', '24', '3', '3']);
    expect(gridValue({ of: 'count', text: '0' }, grid)).toBe('2');
    expect(() => gridValue({ of: 'centre', what: 'number' }, [['1', '2'], ['3', '4']])).toThrow(/odd number/);
    expect(gridValue({ of: 'centre', what: 'letter' }, printedGrid({ stdout: 'A  B  C\nD  E  F\nG  H  I\n' }))).toBe('E');
  });
  it('gridProblems: every part must be answerable from the printed grid, and a centre must be what its part says', () => {
    expect(gridProblems(answer, trace)).toEqual([]);
    const ask = (...asks: GridAsk[]): GridAnswer => ({ kind: 'grid', parts: asks.map(entry => ({ label: '', ask: entry })) });
    const letters = { stdout: 'A  B  C\nD  E  F\nG  H  I\n' };
    expect(gridProblems(ask({ of: 'centre', what: 'letter' }), trace)).toEqual(['part 1: the centre "3" is not a letter']);
    expect(gridProblems(ask({ of: 'centre', what: 'letter' }, { of: 'centre', what: 'number' }), letters)).toEqual(['part 2: the centre "E" is not a number']);
    // A small letter would meet a box that starts in capitals (Relief's 01:40 P3).
    expect(gridProblems(ask({ of: 'centre', what: 'letter' }), { stdout: 'a  b  c\nd  e  f\ng  h  i\n' })).toEqual(['part 1: the centre "e" is a small letter, but a letter part\'s box starts a phone in capitals']);
    expect(gridProblems(ask({ of: 'sum' }, { of: 'det' }), { stdout: ' 1 2 3\n 4 5 6\n' })).toEqual(['part 2: a determinant needs a square grid, not 3/3']);
    expect(gridProblems(ask({ of: 'det' }), letters)).toEqual(['part 1: grid cell "A" is not a whole number']);
    expect(gridProblems(ask({ of: 'centre', what: 'number' }), { stdout: '1 2\n3 4\n' })).toEqual(['part 1: a centre needs an odd number of rows and of cells in the middle row']);
    // A sum's box has the number pad, so a sum below 0 could not be typed on a phone (Relief's 23:52 P3); 0 is fine.
    expect(gridProblems(ask({ of: 'sum' }), { stdout: ' 1 -5\n 2 1\n' })).toEqual(["part 1: the sum -1 is below 0, but a sum's box has the number pad, with no minus key"]);
    expect(gridProblems(ask({ of: 'sum' }, { of: 'det' }), { stdout: ' 1 -5\n 2 2\n' })).toEqual([]);
  });
});

describe('E19 marking: one check per part', () => {
  const checks = answerChecks(lesson, trace);
  const marks = (written: string) => checks.map(check => check.test(written));
  it('ids `${id}:k`, one per part, in order', () => {
    expect(checks.map(check => [check.id, check.line, check.part])).toEqual([[`${id}:0`, null, 0], [`${id}:1`, null, 1], [`${id}:2`, null, 2], [`${id}:3`, null, 3]]);
  });
  it('each part is marked on its own: a number reads as a number, a letter as itself', () => {
    expect(marks('133\n24\n3\n3')).toEqual([true, true, true, true]);
    expect(marks(' +133 \n024\n 3\n3 ')).toEqual([true, true, true, true]);
    expect(marks('-133\n24\n5\n2')).toEqual([false, true, false, false]);
    expect(marks('133\n\n3')).toEqual([true, false, true, false]);
    // The printed grid itself is not an answer.
    expect(marks(trace.stdout).every(Boolean)).toBe(false);
    const letters = { ...lesson, answer: { kind: 'grid', parts: [{ label: '', ask: { of: 'centre', what: 'letter' } }] } as GridAnswer };
    const grid = { ...trace, stdout: 'A  B  C\nD  E  F\nG  H  I\n' };
    // The curly quotes a phone's smart punctuation types read like straight ones (Relief's 23:52 P3).
    expect(['E', " 'E' ", '"E"', '‘E’', '“E”', 'e', 'EE', ''].map(written => answerChecks(letters, grid)[0].test(written))).toEqual([true, true, true, true, true, false, false, false]);
    expect([readCell("'Q'"), readCell('‘Q’'), readCell('“Q”'), readCell('‘QQ’')]).toEqual(['Q', 'Q', 'Q', '‘QQ’']);
  });
  it('labels name each part (EN and TH); the worked-answer facts are the parts’ values', () => {
    expect(checks.map(check => checkLabel(lesson, check).en)).toEqual([
      '1.1 the determinant is right', '1.2 the sum of all the numbers is right', 'the number in the centre is right', 'the number of 5s is right',
    ]);
    expect(checkLabel(lesson, checks[0]).th).toBe('คำตอบ 1.1 ค่าดีเทอร์มิแนนต์ ถูกต้อง');
    expect(gridPartName('th', { label: '', ask: { of: 'count', text: 'D' } })).toBe('จำนวนตัว D');
    expect(gridPartName('en', { label: '', ask: { of: 'centre', what: 'letter' } })).toBe('the letter in the centre');
    expect(answerFacts(lesson, trace)).toEqual({ part1: '133', part2: '24', part3: '3', part4: '3' });
  });
});

describe('E19 the player (SSR)', () => {
  it('the sheet asks for each part; one labelled box per part, a number pad only where the value cannot be negative', () => {
    expect(copyFor('en', lesson).instruction).toMatch(/then answer each part in the answer box\.$/);
    const box = render().match(/<section class="trace-answer"[\s\S]*?<\/section>/)?.[0] ?? '';
    expect(text(box)).toContain('Answer each part');
    expect(text(box)).toContain('1.1 the determinant =');
    expect(text(box)).toContain('the number of 5s =');
    expect([...box.matchAll(/<input id="([^"]+)"[^>]*inputMode="(\w+)"/g)].map(match => [match[1], match[2]])).toEqual([
      [`${id}-answer`, 'text'], [`${id}-answer-1`, 'numeric'], [`${id}-answer-2`, 'text'], [`${id}-answer-3`, 'numeric'],
    ]);
    expect(box).not.toContain('<textarea');
    expect(text(box)).not.toContain('Show spaces');
    expect(text(box)).toContain('when every answer is right');
  });
  it('a letter part: a phone starts in capitals, and the help says a letter counts only as printed (Relief 23:52 P3)', () => {
    const lettered = { ...lesson, answer: { kind: 'grid', parts: [...answer.parts, { label: '', ask: { of: 'centre', what: 'letter' } }] } as GridAnswer };
    for (const [use, letters] of [[lesson, false], [lettered, true]] as const) {
      const box = render({ lesson: use }).match(/<section class="trace-answer"[\s\S]*?<\/section>/)?.[0] ?? '';
      expect([...box.matchAll(/<input id="[^"]+"[^>]*autoCapitalize="(\w+)"/g)].map(match => match[1])).toEqual([...['off', 'off', 'off', 'off'], ...(letters ? ['characters'] : [])]);
      expect(text(box).includes('A letter counts only as the program prints it: a capital is not the same as a small letter.')).toBe(letters);
    }
    expect(text(render({ lesson: lettered, locale: 'th' }))).toContain('ตัวอักษรต้องตรงกับที่โปรแกรมพิมพ์ ตัวพิมพ์ใหญ่กับตัวพิมพ์เล็กถือว่าต่างกัน');
  });
  it('a hand-in: each part checked and echoed by name; a wrong one says an answer is different', () => {
    const html = handedIn('133\n25\n3\n3');
    const result = html.match(/<section class="trace-result"[\s\S]*?<\/section>/)?.[0] ?? '';
    expect(text(result)).toContain('Not yet: at least one answer is different.');
    expect(text(result)).toContain('1.2 the sum of all the numbers is right: not yet');
    expect(text(result.match(/<ul class="trace-echo trace-echo-parts"[\s\S]*?<\/ul>/)?.[0] ?? '')).toBe('1.1 the determinant = 1331.2 the sum of all the numbers = 25the number in the centre = 3the number of 5s = 3');
    expect(text(handedIn('133\n24\n3\n3'))).toContain('Exactly right!');
  });
  it('the worked answer lists each part’s value, from the run', () => {
    const worked = text(render({ initialHints: 2, initialAnswerRevealed: true }).match(/<div class="trace-worked">[\s\S]*?<\/table>/)?.[0] ?? '');
    expect(worked).toContain('Each answer, from what the program prints:');
    expect(worked).toContain('1.1 the determinant = 133');
    expect(worked).toContain('the number of 5s = 3');
    expect(worked).toContain('The determinant is 133 and the sum is 24.');
  });
  it('Thai: the parts are named in Thai, and no Latin word is outside code', () => {
    const page = render({ locale: 'th', initialHints: 2, initialAnswerRevealed: true });
    expect(text(page)).toContain('1.1 ค่าดีเทอร์มิแนนต์ =');
    const prose = page.replace(/<(ol|textarea|output|code|span|pre|strong)\b[^>]*translate="no"[^>]*>[\s\S]*?<\/\1>/g, ' ')
      .replace(/<code\b[^>]*>[\s\S]*?<\/code>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;|&#x?[0-9a-f]+;/gi, ' ');
    expect([...prose.matchAll(/[A-Za-z]{3,}/g)].map(match => match[0]).filter(word => !['MSVC', 'Microsoft', 'XP'].includes(word))).toEqual([]);
    expect(text(handedIn('133\n25\n3\n3', 'th'))).toContain('ยังไม่ใช่: มีอย่างน้อยหนึ่งคำตอบที่ยังไม่ตรง');
  });
});

describe('E19 the lists keep their prose font and wrap (Relief 23:52 P2)', () => {
  // A small cascade over trace.css for an element with these classes: the last rule with the most classes wins. At-rule
  // wrappers are dropped, so a phone-only rule counts too.
  const css = readFileSync(new URL('./trace.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/@(?:media|container|supports)[^{]*\{/g, '');
  const winning = (classes: string[], property: string) => {
    let best: { classes: number; value: string } | null = null;
    for (const match of css.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
      const declarations = new Map(match[2].split(';').map(part => part.split(':')).filter(pair => pair.length > 1).map(([name, ...value]) => [name.trim(), value.join(':').trim()]));
      if (!declarations.has(property)) continue;
      for (const selector of match[1].split(',').map(text => text.trim())) {
        const names = /^(?:\.[\w-]+)+$/.test(selector) ? selector.slice(1).split('.') : null;
        if (names && names.every(name => classes.includes(name)) && (!best || names.length >= best.classes)) best = { classes: names.length, value: declarations.get(property)! };
      }
    }
    return best?.value;
  };
  it('the echo and the worked lists win over .trace-echo and .trace-output', () => {
    for (const list of [['trace-echo', 'trace-echo-parts'], ['trace-output', 'trace-worked-parts']]) {
      expect([winning(list, 'white-space'), winning(list, 'font'), winning(list, 'overflow-wrap')], list.join('.')).toEqual(['normal', 'inherit', 'anywhere']);
    }
    // The program's output itself keeps its spaces and code font.
    expect([winning(['trace-output'], 'white-space'), winning(['trace-echo'], 'white-space')]).toEqual(['pre', 'pre']);
  });
});
