// axe scrollable-region-focusable: a box that scrolls must be reachable by keyboard. A box that only may scroll (its
// height or width is capped) is a tab stop only while its content is bigger than it shows, so a short list adds no stop.
import { useLayoutEffect, useState, type RefObject } from 'react';

export const boxScrolls = (box: { scrollWidth: number; clientWidth: number; scrollHeight: number; clientHeight: number }) =>
  box.scrollWidth > box.clientWidth || box.scrollHeight > box.clientHeight;

/**
 * Measured after each change of `content` and whenever the box or one of its children changes size (a resize, a turned
 * tablet, a tray body opening inside a capped box). `box` is a ref, or the element itself (a slot kept in state).
 */
export function useScrollStop(box: RefObject<HTMLElement | null> | HTMLElement | null, content: unknown) {
  const [scrolls, setScrolls] = useState(false);
  useLayoutEffect(() => {
    const el = box && 'current' in box ? box.current : box;
    if (!el) { setScrolls(false); return; }
    if (typeof ResizeObserver === 'undefined') { setScrolls(boxScrolls(el)); return; }
    // Children are watched once each; one that arrives later (a portal filling a slot) first resizes the box itself.
    const seen = new Set<Element>();
    const measure = () => {
      for (const child of Array.from(el.children ?? [])) if (!seen.has(child)) { seen.add(child); watch.observe(child); }
      setScrolls(boxScrolls(el));
    };
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    measure();
    return () => watch.disconnect();
  }, [box, content]);
  return scrolls;
}
