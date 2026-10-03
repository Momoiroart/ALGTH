// E16 answers that are sets of printed characters, on a small MSVC-compiled fixture (test-only, not a lesson):
//   exams/fixture-e16.*: a for on line 5 prints 'A'+x on line 7 when x is even (C E G), then a for on line 9 prints
//   'A'+x twice on line 11 when x divides by 3 (DD GG). As sets, A = line 7's characters and B = line 11's.
// The answer box has one box per part, marked as a set; an at: 'out' column holds what a line prints in a row, so the
// paper replay never prints what the paper lacks. Every value below comes from the compiled run or its stdout.
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { buildTrace, lf, readEvidence } from '../scripts/trace-build.ts';
import { ComputerTable } from './components/ComputerTable.tsx';
import { lessonWords, ProseContext } from './components/Prose.tsx';
import { diffText } from './components/ResultCard.tsx';
import { columnLine, columnName, copyFor, type Ctx } from './components/shared.ts';
import { conditionProblems } from './conditions.ts';
import {
  answerChecks, answerFacts, answerParts, evalSet, expectedSets, namedSets, parseSetExpr, printedSet, readSet, sameSet, setText,
} from './sets.ts';
import { checkLabel, TracePlayground } from './TracePlayground.tsx';
import {
  deriveRounds, emptyWorksheet, lessonLines, lines, outputChecks, paperLimit, replayLimit, serializeWorksheet, states, type Rounds,
} from './trace-core.ts';
import type { Condition, Copy, Locale, SetsAnswer, TraceLesson, TraceTable, Worksheet } from './types.ts';

const root = new URL('../', import.meta.url);
const id = 'fixture-e16';
const trace = buildTrace(readEvidence(root, id));
const display = lf(readFileSync(new URL(`exams/${id}.display.txt`, root), 'utf8')).replace(/\n$/, '');
const n = trace.steps.length;
const c = (en: string, th: string): Copy => ({ en, th });
const answer: SetsAnswer = {
  kind: 'sets',
  sets: [{ name: 'A', line: 7 }, { name: 'B', line: 11 }],
  // '−', '-' (a typed minus) and a part with no number on the paper; the last part is the empty set.
  parts: [{ label: '1', expr: 'A ∩ B' }, { label: '2', expr: 'B − A' }, { label: '3', expr: 'A - B' }, { label: '', expr: '(A ∩ B) − B' }],
};
const table: TraceTable = {
  round: { line: 5, hl: 'x <= 6', var: 'x' },
  then: [{ line: 9, hl: 'x <= 6', var: 'x' }],
  rowsWhen: [{ line: 6, hl: 'x%2 == 0' }, { line: 10, hl: 'x%3 == 0' }],
  columns: [
    { id: 'x', var: 'x', line: 6, code: 'x', at: 'start', guide: '' },
    { id: 'a', var: '', line: 7, code: 'printf("%c ", \'A\'+x);', at: 'out', loops: [0], guide: '' },
    { id: 'b', var: '', line: 11, code: 'printf("%c%c ", \'A\'+x, \'A\'+x);', at: 'out', loops: [1], guide: '' },
  ],
  example: 1, startRows: 2, maxRows: 8,
};
const ifs: Condition[] = [{ line: 6, hl: 'x%2 == 0', role: 'if', then: 7 }, { line: 10, hl: 'x%3 == 0', role: 'if', then: 11 }];
const lesson: TraceLesson = {
  format: 'trace', id, module: 'posn-fixture', order: 1, time: 5,
  title: c('Fixture', 'ตัวอย่างทดสอบ'),
  paper: { id: 'fixture', year: 2569, questions: 1, points: 3, minutes: 10, name: c('Test fixture', 'ตัวอย่างทดสอบ') },
  number: 1, points: 3,
  prompt: c('A is the set of characters line 7 prints, B those line 11 prints. Find:', 'ให้ A คือเซตของตัวอักษรที่บรรทัด 7 พิมพ์ และ B คือของบรรทัด 11 จงหา'),
  citation: c('Test fixture', 'ตัวอย่างทดสอบ'), source: c('Test fixture compiled with MSVC.', 'ตัวอย่างทดสอบที่คอมไพล์ด้วย MSVC'),
  code: display, spacing: 'edges-free', answerInput: 'text', answer, table, quiz: [],
  hints: [c('List what each line prints.', 'ลองเขียนสิ่งที่แต่ละบรรทัดพิมพ์'), c('A set keeps each character once.', 'เซตเก็บตัวอักษรแต่ละตัวครั้งเดียว')],
  worked: c('A is {setA} and B is {setB}, so A ∩ B is {part1}.', 'A คือ {setA} และ B คือ {setB} ดังนั้น A ∩ B คือ {part1}'),
  habits: [c('Count each character once.', 'นับตัวอักษรแต่ละตัวครั้งเดียว')],
  recap: { did: c('Traced it.', 'ไล่โค้ดแล้ว'), changed: c('Sets.', 'เซต'), bigIdea: c('Sets ignore order.', 'เซตไม่สนลำดับ'), tryAtHome: c('Try x%4.', 'ลอง x%4') },
  notePrompt: c('What did you notice?', 'สังเกตเห็นอะไร?'), predict: c('Will it be right first time?', 'จะถูกตั้งแต่ครั้งแรกไหม?'),
  narration: {}, lineNotes: {}, forbidden: [], conditions: ifs,
  starter: serializeWorksheet(emptyWorksheet(table)),
  trace: () => Promise.resolve(trace),
};
const code = lessonLines(lesson);
const rounds = deriveRounds(trace, table, code);
const outs = (line: number) => trace.steps.flatMap((step, i) => (step.kind === 'out' && step.line === line ? [i] : []));
const grid = (use: Rounds) => use.rows.map(round => table.columns.map(column => round.cells[column.id]?.value ?? ''));
const printed = lines(trace.stdout).join('\n');
/** The page's text with tags dropped and entities read (&lt; -> <). */
const text = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"');
const ctxFor = (locale: Locale = 'en'): Ctx => ({ id, locale, t: copyFor(locale, lesson), lesson, trace, rounds, memory: states(trace), code });
const render = (extra: Record<string, unknown> = {}) =>
  renderToStaticMarkup(createElement(TracePlayground, { lesson, locale: 'en', trace, ...extra } as Parameters<typeof TracePlayground>[0]));
const handedIn = (written: string, locale: Locale = 'en', extra: Record<string, unknown> = {}) => {
  const rows = grid(rounds).slice(table.example);
  const sheet: Worksheet = { v: 1, answer: written, rows, last: { answer: written, rows }, trap: '', watched: false };
  return render({ locale, initialAttempts: 1, initialCode: serializeWorksheet(sheet), ...extra });
};

describe('the fixture is real compiled evidence', () => {
  it('fixture-e16 was compiled warning-free by MSVC; stdout is the clean program’s; the table passes conditionProblems', () => {
    expect(trace.compiler).toMatch(/Microsoft .*C\/C\+\+ Optimizing Compiler Version 19\./);
    expect(trace.stdout).toBe(lf(readFileSync(new URL(`exams/${id}.out`, root), 'latin1')));
    expect(conditionProblems(lesson, trace, code)).toEqual([]);
  });
});

describe('E16 sets from the run', () => {
  it('a set is the characters a line prints, spaces dropped, each once: line 11 prints two letters at a time', () => {
    const [first, second] = lines(trace.stdout);
    expect(printedSet(trace, 7)).toEqual([...new Set(first.replace(/\s/g, ''))].sort());
    expect(printedSet(trace, 11)).toEqual([...new Set(second.replace(/\s/g, ''))].sort());
    expect(second.replace(/\s/g, '').length).toBe(2 * printedSet(trace, 11).length);
    expect(printedSet(trace, 8)).toEqual([]);
  });
  it('set expressions as printed: ∩ before ∪ and −, left to right otherwise, brackets, and three minus signs', () => {
    const sets = { A: ['C', 'E', 'G'], B: ['D', 'G'], C: ['C'] };
    const value = (expr: string) => evalSet(parseSetExpr(expr), sets);
    expect(value('A ∩ B')).toEqual(['G']);
    expect(value('B − A')).toEqual(['D']);
    expect(value('A - B')).toEqual(value('A – B'));
    expect(value('A - B')).toEqual(['C', 'E']);
    expect(value('(A ∩ B) − B')).toEqual([]);
    expect(value('A ∪ B − A')).toEqual(['D']);
    expect(value('A ∪ B ∩ C')).toEqual(['C', 'E', 'G']);
    expect(value('(A ∪ B) ∩ C')).toEqual(['C']);
    for (const bad of ['A ∩', 'A + B', '(A ∩ B', 'A B', '', 'A ∩ Z']) expect(() => value(bad)).toThrow();
  });
  it('the parts’ sets and the worked-answer facts come from the run', () => {
    const named = namedSets(answer, trace);
    expect(named).toEqual({ A: printedSet(trace, 7), B: printedSet(trace, 11) });
    const want = expectedSets(answer, trace);
    expect(want.map(set => set.join(''))).toEqual(['G', 'D', 'CE', '']);
    expect(answerFacts(lesson, trace)).toEqual({ setA: setText(named.A), setB: setText(named.B), part1: '{G}', part2: '{D}', part3: '{C, E}', part4: '{}' });
    expect(answerFacts({ ...lesson, answer: undefined }, trace)).toEqual({});
  });
});

describe('E16 reading a written set', () => {
  it('reads braces, commas, spaces, quotes and runs of letters alike; {} or ∅ is empty; a blank box is no answer', () => {
    for (const written of ['{G, L, V}', 'G L V', 'G,L,V', 'GLV', "'G', 'L', 'V'", 'V L G', '{ V, G, L, G }']) expect(readSet(written)).toEqual(['G', 'L', 'V']);
    for (const empty of ['{}', '{ }', '∅', ' ∅ ']) expect(readSet(empty)).toEqual([]);
    // Curly quotes, as a phone's smart punctuation types them, frame a set like straight ones (Relief's 01:40 P3).
    for (const curly of ['{‘G’, ‘L’, ‘V’}', '“G” “L” “V”']) expect(readSet(curly)).toEqual(['G', 'L', 'V']);
    for (const blank of ['', '   ', undefined]) expect(readSet(blank)).toBe(null);
    // C characters keep their case.
    expect(sameSet(readSet('g')!, ['G'])).toBe(false);
    expect(setText(['G', 'L'])).toBe('{G, L}');
    expect(setText([])).toBe('{}');
  });
  it('the answer is one line per part; missing lines are blank parts', () => {
    expect(answerParts('G\nD', 4)).toEqual(['G', 'D', '', '']);
    expect(answerParts('G\r\nD\r\nC E\r\n{}', 4)).toEqual(['G', 'D', 'C E', '{}']);
  });
});

describe('E16 marking: one check per part', () => {
  const checks = answerChecks(lesson, trace);
  const marks = (written: string) => checks.map(check => check.test(written));
  it('ids `${id}:k`, one per part (no line count), in order', () => {
    expect(checks.map(check => check.id)).toEqual(['fixture-e16:0', 'fixture-e16:1', 'fixture-e16:2', 'fixture-e16:3']);
    expect(checks.map(check => [check.line, check.part])).toEqual([[null, 0], [null, 1], [null, 2], [null, 3]]);
  });
  it('each part is marked as a set: order and repeats do not count, a wrong or blank part fails alone', () => {
    expect(marks('G\nD\nE C\n{}')).toEqual([true, true, true, true]);
    expect(marks('{G}\n{D}\n{C, E, E}\n∅')).toEqual([true, true, true, true]);
    expect(marks('G\nD G\nC E\n{}')).toEqual([true, false, true, true]);
    expect(marks('G\nD\nC E\n')).toEqual([true, true, true, false]);
    // A set with a character missing, or one too many, is a different set.
    expect(marks('G\nD\nC\n{}')).toEqual([true, true, false, true]);
    expect(marks('G\nD\nC E G\n{}')).toEqual([true, true, false, true]);
    expect(marks('g\nD\nC E\n{}')).toEqual([false, true, true, true]);
    // The printed output itself is not an answer here.
    expect(marks(printed).every(Boolean)).toBe(false);
  });
  it('a printed answer still gets the printed-line checks, unchanged', () => {
    const plain = { ...lesson, answer: undefined };
    expect(answerChecks(plain, trace).map(check => check.id)).toEqual(outputChecks(id, trace.stdout).map(check => check.id));
  });
  it('labels: “1 A ∩ B is exactly right”, and the bare expression for a part with no number (EN and TH)', () => {
    expect(checks.map(check => checkLabel(lesson, check).en)).toEqual(['1 A ∩ B is exactly right', '2 B − A is exactly right', '3 A - B is exactly right', '(A ∩ B) − B is exactly right']);
    // Thai gives the number its word and a colon, so no number stands right before the set (Relief's 16:54 P3).
    expect(checks.map(check => checkLabel(lesson, check).th)).toEqual(['คำตอบข้อ 1: A ∩ B ถูกต้องทุกตัว', 'คำตอบข้อ 2: B − A ถูกต้องทุกตัว', 'คำตอบข้อ 3: A - B ถูกต้องทุกตัว', 'คำตอบ (A ∩ B) − B ถูกต้องทุกตัว']);
    expect(checkLabel({}, outputChecks(id, trace.stdout)[0]).en).toBe('Line 1 of the output is exactly right');
  });
});

describe('E16 at: \'out\' columns: what a line prints in the row', () => {
  it('holds the row’s printed text, ends trimmed, only in its own loop’s rows; it shows once printed', () => {
    expect(rounds.rows.map(round => round.loop)).toEqual([0, 0, 0, 1, 1]);
    const [first, second] = lines(trace.stdout).map(line => line.trim().split(' '));
    expect(rounds.rows.filter(round => round.loop === 0).map(round => round.cells.a.value)).toEqual(first);
    expect(rounds.rows.filter(round => round.loop === 1).map(round => round.cells.b.value)).toEqual(second);
    const at = [...outs(7), ...outs(11)].sort((a, b) => a - b);
    expect(rounds.rows.map(round => (round.cells.a ?? round.cells.b).revealAt)).toEqual(at);
    expect(rounds.rows.map(round => (round.cells.a ?? round.cells.b).pauseAt)).toEqual(at);
  });
  it('a wrong or blank one stops the paper replay before its line prints; blanks in another loop’s box match', () => {
    const paper = grid(rounds);
    expect(paperLimit(trace, rounds, table, paper, '', 'edges-free', false)).toEqual({ limit: n, pause: null });
    const wrong = paper.map((row, r) => (r === 1 ? [row[0], 'F', row[2]] : row));
    const found = paperLimit(trace, rounds, table, wrong, '', 'edges-free', false);
    expect(found).toEqual({ limit: outs(7)[1], pause: { kind: 'wrong', round: 1, col: 1, mine: 'F' } });
    // Up to the pause, the screen holds only the letters the paper already has.
    expect(trace.steps.slice(0, found.limit).filter(step => step.kind === 'out').map(step => step.out!.trim())).toEqual([paper[0][1]]);
    // The letter the paper has there is quoted, as in a char column (Relief's 22:29 P3).
    expect(diffText(ctxFor(), found.pause!, found.limit)).toBe("Row 2, column “line 7 prints”: your paper says 'F'. The replay stops just before line 7.");
    // A blank one stops there too, guard or not: the line would print a letter the paper lacks (Relief's 22:29 P2).
    const blank = paper.map((row, r) => (r === 1 ? [row[0], '', row[2]] : row));
    expect(paperLimit(trace, rounds, table, blank, '', 'edges-free', false)).toEqual({ limit: outs(7)[1], pause: { kind: 'empty', round: 1, col: 1 } });
    // x filled in and every letter left blank: the first learner row stops it, so the replay never prints the sets.
    const letters = paper.map((row, r) => (r < table.example ? row : [row[0], '', '']));
    expect(paperLimit(trace, rounds, table, letters, '', 'edges-free', false).limit).toBe(outs(7)[1]);
    // A row whose line prints only spaces holds '' there: a blank cell is then right, and nothing pauses.
    const spaced: Rounds = { ...rounds, rows: rounds.rows.map((round, r) => (r === 1 ? { ...round, cells: { ...round.cells, a: { ...round.cells.a, value: '' } } } : round)) };
    expect(paperLimit(trace, spaced, table, blank, '', 'edges-free', false)).toEqual({ limit: n, pause: null });
  });
  it('a sets answer is not printed text: without the flag, the first print would always stop the replay', () => {
    const paper = grid(rounds); const sets = 'G\nD\nC E\n{}';
    expect(paperLimit(trace, rounds, table, paper, sets)).toEqual({ limit: outs(7)[0], pause: { kind: 'output', line: 7 } });
    expect(paperLimit(trace, rounds, table, paper, sets, 'edges-free', false).pause).toBe(null);
    const handed = { answer: sets, rows: paper.slice(table.example) };
    expect(replayLimit(trace, rounds, table, { passed: false, revealed: false, hints: 1, last: handed, answerIsPrinted: false }).limit).toBe(n);
  });
  it('named “line 7 prints”; the strip points at its printf; the sheet’s header says “→ prints”', () => {
    const t = copyFor('en', lesson);
    expect(columnName(t, table.columns[1])).toBe('line 7 prints');
    expect(columnName(copyFor('th', lesson), table.columns[1])).toBe('บรรทัด 7 พิมพ์');
    const { line, hl } = columnLine(lesson, code, table.columns[1]);
    expect([line, code[line - 1].slice(hl![0], hl![1])]).toEqual([7, table.columns[1].code]);
    const head = render().match(/<thead>[\s\S]*?<\/thead>/)?.[0] ?? '';
    const sr = [...head.matchAll(/<span class="trace-sr">([\s\S]*?)<\/span><span aria-hidden/g)].map(match => text(match[1]));
    expect(sr[1]).toBe(`line 7, ${table.columns[1].code}, prints, loop on line 5 only`);
    expect(text(head)).toContain('→ prints');
    // A text keyboard: the cell holds letters.
    expect(render()).toContain(`id="${id}-r1-c1" maxLength="12" inputMode="text"`);
  });
  it('the computer’s table names the column and shows the printed letters', () => {
    const html = withProse(createElement(ComputerTable, { ctx: ctxFor(), at: n, mine: [], flag: null, caption: 'The computer’s table' }));
    expect(text(html.match(/<thead>[\s\S]*?<\/thead>/)![0])).toContain('line 7 prints');
    expect(text(html)).toContain('DD');
  });
});

const withProse = (element: ReturnType<typeof createElement>, locale: Locale = 'en') =>
  renderToStaticMarkup(createElement(ProseContext.Provider, { value: { locale, words: lessonWords(lesson, trace, code), learner: '' } }, element));

describe('E16 answer box, result and worked answer (SSR)', () => {
  it('the sheet asks for sets, not printed text; a wrong hand-in says a set is different (EN and TH)', () => {
    expect(text(render())).toContain('then write each set the question asks for in the answer box.');
    expect(text(render())).not.toContain('write exactly what the program prints');
    expect(text(handedIn('G'))).toContain('Not yet: at least one set is different.');
    expect(text(handedIn('G', 'th'))).toContain('ยังไม่ใช่: มีอย่างน้อยหนึ่งเซตที่ยังไม่ตรง');
    // A printed-answer lesson keeps its words.
    expect(copyFor('en', { ...lesson, answer: undefined }).instruction).toMatch(/write exactly what the program prints in the answer box\.$/);
  });
  it('one labelled box per part (the first is the answer box’s target), the sets help, no “Show spaces”', () => {
    const html = render();
    const box = html.match(/<section class="trace-answer"[\s\S]*?<\/section>/)?.[0] ?? '';
    expect(box).toContain('<fieldset class="trace-sets"');
    expect(text(box)).toContain('Write each set');
    expect(text(box)).toContain('Write {} for a set with nothing in it.');
    expect([...box.matchAll(/<input id="([^"]+)"/g)].map(match => match[1])).toEqual([`${id}-answer`, `${id}-answer-1`, `${id}-answer-2`, `${id}-answer-3`]);
    expect(text(box)).toContain('1 A ∩ B =');
    expect(box).toContain('<label for="fixture-e16-answer-3"> <code translate="no" lang="en" dir="ltr">(A ∩ B) − B</code> =</label>');
    expect(box).not.toContain('<textarea');
    expect(text(box)).not.toContain('Show spaces');
    expect(text(box)).toContain('when every set is exactly right');
    expect(html).toContain(`href="#${id}-answer"`);
  });
  it('under each box, how the checker reads it, as code: “read as {C, E}”', () => {
    const rows = grid(rounds).slice(table.example);
    const sheet: Worksheet = { v: 1, answer: 'g\n\nE C C', rows, last: null, trap: '', watched: false };
    const box = render({ initialCode: serializeWorksheet(sheet) }).match(/<section class="trace-answer"[\s\S]*?<\/section>/)?.[0] ?? '';
    const reads = [...box.matchAll(/<small id="[^"]+-read" class="trace-set-read">([\s\S]*?)<\/small>/g)].map(match => text(match[1]));
    expect(reads).toEqual(['read as {g}', '', 'read as {C, E}', '']);
    expect(box).toContain('read as <code translate="no" lang="en" dir="ltr">{C, E}</code>');
  });
  it('a hand-in: each part checked on its own, the answer echoed part by part', () => {
    const html = handedIn('G\nD G\nC E\n');
    const result = html.match(/<section class="trace-result"[\s\S]*?<\/section>/)?.[0] ?? '';
    expect(text(result)).toContain('1 A ∩ B is exactly right: right');
    expect(text(result)).toContain('2 B − A is exactly right: not yet');
    expect(text(result)).toContain('(A ∩ B) − B is exactly right: not yet');
    expect(text(result.match(/<pre class="trace-echo"[\s\S]*?<\/pre>/)![0])).toBe('1 A ∩ B = G\n2 B − A = D G\n3 A - B = C E\n(A ∩ B) − B = —');
    // A right paper and a sets answer never pause on printed text, so there is no difference to show.
    expect(result).not.toContain('trace-diff');
    expect(text(handedIn('G\nD\nC E\n{}'))).toContain('Exactly right!');
  });
  it('the worked answer lists each set and each part’s set, from the run', () => {
    const html = render({ initialHints: 2, initialAnswerRevealed: true });
    const worked = html.match(/<div class="trace-worked">[\s\S]*?<\/table>/)?.[0] ?? '';
    expect(text(worked)).toContain('Each set, from what the program prints:');
    expect(text(worked)).toContain('A = {C, E, G}\nB = {D, G}\n1 A ∩ B = {G}\n2 B − A = {D}\n3 A - B = {C, E}\n(A ∩ B) − B = {}');
    expect(text(worked)).toContain('A is {C, E, G} and B is {D, G}, so A ∩ B is {G}.');
  });
});

describe('E16 in Thai: no Latin word outside code', () => {
  const prose = (html: string) => html
    .replace(/<(ol|textarea|output|code|span|pre)\b[^>]*translate="no"[^>]*>[\s\S]*?<\/\1>/g, ' ')
    .replace(/<code\b[^>]*>[\s\S]*?<\/code>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;|&#x?[0-9a-f]+;/gi, ' ');
  const latin = (html: string) => [...prose(html).matchAll(/[A-Za-z]{3,}/g)].map(match => match[0]).filter(word => !['MSVC', 'Microsoft', 'XP'].includes(word));
  it('the answer box, a hand-in and the worked answer', () => {
    expect(latin(render({ locale: 'th', initialHints: 2, initialAnswerRevealed: true }))).toEqual([]);
    expect(latin(handedIn('G\nD G\nC E\n', 'th'))).toEqual([]);
    expect(text(handedIn('G\nD G\nC E\n', 'th'))).toContain('คำตอบข้อ 1: A ∩ B ถูกต้องทุกตัว');
  });
});
