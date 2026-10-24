// Hint readability (the Owner, 9 Oct: "make the word on hint more readable both th and eng"): one sentence per line,
// equations and code chips kept whole, Thai sized for its marks.
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { hintSentences } from './components/HelpPanel.tsx';
import { Prose, ProseContext } from './components/Prose.tsx';
import { traceLessons } from './lessons.ts';
import { TracePlayground } from './TracePlayground.tsx';

const prose = (text: string, locale: 'en' | 'th', whole = true) =>
  renderToStaticMarkup(createElement(ProseContext.Provider, { value: { locale, words: null, learner: '' } }, createElement(Prose, { text, whole })));

describe('one sentence per line', () => {
  it('English splits after . ? or ! before a space, never inside a quoted string', () => {
    expect(hintSentences('Take them one at a time. x%3 == 0: which x divide by 3? Check x = 0 too!', 'en'))
      .toEqual(['Take them one at a time.', 'x%3 == 0: which x divide by 3?', 'Check x = 0 too!']);
    expect(hintSentences('It prints printf("%d. ", x) each round. Then stop.', 'en')).toEqual(['It prints printf("%d. ", x) each round.', 'Then stop.']);
    // A decimal or a period with no space after it is not an end.
    expect(hintSentences('x is 2.5 here.', 'en')).toEqual(['x is 2.5 here.']);
  });
  it('Thai splits at the line breaks the lessons write, and after ? or !, never at a period', () => {
    expect(hintSentences('บรรทัด 7 ทำงานเมื่อบรรทัด 6 เป็นจริง\n{learner}ลองดูทีละฝั่ง: ค่าไหนหารด้วย 3 ลงตัว? อย่าลืมตรวจ x = 0 ด้วย', 'th'))
      .toEqual(['บรรทัด 7 ทำงานเมื่อบรรทัด 6 เป็นจริง', '{learner}ลองดูทีละฝั่ง: ค่าไหนหารด้วย 3 ลงตัว?', 'อย่าลืมตรวจ x = 0 ด้วย']);
    expect(hintSentences('ตอน 10:30 น. ลูปจบ', 'th')).toEqual(['ตอน 10:30 น. ลูปจบ']);
  });
  it('every lesson’s hints keep all their words: the lines put back together are the hint', () => {
    for (const lesson of traceLessons) for (const hint of lesson.hints) for (const locale of ['en', 'th'] as const) {
      const flat = (text: string) => text.replace(/\s+/g, ' ').trim();
      expect(flat(hintSentences(hint[locale], locale).join(' ')), `${lesson.id} ${locale}`).toBe(flat(hint[locale]));
    }
  });
  it('a long hint is several short lines in both languages', () => {
    for (const lesson of traceLessons) for (const [i, hint] of lesson.hints.entries()) for (const locale of ['en', 'th'] as const) {
      const lines = hintSentences(hint[locale], locale);
      // About 180 characters is four or five lines on a phone: longer than that, a hint is cut into sentences.
      if (hint[locale].length > 180) expect(lines.length, `${lesson.id} hint ${i + 1} ${locale}`).toBeGreaterThan(1);
    }
  });
});

describe('equations and code stay whole', () => {
  it('an equation breaks only before "=", in both languages', () => {
    const en = prose('The x parts: 3 × (0 + 3 + 6 + 9 + 12 + 15 + 18) = 3 × 63 = 189.', 'en');
    expect(en).toContain('<span class="trace-eq">3 × (0 + 3 + 6 + 9 + 12 + 15 + 18)</span> <span class="trace-eq">= 3 × 63</span> <span class="trace-eq">= 189</span>');
    const th = prose('ส่วนของ y ต่อ x หนึ่งค่า: 82 + 41 + 0 = 123', 'th');
    expect(th).toContain('<span class="trace-eq">82 + 41 + 0</span> <span class="trace-eq">= 123</span>');
    // A list of numbers is not an equation; nor is a number alone.
    expect(prose('x passes for 0, 3, 6, …, 18: 7 values.', 'en')).not.toContain('trace-eq');
  });
  it('English keeps a chip, its operator and the next chip or number together', () => {
    const words = /(?<![A-Za-z0-9_])(?:x|y|sum)(?![A-Za-z0-9_])/g;
    const en = (text: string) => renderToStaticMarkup(createElement(ProseContext.Provider, { value: { locale: 'en', words, learner: '' } }, createElement(Prose, { text, whole: true })));
    expect(en('line 7 adds x + y to sum.')).toContain('<span class="trace-eq"><code translate="no" lang="en" dir="ltr">x</code> + <code translate="no" lang="en" dir="ltr">y</code></span> to');
    expect(en('so y = 0 counts.')).toContain('<span class="trace-eq"><code translate="no" lang="en" dir="ltr">y</code> = 0</span> counts.');
    // A chip and a word after it are not joined.
    expect(en('y counts down')).toBe('<code translate="no" lang="en" dir="ltr">y</code> counts down');
  });
  it('only where asked: other prose is unchanged', () => {
    expect(prose('7 × 9 = 63', 'en', false)).toBe('7 × 9 = 63');
  });
  it('the stylesheet keeps chips and equation sides whole and gives Thai room', () => {
    const css = readFileSync(new URL('./trace.css', import.meta.url), 'utf8');
    expect(css).toContain('.trace-hints code{display:inline-block;max-width:100%;overflow-wrap:anywhere;vertical-align:baseline}');
    expect(css).toContain('.trace-eq{display:inline-block;max-width:100%;white-space:pre-wrap;font-variant-numeric:tabular-nums}');
    expect(css).toContain('.trace-hint-text:lang(th)>p,.trace-math:lang(th)>li{font-size:17px;line-height:1.85}');
  });
});

describe('on the lesson page', () => {
  it('each hint shows as one paragraph per sentence, with the name in Thai', async () => {
    const lesson = traceLessons.find(each => each.id === 'posn-2565-q9')!;
    const trace = await lesson.trace();
    for (const locale of ['en', 'th'] as const) {
      const html = renderToStaticMarkup(createElement(TracePlayground, { lesson, locale, trace, initialHints: 2, learnerName: locale === 'th' ? 'น้องมิว' : 'Mew' }));
      const blocks = html.match(/<div class="trace-hint-text">(.*?)<\/div>/g) ?? [];
      expect(blocks, locale).toHaveLength(2);
      for (const [i, block] of blocks.entries()) expect(block.match(/<p>/g)?.length, `${locale} hint ${i + 1}`).toBe(hintSentences(lesson.hints[i][locale], locale).length);
      if (locale === 'th') expect(html).toContain('<span class="trace-name" translate="no">น้องมิว</span>');
    }
  });
});
