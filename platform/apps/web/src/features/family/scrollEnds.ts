import { useEffect, useState, type RefObject } from 'react';

/** A strip that scrolls sideways (the topic tabs, the Month grid on a narrow screen) shows a cue on each end that still
 * hides content: a fade and an arrow button (Relief run-now C1 and C3, 13 Nov). Nothing shows when everything fits. */

/** Which ends of the strip hide content (a 2 px slack absorbs sub-pixel widths). */
export function hiddenEnds(strip: { scrollLeft: number; scrollWidth: number; clientWidth: number }) {
  return { start: strip.scrollLeft > 2, end: strip.scrollLeft + strip.clientWidth < strip.scrollWidth - 2 };
}

export const calmMotion = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Watches the strip on scroll and on any change of size; `key` re-binds it when the content changes. */
export function useScrollEnds(strip: RefObject<HTMLElement | null>, key: unknown) {
  const [ends, setEnds] = useState({ start: false, end: false });
  useEffect(() => {
    const element = strip.current;
    if (!element) return;
    const check = () => setEnds(previous => {
      const next = hiddenEnds(element);
      return next.start === previous.start && next.end === previous.end ? previous : next;
    });
    check();
    element.addEventListener('scroll', check, { passive: true });
    const resize = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(check);
    resize?.observe(element);
    if (element.firstElementChild) resize?.observe(element.firstElementChild);
    window.addEventListener('resize', check);
    return () => { element.removeEventListener('scroll', check); resize?.disconnect(); window.removeEventListener('resize', check); };
  }, [strip, key]);
  return ends;
}

/** Moves the strip most of its own width one way (a pointer shortcut; the content stays reachable by keyboard). */
export function nudgeStrip(element: HTMLElement | null, direction: -1 | 1) {
  if (!element || typeof element.scrollBy !== 'function') return;
  element.scrollBy({ left: direction * Math.max(120, element.clientWidth * 0.6), behavior: calmMotion() ? 'auto' : 'smooth' });
}
