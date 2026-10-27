// Card 6 M2 (the Owner 27 Oct 09:27): the reaction kit's guards, and the size each verdict gets. The fake DOM loads before
// React DOM (scratch-dom.test-helper.ts).
import { document as page, find, reactProps, removeDom, resetDom, settle } from '../scratch-dom.test-helper.ts';
import { readFileSync } from 'node:fs';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, describe, expect, it } from 'vitest';
import { VerdictTray } from './VerdictTray.tsx';

const css = readFileSync(new URL('./reaction.css', import.meta.url), 'utf8');
const GUARD = 'html:not([data-motion=calm]):not([data-lite])';

describe('the reaction kit', () => {
  it('every move is behind reduced motion, calm and Lite, short, and moves only transform', () => {
    const guarded = css.slice(css.indexOf('@media (prefers-reduced-motion:no-preference){'), css.indexOf('@keyframes'));
    for (const line of css.split('\n').filter(each => /animation:|transition:/.test(each) && !/animation:none/.test(each))) {
      expect(guarded, line).toContain(line);
      for (const rule of line.split(/,(?=html)/)) expect(rule.trim().startsWith(GUARD), rule).toBe(true);
    }
    for (const ms of css.match(/--fb-\w+:(\d+)ms/g)!.map(each => Number(each.match(/(\d+)ms/)![1]))) expect(ms).toBeLessThanOrEqual(320);
    for (const frames of css.match(/@keyframes[^{]+\{([^{}]*\{[^}]*\})+\}/g)!) {
      expect(frames.replace(/@keyframes[^{]+\{/, '').match(/[a-z-]+(?=:)/g)!.every(prop => prop === 'transform'), frames).toBe(true);
    }
  });
  it('right reacts by size (medium unless told), not yet is kind, the shown answer and no verdict get none', () => {
    const react = (props: Partial<Parameters<typeof VerdictTray>[0]>) => renderToStaticMarkup(createElement(VerdictTray, { id: 't', verdictKey: 1, hide: 'Hide', show: 'Show', ...props })).match(/class="py-tray"[^>]*?data-react="(\w+)"/)?.[1];
    expect(react({ tone: 'right' })).toBe('medium');
    expect(react({ tone: 'right', react: 'large' })).toBe('large');
    expect(react({ tone: 'right', react: 'small' })).toBe('small');
    expect(react({ tone: 'look', react: 'large' })).toBe('kind');
    expect(react({ tone: 'shown' })).toBeUndefined();
    expect(react({})).toBeUndefined();
  });
  afterAll(() => removeDom());
  it('one reaction per new verdict (Relief 27 Oct 11:41): Hide then Show does not play it again; the next verdict does', async () => {
    const root = createRoot(page.body.appendChild(page.createElement('div')) as unknown as HTMLElement);
    const show = async (verdictKey: number) => act(async () => { root.render(createElement(VerdictTray, { id: 't', tone: 'right', verdictKey, hide: 'Hide', show: 'Show', friend: 'Wun', label: 'Right!' })); await settle(); });
    const tray = () => find(each => each.getAttribute('class') === 'py-tray')!;
    const toggle = async () => act(async () => { reactProps(find(each => (each.getAttribute('class') ?? '').includes('py-tray-toggle'))).onClick(); await settle(); });
    try {
      await show(1);
      expect(tray().getAttribute('data-react')).toBe('medium');
      await toggle();
      expect(tray().hasAttribute('data-folded')).toBe(true);
      expect(tray().getAttribute('data-react')).toBeNull();
      await toggle();
      // open again, the friend is back, still
      expect(find(each => each.getAttribute('class') === 'py-verdict-friend')).not.toBeNull();
      expect(tray().getAttribute('data-react')).toBeNull();
      await show(2);
      expect(tray().getAttribute('data-react')).toBe('medium');
    } finally {
      await act(async () => root.unmount()); resetDom();
    }
  });
});
