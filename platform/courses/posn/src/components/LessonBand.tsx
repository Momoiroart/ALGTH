// REWORK (the Owner 30 Oct 20:42, design brief 4): the lesson's task card, over the work. REWORK + master mix (Relief 31 Oct
// 07:02, the Owner: "everthings is spot on on one scroll"): the card is always open, nothing in it is cut. The lesson's topic
// first, then the chip and the goal (the largest words on the page), the task's 1-3 steps in a row, each ticked once it is
// done, and Done when (a fix step's "Should show ... Now ..." line joins it, portalled in by CodeTask). In place of Look
// here, the part of the page the task is about rings once for 2 s when the step opens (the old card's ring,
// data-look-ring). The buttons (Hint, Run, Check, Next) are the player's and CodeTask's own, in the action row under the
// work (lesson-rework.css). Only the REWORK layout renders this.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, Lightbulb } from 'lucide-react';
import { Prose } from './Prose.tsx';
import { keepMai } from './HintBody.tsx';
import { LOOK_HOLD_MS, taskParts } from './TaskCard.tsx';
import type { PyCopy } from '../pysteps/copy.ts';
import type { PyLook, PyTask } from '../pysteps/types.ts';
import type { Copy, Locale } from '../types.ts';
import { reworkCopy } from '../lessonReworkCopy.ts';

const Line = ({ text }: { text: string }) => <>{taskParts(keepMai(text)).map((part, i) => (/^\[.+\]$/.test(part)
  ? <span key={i} className="py-key">{part.slice(1, -1)}</span> : <Prose key={i} text={part}/>))}</>;

/** When the ring starts after a step opens (the page settles first), and how long a missing target is looked for. */
const RING_AFTER_MS = 450;
const RING_SEEK_MS = 1500;
// The phone's sticky action row (and its home bar) a ringed target keeps clear of.
const RING_FOOT_PX = 96;

/** The band's one Hint: a quiet button; its text opens by the work (Esc or the button shuts it). */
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

/** What the child has done on the step so far, for the steps' ticks. */
export interface StepProgress {
  /** A code step (its steps without a button key are done once a later one is). */
  code: boolean;
  /** Run pressed on this step (a code step). */
  ran: boolean;
  /** An answer picked or typed (a choice or typed step), so Check can go. */
  ready: boolean;
  /** The step is right. */
  passed: boolean;
}

const RUN_KEYS = new Set(['Run', 'รัน']);
const CHECK_KEYS = new Set(['Check', 'ตรวจคำตอบ']);

/** Which of a task's steps are done: all once the step is right; one that says [Check] only then; one that says [Run] once
 *  run; any other once a later one is done, or (a choice or typed step) once an answer is in. */
export function stepTicks(steps: readonly string[], { code, ran, ready, passed }: StepProgress): boolean[] {
  if (passed) return steps.map(() => true);
  const keys = steps.map(text => taskParts(text).filter(part => /^\[.+\]$/.test(part)).map(part => part.slice(1, -1)));
  const done: boolean[] = [];
  for (let i = steps.length - 1; i >= 0; i -= 1) {
    const own = keys[i]!;
    const later = done.some(Boolean);
    done.unshift(own.some(key => CHECK_KEYS.has(key)) ? false : own.some(key => RUN_KEYS.has(key)) ? ran : later || (!code && ready));
  }
  return done;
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
  /** The lesson's topic, the card's first line (absent: no topic line). */
  topic?: Copy;
  /** For the steps' ticks (absent: no step is ticked). */
  progress?: StepProgress;
  /** Where CodeTask puts a fix step's "Should show ... Now ..." line, beside Done when. */
  onGoalSlot?: (slot: HTMLDivElement | null) => void;
}

export function LessonBand({ locale, t, task, chip, goal, goalId, find, topic, progress, onGoalSlot }: LessonBandProps) {
  const words = reworkCopy[locale];
  const findRef = useRef(find); findRef.current = find;
  const rootRef = useRef<HTMLDivElement>(null);
  // The ring, once per step (the card is keyed by the step): the target is looked for until it is there (a lazy editor).
  useEffect(() => {
    const look = task?.look;
    if (!look) return;
    let target: HTMLElement | null = null; let off: ReturnType<typeof setTimeout> | null = null;
    const started = Date.now();
    const seek = () => {
      target = findRef.current?.(look) ?? null;
      if (!target) { if (Date.now() - started < RING_SEEK_MS) off = setTimeout(seek, 250); return; }
      target.setAttribute('data-look-ring', '');
      // Look here (Relief 31 Oct 07:02, motion): a target off the screen comes into view. Only the page scrolls, never the
      // one-screen player (scrollIntoView would scroll its hidden overflow too). REVISE must 4 (Relief 31 Oct 09:04: a phone
      // loaded about 1000 px down): the page moves only as far as brings the target in, clear of a sticky foot, never past
      // the target's top, so the card above it stays near.
      const box = target.getBoundingClientRect();
      if (box.top < 0 || box.bottom > window.innerHeight) {
        const calm = document.documentElement.dataset.motion === 'calm' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        let by = box.top < 0 ? box.top - 16 : Math.min(box.top - 16, box.bottom - (window.innerHeight - RING_FOOT_PX));
        // Round 2 (Relief 31 Oct 09:48, a phone loaded 452 px down, the question off the top): never lifts the task card off the top.
        const card = rootRef.current?.closest('.lesson-card')?.getBoundingClientRect();
        if (card && by > 0) by = Math.min(by, Math.max(0, card.top - 8));
        if (by) window.scrollBy({ top: by, behavior: calm ? 'auto' : 'smooth' });
      }
      off = setTimeout(() => { target?.removeAttribute('data-look-ring'); target = null; }, LOOK_HOLD_MS);
    };
    off = setTimeout(seek, RING_AFTER_MS);
    return () => { if (off) clearTimeout(off); target?.removeAttribute('data-look-ring'); };
  }, [task?.look]);
  const text = task ? task.goal[locale] : goal ?? '';
  const steps = task ? task.steps.map(each => each[locale]) : [];
  const ticks = progress ? stepTicks(steps, progress) : steps.map(() => false);
  return (
    <div className="lesson-band-task" ref={rootRef}>
      {topic && <p className="lesson-card-topic"><span className="trace-sr">{words.lesson}: </span>{topic[locale]}</p>}
      <div className="lesson-card-head">
        {chip !== text && <p className="lesson-band-chip"><Prose text={chip}/></p>}
        <p className="lesson-band-goal" id={goalId}><Line text={text}/></p>
      </div>
      {steps.length > 0 && <ol className="lesson-card-steps" aria-label={words.steps}>
        {steps.map((each, i) => <li key={i} data-done={ticks[i] || undefined}>
          <span className="lesson-card-num" aria-hidden="true">{ticks[i] ? <Check size={16} strokeWidth={3} key="tick"/> : i + 1}</span>
          <span className="lesson-card-step"><Line text={each}/>{ticks[i] && <span className="trace-sr"> ({words.stepDone})</span>}</span>
        </li>)}
      </ol>}
      {(task?.done || onGoalSlot) && <div className="lesson-card-done">
        {task?.done && <p className="lesson-band-done"><span>{t.doneWhen}</span> <Line text={task.done[locale]}/></p>}
        {onGoalSlot && <div className="lesson-card-goal-slot" ref={onGoalSlot}/>}
      </div>}
      {/* Why this task is read out, not drawn: the card stays short so the code and the stage keep the room. */}
      {task && <p className="lesson-band-why trace-sr">{t.cardWhy} <Line text={task.why[locale]}/></p>}
    </div>
  );
}
