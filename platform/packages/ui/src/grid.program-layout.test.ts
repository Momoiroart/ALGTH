import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('ProgramStrip width on wide lesson columns', () => {
  it('does not stretch to fill a wide desktop game column for a short queued path', () => {
    const source = readFileSync(new URL('./grid.css', import.meta.url), 'utf8');
    expect(source).toContain('.kit-program { display:inline-grid; width:max-content; max-width:100%;');
    expect(source).toContain('max-width:100%; margin:0; padding:0 0 6px; overflow-x:auto;');
    expect(source).toContain('gap:8px; width:max-content; max-width:100%; }');
  });
});
