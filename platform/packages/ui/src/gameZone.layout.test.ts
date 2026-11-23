import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { GameZone } from './gameZone';
import { readFileSync } from 'node:fs';

describe('GameZone with a plan strip', () => {
  it('marks plan scenes so CSS can reserve viewport space for the program card and dock', () => {
    const html = renderToStaticMarkup(createElement(GameZone, {
      label: 'Plan stage', dock: 'actions', sceneSize: 'program', children: 'board',
    }));
    expect(html).toContain('data-scene-size="program"');
    const css = readFileSync(new URL('./gameZone.css', import.meta.url), 'utf8');
    expect(css).toContain('.kit-gamezone[data-scene-size=program] .kit-gamezone-scene');
    expect(css).toMatch(/calc\(100svh - 550px\)/);
  });
});
