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
/** pass: marked paper done; saved: answers kept; paused: the paper saves answers and is not scored yet (Blockly 6,
 * Python 7 — indigo seal). */
export type SealKind = 'pass' | 'saved' | 'paused';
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
  /** E4: the path this stop belongs to, and the seal the map stamps (paused-save papers get the indigo seal). */
  path?: RoadPath;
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
/** pass/saved have their own D8 seals; the paused-save paper reuses the saved seal tinted indigo by CSS until Art-Director
 * ships a dedicated paused seal. */
export const sealUrl = (kind: SealKind, locale: RoadLocale) =>
  `${import.meta.env.BASE_URL}course-wallpaper/hkico-seal-${kind === 'pass' ? 'pass' : 'saved'}-${locale === 'en' ? 'en' : 'th'}.svg`;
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
      seal: step.special ? specialSeal : gateSeal, path: 'scratch' as RoadPath,
      sealKind: sealFor(paper.marked, false),
    };
  });
  const doneSlugs = new Set(completed);
  stops.forEach(stop => { if (doneSlugs.has(stop.slug)) stop.state = 'done'; });
  const now = stops.findIndex(stop => stop.state !== 'done');
  if (now >= 0) stops[now].state = 'now';
  const done = stops.filter(stop => stop.state === 'done').length;
  return { stops, now, done, complete: stops.length > 0 && done === stops.length };
}

// E4 (outline §3, §4): three language roads on one map, each ending at the royal exam hall ("หอสอบหลวง") that sums the
// path's best score. Everything is derived from the paper facts the catalog already carries; SET 6–7 stay special
// stops of the Scratch road with their shipped IDs, and the paused-save papers (Blockly 6, Python 7) carry the indigo
// "saved, waiting to be marked" seal. Presentation only: no questions, keys, grading or writes.
export const ROAD_PATH_TITLES: Record<RoadPath, RoadCopy> = {
  scratch: { en: 'Scratch path', th: 'เส้นทาง Scratch' },
  blockly: { en: 'Blockly path', th: 'เส้นทาง Blockly' },
  python: { en: 'Python path', th: 'เส้นทาง Python' },
};
export const ROYAL_HALL: RoadCopy = { en: 'Royal exam hall', th: 'หอสอบหลวง' };
export const PAUSED_SEAL: RoadCopy = { en: 'Saved, waiting to be marked', th: 'บันทึกไว้ รอตรวจ' };
export const sealFor = (marked: boolean, done: boolean): SealKind => !marked ? 'paused' : done ? 'pass' : 'saved';
/** Gate order on a path: the approved A v2 lantern-road stops, in order (D1 hall first, the hall of the path is last). */
const GATE_ORDER: readonly RoadGate[] = ['d1-hall', 'd2-academy', 'd3-port-gate', 'd4-cliff-hall', 'd6-qilin'];
export interface PathHall { title: RoadCopy; best: { score: number; total: number } | null; seal: SealKind }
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
    const own = [...known.values()].filter(p => p.slug.startsWith(`hkico-${path}-set`) && p.slug.endsWith('-final'));
    if (!own.length) return [];
    const stops: RoadStop[] = own.sort((a, b) => a.set - b.set).map((paper, index) => {
      const gate = GATE_ORDER[index % GATE_ORDER.length];
      const done = doneSlugs.has(paper.slug);
      return {
        slug: paper.slug, set: paper.set, gate, title: ROAD_GATES[gate].title,
        special: path === 'scratch' && (paper.set === 6 || paper.set === 7), marked: paper.marked,
        state: (done ? 'done' : 'ahead') as RoadStopState, model: ROAD_GATES[gate].model,
        seal: path === 'scratch' && (paper.set === 6 || paper.set === 7) ? specialSeal : gateSeal,
        path, sealKind: sealFor(paper.marked, done),
      };
    });
    const now = stops.findIndex(stop => stop.state !== 'done');
    if (now >= 0) stops[now].state = 'now';
    const done = stops.filter(stop => stop.state === 'done').length;
    const complete = done === stops.length;
    return [{
      path, title: ROAD_PATH_TITLES[path], stops, now, done, total: stops.length, complete,
      hall: { title: ROYAL_HALL, best: best[path] ?? null, seal: complete ? 'pass' : 'saved' },
    }];
  });
}
