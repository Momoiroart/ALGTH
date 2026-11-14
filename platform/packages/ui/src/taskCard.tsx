// Task card (P1 task zone, Owner rule 18): Do / You have / Done when / Check / You'll learn, each with its own coloured
// chip so a child finds "what do I do" at a glance. All parts open at once: no accordion to hunt through.
// Every word comes in as a prop; the kit holds no copy.
import type { CSSProperties, ReactNode } from 'react';
import './kit-base.css';
import './task-card.css';

export type TaskPartKind = 'do' | 'have' | 'done' | 'check' | 'learn';
export interface TaskPart { kind: TaskPartKind; label: string; text: ReactNode }
export interface TaskCardProps {
  id: string;
  /** A small pill over the title ("Task 2"). */
  pill?: ReactNode;
  title: ReactNode;
  /** One line under the title (the story beat). */
  intro?: ReactNode;
  parts: readonly TaskPart[];
  /** True once the "Done when" goal is met: its chip gets a tick that springs in. */
  met?: boolean;
  /** Words a screen reader adds to the "Done when" line once it is met ("done"). */
  metWord?: string;
  /** The answer area under the parts. */
  children?: ReactNode;
}
const tick = <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;

/** The "Do" part comes first and reads largest; the other four follow in the order given. The parts unfurl one after
 *  another when the task opens (35 ms apart, at most six in the wave); calm: all at once. */
export function TaskCard({ id, pill, title, intro, parts, met, metWord, children }: TaskCardProps) {
  const ordered = [...parts.filter(part => part.kind === 'do'), ...parts.filter(part => part.kind !== 'do')];
  return <article className="kit-task" aria-labelledby={`${id}-title`}>
    <header className="kit-task-head">
      {pill && <p className="kit-task-pill">{pill}</p>}
      <h3 className="kit-task-title" id={`${id}-title`}>{title}</h3>
      {intro && <p className="kit-task-intro">{intro}</p>}
    </header>
    <dl className="kit-task-parts">
      {ordered.map((part, index) => {
        const done = part.kind === 'done' && met;
        return <div className="kit-task-part" data-kind={part.kind} data-met={done ? '' : undefined} style={{ '--i': Math.min(index, 5) } as CSSProperties} key={part.kind}>
          <dt className="kit-task-chip">{done && <span className="kit-task-tick" aria-hidden="true">{tick}</span>}{part.label}</dt>
          <dd className="kit-task-text">{part.text}{done && metWord && <span className="kit-sr">{metWord}</span>}</dd>
        </div>;
      })}
    </dl>
    {children && <div className="kit-task-answer">{children}</div>}
  </article>;
}
