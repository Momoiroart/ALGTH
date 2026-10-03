// E13 nested loops on small MSVC-compiled fixtures (test-only, not lessons):
//   exams/fixture-batch3.*: a for on line 7 inside a for on line 5, with an if on line 8 (1, 2, then 3 inner passes).
//   exams/fixture-e13.*: a for on line 7 (2 passes every round) inside a for on line 5, then a while on line 10 that
//   runs only when y is 2 (so a column for its end is sparse).
// at: 'exit' columns hold a value where an inner loop ends; table.outer groups the rows into bands. Every value below
// comes from the compiled runs (re-derived here by trace-build) or from their stdout, never typed by hand.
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
import { conditionProblems } from './conditions.ts';
import { loopJump } from './jumps.ts';
import { traceLessons } from './lessons.ts';
import { checkLamp, narrate } from './narrate.ts';
import { TracePlayground } from './TracePlayground.tsx';
import {
  cellMatches, deriveRounds, emptyWorksheet, hlText, lessonLines, lines, paperLimit, serializeWorksheet, show, states,
  traceFacts, visibleRounds, type Rounds,
} from './trace-core.ts';
import type { CompiledTrace, Condition, Copy, Locale, TraceLesson, TraceTable } from './types.ts';

const root = new URL('../', import.meta.url);
const load = (id: string) => ({
  trace: buildTrace(readEvidence(root, id)),
  display: lf(readFileSync(new URL(`exams/${id}.display.txt`, root), 'utf8')).replace(/\n$/, ''),
});
const c = (en: string, th: string): Copy => ({ en, th });
function fixture(id: string, display: string, trace: CompiledTrace, table: TraceTable, conditions: Condition[]): TraceLesson {
  return {
    format: 'trace', id, module: 'posn-fixture', order: 1, time: 5,
    title: c('Fixture', 'ตัวอย่างทดสอบ'),
    paper: { id: 'fixture', year: 2569, questions: 1, points: 1, minutes: 10, name: c('Test fixture', 'ตัวอย่างทดสอบ') },
    number: 1, points: 1,
    prompt: c('Find the output of this program.', 'จงหาผลลัพธ์จากการทำงานของโปรแกรม'),
    citation: c('Test fixture', 'ตัวอย่างทดสอบ'), source: c('Test fixture compiled with MSVC.', 'ตัวอย่างทดสอบที่คอมไพล์ด้วย MSVC'),
    code: display, spacing: 'edges-free', answerInput: 'text', table, quiz: [],
    hints: [c('Trace it round by round.', 'ลองไล่ทีละรอบ'), c('Watch the inner loop.', 'ดูลูปด้านใน')],
    worked: c('The program prints {output}.', 'โปรแกรมพิมพ์ {output}'),
    habits: [c('Count the inner passes.', 'นับจำนวนครั้งของลูปด้านใน')],
    recap: { did: c('Traced it.', 'ไล่โค้ดแล้ว'), changed: c('s changed.', 's เปลี่ยน'), bigIdea: c('Loops nest.', 'ลูปซ้อนกันได้'), tryAtHome: c('Try y<=4.', 'ลอง y<=4') },
    notePrompt: c('What did you notice?', 'สังเกตเห็นอะไร?'), predict: c('Will it be right first time?', 'จะถูกตั้งแต่ครั้งแรกไหม?'),
    narration: {}, lineNotes: {}, forbidden: [], conditions,
    starter: serializeWorksheet(emptyWorksheet(table)),
    trace: () => Promise.resolve(trace),
  };
}

// fixture-batch3: rounds = the for on line 5; x and s where the for on line 7 ends.
const b3 = load('fixture-batch3');
const trace = b3.trace; const all = states(trace); const n = trace.steps.length;
const inner: Condition = { line: 7, hl: 'x<=y', role: 'loop' };
const ifLine8: Condition = { line: 8, hl: 'x%2==1', role: 'if', then: 9 };
const exitTable: TraceTable = {
  round: { line: 5, hl: 'y<=3', var: 'y' },
  columns: [
    { id: 'y', var: 'y', line: 5, code: 'y', at: 'start', guide: 'y++' },
    { id: 'x', var: 'x', line: 7, code: 'x<=y', at: 'exit', guide: 'y + 1' },
    { id: 's', var: 's', line: 7, code: 'x<=y', at: 'exit', guard: true, guide: 's + x' },
  ],
  example: 1, startRows: 2, maxRows: 5,
};
const exitLesson = fixture('fixture-batch3', b3.display, trace, exitTable, [inner, ifLine8]);
const code = lessonLines(exitLesson);
const exitRounds = deriveRounds(trace, exitTable, code);
// The same program in bands: rows = the passes of the for on line 7, grouped by the for on line 5.
const bandTable: TraceTable = {
  round: { line: 7, hl: 'x<=y', var: 'x' }, outer: { line: 5, hl: 'y<=3', var: 'y' },
  columns: [
    { id: 'y', var: 'y', line: 5, code: 'y', at: 'start', guide: 'y' },
    { id: 'x', var: 'x', line: 7, code: 'x', at: 'start', guide: 'x++' },
    { id: 's', var: 's', line: 9, code: 's = s+x;', sparse: true, guard: true, guide: 's + x' },
  ],
  example: 1, startRows: 3, maxRows: 8,
};
const outerLoop: Condition = { line: 5, hl: 'y<=3', role: 'loop' };
const bandLesson = fixture('fixture-batch3', b3.display, trace, bandTable, [outerLoop, ifLine8]);
const bandRounds = deriveRounds(trace, bandTable, code);
const flatRounds = deriveRounds(trace, { ...bandTable, outer: undefined }, code);

// fixture-e13: the while on line 10 ends only in round 2; the for on line 7 makes equal bands.
const e13 = load('fixture-e13');
const sparseTable: TraceTable = {
  round: { line: 5, hl: 'y<=3', var: 'y' },
  columns: [
    { id: 'y', var: 'y', line: 5, code: 'y', at: 'start', guide: 'y++' },
    { id: 'for', var: 's', line: 7, code: 'x<=2', at: 'exit', guard: true, guide: 's + 3' },
    { id: 'while', var: 's', line: 10, code: 's>4', at: 'exit', sparse: true, guide: 's - 4' },
  ],
  example: 1, startRows: 2, maxRows: 5,
};
const e13Conditions: Condition[] = [{ line: 7, hl: 'x<=2', role: 'loop' }, { line: 9, hl: 'y==2', role: 'if', then: [10, 11] }, { line: 10, hl: 's>4', role: 'loop' }];
const sparseLesson = fixture('fixture-e13', e13.display, e13.trace, sparseTable, e13Conditions);
const e13code = lessonLines(sparseLesson);
const sparseRounds = deriveRounds(e13.trace, sparseTable, e13code);
const e13BandTable: TraceTable = {
  round: { line: 7, hl: 'x<=2', var: 'x' }, outer: { line: 5, hl: 'y<=3', var: 'y' },
  columns: [
    { id: 'y', var: 'y', line: 5, code: 'y', at: 'start', guide: 'y' },
    { id: 's', var: 's', line: 8, code: 's = s+x;', guard: true, guide: 's + x' },
  ],
  example: 1, startRows: 3, maxRows: 8,
};
const e13Band = fixture('fixture-e13', e13.display, e13.trace, e13BandTable, [{ line: 5, hl: 'y<=3', role: 'loop' }, ...e13Conditions.slice(1)]);

/** The nth check of a line that came out true / false, by its index in a compiled run. */
const check = (line: number, cond: boolean, nth = 0, run = trace) =>
  run.steps.map((step, i) => (step.kind === 'cond' && step.line === line && step.cond === cond ? i : -1)).filter(i => i >= 0)[nth];
const count = (line: number, cond: boolean, run = trace) => run.steps.filter(step => step.kind === 'cond' && step.line === line && step.cond === cond).length;
/** The last step in (from, to) that ran this line, by its index in a compiled run. */
const lastRun = (line: number, from: number, to: number, run = trace) => { for (let i = to - 1; i > from; i--) if (run.steps[i].line === line) return i; return -1; };
const grid = (rounds: Rounds, table: TraceTable) => rounds.rows.map(round => table.columns.map(column => round.cells[column.id]?.value ?? ''));
/** The page's text with tags dropped and entities read (&lt; -> <). */
const text = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
function ctxFor(use: TraceLesson, run: CompiledTrace, rounds: Rounds, locale: Locale = 'en'): Ctx {
  return { id: use.id, locale, t: copyFor(locale, use), lesson: use, trace: run, rounds, memory: states(run), code: lessonLines(use) };
}
const withProse = (use: TraceLesson, run: CompiledTrace, locale: Locale, element: ReturnType<typeof createElement>) =>
  renderToStaticMarkup(createElement(ProseContext.Provider, { value: { locale, words: lessonWords(use, run, lessonLines(use)), learner: '' } }, element));
function renderTable(use: TraceLesson, run: CompiledTrace, rounds: Rounds, at: number, { locale = 'en' as Locale, fold = false, mine = [] as string[][], flag = null as { round: number; col: number } | null } = {}) {
  return withProse(use, run, locale, createElement(ComputerTable, { ctx: ctxFor(use, run, rounds, locale), at, mine, flag, caption: 'The computer’s table', fold }));
}
function renderReplay(use: TraceLesson, rounds: Rounds, start: number, locale: Locale = 'en') {
  return withProse(use, trace, locale, createElement(ReplayDialog, {
    ctx: ctxFor(use, trace, rounds, locale), gate: { limit: n, reason: 'all' }, start, open: false, trap: 'ok', mine: [], flag: null,
    onTrap: () => undefined, onWatched: () => undefined, onClose: () => undefined,
  }));
}
const render = (use: TraceLesson, extra: Record<string, unknown> = {}) =>
  renderToStaticMarkup(createElement(TracePlayground, { lesson: use, locale: 'en', trace, ...extra } as Parameters<typeof TracePlayground>[0]));
/** The band headers (th scope=rowgroup) of a rendered table, as text. */
const bandHeads = (html: string) => [...html.matchAll(/<th colSpan="\d+" scope="rowgroup">([\s\S]*?)<\/th>/gi)].map(match => text(match[1]));
const rowHeads = (html: string) => [...html.matchAll(/<th scope="row">(?:Round|Row) (\d+)<\/th>/g)].map(match => Number(match[1]));

describe('the fixtures are real compiled evidence', () => {
  it('fixture-e13 was compiled warning-free by MSVC; stdout is the clean program’s', () => {
    expect(e13.trace.compiler).toMatch(/Microsoft .*C\/C\+\+ Optimizing Compiler Version 19\./);
    expect(e13.trace.stdout).toBe(lf(readFileSync(new URL('exams/fixture-e13.out', root), 'latin1')));
    for (const use of [exitLesson, bandLesson]) expect(conditionProblems(use, trace, code)).toEqual([]);
    for (const use of [sparseLesson, e13Band]) expect(conditionProblems(use, e13.trace, e13code)).toEqual([]);
  });
});

describe('E13 exit columns: the value where an inner loop ends', () => {
  it('holds the variable at the inner loop’s FALSE check of each round, revealed only once that check has run', () => {
    expect(exitRounds.rows.length).toBe(3);
    exitRounds.rows.forEach((round, r) => {
      const end = check(7, false, r);
      expect(round.start < end && end <= round.end).toBe(true);
      for (const id of ['x', 's']) expect(round.cells[id]).toMatchObject({ value: show(all[end][id]), revealAt: end });
      // A wrong paper pauses where the value was written: x at the x++ just before that check, s at line 9's last run.
      expect(trace.steps[end - 1]).toMatchObject({ line: 7, kind: 'update' });
      expect(round.cells.x.pauseAt).toBe(end - 1);
      expect(round.cells.s.pauseAt).toBe(lastRun(9, round.start, end));
    });
    // s where the loop ends is what line 10 prints next; x has run one past y.
    expect(exitRounds.rows.map(round => round.cells.s.value)).toEqual(lines(trace.stdout)[0].split(' '));
    expect(exitRounds.rows.map(round => round.cells.x.value)).toEqual(exitRounds.rows.map(round => String(Number(round.cells.y.value) + 1)));
  });
  it('is not a line column: a column for line 7 would take x at its last x++, before the loop has ended', () => {
    const lineTable: TraceTable = { ...exitTable, columns: [exitTable.columns[0], { id: 'x', var: 'x', line: 7, code: 'x++', guide: 'x + 1' }] };
    const byLine = deriveRounds(trace, lineTable, code);
    exitRounds.rows.forEach((round, r) => {
      expect(byLine.rows[r].cells.x.value).toBe(round.cells.x.value);
      expect(trace.steps[byLine.rows[r].cells.x.revealAt]).toMatchObject({ line: 7, kind: 'update' });
      expect(byLine.rows[r].cells.x.revealAt).toBeLessThan(round.cells.x.revealAt);
    });
  });
  it('the computer’s table shows the cell only after the FALSE check has played', () => {
    const end = check(7, false, 0);
    const cells = (html: string) => [...(html.match(/<tbody>[\s\S]*?<\/tr>/)?.[0] ?? '').matchAll(/<td>(?:<span translate="no">([^<]*)<\/span>)/g)].map(match => match[1]);
    expect(cells(renderTable(exitLesson, trace, exitRounds, end))).toEqual(['1', '', '']);
    expect(cells(renderTable(exitLesson, trace, exitRounds, end + 1))).toEqual(['1', '2', '1']);
  });
  it('a sparse exit: no cell in a round where the loop never ran; a blank or a dash matches there', () => {
    expect(sparseRounds.rows.map(round => !!round.cells.while)).toEqual([false, true, false]);
    const end = check(10, false, 0, e13.trace);
    expect(sparseRounds.rows[1].cells.while).toEqual({ value: lines(e13.trace.stdout)[0].split(' ')[1], revealAt: end, pauseAt: lastRun(11, sparseRounds.rows[1].start, end, e13.trace) });
    // The for on line 7 ends in every round: that column is never blank.
    expect(sparseRounds.rows.every(round => round.cells.for)).toBe(true);
    const right = lines(e13.trace.stdout).join('\n');
    const blanks = grid(sparseRounds, sparseTable); const dashes = blanks.map(row => row.map(cell => cell || '-'));
    for (const paper of [blanks, dashes]) expect(paperLimit(e13.trace, sparseRounds, sparseTable, paper, right)).toEqual({ limit: e13.trace.steps.length, pause: null });
    const written = blanks.map((row, r) => (r === 0 ? [row[0], row[1], '3'] : row));
    expect(paperLimit(e13.trace, sparseRounds, sparseTable, written, right)).toEqual({ limit: sparseRounds.rows[0].end + 1, pause: { kind: 'wrong', round: 0, col: 2, mine: '3' } });
    expect(cellMatches('-', undefined)).toBe(true);
    const html = renderTable(sparseLesson, e13.trace, sparseRounds, sparseRounds.rows[0].end + 1);
    expect(html.match(/<span class="trace-sr">did not run<\/span>/g)?.length).toBe(1);
  });
  it('a wrong exit cell is the first difference: the paper replay stops before the step that wrote it, named “loop on line 7 ends → s”', () => {
    const right = lines(trace.stdout).join('\n');
    const paper = grid(exitRounds, exitTable);
    expect(paperLimit(trace, exitRounds, exitTable, paper, right)).toEqual({ limit: n, pause: null });
    const wrong = paper.map((row, r) => (r === 1 ? [row[0], row[1], '9'] : row));
    const found = paperLimit(trace, exitRounds, exitTable, wrong, right);
    // Not at the FALSE check (by then s has held its value for 4 steps): just before line 9 last adds to s in round 2.
    const wrote = lastRun(9, exitRounds.rows[1].start, check(7, false, 1));
    expect(found).toEqual({ limit: wrote, pause: { kind: 'wrong', round: 1, col: 2, mine: '9' } });
    expect(trace.steps[found.limit].set?.s).toBeDefined();
    expect(show(all[found.limit - 1].s)).not.toBe(exitRounds.rows[1].cells.s.value);
    expect(show(all[found.limit].s)).toBe(exitRounds.rows[1].cells.s.value);
    const ctx = ctxFor(exitLesson, trace, exitRounds);
    expect(diffText(ctx, found.pause!, found.limit)).toBe('Round 2, column “loop on line 7 ends → s”: your paper says 9. The replay stops just before line 9.');
    const empty = paper.map((row, r) => (r === 1 ? [row[0], row[1], ''] : row));
    expect(paperLimit(trace, exitRounds, exitTable, empty, right)).toEqual({ limit: wrote, pause: { kind: 'empty', round: 1, col: 2 } });
    // x (not a guard) left blank never pauses; written wrong, it pauses at its last x++, just before the FALSE check.
    expect(paperLimit(trace, exitRounds, exitTable, paper.map((row, r) => (r === 1 ? [row[0], '', row[2]] : row)), right)).toEqual({ limit: n, pause: null });
    expect(paperLimit(trace, exitRounds, exitTable, paper.map((row, r) => (r === 1 ? [row[0], '9', row[2]] : row)), right))
      .toEqual({ limit: check(7, false, 1) - 1, pause: { kind: 'wrong', round: 1, col: 1, mine: '9' } });
    // The computer's table flags it and says "yours 9".
    const flagged = renderTable(exitLesson, trace, exitRounds, n, { mine: wrong, flag: { round: 1, col: 2 } });
    expect(flagged).toContain('<td data-flag="true"><span translate="no">2</span><span class="trace-yours">');
    expect(text(flagged)).toContain('yours 9 (First difference)');
  });
  it('{sums} and {total} read the exit column like any guard column', () => {
    expect(traceFacts(trace, exitRounds, exitTable)).toMatchObject({ sums: lines(trace.stdout)[0].split(' ').join(', '), total: lines(trace.stdout)[0].split(' ').at(-1), rounds: 3, bands: '', perBand: '' });
  });
  it('on a shipped trace (2565 Q1): sum1 where the loop on line 8 ends is the sum3 that line 14 then copies, every round', async () => {
    const q1 = traceLessons.find(lesson => lesson.id === 'posn-2565-q1')!; const run = await q1.trace(); const text = lessonLines(q1);
    const hl = hlText(text, run.steps.find(step => step.kind === 'cond' && step.line === 8)!);
    const table: TraceTable = { ...q1.table, columns: [
      { id: 'end', var: 'sum1', line: 8, code: hl, at: 'exit', guide: '' },
      { id: 'sum3', var: 'sum3', line: 14, code: 'sum3 = sum1;', guide: '' },
    ] };
    const rounds = deriveRounds(run, table, text);
    expect(rounds.rows.length).toBe(21);
    for (const round of rounds.rows) {
      expect(round.cells.end.value).toBe(round.cells.sum3.value);
      expect(round.cells.end.revealAt).toBeLessThan(round.cells.sum3.revealAt);
    }
  });
});

describe('E13 exit column headers', () => {
  const page = render(exitLesson);
  const sheetHead = (html: string) => html.match(/<thead>[\s\S]*?<\/thead>/)?.[0] ?? '';
  it('the sheet: “x<=y false → s, when the loop ends”; a screen reader hears “s when x<=y is false, line 7”', () => {
    const head = sheetHead(page);
    expect(head).toContain('<span aria-hidden="true" class="trace-col-head"><code translate="no" lang="en" dir="ltr">x&lt;=y</code><span>false → <code translate="no" lang="en" dir="ltr">s</code></span><small>when the loop ends</small>');
    const sr = [...head.matchAll(/<span class="trace-sr">([\s\S]*?)<\/span><span aria-hidden/g)].map(match => text(match[1]));
    expect(sr).toEqual(['y, at the start of the round', 'x when x<=y is false, line 7', 's when x<=y is false, line 7']);
    // The check is code in the screen-reader text too.
    expect(head).toContain('<code translate="no" lang="en" dir="ltr">x&lt;=y</code> is false, line 7');
    const th = sheetHead(render(exitLesson, { locale: 'th' }));
    expect(text(th)).toContain('s เมื่อ x<=y เป็นเท็จ บรรทัด 7');
    expect(th).toContain('<span>เป็นเท็จ → <code translate="no" lang="en" dir="ltr">s</code></span><small>ตอนลูปจบ</small>');
  });
  it('the computer’s table and the difference card name it “loop on line 7 ends → s”; the sticky strip marks x<=y on line 7', () => {
    const t = copyFor('en', exitLesson);
    expect(columnName(t, exitTable.columns[2])).toBe('loop on line 7 ends → s');
    expect(columnName(copyFor('th', exitLesson), exitTable.columns[2])).toBe('ลูปบรรทัด 7 จบ → s');
    expect(columnName(t, exitTable.columns[0])).toBe('y');
    expect(text(renderTable(exitLesson, trace, exitRounds, n).match(/<thead>[\s\S]*?<\/thead>/)![0])).toContain('loop on line 7 ends → s');
    const { line, hl } = columnLine(exitLesson, code, exitTable.columns[2]);
    expect(line).toBe(7);
    expect(code[line - 1].slice(hl![0], hl![1])).toBe('x<=y');
  });
  it('lessonProblems (conditionProblems): an exit column needs its inner loop listed as a loop, and never the table’s own loop', () => {
    const unlisted = conditionProblems({ ...exitLesson, conditions: [ifLine8] }, trace, code);
    expect(unlisted.slice(0, 2)).toEqual([
      'exit column "x" (line 7 "x<=y"): list this inner loop in lesson.conditions as a \'loop\'',
      'exit column "s" (line 7 "x<=y"): list this inner loop in lesson.conditions as a \'loop\'',
    ]);
    expect(conditionProblems({ ...exitLesson, conditions: [{ ...inner, role: 'if', then: 8 } as Condition, ifLine8] }, trace, code))
      .toContain('exit column "s" (line 7 "x<=y"): list this inner loop in lesson.conditions as a \'loop\'');
    const own: TraceTable = { ...exitTable, columns: [exitTable.columns[0], { ...exitTable.columns[2], line: 5, code: 'y<=3' }] };
    expect(conditionProblems({ ...exitLesson, table: own }, trace, code)).toContain('exit column "s" (line 5 "y<=3"): this is the table\'s own loop; name an inner loop');
  });
});

describe('E13 bands: rows grouped by an enclosing loop', () => {
  it('one band per TRUE check of the outer loop, with its value; each row notes its band', () => {
    const starts = trace.steps.flatMap((step, i) => (step.kind === 'cond' && step.line === 5 && step.cond ? [i] : []));
    expect(bandRounds.bands!.map(band => band.start)).toEqual(starts);
    expect(bandRounds.bands!.length).toBe(count(5, true));
    expect(bandRounds.bands!.map(band => band.value)).toEqual(starts.map(i => show(all[i].y)));
    expect(bandRounds.rows.length).toBe(count(7, true));
    // Rows per band = the inner passes in that pass of the outer loop (1, 2, then 3).
    const passes = starts.map((start, b) => trace.steps.filter((step, i) => i > start && i < (starts[b + 1] ?? n) && step.line === 7 && step.cond === true).length);
    expect(bandRounds.bands!.map((_, b) => bandRounds.rows.filter(round => round.band === b).length)).toEqual(passes);
    expect(passes).toEqual([1, 2, 3]);
    // Every row starts inside its band's pass (after its TRUE outer check, before the next outer check).
    for (const round of bandRounds.rows) {
      const band = bandRounds.bands![round.band!];
      expect(band.start).toBeLessThan(round.start);
      expect(round.start).toBeLessThan(trace.steps.findIndex((step, i) => i > band.start && step.line === 5 && step.kind === 'cond'));
      expect(round.cells.y.value).toBe(band.value);
    }
  });
  it('the exit is the outer loop’s FALSE check (y = 4), not the inner loop’s last FALSE check', () => {
    expect(bandRounds.exit).toEqual({ at: check(5, false), value: show(all[check(5, false)].y) });
    expect(flatRounds.exit!.at).toBe(check(7, false, count(7, false) - 1));
    expect(flatRounds.bands).toBe(undefined);
    expect(flatRounds.rows.every(round => round.band === undefined)).toBe(true);
    // The rows themselves are the same either way.
    expect(flatRounds.rows.map(round => round.start)).toEqual(bandRounds.rows.map(round => round.start));
  });
  it('an extra row on the paper stops the replay at the outer loop’s FALSE check', () => {
    const paper = grid(bandRounds, bandTable); const answer = lines(trace.stdout).join('\n');
    expect(paperLimit(trace, bandRounds, bandTable, paper, answer)).toEqual({ limit: n, pause: null });
    expect(paperLimit(trace, bandRounds, bandTable, [...paper, ['3', '4', '']], answer)).toEqual({ limit: check(5, false), pause: { kind: 'extra', round: 6, line: 5 } });
  });
  it('{bands}, {perBand} and {exit}: rows per band only when every band has the same number', () => {
    expect(traceFacts(trace, bandRounds, bandTable)).toMatchObject({ bands: count(5, true), perBand: '', exit: bandRounds.exit!.value, rounds: 6 });
    const e13Rounds = deriveRounds(e13.trace, e13BandTable, e13code);
    expect(traceFacts(e13.trace, e13Rounds, e13BandTable)).toMatchObject({
      bands: count(5, true, e13.trace), perBand: count(7, true, e13.trace) / count(5, true, e13.trace), exit: show(states(e13.trace)[check(5, false, 0, e13.trace)].y),
    });
    expect(traceFacts(e13.trace, e13Rounds, e13BandTable).perBand).toBe(2);
  });
  it('the outer loop must be listed as a loop, and must hold the table’s loop', () => {
    expect(conditionProblems({ ...bandLesson, conditions: [ifLine8] }, trace, code)).toContain('outer loop line 5 "y<=3": list it in lesson.conditions as a \'loop\'');
    const swapped: TraceTable = { ...bandTable, round: { line: 5, hl: 'y<=3', var: 'y' }, outer: { line: 7, hl: 'x<=y', var: 'x' } };
    const problems = conditionProblems({ ...bandLesson, table: swapped, conditions: [inner, ifLine8] }, trace, code);
    expect(problems).toContain(`outer loop line 7 "x<=y": step ${check(5, true)} checks the table's loop outside a pass of the outer loop`);
  });
});

describe('E13 narration with bands', () => {
  const say = (use: TraceLesson, rounds: Rounds, i: number, locale: Locale = 'en') => narrate(use, trace, rounds, i, locale, all);
  const lamp = (use: TraceLesson, rounds: Rounds, i: number, locale: Locale = 'en') => checkLamp(use, trace, rounds, i + 1, locale, all);
  it('the table’s loop is false: only this pass of it ends, for y = 1 (EN and TH); without outer it is still “the loop ends”', () => {
    const end = check(7, false, 0);
    expect(say(bandLesson, bandRounds, end)).toBe('Line 7: is x<=y? 2<=1 is false, so this pass of the inner loop ends for y = 1.');
    expect(say(bandLesson, bandRounds, end, 'th')).toBe('บรรทัด 7: x<=y หรือไม่? 2<=1 เป็นเท็จ ลูปด้านในสำหรับ y = 1 จึงจบ');
    expect(lamp(bandLesson, bandRounds, end)).toEqual({ step: end, state: false, label: 'Loop check', text: '2<=1 is false: the inner loop ends for y = 1' });
    expect(lamp(bandLesson, bandRounds, end, 'th')).toMatchObject({ label: 'ตรวจเงื่อนไขลูป', text: '2<=1 เป็นเท็จ: ลูปด้านในสำหรับ y = 1 จบ' });
    const flat = { ...bandLesson, table: { ...bandTable, outer: undefined } };
    expect(say(flat, flatRounds, end)).toBe('Line 7: is x<=y? 2<=1 is false, so the loop ends.');
    expect(lamp(flat, flatRounds, end)!.text).toBe('2<=1 is false: the loop ends');
  });
  it('its TRUE check still says “round N runs”, counted across bands; the outer loop counts its own passes', () => {
    expect(say(bandLesson, bandRounds, check(7, true, 1))).toBe('Line 7: is x<=y? 1<=2 is true, so round 2 runs.');
    expect(say(bandLesson, bandRounds, check(7, true, 3))).toBe('Line 7: is x<=y? 1<=3 is true, so round 4 runs.');
    expect(say(bandLesson, bandRounds, check(5, true, 1))).toBe('Line 5: is y<=3? 2<=3 is true, so this loop runs pass 2.');
    expect(say(bandLesson, bandRounds, check(5, false))).toBe('Line 5: is y<=3? 4<=3 is false, so this loop ends.');
    expect(lamp(bandLesson, bandRounds, check(5, false))).toMatchObject({ label: 'Loop check, line 5', text: '4<=3 is false: this loop ends' });
  });
  it('with event rows as well (2565 Q9’s shape), the rows’ loop is false for this pass of the outer loop', () => {
    const table: TraceTable = { ...bandTable, rowsWhen: [{ line: 8, hl: 'x%2==1' }] };
    const events = { ...bandLesson, table }; const rounds = deriveRounds(trace, table, code);
    const end = check(7, false, 1);
    expect(say(events, rounds, end)).toBe('Line 7: is x<=y? 3<=2 is false, so this pass of the inner loop ends for y = 2.');
    expect(lamp(events, rounds, end)).toMatchObject({ label: 'Loop check, line 7', text: '3<=2 is false: the inner loop ends for y = 2' });
    expect(say(events, rounds, check(7, true, 1))).toBe('Line 7: is x<=y? 1<=2 is true, so this loop runs pass 1.');
    // Rows only where line 8 is true: y = 1 (x = 1), y = 2 (x = 1), y = 3 (x = 1, 3); the exit is still the outer one.
    expect(rounds.rows.map(round => round.band)).toEqual([0, 1, 2, 2]);
    expect(rounds.exit!.at).toBe(check(5, false));
  });
});

describe('E13 bands in the computer’s table (SSR)', () => {
  it('one <tbody> per band, headed by a rowgroup header “y = 2”, with continuous row numbers', () => {
    const html = renderTable(bandLesson, trace, bandRounds, n);
    expect(bandHeads(html)).toEqual(bandRounds.bands!.map(band => `y = ${band.value}`));
    const bodies = [...html.matchAll(/<tbody>([\s\S]*?)<\/tbody>/g)].map(match => match[1]);
    expect(bodies.length).toBe(3);
    for (const body of bodies) expect(body).toMatch(/^<tr class="trace-band"><th colSpan="4" scope="rowgroup"><code translate="no" lang="en" dir="ltr">y<\/code> = <span translate="no">\d<\/span><\/th><\/tr>/i);
    expect(bodies.map(body => body.match(/<th scope="row">/g)?.length)).toEqual([1, 2, 3]);
    expect(rowHeads(html)).toEqual([1, 2, 3, 4, 5, 6]);
  });
  it('shows a band only once one of its rows shows: never a pass of the outer loop ahead of the replay', () => {
    for (let at = 0; at <= n; at++) {
      const heads = bandHeads(renderTable(bandLesson, trace, bandRounds, at));
      const started = bandRounds.bands!.filter(band => band.start < at).map(band => `y = ${band.value}`);
      const shown = [...new Set(visibleRounds(bandRounds, bandTable, at).map(round => `y = ${bandRounds.bands![round.band!].value}`))];
      expect(heads).toEqual(shown);
      expect(heads.every(head => started.includes(head))).toBe(true);
    }
    // After y = 2's TRUE check, but before its first row: still one band.
    expect(bandHeads(renderTable(bandLesson, trace, bandRounds, bandRounds.bands![1].start + 1))).toEqual(['y = 1']);
    expect(bandHeads(renderTable(bandLesson, trace, bandRounds, bandRounds.rows[1].start + 1))).toEqual(['y = 1', 'y = 2']);
  });
  it('a table without outer keeps one <tbody> and no band headers', () => {
    const html = renderTable(exitLesson, trace, exitRounds, n);
    expect(html.match(/<tbody/g)?.length).toBe(1);
    expect(html).not.toContain('rowgroup');
    expect(html).not.toContain('trace-band');
  });
  it('folded (2565 Q1 in bands, 252 rows): the first 5 and last 3 rows, each part with its band headers; the button controls the table', async () => {
    const q1 = traceLessons.find(lesson => lesson.id === 'posn-2565-q1')!; const run = await q1.trace(); const text8 = lessonLines(q1);
    const hl = hlText(text8, run.steps.find(step => step.kind === 'cond' && step.line === 8)!);
    const table: TraceTable = { ...q1.table, round: { line: 8, hl, var: 'y' }, outer: { line: 5, hl: q1.table.round.hl, var: 'x' }, columns: [
      { id: 'x', var: 'x', line: 5, code: 'x', at: 'start', guide: '' }, { id: 'y', var: 'y', line: 8, code: 'y', at: 'start', guide: '' },
      { id: 'sum1', var: 'sum1', line: 12, code: 'sum1++;', guide: '' },
    ] };
    const use: TraceLesson = { ...q1, table, conditions: [{ line: 5, hl: q1.table.round.hl, role: 'loop' }, ...(q1.conditions ?? []).filter(entry => entry.line !== 8)] };
    const rounds = deriveRounds(run, table, text8);
    expect(conditionProblems(use, run, text8)).toEqual([]);
    const total = rounds.rows.length;
    expect(total).toBeGreaterThan(40);
    const html = renderTable(use, run, rounds, run.steps.length, { fold: true });
    const x = (r: number) => rounds.bands![rounds.rows[r].band!].value;
    expect(rowHeads(html)).toEqual([1, 2, 3, 4, 5, total - 2, total - 1, total]);
    expect(bandHeads(html)).toEqual([...new Set([0, 1, 2, 3, 4].map(x))].concat([...new Set([total - 3, total - 2, total - 1].map(x))]).map(value => `x = ${value}`));
    const id = html.match(/<table class="trace-table trace-ctable" id="([^"]+)">/)?.[1];
    expect(id).toBeTruthy();
    expect(html).toContain(`aria-expanded="false" aria-controls="${id}"`);
    expect(html).toContain(`Show all ${total} rows`);
    // The fold button sits in its own <tbody>, between the two parts.
    expect(html).toMatch(/<\/tbody><tbody><tr class="trace-fold">[\s\S]*?<\/tr><\/tbody><tbody>/);
  });
});

describe('E13: the learner’s sheet never shows bands', () => {
  it('the worked answer groups the computer’s rows; the working space above it does not (examples across two bands included)', () => {
    const two: TraceTable = { ...bandTable, example: 2, startRows: 3 };
    const use = { ...bandLesson, table: two, starter: serializeWorksheet(emptyWorksheet(two)) };
    const page = render(use, { initialHints: 2, initialAnswerRevealed: true });
    const sheet = page.match(/<section class="trace-scratch"[\s\S]*?<\/section>/)?.[0] ?? '';
    expect(sheet).toContain('<tr data-example="">');
    expect(sheet.match(/<tr data-example="">/g)?.length).toBe(2);
    expect(sheet).not.toContain('rowgroup');
    expect(sheet).not.toContain('trace-band');
    expect(sheet.match(/<tbody/g)?.length).toBe(1);
    const worked = page.match(/<div class="trace-worked">[\s\S]*?<\/table>/)?.[0] ?? '';
    expect(bandHeads(worked)).toEqual(['y = 1', 'y = 2', 'y = 3']);
  });
});

describe('E13 and "Finish this loop"', () => {
  it('a banded table shows no button: its only other loop (the outer one) holds the rows', () => {
    expect(bandLesson.conditions!.some(entry => entry.role === 'loop')).toBe(true);
    for (let at = 0; at <= n; at++) expect(loopJump(bandLesson, trace, code, at)).toBe(null);
    for (const at of [0, check(7, true, 1) + 1, n]) expect(renderReplay(bandLesson, bandRounds, at)).not.toContain('trace-loop-end');
  });
  it('an inner loop that holds no rows still gets the button in a banded table (fixture-e13: the while on line 10)', () => {
    const inside = check(10, true, 0, e13.trace) + 1;
    expect(loopJump(e13Band, e13.trace, e13code, 0)).toEqual({ line: 10, to: null });
    expect(loopJump(e13Band, e13.trace, e13code, inside)).toEqual({ line: 10, to: check(10, false, 0, e13.trace) + 1 });
  });
});

describe('E13 in Thai: no Latin word outside code', () => {
  const prose = (html: string) => html
    .replace(/<(ol|textarea|output|code|span|pre)\b[^>]*translate="no"[^>]*>[\s\S]*?<\/\1>/g, ' ')
    .replace(/<code\b[^>]*>[\s\S]*?<\/code>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;|&#x?[0-9a-f]+;/gi, ' ');
  const latin = (html: string) => [...prose(html).matchAll(/[A-Za-z]{3,}/g)].map(match => match[0]).filter(word => !['MSVC', 'Microsoft', 'XP'].includes(word));
  it('exit headers, band headers, the inner-loop narration and its lamp', () => {
    expect(latin(render(exitLesson, { locale: 'th', initialHints: 2, initialAnswerRevealed: true }))).toEqual([]);
    expect(latin(render(bandLesson, { locale: 'th', initialHints: 2, initialAnswerRevealed: true }))).toEqual([]);
    for (const at of [check(7, false, 0) + 1, check(5, false) + 1]) expect(latin(renderReplay(bandLesson, bandRounds, at, 'th'))).toEqual([]);
  });
});

/** A shipped lesson's replay (SSR) after `start` steps, under a gate. */
function renderShipped(use: TraceLesson, run: CompiledTrace, start: number, { locale = 'en', limit = run.steps.length, reason = 'all' }: { locale?: Locale; limit?: number; reason?: 'all' | 'paper' } = {}) {
  const rounds = deriveRounds(run, use.table, lessonLines(use));
  return withProse(use, run, locale, createElement(ReplayDialog, {
    ctx: ctxFor(use, run, rounds, locale), gate: { limit, reason }, start, open: reason !== 'all', trap: 'ok', mine: [], flag: null,
    onTrap: () => undefined, onWatched: () => undefined, onClose: () => undefined,
  }));
}
/** The inside of one memory box (its <dd>) in a rendered replay. */
const box = (html: string, name: string) => html.match(new RegExp(`<dt><code translate="no" lang="en" dir="ltr">${name}</code></dt><dd>([\\s\\S]*?)</dd>`))?.[1] ?? '';

describe('E13 exit cells: a wrong or blank one pauses the paper replay before its value is written (pauseAt)', () => {
  it('every shipped exit cell: at the pause neither the memory box nor any sentence of the round so far shows the value, unless the paper already holds it', async () => {
    let checked = 0; let kept = 0;
    for (const use of traceLessons) {
      const exits = use.table.columns.flatMap((column, c) => (column.at === 'exit' ? [c] : []));
      if (!exits.length) continue;
      const run = await use.trace(); const code8 = lessonLines(use); const memory = states(run);
      const rounds = deriveRounds(run, use.table, code8); const right = grid(rounds, use.table); const answer = lines(run.stdout, use.spacing).join('\n');
      expect(paperLimit(run, rounds, use.table, right, answer, use.spacing)).toEqual({ limit: run.steps.length, pause: null });
      for (const c of exits) {
        const column = use.table.columns[c];
        rounds.rows.forEach((round, r) => {
          const cell = round.cells[column.id];
          // Example rows are given (never a pause); a sparse round has no cell.
          if (!cell || r < use.table.example) return;
          const at = cell.pauseAt!;
          expect(round.start < at && at <= cell.revealAt).toBe(true);
          const edit = (value: string) => right.map((row, k) => (k === r ? row.map((mine, j) => (j === c ? value : mine)) : row));
          const other = cell.value === '0' ? '1' : '0';
          expect(paperLimit(run, rounds, use.table, edit(other), answer, use.spacing)).toEqual({ limit: at, pause: { kind: 'wrong', round: r, col: c, mine: other } });
          if (column.guard) expect(paperLimit(run, rounds, use.table, edit(''), answer, use.spacing)).toEqual({ limit: at, pause: { kind: 'empty', round: r, col: c } });
          const value = (i: number) => show(memory[i][column.var]);
          if (memory.slice(round.start, cell.revealAt + 1).every((_, k) => value(round.start + k) === cell.value)) {
            // The round leaves it as it was (2562 Q8 when A++ never runs): the paper's row before already holds that value,
            // and the pause is the round's first step, before anything in it runs.
            expect(right.slice(0, r).flat()).toContain(cell.value);
            expect(at).toBe(round.start + 1);
            kept++;
            return;
          }
          expect(value(at - 1)).not.toBe(cell.value);
          // Sentences and the lamp are filled from memory only: hiding the value (when the variable holds it) must not
          // change one sentence of the round up to the pause.
          const hidden = memory.map(state => (show(state[column.var]) === cell.value ? { ...state, [column.var]: { t: 'int' as const, v: -987_654_321 } } : state));
          for (let i = round.start; i < at; i++) for (const locale of ['en', 'th'] as const)
            expect(narrate(use, run, rounds, i, locale, hidden)).toBe(narrate(use, run, rounds, i, locale, memory));
          expect(checkLamp(use, run, rounds, at, 'en', hidden)).toEqual(checkLamp(use, run, rounds, at, 'en', memory));
          checked++;
        });
      }
    }
    // Both kinds are pinned: 2560 Q4 and 2562 Q8 write their exit value in the round; 2562 Q8 also has rounds without A++.
    expect(checked).toBeGreaterThanOrEqual(9 + 8);
    expect(kept).toBeGreaterThanOrEqual(8);
  });
  it('2560 Q4, round 4 blank: the replay stops before line 14 writes the exit sum, not at the FALSE check 2 steps later', async () => {
    const q4 = traceLessons.find(lesson => lesson.id === 'posn-2560-q4')!; const run = await q4.trace(); const code8 = lessonLines(q4);
    const rounds = deriveRounds(run, q4.table, code8); const memory = states(run);
    const c = q4.table.columns.findIndex(column => column.at === 'exit'); const cell = rounds.rows[3].cells[q4.table.columns[c].id];
    const paper = grid(rounds, q4.table).map((row, r) => (r === 3 ? row.map((mine, j) => (j === c ? '' : mine)) : row));
    const found = paperLimit(run, rounds, q4.table, paper, lines(run.stdout).join('\n'));
    expect(found).toEqual({ limit: cell.pauseAt, pause: { kind: 'empty', round: 3, col: c } });
    // Line 14 (sum = sum -1) is the last write; then x++ and x<=20 is false.
    expect(run.steps[found.limit]).toMatchObject({ line: 14 });
    expect(cell.revealAt - found.limit).toBe(2);
    const exit = Number(cell.value);
    const paused = renderShipped(q4, run, found.limit, { limit: found.limit, reason: 'paper' });
    expect(text(box(paused, 'sum'))).toBe(String(exit + 1));
    expect(text(paused.match(/<p class="trace-narration">([\s\S]*?)<\/p>/)![1])).not.toContain(String(exit));
    // What the old pause (the FALSE check) showed: the answer in the box, and in the sentence one step back.
    expect(text(box(renderShipped(q4, run, cell.revealAt), 'sum'))).toBe(String(exit));
    expect(narrate(q4, run, rounds, found.limit, 'en', memory)).toContain(`Line 14: sum = ${exit + 1} -1 = ${exit}.`);
  });
});

describe('char 0 in the replay’s memory boxes (2566m Q5: ch_print until line 12 runs)', () => {
  it('shows \\0 as code with “no letter (0)” for a screen reader, in the box and in the “was” note; EN and TH; show() unchanged', async () => {
    const q5 = traceLessons.find(lesson => lesson.id === 'posn-2566m-q5')!; const run = await q5.trace(); const memory = states(run);
    const decl = run.steps.findIndex(step => step.set?.ch_print?.t === 'char');
    const first = run.steps.findIndex(step => step.line === 12 && step.set?.ch_print);
    expect(run.steps[decl]).toMatchObject({ kind: 'decl', set: { ch_print: { t: 'char', v: 0 } } });
    expect(show(memory[decl].ch_print)).toBe(String.fromCharCode(0));
    const zero = '<code translate="no" lang="en" dir="ltr" aria-hidden="true">\\0</code><span class="trace-sr">';
    for (const [locale, said, was] of [['en', 'no letter (0)', 'was '], ['th', 'ไม่มีตัวอักษร (0)', 'ค่าเดิม ']] as const) {
      for (let at = decl + 1; at <= first; at++) expect(box(renderShipped(q5, run, at, { locale }), 'ch_print')).toBe(`${zero}${said}</span>`);
      const changed = box(renderShipped(q5, run, first + 1, { locale }), 'ch_print');
      expect(changed).toBe(`<span translate="no">${show(memory[first].ch_print)}</span><small>${was}${zero}${said}</span></small>`);
      for (let at = 0; at <= first + 1; at++) expect(renderShipped(q5, run, at, { locale })).not.toContain(String.fromCharCode(0));
    }
    // A letter is shown as before.
    expect(box(renderShipped(q5, run, decl + 1), 'ch')).toBe(`<span translate="no">${show(memory[decl].ch)}</span>`);
  }, 20_000);
});
