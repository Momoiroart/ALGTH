// Quest banner mobile crop fixture - SYNTHETIC ONLY. Geometry reference: Art SHOT-NOTES.md (canvas 1800x700, safe
// frame x 100-1700 / y 50-650, horizon y=196, revised bases: M1 lamp x1220 y600, Kit x880 y640; M2 tower x1220 y560,
// Kit x880 y640, dragon x1150 y330). No v3 art file is copied or wired; the plate here is a generated data-URI with
// labels, and the product layer map stays empty.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BANNER_ANCHOR, BANNER_ANCHOR_PHONE } from './bannerCrop';

const SOURCE = { w: 1800, h: 700 };
const SAFE = { x: 100, y: 50, w: 1600, h: 600 };
const HORIZON_Y = 196;
/** Object-position the banner uses for every layer and the still on phones (bannerCrop / quest-banner-layers.css). */
const OBJECT_POSITION = BANNER_ANCHOR_PHONE;
/** Banner art box on phones: .quest-banner-backdrop { height: 180px } under @media (max-width: 720px). */
const MOBILE_ART_BOX = { h: 180, widths: [320, 390] };
/** Fastest layer / parallax cap and the layer overscan from quest-banner-layers.css. */
const PARALLAX = 18;
const OVERSCAN = 22;

type Base = { name: string; x: number; y: number };

/** Visible source rectangle of a cover-fitted layer inside a WxH box, with the banner's object-position. */
function coverWindow(boxW: number, boxH: number) {
  const scale = Math.max(boxW / SOURCE.w, boxH / SOURCE.h);
  const visW = Math.min(SOURCE.w, boxW / scale);
  const visH = Math.min(SOURCE.h, boxH / scale);
  return { scale, x: OBJECT_POSITION.x * (SOURCE.w - visW), y: OBJECT_POSITION.y * (SOURCE.h - visH), w: visW, h: visH };
}

const M1: Base[] = [{ name: 'lamp', x: 1220, y: 600 }, { name: 'kit', x: 880, y: 640 }];
const M2: Base[] = [{ name: 'tower', x: 1220, y: 560 }, { name: 'kit', x: 880, y: 640 }, { name: 'dragon', x: 1150, y: 330 }];

/** A labelled synthetic plate: horizon, safe frame, hero bases. Never Art's file - a data URI generated here. */
export const SYNTHETIC_PLATE = 'data:image/svg+xml,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${SOURCE.w}" height="${SOURCE.h}"><rect width="${SOURCE.w}" height="${SOURCE.h}" fill="#cfc4ac"/>` +
  `<rect x="${SAFE.x}" y="${SAFE.y}" width="${SAFE.w}" height="${SAFE.h}" fill="none" stroke="#6341b0" stroke-width="4"/>` +
  `<line x1="0" y1="${HORIZON_Y}" x2="${SOURCE.w}" y2="${HORIZON_Y}" stroke="#1a2b27" stroke-width="3"/>` +
  [...M1, ...M2].map(base => `<circle cx="${base.x}" cy="${base.y}" r="14" fill="#d2402a"/><text x="${base.x + 18}" y="${base.y + 6}" font-size="28" fill="#1a2b27">${base.name}</text>`).join('') +
  '</svg>');
const ALT = { th: 'คิตยืนอยู่หน้าโคมไฟที่ยังไม่จุด บนเกาะโคมไฟ', en: 'Kit stands before the unlit lanterns on the Lantern Isles' };

describe('Quest banner mobile crop fixture (synthetic; geometry from SHOT-NOTES)', () => {
  it('ships synthetic test-only art with TH/EN alt, never a v3 file', () => {
    expect(SYNTHETIC_PLATE.startsWith('data:image/svg+xml,')).toBe(true);
    expect(SYNTHETIC_PLATE).not.toContain('m1v3');
    expect(SYNTHETIC_PLATE).not.toContain('m2v2');
    expect(ALT.th.length).toBeGreaterThan(10);
    expect(ALT.en.length).toBeGreaterThan(10);
  });

  it.each(MOBILE_ART_BOX.widths)('at %i px the 22 px bleed still covers the box after a full 18 px parallax move', width => {
    const win = coverWindow(width, MOBILE_ART_BOX.h);
    // The layer element is the box plus 22 px on every side; a +/-18 px transform leaves >= 4 px of cover.
    expect(-OVERSCAN + PARALLAX).toBeLessThanOrEqual(0);
    expect(MOBILE_ART_BOX.h + OVERSCAN - PARALLAX).toBeGreaterThanOrEqual(MOBILE_ART_BOX.h);
    // The source window exists and is inside the plate (a horizontal-only crop on phones).
    expect(win.x).toBeGreaterThanOrEqual(0);
    expect(win.x + win.w).toBeLessThanOrEqual(SOURCE.w);
    expect(win.y).toBeGreaterThanOrEqual(0);
    expect(win.y + win.h).toBeLessThanOrEqual(SOURCE.h);
    expect(PARALLAX).toBeLessThanOrEqual(OVERSCAN);
  });

  it.each(MOBILE_ART_BOX.widths)('at %i px every M1/M2 hero base stays visible and 18 px clear of the crop edges', width => {
    const win = coverWindow(width, MOBILE_ART_BOX.h);
    for (const base of [...M1, ...M2]) {
      expect(base.x, `${base.name} x`).toBeGreaterThanOrEqual(win.x + PARALLAX);
      expect(base.x, `${base.name} x`).toBeLessThanOrEqual(win.x + win.w - PARALLAX);
      expect(base.y, `${base.name} y`).toBeGreaterThanOrEqual(win.y + PARALLAX);
      expect(base.y, `${base.name} y`).toBeLessThanOrEqual(win.y + win.h - PARALLAX);
    }
    // The phone art box shows the full plate height (horizontal-only crop), so the copy panel sits below the art:
    // no title/Explore/character-card overlay can cover the hero bases inside this box.
    expect(win.h).toBe(SOURCE.h);
  });

  it('keeps the horizon and the safe frame inside the mobile window', () => {
    for (const width of MOBILE_ART_BOX.widths) {
      const win = coverWindow(width, MOBILE_ART_BOX.h);
      expect(HORIZON_Y).toBeGreaterThanOrEqual(win.y);
      expect(HORIZON_Y).toBeLessThanOrEqual(win.y + win.h);
      // The phone window crops the safe frame horizontally; it must still overlap it and keep its centre band.
      expect(win.x).toBeLessThan(SAFE.x + SAFE.w);
      expect(win.x + win.w).toBeGreaterThan(SAFE.x);
      expect(win.x).toBeLessThan(SAFE.x + SAFE.w / 2);
      expect(win.x + win.w).toBeGreaterThan(SAFE.x + SAFE.w / 2);
    }
  });

  it('short desktops: Explore beside the title (one row less) only for the layered banner, Explore stays a 48 px control (Director 0d42f8cb)', () => {
    const css = readFileSync(new URL('./quest-banner-layers.css', import.meta.url), 'utf8');
    const block = /@media \(min-width: 1011px\) and \(max-height: 800px\) \{([\s\S]*?)\n\}/.exec(css)?.[1] ?? '';
    expect(block).toMatch(/\.quest-stage > \.quest-banner\[data-wallpaper\]\[data-layers\] \.quest-explore \{ grid-column: 2; grid-row: 1;/);
    expect(block).toMatch(/\.quest-banner-copy > \.quest-banner-line \{ grid-column: 1 \/ -1; grid-row: 2; \}/);
    // Every rule in the block is scoped to the layered banner and never shrinks a control.
    for (const rule of block.split('}').map(part => part.trim()).filter(Boolean)) expect(rule).toMatch(/^\.quest-stage > \.quest-banner\[data-wallpaper\]\[data-layers\]/);
    // Only min-height: 0 (drops the 132 px floor); no fixed heights, no font changes.
    expect(block.replace(/min-height: 0;/g, '')).not.toMatch(/height:|font-size/);
  });

  it('aligns the Lite/reduced still with the layered crop (same object-position and box)', () => {
    // Next to this test, whatever the run's working directory (Lead 647a4fa4: from platform/ the old relative path missed).
    const css = readFileSync(new URL('./quest-banner-layers.css', import.meta.url), 'utf8');
    const layer = css.match(/\.quest-banner-layer \{[^}]*object-position: ([^;]+);/);
    const still = css.match(/\.quest-banner-layers\[data-calm\] \.quest-banner-layers-still \{[^}]*object-position: ([^;]+);/);
    const reduced = css.match(/prefers-reduced-motion[^@]*\.quest-banner-layers \.quest-banner-layers-still \{[^}]*object-position: ([^;]+);/);
    expect(layer?.[1]?.trim()).toBe('var(--layer-x) var(--layer-y)');
    expect(still?.[1]?.trim()).toBe(layer?.[1]?.trim());
    expect(reduced?.[1]?.trim()).toBe(layer?.[1]?.trim());
    // The anchor the CSS sets is the one the live cast camera falls back to (bannerCrop), desktop and phone.
    const pct = (n: number) => `${Math.round(n * 100)}%`;
    expect(css).toMatch(new RegExp(`\\.quest-banner-layers \\{[^}]*--layer-x: ${pct(BANNER_ANCHOR.x)}; --layer-y: ${pct(BANNER_ANCHOR.y)};`));
    expect(css).toMatch(new RegExp(`@media \\(max-width: 720px\\) \\{ \\.quest-banner-layers \\{ --layer-x: ${pct(BANNER_ANCHOR_PHONE.x)};`));
    expect(BANNER_ANCHOR_PHONE.y).toBe(BANNER_ANCHOR.y);
    // Same absolute box for every layer and the still; only transforms move.
    expect(css).toMatch(/\.quest-banner-layers \{[^}]*position: absolute; inset: 0/);
    expect(css).toMatch(/\.quest-banner-layer \{[^}]*inset: -22px/);
  });
});
