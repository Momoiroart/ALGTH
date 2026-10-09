import { calm } from './devicePrefs';

type Gsap = typeof import('gsap').gsap;
let loading: Promise<Gsap> | null = null;

/**
 * GSAP when motion is allowed, else null. It loads on first use, so a lite or reduced-motion device never
 * downloads it. Callers set the final state themselves when this returns null, and kill their tweens on unmount.
 */
export async function loadMotion(): Promise<Gsap | null> {
  if (calm()) return null;
  loading ??= import('gsap').then(module => module.gsap).catch(error => { loading = null; throw error; });
  try { return await loading; } catch { return null; }
}

/** Shared timing so every animation keeps one rhythm; exits run at about two thirds of an entrance. */
export const motionTokens = {
  quick: 0.15, enter: 0.3, exit: 0.2, celebrate: 0.6,
  easeIn: 'power2.out', easeOut: 'power2.in', spring: 'back.out(1.6)',
} as const;
