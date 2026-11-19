// The wizard kit (P4 + P4·B, Relief's 14 Nov 21:56 REQUEST): the pieces of a guided "make a class" flow for staff.
// A step rail that is the card's header, big choice cards and chips (no drop-downs), the four schedule mode cards, bold
// Back / Next with the next step's name, a plain summary with a Change link per row, a pay preview whose numbers come
// in from the pay rules, a clash warning that sits beside its cause, and a clear "done" screen.
// Every word and every picture comes in as a prop; the kit holds no copy, no icon set and no pay rate.
// Learned from the approved mocks (t1-wizard: mode cards, weekday pills, Previous / Proceed; w11-wizard: the rail as the
// card header, campus chips, course cards with a kicker, Save draft + status + a big Continue), GPT's `cw-*` screen and
// Relief's gate notes P4 aa3525ae / b8e9dcd0 (names never display:none, token type, control radius 14, dark-safe pills).
// The landing step reuses the lesson stepper's 420 ms elastic curve (03-motion-texture 1); rebuilt, no outside code.
import { createContext, useContext, useEffect, useId, useRef, useState } from 'react';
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
  /** While the class is being made: the done steps stay buttons on screen but cannot be pressed (gate P4 kit 1). */
  disabled?: boolean;
}
/** The card's header: one cell per step, a numbered circle and the name. Done = a tick on a soft circle, now = a filled
 * circle that lands on the elastic curve and a bar under the cell, ahead = an outlined number. Up to 1024 px "Step 2
 * of 4" moves to its own line above the cells (read once: the copy on the step stays for a screen reader, the line
 * above is hidden from it); under 760 px the cells go two by two with every name on screen. */
export function StepRail({ label, steps, count, doneIcon, onGo, disabled }: StepRailProps) {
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
            ? <button type="button" className="kit-wz-step-go" disabled={disabled} onClick={() => onGo(step.key)}>{inner}</button>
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
  // The group's own problem line always has its own id, so it never shares one with an outside ClashWarning that
  // `problemId` names (gate P4 kit 9); the choices read both.
  const ownProblemId = useId();
  const describedBy = [hint ? hintId : '', invalid && problem ? ownProblemId : '', invalid && problemId ? problemId : '']
    .filter(Boolean).join(' ') || undefined;
  return <fieldset className="kit-wz-group" data-invalid={invalid || undefined}>
    <legend className="kit-wz-legend">{legend}</legend>
    {hint && <p className="kit-wz-hint" id={hintId}>{hint}</p>}
    <GroupContext.Provider value={{ name, multiple, tick, invalid, describedBy }}>
      <div className="kit-wz-options" data-layout={layout}>{children}</div>
    </GroupContext.Provider>
    {invalid && problem && <p className="kit-wz-problem" id={ownProblemId}>{problem}</p>}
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
  // Busy keeps the button in the tab order (aria-disabled, never native disabled), so focus stays on it while the class is
  // being made instead of dropping to the page (gate P4 kit 4). A press while busy or disabled does nothing.
  const blocked = Boolean(disabled || busy);
  const press = blocked ? undefined : onClick;
  if (href) {
    // A link cannot be disabled natively: while blocked it loses its href and says so (gate P4 kit 9).
    if (blocked) return <a className="kit-wz-btn" data-variant={variant} data-big={big || undefined} role="link" tabIndex={0}
      aria-disabled="true" aria-busy={busy || undefined}>{inner}</a>;
    return <a className="kit-wz-btn" data-variant={variant} data-big={big || undefined} href={href} onClick={press}>{inner}</a>;
  }
  return <button className="kit-wz-btn" data-variant={variant} data-big={big || undefined} type={busy ? 'button' : type}
    disabled={(disabled && !busy) || undefined} aria-disabled={busy || undefined} aria-busy={busy || undefined}
    onClick={press}>{inner}</button>;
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
  /** 'missing' when the status says what is still needed ("Pick at least one day"): the look tone, not the done green.
   * 'busy' while the class is being made ("Making the class…"): plain ink, read out like the others. */
  statusTone?: 'ok' | 'missing' | 'busy';
  /** Stays at the foot of the screen while the step scrolls (the page scrolls, never an inner box). */
  sticky?: boolean;
}
/** The card's footer: Save draft and the status on the left, Back and Next on the right. On a phone Back sits over Next,
 * each the full width, under the status. Set `--kit-wz-nav-bottom` to sit above a bottom tab bar. */
export function WizardNav({ back, next, save, status, statusTone = 'ok', sticky }: WizardNavProps) {
  return <div className="kit-wz-nav" data-sticky={sticky || undefined}>
    {(save || status) && <div className="kit-wz-nav-side">
      {save}
      <p className="kit-wz-status" role="status" data-tone={statusTone === 'ok' ? undefined : statusTone}>{status}</p>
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
  /** While the class is being made: the step's questions cannot be changed (inert) and the card says it is busy. Pass
   * `disabled` to the StepRail and `busy` / `disabled` to the footer buttons too (gate P4 kit 1). */
  busy?: boolean;
}
/** The one card a step lives in (w11-wizard): the rail on top, the step's questions, the footer at the foot. */
export function WizardFrame({ rail, children, nav, busy }: WizardFrameProps) {
  return <div className="kit-wz-frame" aria-busy={busy || undefined}>
    {rail}
    <div className="kit-wz-body" inert={busy || undefined}>{children}</div>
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
  /** The heading level that fits the page (3 by default), like SummaryPanel (gate P4 kit 9). */
  level?: 2 | 3 | 4;
}
/** The pay this class will cost, line by line with a total, and the rule it comes from. The kit never works out a rate:
 * the numbers come in written, and with no rule it says so instead of showing a number. */
export function PayPreview({ title, lines, total, source, missing, icon, level = 3 }: PayPreviewProps) {
  const id = useId();
  const Heading = `h${level}` as 'h3';
  return <section className="kit-wz-pay" aria-labelledby={id}>
    <Heading className="kit-wz-title" id={id}>{icon && <span className="kit-wz-btn-icon" aria-hidden="true">{icon}</span>}{title}</Heading>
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
  /** True only when the clash has just appeared after a pick: then it is read out at once (role=alert). A clash already
   * on screen when the step opens is not shouted; the choice reads it through `problemId` (gate P4 kit 5). */
  announce?: boolean;
}
/** A clash, right beside the choice that causes it: what clashes, on which meeting, with what, and the way out. Never
 * "see the notes above". */
export function ClashWarning({ id, title, meeting, cause, fix, icon, announce }: ClashWarningProps) {
  return <div className="kit-wz-clash" id={id} role={announce ? 'alert' : undefined}>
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
  // preventScroll: the done screen replaces the step in place, so the page must not jump (gate P4 kit 9).
  useEffect(() => { if (focusOnShow) heading.current?.focus({ preventScroll: true }); }, [focusOnShow]);
  return <section className="kit-wz-done" aria-labelledby={id}>
    <span className="kit-wz-done-badge" aria-hidden="true">{icon}</span>
    <h2 className="kit-wz-done-title" id={id} ref={heading} tabIndex={-1}>{title}</h2>
    <p className="kit-wz-done-line">{line}</p>
    {details && <div className="kit-wz-done-details">{details}</div>}
    <div className="kit-wz-done-actions">{actions}</div>
  </section>;
}

/* ------------------------------------------------------------------ fields (gate P4 kit 8: t1 start date, w11 name + code) */
// A session's length needs no field of its own: it is a ChoiceGroup of chips ("60 min", "90 min", "120 min"), as the
// t1 mock's select would be, without a drop-down.

/** A date written for the reader in the page language: "15 Nov 2026" (en) or "15 พ.ย. 2569" (th, Buddhist year, the same
 * Intl form the staff screens use). Takes an ISO day ("2026-11-15"); anything else gives "". */
export function formatKitDate(iso: string, locale: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
  const day = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(day.getTime())) return '';
  const tag = locale.toLowerCase().startsWith('th') ? 'th-TH' : 'en-GB';
  return new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(day);
}

interface FieldShellProps {
  id: string;
  label: string;
  /** Read, not shown (a row whose column heading says it). */
  labelHidden?: boolean;
  /** As wide as its box, not the row (two side by side in a phone row). */
  compact?: boolean;
  requiredLabel?: string;
  helpId: string;
  help?: ReactNode;
  errorId: string;
  error?: ReactNode;
  errorIcon?: ReactNode;
  children: ReactNode;
  after?: ReactNode;
}
/** Label over the box, the help line under it, then the problem in words with a picture (never colour alone). */
function FieldShell({ id, label, labelHidden, compact, requiredLabel, helpId, help, errorId, error, errorIcon, children, after }: FieldShellProps) {
  return <div className="kit-wz-field" data-compact={compact || undefined}>
    <label className={labelHidden ? 'kit-sr' : 'kit-wz-label'} htmlFor={id}>{label}{requiredLabel && <span className="kit-wz-need">{requiredLabel}</span>}</label>
    {children}
    {help && <p className="kit-wz-help" id={helpId}>{help}</p>}
    {error && <p className="kit-wz-field-error" id={errorId}>{errorIcon && <span aria-hidden="true">{errorIcon}</span>}<span>{error}</span></p>}
    {after}
  </div>;
}
function describe(helpId: string, help: unknown, errorId: string, error: unknown): string | undefined {
  return [help ? helpId : '', error ? errorId : ''].filter(Boolean).join(' ') || undefined;
}

export interface TextFieldProps {
  /** "Class name". */
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** A line under the box ("Parents see this name"). */
  help?: ReactNode;
  /** What is wrong and how to fix it ("Give the class a name"); the box turns the look colour and reads this. */
  error?: ReactNode;
  errorIcon?: ReactNode;
  /** "(needed)": shown after the label, and the box is marked required. */
  requiredLabel?: string;
  onBlur?: () => void;
  name?: string;
  autoComplete?: string;
  placeholder?: string;
  maxLength?: number;
}
/** One line of text with its label, help and problem (w11 "Class Display Name"). 44 px tall, control radius 14. */
export function TextField({ label, value, onChange, help, error, errorIcon, requiredLabel, onBlur, name, autoComplete = 'off', placeholder, maxLength }: TextFieldProps) {
  const id = useId(); const helpId = useId(); const errorId = useId();
  return <FieldShell id={id} label={label} requiredLabel={requiredLabel} helpId={helpId} help={help} errorId={errorId} error={error} errorIcon={errorIcon}>
    <input className="kit-wz-box" id={id} type="text" value={value} name={name} autoComplete={autoComplete} placeholder={placeholder}
      maxLength={maxLength} aria-required={requiredLabel ? true : undefined} aria-invalid={error ? true : undefined}
      aria-describedby={describe(helpId, help, errorId, error)} onChange={event => onChange(event.target.value)} onBlur={onBlur} />
  </FieldShell>;
}

export interface DateFieldProps {
  /** "Start date". */
  label: string;
  /** The day as ISO ("2026-11-15"), or "" for none yet. */
  value: string;
  onChange: (iso: string) => void;
  /** The page language ("th" / "en"): the box shows the day the way that reader writes it. */
  locale: string;
  /** Visible localized words on the picker button ("Pick the start date"); also its accessible name. */
  pickLabel: string;
  /** The calendar picture on the picker button. */
  icon: ReactNode;
  /** Shown in the box before a day is picked ("Pick a day"). */
  placeholder?: string;
  help?: ReactNode;
  error?: ReactNode;
  errorIcon?: ReactNode;
  requiredLabel?: string;
  /** The first and last day that can be picked (ISO). */
  min?: string;
  max?: string;
}
/** A day (t1 "Start date"): the box shows it in the page language ("15 พ.ย. 2569"), and the device's own calendar opens
 * from the box or from the 44 px button beside it, so the date is never typed in a foreign order. */
export function DateField({ label, value, onChange, locale, pickLabel, icon, placeholder, help, error, errorIcon, requiredLabel, min, max }: DateFieldProps) {
  const id = useId(); const helpId = useId(); const errorId = useId();
  const native = useRef<HTMLInputElement>(null);
  const open = () => {
    const picker = native.current;
    if (!picker) return;
    try { picker.showPicker(); } catch { picker.focus(); picker.click(); }
  };
  return <FieldShell id={id} label={label} requiredLabel={requiredLabel} helpId={helpId} help={help} errorId={errorId} error={error} errorIcon={errorIcon}>
    <div className="kit-wz-field-row" data-stack="">
      <input className="kit-wz-box" id={id} type="text" readOnly data-pick="" value={formatKitDate(value, locale)} placeholder={placeholder}
        aria-required={requiredLabel ? true : undefined} aria-invalid={error ? true : undefined}
        aria-describedby={describe(helpId, help, errorId, error)} onClick={open}
        onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown') { event.preventDefault(); open(); } }} />
      <WizardButton variant="outline" icon={icon} onClick={open}>{pickLabel}</WizardButton>
      <input ref={native} className="kit-wz-date-native" type="date" tabIndex={-1} aria-hidden="true" value={value} min={min} max={max}
        onChange={event => onChange(event.target.value)} />
    </div>
  </FieldShell>;
}

export interface CodeFieldProps {
  /** "Class code". */
  label: string;
  /** The code the system made ("SCR-SAT-26B"); it cannot be typed over. */
  value: string;
  help?: ReactNode;
  /** The button's words ("Copy") and its full name ("Copy the class code"). */
  copyLabel: string;
  copyName?: string;
  /** Said after a copy ("Copied"), and when the device would not copy (the code is then selected to copy by hand). */
  copiedText: string;
  failedText: string;
  icon?: ReactNode;
  copiedIcon?: ReactNode;
}
/** A code the system made (w11 "Generated Code"): read-only, in the code font, with a Copy button that says it worked. */
export function CodeField({ label, value, help, copyLabel, copyName, copiedText, failedText, icon, copiedIcon }: CodeFieldProps) {
  const id = useId(); const helpId = useId(); const errorId = useId();
  const box = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [said, setSaid] = useState<'ok' | 'failed' | null>(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const tell = (tone: 'ok' | 'failed') => {
    setSaid(tone);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSaid(null), 4000);
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); tell('ok'); }
    catch { box.current?.focus(); box.current?.select(); tell('failed'); }
  };
  return <FieldShell id={id} label={label} helpId={helpId} help={help} errorId={errorId}
    after={<p className="kit-wz-field-said" role="status" data-tone={said === 'failed' ? 'failed' : undefined}>
      {said && <>{said === 'ok' && copiedIcon && <span aria-hidden="true">{copiedIcon}</span>}<span>{said === 'ok' ? copiedText : failedText}</span></>}
    </p>}>
    <div className="kit-wz-field-row" data-stack="">
      <input ref={box} className="kit-wz-box" id={id} type="text" readOnly data-code="" value={value} spellCheck={false}
        aria-describedby={help ? helpId : undefined} onFocus={event => event.currentTarget.select()} />
      <button type="button" className="kit-wz-btn" data-variant="outline" aria-label={copyName} onClick={() => { void copy(); }}>
        {icon && <span className="kit-wz-btn-icon" aria-hidden="true">{icon}</span>}<span>{copyLabel}</span>
      </button>
    </div>
  </FieldShell>;
}

/* ------------------------------------------------------------------ select, time, number, meetings (GPT REQUEST 19 Nov 21:04) */
// A list too long for chips (65 start times) or a pick inside a narrow row (a flexible-time row's day and length) uses the
// device's own list: on a phone it opens the system wheel, which is the easiest pick there is. Everything short stays a
// ChoiceGroup of chips.

export interface SelectOption {
  value: string;
  /** The words in the list ("10:00 น.", "Saturday"). */
  label: string;
}
export interface SelectFieldProps {
  /** "Start time". */
  label: string;
  /** The picked value, or "" for none yet. */
  value: string;
  onChange: (value: string) => void;
  options: readonly SelectOption[];
  /** Shown while nothing is picked ("Pick a time"); it cannot be picked back. */
  placeholder?: string;
  help?: ReactNode;
  error?: ReactNode;
  errorIcon?: ReactNode;
  requiredLabel?: string;
  name?: string;
  disabled?: boolean;
  /** compact: the box is only as wide as its words, so two sit side by side in a phone row (day + length). */
  compact?: boolean;
  /** The label is read but not shown, for a row whose column heading already says it on screen. */
  labelHidden?: boolean;
}
/** A labelled pick from a list, with its help and problem: the device's own list in the kit box, with a drawn chevron. */
export function SelectField({ label, value, onChange, options, placeholder, help, error, errorIcon, requiredLabel, name, disabled, compact, labelHidden }: SelectFieldProps) {
  const id = useId(); const helpId = useId(); const errorId = useId();
  return <FieldShell id={id} label={label} labelHidden={labelHidden} requiredLabel={requiredLabel} helpId={helpId} help={help} errorId={errorId} error={error} errorIcon={errorIcon} compact={compact}>
    <span className="kit-wz-select">
      <select className="kit-wz-box" id={id} name={name} value={value} disabled={disabled}
        aria-required={requiredLabel ? true : undefined} aria-invalid={error ? true : undefined}
        aria-describedby={describe(helpId, help, errorId, error)} onChange={event => onChange(event.target.value)}>
        {placeholder !== undefined && <option value="" disabled>{placeholder}</option>}
        {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </span>
  </FieldShell>;
}

/** "10:00" in the page language: "10:00 น." (th), "10:00" (en). Takes "HH:MM"; anything else gives "". */
export function formatKitTime(time: string, locale: string): string {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return '';
  return locale.toLowerCase().startsWith('th') ? `${time} น.` : time;
}
/** Every start time from `from` to `to` (both "HH:MM", both kept) every `step` minutes, written for the reader. */
export function kitTimes(locale: string, from = '06:00', to = '22:00', step = 15): SelectOption[] {
  const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
  const out: SelectOption[] = [];
  if (!formatKitTime(from, 'en') || !formatKitTime(to, 'en') || step <= 0) return out;
  for (let at = minutes(from); at <= minutes(to); at += step) {
    const value = `${String(Math.floor(at / 60)).padStart(2, '0')}:${String(at % 60).padStart(2, '0')}`;
    out.push({ value, label: formatKitTime(value, locale) });
  }
  return out;
}
export interface TimeFieldProps extends Omit<SelectFieldProps, 'options'> {
  /** The page language: Thai shows "10:00 น.". */
  locale: string;
  /** The first and last start time ("06:00", "22:00") and the minutes between (15). */
  from?: string;
  to?: string;
  step?: number;
}
/** A start time (P4 schedule): 06:00 to 22:00 every 15 minutes by default, in the page language. */
export function TimeField({ locale, from, to, step, ...select }: TimeFieldProps) {
  return <SelectField {...select} options={kitTimes(locale, from, to, step)}/>;
}

export interface NumberFieldProps {
  /** "Number of meetings". */
  label: string;
  /** The whole number, or null while the box is empty. */
  value: number | null;
  onChange: (value: number | null) => void;
  min?: number;
  max?: number;
  /** The word after the box ("meetings"). */
  unit?: string;
  help?: ReactNode;
  error?: ReactNode;
  errorIcon?: ReactNode;
  requiredLabel?: string;
  name?: string;
  /** Given: a 44 px − and + beside the box, one step each, never past min or max. The words are the buttons' names. */
  less?: { label: string; icon: ReactNode };
  more?: { label: string; icon: ReactNode };
}
/** A whole number in a box that takes only digits (a phone shows its number pad), with − / + for a finger. */
export function NumberField({ label, value, onChange, min, max, unit, help, error, errorIcon, requiredLabel, name, less, more }: NumberFieldProps) {
  const id = useId(); const helpId = useId(); const errorId = useId(); const unitId = useId();
  const digits = max !== undefined ? String(Math.max(Math.abs(max), Math.abs(min ?? 0))).length : undefined;
  const nudge = (by: number) => {
    const next = (value ?? min ?? 0) + by;
    onChange(Math.min(max ?? Infinity, Math.max(min ?? -Infinity, next)));
  };
  const described = [describe(helpId, help, errorId, error), unit ? unitId : ''].filter(Boolean).join(' ') || undefined;
  return <FieldShell id={id} label={label} requiredLabel={requiredLabel} helpId={helpId} help={help} errorId={errorId} error={error} errorIcon={errorIcon}>
    <div className="kit-wz-field-row" data-number="">
      {less && <button type="button" className="kit-wz-btn kit-wz-step-btn" data-variant="outline" aria-label={less.label}
        disabled={value !== null && min !== undefined && value <= min} onClick={() => nudge(-1)}><span className="kit-wz-btn-icon" aria-hidden="true">{less.icon}</span></button>}
      <input className="kit-wz-box" id={id} type="text" inputMode="numeric" pattern="[0-9]*" name={name} autoComplete="off"
        value={value === null ? '' : String(value)} maxLength={digits} data-number=""
        aria-required={requiredLabel ? true : undefined} aria-invalid={error ? true : undefined} aria-describedby={described}
        onChange={event => { const typed = event.target.value.replace(/\D/g, ''); onChange(typed === '' ? null : Number(typed)); }} />
      {more && <button type="button" className="kit-wz-btn kit-wz-step-btn" data-variant="outline" aria-label={more.label}
        disabled={value !== null && max !== undefined && value >= max} onClick={() => nudge(1)}><span className="kit-wz-btn-icon" aria-hidden="true">{more.icon}</span></button>}
      {unit && <span className="kit-wz-unit" id={unitId}>{unit}</span>}
    </div>
  </FieldShell>;
}

export interface MeetingRow {
  key: string;
  /** "Sat 22 Nov". */
  day: string;
  /** "10:00 – 11:30". */
  time: string;
  /** "90 min". */
  length: string;
}
export interface MeetingListProps {
  /** "The meetings". */
  title: string;
  /** "12 meetings, 22 Nov 2026 to 7 Feb 2027". */
  line: ReactNode;
  /** The column names, read with each row and shown over the rows on a wide screen ("Day", "Time", "Length"). */
  columns: { day: string; time: string; length: string };
  rows: readonly MeetingRow[];
  /** How many rows show (6). */
  show?: number;
  /** The words for the rest ("and 6 more"); given the count left. */
  more: (left: number) => string;
  level?: 2 | 3 | 4;
}
/** The plan beside the schedule: how many meetings and when, then the first few as day | time | length rows. */
export function MeetingList({ title, line, columns, rows, show = 6, more, level = 3 }: MeetingListProps) {
  const id = useId();
  const Heading = `h${level}` as 'h3';
  const left = Math.max(0, rows.length - show);
  return <section className="kit-wz-meetings" aria-labelledby={id}>
    <Heading className="kit-wz-title" id={id}>{title}</Heading>
    <p className="kit-wz-meet-line">{line}</p>
    {rows.length > 0 && <table className="kit-wz-meet-table">
      <thead><tr><th scope="col">{columns.day}</th><th scope="col">{columns.time}</th><th scope="col">{columns.length}</th></tr></thead>
      <tbody>{rows.slice(0, show).map(row => <tr key={row.key}><td>{row.day}</td><td>{row.time}</td><td>{row.length}</td></tr>)}</tbody>
    </table>}
    {left > 0 && <p className="kit-wz-meet-more">{more(left)}</p>}
  </section>;
}
