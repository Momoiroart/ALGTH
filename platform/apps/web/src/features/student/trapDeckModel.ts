// The POSN Trap deck (the Owner's idea 6, 5 Oct; card 8, 27 Oct: the whole course before a test): each POSN lesson the
// learner has passed (trace, Python or block) gives its review card, its Remember and Watch out. Passed
// is the map's 'mastered' or 'completed' (with or without "Show one answer": the card only ever shows after a pass). The
// lessons with a card come from the POSN package's light catalog (no lesson text), so the lessons page stays light; the
// cards themselves load only when the learner opens the deck (TrapDeck.tsx).
import { trapCardSlugs } from '@algorithmics/posn/catalog';
import type { LessonState, MapLesson } from './courseMapModel';

/** The map states that collect a lesson's trap card: the lesson is passed. */
export const collects: Record<LessonState, boolean> = { mastered: true, completed: true, current: false, ready: false, locked: false };

export type TrapDeck = {
  /** The passed lessons with a card, once each, in map order (the first row of a slug listed twice links to it). */
  collected: MapLesson[];
  /** The lessons with a card on the map, collected or not. 0: the map has none, and the deck is not shown. */
  total: number;
};

export function trapDeck(lessons: readonly MapLesson[]): TrapDeck {
  const onMap = new Set<string>(); const passed = new Map<string, MapLesson>();
  for (const lesson of lessons) {
    if (!trapCardSlugs.has(lesson.slug)) continue;
    onMap.add(lesson.slug);
    if (collects[lesson.state] && !passed.has(lesson.slug)) passed.set(lesson.slug, lesson);
  }
  return { collected: [...passed.values()], total: onMap.size };
}
