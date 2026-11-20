// Lesson shell kit (P1, Owner GO 13 Nov; PLAN_NOW sec 3 P1 and sec 8): the 56 px lesson top bar, the lesson stepper in
// three sizes, the save state, the island badge, the 3-zone workspace (Trace | Task | Stage), the zone panel and the
// side tray. Learned from navbar.gallery "Contextual Stepper Top Bar" (02-components-sections 1.1) and loadmo.re
// "Elastic Progress Stepper" (03-motion-texture 1); rebuilt in Lantern Isles tokens, no outside code.
// Every word comes in as a prop; the kit holds no copy.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import './kit-base.css';
import './lesson-shell.css';

export type IslandName = 'desert' | 'meadow' | 'garden' | 'train' | 'sea';

export interface LessonTopBarProps {
  /** The bar's name for a screen reader ("Lesson"). */
  label: string;
  /** Left: Back, then the island badge. */
  start: ReactNode;
  /** Centre: the lesson stepper. */
  steps?: ReactNode;
  /** Right: save state, TH/EN, Next lesson. */
  end?: ReactNode;
}
/** 56 px, full width; the inside is capped at 1680 px so a 1920 screen keeps the parts near the lesson. */
export function LessonTopBar({ label, start, steps, end }: LessonTopBarProps) {
  return <div className="kit-topbar" role="group" aria-label={label}>
    <div className="kit-topbar-in">
      <div className="kit-topbar-start">{start}</div>
      <div className="kit-topbar-steps">{steps}</div>
      <div className="kit-topbar-end">{end}</div>
    </div>
  </div>;
}

export interface IslandBadgeProps {
  island: IslandName;
  /** "HKICO 2024 · Oasis Camp". */
  children: ReactNode;
  icon?: ReactNode;
}
export function IslandBadge({ island, children, icon }: IslandBadgeProps) {
  return <span className="kit-island-badge" data-island={island}>
    {icon && <span className="kit-island-badge-icon" aria-hidden="true">{icon}</span>}
    <span className="kit-island-badge-label">{children}</span>
  </span>;
}

export type StepState = 'done' | 'now' | 'next';
/** `open`: a step the learner may jump to although it is not done yet (an earlier question they already reached). */
/** `mark`: a word for a special step ("Hardest"), shown with a star after the name; where names fold to dots, the star
 *  stays on the dot and the word stays for screen readers. */
export interface LessonStep { id: string; label: string; state: StepState; open?: boolean; mark?: string }
export interface LessonStepperProps {
  /** The stepper's name ("Steps in this lesson"). */
  label: string;
  steps: readonly LessonStep[];
  /** Words a screen reader adds after each step's name: { done: 'done', now: 'you are here', next: 'not yet' }. */
  stateWords: Record<StepState, string>;
  /** The phone line, real numbers from the lesson: "Step 2 of 4" / "ขั้นที่ 2 จาก 4". */
  counter: string;
  /** Done (and open) steps can be opened again. Without it every step is plain text. */
  onSelect?: (id: string) => void;
}
const star = <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" stroke="currentColor" strokeWidth="2.25" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" /></svg>;
const tick = <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;

const more = <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true" focusable="false"><circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" /></svg>;

/** The places a long stepper shows: step indexes and 'gap' for a run of steps left out. Up to `slots` places, always
 *  the first step, the last step and the current one (Relief 18 Nov D1: 16 and 20 question tests drew 16-20 dots over
 *  the whole lesson bar). Middle: 1 … 11 [12] 13 … 20. Near an end the window runs on to that end with no gap. */
export function stepWindow(total: number, now: number, slots: number): (number | 'gap')[] {
  const all = Array.from({ length: total }, (_, i) => i);
  if (total <= slots || slots < 5) return all;
  const at = Math.min(Math.max(now, 0), total - 1);
  const inner = slots - 4;
  const start = at - Math.floor((inner - 1) / 2);
  const end = start + inner - 1;
  if (start <= 2) return [...all.slice(0, slots - 2), 'gap', total - 1];
  if (end >= total - 3) return [0, 'gap', ...all.slice(total - (slots - 2))];
  return [0, 'gap', ...all.slice(start, end + 1), 'gap', total - 1];
}

/** How many places a stepper tries, widest first. 0 = the counter line alone (the bar is too tight for any dots). */
const STEP_SLOTS = [Infinity, 7, 5, 0] as const;
/** More steps than this never show every dot, however wide the bar (Relief 18 Nov D1; a 2560 screen had room for all 20
 *  of a full test's dots again): they start at the 7-place window. */
const ALL_DOTS_MAX = 9;

/** Desktop: every step with its name. Tablet: numbered dots. Phone: the counter line over a 2 px bar. One counter only.
 *  A stepper that does not fit its place drops to a window around the current step (1 … 11 [12] 13 … 20), then to the
 *  counter line; the window is measured, so a short lesson that fits keeps every dot. */
export function LessonStepper({ label, steps, stateWords, counter, onSelect }: LessonStepperProps) {
  const now = steps.findIndex(step => step.state === 'now');
  const done = steps.filter(step => step.state === 'done').length;
  const progress = steps.length ? (now >= 0 ? now + 0.5 : done) / steps.length : 0;
  const nav = useRef<HTMLElement>(null);
  // How far the stepper has folded for this step and this width; a new step, a new number of steps or a new bar width
  // measures again from the widest (`key`).
  const [width, setWidth] = useState(0);
  // Measured again once the web fonts are in (Relief 19 Nov 12:17 item 7: at 1440 TH the bar was measured with the
  // fallback font, Sarabun then made the names wider, and the centred dots were cut at both ends).
  const [fonts, setFonts] = useState(0);
  const key = `${steps.length}:${now}:${width}:${fonts}`;
  const [fold, setFold] = useState({ key, level: 0 });
  const least = steps.length > ALL_DOTS_MAX ? 1 : 0;
  const fit = Math.max(least, fold.key === key ? fold.level : 0);
  const slots = STEP_SLOTS[fit];
  // Only in the lesson bar: its centre cell has a set width (the grid's 1fr), so folding never changes the room it
  // is measured against. Before paint, so a folding bar never shows its dots over the bar's other parts.
  useLayoutEffect(() => {
    const box = nav.current; const list = box?.querySelector<HTMLElement>('.kit-stepper-list');
    const room = box?.closest<HTMLElement>('.kit-topbar-steps');
    if (!list || !room || list.offsetParent === null) return;
    if (room.clientWidth !== width) { setWidth(room.clientWidth); return; }
    const over = list.scrollWidth - room.clientWidth;
    const deeper = fit + 1 < STEP_SLOTS.length;
    if (over > 1 && deeper) setFold({ key, level: fit + 1 });
  });
  useEffect(() => {
    const room = nav.current?.closest<HTMLElement>('.kit-topbar-steps');
    if (!room || typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(() => setWidth(room.clientWidth));
    watch.observe(room);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    const faces = typeof document === 'undefined' ? undefined : document.fonts;
    if (!faces?.addEventListener) return;
    let live = true;
    const again = () => { if (live) setFonts(n => n + 1); };
    void faces.ready?.then(again);
    faces.addEventListener('loadingdone', again);
    return () => { live = false; faces.removeEventListener('loadingdone', again); };
  }, []);
  const places = slots === 0 ? [] : slots === Infinity ? steps.map((_, i) => i) : stepWindow(steps.length, now >= 0 ? now : done, slots);
  return <nav ref={nav} className="kit-stepper" aria-label={label} data-window={slots === Infinity ? undefined : slots === 0 ? 'count' : 'part'} style={{ '--kit-progress': progress.toFixed(3) } as CSSProperties}>
    <ol className="kit-stepper-list">
      {places.map((index, place) => {
        if (index === 'gap') return <li className="kit-step kit-step-gap" aria-hidden="true" key={`gap-${place}`}><span className="kit-step-more">{more}</span></li>;
        const step = steps[index];
        const body = <>
          <span className="kit-step-dot" aria-hidden="true">{step.state === 'done' ? tick : index + 1}</span>
          <span className="kit-step-label">{step.label}</span>
          {step.mark && <span className="kit-step-mark" data-star="true">{star}<span className="kit-step-mark-word">{step.mark}</span></span>}
          <span className="kit-sr">{stateWords[step.state]}</span>
        </>;
        const current = step.state === 'now' ? 'step' as const : undefined;
        return <li className="kit-step" data-state={step.state} style={{ '--i': index } as CSSProperties} key={step.id}>
          {onSelect && step.state !== 'now' && (step.state === 'done' || step.open)
            ? <button type="button" className="kit-step-node" onClick={() => onSelect(step.id)}>{body}</button>
            : <span className="kit-step-node" aria-current={current}>{body}</span>}
        </li>;
      })}
    </ol>
    <p className="kit-stepper-count">{counter}</p>
    <span className="kit-stepper-bar" aria-hidden="true"><span /></span>
  </nav>;
}

export type SaveStatus = 'saved' | 'saving' | 'error';
export interface SaveStateProps { status: SaveStatus; children: ReactNode }
/** "Saved ✓ / บันทึกแล้ว". One mark that turns from a spinning arc (saving) into a full ring with a tick drawn in (saved),
 *  or a red ring (not saved); the words say the same, and are read out when they change. */
export function SaveState({ status, children }: SaveStateProps) {
  return <p className="kit-save" data-status={status} role="status">
    <span className="kit-save-mark" aria-hidden="true"><svg viewBox="0 0 20 20" width="20" height="20" focusable="false"><circle className="kit-save-ring" cx="10" cy="10" r="8" /><path className="kit-save-tick" d="M6 10.5l2.75 2.75L14 8" /></svg></span>
    <span>{children}</span>
  </p>;
}

export interface LessonWorkspaceProps {
  /** The workspace's name ("Lesson workspace"). */
  label: string;
  /** Null when the step has no program to trace (a story or a question only): Task + Stage share the room. */
  trace?: ReactNode;
  task: ReactNode;
  stage: ReactNode;
  /** Block lessons: the block editor sits in the trace zone, so the trace zone grows wider (Owner 13 Nov, Q5). */
  wideTrace?: boolean;
  /** Focus mode (C2, Owner 20 Nov): hides the game stage so content and choices fill the page. */
  focused?: boolean;
}
/** Trace | Task | Stage side by side from 1280 px; Trace + Task over the Stage from 1024; one column below, in the phone
 *  mock's order: trace, task, stage. Each zone scrolls in its own area, so the page never jumps when a step runs. */
export function LessonWorkspace({ label, trace, task, stage, wideTrace, focused }: LessonWorkspaceProps) {
  const hasTrace = trace !== undefined && trace !== null && trace !== false;
  // Under 1280 the task zone's action bar is fixed at the screen's foot and its height changes with the step (one row of
  // buttons, two, a status line). The workspace keeps exactly that height free under its last zone (--kit-dock-h), so the
  // stage's foot never ends under the bar and no empty paper stands above it (Relief 14 Nov P1 #8: a fixed 112 + 16 left
  // ~108 px blank over a 100 px bar at 768, and hid 34 px under a 147 px bar at 375 EN).
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const workspace = box.current; const foot = workspace?.querySelector<HTMLElement>('.kit-workspace-zone[data-zone=task] .kit-zone-foot');
    if (!workspace || !foot || typeof ResizeObserver === 'undefined') return;
    const measure = () => workspace.style.setProperty('--kit-dock-h', `${Math.ceil(foot.getBoundingClientRect().height)}px`);
    measure(); const watch = new ResizeObserver(measure); watch.observe(foot);
    return () => { watch.disconnect(); workspace.style.removeProperty('--kit-dock-h'); };
  }, []);
  return <div ref={box} className="kit-workspace" role="group" aria-label={label} data-wide-trace={wideTrace && hasTrace ? '' : undefined} data-no-trace={hasTrace ? undefined : ''} data-focused={focused ? '' : undefined}>
    {hasTrace && <div className="kit-workspace-zone" data-zone="trace">{trace}</div>}
    <div className="kit-workspace-zone" data-zone="task">{task}</div>
    {!focused && <div className="kit-workspace-zone" data-zone="stage">{stage}</div>}
  </div>;
}

export interface ZonePanelProps {
  id: string;
  /** "Line-by-line trace", "Your task", "3D desert stage". */
  title: ReactNode;
  icon?: ReactNode;
  /** A short line on the right of the title ("Step 1 of 5", "Live"). */
  meta?: ReactNode;
  /** The zone's own buttons (trace controls, the action bar). Always at the foot of the zone. */
  footer?: ReactNode;
  /** "More below": shown on a button at the body's foot while the body has more to scroll to (Relief 14 Nov P1 #11).
   *  A press scrolls the body on by most of a screen. Leave it out and the zone has no hint. */
  more?: string;
  children: ReactNode;
}
export function ZonePanel({ id, title, icon, meta, footer, more, children }: ZonePanelProps) {
  const head = <header className="kit-zone-head">
    {icon && <span className="kit-zone-icon" aria-hidden="true">{icon}</span>}
    <h2 className="kit-zone-title" id={`${id}-title`}>{title}</h2>
    {meta && <span className="kit-zone-meta">{meta}</span>}
  </header>;
  return <section className="kit-zone" aria-labelledby={`${id}-title`}>
    {head}
    {more ? <ZoneScroll more={more}>{children}</ZoneScroll> : <div className="kit-zone-body">{children}</div>}
    {footer && <div className="kit-zone-foot">{footer}</div>}
  </section>;
}

/** Does a zone body keep the room for its "More below" button? Only while its content, room left out, is taller than
 *  the body was without the room, so adding the room never makes a body scroll (P1 self-score 14 Nov: a 72 px blank band
 *  under "See it run" at 768). `bare` is the body's height when it last had no room, not its height now: in the stage
 *  foot the room also grows the foot's flex share and shrinks the canvas, and measuring against that grown height turned
 *  the room off again, which grew the canvas back, which turned it on: a 297/323 px flicker every frame at 1366 Thai (P2
 *  self-score 14 Nov). A body that no longer scrolls even with the room drops it (the room is at most what it gave the
 *  body, so the content still fits without it); that also covers a `bare` left over from before a resize. */
export function keepsRoom({ scrollHeight, clientHeight, room, bare }: { scrollHeight: number; clientHeight: number; room: number; bare: number }): boolean {
  const scrolling = scrollHeight - clientHeight > 1;
  if (room > 0 && !scrolling) return false;
  return scrollHeight - room - bare > 1;
}

/** The zone body with its "More below" button: the button shows only while the body can scroll further down. It is a
 *  real button (keyboard and screen reader) and leaves the tab order once the body is at its end. The stage frame's foot
 *  uses it too (`className` / `bodyClassName` name the wrapper and the scrolling box). */
export function ZoneScroll({ more, children, className = 'kit-zone-scroll', bodyClassName = 'kit-zone-body' }: { more: string; children: ReactNode; className?: string; bodyClassName?: string }) {
  const body = useRef<HTMLDivElement>(null);
  const [below, setBelow] = useState(false);
  const [scrolls, setScrolls] = useState(false);
  useEffect(() => {
    const el = body.current; if (!el) return;
    // The body's height the last time it had no room: in the stage foot the room also grows the foot's flex share, so the
    // body's own height changes with it and cannot be the yardstick (see `keepsRoom`).
    let bare = el.clientHeight;
    const check = () => {
      setBelow(el.scrollHeight - el.clientHeight - el.scrollTop > 24);
      const on = el.hasAttribute('data-room');
      const room = on ? parseFloat(getComputedStyle(el).paddingBottom) - parseFloat(getComputedStyle(el).paddingTop) : 0;
      if (!on) bare = el.clientHeight;
      // A lesson zone keeps its room as a band under the body (the wrapper's own padding), so the button and its band
      // never sit on the body's content (Relief 19 Nov 15:34 D2: the pill covered Run). A band that leaves the body with
      // nothing to scroll is dropped again, as the body's own room is above.
      const band = on && el.parentElement ? parseFloat(getComputedStyle(el.parentElement).paddingBottom) || 0 : 0;
      const scrolling = el.scrollHeight - el.clientHeight > 1;
      setScrolls(keepsRoom({ scrollHeight: el.scrollHeight, clientHeight: el.clientHeight, room, bare }) && !(band > 0 && !scrolling));
    };
    check();
    el.addEventListener('scroll', check, { passive: true });
    const sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(check);
    sizes?.observe(el); for (const child of Array.from(el.children)) sizes?.observe(child);
    const added = typeof MutationObserver === 'undefined' ? null : new MutationObserver(() => { check(); for (const child of Array.from(el.children)) sizes?.observe(child); });
    added?.observe(el, { childList: true, subtree: true });
    return () => { el.removeEventListener('scroll', check); sizes?.disconnect(); added?.disconnect(); };
  }, []);
  const go = () => {
    const el = body.current; if (!el) return;
    const calm = document.documentElement.dataset.motion === 'calm' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({ top: Math.round(el.clientHeight * 0.8), behavior: calm ? 'auto' : 'smooth' });
  };
  return <div className={className} data-more={below ? '' : undefined}>
    <div ref={body} className={bodyClassName} data-room={scrolls ? '' : undefined}>{children}</div>
    <button type="button" className="kit-zone-more" onClick={go} hidden={!below}>
      <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false"><path d="M5 7.5l5 5 5-5"/></svg>
      <span>{more}</span>
    </button>
  </div>;
}

export interface SideTrayProps {
  /** "Well done!" */
  title: ReactNode;
  children?: ReactNode;
  /** The Next lesson button. */
  action?: ReactNode;
  /** Shown after success; closed it keeps no space. */
  open: boolean;
}
export function SideTray({ title, children, action, open }: SideTrayProps) {
  if (!open) return null;
  return <aside className="kit-tray" aria-label={typeof title === 'string' ? title : undefined}>
    <p className="kit-tray-title">{title}</p>
    {children && <div className="kit-tray-body">{children}</div>}
    {action && <div className="kit-tray-action">{action}</div>}
  </aside>;
}

/** Keeps a child in view inside its nearest scroll box (the zone body, or the root itself) only: the page itself never
 *  scrolls (P1 "no page jump"). `watch` changes when the child to show changes. */
export function useKeepInView<T extends HTMLElement>(selector: string, watch: unknown) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const root = ref.current;
    const target = root?.querySelector<HTMLElement>(selector);
    if (!root || !target) return;
    const page = root.ownerDocument;
    let box: HTMLElement | null = target.parentElement;
    while (box && box !== page.body && box !== page.documentElement) {
      const { overflowY } = getComputedStyle(box);
      if ((overflowY === 'auto' || overflowY === 'scroll') && box.scrollHeight > box.clientHeight) break;
      box = box.parentElement;
    }
    if (!box || box === page.body || box === page.documentElement) return;
    const top = target.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
    const bottom = top + target.offsetHeight;
    const pad = 24;
    if (top - pad < box.scrollTop) box.scrollTop = Math.max(0, top - pad);
    else if (bottom + pad > box.scrollTop + box.clientHeight) box.scrollTop = bottom + pad - box.clientHeight;
  }, [selector, watch]);
  return ref;
}
