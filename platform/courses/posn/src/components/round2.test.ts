import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { pyCopy } from '../pysteps/copy.ts';
import { ChoiceCard } from './ChoiceCard.tsx';
import { LessonMap } from './LessonMap.tsx';

// HKICO round 2 (concept A): the lesson map and the mark on a judged card. Synthetic options only.
const t = pyCopy.en;
const items = [
  { name: 'Guess', count: 1, done: true, reach: true, star: false },
  { name: 'Learn', count: 2, done: false, reach: true, star: false },
  { name: 'Practise', count: 2, done: false, reach: false, star: false },
  { name: 'Challenge', count: 1, done: false, reach: false, star: true },
];

describe('the lesson map', () => {
  const html = renderToStaticMarkup(createElement(LessonMap, { items, current: 1, viewed: 1, q: 1, label: t.mapLabel, hardest: t.hardest, questions: n => `${n} questions`, line: 'Step 2/4 · Learn · question 1 of 2', onPick: () => {} }));
  it('every step with its question count; the one on screen outlined with q/n; the hardest starred with its word', () => {
    expect(html.match(/class="py-map-name"/g)).toHaveLength(4);
    expect(html).toContain('<li data-now="true">');
    expect(html).toContain('>1/2</span>');
    expect(html).toContain(`class="py-map-star">${t.hardest}</span>`);
    expect(html).toContain(' · 2 questions');
    expect(html).toContain('Step 2/4 · Learn · question 1 of 2');
  });
  it('only the steps done, the current one and those reached are buttons; aria-current on the one on screen', () => {
    expect(html.match(/<button/g)).toHaveLength(2);
    expect(html.match(/aria-current="step"/g)).toHaveLength(1);
  });
});

describe('the mark on a judged card', () => {
  const ask = { kind: 'choice' as const, mode: 'output' as const, options: ['a', 'b'].map(id => ({ id, text: { en: id, th: id }, note: { en: `note ${id}`, th: `note ${id}` } })) };
  const card = (judged?: Map<string, 'right' | 'wrong'>) => renderToStaticMarkup(createElement(ChoiceCard, { id: 'x', ask, picked: new Set(['b']), onPick: () => {}, notes: new Set(['b']), locale: 'en', t, disabled: false, judged }));
  it('a wrong pick is marked on the card with an icon and words, the other card not', () => {
    const html = card(new Map([['b', 'wrong']]));
    expect(html.match(/data-judged=/g)).toHaveLength(1);
    expect(html).toContain('data-judged="wrong"');
    expect(html).toContain(t.judgedWrong);
  });
  it('a right pick says so; no verdict, no mark', () => {
    expect(card(new Map([['b', 'right']]))).toContain(t.judgedRight);
    expect(card()).not.toContain('data-judged');
  });
});
