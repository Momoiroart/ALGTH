// The texts at a replay stop say where it really is (Relief's 01:40 and 08:28 P3s), in every lesson, from its compiled
// run: a stop inside a round or before it starts (a printed letter written at the end of the round before, a value
// written before the round's check), an output or extra-row stop moved before the difference, a box's stop before the
// last round, and the gate's note on a tie with the paper's own stop.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { boxed, boxStop } from './box.ts';
import { lessonWords, ProseContext } from './components/Prose.tsx';
import { ReplayDialog } from './components/ReplayDialog.tsx';
import { diffText } from './components/ResultCard.tsx';
import { copyFor, type Ctx } from './components/shared.ts';
import { hintCopy, traceCopy } from './copy.ts';
import { traceLessons } from './lessons.ts';
import { TracePlayground } from './TracePlayground.tsx';
import { deriveRounds, fill, hintLimit, lessonLines, lines, paperLimit, reach, replayLimit, serializeWorksheet, states, type Reason } from './trace-core.ts';
import type { Locale, Worksheet } from './types.ts';

/** The page's text with tags dropped and entities read (&lt; -> <). */
const text = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"');
/** Every lesson as the player shows it (box.ts boxed), with its rounds, box stop, table and printed answer. */
const all = await Promise.all(traceLessons.map(async raw => {
  const original = await raw.trace(); const { lesson, trace } = boxed(raw, original);
  const code = lessonLines(lesson); const rounds = deriveRounds(trace, lesson.table, code); const boxAt = boxStop(raw, original);
  const grid = rounds.rows.map(round => lesson.table.columns.map(column => round.cells[column.id]?.value ?? ''));
  const answer = lesson.answer ? '' : lines(trace.stdout, lesson.spacing).join('\n');
  const ctx = (locale: Locale): Ctx => ({ id: lesson.id, locale, t: copyFor(locale, lesson), lesson, trace, rounds, memory: states(trace), code });
  const gate = (hints: number, rows: string[][] | null, written = answer) => replayLimit(trace, rounds, lesson.table, {
    passed: false, revealed: false, hints, last: rows ? { answer: written, rows: rows.slice(lesson.table.example) } : null, answerIsPrinted: !lesson.answer, spacing: lesson.spacing, boxAt,
  });
  return { raw, original, lesson, trace, rounds, boxAt, grid, answer, ctx, gate };
}));
const find = (id: string) => all.find(entry => entry.lesson.id === id)!;
/** The replay dialog opened at its gate's limit, where it shows the gate's note. */
const replayAt = (ctx: Ctx, gate: { limit: number; reason: Reason }) => text(renderToStaticMarkup(createElement(ProseContext.Provider, { value: { locale: ctx.locale, words: lessonWords(ctx.lesson, ctx.trace, ctx.code), learner: '' } }, createElement(ReplayDialog, {
  ctx, gate, start: gate.limit, open: true, trap: 'ok', mine: [], flag: null, onTrap: () => undefined, onWatched: () => undefined, onClose: () => undefined,
}))));
/** The player with a handed-in paper (the card and its rule). */
const handedIn = (id: string, rows: string[][], written: string, extra: Record<string, unknown> = {}) => {
  const { raw, original, lesson } = find(id); const learner = rows.slice(lesson.table.example);
  const sheet: Worksheet = { v: 1, answer: written, rows: learner, last: { answer: written, rows: learner }, trap: 'ok', watched: false };
  return text(renderToStaticMarkup(createElement(TracePlayground, { lesson: raw, locale: 'en', trace: original, initialAttempts: 1, initialHints: 1, initialCode: serializeWorksheet(sheet), ...extra } as Parameters<typeof TracePlayground>[0])));
};

describe('a stop inside a round, or before it starts (Relief’s 01:40 P3)', () => {
  it('every card says where the replay stops: after the last row, just before it ends, or before a row starts', () => {
    const seen: Record<string, Set<string>> = { after: new Set(), inside: new Set(), early: new Set(), row: new Set() };
    for (const { lesson, trace, rounds, boxAt, grid, answer, ctx } of all) {
      const table = lesson.table; const t = copyFor('en', lesson);
      // Every missing row, and every cell after the examples made wrong or blank.
      const papers: string[][][] = [];
      for (let r = table.example; r < grid.length; r++) {
        papers.push(grid.slice(0, r));
        for (let col = 0; col < table.columns.length; col++) {
          for (const change of [(cell: string) => `${cell}9`, () => '']) papers.push(grid.map((row, k) => (k === r ? row.map((cell, c) => (c === col ? change(cell) : cell)) : row)));
        }
      }
      for (const paper of papers) {
        const { limit, pause } = paperLimit(trace, rounds, table, paper, answer, lesson.spacing, !lesson.answer, boxAt);
        if (!pause || !('round' in pause)) continue;
        const card = diffText(ctx('en'), pause, limit); const r = pause.round; const line = trace.steps[limit]?.line;
        if (pause.kind === 'missing') {
          const last = rounds.rows[r - 1];
          if (card === fill(t.diffMissingInside, { rows: r, line })) {
            seen.inside.add(lesson.id);
            expect([limit >= last.start, limit <= last.end], lesson.id).toEqual([true, true]);
          } else {
            seen.after.add(lesson.id);
            expect(card, lesson.id).toBe(fill(t.diffMissing, { rows: r, line }));
            expect(limit, lesson.id).toBeGreaterThan(last.end);
          }
        } else if (pause.kind === 'wrong' || pause.kind === 'empty') {
          const early = /stops before (?:row|round) (\d+) starts, just before line (\d+), which gives this column its value\.$/.exec(card);
          if (early) {
            seen.early.add(lesson.id);
            expect([Number(early[1]), Number(early[2]), limit < rounds.rows[r].start], lesson.id).toEqual([r + 1, line, true]);
          } else {
            seen.row.add(lesson.id);
            expect(limit, lesson.id).toBeGreaterThanOrEqual(rounds.rows[r].start);
          }
        }
      }
    }
    // A printed letter written at the end of the row before: 2567m Q5 and Q6, and 2562 Q3. A value written before the
    // row's check (2567m Q3's sum, 2565 Q3's ch3 and ch4, 2566e Q6's sum between two loops) stops after the last row.
    expect([...seen.inside].sort()).toEqual(['posn-2562-q3', 'posn-2567m-q5', 'posn-2567m-q6']);
    expect([...seen.early].sort()).toEqual(['posn-2562-q3', 'posn-2565-q3', 'posn-2566e-q6', 'posn-2567m-q3', 'posn-2567m-q5', 'posn-2567m-q6']);
    for (const kind of ['after', 'row'] as const) expect(seen[kind].size, kind).toBeGreaterThan(30);
  }, 20_000);
  it('the hint buttons say "up to the end of" only when the hint plays that round’s last step (EN and TH)', () => {
    const cut = new Set<string>();
    for (const { raw, original, lesson, trace, rounds, boxAt } of all) {
      for (const locale of ['en', 'th'] as const) {
        const page = text(renderToStaticMarkup(createElement(TracePlayground, { lesson: raw, locale, trace: original, initialHints: 2 })));
        const t = copyFor(locale, lesson);
        for (const hints of [1, 2]) {
          const limit = hintLimit(trace, rounds, lesson.table, { hints, last: null, boxAt }); const where = reach(rounds, limit);
          if (where.cut) cut.add(lesson.id);
          else expect(limit, lesson.id).toBeGreaterThan(rounds.rows[where.round - 1].end);
          expect(page, `${lesson.id} hint ${hints}`).toContain(fill(where.cut ? t.watchRoundCut : t.watchRound, { round: where.round }));
        }
      }
    }
    expect([...cut].sort()).toEqual(['posn-2562-q3', 'posn-2567m-q5', 'posn-2567m-q6']);
    expect(text(renderToStaticMarkup(createElement(TracePlayground, { lesson: find('posn-2567m-q6').raw, locale: 'en', trace: find('posn-2567m-q6').original, initialHints: 2 })))).toContain('Watch until just before row 3 ends');
  }, 20_000);
  it('the free replay’s note says it stops just before the example ends only where it does', () => {
    for (const { lesson, rounds, ctx, gate } of all) {
      const free = gate(0, null); const t = copyFor('en', lesson);
      expect(free.reason, lesson.id).toBe('example');
      expect(replayAt(ctx('en'), free), lesson.id).toContain(reach(rounds, free.limit).cut ? t.pausedExampleCut : t.pausedExample);
    }
    expect(replayAt(find('posn-2567m-q6').ctx('en'), find('posn-2567m-q6').gate(0, null))).toContain('The free replay stops just before the two example rows end: the next step gives row 3 its letter.');
    expect(replayAt(find('posn-2562-q3').ctx('th'), find('posn-2562-q3').gate(0, null))).toContain(traceCopy.th.pausedExampleCut);
    // Before any hint, the note says only where it stops: why is hint 1's reasoning in 2562 Q3 and 2567m Q5 (Relief's
    // 10:04 P3).
    for (const id of ['posn-2562-q3', 'posn-2567m-q5']) for (const locale of ['en', 'th'] as const) {
      const note = copyFor(locale, find(id).lesson).pausedExampleCut;
      expect(replayAt(find(id).ctx(locale), find(id).gate(0, null)), `${id} ${locale}`).toContain(note);
      expect(note, `${id} ${locale}`).not.toMatch(/gives|value|ให้ค่า|ขั้นถัดไป/);
    }
  });
});

describe('a box’s stop (E17) and an early output stop (Relief’s 08:28 and 01:40 P3s)', () => {
  it('a stop at or before the last round’s start (2567m Q4, Q8) says the rounds after it are not compared; only Q8’s comes before it and says it stops early', () => {
    // 2567m Q3's stop is inside its last round, Q4's is that round's start (row 17 is never compared, Relief's 10:04
    // P3), and Q8's is an inner loop's bound, before the last round.
    const last = (id: string) => find(id).rounds.rows.at(-1)!.start;
    expect(['posn-2567m-q3', 'posn-2567m-q4', 'posn-2567m-q8'].map(id => Math.sign(find(id).boxAt - last(id)))).toEqual([1, 0, -1]);
    for (const id of ['posn-2567m-q3', 'posn-2567m-q4', 'posn-2567m-q8']) {
      const { boxAt, grid, ctx, gate } = find(id); const inner = id === 'posn-2567m-q8';
      for (const locale of ['en', 'th'] as const) {
        const t = ctx(locale).t;
        expect(diffText(ctx(locale), { kind: 'box' }, boxAt), `${id} ${locale}`).toBe(id === 'posn-2567m-q3' ? t.diffBox : t.diffBoxEarly);
        // A right paper at hint 2: the hint and the paper's own stop tie at the box, and the note is the box's.
        const right = gate(2, grid, '1');
        expect(right, id).toEqual({ limit: boxAt, reason: 'box' });
        expect(replayAt(ctx(locale), right), `${id} ${locale}`).toContain(inner ? t.pausedBoxEarly : t.pausedBox);
      }
    }
    expect(traceCopy.en.diffBox).not.toContain('not compared');
  });
  it('with hint 2’s math open, the box texts say what the replay waits for, not that it hides the value hint 2 gives (Relief’s 11:42 P3)', () => {
    for (const id of ['posn-2567m-q3', 'posn-2567m-q4', 'posn-2567m-q8']) for (const locale of ['en', 'th'] as const) {
      const { grid, lesson, gate, ctx } = find(id); const t = copyFor(locale, lesson);
      const page = (hints: number) => handedIn(id, grid, '1', { initialHints: hints, locale });
      // A right paper with a wrong answer: the replay stops at the box, and the card says so.
      expect(gate(2, grid, '1').reason, id).toBe('box');
      expect(page(1), `${id} ${locale}`).toContain(t.pauseRuleBox);
      expect(page(2), `${id} ${locale}`).toContain(t.pauseRuleBoxOpen);
      expect(page(2), `${id} ${locale}`).not.toMatch(/never gives away|give away the value|ไม่ให้บอกค่า|จะบอกค่า/);
      // The replay's note at the stop.
      const open = { ...ctx(locale), t: hintCopy(t, lesson, 2) };
      expect(replayAt(open, gate(2, grid, '1')), `${id} ${locale}`).toContain(id === 'posn-2567m-q8' ? t.pausedBoxEarlyOpen : t.pausedBoxOpen);
    }
    // hintCopy swaps exactly the six box texts, and only once hint 2 with math is open.
    const { lesson } = find('posn-2567m-q3'); const t = copyFor('en', lesson);
    expect([hintCopy(t, lesson, 0), hintCopy(t, lesson, 1), hintCopy(t, { hints: [lesson.hints[0], { en: 'x', th: 'x' }] }, 2)]).toEqual([t, t, t]);
    const open = hintCopy(t, lesson, 2);
    expect((Object.keys(open) as (keyof typeof open)[]).filter(key => open[key] !== t[key]).sort())
      .toEqual(['diffBox', 'diffBoxEarly', 'diffBoxExtra', 'pauseRuleBox', 'pausedBox', 'pausedBoxEarly']);
  }, 20_000);
  it('2567m Q8: a paper whose first difference is at the stop gets the row card and the paper’s note, not the box’s', () => {
    const { boxAt, grid, rounds, lesson, ctx, gate } = find('posn-2567m-q8');
    const row = lesson.table.example + 2;
    expect(rounds.rows[row].start).toBe(boxAt);
    const paper = grid.map((cells, r) => (r === row ? ['9', ...cells.slice(1)] : cells));
    const found = gate(2, paper, '1');
    expect(found).toEqual({ limit: boxAt, reason: 'paper' });
    expect(replayAt(ctx('en'), found)).toContain(traceCopy.en.pausedPaper);
    expect(handedIn('posn-2567m-q8', paper, '1', { initialHints: 2 })).toContain('Round 4, column “x”: your paper says 9. The replay stops just before line 12.');
  });
  it('an output or extra-row stop moved before the difference says so: its own note and rule (2565 Q3, 2566e Q6)', () => {
    const stops: number[] = [];
    for (const id of ['posn-2565-q3', 'posn-2566e-q6']) {
      const { answer, grid, ctx, gate, trace } = find(id);
      // The last line differs: its printf comes after steps outside every row that change a guard's value.
      const wrong = `${answer.split('\n').slice(0, -1).join('\n')}\nX`;
      const found = gate(1, grid, wrong);
      expect(found.reason, id).toBe('early');
      expect(trace.steps[found.limit].kind, id).not.toBe('out');
      stops.push(trace.steps[found.limit].line);
      for (const locale of ['en', 'th'] as const) expect(replayAt(ctx(locale), found), `${id} ${locale}`).toContain(traceCopy[locale].pausedEarly);
      expect(handedIn(id, grid, wrong), id).toContain(traceCopy.en.pauseRuleEarly);
    }
    // Both stop before line 12, as copy.ts's comment says (Relief's 10:04 P3).
    expect(stops).toEqual([12, 12]);
    // A difference at the printf itself keeps the plain note and rule (2560 Q1's answer).
    const { grid, ctx, gate } = find('posn-2560-q1');
    const plain = gate(1, grid, '0');
    expect(plain.reason).toBe('paper');
    expect(replayAt(ctx('en'), plain)).toContain(traceCopy.en.pausedPaper);
    expect(handedIn('posn-2560-q1', grid, '0')).toContain(traceCopy.en.pauseRule);
  });
});
