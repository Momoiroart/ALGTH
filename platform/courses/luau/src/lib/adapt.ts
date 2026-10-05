import type { Adapt, Language, Lesson, RunResult } from '../types';
import { playgroundCopy } from '../copy.ts';

// Lesson idea 7, "Try a change" (Owner 5 Oct 06:07): a lesson's own adapt challenge ("same code, one change"), shown once
// the lesson has been passed. Its check is the lesson's, used as written; it never touches the lesson's checks, the pass,
// the award or what a run records. Plain functions, so the real engine can prove every challenge (tests/runtime.test.mjs).

/**
 * The card shows only for a lesson that has a challenge, and only once that lesson is passed and saved: before this visit,
 * or on it once onComplete has finished (a pass whose save failed keeps the card closed, so its copy is never untrue).
 */
export const adaptOpen = (lesson: Pick<Lesson, 'adapt'>, passed: boolean) => !!lesson.adapt && passed;

/** A run meets the challenge: it finished without an error and the lesson's own adapt check says yes (a check that throws says no). */
export function adaptPassed(adapt: Pick<Adapt, 'check'> | undefined, result: RunResult): boolean {
  if (!adapt || !result.ok) return false;
  try { return adapt.check(result) === true; } catch { return false; }
}

/**
 * True only for the run that first meets the challenge after the card was shown: never before the card (open is the card
 * as it was when Run was pressed), never before the code is edited after the card showed on this visit (edited: a reload
 * restores the draft, which may already meet the challenge, and the passing code may meet it too, as call-a-function's
 * does; one unchanged Run would say "Done" without a change; Relief's 12:23 P3 6), and never again once done, so "Done"
 * is announced once and then stays for the visit. The Mission checks line waits for the same edit before it says the
 * goal was met (LessonPlayground).
 */
export const adaptNewlyDone = (open: boolean, edited: boolean, done: boolean, adapt: Pick<Adapt, 'check'> | undefined, result: RunResult) =>
  open && edited && !done && adaptPassed(adapt, result);

/**
 * The one polite announcement, with the success line already filled ({learner} or not). A function replacer, so a name
 * holding "$&" or "$'" stays as typed (a string replacement would expand it).
 */
export const adaptNote = (locale: Language, success: string) => playgroundCopy[locale].adaptNote.replace('{success}', () => success);

/**
 * How far the guide pane scrolls so the card, opened or done below the pane's fold, comes into view (its top first when it
 * is taller than the pane). 0 when it is already in view, when it is above (the learner scrolled past it: never pulled
 * back) and when the pane is not shown (phone and tablet tabs: no height). Only the pane scrolls, never the page.
 */
export function adaptScroll(card: { top: number; bottom: number }, pane: { top: number; bottom: number }, gap = 12): number {
  // A card above the pane's top gets a negative first term, so max() keeps it at 0.
  if (pane.bottom <= pane.top || card.bottom + gap <= pane.bottom) return 0;
  return Math.max(0, Math.min(card.top - pane.top - gap, card.bottom - pane.bottom + gap));
}
