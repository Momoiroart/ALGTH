import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrast, themeColors } from '../../../apps/web/src/features/shell/themeColors';

const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const root = css.slice(css.indexOf(':root {'), css.indexOf('\n}'));
const values = Object.fromEntries([...root.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()]));
function token(name: string): string {
  const value = values[name];
  if (!value) throw new Error(`Unknown token ${name}`);
  const alias = /^var\((--[\w-]+)\)$/.exec(value);
  return alias ? token(alias[1]) : value;
}
describe('Lantern Isles contrast on the colours actually shipped', () => {
  const textPairs = [
    ['--color-ink', '--color-background'], ['--color-ink', '--color-surface'],
    ['--color-muted', '--color-background'], ['--color-muted', '--color-surface'],
    ['--color-on-primary', '--color-primary'], ['--color-primary', '--color-primary-soft'],
    ['--island-meadow-ink', '--paper'], ['--island-garden-ink', '--paper'], ['--island-train-ink', '--paper'],
    ['--color-fits', '--color-fits-bg'], ['--color-look', '--color-look-bg'], ['--color-saved', '--color-saved-bg'],
    ['--ink', '--color-tag'],
    ['--island-desert-ink', '--paper'], ['--island-desert-ink', '--island-desert-soft'], ['--color-danger', '--color-surface'], ['--color-danger', '--paper'],
  ];
  for (const [ink, fill] of textPairs) it(`${ink} on ${fill} reaches AA`, () => {
    expect(contrast(token(ink), token(fill))).toBeGreaterThanOrEqual(4.5);
  });
  for (const fill of ['--color-surface', '--paper', '--color-primary-soft']) it(`input boundary on ${fill}`, () => {
    expect(contrast(token('--color-input-border'), token(fill))).toBeGreaterThanOrEqual(3);
  });
  it('custom palettes keep AA on the new paper, light and dark', () => {
    for (const dark of [false, true]) for (let r = 0; r <= 255; r += 51) for (let g = 0; g <= 255; g += 51) for (let b = 0; b <= 255; b += 51) {
      const color = `#${[r,g,b].map(v => v.toString(16).padStart(2, '0')).join('')}`;
      const t = themeColors(color, dark);
      const fills = dark ? ['#151b2b', '#20283b'] : [token('--paper'), token('--surface')];
      for (const fill of [...fills, t.onPrimary, t.soft]) expect(contrast(t.primary, fill), `${color} on ${fill}`).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('dark controls remain distinguishable from both dark surfaces', () => {
    for (const fill of ['#151b2b', '#20283b']) expect(contrast('#98a5bf', fill)).toBeGreaterThanOrEqual(3);
  });
});
