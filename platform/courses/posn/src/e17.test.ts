// E17 a box in the code, on a small MSVC-compiled fixture (test-only, not a lesson):
//   exams/fixture-e17.*: for(k = 1; k < 10; k++) { y = 2*k + 1; sum = sum + y; printf("%d ", y); }, then
//   printf("\nsum = %d\n", sum). Two lessons box two pieces of the same program: the loop's bound 10 on line 5 (the
//   answer is the box's value) and the expression 2*k + 1 on line 7 (the answer is the sum of the numbers line 9 prints).
// The player shows □ in place of the box's text everywhere (box.ts boxed); a box whose value is the answer is never
// given away: the paper replay stops before the last pass of the loop the box ends, whose check would show it
// (boxStop). Every value below comes from the compiled run or its stdout.
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { buildTrace, lf, readEvidence } from '../scripts/trace-build.ts';
import { BOX, boxed, boxProblems, boxSpan, boxStop, numberAnswer, printedNumbers, readNumber } from './box.ts';
import { lessonWords, ProseContext, thaiPieces } from './components/Prose.tsx';
import { ReplayDialog } from './components/ReplayDialog.tsx';
import { diffText } from './components/ResultCard.tsx';
import { copyFor, type Ctx } from './components/shared.ts';
import { conditionProblems } from './conditions.ts';
import { checkLamp, narrate } from './narrate.ts';
import { answerChecks, answerFacts } from './sets.ts';
import { checkLabel, TracePlayground } from './TracePlayground.tsx';
import {
  deriveRounds, emptyWorksheet, hlText, lessonLines, paperLimit, replayLimit, serializeWorksheet, states, type Reason, type Rounds,
} from './trace-core.ts';
import type { CompiledTrace, Copy, Locale, TraceLesson, TraceTable, Worksheet } from './types.ts';

const root = new URL('../', import.meta.url);
const id = 'fixture-e17';
const trace = buildTrace(readEvidence(root, id));
const display = lf(readFileSync(new URL(`exams/${id}.display.txt`, root), 'utf8')).replace(/\n$/, '');
const n = trace.steps.length;
const c = (en: string, th: string): Copy => ({ en, th });
const table: TraceTable = {
  round: { line: 5, hl: 'k < 10', var: 'k' },
  columns: [
    { id: 'k', var: 'k', line: 5, code: 'k', at: 'start', guide: '' },
    { id: 'y', var: 'y', line: 7, code: 'y = 2*k + 1;', guide: '', guard: true },
    { id: 'sum', var: 'sum', line: 8, code: 'sum = sum + y;', guide: '' },
  ],
  example: 1, startRows: 2, maxRows: 12,
};
/** The loop's bound is the box, and its value is the answer (kind 'blank'). */
const bound: TraceLesson = {
  format: 'trace', id, module: 'posn-fixture', order: 1, time: 5,
  title: c('Fixture', 'ตัวอย่างทดสอบ'),
  paper: { id: 'fixture', year: 2569, questions: 1, points: 2, minutes: 10, name: c('Test fixture', 'ตัวอย่างทดสอบ') },
  number: 1, points: 2,
  prompt: c('The program prints sum = 99. What value goes in the box?', 'โปรแกรมพิมพ์ sum = 99 ค่าในกรอบสี่เหลี่ยมคือเท่าใด'),
  citation: c('Test fixture', 'ตัวอย่างทดสอบ'), source: c('Test fixture compiled with MSVC.', 'ตัวอย่างทดสอบที่คอมไพล์ด้วย MSVC'),
  code: display, spacing: 'edges-free', answerInput: 'numeric', answer: { kind: 'blank' }, blank: { line: 5, text: '10' }, table, quiz: [],
  hints: [c('Count the rounds until sum is 99.', 'ลองนับรอบจนกว่า sum จะเป็น 99'), c('The loop stops at the first false check.', 'ลูปหยุดเมื่อเงื่อนไขเป็นเท็จครั้งแรก')],
  worked: c('The loop runs for k = {first} to {last}, so the box is {box}.', 'ลูปทำงานเมื่อ k = {first} ถึง {last} ดังนั้นค่าในกรอบสี่เหลี่ยมคือ {box}'),
  habits: [c('Find where the loop stops.', 'หาจุดที่ลูปหยุด')],
  recap: { did: c('Traced it.', 'ไล่โค้ดแล้ว'), changed: c('A bound.', 'ขอบเขตของลูป'), bigIdea: c('A loop stops at its first false check.', 'ลูปหยุดเมื่อเงื่อนไขเป็นเท็จครั้งแรก'), tryAtHome: c('Try 2*k.', 'ลอง 2*k') },
  notePrompt: c('What did you notice?', 'สังเกตเห็นอะไร?'), predict: c('Will it be right first time?', 'จะถูกตั้งแต่ครั้งแรกไหม?'),
  narration: {}, lineNotes: {}, forbidden: [],
  starter: serializeWorksheet(emptyWorksheet(table)),
  trace: () => Promise.resolve(trace),
};
/** The expression on line 7 is the box; the answer is the sum of the numbers line 9 prints (kind 'printed-sum'). */
const sum: TraceLesson = {
  ...bound, points: 3, answer: { kind: 'printed-sum', line: 9 }, blank: { line: 7, text: '2*k + 1' },
  prompt: c('The box on line 7 holds twice k plus one. What is the sum of the numbers line 9 prints?', 'กรอบสี่เหลี่ยมบรรทัด 7 คือสองเท่าของ k บวกหนึ่ง ผลรวมของตัวเลขที่บรรทัด 9 พิมพ์ออกมาเท่ากับเท่าใด'),
  worked: c('Line 9 prints {numbers} = {numberSum}.', 'บรรทัด 9 พิมพ์ {numbers} = {numberSum}'),
};
const code = lessonLines(bound);
const rounds = deriveRounds(trace, table, code);
const stop = boxStop(bound, trace);
const grid = (use: Rounds) => use.rows.map(round => table.columns.map(column => round.cells[column.id]?.value ?? ''));
/** The page's text with tags dropped and entities read (&lt; -> <). */
const text = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"');
const render = (use: TraceLesson, extra: Record<string, unknown> = {}) =>
  renderToStaticMarkup(createElement(TracePlayground, { lesson: use, locale: 'en', trace, ...extra } as Parameters<typeof TracePlayground>[0]));
const handedIn = (use: TraceLesson, written: string, extra: Record<string, unknown> = {}, rows = grid(rounds).slice(table.example)) => {
  const sheet: Worksheet = { v: 1, answer: written, rows, last: { answer: written, rows }, trap: '', watched: false };
  return render(use, { initialAttempts: 1, initialCode: serializeWorksheet(sheet), ...extra });
};
/** The player's view of a lesson: the boxed lesson and trace, as TracePlayground's Sheet makes them. */
const shownCtx = (use: TraceLesson, locale: Locale = 'en'): Ctx => {
  const shown = boxed(use, trace); const lines = lessonLines(shown.lesson);
  return { id, locale, t: copyFor(locale, shown.lesson), lesson: shown.lesson, trace: shown.trace, rounds: deriveRounds(shown.trace, shown.lesson.table, lines), memory: states(shown.trace), code: lines };
};
const renderReplay = (use: TraceLesson, gate: { limit: number; reason: Reason }, start: number, locale: Locale = 'en') => {
  const ctx = shownCtx(use, locale);
  return renderToStaticMarkup(createElement(ProseContext.Provider, { value: { locale, words: lessonWords(ctx.lesson, ctx.trace, ctx.code), learner: '' } }, createElement(ReplayDialog, {
    ctx, gate, start, open: gate.reason !== 'all', trap: 'ok', mine: [], flag: null,
    onTrap: () => undefined, onWatched: () => undefined, onClose: () => undefined,
  })));
};

describe('the fixture is real compiled evidence', () => {
  it('fixture-e17 was compiled warning-free by MSVC; stdout is the clean program’s; both lessons pass conditionProblems and boxProblems', () => {
    expect(trace.compiler).toMatch(/Microsoft .*C\/C\+\+ Optimizing Compiler Version 19\./);
    expect(trace.stdout).toBe(lf(readFileSync(new URL(`exams/${id}.out`, root), 'latin1')));
    expect(trace.stdout).toBe('3 5 7 9 11 13 15 17 19 \nsum = 99\n');
    for (const use of [bound, sum]) {
      expect(conditionProblems(use, trace, code)).toEqual([]);
      expect(boxProblems(use, trace)).toEqual([]);
    }
    expect(rounds.rows.map(round => round.cells.k.value)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9']);
  });
});

describe('E17 where the box is', () => {
  it('its printed line and the part of it the compiled text takes; anything not there exactly once throws', () => {
    expect(boxSpan(bound)).toEqual({ line: 5, start: code[4].indexOf('10'), end: code[4].indexOf('10') + 2 });
    expect(boxSpan(sum)).toEqual({ line: 7, start: code[6].indexOf('2*k'), end: code[6].indexOf(';') });
    expect(boxSpan({ ...bound, blank: undefined })).toBe(null);
    // '1' is in "k = 1" and in "10"; 'k' is three times on line 5; '99' is not on line 5; '' is nowhere.
    for (const text of ['1', 'k', '99', '']) expect(() => boxSpan({ ...bound, blank: { line: 5, text } }), text).toThrow(/exactly once/);
  });
});

describe('E17 boxed: the player’s view of the code', () => {
  const shown = boxed(bound, trace); const lines = lessonLines(shown.lesson);
  it('the code shows □ in place of the box’s text, and only there', () => {
    expect(lines[4]).toBe('    for(k = 1; k < □; k++)');
    expect(lines.filter((_, i) => i !== 4)).toEqual(code.filter((_, i) => i !== 4));
    expect(shown.lesson.code).not.toContain('k < 10');
    // The lesson itself is untouched, and the box's value is kept for the marking and the worked answer.
    expect(bound.code).toContain('k < 10');
    expect(shown.lesson.blank).toEqual({ line: 5, text: '10' });
  });
  it('every step on the box’s line points at the boxed line (k++ moves one place left); every other step is the same', () => {
    const parts = (lesson: TraceLesson, run: CompiledTrace) => run.steps.map(step => hlText(lessonLines(lesson), step));
    const before = parts(bound, trace); const after = parts(shown.lesson, shown.trace);
    expect([...new Set(after.filter((_, i) => trace.steps[i].line === 5))]).toEqual(['k = 1', 'k < □', 'k++']);
    expect(after.map(part => part.replace(BOX, '10'))).toEqual(before);
    expect(shown.trace.steps.find(step => step.kind === 'update')!.hl).toEqual([22, 25]);
    expect(shown.trace.steps.filter(step => step.line !== 5)).toEqual(trace.steps.filter(step => step.line !== 5));
    expect(shown.trace.stdout).toBe(trace.stdout);
  });
  it('the table’s loop quotes □ too, so the rounds are the compiled program’s', () => {
    expect(shown.lesson.table.round.hl).toBe('k < □');
    expect(deriveRounds(shown.trace, shown.lesson.table, lines)).toEqual(rounds);
    expect(conditionProblems(shown.lesson, shown.trace, lines)).toEqual([]);
    const other = boxed(sum, trace);
    expect(other.lesson.table.columns.map(column => column.code)).toEqual(['k', 'y = □;', 'sum = sum + y;']);
    expect(deriveRounds(other.trace, other.lesson.table, lessonLines(other.lesson))).toEqual(rounds);
  });
  it('every loop check, row check, condition and column code that quotes the box is boxed; the rest stay', () => {
    const quoting: TraceLesson = {
      ...bound,
      table: { ...table, then: [{ line: 5, hl: 'k < 10', var: 'k' }, { line: 8, hl: 'sum', var: 'sum' }], outer: { line: 5, hl: 'k < 10', var: 'k' }, rowsWhen: [{ line: 5, hl: 'k < 10' }],
        columns: [...table.columns, { id: 'e', var: 'k', line: 5, code: 'k < 10', at: 'exit', guide: '' }] },
      conditions: [{ line: 5, hl: 'k < 10', role: 'loop' }, { line: 5, role: 'loop' }, { line: 8, hl: 'sum = sum + y', role: 'loop' }],
    };
    const { lesson } = boxed(quoting, trace);
    expect([lesson.table.then!.map(item => item.hl), lesson.table.outer!.hl, lesson.table.rowsWhen!.map(item => item.hl)]).toEqual([['k < □', 'sum'], 'k < □', ['k < □']]);
    expect(lesson.table.columns.map(column => column.code)).toEqual(['k', 'y = 2*k + 1;', 'sum = sum + y;', 'k < □']);
    expect(lesson.conditions).toEqual([{ line: 5, hl: 'k < □', role: 'loop' }, { line: 5, role: 'loop' }, { line: 8, hl: 'sum = sum + y', role: 'loop' }]);
  });
  it('a lesson without a box is played as it is', () => {
    const plain = { ...bound, answer: undefined, blank: undefined };
    const same = boxed(plain, trace);
    expect(same.lesson).toBe(plain);
    expect(same.trace).toBe(trace);
  });
  it('lesson data that cuts the box is refused: a column quoting part of it, or a step starting inside it', () => {
    const cut = { ...sum, table: { ...table, columns: [...table.columns, { id: 'z', var: 'y', line: 7, code: '2*k', guide: '' }] } };
    expect(() => boxed(cut, trace)).toThrow(/cuts the box/);
    expect(boxProblems(cut, trace)).toEqual(['"2*k" on line 7 cuts the box']);
    const start = code[6].indexOf('2*k');
    const inside = { ...trace, steps: trace.steps.map(step => (step.line === 7 ? { ...step, hl: [start + 2, start + 5] as [number, number] } : step)) };
    expect(() => boxed(sum, inside)).toThrow(/inside the box/);
    expect(boxProblems(sum, inside)[0]).toMatch(/^step \d+ starts or ends inside the box$/);
  });
});

describe('E17 the narration and the check lamp show the box, never its value', () => {
  const view = shownCtx(bound); const viewSum = shownCtx(sum);
  const say = (ctx: Ctx, i: number, locale: Locale = 'en') => narrate(ctx.lesson, ctx.trace, ctx.rounds, i, locale, ctx.memory);
  const checks = trace.steps.flatMap((step, i) => (step.kind === 'cond' ? [i] : []));
  it('the loop check reads “is k < □? 1 < □ is true”, and its last check “10 < □ is false” (EN and TH)', () => {
    const exit = rounds.exit!.at;
    expect(say(view, checks[0])).toBe('Line 5: is k < □? 1 < □ is true, so round 1 runs.');
    expect(say(view, checks[0], 'th')).toBe('บรรทัด 5: k < □ หรือไม่? 1 < □ เป็นจริง จึงทำรอบที่ 1');
    expect(say(view, exit)).toBe('Line 5: is k < □? 10 < □ is false, so the loop ends.');
    expect(checkLamp(view.lesson, view.trace, view.rounds, checks[0] + 1, 'en', view.memory)?.text).toBe('1 < □ is true: round 1 runs');
    expect(checkLamp(view.lesson, view.trace, view.rounds, exit + 1, 'th', view.memory)?.text).toBe('10 < □ เป็นเท็จ: ลูปจบ');
  });
  it('a box on the right of = reads as what it puts in the variable: “y = □ puts 3 in y”, never “y = □ = 3”', () => {
    const first = trace.steps.findIndex(step => step.line === 7);
    expect(say(viewSum, first)).toBe('Line 7: y = □ puts 3 in y.');
    expect(say(viewSum, first, 'th')).toBe('บรรทัด 7: y = □ ใส่ 3 ลงใน y');
  });
  it('no sentence and no lamp in either lesson quotes the box’s text', () => {
    for (const [ctx, hidden] of [[view, 'k < 10'], [viewSum, '2*k']] as const) {
      for (const locale of ['en', 'th'] as const) {
        for (let i = 0; i < n; i++) {
          expect(say(ctx, i, locale)).not.toContain(hidden);
          expect(checkLamp(ctx.lesson, ctx.trace, ctx.rounds, i + 1, locale, ctx.memory)?.text ?? '').not.toContain(hidden);
        }
      }
    }
  });
  it('Thai keeps “k < □” as one piece of code; “1 < □” is a value, as “1 < 10” would be', () => {
    expect(thaiPieces('บรรทัด 5: k < □ หรือไม่? 1 < □ เป็นจริง').filter(piece => piece.code).map(piece => piece.text)).toEqual(['k < □']);
    expect(thaiPieces('y = □ ใส่ 3 ลงใน y').filter(piece => piece.code).map(piece => piece.text)).toEqual(['y = □', 'y']);
  });
});

describe('E17 the gate: the replay never plays the check that gives the box away', () => {
  const paper = grid(rounds);
  it('the stop is the last TRUE check that covers the box, the one before the first FALSE one: here round 9’s check; other lessons have none', () => {
    // The FALSE check (10 < □) gives the value away, and so does the pass before it (k = 9 runs, then k is 10): the
    // replay stops before round 9's check (Relief's 22:29 P2).
    expect(trace.steps[stop]).toMatchObject({ kind: 'cond', line: 5, cond: true });
    expect(stop).toBe(rounds.rows.at(-1)!.start);
    expect(trace.steps.findIndex((step, i) => i > stop && step.kind === 'cond' && step.line === 5)).toBe(rounds.exit!.at);
    expect(boxStop(sum, trace)).toBe(-1);
    expect(boxStop({ ...bound, answer: undefined }, trace)).toBe(-1);
  });
  it('a right paper replays up to the stop, and says why (box) without saying where the box decides; without the stop it would play to the end', () => {
    expect(paperLimit(trace, rounds, table, paper, '', 'edges-free', false, stop)).toEqual({ limit: stop, pause: { kind: 'box' } });
    expect(paperLimit(trace, rounds, table, paper, '', 'edges-free', false)).toEqual({ limit: n, pause: null });
    // The stop is the last row's start, so every row before it is compared and the last row is not: the card says the
    // rounds after it are not compared, as for a stop before the last row (2567m Q4 and Q8; Relief's 08:28 and 10:04
    // P3s). A stop inside the last row, after its start, leaves nothing out and gets the plain card.
    expect(stop).toBe(rounds.rows.at(-1)!.start);
    expect(diffText(shownCtx(bound), { kind: 'box' }, stop)).toBe('Your working space matches the computer up to here; the rounds after it are not compared. The replay goes no further, so that it never gives away the value in the box. Use your table to work out the box.');
    expect(diffText(shownCtx(bound, 'th'), { kind: 'box' }, stop)).toBe('พื้นที่ทดตรงกับคอมพิวเตอร์ถึงตรงนี้แล้ว ส่วนรอบหลังจากนี้ยังไม่ได้เทียบ รีเพลย์จะไม่เล่นต่อจากนี้ เพื่อไม่ให้บอกค่าในกรอบสี่เหลี่ยม ลองใช้ตารางในพื้นที่ทดหาค่าในกรอบเอง');
    expect(diffText(shownCtx(bound), { kind: 'box' }, stop + 1)).toBe('Your working space matches the computer up to here. The replay goes no further, so that it never gives away the value in the box. Use your table to work out the box.');
  });
  it('a difference before the stop is shown first; an extra row stops at the stop too, told without its row number', () => {
    const wrong = paper.map((row, r) => (r === 3 ? [row[0], '8', row[2]] : row));
    expect(paperLimit(trace, rounds, table, wrong, '', 'edges-free', false, stop).pause).toEqual({ kind: 'wrong', round: 3, col: 1, mine: '8' });
    expect(paperLimit(trace, rounds, table, paper.slice(0, 4), '', 'edges-free', false, stop)).toEqual({ limit: rounds.rows[4].start, pause: { kind: 'missing', round: 4 } });
    // An extra row: the loop's exit would show the value, and "row 10" would count the computer's rows.
    const extra = paperLimit(trace, rounds, table, [...paper, ['10', '21', '120']], '', 'edges-free', false, stop);
    expect(extra).toEqual({ limit: stop, pause: { kind: 'box', extra: true } });
    expect(diffText(shownCtx(bound), extra.pause!, extra.limit)).toBe('Your paper goes on after the loop has ended. The replay goes no further, so that it never gives away the value in the box. Look again at where the loop ends.');
    expect(diffText(shownCtx(bound), extra.pause!, extra.limit)).not.toMatch(/\d/);
    // A slip in the last row comes after the stop, so the replay shows the stop instead: it cannot play that row.
    const late = paper.map((row, r) => (r === 8 ? [row[0], '8', row[2]] : row));
    expect(paperLimit(trace, rounds, table, late, '', 'edges-free', false, stop)).toEqual({ limit: stop, pause: { kind: 'box' } });
  });
  it('the replay: hint 1 and a right paper stop there (reason box); the right answer or Show one answer opens the rest', () => {
    const last = { answer: '9', rows: paper.slice(table.example) };
    const gate = (s: Partial<Parameters<typeof replayLimit>[3]>) => replayLimit(trace, rounds, table, { passed: false, revealed: false, hints: 1, last, answerIsPrinted: false, boxAt: stop, ...s });
    expect(gate({})).toEqual({ limit: stop, reason: 'box' });
    expect(gate({ hints: 0 }).reason).toBe('example');
    expect(gate({ passed: true })).toEqual({ limit: n, reason: 'all' });
    expect(gate({ revealed: true })).toEqual({ limit: n, reason: 'all' });
    // Hint 2 alone never reaches the last row, so it never reaches the stop either.
    expect(gate({ hints: 2, last: null }).limit).toBeLessThan(rounds.rows.at(-1)!.start + 1);
  });
  it('the replay paused at the stop says why, shows the box in the code, and the lamp still reads 8 < □', () => {
    const html = renderReplay(bound, { limit: stop, reason: 'box' }, stop);
    expect(text(html)).toContain('Paused here, so that the replay never gives away the value in the box. Work it out, then hand in your answer.');
    expect(text(html)).toContain('8 < the box is true: round 8 runs');
    expect(text(html)).not.toContain('9 < the box');
    expect(html).toContain('<span class="trace-box"><span class="trace-sr" lang="en">the box</span></span>');
    expect(text(html)).not.toContain('k < 10');
    // After the right answer the whole run plays, with the box still a box.
    const all = renderReplay(bound, { limit: n, reason: 'all' }, n);
    expect(text(all)).toContain('10 < the box is false: the loop ends');
    expect(text(all)).not.toContain('k < 10');
  });
});

describe('E17 marking: one number', () => {
  it('reads a whole number: spaces at the ends and a leading + do not count; anything else is no number', () => {
    // A typographic minus (U+2212) or an en dash reads as - (Relief's 23:52 P3); an em dash, or a sign after +, does not.
    for (const [written, value] of [['10', 10], [' 10 ', 10], ['+10', 10], ['010', 10], ['-12', -12], ['0', 0], ['−6', -6], [' –6 ', -6]] as const) expect(readNumber(written), written).toBe(value);
    for (const written of ['', '  ', undefined, '1 0', '10.0', 'ten', '□ = 10', 'k < 10', '+-1', '—6', '+−6', '6−']) expect(readNumber(written), String(written)).toBe(null);
  });
  it('the numbers a line prints, from each printf: a minus is a sign only after no letter or digit', () => {
    expect(printedNumbers(trace, 9)).toEqual([3, 5, 7, 9, 11, 13, 15, 17, 19]);
    expect(printedNumbers(trace, 11)).toEqual([99]);
    expect(printedNumbers(trace, 7)).toEqual([]);
    const made = { ...trace, steps: [{ line: 3, hl: [0, 1] as [number, number], kind: 'out' as const, out: '3-4, x1 = -2;7\n' }] };
    expect(printedNumbers(made, 3)).toEqual([3, 4, -2, 7]);
  });
  it('the box’s value or the printed sum, one check `${id}:0` each', () => {
    expect([numberAnswer(bound, trace), numberAnswer(sum, trace), numberAnswer({ ...bound, answer: undefined }, trace)]).toEqual([10, 99, null]);
    const marks = (use: TraceLesson, written: string) => answerChecks(use, trace).map(check => check.test(written));
    expect(answerChecks(bound, trace).map(check => [check.id, check.line])).toEqual([[`${id}:0`, null]]);
    expect(answerChecks(sum, trace).map(check => [check.id, check.line])).toEqual([[`${id}:0`, null]]);
    for (const right of ['10', ' 10', '+10']) expect(marks(bound, right)).toEqual([true]);
    for (const wrong of ['9', '11', '', 'k < 10', '99']) expect(marks(bound, wrong)).toEqual([false]);
    expect(marks(sum, '99')).toEqual([true]);
    // Every number the program prints (with line 11's 99) is 198; the last y is 19.
    for (const wrong of ['198', '19', '3 + 5 + 7 + 9 + 11 + 13 + 15 + 17 + 19', trace.stdout]) expect(marks(sum, wrong)).toEqual([false]);
  });
  it('labels (EN and TH), and the worked-answer facts: {box}, {numbers} and {numberSum}', () => {
    const [box] = answerChecks(bound, trace); const [total] = answerChecks(sum, trace);
    expect(checkLabel(bound, box)).toEqual({ en: 'The value in the box is right', th: 'ค่าในกรอบสี่เหลี่ยมถูกต้อง' });
    expect(checkLabel(sum, total)).toEqual({ en: 'The sum of the numbers line 9 prints is right', th: 'ผลรวมของตัวเลขที่บรรทัด 9 พิมพ์ถูกต้อง' });
    expect(answerFacts(bound, trace)).toEqual({ box: '10' });
    expect(answerFacts(sum, trace)).toEqual({ box: '2*k + 1', numbers: '3 + 5 + 7 + 9 + 11 + 13 + 15 + 17 + 19', numberSum: '99' });
  });
  it('boxProblems refuses a box answer that a step would show, or that is not a number, and a sum of a line that prints none', () => {
    const shows = { ...sum, answer: { kind: 'blank' as const } };
    expect(boxProblems(shows, trace)).toEqual([
      'box "2*k + 1": a \'blank\' answer is a whole number',
      ...trace.steps.flatMap((step, i) => (step.line === 7 ? [`step ${i} (assign) shows the box's value: only checks may hold it`] : [])),
      'no FALSE check covers the box: nothing would give its value away, so nothing finds it either',
    ]);
    expect(boxProblems({ ...bound, blank: undefined }, trace)).toEqual(["a 'blank' answer needs lesson.blank"]);
    expect(boxProblems({ ...sum, answer: { kind: 'printed-sum', line: 7 } }, trace)).toEqual(['line 7 prints no number']);
  });
});

describe('E17 the player (SSR): the box everywhere, the number answer box, the gate and the worked answer', () => {
  it('the code and the working space show the box, never its text; the sheet asks for the box (EN)', () => {
    const html = render(bound);
    expect(html).toContain('<code>    for(k = 1; k &lt; <span class="trace-box"><span class="trace-sr" lang="en">the box</span></span>; k++)</code>');
    expect(text(html)).not.toContain('k < 10');
    // The only 10 on the page is the code's printed line number 10.
    expect(text(html).match(/\b10\b/g)).toEqual(['10']);
    expect(text(html)).toContain(';10    }11');
    expect(text(html)).toContain('The box in the code hides one value: trace the program in the working space (or on your own paper) to work it out, then write it in the answer box.');
    const other = render(sum);
    expect(other).toContain('<code class="trace-col-code" translate="no" lang="en" dir="ltr">y = <span class="trace-box"><span class="trace-sr" lang="en">the box</span></span>;</code>');
    expect(text(other)).not.toContain('2*k');
    expect(text(other)).toContain('then write the sum the question asks for in the answer box.');
  });
  it('one short number box (no textarea, no “Show spaces”) under “What value goes in the box?” / “What is the sum?”', () => {
    for (const [use, label] of [[bound, 'What value goes in the box?'], [sum, 'What is the sum?']] as const) {
      const box = render(use).match(/<section class="trace-answer"[\s\S]*?<\/section>/)?.[0] ?? '';
      expect(text(box)).toContain(label);
      expect(box).toContain(`<input id="${id}-answer" class="trace-number" maxLength="12" translate="no"`);
      expect(box).toContain('inputMode="numeric"');
      expect(box).not.toContain('<textarea');
      expect(text(box)).not.toContain('Show spaces');
      expect(text(box)).toContain('Write one whole number, in digits.');
      expect(text(box)).toContain('when the number is exactly right');
    }
  });
  it('a wrong hand-in on a right paper: “not the value in the box”, and (after hint 1) the replay stops before the box’s last check', () => {
    const locked = handedIn(bound, '9');
    expect(text(locked)).toContain('Not yet: that is not the value in the box.');
    expect(text(locked)).toContain('The value in the box is right: not yet');
    const open = handedIn(bound, '9', { initialHints: 1 });
    const card = text(open.match(/<div id="[^"]+-diff" class="trace-diff">[\s\S]*?<\/div>/)?.[0] ?? '');
    expect(card).toContain('The replay goes no further, so that it never gives away the value in the box.');
    // Not at a difference: the card says where the replay stops, and why (Relief's 23:52 P3).
    expect(card).toContain('Where the replay stops');
    expect(card).toContain('it stops before anything that would give away the value in the box.');
    expect(card).not.toContain('first differ');
    expect(text(handedIn(bound, '10'))).toContain('Exactly right!');
    expect(text(handedIn(sum, '99'))).toContain('Exactly right!');
    expect(text(handedIn(sum, '19'))).toContain('Not yet: the sum is different.');
    // A printed sum gives nothing away: a right paper's replay plays to the end, so there is no difference to show.
    expect(handedIn(sum, '19', { initialHints: 1 })).not.toContain('trace-diff');
  });
  it('a right paper with a wrong sum plays to the end and says the difference is in the answer, not “first differ” (match)', () => {
    const last = { answer: '19', rows: grid(rounds).slice(table.example) };
    const gate = replayLimit(trace, rounds, table, { passed: false, revealed: false, hints: 1, last, answerIsPrinted: false, boxAt: boxStop(sum, trace) });
    expect(gate).toEqual({ limit: n, reason: 'match' });
    const html = renderReplay(sum, gate, n);
    expect(text(html)).toContain('Your working space matches the computer all the way to the end, so the difference is in your answer.');
    expect(text(html)).not.toContain('first differ');
    expect(text(renderReplay(sum, gate, n, 'th'))).toContain('พื้นที่ทดตรงกับคอมพิวเตอร์จนจบ จุดที่ต่างจึงอยู่ที่คำตอบ');
    // It plays to the run's end, so the jump button says End, not "Go to the pause" (Relief's 23:52 P3).
    expect(html).toContain('<span class="trace-ctl-label">End</span>');
    expect(html).not.toContain('Go to the pause');
    expect(renderReplay(sum, gate, n, 'th')).toContain('<span class="trace-ctl-label">ไปตอนจบ</span>');
    // A gate that stops short still says "Go to the pause".
    expect(renderReplay(sum, { limit: n - 1, reason: 'paper' }, n - 1)).toContain('<span class="trace-ctl-label">Go to the pause</span>');
  });
  it('the worked answer fills the box in, and states the sum from the run', () => {
    const worked = (use: TraceLesson) => text(render(use, { initialHints: 2, initialAnswerRevealed: true }).match(/<div class="trace-worked">[\s\S]*?<\/table>/)?.[0] ?? '');
    expect(worked(bound)).toContain('The loop runs for k = 1 to 9, so the box is 10.');
    expect(worked(bound)).toContain('Line 5 with the box filled in:for(k = 1; k < 10; k++)');
    expect(worked(sum)).toContain('Line 9 prints 3 + 5 + 7 + 9 + 11 + 13 + 15 + 17 + 19 = 99.');
    expect(worked(sum)).toContain('Line 7 with the box filled in:y = 2*k + 1;');
  });
});

describe('E17 in Thai: the box has its Thai name, and no Latin word is outside code', () => {
  const prose = (html: string) => html
    .replace(/<(ol|textarea|output|code|span|pre)\b[^>]*translate="no"[^>]*>[\s\S]*?<\/\1>/g, ' ')
    .replace(/<code\b[^>]*>[\s\S]*?<\/code>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;|&#x?[0-9a-f]+;/gi, ' ');
  const latin = (html: string) => [...prose(html).matchAll(/[A-Za-z]{3,}/g)].map(match => match[0]).filter(word => !['MSVC', 'Microsoft', 'XP'].includes(word));
  it('the sheet, a hand-in and the worked answer', () => {
    const page = render(bound, { locale: 'th' });
    expect(page).toContain('<span class="trace-box"><span class="trace-sr" lang="th">กรอบสี่เหลี่ยม</span></span>');
    expect(text(page)).toContain('ค่าในกรอบสี่เหลี่ยมคือเท่าใด?');
    for (const use of [bound, sum]) {
      expect(latin(render(use, { locale: 'th', initialHints: 2, initialAnswerRevealed: true }))).toEqual([]);
      expect(latin(handedIn(use, '9', { locale: 'th', initialHints: 1 }))).toEqual([]);
    }
    expect(text(handedIn(bound, '9', { locale: 'th' }))).toContain('ยังไม่ใช่: ค่าในกรอบสี่เหลี่ยมไม่ใช่ค่านี้');
  });
});
