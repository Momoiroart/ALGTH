import type { BedKind } from './rules';
export type BedGrowthStage = 'planting' | 'sprouting' | 'grown';
export function bedGrowth(kind: BedKind, stage: BedGrowthStage): 'seed' | 'sprout' | BedKind {
  if (stage === 'planting') return 'seed';
  if (stage === 'sprouting') return 'sprout';
  return kind;
}
export function oasisBloom(s: { beds: number; planted: number; well: boolean }): boolean {
  return s.beds > 0 && s.planted === s.beds && s.well;
}
