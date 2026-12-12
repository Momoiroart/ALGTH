// QA BUG-001 (61866f41 AppSheet real-app run, dark theme): the Quest module banner drew its words in --color-surface,
// which turns dark (#20283b) in the dark theme while the banner sea stays dark teal: title 1.22:1, story 1.15:1,
// progress and Explore 1.22:1. The "Your quest" label (desert ink) read 1.78:1 on the dark card. Words on the sea now use
// the fixed --quest-on-sea light; the label turns to the light sand in the dark theme. Source-level check, both themes.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('./quest-picker.css', import.meta.url), 'utf8');
const tokens = readFileSync(new URL('../../../../../../packages/ui/src/tokens.css', import.meta.url), 'utf8');
const shell = readFileSync(new URL('../../shell/platform-shell.css', import.meta.url), 'utf8');

const hexOf = (source: string, name: string) => new RegExp(`${name}:\\s*(#[0-9a-f]{6})`, 'i').exec(source)?.[1];
const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
const luminance = (hex: string) => {
  const [r, g, b] = rgb(hex).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const ratio = (a: string, b: string) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi! + 0.05) / (lo! + 0.05); };
/** sRGB mix, close enough to oklab for these near-neutral pairs (checked: within 0.1 of the measured QA ratios). */
const mix = (a: string, b: string, t: number) => '#' + rgb(a).map((v, i) => Math.round((v * t + rgb(b)[i]! * (1 - t)) * 255).toString(16).padStart(2, '0')).join('');

const light = { surface: hexOf(tokens, '--color-surface')! };
const dark = { surface: hexOf(shell, '--color-surface')! };
const sea = hexOf(tokens, '--map-harbor-sea')!, seaDeep = hexOf(tokens, '--map-harbor-sea-deep')!;
const onSea = /--quest-on-sea:\s*(#[0-9a-f]{6})/i.exec(css)?.[1];
const rule = (selector: string) => new RegExp(`${selector.replace(/[.[\]()]/g, m => `\\${m}`)} \\{[^}]*\\}`).exec(css)?.[0] ?? '';

describe('Quest banner words on the sea (BUG-001)', () => {
  it('the dark theme really does turn the surface dark (the bug condition)', () => {
    expect(dark.surface.toLowerCase()).toBe('#20283b');
    expect(ratio(dark.surface, seaDeep)).toBeLessThan(1.5);
  });

  it('banner words, the story line, the map link use the fixed light, never the theme surface', () => {
    expect(onSea).toBeDefined();
    expect(rule('.quest-banner')).toMatch(/color: var\(--quest-on-sea\)/);
    expect(rule('.quest-banner-line')).toMatch(/color: color-mix\(in oklab, var\(--quest-on-sea\) 88%/);
    expect(rule('.quest-map')).toMatch(/color: var\(--quest-on-sea\)/);
    for (const selector of ['.quest-banner', '.quest-banner-line', '.quest-map']) {
      expect(rule(selector), selector).not.toMatch(/(^|[\s;{])color: var\(--color-(surface|ink)\)/);
    }
    // No theme rule may override the banner's words.
    expect(css).not.toMatch(/data-theme=dark\][^{]*\.quest-(banner|map)[^{]*\{[^}]*color:/);
  });

  it('reads 4.5:1 or more on the sea and the deep sea, so light and dark are the same', () => {
    const line = mix(onSea!, sea, 0.88);
    for (const ground of [sea, seaDeep]) {
      expect(ratio(onSea!, ground)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(line, ground)).toBeGreaterThanOrEqual(4.5);
    }
    // The ratios QA measured before the fix, for the record (dark surface on the deep sea).
    expect(ratio(dark.surface, seaDeep)).toBeCloseTo(1.22, 1);
  });
});

describe('"Your quest" label (BUG-001)', () => {
  const lamp = hexOf(tokens, '--map-lamp')!;
  const desertInk = hexOf(tokens, '--island-desert-ink')!, desert = hexOf(tokens, '--island-desert')!;
  it('keeps the desert ink on the light card and turns to the light sand on the dark card, 4.5:1 or more', () => {
    expect(rule('.quest-goal-label')).toMatch(/color: var\(--island-desert-ink\)/);
    expect(css).toMatch(/:root\[data-theme=dark\] \.quest-goal-label \{ color: var\(--island-desert\); \}/);
    const cardLight = mix(lamp, light.surface, 0.14), cardDark = mix(lamp, dark.surface, 0.14);
    expect(ratio(desertInk, cardLight)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(desert, cardDark)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(desertInk, cardDark)).toBeLessThan(2);
  });
});

it('keeps compact module tabs and the lesson map separate from the Talk target', () => {
  expect(css).toContain('max-width: min(482px, 49%)');
  expect(css).toMatch(/\.quest-map \{[^}]*min-height: 48px/);
  expect(css).toMatch(/\.quest-banner-copy \{ pointer-events: none/);
  expect(css).toMatch(/\.quest-map \{\s*pointer-events: auto/);
  expect(css).not.toMatch(/quest-banner-cue|quest-peek|quest-explore/);
  expect(ratio(hexOf(tokens, '--ink')!, onSea!)).toBeGreaterThanOrEqual(4.5);
});
