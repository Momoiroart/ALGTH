// One crop rule for the layered Quest banner (Art 7fb43d83). The painted layers are `object-fit: cover` images with an
// `object-position` anchor (quest-banner-layers.css --layer-x / --layer-y); the live cast canvas (moduleWallpaper
// castOnly) shows the same window of the same 1800x700 frame through camera.setViewOffset, so painted feet, shadows and
// the 3D cast stay registered at every banner size.

export const BANNER_CANVAS = { w: 1800, h: 700 } as const;
/** Default anchor (desktop and tablet). Phones (<=720 px) use BANNER_ANCHOR_PHONE. Both must match the CSS. */
export const BANNER_ANCHOR = { x: .5, y: .65 } as const;
export const BANNER_ANCHOR_PHONE = { x: .85, y: .65 } as const;
/** Layer box sizes the cast must fit (box px, before the 22 px overscan), from quest-banner-layers.css: desktop/tablet
 *  at most 16:5 against the banner's right edge, phones the 180 px top strip. */
export const BANNER_BOXES: readonly { name: string; w: number; h: number; phone: boolean }[] = [
  { name: 'desktop 132 (1011-1366 x <=800)', w: 422, h: 132, phone: false },
  { name: 'desktop 1011 short (56% cap)', w: 408, h: 132, phone: false },
  { name: 'desktop 160', w: 512, h: 160, phone: false },
  { name: 'tablet 721', w: 681, h: 240, phone: false },
  { name: 'tablet 860', w: 820, h: 260, phone: false },
  { name: 'tablet 1010', w: 970, h: 300, phone: false },
  { name: 'phone 320', w: 300, h: 180, phone: true },
  { name: 'phone 390', w: 370, h: 180, phone: true },
  { name: 'phone 600', w: 580, h: 180, phone: true },
  { name: 'phone 720', w: 700, h: 180, phone: true },
];
/** Phone story strip (quest-peek, 140 px tall, <=720 px wide): the 1600x600 still is the 1800x700 frame's centred safe
 *  area (offset 100, 50), cover-fitted at 50% 85%. Up to 480 px wide the strip is full width; wider, the art keeps a
 *  448x140 (16:5) box (quest-picker.css). */
export const PEEK = { still: { w: 1600, h: 600 }, offset: { x: 100, y: 50 }, anchor: { x: .5, y: .85 }, h: 140, artMaxW: 448,
  widths: [320, 390, 430, 480, 600, 720] } as const;
/** The strip's art box at a viewport width (page padding 16 px each side). */
export const peekBox = (viewport: number) => ({ w: Math.min(viewport - 32, PEEK.artMaxW), h: PEEK.h });
/** Overscan on every side of the layer box (quest-banner-layers.css inset: -22px). */
export const BANNER_OVERSCAN = 22;

export type CropWindow = { x: number; y: number; w: number; h: number; scale: number };

/** The source rectangle a cover-fitted `src` shows inside a boxW x boxH element at `anchor` (0..1 each axis). */
export function coverWindow(boxW: number, boxH: number, anchor: { x: number; y: number } = BANNER_ANCHOR,
  src: { w: number; h: number } = BANNER_CANVAS): CropWindow {
  const scale = Math.max(boxW / src.w, boxH / src.h);
  const w = Math.min(src.w, boxW / scale), h = Math.min(src.h, boxH / scale);
  return { x: anchor.x * (src.w - w), y: anchor.y * (src.h - h), w, h, scale };
}

/** Reads a CSS percentage ('85%') as 0..1, else the fallback. */
export function anchorPart(value: string | null | undefined, fallback: number): number {
  const match = /^\s*(-?\d+(?:\.\d+)?)%\s*$/.exec(value ?? '');
  return match ? Number(match[1]) / 100 : fallback;
}
