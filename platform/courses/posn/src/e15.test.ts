// E15 sequential loops on a small MSVC-compiled fixture (test-only, not a lesson):
//   exams/fixture-e15.*: a for on line 4 (x = 1..3), line 6 writing sum between loops, a for on line 7 that runs one
//   pass (y = 4) with an if on line 8, then a for on line 10 (x = 0..2 again) with an if on line 11; it prints
//   "SUM = 36".
// table.then makes the loops take turns as the table's rows; a column for some loops only (loops) has no cell in the
// other loops' rows; an at: 'end' column holds the value when the row ends. Every value below comes from the compiled
// run (re-derived here by trace-build) or from its stdout, never typed by hand.
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { buildTrace, lf, readEvidence } from '../scripts/trace-build.ts';
import { ComputerTable } from './components/ComputerTable.tsx';
import { lessonWords, ProseContext } from './components/Prose.tsx';
import { ReplayDialog } from './components/ReplayDialog.tsx';
import { diffText } from './components/ResultCard.tsx';
import { columnLine, columnName, copyFor, type Ctx } from './components/shared.ts';
import { conditionProblems, roleOf } from './conditions.ts';
import { loopJump } from './jumps.ts';
import { checkLamp, narrate, roundOf } from './narrate.ts';
import { TracePlayground } from './TracePlayground.tsx';
import {
  deriveRounds, emptyWorksheet, lessonLines, lines, loopChain, paperLimit, rowLoop, serializeWorksheet, show, states,
  traceFacts, visibleRounds, type Rounds,
} from './trace-core.ts';
import type { CompiledTrace, Condition, Copy, Locale, TraceLesson, TraceTable } from './types.ts';

const root = new URL('../', import.meta.url);
const id = 'fixture-e15';
const trace = buildTrace(readEvidence(root, id));
const display = lf(readFileSync(new URL(`exams/${id}.display.txt`, root), 'utf8')).replace(/\n$/, '');
const all = states(trace); const n = trace.steps.length;
const c = (en: string, th: string): Copy => ({ en, th });
function fixture(table: TraceTable, conditions: Condition[]): TraceLesson {
  return {
    format: 'trace', id, module: 'posn-fixture', order: 1, time: 5,
    title: c('Fixture', 'ตัวอย่างทดสอบ'),
    paper: { id: 'fixture', year: 2569, questions: 1, points: 1, minutes: 10, name: c('Test fixture', 'ตัวอย่างทดสอบ') },
    number: 1, points: 1,
    prompt: c('Find the output of this program.', 'จงหาผลลัพธ์จากการทำงานของโปรแกรม'),
    citation: c('Test fixture', 'ตัวอย่างทดสอบ'), source: c('Test fixture compiled with MSVC.', 'ตัวอย่างทดสอบที่คอมไพล์ด้วย MSVC'),
    code: display, spacing: 'edges-free', answerInput: 'text', table, quiz: [],
    hints: [c('Trace it loop by loop.', 'ลองไล่ทีละลูป'), c('Watch the line between the loops.', 'ดูบรรทัดระหว่างลูป')],
    worked: c('The program prints {output}.', 'โปรแกรมพิมพ์ {output}'),
    habits: [c('Count each loop’s passes.', 'นับจำนวนครั้งที่แต่ละลูปวน')],
    recap: { did: c('Traced it.', 'ไล่โค้ดแล้ว'), changed: c('sum changed.', 'sum เปลี่ยน'), bigIdea: c('Loops take turns.', 'ลูปทำงานต่อกัน'), tryAtHome: c('Try y = 6.', 'ลอง y = 6') },
    notePrompt: c('What did you notice?', 'สังเกตเห็นอะไร?'), predict: c('Will it be right first time?', 'จะถูกตั้งแต่ครั้งแรกไหม?'),
    narration: {}, lineNotes: {}, forbidden: [], conditions,
    starter: serializeWorksheet(emptyWorksheet(table)),
    trace: () => Promise.resolve(trace),
  };
}

const LOOP_LINES = [4, 7, 10];
const loopsTable: TraceTable = {
  round: { line: 4, hl: 'x <= 3', var: 'x' },
  then: [{ line: 7, hl: 'y > 2', var: 'y' }, { line: 10, hl: 'x < 3', var: 'x' }],
  columns: [
    { id: 'x', var: 'x', line: 4, code: 'x', at: 'start', loops: [0, 2], guide: 'x + 1' },
    { id: 'y', var: 'y', line: 7, code: 'y', at: 'start', loops: [1], guide: 'y - 2' },
    { id: 'sum', var: 'sum', line: 4, code: 'sum', at: 'end', guard: true, guide: 'sum + x' },
  ],
  example: 1, startRows: 3, maxRows: 12,
};
const ifs: Condition[] = [{ line: 8, hl: '(y%4)==0', role: 'if', then: 9 }, { line: 11, hl: 'x != 1', role: 'if', then: 12 }];
const lesson = fixture(loopsTable, ifs);
const code = lessonLines(lesson);
const rounds = deriveRounds(trace, loopsTable, code);
// The same loops with event rows: a row only where line 8 or 11 is true (2566m Q4's shape).
const rowsTable: TraceTable = { ...loopsTable, rowsWhen: [{ line: 8, hl: '(y%4)==0' }, { line: 11, hl: 'x != 1' }] };
const rowsLesson = fixture(rowsTable, ifs);
const eventRounds = deriveRounds(trace, rowsTable, code);

/** Every check of a line that came out true / false, by its index in the compiled run. */
const checks = (line: number, cond: boolean) => trace.steps.flatMap((step, i) => (step.kind === 'cond' && step.line === line && step.cond === cond ? [i] : []));
/** The next check of any of the three loops after step i (where a pass ends). */
const nextLoopCheck = (i: number) => trace.steps.findIndex((step, j) => j > i && step.kind === 'cond' && LOOP_LINES.includes(step.line));
const grid = (use: Rounds, table: TraceTable) => use.rows.map(round => table.columns.map(column => round.cells[column.id]?.value ?? ''));
const right = lines(trace.stdout).join('\n');
/** The page's text with tags dropped and entities read (&lt; -> <). */
const text = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
function ctxFor(use: TraceLesson, run: Rounds, locale: Locale = 'en'): Ctx {
  return { id: use.id, locale, t: copyFor(locale, use), lesson: use, trace, rounds: run, memory: all, code: lessonLines(use) };
}
const withProse = (use: TraceLesson, locale: Locale, element: ReturnType<typeof createElement>) =>
  renderToStaticMarkup(createElement(ProseContext.Provider, { value: { locale, words: lessonWords(use, trace, lessonLines(use)), learner: '' } }, element));
const renderTable = (use: TraceLesson, run: Rounds, at: number, locale: Locale = 'en', mine: string[][] = []) =>
  withProse(use, locale, createElement(ComputerTable, { ctx: ctxFor(use, run, locale), at, mine, flag: null, caption: 'The computer’s table' }));
const renderReplay = (use: TraceLesson, run: Rounds, start: number, locale: Locale = 'en') =>
  withProse(use, locale, createElement(ReplayDialog, {
    ctx: ctxFor(use, run, locale), gate: { limit: n, reason: 'all' }, start, open: false, trap: 'ok', mine: [], flag: null,
    onTrap: () => undefined, onWatched: () => undefined, onClose: () => undefined,
  }));
const render = (use: TraceLesson, extra: Record<string, unknown> = {}) =>
  renderToStaticMarkup(createElement(TracePlayground, { lesson: use, locale: 'en', trace, ...extra } as Parameters<typeof TracePlayground>[0]));
const bandHeads = (html: string) => [...html.matchAll(/<th colSpan="\d+" scope="rowgroup">([\s\S]*?)<\/th>/gi)].map(match => text(match[1]));
const rowHeads = (html: string) => [...html.matchAll(/<th scope="row">Row (\d+)<\/th>/g)].map(match => Number(match[1]));

describe('the fixture is real compiled evidence', () => {
  it('fixture-e15 was compiled warning-free by MSVC; stdout is the clean program’s; both tables pass conditionProblems', () => {
    expect(trace.compiler).toMatch(/Microsoft .*C\/C\+\+ Optimizing Compiler Version 19\./);
    expect(trace.stdout).toBe(lf(readFileSync(new URL(`exams/${id}.out`, root), 'latin1')));
    expect(conditionProblems(lesson, trace, code)).toEqual([]);
    expect(conditionProblems(rowsLesson, trace, code)).toEqual([]);
  });
});

describe('E15 rows: the loops take turns', () => {
  it('one row per TRUE check of any loop, in running order, each noting its loop', () => {
    const starts = LOOP_LINES.flatMap(line => checks(line, true)).sort((a, b) => a - b);
    expect(rounds.rows.map(round => round.start)).toEqual(starts);
    expect(rounds.rows.map(round => LOOP_LINES[round.loop!])).toEqual(starts.map(i => trace.steps[i].line));
    expect(rounds.rows.map(round => round.loop)).toEqual([0, 0, 0, 1, 2, 2, 2]);
    // A row ends where its pass ends: just before the next check of any of the loops.
    for (const round of rounds.rows) expect(round.end).toBe(nextLoopCheck(round.start) - 1);
    expect(rounds.rows.every(round => round.band === undefined)).toBe(true);
    expect(rounds.bands).toBe(undefined);
  });
  it('the exit is the last loop’s FALSE check; the earlier loops’ FALSE checks end only their own loop', () => {
    const [last] = checks(10, false);
    expect(rounds.exit).toEqual({ at: last, value: show(all[last].x) });
    for (const line of [4, 7]) expect(checks(line, false).length).toBe(1);
    expect(checks(4, false)[0]).toBeLessThan(rounds.rows[3].start);
    // Without table.then the first loop alone is the table, as before E15: its FALSE check is the exit.
    const alone = deriveRounds(trace, { ...loopsTable, then: undefined, columns: [{ ...loopsTable.columns[0], loops: undefined }] }, code);
    expect(alone.rows.length).toBe(checks(4, true).length);
    expect(alone.exit!.at).toBe(checks(4, false)[0]);
    expect(alone.rows.every(round => round.loop === undefined)).toBe(true);
  });
  it('a step between two loops belongs to no row (line 6: sum = sum - 1)', () => {
    const between = trace.steps.findIndex(step => step.line === 6);
    expect(trace.steps[between].set?.sum).toBeDefined();
    expect(roundOf(rounds, between)).toBe(-1);
    // The last row of the first loop keeps the sum before line 6 ran.
    expect(rounds.rows[2].cells.sum.value).toBe(show(all[between - 1].sum));
    expect(show(all[between].sum)).not.toBe(rounds.rows[2].cells.sum.value);
  });
  it('a line column for some loops has no cell in the other loops’ rows, even where its line runs', () => {
    // Line 5 runs in the first loop's rows only; a column naming the second loop stays empty there.
    const table: TraceTable = { ...loopsTable, columns: [...loopsTable.columns, { id: 's5', var: 'sum', line: 5, code: 'sum = sum + x;', loops: [1], guide: '' }] };
    const run = deriveRounds(trace, table, code);
    expect(trace.steps.some((step, i) => step.line === 5 && run.rows.some(round => round.loop === 0 && i > round.start && i <= round.end))).toBe(true);
    expect(run.rows.every(round => !round.cells.s5)).toBe(true);
  });
  it('a column for some loops has cells only in those loops’ rows', () => {
    rounds.rows.forEach(round => {
      expect(!!round.cells.x).toBe(round.loop !== 1);
      expect(!!round.cells.y).toBe(round.loop === 1);
      if (round.cells.x) expect(round.cells.x.value).toBe(show(all[round.start].x));
      if (round.cells.y) expect(round.cells.y.value).toBe(show(all[round.start].y));
    });
    // The third loop counts x again from 0: its rows never carry the first loop's values on.
    expect(rounds.rows.filter(round => round.loop === 2).map(round => round.cells.x.value)).toEqual(checks(10, true).map(i => show(all[i].x)));
  });
});

describe('E15 at: \'end\' columns: the value when the row ends', () => {
  it('holds the variable just before the next loop check; the last row’s sum is the number printed', () => {
    for (const round of rounds.rows) expect(round.cells.sum.value).toBe(show(all[nextLoopCheck(round.start) - 1].sum));
    expect(trace.stdout).toContain(`SUM = ${rounds.rows.at(-1)!.cells.sum.value}`);
  });
  it('shows from the step that wrote that value and pauses there; a row that never changed it shows at its end and pauses at its start + 1', () => {
    let kept = 0;
    for (const round of rounds.rows) {
      const cell = round.cells.sum;
      const writes = trace.steps.flatMap((step, i) => (i > round.start && i <= round.end && step.set?.sum ? [i] : []));
      if (writes.length) {
        expect(cell).toEqual({ value: cell.value, revealAt: writes.at(-1)!, pauseAt: writes.at(-1)! });
        expect(show(all[writes.at(-1)! - 1].sum)).not.toBe(cell.value);
      } else {
        // The if on line 11 was false: the row leaves sum as the row before left it.
        expect(cell).toEqual({ value: cell.value, revealAt: round.end, pauseAt: round.start + 1 });
        expect(cell.value).toBe(show(all[round.start].sum));
        kept++;
      }
      expect(cell.pauseAt!).toBeLessThanOrEqual(cell.revealAt);
    }
    expect(kept).toBe(1);
  });
  it('an end column for some loops only: y where a pass of the loop on line 7 ends (after its y = y - 2), in its rows only', () => {
    const table: TraceTable = { ...loopsTable, columns: [...loopsTable.columns, { id: 'yEnd', var: 'y', line: 7, code: 'y', at: 'end', loops: [1], guide: '' }] };
    const run = deriveRounds(trace, table, code);
    expect(run.rows.map(round => round.cells.yEnd?.value)).toEqual(run.rows.map(round => (round.loop === 1 ? show(all[round.end].y) : undefined)));
    expect(trace.steps[run.rows[3].end]).toMatchObject({ line: 7, kind: 'update' });
    expect(conditionProblems({ ...lesson, table }, trace, code)).toEqual([]);
  });
  it('{sums} and {total} read the end column like any guard column; {exit} is the last loop’s', () => {
    expect(traceFacts(trace, rounds, loopsTable)).toMatchObject({
      sums: rounds.rows.map(round => round.cells.sum.value).join(', '), total: rounds.rows.at(-1)!.cells.sum.value,
      rounds: 7, exit: show(all[checks(10, false)[0]].x), bands: '', perBand: '',
    });
  });
});

describe('E15 with event rows', () => {
  it('a row only where line 8 or 11 is true, inside a pass of any loop; a loop with no row check makes no rows', () => {
    const starts = [...checks(8, true), ...checks(11, true)].sort((a, b) => a - b);
    expect(eventRounds.rows.map(round => round.start)).toEqual(starts);
    expect(eventRounds.rows.map(round => round.loop)).toEqual([1, 2, 2]);
    expect(eventRounds.exit!.at).toBe(checks(10, false)[0]);
    for (const round of eventRounds.rows) expect(round.cells.sum.value).toBe(show(all[nextLoopCheck(round.start) - 1].sum));
  });
  it('a row check outside every pass of the loops is a problem', () => {
    const without: TraceTable = { ...rowsTable, then: [rowsTable.then![1]], columns: [rowsTable.columns[0], { ...rowsTable.columns[1], loops: [0] }, rowsTable.columns[2]] };
    const problems = conditionProblems({ ...rowsLesson, table: without }, trace, code);
    expect(problems).toContain(`row check line 8 "(y%4)==0": step ${checks(8, true)[0]} is checked outside a pass of the loops on lines 4, 10`);
  });
});

describe('E15 lesson data problems (conditionProblems)', () => {
  const problems = (table: TraceTable, use = lesson, run: CompiledTrace = trace) => conditionProblems({ ...use, table }, run, code);
  it('the loops must run one after another, in the order given', () => {
    const swapped: TraceTable = { ...loopsTable, then: [loopsTable.then![1], loopsTable.then![0]] };
    expect(problems(swapped)).toContain(`loop line 7 "y > 2": step ${checks(7, true)[0]} checks it before the loop on line 10 has ended; the loops of table.then run one after another`);
    expect(problems({ ...loopsTable, then: [{ line: 9, hl: 'y > 2', var: 'y' }] }).some(text => text.startsWith('loop line 9 "y > 2": no check in the trace matches this loop'))).toBe(true);
  });
  it('a loop whose last check is true never ends (break) and is refused', () => {
    const last = checks(10, false)[0];
    const cut: CompiledTrace = { ...trace, steps: trace.steps.filter((_, i) => i !== last) };
    expect(problems(loopsTable, lesson, cut)).toContain('loop line 10 "x < 3": its last check is true, so the loop never ends (a loop left by break is not supported)');
  });
  it('table.then is not for a banded table, a column’s loops only for table.then and only naming its loops', () => {
    expect(problems({ ...loopsTable, outer: { line: 7, hl: 'y > 2', var: 'y' } })).toContain('table.then (sequential loops) cannot be combined with table.outer');
    const flat: TraceTable = { ...loopsTable, then: undefined, columns: [loopsTable.columns[0], loopsTable.columns[2]] };
    expect(problems(flat)).toContain('column "x": loops is only for sequential loops (table.then)');
    for (const loops of [[], [3], [-1], [0.5]]) {
      const wrong: TraceTable = { ...loopsTable, columns: [{ ...loopsTable.columns[0], loops }, ...loopsTable.columns.slice(1)] };
      expect(problems(wrong)).toContain('column "x": loops must name loops 0 to 2 of table.round and table.then');
    }
  });
  it('an exit column may not name one of the loops that take turns', () => {
    const own: TraceTable = { ...loopsTable, columns: [...loopsTable.columns, { id: 'end', var: 'y', line: 7, code: 'y > 2', at: 'exit', guide: '' }] };
    expect(problems(own)).toContain('exit column "end" (line 7 "y > 2"): this is the table\'s own loop; name an inner loop');
  });
});

describe('E15 narration: every loop counts its own passes', () => {
  const say = (i: number, locale: Locale = 'en') => narrate(lesson, trace, rounds, i, locale, all);
  const lamp = (i: number, locale: Locale = 'en') => checkLamp(lesson, trace, rounds, i + 1, locale, all);
  it('each loop’s checks read as a loop (no lesson.conditions entry needed), with passes counted from 1 in each loop', () => {
    for (const line of LOOP_LINES) for (const i of [...checks(line, true), ...checks(line, false)]) expect(roleOf(lesson, code, trace.steps[i])).toEqual({ role: 'loop' });
    expect(say(checks(7, true)[0])).toBe('Line 7: is y > 2? 4 > 2 is true, so this loop runs pass 1.');
    expect(say(checks(7, false)[0])).toBe('Line 7: is y > 2? 2 > 2 is false, so this loop ends.');
    expect(say(checks(10, true)[1])).toBe('Line 10: is x < 3? 1 < 3 is true, so this loop runs pass 2.');
    // x is counted again by the loop on line 10: pass 1, not pass 4.
    expect(say(checks(10, true)[0])).toBe('Line 10: is x < 3? 0 < 3 is true, so this loop runs pass 1.');
    expect(say(checks(4, false)[0])).toBe('Line 4: is x <= 3? 4 <= 3 is false, so this loop ends.');
    expect(say(checks(7, true)[0], 'th')).toBe('บรรทัด 7: y > 2 หรือไม่? 4 > 2 เป็นจริง ลูปนี้จึงวนครั้งที่ 1');
    expect(say(checks(10, false)[0], 'th')).toBe('บรรทัด 10: x < 3 หรือไม่? 3 < 3 เป็นเท็จ ลูปนี้จึงจบ');
    expect(lamp(checks(10, true)[0])).toMatchObject({ label: 'Loop check, line 10', text: '0 < 3 is true: pass 1 of this loop runs' });
    expect(lamp(checks(4, false)[0], 'th')).toMatchObject({ label: 'ตรวจเงื่อนไขลูป บรรทัด 4', text: '4 <= 3 เป็นเท็จ: ลูปนี้จบ' });
  });
  it('the replay names the row by its own loop’s variable: “Row 4 · y = 4”, “Row 6 · x = 1”', () => {
    expect(rowLoop(loopsTable, rounds.rows[3])).toBe(loopsTable.then![0]);
    expect(text(renderReplay(lesson, rounds, rounds.rows[3].start + 1))).toContain(`Row 4 · y = ${show(all[rounds.rows[3].start].y)}`);
    expect(text(renderReplay(lesson, rounds, rounds.rows[5].start + 1))).toContain(`Row 6 · x = ${show(all[rounds.rows[5].start].x)}`);
    expect(text(renderReplay(lesson, rounds, rounds.rows[0].start + 1, 'th'))).toContain(`แถวที่ 1 · x = ${show(all[rounds.rows[0].start].x)}`);
  });
  it('no “Finish this loop” button: every loop’s passes are rows (one pass too); with event rows a loop that makes no rows can be finished', () => {
    const listed = fixture(loopsTable, [{ line: 7, hl: 'y > 2', role: 'loop' }, ...ifs]);
    for (let at = 0; at <= n; at++) expect(loopJump(listed, trace, code, at)).toBe(null);
    const events = fixture(rowsTable, [{ line: 4, hl: 'x <= 3', role: 'loop' }, ...ifs]);
    const inside = checks(4, true)[1] + 1;
    expect(loopJump(events, trace, code, inside)).toEqual({ line: 4, to: checks(4, false)[0] + 1 });
    expect(loopJump(events, trace, code, eventRounds.rows[0].start + 1)).toEqual({ line: 4, to: null });
  });
  it('a loop that never runs gets no button: the loop on line 7 cut to 0 passes (its only check is FALSE)', () => {
    const [pass] = checks(7, true); const [ends] = checks(7, false);
    const cut: CompiledTrace = { ...trace, steps: trace.steps.filter((_, i) => i < pass || i >= ends) };
    expect(cut.steps.some(step => step.kind === 'cond' && step.line === 7 && step.cond)).toBe(false);
    const listed = fixture(loopsTable, [{ line: 7, hl: 'y > 2', role: 'loop' }, ...ifs]);
    for (let at = 0; at <= cut.steps.length; at++) expect(loopJump(listed, cut, code, at)).toBe(null);
  });
});

describe('E15 marking the paper: other loops’ boxes, end cells, missing and extra rows', () => {
  const paper = grid(rounds, loopsTable);
  const edit = (r: number, col: number, value: string) => paper.map((row, k) => (k === r ? row.map((mine, j) => (j === col ? value : mine)) : row));
  it('the right paper plays to the end; a blank or a dash in another loop’s box matches', () => {
    expect(paper[3]).toEqual(['', rounds.rows[3].cells.y.value, rounds.rows[3].cells.sum.value]);
    expect(paperLimit(trace, rounds, loopsTable, paper, right)).toEqual({ limit: n, pause: null });
    const dashes = paper.map((row, r) => row.map((mine, col) => (rounds.rows[r].cells[loopsTable.columns[col].id] ? mine : '-')));
    expect(paperLimit(trace, rounds, loopsTable, dashes, right)).toEqual({ limit: n, pause: null });
  });
  it('a value in another loop’s box (x = 4 in the y loop’s first row) differs once that row is over', () => {
    expect(paperLimit(trace, rounds, loopsTable, edit(3, 0, '4'), right)).toEqual({ limit: rounds.rows[3].end + 1, pause: { kind: 'wrong', round: 3, col: 0, mine: '4' } });
  });
  it('a wrong or blank end cell pauses before the step that wrote its value, or at the row’s start + 1 when the row kept it', () => {
    const written = rounds.rows[3].cells.sum;
    expect(paperLimit(trace, rounds, loopsTable, edit(3, 2, '99'), right)).toEqual({ limit: written.pauseAt, pause: { kind: 'wrong', round: 3, col: 2, mine: '99' } });
    expect(paperLimit(trace, rounds, loopsTable, edit(3, 2, ''), right)).toEqual({ limit: written.pauseAt, pause: { kind: 'empty', round: 3, col: 2 } });
    expect(trace.steps[written.pauseAt!]).toMatchObject({ line: 9 });
    expect(paperLimit(trace, rounds, loopsTable, edit(5, 2, '99'), right)).toEqual({ limit: rounds.rows[5].start + 1, pause: { kind: 'wrong', round: 5, col: 2, mine: '99' } });
    const ctx = ctxFor(lesson, rounds);
    expect(diffText(ctx, { kind: 'wrong', round: 3, col: 2, mine: '99' }, written.pauseAt!)).toBe('Row 4, column “sum”: your paper says 99. The replay stops just before line 9.');
  });
  it('a missing row stops where it starts; an extra row stops at the last loop’s FALSE check', () => {
    expect(paperLimit(trace, rounds, loopsTable, paper.slice(0, 5), right)).toEqual({ limit: rounds.rows[5].start, pause: { kind: 'missing', round: 5 } });
    expect(paperLimit(trace, rounds, loopsTable, [...paper, ['3', '', '72']], right)).toEqual({ limit: checks(10, false)[0], pause: { kind: 'extra', round: 7, line: 10 } });
  });
});

describe('E15 in the computer’s table (SSR)', () => {
  it('one <tbody> per loop, headed “The loop on line 7, while y > 2”, with continuous row numbers', () => {
    const html = renderTable(lesson, rounds, n);
    expect(bandHeads(html)).toEqual(['The loop on line 4, while x <= 3', 'The loop on line 7, while y > 2', 'The loop on line 10, while x < 3']);
    expect(html).toContain('while <code translate="no" lang="en" dir="ltr">y &gt; 2</code>');
    expect(rowHeads(html)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(bandHeads(renderTable(lesson, rounds, n, 'th'))).toEqual(['ลูปบรรทัด 4 วนขณะที่ x <= 3', 'ลูปบรรทัด 7 วนขณะที่ y > 2', 'ลูปบรรทัด 10 วนขณะที่ x < 3']);
  });
  it('shows a loop only once one of its rows shows: never a loop ahead of the replay', () => {
    const names = loopChain(loopsTable).map(loop => `The loop on line ${loop.line}, while ${loop.hl}`);
    for (let at = 0; at <= n; at++) {
      const shown = [...new Set(visibleRounds(rounds, loopsTable, at).map(round => names[round.loop!]))];
      expect(bandHeads(renderTable(lesson, rounds, at))).toEqual(shown);
    }
    expect(bandHeads(renderTable(lesson, rounds, rounds.rows[3].start))).toEqual([names[0]]);
  });
  it('another loop’s box shows “—”, read as “not in this loop”, as soon as its row shows; a box of its own loop fills from the trace', () => {
    const html = renderTable(lesson, rounds, rounds.rows[3].start + 1);
    expect(html.match(/<span class="trace-sr">not in this loop<\/span>/g)?.length).toBe(3 + 1);
    expect(html).not.toContain('did not run');
    expect(renderTable(lesson, rounds, n, 'th')).toContain('<span class="trace-sr">ไม่อยู่ในลูปนี้</span>');
    // "yours 4" in the y loop's x box.
    expect(text(renderTable(lesson, rounds, n, 'en', [[], [], [], ['4', '', '']]))).toContain('yours 4');
  });
  it('with event rows, a loop that makes no rows has no header', () => {
    expect(bandHeads(renderTable(rowsLesson, eventRounds, n))).toEqual(['The loop on line 7, while y > 2', 'The loop on line 10, while x < 3']);
  });
});

describe('E15: the learner’s sheet', () => {
  const page = render(lesson);
  const sheet = page.match(/<section class="trace-scratch"[\s\S]*?<\/section>/)?.[0] ?? '';
  const head = sheet.match(/<thead>[\s\S]*?<\/thead>/)?.[0] ?? '';
  it('never groups rows by loop; it is worded in rows, one for each pass of each loop', () => {
    expect(sheet).not.toContain('rowgroup');
    expect(sheet.match(/<tbody/g)?.length).toBe(1);
    expect(text(sheet)).toContain('The loops run one after another: write one row for each pass of each loop, in the order they run.');
    expect(sheet).toContain('<caption class="trace-sr">Working space: one row for each pass of each loop, in order</caption>');
    expect(text(page)).toContain('Watch row 1 (free)');
  });
  it('headers: x at the start of the row (loop on line 4 or 10 only), y (loop on line 7 only), sum at the end of the row', () => {
    const sr = [...head.matchAll(/<span class="trace-sr">([\s\S]*?)<\/span><span aria-hidden/g)].map(match => text(match[1]));
    expect(sr).toEqual(['x, at the start of the row, loop on line 4 or 10 only', 'y, at the start of the row, loop on line 7 only', 'sum, at the end of the row']);
    expect(head).toContain('<code translate="no" lang="en" dir="ltr">sum</code><small>at the end of the row</small>');
    expect(text(head)).toContain('loop on line 7 only');
    const th = render(lesson, { locale: 'th' }).match(/<thead>[\s\S]*?<\/thead>/)?.[0] ?? '';
    expect(text(th)).toContain('sum, ตอนจบแถว');
    // A space before บรรทัด, so a phone's narrow column never splits the word (Relief's 08:28 P3).
    expect(text(th)).toContain('เฉพาะลูป บรรทัด 4 หรือ 10');
  });
  it('the example row: x and sum given, y “—” read as “not in this loop”', () => {
    const example = sheet.match(/<tr data-example="">[\s\S]*?<\/tr>/)?.[0] ?? '';
    expect(text(example)).toBe(`Row 1 example${rounds.rows[0].cells.x.value} (given)—not in this loop (given)${rounds.rows[0].cells.sum.value} (given)`);
  });
  it('a focused column points the sticky strip at its first loop; names stay the bare variable', () => {
    const t = copyFor('en', lesson);
    expect(loopsTable.columns.map(column => columnName(t, column))).toEqual(['x', 'y', 'sum']);
    expect(loopsTable.columns.map(column => { const { line, hl } = columnLine(lesson, code, column); return [line, hl && code[line - 1].slice(hl[0], hl[1])]; }))
      .toEqual([[4, 'x <= 3'], [7, 'y > 2'], [4, 'x <= 3']]);
  });
  it('with event rows as well, the help says “each pass where line 8 or 11 is true”', () => {
    const events = render(rowsLesson).match(/<section class="trace-scratch"[\s\S]*?<\/section>/)?.[0] ?? '';
    expect(text(events)).toContain('write one row for each pass where line 8 or 11 is true, in the order they run.');
    expect(events).toContain('<caption class="trace-sr">Working space: one row for each pass where line 8 or 11 is true, loop after loop</caption>');
  });
});

describe('E15 in Thai: no Latin word outside code', () => {
  const prose = (html: string) => html
    .replace(/<(ol|textarea|output|code|span|pre)\b[^>]*translate="no"[^>]*>[\s\S]*?<\/\1>/g, ' ')
    .replace(/<code\b[^>]*>[\s\S]*?<\/code>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;|&#x?[0-9a-f]+;/gi, ' ');
  const latin = (html: string) => [...prose(html).matchAll(/[A-Za-z]{3,}/g)].map(match => match[0]).filter(word => !['MSVC', 'Microsoft', 'XP'].includes(word));
  it('the sheet, the worked answer’s loop headers and the replay in a later loop', () => {
    expect(latin(render(lesson, { locale: 'th', initialHints: 2, initialAnswerRevealed: true }))).toEqual([]);
    expect(latin(render(rowsLesson, { locale: 'th', initialHints: 2, initialAnswerRevealed: true }))).toEqual([]);
    for (const at of [rounds.rows[3].start + 1, checks(7, false)[0] + 1, n]) expect(latin(renderReplay(lesson, rounds, at, 'th'))).toEqual([]);
  });
});
