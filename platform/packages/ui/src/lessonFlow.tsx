// The lesson flow kit (P1, the Owner's 13 Nov GO): the three pieces every step of a lesson screen shares.
// One job per step: a heading that says where the learner is, a task card that says what to do, and a dock that holds
// the one main button in the same place on every step. Every word comes in as a prop; the kit holds no copy.
import { Fragment, type ButtonHTMLAttributes, type ReactNode, type Ref } from 'react';
import './lesson-flow.css';

export interface PhrasesProps {
  /** A line of words. Thai writes its phrases with a space between them, so each phrase stays whole on one line. */
  text: string;
}
/** R4 (Relief 18 Nov 12:48): a Thai line wraps only at the spaces between its phrases, never inside a word ("บทเรียน"
    split in two). Each phrase is one unbroken run; the spaces between them stay ordinary break points. The same idea as
    the sign-in door titles, for any line of text. */
export function Phrases({ text }: PhrasesProps) {
  if (!text.includes(' ')) return <span className="lf-phrase">{text}</span>;
  const all = text.split(' ');
  return <>{all.map((phrase, index) => <Fragment key={index}><span className="lf-phrase">{phrase}</span>{index < all.length - 1 ? ' ' : null}</Fragment>)}</>;
}

export interface StepHeadingProps {
  id?: string;
  /** "Step 2 of 5", in words. */
  count: string;
  /** The step's name, in words. */
  name: ReactNode;
  /** Focus lands here when a step opens, so a keyboard or screen reader starts at the top of the new step. */
  headingRef?: Ref<HTMLHeadingElement>;
}
export function StepHeading({ id, count, name, headingRef }: StepHeadingProps) {
  return <h2 className="lf-step" id={id} ref={headingRef} tabIndex={-1}>
    <span className="lf-step-count">{count}</span>
    <span className="lf-step-name">{name}</span>
  </h2>;
}

export interface TaskBriefPart { label: string; text: ReactNode }
export interface TaskBriefProps {
  id: string;
  /** The label of the task itself ("What to do"). */
  label: string;
  /** The task: two short sentences at most, read in about five seconds. */
  task: ReactNode;
  /** The other parts (you have, done when, how to check, you learn). They sit under the task and never push it away. */
  parts: readonly TaskBriefPart[];
  /** A line between the task and its parts (a difficulty note, a source line). */
  children?: ReactNode;
}
export function TaskBrief({ id, label, task, parts, children }: TaskBriefProps) {
  return <section className="lf-brief" aria-labelledby={`${id}-label`}>
    <p className="lf-brief-label" id={`${id}-label`}>{label}</p>
    <div className="lf-brief-do">{task}</div>
    {children}
    {parts.length > 0 && <TaskParts parts={parts}/>}
  </section>;
}

export interface TaskPartsProps {
  /** The parts of a task (you have, done when, how to check, you learn), each a term and its text. */
  parts: readonly TaskBriefPart[];
}
/** The task card's parts on their own. A full test (Relief 18 Nov 12:48, R1) shows its question, then the choices, then
    these same parts, so the first choice starts in the first screen; a lesson keeps them inside its TaskBrief. */
export function TaskParts({ parts }: TaskPartsProps) {
  return <dl className="lf-brief-parts">
    {parts.map(part => <div className="lf-brief-part" key={part.label}><dt>{part.label}</dt><dd>{part.text}</dd></div>)}
  </dl>;
}

export interface DockButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** The one main button of the screen: 48 px high, marked data-main-action. A dock holds one at a time. */
  main?: boolean;
  /** A picture next to the words. A dock button always has words. */
  icon?: ReactNode;
  iconEnd?: ReactNode;
  buttonRef?: Ref<HTMLButtonElement>;
}
export function DockButton({ main, icon, iconEnd, buttonRef, children, className, ...rest }: DockButtonProps) {
  const name = `${main ? 'lf-btn lf-btn-main' : 'lf-btn'}${className ? ` ${className}` : ''}`;
  return <button type="button" {...rest} ref={buttonRef} className={name} data-main-action={main ? '' : undefined}>
    {icon && <span className="lf-btn-icon" aria-hidden="true">{icon}</span>}
    <span className="lf-btn-label">{children}</span>
    {iconEnd && <span className="lf-btn-icon" aria-hidden="true">{iconEnd}</span>}
  </button>;
}

export interface ActionDockProps {
  /** The dock's name for a screen reader. */
  label: string;
  /** The quiet actions on the left: go back, ask for a hint. */
  side?: ReactNode;
  /** One short line next to the main button: what is happening, or what to do first. Read out when it changes. */
  status?: ReactNode;
  /** The status line's id, so the main button can point at it (aria-describedby) when it is locked. */
  statusId?: string;
  /** The main action (none while the step's own controls are loading). */
  children?: ReactNode;
}
export function ActionDock({ label, side, status, statusId, children }: ActionDockProps) {
  return <div className="lf-dock" role="group" aria-label={label}>
    <div className="lf-dock-side">{side}</div>
    <p className="lf-dock-status" id={statusId} role="status">{status}</p>
    <div className="lf-dock-main">{children}</div>
  </div>;
}
