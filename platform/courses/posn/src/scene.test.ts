// The scene engine's model (Lantern Isles brief R1-R7, R10; section 7 checks 13-16, 20a, 21 and 26). Synthetic learner
// rows only: the child's rows are built from the real run or from edits of it, never from a person.
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { boxed } from './box.ts';
import { traceLessons } from './lessons.ts';
import { posn2560q1, posn2560q2, posn2560q3 } from './lessons/theory2560.ts';
import { posn2564q2, posn2564q3 } from './lessons/theory2564.ts';
import { ACT_MS, BeatDriver, BEAT_MS, CUE_MERGE_MS, Director, LiveLine, type BeatPhase } from './components/scenes/beat.ts';
import { sceneFor } from './components/scenes/index.ts';
import { bedGroups, plotLayout } from './components/scenes/gardenLayout.ts';
import { Grid, Holder, Pointer, Track } from './components/scenes/primitives.tsx';
import { copyFor } from './components/shared.ts';
import { posn2564q6 } from './lessons/theory2564.ts';
import { stageFor } from './stage/py.ts';
import { codeLiterals, drawable, runLog, runPlan, sceneModel, SCENE_SLOTS, shapeOf } from './stage/scene.ts';
import { actOf, worldOf } from './stage/world.ts';
import { TracePlayground } from './TracePlayground.tsx';
import { deriveRounds, isCharVar, lessonLines, paperRows } from './trace-core.ts';
import type { CompiledTrace, TraceLesson } from './types.ts';

async function setup(raw: TraceLesson, trace?: CompiledTrace) {
  const { lesson, trace: shown } = boxed(raw, trace ?? await raw.trace());
  const code = lessonLines(lesson); const rounds = deriveRounds(shown, lesson.table, code);
  const { recipe: recipeOf, family } = stageFor(lesson); const recipe = recipeOf(lesson, code);
  const chars = new Set(shown.vars.filter(name => isCharVar(shown, name)));
  const charTargets = lesson.table.columns.map(column => isCharVar(shown, column.var));
  const real = rounds.rows.map(round => lesson.table.columns.map(column => round.cells[column.id]?.value ?? ''));
  return { lesson, code, rounds, recipe, family, chars, charTargets, real };
}
type Setup = Awaited<ReturnType<typeof setup>>;
/** The child's table: the examples, then these child rows. */
const sheet = (s: Setup, mine: string[][]) => paperRows(s.rounds, s.lesson.table, mine);
const model = (s: Setup, rows: string[][], row = rows.length - 1, col = 0) =>
  sceneModel({ recipe: s.recipe, family: s.family, rows, row, col, example: s.lesson.table.example, chars: s.chars, charTargets: s.charTargets, code: s.code });

describe('scene model: slots, Mok and the goal (checks 15 and 16)', () => {
  it('k committed rounds give k slots (the last six, older ones in the strip), Mok at k, and one plain next slot', async () => {
    const s = await setup(posn2560q1);
    const example = s.lesson.table.example;
    for (let k = 0; k <= 9; k++) {
      const rows = sheet(s, s.real.slice(example, example + k));
      const m = model(s, rows);
      expect(m.slots.length + m.earlier.length, `k=${k}`).toBe(k);
      expect(m.slots.length).toBe(Math.min(k, SCENE_SLOTS));
      expect(m.mok).toBe(k);
      expect(m.next).toBe(true);
    }
    // A half-written round is not committed: Mok stays.
    const half = sheet(s, [...s.real.slice(example, example + 2), [s.real[example + 2][0], '', '', '']]);
    expect(model(s, half).mok).toBe(2);
    // Mok follows committed rounds only, wherever the child's focus is.
    const rows = sheet(s, s.real.slice(example, example + 4));
    expect(model(s, rows, example, 2).mok).toBe(4);
  });
  it('the goal shows only when the child’s end-check cell fits; look again keeps it fogged with "?"', async () => {
    const s = await setup(posn2560q1);
    const example = s.lesson.table.example;
    const loopColumn = s.recipe.loop!.column;
    // The whole run, then the round the child adds with the value that ends the loop (x = 11) and dashes: it fits.
    const ending = (x: number) => s.lesson.table.columns.map((_, c) => (c === loopColumn ? String(x) : '—'));
    const all = s.real.slice(example);
    const last = Number(all.at(-1)![loopColumn]);
    const done = model(s, sheet(s, [...all, ending(last + 1)]));
    expect(done.goal).toBe('reached');
    expect(done.next).toBe(false);
    // The run without that round: fog.
    expect(model(s, sheet(s, all)).goal).toBe('fog');
    // The ending value is wrong (12): the check is false but the cell does not fit: look, still a next slot.
    const look = model(s, sheet(s, [...all, ending(last + 2)]));
    expect(look.goal).toBe('look');
    expect(look.next).toBe(true);
  });
  it('a boxed loop never shows its goal (the bound is the lesson’s trap)', async () => {
    for (const raw of traceLessons) {
      const s = await setup(raw);
      if (!s.recipe.loop?.boxed) continue;
      expect(model(s, sheet(s, s.real.slice(s.lesson.table.example))).goal, raw.id).toBe('fog');
    }
  });
  it('an event-row table (2560 Q3, Relief 20:29): the printed check reads the child’s own x; past the end the goal is saved, never reached', async () => {
    const s = await setup(posn2560q3);
    expect(s.recipe.loop).toBeNull();
    expect(s.recipe.ends).toEqual({ check: 'x<=60', name: 'x', column: 0 });
    const mine = s.real.slice(s.lesson.table.example);
    expect(model(s, sheet(s, mine)).goal).toBe('fog');
    // The child's own x, never a computed x+7: 60 still passes x<=60, 63 does not (whatever the sum says).
    expect(model(s, sheet(s, [...mine, ['60', 'W']])).goal).toBe('fog');
    expect(model(s, sheet(s, [...mine, ['63', 'W']])).goal).toBe('saved');
    expect(model(s, sheet(s, [...mine.slice(0, 2), ['99', '']])).goal).toBe('saved');
    // A value still being typed does not count yet.
    const typing = sheet(s, [...mine, ['63', '']]);
    expect(sceneModel({ recipe: s.recipe, family: s.family, rows: typing, row: typing.length - 1, col: 0, example: s.lesson.table.example, chars: s.chars,
      charTargets: s.charTargets, settled: () => false }).goal).toBe('fog');
    // The counter cell is never checked: no stone of it turns into a look again or a fits.
    expect(s.recipe.cells[0]?.recipe).toBeUndefined();
  });
  it('every event-row or then table: the real rows never end the goal; only plain unboxed checks without an outer loop get an end check', async () => {
    let seen = 0;
    for (const raw of traceLessons.filter(lesson => lesson.table.rowsWhen || lesson.table.then)) {
      const s = await setup(raw);
      expect(s.recipe.loop, raw.id).toBeNull();
      if (raw.table.outer || s.recipe.ends === undefined) { expect(!!raw.table.outer || !s.recipe.ends, raw.id).toBe(true); continue; }
      expect(s.recipe.ends.check, raw.id).not.toContain('□');
      expect(model(s, sheet(s, s.real.slice(s.lesson.table.example))).goal, raw.id).toBe('fog');
      seen++;
    }
    expect(seen).toBeGreaterThanOrEqual(5);
  });
});

describe('scene model: holders, tray, line and round (checks 21, 22 and 26)', () => {
  it('holders show only the child’s text, sized against the child’s own largest number', async () => {
    const s = await setup(posn2560q1);
    const example = s.lesson.table.example;
    const rows = sheet(s, s.real.slice(example, example + 3));
    const m = model(s, rows, example + 2, s.lesson.table.columns.length - 1);
    for (const holder of m.holders) {
      expect(rows.flat()).toContain(holder.text);
      if (holder.size !== null) { expect(holder.size).toBeGreaterThanOrEqual(0); expect(holder.size).toBeLessThanOrEqual(1); }
    }
    expect(m.holders.filter(holder => holder.active)).toHaveLength(1);
    // A blank chosen cell has no tray; a written one carries the child's text.
    const blank = sheet(s, [['', '', '', '']]);
    expect(model(s, blank, example, 0).tray).toBeNull();
    expect(model(s, rows, example, 0).tray).toEqual({ name: 'x', text: rows[example][0], mark: 'fits' });
  });
  it('the line is the static column map, even where the branch that ran differs (2560 Q2’s if (x%7)==0)', async () => {
    const s = await setup(posn2560q2);
    const rows = sheet(s, s.real.slice(s.lesson.table.example));
    for (let c = 0; c < s.recipe.cells.length; c++)
      for (let r = s.lesson.table.example; r < rows.length; r++) expect(model(s, rows, r, c).unit).toEqual(s.recipe.cells[c].unit);
    expect(model(s, rows, s.lesson.table.example, 0).plate).toBe(s.recipe.cells[0].text);
  });
  it('a round is complete only when every cell fits; a look again or an unchecked cell is not', async () => {
    const s = await setup(posn2560q1);
    const example = s.lesson.table.example;
    const rows = sheet(s, s.real.slice(example, example + 2));
    expect(model(s, rows, example, 0).roundComplete).toBe(true);
    expect(model(s, rows, example, 0).slots[0].state).toBe('walked');
    const slip = sheet(s, [s.real[example], s.real[example + 1].map((value, c) => (c === 2 ? String(Number(value) + 5) : value))]);
    expect(model(s, slip, example + 1, 0).roundComplete).toBe(false);
    expect(model(s, slip).slots[1].state).toBe('look');
    // A lesson with a column the code cannot check (a printed value): its rounds are saved, never walked.
    for (const raw of traceLessons) {
      const t = await setup(raw);
      if (!t.recipe.cells.some(cell => !cell.recipe)) continue;
      const m = model(t, sheet(t, t.real.slice(t.lesson.table.example, t.lesson.table.example + 2)), t.lesson.table.example, 0);
      expect(m.roundComplete, raw.id).toBe(false);
      expect(m.slots.every(slot => slot.state !== 'walked'), raw.id).toBe(true);
      break;
    }
  });
  it('shapes by recipe: one loop a track, nested a grid, an index a pointer', async () => {
    expect(shapeOf((await setup(posn2560q1)).recipe)).toBe('track');
    expect(shapeOf((await setup(posn2564q3)).recipe)).toBe('grid');
    expect(shapeOf((await setup(posn2564q2)).recipe)).toBe('pointer');
  });
});

describe('only the child’s numbers (R5, check 20a guard)', () => {
  it('code literals skip #include, strings and chars; the allowed set is the child’s texts and those literals', async () => {
    expect([...codeLiterals(['#include <stdio.h>', 'for(x=0;x<=10;x++)', 'printf("%d 99\\n", y);', "c = '7';", 'y = x*2;'])].sort()).toEqual(['0', '10', '2']);
    const s = await setup(posn2560q1);
    const example = s.lesson.table.example;
    const m = model(s, sheet(s, s.real.slice(example, example + 2)));
    expect(drawable(m, `x = ${s.real[example][0]}`)).toBe(true);
    // A far round's value the child has not written is derived: not drawable.
    expect(drawable(m, s.real.at(-1)!.join(' '))).toBe(false);
  });
});

describe('no leak (checks 13 and 14)', () => {
  it('the stage, its scenes and the scene model import nothing that reaches the run or the answer', () => {
    const files = ['./components/GameStage.tsx', './stage/scene.ts', './components/scenes/index.ts', './components/scenes/SlimeScene.tsx', './components/scenes/GardenScene.tsx', './components/scenes/TrainScene.tsx'];
    for (const file of files) {
      const source = readFileSync(new URL(file, import.meta.url), 'utf8');
      const imports = source.match(/^import[^;]*;/gm)?.join('\n') ?? '';
      expect(imports, file).not.toMatch(/CompiledTrace|deriveRounds|TraceLesson|lessons|box\.ts|answer/);
      expect(source, file).not.toMatch(/\btrace\s*[:=]|\.trace\(\)|\bstdout\b/);
    }
  });
  it('for every lesson, at every commit prefix, the model is the same with a scrambled run', async () => {
    let checked = 0;
    for (const raw of traceLessons) {
      const realTrace = await raw.trace();
      // The computer's run with every value and the output changed; the code, lines and branches stay.
      const scrambled: CompiledTrace = { ...realTrace, stdout: realTrace.stdout.replace(/\d/g, digit => String((Number(digit) + 3) % 10)),
        steps: realTrace.steps.map(step => (step.set ? { ...step, set: Object.fromEntries(Object.entries(step.set).map(([name, value]) => [name, value.t === 'int' ? { ...value, v: value.v * 7 + 3 } : value])) } : step)) };
      const real = await setup(raw); const fake = await setup(raw, scrambled);
      expect(fake.recipe, raw.id).toEqual(real.recipe);
      const example = real.lesson.table.example; const mine = real.real.slice(example);
      const width = real.lesson.table.columns.length;
      const rows: string[][] = [];
      for (let k = 0; k < mine.length; k++) {
        rows.push(Array(width).fill(''));
        for (let c = 0; c < width; c++) {
          rows[k][c] = mine[k][c];
          const table = sheet(real, rows.map(row => [...row]));
          expect(model(fake, table, example + k, c), `${raw.id} r${k} c${c}`).toEqual(model(real, table, example + k, c));
          checked++;
        }
      }
    }
    expect(checked).toBeGreaterThan(traceLessons.length * 8);
  }, 60_000); // Every lesson at every cell: about 3 s alone, past the 5 s default under a full run.
});


describe('the beat (checks 37, 38 and 54)', () => {
  const driver = (calm = false) => {
    const phases: BeatPhase[] = []; const sounds: string[] = [];
    return { phases, sounds, beat: new BeatDriver(phase => phases.push(phase), name => sounds.push(name), () => calm) };
  };
  it('one beat: highlight, act, react, then idle within 900 ms, with its sound at its start', () => {
    vi.useFakeTimers();
    const d = driver();
    d.beat.commit('fits');
    expect(d.sounds).toEqual(['fits']); expect(d.phases).toEqual(['highlight']);
    vi.advanceTimersByTime(BEAT_MS.highlight + BEAT_MS.act + BEAT_MS.react);
    expect(d.phases).toEqual(['highlight', 'act', 'react', 'idle']);
    expect(BEAT_MS.highlight + BEAT_MS.act + BEAT_MS.react).toBeLessThanOrEqual(900);
    vi.useRealTimers();
  });
  it('a silent beat (the phone pinned copy) runs the same phases with no sound; bursts and calm still apply (Relief 20:17 P2 38)', () => {
    vi.useFakeTimers();
    const d = driver();
    d.beat.commit('fits', true);
    vi.advanceTimersByTime(BEAT_MS.highlight + BEAT_MS.act + BEAT_MS.react);
    expect(d.phases).toEqual(['highlight', 'act', 'react', 'idle']); expect(d.sounds).toEqual([]);
    vi.advanceTimersByTime(1000);
    for (let k = 0; k < 5; k++) { d.beat.commit('look', true); vi.advanceTimersByTime(50); }
    vi.advanceTimersByTime(2000);
    expect(d.phases.filter(phase => phase === 'highlight')).toHaveLength(2); expect(d.sounds).toEqual([]);
    const calm = driver(true);
    calm.beat.commit('fits', true);
    expect(calm.phases).toEqual([]); expect(calm.sounds).toEqual([]);
    vi.useRealTimers();
  });
  it('20 commits in one second give one animated beat and one sound; a cut beat ends at idle (the static state)', () => {
    vi.useFakeTimers();
    const d = driver();
    for (let k = 0; k < 20; k++) { d.beat.commit('fits'); vi.advanceTimersByTime(50); }
    vi.advanceTimersByTime(2000);
    expect(d.sounds).toEqual(['fits']);
    expect(d.phases.filter(phase => phase === 'highlight')).toHaveLength(1);
    expect(d.phases.at(-1)).toBe('idle');
    // A new commit at a hand's pace cuts the running beat to idle and plays its own, with its own sound.
    const e = driver();
    e.beat.commit('fits'); vi.advanceTimersByTime(400); e.beat.commit('look');
    expect(e.phases).toEqual(['highlight', 'act', 'idle', 'highlight']);
    expect(e.sounds).toEqual(['fits', 'look']);
    // Unmount drops the timers: nothing changes after.
    e.beat.stop(); const count = e.phases.length; vi.advanceTimersByTime(2000);
    expect(e.phases).toHaveLength(count);
    vi.useRealTimers();
  });
  it('the live line speaks at most once every 2 s; a newer line replaces a waiting one (check 56)', () => {
    vi.useFakeTimers();
    const said: string[] = []; const line = new LiveLine(text => said.push(text));
    line.push('a'); line.push('b'); line.push('c');
    expect(said).toEqual(['a']);
    vi.advanceTimersByTime(1999); expect(said).toEqual(['a']);
    vi.advanceTimersByTime(1); expect(said).toEqual(['a', 'c']);
    vi.useRealTimers();
  });
  it('a calm device gets no phases but still hears the mark (check 47)', () => {
    const d = driver(true);
    d.beat.commit('fits');
    expect(d.phases).toEqual([]); expect(d.sounds).toEqual(['fits']);
  });
});

describe('the primitives and the scene for a shape', () => {
  it('Track: committed stones, one plain next stone with no number, one tab stop, the fog and the goal state', async () => {
    const s = await setup(posn2560q1);
    const example = s.lesson.table.example;
    const rows = sheet(s, [...s.real.slice(example, example + 3), ['', '', '', '']]);
    const m = model(s, rows, example + 3, 0);
    const t = copyFor('en', s.lesson);
    const html = renderToStaticMarkup(createElement(Track, { t, model: m, roundOf: (row: number) => `Round ${row + 1}`, onPick: () => undefined }));
    expect(html.match(/class="scene-stone"/g)).toHaveLength(4);
    expect(html).toMatch(/<button[^>]*data-next=""[^>]*aria-label="The next round"[^>]*><\/button>/);
    expect(html.match(/tabindex="0"/g)).toHaveLength(1);
    expect(html).toContain('class="scene-fog"');
    expect(html).toContain('data-state="fog"');
  });
  it('Grid: a bed per outer value the child wrote; Pointer lights the child’s index; Holder says name = value or ?', async () => {
    const s = await setup(posn2564q3);
    const example = s.lesson.table.example;
    const rows = sheet(s, s.real.slice(example, example + 6));
    const m = model(s, rows);
    const t = copyFor('en', s.lesson);
    const grid = renderToStaticMarkup(createElement(Grid, { t, model: m, roundOf: (row: number) => `Round ${row + 1}`, onPick: () => undefined }));
    expect(grid.match(/class="scene-bed">/g)?.length).toBe(m.beds.length);
    expect(grid.match(/class="scene-plot"[^>]*data-state=/g)?.length).toBe(m.beds.reduce((total, bed) => total + bed.rows.length, 0));
    expect(grid.match(/class="scene-bed" data-next=""/g)).toHaveLength(1);
    const p = await setup(posn2564q2);
    const pm = model(p, sheet(p, p.real.slice(p.lesson.table.example, p.lesson.table.example + 2)));
    expect(pm.index?.name).toBe('i');
    const lamp = renderToStaticMarkup(createElement(Pointer, { model: pm, stops: ['0', '1', '2', '3'], render: (stop: string) => stop }));
    expect(lamp.match(/data-lit="true"/g)).toHaveLength(1);
    const holder = renderToStaticMarkup(createElement(Holder, { t, holder: { name: 'x', text: '', size: null, mark: 'empty', active: true }, onPick: () => undefined }));
    expect(holder).toContain('aria-label="x = ?"');
  });
  it('a module without its own island gets the scene for its recipe’s shape', async () => {
    const nested = await setup(posn2564q3); const indexed = await setup(posn2564q2); const plain = await setup(posn2564q6);
    expect(sceneFor('posn-conditions', nested.recipe)).toBe(sceneFor('posn-nested-loops'));
    expect(sceneFor('posn-conditions', indexed.recipe)).toBe(sceneFor('posn-arrays-strings'));
    expect(sceneFor('posn-conditions', plain.recipe)).toBe(sceneFor('posn-loops'));
  });
});

describe('"Run my answers" (the Owner, 10 Oct 13:39)', () => {
  const plan = (s: Setup, rows: string[][]) => runPlan({ recipe: s.recipe, family: s.family, rows, example: s.lesson.table.example, chars: s.chars, charTargets: s.charTargets });
  it('a right table plays every written box in order and ends where the writing ends', async () => {
    const s = await setup(posn2560q1);
    const example = s.lesson.table.example;
    const rows = sheet(s, [...s.real.slice(example, example + 3), ['', '', '', '']]);
    const run = plan(s, rows);
    expect(run.stop).toBe('end');
    expect(run.steps).toHaveLength(12);
    expect(run.steps.map(step => `${step.row}-${step.col}`).slice(0, 5)).toEqual(['1-0', '1-1', '1-2', '1-3', '2-0']);
    expect(run.steps.every(step => step.mark === 'fits')).toBe(true);
  });
  it('stops at the first box that does not fit, and nothing after it plays', async () => {
    const s = await setup(posn2560q1);
    const example = s.lesson.table.example;
    const slip = s.real.slice(example, example + 4).map((row, k) => (k === 1 ? row.map((value, c) => (c === 2 ? String(Number(value) + 5) : value)) : row));
    const run = plan(s, sheet(s, slip));
    expect(run.stop).toBe('look');
    expect(run.steps.at(-1)).toEqual({ row: example + 1, col: 2, mark: 'look' });
    expect(run.steps).toHaveLength(7);
  });
  it('plays a box the code cannot check as saved, and an empty table has no step', async () => {
    for (const raw of traceLessons) {
      const s = await setup(raw);
      const unchecked = s.recipe.cells.findIndex(cell => !cell.recipe);
      if (unchecked < 0) continue;
      const run = plan(s, sheet(s, s.real.slice(s.lesson.table.example, s.lesson.table.example + 1)));
      expect(run.steps.find(step => step.col === unchecked)?.mark, raw.id).toBe('saved');
      break;
    }
    const s = await setup(posn2560q1);
    expect(plan(s, sheet(s, [['', '', '', '']]))).toEqual({ steps: [], stop: 'end' });
  });
  it('the button sits in the game frame; its words never carry a value (EN and TH)', async () => {
    const trace = await posn2560q1.trace();
    for (const locale of ['en', 'th'] as const) {
      const html = renderToStaticMarkup(createElement(TracePlayground, { lesson: posn2560q1, locale, trace }));
      const top = html.slice(html.indexOf('class="trace-game-top"'), html.indexOf('class="trace-game-scene'));
      expect(top).toContain(locale === 'en' ? '<span data-on="true">Run my answers</span><span>Stop</span></span></button>' : '<span data-on="true">เล่นคำตอบในตาราง</span><span>หยุด</span></span></button>');
      const t = copyFor(locale, posn2560q1);
      for (const key of ['runMine', 'runStop', 'runGoing', 'runLook', 'runAllFit', 'runNothing', 'runWhereLine'] as const)
        expect(String(t[key]).replace(/\{[a-z]+\}/g, ''), key).not.toMatch(/\d/);
    }
  });
});

describe('the run log (the Owner, 10 Oct 14:22)', () => {
  it('each line has the child’s own values and what the child wrote; the stopped box never shows the code’s value', async () => {
    const s = await setup(posn2560q1);
    const example = s.lesson.table.example;
    const slip = s.real.slice(example, example + 3).map((row, k) => (k === 1 ? row.map((value, c) => (c === 2 ? String(Number(value) + 5) : value)) : row));
    const rows = sheet(s, slip);
    const plan = runPlan({ recipe: s.recipe, family: s.family, rows, example, chars: s.chars, charTargets: s.charTargets });
    const log = runLog({ recipe: s.recipe, rows }, plan.steps);
    expect(log).toHaveLength(plan.steps.length);
    const stop = log.at(-1)!;
    expect(stop.mark).toBe('look');
    expect(stop.target).toBe('sum');
    expect(stop.wrote).toBe(slip[1][2]);
    // sum = sum + y reads sum from the round before and y from this round: the child's values only.
    expect(stop.inputs).toEqual([{ name: 'sum', value: rows[example][2], before: true }, { name: 'y', value: rows[example + 1][1], before: false }]);
    const right = s.real[example + 1][2];
    expect([stop.wrote, ...stop.inputs.map(input => input.value)]).not.toContain(right);
  });
});

describe('Track face hook (GPT S10: a meadow stone shows the child’s own counter)', () => {
  it('committed stones show face(row); the default is the round number; the next stone stays blank; labels and keys unchanged', async () => {
    const s = await setup(posn2560q1);
    const example = s.lesson.table.example;
    const rows = sheet(s, [...s.real.slice(example, example + 2), ['', '', '', '']]);
    const m = model(s, rows, example + 2, 0);
    const t = copyFor('en', s.lesson);
    const props = { t, model: m, roundOf: (row: number) => `Round ${row + 1}`, onPick: () => undefined };
    const plain = renderToStaticMarkup(createElement(Track, props));
    const faced = renderToStaticMarkup(createElement(Track, { ...props, face: (row: number) => `v${rows[row][0]}` }));
    expect([...plain.matchAll(/class="scene-stone-n">([^<]*)</g)].map(match => match[1])).toEqual([String(example + 1), String(example + 2)]);
    expect([...faced.matchAll(/class="scene-stone-n">([^<]*)</g)].map(match => match[1])).toEqual([`v${rows[example][0]}`, `v${rows[example + 1][0]}`]);
    // Only the stones' faces differ: the next stone, labels, tab stop and states are the same markup.
    expect(faced.replace(/class="scene-stone-n">[^<]*</g, '')).toBe(plain.replace(/class="scene-stone-n">[^<]*</g, ''));
    expect(faced).toMatch(/<button[^>]*data-next=""[^>]*aria-label="The next round"[^>]*><\/button>/);
  });
});

describe('phase 1: the Director, worldOf, planted and their leak tests (v2 plan 3.0, 5.1, 5.2; gate 1)', () => {
  it('worldOf keeps every value the child wrote and every code literal; a planted derived number reads "?" (mutation check)', async () => {
    for (const raw of traceLessons.slice(0, 12)) {
      const s = await setup(raw);
      const example = s.lesson.table.example;
      const rows = sheet(s, s.real.slice(example, example + 3));
      const m = model(s, rows);
      const w = worldOf(m);
      expect(w.holders.map(holder => holder.text), raw.id).toEqual(m.holders.map(holder => holder.text));
      expect(w.tray?.text ?? null, raw.id).toBe(m.tray?.text ?? null);
      expect(w.plate, raw.id).toBe(m.plate);
      expect('allowed' in w, raw.id).toBe(false);
    }
    const s = await setup(posn2560q1);
    const m = model(s, sheet(s, [['1', '2', '2', '3']]), 1, 1);
    const leak = '987654321';
    expect(m.allowed.has(leak)).toBe(false);
    const planted = { ...m, holders: m.holders.map((holder, k) => (k === 0 ? { ...holder, text: leak } : holder)), tray: { name: 'x', text: `x = ${leak}`, mark: 'pending' as const },
      index: { name: 'i', text: leak, values: ['1', leak] }, beds: [{ key: leak, rows: [1] }], plate: `y = ${leak}` };
    const w = worldOf(planted);
    expect(w.holders[0]?.text).toBe('?');
    expect([w.tray?.text, w.index?.text, w.index?.values[1], w.beds[0]?.key, w.plate]).toEqual(['?', '?', '?', '?', '?']);
    expect(JSON.stringify(w)).not.toContain(leak);
    expect(Object.isFrozen(w)).toBe(true);
  });
  it('the world module has only type imports: a renderer that reads it has no import path to the run, the trace or the answer', () => {
    const source = readFileSync(new URL('./stage/world.ts', import.meta.url), 'utf8');
    const imports = source.match(/^import[^;]*;/gm) ?? [];
    expect(imports.length).toBeGreaterThan(0);
    for (const line of imports) expect(line).toMatch(/^import type /);
  });
  it('planted: rounds whose loop value the child wrote and settled, the same for right and wrong values; examples and typing excluded', async () => {
    const s = await setup(posn2560q1);
    const example = s.lesson.table.example;
    const right = sheet(s, s.real.slice(example, example + 3));
    const wrong = sheet(s, s.real.slice(example, example + 3).map(row => row.map(() => '77')));
    expect(model(s, right).planted).toEqual([1, 2, 3]);
    expect(model(s, wrong).planted).toEqual(model(s, right).planted);
    const typing = sceneModel({ recipe: s.recipe, family: s.family, rows: right, row: 3, col: s.recipe.loop!.column, example, chars: s.chars, charTargets: s.charTargets, settled: () => false });
    expect(typing.planted).toEqual([1, 2]);
    const blank = sheet(s, [['', '5', '', '']]);
    expect(model(s, blank).planted).toEqual([]);
  });
  it('Garden v3 layout independence (v3 plan §2.1): plot and bed places come from table positions only, never a value', async () => {
    // Before any value: every lesson with the same number of examples draws the same plots, in the same places, no beds.
    const blank = new Map<number, string>();
    for (const raw of traceLessons) {
      const s = await setup(raw);
      const w = worldOf(model(s, sheet(s, []), s.lesson.table.example, 0));
      const shown = JSON.stringify([plotLayout(w), bedGroups(w)]);
      expect(shown, raw.id).toBe(blank.get(w.given) ?? shown);
      blank.set(w.given, shown);
      expect(bedGroups(w), raw.id).toEqual([]);
    }
    // Right and wrong values in the same cells open the same plots in the same places, even when the wrong outer values
    // make different beds: plot spacing never shows where a bed starts.
    const s = await setup(posn2564q3);
    const example = s.lesson.table.example;
    const outer = s.recipe.cells.find(cell => cell.kind === 'start' && cell.target === s.recipe.loop!.outer)!.column;
    const right = sheet(s, s.real.slice(example, example + 3));
    const wrong = sheet(s, s.real.slice(example, example + 3).map((row, i) => row.map((_, c) => (c === outer ? ['77', '78', '77'][i]! : '77'))));
    expect(bedGroups(worldOf(model(s, wrong))).length).not.toBe(bedGroups(worldOf(model(s, right))).length);
    expect(plotLayout(worldOf(model(s, wrong)))).toEqual(plotLayout(worldOf(model(s, right))));
    expect(plotLayout(worldOf(model(s, right))).map(each => each.row)).toEqual([example, example + 1, example + 2, example + 3]);
    // Beds are keyed by the child's own text, in the child's order.
    expect(bedGroups(worldOf(model(s, wrong))).map(bed => bed.key)).toEqual(['77', '78', '77']);
    // The next plot goes only when the scene says there is no next round (a held world keeps it through the act).
    const ended = { ...worldOf(model(s, right)), next: false };
    expect(plotLayout(ended).map(each => each.row)).toEqual([example, example + 1, example + 2]);
  });
  it('IslandStage3D keeps the shared tier rules (motion plan §4.1): the loop and the ceiling come from @algorithmics/stage3d', () => {
    const source = readFileSync(new URL('./components/scenes/stage3d.ts', import.meta.url), 'utf8');
    expect(source).toMatch(/from '@algorithmics\/stage3d'/);
    expect(source).toContain('createRenderLoop(');
    // No private copy of the tiers, the probe or the loop's lifecycle is left in the island stage.
    expect(source).not.toMatch(/function pickTier|IntersectionObserver|ResizeObserver|requestAnimationFrame|visibilitychange/);
  });
  it('actOf picks the neutral act from the column alone: the loop variable steps, the outer loop moves on, any other line works', async () => {
    const q1 = await setup(posn2560q1);
    expect(actOf(q1.recipe, q1.recipe.loop!.column)).toBe('step');
    expect(q1.recipe.cells.filter(cell => cell.column !== q1.recipe.loop!.column).map(cell => actOf(q1.recipe, cell.column))).toEqual(q1.recipe.cells.slice(1).map(() => 'work'));
    const q3 = await setup(posn2564q3);
    const outer = q3.recipe.cells.find(cell => cell.kind === 'start' && cell.target === q3.recipe.loop!.outer)!;
    expect(actOf(q3.recipe, outer.column)).toBe('outer');
    const ev = await setup(posn2560q3);
    expect(actOf(ev.recipe, 0)).toBe('step');
    expect(actOf(ev.recipe, 99)).toBe('work');
    expect(actOf.length).toBe(2);
  });
  it('the Director: the neutral act has one length for right and wrong values; the verdict follows; under 900 ms in all', () => {
    vi.useFakeTimers();
    const timeline = (mark: string) => {
      const seen: string[] = []; const sounds: string[] = []; const start = Date.now();
      const d = new Director(stage => seen.push(`${Date.now() - start}:${stage.phase}:${stage.act ?? ''}:${stage.verdict ?? ''}`), name => sounds.push(`${Date.now() - start}:${name}`), () => false);
      d.commit('step', 'tap'); d.verdict(mark, mark === 'fits' ? 'fits' : 'look');
      vi.advanceTimersByTime(2000);
      return { seen, sounds };
    };
    const right = timeline('fits'), wrong = timeline('look');
    const act = ACT_MS.highlight + ACT_MS.act.step!;
    expect(right.seen).toEqual(['0:highlight:step:', `${ACT_MS.highlight}:act:step:`, `${act}:react:step:fits`, `${act + ACT_MS.react}:idle::`]);
    expect(wrong.seen.map(line => line.replace(':look', ':fits'))).toEqual(right.seen);
    // Every action keeps its own sound (at the merge window); the verdict's sound comes with its react (plan 5.4).
    expect(right.sounds).toEqual([`${CUE_MERGE_MS}:tap`, `${act}:fits`]);
    // R3: act 360-500 ms; every beat under 900 ms.
    for (const length of Object.values(ACT_MS.act)) { expect(length).toBeGreaterThanOrEqual(360); expect(length).toBeLessThanOrEqual(500); expect(ACT_MS.highlight + length + ACT_MS.react).toBeLessThanOrEqual(900); }
    vi.useRealTimers();
  });
  it('the Director: a commit with no mark yet plays its own sound; a burst plays one beat and one sound; calm skips the phases but keeps the sound; silent drops only the sound', () => {
    vi.useFakeTimers();
    const run = (calm: boolean, act: (d: Director) => void) => {
      const seen: string[] = []; const sounds: string[] = [];
      const d = new Director(stage => seen.push(stage.phase), name => sounds.push(name), () => calm);
      act(d); vi.advanceTimersByTime(3000); return { seen, sounds };
    };
    expect(run(false, d => d.commit('work', 'tap'))).toEqual({ seen: ['highlight', 'act', 'idle'], sounds: ['tap'] });
    const burst = run(false, d => { for (let k = 0; k < 10; k++) { d.commit('step', 'tap'); d.verdict('fits', 'fits'); vi.advanceTimersByTime(50); } });
    expect(burst.seen.filter(stage => stage === 'highlight')).toHaveLength(1); expect(burst.sounds).toEqual(['tap']);
    expect(run(true, d => { d.commit('step', 'tap'); d.verdict('fits', 'fits'); })).toEqual({ seen: [], sounds: ['fits'] });
    expect(run(false, d => { d.commit('step', 'tap', true); d.verdict('fits', 'fits', true); })).toEqual({ seen: ['highlight', 'act', 'react', 'idle'], sounds: [] });
    vi.useRealTimers();
  });
});
