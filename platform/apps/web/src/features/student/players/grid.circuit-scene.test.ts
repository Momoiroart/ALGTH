// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { player } from './grid';

let unmount: (() => void) | undefined;
afterEach(async () => {
  await act(async () => unmount?.());
  unmount = undefined;
  vi.unstubAllGlobals();
});

async function mount(slug: string) {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  unmount = () => { root.unmount(); host.remove(); };
  await act(async () => root.render(createElement(player.Player, {
    slug, locale: 'en', initialCode: '', note: '', onNoteChange: vi.fn(), onProgress: vi.fn(),
    onPredict: vi.fn(), onHint: vi.fn(), onRun: vi.fn(async () => {}),
    onComplete: vi.fn(async () => ({ cleanRetry: false })),
  })));
  return host.querySelector('.kit-gamezone')!;
}

describe('Coding Knight stage scenery', () => {
  const stages = Array.from({ length: 12 }, (_, i) => `ck8-w1-s${String(i + 1).padStart(2, '0')}`);
  it.each(stages)('%s supplies its own scenery instead of the desert landscape', async (slug) => {
    const zone = await mount(slug);
    expect(zone.getAttribute('data-world')).toBe('custom');
    expect(zone.querySelector('.kit-gamezone-scene .ck-circuit-backdrop')).not.toBeNull();
    expect(zone.querySelector('.ck-circuit-marker[data-piece="beacon"]')).not.toBeNull();
    expect(zone.querySelector('.gz-plate-far')).toBeNull();
  });

  it('keeps the original desert landscape in Camp', async () => {
    const zone = await mount('ck-l1');
    expect(zone.getAttribute('data-world')).toBe('desert');
    expect(zone.querySelector('.gz-plate-far image')?.getAttribute('href')).toContain('desert-bg-far');
    expect(zone.querySelector('.ck-stage-environment')).toBeNull();
  });

  it.each([['ck-l5', 'desert', 'ck-guardians'], ['ck-l6', 'frost', 'ck-frost'], ['ck-l8', 'star', 'ck-dragon-tower']])(
    '%s keeps its %s controls with the new environment', async (slug, world, theme) => {
      const zone = await mount(slug);
      expect(zone.getAttribute('data-world')).toBe(world);
      expect(zone.querySelector('.ck-stage-environment')?.getAttribute('data-environment')).toBe(theme);
      expect(zone.querySelector('.gz-plate-far, .ck-circuit-backdrop')).toBeNull();
    },
  );
});
