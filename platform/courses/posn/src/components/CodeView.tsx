// The program exactly as printed on the paper. Never translated; the running line gets an arrow, a bar
// and aria-current, and the part that runs is underlined (<mark>). A box the paper prints (E17, □) is drawn as one.
import { useEffect, useRef } from 'react';
import { ArrowRight, Maximize2, X } from 'lucide-react';
import { ZoomViewer } from '@algorithmics/ui';
import type { Locale } from '../types.ts';
import { Boxed } from './Prose.tsx';

export function CodeView({ lines, firstLine = 1, active, hl, label, currentLabel, labelLang, around, zoom, zoomLabels }: {
  /** The code by printed line number (lessonLines): lines[n - 1] is printed line n. */
  lines: string[];
  /** The number printed beside the first line of code (E5, TraceLesson.firstLine); lines above it are not shown. */
  firstLine?: number;
  active: number; hl?: [number, number] | null; label: string; currentLabel: string; labelLang: Locale;
  /** Show only this many lines either side of the active line (phone replay). */
  around?: number;
} & (
  /** C2 T5 / G2: zoom adds the kit's separate Zoom button under the code (ZoomViewer trigger="button"), as CodeBlock does;
   *  its words come from the caller, never an English fallback. */
  { zoom?: false; zoomLabels?: undefined } | { zoom: true; zoomLabels: { zoom: string; close: string } }
)) {
  const top = Math.max(firstLine, 1);
  const first = around === undefined || !active ? top : Math.max(top, active - around);
  const last = around === undefined || !active ? lines.length : Math.min(lines.length, active + around);
  const shown = lines.slice(first - 1, last);
  const list = useRef<HTMLOListElement>(null); const from = hl?.[0]; const to = hl?.[1];
  // When the running part changes, scroll the code box sideways (only the box, never the page) so the whole
  // <mark> is in view: at the start of the lines when it fits there, else just far enough to show its end. With no
  // running part (back at step 0) the box returns to the start, so the line numbers show again.
  useEffect(() => {
    const box = list.current;
    if (!box) return;
    const scroll = () => {
      const mark = box.querySelector('mark');
      if (!mark) { box.scrollLeft = 0; return; }
      const outer = box.getBoundingClientRect(); const part = mark.getBoundingClientRect();
      const left = part.left - outer.left - box.clientLeft + box.scrollLeft; const right = left + part.width; const pad = 12;
      box.scrollLeft = right + pad <= box.clientWidth ? 0 : Math.max(0, Math.min(left - pad, right + pad - box.clientWidth));
    };
    // A replay that opens mid-trace renders this before its dialog's showModal(), when the box has no layout yet:
    // measure on the next frame instead.
    if (box.clientWidth) { scroll(); return; }
    const frame = requestAnimationFrame(scroll);
    return () => cancelAnimationFrame(frame);
  }, [active, from, to, first, last]);
  const listEl = (
    <ol ref={list} className="trace-code-lines" role="list" translate="no" lang="en" dir="ltr" tabIndex={0} aria-label={label}>
      {shown.map((text, i) => {
        const n = first + i; const current = n === active;
        return (
          <li key={n} data-current={current || undefined} aria-current={current ? 'step' : undefined}>
            <span className="trace-ln">{n}</span>
            <span className="trace-marker" aria-hidden="true">{current ? <ArrowRight size={16} strokeWidth={2.5}/> : null}</span>
            {current && <span className="trace-sr" lang={labelLang}>{currentLabel}: </span>}
            <code>{current && hl
              ? <><Boxed text={text.slice(0, hl[0])} locale={labelLang}/><mark><Boxed text={text.slice(hl[0], hl[1])} locale={labelLang}/></mark><Boxed text={text.slice(hl[1])} locale={labelLang}/></>
              : text ? <Boxed text={text} locale={labelLang}/> : ' '}</code>
          </li>
        );
      })}
    </ol>
  );
  if (!zoom) return listEl;
  return <ZoomViewer trigger="button" zoomLabel={zoomLabels.zoom} closeLabel={zoomLabels.close} title={label}
    zoomIcon={<Maximize2 size={16} strokeWidth={2.25} aria-hidden="true"/>}
    closeIcon={<X size={20} strokeWidth={2.25} aria-hidden="true"/>}>
    {listEl}
  </ZoomViewer>;
}
