import { document as page, find, reactProps, removeDom, resetDom } from '../../scratch-dom.test-helper.ts';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { cFamily } from '../../stage/c.ts';
import type { StageCell, StageRecipe } from '../../stage/model.ts';
import { sceneModel } from '../../stage/scene.ts';
import { copyFor } from '../shared.ts';
import type { GameSceneProps } from './index.ts';
import { meadowCopy } from './meadowStory.ts';
import { SlimeScene } from './SlimeScene.tsx';

// Relief 27 Oct 21:58 (card 1 LA1 FIX 2): under Lite the checked slime's face and the line stay until the child's next
// click; the walker crosses only onto a newly chosen stone. Mounted, so the scene keeps its state between renders.
vi.mock('@algorithmics/lantern-art/revised', async importOriginal => ({ ...await importOriginal<typeof import('@algorithmics/lantern-art/revised')>(), useLite: () => true }));

const names = ['a', 'b'];
const copy: StageCell = { column: 0, kind: 'line', unit: { kind: 'line', line: 3 }, text: 'b = a;', target: 'b', recipe: { expression: 'a', inputs: [{ name: 'a', from: { row: -1, column: 1 } }] } };
const add: StageCell = { ...copy, column: 1, target: 'a', text: 'a = a + 1;', recipe: { ...copy.recipe!, expression: 'a + 1' } };
const recipe: StageRecipe = { language: 'c', cells: [copy, add], loop: null, carry: {} };
const rows = [['5', '6'], ['6', 'x'], ['', '']];

let root: Root | undefined;
const show = async (extra: Partial<GameSceneProps> = {}) => {
  const row = extra.row ?? 1; const col = extra.col ?? 1;
  const props: GameSceneProps = {
    t: copyFor('en'), locale: 'en', recipe, rows, code: [], names, at: name => name === 'a' ? 'x' : '6',
    row, col, example: 1, target: 0, current: add, view: undefined,
    change: null, source: -1, now: 'x', ended: false, soft: null, walked: [], gate: { text: 'a < 9', holds: null },
    roundOf: String, onPick: () => {}, onChoose: () => {}, stoneRef: () => () => {},
    model: sceneModel({ recipe, family: cFamily, rows, row, col, example: 1, chars: new Set(), charTargets: [] }),
    phase: 'idle', verdict: null, commit: null, ...extra,
  };
  root ??= createRoot(page.body as unknown as HTMLElement);
  await act(async () => { root!.render(createElement(SlimeScene, props)); });
};
const classed = (name: string) => find(element => (element.getAttribute('class') ?? '').split(' ').includes(name));
const slot = () => classed('trace-game-slot');
const line = () => classed('meadow-mood')?.textContent;
afterEach(async () => { await act(async () => { root?.unmount(); }); root = undefined; resetDom(); });
afterAll(() => removeDom());

describe('the Lite Meadow holds a verdict (card 1 LA1 FIX 2)', () => {
  it('keeps the checked slime puzzled and the look line after the react, through a moved focus, until a click', async () => {
    await show({ phase: 'react', verdict: 'look', commit: { row: 1, col: 1, cellId: 'c' } });
    expect(slot()?.getAttribute('data-mood')).toBe('look');
    expect(line()).toBe(meadowCopy.en.look);
    await show();
    expect(slot()?.getAttribute('data-mood')).toBe('look');
    expect(line()).toBe(meadowCopy.en.look);
    await show({ col: 0 });
    expect(slot()?.getAttribute('data-mood')).toBe('look');
    await act(async () => { reactProps(slot()).onClick(); });
    expect(slot()?.getAttribute('data-mood')).toBe('idle');
    // The line's box stays in the page, empty, so the scene does not jump.
    expect(classed('meadow-mood')).not.toBeNull();
    expect(line()).toBe('');
  });

  it('a new check replaces the held face, and its fit is held the same way', async () => {
    await show({ phase: 'react', verdict: 'look', commit: { row: 1, col: 1, cellId: 'c' } });
    await show({ phase: 'highlight' });
    expect(slot()?.getAttribute('data-mood')).toBe('idle');
    await show({ phase: 'react', verdict: 'fits', commit: { row: 1, col: 1, cellId: 'c' } });
    await show();
    expect(slot()?.getAttribute('data-mood')).toBe('fits');
    expect(line()).toBe(meadowCopy.en.fits);
  });

  it.each(['en', 'th'] as const)('clears a fit on the current stone or stone 1 even while its saved mark still fits (%s)', async locale => {
    const view = { column: 1, mark: 'fits' as const, filled: '' };
    await show({ locale, view, phase: 'react', verdict: 'fits', commit: { row: 1, col: 1, cellId: 'c' } });
    await show({ locale, view });
    expect(line()).toBe(meadowCopy[locale].fits);
    const stone = find(element => element.getAttribute('class') === 'scene-stone' && element.getAttribute('data-stop') === '1');
    await act(async () => { reactProps(stone).onClick(); });
    expect(line()).toBe('');
    expect(slot()?.getAttribute('data-mood')).toBe('idle');
    await show({ locale, view, phase: 'react', verdict: 'fits', commit: { row: 1, col: 1, cellId: 'again' } });
    await show({ locale, view, example: 0, model: sceneModel({ recipe, family: cFamily, rows, row: 1, col: 1, example: 0, chars: new Set(), charTargets: [] }) });
    expect(line()).toBe(meadowCopy[locale].fits);
    const firstStone = find(element => element.getAttribute('class') === 'scene-stone' && element.getAttribute('data-stop') === '0');
    await act(async () => { reactProps(firstStone).onClick(); });
    await show({ locale, view, row: 0 });
    expect(line()).toBe('');
    // The next check restores feedback; focus-only changes did not dismiss it in the first test.
    await show({ locale, view, phase: 'highlight' });
    await show({ locale, view, phase: 'react', verdict: 'fits', commit: { row: 1, col: 1, cellId: 'new' } });
    expect(line()).toBe(meadowCopy[locale].fits);
  });

  it('keeps an unwritten later round at the last available stone, not at an invented round', async () => {
    await show({ row: 3 });
    const stone = find(element => element.getAttribute('class') === 'scene-stone' && element.getAttribute('data-now') === 'true');
    expect(stone?.getAttribute('data-stop')).toBe('2');
    expect(find(element => element.getAttribute('class') === 'scene-stone' && element.getAttribute('data-stop') === '3')).toBeNull();
  });

  it('crosses the walker only onto a newly chosen stone, from the side it came from, once', async () => {
    const walker = () => classed('meadow-walker');
    await show();
    expect(walker()?.hasAttribute('data-cross')).toBe(false);
    await show({ row: 2 });
    expect(walker()?.getAttribute('data-cross')).toBe('true');
    expect(reactProps(walker()).style['--dir']).toBe(1);
    const node = walker();
    await act(async () => { reactProps(node).onAnimationEnd({ target: node, currentTarget: node }); });
    expect(walker()?.hasAttribute('data-cross')).toBe(false);
    await show({ row: 1 });
    expect(walker()?.getAttribute('data-cross')).toBe('true');
    expect(reactProps(walker()).style['--dir']).toBe(-1);
  });
});
