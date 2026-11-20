// The class page kit (P4·C, GPT's REQUEST 20 Nov 12:24, target picture gpt/t1-seed-course-1120 @ f0a4a327
// .impeccable/critique/P4C-target): the pieces of the page a class lands on after Create. A status band of the class's
// four parts with ONE next button, big section cards with their own labelled buttons, a pupil row with its parent part,
// detail rows with a Change button each, and the wizard's course card with its pay and teachers line.
// Staff screens: wrap in .kit-staff and the pieces turn pine. Amber is for what is still to do, red only for an error.
// Every word, picture and button comes in as a prop; the kit holds no copy and no data.
import { useId } from 'react';
import type { ReactNode } from 'react';
import { ChoiceCard } from './wizard';
import type { ChoiceCardProps } from './wizard';
import './classPage.css';

/* ------------------------------------------------------------------ status band */

export type BandState = 'done' | 'todo' | 'now';
export interface BandStep {
  key: string;
  name: string;
  /** One short line under the name ("12 lessons given", "1 of 2 linked"). */
  sub: string;
  state: BandState;
  /** The state for a screen reader ("done", "still to do"), so state is never colour alone. */
  stateLabel: string;
}
export interface StatusBandProps {
  /** The band's name for a screen reader ("This class"). */
  label: string;
  steps: readonly BandStep[];
  /** "1 thing left" / "All done"; shown over the next button. */
  left?: string;
  /** Tone of the left line: amber 'todo' (default) or green 'done' (GPT REQUEST 20:53). */
  leftTone?: 'todo' | 'done';
  /** The ONE main action of the page: a WizardButton (primary, big). */
  next?: ReactNode;
  /** The tick drawn in a done cell and the mark in a to-do cell. */
  doneIcon: ReactNode;
  todoIcon: ReactNode;
}
/** The class's parts in one row (tick or amber mark, name, sub line) and one next button. Phones: 2 x 2 and a full-width
 *  button under them. */
export function StatusBand({ label, steps, left, leftTone, next, doneIcon, todoIcon }: StatusBandProps) {
  return <section className="kit-cp-band" aria-label={label}>
    <ol className="kit-cp-band-steps">
      {steps.map((step) => <li key={step.key} className="kit-cp-band-step" data-state={step.state}>
        <span className="kit-cp-band-mark" aria-hidden="true">{step.state === 'done' ? doneIcon : todoIcon}</span>
        <span className="kit-cp-band-text">
          <span className="kit-cp-band-name">{step.name}<span className="kit-sr">, {step.stateLabel}</span></span>
          <span className="kit-cp-band-sub">{step.sub}</span>
        </span>
      </li>)}
    </ol>
    {(left || next) && <div className="kit-cp-band-next">
      {left && <p className="kit-cp-band-left" data-tone={leftTone}>{left}</p>}
      {next}
    </div>}
  </section>;
}

/* ------------------------------------------------------------------ section card */

export interface SectionCardProps {
  title: string;
  /** One short line under the title ("2 pupils · 1 parent linked"). */
  sub?: ReactNode;
  /** The card's own labelled buttons (WizardButtons), under the title. */
  actions?: ReactNode;
  children?: ReactNode;
  /** Heading level of the title; 2 by default. */
  level?: 2 | 3;
}
/** A big card with its heading, a sub line, its own buttons and its content. */
export function SectionCard({ title, sub, actions, children, level = 2 }: SectionCardProps) {
  const id = useId();
  const Heading = level === 3 ? 'h3' : 'h2';
  return <section className="kit-cp-card" aria-labelledby={id}>
    <header className="kit-cp-card-head">
      <Heading id={id} className="kit-cp-card-title">{title}</Heading>
      {sub && <p className="kit-cp-card-sub">{sub}</p>}
    </header>
    {actions && <div className="kit-cp-card-actions">{actions}</div>}
    {children}
  </section>;
}

/* ------------------------------------------------------------------ detail row */

export interface DetailRowProps {
  label: string;
  value: ReactNode;
  /** Its own Change button (a WizardButton, outline). */
  button?: ReactNode;
}
/** A label over its value, with the row's own Change button; rows are split by a line. */
export function DetailRow({ label, value, button }: DetailRowProps) {
  return <div className="kit-cp-detail">
    <dl className="kit-cp-detail-text"><dt>{label}</dt><dd>{value}</dd></dl>
    {button && <div className="kit-cp-detail-button">{button}</div>}
  </div>;
}

/* ------------------------------------------------------------------ pupil row */

export type PupilTone = 'fits' | 'todo';
export interface PupilRowProps {
  /** The letter in the round badge ("A"). */
  initial: string;
  name: string;
  /** "Username: demo.pupil.a" as two parts, so the username can be its own code-like run. */
  usernameLabel: string;
  username: string;
  /** The account state pill ("Signed in", "First password not used yet"). */
  state: { label: string; tone: PupilTone };
  /** The pupil's own button ("Show first password"). */
  action?: ReactNode;
  parent: {
    label: string;
    /** A linked parent: their name and email, and a pill ("Linked"). */
    linked?: { name: string; email?: string; chipLabel: string };
    /** No parent yet: what that means and what to do (amber). */
    missing?: { text: string; hint?: string };
    /** "Change parent" / "Link a parent". */
    button?: ReactNode;
  };
  /** Ring the row: the one the band's Next button leads to. */
  highlight?: boolean;
}
/** One pupil: badge, name, username, account state, its own button; under a line, its parent part. */
export function PupilRow({ initial, name, usernameLabel, username, state, action, parent, highlight }: PupilRowProps) {
  const id = useId();
  return <article className="kit-cp-pupil" aria-labelledby={id} data-highlight={highlight || undefined} data-missing={parent.missing ? '' : undefined}>
    <div className="kit-cp-pupil-head">
      <span className="kit-cp-pupil-badge" aria-hidden="true">{initial}</span>
      <span className="kit-cp-pupil-who">
        <span id={id} className="kit-cp-pupil-name">{name}</span>
        <span className="kit-cp-pupil-user">{usernameLabel} <span className="kit-cp-pupil-username">{username}</span></span>
      </span>
      <span className="kit-cp-pill" data-tone={state.tone}>{state.label}</span>
      {action && <span className="kit-cp-pupil-action">{action}</span>}
    </div>
    <div className="kit-cp-pupil-parent">
      <div className="kit-cp-parent-text">
        <p className="kit-cp-parent-label">{parent.label}</p>
        {parent.linked && <>
          <p className="kit-cp-parent-who">{parent.linked.email ? `${parent.linked.name} · ${parent.linked.email}` : parent.linked.name}</p>
          <span className="kit-cp-pill" data-tone="fits">{parent.linked.chipLabel}</span>
        </>}
        {parent.missing && <>
          <p className="kit-cp-parent-missing">{parent.missing.text}</p>
          {parent.missing.hint && <p className="kit-cp-parent-hint">{parent.missing.hint}</p>}
        </>}
      </div>
      {parent.button && <div className="kit-cp-parent-button">{parent.button}</div>}
    </div>
  </article>;
}

/* ------------------------------------------------------------------ course card (wizard step 1) */

export interface CourseCardProps extends ChoiceCardProps {
  /** "12 lessons". */
  count: string;
  /** Ready to teach: its pay and teachers line ("Pay: ฿500 / 90 min · 2 teachers"), with a tick. */
  ready?: { text: string; icon: ReactNode };
  /** Not ready: what is missing ("Pay and teachers not set up yet") and the button that fixes it. */
  missing?: { text: string; button: ReactNode };
}
/** The wizard's course card: a ChoiceCard with its lesson count and, under a line, its pay and teachers, or what is
 *  missing with a button. The button sits in the card but outside the card's own label, so pressing it never picks the
 *  course. */
export function CourseCard({ count, ready, missing, line, ...card }: CourseCardProps) {
  return <div className="kit-cp-course" data-missing={missing ? '' : undefined}>
    <ChoiceCard {...card} line={<>
      <span className="kit-cp-course-count">{count}</span>
      {line && <span className="kit-cp-course-line">{line}</span>}
      <span className="kit-cp-course-rule" aria-hidden="true" />
      {ready && <span className="kit-cp-course-ready"><span aria-hidden="true">{ready.icon}</span>{ready.text}</span>}
      {missing && <span className="kit-cp-course-missing">{missing.text}</span>}
    </>} />
    {missing && <div className="kit-cp-course-button">{missing.button}</div>}
  </div>;
}
