// B1 (the 30 Oct lesson plan, section 6): the task card, in place of the prompt's paragraph when a step has one. The topic
// chip, Look here (an orange ring round the part of the page the task is about while the button has the pointer or the
// focus, and for 2 s after a press, which also brings it into view), the goal, 1-3 numbered steps with each button's name
// as a small chip, Done when and a folded Why. After the first Run or Check it folds to the goal and Done when (a code
// step's is its goal strip, which shows what the last Run said); Show the steps opens it again. It is a block in the page's
// flow, so it never covers the blocks. The ring is its own attribute (data-look-ring): data-look is the blocks' look.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronDown, Eye } from 'lucide-react';
import { Prose } from './Prose.tsx';
import { keepMai } from './HintBody.tsx';
import type { PyCopy } from '../pysteps/copy.ts';
import type { PyLook, PyTask } from '../pysteps/types.ts';
import type { Locale } from '../types.ts';

/** A step's text in parts: [Run] is a button's name (shown as a chip), the rest is prose. */
export const taskParts = (text: string): string[] => text.split(/(\[[^\]]+\])/).filter(Boolean);
/** `rename` swaps a button name for the words the button really shows on this screen (Relief 14 Nov P1 #1: the lesson
    says [Check] but the flow's button reads "Check my code"). */
export const Line = ({ text, rename }: { text: string; rename?: Record<string, string> }) => <>{taskParts(keepMai(text)).map((part, i) => (/^\[.+\]$/.test(part)
  ? <span key={i} className="py-key">{rename?.[part.slice(1, -1)] ?? part.slice(1, -1)}</span> : <Prose key={i} text={part}/>))}</>;

/** How long a press keeps the ring (a tap's pointerleave comes at once, so the ring would only flash; Relief 18:46 S-6). */
export const LOOK_HOLD_MS = 2000;

export interface TaskCardProps {
  task: PyTask; locale: Locale; t: PyCopy;
  /** Folded to the goal: after the step's first Run or Check (or when it is looked back at). */
  folded: boolean;
  /** The element Look here rings, found when it is used (the page under the card changes). */
  find: (look: PyLook) => HTMLElement | null;
  /** On a press, before the ring: show the part of the page that holds the target (a phone's Blocks or Stage pane). */
  reveal?: (look: PyLook) => void;
  /** A code step's Done when: its goal strip (Should show and Got), kept when folded. Absent: the task's own done line. */
  done?: ReactNode;
  /** Beside Look here (a code step's Read the whole task). */
  more?: ReactNode;
  /** The goal's id (the old prompt's, so what pointed at the prompt points at the goal). */
  goalId?: string;
}

export function TaskCard({ task, locale, t, folded, find, reveal, done, more, goalId }: TaskCardProps) {
  const [open, setOpen] = useState(false);
  const shut = folded && !open;
  const ringed = useRef<HTMLElement | null>(null);
  const state = useRef<{ hover: boolean; focus: boolean; held: ReturnType<typeof setTimeout> | null }>({ hover: false, focus: false, held: null });
  // The ring is on while the button has the pointer or the focus, or for a while after a press; the target is found again
  // each time (a pane swap or a new run replaces it).
  const ring = () => {
    const { hover, focus, held } = state.current;
    const target = hover || focus || held ? find(task.look) : null;
    if (target === ringed.current) return;
    ringed.current?.removeAttribute('data-look-ring');
    ringed.current = target;
    target?.setAttribute('data-look-ring', '');
  };
  const set = (key: 'hover' | 'focus', on: boolean) => { state.current[key] = on; ring(); };
  const press = () => {
    reveal?.(task.look);
    if (state.current.held) clearTimeout(state.current.held);
    state.current.held = setTimeout(() => { state.current.held = null; ring(); }, LOOK_HOLD_MS);
    // The pane a reveal shows renders on the next frame, so the ring and the scroll wait for it.
    const go = () => {
      ring();
      ringed.current?.scrollIntoView?.({ block: 'nearest', behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    };
    if (reveal && typeof requestAnimationFrame === 'function') requestAnimationFrame(go); else go();
  };
  useEffect(() => () => { if (state.current.held) clearTimeout(state.current.held); ringed.current?.removeAttribute('data-look-ring'); }, []);
  const doneLine = done ?? (task.done && <span className="py-task-card-done-text"><Line text={task.done[locale]}/></span>);
  const stepsId = goalId ? `${goalId}-steps` : undefined;
  return (
    <section className="py-task-card" aria-label={t.goalCard} data-folded={shut || undefined}>
      <div className="py-task-card-top">
        <span className="pc-chip"><Prose text={task.chip[locale]}/></span>
        <button type="button" className="pc-look" onPointerEnter={() => set('hover', true)} onPointerLeave={() => set('hover', false)}
          onFocus={() => set('focus', true)} onBlur={() => set('focus', false)} onClick={press}>
          <Eye size={18} strokeWidth={2.4} aria-hidden="true"/><span>{t.lookHere}: {t.lookAt[task.look]}</span></button>
        {more}
      </div>
      <h3 className="py-task-card-goal" id={goalId}><Line text={task.goal[locale]}/></h3>
      {!shut && <ol className="py-task-card-steps" id={stepsId}>{task.steps.map((each, i) => <li key={i}><Line text={each[locale]}/></li>)}</ol>}
      {doneLine && <div className="py-task-card-done"><span>{t.doneWhen}</span>{doneLine}</div>}
      {!shut && <details className="py-task-card-why"><summary><ChevronDown size={18} strokeWidth={2.4} aria-hidden="true"/>{t.cardWhy}</summary><p><Line text={task.why[locale]}/></p></details>}
      {folded && <button type="button" className="trace-btn py-task-card-open" aria-expanded={!shut} aria-controls={shut ? undefined : stepsId} onClick={() => setOpen(shut)}>{shut ? t.cardSteps : t.cardHide}</button>}
    </section>
  );
}
