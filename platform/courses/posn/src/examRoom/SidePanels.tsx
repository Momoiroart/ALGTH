import { useEffect, useRef, useState } from 'react';

type Layer = 'back' | 'mid' | 'front';
type Side = 'left' | 'right';
type Panel = { side: Side; layers: { layer: Layer; src: string }[] };
const sides: Side[] = ['left','right'];
const depth: Layer[] = ['back','mid','front'];
const files = import.meta.glob<string>(['./hkico-exam-left-*.webp','./hkico-exam-right-*.webp'],
  { eager: true, query: '?url', import: 'default' });

// Keep the approved single-image pair until both shores are available.
export function panelAssets(assets: Record<string, string>): Panel[] {
  const pair = sides.map(side => ({
    side, layers: depth.map(layer => ({ layer, src: assets[`./hkico-exam-${side}-${layer}.webp`] })).filter(item => item.src),
  }));
  return pair.every(p => p.layers[0]?.layer === 'back' && p.layers.at(-1)?.layer === 'front') ? pair : [];
}

const delivered = panelAssets(files);
export const panelWidth = (width: number) => Math.max(0, width / 2 - 510);
export function shiftAt(x: number, y: number, width: number, height: number) {
  const dx = 2 * x / Math.max(1, width) - 1;
  const dy = 2 * y / Math.max(1, height) - 1;
  const length = Math.max(1, Math.hypot(dx, dy));
  return { x: dx / length, y: dy / length };
}

function LayerPair({ pair }: { pair: Panel[] }) {
  const root = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(0);
  const [failed, setFailed] = useState(false);
  const ready = !failed && loaded === pair.reduce((sum, p) => sum + p.layers.length, 0);

  useEffect(() => {
    const host = root.current;
    if (!ready || !host) return;
    let frame = 0;
    let next = { x: 0, y: 0 };
    function paint() {
      frame = 0;
      host!.style.setProperty('--hk-pan-x', String(next.x));
      host!.style.setProperty('--hk-pan-y', String(next.y));
    }
    function move(e: PointerEvent) {
      if (e.pointerType === 'touch' || e.buttons) return;
      next = shiftAt(e.clientX, e.clientY, window.innerWidth, window.innerHeight);
      if (!frame) frame = requestAnimationFrame(paint);
    }
    function reset() {
      if (frame) cancelAnimationFrame(frame);
      next = { x: 0, y: 0 };
      paint();
    }
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('blur', reset);
    document.documentElement.addEventListener('pointerleave', reset);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('blur', reset);
      document.documentElement.removeEventListener('pointerleave', reset);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [ready]);
  if (failed) return null;
  return <div className="hk-depth" ref={root} data-ready={ready || undefined}>
    {pair.map(p => <div key={p.side} data-shore={p.side}>
      {p.layers.map(({ layer, src }) => <img key={layer} alt="" draggable={false} src={src}
        data-layer={layer} width="420" height="1648" decoding="async"
        onLoad={() => setLoaded(value => value + 1)} onError={() => setFailed(true)}/>)}
    </div>)}
  </div>;
}

export function SidePanels({ pair = delivered }: { pair?: Panel[] }) {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    if (!pair.length || typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(min-width: 1021px) and (prefers-reduced-motion: no-preference)');
    const html = document.documentElement;
    const sync = () => setEnabled(media.matches && panelWidth(window.innerWidth) > 0 && !html.hasAttribute('data-lite'));
    const observer = new MutationObserver(sync);
    observer.observe(html, { attributes:true, attributeFilter:['data-lite'] });
    media.addEventListener('change', sync);
    sync();
    return () => { media.removeEventListener('change', sync); observer.disconnect(); };
  }, [pair]);
  return <div className="hk-scenery" aria-hidden="true">
    {enabled && pair.length > 0 && <LayerPair pair={pair}/>}
  </div>;
}
