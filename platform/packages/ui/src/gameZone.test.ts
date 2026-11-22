import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GameZone } from './gameZone';

describe('GameZone action effects', () => {
  it.each(['seed', 'water', 'torch', 'pit'] as const)('renders a %s effect cue', (kind) => {
    const html = renderToStaticMarkup(createElement(GameZone, {
      label: 'test zone', dock: 'dock', effect: { kind, beat: 1 }, children: 'board',
    }));
    expect(html).toContain(`class="kit-gamezone-effect" data-effect="${kind}"`);
    expect(html).toContain('aria-hidden="true"');
  });
  it('marks the living oasis finale when every bed and the well are complete', () => {
    const html = renderToStaticMarkup(createElement(GameZone, {
      label: 'Oasis', dock: 'dock', bloom: true, children: 'board',
    }));
    expect(html).toContain('data-bloom=""');
  });
  it('defines the four effect animations and reduces them for calm/reduced motion', () => {
    const css = readFileSync(new URL('./gameZone.css', import.meta.url), 'utf8');
    expect(css).toContain('gz-seed-pop');
    expect(css).toContain('gz-water-splash');
    expect(css).toContain('gz-torch-flash');
    expect(css).toContain('gz-pit-puff');
    expect(css).toContain(':root[data-motion=calm] .kit-gamezone-effect');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
  });
});
