import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PatternStrips } from './components/PatternStrips.tsx';
import { copyFor, type Ctx } from './components/shared.ts';
import { posn2560q1 } from './lessons/theory2560.ts';
import { posn2567mq1 } from './lessons/theory2567m.ts';
import { deriveRounds, lessonLines, states } from './trace-core.ts';
import type { Locale, TraceLesson } from './types.ts';

// Pattern strips (Owner, 8 Oct): real lessons and their compiled traces, server-rendered.
async function ctxFor(lesson: TraceLesson, locale: Locale = 'en'): Promise<Ctx> {
  const trace = await lesson.trace();
  const code = lessonLines(lesson);
  return { id: 'test', locale, t: copyFor(locale, lesson), lesson, trace, rounds: deriveRounds(trace, lesson.table, code), memory: states(trace), code };
}
const html = (ctx: Ctx, at: number) => renderToStaticMarkup(createElement(PatternStrips, { ctx, at }));

describe('pattern strips under the computer’s table', () => {
  it('appear for a loop of more than 10 passes and name each rule in words (102 passes)', async () => {
    const ctx = await ctxFor(posn2567mq1);
    const full = html(ctx, ctx.trace.steps.length);
    expect(ctx.rounds.rows.length).toBe(102);
    expect(full).toContain('Patterns in the loop');
    expect(full).toMatch(/goes up by \d+ each pass/);
    expect(full).toMatch(/adds .*x.* each pass/);
    expect((full.match(/<svg/g) ?? []).length).toBe(ctx.lesson.table.columns.length);
    expect((full.match(/class="trace-pattern-bar"/g) ?? []).length + (full.match(/data-last="true"/g) ?? []).length).toBeGreaterThan(100);
  });
  it('show only the passes the replay has reached: no bar ahead of the table', async () => {
    const ctx = await ctxFor(posn2567mq1);
    const at = ctx.rounds.rows[20].start + 1;
    const early = html(ctx, at);
    const bars = (early.match(/<rect /g) ?? []).length;
    expect(bars).toBe(ctx.lesson.table.columns.length * ctx.rounds.rows.filter(round => round.start < at).length);
    expect(bars).toBeLessThan(ctx.lesson.table.columns.length * 30);
  });
  it('say nothing before four values of a column are shown', async () => {
    const ctx = await ctxFor(posn2567mq1);
    expect(html(ctx, ctx.rounds.rows[2].start + 1)).toMatch(/no simple rule yet/);
  });
  it('stay away from a short loop (11 passes is the first long one)', async () => {
    const ctx = await ctxFor(posn2560q1);
    expect(ctx.rounds.rows.length).toBe(11);
    expect(html(ctx, ctx.trace.steps.length)).toContain('Patterns in the loop');
    const short = { ...ctx, rounds: { ...ctx.rounds, rows: ctx.rounds.rows.slice(0, 10) } };
    expect(html(short, ctx.trace.steps.length)).toBe('');
  });
  it('speak Thai on the Thai page', async () => {
    const ctx = await ctxFor(posn2567mq1, 'th');
    const full = html(ctx, ctx.trace.steps.length);
    expect(full).toContain('รูปแบบในลูป');
    expect(full).toMatch(/เพิ่มขึ้นทีละ \d+ ทุกรอบ/);
  });
});
