import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { cFamily } from '../../stage/c.ts';
import type { StageCell, StageRecipe } from '../../stage/model.ts';
import { sceneModel } from '../../stage/scene.ts';
import { copyFor } from '../shared.ts';
import type { GameSceneProps } from './index.ts';
import { meadowCopy, meadowLiteState, meadowMoodLine } from './meadowStory.ts';
import { SlimeMarker, SlimeScene } from './SlimeScene.tsx';

// The page under Graphics Lite (the server snapshot is the full look, so the test turns Lite on itself).
vi.mock('@algorithmics/lantern-art/revised', async importOriginal => ({ ...await importOriginal<typeof import('@algorithmics/lantern-art/revised')>(), useLite: () => true }));

const names = ['a', 'b'];
const copy: StageCell = { column: 0, kind: 'line', unit: { kind: 'line', line: 3 }, text: 'b = a;', target: 'b', recipe: { expression: 'a', inputs: [{ name: 'a', from: { row: -1, column: 1 } }] } };
const add: StageCell = { ...copy, column: 1, target: 'a', text: 'a = a + 1;', recipe: { ...copy.recipe!, expression: 'a + 1' } };
const recipe: StageRecipe = { language: 'c', cells: [copy, add], loop: null, carry: {} };

function scene(rows: string[][], extra: Partial<GameSceneProps> = {}) {
  const model = sceneModel({ recipe, family: cFamily, rows, row: 1, col: 1, example: 1, chars: new Set(), charTargets: [] });
  const props: GameSceneProps = {
    t: copyFor('en'), locale: 'en', recipe, rows, code: [], names, at: name => name === 'a' ? '7' : '6',
    row: 1, col: 1, example: 1, target: 0, current: add, view: { column: 1, mark: 'look', filled: '' },
    change: null, source: -1, now: '7', ended: false, soft: null, walked: [], gate: { text: 'a < 9', holds: true },
    roundOf: String, onPick: () => {}, onChoose: () => {}, stoneRef: () => () => {}, model,
    phase: 'idle', verdict: null, commit: null, ...extra,
  };
  return renderToStaticMarkup(createElement(SlimeScene, props));
}

describe('the Lite Meadow (card 1 LA1)', () => {
  it('maps each slime to an honest face: a checked fit or the win cheers, a look is puzzled, the acting slime watches', () => {
    expect(meadowLiteState('fits', false, false)).toBe('cheering');
    expect(meadowLiteState('look', true, true)).toBe('puzzled');
    expect(meadowLiteState('idle', true, true)).toBe('watching');
    expect(meadowLiteState('idle', true, false)).toBe('idle');
    expect(meadowLiteState('idle', false, false, true)).toBe('cheering');
    expect(meadowMoodLine('en', ['idle', 'idle'], false)).toBeNull();
    expect(meadowMoodLine('th', ['fits', 'look'], false)).toBe(meadowCopy.th.look);
    expect(meadowMoodLine('en', ['fits', 'idle'], false)).toBe(meadowCopy.en.fits);
    expect(meadowMoodLine('en', ['look'], true)).toBe(meadowCopy.en.win);
  });

  it('opens the mission, draws 2D slimes with a "?" stake on a wrong round, and keeps the look line kind', () => {
    const html = scene([['5', '6'], ['6', 'x']]);
    expect(html).toContain('<details open=""><summary>');
    expect(html).toContain(`<p class="meadow-mood">${meadowCopy.en.look}</p>`);
    expect(html).toMatch(/class="trace-slime meadow-lite" style="--slime:[^"]+"><span class="lite2d" data-friend="young" data-mood="puzzled"/);
    expect(html).toContain('lite2d-q');
    expect(html).not.toContain('trace-game-huh');
    expect(html).toContain('class="meadow-walker"');
    expect(html).not.toContain('data-lit');
  });

  it('cheers a right jump answer but lights the gate only on the saved pass (Relief 21:58)', () => {
    const jump = scene([['5', '6'], ['6', '7']], { view: { column: 1, mark: 'fits', filled: '' }, won: true, ended: true });
    expect(jump).not.toContain('data-lit');
    expect(jump).not.toContain('data-mood="proud"');
    expect(jump.match(/data-mood="cheering"/g)?.length).toBe(names.length + 1);
    expect(jump).toContain(`<p class="meadow-mood">${meadowCopy.en.fits}</p>`);
  });

  it('plays this visit\'s pass once: the gate rings, the walker dances, the team stands proud and still', () => {
    const html = scene([['5', '6'], ['6', '7']], { view: { column: 1, mark: 'fits', filled: '' }, ended: true, finale: 2, finished: true });
    expect(html).toContain('data-lit="true" data-fresh="true"');
    expect(html).toContain(`<p class="meadow-mood">${meadowCopy.en.win}</p>`);
    expect(html.match(/data-mood="proud"/g)?.length).toBe(names.length + 1);
    // The team holds its faces; the walker's dance is the win's move.
    expect(html.match(/class="trace-slime meadow-lite" data-still="true"/g)?.length).toBe(names.length);
    expect(html).toMatch(/class="meadow-walker"[^>]*><span class="trace-slime meadow-lite" style=/);
  });

  it('shows a finished sheet on a reload finished and still: no ring, no dance, no cross', () => {
    const html = scene([['5', '6'], ['6', '7']], { view: { column: 1, mark: 'fits', filled: '' }, ended: true, finished: true });
    expect(html).toContain('data-lit="true"');
    expect(html).not.toContain('data-fresh');
    expect(html).not.toContain('data-cross');
    expect(html).toContain(`<p class="meadow-mood">${meadowCopy.en.win}</p>`);
    expect(html.match(/class="trace-slime meadow-lite" data-still="true"/g)?.length).toBe(names.length + 1);
  });

  it('draws the goal\'s marker as the 2D slime, still, and keeps the line\'s space when nothing shows', () => {
    expect(renderToStaticMarkup(createElement(SlimeMarker, { happy: true }))).toMatch(/class="trace-slime meadow-lite" data-still="true"[^>]*><span class="lite2d" data-friend="young" data-mood="cheering"/);
    expect(scene([['5', '6'], ['6', '7']], { view: undefined })).toContain('<p class="meadow-mood"></p>');
  });
});
