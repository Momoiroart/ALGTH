import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ClassSetupBand } from './ClassSetupBand';
import { classSetup } from './classSetupModel';

const base = { algonova: false, lessons: 4, teacher: true, meetings: 4, pupils: 2, pupilsWithLogin: 2 };
const open = classSetup({ ...base, lessonsOpen: 0, pupilsWithParent: 1 });
const ready = classSetup({ ...base, lessonsOpen: 4, pupilsWithParent: 2 });
const render = (setup = open, locale: 'en' | 'th' = 'en', quiet = false, hasRoom = true, hasWeekly = true) =>
  renderToStaticMarkup(createElement(ClassSetupBand, { setup, locale, quiet, hasRoom, hasWeekly }));

describe('ClassSetupBand on the kit StatusBand (T1 P4·C class page)', () => {
  it('shows the four parts and ONE Next button named after the first open part', () => {
    const html = render();
    for (const name of ['Lessons', 'Pupils', 'Parents', 'Class details']) expect(html).toContain(name);
    expect(html.match(/<button/g)).toHaveLength(1);
    expect(html).toContain('Next: give lessons');
    expect(html.split('2 things left').length - 1).toBe(1);
  });

  it('marks the part Next leads to as "now", the other open ones as to do, done ones as done', () => {
    const html = render();
    expect(html.match(/data-state="now"/g)).toHaveLength(1);
    expect(html).toMatch(/data-state="now"[^>]*>[\s\S]*?Lessons/);
    expect(html.match(/data-state="todo"/g)).toHaveLength(1); // parents 1 of 2
    expect(html.match(/data-state="done"/g)).toHaveLength(2); // pupils, details
    expect(html).toContain('1 of 2 linked');
  });

  it('wraps the kit in .kit-staff so the pieces read the pine staff tokens', () => {
    expect(render()).toMatch(/class="admin-class-setup kit-staff"/);
  });

  it('quiet: a more urgent head button exists, so the band keeps its parts but no Next', () => {
    const html = render(open, 'en', true);
    expect(html).toContain('Lessons');
    expect(html).not.toContain('<button');
  });

  it('says the class is ready when nothing is left (status line, never in the to-do amber), in Thai too', () => {
    expect(render(ready)).not.toContain('kit-cp-band-left');
    expect(render(ready)).toMatch(/role="status"[^>]*>Class is ready/);
    expect(render(ready)).toContain('Class is ready');
    expect(render(ready, 'th')).toContain('ชั้นเรียนพร้อมแล้ว');
    expect(render(ready)).not.toContain('<button');
  });

  it('pupils with no login: the Parents part says why there is nothing to link', () => {
    const html = render(classSetup({ ...base, pupilsWithLogin: 0, lessonsOpen: 4, pupilsWithParent: 0 }));
    expect(html).toContain('No pupil signs in here');
    expect(html).toContain('Class is ready');
  });

  it('Thai Next reads as Thai', () => {
    expect(render(open, 'th')).toContain('ถัดไป: ให้บทเรียน');
  });

  it('Class details sub-line never claims room or times when missing', () => {
    const partial = render(open, 'en', false, false, false);
    expect(partial).toContain('Teacher · 4 meetings');
    expect(partial).not.toContain('Teacher, room, times');
    expect(render(open, 'th', false, false, false)).toContain('ครู · 4 คาบ');
  });
});
