import { readdirSync, readFileSync } from 'node:fs';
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

// Every control's focus ring is the theme's primary (app.css, pinned in LoadFailed.test; Relief's 3 Oct 12:11 P3 #4), so
// it keeps 3:1 or more (WCAG 1.4.11) wherever a control sits: the page, the surface (top bar, cards, dialogs) and the soft
// tint above, and the warm ends of the soft-to-surface gradients on the home and family cards. No control sits on a full
// primary fill: those are the controls themselves, whose ring is drawn 4px outside them, or decorations.
describe('the focus ring in the theme’s primary', () => {
  // The gradients' other colours, read from the app's stylesheets. A light rule's colours count in dark mode too, unless
  // a :root[data-theme=dark] rule replaces that rule.
  const src = new URL('../../', import.meta.url); const DARK = ':root[data-theme=dark] ';
  const gradients = readdirSync(src, { recursive: true }).map(file => String(file).replace(/\\/g, '/')).filter(file => file.endsWith('.css'))
    .flatMap(file => [...readFileSync(new URL(file, src), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}@;]+)\{([^{}]*)\}/g)])
    .map(match => ({ selector: match[1].trim(), body: match[2] })).filter(({ body }) => /gradient\([^;]*var\(--color-primary-soft\)/.test(body));
  const replaced = new Set(gradients.filter(({ selector }) => selector.startsWith(DARK)).map(({ selector }) => selector.slice(DARK.length)));
  const ends = { light: new Set<string>(), dark: new Set<string>() };
  for (const { selector, body } of gradients) for (const colour of body.match(/#[0-9a-f]{6}\b/gi) ?? []) {
    if (selector.startsWith(DARK)) ends.dark.add(colour);
    else { ends.light.add(colour); if (!replaced.has(selector)) ends.dark.add(colour); }
  }
  test('the gradients’ warm ends, read from the stylesheets', () => {
    expect([[...ends.light], [...ends.dark]]).toEqual([['#fff4d6'], ['#3a2f14']]);
  });
  for (const dark of [false, true]) {
    test(`${dark ? 'dark' : 'light'} mode: 3:1 or more on those ends, ${picks.length} colours`, () => {
      for (const color of picks) for (const end of ends[dark ? 'dark' : 'light']) expect(contrast(themeColors(color, dark).primary, end), `${color} on ${end}`).toBeGreaterThanOrEqual(3);
    });
  }
  test('the fixed purple it replaces fell below 3:1 in dark: 2.44:1 on the page, 2.09:1 on the top bar', () => {
    expect([contrast('#663bc4', '#151b2b'), contrast('#663bc4', '#20283b')].map(value => Math.round(value * 100) / 100)).toEqual([2.44, 2.09]);
  });
});
