// HKICO papers (Engineer2 14:40 #88913, Director 14:40): 900/900 options of the nine sets carry only their own letter as
// text (the choice is in the printed picture), so a lettered card read "A A". A letter-only option shows its letter once,
// and its name is that one letter; options with real text keep letter + text.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { pyCopy } from '../pysteps/copy.ts';
import { ChoiceCard } from './ChoiceCard.tsx';

type Choice = Parameters<typeof ChoiceCard>[0]['ask'];
const ask = (texts: string[]) => ({
  kind: 'choice', mode: 'true', prompt: { en: 'Pick one', th: 'เลือกหนึ่งข้อ' },
  options: texts.map((text, i) => ({ id: 'abcde'[i]!, text: { en: text, th: text }, note: { en: '', th: '' } })),
}) as unknown as Choice;
const render = (texts: string[], locale: 'en' | 'th' = 'en', letterOnce = true, description?: {en: string; th: string}) => renderToStaticMarkup(createElement(ChoiceCard, {
  id: 'letters', ask: { ...ask(texts), options: ask(texts).options.map((o,i) => i === 0 ? { ...o, description } : o) }, picked: new Set<string>(), onPick() {}, notes: new Set<string>(), locale, t: pyCopy[locale], disabled: false, test: true, letterOnce,
}));
const visible = (html: string) => [...html.matchAll(/<label>(.*?)<\/label>/g)].map(m => m[1]!.replace(/<input[^>]*>/, '').replace(/<[^>]+>/g, '').trim());

describe('letter-only options', () => {
  it('show the letter once in EN and TH', () => {
    expect(visible(render(['A', 'B', 'C', 'D', 'E']))).toEqual(['A', 'B', 'C', 'D', 'E']);
    expect(visible(render(['A', 'B', 'C', 'D', 'E'], 'th'))).toEqual(['A', 'B', 'C', 'D', 'E']);
    const html = render(['A', 'B', 'C', 'D', 'E'], 'th', true, { en: 'Example block', th: 'บล็อกตัวอย่าง' });
    expect(html).toContain('class="trace-sr"> บล็อกตัวอย่าง');
    expect(html).not.toContain('Example block');
  });
  it('other lettered tests (SET 6–7, POSN) keep letter + text exactly as before (QA 14:54)', () => {
    expect(visible(render(['A', 'B', 'C', 'D', 'E'], 'en', false))).toEqual(['AA', 'BB', 'CC', 'DD', 'EE']);
  });
  it('keep letter + text when the text says something', () => {
    expect(visible(render(['10', '20', '30', '40', '50']))).toEqual(['A10', 'B20', 'C30', 'D40', 'E50']);
  });
});
