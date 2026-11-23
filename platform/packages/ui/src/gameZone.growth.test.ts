import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { GridBoard } from './grid';
import type { GridCell } from './grid';
import { readFileSync } from 'node:fs';

const cells: GridCell[][] = [[{ kind: 'bed', bedKind: 'palm', planted: true, growth: 'sprout' }]];

describe('GameZone growth payoff visibility', () => {
  it('layers planted growth above the knight when they share a bed tile', () => {
    const html = renderToStaticMarkup(createElement(GridBoard, {
      cells, at: { x: 0, y: 0 }, knight: createElement('span', { 'data-testid': 'knight' }, 'Kit'),
      art: { seed: 'seed.webp', palm: 'palm.webp' }, label: 'Oasis', reading: 'Kit is on the palm bed.',
    }));
    expect(html).toContain('data-growth="sprout"');
    expect(html).toContain('class="kit-grid-knight"');
    expect(html).toContain('class="kit-grid-growth-overlay"');
    const css = readFileSync(new URL('./grid.css', import.meta.url), 'utf8');
    expect(css).toContain('.kit-grid-growth-overlay');
    expect(css).toMatch(/\.kit-grid-growth-overlay\s*\{[^}]*z-index:\s*2/);
    expect(css).toMatch(/\.kit-grid-knight\s*\{[^}]*z-index:\s*1/);
  });
});
