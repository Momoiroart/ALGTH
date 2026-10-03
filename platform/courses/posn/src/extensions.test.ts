// Batch-2 player extensions on a small MSVC-compiled fixture (exams/fixture-batch2.*, printed from line 7):
//   E2 sparse cells (a column whose line did not run that round), E3 event rows (rows = the passes where an if is
//   TRUE, the exit from the enclosing for), E5 firstLine (printed line numbers everywhere), E8 a body x++ / += / -=
//   as updates. The fixture is test-only, not a lesson: every value below comes from its compiled run, re-derived
//   here by trace-build. The last block pins the 7 shipped lessons' narration and lamps byte for byte.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { buildTrace, lf, readEvidence } from '../scripts/trace-build.ts';
import { lessonWords, ProseContext } from './components/Prose.tsx';
import { ReplayDialog } from './components/ReplayDialog.tsx';
import { copyFor, type Ctx } from './components/shared.ts';
import { conditionProblems, roleOf } from './conditions.ts';
import { playerCopy, rowCopy, traceCopy, whenText } from './copy.ts';
import { traceLessons } from './lessons.ts';
import { checkLamp, compound, narrate } from './narrate.ts';
import { TracePlayground } from './TracePlayground.tsx';
import {
  cellMatches, codeLines, deriveRounds, emptyWorksheet, fill, hintLimit, hlText, lessonLines, lines, paperLimit,
  serializeWorksheet, states, traceFacts, visibleRounds,
} from './trace-core.ts';
import type { CompiledTrace, Condition, Copy, Locale, TraceLesson, TraceTable, Worksheet } from './types.ts';

const root = new URL('../', import.meta.url);
const evidence = readEvidence(root, 'fixture-batch2');
const trace = buildTrace(evidence);
const display = lf(readFileSync(new URL('exams/fixture-batch2.display.txt', root), 'utf8')).replace(/\n$/, '');
const all = states(trace);

const c = (en: string, th: string): Copy => ({ en, th });
const table: TraceTable = {
  round: { line: 11, hl: 'x<=12', var: 'x' },
  columns: [
    { id: 'x', var: 'x', line: 11, code: 'x', at: 'start', guide: 'x++' },
    { id: 'x15', var: 'x', line: 15, code: 'x++;', sparse: true, guide: 'x + 1' },
    { id: 'sum', var: 'sum', line: 16, code: 'sum += x;', sparse: true, guard: true, guide: 'sum + x' },
    { id: 'n', var: 'n', line: 19, code: 'n -= x - 1;', sparse: true, guide: 'n - (x - 1)' },
  ],
  example: 1, startRows: 3, maxRows: 10,
};
const conditions: Condition[] = [
  { line: 13, hl: '(x%3)==0', role: 'if', then: [15, 16] },
  { line: 18, hl: '(x%5)==0', role: 'if', then: 19 },
];
const lesson: TraceLesson = {
  format: 'trace', id: 'fixture-batch2', module: 'posn-fixture', order: 1, time: 5,
  title: c('Fixture', 'ตัวอย่างทดสอบ'),
  paper: { id: 'fixture', year: 2569, questions: 1, points: 1, minutes: 10, name: c('Test fixture', 'ตัวอย่างทดสอบ') },
  number: 1, points: 1,
  prompt: c('Find the output of this program.', 'จงหาผลลัพธ์จากการทำงานของโปรแกรม'),
  citation: c('Test fixture', 'ตัวอย่างทดสอบ'), source: c('Test fixture compiled with MSVC.', 'ตัวอย่างทดสอบที่คอมไพล์ด้วย MSVC'),
  code: display, firstLine: 7, spacing: 'edges-free', answerInput: 'text', table, quiz: [],
  hints: [c('Trace it round by round.', 'ลองไล่ทีละรอบ'), c('Watch which lines run.', 'ดูว่าบรรทัดไหนทำงาน')],
  worked: c('The program prints {output}.', 'โปรแกรมพิมพ์ {output}'),
  habits: [c('Check every condition.', 'ตรวจทุกเงื่อนไข')],
  recap: { did: c('Traced it.', 'ไล่โค้ดแล้ว'), changed: c('sum changed.', 'sum เปลี่ยน'), bigIdea: c('Conditions pick lines.', 'เงื่อนไขเลือกบรรทัด'), tryAtHome: c('Try x<=15.', 'ลอง x<=15') },
  notePrompt: c('What did you notice?', 'สังเกตเห็นอะไร?'), predict: c('Will it be right first time?', 'จะถูกตั้งแต่ครั้งแรกไหม?'),
  narration: {}, conditions, lineNotes: {}, forbidden: [],
  starter: serializeWorksheet(emptyWorksheet(table)),
  trace: () => Promise.resolve(trace),
};
const code = lessonLines(lesson);
const rounds = deriveRounds(trace, table, code);
const eventTable: TraceTable = { ...table, rowsWhen: [{ line: 13, hl: '(x%3)==0' }, { line: 18, hl: '(x%5)==0' }], maxRows: 8 };
const events: TraceLesson = { ...lesson, table: eventTable, starter: serializeWorksheet(emptyWorksheet(eventTable)) };
const eventRounds = deriveRounds(trace, eventTable, code);

/** Step indices in the compiled run, found by what they are (never typed by hand). */
const at = (line: number, kind: string, nth = 0) => trace.steps.map((step, i) => (step.line === line && step.kind === kind ? i : -1)).filter(i => i >= 0)[nth];
const say = (i: number, locale: Locale = 'en', use: TraceLesson = lesson) => narrate(use, trace, use === lesson ? rounds : eventRounds, i, locale, all);
const grid = (from = rounds) => from.rows.map(round => table.columns.map(column => round.cells[column.id]?.value ?? ''));
const answer = lines(trace.stdout).join('\n');
const render = (extra: Record<string, unknown> = {}, use: TraceLesson = lesson) =>
  renderToStaticMarkup(createElement(TracePlayground, { lesson: use, locale: 'en', trace, ...extra } as Parameters<typeof TracePlayground>[0]));
function renderReplay(start: number, use: TraceLesson = lesson, locale: Locale = 'en', mine: string[][] = []) {
  const ctx: Ctx = { id: use.id, locale, t: copyFor(locale, use), lesson: use, trace, rounds: use === lesson ? rounds : eventRounds, memory: all, code };
  // As in the player: English prose marks the lesson's code (lessonWords).
  return renderToStaticMarkup(createElement(ProseContext.Provider, { value: { locale, words: lessonWords(use, trace, code), learner: '' } }, createElement(ReplayDialog, {
    ctx, gate: { limit: trace.steps.length, reason: 'all' }, start, open: false, trap: 'ok', mine, flag: null,
    onTrap: () => undefined, onWatched: () => undefined, onClose: () => undefined,
  })));
}
const numbers = (html: string) => [...html.matchAll(/class="trace-ln">(\d+)</g)].map(match => Number(match[1]));
const table$ = (html: string) => html.match(/<table class="trace-table trace-ctable">[\s\S]*?<\/table>/)?.[0] ?? '';

describe('the fixture is real compiled evidence', () => {
  it('was compiled warning-free by MSVC; stdout is the clean program’s', () => {
    expect(trace.compiler).toMatch(/Microsoft .*C\/C\+\+ Optimizing Compiler Version 19\./);
    expect(trace.stdout).toBe(lf(readFileSync(new URL('exams/fixture-batch2.out', root), 'latin1')));
  });
});

describe('E5: code printed from line 7', () => {
  it('trace-build reads exams/<id>.first-line: the trace carries firstLine and every step names a printed line', () => {
    expect(trace.firstLine).toBe(7);
    expect(Math.min(...trace.steps.map(step => step.line))).toBe(10);
    expect(hlText(code, trace.steps[at(11, 'cond')])).toBe('x<=12');
    expect(hlText(code, trace.steps[at(16, 'update')])).toBe('sum += x;');
  });
  it('without the first-line file the same records do not fit the code, and a bad first line is refused', () => {
    const { firstLine: _, ...rest } = evidence;
    expect(() => buildTrace(rest)).toThrow(/no printed line 21 \(the code is printed as lines 1-17\)|is not on printed line/);
    for (const bad of ['0', 'x', '7.5']) expect(() => buildTrace({ ...evidence, firstLine: bad })).toThrow(/first-line must hold one whole number/);
  });
  it('a trace with no first-line file stays exactly as before (no firstLine key)', () => {
    expect('firstLine' in buildTrace(readEvidence(root, 'fixture-roles'))).toBe(false);
  });
  it('codeLines / lessonLines index the code by printed number', () => {
    expect(code.length).toBe(23);
    expect(code.slice(0, 6)).toEqual(['', '', '', '', '', '']);
    expect(code[6]).toBe('#include <stdio.h>');
    expect(code[10].trim()).toBe('for(x=1;x<=12;x++)');
    expect(codeLines('a\nb')).toEqual(['a', 'b']);
    expect(lessonLines({ code: 'a\nb' })).toEqual(['a', 'b']);
  });
  it('the code view counts from line 7; the working space and its column headers use printed numbers', () => {
    const html = render();
    const list = html.match(/<ol class="trace-code-lines"[\s\S]*?<\/ol>/)?.[0] ?? '';
    expect(numbers(list)).toEqual(Array.from({ length: 17 }, (_, i) => i + 7));
    expect(html).toMatch(/line 11 · <code translate="no" lang="en" dir="ltr">for\(x=1;x&lt;=12;x\+\+\)<\/code>/);
    expect(html).toContain('<small>line 16</small><code class="trace-col-code" translate="no" lang="en" dir="ltr">sum += x;</code>');
  });
  it('the replay marks the printed line, and the phone window never shows a line above 7', () => {
    const step = at(16, 'update');
    const html = renderReplay(step + 1);
    expect(html).toMatch(/<li data-current="true" aria-current="step"><span class="trace-ln">16<\/span>/);
    expect(html).toContain('Line 16: ');
    const top = renderReplay(at(10, 'decl') + 1);
    expect(Math.min(...numbers(top))).toBe(7);
  });
  it('condition spans above the first printed line are reported', () => {
    expect(conditionProblems(lesson, trace, code)).toEqual([]);
    const wrong: TraceLesson = { ...lesson, conditions: [{ ...conditions[0], then: [3, 4] } as Condition, conditions[1]] };
    expect(conditionProblems(wrong, trace, code)).toContain('line 13 "(x%3)==0": lines 3-4 are not in the code');
  });
});

describe('E2: sparse cells (a line that did not run that round)', () => {
  it('a round where the line did not run has no cell; the others hold the compiled values', () => {
    expect(rounds.rows.length).toBe(9);
    expect(rounds.rows.map(round => ['x15', 'sum', 'n'].map(id => (round.cells[id] ? 1 : 0)).join(''))).toEqual(['000', '000', '110', '001', '110', '000', '111', '000', '110']);
    expect(rounds.exit?.value).toBe(String(all[rounds.exit!.at].x.t === 'int' ? (all[rounds.exit!.at].x as { v: number }).v : ''));
  });
  it('a blank or a dash matches a cell that did not run; a value there, or a dash where the line ran, does not', () => {
    for (const mark of ['', ' ', '-', ' - ', '–', '—']) expect(cellMatches(mark, undefined)).toBe(true);
    for (const mark of ['0', '--', 'x']) expect(cellMatches(mark, undefined)).toBe(false);
    const cell = rounds.rows[2].cells.sum;
    expect(cellMatches(cell.value, cell)).toBe(true);
    expect(cellMatches('-', cell)).toBe(false);
    expect(cellMatches('', cell)).toBe(false);
  });
  it('a right paper with blanks, or with dashes, in the rounds where a line did not run replays to the end', () => {
    const blanks = grid(); const dashes = blanks.map(row => row.map(cell => cell || '-'));
    expect(paperLimit(trace, rounds, table, blanks, answer)).toEqual({ limit: trace.steps.length, pause: null });
    expect(paperLimit(trace, rounds, table, dashes, answer)).toEqual({ limit: trace.steps.length, pause: null });
  });
  it('a value written where the line did not run is the first difference, found when that round is over', () => {
    const paper = grid().map((row, r) => (r === 1 ? row.map((cell, col) => (col === 2 ? '0' : cell)) : row));
    expect(paperLimit(trace, rounds, table, paper, answer)).toEqual({ limit: rounds.rows[1].end + 1, pause: { kind: 'wrong', round: 1, col: 2, mine: '0' } });
    expect(trace.steps[rounds.rows[1].end + 1]).toMatchObject({ line: 11, kind: 'cond' });
  });
  it('a blank where the sum line DID run still stops the replay (guard), a blank where it did not never does', () => {
    const paper = grid().map((row, r) => (r === 2 ? row.map((cell, col) => (col === 2 ? '' : cell)) : row));
    expect(paperLimit(trace, rounds, table, paper, answer).pause).toEqual({ kind: 'empty', round: 2, col: 2 });
  });
  it('{series}, {sums} and {total} skip the rounds where the sum line did not run', () => {
    const facts = traceFacts(trace, rounds, table);
    const sums = rounds.rows.flatMap(round => (round.cells.sum ? [round.cells.sum.value] : []));
    const adds = rounds.rows.flatMap(round => (round.cells.x15 ? [round.cells.x15.value] : []));
    expect(facts).toMatchObject({ series: adds.join(' + '), sums: sums.join(', '), total: sums.at(-1), rounds: 9 });
    expect(answer.split(' ')[0]).toBe(facts.total);
  });
  it('the computer’s table shows — ("did not run") only once the round is over; a wrong value there is "yours"', () => {
    const r = rounds.rows[0];
    expect(table$(renderReplay(r.end))).not.toContain('trace-skipped');
    const over = table$(renderReplay(r.end + 1));
    expect(over.match(/<span class="trace-skipped"><span aria-hidden="true">—<\/span><span class="trace-sr">did not run<\/span><\/span>/g)?.length).toBe(3);
    const mine = grid().map((row, i) => (i === 0 ? row.map((cell, col) => (col === 3 ? '5' : col === 2 ? '-' : cell)) : row));
    const html = table$(renderReplay(r.end + 1, lesson, 'en', mine));
    expect(html.match(/trace-yours/g)?.length).toBe(1);
    expect(html).toContain('yours 5');
    expect(table$(renderReplay(r.end + 1, lesson, 'th'))).toContain('<span class="trace-sr">ไม่ได้ทำงาน</span>');
  });
  it('the working space says which boxes may stay blank, and the example row shows — where the line did not run', () => {
    const html = render();
    expect(html.match(/<small class="trace-col-kind">may be blank<\/small>/g)?.length).toBe(3);
    expect(html).toContain(traceCopy.en.sparseHelp);
    expect(html).toContain('<span class="trace-sr">line 16, <code translate="no" lang="en" dir="ltr">sum += x;</code>, writes <code translate="no" lang="en" dir="ltr">sum</code>, may be blank</span>');
    const example = html.match(/<tr data-example="">[\s\S]*?<\/tr>/)?.[0] ?? '';
    expect(example.match(/trace-skipped/g)?.length).toBe(3);
    const th = render({ locale: 'th' });
    expect(th).toContain('<small class="trace-col-kind">อาจเว้นว่าง</small>');
    expect(th).toContain(traceCopy.th.sparseHelp);
  });
  it('the recap counts a round with blanks or dashes where lines did not run as matching the computer', () => {
    const rows = grid().slice(table.example).map(row => row.map(cell => cell || '-'));
    const sheet: Worksheet = { v: 1, answer, rows, last: { answer, rows }, trap: 'ok', watched: true };
    const html = render({ initialCompleted: true, initialAttempts: 1, initialCode: serializeWorksheet(sheet) });
    expect(html).toContain(fill(traceCopy.en.paperVsComputer, { same: 9, rows: 9 }));
  });
});

describe('E3: event rows (the passes where an if is TRUE; the exit from the for)', () => {
  it('one row per pass where line 13 or line 18 is true, starting at that TRUE check; both true = one row', () => {
    expect(eventRounds.rows.map(round => round.cells.x.value)).toEqual(['3', '5', '6', '9', '12']);
    for (const round of eventRounds.rows) expect(trace.steps[round.start]).toMatchObject({ kind: 'cond', cond: true });
    expect(eventRounds.rows.map(round => trace.steps[round.start].line)).toEqual([13, 18, 13, 13, 13]);
    const both = eventRounds.rows[3];
    expect(Object.keys(both.cells).sort()).toEqual(['n', 'sum', 'x', 'x15']);
    // A row ends where its pass of the loop ends, just before the loop's next check.
    for (const round of eventRounds.rows) expect(trace.steps[round.end + 1]).toMatchObject({ line: 11, kind: 'cond' });
  });
  it('the exit is the for’s FALSE check, not the last false if', () => {
    expect(eventRounds.exit).toEqual(rounds.exit);
    expect(trace.steps[eventRounds.exit!.at]).toMatchObject({ line: 11, cond: false });
    expect(traceFacts(trace, eventRounds, eventTable)).toMatchObject({ rounds: 5, exit: rounds.exit!.value, first: '3', last: '12' });
  });
  it('a row appears in the computer’s table only once its TRUE check has run', () => {
    const second = eventRounds.rows[1];
    expect(visibleRounds(eventRounds, eventTable, second.start).length).toBe(1);
    expect(visibleRounds(eventRounds, eventTable, second.start + 1).length).toBe(2);
  });
  it('the for reads as a loop (passes), the ifs as ifs', () => {
    expect(roleOf(events, code, trace.steps[at(11, 'cond')]).role).toBe('loop');
    expect(roleOf(lesson, code, trace.steps[at(11, 'cond')]).role).toBe('table');
    expect(say(at(11, 'cond', 2), 'en', events)).toBe('Line 11: is x<=12? 3<=12 is true, so this loop runs pass 3.');
    expect(say(eventRounds.exit!.at, 'en', events)).toBe('Line 11: is x<=12? 14<=12 is false, so this loop ends.');
    const hit = trace.steps.findIndex(step => step.line === 18 && step.cond === true);
    expect(say(hit, 'th', events)).toBe('บรรทัด 18: (x%5)==0 หรือไม่? (5%5)==0 เป็นจริง จึงทำบรรทัด 19');
    expect(checkLamp(events, trace, eventRounds, at(11, 'cond', 2) + 1, 'en', all)).toMatchObject({ label: 'Loop check, line 11', text: '3<=12 is true: pass 3 of this loop runs' });
  });
  it('an extra row stops at the for’s FALSE check; a missing row stops before its TRUE check', () => {
    const rows = grid(eventRounds);
    expect(paperLimit(trace, eventRounds, eventTable, rows, answer)).toEqual({ limit: trace.steps.length, pause: null });
    expect(paperLimit(trace, eventRounds, eventTable, [...rows, ['15', '', '', '']], answer)).toEqual({ limit: eventRounds.exit!.at, pause: { kind: 'extra', round: 5, line: 11 } });
    expect(paperLimit(trace, eventRounds, eventTable, rows.slice(0, 3), answer)).toEqual({ limit: eventRounds.rows[3].start, pause: { kind: 'missing', round: 3 } });
    expect(hintLimit(trace, eventRounds, eventTable, { hints: 0, last: null })).toBe(eventRounds.rows[1].start);
  });
  it('the player words the table in rows, with the row checks named, in English and Thai', () => {
    const html = render({ initialHints: 1 }, events);
    expect(html).toContain('Row 1 <small>example</small>');
    expect(html).toContain('when line 13 or 18 is true');
    expect(html).toContain('Add a row');
    expect(html).toContain('Watch up to the end of row 2');
    expect(html).not.toMatch(/>Round \d/);
    const th = render({ locale: 'th' }, events);
    expect(th).toContain('แถวที่ 1');
    expect(th).toContain('เมื่อบรรทัด 13 หรือ 18 เป็นจริง');
    // One row per pass, only the passes where a row check is true: "ครั้งที่" is never read as "pass number …".
    expect(th).toContain('เขียนหนึ่งแถวต่อการวนลูปหนึ่งครั้ง เฉพาะครั้งที่บรรทัด 13 หรือ 18 เป็นจริง');
    expect(th).toContain('พื้นที่ทด: หนึ่งแถวต่อการวนลูปหนึ่งครั้ง เฉพาะครั้งที่บรรทัด 13 หรือ 18 เป็นจริง');
    expect(renderReplay(eventRounds.rows[1].start + 1, events)).toContain('Row 2 · <code translate="no" lang="en" dir="ltr">x</code> = 5');
  });
  it('the Thai player shows no Latin word outside code with event rows and sparse cells (replay included)', () => {
    const prose = (html: string) => html
      .replace(/<(ol|textarea|output|code|span|pre)\b[^>]*translate="no"[^>]*>[\s\S]*?<\/\1>/g, ' ')
      .replace(/<code\b[^>]*>[\s\S]*?<\/code>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;|&#x?[0-9a-f]+;/gi, ' ');
    const allowed = new Set(['MSVC', 'Microsoft', 'XP']);
    const latin = (html: string) => [...prose(html).matchAll(/[A-Za-z]{3,}/g)].map(match => match[0]).filter(word => !allowed.has(word));
    const sheet = render({ locale: 'th', initialHints: 2, initialAnswerRevealed: true }, events);
    expect(sheet).toContain('trace-skipped');
    expect(latin(sheet)).toEqual([]);
    for (const step of [eventRounds.rows[1].start + 1, at(15, 'update') + 1, at(19, 'update') + 1, trace.steps.length]) expect(latin(renderReplay(step, events, 'th'))).toEqual([]);
  });
  it('lesson.copy still rewords a row text; a table without rowsWhen keeps the round wording', () => {
    const own: TraceLesson = { ...events, copy: { roundStart: c('when x passes', 'เมื่อ x ผ่าน') } };
    expect(playerCopy('en', own).roundStart).toBe('when x passes');
    expect(playerCopy('en', own).round).toBe('Row {n}');
    expect(playerCopy('en', lesson)).toBe(traceCopy.en);
    expect(playerCopy('th', lesson)).toBe(traceCopy.th);
  });
  it('{when} names one, two or more row checks, saying "line" once (short in a narrow column header)', () => {
    expect(whenText('en', [8])).toBe('line 8 is true');
    expect(whenText('en', [11, 13, 11])).toBe('line 11 or 13 is true');
    expect(whenText('en', [8, 9, 11])).toBe('line 8, 9 or 11 is true');
    expect(whenText('th', [8])).toBe('บรรทัด 8 เป็นจริง');
    expect(whenText('th', [11, 13])).toBe('บรรทัด 11 หรือ 13 เป็นจริง');
    expect(whenText('th', [8, 9, 11])).toBe('บรรทัด 8 9 หรือ 11 เป็นจริง');
  });
  it('row texts are real player texts with the same {placeholders} (plus {when}), and Thai is Thai', () => {
    const slots = (text: string) => [...text.matchAll(/\{\w+\}/g)].map(match => match[0]).filter(slot => slot !== '{when}').sort();
    expect(Object.keys(rowCopy.th).sort()).toEqual(Object.keys(rowCopy.en).sort());
    for (const locale of ['en', 'th'] as const) for (const [key, text] of Object.entries(rowCopy[locale])) {
      expect(typeof traceCopy[locale][key as keyof typeof traceCopy.en]).toBe('string');
      expect(slots(text!)).toEqual(slots(String(traceCopy[locale][key as keyof typeof traceCopy.en])));
      if (locale === 'th') expect(text).toMatch(/[฀-๿]/);
    }
  });
  it('row checks are checked against the compiled run', () => {
    expect(conditionProblems(events, trace, code)).toEqual([]);
    const unlisted: TraceLesson = { ...events, conditions: [conditions[0], { line: 18, hl: '(x%5)==0', role: 'loop' }] };
    expect(conditionProblems(unlisted, trace, code)).toContain('row check line 18 "(x%5)==0": list it in lesson.conditions as an \'if\' or \'else-if\'');
    const never: TraceLesson = { ...events, table: { ...eventTable, rowsWhen: [{ line: 13, hl: 'x==99' }] } };
    expect(conditionProblems(never, trace, code)).toContain('row check line 13 "x==99": never TRUE in the trace, so it makes no row');
  });
});

describe('E8: a body x++ and op= are updates, read naturally', () => {
  it('trace-build refuses x++ or += recorded as an assignment', () => {
    for (const [line, hl] of [[15, 'x++;'], [16, 'sum += x;']] as const) {
      const hex = Buffer.from(hl, 'latin1').toString('hex');
      const events = evidence.events.replace(`S ${line} update ${hex}`, `S ${line} assign ${hex}`);
      expect(events).not.toBe(evidence.events);
      expect(() => buildTrace({ ...evidence, events })).toThrow(/record it as an 'update' step/);
    }
  });
  it('op= reads as what it means, with the right side bracketed when it has more than one operand', () => {
    expect(say(at(16, 'update'))).toBe('Line 16: sum += x means sum = sum + x, so sum = 0 + 4 = 4.');
    expect(say(at(19, 'update'))).toBe('Line 19: n -= x - 1 means n = n - (x - 1), so n = 20 - (5 - 1) = 16.');
    expect(say(at(16, 'update'), 'th')).toBe('บรรทัด 16: sum += x คือ sum = sum + x จึงได้ sum = 0 + 4 = 4');
    expect(say(at(19, 'update'), 'th')).toBe('บรรทัด 19: n -= x - 1 คือ n = n - (x - 1) จึงได้ n = 20 - (5 - 1) = 16');
  });
  it('a negative value on the right is bracketed too (no "0 + -1")', () => {
    const int = (v: number) => ({ t: 'int' as const, v });
    expect(compound('sum += x', { sum: int(0), x: int(-1) })).toEqual({ lhs: 'sum', op: '+', rhs: 'x', filled: '(-1)' });
    expect(compound('sum -= x', { sum: int(0), x: int(4) })).toEqual({ lhs: 'sum', op: '-', rhs: 'x', filled: '4' });
    expect(compound('n -= x - 1', { n: int(20), x: int(-5) }).filled).toBe('(-5 - 1)');
  });
  it('a body x++ is an update of x, and the loop’s own x++ is still to come', () => {
    expect(say(at(15, 'update'))).toBe('Line 15: x++ changes x from 3 to 4. The loop’s own x++ on line 11 still runs, before the loop checks again.');
    expect(say(at(15, 'update'), 'th')).toBe('บรรทัด 15: x++ เปลี่ยน x จาก 3 เป็น 4 ส่วน x++ ของลูปเองในบรรทัด 11 ก็ยังทำงานตามปกติ ก่อนที่ลูปจะตรวจเงื่อนไขครั้งถัดไป');
    expect(say(at(15, 'update'), 'en', events)).toContain('The loop’s own x++ on line 11 still runs,');
    // The loop's own update and a body step that changes another variable say nothing more.
    expect(say(at(11, 'update', 2))).toBe('Line 11: x++ changes x from 4 to 5.');
    expect(say(at(16, 'update'))).not.toContain('loop’s own');
  });
  it('an older trace with x++ recorded as an assignment still reads as an update (no crash)', () => {
    const i = at(15, 'update');
    const old: CompiledTrace = { ...trace, steps: trace.steps.map((step, k) => (k === i ? { ...step, kind: 'assign' as const } : step)) };
    expect(narrate(lesson, old, rounds, i, 'en', all)).toMatch(/^Line 15: x\+\+ changes x from 3 to 4\./);
  });
  it('the meaning is marked as code in English prose', () => {
    expect(renderReplay(at(16, 'update') + 1)).toContain('<code translate="no" lang="en" dir="ltr">sum = sum + x</code>');
  });
});

// Narration and lamp text of every step of the 7 batch-1 lessons, in both languages, pinned byte for byte: the
// extensions above must not change a word of them. (Digests taken before and after batch 2; they were equal.)
// Re-pinned once, for posn-2566m-q6 only (batch-2 review): a plain copy on its line 7 (m = x;) now reads
// "Line 7: m = x puts 0 in m." instead of the doubled "Line 7: m = 0 = 0." (steps 5, 12, 27 and 34, EN and TH).
// Every other step of it, and the six other lessons, are unchanged.
// Re-pinned 29 Sep (batch 3b): Thai line notes on 2560 Q1 line 10, 2564 Q2 line 3 and 2563 Q2/Q3 lines 9/12 and 14/18 now
// start with a Thai word (thai-code.test), so a code chip never joins the sentence before it. English unchanged.
const shipped: Record<string, string> = {
  'posn-2560-q1': '8ce3c24377cf3c9b', 'posn-2560-q2': '3a5e7ebb9f85c5e8', 'posn-2564-q2': 'e0f796f581f6753b', 'posn-2566m-q7': '7077d39a1953d2b8',
  'posn-2566m-q6': 'e93ab8dfff331405', 'posn-2563-q2': '3809ff46e2e3c13b', 'posn-2563-q3': 'daf685528c3b08d9',
};
describe('the 7 shipped lessons read exactly as before', () => {
  for (const id of Object.keys(shipped)) it(id, async () => {
    const use = traceLessons.find(item => item.id === id)!; const run = await use.trace(); const text = lessonLines(use);
    const found = deriveRounds(run, use.table, text); const memory = states(run); const parts: unknown[] = [];
    for (const locale of ['en', 'th'] as const) {
      for (let i = 0; i < run.steps.length; i++) parts.push(narrate(use, run, found, i, locale, memory));
      for (let steps = 0; steps <= run.steps.length; steps++) parts.push(checkLamp(use, run, found, steps, locale, memory));
    }
    expect(createHash('sha256').update(JSON.stringify(parts)).digest('hex').slice(0, 16)).toBe(shipped[id]);
  });
});
