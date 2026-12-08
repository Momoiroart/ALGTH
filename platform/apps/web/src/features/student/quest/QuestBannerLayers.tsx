// Quest banner layers (Art banner-v2 contract): four RGBA layers per module (bg/mid/char/fg) rendered at 1800x700
// with a 1600x600 safe area, plus a same-camera Lite still. Pointer/scroll parallax moves each layer by its own
// factor (4/8/12/18 px) from a unit offset clamped to +/-1, so no layer can ever travel past 18 px; a 22 px overscan
// bleeds past the banner and its overflow crops it, so no edge appears. Lite (calm) and prefers-reduced-motion show
// only the still. Not mounted anywhere yet: Quest Picker wiring awaits the Director accepting Art's banners.
import { useEffect, useRef } from 'react';
import './quest-banner-layers.css';

export const BANNER_LAYER_ORDER = ['bg', 'mid', 'char', 'fg'] as const;
export type BannerLayerKey = (typeof BANNER_LAYER_ORDER)[number];
export type BannerLayersArt = Record<BannerLayerKey, string> & { still: string };

const clamp = (value: number) => Math.max(-1, Math.min(1, value));

export function QuestBannerLayers({ art, alt, locale, calm = false }: {
  art: BannerLayersArt;
  /** TH/EN description of the scene for the character layer and the still (other layers are decorative). */
  alt: { th: string; en: string };
  locale: string;
  /** Lite: no layers, no motion - only the same-camera still. */
  calm?: boolean;
}) {
  const lang = locale === 'th' ? 'th' : 'en';
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || calm) return;
    const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;
    const set = (px: number, py: number) => {
      el.style.setProperty('--px', String(px));
      el.style.setProperty('--py', String(py));
    };
    const pointer = (event: PointerEvent) => {
      const box = el.getBoundingClientRect();
      if (!box.width || !box.height) return;
      set(clamp((event.clientX - box.left) / box.width * 2 - 1), clamp((event.clientY - box.top) / box.height * 2 - 1));
    };
    const scroll = () => {
      const box = el.getBoundingClientRect();
      const centre = box.top + box.height / 2;
      // A small drift as the banner crosses the viewport; capped with the pointer offset by the same clamp.
      set(clamp(Number(el.style.getPropertyValue('--px')) || 0), clamp((window.innerHeight / 2 - centre) / Math.max(box.height, 1)));
    };
    const reset = () => set(0, 0);
    el.addEventListener('pointermove', pointer);
    el.addEventListener('pointerleave', reset);
    window.addEventListener('scroll', scroll, { passive: true });
    return () => {
      el.removeEventListener('pointermove', pointer);
      el.removeEventListener('pointerleave', reset);
      window.removeEventListener('scroll', scroll);
    };
  }, [calm]);

  if (calm) return <div className="quest-banner-layers" data-calm="">
    <img className="quest-banner-layers-still" src={art.still} alt={alt[lang]} width={1600} height={600} draggable={false}/>
  </div>;

  return <div className="quest-banner-layers" data-layers="" ref={root}>
    {BANNER_LAYER_ORDER.map(name => <img key={name} className="quest-banner-layer" data-layer={name} src={art[name]}
      alt={name === 'char' ? alt[lang] : ''} aria-hidden={name === 'char' ? undefined : 'true'}
      width={1800} height={700} draggable={false}/>) }
    {/* The still stays in the DOM so the reduced-motion CSS can swap to it without a layout shift. */}
    <img className="quest-banner-layers-still" src={art.still} alt={alt[lang]} width={1600} height={600} draggable={false}/>
  </div>;
}
