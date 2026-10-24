import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { posnModules } from '../../modules.ts';
import { sceneFor } from './index.ts';
import { SlimeScene } from './SlimeScene.tsx';

describe('the game slot (the Owner, 9 Oct 21:50: a game per module)', () => {
  it('fills the loops module with the slimes, and any module without its own game yet with the same scene', () => {
    expect(sceneFor('posn-loops').Scene).toBe(SlimeScene);
    for (const module of posnModules) expect(sceneFor(module.slug).Scene, module.slug).toBeTypeOf('function');
    expect(sceneFor(undefined).Scene).toBe(SlimeScene);
  });
});

describe('the loop gate stays readable while it is dimmed (axe color-contrast, Relief 11:02 master failures)', () => {
  it('keeps WCAG AA (4.5:1) for its code over every scene ground and gate state at the dimming opacity', () => {
    const css = readFileSync(new URL('../../trace.css', import.meta.url), 'utf8');
    const opacity = Number(css.match(/\.scene-goal:not\(\[data-state=reached\]\)>:not\(b\)\{opacity:([\d.]+)\}/)?.[1]);
    expect(opacity).toBeGreaterThan(0);
    const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
    const mix = (top: number[], under: number[]) => top.map((c, i) => opacity * c + (1 - opacity) * under[i]!);
    const lum = (c: number[]) => { const [r, g, b] = c.map(v => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!; };
    const ratio = (a: number[], b: number[]) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi! + 0.05) / (lo! + 0.05); };
    // The gate's text (#1b2440) on each of its backgrounds (true, false, ended), over the sky and the two grounds.
    for (const under of ['#d9ecff', '#c4e8c8', '#a9d9ae']) for (const back of ['#f3fbf4', '#fff4e5', '#fff6cc'])
      expect(ratio(mix(rgb('#1b2440'), rgb(under)), mix(rgb(back), rgb(under))), `${back} over ${under}`).toBeGreaterThanOrEqual(4.5);
  });
});
