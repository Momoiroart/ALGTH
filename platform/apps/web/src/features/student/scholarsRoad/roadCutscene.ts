// HKICO E3+E4: first-time cutscene/tutorial models on the Scholar's Road. One seen-bit per learner and module through
// pageTourModel's tourMemory (localStorage `algth.tour.v1:<learner>:<module> = 1` only — never answers, names or content).
// Outline §5 lists five first meetings: the course itself (E3, `course`), the first sample question's lock/feedback
// (team-authored non-exam sample only), the playground's first run, the first result screen, and the first paused-set
// save. Each is skipable and its copy exists in TH and EN.
import { tourMemory } from '../../shell/pageTourModel';
import type { RoadCopy, RoadLocale } from './roadModel';

export type RoadTourModule = 'course' | 'sample-lock' | 'playground' | 'result' | 'paused-set';
export interface RoadTourStep { key: string; copy: RoadCopy; selector: string }
export interface RoadTour { module: RoadTourModule; steps: readonly RoadTourStep[]; copy: RoadCopy }

/** Storage keys stay stable so a learner who saw the course tour in E3 is not shown it again. */
export const ROAD_TOUR_KEYS: Record<RoadTourModule, string> = {
  course: 'hkico-road',
  'sample-lock': 'hkico-road-sample',
  playground: 'hkico-road-playground',
  result: 'hkico-road-result',
  'paused-set': 'hkico-road-paused',
};
const step = (key: string, selector: string, en: string, th: string): RoadTourStep => ({ key, selector, copy: { en, th } });

export const ROAD_TOURS: Record<RoadTourModule, RoadTour> = {
  course: {
    module: 'course',
    copy: { en: 'The road opens', th: 'เริ่มเส้นทาง' },
    steps: [
      step('welcome', '[data-road="map"]', 'This is the Scholar\u2019s Road. Each lantern is one exam paper.', 'นี่คือเส้นทางสอบหลวง โคมไฟแต่ละดวงคือข้อสอบหนึ่งชุด'),
      step('paths', '[data-road="paths"]', 'Three paths: Scratch, Blockly and Python.', 'มีสามเส้นทาง: Scratch, Blockly และ Python'),
      step('special', '[data-road="stop-special"]', 'Lanterns with a ribbon are the SET 6\u20137 special stages.', 'โคมไฟที่มีริบบิ้นคือด่านพิเศษ SET 6\u20137'),
      step('review', '[data-road="review"]', 'When every gate is done, review the whole paper here.', 'เมื่อผ่านครบทุกด่าน จะกลับมาทบทวนข้อสอบทั้งชุดได้ที่นี่'),
    ],
  },
  // Team-authored sample only: never a real paper question, key or mark.
  'sample-lock': {
    module: 'sample-lock',
    copy: { en: 'One pick, then locked', th: 'เลือกครั้งเดียวแล้วล็อก' },
    steps: [
      step('rule', '[data-tour="sample"]', 'Try this sample. Once you pick, the answer locks.', 'ลองข้อตัวอย่างนี้ พอเลือกแล้วคำตอบจะล็อก'),
      step('locked', '[data-tour="sample-locked"]', 'Locked. This is what a checked answer looks like.', 'ล็อกแล้ว นี่คือหน้าตาของคำตอบที่ถูกตรวจ'),
    ],
  },
  playground: {
    module: 'playground',
    copy: { en: 'Try the code', th: 'ลองโค้ด' },
    steps: [
      step('run', '[data-tour="playground"]', 'The qilin hops into the code pane. Press Run once.', 'กิเลนกระโดดลงช่องโค้ด กด Run หนึ่งครั้ง'),
    ],
  },
  result: {
    module: 'result',
    copy: { en: 'The seal on the map', th: 'ตราประทับบนแผนที่' },
    steps: [
      step('stamp', '[data-road="review"]', 'The red seal stamps your gate on the map.', 'ตราชาดจะประทับด่านของเราลงบนแผนที่'),
      step('wrong', '[data-tour="result-marks"]', 'Open a wrong question, then start a new round.', 'เปิดข้อที่ผิด แล้วเริ่มรอบใหม่ได้'),
    ],
  },
  'paused-set': {
    module: 'paused-set',
    copy: { en: 'Save now, marked later', th: 'บันทึกไว้ก่อน รอตรวจ' },
    steps: [
      step('save', '[data-tour="paused-save"]', 'This set saves your answers and waits to be marked.', 'ชุดนี้จะเก็บคำตอบไว้ และรอตรวจภายหลัง'),
      step('seal', '[data-road="paused-seal"]', 'The indigo seal means saved, not scored.', 'ตราสีครามหมายถึงบันทึกแล้ว ยังไม่คิดคะแนน'),
    ],
  },
};

export const ROAD_TOUR_STEPS: readonly RoadTourStep[] = ROAD_TOURS.course.steps;
/** Backwards-compatible course tour (E3 API): `roadTour(storage)` was the Scratch road's one introduction. */
export function roadTour(storage: Pick<Storage, 'getItem' | 'setItem'> | null) {
  return tourFor('course', storage);
}
/** One introduction per learner and module; a `null` storage keeps the bit in the session only. */
export function tourFor(module: RoadTourModule, storage: Pick<Storage, 'getItem' | 'setItem'> | null) {
  const memory = tourMemory(storage);
  return {
    seen: (learner: string) => memory.seen(learner, ROAD_TOUR_KEYS[module]),
    mark: (learner: string) => memory.mark(learner, ROAD_TOUR_KEYS[module]),
  };
}
export const roadTourSteps = (locale: RoadLocale) => localizedSteps('course', locale);
export const tourSteps = (module: RoadTourModule, locale: RoadLocale) =>
  localizedSteps(module, locale);
const localizedSteps = (module: RoadTourModule, locale: RoadLocale) =>
  ROAD_TOURS[module].steps.map(step => ({ key: step.key, selector: step.selector, copy: step.copy[locale] }));
