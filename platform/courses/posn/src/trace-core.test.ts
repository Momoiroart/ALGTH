import { describe, expect, it } from 'vitest';
import { narrate } from './narrate.ts';
import { posn2560q1 as lesson } from './lessons/theory2560.ts';
import {
  CALC_LINE, CALC_LINES, MAX_DRAFT, codeLines, deriveRounds, emptyWorksheet, hintLimit, lines, outputChecks, paperLimit, paperRows, parseWorksheet,
  replayLimit, seekTarget, serializeWorksheet, serverResult, show, states,
} from './trace-core.ts';
import type { Worksheet } from './types.ts';

// The same lazy chunk the player loads.
const trace = await lesson.trace();
const table = lesson.table; const code = codeLines(lesson.code);
const rounds = deriveRounds(trace, table, code); const all = states(trace);
const grid = rounds.rows.map(round => table.columns.map(column => round.cells[column.id].value));
const learner = (rows: string[][]) => rows.slice(table.example); // what the sheet stores
const limit = (rows: string[][], answer: string) => paperLimit(trace, rounds, table, rows, answer);

describe('rounds from the compiled trace (theory2560 Q1)', () => {
  it('has 11 rounds; x, y after line 8, sum, y after line 10 match the closed forms', () => {
    expect(rounds.rows.length).toBe(11);
    grid.forEach(([x, y8, sum, y10], i) => expect([x, y8, sum, y10]).toEqual([String(i), String(2 * i), String(i * (i + 1)), String(2 * i + 1)]));
    expect(rounds.exit).toEqual({ at: 57, value: '11' });
    expect(trace.steps.length).toBe(60);
  });
  it('starts with x and y unset and sum = 0 (int x,y,sum = 0 sets sum only)', () => {
    expect([show(all[0].x), show(all[0].y), show(all[0].sum)]).toEqual(['?', '?', '0']);
  });
});

describe('answer checks: marked like the paper', () => {
  const checks = outputChecks(lesson.id, trace.stdout);
  const mark = (answer: string) => checks.map(check => check.test(answer));
  it('derives ids from the output: one per printed line plus "no missing or extra lines"', () => {
    expect(checks.map(check => check.id)).toEqual(['posn-2560-q1:0', 'posn-2560-q1:1']);
  });
  it('forgives spaces at line edges and blank lines around the answer, nothing else', () => {
    expect(mark('110')).toEqual([true, true]);
    expect(mark('  110  \r\n\r\n')).toEqual([true, true]);
    expect(mark('\n110')).toEqual([true, true]);
    expect(mark('110\n110')).toEqual([true, false]);
    expect(mark('1 10')).toEqual([false, true]);
    expect(mark('')).toEqual([false, false]);
    expect(mark('sum = 110')).toEqual([false, true]);
  });
  it('keeps inner spaces for later items ("T  R") and counts leading spaces in exact mode', () => {
    expect(lines('T  R \n')).toEqual(['T  R']);
    expect(lines('T R')).not.toEqual(['T  R']);
    expect(lines('  *\n **', 'exact')).toEqual(['  *', ' **']);
  });
  it('sends the server only {checks:[{id,passed}], runtimeError:null}', () => {
    expect(serverResult([{ id: 'posn-2560-q1:0', passed: true }, { id: 'posn-2560-q1:1', passed: false }]))
      .toEqual({ checks: [{ id: 'posn-2560-q1:0', passed: true }, { id: 'posn-2560-q1:1', passed: false }], runtimeError: null });
  });
});

describe('the replay of a handed-in paper stops at the first difference', () => {
  const full = grid.map(row => [...row]);
  it('plays to the end for a fully right paper and answer', () => expect(limit(full, '110')).toEqual({ limit: 60, pause: null }));
  it('swapped order (+1 counted): stops before round 1’s sum', () =>
    expect(limit(grid.map(([x]) => { const n = +x; return [x, String(2 * n), String((n + 1) ** 2), String(2 * n + 1)]; }), '121'))
      .toEqual({ limit: 4, pause: { kind: 'wrong', round: 0, col: 2, mine: '1' } }));
  it('arithmetic slip in round 5 (x = 4): stops just before line 9 of that round', () =>
    expect(limit(full.map((row, r) => (r === 4 ? [row[0], row[1], '22', row[3]] : row)), '112'))
      .toEqual({ limit: 24, pause: { kind: 'wrong', round: 4, col: 2, mine: '22' } }));
  it('stopped one round early: stops before the loop check that starts the missing round', () =>
    expect(limit(full.slice(0, 10), '90')).toEqual({ limit: 52, pause: { kind: 'missing', round: 10 } }));
  it('one round too many: stops before the exit check', () =>
    expect(limit([...full, ['11', '22', '132', '23']], '132')).toEqual({ limit: 57, pause: { kind: 'extra', round: 11, line: 6 } }));
  it('table right, answer wrong: stops before printf', () => expect(limit(full, '100')).toEqual({ limit: 58, pause: { kind: 'output', line: 13 } }));
  it('only the example on paper: shows nothing beyond the example round', () =>
    expect(limit(paperRows(rounds, table, [['', '', '', '']]), '100')).toEqual({ limit: 7, pause: { kind: 'blank' } }));
  it('a blank sum (guard) stops the replay even when x and y are written', () =>
    expect(limit(paperRows(rounds, table, [['1', '2', '', '3']]), '')).toEqual({ limit: 9, pause: { kind: 'empty', round: 1, col: 2 } }));
});

describe('replay gates keep the no-hint bonus honest', () => {
  const gate = (s: Partial<Parameters<typeof replayLimit>[3]>) => replayLimit(trace, rounds, table, { passed: false, revealed: false, hints: 0, last: null, ...s });
  it('before any hint only the example round is free', () => expect(gate({})).toEqual({ limit: 7, reason: 'example' }));
  it('hint 1 opens through round 2 (x = 1); hint 2 through round 3 (x = 2)', () => {
    expect(gate({ hints: 1 })).toEqual({ limit: 12, reason: 'hint1' });
    expect(gate({ hints: 2 })).toEqual({ limit: 17, reason: 'hint2' });
  });
  it('hint 2 follows the last hand-in’s slip but never reaches the last round', () => {
    const slip = paperRows(rounds, table, learner(grid.map((row, r) => (r === 4 ? [row[0], row[1], '22', row[3]] : row))));
    expect(gate({ hints: 2, last: { answer: '112', rows: learner(slip) } })).toEqual({ limit: 27, reason: 'hint2' });
    // Hint 2 reaches 52 too, where the paper's own stop is (the missing round 11): on a tie the paper's reason wins,
    // so the replay's note says what the card says (Relief's 08:28 P3).
    expect(hintLimit(trace, rounds, table, { hints: 2, last: { answer: '90', rows: learner(grid.slice(0, 10)) } })).toBe(52);
    expect(gate({ hints: 2, last: { answer: '90', rows: learner(grid.slice(0, 10)) } })).toEqual({ limit: 52, reason: 'paper' });
  });
  it('each hint on its own (its "watch" button) ignores the paper but follows the slip for hint 2', () => {
    const slip = learner(grid.map((row, r) => (r === 4 ? [row[0], row[1], '22', row[3]] : row)));
    const short = { answer: '90', rows: learner(grid.slice(0, 10)) };
    expect([0, 1, 2].map(hints => hintLimit(trace, rounds, table, { hints, last: null }))).toEqual([7, 12, 17]);
    expect(hintLimit(trace, rounds, table, { hints: 1, last: short })).toBe(12);
    expect(hintLimit(trace, rounds, table, { hints: 2, last: { answer: '112', rows: slip } })).toBe(27);
  });
  it('a handed-in paper opens nothing beyond the example until hint 1 is used (the first difference costs hint 1)', () => {
    const slip = learner(grid.map((row, r) => (r === 4 ? [row[0], row[1], '22', row[3]] : row)));
    expect(gate({ last: { answer: '112', rows: slip } })).toEqual({ limit: 7, reason: 'example' });
    expect(gate({ hints: 1, last: { answer: '112', rows: slip } })).toEqual({ limit: 24, reason: 'paper' });
    expect(gate({ last: { answer: '90', rows: learner(grid.slice(0, 10)) } })).toEqual({ limit: 7, reason: 'example' });
    expect(gate({ hints: 1, last: { answer: '90', rows: learner(grid.slice(0, 10)) } })).toEqual({ limit: 52, reason: 'paper' });
  });
  it('a pass or Show one answer opens everything', () => {
    expect(gate({ passed: true })).toEqual({ limit: 60, reason: 'all' });
    expect(gate({ revealed: true })).toEqual({ limit: 60, reason: 'all' });
  });
  // 3,000 random cases: CPU-bound, so it gets room when the whole suite runs in parallel (5 s timed out once under load).
  it('never shows the answer before a pass or reveal (random papers, answers and hint levels)', { timeout: 30_000 }, () => {
    let seed = 7; const rand = (n: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
    const answerLine = lines(trace.stdout)[0]; const lastSum = grid.at(-1)![2];
    // Narration depends only on the step, so say every step once (keeps the 3,000 cases fast).
    const mentions = new RegExp(`\\b${answerLine}\\b`);
    const said = { en: trace.steps.map((_, i) => narrate(lesson, trace, rounds, i, 'en', all)), th: trace.steps.map((_, i) => narrate(lesson, trace, rounds, i, 'th', all)) };
    for (let run = 0; run < 3000; run++) {
      const count = rand(14);
      const rows = Array.from({ length: count }, (_, r) => table.columns.map((_, c) => {
        const pick = rand(4); const truth = grid[r + table.example]?.[c] ?? String(rand(140));
        return pick === 0 ? '' : pick === 1 ? String(rand(140)) : truth;
      }));
      const answer = [answerLine, '', '90', '121', String(rand(200))][rand(5)];
      if (lines(answer)[0] === answerLine) continue; // a right answer is a pass: everything opens
      const { limit: stop } = gate({ hints: rand(3), last: { answer, rows } });
      const paper = paperRows(rounds, table, rows);
      const wroteLastSum = paper[rounds.rows.length - 1]?.[2]?.trim() === lastSum;
      const seen = trace.steps.slice(0, stop);
      expect(seen.some(step => step.kind === 'out')).toBe(false);
      if (!wroteLastSum) {
        expect(all.slice(0, stop).some(memory => show(memory.sum) === lastSum)).toBe(false);
        for (const locale of ['en', 'th'] as const) expect(said[locale].slice(0, stop).filter(sentence => mentions.test(sentence))).toEqual([]);
      }
    }
  });
});

describe('narration comes from compiled values', () => {
  const say = (i: number, locale: 'en' | 'th' = 'en') => narrate(lesson, trace, rounds, i, locale, all);
  it('reads each kind of step', () => {
    expect(say(0)).toBe(lesson.narration.decl!.en);
    expect(say(1)).toBe('Line 6: x=0 puts 0 in x.');
    expect(say(2)).toBe('Line 6: is x<=10? 0<=10 is true, so round 1 runs.');
    expect(say(8)).toBe('Line 8: y = 1*2 = 2. Whatever was in y before is replaced.');
    expect(say(14)).toBe('Line 9: sum = 2 + 4 = 6.');
    expect(say(10)).toBe('Line 10: y = 2+1 = 3. sum has already used y, so this +1 does not reach sum.');
    expect(say(11)).toBe('Line 6: x++ changes x from 1 to 2.');
    expect(say(57)).toBe('Line 6: is x<=10? 11<=10 is false, so the loop ends.');
    expect(say(58)).toBe('Line 13: printf prints 110↵ on the screen.');
    expect(say(59)).toBe('Line 14: getch() waits for a key. It prints nothing.');
    expect(say(14, 'th')).toBe('บรรทัด 9: sum = 2 + 4 = 6');
  });
});

describe('the saved sheet (draft_code) survives anything', () => {
  const empty = emptyWorksheet(table);
  it('turns old Luau drafts, bad JSON, wrong shapes and oversize text into the starter', () => {
    for (const bad of ['local basket = 0\nprint(basket)', '{', 'null', '[]', '{"v":2}', '{"v":1,"rows":"x"}', 'x'.repeat(MAX_DRAFT + 1)])
      expect(parseWorksheet(bad, table)).toEqual(empty);
    expect(parseWorksheet(undefined, table)).toEqual(empty);
    expect(lesson.starter).toBe(serializeWorksheet(empty));
    expect(empty.rows.length).toBe(table.startRows - table.example);
  });
  it('round-trips and clamps cells, rows and the answer', () => {
    const sheet: Worksheet = { v: 1, answer: '110', rows: [['1', '2', '2', '3']], last: { answer: '90', rows: [['1', '2', '2', '3']] }, trap: 'ok', watched: true };
    expect(parseWorksheet(serializeWorksheet(sheet), table)).toEqual(sheet);
    const big = parseWorksheet(JSON.stringify({ v: 1, answer: 'a'.repeat(5000), rows: Array.from({ length: 40 }, () => ['1234567890123456', 5, null, '9']) }), table);
    expect(big.answer.length).toBe(2000);
    expect(big.rows.length).toBe(table.maxRows - table.example);
    expect(big.rows[0]).toEqual(['123456789012', '', '', '9']);
  });
  it('stays under the client (20000 chars) and server (65536 bytes) limits even when full of Thai', () => {
    const cells = Array.from({ length: table.maxRows - table.example }, () => table.columns.map(() => 'ก'.repeat(12)));
    // With a full scratch paper too (the Owner, 3 Oct): CALC_LINES lines of CALC_LINE Thai characters.
    const calc = Array.from({ length: CALC_LINES }, () => 'ก'.repeat(CALC_LINE));
    const worst = serializeWorksheet({ v: 1, answer: 'ก'.repeat(2000), rows: cells, last: { answer: 'ก'.repeat(2000), rows: cells }, trap: 'shown', watched: true, calc });
    expect(parseWorksheet(worst, table).calc).toEqual(calc);
    expect([CALC_LINES, CALC_LINE]).toEqual([12, 60]);
    expect(worst.length).toBeLessThanOrEqual(MAX_DRAFT);
    expect(Buffer.byteLength(worst, 'utf8')).toBeLessThanOrEqual(65536);
  });
});

describe('replay jumps never skip an unanswered quiz stop (GPT 22:40 review)', () => {
  const quiz = lesson.quiz.map(item => item.at);
  const stop = quiz[0];
  const limit = hintLimit(trace, deriveRounds(trace, table, code), table, { hints: 1, last: null });
  it('End / Go to the pause / the slider land on the quiz step while it is unanswered', () => {
    expect(stop).toBeLessThan(limit);
    expect(seekTarget(0, limit, limit, quiz, true)).toBe(stop);
    expect(seekTarget(stop - 1, trace.steps.length, limit, quiz, true)).toBe(stop);
    expect(seekTarget(stop, limit, limit, quiz, true)).toBe(stop);
  });
  it('once answered (or after a pass or reveal) the jump is free, but never past the limit', () => {
    expect(seekTarget(0, limit, limit, quiz, false)).toBe(limit);
    expect(seekTarget(0, limit + 50, limit, quiz, false)).toBe(limit);
  });
  it('backward jumps and jumps that stop before the quiz are unchanged', () => {
    expect(seekTarget(stop, 0, limit, quiz, true)).toBe(0);
    expect(seekTarget(0, stop, limit, quiz, true)).toBe(stop);
    expect(seekTarget(0, stop - 1, limit, quiz, true)).toBe(stop - 1);
    expect(seekTarget(3, -5, limit, quiz, true)).toBe(0);
  });
  it('a quiz step outside the current limit does not stop anything', () => {
    expect(seekTarget(0, stop, stop, quiz, true)).toBe(stop);
  });
});
