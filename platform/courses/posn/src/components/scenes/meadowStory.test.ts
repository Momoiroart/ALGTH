import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { cFamily } from '../../stage/c.ts';
import type { StageCell, StageRecipe } from '../../stage/model.ts';
import { sceneModel } from '../../stage/scene.ts';
import { copyFor } from '../shared.ts';
import type { GameSceneProps } from './index.ts';
import { meadowAction, meadowCopy, meadowOperation } from './meadowStory.ts';
import { SlimeScene } from './SlimeScene.tsx';

const names = ['a', 'b'];
const copy: StageCell = { column: 0, kind: 'line', unit: { kind: 'line', line: 3 }, text: 'b = a;', target: 'b', recipe: { expression: 'a', inputs: [{ name: 'a', from: { row: -1, column: 1 } }] } };
const add: StageCell = { ...copy, column: 1, target: 'a', text: 'a = a + 1;', recipe: { ...copy.recipe!, expression: 'a + 1' } };

describe('Wun’s story follows the real table operation', () => {
  it('distinguishes copying, arithmetic, recording a round boundary and printed output', () => {
    expect(meadowOperation(copy, names)).toEqual({ kind: 'copy', source: 0, from: 'a' });
    expect(meadowOperation(add, names).kind).toBe('update');
    expect(meadowOperation({ ...copy, kind: 'start', text: '' }, names).kind).toBe('remember');
    expect(meadowOperation({ ...copy, kind: 'out', target: '' }, names).kind).toBe('output');
  });

  it.each(['en', 'th'] as const)('explains the named operation in %s without any evaluated value', locale => {
    expect(meadowAction(locale, copy, names)).toContain('a');
    expect(meadowAction(locale, copy, names)).toContain('b');
    expect(meadowAction(locale, copy, names)).not.toMatch(/\d/);
  });

  it('keeps the committed copy/action on b after focus advances to a, without showing a verdict early', () => {
    const recipe: StageRecipe = { language: 'c', cells: [copy, add], loop: null, carry: {} };
    const rows = [['5', '6'], ['6', '7']];
    const model = sceneModel({ recipe, family: cFamily, rows, row: 1, col: 1, example: 1, chars: new Set(), charTargets: [] });
    const props: GameSceneProps = {
      t: copyFor('en'), locale: 'en', recipe, rows, code: [], names, at: name => name === 'a' ? '7' : '6',
      row: 1, col: 1, example: 1, target: 0, current: add, view: { column: 1, mark: 'look', filled: '' },
      change: null, source: -1, now: '7', ended: false, soft: null, walked: [], gate: null,
      roundOf: String, onPick: () => {}, onChoose: () => {}, stoneRef: () => () => {}, model,
      phase: 'act', verdict: null, commit: { row: 1, col: 0, cellId: 'committed-b' },
    };
    const html = renderToStaticMarkup(createElement(SlimeScene, props));
    // The variable names are code, never prose (Thai is Thai outside code).
    expect(html).toContain('Carry a copy of <code translate="no" lang="en" dir="ltr">a</code>');
    expect(html).toContain('to <code translate="no" lang="en" dir="ltr">b</code>');
    expect(html).toContain(`<summary>${meadowCopy.en.title}</summary>`);
    expect(html).not.toContain('<details open');
    expect(html).not.toContain('data-mood="look"');
    expect(html).toMatch(/data-actor="true"[^>]*aria-label="b = 6/);
    const flat = renderToStaticMarkup(createElement(SlimeScene, { ...props, phase: 'idle', commit: null, view: { column: 1, mark: 'fits', filled: '' } }));
    expect(flat).toContain('data-mood="fits"');
    expect(flat).not.toContain('meadow-delivery');
  });
});
