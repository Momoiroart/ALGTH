import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COURSE_SIGN, MODULE_SIGN, desertSignStep, signWidth, spreadSigns } from './model';

const read = (name: string) => readFileSync(new URL(`./${name}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

describe('course map signs at 16px (Relief 13 Nov: 9.9-13.3px on /learn/courses)', () => {
  it('chart.css sets every line of a course map sign to 1rem, only under .course-chart', () => {
    const css = read('chart.css');
    expect(css).toContain('.course-chart .module-voyage-markers button{max-width:260px;font-size:1rem;line-height:1.3}');
    expect(css).toContain('.course-chart .voyage-sign-number,.course-chart .desert-sign-place,.course-chart .desert-sign-count{font-size:1rem}');
    expect(css).toContain('@container(max-width:500px){.course-chart .module-voyage-markers button{max-width:180px;font-size:1rem;gap:6px;padding:8px 10px}.course-chart .desert-sign-place,.course-chart .desert-sign-count{font-size:1rem}}');
    // The module map's own sign rules are untouched.
    expect(css).toContain('.module-voyage-markers button{width:max-content;max-width:230px;');
    expect(css).toContain('.desert-sign-place{font-size:.68rem;');
  });

  it('the spread follows the wider, taller course signs; the module map keeps its sizes', () => {
    expect(COURSE_SIGN).toEqual({ width: 260, phoneWidth: 180, desertHeight: 96, phoneDesertHeight: 120 });
    expect(MODULE_SIGN).toEqual({ width: 230, phoneWidth: 145, desertHeight: 80, phoneDesertHeight: 100 });
    expect(signWidth(1120, COURSE_SIGN)).toBeCloseTo(260 / 860 * 100, 5);
    expect(signWidth(343, COURSE_SIGN)).toBe(100); // a phone map: every course sign shares a column, so they stack
    expect(signWidth(1120)).toBeCloseTo(230 / 890 * 100, 5);
    expect(desertSignStep(540, 1120, COURSE_SIGN)).toBeCloseTo(96 / 540 * 100 + 1, 5);
    expect(desertSignStep(570, 343, COURSE_SIGN)).toBeCloseTo(120 / 570 * 100 + 1, 5);
    expect(desertSignStep(570, 343)).toBeCloseTo(100 / 570 * 100 + 1, 5);
  });

  it('three desert stops on one island on a PC map land at least a 16px sign apart', () => {
    const step = desertSignStep(540, 1120, COURSE_SIGN);
    const ys = spreadSigns([{ id: 'a', x: 30, y: 40 }, { id: 'b', x: 32, y: 42 }, { id: 'c', x: 28, y: 45 }], signWidth(1120, COURSE_SIGN), step)
      .map(sign => sign.y).sort((a, b) => a - b);
    for (let i = 1; i < ys.length; i++) expect((ys[i]! - ys[i - 1]!) / 100 * 540).toBeGreaterThanOrEqual(88);
  });

  it('CourseChart passes the course sizes and measures the box above the map tools', () => {
    const src = read('CourseChart.tsx');
    expect(src).toContain("const tools = world ? parseFloat(getComputedStyle(world).getPropertyValue('--voyage-tools-height')) || 0 : 0;");
    expect(src).toContain('setSignSpan(signWidth(width, COURSE_SIGN)); setSignStep(desertSignStep(Math.max(0, (host.current?.clientHeight ?? 0) - tools), width, COURSE_SIGN));');
    expect(read('IslandChart.tsx')).toContain('setSignSpan(signWidth(width)); setSignStep(desertSignStep(host.current?.clientHeight ?? 0, width));');
  });
});
