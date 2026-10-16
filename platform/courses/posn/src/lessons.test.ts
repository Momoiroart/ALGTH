// POSN batches 1, 2, 3a and 3b (29 Sep 2026): per-lesson checks for every lesson after posn-2560-q1 (which has its own tests in
// TracePlayground.test.ts / trace-core.test.ts). Truth is the committed MSVC trace; the closed forms below only
// re-check what deriveRounds reads from it. Server-rendered markup of the real player (no browser).
// Code is read by PRINTED line number (lessonLines: the 2567m paper numbers its code from 8).
import { readFileSync } from 'node:fs';
import { createElement, createRef, Fragment, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BOX, boxed, boxProblems, boxStop, numberAnswer, printedNumbers } from './box.ts';
import { AnswerBox } from './components/AnswerBox.tsx';
import { ConfirmDialog } from './components/ConfirmDialog.tsx';
import { conditionParts, englishPieces, lessonWords, ProseContext } from './components/Prose.tsx';
import { ReplayDialog } from './components/ReplayDialog.tsx';
import { diffText } from './components/ResultCard.tsx';
import { copyFor, type Ctx } from './components/shared.ts';
import { rowCopy, traceCopy } from './copy.ts';
import { matrixLines, multiply, numberGrid, printedGrid, productGrids, productOf } from './grid.ts';
import { traceLessons } from './lessons.ts';
import { checkLamp, narrate } from './narrate.ts';
import { answerChecks, answerFacts, expectedSets, namedSets, setText } from './sets.ts';
import { TracePlayground, type TracePlaygroundProps } from './TracePlayground.tsx';
import {
  codeLines, columnInputs, deriveRounds, fill, hintLimit, isCharVar, lessonLines, lines, opens, outputChecks, paperLimit, printedVars, replayLimit,
  serializeWorksheet, show, states, substitute, traceFacts, visibleRounds,
} from './trace-core.ts';
import type { CompiledTrace, Copy, GridAnswer, ProductAnswer, SetsAnswer, TraceLesson, Worksheet } from './types.ts';

const letter = (code: number) => String.fromCharCode(code);
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** Each lesson's table, round by round, as a closed form (checked against what deriveRounds reads from the trace). */
const expected: Record<string, { rows: string[][]; exit: string }> = {
  // for(ch1 = 'A';ch1 <= 'Z'; ch1++) y = y+x; with x = 2: 26 rounds, exit at '['.
  'posn-2560-q2': { rows: range(26).map(r => [letter(65 + r), '2', String(2 * (r + 1))]), exit: '[' },
  // y = 0..20; i = 3 - y%4; n = str[i]-'A' with str = A K F C; sum += n.
  // fastxpson Python Q33: x goes 1 -> 4 -> 0, then 0 -> 3 (continue), then 3 -> 6 (continue); line 6 only in round 1.
  'posn-py2568-q33': { rows: [['1', '4', '0'], ['0', '3', ''], ['3', '6', '']], exit: '6' },
  'posn-2564-q2': {
    rows: range(21).map(y => { const i = 3 - (y % 4); const n = 'AKFC'.charCodeAt(i) - 65; return [y, i, n, range(y + 1).reduce((sum, k) => sum + 'AKFC'.charCodeAt(3 - (k % 4)) - 65, 0)].map(String); }),
    exit: '21',
  },
  // Rows are the TRUE checks of the if: the multiples of 15 below 100; the last check is the false one at x = 99.
  'posn-2566m-q7': { rows: range(7).map(r => [15 * r, (15 * r * (r + 1)) / 2].map(String)), exit: '99' },
  // Each row starts where line 11 put ch1 ('B'+6+y of the round before); x is 6 after the inner loop.
  'posn-2563-q2': { rows: range(6).map(y => [String(y), y === 0 ? 'A' : letter(66 + 6 + y - 1), '6', letter(66 + 6 + y)]), exit: '6' },
  // m = A + B - 1; A = A+2; B = A + m, from A = 3, B = 5 (the if/else chain never reaches A or B).
  'posn-2566m-q6': {
    rows: (() => { let A = 3; let B = 5; return range(5).map(x => { const m = A + B - 1; A += 2; B = A + m; return [x, m, A, B].map(String); }); })(),
    exit: '5',
  },
  'posn-2563-q3': { rows: range(6).map(y => [String(y), y === 0 ? 'A' : letter(66 + 6 + y - 1), '6', letter(66 + 6 + y)]), exit: '6' },
  // Batch 2. E3 event rows: a row per pass where the if is TRUE; the exit is the enclosing for's FALSE check.
  // Multiples of 7 up to 60, each added once; the for ends at x = 61.
  'posn-2560-q3': { rows: range(9).map(r => [7 * r, (7 * r * (r + 1)) / 2].map(String)), exit: '61' },
  // Rows where x%5 or x%12 is 0 (x = 60 is one row with both); E2: '' where that row's line did not run.
  'posn-2560-q9': {
    rows: range(99).map(i => i + 1).filter(x => x % 5 === 0 || x % 12 === 0)
      .map(x => [String(x), x % 5 === 0 ? letter(65 + x / 5) : '', x % 12 === 0 ? letter(90 - x / 12) : '']),
    exit: '100',
  },
  // Each multiple of 7 added twice (lines 10 and 11): 7r, then 7r^2, then 7r(r+1).
  'posn-2562-q2': { rows: range(9).map(r => [7 * r, 7 * r * r, 7 * r * (r + 1)].map(String)), exit: '61' },
  // x = -1 … 100 (102 rounds); sum = -1 + 0 + 1 + … + x.
  'posn-2567m-q1': { rows: range(102).map(r => [String(r - 1), String(((r - 1) * r) / 2 - 1)]), exit: '101' },
  // m carries over from round to round; line 16 makes it x when x+y is a multiple of 7; sum adds m + x in all 9 passes.
  'posn-2567m-q7': {
    rows: (() => { let m = 5; let sum = 0; return range(10).map(x => { const start = m; for (let y = 2; y <= 10; y++) { if ((x + y) % 7 === 0) m = x; sum += m + x; } return [x, start, m, sum].map(String); }); })(),
    exit: '10',
  },
  // E3 + E8: a row per pass where x%3 or x%5 is 0; the body x++ adds 1 before sum adds x, then the loop's x++ skips one.
  'posn-2564-q6': {
    rows: (() => { const out: string[][] = []; let sum = 0; for (let x = 1; x <= 100; x++) if (x % 3 === 0 || x % 5 === 0) { const checked = x; x++; sum += x; out.push([checked, x, sum].map(String)); } return out; })(),
    exit: '101',
  },
  // P3.1 (2 Oct 2026): Q6's loop with ch. A row per pass where x%3 or x%5 is 0: the x checked, x after the body x++,
  // ch after line 8, ch after line 9 (kept below 24); the loop's x++ then skips one, as in Q6.
  'posn-2564-q7': {
    rows: (() => { const out: string[][] = []; let ch = 0; for (let x = 1; x <= 100; x++) if (x % 3 === 0 || x % 5 === 0) { const checked = x; x++; ch += x; const added = ch; ch %= 24; out.push([checked, x, added, ch].map(String)); } return out; })(),
    exit: '101',
  },
  // P3.1 stage 2b (E15 + E3 + E16): a row where the if is true, loop by loop; the 'out' column of the row's own loop holds
  // the letter 'B'+x it prints, the other loop's stays blank. The exit is the second loop's FALSE check (x = 25).
  'posn-2566m-q4': {
    rows: [...range(25).filter(x => x >= 4 && x % 3 === 0).map(x => [String(x), letter(66 + x), '']),
      ...range(25).filter(x => x >= 3 && x % 5 === 0).map(x => [String(x), '', letter(66 + x)])],
    exit: '25',
  },
  // P3.1 stage 2b (E15 + E16): a row per pass of each loop; each prints its letter BEFORE the pass changes it.
  'posn-2567m-q6': {
    rows: (() => {
      const out: string[][] = []; let ch1 = 65; let ch2 = 90;
      for (let x = 4; x < 20; x++) { out.push([String(x), letter(ch1), '']); ch1 += 1; if (x % 2 === 0) ch1 += 2; if (x % 3 === 0) ch1 -= 3; }
      for (let x = 4; x < 20; x++) { out.push([String(x), '', letter(ch2)]); ch2 -= 1; if (x % 2 === 0) ch2 -= 2; if (x % 3 === 0) ch2 += 3; }
      return out;
    })(),
    exit: '20',
  },
  // P3.1 stage 2 (E15 sequential loops): the four loops in turn, a row per pass; x, y and k only in their own loops'
  // rows, sum at the end of each pass. Line 15 sets sum to 0 before the last loop (what line 12 added is printed, not
  // tabled); the exit is the last loop's FALSE check (k = 11).
  'posn-2566e-q6': {
    rows: (() => {
      const out: string[][] = []; let sum = 0;
      for (let x = -1; x < 5; x++) { sum += x; out.push([String(x), '', '', String(sum)]); }
      for (let y = 10; y < 20; y += 2) { sum += y; out.push(['', String(y), '', String(sum)]); }
      for (let y = 20; y > 1; y -= 2) { sum += y; out.push(['', String(y), '', String(sum)]); }
      sum = 0;
      for (let k = 0; k < 11; k++) { sum += k; out.push(['', '', String(k), String(sum)]); }
      return out;
    })(),
    exit: '11',
  },
  // P3.1 stage 2c (E17). 2567m Q3: a row where m%5 is 1 (m = 1, 6 … 46); sum at the end of the row (line 14 has added
  // that pass's x, the old one), x = m after line 16. From m = -2, x = 2 adds 2 four times; then each block of five
  // passes adds the x set at its start. The exit is m = 48, the box.
  'posn-2567m-q3': {
    rows: (() => { const out: string[][] = []; let sum = 0; let x = 2; for (let m = -2; m < 48; m++) { sum += x; if (m % 5 === 1) { x = m; out.push([m, sum, x].map(String)); } } return out; })(),
    exit: '48',
  },
  // 2567m Q4: fib = mx+my, then mx = my, my = fib: 1, 2, 3, 5 … for x = 0 … 16; the exit is x = 17, the box.
  'posn-2567m-q4': {
    rows: (() => { let mx = 0; let my = 1; return range(17).map(x => { const fib = mx + my; mx = my; my = fib; return [x, fib, mx, my].map(String); }); })(),
    exit: '17',
  },
  // 2566m Q3: y = 3*x - 5 (the Thai original's line) for x = 3 … 9; the exit is x = 10.
  'posn-2566m-q3': { rows: range(7).map(r => r + 3).map(x => [x, 3 * x - 5].map(String)), exit: '10' },
  // P3.1 stage 3a. 2564 Q3: a row per printed letter (x = 1 … 4 for each y = 0 … 4, bands by y); line 9 prints
  // ch+x+y with ch = 'A' (65); the exit is the outer for's y = 5.
  'posn-2564-q3': { rows: range(20).map(r => [Math.floor(r / 4), (r % 4) + 1]).map(([y, x]) => [String(y), String(x), letter(65 + x + y)]), exit: '5' },
  // 2564 Q4: the same grid with i = 1 where x+y is even and -1 where it is odd, and the letter ch+x+y+i.
  'posn-2564-q4': {
    rows: range(20).map(r => [Math.floor(r / 4), (r % 4) + 1]).map(([y, x]) => { const i = (x + y) % 2 === 0 ? 1 : -1; return [String(y), String(x), String(i), letter(65 + x + y + i)]; }),
    exit: '5',
  },
  // 2565 Q3: a row where x+y is 50 (x = 20 … 25, y = 50 - x), grouped by x; ch3 is 'B' (line 12 at the end of the x
  // before, y = 1), ch4 = 'Z' - y%25 (line 14 just before); the exit is the outer for's x = 26.
  'posn-2565-q3': { rows: range(6).map(r => r + 20).map(x => [String(x), String(50 - x), 'B', letter(90 - ((50 - x) % 25))]), exit: '26' },
  // 2561 Q5 (E18): a row per pass of the inner for (x = 1 … 5, y = 2 and 3), z = x+y, and what line 11 prints: z when
  // (z+x)%4 is 1 (the paper's "= =" read as ==), else nothing (sparse); the exit is the outer for's x = 6.
  'posn-2561-q5': { rows: range(10).map(r => [Math.floor(r / 2) + 1, (r % 2) + 2]).map(([x, y]) => [String(x), String(y), String(x + y), (x + y + x) % 4 === 1 ? String(x + y) : '']), exit: '6' },
  // P3.1 stage 3b (E19). 2566m Q2: a row per printed number (x = 2 … 4 for each y = 6, 4, 2, bands by y); line 9 prints
  // m = x+y, which line 8 makes 0 where x+y is more than 6; the exit is the outer for's y = 0.
  'posn-2566m-q2': { rows: [6, 4, 2].flatMap(y => [2, 3, 4].map(x => [y, x, x + y > 6 ? 0 : x + y].map(String))), exit: '0' },
  // 2567m Q9: the same loops with m = x+y+1, which line 17 makes 1 where x+y is more than 6.
  'posn-2567m-q9': { rows: [6, 4, 2].flatMap(y => [2, 3, 4].map(x => [y, x, x + y > 6 ? 1 : x + y + 1].map(String))), exit: '0' },
  // 2567m Q5: a row per printed letter (y = 1 … 5 for each x = 1 … 5, bands by x). Row x starts at 'A'+x-1 (line 8,
  // then line 18 after the row before), and line 16 adds y after each print; the exit is the outer for's x = 6.
  'posn-2567m-q5': {
    rows: range(5).flatMap(r => { let dis = 65 + r; return range(5).map(c => { const row = [String(r + 1), String(c + 1), letter(dis)]; dis += c + 1; return row; }); }),
    exit: '6',
  },
  // P3.1 stage 3c (E20). 2566m Q1: a row per printed number, section A's (a = 0 … 3, b = 1 … 4, m = a+b, line 7 never
  // true) then section B's (a = -1 … 2, m = a+b but 0 past 5), each in its own section's column; the exit is the last
  // inner for's b = 5.
  'posn-2566m-q1': {
    rows: [
      ...range(4).flatMap(a => range(4).map(b => [a, b + 1, a + b + 1, ''].map(String))),
      ...range(4).flatMap(a => range(4).map(b => [a - 1, b + 1, '', a + b > 5 ? 0 : a + b].map(String))),
    ],
    exit: '5',
  },
  // 2567m Q8 (E17 + E13): a row per pass of the inner for (y = 2 … 12, the box's value) for each x = 0 … 5; m is written
  // only when (x+y)%4 is 0 and carries over from x to x; sum adds m every pass; the exit is the outer for's x = 6.
  'posn-2567m-q8': {
    rows: (() => {
      const out: string[][] = []; let m = 5; let sum = 0;
      for (let x = 0; x < 6; x++) for (let y = 2; y <= 12; y++) { const hit = (x + y) % 4 === 0; if (hit) m = x; sum += m; out.push([String(x), String(y), hit ? String(m) : '', String(sum)]); }
      return out;
    })(),
    exit: '6',
  },
  // Batch 3a. Line 7 puts 0 in x every round and x++ runs for i = 0, 3, 6, 9, 12: 5 a round, 101 rounds (y = 0 … 100).
  'posn-2564-q1': { rows: range(101).map(y => [String(y), '5', String(5 * (y + 1))]), exit: '101' },
  // x = 2 … 22; sum2 = x+1 as the round starts; sum1 restarts from sum2 and gets x more, plus x*sum2 when x%3 is 0.
  'posn-2565-q1': { rows: range(21).map(r => r + 2).map(x => [x, x + 1, x + 1 + x + (x % 3 === 0 ? x * (x + 1) : 0)].map(String)), exit: '23' },
  // y counts down from x*2 to 1: ch1 is the last write ('A' + (x+1)%25); sum3 = sum2 + 2x passes of sum2 or of 1.
  'posn-2565-q2': {
    rows: range(21).map(r => r + 2).map(x => [String(x), String(x + 1), letter(65 + ((x + 1) % 25)), String(x + 1 + 2 * x * (x % 3 === 0 ? x + 1 : 1))]),
    exit: '23',
  },
  // P3.1 stage 3d (E21). 2562 Q3: a row per printed letter (x = 0 … y for each y = 0 … 5, bands by y); ch starts at 'B'
  // and line 14 adds j - m = 1 after each print, so the letters run B … V; the exit is the outer for's y = 6.
  'posn-2562-q3': { rows: range(6).flatMap(y => range(y + 1).map(x => [y, x])).map(([y, x], k) => [String(y), String(x), letter(66 + k)]), exit: '6' },
  // Batch 3b (E13). 2562 Q8: y = 0, 3, … 48; A is read when x>0 is false. Only y%6 == 0 rounds add (8 each: x = 48 … 6).
  'posn-2562-q8': { rows: range(17).map(r => [String(3 * r), String(8 * (Math.floor(r / 2) + 1))]), exit: '51' },
  // 2560 Q4: sum when x<=20 is false, then (y%3 == 0 only) sum % 26 and the letter; sum carries on between rounds.
  'posn-2560-q4': {
    rows: (() => {
      let sum = 0;
      return range(10).map(y => {
        for (let x = 0; x <= 20; x++) { sum += x + y; if ((x * y) % 3 === 0) sum -= 1; }
        const exit = String(sum);
        if (y % 3 !== 0) return [String(y), exit, '', ''];
        sum %= 26;
        return [String(y), exit, String(sum), letter(65 + sum)];
      });
    })(),
    exit: '10',
  },
  // 2566m Q5 (bands): a row per x pass, grouped by y = 1 … 5; the letter is 'A' + (y + (x-1)*5 - 1)%26; exit y = 6.
  'posn-2566m-q5': { rows: range(30).map(r => [1 + Math.floor(r / 6), 1 + (r % 6)]).map(([y, x]) => [String(y), String(x), letter(65 + ((y + (x - 1) * 5 - 1) % 26))]), exit: '6' },
  // 2565 Q9 (event rows + bands): x%3 == 0 (x = 0 … 18) and y%41 == 0 (y = 82, 41, 0); sum adds x + y; exit x = 21.
  'posn-2565-q9': {
    rows: (() => { const out: string[][] = []; let sum = 0; for (let x = 0; x <= 18; x += 3) for (const y of [82, 41, 0]) { sum += x + y; out.push([x, y, sum].map(String)); } return out; })(),
    exit: '21',
  },
};

const THAI = /[฀-๿]/;
/**
 * Visible text with code and every translate="no" part removed, as a Thai reader who does not read code would see it
 * (E19: a grid part's value in the worked answer is a <strong translate="no">).
 */
const prose = (html: string) => html
  .replace(/<(ol|textarea|output|code|span|pre|strong)\b[^>]*translate="no"[^>]*>[\s\S]*?<\/\1>/g, ' ')
  .replace(/<code\b[^>]*>[\s\S]*?<\/code>/g, ' ')
  .replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;|&#x?[0-9a-f]+;/gi, ' ');
const decode = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, '&');
/** The text as a whole word or number (not part of a longer one). */
const word = (text: string) => new RegExp(`(^|[^\\w])${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^\\w]|$)`);
const allowedLatin = new Set(['MSVC', 'theory', 'pdf', 'Microsoft', 'C', 'XP']);
const lessonTexts = (lesson: TraceLesson): Copy[] => [
  lesson.title, lesson.prompt, lesson.predict, lesson.worked, lesson.notePrompt, lesson.source, lesson.citation, lesson.paper.name,
  ...Object.values(lesson.recap), ...lesson.hints, ...lesson.habits, ...lesson.quiz.flatMap(stop => [stop.prompt, stop.why, stop.notYet]),
  ...Object.values(lesson.lineNotes).filter(Boolean) as Copy[], ...Object.values(lesson.copy ?? {}) as Copy[],
  ...(lesson.narration.decl ? [lesson.narration.decl] : []),
];

const batch = traceLessons.filter(lesson => lesson.id !== 'posn-2560-q1');

it('the shipped lessons are in the teaching order, each topic module’s lessons together', () => {
  // P2 (2 Oct 2026): the topic modules of the P1 ledger, each easy to hard (modules.test.ts derives this from coverage.ts).
  // P3.1 adds 2564 Q7 at the end of Loops (difficulty 4), 2566 end-of-camp Q6 after 2564 Q6 (difficulty 3), and the
  // sets questions 2566m Q4 and 2567m Q6 among the difficulty-3 Loops lessons (year, then number). Stage 2c (E17)
  // adds the box questions: 2566m Q3 (difficulty 2), 2567m Q4 (3) and 2567m Q3 (4, after 2564 Q7). Stage 3a adds
  // module 5's output traces: 2564 Q3 (2), 2561 Q5 and 2564 Q4 (3), and 2565 Q3 (4, last in Nested loops). Stage 3b
  // adds the grid questions 2566m Q2, 2567m Q5 and 2567m Q9 among the difficulty-3 Nested-loops lessons. Stage 3c adds
  // the matrix product 2566m Q1 and the inner-loop box 2567m Q8 (difficulty 4, last in Nested loops). Stage 3d adds the
  // three boxes of 2562 Q3 (E21, difficulty 3) before 2562 Q8.
  expect(traceLessons.map(lesson => lesson.id)).toEqual([
    'posn-2560-q1', 'posn-2560-q2', 'posn-2560-q3', 'posn-2562-q2', 'posn-2567m-q1', 'posn-2560-q9', 'posn-2566m-q3',
    'posn-2566m-q7', 'posn-2564-q6', 'posn-2566e-q6', 'posn-2566m-q4', 'posn-2566m-q6', 'posn-2567m-q4', 'posn-2567m-q6',
    'posn-2564-q7', 'posn-2567m-q3', 'posn-2564-q1', 'posn-2564-q3', 'posn-2565-q9', 'posn-2561-q5', 'posn-2562-q3', 'posn-2562-q8',
    'posn-2563-q2', 'posn-2564-q4', 'posn-2565-q1', 'posn-2566m-q2', 'posn-2566m-q5', 'posn-2567m-q5', 'posn-2567m-q7',
    'posn-2567m-q9', 'posn-2560-q4', 'posn-2563-q3', 'posn-2565-q2', 'posn-2565-q3', 'posn-2566m-q1', 'posn-2567m-q8',
    'posn-2564-q2',
    // POSN Python's trace lesson (its own course since the Owner's 16 Oct decision), after every C module.
    'posn-py2568-q33',
  ]);
  // POSN C numbers 1, 2, 3, …; a POSN Python lesson is 100 × its module's topic + its place (modules.ts).
  const cOnly = traceLessons.filter(lesson => !lesson.language);
  expect(cOnly.map(lesson => lesson.order)).toEqual(range(cOnly.length).map(i => i + 1));
  expect(traceLessons.filter(lesson => lesson.language === 'python').map(lesson => lesson.order)).toEqual([401]);
  // The course map and the teacher list sort by module, then lesson: no module may come back after another one.
  const units = traceLessons.map(lesson => lesson.module);
  expect(units.filter((unit, i) => i > 0 && unit !== units[i - 1] && units.slice(0, i).includes(unit))).toEqual([]);
  expect([...new Set(units)]).toEqual(['posn-loops', 'posn-nested-loops', 'posn-arrays-strings', 'posn-py-loops']);
});

/** The answer the run marks right, as a learner writes it: one part, box or row per line. */
function rightAnswer(lesson: TraceLesson, trace: CompiledTrace): string {
  const answer = lesson.answer;
  if (answer?.kind === 'boxes') return (lesson.boxes ?? []).map(box => box.text).join('\n');
  if (answer?.kind === 'sets') return expectedSets(answer, trace).map(setText).join('\n');
  if (answer?.kind === 'product') return Object.values(answerFacts(lesson, trace)).map(row => row.split(' ').join(',')).join('\n');
  if (answer?.kind === 'grid') return Object.values(answerFacts(lesson, trace)).join('\n');
  const value = numberAnswer(lesson, trace);
  return value === null ? lines(trace.stdout, lesson.spacing).join('\n') : String(value);
}

// Every id on the page is unique, and every label, description and in-page link names one that is there, in each state
// the player shows: fresh, hint 1, the locked card, the unlocked card with hint 2, passed, revealed, the predict nudge,
// and the replay (at each quiz) or the confirm dialog open beside the page. A dialog is rendered in the page's own tree,
// so useId gives it the page's ids. Every lesson, 2560 Q1 too (Relief's 10:04 and 12:12 P3s).
for (const raw of traceLessons) {
  const original = await raw.trace(); const { lesson, trace } = boxed(raw, original);
  const code = lessonLines(lesson); const rounds = deriveRounds(trace, lesson.table, code); const id = lesson.id;
  const ctx: Ctx = { id, locale: 'en', t: copyFor('en', lesson), lesson, trace, rounds, memory: states(trace), code };
  const prose = { locale: 'en' as const, words: lessonWords(lesson, trace, code), learner: '' };
  const noop = () => undefined;
  const sheet = (answer: string, rows: string[][]) => serializeWorksheet({ v: 1, answer, rows, last: { answer, rows }, trap: '', watched: false });
  const wrong = sheet('0', [lesson.table.columns.map(() => '9')]);
  const right = sheet(rightAnswer(raw, original), rounds.rows.slice(lesson.table.example).map(round => lesson.table.columns.map(column => round.cells[column.id]?.value ?? '')));
  /** The player, with a dialog beside it in the same tree, as the player opens one. */
  const page = (extra: Partial<TracePlaygroundProps>, dialog?: ReactElement) => renderToStaticMarkup(createElement(Fragment, null,
    createElement(TracePlayground, { lesson: raw, locale: 'en', trace: original, ...extra }), dialog && createElement(ProseContext.Provider, { value: prose }, dialog)));
  const gate = replayLimit(trace, rounds, lesson.table, { passed: true, revealed: false, hints: 0, last: null, answerIsPrinted: !lesson.answer, spacing: lesson.spacing, boxAt: boxStop(raw, original) });
  const replay = (start: number) => createElement(ReplayDialog, { ctx, gate, start, open: true, trap: '', mine: [], flag: null, onTrap: noop, onWatched: noop, onClose: noop });
  const confirm = (message: string) => createElement(ConfirmDialog, { message, yes: ctx.t.confirmYes, no: ctx.t.confirmNo, onYes: noop, onNo: noop });
  // The nudge shows after a hand-in with no prediction: the page's answer box is swapped for one with the nudge.
  const fresh = page({});
  const nudgeBox = renderToStaticMarkup(createElement(ProseContext.Provider, { value: prose }, createElement(AnswerBox, {
    ctx, answer: '', answerRef: createRef<HTMLElement>(), notice: 'predict', error: '', saving: false, changed: false, onAnswer: noop, onHandIn: noop, onChoosePrediction: noop,
  })));
  const pages: [string, string][] = [
    ['fresh', fresh],
    ['hint 1', page({ initialHints: 1 })],
    ['the locked card', page({ initialAttempts: 1, initialCode: wrong })],
    ['the unlocked card, hint 2', page({ initialHints: 2, initialAttempts: 1, initialCode: wrong })],
    ['passed', page({ initialAttempts: 1, initialCode: right })],
    ['revealed', page({ initialHints: 2, initialAnswerRevealed: true, initialCompleted: true, initialAttempts: 2 })],
    ['the predict nudge', fresh.replace(/<section class="trace-answer"[\s\S]*?<\/section>/, () => nudgeBox)],
    ['the confirm dialog: show the answer', page({ initialHints: 2 }, confirm(ctx.t.confirmAnswer))],
    ['the confirm dialog: practise again', page({ initialAttempts: 1, initialCode: right }, confirm(ctx.t.confirmPractise))],
    ['the replay', page({}, replay(0))],
    ...lesson.quiz.map((stop, k): [string, string] => [`the replay at quiz ${k + 1}`, page({}, replay(stop.at))]),
  ];
  const html = (state: string) => pages.find(([name]) => name === state)![1];

  describe(`${id}: the page's ids in every state`, () => {
    it('each state is the one it names', () => {
      expect(html('the locked card')).toContain(`id="${id}-diff-cost"`);
      expect(html('the unlocked card, hint 2')).toContain(`id="${id}-diff"`);
      expect(html('passed')).toMatch(new RegExp(`<section class="trace-result" aria-labelledby="${id}-result" data-passed="true">`));
      expect(html('passed')).toContain(`id="${id}-explain"`);
      expect(html('revealed')).toContain('<div class="trace-worked">');
      expect(html('the predict nudge')).toContain(`id="${id}-nudge"`);
      for (const state of ['the confirm dialog: show the answer', 'the confirm dialog: practise again']) expect(html(state)).toContain('<dialog class="trace-confirm"');
      expect(html('the replay')).toContain(`id="${id}-replay-title"`);
      lesson.quiz.forEach((_, k) => expect(html(`the replay at quiz ${k + 1}`)).toContain(`id="${id}-quiz-title"`));
    });
    it('every id is unique, and every label, description and in-page link names one that is there (Relief’s 10:04 and 12:12 P3s)', () => {
      for (const [state, markup] of pages) {
        const ids = [...markup.matchAll(/ id="([^"]+)"/g)].map(match => match[1]);
        expect(ids.filter((name, i) => ids.indexOf(name) !== i), state).toEqual([]);
        const named = [...markup.matchAll(/ (?:aria-describedby|aria-labelledby|aria-controls|aria-owns|aria-details|aria-errormessage|aria-activedescendant|headers|for)="([^"]+)"/g), ...markup.matchAll(/ href="#([^"]+)"/g)]
          .flatMap(match => match[1].split(/\s+/));
        expect(named.filter(name => !ids.includes(name)), state).toEqual([]);
      }
    });
  });
}

for (const lesson of batch) {
  const trace = await lesson.trace();
  const code = lessonLines(lesson);
  const rounds = deriveRounds(trace, lesson.table, code);
  const memory = states(trace);
  const facts = { ...traceFacts(trace, rounds, lesson.table), ...answerFacts(lesson, trace) };
  const answer = lines(trace.stdout, lesson.spacing).join('\n');
  // E17: the box's value or the printed sum (null for a printed or sets answer).
  const value = numberAnswer(lesson, trace);
  // A cell whose line did not run in that row (E2) is left blank, as a learner would.
  const grid = rounds.rows.map(round => lesson.table.columns.map(column => round.cells[column.id]?.value ?? ''));
  const render = (extra: Partial<TracePlaygroundProps> = {}) => renderToStaticMarkup(createElement(TracePlayground, { lesson, locale: 'en', trace, ...extra }));
  const wrongOnce: Worksheet = { v: 1, answer: '0', rows: [], last: { answer: '0', rows: [] }, trap: '', watched: false };

  describe(`${lesson.id}: the table and the answer come from the compiled run`, () => {
    it('derives the expected rounds and loop exit from the trace', () => {
      expect(grid).toEqual(expected[lesson.id].rows);
      expect(rounds.exit?.value).toBe(expected[lesson.id].exit);
    });
    if (lesson.table.outer) it('E13 bands: one per TRUE check of the outer loop, and each row starts inside its own band', () => {
      const outer = lesson.table.outer!;
      const checks = trace.steps.flatMap((step, i) => (step.kind === 'cond' && step.line === outer.line ? [{ i, cond: step.cond }] : []));
      expect(rounds.bands?.map(band => band.start)).toEqual(checks.filter(check => check.cond).map(check => check.i));
      expect(rounds.exit?.at).toBe(checks.at(-1)?.i);
      for (const round of rounds.rows) {
        const band = rounds.bands![round.band!];
        expect(round.start).toBeGreaterThan(band.start);
        expect(round.start).toBeLessThan(rounds.bands![round.band! + 1]?.start ?? rounds.exit!.at);
        expect(show(memory[round.start][outer.var])).toBe(band.value);
      }
    });
    it('marks the compiled output right, and every known wrong answer wrong', () => {
      // E16: a sets answer is each part's set, one per line; a known wrong set fails whichever part it is written in
      // (Relief's 22:29 P3: the generic tests skipped the sets path). E19: a grid answer is each part's value, likewise.
      // E20: a product answer is one line per row (its cells comma-separated); a known wrong row fails whichever row it
      // is written in. E21: a boxes answer is one box per line; the run's own box values (with the semicolons the
      // boxes cover) are right, and each known wrong answer is a whole answer that fails.
      if (lesson.answer?.kind === 'boxes') {
        const checks = answerChecks(lesson, trace);
        expect(checks.map(check => check.test((lesson.boxes ?? []).map(box => box.text).join('\n')))).toEqual([true, true]);
        expect(checks.every(check => check.test(trace.stdout))).toBe(false);
        for (const wrong of lesson.forbidden) expect(checks.every(check => check.test(wrong)), wrong).toBe(false);
        return;
      }
      if (lesson.answer?.kind === 'sets' || lesson.answer?.kind === 'grid' || lesson.answer?.kind === 'product') {
        const checks = answerChecks(lesson, trace);
        const right = lesson.answer.kind === 'sets' ? expectedSets(lesson.answer, trace).map(setText)
          : lesson.answer.kind === 'product' ? Object.values(answerFacts(lesson, trace)).map(row => row.split(' ').join(','))
          : Object.values(answerFacts(lesson, trace));
        expect(checks.map(check => check.test(right.join('\n')))).toEqual(right.map(() => true));
        expect(checks.every(check => check.test(trace.stdout))).toBe(false);
        for (const wrong of lesson.forbidden) checks.forEach((check, k) => expect(check.test(right.map((part, j) => (j === k ? wrong : part)).join('\n'))).toBe(false));
        return;
      }
      // E17: a number answer is the box's value or the printed sum, marked by its one check.
      if (value !== null) {
        expect(answerChecks(lesson, trace).map(check => check.test(String(value)))).toEqual([true]);
        for (const wrong of lesson.forbidden) expect(answerChecks(lesson, trace).every(check => check.test(wrong))).toBe(false);
        return;
      }
      const checks = outputChecks(lesson.id, trace.stdout, lesson.spacing);
      expect(checks.every(check => check.test(answer))).toBe(true);
      expect(checks.every(check => check.test(trace.stdout))).toBe(true);
      for (const wrong of lesson.forbidden) {
        expect(lines(trace.stdout, lesson.spacing)).not.toContain(wrong);
        expect(checks.every(check => check.test(wrong))).toBe(false);
      }
    });
    it('a fully right paper and answer replay to the end; the quiz sits after the free replay and inside hint 1', () => {
      expect(paperLimit(trace, rounds, lesson.table, grid, answer, lesson.spacing)).toEqual({ limit: trace.steps.length, pause: null });
      const free = replayLimit(trace, rounds, lesson.table, { passed: false, revealed: false, hints: 0, last: null }).limit;
      const hint1 = hintLimit(trace, rounds, lesson.table, { hints: 1, last: null });
      for (const stop of lesson.quiz) {
        expect(stop.at).toBeGreaterThanOrEqual(free);
        expect(stop.at).toBeLessThan(hint1);
        expect(trace.steps[stop.at].set?.[stop.var]).toBeDefined();
        expect(memory[stop.at][stop.var]).toEqual(trace.steps[stop.at].set?.[stop.var]);
      }
    });
    it('a char column, a printed-letter column (E16 at: \'out\') and a char quiz take a letter; other columns and quizzes stay numeric', () => {
      const html = render({ initialHints: 1 });
      // A number below 0 anywhere in the computer's table: every column takes the text keyboard, since a phone's number
      // pad has no minus key (Relief's 00:23 P3). So no number-pad column ever holds a negative value.
      const negative = grid.slice(lesson.table.example).some(row => row.some(cell => /^-\d/.test(cell)));
      lesson.table.columns.forEach((column, c) => {
        const input = html.match(new RegExp(`<input[^>]*id="${lesson.id}-r${lesson.table.example}-c${c}"[^>]*>`))?.[0] ?? '';
        const pad = !negative && !isCharVar(trace, column.var) && column.at !== 'out';
        expect(input).toContain(`inputMode="${pad ? 'numeric' : 'text'}"`);
        if (pad) expect(grid.slice(lesson.table.example).map(row => row[c]).filter(cell => /^-\d/.test(cell))).toEqual([]);
        // A column of letters starts a phone in capitals, and every letter in it is one (Relief's 01:40 P3).
        const letters = grid.map(row => row[c]).filter(cell => /[A-Za-z]/.test(cell));
        expect(input).toContain(`autoCapitalize="${letters.length ? 'characters' : 'off'}"`);
        expect(letters.filter(cell => cell !== cell.toUpperCase())).toEqual([]);
      });
      expect(html.includes(`<small class="trace-col-kind">${traceCopy.en.letterCell}</small>`)).toBe(lesson.table.columns.some(column => isCharVar(trace, column.var)));
    });
    // Relief's 22:29 P3: 2567m Q6 has two example rows but said "Watch row 1 (free)".
    if (lesson.table.example > 1) it('more than one example row: the free-replay texts never say round 1 or row 1 alone (EN and TH)', () => {
      for (const locale of ['en', 'th'] as const) {
        const t = copyFor(locale, lesson);
        for (const text of [t.watchExample, t.pausedExample, t.diffBlank]) expect(text).not.toMatch(/\b(round|row) 1 \(free\)|the example (round|row)\b|(รอบ|แถว)ที่ 1 \(ฟรี\)|เฉพาะ(รอบ|แถว)ตัวอย่าง|หลัง(รอบ|แถว)ตัวอย่าง/);
      }
      expect(decode(render())).toContain(copyFor('en', lesson).watchExample);
    });
  });

  describe(`${lesson.id}: never gives the answer away, in English or Thai`, () => {
    // Hint 2's math is the full solution (the Owner, 3 Oct: "Full solution in hint 2"), so a lesson with it keeps the
    // answer hidden up to hint 1; one without it, up to hint 2.
    const opened = lesson.hints[1].math ? 1 : 2;
    const before = ['en', 'th'].flatMap(locale => [
      render({ locale: locale as 'en' | 'th' }),
      render({ locale: locale as 'en' | 'th', initialHints: opened }),
      render({ locale: locale as 'en' | 'th', initialHints: opened, initialAttempts: 1, initialPrediction: 'more', initialCode: serializeWorksheet(wrongOnce) }),
    ]);
    it('shows neither the answer nor a known wrong answer before a pass or Show one answer', () => {
      // E21: the question gives the output, so the boxes' values are what stays hidden: no box's line filled in (with or
      // without its semicolon) and no statement of the step's value, in English or Thai.
      if (lesson.answer?.kind === 'boxes') {
        const filled = (lesson.boxes ?? []).flatMap(box => {
          const line = (code[box.line - 1] ?? '').trim(); const bare = line.replace(/^(?:char|int)\s+/, '');
          return [line, line.replace(/;$/, ''), bare, bare.replace(/;$/, '')];
        });
        const [a, b] = lesson.answer.step; const step = answerFacts(lesson, trace).step;
        const said = new RegExp(`\\b${a}\\s*[-−]\\s*${b}\\)?\\s*(?:=|is|must be|เป็น|เท่ากับ|ต้องเป็น)\\s*${step}(?!\\d)`);
        for (const page of before) {
          const text = decode(page);
          for (const line of new Set(filled)) expect(text).not.toContain(line);
          expect(text).not.toMatch(said);
        }
        return;
      }
      // A one-letter line that the page shows anyway, as a word of the code or a value of an example row (2560 Q4: 'A'
      // in ch = 'A' + sum, H in row 1), is checked only as part of the whole output; any other line on its own (2563 Q3: L).
      const printed = lines(answer, lesson.spacing).map(line => line.trim());
      // A line that is only a one- or two-digit number (2561 Q5's 4, 6 and 8) is checked only as part of the whole output
      // too: the page shows such numbers anyway, as code line numbers and marks.
      const shownAnyway = (line: string) => /^\d{1,2}$/.test(line) || (line.length === 1 &&
        (code.some(text => word(line).test(text)) || grid.slice(0, lesson.table.example).some(row => row.includes(line))));
      // E17: a number answer hides its value (and the wrong ones), not the output, which the question may give (2567m
      // Q3: "Sum = 999"). A code line number or a "line 17" that happens to be the same number is not the answer.
      // E16: a sets answer hides each part's set as well (an empty one, {}, is how the help writes an empty set).
      const sets = lesson.answer?.kind === 'sets' ? expectedSets(lesson.answer, trace).filter(set => set.length).map(setText) : [];
      // E19: a grid answer hides the printed grid and each part's value too, unless it is one character (2567m Q5's F
      // and 3), which code, line numbers and marks show anyway.
      const parts = lesson.answer?.kind === 'grid' ? Object.values(answerFacts(lesson, trace)).filter(part => part.length > 1) : [];
      // E20: a product answer hides each row of the product.
      const productRows = lesson.answer?.kind === 'product' ? Object.values(answerFacts(lesson, trace)) : [];
      const hidden = value === null ? [...printed.filter(line => !shownAnyway(line)), facts.output, ...sets, ...parts, ...productRows, ...lesson.forbidden] : [String(value), ...lesson.forbidden];
      // A printed output that is one bare number (fastxpson Q33 prints 6) is read like a number answer: line numbers are not it.
      const numbers = value !== null || parts.length > 0 || (printed.length === 1 && /^-?\d+$/.test(printed[0]!.trim()));
      const unlined = (page: string) => (numbers ? page.replace(/<span class="trace-ln">\d+<\/span>/g, '') : page);
      // No \b before "line": the page text runs labels together ("→ xline 6" in a column header).
      const refs = (text: string) => (numbers ? text.replace(/[Ll]ines? \d+(?:\s*(?:–|-|to|and|or)\s*\d+)*/g, '').replace(/บรรทัด(?:ที่)?\s*\d+(?:\s*(?:–|-|ถึง|และ|หรือ)\s*\d+)*/g, '') : text);
      // The whole output as printed, one line under the other (a space may be shown as ·).
      const block = new RegExp(printed.map(line => line.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s*\\n\\s*'));
      const plain = (page: string) => decode(page).replace(/·/g, ' ');
      for (const page of before) {
        const text = refs(decode(unlined(page)));
        for (const shown of hidden) expect(text).not.toMatch(word(shown));
        if (printed.length > 1) expect(plain(page)).not.toMatch(block);
      }
      // The block check can fire: the worked answer shows the same lines once it is revealed. E20: as the two grids,
      // one figure each (A, then B), not as one block of every printed line.
      const product = lesson.answer?.kind === 'product' ? productGrids(lesson.answer, trace) : null;
      const revealed = plain(render({ initialHints: 2, initialAnswerRevealed: true }));
      if (product) for (const grid of [product.left, product.right]) expect(revealed).toContain(matrixLines(grid));
      else if (printed.length > 1) expect(revealed).toMatch(block);
    });
    it('the worked answer states the compiled output (a multi-line or exact one as printed), and no wrong answer', () => {
      const page = render({ initialHints: 2, initialAnswerRevealed: true });
      const worked = page.match(/<div class="trace-worked">[\s\S]*?<table/)?.[0] ?? '';
      const text = decode(worked);
      for (const wrong of lesson.forbidden) expect(text).not.toMatch(word(wrong));
      const printed = lines(trace.stdout, lesson.spacing);
      // E21: the boxes' lines filled in with the run's own values, one under the other.
      if (lesson.answer?.kind === 'boxes') {
        const lines = (lesson.boxes ?? []).map(box => (code[box.line - 1] ?? '').trim());
        expect(decode(worked.match(/<pre[^>]*aria-labelledby="[^"]*-worked-boxes"[^>]*>[\s\S]*?<\/pre>/)?.[0] ?? '')).toBe(lines.join('\n'));
      }
      // E20: a product's worked answer shows the printed grids as figures (A, B) and no screen block (Relief's 00:23 P3).
      if (lesson.answer?.kind === 'product') expect(worked).not.toContain(`id="${lesson.id}-worked-screen"`);
      else if (printed.length > 1 || lesson.spacing === 'exact') {
        const shown = lesson.spacing === 'exact' ? printed.map(line => line.replace(/ /g, '·')) : printed;
        expect(decode(worked.match(/<pre[^>]*aria-labelledby="[^"]*-worked-screen"[^>]*>[\s\S]*?<\/pre>/)?.[0] ?? '')).toBe(shown.join('\n'));
      } else if (value === null) expect(text).toContain(answer);
      // E17: the worked answer states the box's value or the sum; E16: each part's set; E19: each part's value.
      if (value !== null) expect(text).toMatch(word(String(value)));
      if (lesson.answer?.kind === 'sets') for (const set of expectedSets(lesson.answer, trace)) expect(text).toContain(setText(set));
      if (lesson.answer?.kind === 'grid') for (const part of Object.values(answerFacts(lesson, trace))) expect(text).toMatch(word(part));
      // E20: each row of the product.
      if (lesson.answer?.kind === 'product') for (const row of Object.values(answerFacts(lesson, trace))) expect(text).toContain(row);
      if (lesson.worked.en.includes('{series}')) expect(text).toContain(`${facts.series} = ${facts.total}`);
    });
  });

  describe(`${lesson.id}: Thai is Thai, and the learner is addressed by name only`, () => {
    const english = [
      ...Object.values(traceCopy.en).flatMap(value => (Array.isArray(value) ? value : [value as string])),
      ...lessonTexts(lesson).map(copy => copy.en),
    ].flatMap(text => text.split(/\{\w+\}/)).map(part => part.trim()).filter(part => /[A-Za-z]{3}/.test(part) && part.length >= 5);
    const failed: Worksheet = { v: 1, answer: '0', rows: [grid[1].map(() => '9')], last: { answer: '0', rows: [grid[1].map(() => '9')] }, trap: '', watched: false };
    const pages = [
      render({ locale: 'th' }),
      render({ locale: 'th', initialHints: 2, initialAttempts: 1, initialPrediction: 'more', initialCode: serializeWorksheet(failed) }),
      render({ locale: 'th', initialHints: 2, initialAnswerRevealed: true, initialCompleted: true, initialAttempts: 2 }),
    ];
    it('every lesson text exists in both languages and the Thai text is Thai', () => {
      for (const copy of lessonTexts(lesson)) { expect(copy.en.trim().length).toBeGreaterThan(0); expect(copy.th).toMatch(THAI); expect(copy.th === copy.en).toBe(false); }
    });
    it('shows no English copy and no Latin word outside code', () => {
      for (const page of pages) {
        const text = prose(page);
        for (const part of english) expect(text).not.toContain(part);
        expect((text.match(/[A-Za-z]+/g) ?? []).filter(word => !allowedLatin.has(word))).toEqual([]);
      }
    });
    it('uses {learner} only in Thai, never a pronoun, and never leaves the slot in a page', () => {
      // The hints' math steps too (the Owner, 3 Oct).
      for (const copy of [...lessonTexts(lesson), ...lesson.hints.flatMap(hint => hint.math ?? [])]) {
        expect(copy.en).not.toContain('{learner}');
        expect(copy.th).not.toMatch(/คุณ|เธอ|นักเรียน|หนู|มัน/);
      }
      for (const page of [...pages, render({ locale: 'th', learnerName: 'น้องมิว', initialHints: 2 }), render({ learnerName: 'Mew', initialHints: 2 })]) expect(page).not.toContain('{learner}');
      const named = render({ locale: 'th', learnerName: 'น้องมิว', initialHints: 2 });
      expect(named).toContain('<span class="trace-name" translate="no">น้องมิว</span>');
    });
    it('every narrated step is a filled sentence in both languages', () => {
      for (const locale of ['en', 'th'] as const) for (let i = 0; i < trace.steps.length; i++) {
        const sentence = narrate(lesson, trace, rounds, i, locale, memory);
        expect(sentence).not.toMatch(/\{\w+\}/);
        if (locale === 'th') expect(sentence).toMatch(THAI);
      }
    });
  });
}

describe('lesson-specific player behaviour', () => {
  const find = (id: string) => traceLessons.find(lesson => lesson.id === id)!;
  const sayAll = async (id: string, locale: 'en' | 'th' = 'en') => {
    const lesson = find(id); const trace = await lesson.trace(); const rounds = deriveRounds(trace, lesson.table, lessonLines(lesson)); const memory = states(trace);
    return { trace, say: (i: number) => narrate(lesson, trace, rounds, i, locale, memory) };
  };
  it('2566m Q7: the rows are the times line 6 is true ("Row n", not "Round n"), and the for on line 4 is its own loop', async () => {
    const lesson = find('posn-2566m-q7'); const trace = await lesson.trace();
    const html = renderToStaticMarkup(createElement(TracePlayground, { lesson, locale: 'en', trace, initialHints: 1 }));
    expect(html).toContain('Row 1 <small>example</small>');
    expect(html).toContain('when line 6 is true');
    expect(html).toContain('Watch up to the end of row 2');
    expect(html).not.toMatch(/>Round \d/);
    const th = renderToStaticMarkup(createElement(TracePlayground, { lesson, locale: 'th', trace }));
    expect(th).toContain('แถวที่ 1');
    const { say } = await sayAll('posn-2566m-q7');
    const falseIf = trace.steps.findIndex(step => step.line === 6 && step.kind === 'cond' && !step.cond);
    expect(say(falseIf)).toContain('Line 6: is ((x%3)==0)&&((x%5)==0)? ((1%3)==0)&&((1%5)==0) is false, so line 7 is skipped.');
    const exit = trace.steps.findIndex(step => step.line === 4 && step.kind === 'cond' && !step.cond);
    expect(say(exit)).toBe('Line 4: is x<100? 100<100 is false, so this loop ends.');
    // Its own wording covers every text that event rows reword (rowCopy), the cut and early ones too, though no paper
    // reaches those today (Relief's 10:04 P3). A box text does not apply: 2566m Q7 has no box.
    expect(Object.keys(rowCopy.en).filter(key => !key.includes('Box') && !(key in (lesson.copy ?? {})))).toEqual([]);
    for (const locale of ['en', 'th'] as const) {
      const t = copyFor(locale, lesson);
      for (const key of ['watchRoundCut', 'pausedExampleCut', 'diffMissingInside', 'diffWrongEarly', 'diffEmptyEarly', 'paperVsComputerPart', 'roundEnd'] as const) {
        expect(t[key].replace(/\{\w+\}/g, ''), `${key} ${locale}`).not.toMatch(locale === 'en' ? /\bround/i : /รอบ/);
      }
    }
  });
  it('2566m Q6: a false check on line 6 skips line 7 and runs the else-if on line 8', async () => {
    const { trace, say } = await sayAll('posn-2566m-q6');
    const falseIf = trace.steps.findIndex(step => step.line === 6 && step.kind === 'cond' && !step.cond);
    expect(say(falseIf)).toMatch(/is false, so line 7 is skipped and line 8 runs\./);
    const out = trace.steps.findIndex(step => step.kind === 'out');
    expect(say(out)).toBe('Line 17: printf prints 13··80· on the screen (each · is one space).');
  });
  it('2563 Q3: spaces count (exact marking copy), each printed space is shown as ·, the output is shown with ·', async () => {
    const lesson = find('posn-2563-q3'); const trace = await lesson.trace();
    const html = renderToStaticMarkup(createElement(TracePlayground, { lesson, locale: 'en', trace }));
    expect(html).toContain('In this question the spaces at the start of each line count');
    const { say } = await sayAll('posn-2563-q3');
    expect(say(trace.steps.findIndex(step => step.line === 12 && step.kind === 'out'))).toContain('Line 12: printf prints · on the screen (each · is one space).');
    const checks = outputChecks(lesson.id, trace.stdout, lesson.spacing);
    expect(checks.every(check => check.test(lines(trace.stdout).join('\n')))).toBe(false);
  });
  it('2563 Q2: the quiz asks for a letter; the answer is the letter line 11 writes', async () => {
    const lesson = find('posn-2563-q2'); const trace = await lesson.trace(); const stop = lesson.quiz[0];
    expect(trace.steps[stop.at].line).toBe(11);
    expect(trace.steps[stop.at].set?.ch1?.t).toBe('char');
  });
  it('the 2560 Q1 markup is unchanged by batch 1: no rewording, no output block', async () => {
    const lesson = find('posn-2560-q1'); const trace = await lesson.trace();
    const html = renderToStaticMarkup(createElement(TracePlayground, { lesson, locale: 'en', trace, initialHints: 2, initialAnswerRevealed: true }));
    expect(html).not.toContain('trace-worked-screen');
    expect(html).toContain('Round 1 <small>example</small>');
    expect(html).toContain('Spaces at the start or end of each line don’t count');
  });
});

describe('review fixes (29 Sep): the replay never runs ahead, letters are quoted, shapes are kept', () => {
  const find = (id: string) => traceLessons.find(lesson => lesson.id === id)!;
  const load = async (id: string) => {
    const lesson = find(id); const trace = await lesson.trace(); const code = lessonLines(lesson);
    const rounds = deriveRounds(trace, lesson.table, code); const memory = states(trace);
    return { lesson, trace, code, rounds, memory };
  };
  for (const lesson of traceLessons) it(`${lesson.id}: up to the free, hint 1 and hint 2 gates, the computer’s table shows no row whose round has not started`, async () => {
    const { trace, rounds } = await load(lesson.id);
    const gate = Math.max(...[0, 1, 2].map(hints => hintLimit(trace, rounds, lesson.table, { hints, last: null })));
    for (let at = 0; at <= gate; at++) {
      const started = rounds.rows.filter(round => round.start < at).length;
      expect(visibleRounds(rounds, lesson.table, at).length).toBeLessThanOrEqual(started);
    }
  });
  it('2560 Q2: x (written once, before the loop) no longer shows all 26 rounds from step 1; a wrong x pauses at its own round', async () => {
    const { lesson, trace, rounds } = await load('posn-2560-q2'); const table = lesson.table;
    expect(visibleRounds(rounds, table, 1)).toEqual([]);
    const free = replayLimit(trace, rounds, table, { passed: false, revealed: false, hints: 0, last: null }).limit;
    expect(visibleRounds(rounds, table, free).length).toBe(1);
    const grid = rounds.rows.map(round => table.columns.map(column => round.cells[column.id].value));
    const wrongX = grid.map((row, r) => (r === 4 ? [row[0], '3', row[2]] : row));
    expect(paperLimit(trace, rounds, table, wrongX, '52').limit).toBe(rounds.rows[4].start);
  });
  it('a char value reads as a C literal in the narration: the loop exit, ch1++, and line 11 of 2563 Q2', async () => {
    const q2 = await load('posn-2560-q2');
    const say = (i: number, locale: 'en' | 'th' = 'en') => narrate(q2.lesson, q2.trace, q2.rounds, i, locale, q2.memory);
    const exit = q2.rounds.exit!.at;
    expect(say(exit)).toBe("Line 7: is ch1 <= 'Z'? '[' <= 'Z' is false, so the loop ends.");
    expect(say(exit, 'th')).toBe("บรรทัด 7: ch1 <= 'Z' หรือไม่? '[' <= 'Z' เป็นเท็จ ลูปจึงจบ");
    expect(say(exit - 1)).toBe("Line 7: ch1++ changes ch1 from 'Z' to '['.");
    const letters = await load('posn-2563-q2');
    const line11 = letters.trace.steps.findIndex(step => step.line === 11);
    expect(narrate(letters.lesson, letters.trace, letters.rounds, line11, 'en', letters.memory)).toBe("Line 11: ch1 = 'B'+6+0 = 'H'. It starts again from 'B': the letter ch1 had is replaced.");
  });
  it('substitute() fills variables but leaves the program’s own quoted letters alone (even with a variable named B)', () => {
    expect(substitute("'B'+A", { A: { t: 'int', v: 3 }, B: { t: 'int', v: 5 } })).toBe("'B'+3");
    expect(substitute("ch1 <= 'Z'", { ch1: { t: 'char', v: 65 } })).toBe("'A' <= 'Z'");
    expect(substitute('printf("%c ",ch1++)', { ch1: { t: 'char', v: 66 }, c: { t: 'int', v: 1 } })).toBe(`printf("%c ",'B'++)`);
  });
  it('a letter on the learner’s paper is quoted in the first-difference card and the quiz, so it never reads as a word', async () => {
    const { lesson, trace, rounds, memory, code } = await load('posn-2563-q2');
    const ctx: Ctx = { id: lesson.id, locale: 'en', t: copyFor('en', lesson), lesson, trace, rounds, memory, code };
    expect(diffText(ctx, { kind: 'wrong', round: 1, col: 3, mine: 'I' }, 62)).toBe("Round 2, column “line 11 → ch1”: your paper says 'I'. The replay stops just before line 11.");
    expect(fill(copyFor('en', lesson).quizRight, { value: 'I' })).toBe("Yes: 'I'.");
    for (const id of ['posn-2563-q2', 'posn-2563-q3']) for (const locale of ['en', 'th'] as const) expect(find(id).quiz[0].prompt[locale]).toContain("'{before}'");
  });
  it('the handed-in answer is echoed as a block that keeps its shape; where spaces count, each is a ·', async () => {
    const { lesson, trace } = await load('posn-2563-q3');
    const staircase = lines(trace.stdout, 'exact').slice(0, 2).join('\n');
    const sheet: Worksheet = { v: 1, answer: staircase, rows: [], last: { answer: staircase, rows: [] }, trap: '', watched: false };
    const html = renderToStaticMarkup(createElement(TracePlayground, { lesson, locale: 'en', trace, initialAttempts: 1, initialCode: serializeWorksheet(sheet) }));
    expect(html).toContain(`<p id="posn-2563-q3-echo" class="trace-echo-label">${traceCopy.en.yourAnswerSpaces}</p>`);
    expect(decode(html.match(/<pre class="trace-echo"[^>]*>[\s\S]*?<\/pre>/)?.[0] ?? '')).toBe(staircase.replace(/ /g, '·'));
  });
  it('a checked condition quoted in prose is marked as code whole: (x%3)==0, not "(" + x + "%3)==0"', async () => {
    expect(conditionParts('((x%3)==0)&&((x%5)==0)')).toEqual(['((x%3)==0)', '(x%3)==0', '(x%3)', 'x%3', '((x%5)==0)', '(x%5)==0', '(x%5)', 'x%5']);
    const { lesson, trace } = await load('posn-2566m-q7');
    const html = renderToStaticMarkup(createElement(TracePlayground, { lesson, locale: 'en', trace, initialHints: 1 }));
    const hint = html.match(/<div [^>]*class="trace-hint"[^>]*>[\s\S]*?<\/p>/)?.[0] ?? '';
    expect(hint).toContain('<code translate="no" lang="en" dir="ltr">(x%3)==0</code>');
    expect(hint).toContain('<code translate="no" lang="en" dir="ltr">(x%5)==0</code>');
  });
  it('every Thai line note starts with a word, so it never runs into the line number before it', () => {
    for (const lesson of traceLessons) for (const note of Object.values(lesson.lineNotes)) expect(note!.th).toMatch(/^[\p{L}\p{N}]/u);
  });
  it('2563: the code keeps the paper’s own indentation (Q2 columns 2 / 5 / 9, Q3 columns 2 / 5 / 8 / 11)', () => {
    const indents = (id: string) => [...new Set(codeLines(find(id).code).map(line => line.length - line.trimStart().length).filter(Boolean))].sort((a, b) => a - b);
    expect(indents('posn-2563-q2')).toEqual([2, 5, 9]);
    expect(indents('posn-2563-q3')).toEqual([2, 5, 8, 11]);
  });
  it('2562: both questions keep the paper’s own indentation (Q2 columns 5 / 8 / 11, Q8 columns 5 / 8 / 12 / 15)', () => {
    const indents = (id: string) => [...new Set(codeLines(find(id).code).map(line => line.length - line.trimStart().length).filter(Boolean))].sort((a, b) => a - b);
    expect(indents('posn-2562-q2')).toEqual([5, 8, 11]);
    expect(indents('posn-2562-q8')).toEqual([5, 8, 12, 15]);
  });
});

// POSN batch 2 (29 Sep 2026): the four player extensions as the shipped lessons use them (extensions.test.ts covers
// their mechanics on a test fixture). Every step index is found in the compiled trace, never typed by hand.
describe('batch 2: E2 sparse cells, E3 event rows, E5 printed line numbers and E8 body updates in the lessons', () => {
  const find = (id: string) => traceLessons.find(lesson => lesson.id === id)!;
  const load = async (id: string) => {
    const lesson = find(id); const trace = await lesson.trace(); const code = lessonLines(lesson);
    const rounds = deriveRounds(trace, lesson.table, code); const memory = states(trace);
    const grid = rounds.rows.map(round => lesson.table.columns.map(column => round.cells[column.id]?.value ?? ''));
    return { lesson, trace, rounds, grid, say: (i: number, locale: 'en' | 'th' = 'en') => narrate(lesson, trace, rounds, i, locale, memory) };
  };
  const html = (lesson: TraceLesson, trace: CompiledTrace, extra: Partial<TracePlaygroundProps> = {}) =>
    renderToStaticMarkup(createElement(TracePlayground, { lesson, locale: 'en', trace, ...extra }));

  it('E3 2560 Q3: a row for each pass where line 8 is true; the for on line 6 counts passes, and its false check (x = 61) ends the table', async () => {
    const { lesson, trace, rounds, grid, say } = await load('posn-2560-q3');
    const page = html(lesson, trace, { initialHints: 1 });
    expect(page).toContain('Row 1 <small>example</small>');
    expect(page).toContain('when line 8 is true');
    expect(page).not.toMatch(/>Round \d/);
    expect(say(trace.steps.findIndex(step => step.kind === 'cond'))).toBe('Line 6: is x<=60? 0<=60 is true, so this loop runs pass 1.');
    expect(say(rounds.exit!.at)).toBe('Line 6: is x<=60? 61<=60 is false, so this loop ends.');
    // A 10th row (x = 63, past the loop's end) stops the replay at the for's false check, before line 6.
    const extra = paperLimit(trace, rounds, lesson.table, [...grid, ['63', '315']], '252');
    expect(extra).toEqual({ limit: rounds.exit!.at, pause: { kind: 'extra', round: 9, line: 6 } });
    expect(trace.steps[extra.limit].line).toBe(6);
  });
  it('E3 2560 Q9: two row checks make one row where both are true (x = 60), worded "line 11 or 13"', async () => {
    const { lesson, trace, rounds } = await load('posn-2560-q9');
    const both = rounds.rows.find(round => round.cells.x.value === '60')!;
    expect([both.cells.ch1?.value, both.cells.ch2?.value]).toEqual(['M', 'U']);
    expect(html(lesson, trace)).toContain('when line 11 or 13 is true');
  });
  it('E2 2560 Q9: a line that did not run shows "—" (read as "did not run"); a blank or a dash there matches, a letter there is a difference', async () => {
    const { lesson, trace, rounds, grid } = await load('posn-2560-q9');
    const page = html(lesson, trace);
    // Row 1 (the example, x = 5) runs line 12 but not line 14.
    expect(page).toContain('<span class="trace-skipped"><span aria-hidden="true">—</span><span class="trace-sr">did not run</span></span>');
    expect(page).toContain('may be blank');
    expect(page).toContain(traceCopy.en.sparseHelp);
    const answer = lines(trace.stdout).join('\n');
    expect(paperLimit(trace, rounds, lesson.table, grid, answer)).toEqual({ limit: trace.steps.length, pause: null });
    const dashes = grid.map(row => row.map(cell => (cell === '' ? '-' : cell)));
    expect(paperLimit(trace, rounds, lesson.table, dashes, answer)).toEqual({ limit: trace.steps.length, pause: null });
    // Row 2 (x = 10) does not run line 14: a letter written there is found when that row is over.
    const wrong = grid.map((row, r) => (r === 1 ? [row[0], row[1], 'Y'] : row));
    expect(paperLimit(trace, rounds, lesson.table, wrong, answer)).toEqual({ limit: rounds.rows[1].end + 1, pause: { kind: 'wrong', round: 1, col: 2, mine: 'Y' } });
  });
  it('E5 2567m: the code is numbered as printed (8-17 and 8-21), and the trace and the narration use those numbers', async () => {
    for (const [id, last] of [['posn-2567m-q1', 17], ['posn-2567m-q7', 21]] as const) {
      const { lesson, trace } = await load(id);
      expect([lesson.firstLine, trace.firstLine]).toEqual([8, 8]);
      const numbers = [...html(lesson, trace).matchAll(/<span class="trace-ln">(\d+)<\/span>/g)].map(match => Number(match[1]));
      expect(numbers).toEqual(range(last - 7).map(i => i + 8));
    }
    const { trace, say } = await load('posn-2567m-q1');
    expect(say(0)).toMatch(/^Line 12: int x,sum = 0; makes two boxes/);
    expect(say(2)).toBe('Line 13: is x<=100? -1<=100 is true, so round 1 runs.');
    // A negative value after an operator is bracketed, so it reads as one number.
    expect(say(trace.steps.findIndex(step => step.line === 14))).toBe('Line 14: sum = 0+(-1) = -1.');
  });
  it('E8 2564 Q6: the body x++ on line 7 is an update, and its sentence says the loop’s own x++ on line 4 still runs', async () => {
    const { trace, say } = await load('posn-2564-q6');
    const body = trace.steps.findIndex(step => step.line === 7);
    expect(trace.steps[body].kind).toBe('update');
    expect(say(body)).toBe('Line 7: x++ changes x from 3 to 4. The loop’s own x++ on line 4 still runs, before the loop checks again.');
    expect(say(body, 'th')).toBe('บรรทัด 7: x++ เปลี่ยน x จาก 3 เป็น 4 ส่วน x++ ของลูปเองในบรรทัด 4 ก็ยังทำงานตามปกติ ก่อนที่ลูปจะตรวจเงื่อนไขครั้งถัดไป');
    expect(say(body + 2)).toBe('Line 4: x++ changes x from 4 to 5.');
  });
  it('a long worked-answer table (2567m Q1, 102 rounds) starts folded to its first 5 and last 3 rows; 33 rows are not folded', async () => {
    const { lesson, trace } = await load('posn-2567m-q1');
    const worked = (locale: 'en' | 'th', use = lesson, run = trace) =>
      (html(use, run, { locale, initialHints: 2, initialAnswerRevealed: true }).match(/<div class="trace-worked">[\s\S]*?<\/table>/)?.[0] ?? '');
    const table = worked('en');
    const heads = [...table.matchAll(/<th scope="row">Round (\d+)<\/th>/g)].map(match => Number(match[1]));
    expect(heads).toEqual([1, 2, 3, 4, 5, 100, 101, 102]);
    expect(table).toMatch(/<button type="button" class="trace-btn" aria-expanded="false" aria-controls="[^"]+">[\s\S]*?Show all 102 rows<\/button>/);
    expect(worked('th')).toContain('แสดงทั้ง 102 แถว');
    const q6 = await load('posn-2564-q6');
    const full = worked('en', q6.lesson, q6.trace);
    expect([...full.matchAll(/<th scope="row">Row \d+<\/th>/g)]).toHaveLength(33);
    expect(full).not.toContain('aria-expanded');
  });
  it('every quiz text is filled: its prompt, why and "not yet" leave no {slot} (2564 Q2’s "not yet" used to show str[{i}])', async () => {
    for (const lesson of traceLessons) {
      const trace = await lesson.trace(); const memory = states(trace);
      for (const stop of lesson.quiz) {
        const before = memory[stop.at - 1] ?? {};
        const values = { ...Object.fromEntries(trace.vars.map(name => [name, show(before[name])])), before: show(before[stop.var]) };
        for (const locale of ['en', 'th'] as const) for (const text of [stop.prompt, stop.why, stop.notYet]) expect(fill(text[locale], values)).not.toMatch(/\{\w+\}/);
      }
    }
  });
  it('a plain copy (m = x;) reads "m = x puts 0 in m", never the doubled "m = 0 = 0"; a real sum still shows its working', async () => {
    const { trace, say } = await load('posn-2567m-q7');
    const copy = trace.steps.findIndex(step => step.line === 16);
    expect(say(copy)).toMatch(/^Line 16: m = x puts 0 in m\. /);
    expect(say(copy, 'th')).toMatch(/^บรรทัด 16: m = x ใส่ 0 ลงใน m /);
    for (const lesson of traceLessons) {
      const run = await lesson.trace(); const found = deriveRounds(run, lesson.table, lessonLines(lesson)); const memory = states(run);
      for (let i = 0; i < run.steps.length; i++) expect(narrate(lesson, run, found, i, 'en', memory)).not.toMatch(/ = (\S+) = \1\./);
    }
    expect(say(trace.steps.findIndex(step => step.line === 17))).toBe('Line 17: sum = 0 + 5 + 0 = 5.');
  }, 20_000);
  it('2560 Q3: the quiz "not yet" names the values in the boxes (x = 7, sum = 0), never "not 7"', async () => {
    const { lesson, trace } = await load('posn-2560-q3'); const stop = lesson.quiz[0]; const memory = states(trace);
    const before = memory[stop.at - 1];
    const values = { ...Object.fromEntries(trace.vars.map(name => [name, show(before[name])])), before: show(before[stop.var]) };
    expect(fill(stop.notYet.en, values)).toBe('Not yet. Line 9 adds the x in the box (7) to the sum in the box (0); the passes between the rows added nothing.');
    expect(show(memory[stop.at].sum)).toBe('7');
  });
  it('2567m Q1 has two example rounds, and the free-replay texts say so', async () => {
    const { lesson, trace } = await load('posn-2567m-q1');
    expect(lesson.table.example).toBe(2);
    const page = html(lesson, trace);
    expect(page).toContain('Watch rounds 1 and 2 (free)');
    expect(page).not.toContain(traceCopy.en.watchExample);
    expect(copyFor('th', lesson).pausedExample).toBe('รีเพลย์ฟรีแสดงเฉพาะสองรอบตัวอย่าง คำใบ้ที่ 1 จะเปิดเพิ่ม');
    expect(copyFor('en', lesson).diffBlank).toMatch(/^Your working space is empty after the two example rounds\./);
  });
  it('2567m Q1 (102 rounds, room for 16): the recap compares only the rounds the sheet holds and says how many the loop ran', async () => {
    const { lesson, trace, grid } = await load('posn-2567m-q1');
    expect([grid.length, lesson.table.maxRows]).toEqual([102, 16]);
    const answer = lines(trace.stdout, lesson.spacing).join('\n');
    const handIn = (rows: string[][], locale: 'en' | 'th' = 'en') => {
      const sheet: Worksheet = { v: 1, answer, rows, last: { answer, rows }, trap: 'ok', watched: true };
      return html(lesson, trace, { locale, initialCompleted: true, initialAttempts: 1, initialCode: serializeWorksheet(sheet) });
    };
    const full = grid.slice(lesson.table.example, lesson.table.maxRows);
    expect(handIn(full)).toContain('Your paper vs the computer’s first 16 rounds: 16 of 16 match. The loop ran 102 rounds in all.');
    expect(handIn(full, 'th')).toContain('กระดาษเทียบกับ 16 รอบแรกของคอมพิวเตอร์: ตรงกัน 16 จาก 16 รอบ ลูปวนทั้งหมด 102 รอบ');
    expect(handIn(full)).not.toContain('of 102');
    // Three learner rows after the two examples: 5 of the 16 match.
    expect(handIn(full.slice(0, 3))).toContain(fill(traceCopy.en.paperVsComputerPart, { same: 5, rows: 16, total: 102 }));
    // A loop that fits its sheet keeps the plain wording (2564 Q6: 33 rows, room for 40).
    const q6 = await load('posn-2564-q6');
    const rows = q6.grid.slice(q6.lesson.table.example);
    const q6answer = lines(q6.trace.stdout, q6.lesson.spacing).join('\n');
    const sheet: Worksheet = { v: 1, answer: q6answer, rows, last: { answer: q6answer, rows }, trap: 'ok', watched: true };
    const page = html(q6.lesson, q6.trace, { initialCompleted: true, initialAttempts: 1, initialCode: serializeWorksheet(sheet) });
    expect(page).toContain(fill(copyFor('en', q6.lesson).paperVsComputer, { same: 33, rows: 33 }));
  });
});

describe('P3.1 stage 2: 2566 end-of-camp Q6 (E15 sequential loops)', () => {
  it('the totals written into the worked answer are the compiled run’s, in English and Thai', async () => {
    const lesson = traceLessons.find(entry => entry.id === 'posn-2566e-q6')!; const trace = await lesson.trace(); const memory = states(trace);
    // Where a loop has just ended (its FALSE check), and where a line's assignment has just run.
    const ended = (line: number) => trace.steps.findIndex(step => step.kind === 'cond' && step.line === line && step.cond === false);
    const after = (line: number) => trace.steps.findIndex(step => step.kind === 'assign' && step.line === line);
    const value = (at: number, name: string) => show(memory[at][name]);
    const [first, second, third] = [4, 6, 10].map(line => Number(value(ended(line), 'sum')));
    const i = value(after(8), 'i'); const total = value(after(12), 'sum');
    // Each number with the words that say what it is (Relief's 19:49 P3: a bare number matched anywhere).
    const j = value(after(9), 'j'); const y = value(ended(10), 'y'); const stop = value(ended(6), 'y');
    const phrases = {
      en: [`4 = ${first} to sum`, `18 = ${second - first}, so sum is ${second}`, `it stops when y is ${stop}`, `line 8 puts that ${i} in i`,
        `line 9 puts ${j} in j`, `2 = ${third - second}, so sum is ${third}`, `y leaves it at ${y}`, `${third} + ${i} = ${total}`],
      th: [`4 = ${first} เข้า sum`, `18 = ${second - first} ค่าของ sum จึงเป็น ${second}`, `ลูปหยุดเมื่อ y เป็น ${stop}`, `บรรทัด 8 ใส่ ${i} นั้นลงใน i`,
        `บรรทัด 9 ใส่ ${j} ลงใน j`, `2 = ${third - second} ค่าของ sum จึงเป็น ${third}`, `y ออกจากลูปด้วยค่า ${y}`, `${third} + ${i} = ${total}`],
    };
    for (const locale of ['en', 'th'] as const) for (const phrase of phrases[locale]) expect(lesson.worked[locale]).toContain(phrase);
    // The first printed total is half the answer: no hint states it (the guard's total, 55, is checked in trace-data).
    for (const hint of lesson.hints) for (const locale of ['en', 'th'] as const) expect(hint[locale]).not.toMatch(word(total));
    // Line 12 adds the y that ended the loop on line 6 (line 8 copied it into i), and line 14 prints that sum first.
    expect(i).toBe(value(ended(6), 'y'));
    expect(lines(trace.stdout)[0].startsWith(`SUM = ${total} `)).toBe(true);
  });
  it('row 22 (k = 0) keeps the 0 that line 15 wrote between the loops: a wrong or blank sum there stops the replay before line 15', async () => {
    // Relief 19:49 P2: the pause was round.start + 1, after line 15 had run, so hint 1's replay showed the reset.
    const lesson = traceLessons.find(entry => entry.id === 'posn-2566e-q6')!; const trace = await lesson.trace(); const memory = states(trace);
    const rounds = deriveRounds(trace, lesson.table, lessonLines(lesson));
    const r = rounds.rows.findIndex(round => round.loop === 3); const row = rounds.rows[r];
    const c = lesson.table.columns.findIndex(column => column.id === 'sum');
    const reset = trace.steps.findIndex(step => step.line === 15);
    // The pass adds k = 0, so the row writes nothing new: its sum is line 15's 0, written after the row before ended.
    expect(reset).toBeGreaterThan(rounds.rows[r - 1].end);
    expect(row.cells.sum).toEqual({ value: show(memory[reset].sum), revealAt: row.end, pauseAt: reset });
    const grid = rounds.rows.map(round => lesson.table.columns.map(column => round.cells[column.id]?.value ?? ''));
    const answer = lines(trace.stdout).join('\n');
    const edit = (value: string) => grid.map((cells, k) => (k === r ? cells.map((cell, j) => (j === c ? value : cell)) : cells));
    // The "no reset" misreading writes the sum from before line 15 there: the replay stops with that value still in the box.
    const before = show(memory[reset - 1].sum);
    expect(paperLimit(trace, rounds, lesson.table, edit(before), answer)).toEqual({ limit: reset, pause: { kind: 'wrong', round: r, col: c, mine: before } });
    expect(paperLimit(trace, rounds, lesson.table, edit(''), answer)).toEqual({ limit: reset, pause: { kind: 'empty', round: r, col: c } });
    // A row that keeps the row before's value still pauses at its start + 1 (row 2, x = 0, adds 0 to -1).
    expect(rounds.rows[1].cells.sum.pauseAt).toBe(rounds.rows[1].start + 1);
  });
  it('a first SUM that differs stops the replay before line 12 changes sum between the loops, not at the printf (Relief 22:29 P2)', async () => {
    const lesson = traceLessons.find(entry => entry.id === 'posn-2566e-q6')!; const trace = await lesson.trace(); const memory = states(trace);
    const rounds = deriveRounds(trace, lesson.table, lessonLines(lesson));
    const grid = rounds.rows.map(round => lesson.table.columns.map(column => round.cells[column.id]?.value ?? ''));
    const right = lines(trace.stdout).join('\n');
    expect(paperLimit(trace, rounds, lesson.table, grid, right)).toEqual({ limit: trace.steps.length, pause: null });
    const line12 = trace.steps.findIndex(step => step.line === 12);
    const printf = (line: number) => trace.steps.findIndex(step => step.kind === 'out' && step.line === line);
    // Line 12 (sum = sum + i) and line 13 run after the loop on line 10 ends, before line 14 prints the first SUM.
    expect(line12).toBeGreaterThan(rounds.rows.filter(round => round.loop === 2).at(-1)!.end);
    expect(line12).toBeLessThan(printf(14));
    const total = show(memory[line12].sum);
    // Relief's trap answers: with the rows right, each stops just before line 12, where sum is still the last row's.
    // The card names line 14, the printf whose text differs, not line 12 where the replay stops (Relief's 23:52 P2 1).
    const ctx = (locale: 'en' | 'th'): Ctx => ({ id: lesson.id, locale, t: copyFor(locale, lesson), lesson, trace, rounds, memory, code: lessonLines(lesson) });
    for (const first of ['207', '268', '189']) {
      const found = paperLimit(trace, rounds, lesson.table, grid, right.replace(`SUM = ${total} `, `SUM = ${first} `));
      expect(found).toEqual({ limit: line12, pause: { kind: 'output', line: 14, early: true } });
      expect(diffText(ctx('en'), found.pause!, found.limit)).toBe('Your working space matches the computer. Now check your answer: is it exactly what line 14 prints?');
      expect(diffText(ctx('th'), found.pause!, found.limit)).toBe('พื้นที่ทดตรงกับคอมพิวเตอร์แล้ว ลองตรวจคำตอบอีกครั้ง: ตรงกับที่บรรทัด 14 พิมพ์ทุกตัวอักษรไหม?');
    }
    expect(show(memory[line12 - 1].sum)).toBe(grid.filter((_, r) => rounds.rows[r].loop === 2).at(-1)![3]);
    // A slip in the second SUM still stops at its own printf: nothing between the last loop and it writes sum.
    expect(paperLimit(trace, rounds, lesson.table, grid, right.replace(/SUM = 55$/, 'SUM = 56'))).toEqual({ limit: printf(18), pause: { kind: 'output', line: 18 } });
  });
  it('2565 Q3: a last line that differs stops before the passes after the last row write ch3 again (Relief 23:52 P2 3)', async () => {
    const lesson = traceLessons.find(entry => entry.id === 'posn-2565-q3')!; const trace = await lesson.trace(); const memory = states(trace);
    const rounds = deriveRounds(trace, lesson.table, lessonLines(lesson));
    const grid = rounds.rows.map(round => lesson.table.columns.map(column => round.cells[column.id]?.value ?? ''));
    const want = lines(trace.stdout); const last = rounds.rows.at(-1)!;
    // After the last row (x = 25, y = 25) the pass of x = 25 counts y down to 1 outside every row: line 12 first runs at
    // y = 24. Without the guard rule the replay played those 24 passes up to line 20 (step 3862).
    const first = trace.steps.findIndex((step, k) => k > last.end && (step.set?.ch3 || step.set?.ch4));
    const line20 = trace.steps.findIndex(step => step.kind === 'out' && step.line === 20);
    expect([first, trace.steps[first].line, show(memory[first].y), line20]).toEqual([3741, 12, '24', 3862]);
    for (const answer of [[...want.slice(0, -1), 'Char = Y   Z'].join('\n'), want.slice(0, -1).join('\n')]) {
      expect(paperLimit(trace, rounds, lesson.table, grid, answer)).toEqual({ limit: first, pause: { kind: 'output', line: 20, early: true } });
    }
    // There memory holds the last row's ch3 and ch4, which the paper has; nothing after the row has run yet.
    expect([show(memory[first - 1].ch3), show(memory[first - 1].ch4)]).toEqual([last.cells.ch3.value, last.cells.ch4.value]);
    // A line that differs inside a row (line 16 in row 2) still stops at its own print.
    const print = trace.steps.findIndex((step, k) => k >= rounds.rows[1].start && step.kind === 'out' && step.line === 16);
    expect(paperLimit(trace, rounds, lesson.table, grid, want.map((line, k) => (k === 1 ? `${line}x` : line)).join('\n'))).toEqual({ limit: print, pause: { kind: 'output', line: 16 } });
  });
  it('2565 Q3: rows 1-6 and a row 7 the computer never makes keep the extra-row card, whatever the last line says (Relief 01:40 P2)', async () => {
    const lesson = traceLessons.find(entry => entry.id === 'posn-2565-q3')!; const trace = await lesson.trace(); const memory = states(trace);
    const rounds = deriveRounds(trace, lesson.table, lessonLines(lesson));
    const grid = rounds.rows.map(round => lesson.table.columns.map(column => round.cells[column.id]?.value ?? ''));
    const want = lines(trace.stdout); const paper = [...grid, ['26', '24', 'B', 'Z']];
    const ctx = (locale: 'en' | 'th'): Ctx => ({ id: lesson.id, locale, t: copyFor(locale, lesson), lesson, trace, rounds, memory, code: lessonLines(lesson) });
    // The exit (x = 26 on line 7) comes after x = 25's passes outside every row: the extra row stops before the first of
    // them writes ch3 (3741), as an output stop does, and wins the tie with the last line's own stop.
    expect([rounds.exit!.at, trace.steps[rounds.exit!.at].line]).toEqual([3861, 7]);
    for (const answer of [want.join('\n'), [...want.slice(0, -1), 'Char = Y   Z'].join('\n'), want.slice(0, -1).join('\n')]) {
      const found = paperLimit(trace, rounds, lesson.table, paper, answer);
      expect(found).toEqual({ limit: 3741, pause: { kind: 'extra', round: 6, line: 7, early: true } });
      // The card names row 7 and the check on line 7, not line 12 where the replay stops.
      const [en, th] = [diffText(ctx('en'), found.pause!, found.limit), diffText(ctx('th'), found.pause!, found.limit)];
      expect([/\brow 7\b/.test(en), en.includes('check on line 7.'), en.includes('12')]).toEqual([true, true, false]);
      expect([th.includes('แถวที่ 7'), th.includes('7'), th.includes('12')]).toEqual([true, true, false]);
      // Hint 2 plays through the row before the slip, row 5 (the last round it may show), not only row 3.
      expect(hintLimit(trace, rounds, lesson.table, { hints: 2, last: { answer, rows: paper.slice(lesson.table.example) } })).toBe(hintLimit(trace, rounds, lesson.table, { hints: 2, last: { answer, rows: grid.slice(lesson.table.example, 5) } }));
    }
  });
});

describe('P3.1 stage 2b: the sets questions (E16)', () => {
  const sets = traceLessons.filter((lesson): lesson is TraceLesson & { answer: SetsAnswer } => lesson.answer?.kind === 'sets');
  it('a right answer written with curly quotes, as a phone types them, passes in both sets lessons (Relief 01:40 P3)', async () => {
    for (const lesson of sets) {
      const trace = await lesson.trace(); const checks = answerChecks(lesson, trace);
      const curly = expectedSets(lesson.answer, trace).map(set => `{${set.map(member => `‘${member}’`).join(', ')}}`).join('\n');
      expect(checks.every(check => check.test(curly)), lesson.id).toBe(true);
    }
  });
  it('two lessons ask for sets, with the sets and parts as printed on the papers', () => {
    expect(sets.map(lesson => [lesson.id, lesson.answer])).toEqual([
      // theory2566m-unofficial.pdf page 5: "set A represents characters printed from line 6, and set B … from line 11";
      // 4.2 is printed with an en dash.
      ['posn-2566m-q4', { kind: 'sets', sets: [{ name: 'A', line: 6 }, { name: 'B', line: 11 }],
        parts: [{ label: '4.1', expr: 'A ∩ B' }, { label: '4.2', expr: 'B – A' }, { label: '4.3', expr: '(B ∩ A) ∪ B' }] }],
      // theory2567m.pdf page 5: A = line 16's letters, B = line 26's; "A ∩ B มีค่าเท่ากับ" (no part number).
      ['posn-2567m-q6', { kind: 'sets', sets: [{ name: 'A', line: 16 }, { name: 'B', line: 26 }], parts: [{ label: '', expr: 'A ∩ B' }] }],
    ]);
  });
  for (const lesson of sets) {
    it(`${lesson.id}: the right sets pass every check, the replay of a right paper plays to the end, and no hint states a set`, async () => {
      const trace = await lesson.trace(); const rounds = deriveRounds(trace, lesson.table, lessonLines(lesson));
      const want = expectedSets(lesson.answer, trace);
      const right = want.map(setText).join('\n');
      expect(answerChecks(lesson, trace).map(check => check.test(right))).toEqual(want.map(() => true));
      // The printed output itself is not the answer.
      expect(answerChecks(lesson, trace).every(check => check.test(lines(trace.stdout).join('\n')))).toBe(false);
      const grid = rounds.rows.map(round => lesson.table.columns.map(column => round.cells[column.id]?.value ?? ''));
      expect(paperLimit(trace, rounds, lesson.table, grid, right, lesson.spacing, false)).toEqual({ limit: trace.steps.length, pause: null });
      // Neither a set as written ({J, K}) nor its letters in a row (J K L): the hints lead to the sets, never give one.
      for (const hint of lesson.hints) for (const locale of ['en', 'th'] as const) for (const set of want) {
        expect(hint[locale]).not.toContain(setText(set));
        if (set.length > 1) expect(hint[locale]).not.toContain(set.join(' '));
      }
    });
  }
  it('2566m Q4: the x lists in the worked answer are the rows the compiled run made, loop by loop', async () => {
    const lesson = sets[0]; const trace = await lesson.trace(); const rounds = deriveRounds(trace, lesson.table, lessonLines(lesson));
    const xs = (loop: number) => rounds.rows.filter(round => round.loop === loop).map(round => round.cells.x.value);
    const list = (values: string[], and: string) => `${values.slice(0, -1).join(', ')} ${and} ${values.at(-1)}`;
    expect(lesson.worked.en).toContain(`for x = ${list(xs(0), 'and')}, and line 11 for x = ${list(xs(1), 'and')}`);
    expect(lesson.worked.th).toContain(`เมื่อ x = ${list(xs(0), 'และ')} ส่วนบรรทัด 11 พิมพ์เมื่อ x = ${list(xs(1), 'และ')}`);
    // "Only x = 15 is in both lists".
    expect(xs(0).filter(x => xs(1).includes(x))).toEqual(['15']);
  });
  it('no text shown before a try says which named set a part equals (Relief 22:29 P3: 2566m Q4’s note prompt said (B ∩ A) ∪ B is B)', async () => {
    for (const lesson of sets) {
      const trace = await lesson.trace(); const named = namedSets(lesson.answer, trace); const want = expectedSets(lesson.answer, trace);
      const before = [lesson.prompt, lesson.predict, lesson.notePrompt, ...lesson.hints, ...Object.values(lesson.lineNotes).filter(Boolean) as Copy[],
        ...lesson.quiz.flatMap(stop => [stop.prompt, stop.notYet]), ...Object.values(lesson.copy ?? {}) as Copy[]];
      lesson.answer.parts.forEach((part, k) => {
        for (const [name, set] of Object.entries(named)) {
          if (setText(set) !== setText(want[k]) || part.expr === name) continue;
          const says = new RegExp(`${part.expr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^.?]{0,40}(?:same set as|is|=|เซตเดียวกับ|คือ|เป็น)\\s*${name}(?![\\w])`);
          for (const copy of before) for (const locale of ['en', 'th'] as const) expect(copy[locale], `${lesson.id} ${part.expr}`).not.toMatch(says);
        }
      });
    }
  });
  it('x filled in and every letter blank: the replay stops before the first letter the paper lacks shows (Relief 22:29 P2; 23:52 P2 2: 2567m Q6 at 13, 2566m Q4 at 20)', async () => {
    // 2566m Q4 prints 'B'+x, which no variable holds: it stops at the first print of the first row the learner writes.
    // 2567m Q6 prints ch1, and line 17 of row 2 (x = 5) already makes it row 3's letter: it stops before that step.
    for (const [id, at, kind] of [['posn-2567m-q6', 13, 'assign'], ['posn-2566m-q4', 20, 'out']] as const) {
      const lesson = sets.find(entry => entry.id === id)!; const trace = await lesson.trace(); const table = lesson.table;
      const rounds = deriveRounds(trace, table, lessonLines(lesson)); const memory = states(trace);
      const grid = rounds.rows.map(round => table.columns.map(column => round.cells[column.id]?.value ?? ''));
      const blank = grid.map((row, r) => (r < table.example ? row : row.map((cell, c) => (table.columns[c].at === 'out' ? '' : cell))));
      const found = paperLimit(trace, rounds, table, blank, '', lesson.spacing, false);
      expect(found.limit).toBe(at);
      expect(found.pause).toMatchObject({ kind: 'empty', round: table.example });
      const first = rounds.rows[table.example];
      expect(trace.steps[at].kind).toBe(kind);
      if (kind === 'out') {
        expect(at).toBeGreaterThanOrEqual(first.start);
        expect(at).toBeLessThanOrEqual(first.end);
      } else {
        expect(at).toBeLessThan(first.start);
        expect([show(memory[at - 1].ch1), show(memory[at].ch1)]).toEqual(['D', first.cells.a.value]);
      }
    }
  });
});

describe('Relief’s 23:52 chain fixes: a printed value the paper lacks stays hidden', () => {
  it('printedVars reads the variable each printed column’s printf prints as it is; an expression prints none', () => {
    const found = traceLessons.flatMap(lesson => lesson.table.columns.filter(column => column.at === 'out').map(column => [`${lesson.id}:${column.id}`, printedVars(column.code)]));
    expect(Object.fromEntries(found)).toEqual({
      'posn-2566m-q4:a': [], 'posn-2566m-q4:b': [], 'posn-2567m-q6:a': ['ch1'], 'posn-2567m-q6:b': ['ch2'],
      'posn-2564-q3:letter': [], 'posn-2561-q5:p11': ['z'], 'posn-2564-q4:letter': [],
      // E19: the grids print m and dis. E20: both of 2566m Q1's grids print m.
      'posn-2566m-q2:m': ['m'], 'posn-2567m-q5:letter': ['dis'], 'posn-2567m-q9:m': ['m'],
      'posn-2566m-q1:mA': ['m'], 'posn-2566m-q1:mB': ['m'],
      // E21: 2562 Q3 prints ch, whose value the replay hides until the answer is right.
      'posn-2562-q3:letter': ['ch'],
    });
    expect(printedVars('printf("%d  %d  %d\\n",x,y,x+y);')).toEqual(['x', 'y']);
    expect(printedVars('printf("%d",(x));')).toEqual([]);
  });
  it('no state before a pause or a gate holds a value a printed cell the paper lacks prints, but one the code states', async () => {
    const leaks: string[] = [];
    for (const lesson of traceLessons) {
      const table = lesson.table; const outs = table.columns.filter(column => column.at === 'out' && printedVars(column.code).length);
      if (!outs.length) continue;
      const trace = await lesson.trace(); const memory = states(trace); const rounds = deriveRounds(trace, table, lessonLines(lesson));
      const grid = rounds.rows.map(round => table.columns.map(column => round.cells[column.id]?.value ?? ''));
      const answerIsPrinted = !lesson.answer; const answer = answerIsPrinted ? lines(trace.stdout).join('\n') : '';
      // Each printed cell past the examples: its row, its first print there, and the column's print in the row before.
      const cells = rounds.rows.flatMap((round, r) => (r < table.example ? [] : outs.filter(column => round.cells[column.id]).map(column => ({
        r, column,
        print: trace.steps.findIndex((step, k) => k >= round.start && k <= round.end && step.kind === 'out' && step.line === column.line),
        floor: rounds.rows.slice(0, r).reverse().find(other => other.cells[column.id])?.cells[column.id].revealAt ?? -1,
      }))));
      // A step after the column's print in the row before and before the limit (and the print) that shows the value the
      // variable prints next: a state that holds it (unless the row before printed it too), or a write of it, whose
      // narration says it.
      const shown = (limit: number, which: typeof cells) => which.flatMap(({ r, column, print, floor }) => printedVars(column.code).flatMap(name => {
        const value = show(memory[print][name]); const known = floor >= 0 && show(memory[floor][name]) === value;
        const wrote = (k: number) => trace.steps[k].set?.[name] !== undefined && show(trace.steps[k].set![name]) === value;
        const at = range(Math.min(limit, print)).find(k => k > floor && ((!known && show(memory[k][name]) === value) || wrote(k)));
        return at === undefined ? [] : [`${lesson.id} row ${r + 1} ${column.id}: ${name} = ${value} from step ${at}`];
      }));
      for (const cell of cells) {
        // The paper with that cell blank, then the paper cut before its row.
        const c = table.columns.indexOf(cell.column);
        const blank = grid.map((row, k) => (k === cell.r ? row.map((value, j) => (j === c ? '' : value)) : row));
        leaks.push(...shown(paperLimit(trace, rounds, table, blank, answer, lesson.spacing, answerIsPrinted).limit, [cell]));
        leaks.push(...shown(paperLimit(trace, rounds, table, grid.slice(0, cell.r), answer, lesson.spacing, answerIsPrinted).limit, cells.filter(other => other.r >= cell.r)));
      }
      // The free and hint gates, alone and with a paper cut before each row; only the prints a gate has not played count.
      for (const hints of [0, 1, 2]) {
        const alone = hintLimit(trace, rounds, table, { hints, last: null });
        leaks.push(...shown(alone, cells.filter(cell => cell.print >= alone)));
        for (let r = table.example; r <= grid.length; r++) {
          const gate = replayLimit(trace, rounds, table, { passed: false, revealed: false, hints, last: { answer, rows: grid.slice(table.example, r) }, answerIsPrinted }).limit;
          leaks.push(...shown(gate, cells.filter(cell => cell.print >= gate)));
        }
      }
    }
    // The one exception is a value the code states: 2567m Q6's char ch2 = 'Z'; (line 10, step 1), row 17's letter.
    expect([...new Set(leaks)]).toEqual(['posn-2567m-q6 row 17 b: ch2 = Z from step 1']);
  });
  it('a value the code states, or the row before printed, pauses at the print: 2567m Q6’s first B letter, and a made trace', async () => {
    const q6 = traceLessons.find(entry => entry.id === 'posn-2567m-q6')!; const trace = await q6.trace();
    const rounds = deriveRounds(trace, q6.table, lessonLines(q6)); const row = rounds.rows[16];
    // Row 17 prints ch2 = 'Z' from char ch2 = 'Z'; so the pause stays at the print, and hint 2 for a slip in row 16
    // still plays it (looking back to step 1 would have cut every gate there).
    expect(row.loop).toBe(1);
    expect(row.cells.b.pauseAt).toBe(trace.steps.findIndex(step => step.kind === 'out' && step.line === 26));
    expect(opens(row)).toBe(row.start);
    // A made trace (not a lesson): m = 3 + 4; before for (x = 0; x < 3; x++) printf("%d ", m);. Each row prints m,
    // which no step changes after row 1's print: rows 2 and 3 pause at their print, not at line 2.
    const code = ['int x, m;', 'm = 3 + 4;', 'for (x = 0; x < 3; x++)', '    printf("%d ", m);'];
    const int = (v: number) => ({ t: 'int' as const, v });
    const pass = (x: number): CompiledTrace['steps'] => [
      { line: 3, hl: [12, 17], kind: 'cond', cond: true }, { line: 4, hl: [4, 21], kind: 'out', out: '7 ' }, { line: 3, hl: [19, 22], kind: 'update', set: { x: int(x + 1) } },
    ];
    const made = {
      ...trace, stdout: '7 7 7 ',
      steps: [
        { line: 1, hl: [0, 9], kind: 'decl', set: { x: int(0), m: int(0) } }, { line: 2, hl: [0, 9], kind: 'assign', set: { m: int(7) } },
        { line: 3, hl: [5, 10], kind: 'init', set: { x: int(0) } }, ...pass(0), ...pass(1), ...pass(2), { line: 3, hl: [12, 17], kind: 'cond', cond: false },
      ],
    } as CompiledTrace;
    const table = { round: { line: 3, hl: 'x < 3', var: 'x' }, example: 1, startRows: 3, maxRows: 5,
      columns: [{ id: 'x', var: 'x', line: 3, code: 'x', at: 'start', guide: '' }, { id: 'p', var: '', line: 4, code: 'printf("%d ", m);', at: 'out', guide: '' }] } as TraceLesson['table'];
    const made3 = deriveRounds(made, table, code);
    expect(made3.rows.map(round => [round.cells.p.value, round.cells.p.revealAt, round.cells.p.pauseAt])).toEqual([['7', 4, 1], ['7', 7, 7], ['7', 10, 10]]);
    // When a pass changes m (here row 2's x++ step also sets m to 8), row 3 pauses at that write.
    const also = (at: number, v: number) => ({ ...made, steps: made.steps.map((step, i) => (i === at ? { ...step, set: { ...step.set, m: int(v) } } : step)) } as CompiledTrace);
    expect(deriveRounds(also(8, 8), table, code).rows[2].cells.p.pauseAt).toBe(8);
    // A step that writes the same 7 again (row 1's x++) would say it in its narration: row 2 pauses there.
    expect(deriveRounds(also(5, 7), table, code).rows.map(round => round.cells.p.pauseAt)).toEqual([1, 5, 10]);
    // Line 2 as the declaration int m = 7; states the value, so the first print pauses at the print, or before a later
    // write of it. As the assignment m = 7; it does not: whether an assignment runs is for the learner to trace (2566m
    // Q1's m = 0; on line 17 runs only when m > 5).
    const stated = ['int x;', 'int m = 7;', ...code.slice(2)];
    const declared = (trace: CompiledTrace) => ({ ...trace, steps: trace.steps.map((step, i) => (i === 1 ? { ...step, kind: 'decl', hl: [0, 10] } : step)) } as CompiledTrace);
    expect(deriveRounds(declared(made), table, stated).rows[0].cells.p.pauseAt).toBe(4);
    expect(deriveRounds(declared(also(2, 7)), table, stated).rows[0].cells.p.pauseAt).toBe(2);
    expect(deriveRounds(made, table, ['int x;', 'm = 7;', ...code.slice(2)]).rows[0].cells.p.pauseAt).toBe(1);
  });
});

describe('P3.1 stage 2c: the box questions (E17)', () => {
  const find = (id: string) => traceLessons.find(lesson => lesson.id === id)!;
  const load = async (id: string) => {
    const lesson = find(id); const trace = await lesson.trace(); const code = lessonLines(lesson);
    const rounds = deriveRounds(trace, lesson.table, code); const memory = states(trace);
    const grid = rounds.rows.map(round => lesson.table.columns.map(column => round.cells[column.id]?.value ?? ''));
    return { lesson, trace, code, rounds, memory, grid };
  };
  const boxes = traceLessons.filter(lesson => lesson.blank);
  const render = (lesson: TraceLesson, trace: CompiledTrace, extra: Partial<TracePlaygroundProps> = {}) =>
    renderToStaticMarkup(createElement(TracePlayground, { lesson, locale: 'en', trace, ...extra }));
  it('three lessons print a box, as their papers do: two ask for its value, one for the sum a line prints', () => {
    expect(boxes.map(lesson => [lesson.id, lesson.blank, lesson.answer])).toEqual([
      // The Thai original of theory2566m Q3 (2566 posncom66.pdf page 4): "y = □;" for the line from the graph.
      ['posn-2566m-q3', { line: 6, text: '3*x - 5' }, { kind: 'printed-sum', line: 7 }],
      // theory2567m.pdf page 3: "for(x=0; x< □ ; x++)"; page 2: "for (m = -2; m < □; m++)".
      ['posn-2567m-q4', { line: 12, text: '17' }, { kind: 'blank' }],
      ['posn-2567m-q3', { line: 12, text: '48' }, { kind: 'blank' }],
      // Stage 3c, page 7: "for(y = 2; y <= □; y++)", the inner loop's bound.
      ['posn-2567m-q8', { line: 12, text: '12' }, { kind: 'blank' }],
    ]);
  });
  it('no replay-only text states a number answer: the quizzes as the replay fills them, and the line notes (Relief 01:03 P3)', async () => {
    // A line reference is not the answer, even when the number is the same (2567m Q8's 12 is also line 12).
    const refs = (text: string) => text.replace(/\b[Ll]ines? \d+(?:\s*(?:–|-|to|and|or)\s*\d+)*/g, '').replace(/บรรทัด(?:ที่)?\s*\d+(?:\s*(?:–|-|ถึง|และ|หรือ)\s*\d+)*/g, '');
    let checked = 0;
    for (const lesson of traceLessons) {
      const trace = await lesson.trace(); const value = numberAnswer(lesson, trace);
      if (value === null) continue;
      checked++;
      // The answer as a number of its own: a full stop after it ends a sentence ("… is 12."), unless a digit follows
      // (a decimal), and so does one before it (Relief's 08:28 P3).
      const memory = states(trace); const said = new RegExp(`(?<!\\w|\\d\\.)${value}(?!\\w|\\.\\d)`);
      const texts: string[] = [];
      for (const quiz of lesson.quiz) {
        // As ReplayDialog fills them: every variable as it is before the quiz's step, and {before}.
        const before = memory[quiz.at - 1] ?? {};
        const values = { ...Object.fromEntries(trace.vars.map(name => [name, show(before[name])])), before: show(before[quiz.var]) };
        for (const locale of ['en', 'th'] as const) texts.push(...[quiz.prompt, quiz.why, quiz.notYet].map(copy => fill(copy[locale], values)));
      }
      for (const note of Object.values(lesson.lineNotes ?? {})) if (note) texts.push(note.en, note.th);
      // The lesson's own sentence for its declarations plays in the replay too.
      if (lesson.narration.decl) texts.push(lesson.narration.decl.en, lesson.narration.decl.th);
      for (const text of texts) expect(refs(text), `${lesson.id}: ${text.slice(0, 80)}`).not.toMatch(said);
    }
    // 2567m Q3, Q4 and Q8 (a box) and 2566m Q3 (a printed sum).
    expect(checked).toBe(4);
    // The rule finds a sentence-final answer and keeps a decimal or a line number apart.
    const twelve = /(?<!\w|\d\.)12(?!\w|\.\d)/;
    expect(['so □ is 12.', 'Line 12 runs.', 'x is 1.12', 'it is 12.5'].map(text => twelve.test(text.replace(/\bLine \d+/, '')))).toEqual([true, false, false, false]);
  });
  it('no gate or paper replay shows a box’s value in the variable its check compares (Relief 01:03 P2)', async () => {
    for (const id of ['posn-2567m-q3', 'posn-2567m-q4', 'posn-2567m-q8']) {
      const { lesson, trace, code, rounds, memory, grid } = await load(id); const table = lesson.table; const stop = boxStop(lesson, trace);
      const value = lesson.blank!.text;
      const name = code[lesson.blank!.line - 1].match(new RegExp(`(\\w+)\\s*(?:<=|<|>=|>|==|!=)\\s*${value}\\b`))![1];
      // The papers: right, cut before each row, and wrong in each row's last cell; the gates: hints 0-2, alone and with each.
      const papers = [grid, ...grid.map((_, r) => grid.slice(0, r)), ...grid.map((_, r) => grid.map((row, k) => (k === r ? [...row.slice(0, -1), '999'] : row)))];
      const limits = [0, 1, 2].map(hints => hintLimit(trace, rounds, table, { hints, last: null, boxAt: stop }));
      for (const paper of papers) {
        limits.push(paperLimit(trace, rounds, table, paper, '', lesson.spacing, false, stop).limit);
        for (const hints of [1, 2]) limits.push(replayLimit(trace, rounds, table, { passed: false, revealed: false, hints, last: { answer: '0', rows: paper.slice(table.example) }, answerIsPrinted: false, boxAt: stop }).limit);
      }
      const first = range(Math.max(...limits)).find(k => show(memory[k][name]) === value);
      expect(first, `${id}: ${name} = ${value}`).toBe(undefined);
    }
  });
  it('a box’s value is the bound whose check ends the loop, and the runs print the results the questions state', async () => {
    for (const id of ['posn-2567m-q3', 'posn-2567m-q4']) {
      const { lesson, trace, rounds } = await load(id);
      expect(rounds.exit!.value).toBe(lesson.blank!.text);
      // The replay stops before the box's last TRUE check, the one before the exit: the exit and the pass before it
      // would both give the value away (Relief's 22:29 P2).
      const checks = trace.steps.flatMap((step, i) => (step.kind === 'cond' && step.line === lesson.blank!.line ? [i] : []));
      expect(checks.at(-1)).toBe(rounds.exit!.at);
      expect(boxStop(lesson, trace)).toBe(checks.at(-2));
    }
    expect((await find('posn-2567m-q3').trace()).stdout).toBe('Sum = 999\n');
    expect(lines((await find('posn-2567m-q4').trace()).stdout)[0].endsWith(' Ans = 2584')).toBe(true);
    // 2566m Q3: line 7 prints each row's y, and the answer is their sum.
    const { lesson, trace, grid } = await load('posn-2566m-q3');
    expect(printedNumbers(trace, 7)).toEqual(grid.map(row => Number(row[1])));
    expect(numberAnswer(lesson, trace)).toBe(91);
  });
  it('the numbers typed into the worked answers are the compiled runs’', async () => {
    // 2567m Q3: row 1 is m = 1 with sum 8 and the new x 1; the last pass is m = 47 and brings sum to 999.
    const q3 = await load('posn-2567m-q3');
    expect(q3.grid[0]).toEqual(['1', '8', '1']);
    const passes = q3.trace.steps.flatMap((step, i) => (step.kind === 'cond' && step.line === 12 && step.cond ? [i] : []));
    expect(show(q3.memory[passes.at(-1)!].m)).toBe('47');
    expect(show(q3.memory[q3.rounds.exit!.at].sum)).toBe('999');
    const facts = traceFacts(q3.trace, q3.rounds, q3.lesson.table);
    expect(Number(facts.total) + Number(facts.last)).toBe(999);
    for (const phrase of ['sum is 8 when x becomes 1', 'One more pass, m = 47', 'true for m = 47']) expect(q3.lesson.worked.en).toContain(phrase);
    for (const phrase of ['sum จึงเป็น 8 ตอนที่ x เปลี่ยนเป็น 1', 'คือ m = 47', 'เป็นจริงเมื่อ m = 47']) expect(q3.lesson.worked.th).toContain(phrase);
    // 2566m Q3: "when x is 3, y is 4" is row 1.
    const s3 = await load('posn-2566m-q3');
    expect(s3.grid[0]).toEqual(['3', '4']);
    expect(s3.lesson.worked.en).toContain('when x is 3, y is 4');
    expect(s3.lesson.worked.th).toContain('เมื่อ x เป็น 3 ค่าของ y เป็น 4');
  });
  for (const lesson of boxes) {
    it(`${lesson.id}: the box hides its text everywhere before the answer: code, narration, lamp and page, in English and Thai`, async () => {
      const { trace, code } = await load(lesson.id);
      // Every part of the compiled code that holds the box, as it would read unboxed ("m < 48", "y = 3*x - 5;").
      const at = code[lesson.blank!.line - 1].indexOf(lesson.blank!.text);
      const hidden = [...new Set(trace.steps.filter(step => step.line === lesson.blank!.line && step.hl[0] <= at && step.hl[1] > at).map(step => code[step.line - 1].slice(step.hl[0], step.hl[1]).replace(/;$/, '')))];
      expect(hidden.length).toBeGreaterThan(0);
      const shown = boxed(lesson, trace); const shownCode = lessonLines(shown.lesson);
      const rounds = deriveRounds(shown.trace, shown.lesson.table, shownCode); const memory = states(shown.trace);
      expect(rounds).toEqual(deriveRounds(trace, lesson.table, code));
      expect(shownCode[lesson.blank!.line - 1]).toContain(BOX);
      for (const locale of ['en', 'th'] as const) {
        for (let i = 0; i < trace.steps.length; i++) {
          const texts = [narrate(shown.lesson, shown.trace, rounds, i, locale, memory), checkLamp(shown.lesson, shown.trace, rounds, i + 1, locale, memory)?.text ?? ''];
          for (const text of texts) for (const part of hidden) expect(text).not.toContain(part);
        }
        // Up to hint 1: hint 2's math is the full solution and may give the box (the Owner, 3 Oct). The math writes × and
        // −, so the page is read as C writes it, spaces aside: "y = 3 × x − 5" is y = 3*x - 5 (Relief's 11:42 P3).
        const asC = (text: string) => text.replace(/×/g, '*').replace(/[−–]/g, '-').replace(/\s+/g, '');
        // The box's text alone too, as C writes it and without its * ("3*x-5", "3x-5"), and each product in it ("3*x",
        // "3x"), which would give the slope (Relief's 13:20 P3).
        const box = asC(lesson.blank!.text);
        const alone = /[A-Za-z]/.test(box) ? [...new Set([box, box.replace(/\*/g, ''), ...(box.match(/\d+\*?[A-Za-z]\w*/g) ?? []).flatMap(term => [term, term.replace('*', '')])])] : [];
        for (const page of [render(lesson, trace, { locale }), render(lesson, trace, { locale, initialHints: 1 })]) {
          for (const part of [...hidden.map(asC), ...alone]) expect(asC(decode(page)), part).not.toContain(part);
          expect(page).toContain('<span class="trace-box">');
        }
        if (lesson.id === 'posn-2566m-q3') expect(alone).toEqual(['3*x-5', '3x-5', '3*x', '3x']);
        // The replay's quizzes too, filled as the replay fills them (Relief's 22:29 P3: 2566m Q3's said "y = 3*x - 5"
        // at hint 1), and an expression in the box on its own.
        const parts = [...hidden, ...(/[A-Za-z]/.test(lesson.blank!.text) ? [lesson.blank!.text] : [])];
        for (const stop of lesson.quiz) {
          const before = memory[stop.at - 1];
          const values = { ...Object.fromEntries(trace.vars.map(name => [name, show(before[name])])), before: show(before[stop.var]) };
          for (const copy of [stop.prompt, stop.why, stop.notYet]) for (const part of parts) expect(fill(copy[locale], values)).not.toContain(part);
        }
      }
    });
  }
  it('2567m Q3: the free and hint-1 replays, and a missing row, stop before line 14 adds the sum that the next row holds (Relief 22:29 P3)', async () => {
    const { lesson, trace, rounds, memory, grid } = await load('posn-2567m-q3');
    const c = lesson.table.columns.findIndex(column => column.id === 'sum');
    const free = replayLimit(trace, rounds, lesson.table, { passed: false, revealed: false, hints: 0, last: null }).limit;
    const hint1 = hintLimit(trace, rounds, lesson.table, { hints: 1, last: null });
    for (const [limit, r] of [[free, 1], [hint1, 2]] as const) {
      // Line 14 runs before the row's check on line 15 and writes the sum row r holds: the gate is that step.
      expect(limit).toBeLessThan(rounds.rows[r].start);
      expect(trace.steps[limit].line).toBe(14);
      expect(show(memory[limit].sum)).toBe(grid[r][c]);
      expect(show(memory[limit - 1].sum)).not.toBe(grid[r][c]);
    }
    // A paper that stops after row 2 stops the replay at the same place, before row 3's sum.
    expect(paperLimit(trace, rounds, lesson.table, grid.slice(0, 2), '', lesson.spacing, false, boxStop(lesson, trace))).toEqual({ limit: hint1, pause: { kind: 'missing', round: 2 } });
  });
  for (const id of ['posn-2567m-q3', 'posn-2567m-q4', 'posn-2567m-q8']) {
    it(`${id}: a right paper replays up to the box's last check and stops there, never showing the result; the right value passes`, async () => {
      const { lesson, trace, rounds, grid, memory } = await load(id);
      const stop = boxStop(lesson, trace);
      expect(paperLimit(trace, rounds, lesson.table, grid, '', lesson.spacing, false, stop)).toEqual({ limit: stop, pause: { kind: 'box' } });
      // At the stop the last pass has not run: the result the question states (Sum = 999, Ans = 2584, sum = 168) is not
      // in memory.
      const result = id === 'posn-2567m-q3' ? ['sum', '999'] : id === 'posn-2567m-q4' ? ['fib', '2584'] : ['sum', '168'];
      expect(show(memory[stop - 1][result[0]])).not.toBe(result[1]);
      expect(show(memory[rounds.exit!.at][result[0]])).toBe(result[1]);
      const rows = grid.slice(lesson.table.example);
      const handIn = (written: string, extra: Partial<TracePlaygroundProps> = {}) => {
        const sheet: Worksheet = { v: 1, answer: written, rows, last: { answer: written, rows }, trap: '', watched: false };
        return decode(render(lesson, trace, { initialAttempts: 1, initialCode: serializeWorksheet(sheet), ...extra }));
      };
      const wrong = String(Number(lesson.blank!.text) - 1);
      expect(handIn(wrong, { initialHints: 1 })).toContain('The replay goes no further, so that it never gives away the value in the box.');
      expect(handIn(wrong, { initialHints: 1 })).not.toContain('check with the box');
      expect(handIn(wrong)).toContain('Not yet: that is not the value in the box.');
      expect(handIn(lesson.blank!.text)).toContain('Exactly right!');
    });
  }
});

describe('P3.1 stage 3a: module 5’s output traces', () => {
  const find = (id: string) => traceLessons.find(lesson => lesson.id === id)!;
  const exam = (file: string) => readFileSync(new URL(`../exams/${file}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  it('2564 Q3 and Q4: the code is shown as printed (ch with no type); the compiled program differs only by int on line 3, and the lesson says so', () => {
    for (const id of ['posn-2564-q3', 'posn-2564-q4']) {
      const lesson = find(id); const printed = lessonLines(lesson);
      expect(printed[2]).toBe("ch = 'A';");
      // The clean program, its header comment dropped, is the printed code with "int " added on line 3.
      const clean = exam(`${id}.c`).replace(/^\/\*[\s\S]*?\*\/\n/, '').replace(/\n$/, '').split('\n');
      expect(clean).toEqual(printed.map((line, i) => (i === 2 ? `int ${line}` : line)));
      for (const locale of ['en', 'th'] as const) {
        expect(lesson.source[locale]).toContain("int ch = 'A';");
        expect(lesson.lineNotes[3]?.[locale]).toContain('int');
        expect(lesson.habits.some(habit => habit[locale].includes("int ch = 'A';"))).toBe(true);
      }
    }
  });
  it('2565 Q3: the rows are the six passes where x+y is 50, and the letters typed into the worked answer are the run’s', async () => {
    const lesson = find('posn-2565-q3'); const trace = await lesson.trace();
    const rounds = deriveRounds(trace, lesson.table, lessonLines(lesson));
    const rows = rounds.rows.map(round => lesson.table.columns.map(column => round.cells[column.id]?.value ?? ''));
    expect(rows.map(row => Number(row[0]) + Number(row[1]))).toEqual(range(6).map(() => 50));
    expect(rows.map(row => row[2])).toEqual(range(6).map(() => 'B'));
    const ch4 = rows.map(row => row[3]);
    expect(lesson.worked.en).toContain(`ch4 goes ${ch4.join(', ')}`);
    expect(lesson.worked.th).toContain(`ch4 จึงเป็น ${ch4.join(', ')}`);
    // "y%25 is 5, 4 … 0" and the last line's letters.
    expect(rows.map(row => Number(row[1]) % 25)).toEqual([5, 4, 3, 2, 1, 0]);
    expect(lines(trace.stdout).at(-1)).toBe(`Char = B   ${ch4.at(-1)}`);
    // Each row is read when line 16 prints, and each printed line is that row's ch3, two spaces, ch4.
    expect(lines(trace.stdout).slice(0, 6)).toEqual(rows.map(row => `${row[2]}  ${row[3]}`));
    // Every line that line 16 prints starts with B; the last line, line 20's, starts with "Char" (Relief's 22:29 P3).
    const by = (line: number) => trace.steps.filter(step => step.kind === 'out' && step.line === line).map(step => step.out!).join('');
    expect(lines(by(16)).every(line => line.startsWith('B'))).toBe(true);
    expect(by(20)).toMatch(/^Char = B/);
    expect(lesson.worked.en).toContain('every line that line 16 prints starts with B');
    expect(lesson.worked.th).toContain('ทุกบรรทัดที่บรรทัด 16 พิมพ์จึงขึ้นต้นด้วย B');
  });
  it('a wrong end-of-row value stops the paper replay before the line that wrote it (2565 Q3’s ch4, 2564 Q4’s i)', async () => {
    for (const [id, column, line, row, mine] of [['posn-2565-q3', 'ch4', 14, 1, 'W'], ['posn-2564-q4', 'i', 10, 1, '2']] as const) {
      const lesson = find(id); const trace = await lesson.trace(); const rounds = deriveRounds(trace, lesson.table, lessonLines(lesson));
      const grid = rounds.rows.map(round => lesson.table.columns.map(entry => round.cells[entry.id]?.value ?? ''));
      const c = lesson.table.columns.findIndex(entry => entry.id === column);
      // The last step that wrote the value, at the latest when the row ends: just before the row's check (2565 Q3: line 14
      // also runs many times between the rows) or inside the row (2564 Q4). Reverse search: the ES2022 lib has no findLast.
      let write = rounds.rows[row].end;
      while (write >= 0 && !(trace.steps[write].line === line && trace.steps[write].set?.[column])) write--;
      expect(write).toBeGreaterThan(rounds.rows[row - 1].end);
      expect(show(trace.steps[write].set![column])).toBe(grid[row][c]);
      const wrong = grid.map((cells, r) => (r === row ? cells.map((cell, k) => (k === c ? mine : cell)) : cells));
      expect(paperLimit(trace, rounds, lesson.table, wrong, lines(trace.stdout).join('\n'))).toEqual({ limit: write, pause: { kind: 'wrong', round: row, col: c, mine } });
    }
  });
  it('a text that counts the printed lines counts the output’s lines: {bands} in 2564 Q3/Q4, whose rows are the inner loop’s (Relief 22:29 P2)', async () => {
    // "prints {rounds} lines" was 20 there; the program prints 5. Every lesson, every text that counts printed lines:
    // "prints (the) {n} lines/rows", "พิมพ์ (ครบ) {n} บรรทัด/แถว" (2563 prints rows, 2566m Q5 พิมพ์ครบ), "prints one row,
    // {n} rows in all" and "พิมพ์หนึ่งแถว รวม {n} แถว" (2563 Q3), "ends after {n} rows" (2563 Q2); not a table's rows
    // (2566e Q6's "made {rounds} rows", "{rounds} แถว"). Relief's 23:52 P3: the first pattern missed four of them.
    const counts = /(?:prints|printed|พิมพ์)(?: the|ครบ)? \{(rounds|bands)\} (?:lines|rows|บรรทัด|แถว)|prints one row, \{(rounds|bands)\} rows in all|พิมพ์หนึ่งแถว รวม \{(rounds|bands)\} แถว|ends after \{(rounds|bands)\} rows/g;
    const said: string[] = [];
    for (const lesson of traceLessons) {
      const trace = await lesson.trace(); const rounds = deriveRounds(trace, lesson.table, lessonLines(lesson));
      const facts = traceFacts(trace, rounds, lesson.table);
      for (const copy of [lesson.worked, ...Object.values(lesson.recap), ...lesson.habits]) for (const locale of ['en', 'th'] as const) {
        for (const match of copy[locale].matchAll(counts)) {
          said.push(`${lesson.id} ${match[0]}`);
          expect(facts[match.slice(1).find(Boolean) as 'rounds' | 'bands'], `${lesson.id} ${match[0]}`).toBe(lines(trace.stdout).length);
        }
      }
    }
    // Relief's four, among the others.
    expect(said).toEqual(expect.arrayContaining(['posn-2563-q2 prints the {rounds} rows', 'posn-2563-q3 prints one row, {rounds} rows in all',
      'posn-2563-q3 พิมพ์หนึ่งแถว รวม {rounds} แถว', 'posn-2566m-q5 พิมพ์ครบ {bands} บรรทัด']));
    expect(said.length).toBeGreaterThanOrEqual(10);
    for (const id of ['posn-2564-q3', 'posn-2564-q4']) for (const locale of ['en', 'th'] as const) expect(find(id).worked[locale]).toContain('{bands}');
  });
  it('2561 Q5: the passes, values and printed line named in the worked answer are the run’s', async () => {
    const lesson = find('posn-2561-q5'); const trace = await lesson.trace(); const memory = states(trace);
    const trues = (line: number) => trace.steps.flatMap((step, i) => (step.kind === 'cond' && step.line === line && step.cond ? [i] : []));
    const at = (i: number, ...names: string[]) => names.map(name => show(memory[i][name])).join(' ');
    // Line 10 is true for x = 1, 3 and 5 with y = 3, and line 11 prints z each time.
    expect(trues(10).map(i => at(i, 'x', 'y'))).toEqual(['1 3', '3 3', '5 3']);
    expect(trace.steps.filter(step => step.kind === 'out' && step.line === 11).map(step => step.out!.trim())).toEqual(trues(10).map(i => at(i, 'z')));
    // Line 12 is true only for x = 4 and y = 2, where z is 6: (x+y*z)%4 is (4+2*6)%4 = 16%4 = 0; line 13 prints 4, 2, 6.
    expect(trues(12).map(i => at(i, 'x', 'y', 'z'))).toEqual(['4 2 6']);
    expect((4 + 2 * 6) % 4).toBe(0);
    expect(trace.steps.filter(step => step.kind === 'out' && step.line === 13).map(step => step.out)).toEqual(['4  2  6\n']);
    for (const phrase of ['for x = 1, 3 and 5 with y = 3', 'only for x = 4 and y = 2, where z is 6: (4+2*6)%4 = 16%4 = 0', 'prints 4, 2 and 6, two spaces apart']) expect(lesson.worked.en).toContain(phrase);
    for (const phrase of ['x = 1, 3 และ 5 กับ y = 3', 'x = 4 และ y = 2 ซึ่ง z เป็น 6: (4+2*6)%4 = 16%4 = 0']) expect(lesson.worked.th).toContain(phrase);
  });
});

describe('P3.1 stage 3b: the grid questions (E19)', () => {
  const find = (id: string) => traceLessons.find(lesson => lesson.id === id)!;
  const grids = traceLessons.filter((lesson): lesson is TraceLesson & { answer: GridAnswer } => lesson.answer?.kind === 'grid');
  const render = (lesson: TraceLesson, trace: CompiledTrace, extra: Partial<TracePlaygroundProps> = {}) =>
    renderToStaticMarkup(createElement(TracePlayground, { lesson, locale: 'en', trace, ...extra }));
  const list = (values: string[], and: string) => `${values.slice(0, -1).join(', ')} ${and} ${values.at(-1)}`;
  it('three lessons ask about the grid their program prints, with the parts as the papers print them', () => {
    expect(grids.map(lesson => [lesson.id, lesson.answer])).toEqual([
      // theory2566m-unofficial.pdf page 3: "2.1. Find the determinant of this matrix", "2.2. Find the sum of all members in
      // this matrix".
      ['posn-2566m-q2', { kind: 'grid', parts: [{ label: '2.1', ask: { of: 'det' } }, { label: '2.2', ask: { of: 'sum' } }] }],
      // theory2567m.pdf page 4: the letter in the centre of the group, and how many Ds it has (two blanks, no numbers).
      ['posn-2567m-q5', { kind: 'grid', parts: [{ label: '', ask: { of: 'centre', what: 'letter' } }, { label: '', ask: { of: 'count', text: 'D' } }] }],
      // Page 8: the determinant (one answer line).
      ['posn-2567m-q9', { kind: 'grid', parts: [{ label: '', ask: { of: 'det' } }] }],
    ]);
  });
  it('the values are computed from the printed grids: 0 and 21, F and 3, and -6', async () => {
    const values = await Promise.all(grids.map(async lesson => answerFacts(lesson, await lesson.trace())));
    expect(values).toEqual([{ part1: '0', part2: '21' }, { part1: 'F', part2: '3' }, { part1: '-6' }]);
  });
  it('the rows, sums and letters typed into the worked answers are the compiled runs’', async () => {
    // 2566m Q2: the rows, and the four numbers that are not 0.
    const q2 = find('posn-2566m-q2'); const two = printedGrid(await q2.trace());
    expect(two.map(row => row.join(' '))).toEqual(['0 0 0', '6 0 0', '4 5 6']);
    expect(two.flat().filter(cell => cell !== '0').join(' + ')).toBe('6 + 4 + 5 + 6');
    for (const phrase of ['the first row is 0 0 0', 'the second keeps only the 6 of x = 2, y = 4', 'the third is 4 5 6', '6 + 4 + 5 + 6 = {part2}']) expect(q2.worked.en).toContain(phrase);
    for (const phrase of ['แถวแรกจึงเป็น 0 0 0', 'เหลือเพียง 6 ของ x = 2, y = 4', 'แถวที่สามเป็น 4 5 6', '6 + 4 + 5 + 6 = {part2}']) expect(q2.worked.th).toContain(phrase);
    // 2567m Q9: the rows, and the expansion along the first row, each 2x2 determinant worked from them.
    const q9 = find('posn-2567m-q9'); const nine = numberGrid(printedGrid(await q9.trace()));
    expect(nine.map(row => row.join(' '))).toEqual(['1 1 1', '7 1 1', '5 6 7']);
    const [[a, b, c], [d, e, f], [g, h, i]] = nine;
    const expansion = `${a}×(${e}×${i} - ${f}×${h}) - ${b}×(${d}×${i} - ${f}×${g}) + ${c}×(${d}×${h} - ${e}×${g}) = ${a * (e * i - f * h)} - ${b * (d * i - f * g)} + ${c * (d * h - e * g)} = {part1}`;
    for (const locale of ['en', 'th'] as const) expect(q9.worked[locale]).toContain(expansion);
    for (const phrase of ['the rows are 1 1 1, then 7 1 1', 'then 5 6 7']) expect(q9.worked.en).toContain(phrase);
    expect(q9.worked.th).toContain('แถวจึงเป็น 1 1 1 แล้ว 7 1 1');
    // 2567m Q5: each row's first letter, the middle row as printed (two spaces between letters), and where the Ds are.
    const q5 = find('posn-2567m-q5'); const run = await q5.trace(); const five = printedGrid(run);
    expect(five.map(row => row[0])).toEqual(['A', 'B', 'C', 'D', 'E']);
    expect(q5.worked.en).toContain(`after the row before: ${list(five.slice(1).map(row => row[0]), 'and')}.`);
    expect(q5.worked.th).toContain(`หลังจบแถวก่อน คือ ${list(five.slice(1).map(row => row[0]), 'และ')}`);
    const middle = run.stdout.split('\n')[2].trim();
    expect(middle).toBe('C  D  F  I  M');
    expect(q5.worked.en).toContain(`The middle row is ${middle}, so the letter in the centre is {part1}.`);
    expect(q5.worked.th).toContain(`แถวกลางคือ ${middle} ตัวที่อยู่ตรงกลางจึงเป็น {part1}`);
    expect(five.flatMap((row, r) => row.flatMap((cell, k) => (cell === 'D' ? [`row ${r + 1}, letter ${k + 1}`] : [])))).toEqual(['row 1, letter 3', 'row 3, letter 2', 'row 4, letter 1']);
    expect(q5.worked.en).toContain('D is the third letter of row 1, the second of row 3 and the first of row 4');
    expect(q5.worked.th).toContain('ตัว D เป็นตัวที่สามของแถวที่ 1 ตัวที่สองของแถวที่ 3 และตัวแรกของแถวที่ 4');
  });
  it('a known slip is marked wrong: the values of the compiled misreadings, and 2567m Q9 without its minus sign', async () => {
    const marks = async (id: string, written: string) => answerChecks(find(id), await find(id).trace()).map(check => check.test(written));
    // 2566m Q2 (MSVC builds of the misreadings, scratch): line 8 never run -> sum 63; y>=0 -> 30; >= 6 -> 9. Their
    // determinants are 0 or there is none, so 2.1 cannot show them.
    for (const sum of ['63', '30', '9']) expect(await marks('posn-2566m-q2', `0\n${sum}`)).toEqual([true, false]);
    expect(await marks('posn-2566m-q2', '0\n21')).toEqual([true, true]);
    // 2567m Q9: 0 (line 17 never run; >= for >; m = x+y), 8 (m = (x+y) - m) and 6 (the sign left out).
    for (const det of ['0', '8', '6', '+6']) expect(await marks('posn-2567m-q9', det)).toEqual([false]);
    for (const det of ['-6', ' -6 ']) expect(await marks('posn-2567m-q9', det)).toEqual([true]);
    // 2567m Q5: the letter as written or in C quotes, then the count as a number.
    for (const centre of ['F', "'F'"]) expect(await marks('posn-2567m-q5', `${centre}\n3`)).toEqual([true, true]);
    expect(await marks('posn-2567m-q5', 'f\nthree')).toEqual([false, false]);
  });
  it('one labelled box per part: a number pad for a sum or a count, a text keyboard for a determinant (2567m Q9 needs its minus sign) or a letter', async () => {
    const page = async (id: string, locale: 'en' | 'th' = 'en') => render(find(id), await find(id).trace(), { locale });
    const modes = async (id: string) => [...(await page(id)).matchAll(/<input id="([^"]+-answer(?:-\d+)?)"[^>]*inputMode="(\w+)"/g)].map(match => [match[1], match[2]]);
    expect(await modes('posn-2566m-q2')).toEqual([['posn-2566m-q2-answer', 'text'], ['posn-2566m-q2-answer-1', 'numeric']]);
    expect(await modes('posn-2567m-q5')).toEqual([['posn-2567m-q5-answer', 'text'], ['posn-2567m-q5-answer-1', 'numeric']]);
    expect(await modes('posn-2567m-q9')).toEqual([['posn-2567m-q9-answer', 'text']]);
    for (const label of ['2.1 the determinant =', '2.2 the sum of all the numbers =']) expect(decode(await page('posn-2566m-q2'))).toContain(label);
    for (const label of ['the letter in the centre =', 'the number of Ds =']) expect(decode(await page('posn-2567m-q5'))).toContain(label);
    for (const label of ['ตัวอักษรที่อยู่ตรงกลาง =', 'จำนวนตัว D =']) expect(decode(await page('posn-2567m-q5', 'th'))).toContain(label);
  });
  it('a right paper replays to the end; a wrong or blank printed cell stops before its value reaches memory (Relief 23:52 P2 1)', async () => {
    for (const lesson of grids) {
      const trace = await lesson.trace(); const memory = states(trace); const rounds = deriveRounds(trace, lesson.table, lessonLines(lesson));
      const grid = rounds.rows.map(round => lesson.table.columns.map(column => round.cells[column.id]?.value ?? ''));
      expect(paperLimit(trace, rounds, lesson.table, grid, '', lesson.spacing, false), lesson.id).toEqual({ limit: trace.steps.length, pause: null });
      // Row 5 (band 2's second row in 2566m Q2 and 2567m Q9, band 1's last in 2567m Q5).
      const c = lesson.table.columns.findIndex(column => column.at === 'out'); const r = 4; const column = lesson.table.columns[c];
      const print = trace.steps.findIndex((step, i) => i >= rounds.rows[r].start && step.kind === 'out' && step.line === column.line);
      expect(print).toBeLessThanOrEqual(rounds.rows[r].end);
      // The printf prints a variable (m, dis): it took that value at `from`, a few steps before the print.
      const [name] = printedVars(column.code); const value = show(memory[print][name]);
      let from = print; while (show(memory[from - 1][name]) === value) from--;
      expect(from, lesson.id).toBeLessThan(print);
      const mine = /^\d+$/.test(grid[r][c]) ? '9' : 'Z';
      const edit = (value: string) => grid.map((cells, k) => (k === r ? cells.map((cell, j) => (j === c ? value : cell)) : cells));
      expect(paperLimit(trace, rounds, lesson.table, edit(mine), '', lesson.spacing, false), lesson.id).toEqual({ limit: from, pause: { kind: 'wrong', round: r, col: c, mine } });
      expect(paperLimit(trace, rounds, lesson.table, edit(''), '', lesson.spacing, false), lesson.id).toEqual({ limit: from, pause: { kind: 'empty', round: r, col: c } });
    }
  });
  it('Relief’s 23:52 cases: no pause or gate shows a grid value the paper lacks', async () => {
    const load = async (id: string) => {
      const lesson = find(id); const trace = await lesson.trace(); const rounds = deriveRounds(trace, lesson.table, lessonLines(lesson));
      const grid = rounds.rows.map(round => lesson.table.columns.map(column => round.cells[column.id]?.value ?? ''));
      const c = lesson.table.columns.findIndex(column => column.at === 'out');
      const stop = (r: number, value: string) => paperLimit(trace, rounds, lesson.table, grid.map((cells, k) => (k === r ? cells.map((cell, j) => (j === c ? value : cell)) : cells)), '', lesson.spacing, false).limit;
      return { lesson, trace, rounds, grid, memory: states(trace), stop };
    };
    // 2567m Q5, the centre (row 13, x = y = 3) blank: the replay used to stop at 66 with dis = 'F', part 1's answer.
    const q5 = await load('posn-2567m-q5'); const centre = q5.stop(12, '');
    expect(q5.grid[12][2]).toBe('F');
    expect(centre).toBeLessThan(66);
    expect([q5.trace.steps[centre].line, show(q5.memory[centre - 1].dis), show(q5.memory[centre].dis)]).toEqual([16, 'D', 'F']);
    // Its free, hint-1 and hint-2 replays end with the letter their last row printed (A, B, D), not the next row's.
    expect([0, 1, 2].map(hints => show(q5.memory[hintLimit(q5.trace, q5.rounds, q5.lesson.table, { hints, last: null }) - 1].dis))).toEqual(['A', 'B', 'D']);
    // 2566m Q2, row 4 (y = 4, x = 2) written 0: the replay stops before line 6 makes m 6, so neither the box nor the
    // narration of (x+y)>6 shows it.
    const q2 = await load('posn-2566m-q2'); const row4 = q2.stop(3, '0');
    expect([q2.grid[3][2], q2.trace.steps[row4].line, show(q2.memory[row4].m)]).toEqual(['6', 6, '6']);
    expect(show(q2.memory[row4 - 1].m)).not.toBe('6');
    // 2567m Q9's last cell (m = 7) blank: the replay stops before line 15 makes m 7.
    const q9 = await load('posn-2567m-q9'); const last = q9.grid.length - 1; const end = q9.stop(last, '');
    expect([q9.grid[last][2], q9.trace.steps[end].line, show(q9.memory[end].m)]).toEqual(['7', 15, '7']);
    expect(show(q9.memory[end - 1].m)).not.toBe('7');
  });
});

describe('P3.1 stage 3c: the matrix product (E20)', () => {
  const find = (id: string) => traceLessons.find(lesson => lesson.id === id)!;
  const q1 = find('posn-2566m-q1');
  const render = async (locale: 'en' | 'th' = 'en') => renderToStaticMarkup(createElement(TracePlayground, { lesson: q1, locale, trace: await q1.trace() }));
  it('2566m Q1 asks for AB, the product of what lines 9 and 18 print, named as each paper writes it', () => {
    expect(q1.answer).toEqual({ kind: 'product', left: { line: 9, name: 'A' }, right: { line: 18, name: 'B' }, name: { en: 'AB', th: 'A × B' } });
    // Its own working help keeps the default E15 rule for a column of one loop (Relief's 00:23 P3).
    expect(q1.copy?.workingHelp?.en).toContain('A column marked for one loop is filled only in that loop’s rows; leave it blank in the others.');
    expect(q1.copy?.workingHelp?.th).toContain('คอลัมน์ที่ระบุลูปไว้ให้เขียนเฉพาะในแถวของลูปนั้น ส่วนแถวอื่นเว้นว่างไว้');
  });
  it('A, B and AB come from the run, and the cells worked out in the worked answer are its', async () => {
    const trace = await q1.trace(); const answer = q1.answer as ProductAnswer;
    const { left, right } = productGrids(answer, trace);
    expect(left).toEqual([[1, 2, 3, 4], [2, 3, 4, 5], [3, 4, 5, 6], [4, 5, 6, 7]]);
    expect(right).toEqual([[0, 1, 2, 3], [1, 2, 3, 4], [2, 3, 4, 5], [3, 4, 5, 0]]);
    const ab = productOf(answer, trace);
    // Row 1, columns 1 and 4, as the worked answer writes them out.
    const cell = (r: number, c: number) => `${left[r].map((value, k) => `${value}×${right[k][c]}`).join(' + ')} = ${ab[r][c]}`;
    for (const locale of ['en', 'th'] as const) for (const [r, c] of [[0, 0], [0, 3]]) expect(q1.worked[locale]).toContain(cell(r, c));
    // a+b is at most 7 in section A, so line 8 never runs; line 17 runs once, at a = 2, b = 4.
    expect(trace.steps.some(step => step.line === 8)).toBe(false);
    const memory = states(trace); const zero = trace.steps.findIndex(step => step.line === 17);
    expect(trace.steps.filter(step => step.line === 17)).toHaveLength(1);
    expect([show(memory[zero].a), show(memory[zero].b)]).toEqual(['2', '4']);
    // BA, the product the other way round, is AB's transpose here (A and B are both symmetric); its rows are forbidden.
    const ba = multiply(right, left);
    expect(ba).toEqual(ab[0].map((_, c) => ab.map(row => row[c])));
    for (const row of ba) expect(q1.forbidden).toContain(row.join(' '));
    // Without line 16, B's last cell stays 6 (a+b): the likeliest slip's rows are forbidden too (Relief's 00:23 P3).
    const slip = multiply(left, right.map((row, r) => row.map((cell, c) => (r === 3 && c === 3 ? 6 : cell))));
    expect(slip.map(row => row.join(' '))).toEqual(['20 30 40 50', '26 40 54 68', '32 50 68 86', '38 60 82 104']);
    for (const row of slip) expect(q1.forbidden).toContain(row.join(' '));
  });
  it('the answer box: a 4 × 4 grid of number pads, each named by its row and column (EN and TH)', async () => {
    const box = (await render()).match(/<section class="trace-answer"[\s\S]*?<\/section>/)?.[0] ?? '';
    const inputs = [...box.matchAll(/<input id="([^"]+)"[^>]*inputMode="(\w+)"[^>]*aria-label="([^"]+)"/g)];
    expect(inputs).toHaveLength(16);
    expect(inputs.every(match => match[2] === 'numeric')).toBe(true);
    expect([inputs[0][1], inputs[0][3], inputs[15][1], inputs[15][3]]).toEqual(['posn-2566m-q1-answer', 'AB, row 1, column 1', 'posn-2566m-q1-answer-3-3', 'AB, row 4, column 4']);
    expect(await render('th')).toContain('aria-label="A × B แถวที่ 4 หลักที่ 4"');
  });
  it('the prompts: the paper’s own words with a note on where its sections are (EN), the Thai original’s naming lines 9 and 18 (TH)', () => {
    expect(q1.prompt.en).toMatch(/^Let code from Section A and B represents matrices A and B respectively\. Find the matrix product AB\. \(The paper marks Section A as lines 3–12 and Section B as lines 13–21\.\)$/);
    expect(q1.prompt.th).toContain('ผลลัพธ์การพิมพ์ของบรรทัดที่ 9 คือ เมทริกซ์ A');
    expect(q1.prompt.th).toContain('ผลลัพธ์จากการพิมพ์ของบรรทัดที่ 18 คือ เมทริกซ์ B');
    // Section A is the first for with its declaration (lines 3-12), Section B the second for (lines 13-21).
    const code = lessonLines(q1);
    expect([code[2].trim(), code[3].trim(), code[11].trim(), code[12].trim(), code[20].trim()]).toEqual(['int a,b,x,y,m;', 'for(a=0; a<4; a++){', '}', 'for(a=-1; a<3; a++){', '}']);
  });
  it('2567m Q8: the box is the inner loop’s bound, so the replay stops at hint 2’s reach, the same for every bound (Relief 01:03 P2)', async () => {
    const q8 = find('posn-2567m-q8'); const trace = await q8.trace(); const memory = states(trace);
    const rounds = deriveRounds(trace, q8.table, lessonLines(q8));
    const stop = boxStop(q8, trace);
    // Where row 4 (x = 0, y = 5) opens: hint 2's reach without a paper. y is 5 there, whatever the bound (from 5 up).
    expect(stop).toBe(opens(rounds.rows[q8.table.example + 2]));
    expect(hintLimit(trace, rounds, q8.table, { hints: 2, last: null })).toBe(stop);
    expect([show(memory[stop - 1].x), show(memory[stop - 1].y)]).toEqual(['0', '5']);
    expect(boxProblems(q8, trace)).toEqual([]);
    // Each 2567 box lesson's source note gives its own first printed line: Q8's code starts at 7 (Relief's 01:03 P3).
    for (const id of ['posn-2567m-q3', 'posn-2567m-q4', 'posn-2567m-q8']) {
      const lesson = find(id);
      expect([lesson.source.en.includes(`(they start at ${lesson.firstLine})`), lesson.source.th.includes(`(เริ่มที่ ${lesson.firstLine})`)], id).toEqual([true, true]);
    }
    // Nothing before the stop holds y = 12 or plays a FALSE check of y <= □.
    const firstFalse = trace.steps.findIndex(step => step.kind === 'cond' && step.line === 12 && step.cond === false);
    expect(stop).toBeLessThan(firstFalse);
    expect(range(stop).some(k => show(memory[k].y) === '12')).toBe(false);
    // boxProblems refuses example rows that would put that row past the first FALSE check (11 or 12 examples).
    for (const example of [11, 12]) {
      expect(boxProblems({ ...q8, table: { ...q8.table, example } }, trace)).toEqual([`row ${example + 3}, where the replay stops for a box in an inner loop's bound, does not open before the loop's first FALSE check`]);
    }
    // Nor after a state that holds y = □: with 8 examples, row 11 (y = 12, the first band's last) would open there; with
    // 7, row 10 (y = 11) still may (Relief's 08:28 P3).
    const eight = { ...q8, table: { ...q8.table, example: 8 } };
    expect([boxStop(eight, trace), show(memory[opens(rounds.rows[10]) - 1].y)]).toEqual([-1, '12']);
    expect(boxProblems(eight, trace)).toEqual(["row 11, where the replay stops for a box in an inner loop's bound, opens after a state that holds the box's value in y"]);
    expect(boxStop({ ...q8, table: { ...q8.table, example: 7 } }, trace)).toBe(opens(rounds.rows[9]));
    // A paper as each bound would make it: x and y as the pass starts, m when line 15 runs, then sum.
    const paperFor = (bound: number) => {
      const rows: string[][] = []; let m = 5; let sum = 0;
      for (let x = 0; x < 6; x++) for (let y = 2; y <= bound; y++) {
        const runs = (x + y) % 4 === 0; if (runs) m = x; sum += m;
        rows.push([String(x), String(y), runs ? String(x) : '', String(sum)]);
      }
      return rows;
    };
    const grid = rounds.rows.map(round => q8.table.columns.map(column => round.cells[column.id]?.value ?? ''));
    expect(paperFor(12)).toEqual(grid);
    // Papers for bounds 11 to 20 all stop at the same step with the box's text, and no gate passes it: where the
    // replay stops never tells the bound.
    for (let bound = 11; bound <= 20; bound++) {
      const paper = paperFor(bound);
      expect(paperLimit(trace, rounds, q8.table, paper, '', q8.spacing, false, stop), String(bound)).toEqual({ limit: stop, pause: { kind: 'box' } });
      for (const hints of [0, 1, 2]) {
        expect(replayLimit(trace, rounds, q8.table, { passed: false, revealed: false, hints, last: { answer: String(bound), rows: paper.slice(q8.table.example) }, answerIsPrinted: false, boxAt: stop }).limit).toBe(hints ? stop : hintLimit(trace, rounds, q8.table, { hints: 0, last: null }));
      }
    }
    // An extra row gets the box's text too, not "your paper goes on after the loop", which would count the computer's 66
    // rows: x = 0's rows right, rows 12-66 blank and a 1 in row 67; and the 72 rows of a paper for 13 (above).
    const longer = [...grid.slice(0, 11), ...grid.slice(11).map(() => ['', '', '', '']), ['1', '', '', '']];
    expect(paperLimit(trace, rounds, q8.table, longer, '', q8.spacing, false, stop)).toEqual({ limit: stop, pause: { kind: 'box' } });
    // sum is the guard: a blank sum stops the replay before line 16 writes it (row 2, y = 3).
    const blank = grid.map((row, r) => (r === 1 ? [row[0], row[1], row[2], ''] : row));
    expect(paperLimit(trace, rounds, q8.table, blank, '', q8.spacing, false, stop)).toEqual({ limit: rounds.rows[1].cells.sum.revealAt, pause: { kind: 'empty', round: 1, col: 3 } });
  });
  it('2567m Q8: the sums typed into the worked answer are the run’s, and one more pass adds the last m of each x', async () => {
    const q8 = find('posn-2567m-q8'); const trace = await q8.trace(); const memory = states(trace);
    const rounds = deriveRounds(trace, q8.table, lessonLines(q8));
    const ends = rounds.bands!.map((_, b) => rounds.rows.filter(round => round.band === b).at(-1)!);
    const totals = ends.map(round => Number(round.cells.sum.value));
    expect(totals.map((total, b) => total - (totals[b - 1] ?? 0))).toEqual([10, 10, 22, 30, 42, 54]);
    expect(ends.map(round => show(memory[round.end].m))).toEqual(['0', '1', '2', '3', '4', '5']);
    for (const locale of ['en', 'th'] as const) for (const phrase of ['10 + 10 + 22 + 30 + 42 + 54 = 168', '0 + 1 + 2 + 3 + 4 + 5 = 15']) expect(q8.worked[locale]).toContain(phrase);
    expect(trace.stdout).toBe('sum = 168 \n');
  });
});

describe('Relief’s 00:23 P2: no English text draws an article as code', () => {
  // A variable that is also an English word (a, A, I) is code in English prose, so an article "a" there reads as the
  // variable ("[a] row of A times [a] column of B"). Every English text a lesson can show (its own, every copy text and
  // every step's narration) may put such a variable only before one of these words; any other word after it means an
  // article drawn as code.
  const VARIABLE = /^ (?:from|to|and|or|is|was|keeps|when|went|stayed|once|now|just|in|as|first)\b/;
  // Copy the player shows as plain text, never through Prose, so never as code: the notebook's title, the add-row
  // button, and the sets, grid and boxes answer help.
  const PLAIN = new Set(['noteTitle', 'addRound', 'answerHelpSets', 'answerHelpGridLetter', 'answerHelpBoxes', 'answerHelpBoxChar', 'answerHelpBoxNumber']);
  const strings = (value: unknown): string[] =>
    (typeof value === 'string' ? [value] : Array.isArray(value) ? value.flatMap(strings) : value && typeof value === 'object' ? Object.values(value).flatMap(strings) : []);
  it('in every lesson with a variable a, A or I, and every C keyword that is an English word', async () => {
    const found: string[] = []; const checked: string[] = [];
    // A keyword drawn as code is the keyword after a determiner, perhaps with one adjective ("an if", "the else", "the
    // whole if on line 5"), or beside a slash ("if/else") or a {placeholder}; anywhere else it is the English word
    // (Relief's 01:40 P3: "only matters [if]"). Not after "or" or "so that", and "on line" alone is not enough
    // (Relief's 08:28 P3: "or if", "so that if", "if on line" were let through).
    const KEYWORD = /^(?:if|else|while|do)$/;
    const keywordUse = (before: string, after: string, prior = '') =>
      (/(?:^|[^\w])(?:a|an|the|this|that|each|every|which|any|one|no)\s+(?:(?:whole|first|second|last|inner|outer|same|other)\s+)?$/i.test(before) && !/\bso that\s+$/i.test(before))
      // A keyword joined to the keyword chip before it shares its determiner: "An if or else without { }" (2566m Q6).
      || (/^\s+(?:or|and)\s+$/.test(before) && KEYWORD.test(prior))
      || /(?:\/\s*|\{)$/.test(before) || /^(?:\s*\/|\})/.test(after);
    for (const lesson of traceLessons) {
      const trace = await lesson.trace(); const risky = trace.vars.filter(name => ['a', 'A', 'I'].includes(name));
      if (risky.length) checked.push(lesson.id);
      const code = lessonLines(lesson); const marks = lessonWords(lesson, trace, code); const rounds = deriveRounds(trace, lesson.table, code); const memory = states(trace);
      const own: (Copy | undefined)[] = [lesson.title, lesson.prompt, lesson.source, lesson.citation, ...lesson.hints, lesson.worked, ...lesson.habits, ...Object.values(lesson.recap),
        lesson.notePrompt, lesson.predict, ...lesson.quiz.flatMap(quiz => [quiz.prompt, quiz.why, quiz.notYet]), ...Object.values(lesson.lineNotes ?? {}), ...lesson.hints.flatMap(hint => hint.math ?? []),
        ...Object.values(lesson.narration ?? {}), ...Object.values(lesson.copy ?? {})];
      const texts = new Set([...own.flatMap(copy => (copy ? [copy.en] : [])), ...Object.entries(copyFor('en', lesson)).flatMap(([key, value]) => (PLAIN.has(key) ? [] : strings(value))), ...trace.steps.map((_, i) => narrate(lesson, trace, rounds, i, 'en', memory))]);
      for (const text of texts) {
        const pieces = englishPieces(text, marks);
        pieces.forEach((piece, k) => {
          if (!piece.code) return;
          const before = pieces[k - 1]?.text ?? ''; const next = pieces[k + 1]?.text ?? '';
          const quote = `${lesson.id}: "${before.slice(-12)}[${piece.text}]${next.slice(0, 20)}" in "${text.slice(0, 80)}"`;
          if (risky.includes(piece.text)) {
            // Before a plain word other than a variable's context, or (Relief's 01:40 P2) a number or a capital: a lower-case
            // a always, a capital A or I only where a sentence starts ("each print [a] 4 × 4", but "made A 7" is the variable).
            // A lower-case a before a bracket, a quote or a minus is the article too ("[a] (big) row", "[a] 'B'", "[a] -1";
            // Relief's 08:28 P3).
            const opens = before === '' || /[.!?:]\s*$/.test(before);
            if ((/^ [a-z]/.test(next) && !VARIABLE.test(next)) || (/^ [0-9A-Z]/.test(next) && (piece.text === 'a' || opens))
              || (/^ [('"‘“-]/.test(next) && piece.text === 'a')) found.push(quote);
          }
          if (KEYWORD.test(piece.text) && !keywordUse(before, next, pieces[k - 2]?.code ? pieces[k - 2].text : '')) found.push(quote);
        });
      }
    }
    expect(checked.sort()).toEqual(['posn-2562-q8', 'posn-2566m-q1', 'posn-2566m-q6']);
    expect(found).toEqual([]);
    // The variable itself stays code: "Write a and b as the pass starts" (2566m Q1's working help), and 2566m Q6's "made
    // A 7" passes; the keyword stays code in "the if on line 10".
    const q1 = traceLessons.find(lesson => lesson.id === 'posn-2566m-q1')!; const trace = await q1.trace();
    expect(englishPieces('Write a and b as the pass starts', lessonWords(q1, trace, lessonLines(q1))).filter(piece => piece.code).map(piece => piece.text)).toEqual(['a', 'b']);
    // The keyword is drawn as code (2562 Q2 has an if), and the rule tells its uses apart (Relief's 08:28 P3).
    const q2 = traceLessons.find(lesson => lesson.id === 'posn-2562-q2')!; const q2Trace = await q2.trace();
    const chips = (text: string) => englishPieces(text, lessonWords(q2, q2Trace, lessonLines(q2)));
    expect(chips('the if on line 8 runs').filter(piece => piece.code).map(piece => piece.text)).toContain('if');
    const use = (text: string) => { const pieces = chips(text); const k = pieces.findIndex(piece => piece.code && piece.text === 'if'); return keywordUse(pieces[k - 1]?.text ?? '', pieces[k + 1]?.text ?? '', pieces[k - 2]?.code ? pieces[k - 2].text : ''); };
    expect(['the if on line 8 runs', 'the whole if on line 8', 'every if is checked', 'it only matters if on line 8 x is 7', 'x or if y', 'so that if x', 'an if/else'].map(use))
      .toEqual([true, true, true, false, false, false, true]);
    // An if or else: the else after the keyword chip "if" and "or" is the keyword too; after a plain word it is not.
    expect([keywordUse(' or ', ' without { }', 'if'), keywordUse(' or ', ' without { }', '')]).toEqual([true, false]);
  });
});

describe('Relief’s 00:23 P3: no number pad where a working-space number goes below 0', () => {
  it('the lessons whose computer table holds a number below 0 in the rows a learner writes give every number column the text keyboard', async () => {
    const negative: string[] = [];
    for (const lesson of traceLessons) {
      const trace = await lesson.trace(); const rounds = deriveRounds(trace, lesson.table, lessonLines(lesson));
      // The example rows are given, so they do not count (Relief's 01:40 P3: 2567m Q1's negatives are all in them).
      const values = rounds.rows.slice(lesson.table.example).flatMap(round => Object.values(round.cells).map(cell => cell.value));
      const inputs = columnInputs(trace, rounds, lesson.table);
      if (values.some(value => /^-\d/.test(value))) {
        negative.push(lesson.id);
        expect(inputs.every(input => input === 'text'), lesson.id).toBe(true);
      }
    }
    // 2566e Q6's sum (row 2), 2564 Q4's i and 2566m Q1's a (rows 17-20).
    expect(negative).toEqual(['posn-2566e-q6', 'posn-2564-q4', 'posn-2566m-q1']);
    const q1 = traceLessons.find(lesson => lesson.id === 'posn-2567m-q1')!; const trace = await q1.trace();
    expect(columnInputs(trace, deriveRounds(trace, q1.table, lessonLines(q1)), q1.table)).toEqual(['numeric', 'numeric']);
  });
});

describe('Relief’s 08:28 P3: no Thai text puts a number right before a variable chip', () => {
  // Thai has no word spaces, so "เมื่อ □ = 12 x ทั้งหกค่า" shows a number and a code chip side by side, which reads as a
  // product ("12 x"). So do a part number before its sets ("ข้อ 4.1 A ∩ B") and a number before a chip in brackets
  // ("แถวที่ 1 (y = 0)"; Relief's 13:20 P3). A joining word or a colon goes between them (ค่าของ, ส่วน, ดังนั้น; "ข้อ 4.1:").
  const chipAfterNumber = (names: string[]) =>
    new RegExp(`(?<![\\d.])(?:\\d+(?:\\.\\d+)?|\\{\\w+\\}) \\(?(?:${[...names, 'if', 'else'].map(name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?!\\w)`, 'g');
  it('in every lesson, a number or a {slot} is never right before a variable, a set, if or else in Thai', async () => {
    const found: string[] = [];
    for (const lesson of traceLessons) {
      const trace = await lesson.trace();
      const rule = chipAfterNumber([...trace.vars, ...(lesson.answer?.kind === 'sets' ? Object.keys(namedSets(lesson.answer, trace)) : [])]);
      for (const copy of [...lessonTexts(lesson), ...lesson.hints.flatMap(hint => hint.math ?? [])]) for (const hit of copy.th.matchAll(rule)) found.push(`${lesson.id}: ${hit[0]}`);
    }
    expect(found).toEqual([]);
    // The rule finds the readings Relief saw in 2567m Q8, 2563 Q2 and 2566m Q4, and leaves the rewordings.
    expect(['เมื่อ □ = {box} x ทั้งหกค่า', 'เพิ่มค่าในกรอบอีก 1 x ทุกค่า', 'แถวที่ 1 (y = 0)', 'ข้อ 4.1 A ∩ B', 'แถวแรก (y = 0)', 'ข้อ 4.1: A ∩ B']
      .map(text => (text.match(chipAfterNumber(['x', 'y', 'A'])) ?? []).length)).toEqual([1, 1, 1, 1, 0, 0]);
  });
});
