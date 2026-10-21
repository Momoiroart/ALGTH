import { document as page, find, reactProps, removeDom, resetDom, settle } from './scratch-dom.test-helper.ts';
import { readFileSync } from 'node:fs';
import { act, createElement, createRef } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { CrackPattern } from './components/CrackPattern.tsx';
import { lessonWords, ProseContext, withoutLearner } from './components/Prose.tsx';
import { copyFor, type Ctx } from './components/shared.ts';
import { traceCopy } from './copy.ts';
import { changes, changeText, defaultColumn, nextRound, paperStrips } from './crack.ts';
import { traceLessons } from './lessons.ts';
import { posn2560q1 } from './lessons/theory2560.ts';
import { posn2567mq1, posn2567mq4 } from './lessons/theory2567m.ts';
import { TracePlayground } from './TracePlayground.tsx';
import { CALC_LINES, deriveRounds, emptyWorksheet, lessonLines, paperRows, serializeWorksheet, states } from './trace-core.ts';
import type { Locale, TraceLesson } from './types.ts';

// Crack the pattern (Owner, 9 Oct 05:17 and 05:25): the learner's own rows as bars on the lesson page.
async function ctxFor(lesson: TraceLesson, locale: Locale = 'en'): Promise<Ctx> {
  const trace = await lesson.trace(); const code = lessonLines(lesson);
  return { id: lesson.id, locale, t: copyFor(locale, lesson), lesson, trace, rounds: deriveRounds(trace, lesson.table, code), memory: states(trace), code };
}
type Extra = Partial<{ focusColumn: number | null; whole: boolean; paperFull: boolean }>;
const card = (ctx: Ctx, mine: string[][], extra: Extra = {}) => renderToStaticMarkup(createElement(ProseContext.Provider,
  { value: { locale: ctx.locale, words: lessonWords(ctx.lesson, ctx.trace, ctx.code), learner: '' } },
  createElement(CrackPattern, { ctx, mine, focusColumn: null, whole: false, headingRef: createRef<HTMLHeadingElement>(), paperFull: false, onWorkOut: () => undefined, onTable: () => undefined, ...extra })));
/** The paper with `rows` draft rows, each cell `fill` (or blank). */
const paper = (ctx: Ctx, rows: number, fill = '') => paperRows(ctx.rounds, ctx.lesson.table, Array.from({ length: rows }, () => ctx.lesson.table.columns.map(() => fill)));
const values = (markup: string) => [...markup.matchAll(/<span class="trace-crack-value"[^>]*>([^<]*)<\/span>/g)].map(match => match[1]);

describe('the paper as bars (crack.ts)', () => {
  it('reads changes, change text and the next row', () => {
    expect(changes([3, 6, 9, null, 15])).toEqual([null, 3, 3, null, null]);
    expect([changeText(3), changeText(-2), changeText(0)]).toEqual(['+3', '−2', '0']);
    expect(nextRound([['1'], ['2'], [''], ['4'], ['5'], [''], ['  ']])).toBe(6);
    expect(nextRound([['', '']])).toBe(1);
  });
  it('reads a dash, an em dash and a box as no value, +5 as 5, a quoted letter as its code, and words as text', async () => {
    const ctx = await ctxFor(posn2560q1);
    const columns = ctx.lesson.table.columns.length;
    const mine = [['-', '—', '□', '+5'].slice(0, columns), ['1', '2', '3', '4'].slice(0, columns)];
    const strips = paperStrips(ctx.lesson, ctx.trace, mine);
    expect(strips[0].values).toEqual([null, 1]); expect(strips[1].values).toEqual([null, 2]);
    expect(strips[columns - 1].values[0]).toBe(columns === 4 ? 5 : null);
    const letter = { ...ctx.lesson, table: { ...ctx.lesson.table, columns: [{ ...ctx.lesson.table.columns[0], at: 'out' as const }] } };
    expect(paperStrips(letter, ctx.trace, [["'A'"], ['B']])[0]).toMatchObject({ letters: true, values: [65, 66], text: false });
    expect(paperStrips(letter, ctx.trace, [['hello'], ['there']])[0]).toMatchObject({ text: true });
  });
  it('starts on the first column a line of the loop writes (2567m Q4: fib)', async () => {
    const ctx = await ctxFor(posn2567mq4);
    expect(ctx.lesson.table.columns[defaultColumn(ctx.lesson.table)].var).toBe('fib');
  });
});

describe('gate safety (Relief U and V)', () => {
  it('never depends on the computer’s rows past the given ones while the lesson is not passed: no pass count (V)', async () => {
    for (const lesson of traceLessons) for (const locale of ['en', 'th'] as const) {
      const ctx = await ctxFor(lesson, locale);
      // Relief's 06:38 P3: cut what the card COULD read, not only rounds: the trace's steps and memory from the first row
      // past the examples on, and render every column with the true next rows typed in.
      const stop = ctx.rounds.rows[lesson.table.example]?.start ?? ctx.trace.steps.length;
      const cut = { ...ctx, rounds: { ...ctx.rounds, rows: ctx.rounds.rows.slice(0, lesson.table.example) },
        trace: { ...ctx.trace, steps: ctx.trace.steps.slice(0, stop) }, memory: ctx.memory.slice(0, stop + 1) };
      const truth = ctx.rounds.rows.slice(lesson.table.example, lesson.table.example + 3).map(round => lesson.table.columns.map(column => round.cells[column.id]?.value ?? ''));
      for (const mine of [paper(ctx, 0, '7'), paper(ctx, 4, '7'), paper(ctx, 10, '7'), [...paper(ctx, 0), ...truth]]) {
        for (let column = 0; column < lesson.table.columns.length; column++) {
          expect(card(cut, mine, { focusColumn: column }), `${lesson.id} ${locale} ${mine.length} c${column}`).toBe(card(ctx, mine, { focusColumn: column }));
        }
      }
    }
  }, 120_000);
  it('shows no value the computer made beyond the given rows (quiz values and boxes included)', async () => {
    for (const lesson of traceLessons) {
      const ctx = await ctxFor(lesson);
      const given = new Set(paper(ctx, 0).flat());
      const shown = values(card(ctx, paper(ctx, 6, '900001')));
      const strays = shown.filter(value => value !== '' && value !== '900001' && ![...given].some(cell => cell.includes(value)));
      expect(strays, lesson.id).toEqual([]);
    }
  }, 120_000);
  it('names no rule while working; after a pass the computer’s whole run comes with its rules (U)', async () => {
    for (const lesson of traceLessons) {
      const markup = card(await ctxFor(lesson), [['1']]);
      expect(markup, lesson.id).not.toContain('trace-patterns');
      expect(markup, lesson.id).not.toContain('data-rule');
    }
    const passed = card(await ctxFor(posn2567mq1), [['1']], { whole: true });
    expect(passed).toMatch(/<h4 id="[^"]+">Every row the computer made<\/h4>/);
    expect(passed).toMatch(/data-rule="(step|same|adds|growing|times|cycle)"/);
  });
});

describe('what a child sees and hears', () => {
  it('has one "?" for the next row, named without relying on the symbol; row lessons say Row, not Round', async () => {
    const ctx = await ctxFor(posn2560q1);
    const markup = card(ctx, paper(ctx, 3, '5'));
    expect(markup.match(/class="trace-crack-q"/g)).toHaveLength(1);
    // Its name starts with what is seen, then says what it does: a row the table holds is filled in the table.
    const next = ctx.lesson.table.example + 4;
    expect(markup).toContain(`>?<span class="trace-sr"> Round ${next}: fill it in the table.</span></button>`);
    expect(markup).toContain(`Tap ? to fill in Round ${next} in the table.`);
    const rows = traceLessons.find(lesson => lesson.table.rowsWhen)!;
    const rowCtx = await ctxFor(rows);
    expect(card(rowCtx, paper(rowCtx, 0))).toMatch(/<span class="trace-sr"> Row \d+: fill it in the table\.<\/span>/);
    // Past the table's end it is worked out on the scratch paper; a full paper says so instead of acting.
    const beyond = paper(ctx, ctx.lesson.table.maxRows - ctx.lesson.table.example, '5');
    expect(card(ctx, beyond)).toContain(`Tap ? to work out Round ${ctx.lesson.table.maxRows + 1} on your scratch paper.`);
    const full = card(ctx, beyond, { paperFull: true });
    expect(full).toMatch(new RegExp(`aria-disabled="true" aria-describedby="${ctx.id}-crack-full"`));
    expect(full).toContain(traceCopy.en.crackPaperFull);
    expect(card(ctx, paper(ctx, 1), { paperFull: true })).not.toContain('aria-disabled');
    // With fewer than two rows written and no change drawn yet, the card asks for a few rows first; once a change shows,
    // it stops asking (Relief 07:33 P3).
    expect(card(ctx, [['', '', '', '']])).toContain(traceCopy.en.crackFew);
    const one = card(ctx, [...paper(ctx, 0), ['1', '9', '9', '9']], { focusColumn: 1 });
    expect(one).toMatch(/class="trace-crack-chip" aria-hidden="true">[+−0]/);
    expect(one).not.toContain(traceCopy.en.crackFew);
  });
  // Relief's review: a fresh sheet drew 1 2 3 then "?" 2. The numbers now always run on into the "?".
  it('numbers the bars 1, 2, 3 … and the "?" next, on a fresh sheet and after a gap', async () => {
    for (const lesson of traceLessons) {
      const ctx = await ctxFor(lesson);
      for (const mine of [paperRows(ctx.rounds, lesson.table, emptyWorksheet(lesson.table).rows), [...paper(ctx, 0), lesson.table.columns.map(() => '4'), lesson.table.columns.map(() => ''), lesson.table.columns.map(() => '9'), lesson.table.columns.map(() => '')]]) {
        const numbers = [...card(ctx, mine).matchAll(/<span class="trace-crack-n" aria-hidden="true">(\d+)<\/span>/g)].map(match => Number(match[1]));
        expect(numbers, lesson.id).toEqual(numbers.map((_, k) => k + 1));
      }
    }
  });
  it('names the right loop: a nested table, loops in sequence and event rows each say how the table really ends', async () => {
    const say = async (pick: (lesson: TraceLesson) => boolean) => {
      const lesson = traceLessons.find(pick)!; const ctx = await ctxFor(lesson);
      return { lesson, html: card(ctx, paper(ctx, 2, '1')) };
    };
    const rowIsIf = (lesson: TraceLesson) => lesson.conditions?.some(condition => condition.line === lesson.table.round.line && condition.role !== 'loop');
    const plain = await say(lesson => !lesson.table.outer && !lesson.table.then && !lesson.table.rowsWhen && !rowIsIf(lesson) && !(lessonLines(lesson)[lesson.table.round.line - 1] ?? '').includes('□'));
    expect(plain.html).toContain(`Is the check on line ${plain.lesson.table.round.line} still true in`);
    const nested = await say(lesson => !!lesson.table.outer && !lesson.table.rowsWhen);
    expect(nested.html).toContain(`The check on line ${nested.lesson.table.round.line} ends the inner loop for this pass of the outer loop only.`);
    expect(nested.html).toContain(`<span>line ${nested.lesson.table.outer!.line}</span>`);
    expect(nested.html).not.toContain('there are no more rows');
    const sequence = await say(lesson => !!lesson.table.then && !lesson.table.rowsWhen);
    expect(sequence.html).toContain('Each loop has its own check');
    for (const loop of [sequence.lesson.table.round, ...sequence.lesson.table.then!]) expect(sequence.html).toContain(`<span>line ${loop.line}</span>`);
    expect(sequence.html).not.toContain('there are no more rows');
    const events = await say(lesson => !!lesson.table.rowsWhen);
    expect(events.html).toContain('Rows are only the passes where');
    expect(events.html).not.toContain('there are no more rows');
    expect(sequence.html).toMatch(/lines \d+(, \d+)* and \d+/);
  });
  // Relief 06:38 P2 1 and 2: event rows that also have an outer loop or a second loop, and 2566m Q7 whose row line is an if.
  it('event rows with an outer loop or loops in sequence, and a row line that is an if, name the real exit', async () => {
    const html = async (id: string) => { const lesson = traceLessons.find(each => each.id === id)!; const ctx = await ctxFor(lesson); return { lesson, html: card(ctx, paper(ctx, 2, '1')) }; };
    for (const id of ['posn-2565-q9', 'posn-2565-q3']) {
      const { lesson, html: text } = await html(id);
      expect(lesson.table.outer && lesson.table.rowsWhen, id).toBeTruthy();
      expect(text, id).toContain('Rows are only the passes where');
      expect(text, id).toContain(`The table ends when the check on line ${lesson.table.outer!.line} is false.`);
      expect(text, id).not.toContain(`check on line ${lesson.table.round.line} is tested on every pass, and the table ends`);
    }
    const q4 = await html('posn-2566m-q4');
    expect(q4.lesson.table.then && q4.lesson.table.rowsWhen).toBeTruthy();
    expect(q4.html).toContain('Rows are only the passes where');
    expect(q4.html).toContain('Each loop has its own check');
    for (const loop of [q4.lesson.table.round, ...q4.lesson.table.then!]) expect(q4.html).toContain(`<span>line ${loop.line}</span>`);
    const q7 = await html('posn-2566m-q7');
    const loop = q7.lesson.conditions!.filter(condition => condition.role === 'loop' && condition.line < q7.lesson.table.round.line).sort((a, b) => b.line - a.line)[0];
    expect(q7.html).toContain(`Rows are only the passes where line ${q7.lesson.table.round.line} is true.`);
    expect(q7.html).toContain(`<span>line ${loop.line}</span>`);
    expect(q7.html).toContain(`The loop’s check on line ${loop.line} is tested on every pass`);
  });
  // Relief 07:33 A1: in 2566m Q1 each loop of the chain sits inside its own outer loop; both are named.
  it('names the outer loop around each loop of a chain, and shows every such check', async () => {
    const q1 = traceLessons.find(lesson => lesson.id === 'posn-2566m-q1')!;
    const ctx = await ctxFor(q1);
    expect(card(ctx, paper(ctx, 2, '1'))).toContain('Each loop in the chain runs inside its own outer loop (lines 5 inside 4 and 14 inside 13).');
    for (const lesson of traceLessons.filter(each => each.table.then)) {
      const chain = [lesson.table.round, ...lesson.table.then!].map(loop => loop.line);
      const around = (lesson.conditions ?? []).filter(condition => condition.role === 'loop' && !chain.includes(condition.line) && condition.line < chain.at(-1)! && condition.line > 0);
      const lessonCtx = await ctxFor(lesson);
      const html = card(lessonCtx, paper(lessonCtx, 2, '1'));
      for (const loop of around) expect(html, `${lesson.id} line ${loop.line}`).toContain(`<span>line ${loop.line}</span>`);
    }
  });
  it('every plain table’s row line is a loop (for, while or do), so "the loop ends" is true there', () => {
    for (const lesson of traceLessons) {
      const table = lesson.table;
      if (table.rowsWhen || table.outer || table.then || lesson.conditions?.some(condition => condition.line === table.round.line && condition.role !== 'loop')) continue;
      expect(lessonLines(lesson)[table.round.line - 1], lesson.id).toMatch(/\b(for|while|do)\b/);
    }
  });
  it('follows the column being typed in and points at its line; with none it starts on fib (2567m Q4)', async () => {
    const ctx = await ctxFor(posn2567mq4);
    const typed = card(ctx, paper(ctx, 2, '3'), { focusColumn: 2 });
    expect(typed).toContain('class="trace-crack-figure" data-active="true"');
    const line = ctx.lesson.table.columns[2].line;
    expect(typed).toContain(`line ${line}`);
    expect(card(ctx, paper(ctx, 2, '3'))).toMatch(/<button type="button" class="trace-btn" aria-pressed="true">[\s\S]*?fib[\s\S]*?<\/button>/);
  });
  it('gives each bar a sentence: its row, its value and its change; no change says so, an example row that did not run says so', async () => {
    const ctx = await ctxFor(posn2560q1);
    const markup = card(ctx, [...paper(ctx, 0), ['1', '2', '3', '4'], ['1', '2', '6', '4']], { focusColumn: 2 });
    expect(markup).toContain('+3');
    expect(markup).toMatch(/<span class="trace-sr">[^<]*Round 3: 6, \+3 from Round 2/);
    expect(card(ctx, [...paper(ctx, 0), ['1', '2', '3', '4'], ['1', '2', '3', '4']], { focusColumn: 2 })).toMatch(/Round 3: 3, no change from Round 2/);
    expect(card(ctx, [['', '', '', ''], ['1', '2', '3', '4']])).toMatch(/Round 1: did not run \(example\)/);
  });
  it('draws bars by height with a visible floor and no motion; keeps a printf’s spaces; keeps the focus ring inside the scroll box', () => {
    const css = readFileSync(new URL('./trace.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const crack = css.split('}').filter(block => /\.trace-crack/.test(block.split('{')[0]));
    expect(crack.filter(block => /transition|animation|transform/.test(block))).toEqual([]);
    expect(css).toMatch(/\.trace-crack-bar\{[^}]*height:max\(4px,calc\(var\(--s,0\) \* 100%\)\)/);
    expect(css).toMatch(/\.trace-crack-code code\{white-space:pre-wrap/);
    expect(css).toMatch(/\.trace-crack-bars\{[^}]*padding:6px 6px 0/);
    // Relief 06:38 P2 4: each bar holds its hidden sentence, so it stays inside the scroll box and the page never scrolls sideways.
    expect(css).toMatch(/\.trace-crack-bars>li\{position:relative;/);
    expect(crack.find(block => block.includes('.trace-crack-q{'))).toMatch(/min-width:var\(--target-size\)/);
  });
  it('words for a child, in both languages', () => {
    const keys = Object.keys(traceCopy.en).filter(key => key.startsWith('crack')) as (keyof typeof traceCopy.en)[];
    expect(keys.length).toBeGreaterThanOrEqual(23);
    for (const key of keys) {
      const en = String(traceCopy.en[key]).replace(/\{[a-z]+\}/g, ''); const th = String(traceCopy.th[key]).replace(/\{[a-z]+\}/g, '');
      expect(th, key).toBeTruthy();
      expect(en, key).not.toMatch(/\b(a|A|my|sum|main|break|if|while)\b|\bround/i);
      expect(th, key).not.toMatch(/รอบ|คุณ|เธอ|หนู|นักเรียน|มัน/);
    }
    for (const key of ['crackWhy', 'crackMine', 'crackComputerHelp'] as const) {
      const bare = withoutLearner(traceCopy.th[key]);
      expect(bare, key).not.toMatch(/ {2}|ของ$|ของ /);
    }
  });
});

describe('on the lesson page', () => {
  const lessonPage = async (lesson: TraceLesson, extra: Record<string, unknown> = {}) =>
    renderToStaticMarkup(createElement(TracePlayground, { lesson, locale: 'en', trace: await lesson.trace(), ...extra }));
  // Relief 07:33 P3: the boxed lesson as the player renders it (the box hidden): the box sentence, never the count.
  it('2567m Q4 says the box decides how many rows there are, and shows neither the box value nor a row count', async () => {
    const html = await lessonPage(posn2567mq4);
    const section = html.slice(html.indexOf('<section class="trace-crack"'), html.indexOf('<section class="trace-calc"'));
    expect(section).toContain('holds the unknown box');
    const text = section.replace(/<[^>]+>/g, ' ').replace(/\bline \d+/g, ' ').replace(/Round \d+/g, ' ');
    expect(text).not.toMatch(/\b17\b/);
  });
  it('every lesson has the way in at the top and the card in the deck, before the scratch paper', async () => {
    for (const lesson of traceLessons) {
      const html = await lessonPage(lesson);
      const label = html.slice(html.indexOf('class="trace-sheet-label"'), html.indexOf('</div>', html.indexOf('class="trace-sheet-label"')));
      expect(label, lesson.id).toContain(`<a class="trace-link trace-crack-link" href="#${lesson.id}-crack"`);
      expect(html).toContain(`id="${lesson.id}-crack"`);
      // The deck in the side panel (the Owner, 10 Oct 06:43), after the working table, before the answer.
      const focus = lesson.id === 'posn-2560-q1';
      const deck = focus ? html.slice(html.indexOf('<details class="trace-focus-tools"')) : html.slice(html.indexOf('<div class="trace-panel">'), html.indexOf('class="trace-answer'));
      if (focus) expect(html).toContain('trace-focus-card');
      else expect(html.indexOf('<div class="trace-panel">'), lesson.id).toBeGreaterThan(html.indexOf('class="trace-scratch"'));
      expect(deck.indexOf('class="trace-crack"'), lesson.id).toBeGreaterThan(0);
      expect(deck.indexOf('class="trace-crack"'), lesson.id).toBeLessThan(deck.indexOf('class="trace-calc"'));
    }
  }, 120_000);
  it('after a pass the card holds the computer’s run; once the answer was shown the worked answer has it instead', async () => {
    const section = (html: string) => html.slice(html.indexOf('<section class="trace-crack"'), html.indexOf('<section class="trace-calc"'));
    expect(section(await lessonPage(posn2567mq1, { initialCompleted: true, initialAttempts: 1 }))).toContain('trace-patterns');
    expect(section(await lessonPage(posn2567mq1, { initialCompleted: true, initialAttempts: 1, initialHints: 2, initialAnswerRevealed: true }))).not.toContain('trace-patterns');
    expect(section(await lessonPage(posn2567mq1))).not.toContain('trace-patterns');
    // A retry at half points runs like the first try (the Owner, 9 Oct 19:14 #5): the computer's whole run waits for the
    // retry's own right hand-in, though the lesson was passed before.
    expect(section(await lessonPage(posn2567mq1, { initialCompleted: true, initialAttempts: 1, initialAnswerRevealed: true, initialRetry: true }))).not.toContain('trace-patterns');
  });
});

describe('the "?" (mounted)', () => {
  let root: Root | null = null;
  afterEach(async () => { await act(async () => root?.unmount()); root = null; resetDom(); });
  afterAll(removeDom);
  const lesson = posn2560q1;
  const mount = async (calc: string[], rows?: string[][]) => {
    const trace = await lesson.trace();
    root = createRoot(page.body.appendChild(page.createElement('div')) as unknown as HTMLElement);
    await act(async () => { root!.render(createElement(TracePlayground, { lesson, locale: 'en', trace, initialCode: serializeWorksheet({ ...emptyWorksheet(lesson.table), ...(rows ? { rows } : {}), calc }) })); await settle(); });
  };
  const column = lesson.table.columns.findIndex(each => each.at !== 'start' && each.at !== 'exit');
  const filled = (n: number) => Array.from({ length: n }, (_, k) => lesson.table.columns.map(() => String(k + 2)));
  const question = () => find(element => element.getAttribute('class') === 'trace-crack-q');
  const ask = async () => act(async () => { reactProps(question()).onClick?.(); await settle(); });
  // Relief 06:38 P2 3: the "?" fills the next row in the table; only a row past the table's end goes to the scratch paper.
  it('moves to the next row’s box in the table, in the column the card shows', async () => {
    await mount(['']);
    await ask();
    expect(page.activeElement?.getAttribute('id')).toBe(`${lesson.id}-r${lesson.table.example}-c${column}`);
  });
  it('adds a row to the table when the next one is not there yet', async () => {
    const rows = filled(lesson.table.startRows - lesson.table.example);
    await mount([''], rows);
    await ask();
    expect(page.activeElement?.getAttribute('id')).toBe(`${lesson.id}-r${lesson.table.startRows}-c${column}`);
  });
  it('past the table’s end, starts a scratch-paper line with the row’s name; a full paper says so instead', async () => {
    const rows = filled(lesson.table.maxRows - lesson.table.example);
    await mount(['7*3'], rows);
    await ask();
    expect(page.activeElement?.getAttribute('id')).toBe(`${lesson.id}-calc-1`);
    expect(reactProps(page.activeElement).value).toBe(`Round ${lesson.table.maxRows + 1}: ${lesson.table.columns[column].var} = `);
    // A second press finds the line already started for that row instead of writing it again (Relief 07:33 P3).
    await ask();
    expect(page.activeElement?.getAttribute('id')).toBe(`${lesson.id}-calc-1`);
    expect(find(element => element.getAttribute('id') === `${lesson.id}-calc-2`)).toBeNull();
    await act(async () => root?.unmount()); root = null; resetDom();
    await mount(Array.from({ length: CALC_LINES }, (_, k) => String(k)), rows);
    expect(question()?.getAttribute('aria-disabled')).toBe('true');
    expect(reactProps(question()).onClick).toBeUndefined();
  });
  // Relief's review: the "?" left its focus request armed, so the next render pulled focus back from a table cell.
  it('never pulls focus back after the learner moves on', async () => {
    await mount([''], filled(lesson.table.startRows - lesson.table.example));
    await ask();
    expect(page.activeElement?.getAttribute('id')).toBe(`${lesson.id}-r${lesson.table.startRows}-c${column}`);
    const cell = find(element => element.getAttribute('id') === `${lesson.id}-r${lesson.table.startRows}-c2`)!;
    await act(async () => { cell.focus(); reactProps(cell).onFocus(); await settle(); });
    expect(page.activeElement?.getAttribute('id')).toBe(`${lesson.id}-r${lesson.table.startRows}-c2`);
  });
  it('follows the column being typed in after it has mounted, and marks it only while typing', async () => {
    await mount(['']);
    await act(async () => { reactProps(find(element => element.tagName === 'BUTTON' && element.textContent === 'Trace')).onClick(); await settle(); });
    const cell = find(element => element.getAttribute('id') === `${lesson.id}-r1-c2`)!;
    const figure = () => find(element => element.getAttribute('class') === 'trace-crack-figure');
    const pressed = () => find(element => element.getAttribute('aria-pressed') === 'true' && element.getAttribute('class') === 'trace-btn');
    await act(async () => { cell.focus(); reactProps(cell).onFocus(); await settle(); });
    expect(figure()?.getAttribute('data-active')).toBe('true');
    expect(pressed()?.textContent).toContain(lesson.table.columns[2].var);
    await act(async () => { reactProps(cell).onBlur(); await settle(); });
    expect(figure()?.getAttribute('data-active')).toBeNull();
    expect(pressed()?.textContent).toContain(lesson.table.columns[2].var);
  });
  it('keeps the column while the focus moves straight to another table cell (no blur-then-focus flicker: Relief 09:39 P2 5)', async () => {
    await mount(['']);
    await act(async () => { reactProps(find(element => element.tagName === 'BUTTON' && element.textContent === 'Trace')).onClick(); await settle(); });
    const cell = find(element => element.getAttribute('id') === `${lesson.id}-r1-c2`)!;
    const figure = () => find(element => element.getAttribute('class') === 'trace-crack-figure');
    await act(async () => { cell.focus(); reactProps(cell).onFocus(); await settle(); });
    await act(async () => { reactProps(cell).onBlur({ relatedTarget: { closest: (selector: string) => (selector === '.trace-focus-work' ? {} : null) } }); await settle(); });
    expect(figure()?.getAttribute('data-active')).toBe('true');
    await act(async () => { reactProps(cell).onBlur({ relatedTarget: null }); await settle(); });
    expect(figure()?.getAttribute('data-active')).toBeNull();
  });
  it('starts closed (the Owner 9 Oct 12:40: too much to look at) and opens when the header link is followed', async () => {
    await mount(['']);
    const body = () => find(element => element.getAttribute('id') === `${lesson.id}-crack-body`)!;
    expect(reactProps(body()).hidden).toBe(true);
    const link = find(element => element.getAttribute('href') === `#${lesson.id}-crack`)!;
    await act(async () => { reactProps(link).onClick({ preventDefault() {} }); await settle(); });
    expect(reactProps(body()).hidden).toBe(false);
  });
});
