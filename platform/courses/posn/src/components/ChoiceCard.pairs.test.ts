// G2 item 6 (seen in hkico-py en-1440): five short lettered answers stood three to a row (Relief 20 Nov 02:11), which left
// each value about 58 px, so "3.5 3.5 1" and "3.5 3 0.5" scrolled out of sight inside their cards. The list now carries its
// longest value (--pair-ch) and a card is never narrower than that value needs, so long values stand two to a row.
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { pyCopy } from '../pysteps/copy.ts';
import type { PyAsk } from '../pysteps/types.ts';
import { ChoiceCard, pairCards } from './ChoiceCard.tsx';

type Choice = Parameters<typeof ChoiceCard>[0]['ask'];
const ask = (values: string[]) => ({
  mode: 'output', prompt: { en: 'What does it print?', th: 'พิมพ์อะไร' },
  options: values.map((code, i) => ({ id: 'abcde'[i]!, code, letter: 'ABCDE'[i] })),
}) as unknown as Choice;
const render = (values: string[]) => renderToStaticMarkup(createElement(ChoiceCard, {
  id: 'pairs', ask: ask(values), picked: new Set<string>(), onPick() {}, notes: new Set<string>(), locale: 'en', t: pyCopy.en, disabled: false, test: true,
}));

describe('lettered short answers never hide part of a value', () => {
  it('the list carries its longest value as --pair-ch', () => {
    const values = ['3 3 1', '3.5 3.5 1', '3.5 3 1', '3.5 3 0.5', '3 4 1'];
    if (!pairCards(ask(values), 'en')) return expect.fail('fixture is not a paired lettered card set');
    expect(render(values)).toMatch(/<ul style="--pair-ch:9"/);
  });
  it('the three-to-a-row rule keeps room for that value', () => {
    const css = readFileSync(new URL('../pysteps/lessonFlow.css', import.meta.url), 'utf8');
    expect(css).toContain('.lf-answer-pin .py-choice[data-pairs] ul:has(> li:nth-child(5)) { grid-template-columns: repeat(auto-fill, minmax(min(100%, max(128px, calc(var(--pair-ch, 6) * 10px + 96px), calc((100% - 24px) / 3))), 1fr)); }');
  });
});

export type { PyAsk };
