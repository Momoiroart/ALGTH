import { HKICO_PAPERS_VERSION, restrictedPapers } from '@algorithmics/posn/catalog';
import type { MapLesson } from '../../courseMapModel';

export const tiers = [
  { threshold: 0, id: 'novice', th: 'ฝึกหัด', en: 'Novice' },
  { threshold: 1, id: 'disciple', th: 'ศิษย์สำนัก', en: 'Disciple' },
  { threshold: 3, id: 'scholar', th: 'บัณฑิต', en: 'Scholar' },
  { threshold: 5, id: 'grand-scholar', th: 'ปราชญ์หลวง', en: 'Grand Scholar' },
  { threshold: 7, id: 'algorithm-sage', th: 'เซียนอัลกอริทึม', en: 'Algorithm Sage' },
] as const;

// The version alone must not extend the nine-lantern ladder to future catalog additions.
const setNumbers = { scratch: [4, 8, 9], blockly: [4, 5, 6], python: [4, 5, 7] };
const official = new Map(restrictedPapers.filter(p =>
  p.contentVersion === HKICO_PAPERS_VERSION && setNumbers[p.language].includes(p.set)
).map(p => [p.lessonId, p]));
export const isOfficial = (id: string, slug: string) => official.get(id)?.slug === slug;
type Evidence = Pick<MapLesson, 'id' | 'slug' | 'contentVersion' | 'state'> & { learnerId?: string };

// Only pass the merged course map for the signed-in learner, never actor-agnostic storage.
export function deriveRank(learner: string, lessons: readonly Evidence[]) {
  const ids = new Set<string>();
  for (const row of lessons) {
    if (!learner || (row.learnerId !== undefined && row.learnerId !== learner)) continue;
    if (!isOfficial(row.id, row.slug) || row.contentVersion !== HKICO_PAPERS_VERSION) continue;
    if (row.state === 'completed' || row.state === 'mastered') ids.add(row.id);
  }
  const count = ids.size;
  const next = tiers.findIndex(t => t.threshold > count);
  const tier = tiers[next < 0 ? tiers.length - 1 : next - 1];
  return { learner, count, tier, next: next < 0 ? undefined : tiers[next], ids: ids as ReadonlySet<string> };
}
export type Rank = ReturnType<typeof deriveRank>;

// A summary alone, including a browser reload, cannot create a transition. Require a
// prior question in this mounted session and exactly one new, matching official ID.
export function rankAdvance(before: Rank | undefined, after: Rank, active: string) {
  return !!before && before.learner === after.learner && !before.ids.has(active)
    && after.ids.has(active) && after.count === before.count + 1
    && [...before.ids].every(id => after.ids.has(id))
    && after.tier.threshold > before.tier.threshold;
}
