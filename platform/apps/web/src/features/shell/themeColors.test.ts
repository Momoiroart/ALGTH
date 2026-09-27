import { describe, expect, test } from 'vitest';
import { contrast, themeColors } from './themeColors';

const picks = ['#663bc4', '#7652c8', '#147d92', '#ca506d', '#397c54', '#d78326', '#f7c948', '#ffd66b', '#f59ac1', '#ffffff', '#000000', '#00ffff', '#8fd0c5'];
// Plus a coarse sweep of the whole colour cube.
for (let r = 0; r <= 255; r += 51) for (let g = 0; g <= 255; g += 51) for (let b = 0; b <= 255; b += 51) picks.push(`#${[r, g, b].map(value => value.toString(16).padStart(2, '0')).join('')}`);

describe('theme primary colour always reaches AA', () => {
  for (const dark of [false, true]) {
    test(`${dark ? 'dark' : 'light'} mode, ${picks.length} colours`, () => {
      for (const color of picks) {
        const { primary, onPrimary, soft } = themeColors(color, dark);
        const surfaces = dark ? ['#20283b', '#151b2b'] : ['#ffffff', '#f7f8fc'];
        for (const partner of [onPrimary, soft, ...surfaces]) expect(contrast(primary, partner), `${color} → ${primary} on ${partner}`).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
  test('the default purple is kept exactly in light mode', () => {
    expect(themeColors('#663bc4', false)).toMatchObject({ primary: '#663bc4', onPrimary: '#ffffff' });
  });
  test('a pale yellow is darkened only as much as needed', () => {
    const { primary } = themeColors('#f7c948', false);
    expect(contrast(primary, '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast(primary, '#ffffff')).toBeLessThan(6);
  });
});
