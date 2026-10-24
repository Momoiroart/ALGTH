import { WORLD_UPGRADES } from '@algorithmics/luau/world';
import type { Highlights } from './highlights';

export const badgeKey = (badge: Highlights['badges'][number]) => `${badge.id ?? badge.name.en ?? ''}:${badge.awardedAt}`;
export type NewRewards = { badges: string[]; places: string[] };
const empty = (): NewRewards => ({ badges: [], places: [] });

/** Session-only display identities. No XP, answers, names of children, storage or writes. */
export class RewardChanges {
  private scopes = new Map<string, Set<string>>();
  observe(learner: string, value?: Highlights): NewRewards {
    if (!learner || !value || !Number.isFinite(value.xp)) return empty();
    const badges = value.badges.slice(0, 256).map(badgeKey);
    const places = WORLD_UPGRADES.filter(place => value.xp >= place.xp).map(place => place.id);
    const ids = [...badges.map(id => `badge:${id}`), ...places.map(id => `place:${id}`)];
    const seen = this.scopes.get(learner);
    const added = seen ? { badges: badges.filter(id => !seen.has(`badge:${id}`)), places: places.filter(id => !seen.has(`place:${id}`)) } : empty();
    const next = new Set([...new Set([...(seen ?? []), ...ids])].slice(-512));
    this.scopes.delete(learner); this.scopes.set(learner, next);
    if (this.scopes.size > 8) this.scopes.delete(this.scopes.keys().next().value!);
    return added;
  }
}
