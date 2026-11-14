import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BadgeTile, ProgressRoute } from './progress';

const css = readFileSync(new URL('./progress.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const source = readFileSync(new URL('./progress.tsx', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const pic = (name: string) => createElement('svg', { 'data-pic': name });

describe('ProgressRoute', () => {
  const html = renderToStaticMarkup(createElement(ProgressRoute, { label: 'Your expedition', stops: [
    { key: 'a', name: 'Camp', state: 'done', stateLabel: 'Done', icon: pic('tick') },
    { key: 'b', name: 'Supply tent', state: 'now', stateLabel: 'You are here', icon: pic('pin') },
    { key: 'c', name: 'Oasis', state: 'ahead', stateLabel: 'Ahead', icon: pic('circle') },
  ] }));
  it('is an ordered list named for a screen reader, one item per stop, in order', () => {
    expect(html).toMatch(/^<ol class="pg-route" aria-label="Your expedition">/);
    expect(html.indexOf('Camp')).toBeLessThan(html.indexOf('Supply tent')); expect(html.indexOf('Supply tent')).toBeLessThan(html.indexOf('Oasis'));
  });
  it('says each state in words as well as by its picture and fill', () => {
    for (const word of ['Done', 'You are here', 'Ahead']) expect(html).toContain(`<span class="pg-sr">${word}</span>`);
    for (const shape of ['tick', 'pin', 'circle']) expect(html).toContain(`data-pic="${shape}"`);
  });
  it('marks only the current stop as the current step', () => {
    expect(html.match(/aria-current="step"/g)).toHaveLength(1);
    expect(html).toContain('data-state="now" aria-current="step"');
  });
  it('shows the word of a stop passed but not finished, so it never reads as a stop ahead (Relief 05:23 review 4)', () => {
    const behind = renderToStaticMarkup(createElement(ProgressRoute, { label: 'Route', stops: [
      { key: 'a', name: 'Camp', state: 'behind', stateLabel: 'Not finished', icon: pic('dots') },
      { key: 'b', name: 'Tent', state: 'ahead', stateLabel: 'Ahead', icon: pic('circle') },
    ] }));
    expect(behind).toContain('data-state="behind"'); expect(behind).toContain('<span class="pg-stop-word">Not finished</span>');
    expect(behind).toContain('<span class="pg-sr">Ahead</span>');
    expect(css).toContain('.pg-stop-word { flex-basis: 100%;');
  });
  it('hides the bars and pictures from a screen reader', () => {
    expect(html.match(/class="pg-stop-bar" aria-hidden="true"/g)).toHaveLength(3);
    expect(html.match(/class="pg-stop-icon" aria-hidden="true"/g)).toHaveLength(3);
  });
});

describe('BadgeTile', () => {
  const tile = (earned: boolean) => renderToStaticMarkup(createElement(BadgeTile, { icon: pic('flag'), name: 'Camp badge', earned,
    stateLabel: earned ? 'Earned' : 'Not yet', stateIcon: pic(earned ? 'tick' : 'lock'), how: 'Finish every lesson at camp' }));
  it('shows the name, the state in words with its picture, and how to earn it', () => {
    const html = tile(false);
    for (const text of ['Camp badge', 'Not yet', 'Finish every lesson at camp', 'data-pic="lock"']) expect(html).toContain(text);
    expect(html).not.toContain('data-earned');
  });
  it('marks an earned badge and keeps what it was for', () => {
    const html = tile(true);
    expect(html).toContain('data-earned="true"'); expect(html).toContain('Earned'); expect(html).toContain('Finish every lesson at camp');
  });
});

describe('the progress sheet', () => {
  const rule = (selector: string) => { const at = css.indexOf(`\n${selector} {`); if (at < 0) throw new Error(`no rule ${selector}`); return css.slice(at, css.indexOf('}', at)); };
  it('uses tokens only: no raw colour and no gradient', () => {
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i); expect(css).not.toMatch(/rgba?\(|hsla?\(|gradient\(/);
  });
  it('sets no text under 16 px and no line height under 1.5', () => {
    for (const [, size] of css.matchAll(/font-size:\s*(\d+)px/g)) expect(Number(size)).toBeGreaterThanOrEqual(16);
    for (const [, size] of css.matchAll(/font-size:\s*var\((--[\w-]+)\)/g)) expect(size).toBe('--type-body');
    for (const [, height] of css.matchAll(/line-height:\s*([\d.]+)\s*;/g)) expect(Number(height)).toBeGreaterThanOrEqual(1.5);
  });
  it('tells the states apart by shape too: a dashed edge ahead, a thick ring now, a thick edge on an earned badge', () => {
    expect(rule('.pg-stop[data-state=ahead] .pg-stop-bar')).toContain('border-style: dashed');
    expect(rule('.pg-stop[data-state=now] .pg-stop-bar')).toContain('border-width: 4px');
    expect(rule('.pg-badge')).toContain('border: 1px solid'); expect(rule('.pg-badge[data-earned]')).toContain('border: 3px solid');
  });
  it('has a calm branch for the filling bar, by device and by app setting', () => {
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\.pg-stop-bar \{ transition: none; \}/);
    expect(css).toContain(':root[data-motion=calm] .pg-stop-bar { transition: none; }');
  });
  it('holds no copy of its own: every word is a prop', () => {
    expect(source.replace(/\/\/.*|\/\*\*[\s\S]*?\*\//g, '')).not.toMatch(/>[^<>{}\n]*[A-Za-z฀-๿]{3,}[^<>{}\n]*</);
  });
});
