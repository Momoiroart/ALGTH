// The wizard kit (P4 + P4·B, Relief's 14 Nov 21:56 REQUEST): the pieces of a guided "make a class" flow for staff.
// A step rail that is the card's header, big choice cards and chips (no drop-downs), the four schedule mode cards, bold
// Back / Next with the next step's name, a plain summary with a Change link per row, a pay preview whose numbers come
// in from the pay rules, a clash warning that sits beside its cause, and a clear "done" screen.
// Every word and every picture comes in as a prop; the kit holds no copy, no icon set and no pay rate.
// Learned from the approved mocks (t1-wizard: mode cards, weekday pills, Previous / Proceed; w11-wizard: the rail as the
// card header, campus chips, course cards with a kicker, Save draft + status + a big Continue), GPT's `cw-*` screen and
// Relief's gate notes P4 aa3525ae / b8e9dcd0 (names never display:none, token type, control radius 14, dark-safe pills).
// The landing step reuses the lesson stepper's 420 ms elastic curve (03-motion-texture 1); rebuilt, no outside code.
import { createContext, useContext, useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';
import './wizard.css';

/* ------------------------------------------------------------------ step rail */

export type WizardStepState = 'done' | 'now' | 'ahead';
export interface WizardStep {
  key: string;
  /** The step's name ("Schedule"). */
  name: string;
  /** A short line under the name ("Days and times"); hidden on a narrow screen, still read by a screen reader. */
  sub?: string;
  state: WizardStepState;
  /** The state in words ("Done", "This step", "Not yet"), read with the name. */
  stateLabel: string;
}
export interface StepRailProps {
  /** The rail's name for a screen reader ("Steps to make a class"). */
  label: string;
  steps: readonly WizardStep[];
  /** Where you are, in words ("Step 2 of 4"): on the current step, or on its own line over the rail on a tablet or phone. */
  count: string;
  /** The tick in a done step's circle. */
  doneIcon: ReactNode;
  /** Given: a done step is a button that goes back to it. A step ahead is never a button (finish this one first). */
  onGo?: (key: string) => void;
}
/** The card's header: one cell per step, a numbered circle and the name. Done = a tick on a soft circle, now = a filled
 * circle that lands on the elastic curve and a bar under the cell, ahead = an outlined number. Up to 1024 px "Step 2
 * of 4" moves to its own line above the cells (read once: the copy on the step stays for a screen reader, the line
 * above is hidden from it); under 760 px the cells go two by two with every name on screen. */
export function StepRail({ label, steps, count, doneIcon, onGo }: StepRailProps) {
  return <nav className="kit-wz-rail" aria-label={label}>
    <p className="kit-wz-rail-count" aria-hidden="true">{count}</p>
    <ol className="kit-wz-steps" style={{ ['--kit-wz-count' as string]: steps.length }}>
      {steps.map((step, index) => {
        const inner = <>
          <span className="kit-wz-dot" aria-hidden="true">{step.state === 'done' ? doneIcon : index + 1}</span>
          <span className="kit-wz-step-text">
            {step.state === 'now' && <span className="kit-wz-count">{count}</span>}
            <span className="kit-wz-step-name">{step.name}</span>
            {step.sub && <span className="kit-wz-step-sub">{step.sub}</span>}
            <span className="kit-sr">{step.stateLabel}</span>
          </span>
        </>;
        return <li className="kit-wz-step" key={step.key} data-state={step.state} aria-current={step.state === 'now' ? 'step' : undefined}>
          {step.state === 'done' && onGo
            ? <button type="button" className="kit-wz-step-go" onClick={() => onGo(step.key)}>{inner}</button>
            : <span className="kit-wz-step-go">{inner}</span>}
        </li>;
      })}
    </ol>
  </nav>;
}

/* ------------------------------------------------------------------ choices */

interface GroupState { name: string; multiple: boolean; tick: ReactNode; invalid: boolean; describedBy?: string }
const GroupContext = createContext<GroupState | null>(null);
function useGroup(piece: string): GroupState {
  const group = useContext(GroupContext);
  if (!group) throw new Error(`${piece} sits inside a ChoiceGroup`);
  return group;
}

export type ChoiceLayout = 'chips' | 'cards' | 'modes';
export interface ChoiceGroupProps {
  /** The question, as a visible legend ("Which campus?"). */
  legend: ReactNode;
  /** The field name the choices share. */
  name: string;
  /** Pick one (radio) or many (checkbox, e.g. weekdays). */
  multiple?: boolean;
  layout: ChoiceLayout;
  /** The tick on a picked chip or card, so a pick is never shown by colour alone. */
  tick: ReactNode;
  /** A line under the legend that helps ("Pick every day the class meets"). */
  hint?: ReactNode;
  /** When this choice is the cause of a problem (no meetings, a clash): the choices are marked invalid and read the
   * problem's id. Put the problem (a ClashWarning or a line) right after the group, beside its cause. */
  invalid?: boolean;
  problemId?: string;
  /** A short problem the group owns ("Pick at least one day"), shown under the choices while `invalid`, with a
   * picture first; the choices read it. A bigger problem with a way out is a ClashWarning instead. */
  problem?: ReactNode;
  children: ReactNode;
}
/** A fieldset with its question as the legend: chips in a wrapping row, cards in a grid, or the four mode cards. */
export function ChoiceGroup({ legend, name, multiple = false, layout, tick, hint, invalid = false, problemId, problem, children }: ChoiceGroupProps) {
  const hintId = useId();
  const ownProblemId = useId();
  const problemRef = problem ? problemId ?? ownProblemId : problemId;
  const describedBy = [hint ? hintId : '', invalid && problemRef ? problemRef : ''].filter(Boolean).join(' ') || undefined;
  return <fieldset className="kit-wz-group" data-invalid={invalid || undefined}>
    <legend className="kit-wz-legend">{legend}</legend>
    {hint && <p className="kit-wz-hint" id={hintId}>{hint}</p>}
    <GroupContext.Provider value={{ name, multiple, tick, invalid, describedBy }}>
      <div className="kit-wz-options" data-layout={layout}>{children}</div>
    </GroupContext.Provider>
    {invalid && problem && <p className="kit-wz-problem" id={problemRef}>{problem}</p>}
  </fieldset>;
}

interface ChoiceInputProps { value: string; checked: boolean; onChange: (value: string, checked: boolean) => void; disabled?: boolean }
function ChoiceInput({ value, checked, onChange, disabled, group }: ChoiceInputProps & { group: GroupState }) {
  return <input className="kit-wz-input" type={group.multiple ? 'checkbox' : 'radio'} name={group.name} value={value} checked={checked}
    disabled={disabled} aria-invalid={group.invalid || undefined} aria-describedby={group.describedBy}
    onChange={event => onChange(value, event.currentTarget.checked)}/>;
}

export interface ChoiceChipProps extends ChoiceInputProps {
  /** The chip's words ("Samyan", "Sat"). */
  label: string;
  /** The full name for a screen reader when the chip is short ("Saturday"). */
  fullLabel?: string;
}
/** A pill to pick: campuses, weekdays, lengths. 44 px tall; picked = filled with a tick. */
export function ChoiceChip({ label, fullLabel, ...input }: ChoiceChipProps) {
  const group = useGroup('ChoiceChip');
  return <label className="kit-wz-chip">
    <ChoiceInput {...input} group={group}/>
    {input.checked && <span className="kit-wz-tick" aria-hidden="true">{group.tick}</span>}
    {fullLabel ? <><span aria-hidden="true">{label}</span><span className="kit-sr">{fullLabel}</span></> : <span>{label}</span>}
  </label>;
}

export type KickerTone = 'primary' | 'fits' | 'look' | 'saved';
export interface ChoiceCardProps extends ChoiceInputProps {
  /** A small pill above the title ("HKICO"), with its tone. Tones are paired for light and dark. */
  kicker?: string;
  kickerTone?: KickerTone;
  title: string;
  /** One or two plain lines ("Ages 8-12. Scratch games and maths."). */
  line?: ReactNode;
}
/** A big card to pick one thing (a course): kicker, title, a line; picked = a pine edge, a soft fill and a tick. */
export function ChoiceCard({ kicker, kickerTone = 'primary', title, line, ...input }: ChoiceCardProps) {
  const group = useGroup('ChoiceCard');
  return <label className="kit-wz-card">
    <ChoiceInput {...input} group={group}/>
    {input.checked && <span className="kit-wz-tick" aria-hidden="true">{group.tick}</span>}
    {kicker && <span className="kit-wz-kicker" data-tone={kickerTone}>{kicker}</span>}
    <span className="kit-wz-card-title">{title}</span>
    {line && <span className="kit-wz-card-line">{line}</span>}
  </label>;
}

export type ScheduleMode = 'weekly' | 'oneDay' | 'intensive' | 'flexible';
export interface ModeCardProps extends Omit<ChoiceInputProps, 'value'> {
  mode: ScheduleMode;
  /** The mode's own picture (a calendar, a sun, a flame, a person). */
  icon: ReactNode;
  kicker?: string;
  kickerTone?: KickerTone;
  /** "Weekly", "One day", "Intensive", "Flexible": plain words, never "cadence" or "bootcamp". */
  title: string;
  /** What it is for ("The same day and time each week; skips days off."). */
  line: ReactNode;
  /** A worked example in bold ("e.g. 180 min a day"). */
  example?: ReactNode;
}
/** One of the four schedule modes (P4·B), a choice card with its picture and an example; four across on a PC, two by
 * two on a tablet or a small laptop, one per row on a phone. */
export function ModeCard({ mode, icon, kicker, kickerTone = 'primary', title, line, example, ...input }: ModeCardProps) {
  const group = useGroup('ModeCard');
  return <label className="kit-wz-card" data-mode={mode}>
    <ChoiceInput {...input} value={mode} group={group}/>
    {input.checked && <span className="kit-wz-tick" aria-hidden="true">{group.tick}</span>}
    <span className="kit-wz-mode-icon" aria-hidden="true">{icon}</span>
    {kicker && <span className="kit-wz-kicker" data-tone={kickerTone}>{kicker}</span>}
    <span className="kit-wz-card-title">{title}</span>
    <span className="kit-wz-card-line">{line}</span>
    {example && <span className="kit-wz-card-example">{example}</span>}
  </label>;
}

/* ------------------------------------------------------------------ buttons and the footer */

export type WizardButtonVariant = 'primary' | 'outline' | 'quiet';
export interface WizardButtonProps {
  variant: WizardButtonVariant;
  children: ReactNode;
  /** A picture before the words (save, back, add). */
  icon?: ReactNode;
  /** A picture after the words (the Next arrow). */
  iconAfter?: ReactNode;
  /** Taller, for the one main action of a screen. */
  big?: boolean;
  type?: 'button' | 'submit';
  disabled?: boolean;
  /** Working (saving, making the class): the button says so and cannot be pressed twice. */
  busy?: boolean;
  onClick?: () => void;
  /** A link instead of a button (e.g. "Open the class"). */
  href?: string;
}
/** A bold button: pine with white words (one per screen), an outlined one, or a quiet one in pine words. 44 px or
 * taller, control radius 14, token type. */
export function WizardButton({ variant, children, icon, iconAfter, big, type = 'button', disabled, busy, onClick, href }: WizardButtonProps) {
  const inner = <>
    {icon && <span className="kit-wz-btn-icon" aria-hidden="true">{icon}</span>}
    <span>{children}</span>
    {iconAfter && <span className="kit-wz-btn-icon" aria-hidden="true">{iconAfter}</span>}
  </>;
  if (href) return <a className="kit-wz-btn" data-variant={variant} data-big={big || undefined} href={href}>{inner}</a>;
  return <button className="kit-wz-btn" data-variant={variant} data-big={big || undefined} type={type}
    disabled={disabled || busy} aria-busy={busy || undefined} onClick={onClick}>{inner}</button>;
}

export interface WizardNavProps {
  /** Back to the step before, named ("Back: Course & campus"); none on step 1. */
  back?: ReactNode;
  /** The one main action, named for where it goes ("Next: Teacher"). */
  next: ReactNode;
  /** "Save draft" (left). */
  save?: ReactNode;
  /** What is done and what is missing, in words with a picture ("Step 1 is filled in"); read out when it changes. */
  status?: ReactNode;
  /** 'missing' when the status says what is still needed ("Pick at least one day"): the look tone, not the done green. */
  statusTone?: 'ok' | 'missing';
  /** Stays at the foot of the screen while the step scrolls (the page scrolls, never an inner box). */
  sticky?: boolean;
}
/** The card's footer: Save draft and the status on the left, Back and Next on the right. On a phone Back sits over Next,
 * each the full width, under the status. Set `--kit-wz-nav-bottom` to sit above a bottom tab bar. */
export function WizardNav({ back, next, save, status, statusTone = 'ok', sticky }: WizardNavProps) {
  return <div className="kit-wz-nav" data-sticky={sticky || undefined}>
    {(save || status) && <div className="kit-wz-nav-side">
      {save}
      <p className="kit-wz-status" role="status" data-tone={statusTone === 'missing' ? 'missing' : undefined}>{status}</p>
    </div>}
    <div className="kit-wz-nav-main">{back}{next}</div>
  </div>;
}

export interface WizardFrameProps {
  /** The StepRail: the card's header. */
  rail: ReactNode;
  /** The step's questions (ChoiceGroups, a SummaryPanel...). */
  children: ReactNode;
  /** The WizardNav: the card's footer. */
  nav: ReactNode;
}
/** The one card a step lives in (w11-wizard): the rail on top, the step's questions, the footer at the foot. */
export function WizardFrame({ rail, children, nav }: WizardFrameProps) {
  return <div className="kit-wz-frame">
    {rail}
    <div className="kit-wz-body">{children}</div>
    {nav}
  </div>;
}

/* ------------------------------------------------------------------ summary, pay, clash, done */

export interface SummaryRow {
  key: string;
  /** "Schedule". */
  label: string;
  /** The answer in plain words; a list (weekdays, days off) shows as small pills. */
  value: ReactNode | readonly string[];
  /** A line under the answer ("Skips 2 days off: 5 Dec, 10 Dec"). */
  note?: ReactNode;
  /** The Change link's words ("Change") and its full name ("Change the schedule"). */
  editLabel?: string;
  editName?: string;
  onEdit?: () => void;
}
export interface SummaryPanelProps {
  /** "Check before you make the class". */
  title: string;
  rows: readonly SummaryRow[];
  /** The picture on each Change link (a pencil). */
  editIcon?: ReactNode;
  /** The heading level that fits the page (3 by default). */
  level?: 2 | 3 | 4;
}
/** Every answer in plain words, one row each, with a Change link back to its step: what is about to be made. */
export function SummaryPanel({ title, rows, editIcon, level = 3 }: SummaryPanelProps) {
  const id = useId();
  const Heading = `h${level}` as 'h3';
  return <section className="kit-wz-summary" aria-labelledby={id}>
    <Heading className="kit-wz-title" id={id}>{title}</Heading>
    <dl className="kit-wz-sum-list">
      {rows.map(row => <div className="kit-wz-sum-row" key={row.key}>
        <dt className="kit-wz-sum-label">{row.label}</dt>
        <dd className="kit-wz-sum-value">
          {isList(row.value)
            ? <ul className="kit-wz-pills">{row.value.map(item => <li key={item}>{item}</li>)}</ul>
            : row.value}
          {row.note && <span className="kit-wz-sum-note">{row.note}</span>}
        </dd>
        {row.onEdit && row.editLabel && <dd className="kit-wz-sum-edit">
          <button type="button" className="kit-wz-btn" data-variant="quiet" aria-label={row.editName} onClick={row.onEdit}>
            {editIcon && <span className="kit-wz-btn-icon" aria-hidden="true">{editIcon}</span>}<span>{row.editLabel}</span>
          </button>
        </dd>}
      </div>)}
    </dl>
  </section>;
}
function isList(value: SummaryRow['value']): value is readonly string[] { return Array.isArray(value); }

export interface PayLine {
  key: string;
  /** "Teacher: 12 meetings x 90 min". */
  label: string;
  /** The amount already worked out from the pay rules and written for the reader ("฿ 10,800"). */
  amount: string;
  note?: string;
}
export interface PayPreviewProps {
  title: string;
  lines: readonly PayLine[];
  total?: { label: string; amount: string };
  /** Where the numbers come from, in words ("From the pay rules of 1 Jun 2026"). */
  source: ReactNode;
  /** When there is no rule for this teacher or course: what to do, in words (an icon may lead it). Then no number shows
   * at all, and neither does the source line. */
  missing?: ReactNode;
  icon?: ReactNode;
}
/** The pay this class will cost, line by line with a total, and the rule it comes from. The kit never works out a rate:
 * the numbers come in written, and with no rule it says so instead of showing a number. */
export function PayPreview({ title, lines, total, source, missing, icon }: PayPreviewProps) {
  const id = useId();
  return <section className="kit-wz-pay" aria-labelledby={id}>
    <h3 className="kit-wz-title" id={id}>{icon && <span className="kit-wz-btn-icon" aria-hidden="true">{icon}</span>}{title}</h3>
    {missing
      ? <p className="kit-wz-pay-missing">{missing}</p>
      : <dl className="kit-wz-pay-list">
        {lines.map(line => <div className="kit-wz-pay-row" key={line.key}>
          <dt>{line.label}{line.note && <span className="kit-wz-sum-note">{line.note}</span>}</dt>
          <dd className="kit-wz-amount">{line.amount}</dd>
        </div>)}
        {total && <div className="kit-wz-pay-row" data-total="">
          <dt>{total.label}</dt>
          <dd className="kit-wz-amount">{total.amount}</dd>
        </div>}
      </dl>}
    {!missing && <p className="kit-wz-pay-source">{source}</p>}
  </section>;
}

export interface ClashWarningProps {
  /** Give the same id to the cause's ChoiceGroup `problemId`, so the cause reads this warning. */
  id: string;
  /** What is wrong, plainly ("Room 3 is taken"). */
  title: string;
  /** Which meeting ("Sat 22 Nov, 10:00 to 11:30"). */
  meeting: ReactNode;
  /** What it meets ("Scratch B is in Room 3 then"). */
  cause: ReactNode;
  /** The way out, as a button or link ("Pick another room"). */
  fix?: ReactNode;
  icon: ReactNode;
}
/** A clash, right beside the choice that causes it: what clashes, on which meeting, with what, and the way out. Never
 * "see the notes above". */
export function ClashWarning({ id, title, meeting, cause, fix, icon }: ClashWarningProps) {
  return <div className="kit-wz-clash" id={id} role="alert">
    <span className="kit-wz-clash-icon" aria-hidden="true">{icon}</span>
    <div className="kit-wz-clash-body">
      <p className="kit-wz-clash-title">{title}</p>
      <p className="kit-wz-clash-line">{meeting}</p>
      <p className="kit-wz-clash-line">{cause}</p>
      {fix && <div className="kit-wz-clash-fix">{fix}</div>}
    </div>
  </div>;
}

export interface ConfirmationProps {
  /** The badge picture (a tick). */
  icon: ReactNode;
  /** "Class made". */
  title: string;
  /** What happened, in one line ("Scratch Explorer, Samyan, Saturdays 10:00. 12 meetings."). */
  line: ReactNode;
  /** What was made, e.g. a short SummaryPanel or the class name. */
  details?: ReactNode;
  /** The next steps: the big "Add pupils" first, then the others. */
  actions: ReactNode;
  /** Move focus to the heading when the screen shows (on by default), so a keyboard or screen reader user lands on it. */
  focusOnShow?: boolean;
}
/** The done screen: a badge that lands on the elastic curve, the heading (focused), what was made and what to do next. */
export function Confirmation({ icon, title, line, details, actions, focusOnShow = true }: ConfirmationProps) {
  const id = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (focusOnShow) heading.current?.focus({ preventScroll: false }); }, [focusOnShow]);
  return <section className="kit-wz-done" aria-labelledby={id}>
    <span className="kit-wz-done-badge" aria-hidden="true">{icon}</span>
    <h2 className="kit-wz-done-title" id={id} ref={heading} tabIndex={-1}>{title}</h2>
    <p className="kit-wz-done-line">{line}</p>
    {details && <div className="kit-wz-done-details">{details}</div>}
    <div className="kit-wz-done-actions">{actions}</div>
  </section>;
}
