// P4·C (Relief 15:31, Impeccable hook on the gate build): the class hint box had a 6 px side-tab accent stripe
// (border-inline-start). The hint keeps its soft background and rounded box with a 1 px full border; no rule in the class
// page draws a thick one-side stripe.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('./class-page.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

describe('P4·C: the class hint box has no side stripe', () => {
  it('draws no thick one-side border anywhere on the class page', () => {
    expect(css).not.toMatch(/border-(inline|left|right)(-start|-end)?\s*:\s*([3-9]|\d{2,})px/);
  });
  it('keeps the hint a soft, rounded box with a 1 px border', () => {
    const at = css.indexOf('.admin-v2 .admin-class-hint {');
    const rule = css.slice(at, css.indexOf('}', at));
    expect(rule).toMatch(/border:\s*1px solid var\(--color-border\)/);
    expect(rule).toMatch(/border-radius:\s*var\(--radius-control/);
    expect(rule).toMatch(/background:\s*var\(--color-primary-soft\)/);
  });
});
