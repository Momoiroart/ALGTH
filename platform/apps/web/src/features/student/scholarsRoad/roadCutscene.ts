// HKICO E3: the first-time cutscene/tutorial on the Scholar's Road. Skipable, seen-bit only — like pageTourModel it
// stores just `algth.tour.v1:<learner>:<module> = 1` in localStorage (never lesson content, answers or names).
import { tourMemory } from '../../shell/pageTourModel';
import type { RoadCopy, RoadLocale } from './roadModel';

const ROAD_TOUR_MODULE = 'hkico-road';

export interface RoadTourStep { key: string; copy: RoadCopy; selector: string }
export const ROAD_TOUR_STEPS: readonly RoadTourStep[] = [
  {
    key: 'welcome', selector: '[data-road="map"]',
    copy: { en: 'This is the Scholar\u2019s Road. Each lantern is one Scratch exam paper.', th: 'นี่คือเส้นทางสอบหลวง โคมไฟแต่ละดวงคือข้อสอบ Scratch หนึ่งชุด' },
  },
  {
    key: 'special', selector: '[data-road="stop-special"]',
    copy: { en: 'Lanterns with a ribbon are the SET 6\u20137 special stages.', th: 'โคมไฟที่มีริบบิ้นคือด่านพิเศษ SET 6\u20137' },
  },
  {
    key: 'review', selector: '[data-road="review"]',
    copy: { en: 'When every gate is done, review the whole paper here.', th: 'เมื่อผ่านครบทุกด่าน จะกลับมาทบทวนข้อสอบทั้งชุดได้ที่นี่' },
  },
];

/** One introduction per learner for the whole road; a `null` storage keeps the bit in the session only. */
export function roadTour(storage: Pick<Storage, 'getItem' | 'setItem'> | null) {
  const memory = tourMemory(storage);
  return {
    seen: (learner: string) => memory.seen(learner, ROAD_TOUR_MODULE),
    mark: (learner: string) => memory.mark(learner, ROAD_TOUR_MODULE),
  };
}
export const roadTourSteps = (locale: RoadLocale) =>
  ROAD_TOUR_STEPS.map(step => ({ key: step.key, selector: step.selector, copy: step.copy[locale] }));
