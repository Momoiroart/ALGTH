import { document as page, find, removeDom, resetDom } from './scratch-dom.test-helper.ts';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { boxed } from './box.ts';
import { posn2564q3 } from './lessons/theory2564.ts';
import { useDirector } from './components/scenes/beat.ts';
import { leftInRound } from './components/GameStage.tsx';
import { GardenScene } from './components/scenes/GardenScene.tsx';
import type { GameSceneProps } from './components/scenes/index.ts';
import { copyFor } from './components/shared.ts';
import { cFamily, cRecipe } from './stage/c.ts';
import { rowViews, valueAt } from './stage/run.ts';
import { sceneModel, type SceneModel } from './stage/scene.ts';
import { deriveRounds, isCharVar, lessonLines, paperRows } from './trace-core.ts';

// The review of C1 (10 Oct 23:40): the verdict's signs must not show before the commit's react. Mounted, so a value can
// change between renders as it does in the player. Synthetic rows only (the real run).
let root: Root | undefined;
const mount = async (element: ReturnType<typeof createElement>) => {
  root ??= createRoot(page.body as unknown as HTMLElement);
  await act(async () => { root!.render(element); });
};
afterEach(async () => { await act(async () => { root?.unmount(); }); root = undefined; resetDom(); });
afterAll(() => removeDom());

describe('useDirector: the render that brings a new mark is already the commit (review 23:40)', () => {
  it('reads as highlight on that very render, never idle with the new mark; and nothing lingers when no phases play', async () => {
    const seen: string[] = [];
    function Probe({ mark }: { mark: string | null }) {
      const stage = useDirector('1-0', mark, 'step', null, () => null);
      seen.push(`${mark ?? '-'}:${stage.phase}`);
      return null;
    }
    await mount(createElement(Probe, { mark: null }));
    await mount(createElement(Probe, { mark: 'fits' }));
    expect(seen[0]).toBe('-:idle');
    expect(seen.find(entry => entry.startsWith('fits:'))).toBe('fits:highlight');
    // This fake page counts as a calm device (no styles), so the Director plays no phases: the pending highlight must clear.
    expect(seen.at(-1)).toBe('fits:idle');
  });
  it('card 6 M3: a mark that settles on the box just left still plays its beat there; a mark already shown does not', async () => {
    const seen: string[] = []; const cues: string[] = [];
    function Probe({ box, mark, left }: { box: string; mark: string | null; left?: string | null }) {
      const stage = useDirector(box, mark, 'step', null, settled => { cues.push(settled); return null; }, false, undefined, left === undefined ? undefined : { mark: left, act: 'store', actCue: null });
      seen.push(`${box}:${stage.phase}:${stage.box ?? '-'}:${stage.act ?? '-'}`);
      return null;
    }
    await mount(createElement(Probe, { box: '1-0', mark: null }));
    // Tab at the end of typing: the focus is on 1-1 in the same render that 1-0's mark settles.
    await mount(createElement(Probe, { box: '1-1', mark: null, left: 'fits' }));
    expect(seen[1]).toBe('1-1:highlight:1-0:store');
    expect(cues).toEqual(['fits']);
    // A move onto a box that fits, from one with no mark, plays nothing (never a beat on a move).
    await mount(createElement(Probe, { box: '1-0', mark: 'fits', left: null }));
    expect(cues).toEqual(['fits']);
    // Leaving 1-0, whose fits was already shown, plays nothing again.
    await mount(createElement(Probe, { box: '1-1', mark: null, left: 'fits' }));
    expect(cues).toEqual(['fits']);
  });
  it('Relief 27 Oct 11:41: only a box left in the same round plays its beat; Back or Next to another round plays none', () => {
    expect(leftInRound({ r: 2, col: 0 }, 2, 1)).toBe(true);
    expect(leftInRound({ r: 2, col: 1 }, 3, 1)).toBe(false);
    expect(leftInRound({ r: 2, col: 1 }, 1, 0)).toBe(false);
    expect(leftInRound({ r: 2, col: 1 }, 2, 1)).toBe(false);
  });
});

describe('the garden keeps the goal at its settled state through the neutral act (review 23:40 P2)', () => {
  it('a commit that reaches the goal lights nothing until the react', async () => {
    const { lesson, trace } = boxed(posn2564q3, await posn2564q3.trace());
    const code = lessonLines(lesson); const rounds = deriveRounds(trace, lesson.table, code); const recipe = cRecipe(lesson, code);
    const chars = new Set(trace.vars.filter(name => isCharVar(trace, name)));
    const charTargets = lesson.table.columns.map(column => isCharVar(trace, column.var));
    const ex = lesson.table.example;
    const real = rounds.rows.map(round => lesson.table.columns.map(column => round.cells[column.id]?.value ?? ''));
    const rows = paperRows(rounds, lesson.table, real.slice(ex, ex + 2));
    const col = 0; const row = ex + 1;
    const names = [...new Set(recipe.cells.map(cell => cell.target).filter(Boolean))];
    const model = sceneModel({ recipe, family: cFamily, rows, row, col, example: ex, chars, charTargets });
    const props = (m: SceneModel, phase: GameSceneProps['phase']): GameSceneProps => ({
      t: copyFor('en', lesson), locale: 'en', recipe, rows, code: [], names, at: name => valueAt(recipe, rows, name, row, col).value,
      row, col, example: ex, target: names.indexOf(recipe.cells[col]!.target), current: recipe.cells[col]!, view: rowViews(recipe, cFamily, rows, row, chars, charTargets)[col],
      change: null, source: -1, now: '', ended: false, soft: null, walked: [], gate: null, roundOf: k => `Round ${k + 1}`,
      onPick: () => undefined, onChoose: () => undefined, stoneRef: () => () => undefined, model: m, phase,
    });
    const scene = () => find(element => (element.getAttribute('class') ?? '').includes('trace-garden'));
    const lit = () => find(element => (element.getAttribute('class') ?? '').includes('garden-tower'))?.getAttribute('data-lit') ?? null;
    await mount(createElement(GardenScene, props({ ...model, goal: 'fog' }, 'idle')));
    expect(scene()?.getAttribute('data-goal')).toBe('fog');
    for (const phase of ['highlight', 'act'] as const) {
      await mount(createElement(GardenScene, props({ ...model, goal: 'reached' }, phase)));
      expect(scene()?.getAttribute('data-goal'), phase).toBe('fog');
      expect(lit(), phase).toBeNull();
    }
    await mount(createElement(GardenScene, props({ ...model, goal: 'reached' }, 'react')));
    expect(scene()?.getAttribute('data-goal')).toBe('reached');
    expect(lit()).toBe('true');
  });
});
