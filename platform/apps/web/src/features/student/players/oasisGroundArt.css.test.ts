import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// No-WebGL Oasis fallback: the grass picture is absolute, so its cell must be the frame, or it covers the board.
describe('Oasis ground art stays inside its cell', () => {
  const css = readFileSync(new URL('./grid.css', import.meta.url), 'utf8');
  const rule = (selector: string) => {
    const at = css.indexOf(`${selector} {`);
    expect(at, selector).toBeGreaterThanOrEqual(0);
    return css.slice(at, css.indexOf('}', at));
  };

  it('makes each Oasis tile the positioned, clipping frame of its ground picture', () => {
    const tile = rule('.ck [data-terrain=oasis] .kit-grid-tile');
    expect(tile).toMatch(/position:\s*relative/);
    expect(tile).toMatch(/overflow:\s*hidden/);
  });

  it('declares the frame before the absolute ground picture and keeps it scoped to Oasis', () => {
    const frame = css.indexOf('.ck [data-terrain=oasis] .kit-grid-tile {');
    const art = css.indexOf('.ck [data-terrain=oasis] .kit-grid-tile > .kit-ground-art {');
    expect(frame).toBeLessThan(art);
    expect(rule('.ck [data-terrain=oasis] .kit-grid-tile > .kit-ground-art')).toMatch(/position:\s*absolute/);
    // Other worlds keep the shared tile: no unscoped position/overflow change on .kit-grid-tile here.
    expect(css).not.toMatch(/(^|\n)\.ck \.kit-grid-tile \{[^}]*overflow:\s*hidden/);
  });
});
