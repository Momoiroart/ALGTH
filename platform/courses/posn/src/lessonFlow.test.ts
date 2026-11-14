import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PyStepsPlayer } from './PyStepsPlayer.tsx';
import { hkicoPy1L1 } from './pysteps/hkico-py1-l1.ts';

// P1 (T1 lesson flow): an HKICO step in the kit's three zones, under the default REWORK layout (no layout mock here).
describe('P1 lesson flow', () => {
  it('renders the kit stepper in the step heading', () => {
    const page = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: hkicoPy1L1, locale: 'en' }));
    expect(page).toContain('data-flow="true"');
    expect(page.match(/class="kit-stepper"/g)).toHaveLength(1);
  });
  it('the stepper count names the step as its dot does, with no question count (a phone read "question 1 of 1" beside "Question 6 of 8")', () => {
    for (const locale of ['en', 'th'] as const) {
      const page = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: hkicoPy1L1, locale }));
      const counter = page.match(/<p class="kit-stepper-count">([^<]*)<\/p>/)?.[1];
      expect(counter, locale).toBe(locale === 'en' ? 'Step 1 of 6 · Guess' : 'ขั้นที่ 1 จาก 6 · ทาย');
      expect(page, locale).toContain(`<span class="kit-step-label">${locale === 'en' ? 'Guess' : 'ทาย'}</span>`);
    }
  });
  it('the step heading uses the dot\'s name, and a guess says "no points" on its count line, not a loose line', () => {
    for (const locale of ['en', 'th'] as const) {
      const page = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: hkicoPy1L1, locale }));
      const heading = page.match(/<h2 class="lf-step"[^>]*>(.*?)<\/h2>/)?.[1] ?? '';
      expect(heading, locale).toContain(`<span class="lf-step-name">${locale === 'en' ? 'Guess' : 'ทาย'}</span>`);
      expect(heading, locale).toContain(locale === 'en' ? ' · no points, just a guess</span>' : ' · ไม่คิดคะแนน ทายเล่น ๆ</span>');
      expect(page, locale).not.toContain('class="lf-note"');
    }
  });
  it('once See it run is offered, the trace zone says what will show there before the first run, naming the button', () => {
    // The guess answered right and opened again: See it run shows, and nothing has run yet.
    const initialCode = JSON.stringify({ v: 2, at: 'predict', answers: { predict: { answer: 'a', correct: true, awarded: 0 } }, seen: [], code: {}, wrong: {}, last: {} });
    expect(renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: hkicoPy1L1, locale: 'en' }))).not.toContain('lf-trace-wait');
    for (const locale of ['en', 'th'] as const) {
      const page = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: hkicoPy1L1, locale, initialCode }));
      const wait = page.match(/<p class="lf-trace-wait-say">(.*?)<\/p>/)?.[1] ?? '';
      expect(wait, locale).toContain(locale === 'en' ? 'Press &quot;See it run&quot;' : 'กด &quot;ดูโปรแกรมทำงาน&quot;');
      expect(wait, locale).toContain('aria-hidden="true"');
      // ...and shows the empty boxes and output the run will fill, so the zone is not half empty (Relief 14 Nov P1 #10).
      const preview = page.slice(page.indexOf('<div class="lf-trace-preview">'));
      expect(preview, locale).toMatch(/^<div class="lf-trace-preview"><section class="kit-watch"[^>]*><p class="kit-watch-title">[^<]+<\/p><p class="kit-watch-empty">/);
      expect(preview, locale).toContain('<div class="py-output"><h3>');
    }
  });
});
