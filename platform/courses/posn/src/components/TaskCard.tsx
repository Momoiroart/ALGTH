// B1 (the 30 Oct lesson plan, section 6): the task card, in place of the prompt's paragraph when a step has one. The topic
// chip, Look here (an orange ring round the part of the page the task is about while the button has the pointer or the
// focus; a press scrolls it into view), the goal, 1-3 numbered steps with each button's name as a small chip, Done when and
// a folded Why. After the first Run or Check it folds to the goal (and a code step's goal strip, which shows what the last
// Run said); Show the steps opens it again. It is a block in the page's flow, so it never covers the blocks.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Eye } from 'lucide-react';
import { Prose } from './Prose.tsx';
import { keepMai } from './HintBody.tsx';
import type { PyCopy } from '../pysteps/copy.ts';
import type { PyLook, PyTask } from '../pysteps/types.ts';
import type { Locale } from '../types.ts';

/** A step's text in parts: [Run] is a button's name (shown as a chip), the rest is prose. */
export const taskParts = (text: string): string[] => text.split(/(\[[^\]]+\])/).filter(Boolean);
const Line = ({ text }: { text: string }) => <>{taskParts(keepMai(text)).map((part, i) => (/^\[.+\]$/.test(part)
  ? <span key={i} className="py-key">{part.slice(1, -1)}</span> : <Prose key={i} text={part}/>))}</>;

export interface TaskCardProps {
  task: PyTask; locale: Locale; t: PyCopy;
  /** Folded to the goal: after the step's first Run or Check (or when it is looked back at). */
  folded: boolean;
  /** The element Look here rings, found when it is used (the page under the card changes). */
  find: (look: PyLook) => HTMLElement | null;
  /** A code step's Done when: its goal strip (Should show and Got), kept when folded. Absent: the task's own done line. */
  done?: ReactNode;
  /** Beside Look here (a code step's Read the whole task). */
  more?: ReactNode;
  /** The goal's id (the old prompt's, so what pointed at the prompt points at the goal). */
  goalId?: string;
}

export function TaskCard({ task, locale, t, folded, find, done, more, goalId }: TaskCardProps) {
  const [open, setOpen] = useState(false);
  const shut = folded && !open;
  const ringed = useRef<HTMLElement | null>(null);
  const look = (on: boolean) => {
    ringed.current?.removeAttribute('data-look');
    ringed.current = on ? find(task.look) : null;
    ringed.current?.setAttribute('data-look', '');
  };
  useEffect(() => () => ringed.current?.removeAttribute('data-look'), []);
  const doneLine = done ?? (task.done && <span className="py-task-card-done-text"><Line text={task.done[locale]}/></span>);
  return (
    <section className="py-task-card" aria-label={t.goalCard} data-folded={shut || undefined}>
      <div className="py-task-card-top">
        <span className="pc-chip"><Prose text={task.chip[locale]}/></span>
        <button type="button" className="pc-look" onPointerEnter={() => look(true)} onPointerLeave={() => look(false)} onFocus={() => look(true)} onBlur={() => look(false)}
          onClick={() => find(task.look)?.scrollIntoView?.({ block: 'nearest', behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}>
          <Eye size={18} strokeWidth={2.4} aria-hidden="true"/><span>{t.lookHere}: {t.lookAt[task.look]}</span></button>
        {more}
      </div>
      <p className="py-task-card-goal" id={goalId}><Line text={task.goal[locale]}/></p>
      {!shut && <ol className="py-task-card-steps">{task.steps.map((each, i) => <li key={i}><Line text={each[locale]}/></li>)}</ol>}
      {doneLine && (!shut || done) && <div className="py-task-card-done"><span>{t.doneWhen}</span>{doneLine}</div>}
      {!shut && <details className="py-task-card-why"><summary>{t.cardWhy}</summary><p><Line text={task.why[locale]}/></p></details>}
      {folded && <button type="button" className="trace-btn py-task-card-open" aria-expanded={!shut} onClick={() => setOpen(shut)}>{t.cardSteps}</button>}
    </section>
  );
}
