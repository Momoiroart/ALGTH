// The "You did it" card's numbers (the Owner's idea 1, 5 Oct), worked out only from what complete_lesson returns
// (supabase/migrations/20260926020000_learning.sql): xpAwarded = 50 for the lesson, +20 with no hint and no shown
// answer, +10 for a locked prediction that was right; totalXp after the award; a level every 200 XP (highlights.ts).
// celebration.test.ts reads these numbers back from complete_lesson's SQL.
import { WORLD_UPGRADES } from '@algorithmics/luau/world';
import { levelFor, XP_PER_LEVEL } from './highlights';

export const LESSON_XP = 50;
export const NO_HINTS_XP = 20;
export const PREDICTION_XP = 10;
export type XpPart = { part: 'lesson' | 'noHints' | 'prediction'; xp: number };

/**
 * The award split into its labelled parts. 50, 60, 70 and 80 are the only totals complete_lesson gives; anything else
 * (0 for a repeat finish, or a total no rule makes) has no split, so the card shows the total alone and invents nothing.
 */
export function xpSplit(xp: number): XpPart[] {
  const extra = xp - LESSON_XP;
  // No other guard: the sum check below already refuses any total these parts cannot make (40, 52.5, NaN).
  const parts: XpPart[] = [{ part: 'lesson', xp: LESSON_XP }];
  if (extra >= NO_HINTS_XP) parts.push({ part: 'noHints', xp: NO_HINTS_XP });
  if (extra % NO_HINTS_XP === PREDICTION_XP) parts.push({ part: 'prediction', xp: PREDICTION_XP });
  return parts.reduce((sum, part) => sum + part.xp, 0) === xp ? parts : [];
}

/**
 * The level bar: where it starts (the total before this award) and ends (the total now), each as a fraction of its own
 * level, the level now, the XP still needed for the next one, and whether this award crossed into a new level (the bar
 * then fills to the end, starts again empty and fills to the new total).
 */
export function levelProgress(totalXp: number, xpAwarded: number) {
  const now = Math.max(0, totalXp); const before = Math.max(0, now - Math.max(0, xpAwarded));
  const level = levelFor(now); const into = now - (level - 1) * XP_PER_LEVEL;
  return { level, from: (before % XP_PER_LEVEL) / XP_PER_LEVEL, to: into / XP_PER_LEVEL, toNext: XP_PER_LEVEL - into, levelUp: level > levelFor(before) };
}

/**
 * The place in My world this award opened (Relief's 12:23 P3 7): the highest WORLD_UPGRADES threshold crossed from the
 * total before the award to the total now, or null. The places open at 100, 200 and 400 XP, not every level, so the
 * card links to the world only when there is something new in it.
 */
export function placeOpened(totalXp: number, xpAwarded: number) {
  const now = Math.max(0, totalXp); const before = Math.max(0, now - Math.max(0, xpAwarded));
  return [...WORLD_UPGRADES].reverse().find(place => before < place.xp && now >= place.xp) ?? null;
}
