// My world grows (the Owner's idea 2, 5 Oct): the three places already built into the Luau world (WORLD_UPGRADES:
// garden island, blossom pond, stargazer tower) open from the learner's own XP total, the sum of xp_ledger that Home
// shows (useHighlights). Only the thresholds come from the Luau package (its ./world entry: plain data, no runtime or
// three.js), so My World stays light.
import { WORLD_UPGRADES, type UpgradeId } from '@algorithmics/luau/world';

export type PlaceState = 'unlocked' | 'next' | 'later';
export type Place = (typeof WORLD_UPGRADES)[number] & { state: PlaceState; toGo: number; progress: number };

/** The ids of every place the XP total has reached, in threshold order (the Luau world's `upgrades`). */
export function unlockedUpgrades(xp: number): UpgradeId[] {
  const total = Number.isFinite(xp) ? xp : 0;
  return WORLD_UPGRADES.filter(place => total >= place.xp).map(place => place.id);
}

/**
 * Every place with its state for My World: reached ('unlocked'), the first one not reached ('next', with the XP still
 * to go and how far the learner is from the place before it), and the ones after it ('later').
 */
export function worldPlaces(xp: number): Place[] {
  const total = Math.max(0, Number.isFinite(xp) ? xp : 0);
  const next = WORLD_UPGRADES.findIndex(place => total < place.xp);
  return WORLD_UPGRADES.map((place, index) => {
    if (next === -1 || index < next) return { ...place, state: 'unlocked', toGo: 0, progress: 1 };
    if (index > next) return { ...place, state: 'later', toGo: place.xp - total, progress: 0 };
    const from = index ? WORLD_UPGRADES[index - 1]!.xp : 0;
    return { ...place, state: 'next', toGo: place.xp - total, progress: (total - from) / (place.xp - from) };
  });
}
