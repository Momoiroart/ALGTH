import { describe, expect, it } from 'vitest';
import { RewardChanges, badgeKey } from './rewards';
import type { Highlights } from './highlights';
const badge = { id: 'synthetic-badge', name: { en: 'Discovery', th: 'การค้นพบ' }, awardedAt: '2026-10-12T00:00:00Z' };
const value = (xp = 0, badges: Highlights['badges'] = []): Highlights => ({ xp, badges, compliments: [] });
describe('truthful reward display identities', () => {
  it('does not reveal historical awards on the first visit or a different learner', () => {
    const model = new RewardChanges(); expect(model.observe('A', value(400, [badge]))).toEqual({ badges: [], places: [] });
    expect(model.observe('B', value(400, [badge]))).toEqual({ badges: [], places: [] });
  });
  it('reveals only new saved badges and crossed place thresholds, once', () => {
    const model = new RewardChanges(); model.observe('A', value(90));
    expect(model.observe('A', value(100, [badge]))).toEqual({ badges: [badgeKey(badge)], places: ['garden'] });
    expect(model.observe('A', value(100, [badge]))).toEqual({ badges: [], places: [] });
    model.observe('A', value()); // A rollback/removal is not a new celebration when it reappears.
    expect(model.observe('A', value(100, [badge]))).toEqual({ badges: [], places: [] });
  });
  it('ignores failed/missing data, invalid totals and anonymous observations', () => {
    const model = new RewardChanges(); model.observe('A', value(90));
    model.observe('A'); model.observe('A', value(NaN, [badge])); model.observe('', value(400, [badge]));
    expect(model.observe('A', value(100, [badge])).badges).toEqual([badgeKey(badge)]);
  });
  it('evicts old learner scopes as baselines, never as fresh awards', () => {
    const model = new RewardChanges(); model.observe('old', value());
    for (let i = 0; i < 9; i++) model.observe(String(i), value());
    expect(model.observe('old', value(400, [badge]))).toEqual({ badges: [], places: [] });
  });
});
