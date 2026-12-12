import { useEffect, useRef, useState } from 'react';
import back from './hkico-exam-back.webp';
import mid from './hkico-exam-mid.webp';
import front from './hkico-exam-front.webp';
import still from './hkico-exam-still.webp';
import mobile from './hkico-exam-mobile.webp';
import { TrialEffects, TrialSeals, type TrialProps } from './TrialEffects.tsx';

const layers = { back, mid, front };
const motion = '(min-width: 900px) and (prefers-reduced-motion: no-preference)';

export function shiftAt(x: number, y: number, width: number, height: number) {
  const dx = 2 * x / Math.max(1, width) - 1;
  const dy = 2 * y / Math.max(1, height) - 1;
  const length = Math.max(1, Math.hypot(dx, dy));
  return { x: dx / length, y: dy / length };
}

function Still() {
  return <picture className="hk-still">
    <source media="(max-width: 899px)" srcSet={mobile}/>
    <img src={still} alt="" draggable={false} width="1920" height="1080" decoding="async"/>
  </picture>;
}

function Panorama({ trial }: TrialProps) {
  const root = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(0);
  const [failed, setFailed] = useState(false);
  const ready = !failed && loaded === Object.keys(layers).length;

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
      if (e.pointerType === 'touch' || e.buttons || host!.hasAttribute('data-rest')) return;
      next = shiftAt(e.clientX, e.clientY, window.innerWidth, window.innerHeight);
      if (!frame) frame = requestAnimationFrame(paint);
    }
    function reset() {
      if (frame) cancelAnimationFrame(frame);
      next = { x: 0, y: 0 };
      paint();
    }
    let visible = true;
    const rest = () => {
      const paused = !visible || document.hidden;
      host.toggleAttribute('data-rest', paused);
      if (paused) reset();
    };
    const observer = typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; rest(); }) : null;
    observer?.observe(host);
    document.addEventListener('visibilitychange', rest);
    rest();
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('blur', reset);
    document.documentElement.addEventListener('pointerleave', reset);
    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', rest);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('blur', reset);
      document.documentElement.removeEventListener('pointerleave', reset);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [ready]);
  if (failed) return <Still/>;
  return <div className="hk-depth" ref={root} data-ready={ready || undefined}>
    {Object.entries(layers).map(([layer, src]) => {
      const image = <img alt="" draggable={false} src={src} width="1920" height="1080" decoding="async"
        onLoad={() => setLoaded(value => value + 1)} onError={() => setFailed(true)}/>;
      return <div key={layer} data-layer={layer}>
        {layer === 'mid' ? <div className="hk-stones">
          {image}
          {ready && <TrialSeals trial={trial}/>}
        </div> : image}
      </div>;
    })}
    {ready && <TrialEffects/>}
  </div>;
}

function canMove(media?: MediaQueryList) {
  return !!media?.matches && !document.documentElement.matches('[data-lite], [data-reduced], [data-motion="calm"]');
}

export function SidePanels({ trial }: TrialProps) {
  const [media] = useState(() => typeof window === 'undefined' ? undefined : window.matchMedia?.(motion));
  const [enabled, setEnabled] = useState(() => canMove(media));
  useEffect(() => {
    if (!media) return;
    const html = document.documentElement;
    const sync = () => setEnabled(canMove(media));
    const observer = new MutationObserver(sync);
    observer.observe(html, { attributes: true, attributeFilter: ['data-lite', 'data-motion', 'data-reduced'] });
    media.addEventListener('change', sync);
    sync();
    return () => { media.removeEventListener('change', sync); observer.disconnect(); };
  }, [media]);
  return <div className="hk-scenery" aria-hidden="true">
    {enabled ? <Panorama trial={trial}/> : <Still/>}
  </div>;
}
