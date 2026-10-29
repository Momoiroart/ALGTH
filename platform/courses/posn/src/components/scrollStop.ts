// axe scrollable-region-focusable: a box that scrolls must be reachable by keyboard. A box that only may scroll (its
// height or width is capped) is a tab stop only while its content is bigger than it shows, so a short list adds no stop.
import { useLayoutEffect, useState, type RefObject } from 'react';

const SCROLL_OVERFLOW = new Set(['auto', 'scroll']);

/**
 * A box scrolls only when its computed overflow allows scrolling (auto or scroll) and its content outgrows it by at
 * least 2 px (subpixel rounding tolerance). A folded tray (.py-verdict, 1px box with overflow:hidden, pysteps.css:593)
 * or a clipped box never adds an invisible tab stop.
 */
export const boxScrolls = (box: { scrollWidth: number; clientWidth: number; scrollHeight: number; clientHeight: number; style?: CSSStyleDeclaration | Record<string, unknown> }) => {
  const diffX = box.scrollWidth - box.clientWidth;
  const diffY = box.scrollHeight - box.clientHeight;
  if (diffX < 2 && diffY < 2) return false;

  let ox = 'auto';
  let oy = 'auto';
  if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function' && 'nodeType' in box) {
    const cs = window.getComputedStyle(box as unknown as Element);
    ox = cs.overflowX || cs.overflow || 'auto';
    oy = cs.overflowY || cs.overflow || 'auto';
  } else if ('style' in box && box.style && typeof box.style === 'object') {
    const s = box.style as Record<string, string>;
    ox = s.overflowX || s.overflow || 'auto';
    oy = s.overflowY || s.overflow || 'auto';
  }

  const scrollsX = diffX >= 2 && SCROLL_OVERFLOW.has(ox);
  const scrollsY = diffY >= 2 && SCROLL_OVERFLOW.has(oy);
  return scrollsX || scrollsY;
};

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
