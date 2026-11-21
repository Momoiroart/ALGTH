// G2 item 6 (seen in posn-trace 1440): JetBrains Mono draws "<=" as one "≤" sign, so the code read "for(x=0;x≤10;x++)"
// while the program (and the record box under it) say "x<=10". A child copies what they see, so code in the lesson players
// shows the characters as typed: no ligatures in code.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('./trace.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

describe('code in the lesson players shows each character as typed', () => {
  it('turns ligatures off for code in both players (the code lists, code chips and the editor)', () => {
    expect(css).toContain(':is(.trace-player,.py-player) :is(code,pre,kbd,samp,.trace-code-lines,.kit-code-line,.cm-content){font-variant-ligatures:none;font-feature-settings:"liga" 0,"calt" 0}');
  });
});
