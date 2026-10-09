import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { keepNewestInView, PatternStrips, ruleText } from './components/PatternStrips.tsx';
import { lessonWords, ProseContext } from './components/Prose.tsx';
import { ReplayDialog } from './components/ReplayDialog.tsx';
import { copyFor, type Ctx } from './components/shared.ts';
import { traceLessons } from './lessons.ts';
import { posn2560q1 } from './lessons/theory2560.ts';
import { posn2567mq1, posn2567mq4 } from './lessons/theory2567m.ts';
import { columnPatterns, type ColumnStrip } from './patternStrips.ts';
import { PATTERN_MIN_PASSES, type Pattern } from './patterns.ts';
import { deriveRounds, lessonLines, states, type Reason } from './trace-core.ts';
import type { Locale, TraceLesson } from './types.ts';

// Pattern strips (Owner, 8 Oct): real lessons and their compiled traces, server-rendered.
async function ctxFor(lesson: TraceLesson, locale: Locale = 'en'): Promise<Ctx> {
  const trace = await lesson.trace();
  const code = lessonLines(lesson);
  return { id: 'test', locale, t: copyFor(locale, lesson), lesson, trace, rounds: deriveRounds(trace, lesson.table, code), memory: states(trace), code };
}
const html = (ctx: Ctx, at: number, named: boolean) => renderToStaticMarkup(createElement(PatternStrips, { ctx, at, named }));
/** The step at which exactly `n` passes of the table are shown. */
const after = (ctx: Ctx, n: number) => ctx.rounds.rows[n - 1].start + 1;
const captions = (markup: string) => [...markup.matchAll(/<figcaption>(.*?)<\/figcaption>/g)].map(match => match[1]);
const rules = (markup: string) => [...markup.matchAll(/data-rule="([a-z]+)"/g)].map(match => match[1]);

// Every lesson with a long loop (more than 10 passes), with its compiled trace.
const load = (id: string) => JSON.parse(readFileSync(new URL(`./traces/${id}.trace.json`, import.meta.url), 'utf8'));
const longLessons = traceLessons.filter(lesson => {
  try { return deriveRounds(load(lesson.id), lesson.table, lessonLines(lesson)).rows.length >= PATTERN_MIN_PASSES; } catch { return false; }
});

/**
 * Independent check that a named rule holds: every value after the first is what the rule predicts from the values
 * before it (and, for "adds", the other column in the same pass or the pass before). Gaps are skipped as findPattern
 * skips them. A rule inside each outer pass is checked in each outer pass that has four or more values.
 */
function holds(pattern: Pattern, values: number[], other: (number | null)[] | undefined): boolean {
  switch (pattern.kind) {
    case 'same': return values.every(value => value === pattern.value);
    case 'step': return values.every((value, k) => k === 0 || value - values[k - 1] === pattern.by);
    case 'adds': return !!other && values.every((value, k) => k === 0 || value - values[k - 1] === other[k - pattern.shift]);
    case 'growing': return values.every((value, k) => k === 0 || value - values[k - 1] === pattern.first + (k - 1) * pattern.change);
    case 'times': return values.every((value, k) => k === 0 || value === values[k - 1] * pattern.by);
    case 'cycle': return values.every((value, k) => value === pattern.values[k % pattern.period]);
  }
}
function ruleHolds(strip: ColumnStrip, strips: ColumnStrip[]): boolean {
  const pattern = strip.pattern!;
  const other = pattern.kind === 'adds' ? strips.find(s => s.id === pattern.column)?.values : undefined;
  if (!strip.within) return holds(pattern, strip.values.filter((v): v is number => v !== null), other);
  const starts = [0, ...strip.breaks.flatMap((b, r) => (b ? [r] : []))];
  return starts.every((from, k) => {
    const part = strip.values.slice(from, starts[k + 1] ?? strip.values.length).filter((v): v is number => v !== null);
    // The outer variable's "stays" inside each pass means each pass keeps its own value.
    return part.length < 2 || holds(pattern.kind === 'same' ? { kind: 'same', value: part[0] } : pattern, part, undefined);
  });
}

describe('pattern strips under the computer’s table', () => {
  it('name each rule in words once the whole loop has played (102 passes)', async () => {
    const ctx = await ctxFor(posn2567mq1);
    const full = html(ctx, ctx.trace.steps.length, true);
    expect(ctx.rounds.rows.length).toBe(102);
    expect(full).toContain('The computer’s rows as bars');
    expect(full).toContain('Each rule is read from the whole loop.');
    expect(full).toMatch(/goes up by \d+ each pass/);
    expect(full).toMatch(/adds the .*x.* of the (same pass|pass before), each pass/);
    expect((full.match(/<svg/g) ?? []).length).toBe(ctx.lesson.table.columns.length);
    expect((full.match(/class="trace-pattern-bar"/g) ?? []).length + (full.match(/data-last="true"/g) ?? []).length).toBeGreaterThan(100);
  });
  it('show only the passes the replay has reached: no bar ahead of the table', async () => {
    const ctx = await ctxFor(posn2567mq1);
    const at = after(ctx, 21);
    for (const named of [false, true]) {
      const bars = (html(ctx, at, named).match(/<rect /g) ?? []).length;
      expect(bars).toBe(ctx.lesson.table.columns.length * 21);
    }
  });
  // Relief 8 Oct 23:50 U: a rule read from four values was stated as fact where the next pass breaks it, at the very
  // cell a paper gate pauses on. While the learner works, a strip shows bars and its name only.
  it('name no rule at any step while the replay is still gated, in every long lesson', async () => {
    for (const lesson of longLessons) {
      const ctx = await ctxFor(lesson);
      for (let n = PATTERN_MIN_PASSES; n <= ctx.rounds.rows.length; n++) {
        const markup = html(ctx, after(ctx, n), false);
        expect(new Set(rules(markup)), `${lesson.id} after ${n} passes`).toEqual(new Set(['bars']));
        expect(markup).toContain('The rules are named once the answer is right or shown.');
        expect(markup).not.toMatch(/each pass|stays|repeats every|no simple rule/);
      }
    }
  }, 20_000); // Every long lesson at every gated step: about 4 s alone, past the 5 s default under a full run.
  it('once the whole loop may be seen, name the rule of the whole loop at every step, the same as at the end', async () => {
    for (const lesson of longLessons) {
      const ctx = await ctxFor(lesson);
      const end = captions(html(ctx, ctx.trace.steps.length, true));
      expect(captions(html(ctx, after(ctx, PATTERN_MIN_PASSES), true)), lesson.id).toEqual(end);
    }
  });
  it('every named rule holds for every pass of the loop, in every long lesson', async () => {
    const report: string[] = [];
    for (const lesson of longLessons) {
      const ctx = await ctxFor(lesson);
      const strips = columnPatterns(lesson, ctx.trace, ctx.rounds, ctx.trace.steps.length);
      for (const strip of strips) if (strip.pattern && !ruleHolds(strip, strips)) report.push(`${lesson.id} ${strip.label} ${JSON.stringify(strip.pattern)}`);
    }
    expect(longLessons.length).toBeGreaterThanOrEqual(20);
    expect(report).toEqual([]);
  });
  // V: the section's presence must not tell how many passes the loop has (2567m Q4's boxed answer is its pass count).
  it('appear once more than 10 passes are shown, never from the loop’s total', async () => {
    const ctx = await ctxFor(posn2567mq4);
    expect(ctx.rounds.rows.length).toBeGreaterThan(PATTERN_MIN_PASSES);
    expect(html(ctx, after(ctx, PATTERN_MIN_PASSES - 1), false)).toBe('');
    expect(html(ctx, after(ctx, PATTERN_MIN_PASSES), false)).toContain('The computer’s rows as bars');
    const short = await ctxFor(posn2560q1);
    expect(short.rounds.rows.length).toBe(11);
    expect(html(short, short.trace.steps.length, true)).toContain('The computer’s rows as bars');
  });
  // W: two loops in sequence are not an outer and an inner loop.
  it('never say "inside each pass of the outer loop" for two loops in sequence', async () => {
    const sequence = longLessons.filter(lesson => lesson.table.then && !lesson.table.outer);
    expect(sequence.length).toBeGreaterThan(0);
    for (const lesson of sequence) {
      const ctx = await ctxFor(lesson);
      expect(html(ctx, ctx.trace.steps.length, true), lesson.id).not.toMatch(/outer loop/);
    }
  });
  // X: fib(k) = fib(k-1) + mx(k-1) in 2567m Q4; adding the same row's mx gives the wrong next value.
  it('say whether "adds" takes the other column from the same pass or the pass before', async () => {
    const ctx = await ctxFor(posn2567mq4);
    const strips = columnPatterns(ctx.lesson, ctx.trace, ctx.rounds, ctx.trace.steps.length);
    const adds = strips.filter(strip => strip.pattern?.kind === 'adds');
    expect(adds.length).toBeGreaterThan(0);
    const full = html(ctx, ctx.trace.steps.length, true);
    for (const strip of adds) {
      const pattern = strip.pattern as Extract<Pattern, { kind: 'adds' }>;
      expect(full).toContain(pattern.shift ? 'of the pass before, each pass' : 'of the same pass, each pass');
    }
    expect(adds.some(strip => (strip.pattern as Extract<Pattern, { kind: 'adds' }>).shift === 1)).toBe(true);
  });
  // Z: the caption carries the meaning; the bars are decoration, and the section is named by its heading.
  it('hide the bars from screen readers and label the section by its heading', async () => {
    const ctx = await ctxFor(posn2567mq1);
    const full = html(ctx, ctx.trace.steps.length, true);
    expect((full.match(/<svg[^>]*aria-hidden="true"/g) ?? []).length).toBe(ctx.lesson.table.columns.length);
    expect(full).not.toMatch(/role="img"/);
    const id = full.match(/<section class="trace-patterns" aria-labelledby="([^"]+)"/)?.[1];
    expect(id).toBeTruthy();
    expect(full).toContain(`<h3 id="${id}">`);
    expect(full).not.toMatch(/<section[^>]*aria-label=/);
  });
  // Y: a 918 px strip scrolls inside its own box; nothing between it and the replay column may take its width.
  it('keep a wide strip from widening the replay column or the worked answer', () => {
    const css = readFileSync(new URL('./trace.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    // Every block that names the selector, outside media queries.
    const rule = (selector: string) => css.split('}').filter(block => block.split('{').length === 2 && block.split('{')[0].split(',').map(s => s.trim()).includes(selector)).join('}');
    for (const selector of ['.trace-patterns', 'details.trace-computer', '.trace-worked', '.trace-pattern', '.trace-replay-state', '.trace-replay-table'])
      expect(rule(selector), selector).toMatch(/min-width:0/);
    expect(rule('.trace-pattern-scroll')).toMatch(/overflow-x:auto/);
  });
  // Relief's P3s on the strips.
  it('say "less than the last" when each change shrinks', () => {
    const t = copyFor('en', posn2567mq1);
    const strip = { id: 'c', label: 'v', letters: false, values: [], breaks: [], pattern: null, within: false } as ColumnStrip;
    expect(ruleText(t, strip, { kind: 'growing', first: 10, change: -2 }, false)).toBe('v changes by 10, then 8, then 6: each change is 2 less than the last.');
    expect(ruleText(t, strip, { kind: 'growing', first: 1, change: 2 }, false)).toBe('v changes by 1, then 3, then 5: each change is 2 more than the last.');
  });
  it('treat a column as letters only when every value it shows is one non-digit character, and draw letters with height', async () => {
    let letterStrips = 0;
    for (const lesson of longLessons) {
      const ctx = await ctxFor(lesson);
      const strips = columnPatterns(lesson, ctx.trace, ctx.rounds, ctx.trace.steps.length);
      lesson.table.columns.forEach((column, c) => {
        if (!strips[c].letters || column.at !== 'out') return;
        const texts = ctx.rounds.rows.map(round => round.cells[column.id]?.value.trim()).filter(text => text && text !== '?' && text !== '□');
        expect(texts.every(text => [...text!].length === 1 && !/[0-9]/.test(text!)), `${lesson.id} ${column.id}`).toBe(true);
      });
      for (const strip of strips.filter(s => s.letters && new Set(s.values.filter(v => v !== null)).size > 1)) {
        letterStrips++;
        const own = renderToStaticMarkup(createElement(PatternStrips, { ctx: { ...ctx, lesson: { ...lesson, table: { ...lesson.table, columns: lesson.table.columns.filter(column => column.id === strip.id) } } }, at: ctx.trace.steps.length, named: true }));
        const tall = [...own.matchAll(/height="(\d+)" rx="1.5"/g)].map(m => Number(m[1]));
        expect(Math.max(...tall) - Math.min(...tall), `${lesson.id} ${strip.label} is not flat`).toBeGreaterThan(10);
      }
    }
    expect(letterStrips).toBeGreaterThan(0);
  });
  // Relief 9 Oct 00:30 P3s.
  it('never say "no simple rule": a column without a named rule shows its bars and name only (P3 2)', async () => {
    let none = 0;
    for (const lesson of longLessons) {
      const ctx = await ctxFor(lesson);
      const full = html(ctx, ctx.trace.steps.length, true);
      expect(full, lesson.id).not.toMatch(/no simple rule/);
      none += rules(full).filter(rule => rule === 'none').length;
    }
    expect(none).toBeGreaterThan(0);
  });
  it('give letters only rules about letters: same, a step along the alphabet, or a repeat (P3 3)', async () => {
    for (const lesson of longLessons) {
      const ctx = await ctxFor(lesson);
      for (const strip of columnPatterns(lesson, ctx.trace, ctx.rounds, ctx.trace.steps.length))
        if (strip.letters && strip.pattern) expect(['same', 'step', 'cycle'], `${lesson.id} ${strip.label}`).toContain(strip.pattern.kind);
    }
  });
  it('name a strip by its variable, and "sum (line 9)" only when the table has two columns of it (P3 4)', async () => {
    const twice = longLessons.find(lesson => lesson.table.columns.some(column => column.at !== 'out' && column.at !== 'start' && column.at !== 'end'
      && lesson.table.columns.filter(other => other.at !== 'out' && other.var === column.var).length > 1))!;
    expect(twice).toBeTruthy();
    for (const lesson of longLessons) {
      const ctx = await ctxFor(lesson);
      expect(captions(html(ctx, ctx.trace.steps.length, true)).join(' '), lesson.id).not.toContain('→');
    }
    const ctx = await ctxFor(twice);
    expect(html(ctx, ctx.trace.steps.length, true)).toMatch(/\(line \d+\)/);
  });
  it('keep the newest bar in view now and when a folded table opens, with no silent tab stop (P3 5)', () => {
    const fold = new EventTarget();
    const box = { scrollLeft: 0, scrollWidth: 500, clientWidth: 600, closest: () => fold } as unknown as HTMLElement;
    const measured: boolean[] = [];
    const stop = keepNewestInView(box, scrolls => measured.push(scrolls));
    expect(box.scrollLeft).toBe(500);
    // A strip that fits its box is no tab stop; one that overflows is (Relief 9 Oct 01:58).
    expect(measured).toEqual([false]);
    (box as { scrollWidth: number }).scrollWidth = 900; fold.dispatchEvent(new Event('toggle'));
    expect(box.scrollLeft).toBe(900);
    expect(measured).toEqual([false, true]);
    stop(); (box as { scrollWidth: number }).scrollWidth = 1200; fold.dispatchEvent(new Event('toggle'));
    expect(box.scrollLeft).toBe(900);
  });
  // P3 6: the gate wiring through the real replay dialog, not only the component.
  it('wire the replay gate: bars only while gated, the whole-loop rules once the gate is "all"', async () => {
    const lesson = posn2567mq1, ctx = await ctxFor(lesson), at = after(ctx, 30);
    const replay = (reason: Reason) => renderToStaticMarkup(createElement(ProseContext.Provider, { value: { locale: 'en', words: lessonWords(lesson, ctx.trace, ctx.code), learner: '' } },
      createElement(ReplayDialog, { ctx, gate: { limit: ctx.trace.steps.length, reason }, start: at, open: reason !== 'all', trap: 'ok', mine: [], flag: null,
        onTrap: () => undefined, onWatched: () => undefined, onClose: () => undefined })));
    for (const reason of ['example', 'hint1', 'hint2', 'paper', 'early', 'box', 'match'] as Reason[]) expect(new Set(rules(replay(reason))), reason).toEqual(new Set(['bars']));
    const open = rules(replay('all'));
    expect(open.length).toBeGreaterThan(0);
    expect(open).not.toContain('bars');
    // Relief 9 Oct 01:02 and 01:58: each box is a named group; it becomes a tab stop only once measured to overflow.
    expect(html(ctx, at, true).match(/<div class="trace-pattern-scroll" role="group" aria-label="The values of [^"]+, pass by pass">/g)?.length).toBe(ctx.lesson.table.columns.length);
    expect(ruleText(ctx.t, columnPatterns(lesson, ctx.trace, ctx.rounds, at)[0], null)).not.toMatch(/no simple rule/);
  });
  // Owner, 9 Oct 05:17 ("i cant even find where it is"): on a phone the strips no longer hide in the closed table.
  it('sit outside the folded "Computer’s table" in the narrow replay', async () => {
    const lesson = posn2567mq1, ctx = await ctxFor(lesson), at = after(ctx, 30);
    const markup = renderToStaticMarkup(createElement(ProseContext.Provider, { value: { locale: 'en', words: lessonWords(lesson, ctx.trace, ctx.code), learner: '' } },
      createElement(ReplayDialog, { ctx, gate: { limit: ctx.trace.steps.length, reason: 'all' }, start: at, open: false, trap: 'ok', mine: [], flag: null,
        onTrap: () => undefined, onWatched: () => undefined, onClose: () => undefined })));
    const details = markup.slice(markup.indexOf('<details class="trace-computer"'), markup.indexOf('</details>'));
    expect(details).not.toContain('trace-patterns');
    expect(markup.indexOf('class="trace-patterns"')).toBeGreaterThan(markup.indexOf('</details>'));
  });
  it('speak Thai on the Thai page', async () => {
    const ctx = await ctxFor(posn2567mq1, 'th');
    const full = html(ctx, ctx.trace.steps.length, true);
    expect(full).toContain('แถวของคอมพิวเตอร์เป็นแท่ง');
    expect(full).toMatch(/เพิ่มขึ้นทีละ \d+ ทุกรอบ/);
    expect(html(ctx, after(ctx, 20), false)).toContain('กฎจะบอกเมื่อคำตอบถูก หรือเมื่อเปิดดูตัวอย่างคำตอบแล้ว');
  });
});
