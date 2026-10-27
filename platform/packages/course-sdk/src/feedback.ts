// Feedback a course gives without knowing the app (the Owner, 9 Oct: sound on every learner action, motion on a right
// value). A course sends a cue; the app's sound module plays it, or not (muted, before the first tap). Calm motion is
// the app's choice too (lite mode or the device's reduced-motion setting): it marks html[data-motion="calm"].

/** Soft cues for actions; brighter ones for a right value, a point, a pass and the win. */
export type Cue = 'tap' | 'pick' | 'type' | 'hint' | 'fits' | 'look' | 'right' | 'point' | 'pass' | 'fail' | 'win'
  | 'select' | 'tab' | 'focus' | 'lock' | 'step' | 'saved' | 'pattern' | 'handin' | 'slimeRound'
  // A module's own sounds: the garden's seed lands ("plip") and its row fills (a chime).
  | 'seed' | 'row'
  // The letter train's carriage clacks on, and its whistle at a finished round.
  | 'clack' | 'whistle'
  // The student side in motion (plan §4.4): docking and sailing on the journey, entering a lesson, a stamp, a level-up,
  // placing an item, arriving at an isle.
  | 'dock' | 'sail' | 'enter' | 'stamp' | 'levelUp' | 'place' | 'isle'
  // The train's detector lamp finding a fitting box (the Owner 20:5x: "light beep when check right answer").
  | 'beep';
export const CUE_EVENT = 'algth:cue';
export type CueOptions = { texture?: 'seed' | 'clack' | 'whistle' | 'beep'; box?: string };
export type CueSignal = Cue | ({ name: Cue } & CueOptions);

export function cue(name: Cue, options?: CueOptions): void {
  if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function' || typeof CustomEvent !== 'function') return;
  window.dispatchEvent(new CustomEvent<CueSignal>(CUE_EVENT, { detail: options ? { name, ...options } : name }));
}

/** A judged run as a course's world hears it: every check passed, a "Try a change" goal met, or not yet. */
export type VerdictKind = 'pass' | 'goal' | 'fail';
/** The world's one reaction to it (the Luau world's react states): a pass celebrates, a goal met nods "fits", anything
 * else looks again, kindly. By the verdict only, never by the code; each course draws it in its own way. */
export type Reaction = 'celebrate' | 'fits' | 'look';
export const reactionOf = (kind: VerdictKind): Reaction => (kind === 'pass' ? 'celebrate' : kind === 'goal' ? 'fits' : 'look');

/** True when the app asks for calm motion: animations jump to their end state. */
export function isCalm(): boolean {
  // No real browser styling (a server render or a test's fake page): nothing to animate, so never load GSAP there.
  if (typeof document === 'undefined' || typeof globalThis.getComputedStyle !== 'function') return true;
  return document.documentElement?.dataset?.motion === 'calm';
}

type Gsap = typeof import('gsap').gsap;
let loading: Promise<Gsap> | null = null;

/**
 * GSAP when motion is allowed, else null. It loads on first use, so a lite or reduced-motion device never downloads it.
 * Callers set the final state themselves when this returns null, and kill their tweens on unmount.
 */
export async function loadMotion(): Promise<Gsap | null> {
  if (isCalm()) return null;
  loading ??= import('gsap').then(module => module.gsap).catch(error => { loading = null; throw error; });
  try { return await loading; } catch { return null; }
}

/** Shared timing so every animation keeps one rhythm; exits run at about two thirds of an entrance. */
export const motionTokens = {
  quick: 0.15, enter: 0.3, exit: 0.2, celebrate: 0.6,
  easeIn: 'power2.out', easeOut: 'power2.in', spring: 'back.out(1.6)',
} as const;
