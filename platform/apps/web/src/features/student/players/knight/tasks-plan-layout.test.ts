import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { player } from '../grid';

describe('Coding Knight PlanPlayer scene sizing', () => {
  it('uses the same game area as L1-L3: Court uses the icon dock and the mountain uses its editable icon dock', () => {
    const css = readFileSync(new URL('../../../../../../../packages/ui/src/gameZone.css', import.meta.url), 'utf8');
    expect(css).toContain('.kit-gamezone-scene { position:relative; isolation:isolate; display:grid; place-items:center; height:clamp(270px, calc(100svh - 390px), 560px); overflow:hidden; }');
    expect(css).toContain('.kit-gamezone-dock { display:flex; justify-content:center; align-items:center; min-height:104px;');
    expect(css).toContain('@media(max-width:640px) { .kit-gamezone-scene { height:300px; }');
    for (const slug of ['ck-l4', 'ck-l5'] as const) {
      const html = renderToStaticMarkup(createElement(player.Player, { slug, locale: 'en', initialCode: '', onProgress: vi.fn() } as never));
      if (slug === 'ck-l4') {
        expect(html).toContain('class="ck-tray"');
        expect(html).toContain('class="ck-track"');
        expect(html).not.toContain('class="kit-program"');
      } else {
        expect(html).toContain('ck-m2-tray');
        expect(html).not.toContain('kit-gamezone-header');
        expect(html).toContain('class="kit-program"');
      }
      expect(html).not.toContain('data-scene-size');
    }
  });
});
