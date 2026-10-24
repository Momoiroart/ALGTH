// "Make it yours" (/learn/me): every card has its own grid area, so none lands on another (Relief 10 Oct 12:21 P2: the
// device card shares .theme-preferences and sat on the colour presets).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('./student.css', import.meta.url), 'utf8');

describe('the Make it yours page layout', () => {
  it('gives the device card its own area after the colours, narrow and wide', () => {
    expect(css).toContain('.me-page .device-preferences{grid-area:device}');
    // Student v2 P0: the "Try the new look" card gets its own row under the heading.
    expect(css).toContain('grid-template-areas:"head" "look" "hero" "choices" "colors" "device"');
    expect(css).toContain('grid-template-areas:"head head" "look look" "hero choices" "hero colors" "hero device"');
    expect(css).toContain('.me-page .new-look-card{grid-area:look}');
    // The device rule comes after the shared .theme-preferences one, so it wins at equal specificity.
    expect(css.indexOf('.me-page .device-preferences{grid-area:device}')).toBeGreaterThan(css.indexOf('.me-page .theme-preferences{grid-area:colors'));
  });
});
