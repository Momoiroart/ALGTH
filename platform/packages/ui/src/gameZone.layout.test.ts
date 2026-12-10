import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { GameZone } from './gameZone';
import { readFileSync } from 'node:fs';

describe('GameZone with a plan strip', () => {
  it('places the program surface inside the fixed scene, before the board, so the outer game area never changes size', () => {
    const html = renderToStaticMarkup(createElement(GameZone, {
      label: 'Plan stage', dock: 'actions', header: 'program', children: 'board',
    }));
    expect(html).toMatch(/<div class="kit-gamezone-scene" data-header="">.*<div class="kit-gamezone-header">program<\/div><div class="kit-gamezone-board-slot">board<\/div>/s);
    expect(html).not.toContain('data-scene-size');
  });
  it('keeps one scene height rule for every lesson and gives the board the rest of the scene below the header', () => {
    const css = readFileSync(new URL('./gameZone.css', import.meta.url), 'utf8');
    expect(css).not.toContain('data-scene-size');
    expect(css).not.toMatch(/calc\(100svh - 550px\)/);
    expect(css).toContain('.kit-gamezone-scene[data-header] { display:flex; flex-direction:column; align-items:stretch; }');
    expect(css).toContain('.kit-gamezone-scene[data-header] > .kit-gamezone-board-slot { position:relative; inset:auto; flex:1 1 0; margin:12px 24px 24px; }');
  });
  it('keeps a phone repeat block on one row so the program bar never doubles over the board (QA 10 Dec, Dragon 390x844)', () => {
    const css = readFileSync(new URL('./gameZone.css', import.meta.url), 'utf8');
    expect(css).toContain('.kit-gamezone-header .kit-program-strip li[data-editable] > .ck-repeat-block { grid-row:1; grid-column:auto; }');
    expect(css).toContain('.kit-gamezone-header .kit-program[data-controls=dock] { grid-template-columns:minmax(0, 1fr);');
  });
});
