import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { boxed } from './box.ts';
import { posn2560q1 } from './lessons/theory2560.ts';
import { copyFor } from './components/shared.ts';
import { cFamily, cRecipe } from './stage/c.ts';
import { deriveRounds, isCharVar, lessonLines, paperRows } from './trace-core.ts';

// Relief 00:28 P2 53: the line under the scene says the verdict with the scene, from the react on. The Director's phase is
// pinned here (a server render never runs its effects), so the line can be read during the act and at the react.
let phase: 'act' | 'react' = 'act';
vi.mock('./components/scenes/beat.ts', async original => {
  const real = await original<typeof import('./components/scenes/beat.ts')>();
  return { ...real, useDirector: () => ({ phase, act: 'step', verdict: phase === 'react' ? 'fits' : null, box: '1-0' }) };
});
const { GameStage } = await import('./components/GameStage.tsx');

describe('the game line waits for the react (Relief 00:28 P2 53)', () => {
  it('during the act it shows the child’s value being worked out, never "Yes!" or "look again"; at the react it says the mark', async () => {
    const { lesson, trace } = boxed(posn2560q1, await posn2560q1.trace());
    const code = lessonLines(lesson); const rounds = deriveRounds(trace, lesson.table, code); const recipe = cRecipe(lesson, code);
    const chars = new Set(trace.vars.filter(name => isCharVar(trace, name)));
    const charTargets = lesson.table.columns.map(column => isCharVar(trace, column.var));
    const rows = paperRows(rounds, lesson.table, [['1', '2', '2', '3']]);
    const says = () => renderToStaticMarkup(createElement(GameStage, { id: lesson.id, locale: 'en', t: copyFor('en', lesson), example: lesson.table.example, recipe, family: cFamily, rows, row: 1, col: 0, chars, charTargets, onPick: () => undefined, module: lesson.module }))
      .match(/<p class="trace-game-says" aria-hidden="true">([\s\S]*?)<\/p>/)![1];
    phase = 'act';
    expect(says()).toBe('…');
    phase = 'react';
    expect(says()).toBe('Yes! It fits the code.');
  });
});
