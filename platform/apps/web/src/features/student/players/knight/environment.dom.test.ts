// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { setDevicePref } from '../../../../lib/devicePrefs';
import { player } from '../grid';

const ids = ['ck-oasis-meadow', 'ck-cave-dark', 'ck-courtyard', 'ck-guardians', 'ck-frost', 'ck-castle', 'ck-dragon-tower'];
const cases = ids.map((id, i) => ({
  id, slug: 'ck-l' + (i + 2),
  code: i < 2 ? JSON.stringify({ v: 2, stars: Object.fromEntries(Array.from({ length: 7 }, (_, n) => [`ck${i + 2}-t${n + 1}`, 3])) }) : '',
  flat: false,
}));
cases.push(
  { id: ids[0], slug: 'ck-l2', code: '', flat: false },
  { id: ids[1], slug: 'ck-l3', code: '', flat: false },
  { id: ids[6], slug: 'ck-l8', code: JSON.stringify({ version: 1, complete: ['ck8-t1', 'ck8-t2', 'ck8-t3'], queue: [] }), flat: false },
);

it.each(cases)('$slug flat-only=$flat keeps a single environment behind the playable board without WebGL', async ({ id, slug, code, flat }) => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(player.Player, {
      slug, locale: 'en', initialCode: code, initialCompleted: false, onProgress: vi.fn(), onComplete: vi.fn(),
      onRun: vi.fn(), onHint: vi.fn(), onPredict: vi.fn(), note: '', onNoteChange: vi.fn(),
    } as never)));
    const layer = host.querySelector('.kit-gamezone-scene > .ck-stage-environment');
    expect(layer?.getAttribute('data-environment')).toBe(id);
    expect(layer?.getAttribute('aria-hidden')).toBe('true');
    expect(layer?.getAttribute('style')).toContain('radial-gradient');
    for (const lite of [false, true]) {
      await act(async () => setDevicePref('lite', lite));
      expect(host.querySelectorAll('.ck-stage-environment')).toHaveLength(1);
      expect(host.querySelector('.ck-stage-environment')).toBe(layer);
      expect(host.querySelector('.kit-gamezone-board-slot .kit-grid')).not.toBeNull();
      expect(host.querySelector('.stage-kit-canvas')).toBeNull();
      const view = host.querySelector('.stage-kit');
      if (flat) expect(view).toBeNull();
      else {
        expect(view?.getAttribute('data-stage')).toBe('off');
        expect(view?.getAttribute('data-stage-mode')).toBe(lite ? 'still' : 'full');
        expect(view?.getAttribute('data-theme-id')).toBe(id);
      }
    }
  } finally {
    await act(async () => root.unmount());
    host.remove();
    setDevicePref('lite', false);
    vi.unstubAllGlobals();
  }
});
