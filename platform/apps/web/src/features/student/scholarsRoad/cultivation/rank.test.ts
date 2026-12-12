import { describe, expect, it } from 'vitest';
import { HKICO_PAPERS_VERSION, restrictedPapers } from '@algorithmics/posn/catalog';
import { deriveRank, rankAdvance, tiers } from './rank';

const catalog = restrictedPapers.map(p => ({
  id: p.lessonId, slug: p.slug, contentVersion: p.contentVersion, marked: p.marked, state: 'completed' as const,
}));
const official = catalog.filter(p => p.contentVersion === HKICO_PAPERS_VERSION);
const first = official[0];
const rank = (n: number) => deriveRank('student', official.slice(0,n));

describe('Cultivation is derived from the signed-in course map', () => {
  it.each([0,1,2,3,4,5,6,7,8,9])('derives %i sets with the approved thresholds', count => {
    expect(official).toHaveLength(9);
    const result = rank(count);
    const index = [0,1,1,2,2,3,3,4,4,4][count];
    expect(result.count).toBe(count);
    expect(result.tier).toEqual(tiers[index]);
    expect(result.next).toBe(tiers[index + 1]);
    expect(rankAdvance(count ? rank(count - 1) : undefined, result, official[count-1]?.id ?? ''))
      .toBe([1,3,5,7].includes(count));
  });

  it('reaches Algorithm Sage with the seven marked sets alone', () => {
    const marked = official.filter(p => p.marked);
    expect(marked).toHaveLength(7);
    const before = deriveRank('student', marked.slice(0, 6));
    const after = deriveRank('student', marked);
    expect(before.tier.id).toBe('grand-scholar');
    expect(after.tier.id).toBe('algorithm-sage');
    expect(after.next).toBeUndefined();
    expect(rankAdvance(before, after, marked[6].id)).toBe(true);
  });

  it('rejects other students, specials, mismatched metadata, saves, drafts and unknown IDs', () => {
    const rows = [
      ...catalog.filter(p => p.contentVersion !== HKICO_PAPERS_VERSION),
      { ...first, learnerId:'someone-else' },
      { ...first, id: 'unknown' },
      { ...first, contentVersion: 'other' },
      { ...first, contentVersion: undefined },
      { ...first, slug: 'hkico-python-set1-final' },
      { ...first, state:'current' as const, saved: true, finished:true, score:20 },
      { ...first, state:'ready' as const }, { ...first, state:'locked' as const },
    ];
    expect(deriveRank('student',rows).count).toBe(0);
    expect(deriveRank('',catalog).count).toBe(0);
  });

  it('deduplicates classes and retakes, leaves the input and catalog untouched', () => {
    const rows = Object.freeze([Object.freeze({ ...first, classId:'a' }), Object.freeze({ ...first, classId:'b', round:3 }),
      Object.freeze({ ...official[1], state:'mastered' as const, learnerId:'student' })]);
    const snapshot = JSON.stringify([rows,restrictedPapers]);
    expect(deriveRank('student',rows).count).toBe(2);
    expect(deriveRank('student',[...rows].reverse()).count).toBe(2);
    expect(JSON.stringify([rows,restrictedPapers])).toBe(snapshot);
  });

  it('requires a single newly completed active set, in the same account, without losing an existing set', () => {
    expect(rankAdvance(rank(2), rank(3), first.id)).toBe(false);
    expect(rankAdvance(rank(2), rank(2), first.id)).toBe(false);
    expect(rankAdvance(rank(1), rank(3), official[2].id)).toBe(false);
    expect(rankAdvance(rank(2), deriveRank('other',official.slice(0,3)), official[2].id)).toBe(false);
    expect(rankAdvance(rank(2), deriveRank('student',official.slice(1,4)), official[2].id)).toBe(false);
  });
});
