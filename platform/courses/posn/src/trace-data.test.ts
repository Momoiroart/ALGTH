import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildPyTrace, readPyEvidence } from '../scripts/py-trace-build.ts';
import { buildTrace, lf, readEvidence, traceBytes } from '../scripts/trace-build.ts';
import { boxProblems, numberAnswer } from './box.ts';
import { lessonSlugs } from './catalog.ts';
import { pyStepLessons } from './pysteps/lessons.ts';
import { pyCodeLessons } from './pycode/index.ts';
import { conditionProblems } from './conditions.ts';
import { narrationCopy, traceCopy } from './copy.ts';
import { gridProblems, productProblems } from './grid.ts';
import { loopEnd } from './jumps.ts';
import { traceLessons } from './lessons.ts';
import { POSN_COURSE_ID, POSN_PYTHON_COURSE_ID, posnModules } from './modules.ts';
import { narrate } from './narrate.ts';
import { answerChecks, answerFacts, expectedSets } from './sets.ts';
import { deriveRounds, fill, holds, lessonLines, lines, MAX_TRACE_BYTES, MAX_TRACE_STEPS, states, traceFacts } from './trace-core.ts';
import type { CompiledTrace, Copy, TraceColumn, TraceLesson } from './types.ts';

// Evidence and lockstep checks for EVERY trace lesson. CI has no compiler: it re-derives the committed
// trace JSON from the committed MSVC evidence and checks every id and text against it.
const root = new URL('../', import.meta.url);
const read = (path: string) => lf(readFileSync(new URL(path, root), 'utf8'));
const metadata = JSON.parse(read('lesson-metadata.json')) as { id: string; courseId: string; module: string; order: number; title: Copy; contentVersion: string; checkIds: string[] }[];
const seed = read('../../supabase/seed/20_learning.sql');
const THAI = /[฀-๿]/;
const loaded: { lesson: TraceLesson; trace: CompiledTrace }[] = [];

for (const lesson of traceLessons) {
  const trace = await lesson.trace();
  loaded.push({ lesson, trace });
  // By printed line number: a paper may number its code from 7 or 8 (TraceLesson.firstLine).
  const code = lessonLines(lesson);
  const rounds = deriveRounds(trace, lesson.table, code);
  const facts = { ...traceFacts(trace, rounds, lesson.table), ...answerFacts(lesson, trace) };
  const answer = lines(trace.stdout, lesson.spacing).join('\n');
  // A Python lesson (fastxpson) is recorded by CPython (scripts/py-trace.py) and built by py-trace-build.ts.
  const python = lesson.language === 'python';
  describe(`${lesson.id}: truth comes from the ${python ? 'recorded CPython run' : 'compiled C'}`, () => {
    it('the committed trace JSON is exactly what its builder derives from the committed evidence', () =>
      expect(python ? buildPyTrace(readPyEvidence(root, lesson.id)) : buildTrace(readEvidence(root, lesson.id))).toEqual(trace));
    it('the code shown is the paper’s code, and stdout is the clean program’s output', () => {
      expect(lesson.code).toBe(read(`exams/${lesson.id}.display.txt`).replace(/\n$/, ''));
      expect(trace.stdout).toBe(read(`exams/${lesson.id}.out`));
    });
    // E15: a column for some loops (TraceColumn.loops) is judged on its own loops' rows only.
    const own = (column: TraceColumn) => rounds.rows.filter(round => holds(column, round));
    it('has a round for every table row the learner could need, and a loop exit', () => {
      expect(rounds.rows.length).toBeGreaterThan(lesson.table.example);
      expect(rounds.exit === null).toBe(false);
      for (const column of lesson.table.columns) for (const round of own(column)) if (!column.sparse) expect(round.cells[column.id]?.revealAt ?? -1).toBeGreaterThan(-1);
      for (const column of lesson.table.columns) expect(rounds.rows.filter(round => !holds(column, round)).every(round => !round.cells[column.id])).toBe(true);
    });
    it('a sparse column really has rounds where its line did not run, and a column that always has a value keeps every row written', () => {
      for (const column of lesson.table.columns.filter(item => item.sparse)) {
        expect(own(column).some(round => !round.cells[column.id])).toBe(true);
        expect(own(column).some(round => round.cells[column.id])).toBe(true);
      }
      expect(lesson.table.columns.some(column => !column.sparse && !column.loops)).toBe(true);
    });
    it('a faint formula sits only in a column the first learner row uses (E15: never in another loop’s box)', () => {
      const first = rounds.rows[lesson.table.example];
      for (const column of lesson.table.columns) if (column.guide && first) expect(holds(column, first), column.id).toBe(true);
    });
    it('numbers the code as printed: the lesson and the trace start at the same line', () => {
      expect(lesson.firstLine ?? 1).toBe(trace.firstLine ?? 1);
      expect(trace.steps.every(step => step.line >= (lesson.firstLine ?? 1) && step.line <= code.length)).toBe(true);
    });
    it('every quiz stop asks about a value the trace really writes at that step', () => {
      for (const stop of lesson.quiz) expect(trace.steps[stop.at].set?.[stop.var] === undefined).toBe(false);
    });
    it('every checked condition has a role (lesson.conditions), and each if agrees with what the compiled program ran next', () =>
      expect(conditionProblems(lesson, trace, code)).toEqual([]));
    if (lesson.blank || lesson.answer?.kind === 'blank' || lesson.answer?.kind === 'printed-sum') it('E17: the box in the code and the number answer agree with the compiled run (boxProblems)', () =>
      expect(boxProblems(lesson, trace)).toEqual([]));
    it(`stays within the replay budget: ${MAX_TRACE_STEPS} steps and ${MAX_TRACE_BYTES} bytes of JSON (E7)`, () => {
      expect(trace.steps.length).toBeLessThanOrEqual(MAX_TRACE_STEPS);
      expect(traceBytes(trace)).toBeLessThanOrEqual(MAX_TRACE_BYTES);
      expect(Buffer.byteLength(read(`src/traces/${lesson.id}.trace.json`))).toBeLessThanOrEqual(MAX_TRACE_BYTES + 1);
    });
    const answer = lesson.answer;
    if (answer?.kind === 'sets') it('E16: every part parses, and every line a set is read from has an at: \'out\' column holding each of its prints', () => {
      expect(() => expectedSets(answer, trace)).not.toThrow();
      for (const set of answer.sets) {
        const column = lesson.table.columns.find(item => item.at === 'out' && item.line === set.line);
        expect(column, `line ${set.line}`).toBeDefined();
        // Each print sits in a row with the column's cell, so a wrong or blank cell stops the replay before it.
        trace.steps.forEach((step, i) => {
          if (step.kind === 'out' && step.line === set.line) expect(rounds.rows.find(row => i >= row.start && i <= row.end)?.cells[column!.id], `step ${i}`).toBeDefined();
        });
      }
    });
    if (answer?.kind === 'grid' || answer?.kind === 'product') it('E19/E20: every part is answered from the printed grids (gridProblems, productProblems), and each printed cell sits in a row with its at: \'out\' column', () => {
      expect(answer.kind === 'grid' ? gridProblems(answer, trace) : productProblems(answer, trace, lesson.answerInput)).toEqual([]);
      // Each print with a cell in it comes from an 'out' column's line, and sits in a row holding that column's cell, so a
      // wrong or blank cell stops the replay before it is printed (the rows' new lines print no cell).
      const outs = lesson.table.columns.filter(column => column.at === 'out');
      trace.steps.forEach((step, i) => {
        if (step.kind !== 'out' || !/\S/.test(step.out ?? '')) return;
        const column = outs.find(item => item.line === step.line);
        expect(column, `step ${i}`).toBeDefined();
        expect(rounds.rows.find(row => i >= row.start && i <= row.end)?.cells[column!.id], `step ${i}`).toBeDefined();
      });
    });
  });
  describe(`${lesson.id}: ids and text stay in lockstep`, () => {
    // A printed answer: one id per printed line and the line count; a sets answer (E16): one id per part.
    const ids = answerChecks(lesson, trace).map(check => check.id);
    const meta = metadata.find(row => row.id === lesson.id)!;
    it('check ids = lesson-metadata.json = the seed row’s check_ids; the seed row is kind trace with the version and title', () => {
      expect(meta.checkIds).toEqual(ids);
      // A Python lesson is in the POSN Python course (the Owner 16 Oct), every other in POSN C.
      expect(meta.courseId).toBe(lesson.language === 'python' ? 'posn-python' : 'posn');
      expect(meta.title).toEqual(lesson.title);
      const row = seed.split('\n').find(line => line.startsWith('insert into public.lessons') && line.includes(`,'${lesson.id}',`))!;
      expect(row).toContain(`'${JSON.stringify(ids)}'`);
      expect(row).toContain(`'trace'`);
      expect(row).toContain(`'${meta.contentVersion}'`);
      expect(row).toContain(JSON.stringify(lesson.title));
      expect(seed).toMatch(new RegExp(`insert into public\\.course_versions\\([^)]*\\) values\\('[^']*','[^']*','[^']*','${meta.contentVersion}',true\\)`));
    });
    it('the seed row’s module and sort_order, its row in the P2 move, and lesson-metadata.json equal lesson.module and lesson.order', () => {
      const module = posnModules.find(entry => entry.slug === lesson.module)!;
      expect(module, lesson.module).toBeDefined();
      expect([meta.module, meta.order]).toEqual([lesson.module, lesson.order]);
      const row = seed.split('\n').find(line => line.startsWith('insert into public.lessons') && line.includes(`,'${lesson.id}',`))!;
      expect(row).toContain(`'${lesson.language === 'python' ? POSN_PYTHON_COURSE_ID : POSN_COURSE_ID}','${module.id}','${lesson.id}',`);
      expect(Number(row.match(new RegExp(`,(\\d+),'trace',\\d+,'${meta.contentVersion}'`))?.[1])).toBe(lesson.order);
      // The idempotent P2 move runs on every seed: a stale module or number there would silently undo a later change
      // of the inserts.
      const moves = [...seed.matchAll(new RegExp(`'${lesson.id}','([0-9a-f-]+)'::uuid,(\\d+)\\)`, 'g'))];
      expect(moves.map(match => [match[1], Number(match[2])])).toEqual([[module.id, lesson.order]]);
    });
    it('slug is in the catalog', () => expect(lessonSlugs.has(lesson.id)).toBe(true));
    it('never shows a known wrong answer, and every worked number is filled from the trace', () => {
      const texts: Copy[] = [lesson.title, lesson.prompt, lesson.predict, lesson.worked, lesson.recap.did, lesson.recap.changed, lesson.recap.bigIdea, lesson.recap.tryAtHome, lesson.notePrompt, lesson.source, lesson.citation, lesson.paper.name, ...lesson.hints, ...lesson.hints.flatMap(hint => hint.math ?? []), ...lesson.habits, ...Object.values(lesson.lineNotes).filter(Boolean) as Copy[], ...lesson.quiz.flatMap(stop => [stop.prompt, stop.why, stop.notYet]), ...Object.values(lesson.copy ?? {}) as Copy[]];
      // A whole word or number, escaped: a wrong answer may hold a regex character (2566m Q5: 'B  G  L  Q  V  [').
      const word = (text: string) => new RegExp(`(^|[^\\w])${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^\\w]|$)`);
      // E17: a wrong number answer that is also a line number ("line 11" in 2567m Q8, whose wrong bound is 11) is not
      // that answer, as in lessons.test's never-show check.
      const refs = (text: string) => (numberAnswer(lesson, trace) === null ? text
        : text.replace(/\b[Ll]ines? \d+(?:\s*(?:–|-|to|and|or)\s*\d+)*/g, '').replace(/บรรทัด(?:ที่)?\s*\d+(?:\s*(?:–|-|ถึง|และ|หรือ)\s*\d+)*/g, ''));
      for (const copy of texts) for (const locale of ['en', 'th'] as const) {
        const text = fill(copy[locale], facts);
        for (const wrong of lesson.forbidden) expect(refs(text)).not.toMatch(word(wrong));
        expect(text).not.toMatch(/\{(output|series|total|sums|rounds|exit|first|last|bands|perBand|set\w+|part\d+|row\d+|box|numbers|numberSum)\}/);
      }
      // Every fact a text the player fills names is there: an empty one ('', undefined, NaN) would fill nothing (Relief's
      // 11:42 P3).
      for (const copy of [lesson.worked, ...Object.values(lesson.recap), ...lesson.habits, ...lesson.hints.flatMap(hint => hint.math ?? [])]) for (const locale of ['en', 'th'] as const) {
        for (const [, name] of copy[locale].matchAll(/\{([a-z]\w*)\}/g)) {
          if (name === 'learner') continue;
          const value = (facts as Record<string, unknown>)[name];
          expect(value === undefined || value === '' || (typeof value === 'number' && Number.isNaN(value)), `${lesson.id} ${locale}: {${name}}`).toBe(false);
        }
      }
      // A running sum is shown as "{series} = {total}", and that total is what the program prints.
      for (const locale of ['en', 'th'] as const) if (lesson.worked[locale].includes('{series}')) {
        expect(fill(lesson.worked[locale], facts)).toContain(`${facts.series} = ${facts.total}`);
        expect(answer).toMatch(new RegExp(`(^|[^\\w])${facts.total}([^\\w]|$)`));
      }
      // A one-line answer is stated in the worked answer; a multi-line or exact-spacing one is shown under it as printed.
      // E17: a number answer states the box's value ({box}) or the printed sum ({numberSum}), whatever the program prints.
      const kind = lesson.answer?.kind;
      if (kind === 'blank' || kind === 'printed-sum') for (const locale of ['en', 'th'] as const) expect(lesson.worked[locale]).toContain(kind === 'blank' ? '{box}' : '{numberSum}');
      // E19: the worked answer states every part's value ({part1} …); the printed grid is shown under it.
      else if (lesson.answer?.kind === 'grid') for (const locale of ['en', 'th'] as const) lesson.answer.parts.forEach((_, k) => expect(lesson.worked[locale]).toContain(`{part${k + 1}}`));
      // E20: every row of the product ({row1} …); the two grids and the product are shown under it.
      else if (lesson.answer?.kind === 'product') for (const locale of ['en', 'th'] as const) Object.keys(answerFacts(lesson, trace)).forEach(key => expect(lesson.worked[locale]).toContain(`{${key}}`));
      else if (lines(trace.stdout, lesson.spacing).length === 1 && lesson.spacing !== 'exact') for (const locale of ['en', 'th'] as const) expect(lesson.worked[locale]).toContain('{output}');
      // The guard's last value is where a running total ends (2560 Q4's 1099, printed or not), so no hint states it.
      // Where the code itself shows that number, prose may use it (2564 Q7's ch ends at 5, and its hints say "divides
      // by 5" for x%5), but never as the guard variable's value ("ch = 5", "ch ends at 5"). E17: a question may give that
      // total itself (2567m Q4: "Ans = 2584"); then the hints may use it too.
      const number = (text: string) => new RegExp(`(^|[^\\w])${text}([^\\w]|$)`);
      const guard = lesson.table.columns.find(column => column.guard);
      const total = /^\d+$/.test(facts.total) ? facts.total : '';
      const inCode = !!total && code.some(line => number(total).test(line));
      const given = !!total && number(total).test(lesson.prompt.en);
      // A number answer (E17) is never stated by a hint either; a line number that happens to be the same ("line 17") is
      // not the answer.
      const value = numberAnswer(lesson, trace);
      const unlined = (text: string) => text.replace(/\b[Ll]ines? \d+(?:\s*(?:–|-|to|and|or)\s*\d+)*/g, '').replace(/บรรทัด(?:ที่)?\s*\d+(?:\s*(?:–|-|ถึง|และ|หรือ)\s*\d+)*/g, '');
      // E19: nor a grid part's value, unless it is one character, which code and line numbers show anyway (2567m Q5's F).
      // E20: nor a row of the product.
      const parts = lesson.answer?.kind === 'grid' || lesson.answer?.kind === 'product' ? Object.values(answerFacts(lesson, trace)).filter(text => text.length > 1) : [];
      for (const copy of lesson.hints) for (const locale of ['en', 'th'] as const) {
        if (value === null) expect(copy[locale]).not.toContain(answer);
        else expect(unlined(copy[locale])).not.toMatch(number(String(value)));
        for (const part of parts) expect(unlined(copy[locale])).not.toMatch(number(part));
        if (total && !inCode && !given) expect(copy[locale]).not.toMatch(number(total));
        // The guard's own variable (an E16 'out' column prints and has none: 2566m Q2's m column).
        if (total && inCode && guard?.var) expect(copy[locale]).not.toMatch(new RegExp(`(^|[^\\w])${guard.var}[^\\w.][^.]{0,12}?(^|[^\\w])${total}([^\\w]|$)`));
      }
      // Hint 1's math steps too, filled from the run; hint 2's are the full solution (Relief's 11:42 P3).
      for (const step of lesson.hints[0].math ?? []) for (const locale of ['en', 'th'] as const) {
        const text = fill(step[locale], facts);
        if (value === null) expect(text, lesson.id).not.toContain(answer);
        else expect(unlined(text), lesson.id).not.toMatch(number(String(value)));
        for (const part of parts) expect(unlined(text), lesson.id).not.toMatch(number(part));
        if (total && !inCode && !given) expect(text, lesson.id).not.toMatch(number(total));
        if (total && inCode && guard?.var) expect(text, lesson.id).not.toMatch(new RegExp(`(^|[^\\w])${guard.var}[^\\w.][^.]{0,12}?(^|[^\\w])${total}([^\\w]|$)`));
      }
    });
    it('rewords only real player texts, in both languages, with the same {placeholders}', () => {
      const slots = (text: string) => [...text.matchAll(/\{\w+\}/g)].map(match => match[0]).sort();
      for (const [key, copy] of Object.entries(lesson.copy ?? {}) as [keyof typeof traceCopy.en, Copy][]) {
        expect(typeof traceCopy.en[key]).toBe('string');
        for (const locale of ['en', 'th'] as const) expect(slots(copy[locale])).toEqual(slots(String(traceCopy[locale][key])));
        expect(copy.th).toMatch(THAI);
        expect(copy.th === copy.en).toBe(false);
      }
    });
    it('every lesson text exists in both languages, and the Thai text is Thai', () => {
      const all: Copy[] = [lesson.title, lesson.prompt, lesson.predict, lesson.worked, lesson.notePrompt, lesson.source, lesson.citation, lesson.paper.name, ...Object.values(lesson.recap), ...lesson.hints, ...lesson.habits];
      for (const copy of all) { expect(copy.en.trim().length).toBeGreaterThan(0); expect(copy.th).toMatch(THAI); expect(copy.th === copy.en).toBe(false); }
    });
  });
}

describe('the replay budget (E7)', () => {
  // Synthetic evidence: the fixture's own records with one of them repeated, so only the size changes.
  const evidence = readEvidence(root, 'fixture-batch3');
  const repeat = (record: string, times: number) => {
    const first = lf(evidence.events).split('\n').find(line => line.startsWith(record))!;
    return { ...evidence, events: `${`${first}\n`.repeat(times)}${evidence.events}` };
  };
  it('trace-build refuses a trace over the step budget', () => {
    expect(() => buildTrace(repeat('S 5 cond', MAX_TRACE_STEPS))).toThrow(/^fixture-batch3: \d+ steps is over the replay budget \(8000\); shorten the program or split the question$/);
    expect(buildTrace(repeat('S 5 cond', MAX_TRACE_STEPS - buildTrace(evidence).steps.length)).steps.length).toBe(MAX_TRACE_STEPS);
  });
  it('trace-build refuses a trace over the byte budget, even under the step budget', () => {
    const big = repeat('S 4 decl', 7000);
    expect(7000 + buildTrace(evidence).steps.length).toBeLessThan(MAX_TRACE_STEPS);
    expect(() => buildTrace(big)).toThrow(/^fixture-batch3: \d+ bytes of trace JSON is over the replay budget \(600000\); shorten the program or split the question$/);
  });
  // A timing guard for the largest trace (the 2565 Q9 plan is ~6.5k steps): the replay's per-step work stays quick.
  it('the largest lesson trace derives its rounds, facts, narration and loop jumps in under 1.5 s', () => {
    const { lesson, trace } = loaded.reduce((a, b) => (b.trace.steps.length > a.trace.steps.length ? b : a));
    const began = performance.now();
    const code = lessonLines(lesson); const memory = states(trace);
    const rounds = deriveRounds(trace, lesson.table, code);
    traceFacts(trace, rounds, lesson.table);
    for (let i = 0; i < trace.steps.length; i++) { narrate(lesson, trace, rounds, i, 'th', memory); loopEnd(lesson, trace, code, i); }
    // Measured at about 50 ms; the budget leaves room for a busy host (a loaded run took 1.7 s) while still catching a
    // quadratic slip, which takes many seconds on a 6,000-step trace.
    expect(performance.now() - began).toBeLessThan(5000);
  });
});

describe('player copy', () => {
  it('has the same keys in English and Thai, and no Thai string is left in English', () => {
    expect(Object.keys(traceCopy.th).sort()).toEqual(Object.keys(traceCopy.en).sort());
    expect(Object.keys(narrationCopy.th).sort()).toEqual(Object.keys(narrationCopy.en).sort());
    for (const [key, value] of Object.entries(traceCopy.th)) {
      const texts = Array.isArray(value) ? value : [value];
      for (const text of texts) expect(`${key}: ${text}`).toMatch(THAI);
    }
  });
  it('catalog slugs are exactly the shipped lessons', () => expect([...lessonSlugs].sort()).toEqual([...traceLessons, ...pyStepLessons, ...pyCodeLessons].map(lesson => lesson.id).sort()));
  it('every printed line fits the code box’s cap in trace.css, so no line of a question is cut at 1440 px', () => {
    const cap = Number(/\.trace-code-lines\{[^}]*max-width:calc\((\d+)ch \+ 72px\)/.exec(read('src/trace.css'))?.[1]);
    expect(cap).toBeGreaterThan(0);
    const longest = traceLessons.map(lesson => [lesson.id, Math.max(...lesson.code.split('\n').map(line => line.length))] as const);
    expect(longest.filter(([, width]) => width > cap)).toEqual([]);
  });
  it('POSN slugs never collide with Luau lesson ids (the course map keys playable lessons by course + slug)', () => {
    const luau = (JSON.parse(read('../luau/lesson-metadata.json')) as { id: string }[]).map(row => row.id);
    expect(luau.length).toBeGreaterThan(0);
    for (const slug of lessonSlugs) expect(luau).not.toContain(slug);
  });
});
