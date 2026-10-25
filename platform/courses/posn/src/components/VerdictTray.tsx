// The verdict tray (the Owner 21 Oct): right or not yet, with its own mark, word and motion, at the actions where the eyes
// already are. The reason and the help fold to a chip and open again; a new verdict (a new `verdictKey`) opens them. The fold
// button sits outside the live region, so folding is not read out as news. Shared by the answer steps (code steps next).
// R2 (the Owner 23 Oct, "retracable from side"): in the action bar it is a panel at the screen's right edge just under the
// bar, with a Hide grip on its edge; pulled back it is a slim tab (mark and word) that opens it again. Back, Next and Try
// again stay in the bar. Outside a bar (no `.py-bar` above it) it stays the inline tray.
import { useEffect, useState, type CSSProperties, type ReactNode, type Ref } from 'react';
import { Check, ChevronDown, ChevronLeft, ChevronRight, Eye, X } from 'lucide-react';

export function VerdictTray({ id, tone, verdictKey, statusRef, problem, friend, label, tab, detail, hide, show }: {
  /** The detail box's id (aria-controls). */
  id: string;
  /** Undefined while there is no verdict (the live region stays on the page, empty). */
  tone?: 'right' | 'look' | 'shown';
  /** The verdict itself: a new one opens a folded tray. */
  verdictKey: unknown;
  statusRef?: Ref<HTMLDivElement>;
  problem?: ReactNode;
  friend?: ReactNode;
  /** The words beside the mark ("Right!", "Not yet ..."). */
  label?: ReactNode;
  /** The short word on the pulled-back tab ("Right!", "Not yet"). */
  tab?: string;
  /** Existing reason and help only; the compact chip is available for every verdict. */
  detail?: ReactNode;
  hide: string;
  show: string;
}) {
  const [folded, setFolded] = useState<{ key: unknown } | null>(null);
  const open = folded?.key !== verdictKey;
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  // The panel's top: 16px under the bar while the bar is on screen, 12px from the top once it scrolls away.
  const [top, setTop] = useState<number | null>(null);
  useEffect(() => {
    const bar = tone ? box?.closest?.('.py-bar') : null;
    if (!bar) { setTop(null); return; }
    const place = () => setTop(Math.max(12, Math.round(bar.getBoundingClientRect().bottom + 16)));
    place();
    window.addEventListener('scroll', place, { capture: true, passive: true });
    window.addEventListener('resize', place);
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place);
    watch?.observe(bar);
    return () => { window.removeEventListener('scroll', place, { capture: true }); window.removeEventListener('resize', place); watch?.disconnect(); };
  }, [box, tone]);
  const side = top !== null;
  const mark = tone && <span className="py-verdict-mark" aria-hidden="true">{tone === 'right' ? <Check size={18} strokeWidth={3}/> : tone === 'shown' ? <Eye size={18} strokeWidth={3}/> : <X size={18} strokeWidth={3}/>}</span>;
  return (
    <div ref={setBox} className="py-tray" data-verdict={tone} data-folded={!open || undefined} data-side={side || undefined} style={side ? { ['--tray-top' as string]: `${top}px` } as CSSProperties : undefined}>
      <div ref={statusRef} tabIndex={-1} className="py-verdict" data-verdict={tone} role="status" aria-live="polite">
        {problem}
        {tone && open && friend && <span className="py-verdict-friend" aria-hidden="true">{friend}</span>}
        {tone && <p className="py-verdict-line">{mark}{label}</p>}
        {tone && <div id={id} className="py-tray-body" hidden={!open}>{detail}</div>}
      </div>
      {tone && <button type="button" className="trace-btn py-tray-toggle" aria-expanded={open} aria-controls={id} onClick={() => setFolded(open ? { key: verdictKey } : null)}>
        {!side ? <><ChevronDown size={18} aria-hidden="true"/>{open ? hide : show}</>
          : open ? <><ChevronRight size={20} aria-hidden="true"/>{hide}</>
          : <><ChevronLeft size={20} aria-hidden="true"/>{mark}<span>{tab}</span><span className="py-tray-sr"> · {show}</span></>}
      </button>}
    </div>
  );
}
