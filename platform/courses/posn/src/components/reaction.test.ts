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
  it('every move is behind reduced motion, calm and Lite, short, and moves only transform and opacity', () => {
    const guarded = css.slice(css.indexOf('@media (prefers-reduced-motion:no-preference){'), css.indexOf('@keyframes'));
    for (const line of css.split('\n').filter(each => /animation:|transition:/.test(each) && !/animation:none/.test(each))) {
      expect(guarded, line).toContain(line);
      for (const rule of line.split(/,(?=html)/)) expect(rule.trim().startsWith(GUARD), rule).toBe(true);
    }
    for (const ms of css.match(/--fb-\w+:(\d+)ms/g)!.map(each => Number(each.match(/(\d+)ms/)![1]))) expect(ms).toBeLessThanOrEqual(320);
    for (const frames of css.match(/@keyframes[^{]+\{([^{}]*\{[^}]*\})+\}/g)!) {
      expect(frames.replace(/@keyframes[^{]+\{/, '').match(/[a-z-]+(?=:)/g)!.every(prop => prop === 'transform' || prop === 'opacity'), frames).toBe(true);
    }
  });
  it('card 6 M3: the round, the landed far round, the found pattern and the unlocked rule move only inside the guard', () => {
    const guarded = css.slice(css.indexOf('@media (prefers-reduced-motion:no-preference){'), css.indexOf('@keyframes'));
    for (const name of ['.trace-focus-round', '.trace-jump-landed', '.trace-crack-found', '.trace-pattern-new', '.trace-pattern svg']) {
      expect(guarded, name).toContain(`${GUARD} ${name}{`);
    }
  });
  it('card 6 M3b: Wun and the slimes act each beat only inside the guard, and every move a twin plays has its keyframes', () => {
    const guarded = css.slice(css.indexOf('@media (prefers-reduced-motion:no-preference){'), css.indexOf('@keyframes'));
    for (const name of ['.flat-cast[data-pose=cheer] .flat-wun img', '.flat-cast[data-pose=watch] .flat-wun img', '.flat-cast[data-pose=speak] .flat-wun img', '.flat-cast[data-pose=puzzled] .flat-wun img', '.flat-slime[data-lifted] img', '.flat-slime[data-grown] img', '.py-box-carry{animation:fb-box-carry']) {
      expect(guarded, name).toContain(`${GUARD} ${name}`);
    }
    for (const move of ['wun-hop', 'wun-nod', 'wun-bob', 'wun-tilt', 'slime-lift']) {
      const frames = (each: string) => css.match(new RegExp(`@keyframes ${each}\\{(.*)\\}`))?.[1];
      expect(frames(`fb-${move}`), move).toBeTruthy();
      expect(frames(`fb-${move}2`), `${move} twin`).toBe(frames(`fb-${move}`));
    }
  });
  it('the Owner 31 Oct 14:30: a new right answer\'s friend cheers inside the guard, and the party paper falls over the drawer and the top bar', () => {
    const guarded = css.slice(css.indexOf('@media (prefers-reduced-motion:no-preference){'), css.indexOf('@keyframes'));
    expect(guarded).toContain(`${GUARD} .py-tray[data-verdict=right]:is([data-react=medium],[data-react=large]) .py-verdict-friend{animation:fb-cheer `);
    expect(css).toMatch(/@keyframes fb-cheer\{[^\n]*translateY\(-28%\)/);
    const paper = readFileSync(new URL('./PartyPaper.css', import.meta.url), 'utf8');
    expect(paper).toContain('.party-paper{position:fixed;inset:0;z-index:60;pointer-events:none;');
    // The drawer slides in from the side it covers; on a Scratch stage the paper waits for Pong to reach the oasis.
    expect(guarded).toContain(`${GUARD} .py-tray[data-drawer]:not([data-folded]){animation:fb-drawer-in `);
    expect(css).toContain('@keyframes fb-drawer-in{from{transform:translateX(100%)}to{transform:none}}');
    const motion = paper.slice(paper.indexOf('@media (prefers-reduced-motion:no-preference){'));
    expect(motion).toContain(`${GUARD} .py-player:has(figure.stage3d[data-acting=walk]) .party-paper i{animation-play-state:paused}`);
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
  it('a plain reason (Stage FIX, Relief 27 Oct 20:31 #8): the one-line word, then the friend beside a bubble; Next waits for the side panel', () => {
    const html = (props: Partial<Parameters<typeof VerdictTray>[0]>) => renderToStaticMarkup(createElement(VerdictTray, { id: 't', tone: 'right', verdictKey: 1, hide: 'Hide', show: 'Show', friend: 'Wun', label: 'Right!', ...props }));
    const plain = html({ reason: 'Your sprite ends just where every test wants.', next: { label: 'Next', onClick: () => {} } });
    expect(plain).toContain('data-plain="true"');
    expect(plain).toMatch(/<p class="py-verdict-line">.*Right!<\/p><div class="py-verdict-say"><span class="py-verdict-friend" aria-hidden="true">Wun<\/span><p class="py-verdict-bubble">Your sprite ends just where every test wants\.<\/p><\/div>/);
    // Not placed yet (no side panel in a static page), so no Next at the foot.
    expect(plain).not.toContain('py-tray-next');
    const old = html({});
    expect(old).not.toContain('data-plain');
    expect(old).not.toContain('py-verdict-say');
    expect(old).toContain('<span class="py-verdict-friend" aria-hidden="true">Wun</span><p class="py-verdict-line">');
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
  it('a phone\'s cramped sheet arrives folded; the child\'s first Show still plays the reaction, a Show after Hide does not (Relief 27 Oct 12:30)', async () => {
    // No layout in the fake DOM: the player answers with a replay 700px down a 800px screen, so 120px of sheet do not fit.
    const proto = Object.getPrototypeOf(page.body) as { closest: () => unknown };
    const closest = proto.closest;
    const rect = { top: 690, bottom: 700, left: 0, right: 10, width: 10, height: 10 };
    // A block lesson's task nav at the top (a Python lesson, with none, opens its sheet from the screen's middle).
    const nav = { top: 0, bottom: 60, left: 0, right: 10, width: 10, height: 60 };
    proto.closest = () => ({ getBoundingClientRect: () => rect, querySelectorAll: (selector: string) => selector === '.pc-replay' ? [{ getBoundingClientRect: () => rect }] : selector === '.py-tasknav' ? [{ getBoundingClientRect: () => nav }] : [] });
    const root = createRoot(page.body.appendChild(page.createElement('div')) as unknown as HTMLElement);
    const tray = () => find(each => each.getAttribute('class') === 'py-tray')!;
    const friend = () => find(each => each.getAttribute('class') === 'py-verdict-friend');
    const toggle = async () => act(async () => { reactProps(find(each => (each.getAttribute('class') ?? '').includes('py-tray-toggle'))).onClick(); await settle(); });
    try {
      await act(async () => { root.render(createElement(VerdictTray, { id: 't', tone: 'right', verdictKey: 1, react: 'large', anchor: '.pc-replay', hide: 'Hide', show: 'Show', friend: 'Wun', label: 'Right!' })); await settle(); });
      expect(tray().hasAttribute('data-folded')).toBe(true);
      expect(friend()).toBeNull();
      await toggle();
      expect(friend()).not.toBeNull();
      expect(tray().getAttribute('data-react')).toBe('large');
      await toggle();
      await toggle();
      expect(friend()).not.toBeNull();
      expect(tray().getAttribute('data-react')).toBeNull();
    } finally {
      proto.closest = closest;
      await act(async () => root.unmount()); resetDom();
    }
  });
});
