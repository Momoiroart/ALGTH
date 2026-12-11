// Quest banner layers (Art banner-v2 contract): four RGBA layers per module (bg/mid/char/fg) rendered at 1800x700
// with a 1600x600 safe area, plus a same-camera Lite still. Pointer/scroll parallax moves each layer by its own
// factor (4/8/12/18 px) from a unit offset clamped to +/-1, so no layer can ever travel past 18 px; a 22 px overscan
// bleeds past the banner and its overflow crops it, so no edge appears. Lite (calm) and prefers-reduced-motion show
// only the still. Not mounted anywhere yet: Quest Picker wiring awaits the Director accepting Art's banners.
import { useEffect, useRef, type ReactNode } from 'react';
import './quest-banner-layers.css';

export const BANNER_LAYER_ORDER = ['bg', 'mid', 'char', 'fg'] as const;
export type BannerLayerKey = (typeof BANNER_LAYER_ORDER)[number];
/** Talk beats (place / problem / result). Director d4bccf61 + Art 2589881a: each beat may add full-frame RGBA overlays
 *  (same 1800x700 canvas and camera as the layers, so no x/y) drawn between `char` and `fg`, and, for Lite / reduced
 *  motion, a still of that beat. A beat without art keeps the previous beat's picture. */
/** `under` (Director 2c2e4698, opt-in): world light tied to the ground (trail glow, cave mouth) drawn above `mid` and BELOW
 *  the cast, so it can never wash over Kit or the guest; `overlays` stay above the cast for intentional front accents. */
export type BannerBeatArt = { overlays?: readonly string[]; under?: readonly string[]; still?: string };
export type BannerLayersArt = Record<BannerLayerKey, string> & { still: string; beats?: readonly BannerBeatArt[] };

/** The overlays on screen at `beat`: every overlay of beats 1..beat (beat 0 is the base scene), so the scene builds up. */
export function beatOverlays(art: BannerLayersArt, beat: number, place: 'overlays' | 'under' = 'overlays'): string[] {
  return (art.beats ?? []).slice(1, beat + 1).flatMap(step => step[place] ?? []);
}
/** The still for `beat`: that beat's own still, else the nearest earlier one, else the base still (beat 0). */
export function beatStill(art: BannerLayersArt, beat: number): string {
  for (let i = Math.min(beat, (art.beats?.length ?? 1) - 1); i >= 0; i--) { const still = art.beats?.[i]?.still; if (still) return still; }
  return art.still;
}

const clamp = (value: number) => Math.max(-1, Math.min(1, value));

export function QuestBannerLayers({ art, alt, locale, calm = false, beat = 0, live }: {
  art: BannerLayersArt;
  /** TH/EN description of the scene for the character layer and the still (other layers are decorative). */
  alt: { th: string; en: string };
  locale: string;
  /** Lite: no layers, no motion - only the same-camera still. */
  calm?: boolean;
  /** Talk beat 0/1/2: adds that beat's overlays (layers) or shows its still (Lite / reduced motion). */
  beat?: number;
  /** Optional live 3D layer (the module scene host) drawn between `mid` and `fg`, in place of the painted `char`. At most
   *  one canvas: the caller passes it only in Full with WebGL; the painted char returns when it is absent. */
  live?: ReactNode;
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

  const still = beatStill(art, beat);
  if (calm) return <div className="quest-banner-layers" data-calm="" data-beat={beat}>
    <img className="quest-banner-layers-still" src={still} alt={alt[lang]} width={1600} height={600} draggable={false}/>
  </div>;

  const overlays = beatOverlays(art, beat), under = beatOverlays(art, beat, 'under');
  const layer = (name: BannerLayerKey) => <img key={name} className="quest-banner-layer" data-layer={name} src={art[name]}
    alt={name === 'char' ? alt[lang] : ''} aria-hidden={name === 'char' ? undefined : 'true'} width={1800} height={700} draggable={false}/>;
  return <div className="quest-banner-layers" data-layers="" data-beat={beat} data-live={live ? '' : undefined} ref={root}>
    {layer('bg')}
    {layer('mid')}
    {under.map((src, i) => <img key={`under-${i}-${src}`} className="quest-banner-layer quest-banner-beat" data-layer="beat-under"
      src={src} alt="" aria-hidden="true" width={1800} height={700} draggable={false}/>)}
    {/* The live scene (Kit + guest in 3D) takes the char slot; without it the painted char layer shows. */}
    {live ? <div className="quest-banner-layer quest-banner-live" data-layer="char">{live}</div> : layer('char')}
    {overlays.map((src, i) => <img key={`beat-${i}-${src}`} className="quest-banner-layer quest-banner-beat" data-layer="beat"
      src={src} alt="" aria-hidden="true" width={1800} height={700} draggable={false}/>)}
    {layer('fg')}
    {/* The still stays in the DOM so the reduced-motion CSS can swap to it without a layout shift. */}
    <img className="quest-banner-layers-still" src={still} alt={alt[lang]} width={1600} height={600} draggable={false}/>
  </div>;
}
