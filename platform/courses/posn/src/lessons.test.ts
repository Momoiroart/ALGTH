// POSN batch 1 (29 Sep 2026): per-lesson checks for the six lessons after posn-2560-q1 (which has its own tests in
// TracePlayground.test.ts / trace-core.test.ts). Truth is the committed MSVC trace; the closed forms below only
// re-check what deriveRounds reads from it. Server-rendered markup of the real player (no browser).
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { conditionParts } from './components/Prose.tsx';
import { diffText } from './components/ResultCard.tsx';
import { copyFor, type Ctx } from './components/shared.ts';
import { traceCopy } from './copy.ts';
import { traceLessons } from './lessons.ts';
import { narrate } from './narrate.ts';
import { TracePlayground, type TracePlaygroundProps } from './TracePlayground.tsx';
import {
  codeLines, deriveRounds, fill, hintLimit, isCharVar, lines, outputChecks, paperLimit, replayLimit, serializeWorksheet, states, substitute,
  traceFacts, visibleRounds,
} from './trace-core.ts';
import type { Copy, TraceLesson, Worksheet } from './types.ts';

const letter = (code: number) => String.fromCharCode(code);
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** Each lesson's table, round by round, as a closed form (checked against what deriveRounds reads from the trace). */
const expected: Record<string, { rows: string[][]; exit: string }> = {
  // for(ch1 = 'A';ch1 <= 'Z'; ch1++) y = y+x; with x = 2: 26 rounds, exit at '['.
  'posn-2560-q2': { rows: range(26).map(r => [letter(65 + r), '2', String(2 * (r + 1))]), exit: '[' },
  // y = 0..20; i = 3 - y%4; n = str[i]-'A' with str = A K F C; sum += n.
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
};

const THAI = /[฀-๿]/;
/** Visible text with code and every translate="no" part removed, as a Thai reader who does not read code would see it. */
const prose = (html: string) => html
  .replace(/<(ol|textarea|output|code|span|pre)\b[^>]*translate="no"[^>]*>[\s\S]*?<\/\1>/g, ' ')
  .replace(/<code\b[^>]*>[\s\S]*?<\/code>/g, ' ')
  .replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;|&#x?[0-9a-f]+;/gi, ' ');
const decode = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, '&');
/** The text as a whole word or number (not part of a longer one). */
const word = (text: string) => new RegExp(`(^|[^\\w])${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^\\w]|$)`);
const allowedLatin = new Set(['MSVC', 'theory', 'pdf', 'Microsoft', 'XP']);
const lessonTexts = (lesson: TraceLesson): Copy[] => [
  lesson.title, lesson.prompt, lesson.predict, lesson.worked, lesson.notePrompt, lesson.source, lesson.citation, lesson.paper.name,
  ...Object.values(lesson.recap), ...lesson.hints, ...lesson.habits, ...lesson.quiz.flatMap(stop => [stop.prompt, stop.why, stop.notYet]),
  ...Object.values(lesson.lineNotes).filter(Boolean) as Copy[], ...Object.values(lesson.copy ?? {}) as Copy[],
  ...(lesson.narration.decl ? [lesson.narration.decl] : []),
];

const batch = traceLessons.filter(lesson => lesson.id !== 'posn-2560-q1');

it('batch 1 ships six lessons in teaching order after posn-2560-q1, each unit’s lessons together', () => {
  expect(traceLessons.map(lesson => lesson.id)).toEqual(['posn-2560-q1', 'posn-2560-q2', 'posn-2564-q2', 'posn-2566m-q7', 'posn-2566m-q6', 'posn-2563-q2', 'posn-2563-q3']);
  expect(traceLessons.map(lesson => lesson.order)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  // The course map and the teacher list sort by unit, then lesson: no unit may come back after another one.
  const units = traceLessons.map(lesson => lesson.module);
  expect(units.filter((unit, i) => i > 0 && unit !== units[i - 1] && units.slice(0, i).includes(unit))).toEqual([]);
});

for (const lesson of batch) {
  const trace = await lesson.trace();
  const code = codeLines(lesson.code);
  const rounds = deriveRounds(trace, lesson.table, code);
  const memory = states(trace);
  const facts = traceFacts(trace, rounds, lesson.table);
  const answer = lines(trace.stdout, lesson.spacing).join('\n');
  const grid = rounds.rows.map(round => lesson.table.columns.map(column => round.cells[column.id].value));
  const render = (extra: Partial<TracePlaygroundProps> = {}) => renderToStaticMarkup(createElement(TracePlayground, { lesson, locale: 'en', trace, ...extra }));
  const wrongOnce: Worksheet = { v: 1, answer: '0', rows: [], last: { answer: '0', rows: [] }, trap: '', watched: false };

  describe(`${lesson.id}: the table and the answer come from the compiled run`, () => {
    it('derives the expected rounds and loop exit from the trace', () => {
      expect(grid).toEqual(expected[lesson.id].rows);
      expect(rounds.exit?.value).toBe(expected[lesson.id].exit);
    });
    it('marks the compiled output right, and every known wrong answer wrong', () => {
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
    it('a char column and a char quiz take a letter; other columns and quizzes stay numeric', () => {
      const html = render({ initialHints: 1 });
      lesson.table.columns.forEach((column, c) => {
        const input = html.match(new RegExp(`<input[^>]*id="${lesson.id}-r1-c${c}"[^>]*>`))?.[0] ?? '';
        expect(input).toContain(`inputMode="${isCharVar(trace, column.var) ? 'text' : 'numeric'}"`);
      });
      expect(html.includes(traceCopy.en.letterCell)).toBe(lesson.table.columns.some(column => isCharVar(trace, column.var)));
    });
  });

  describe(`${lesson.id}: never gives the answer away, in English or Thai`, () => {
    const before = ['en', 'th'].flatMap(locale => [
      render({ locale: locale as 'en' | 'th' }),
      render({ locale: locale as 'en' | 'th', initialHints: 2 }),
      render({ locale: locale as 'en' | 'th', initialHints: 2, initialAttempts: 1, initialPrediction: 'more', initialCode: serializeWorksheet(wrongOnce) }),
    ]);
    it('shows neither the answer nor a known wrong answer before a pass or Show one answer', () => {
      for (const page of before) {
        const text = decode(page);
        for (const shown of [...lines(answer, lesson.spacing).map(line => line.trim()), ...lesson.forbidden]) expect(text).not.toMatch(word(shown));
      }
    });
    it('the worked answer states the compiled output (a multi-line or exact one as printed), and no wrong answer', () => {
      const page = render({ initialHints: 2, initialAnswerRevealed: true });
      const worked = page.match(/<div class="trace-worked">[\s\S]*?<table/)?.[0] ?? '';
      const text = decode(worked);
      for (const wrong of lesson.forbidden) expect(text).not.toMatch(word(wrong));
      const printed = lines(trace.stdout, lesson.spacing);
      if (printed.length > 1 || lesson.spacing === 'exact') {
        const shown = lesson.spacing === 'exact' ? printed.map(line => line.replace(/ /g, '·')) : printed;
        expect(decode(worked.match(/<pre[^>]*>[\s\S]*?<\/pre>/)?.[0] ?? '')).toBe(shown.join('\n'));
      } else expect(text).toContain(answer);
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
      for (const copy of lessonTexts(lesson)) {
        expect(copy.en).not.toContain('{learner}');
        expect(copy.th).not.toMatch(/คุณ|เธอ|นักเรียน|หนู/);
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
    const lesson = find(id); const trace = await lesson.trace(); const rounds = deriveRounds(trace, lesson.table, codeLines(lesson.code)); const memory = states(trace);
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
    expect(html).toContain('In this question the spaces at the start of a line count');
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
    expect(html).toContain('Spaces at the start or end of a line don’t count');
  });
});

describe('review fixes (29 Sep): the replay never runs ahead, letters are quoted, shapes are kept', () => {
  const find = (id: string) => traceLessons.find(lesson => lesson.id === id)!;
  const load = async (id: string) => {
    const lesson = find(id); const trace = await lesson.trace(); const code = codeLines(lesson.code);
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
    const hint = html.match(/<div class="trace-hint">[\s\S]*?<\/p>/)?.[0] ?? '';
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
});
