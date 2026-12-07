// HKICO E3 (outline §8, Owner #11838 concept A v2 "ถนนตะเกียง / The Scholar's Road"): the Scratch path of the exam-paper
// course as a lantern road on one map. Presentation only: the model turns the paper facts the server already sent (slug,
// set, marked) into road stops; it never touches questions, answer keys, grading or scoring. SET 6–7 are special stages
// on the same map and keep their shipped class/course IDs (the caller passes them through untouched).
export type RoadLocale = 'en' | 'th';
export type RoadCopy = { en: string; th: string };
export type RoadGate = 'd1-hall' | 'd2-academy' | 'd3-port-gate' | 'd4-cliff-hall' | 'd6-qilin';
export type RoadStopState = 'done' | 'now' | 'ahead';
export interface RoadStop {
  slug: string;
  set: number;
  gate: RoadGate;
  title: RoadCopy;
  /** SET 6–7 (supplied) are the special stages of the road; the nine-pack papers are the regular gates. */
  special: boolean;
  /** false: the paper shows every question locked with nothing marked (the not-scored note stays the player's job). */
  marked: boolean;
  state: RoadStopState;
  model: string;
  seal: RoadCopy;
}
export interface ScholarRoad {
  stops: RoadStop[];
  now: number;
  done: number;
  /** Every gate finished, so the road shows the themed whole-paper review screen. */
  complete: boolean;
}

const modelUrl = (name: string) => `${import.meta.env.BASE_URL}course-wallpaper/${name}`;
export const ROAD_GATES: Record<RoadGate, { model: string; title: RoadCopy }> = {
  'd1-hall': { model: modelUrl('hkico-hall.glb'), title: { en: 'Lantern Hall', th: 'หอโคมไฟ' } },
  'd2-academy': { model: modelUrl('hkico-d2-academy-v2.glb'), title: { en: 'Scholar Academy', th: 'สำนักปราชญ์' } },
  'd3-port-gate': { model: modelUrl('hkico-d3-port-gate-v1.glb'), title: { en: 'Port Gate', th: 'ประตูท่าเรือ' } },
  'd4-cliff-hall': { model: modelUrl('hkico-d4-cliff-hall-v2.glb'), title: { en: 'Cliff Hall', th: 'หอผา' } },
  'd6-qilin': { model: modelUrl('hkico-d6-qilin-v1.glb'), title: { en: 'Jade Qilin', th: 'กิเลนหยก' } },
};
export const sealUrl = (kind: 'pass' | 'saved', locale: RoadLocale) =>
  `${import.meta.env.BASE_URL}course-wallpaper/hkico-seal-${kind}-${locale === 'en' ? 'en' : 'th'}.svg`;
export const ROAD_COURSE_NAME: RoadCopy = { en: "The Scholar's Road", th: 'เส้นทางสอบหลวง' };

type PaperFact = { slug: string; set: number; marked: boolean };
const order: readonly { slug: string; gate: RoadGate; title: RoadCopy; special: boolean }[] = [
  { slug: 'hkico-scratch-set4-final', gate: 'd1-hall', title: ROAD_GATES['d1-hall'].title, special: false },
  { slug: 'hkico-scratch-set6-final', gate: 'd2-academy', title: ROAD_GATES['d2-academy'].title, special: true },
  { slug: 'hkico-scratch-set7-final', gate: 'd3-port-gate', title: ROAD_GATES['d3-port-gate'].title, special: true },
  { slug: 'hkico-scratch-set8-final', gate: 'd4-cliff-hall', title: ROAD_GATES['d4-cliff-hall'].title, special: false },
  { slug: 'hkico-scratch-set9-final', gate: 'd6-qilin', title: ROAD_GATES['d6-qilin'].title, special: false },
];
const specialSeal: RoadCopy = { en: 'Special stage', th: 'ด่านพิเศษ' };
const gateSeal: RoadCopy = { en: 'Gate', th: 'ด่าน' };

/** The Scratch road from the paper facts the map already carries (no fetch, no grading). Slugs are the source of truth:
 * a paper missing from `papers` is simply not placed on the road, never guessed. */
export function scholarRoad(papers: readonly PaperFact[], completed: readonly string[]): ScholarRoad {
  const known = new Map(papers.map(p => [p.slug, p]));
  const stops: RoadStop[] = order.filter(step => known.has(step.slug)).map(step => {
    const paper = known.get(step.slug)!;
    return {
      slug: step.slug, set: paper.set, gate: step.gate, title: step.title, special: step.special, marked: paper.marked,
      state: 'ahead' as RoadStopState, model: ROAD_GATES[step.gate].model,
      seal: step.special ? specialSeal : gateSeal,
    };
  });
  const doneSlugs = new Set(completed);
  stops.forEach(stop => { if (doneSlugs.has(stop.slug)) stop.state = 'done'; });
  const now = stops.findIndex(stop => stop.state !== 'done');
  if (now >= 0) stops[now].state = 'now';
  const done = stops.filter(stop => stop.state === 'done').length;
  return { stops, now, done, complete: stops.length > 0 && done === stops.length };
}
