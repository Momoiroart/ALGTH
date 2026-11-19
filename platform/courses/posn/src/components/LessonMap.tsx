// The lesson map (HKICO round 2, concept A; Owner 20 Oct 16:36: "make it clear that any step has how much quiz to do. and
// lable hardest one as Star mark"): every step of the lesson with its type and question count, the one on screen outlined
// with "question q of n", the steps done ticked and the hardest one starred with its word (never the star alone). On a
// phone the chips keep only their counts and the line under them says where the child is.
import { Check, Star } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import './lesson-map.css';

/** In the lesson bar (from 1366 every pill shows its name) the pills must fit the bar's centre cell. Relief 19 Nov 12:17
 *  item 7: a six-phase lesson's done page at 1440 ran its last pill under "Saved". When they do not fit, the map is
 *  "tight": only the pill on screen keeps its name, as below 1366. Measured again for a new width, new pills or once the
 *  web fonts are in (the fallback font is narrower). Outside the lesson bar it never folds. */
function useTight(names: string) {
  const nav = useRef<HTMLElement>(null);
  const [width, setWidth] = useState(0);
  const [fonts, setFonts] = useState(0);
  const key = `${names}:${width}:${fonts}`;
  const [tight, setTight] = useState<string | null>(null);
  const on = tight === key;
  useLayoutEffect(() => {
    const list = nav.current?.querySelector('ol'); const room = nav.current?.closest<HTMLElement>('.kit-topbar-steps');
    if (!list || !room || list.offsetParent === null) return;
    if (room.clientWidth !== width) { setWidth(room.clientWidth); return; }
    if (!on && list.scrollWidth > room.clientWidth + 1) setTight(key);
  });
  useEffect(() => {
    const room = nav.current?.closest<HTMLElement>('.kit-topbar-steps');
    if (!room || typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(() => setWidth(room.clientWidth));
    watch.observe(room);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    const faces = typeof document === 'undefined' ? undefined : document.fonts;
    if (!faces?.addEventListener) return;
    let live = true;
    const again = () => { if (live) setFonts(n => n + 1); };
    void faces.ready?.then(again);
    faces.addEventListener('loadingdone', again);
    return () => { live = false; faces.removeEventListener('loadingdone', again); };
  }, []);
  return { nav, tight: on };
}

/** In the lesson bar on a phone the pills may be wider than the bar's centre cell (six 44 px pills, 274 px, in a 204-234 px
 *  cell at 360-390). The row scrolls sideways there, so (Relief re-gate 19 Nov 22:15 R1): the pill on screen is always
 *  scrolled into the row (on the done page the starred one), and a side with more pills fades out, so a child sees there is more and can swipe or Tab to it. */
function useRowEdges(nav: RefObject<HTMLElement | null>, viewed: number) {
  const [edges, setEdges] = useState({ start: false, end: false });
  useEffect(() => {
    const list = nav.current?.querySelector('ol');
    if (!list || !nav.current?.closest('.kit-topbar-steps')) return;
    const measure = () => {
      const start = list.scrollLeft > 1, end = list.scrollLeft + list.clientWidth < list.scrollWidth - 1;
      setEdges(old => old.start === start && old.end === end ? old : { start, end });
    };
    // The pill on screen; on the done page (none on screen) the starred one, the hardest step the child just finished.
    const now = list.querySelector<HTMLElement>('li[data-now]') ?? list.querySelector<HTMLElement>('li[data-star]');
    if (now && list.scrollWidth > list.clientWidth + 1) {
      // 28 px of fade at each side: keep the pill on screen clear of it.
      const room = 28, left = now.offsetLeft - list.offsetLeft, right = left + now.offsetWidth;
      if (right > list.scrollLeft + list.clientWidth - room) list.scrollLeft = right - list.clientWidth + room;
      else if (left < list.scrollLeft + room) list.scrollLeft = Math.max(0, left - room);
    }
    measure();
    list.addEventListener('scroll', measure, { passive: true });
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    watch?.observe(list);
    return () => { list.removeEventListener('scroll', measure); watch?.disconnect(); };
  }, [nav, viewed]);
  return edges;
}

export interface MapItem { name: string; count: number; done: boolean; reach: boolean; star: boolean }

export function LessonMap({ items, current, viewed, q, label, hardest, questions, line, onPick }: {
  items: readonly MapItem[]; current: number; viewed: number; q: number; label: string; hardest: string;
  /** "{n} questions": the count's words for a screen reader. */
  questions: (n: number) => string; line: string; onPick: (i: number) => void;
}) {
  const { nav, tight } = useTight(items.map(item => `${item.name}${item.done ? '+' : ''}`).join('|') + `:${viewed}:${q}`);
  const edges = useRowEdges(nav, viewed);
  return (
    <nav ref={nav} className="py-map" data-tight={tight || undefined} data-more-start={edges.start || undefined} data-more-end={edges.end || undefined} aria-label={label}>
      <ol>
        {items.map((item, i) => {
          const now = i === viewed;
          const body = <>
            {item.done && <Check className="py-map-icon" size={16} strokeWidth={3} aria-hidden="true"/>}
            {item.star && <Star className="py-map-icon" size={16} strokeWidth={2.4} aria-hidden="true"/>}
            <span className="py-map-name">{item.name}</span>
            {item.star && <span className="py-map-star">{hardest}</span>}
            <span className="py-map-count" aria-hidden="true">{now ? `${q}/${item.count}` : item.count}</span>
            <span className="trace-sr"> · {questions(item.count)}</span>
          </>;
          // Steps done, the current one and any the round can reach open their step; the others are only shown.
          const pick = item.done || i === current || item.reach;
          return (
            <li key={i} data-done={item.done || undefined} data-now={now || undefined} data-star={item.star || undefined}>
              {pick ? <button type="button" className="py-map-pick" data-name={item.name} data-done={item.done || undefined} aria-current={now ? 'step' : undefined} onClick={() => onPick(i)}>{body}</button>
                : <span aria-current={now ? 'step' : undefined}>{body}</span>}
            </li>
          );
        })}
      </ol>
      <p className="py-map-line">{line}</p>
    </nav>
  );
}
