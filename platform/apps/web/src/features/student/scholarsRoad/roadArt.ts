import islands from './islands.png';
import type { RoadGate } from './roadModel';

// CP-HK1 composition while D1–D2 and subsequent pair renders are in production.
// Register only validated files. Legacy single-gate stills and the raw bridge are not compatible.
export interface RoadArt {
  bridge?: { url: string; span: number };
  stills: Partial<Record<RoadGate, string>>;
}
export const roadArt: RoadArt = { stills: {} };
export const pairPoster = (gate: RoadGate, art = roadArt) => art.stills[gate] ?? islands;
export function pairAt(gates: readonly RoadGate[], index: number) {
  const start = Math.max(0, Math.min(index, gates.length - 2));
  return gates.slice(start, start + 2);
}
