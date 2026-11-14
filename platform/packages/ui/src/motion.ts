// Motion kit: the timings the plan fixes (PLAN_NOW sec 9 / design.md) and small GSAP helpers that honour calm motion.
// GSAP is handed in (course-sdk's loadMotion() lazy-loads gsap 3.13.0), so the kit adds no motion dependency.
// Learned from 03-motion-texture 1 (elastic stepper 420 ms), 2 (orbital loader) and 4 (shimmer); rebuilt, no outside code.

export const motionTokens = {
  elastic: { duration: 420, ease: 'cubic-bezier(.34, 1.56, .64, 1)', gsapEase: 'back.out(1.7)' },
  orbital: { duration: 1400, stagger: 220, scaleFrom: 0.85, scaleTo: 1.45, opacityFrom: 0.8, ring: 2, calmOpacity: 0.6 },
  shimmer: { duration: 1500, angle: 105 },
  /** A wrong answer is a thinking tilt, never a shake (Relief picks S2 / P1-e: never shake the form, under 600 ms). */
  hmm: { duration: 560, tilt: 8 },
  /** Action bar press: 100 ms down to .93, then a 450 ms release through 1.06 (picks P1-d). */
  press: { down: 100, downScale: 0.93, release: 450, overshoot: 1.06 },
  grain: { min: 0.035, max: 0.045 },
} as const;

/** True when the device asks for less motion or the page is set to calm (`<html data-motion="calm">`). */
export function prefersCalm(win: Pick<Window, 'matchMedia' | 'document'> | undefined = typeof window === 'undefined' ? undefined : window): boolean {
  if (!win) return true;
  if (win.document?.documentElement?.dataset?.motion === 'calm') return true;
  return Boolean(win.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

/** The small part of GSAP the helpers use; the real gsap object fits it. */
export interface GsapLike {
  to(target: Element, vars: Record<string, unknown>): unknown;
  fromTo(target: Element, from: Record<string, unknown>, to: Record<string, unknown>): unknown;
  set(target: Element, vars: Record<string, unknown>): unknown;
  killTweensOf(target: Element): void;
}

export interface KitMotion {
  /** A step or chip arrives: scale .6 to 1 on the elastic curve. Calm: shown at once. */
  stepIn(el: Element): void;
  /** A right answer: a short lift and settle. Calm: nothing moves. */
  lift(el: Element): void;
  /** A wrong answer: a slow head tilt and back ("hmm"). Calm: nothing moves. */
  hmm(el: Element): void;
  /** A main button is pressed: it dips, then springs back past full size. Calm: nothing moves. */
  press(el: Element): void;
}

/** Every helper stops the element's running tween first, so fast clicks never stack. */
export function createMotion(gsap: GsapLike, isCalm: () => boolean = () => prefersCalm()): KitMotion {
  const elasticSeconds = motionTokens.elastic.duration / 1000;
  return {
    stepIn(el) {
      gsap.killTweensOf(el);
      if (isCalm()) { gsap.set(el, { scale: 1, opacity: 1 }); return; }
      gsap.fromTo(el, { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: elasticSeconds, ease: motionTokens.elastic.gsapEase });
    },
    lift(el) {
      gsap.killTweensOf(el);
      if (isCalm()) { gsap.set(el, { y: 0 }); return; }
      gsap.fromTo(el, { y: 0 }, { y: -6, duration: elasticSeconds / 2, ease: 'power2.out', yoyo: true, repeat: 1 });
    },
    hmm(el) {
      gsap.killTweensOf(el);
      if (isCalm()) { gsap.set(el, { rotation: 0 }); return; }
      const { duration, tilt } = motionTokens.hmm;
      gsap.fromTo(el, { rotation: 0 }, { keyframes: { rotation: [0, -tilt, -tilt / 2, 0] }, duration: duration / 1000, ease: 'power2.out' });
    },
    press(el) {
      gsap.killTweensOf(el);
      if (isCalm()) { gsap.set(el, { scale: 1 }); return; }
      const { down, downScale, release, overshoot } = motionTokens.press;
      gsap.fromTo(el, { scale: 1 }, { keyframes: [{ scale: downScale, duration: down / 1000, ease: 'power2.out' }, { scale: overshoot, duration: release * 0.4 / 1000, ease: 'power2.out' }, { scale: 1, duration: release * 0.6 / 1000, ease: 'power2.inOut' }] });
    },
  };
}
