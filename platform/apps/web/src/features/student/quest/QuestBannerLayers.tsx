// Quest banner layers (Art banner-v2 contract): four RGBA layers per module (bg/mid/char/fg) rendered at 1800x700
// with a 1600x600 safe area, plus a same-camera Lite still. Pointer/scroll parallax moves each layer by its own
// factor (4/8/12/18 px) from a unit offset clamped to +/-1, so no layer can ever travel past 18 px; a 22 px overscan
// bleeds past the banner and its overflow crops it, so no edge appears. Lite (calm) and prefers-reduced-motion show
// only the still. A registered motion set uses the separate 2D camera and never mounts a live 3D host.
import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { usePhone } from '../harbor/usePhone';
import './quest-banner-layers.css';

export const BANNER_LAYER_ORDER = ['bg', 'mid', 'char', 'fg'] as const;
export type BannerLayerKey = (typeof BANNER_LAYER_ORDER)[number];
/** Talk beats (place / problem / result). Director d4bccf61 + Art 2589881a: each beat may add full-frame RGBA overlays
 *  (same 1800x700 canvas and camera as the layers, so no x/y) drawn between `char` and `fg`, and, for Lite / reduced
 *  motion, a still of that beat. A beat without art keeps the previous beat's picture. */
/** `under` (Director 2c2e4698, opt-in): world light tied to the ground (trail glow, cave mouth) drawn above `mid` and BELOW
 *  the cast, so it can never wash over Kit or the guest; `overlays` stay above the cast for intentional front accents. */
export type BannerBeatArt = { overlays?: readonly string[]; under?: readonly string[]; still?: string };
export type BannerLayersArt = Record<BannerLayerKey, string> & {
  still: string;
  peek?: string;
  beats?: readonly BannerBeatArt[];
  motion?: {
    idle: { ambient: string };
    hover: { char: string; fx?: string };
    click: { char: string; fx: string };
  };
};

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

type LayerProps = {
  art: BannerLayersArt;
  alt: { th: string; en: string };
  locale: string;
  calm?: boolean;
  beat?: number;
  live?: ReactNode;
  trigger?: { label: string; onTalk: () => void };
};

export function QuestBannerLayers(props: LayerProps) {
  const { art, locale, alt, calm, trigger } = props;
  if (!art.motion) return <LegacyLayers {...props}/>;
  return <MotionBanner art={art} motion={art.motion} alt={alt[locale === 'th' ? 'th' : 'en']} calm={calm} trigger={trigger}/>;
}

export const STORY_BURST_MS = 1200;
const isLite = () => document.documentElement.hasAttribute('data-lite');
function watchLite(update: () => void) {
  const observer = new MutationObserver(update);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-lite'] });
  return () => observer.disconnect();
}

function MotionBanner({ art, motion, alt, calm, trigger }: {
  art: BannerLayersArt; motion: NonNullable<BannerLayersArt['motion']>; alt: string;
  calm?: boolean; trigger?: LayerProps['trigger'];
}) {
  const lite = useSyncExternalStore(watchLite, isLite, () => true);
  const reduced = usePhone('(prefers-reduced-motion: reduce)');
  const phone = usePhone();
  const frozen = calm || lite || reduced;
  const scene = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (frozen) {
      setHover(false);
      setFocus(false);
      setPlaying(false);
    }
    return () => {
      window.clearTimeout(timer.current);
      timer.current = undefined;
    };
  }, [frozen]);

  const state = frozen ? 'still' : playing ? 'click' : hover || focus ? 'hover' : 'idle';
  const activate = () => {
    if (timer.current !== undefined) return;
    trigger?.onTalk();
    if (frozen || isLite()) return;
    setPlaying(true);
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      setPlaying(false);
    }, STORY_BURST_MS);
  };
  const move = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (frozen || event.pointerType === 'touch') return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    scene.current?.style.setProperty('--dx', String(clamp((event.clientX - rect.left) * 2 / rect.width - 1)));
    scene.current?.style.setProperty('--dy', String(clamp((event.clientY - rect.top) * 2 / rect.height - 1)));
  };
  const leave = () => {
    setHover(false);
    scene.current?.style.removeProperty('--dx');
    scene.current?.style.removeProperty('--dy');
  };
  const layer = (name: string, src: string, depth: string) =>
    <div className="quest-plane" data-depth={depth} data-layer={name}>
      <img src={src} alt={name === 'char' ? alt : ''} width={1800} height={700} draggable={false}/>
    </div>;
  const pose = state === 'click' ? motion.click.char : state === 'hover' ? motion.hover.char : art.char;
  return <>
    <div key={frozen ? 'still' : 'planes'} className="quest-motion" data-phase={state} ref={scene}
      style={frozen ? undefined : { backgroundImage: `url(${JSON.stringify(art.bg)})` }}>
      {frozen ? <img className="quest-motion-still" src={phone && art.peek ? art.peek : art.still} alt={alt} draggable={false}/> : <>
        {layer('bg', art.bg, 'bg')}
        <div className="quest-plane" data-depth="mid">
          <div className="quest-ground">
            <img data-layer="mid" src={art.mid} alt="" draggable={false}/>
            <img data-layer="ambient" src={motion.idle.ambient} alt="" draggable={false}/>
            {playing && <img data-layer="click-fx" src={motion.click.fx} alt="" draggable={false}/>}
          </div>
        </div>
        {layer('char', pose, 'char')}
        {state === 'hover' && motion.hover.fx && layer('hover-fx', motion.hover.fx, 'char')}
        {layer('fg', art.fg, 'fg')}
      </>}
    </div>
    {trigger && <button type="button" className="quest-banner-hit quest-motion-hit" data-cue="select"
      aria-label={trigger.label}
      onPointerEnter={e => { if (!frozen && e.pointerType !== 'touch') setHover(true); }}
      onPointerMove={move} onPointerLeave={leave} onPointerCancel={leave}
      onFocus={e => setFocus(!frozen && e.currentTarget.matches(':focus-visible'))}
      onBlur={() => setFocus(false)}
      onKeyDown={e => {
        // Let the native button synthesize the click for Enter and Space, but ignore held-key repeats.
        if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
      }}
      onClick={activate}/>}
  </>;
}

function LegacyLayers({ art, alt, locale, calm = false, beat = 0, live }: LayerProps) {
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
