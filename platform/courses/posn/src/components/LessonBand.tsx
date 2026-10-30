// REWORK (the Owner 30 Oct 20:42, design brief 4): the mission band's task part, over the work. The chip, the goal on one
// line and Done when under it; Steps opens the task's 1-3 steps and its Why under the band, over the stage's top. In place of
// Look here, the part of the page the task is about rings once for 2 s when the step opens (the old card's ring,
// data-look-ring). The band's buttons (Hint, Run, Check, Next) are the player's and CodeTask's own, laid out by
// lesson-rework.css. Only the REWORK layout renders this.
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ChevronDown, Lightbulb } from 'lucide-react';
import { Prose } from './Prose.tsx';
import { keepMai } from './HintBody.tsx';
import { LOOK_HOLD_MS, taskParts } from './TaskCard.tsx';
import type { PyCopy } from '../pysteps/copy.ts';
import type { PyLook, PyTask } from '../pysteps/types.ts';
import type { Locale } from '../types.ts';
import { reworkCopy } from '../lessonReworkCopy.ts';

const Line = ({ text }: { text: string }) => <>{taskParts(keepMai(text)).map((part, i) => (/^\[.+\]$/.test(part)
  ? <span key={i} className="py-key">{part.slice(1, -1)}</span> : <Prose key={i} text={part}/>))}</>;

/** When the ring starts after a step opens (the page settles first), and how long a missing target is looked for. */
const RING_AFTER_MS = 450;
const RING_SEEK_MS = 1500;

/** The band's one Hint: a quiet button; its text opens under the band (Esc or the button shuts it). */
export function BandHint({ label, id, onOpen, children }: { label: string; id: string; onOpen?: () => void; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  return (
    <div className="lesson-hint" onKeyDown={open ? event => { if (event.key === 'Escape') { event.preventDefault(); setOpen(false); button.current?.focus(); } } : undefined}>
      <button ref={button} type="button" className="trace-btn lesson-hint-btn" aria-expanded={open} aria-controls={id}
        onClick={() => { if (!open) onOpen?.(); setOpen(!open); }}><Lightbulb size={18} strokeWidth={2.4} aria-hidden="true"/><span>{label}</span></button>
      <div className="lesson-hint-panel" id={id} role="region" aria-label={label} hidden={!open}>{children}</div>
    </div>
  );
}

export interface LessonBandProps {
  locale: Locale; t: PyCopy;
  /** The step's task; absent: the goal is `goal` (the prompt's first line, or the step's kind). */
  task?: PyTask;
  chip: string;
  goal?: string;
  /** The goal's id (the old prompt's, so what pointed at the prompt points at the goal). */
  goalId?: string;
  /** The element the task is about, found when the step opens. */
  find?: (look: PyLook) => HTMLElement | null;
}

export function LessonBand({ locale, t, task, chip, goal, goalId, find }: LessonBandProps) {
  const words = reworkCopy[locale];
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const toggle = useRef<HTMLButtonElement>(null);
  const findRef = useRef(find); findRef.current = find;
  // The ring, once per step (the band is keyed by the step): the target is looked for until it is there (a lazy editor).
  useEffect(() => {
    const look = task?.look;
    if (!look) return;
    let target: HTMLElement | null = null; let off: ReturnType<typeof setTimeout> | null = null;
    const started = Date.now();
    const seek = () => {
      target = findRef.current?.(look) ?? null;
      if (!target) { if (Date.now() - started < RING_SEEK_MS) off = setTimeout(seek, 250); return; }
      target.setAttribute('data-look-ring', '');
      off = setTimeout(() => { target?.removeAttribute('data-look-ring'); target = null; }, LOOK_HOLD_MS);
    };
    off = setTimeout(seek, RING_AFTER_MS);
    return () => { if (off) clearTimeout(off); target?.removeAttribute('data-look-ring'); };
  }, [task?.look]);
  const shut = () => { setOpen(false); toggle.current?.focus(); };
  const text = task ? task.goal[locale] : goal ?? '';
  return (
    <div className="lesson-band-task" onKeyDown={open ? event => { if (event.key === 'Escape') { event.preventDefault(); shut(); } } : undefined}>
      {chip !== text && <p className="lesson-band-chip"><Prose text={chip}/></p>}
      <div className="lesson-band-words">
        {/* The whole goal on hover too, when a narrow band cuts it to one line. */}
        <p className="lesson-band-goal" id={goalId} title={text.replace(/\[([^\]]+)\]/g, '$1').replace(/[*`]/g, '')}><Line text={text}/></p>
        {task?.done && <p className="lesson-band-done"><span>{t.doneWhen}</span> <Line text={task.done[locale]}/></p>}
      </div>
      {task && task.steps.length > 0 && <>
        <button ref={toggle} type="button" className="trace-btn lesson-band-steps-btn" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(!open)}>
          <span>{words.steps}</span><ChevronDown size={18} strokeWidth={2.4} aria-hidden="true"/></button>
        <div className="lesson-band-steps" id={panelId} hidden={!open} role="region" aria-label={t.goalCard}>
          <ol>{task.steps.map((each, i) => <li key={i}><Line text={each[locale]}/></li>)}</ol>
          <p className="lesson-band-why"><strong>{t.cardWhy}</strong> <Line text={task.why[locale]}/></p>
          <button type="button" className="trace-btn lesson-band-steps-hide" onClick={shut}>{words.hide}</button>
        </div>
      </>}
    </div>
  );
}
