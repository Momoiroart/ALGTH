import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GameZone } from './gameZone';

describe('GameZone living painted worlds (Owner finding 5)', () => {
  const css = readFileSync(new URL('./gameZone.css', import.meta.url), 'utf8');
  it.each(['desert', 'frost', 'star'] as const)('wraps the %s plates so CSS drift and move parallax use separate layers', world => {
    const html = renderToStaticMarkup(createElement(GameZone, { label: world, dock: 'dock', theme: world, children: 'board' }));
    expect(html.match(/<g data-depth="10"><g class="gz-plate gz-plate-far"><image /g)).toHaveLength(1);
    expect(html.match(/<g data-depth="28"><g class="gz-plate gz-plate-mid"><image /g)).toHaveLength(1);
    expect(html).not.toMatch(/<image[^>]*data-depth/);
  });
  it('animates the plates and twinkles the stars', () => {
    expect(css).toMatch(/\.gz-plate-far\s*\{[^}]*animation:\s*gz-plate-drift/);
    expect(css).toMatch(/\.gz-plate-mid\s*\{[^}]*animation:\s*gz-plate-sway/);
    expect(css).toMatch(/\.gz-star\s*\{[^}]*animation:\s*gz-twinkle/);
    for (const name of ['gz-plate-drift', 'gz-plate-sway', 'gz-twinkle']) expect(css).toContain(`@keyframes ${name}`);
  });
  it('stills plate and star motion for calm, Lite, reduced motion and pause', () => {
    expect(css).toMatch(/:root\[data-motion=calm\] \.kit-gamezone \.gz-plate/);
    expect(css).toMatch(/html\[data-lite\] \.kit-gamezone \.gz-plate/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: ?reduce\) \{[^}]*\.gz-plate/);
    expect(css).toMatch(/\.kit-gamezone\[data-paused\] \.gz-plate/);
  });
});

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
