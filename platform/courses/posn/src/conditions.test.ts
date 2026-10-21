// Condition roles (E1), letter input (E4) and tolerant template facts (E2-lite), on a small MSVC-compiled fixture
// (exams/fixture-roles.*: a for loop with an if / else-if / else, an inner for loop, an inner while loop and a char).
// The fixture is test-only, not a lesson: every value below comes from its compiled run, re-derived here by trace-build.
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { buildTrace, lf, readEvidence } from '../scripts/trace-build.ts';
import { ReplayDialog } from './components/ReplayDialog.tsx';
import { copyFor, type Ctx } from './components/shared.ts';
import { conditionProblems, loopRounds, roleOf } from './conditions.ts';
import { narrationCopy, traceCopy } from './copy.ts';
import { posn2560q1 } from './lessons/theory2560.ts';
import { checkLamp, narrate, roundOf } from './narrate.ts';
import { TracePlayground } from './TracePlayground.tsx';
import {
  before, codeLines, columnInput, deriveRounds, emptyWorksheet, fill, hlText, isCharVar, lines, norm, paperLimit, paperRows,
  serializeWorksheet, states, substitute, traceFacts,
} from './trace-core.ts';
import type { CompiledTrace, Condition, Copy, Locale, TraceLesson, TraceTable, Worksheet } from './types.ts';

const root = new URL('../', import.meta.url);
const trace = buildTrace(readEvidence(root, 'fixture-roles'));
const display = lf(readFileSync(new URL('exams/fixture-roles.display.txt', root), 'utf8')).replace(/\n$/, '');
const code = codeLines(display);
const all = states(trace);

const c = (en: string, th: string): Copy => ({ en, th });
const table: TraceTable = {
  round: { line: 6, hl: 'x<=3', var: 'x' },
  columns: [
    { id: 'x', var: 'x', line: 6, code: 'x', at: 'start', guide: 'x++' },
    { id: 'ch', var: 'ch', line: 6, code: 'ch', at: 'start', guide: 'ch' },
    { id: 'n9', var: 'n', line: 9, code: 'n = n + x;', guide: 'n + x' },
    { id: 'n17', var: 'n', line: 17, code: 'n = n - 3;', guard: true, guide: 'n - 3' },
  ],
  example: 1, startRows: 3, maxRows: 6,
};
const conditions: Condition[] = [
  { line: 8, role: 'if', then: 9 },
  { line: 10, role: 'else-if', then: 11, else: 13 },
  { line: 14, role: 'loop' },
  { line: 16, role: 'loop' },
];
/** Step indices in the compiled run, found by what they are (never typed by hand). */
const at = (line: number, kind: string, nth = 0) => trace.steps.map((step, i) => (step.line === line && step.kind === kind ? i : -1)).filter(i => i >= 0)[nth];
const chStep = at(13, 'update'); const nStep = at(15, 'assign');

const lesson: TraceLesson = {
  format: 'trace', id: 'fixture-roles', module: 'posn-fixture', order: 1, time: 5,
  title: c('Fixture', 'ตัวอย่างทดสอบ'),
  paper: { id: 'fixture', year: 2569, questions: 1, points: 1, minutes: 10, name: c('Test fixture', 'ตัวอย่างทดสอบ') },
  number: 1, points: 1,
  prompt: c('Find the output of this program.', 'จงหาผลลัพธ์จากการทำงานของโปรแกรม'),
  citation: c('Test fixture', 'ตัวอย่างทดสอบ'), source: c('Test fixture compiled with MSVC.', 'ตัวอย่างทดสอบที่คอมไพล์ด้วย MSVC'),
  code: display, spacing: 'edges-free', answerInput: 'text', table,
  quiz: [
    { at: chStep, var: 'ch', prompt: c('Line 13 runs: ch++. What is ch now?', 'บรรทัด 13 ทำงาน: ch++ ตอนนี้ ch เป็นอะไร?'), why: c('ch++ moves ch to the next letter.', 'ch++ เลื่อน ch ไปตัวอักษรถัดไป'), notYet: c('Not yet.', 'ยังไม่ใช่') },
    { at: nStep, var: 'n', prompt: c('What is n now?', 'ตอนนี้ n เป็นเท่าไร?'), why: c('n = n + 1 adds one.', 'n = n + 1 บวกเพิ่มหนึ่ง'), notYet: c('Not yet.', 'ยังไม่ใช่') },
  ],
  hints: [c('Trace it round by round.', 'ลองไล่ทีละรอบ'), c('Watch which branch runs.', 'ดูว่าทำกิ่งไหน')],
  worked: c('The program prints {output}.', 'โปรแกรมพิมพ์ {output}'),
  habits: [c('Check every condition.', 'ตรวจทุกเงื่อนไข')],
  recap: { did: c('Traced it.', 'ไล่โค้ดแล้ว'), changed: c('n changed.', 'n เปลี่ยน'), bigIdea: c('Conditions pick lines.', 'เงื่อนไขเลือกบรรทัด'), tryAtHome: c('Try x<=4.', 'ลอง x<=4') },
  notePrompt: c('What did you notice?', 'สังเกตเห็นอะไร?'), predict: c('Will it be right first time?', 'จะถูกตั้งแต่ครั้งแรกไหม?'),
  narration: {}, conditions, lineNotes: {}, forbidden: [],
  starter: serializeWorksheet(emptyWorksheet(table)),
  trace: () => Promise.resolve(trace),
};
const rounds = deriveRounds(trace, table, code);
const say = (i: number, locale: Locale = 'en', use: TraceLesson = lesson) => narrate(use, trace, use === lesson ? rounds : deriveRounds(trace, use.table, code), i, locale, all);

describe('the fixture is real compiled evidence', () => {
  it('was compiled warning-free by MSVC and prints what the clean program prints', () => {
    expect(trace.compiler).toMatch(/Microsoft .*C\/C\+\+ Optimizing Compiler Version 19\./);
    expect(trace.stdout).toBe(lf(readFileSync(new URL('exams/fixture-roles.out', root), 'latin1')));
    expect(rounds.rows.length).toBe(3);
  });
});

describe('E1: each check is read by its role', () => {
  it('finds the role of every check from lesson.conditions (the table loop needs no entry)', () => {
    const roles = trace.steps.map(step => (step.kind === 'cond' ? `${step.line}:${roleOf(lesson, code, step).role}` : '')).filter(Boolean);
    expect([...new Set(roles)].sort()).toEqual(['10:if', '14:loop', '16:loop', '6:table', '8:if']);
  });
  it('the table loop still says "round N runs" / "the loop ends"', () => {
    expect(say(at(6, 'cond', 0))).toBe('Line 6: is x<=3? 1<=3 is true, so round 1 runs.');
    expect(say(at(6, 'cond', 3))).toBe('Line 6: is x<=3? 4<=3 is false, so the loop ends.');
  });
  it('an if says which line runs or is skipped; an else-if with an else names the else line', () => {
    expect(say(at(8, 'cond', 0))).toBe('Line 8: is x%2==0? 1%2==0 is false, so line 9 is skipped.');
    expect(say(at(8, 'cond', 1))).toBe('Line 8: is x%2==0? 2%2==0 is true, so line 9 runs.');
    expect(say(at(10, 'cond', 0))).toBe('Line 10: is x==3? 1==3 is false, so line 11 is skipped and line 13 runs.');
    expect(say(at(10, 'cond', 1))).toBe('Line 10: is x==3? 3==3 is true, so line 11 runs.');
    expect(say(at(8, 'cond', 0), 'th')).toBe('บรรทัด 8: x%2==0 หรือไม่? 1%2==0 เป็นเท็จ จึงข้ามบรรทัด 9');
    expect(say(at(8, 'cond', 1), 'th')).toBe('บรรทัด 8: x%2==0 หรือไม่? 2%2==0 เป็นจริง จึงทำบรรทัด 9');
    expect(say(at(10, 'cond', 0), 'th')).toBe('บรรทัด 10: x==3 หรือไม่? 1==3 เป็นเท็จ จึงข้ามบรรทัด 11 แล้วทำบรรทัด 13');
  });
  it('a range of lines reads as "lines 9–11"', () => {
    const ranged: TraceLesson = { ...lesson, conditions: [{ line: 8, role: 'if', then: [9, 11] }, ...conditions.slice(1)] };
    expect(say(at(8, 'cond', 1), 'en', ranged)).toBe('Line 8: is x%2==0? 2%2==0 is true, so lines 9–11 run.');
    expect(say(at(8, 'cond', 0), 'en', ranged)).toBe('Line 8: is x%2==0? 1%2==0 is false, so lines 9–11 are skipped.');
    expect(say(at(8, 'cond', 0), 'th', ranged)).toBe('บรรทัด 8: x%2==0 หรือไม่? 1%2==0 เป็นเท็จ จึงข้ามบรรทัด 9–11');
  });
  it('an inner loop counts its passes (not rounds: those are the table’s), counted again each time it is entered', () => {
    const inner = trace.steps.map((step, i) => (step.line === 14 && step.kind === 'cond' ? say(i) : '')).filter(Boolean);
    expect(inner).toEqual([
      'Line 14: is y<x? 0<1 is true, so this loop runs pass 1.', 'Line 14: is y<x? 1<1 is false, so this loop ends.',
      'Line 14: is y<x? 0<2 is true, so this loop runs pass 1.', 'Line 14: is y<x? 1<2 is true, so this loop runs pass 2.',
      'Line 14: is y<x? 2<2 is false, so this loop ends.',
      'Line 14: is y<x? 0<3 is true, so this loop runs pass 1.', 'Line 14: is y<x? 1<3 is true, so this loop runs pass 2.',
      'Line 14: is y<x? 2<3 is true, so this loop runs pass 3.', 'Line 14: is y<x? 3<3 is false, so this loop ends.',
    ]);
    expect(say(at(14, 'cond', 0), 'th')).toBe('บรรทัด 14: y<x หรือไม่? 0<1 เป็นจริง ลูปนี้จึงวนครั้งที่ 1');
    expect(say(at(14, 'cond', 1), 'th')).toBe('บรรทัด 14: y<x หรือไม่? 1<1 เป็นเท็จ ลูปนี้จึงจบ');
  });
  it('a while loop restarts its count after its false check', () => {
    const counts = trace.steps.map((step, i) => (step.line === 16 && step.kind === 'cond' ? `${step.cond}:${loopRounds(trace)[i]}` : '')).filter(Boolean);
    expect(counts).toEqual(['false:0', 'true:1', 'false:0', 'true:1', 'false:0']);
    expect(say(at(16, 'cond', 3))).toBe('Line 16: is n>3? 5>3 is true, so this loop runs pass 1.');
  });
  it('a for loop restarts its count at its init, even when it was left without a false check (break)', () => {
    const noExit: CompiledTrace = { ...trace, steps: trace.steps.filter(step => !(step.line === 14 && step.kind === 'cond' && !step.cond)) };
    const counts = noExit.steps.map((step, i) => (step.line === 14 && step.kind === 'cond' ? loopRounds(noExit)[i] : 0)).filter(Boolean);
    expect(counts).toEqual([1, 1, 2, 1, 2, 3]);
  });
  it('the table rounds may be the TRUE checks of an if: the if reads as an if, the for loop as another loop', () => {
    const byIf: TraceLesson = {
      ...lesson, table: { ...table, round: { line: 8, hl: 'x%2==0', var: 'x' } },
      conditions: [{ line: 6, role: 'loop' }, ...conditions],
    };
    expect(deriveRounds(trace, byIf.table, code).rows.length).toBe(1);
    expect(say(at(6, 'cond', 1), 'en', byIf)).toBe('Line 6: is x<=3? 2<=3 is true, so this loop runs pass 2.');
    expect(say(at(6, 'cond', 3), 'en', byIf)).toBe('Line 6: is x<=3? 4<=3 is false, so this loop ends.');
    expect(say(at(8, 'cond', 1), 'en', byIf)).toBe('Line 8: is x%2==0? 2%2==0 is true, so line 9 runs.');
    expect(conditionProblems(byIf, trace, code)).toEqual([]);
  });
  it('a check with no role is read neutrally, never as the loop', () => {
    const bare: TraceLesson = { ...lesson, conditions: undefined };
    expect(say(at(8, 'cond', 0), 'en', bare)).toBe('Line 8: is x%2==0? 1%2==0 is false.');
    expect(say(at(14, 'cond', 0), 'th', bare)).toBe('บรรทัด 14: y<x หรือไม่? 0<1 เป็นจริง');
    expect(say(at(6, 'cond', 0), 'en', bare)).toBe('Line 6: is x<=3? 1<=3 is true, so round 1 runs.');
  });
  it('an optional hl picks one of two checks on the same line', () => {
    const picked: TraceLesson = { ...lesson, conditions: [{ line: 8, hl: 'x%2==0', role: 'if', then: 9 }, { line: 8, hl: 'nothing', role: 'loop' }] };
    expect(roleOf(picked, code, trace.steps[at(8, 'cond')]).role).toBe('if');
  });
});

describe('E1: the check lamp shows the latest check, labelled by its role', () => {
  const lamp = (steps: number, locale: Locale = 'en') => checkLamp(lesson, trace, rounds, steps, locale, all);
  it('is empty before the first check', () => expect(lamp(at(6, 'cond'))).toBeNull());
  it('table loop, if, else-if with else, inner loop', () => {
    expect(lamp(at(6, 'cond') + 1)).toEqual({ step: at(6, 'cond'), state: true, label: 'Loop check', text: '1<=3 is true: round 1 runs' });
    expect(lamp(at(8, 'cond') + 1)).toMatchObject({ state: false, label: 'Check, line 8', text: '1%2==0 is false: line 9 is skipped' });
    expect(lamp(at(10, 'cond') + 1)).toMatchObject({ state: false, label: 'Check, line 10', text: '1==3 is false: line 11 is skipped, line 13 runs' });
    expect(lamp(at(8, 'cond', 1) + 1)).toMatchObject({ state: true, text: '2%2==0 is true: line 9 runs' });
    expect(lamp(at(14, 'cond', 3) + 1)).toMatchObject({ state: true, label: 'Loop check, line 14', text: '1<2 is true: pass 2 of this loop runs' });
    expect(lamp(at(14, 'cond', 1) + 1)).toMatchObject({ state: false, text: '1<1 is false: this loop ends' });
    // Between checks it keeps the latest one.
    expect(lamp(chStep + 1)?.step).toBe(at(10, 'cond'));
  });
  it('in Thai', () => {
    expect(lamp(at(10, 'cond') + 1, 'th')).toMatchObject({ label: 'ตรวจเงื่อนไข บรรทัด 10', text: '1==3 เป็นเท็จ: ข้ามบรรทัด 11 แล้วทำบรรทัด 13' });
    expect(lamp(at(14, 'cond', 3) + 1, 'th')).toMatchObject({ label: 'ตรวจเงื่อนไขลูป บรรทัด 14', text: '1<2 เป็นจริง: ลูปนี้วนครั้งที่ 2' });
  });
  it('renders in the replay with its role label', () => {
    const html = renderReplay(at(10, 'cond') + 1);
    expect(html).toContain('data-state="false"');
    expect(html).toContain('<strong>Check, line 10:</strong>');
  });
});

const q1 = await posn2560q1.trace();
describe('E1: posn-2560-q1 reads exactly as before', () => {
  const q1code = codeLines(posn2560q1.code); const q1rounds = deriveRounds(q1, posn2560q1.table, q1code); const q1all = states(q1);
  it('every check sentence and every lamp equals the old loop-only formula', () => {
    q1.steps.forEach((step, i) => {
      if (step.kind !== 'cond') return;
      for (const locale of ['en', 'th'] as const) {
        const hl = hlText(q1code, step); const t = narrationCopy[locale];
        const old = fill(step.cond ? t.condTrue : t.condFalse, { line: step.line, hl, filled: substitute(hl, before(q1all, i)), round: roundOf(q1rounds, i) + 1 });
        expect(narrate(posn2560q1, q1, q1rounds, i, locale, q1all)).toBe(old);
      }
    });
    for (let steps = 0; steps <= q1.steps.length; steps++) for (const locale of ['en', 'th'] as const) {
      let last = -1; for (let i = steps - 1; i >= 0; i--) if (q1.steps[i].kind === 'cond' && q1.steps[i].line === posn2560q1.table.round.line) { last = i; break; }
      const lamp = checkLamp(posn2560q1, q1, q1rounds, steps, locale, q1all);
      if (last < 0) { expect(lamp).toBeNull(); continue; }
      const t = traceCopy[locale]; const step = q1.steps[last];
      expect(lamp).toEqual({ step: last, state: !!step.cond, label: t.loopCheck, text: fill(step.cond ? t.lampTrue : t.lampFalse, { filled: substitute(hlText(q1code, step), before(q1all, last)), round: roundOf(q1rounds, last) + 1 }) });
    }
  });
  it('needs no condition entries', () => expect(conditionProblems(posn2560q1, q1, q1code)).toEqual([]));
});

describe('E1: condition entries are checked against the compiled run', () => {
  it('the fixture entries agree with what MSVC ran', () => expect(conditionProblems(lesson, trace, code)).toEqual([]));
  it('reports a check with no role, an entry with no check, wrong then/else lines and lines outside the code', () => {
    const problems = conditionProblems({ ...lesson, conditions: [
      { line: 8, role: 'if', then: 11 }, { line: 10, role: 'else-if', then: 11, else: 9 }, { line: 7, role: 'loop' }, { line: 14, role: 'if', then: [15, 99] },
    ] }, trace, code);
    expect(problems.some(text => /line 8 "x%2==0": true, but line 9 runs next/.test(text))).toBe(true);
    expect(problems.some(text => /line 10 "x==3": false, but line 13 runs next, not the else-lines/.test(text))).toBe(true);
    expect(problems).toContain('line 7: no check in the trace matches this entry');
    expect(problems).toContain('line 14: lines 15-99 are not in the code');
    expect(problems.some(text => /line 16 "n>3": this check has no role/.test(text))).toBe(true);
  });
});

// ---- E4: letters ---------------------------------------------------------------------------------------
function renderReplay(start: number, locale: Locale = 'en', table = rounds) {
  const ctx: Ctx = { id: lesson.id, locale, t: copyFor(locale), lesson, trace, rounds: table, memory: all, code };
  return renderToStaticMarkup(createElement(ReplayDialog, {
    ctx, gate: { limit: trace.steps.length, reason: 'hint2' }, start, open: true, trap: '', mine: [], flag: null,
    onTrap: () => undefined, onWatched: () => undefined, onClose: () => undefined,
  }));
}
const render = (extra: Record<string, unknown> = {}, use: TraceLesson = lesson) =>
  renderToStaticMarkup(createElement(TracePlayground, { lesson: use, locale: 'en', trace: use === lesson ? trace : undefined, ...extra } as Parameters<typeof TracePlayground>[0]));
const tag = (html: string, id: string) => html.match(new RegExp(`<[a-z]+[^>]*id="${id}"[^>]*>`))?.[0] ?? '';

describe('E4: a char column or quiz takes a letter', () => {
  it('knows char variables from the compiled trace, and a column may choose its keyboard', () => {
    expect([isCharVar(trace, 'ch'), isCharVar(trace, 'n'), isCharVar(trace, 'x')]).toEqual([true, false, false]);
    expect(table.columns.map(column => columnInput(trace, column))).toEqual(['numeric', 'text', 'numeric', 'numeric']);
    expect(columnInput(trace, { ...table.columns[1], input: 'numeric' })).toBe('numeric');
    expect(columnInput(trace, { ...table.columns[2], input: 'text' })).toBe('text');
  });
  it('working-space cells: text keyboard for ch, numeric for the rest; the ch header says "letter"', () => {
    const html = render();
    expect(tag(html, 'fixture-roles-r1-c1')).toMatch(/inputmode="text"/i);
    for (const col of [0, 2, 3]) expect(tag(html, `fixture-roles-r1-c${col}`)).toMatch(/inputmode="numeric"/i);
    expect(tag(html, 'fixture-roles-r1-c1')).toMatch(/autocapitalize="characters"/i);
    const head = html.match(/<th[^>]*id="fixture-roles-col-1"[^>]*>[\s\S]*?<\/th>/)?.[0] ?? '';
    expect(head).toContain(', at the start of the round, letter</span>');
    expect(head).toContain('<small class="trace-col-kind">letter</small>');
    expect(html.match(/trace-col-kind/g)?.length).toBe(1);
    expect(render({ locale: 'th' })).toContain('<small class="trace-col-kind">ตัวอักษร</small>');
  });
  it('posn-2560-q1 keeps numeric cells and no letter tag', () => {
    const html = render({ trace: q1, initialPrediction: 'yes' }, posn2560q1);
    const cells = html.match(/<input[^>]*id="posn-2560-q1-r\d+-c\d+"[^>]*>/g) ?? [];
    expect(cells.length).toBe(4); // One current row, including the optional intermediate working cell.
    for (const cell of cells) expect(cell).toMatch(/inputmode="numeric"/i);
    expect(html).not.toContain('trace-col-kind');
  });
  it('a quiz on a char: text keyboard, 44px-styled labelled input, with a help line; a quiz on an int stays numeric', () => {
    const letter = renderReplay(chStep);
    const input = tag(letter, 'fixture-roles-quiz');
    expect(input).toMatch(/inputmode="text"/i);
    // Every letter a learner writes is a capital: the phone starts in capitals (Relief's 01:40 P3).
    expect(input).toMatch(/autocapitalize="characters"/i);
    expect(input).toContain('aria-describedby="fixture-roles-quiz-help fixture-roles-quiz-note"');
    expect(letter).toContain('<label for="fixture-roles-quiz">');
    expect(letter).toMatch(/id="fixture-roles-quiz-help" class="trace-help">Type the letter, with or without quotes/);
    expect(renderReplay(chStep, 'th')).toContain('พิมพ์ตัวอักษรนั้นได้เลย');
    const number = renderReplay(nStep);
    expect(tag(number, 'fixture-roles-quiz')).toMatch(/inputmode="numeric"/i);
    expect(tag(number, 'fixture-roles-quiz')).not.toMatch(/autocapitalize/i);
    expect(tag(number, 'fixture-roles-quiz')).toContain('aria-describedby="fixture-roles-quiz-note"');
    expect(number).not.toContain('fixture-roles-quiz-help');
    // A number below 0 in the rows a learner writes gives the quiz the text keyboard too (belowZero), whatever its own
    // answer's sign: a phone's number pad has no minus key (Relief's 01:40 P3, 2566e Q6's -1).
    const negative = { ...rounds, rows: rounds.rows.map((round, r) => (r === lesson.table.example ? { ...round, cells: { ...round.cells, [lesson.table.columns[0].id]: { ...round.cells[lesson.table.columns[0].id], value: '-1' } } } : round)) };
    expect(tag(renderReplay(nStep, 'en', negative), 'fixture-roles-quiz')).toMatch(/inputmode="text"/i);
  });
  it('reads A or \'A\' as the letter, and nothing else', () => {
    const right = String.fromCharCode((all[chStep].ch as { v: number }).v);
    // ‘A’: a phone's smart punctuation curls the quotes (Relief's 23:52 P3).
    for (const typed of [right, `'${right}'`, ` ${right} `, ` '${right}' `, `‘${right}’`]) expect(norm(typed)).toBe(right);
    for (const typed of [right.toLowerCase(), `"${right}"`, String(right.charCodeAt(0))]) expect(norm(typed)).not.toBe(right);
  });
  it('a working-space letter written with quotes matches the computer', () => {
    const rows = rounds.rows.map(round => table.columns.map(column => round.cells[column.id]?.value ?? ''));
    const quoted = rows.map(row => row.map((cell, col) => (col === 1 ? `'${cell}'` : cell)));
    const answer = lines(trace.stdout).join('\n');
    expect(paperLimit(trace, rounds, table, quoted, answer)).toEqual({ limit: trace.steps.length, pause: null });
    const wrong = quoted.map((row, r) => (r === 1 ? row.map((cell, col) => (col === 1 ? cell.toLowerCase() : cell)) : row));
    expect(paperLimit(trace, rounds, table, wrong, answer).pause).toMatchObject({ kind: 'wrong', round: 1, col: 1 });
  });
});

describe('E2-lite: template facts tolerate missing cells and tables without a guard', () => {
  it('skips rounds where the column’s line did not run', () => {
    const facts = traceFacts(trace, rounds, table);
    const cells = (id: string) => rounds.rows.flatMap(round => (round.cells[id] ? [round.cells[id].value] : []));
    expect(rounds.rows.map(round => !!round.cells.n9)).toEqual([false, true, false]);
    expect(facts.series).toBe(cells('n9').join(' + '));
    expect(facts.sums).toBe(cells('n17').join(', '));
    expect(facts.rounds).toBe(3);
  });
  it('no guard, or a guard in the first column, gives empty values instead of throwing', () => {
    const noGuard = { ...table, columns: table.columns.map(column => ({ ...column, guard: false })) };
    expect(traceFacts(trace, rounds, noGuard)).toMatchObject({ series: '', sums: '' });
    const first = { ...table, columns: table.columns.map((column, i) => ({ ...column, guard: i === 0 })) };
    expect(traceFacts(trace, rounds, first).series).toBe('');
    expect(traceFacts(trace, rounds, first).sums).toBe(rounds.rows.map(round => round.cells.x.value).join(', '));
  });
  it('a blank where the line did not run counts as matching the computer (Explain)', () => {
    const rows = rounds.rows.slice(table.example).map(round => table.columns.map(column => round.cells[column.id]?.value ?? ''));
    expect(paperRows(rounds, table, rows)[0]).toEqual(['1', 'A', '', '']);
    const answer = lines(trace.stdout).join('\n');
    const sheet: Worksheet = { v: 1, answer, rows, last: { answer, rows }, trap: 'ok', watched: true };
    const html = render({ initialCompleted: true, initialAttempts: 1, initialCode: serializeWorksheet(sheet) });
    expect(html).toContain(fill(traceCopy.en.paperVsComputer, { same: 3, rows: 3 }));
  });
});
