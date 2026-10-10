import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('the small Day timetable on phones (the Owner, 9 Oct 19:14 decision 6)', () => {
  it('sits in its own wrapper, hidden below 768 px where Same time replaces it', () => {
    const source = readFileSync(new URL('./DenseDayAgenda.tsx', import.meta.url), 'utf8');
    expect(source).toContain('<div className="dense-day-timeline">{props.timeline}</div>');
    const css = readFileSync(new URL('./denseDay.css', import.meta.url), 'utf8');
    expect(css).toMatch(/@media \(max-width: 767px\) \{ \.dense-day-timeline \{ display: none; \} \}/);
  });
});
