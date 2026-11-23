import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GameZone } from './gameZone';

describe('GameZone action effects', () => {
  it('does not render a scene-centered action effect; effects belong to GridBoard tiles', () => {
    const html = renderToStaticMarkup(createElement(GameZone, { label: 'test zone', dock: 'dock', children: 'board' }));
    expect(html).not.toContain('kit-gamezone-effect');
  });
  it('renders the selected course world and localized obstacle separately', () => {
    const html = renderToStaticMarkup(createElement(GameZone, { label: 'Mountain pass', dock: 'dock', theme: 'desert', obstacle: 'cave', children: 'board' }));
    expect(html).toContain('data-world="desert" data-obstacle="cave"');
  });
  it('marks the living oasis finale when every bed and the well are complete', () => {
    const html = renderToStaticMarkup(createElement(GameZone, {
      label: 'Oasis', dock: 'dock', bloom: true, children: 'board',
    }));
    expect(html).toContain('data-bloom=""');
  });
  it('styles the cave obstacle as a warm desert variant rather than a night-world', () => {
    const css = readFileSync(new URL('./gameZone.css', import.meta.url), 'utf8');
    expect(css).toContain('.kit-gamezone[data-obstacle=cave] { --gz-mid:var(--map-stone-dark);');
    expect(css).toContain('.kit-gamezone[data-obstacle=cave] .gz-sun { fill:var(--map-lamp); opacity:.72; }');
    expect(css).not.toContain('.kit-gamezone[data-world=cave] { --gz-sky:var(--color-ink)');
  });
  it('keeps cave-obstacle styling tokenized and stills the living world for calm and reduced motion', () => {
    const css = readFileSync(new URL('./gameZone.css', import.meta.url), 'utf8');
    expect(css).toContain('--gz-mid:var(--map-stone-dark)');
    expect(css).toContain('var(--island-desert-soft)');
    const obstacle = css.split(/\r?\n/).filter((line) => line.includes('[data-obstacle=cave]')).join('\n');
    expect(obstacle).not.toMatch(/#(?:[0-9a-fA-F]{3}){1,2}\b/);
    expect(css).toContain(':root[data-motion=calm] .kit-gamezone .gz-cloud');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
  });
});
