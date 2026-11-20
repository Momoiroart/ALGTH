import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ClassSetupBand } from './ClassSetupBand';
import { classSetup } from './classSetupModel';

const open = classSetup({ algonova: false, lessons: 4, lessonsOpen: 0, pupils: 2, pupilsWithParent: 1, teacher: true, meetings: 4 });
const ready = classSetup({ algonova: false, lessons: 4, lessonsOpen: 4, pupils: 2, pupilsWithParent: 2, teacher: true, meetings: 4 });
const render = (setup = open, locale: 'en' | 'th' = 'en', quiet = false) => renderToStaticMarkup(createElement(ClassSetupBand, { setup, locale, quiet }));

describe('ClassSetupBand (T1 P4·C class page)', () => {
  it('shows the four steps and ONE Next button named after the first open step', () => {
    const html = render();
    for (const name of ['Lessons', 'Pupils', 'Parents', 'Class details']) expect(html).toContain(name);
    expect(html).toContain('Next: give lessons');
    expect(html.split('Next: ').length - 1).toBe(1);
    expect(html).toContain('2 things left');
    // The kit StepRail owns the count (its aria-hidden rail count + the current step's); the band adds no third copy.
    expect(html.split('2 things left').length - 1).toBe(2);
    expect(html).not.toContain('admin-class-setup-count');
  });

  it('wraps the kit pieces in .kit-staff so they read the pine staff tokens', () => {
    expect(render()).toMatch(/class="admin-class-setup-band kit-staff"/);
  });

  it('quiet: a more urgent head button exists, so the band keeps its rail but no Next', () => {
    const html = render(open, 'en', true);
    expect(html).toContain('Lessons');
    expect(html).not.toContain('Next: give lessons');
  });

  it('says the class is ready when nothing is left, in Thai too', () => {
    expect(render(ready)).toContain('Class is ready');
    expect(render(ready, 'th')).toContain('ชั้นเรียนพร้อมแล้ว');
    expect(render(ready)).not.toContain('Next: ');
  });

  it('Thai Next reads as Thai', () => {
    expect(render(open, 'th')).toContain('ถัดไป: ให้บทเรียน');
  });
});
