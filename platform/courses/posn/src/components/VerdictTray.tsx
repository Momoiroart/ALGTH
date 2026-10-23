// The verdict tray (the Owner 21 Oct): right or not yet, with its own mark, word and motion, at the actions where the eyes
// already are. The reason and the help fold to a chip and open again; a new verdict (a new `verdictKey`) opens them. The fold
// button sits outside the live region, so folding is not read out as news. Shared by the answer steps (code steps next).
import { useState, type ReactNode, type Ref } from 'react';
import { Check, ChevronDown, X } from 'lucide-react';

export function VerdictTray({ id, tone, verdictKey, statusRef, problem, friend, label, detail, hide, show }: {
  /** The detail box's id (aria-controls). */
  id: string;
  /** Undefined while there is no verdict (the live region stays on the page, empty). */
  tone?: 'right' | 'look';
  /** The verdict itself: a new one opens a folded tray. */
  verdictKey: unknown;
  statusRef?: Ref<HTMLDivElement>;
  problem?: ReactNode;
  friend?: ReactNode;
  /** The words beside the mark ("Right!", "Not yet ..."). */
  label?: ReactNode;
  /** Existing reason and help only; the compact chip is available for every verdict. */
  detail?: ReactNode;
  hide: string;
  show: string;
}) {
  const [folded, setFolded] = useState<{ key: unknown } | null>(null);
  const open = folded?.key !== verdictKey;
  return (
    <div className="py-tray" data-verdict={tone} data-folded={!open || undefined}>
      <div ref={statusRef} tabIndex={-1} className="py-verdict" data-verdict={tone} role="status" aria-live="polite">
        {problem}
        {tone && open && friend && <span className="py-verdict-friend" aria-hidden="true">{friend}</span>}
        {tone && <p className="py-verdict-line"><span className="py-verdict-mark" aria-hidden="true">{tone === 'right' ? <Check size={18} strokeWidth={3}/> : <X size={18} strokeWidth={3}/>}</span>{label}</p>}
        {tone && <div id={id} className="py-tray-body" hidden={!open}>{detail}</div>}
      </div>
      {tone && <button type="button" className="trace-btn py-tray-toggle" aria-expanded={open} aria-controls={id} onClick={() => setFolded(open ? { key: verdictKey } : null)}><ChevronDown size={18} aria-hidden="true"/>{open ? hide : show}</button>}
    </div>
  );
}
