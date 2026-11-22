import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GameZone } from './gameZone';

describe('GameZone action effects', () => {
  it('does not render a scene-centered action effect; effects belong to GridBoard tiles', () => {
    const html = renderToStaticMarkup(createElement(GameZone, { label: 'test zone', dock: 'dock', children: 'board' }));
    expect(html).not.toContain('kit-gamezone-effect');
  });
  it('marks the living oasis finale when every bed and the well are complete', () => {
    const html = renderToStaticMarkup(createElement(GameZone, {
      label: 'Oasis', dock: 'dock', bloom: true, children: 'board',
    }));
    expect(html).toContain('data-bloom=""');
  });
  it('uses theme tokens for cave lighting and stills it for calm and reduced motion', () => {
    const css = readFileSync(new URL('./gameZone.css', import.meta.url), 'utf8');
    expect(css).toContain('--gz-sky:var(--color-ink)');
    expect(css).toContain('--gz-crystal:var(--map-sea)');
    const cave = css.split(/\r?\n/).filter((line) => line.includes('[data-world=cave]')).join('\n');
    expect(cave).not.toMatch(/#(?:[0-9a-fA-F]{3}){1,2}\b/);
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
  });
});
