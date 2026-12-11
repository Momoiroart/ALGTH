// QA BUG-001 (61866f41 AppSheet real-app run): in dark theme the story-card "Talk to Kit" chip drew light ink
// (#ECF0FB) on the cream tag (#FFF8E7), 1.08:1. The chip must use the tag's own ink pair in both themes.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const here = dirname(fileURLToPath(import.meta.url));
const storyCss = readFileSync(resolve(here, 'harbor-story.css'), 'utf8');
const tokenCss = readFileSync(resolve(here, '../../../../../../packages/ui/src/tokens.css'), 'utf8');

const value = (css: string, name: string) => new RegExp(`${name}:\\s*(#[0-9a-f]{6})`, 'i').exec(css)?.[1];
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe('Harbor story Talk chip contrast (BUG-001)', () => {
  const chipRule = /\.harbor-talk \{[^}]*\}/.exec(storyCss)?.[0] ?? '';

  it('pairs the tag background with the tag ink, not the theme ink', () => {
    expect(chipRule).toMatch(/background:\s*var\(--color-tag\)/);
    expect(chipRule).toMatch(/color:\s*var\(--color-on-tag\)/);
    expect(chipRule).not.toMatch(/color:\s*var\(--color-ink\)/);
  });

  it('reads at 4.5:1 or more in light and dark (the tag stays cream in both)', () => {
    const darkBlock = /:root\[data-theme=dark\]\s*\{[^}]*\}/.exec(tokenCss)?.[0] ?? '';
    const tagLight = value(tokenCss, '--color-tag')!;
    const tagDark = value(darkBlock, '--color-tag') ?? tagLight;
    expect(tokenCss).toMatch(/--color-on-tag:\s*var\(--ink\)/);
    expect(darkBlock).not.toMatch(/--color-on-tag:/);
    expect(darkBlock).not.toMatch(/(^|[\s;{])--ink:/);
    const ink = value(tokenCss, '--ink')!;
    expect(ratio(ink, tagLight)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(ink, tagDark)).toBeGreaterThanOrEqual(4.5);
  });
});
