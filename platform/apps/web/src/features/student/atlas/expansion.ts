import { HKICO_PAPERS_COURSE, HKICO_PAPERS_VERSION, paperFor, restrictedPapers, type RestrictedPaper } from '@algorithmics/posn/catalog';
import { MARS_M1_VERSION } from '@algorithmics/posn/mars';
import { lessonLink, type MapLesson } from '../courseMapModel';
import { findRestrictedTest } from '../players/restrictedTests';

export type Expansion = 'mars' | 'hkico';
type Copy = { th: string; en: string };
type MarsPlace = { slug: string; lessonId?: string; name: Copy; title: Copy; goal: Copy };
export const MARS_MODULE = 'e3000000-0000-4000-8000-000000000001';
export const MARS_COURSE = 'd1000000-0000-4000-8000-000000000030';
export const PAPERS_COURSE = 'd1000000-0000-4000-8000-000000000031';

export const marsPlaces: readonly MarsPlace[] = [
  { slug: 'mars-m1l1', lessonId: 'f3000000-0000-4000-8000-000000000001',
    name: { th: 'ส่งแบตเตอรี่', en: 'Battery run' }, title: { th: 'ส่งแบตเตอรี่เข้าฐาน', en: 'Deliver the battery' },
    goal: { th: 'พาโรเวอร์ไปส่งแบตเตอรี่ที่ฐาน', en: 'Guide the rover back to base.' } },
  { slug: 'mars-m1l2', lessonId: 'f3000000-0000-4000-8000-000000000002',
    name: { th: 'พลังแสงอาทิตย์', en: 'Solar array' }, title: { th: 'เปิดพลังแผงโซลาร์', en: 'Power the panels' },
    goal: { th: 'ใช้คำสั่งทำซ้ำเปิดแผงโซลาร์', en: 'Use Repeat to power the panels.' } },
  { slug: 'mars-m1l3', lessonId: 'f3000000-0000-4000-8000-000000000003',
    name: { th: 'วางแผนเส้นทาง', en: 'Plan a route' }, title: { th: 'วางแผนเส้นทาง', en: 'Plan the route' },
    goal: { th: 'จัดวางสิ่งของแล้ววางแผนให้โรเวอร์', en: 'Arrange the objects and plan a route.' } },
  { slug: 'mars-m1l4', lessonId: 'f3000000-0000-4000-8000-000000000004',
    name: { th: 'ปลุกฐาน', en: 'Wake the base' }, title: { th: 'ปลุกฐานให้ทำงาน', en: 'Wake the base' },
    goal: { th: 'ส่งสัญญาณให้ฐานเริ่มทำงาน', en: 'Send a signal to wake the base.' } },
  // No seeded UUID for the exhibition in 1016a687. Only a current, scoped server row can supply it.
  { slug: 'mars-m1l5', name: { th: 'นิทรรศการ', en: 'Exhibition' }, title: { th: 'นิทรรศการ Mars', en: 'Mars exhibition' },
    goal: { th: 'เลือกเรื่องแล้วเปิดป้ายทั้งสองจุด', en: 'Pick a story and power both signs.' } },
];

export const paperTracks = [
  { language: 'scratch', title: 'Scratch', sets: [4, 8, 9], moduleId: 'e3100000-0000-4000-8000-000000000001' },
  { language: 'blockly', title: 'Blockly', sets: [4, 5, 6], moduleId: 'e3100000-0000-4000-8000-000000000002' },
  { language: 'python', title: 'Python', sets: [4, 5, 7], moduleId: 'e3100000-0000-4000-8000-000000000003' },
] as const;

export type ExpansionStop = {
  index: number; lesson: MapLesson; name: Copy; title: Copy; goal: Copy;
  paper?: RestrictedPaper;
};

function unique(rows: readonly MapLesson[], slug: string) {
  const matches = rows.filter(row => row.slug === slug);
  const row = matches[0];
  return matches.length === 1 && row?.id && rows.filter(other => other.id === row.id).length === 1 ? row : undefined;
}

export function marsStops(rows: readonly MapLesson[]): ExpansionStop[] {
  return marsPlaces.flatMap((place, index) => {
    const lesson = unique(rows, place.slug);
    if (!lesson || paperFor(lesson.id) || lesson.courseId !== MARS_COURSE || lesson.moduleId !== MARS_MODULE ||
      lesson.contentVersion !== MARS_M1_VERSION || (place.lessonId && lesson.id !== place.lessonId)) return [];
    if (!place.lessonId && marsPlaces.some(p => p.lessonId === lesson.id)) return [];
    return [{ index, lesson, name: place.name, title: place.title, goal: place.goal }];
  });
}

// Same organization-level visibility as roadEntries. Never combine supplied tests with the nine official papers.
export function paperStops(rows: readonly MapLesson[]): ExpansionStop[] {
  return paperTracks.flatMap((track, path) => track.sets.flatMap((set, position) => {
    const paper = restrictedPapers.find(p => p.contentVersion === HKICO_PAPERS_VERSION &&
      p.language === track.language && p.set === set);
    if (!paper) return [];
    const lesson = unique(rows, paper.slug);
    if (!lesson || lesson.id !== paper.lessonId || lesson.courseId !== PAPERS_COURSE ||
      lesson.moduleId !== track.moduleId || lesson.contentVersion !== paper.contentVersion || lesson.state === 'locked') return [];
    return [{ index: path * 3 + position, lesson, paper,
      name: { th: track.title, en: track.title },
      title: { th: `${track.title} · ชุดที่ ${set}`, en: `${track.title} · Set ${set}` },
      goal: paper.marked
        ? { th: 'อ่านคำแนะนำก่อนเริ่มทำข้อสอบ', en: 'Read the instructions before starting.' }
        : { th: 'ชุดนี้ยังไม่คิดคะแนน', en: 'This set is not scored.' },
    }];
  }));
}

export function expansionFor(course: { slug: string; id: string }, unit: string): Expansion | undefined {
  if (course.slug === 'mars' && course.id === MARS_COURSE && unit === MARS_MODULE) return 'mars';
  if (course.slug === HKICO_PAPERS_COURSE && course.id === PAPERS_COURSE) return 'hkico';
  return undefined;
}

export function openStop(stop: ExpansionStop, classId: string) {
  const { lesson, paper } = stop;
  if (lesson.state === 'locked') return;
  if (!paper) return lesson.courseId === MARS_COURSE ? lessonLink(lesson.id, classId, lesson) : undefined;
  if (lesson.courseId !== PAPERS_COURSE || lesson.contentVersion !== HKICO_PAPERS_VERSION ||
    paper.contentVersion !== HKICO_PAPERS_VERSION || lesson.slug !== paper.slug) return;
  // The legacy adapter has no set field. Only the Exam Room v2 adapter (014fa063)
  // forwards this exact paper number. Do not fall back to a legacy or practice URL.
  const test = findRestrictedTest(lesson.slug);
  if (!test || !('set' in test) || test.set !== paper.set || test.lessonId !== paper.lessonId ||
    test.courseVersionId !== paper.courseVersionId || test.language !== paper.language ||
    test.marked !== paper.marked || lesson.id !== paper.lessonId) return;
  return lessonLink(paper.lessonId);
}
