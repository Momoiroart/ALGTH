// An empty tab (Lantern Isles brief 3.7, check 36): a 40 px vignette of our own, one sentence and one action, so a tab
// is never a blank panel. The vignettes are simple line drawings in the lesson's ink; no artwork from anywhere else.
import type { ReactNode } from 'react';
import { Prose } from './Prose.tsx';

export type Vignette = 'leap' | 'lens' | 'paper' | 'bulb' | 'scroll';

const art: Record<Vignette, ReactNode> = {
  // A scroll with an arrow leaping over it: jump to a far round.
  leap: <><rect x="6" y="20" width="28" height="14" rx="3"/><path d="M8 18 C14 4 26 4 32 16"/><path d="M28 14 L32 17 L34 12"/></>,
  // A lens over three bars: spot the pattern.
  lens: <><path d="M7 33 V25 M13 33 V20 M19 33 V15"/><circle cx="26" cy="15" r="7"/><path d="M31 20 L36 25"/></>,
  // Ruled paper with a pencil: work a sum.
  paper: <><rect x="6" y="5" width="22" height="30" rx="2"/><path d="M10 13 H24 M10 19 H24 M10 25 H19"/><path d="M27 31 L35 17 L37 19 L29 33 Z"/></>,
  // A lantern: a hint lights the way.
  bulb: <><path d="M16 6 H24 M20 6 V9"/><path d="M13 12 Q20 8 27 12 L28 28 Q20 32 12 28 Z"/><path d="M16 34 H24"/><path d="M20 16 V24"/></>,
  // A rolled answer scroll: the keeper's reply.
  scroll: <><path d="M9 8 H29 Q33 8 33 12 V32 H13 Q9 32 9 28 Z"/><path d="M14 15 H28 M14 21 H28 M14 27 H22"/></>,
};

export function EmptyState({ vignette, text, action, onAction }: { vignette: Vignette; text: string; action: string; onAction: () => void }) {
  return (
    <div className="trace-empty">
      <svg className="trace-empty-art" viewBox="0 0 40 40" width="40" height="40" aria-hidden="true" focusable="false"
        fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">{art[vignette]}</svg>
      <p className="trace-empty-text"><Prose text={text}/></p>
      <button type="button" className="trace-btn" onClick={onAction}>{action}</button>
    </div>
  );
}
