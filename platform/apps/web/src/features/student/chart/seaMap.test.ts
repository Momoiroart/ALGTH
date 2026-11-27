import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { studentEn } from '../../../i18n/student.en';
import { studentTh } from '../../../i18n/student.th';
import { SeaMapOverlay } from './SeaMapOverlay';
import type { ChartAnchor } from './scene';

const anchors: ChartAnchor[] = [
  { id: 'luau', x: 20, y: 80, detailed: true, cx: 20, cy: 50, w: 18 },
  { id: 'posn', x: 70, y: 80, detailed: true, cx: 70, cy: 40, w: 24 },
];
const render = (marked: string, current?: string) => renderToStaticMarkup(createElement(SeaMapOverlay, {
  anchors, current, marked, title: 'POSN', onSail: () => {}, sail: studentEn.setSail, compass: studentEn.seaMapCompass,
}));

describe('the sea map (the Owner 13 Oct: "a sea map for kids to select where to heading")', () => {
  it('letters the chart grid A-F and 1-4 and draws a compass, with nothing marked yet', () => {
    const html = render('');
    for (const letter of 'ABCDEF') expect(html).toContain(`<span>${letter}</span>`);
    for (const row of [1, 2, 3, 4]) expect(html).toContain(`<span>${row}</span>`);
    expect(html).toContain('aria-label="Compass"');
    expect(html).not.toContain('sea-map-ring'); expect(html).not.toContain('sea-map-sail');
  });

  it('circles the marked island where it is, and offers Open as a real button (IMP-001: no Set sail)', () => {
    const html = render('posn');
    expect(html).toMatch(/class="sea-map-ring"[^>]*style="left:70%;top:40%;width:25\.92/);
    expect(html).toContain('<button type="button" class="sea-map-sail"');
    expect(html).toContain('>Open<'); expect(html).not.toMatch(/Set sail/i); expect(html).toContain('POSN');
  });

  it('keeps Set sail on one line and inside the map, even by the edge (Relief C10b LOW, 390 EN)', async () => {
    expect(render('posn')).toMatch(/class="sea-map-sail" style="--sail-x:70%;top:40%"/);
    const { readFileSync } = await import('node:fs');
    const css = readFileSync(new URL('./sea-map.css', import.meta.url), 'utf8');
    const sail = css.match(/\.sea-map-sail\{[^}]*\}/)?.[0] ?? '';
    expect(sail).toContain('white-space:nowrap'); expect(sail).toContain('width:max-content');
    expect(sail).toContain('left:clamp(var(--sail-half),var(--sail-x,50%),calc(100% - var(--sail-half)))');
    expect(css).toMatch(/@container\(max-width:500px\)\{[^\n]*\.sea-map-sail\{--sail-half:72px\}/);
  });

  it('draws the dashed course only from where the boat is to a different island', () => {
    expect(render('posn', 'luau')).toContain('class="sea-map-course"');
    expect(render('posn', 'posn')).not.toContain('class="sea-map-course"');
    expect(render('posn')).not.toContain('class="sea-map-course"');
  });

  it('speaks Thai without a pronoun', () => {
    expect(studentTh.setSail).toBe('เปิด'); // IMP-001: plain words, not ออกเรือ
    expect(studentTh.seaMapHint).not.toMatch(/คุณ|เธอ|หนู/);
  });
});

describe('one tap sails (Owner 20 Oct e1: too many taps from the sea map to a lesson)', () => {
  // The course chart moved to the kit map in MAP part 2 (Owner 13 Nov GO): a tap circles a course and the Set sail bar
  // sails, like the desert map; each course card's link still opens its modules in one tap (desertSigns.test.ts).
  it('a tap on an island marker sails at once on the module chart; no circle-first step', async () => {
    const { readFileSync } = await import('node:fs');
    for (const file of ['./IslandChart.tsx']) {
      const source = readFileSync(new URL(file, import.meta.url), 'utf8');
      expect(source, file).toContain('const tap = choose;');
      expect(source, file).not.toContain('marked !== id ? setMarked(id)');
    }
  });
});
