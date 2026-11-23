import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('Coding Knight PlanPlayer scene sizing', () => {
  it('reserves enough viewport height for the program strip while keeping the dock inside the game area', () => {
    const css = readFileSync(new URL('../../../../../../../packages/ui/src/gameZone.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.kit-gamezone\[data-scene-size=program\] \.kit-gamezone-scene\s*\{[^}]*height:\s*clamp\(210px,\s*calc\(100svh\s*-\s*550px\),\s*520px\)/s);
    expect(css).toContain('.kit-gamezone-dock { display:flex; justify-content:center; align-items:center; min-height:104px;');
    expect(css).toContain('@media(max-width:640px) { .kit-gamezone-scene { height:300px; }');
  });
});
