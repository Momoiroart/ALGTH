import { useEffect, useRef, useState } from 'react';
import { loadMotion } from '@algorithmics/course-sdk';
import { sandBoatLoadingCopy } from './sandBoatLoadingCopy';
import './sandBoatLoader.css';

/** A view of an existing pending operation, not a timer driving that operation.
 * No minimum dwell: completion/unmount cancels delay, slow notice and GSAP work.
 */
export function SandBoatLoader({ locale, phase = 'lesson', label }: {
  /** label: what is opening, in the caller's own words (a code step's editor or block workspace). */
  locale: 'en' | 'th'; phase?: 'lesson' | 'runtime'; label?: string;
}) {
  const t = sandBoatLoadingCopy[locale];
  const [visible, setVisible] = useState(false);
  const [slow, setSlow] = useState(false);
  const boat = useRef<SVGGElement>(null);
  useEffect(() => {
    const delay = setTimeout(() => setVisible(true), 200);
    const notice = setTimeout(() => setSlow(true), 15000);
    return () => { clearTimeout(delay); clearTimeout(notice); };
  }, []);
  useEffect(() => {
    if (!visible || !boat.current || typeof window.matchMedia !== 'function') return;
    const target = boat.current;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    let stopped = false;
    let generation = 0;
    let tween: { kill(): void } | undefined;
    const reset = () => {
      tween?.kill(); tween = undefined;
      target.style.removeProperty('transform');
    };
    const update = () => {
      const current = ++generation;
      reset();
      const calm = document.documentElement?.dataset?.motion === 'calm' || document.documentElement?.getAttribute('data-motion') === 'calm';
      if (media.matches || calm) return;
      void loadMotion().then(gsap => {
        if (!gsap || stopped || current !== generation) return;
        // One out-and-back (4.8s), then rest: no endless motion or pretend percentage.
        tween = gsap.to(target, { x: 224, duration: 2.4, ease: 'sine.inOut', repeat: 1, yoyo: true });
      });
    };
    media.addEventListener('change', update);
    const observer = typeof MutationObserver === 'function' ? new MutationObserver(update) : null;
    observer?.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
    update();
    return () => {
      stopped = true; ++generation; reset();
      media.removeEventListener('change', update); observer?.disconnect();
    };
  }, [visible]);

  return <div className="sand-boat-loader" data-pending={!visible || undefined}>
    {visible && <>
      <svg className="sand-boat-loader-track" viewBox="0 0 336 100" aria-hidden="true" focusable="false">
        <path className="sand-boat-loader-lane" d="M12 82H324"/>
        {[20, 120, 220, 316].map(x => <circle key={x} cx={x} cy="82" r="4"/>)}
        <g ref={boat} className="sand-boat-loader-boat">
          <path className="sand-boat-loader-mast" d="M40 14v46"/>
          <path className="sand-boat-loader-sail" d="M42 16l26 40H42z"/>
          <path className="sand-boat-loader-jib" d="M38 22L18 54h20z"/>
          <path className="sand-boat-loader-hull" d="M10 60h64q-4 10-16 10H24q-12 0-14-10z"/>
          <path className="sand-boat-loader-mast" d="M6 74h72"/>
        </g>
      </svg>
      <p className="sand-boat-loader-message" role="status">{slow ? t.waiting : label ?? t[phase]}</p>
      <progress aria-label={t.progress}/>
      <p className="sand-boat-loader-tip">{t.tip}</p>
    </>}
  </div>;
}
