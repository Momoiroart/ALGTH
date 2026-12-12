// HKICO E3 (outline §8, Owner #11838 concept A v2 "ถนนตะเกียง / The Scholar's Road"): the Scratch path of the exam-paper
// course as a lantern road on one map. Presentation only: the model turns the paper facts the server already sent (slug,
// set, marked) into road stops; it never touches questions, answer keys, grading or scoring. SET 6–7 are special stages
// on the same map and keep their shipped class/course IDs (the caller passes them through untouched).
export type RoadLocale = 'en' | 'th';
export type RoadCopy = { en: string; th: string };
export type RoadGate = 'd1-hall' | 'd2-academy' | 'd3-port-gate' | 'd4-cliff-hall' | 'd6-qilin';
export type RoadStopState = 'done' | 'now' | 'ahead';
/** E4: one road per language module (outline §3) plus the seal each gate stamps. */
export type RoadPath = 'scratch' | 'blockly' | 'python';
/** A completion is not a pass threshold. Paused is a marking policy, not a receipt. */
export type SealKind = 'completed' | 'paused';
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
  /** Only existing public pins, never reserved slots. */
  path: RoadPath;
  slot: 0;
  sealKind?: SealKind;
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
/** Painted still per gate for Lite / reduced motion / no-WebGL, rendered from the same 3D scene (text-free). Files are
 * produced by `.scratch/hkico-e4-road/render-stills.mjs`; until then the still path simply has no layer. */
export const stillUrl = (gate: RoadGate) => `${import.meta.env.BASE_URL}course-wallpaper/hkico-road-still-${gate}.webp`;
export const ROAD_COURSE_NAME: RoadCopy = { en: "The Scholar's Road", th: 'เส้นทางสอบหลวง' };

type PaperFact = { slug: string; set: number; marked: boolean };
// Existing papers only. Class filtering and future sets must never move an existing gate.
export const SET4 = 'hkico-scratch-set4-final';
export const ROAD_PINS = new Map<string, RoadGate>([
  [SET4, 'd1-hall'],
  ['hkico-scratch-set6-final', 'd2-academy'],
  ['hkico-scratch-set7-final', 'd3-port-gate'],
  ['hkico-scratch-set8-final', 'd4-cliff-hall'],
  ['hkico-scratch-set9-final', 'd6-qilin'],
  ['hkico-blockly-set4-final', 'd1-hall'],
  ['hkico-blockly-set5-final', 'd2-academy'],
  ['hkico-blockly-set6-final', 'd3-port-gate'],
  ['hkico-python-set4-final', 'd1-hall'],
  ['hkico-python-set5-final', 'd2-academy'],
  ['hkico-python-set7-final', 'd3-port-gate'],
]);
export const PATH_NAME = { scratch: 'Scratch', blockly: 'Blockly', python: 'Python' };
const specialSeal: RoadCopy = { en: 'Special stage', th: 'ด่านพิเศษ' };
const gateSeal: RoadCopy = { en: 'Gate', th: 'ด่าน' };

/** The Scratch road from the paper facts the map already carries (no fetch, no grading). Slugs are the source of truth:
 * a paper missing from `papers` is simply not placed on the road, never guessed. */
export function scholarRoad(papers: readonly PaperFact[], completed: readonly string[]): ScholarRoad {
  return scholarRoads(papers, completed).find(road => road.path === 'scratch')
    ?? { stops: [], now: -1, done: 0, complete: false };
}

export const ROAD_PATH_TITLES: Record<RoadPath, RoadCopy> = {
  scratch: { en: 'Scratch path', th: 'เส้นทาง Scratch' },
  blockly: { en: 'Blockly path', th: 'เส้นทาง Blockly' },
  python: { en: 'Python path', th: 'เส้นทาง Python' },
};
export const ROYAL_HALL: RoadCopy = { en: 'Royal exam hall', th: 'หอสอบหลวง' };
export const sealFor = (marked: boolean, done: boolean): SealKind | undefined =>
  !marked ? 'paused' : done ? 'completed' : undefined;
export const GATE_ORDER: readonly RoadGate[] = ['d1-hall', 'd2-academy', 'd3-port-gate', 'd4-cliff-hall', 'd6-qilin'];
export interface PathHall { title: RoadCopy; best: { score: number; total: number } | null }
export interface PathRoad {
  path: RoadPath; title: RoadCopy; stops: RoadStop[]; hall: PathHall;
  now: number; done: number; total: number; complete: boolean;
}
export type PathBest = Partial<Record<RoadPath, { score: number; total: number }>>;

/** Every road whose papers the catalog ships, in Scratch → Blockly → Python order. A path with no paper is omitted. */
export function scholarRoads(papers: readonly PaperFact[], completed: readonly string[], best: PathBest = {}): PathRoad[] {
  const known = new Map(papers.map(p => [p.slug, p]));
  const doneSlugs = new Set(completed);
  return (['scratch', 'blockly', 'python'] as const).flatMap(path => {
    const own = [...known.values()].filter(p => ROAD_PINS.has(p.slug) && p.slug === `hkico-${path}-set${p.set}-final`);
    if (!own.length) return [];
    const stops: RoadStop[] = own.sort((a, b) => a.set - b.set).map(paper => {
      const gate = ROAD_PINS.get(paper.slug)!;
      const done = doneSlugs.has(paper.slug);
      return {
        slug: paper.slug, set: paper.set, gate, title: ROAD_GATES[gate].title,
        special: path === 'scratch' && (paper.set === 6 || paper.set === 7), marked: paper.marked,
        state: (done ? 'done' : 'ahead') as RoadStopState, model: ROAD_GATES[gate].model,
        seal: path === 'scratch' && (paper.set === 6 || paper.set === 7) ? specialSeal : gateSeal,
        path, slot: 0 as const, sealKind: sealFor(paper.marked, done),
      };
    });
    const now = stops.findIndex(stop => stop.state !== 'done');
    if (now >= 0) stops[now].state = 'now';
    const done = stops.filter(stop => stop.state === 'done').length;
    const complete = done === stops.length;
    return [{
      path, title: ROAD_PATH_TITLES[path], stops, now, done, total: stops.length, complete,
      hall: { title: ROYAL_HALL, best: stops.some(stop => stop.marked) ? best[path] ?? null : null },
    }];
  });
}
