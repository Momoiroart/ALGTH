import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('./grid.css', import.meta.url), 'utf8');
const rule = (selector: string) => css.slice(css.indexOf(`${selector} {`)).split('}')[0];

describe('BUG-001 readable disabled states and Lite goal marker (CSS source)', () => {
  it('uses an opaque neutral pair and dashed inset edge for disabled Play and Clear', () => {
    const disabled = rule('.kit-program-controls button:disabled');
    expect(disabled).toContain('opacity:1;');
    expect(disabled).toContain('background:var(--color-surface);');
    expect(disabled).toContain('color:var(--color-muted);');
    expect(disabled).toContain('outline:2px dashed var(--color-input-border);');
    expect(disabled).toContain('outline-offset:-2px;');
  });

  it('overrides inherited disabled-button opacity on future trail numbers and strengthens the dashed edge', () => {
    const disabled = rule('.kit-trail-stop:disabled');
    expect(disabled).toContain('opacity: 1;');
    expect(disabled).toContain('color: var(--color-muted);');
    expect(disabled).toContain('border-color: var(--color-input-border);');
    expect(disabled).toContain('border-style: dashed;');
  });

  it('draws the semantic purple goal marker without relying on a Lite-stripped shadow', () => {
    const flag = rule('.kit-grid-tile[data-kind=flag]');
    expect(flag).toContain('outline: 2px solid var(--trail-now-edge);');
    expect(flag).toContain('outline-offset: -2px;');
    expect(flag).not.toContain('inset 0 0 0');
  });
});
