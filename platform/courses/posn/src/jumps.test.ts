// E7 replay jumps on a small MSVC-compiled fixture (exams/fixture-batch3.*): a for on line 7 inside a for on line 5,
// with an if on line 8. "Finish this loop" lands just after the running inner loop's FALSE check, never past the
// gate, and ON an unanswered quiz stop. The fixture is test-only, not a lesson: every step index below is found in
// its compiled run (re-derived here by trace-build), never typed by hand.
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { buildTrace, lf, readEvidence } from '../scripts/trace-build.ts';
import { ReplayDialog } from './components/ReplayDialog.tsx';
import { copyFor, type Ctx } from './components/shared.ts';
import { conditionProblems, roleOf } from './conditions.ts';
import { loopEnd, loopJump, replayKey, type ReplayActions } from './jumps.ts';
import { traceLessons } from './lessons.ts';
import { checkLamp, narrate } from './narrate.ts';
import { deriveRounds, emptyWorksheet, lessonLines, seekTarget, serializeWorksheet, states, type Reason } from './trace-core.ts';
import type { Copy, Locale, QuizStop, TraceLesson, TraceTable } from './types.ts';

const root = new URL('../', import.meta.url);
const trace = buildTrace(readEvidence(root, 'fixture-batch3'));
const display = lf(readFileSync(new URL('exams/fixture-batch3.display.txt', root), 'utf8')).replace(/\n$/, '');
const all = states(trace);
const n = trace.steps.length;

const c = (en: string, th: string): Copy => ({ en, th });
// Rounds = the outer for (line 5); the for on line 7 is an inner loop.
const table: TraceTable = {
  round: { line: 5, hl: 'y<=3', var: 'y' },
  columns: [
    { id: 'y', var: 'y', line: 5, code: 'y', at: 'start', guide: 'y++' },
    { id: 's', var: 's', line: 9, code: 's = s+x;', guard: true, guide: 's + x' },
  ],
  example: 1, startRows: 2, maxRows: 5,
};
const lesson: TraceLesson = {
  format: 'trace', id: 'fixture-batch3', module: 'posn-fixture', order: 1, time: 5,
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
  narration: {}, lineNotes: {}, forbidden: [],
  conditions: [{ line: 7, hl: 'x<=y', role: 'loop' }, { line: 8, hl: 'x%2==1', role: 'if', then: 9 }],
  starter: serializeWorksheet(emptyWorksheet(table)),
  trace: () => Promise.resolve(trace),
};
const code = lessonLines(lesson);
const rounds = deriveRounds(trace, table, code);
// Event rows on the inner for (line 7), with the outer for (line 5) listed as a loop: both loops read as 'loop', and both
// hold the table's rows (the 2566m Q7 shape), so neither is an inner loop to finish.
const eventTable: TraceTable = { ...table, round: { line: 7, hl: 'x<=y', var: 'x' }, rowsWhen: [{ line: 8, hl: 'x%2==1' }] };
const nested: TraceLesson = { ...lesson, table: eventTable, conditions: [{ line: 5, hl: 'y<=3', role: 'loop' }, lesson.conditions![1]], starter: serializeWorksheet(emptyWorksheet(eventTable)) };
// Only the table's loop and an if: no 'loop' condition, so no button.
const flat: TraceLesson = { ...lesson, conditions: [lesson.conditions![1]] };

/** The nth check of a line that came out true / false, by its index in the compiled run. */
const check = (line: number, cond: boolean, nth = 0) => trace.steps.map((step, i) => (step.kind === 'cond' && step.line === line && step.cond === cond ? i : -1)).filter(i => i >= 0)[nth];
const inner = { true: (nth = 0) => check(7, true, nth), false: (nth = 0) => check(7, false, nth) };
const outer = { true: (nth = 0) => check(5, true, nth), false: (nth = 0) => check(5, false, nth) };

describe('the fixture is real compiled evidence', () => {
  it('was compiled warning-free by MSVC; stdout is the clean program’s; its checks have roles', () => {
    expect(trace.compiler).toMatch(/Microsoft .*C\/C\+\+ Optimizing Compiler Version 19\./);
    expect(trace.stdout).toBe(lf(readFileSync(new URL('exams/fixture-batch3.out', root), 'latin1')));
    expect(conditionProblems(lesson, trace, code)).toEqual([]);
    expect(conditionProblems(nested, trace, code)).toEqual([]);
    expect(rounds.rows.length).toBe(3);
    // The inner loop runs 1, 2, then 3 passes.
    expect([0, 1, 2].map(r => trace.steps.filter((step, i) => step.line === 7 && step.cond === true && i > rounds.rows[r].start && i <= rounds.rows[r].end).length)).toEqual([1, 2, 3]);
  });
});

describe('loopEnd: where "Finish this loop" lands', () => {
  it('inside the inner loop: just after its FALSE check, so "this loop ends" has played', () => {
    for (let at = inner.true(0) + 1; at <= inner.false(0); at++) expect(loopEnd(lesson, trace, code, at)).toBe(inner.false(0) + 1);
    // Round 2: from its first pass or its second, the same landing.
    expect(loopEnd(lesson, trace, code, inner.true(1) + 1)).toBe(inner.false(1) + 1);
    expect(loopEnd(lesson, trace, code, inner.true(2) + 1)).toBe(inner.false(1) + 1);
    const landing = inner.false(1) + 1;
    expect(checkLamp(lesson, trace, rounds, landing, 'en', all)).toMatchObject({ step: inner.false(1), state: false, label: 'Loop check, line 7', text: '3<=2 is false: this loop ends' });
    expect(narrate(lesson, trace, rounds, landing - 1, 'th', all)).toBe('บรรทัด 7: x<=y หรือไม่? 3<=2 เป็นเท็จ ลูปนี้จึงจบ');
  });
  it('null at the table’s own loop level, before the first check and after the end', () => {
    expect(loopEnd(lesson, trace, code, 0)).toBe(null);
    expect(loopEnd(lesson, trace, code, outer.true(0) + 1)).toBe(null);
    // The inner loop has just ended: back at the table's level (the printf of the round) until the next pass.
    expect(loopEnd(lesson, trace, code, inner.false(0) + 1)).toBe(null);
    expect(loopEnd(lesson, trace, code, inner.false(0) + 2)).toBe(null);
    for (const at of [outer.false(0), outer.false(0) + 1, n, n + 5]) expect(loopEnd(lesson, trace, code, at)).toBe(null);
  });
  it('a loop that holds the table’s rows is not an inner loop: no jump and no button (it would skip whole rows)', () => {
    expect(roleOf(nested, code, trace.steps[outer.true(0)]).role).toBe('loop');
    expect(roleOf(nested, code, trace.steps[inner.true(0)]).role).toBe('loop');
    for (let at = 0; at <= n; at++) {
      expect(loopEnd(nested, trace, code, at)).toBe(null);
      expect(loopJump(nested, trace, code, at)).toBe(null);
    }
    // Cached per trace AND lesson: the one-loop lesson still jumps from the same step.
    expect(loopEnd(lesson, trace, code, inner.true(0) + 1)).toBe(inner.false(0) + 1);
  });
  it('shipped lessons: 2566m Q7’s only loop holds its rows (no button); the nested-loop lessons finish their inner for', async () => {
    const buttonLine = async (id: string) => {
      const use = traceLessons.find(entry => entry.id === id)!;
      return loopJump(use, await use.trace(), lessonLines(use), 0)?.line ?? null;
    };
    expect(await buttonLine('posn-2566m-q7')).toBe(null);
    expect(await buttonLine('posn-2560-q9')).toBe(null);
    for (const [id, line] of [['posn-2567m-q7', 13], ['posn-2563-q2', 8], ['posn-2563-q3', 9], ['posn-2564-q1', 8], ['posn-2565-q1', 8], ['posn-2565-q2', 9]] as const)
      expect(await buttonLine(id)).toBe(line);
  }, 30_000);
  it('two inner loops open at once (2563 Q3: the for on line 11 inside the for on line 9): line 11 first, then line 9', async () => {
    const q3 = traceLessons.find(entry => entry.id === 'posn-2563-q3')!; const run = await q3.trace(); const text = lessonLines(q3);
    const at = (line: number, cond: boolean, from = 0) => run.steps.findIndex((step, i) => i >= from && step.kind === 'cond' && step.line === line && step.cond === cond);
    // Inside the first pass of line 11's loop, which runs inside the first pass of line 9's: both are open.
    const inner = at(11, true) + 1;
    expect(at(9, true)).toBeLessThan(inner);
    expect(at(9, false)).toBeGreaterThan(at(11, false));
    expect(loopJump(q3, run, text, inner)).toEqual({ line: 11, to: at(11, false) + 1 });
    // Landed after line 11 ends: line 9's loop is still running, so the button now finishes it.
    const landed = at(11, false) + 1;
    expect(loopJump(q3, run, text, landed)).toEqual({ line: 9, to: at(9, false) + 1 });
    expect(checkLamp(q3, run, deriveRounds(run, q3.table, text), at(9, false) + 1, 'en', states(run))).toMatchObject({ label: 'Loop check, line 9', state: false });
    // Then back at the table's level: no loop to finish until line 9 runs again.
    expect(loopJump(q3, run, text, at(9, false) + 1)).toEqual({ line: 9, to: null });
  });
  it('the button’s loop: the running one, else the last one checked, else the first; no button without a loop condition', () => {
    expect(loopJump(lesson, trace, code, 0)).toEqual({ line: 7, to: null });
    expect(loopJump(lesson, trace, code, inner.true(0) + 1)).toEqual({ line: 7, to: inner.false(0) + 1 });
    expect(loopJump(lesson, trace, code, inner.false(0) + 1)).toEqual({ line: 7, to: null });
    for (let at = 0; at <= n; at++) expect(loopJump(flat, trace, code, at)).toBe(null);
  });
  it('every shipped lesson: a jump always moves forward and lands just after a FALSE loop check', async () => {
    for (const use of traceLessons) {
      const run = await use.trace(); const text = lessonLines(use);
      for (let at = 0; at <= run.steps.length; at++) {
        const to = loopEnd(use, run, text, at);
        if (to === null) continue;
        expect(to).toBeGreaterThan(at);
        const landed = run.steps[to - 1];
        expect(landed.kind === 'cond' && landed.cond === false && roleOf(use, text, landed).role === 'loop').toBe(true);
      }
    }
  }, 20_000);
});

describe('the jump goes through seekTarget: never past the gate, and ON an unanswered quiz stop', () => {
  // Round 3, first pass of the inner loop: line 9 (s = s+x) runs twice before the loop ends.
  const at = inner.true(3) + 1; const to = loopEnd(lesson, trace, code, at)!;
  const quiz = trace.steps.findIndex((step, i) => i > at && i < to && step.line === 9);
  it('stops on a quiz stop inside the skipped range while quiz stops apply, and passes it once they do not', () => {
    expect(quiz).toBeGreaterThan(at);
    expect(seekTarget(at, to, n, [quiz], true)).toBe(quiz);
    expect(seekTarget(at, to, n, [quiz], false)).toBe(to);
    // Standing on the quiz stop: the jump does not move (the button is disabled there).
    expect(seekTarget(quiz, to, n, [quiz], true)).toBe(quiz);
  });
  it('a gate limit before the loop ends: it lands on the limit', () => {
    const limit = to - 3;
    expect(seekTarget(at, to, limit, [], true)).toBe(limit);
    expect(seekTarget(at, to, limit, [to - 1], true)).toBe(limit);
  });
});

const quizStop = (at: number): QuizStop => ({ at, var: 's', prompt: c('What will s be?', 's จะเป็นเท่าไร?'), why: c('s grows.', 's เพิ่มขึ้น'), notYet: c('Not yet.', 'ยังไม่ใช่') });
function renderReplay(start: number, { use = lesson, locale = 'en' as Locale, gate = { limit: n, reason: 'all' as Reason }, open = false } = {}) {
  const ctx: Ctx = { id: use.id, locale, t: copyFor(locale, use), lesson: use, trace, rounds: deriveRounds(trace, use.table, code), memory: all, code };
  return renderToStaticMarkup(createElement(ReplayDialog, {
    ctx, gate, start, open, trap: open ? '' : 'ok', mine: [], flag: null,
    onTrap: () => undefined, onWatched: () => undefined, onClose: () => undefined,
  }));
}
const button = (html: string) => html.match(/<button[^>]*class="trace-btn trace-loop-end"[^>]*>[\s\S]*?<\/button>/)?.[0] ?? '';

describe('the "Finish this loop" button (SSR)', () => {
  it('sits under the check lamp, outside the control bar, with its key and the loop’s line', () => {
    const html = renderReplay(inner.true(0) + 1);
    const tag = button(html);
    expect(tag).toContain('aria-keyshortcuts="Shift+ArrowRight"');
    expect(tag).not.toContain('aria-disabled');
    expect(tag).toContain('<span>Finish this loop (line 7)</span>');
    expect(tag).toMatch(/<svg[^>]*aria-hidden="true"/);
    const lampEnd = html.indexOf('</p>', html.indexOf('class="trace-lamp"'));
    expect(html.indexOf('trace-loop-end')).toBeGreaterThan(lampEnd);
    expect(html.indexOf('trace-loop-end')).toBeLessThan(html.indexOf('trace-screen-box'));
    expect(html.slice(html.indexOf('class="trace-controls"'))).not.toContain('trace-loop-end');
  });
  it('is shown but aria-disabled at the table’s level, at the end, on a quiz stop and at the gate’s limit', () => {
    for (const start of [0, outer.true(0) + 1, inner.false(0) + 1, n]) expect(button(renderReplay(start))).toContain('aria-disabled="true"');
    const at = inner.true(0) + 1;
    expect(button(renderReplay(at, { use: { ...lesson, quiz: [quizStop(at)] }, open: true }))).toContain('aria-disabled="true"');
    expect(button(renderReplay(at, { use: { ...lesson, quiz: [quizStop(at + 1)] }, open: true }))).not.toContain('aria-disabled');
    expect(button(renderReplay(at, { gate: { limit: at, reason: 'example' } }))).toContain('aria-disabled="true"');
    expect(button(renderReplay(at, { gate: { limit: at + 1, reason: 'example' } }))).not.toContain('aria-disabled');
  });
  it('reads naturally in Thai, pronoun-free, with the same line', () => {
    const tag = button(renderReplay(inner.true(0) + 1, { locale: 'th' }));
    expect(tag).toContain('<span>ไปจนลูปบรรทัด 7 จบ</span>');
    expect(tag).toContain('aria-keyshortcuts="Shift+ArrowRight"');
    expect(button(renderReplay(0, { locale: 'th' }))).toContain('aria-disabled="true"');
  });
  it('is not there when every loop holds the table’s rows, or with no loop condition', () => {
    for (const use of [nested, flat]) for (const start of [0, inner.true(0) + 1, n]) expect(renderReplay(start, { use })).not.toContain('trace-loop-end');
  });
  it('shares one dock with the check lamp (lamp, then button: the phone’s sticky bar); without the button the lamp stands alone', () => {
    for (const start of [0, inner.true(0) + 1, inner.false(0) + 1, n]) {
      const html = renderReplay(start);
      const dock = html.match(/<div class="trace-lamp-dock">([\s\S]*?)<\/div>/)?.[1] ?? '';
      // Exactly the lamp, then the button, in DOM (and focus) order; nothing else in the dock.
      expect(dock).toMatch(/^<p class="trace-lamp"[^>]*>[\s\S]*?<\/p><button[^>]*class="trace-btn trace-loop-end"[^>]*>[\s\S]*?<\/button>$/);
      expect(html.match(/class="trace-lamp"/g)?.length).toBe(1);
      expect(html.match(/trace-lamp-dock/g)?.length).toBe(1);
    }
    for (const use of [nested, flat]) {
      const html = renderReplay(inner.true(0) + 1, { use });
      expect(html).not.toContain('trace-lamp-dock');
      expect(html).toMatch(/<\/dl><p class="trace-lamp"[^>]*>[\s\S]*?<\/p><div class="trace-screen-box">/);
    }
  });
});

describe('the dialog’s keys', () => {
  const calls: string[] = [];
  const actions = Object.fromEntries(['next', 'back', 'nextRound', 'previousRound', 'finishLoop', 'start', 'end'].map(name => [name, () => { calls.push(name); }])) as ReplayActions;
  const press = (key: string, loop: boolean) => { calls.length = 0; replayKey(key, loop, actions)?.(); return calls[0] ?? null; };
  it('Shift+ArrowRight finishes the loop when the lesson has the button; otherwise it is the next step, as before', () => {
    expect(press('ArrowRight', true)).toBe('finishLoop');
    expect(press('ArrowRight', false)).toBe('next');
  });
  it('the other keys are unchanged, with or without Shift', () => {
    for (const loop of [true, false]) {
      expect(press('ArrowLeft', loop)).toBe('back');
      expect(press('PageDown', loop)).toBe('nextRound');
      expect(press('PageUp', loop)).toBe('previousRound');
      expect(press('Home', loop)).toBe('start');
      expect(press('End', loop)).toBe('end');
      expect(press('a', loop)).toBe(null);
    }
  });
});
