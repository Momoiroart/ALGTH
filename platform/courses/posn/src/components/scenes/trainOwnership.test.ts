import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { boxed } from '../../box.ts';
import { posn2564q2 } from '../../lessons/theory2564.ts';
import { cFamily, cRecipe } from '../../stage/c.ts';
import { deriveRounds, lessonLines, paperRows } from '../../trace-core.ts';
import { copyFor } from '../shared.ts';
import { GameStage } from '../GameStage.tsx';
import { TrainPlaybackContext } from './TrainScene.tsx';
import type { TrainSnapshot } from './train3d.ts';

vi.mock('./islandGate.ts', () => ({ island3d: () => true }));

it('selects exactly one main/pinned canvas in the same render, before observers or cached loaders can run', async () => {
  const { lesson, trace } = boxed(posn2564q2, await posn2564q2.trace());
  const code = lessonLines(lesson), recipe = cRecipe(lesson, code), rounds = deriveRounds(trace, lesson.table, code);
  const snapshot = { current: null as TrainSnapshot | null };
  const render = (pinned: boolean, quiet: boolean) => renderToStaticMarkup(createElement(TrainPlaybackContext.Provider, {
    value: { snapshot, pinned }, children: createElement(GameStage, {
      id: quiet ? 'train-pin' : 'train-main', locale: 'en', t: copyFor('en', lesson), example: lesson.table.example,
      recipe, family: cFamily, rows: paperRows(rounds, lesson.table, []), row: lesson.table.example, col: 0,
      chars: new Set<string>(), charTargets: lesson.table.columns.map(() => false), onPick: () => {}, module: lesson.module, code, quiet,
    }),
  }));
  // The pin can mount before the main DOM observer used to fire. Its authoritative
  // owner flag now removes the other canvas synchronously, in both directions.
  for (const pinned of [false, true, false, true]) {
    const main = render(pinned, false), pin = render(pinned, true);
    expect(main.includes('class="train-3d"')).toBe(!pinned);
    expect(pin.includes('class="train-3d"')).toBe(pinned);
    expect((main + pin).match(/class="train-3d"/g)).toHaveLength(1);
    expect(snapshot.current).toBeNull(); // Rendering/ownership cannot overwrite the handoff.
  }
});
