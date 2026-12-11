// @vitest-environment jsdom
// Quest banner layers (Art banner-v2 contract) tested with SYNTHETIC fixture images - Art's 1800x700 layers are still
// being re-rendered and are not accepted, so nothing here points at them.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, createElement as h } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BANNER_LAYER_ORDER, QuestBannerLayers, type BannerLayersArt } from './QuestBannerLayers';

const svg = (seed: string) => `data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="700"><rect width="1800" height="700" fill="%23${seed}"/></svg>`;
const art: BannerLayersArt = { bg: svg('223344'), mid: svg('445566'), char: svg('778899'), fg: svg('aabbcc'), still: svg('ddeeff') };
const ALT = { th: 'คิตยืนอยู่หน้าโคมไฟที่ยังไม่จุด', en: 'Kit stands before the unlit lanterns' };

let host: HTMLDivElement; let root: Root;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
});
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

function show(props: Partial<Parameters<typeof QuestBannerLayers>[0]> = {}) {
  act(() => root.render(h(QuestBannerLayers, { art, alt: ALT, locale: 'th', ...props })));
}
const q = <T extends Element = HTMLElement>(selector: string) => host.querySelector<T>(selector);
const layers = () => [...host.querySelectorAll<HTMLImageElement>('.quest-banner-layer')];

describe('Quest banner layers (synthetic fixtures)', () => {
  it('renders the four layers bottom-to-top plus the still, never Art\'s files', () => {
    show();
    expect(layers().map(img => img.dataset.layer)).toEqual([...BANNER_LAYER_ORDER]);
    expect(layers().map(img => img.getAttribute('src'))).toEqual([art.bg, art.mid, art.char, art.fg]);
    expect(q('.quest-banner-layers-still')?.getAttribute('src')).toBe(art.still);
    expect(host.innerHTML).not.toContain('banner-v2');
  });

  it('gives the character layer and the still TH/EN alt text; the other layers are decorative', () => {
    show({ locale: 'th' });
    expect(layers().find(img => img.dataset.layer === 'char')?.getAttribute('alt')).toBe(ALT.th);
    expect(q('.quest-banner-layers-still')?.getAttribute('alt')).toBe(ALT.th);
    expect(layers().filter(img => img.dataset.layer !== 'char').every(img => img.getAttribute('alt') === '' && img.getAttribute('aria-hidden') === 'true')).toBe(true);
    act(() => root.unmount()); root = createRoot(host);
    show({ locale: 'en' });
    expect(layers().find(img => img.dataset.layer === 'char')?.getAttribute('alt')).toBe(ALT.en);
    expect(q('.quest-banner-layers-still')?.getAttribute('alt')).toBe(ALT.en);
  });

  it('Lite (calm) shows only the same-camera still', () => {
    show({ calm: true });
    expect(layers()).toHaveLength(0);
    expect(q('.quest-banner-layers')?.hasAttribute('data-calm')).toBe(true);
    expect(q('.quest-banner-layers-still')?.getAttribute('alt')).toBe(ALT.th);
  });

  it('caps pointer parallax at a unit offset, which the CSS scales to at most 18 px', () => {
    show({ locale: 'en' });
    const box = q('.quest-banner-layers')!;
    Object.assign(box, { getBoundingClientRect: () => ({ top: 0, left: 0, width: 1000, height: 600, bottom: 600, right: 1000, x: 0, y: 0, toJSON() {} }) as DOMRect });
    act(() => { box.dispatchEvent(new MouseEvent('pointermove', { clientX: 5000, clientY: -4000 })); });
    expect(Number(box.style.getPropertyValue('--px'))).toBe(1);
    expect(Number(box.style.getPropertyValue('--py'))).toBe(-1);
    act(() => { box.dispatchEvent(new MouseEvent('pointermove', { clientX: 250, clientY: 300 })); });
    expect(Number(box.style.getPropertyValue('--px'))).toBe(-0.5);
    expect(Number(box.style.getPropertyValue('--py'))).toBe(0);
    act(() => { box.dispatchEvent(new MouseEvent('pointerleave')); });
    expect(Number(box.style.getPropertyValue('--px'))).toBe(0);
    expect(Number(box.style.getPropertyValue('--py'))).toBe(0);
  });

  it('keeps the layout-stability and reduced-motion contract in CSS', () => {
    // Next to this test, whatever the run's working directory (Lead 647a4fa4: from platform/ the old relative path missed).
    // jsdom gives import.meta.url an http scheme, so use __dirname as QuestPicker.dom.test.ts does.
    const css = readFileSync(join(__dirname, 'quest-banner-layers.css'), 'utf8');
    expect(css).toMatch(/\.quest-banner-layers \{[^}]*position: absolute; inset: 0/);
    expect(css).toMatch(/\.quest-banner-layer \{[^}]*inset: -22px/);
    expect(css).toMatch(/transform: translate3d\(calc\(var\(--px, 0\) \* var\(--parallax, 0px\)\)/);
    for (const [layer, px] of [['bg', 4], ['mid', 8], ['char', 12], ['fg', 18]] as const)
      expect(css).toContain(`.quest-banner-layer[data-layer="${layer}"] { --parallax: ${px}px; }`);
    expect(css).toContain('@media (prefers-reduced-motion: reduce) {');
    expect(css).toMatch(/prefers-reduced-motion[^@]*\.quest-banner-layers \.quest-banner-layer \{ display: none/);
  });
});
