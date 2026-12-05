// Lightweight course facts for the platform shell (no lesson text, traces or React).
// The database stores the same version string on every POSN lesson (lessons.content_version), in POSN C and in the
// POSN Python course (the Owner 16 Oct: its own course; its course version is posn-py-2026-10-v1, its lessons keep this);
// the course map only offers lessons whose version and slug this build ships.
export const POSN_CONTENT_VERSION = 'posn-2026-09-v1';
// A separate namespace/version; never admit supplied tests into a legacy course.
export const SUPPLIED_SCRATCH_COURSE = 'hkico-scratch-supplied';
export const SUPPLIED_SCRATCH_VERSION = 'hkico-sc-supplied-2026-11-v1';
export const suppliedScratchSlugs: ReadonlySet<string> = new Set(['hkico-scratch-set6-final', 'hkico-scratch-set7-final']);
/** The nine approved HKICO paper sets (Director 11:33, Engineer2 pack base d12869a2): their own unpublished course and
 *  version, so they never share a course or version with SET 6–7 or the authored HKICO courses. */
export const HKICO_PAPERS_COURSE = 'hkico-papers';
export const HKICO_PAPERS_VERSION = 'hkico-papers-2026-12-v1';
export type PaperLanguage = 'scratch' | 'blockly' | 'python';
export interface RestrictedPaper {
  language: PaperLanguage; set: number; slug: string; lessonId: string; courseVersionId: string; contentVersion: string;
  /** false: every question is shown and locked, none is marked or scored (Blockly 6, Python 7: waiting on the source owner). */
  marked: boolean;
}
const languageDigit: Record<PaperLanguage, number> = { scratch: 1, blockly: 2, python: 3 };
const paper = (language: PaperLanguage, set: number, marked = true): RestrictedPaper => ({
  language, set, slug: `hkico-${language}-set${set}-final`, marked,
  lessonId: `f1810000-0000-4000-8000-${String(languageDigit[language] * 1000 + set).padStart(12, '0')}`,
  courseVersionId: 'd1000000-0000-4000-8000-000000000131', contentVersion: HKICO_PAPERS_VERSION,
});
/** Public identifiers only (no question text, media or keys). SET 6–7 keep their shipped IDs. */
export const restrictedPapers: readonly RestrictedPaper[] = [
  ...[6, 7].map(set => ({ language: 'scratch' as const, set, slug: `hkico-scratch-set${set}-final`, marked: true,
    lessonId: `f1800000-0000-4000-8000-00000000000${set}`, courseVersionId: 'd1000000-0000-4000-8000-000000000108', contentVersion: SUPPLIED_SCRATCH_VERSION })),
  paper('scratch', 4), paper('scratch', 8), paper('scratch', 9),
  paper('blockly', 4), paper('blockly', 5), paper('blockly', 6, false),
  paper('python', 4), paper('python', 5), paper('python', 7, false),
];
export const paperFor = (lessonId: string) => restrictedPapers.find(p => p.lessonId === lessonId);
export const isRestrictedLesson = (lessonId: string) => restrictedPapers.some(p => p.lessonId === lessonId);
export const hkicoPaperSlugs: ReadonlySet<string> = new Set(restrictedPapers.filter(p => p.contentVersion === HKICO_PAPERS_VERSION).map(p => p.slug));
export const lessonSlugs: ReadonlySet<string> = new Set([
  'posn-2560-q1', 'posn-2560-q2', 'posn-2560-q3', 'posn-2562-q2', 'posn-2567m-q1', 'posn-2560-q9', 'posn-2566m-q3',
  'posn-2566m-q7', 'posn-2564-q6', 'posn-2566e-q6', 'posn-2566m-q4', 'posn-2566m-q6', 'posn-2567m-q4',
  'posn-2567m-q6', 'posn-2564-q7', 'posn-2567m-q3', 'posn-2564-q1', 'posn-2564-q3', 'posn-2565-q9', 'posn-2561-q5',
  'posn-2562-q3', 'posn-2562-q8', 'posn-2563-q2', 'posn-2564-q4', 'posn-2565-q1', 'posn-2566m-q2', 'posn-2566m-q5',
  'posn-2567m-q5', 'posn-2567m-q7', 'posn-2567m-q9', 'posn-2560-q4', 'posn-2563-q3', 'posn-2565-q2', 'posn-2565-q3',
  'posn-2566m-q1', 'posn-2567m-q8', 'posn-2564-q2',
  // fastxpson · Python (the Owner 12 Oct).
  'posn-py2568-q33',
  // fastx phase 1: the Python step lessons (pysteps/lessons.ts).
  'posn-py1-l1',
  'posn-py1-l2',
  'posn-py1-l4',
  'posn-py1-l3',
  'posn-py1-l5',
  'posn-py1-final',
  'posn-py2-l1',
  'posn-py2-l2',
  'posn-py2-l3',
  'posn-py2-l4',
  'posn-py2-final',
  'posn-py3-l1',
  'posn-py3-l2',
  'posn-py3-l3',
  'posn-py3-l4',
  'posn-py3-l5',
  'posn-py3-final',
  'posn-py4-l1',
  'posn-py4-l2',
  'posn-py4-l3',
  'posn-py4-l4',
  'posn-py4-final',
  'posn-py5-l1',
  'posn-py5-l2',
  'posn-py5-l3',
  'posn-py5-l4',
  'posn-py5-l5',
  'posn-py5-final',
  'posn-py6-l1',
  'posn-py6-l2',
  'posn-py6-l3',
  'posn-py6-l4',
  'posn-py6-l5',
  'posn-py6-l6',
  'posn-py6-final',
  'posn-py7-l1',
  'posn-py7-l2',
  'posn-py7-l3',
  'posn-py7-l4',
  'posn-py7-final',
  'posn-py9-l1',
  'posn-py9-l2',
  'posn-py9-l3',
  'posn-py9-l4',
  'posn-py9-final',
  'posn-py10-l1',
  'posn-py10-l2',
  'posn-py10-l3',
  'posn-py10-l4',
  'posn-py10-final',
  // HKICO Python (its own course, the Owner 19 Oct): its lessons ship in this package with this content version.
  'hkico-py1-l1',
  'hkico-py1-l2',
  'hkico-py1-l3',
  'hkico-py1-l4',
  'hkico-py1-l5',
  'hkico-py1-final',
  'hkico-py2-l1',
  'hkico-py2-l2',
  'hkico-py2-l3',
  'hkico-py2-l4',
  'hkico-py2-final',
  'hkico-py3-l1',
  'hkico-py3-l2',
  'hkico-py3-l3',
  'hkico-py3-l4',
  'hkico-py3-l5',
  'hkico-py3-final',
  'hkico-py4-l1',
  'hkico-py4-l2',
  'hkico-py4-l3',
  'hkico-py4-l4',
  'hkico-py4-l5',
  'hkico-py4-final',
  'hkico-py5-l1',
  'hkico-py5-l2',
  'hkico-py5-l3',
  'hkico-py5-l4',
  'hkico-py5-l5',
  'hkico-py5-final',
  'hkico-bl1-l1',
  'hkico-bl1-l2',
  'hkico-bl1-l3',
  'hkico-bl1-l4',
  'hkico-sc1-l1',
  'hkico-sc1-l2',
  'hkico-sc1-l3',
  'hkico-sc1-l4',
]);

/**
 * The practice scorecard's facts (lesson idea 5, Owner 5 Oct): the papers our lessons come from, by year, with the
 * paper's name (Paper.name) and the short name every lesson title of it starts with ('POSN 2561 · Question 5: …',
 * 'สอวน. 2561 ข้อ 5: …'); and for each shipped lesson its paper, its question number on that paper and its points
 * (TraceLesson.paper.id, .number and .points). Copied from the lessons so the shell needs no lesson text; practice.test.ts
 * checks every value against traceLessons. The official Paper.points total is left out on purpose: the scorecard only
 * counts our own lessons.
 */
export type PracticePaper = { id: string; year: number; name: { en: string; th: string }; short: { en: string; th: string } };
export type PracticeQuestion = { paper: string; number: number; points: number };
const p = (id: string, year: number, name: [string, string], short: [string, string]): PracticePaper =>
  ({ id, year, name: { en: name[0], th: name[1] }, short: { en: short[0], th: short[1] } });
export const practicePapers: readonly PracticePaper[] = [
  p('theory2560', 2560, ['POSN Computer Olympiad camp 1/2560 theory paper', 'ข้อสอบภาคทฤษฎี คอมพิวเตอร์โอลิมปิก สอวน. ค่ายที่ 1/2560'], ['POSN 2560', 'สอวน. 2560']),
  p('theory2561', 2561, ['POSN Computer Olympiad camp 1/2561 theory paper', 'ข้อสอบภาคทฤษฎี คอมพิวเตอร์โอลิมปิก สอวน. ค่ายที่ 1/2561'], ['POSN 2561', 'สอวน. 2561']),
  p('theory2562', 2562, ['POSN Computer Olympiad camp 1/2562 theory paper', 'ข้อสอบภาคทฤษฎี คอมพิวเตอร์โอลิมปิก สอวน. ค่ายที่ 1/2562'], ['POSN 2562', 'สอวน. 2562']),
  p('theory2563', 2563, ['POSN Computer Olympiad camp 1/2563 theory paper', 'ข้อสอบภาคทฤษฎี คอมพิวเตอร์โอลิมปิก สอวน. ค่ายที่ 1/2563'], ['POSN 2563', 'สอวน. 2563']),
  p('theory2564', 2564, ['POSN Computer Olympiad camp 1/2564 theory paper', 'ข้อสอบภาคทฤษฎี คอมพิวเตอร์โอลิมปิก สอวน. ค่ายที่ 1/2564'], ['POSN 2564', 'สอวน. 2564']),
  p('theory2565', 2565, ['POSN Computer Olympiad camp 1/2565 theory paper', 'ข้อสอบภาคทฤษฎี คอมพิวเตอร์โอลิมปิก สอวน. ค่ายที่ 1/2565'], ['POSN 2565', 'สอวน. 2565']),
  p('endcamp2566', 2566, ['POSN Bangkok-centre camp 1 end-of-camp theory paper (AY2023)', 'ข้อสอบภาคทฤษฎีปลายค่าย 1 ศูนย์ สอวน. กรุงเทพฯ ปีการศึกษา 2566'],
    ['POSN 2566 end-of-camp paper', 'สอวน. 2566 สอบปลายค่าย']),
  p('theory2566m', 2566, ['unofficial English translation of the POSN Bangkok-centre camp 1 midterm (AY2023)', 'ข้อสอบกลางค่าย 1 ศูนย์ สอวน. กรุงเทพฯ ปีการศึกษา 2566 ฉบับแปลภาษาอังกฤษที่ไม่เป็นทางการ'],
    ['POSN 2566 midterm (unofficial translation)', 'สอวน. 2566 สอบกลางค่าย (ฉบับแปลไม่เป็นทางการ)']),
  p('theory2567m', 2567, ['unofficial POSN camp 1 practice theory paper, 2567', 'ข้อสอบฝึกภาคทฤษฎี ค่าย 1 สอวน. ปี 2567 ฉบับไม่เป็นทางการ'],
    ['POSN 2567 practice paper (unofficial)', 'สอวน. 2567 ข้อสอบฝึก (ไม่เป็นทางการ)']),
  p('posn1-68', 2568, ['POSN computer camp 1 selection test, 31 August 2568', 'ข้อสอบวิชาคอมพิวเตอร์ คัดเลือกเข้าค่าย 1 สอวน. (31 สิงหาคม 2568)'],
    ['POSN camp 1 test 2568', 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2568']),
];
const q = (paper: string, number: number, points: number): PracticeQuestion => ({ paper, number, points });
export const practiceQuestions: Readonly<Record<string, PracticeQuestion>> = {
  'posn-2560-q1': q('theory2560', 1, 1), 'posn-2560-q2': q('theory2560', 2, 1), 'posn-2560-q3': q('theory2560', 3, 1),
  'posn-2560-q4': q('theory2560', 4, 4), 'posn-2560-q9': q('theory2560', 9, 2),
  'posn-2561-q5': q('theory2561', 5, 6),
  'posn-2562-q2': q('theory2562', 2, 4), 'posn-2562-q3': q('theory2562', 3, 6), 'posn-2562-q8': q('theory2562', 8, 2),
  'posn-2563-q2': q('theory2563', 2, 6), 'posn-2563-q3': q('theory2563', 3, 6),
  'posn-2564-q1': q('theory2564', 1, 2), 'posn-2564-q2': q('theory2564', 2, 2), 'posn-2564-q3': q('theory2564', 3, 5),
  'posn-2564-q4': q('theory2564', 4, 5), 'posn-2564-q6': q('theory2564', 6, 3), 'posn-2564-q7': q('theory2564', 7, 3),
  'posn-2565-q1': q('theory2565', 1, 2), 'posn-2565-q2': q('theory2565', 2, 3), 'posn-2565-q3': q('theory2565', 3, 3.5),
  'posn-2565-q9': q('theory2565', 9, 1),
  'posn-2566e-q6': q('endcamp2566', 6, 4),
  'posn-2566m-q1': q('theory2566m', 1, 5), 'posn-2566m-q2': q('theory2566m', 2, 4), 'posn-2566m-q3': q('theory2566m', 3, 3),
  'posn-2566m-q4': q('theory2566m', 4, 3), 'posn-2566m-q5': q('theory2566m', 5, 5), 'posn-2566m-q6': q('theory2566m', 6, 4),
  'posn-2566m-q7': q('theory2566m', 7, 2),
  'posn-2567m-q1': q('theory2567m', 1, 1), 'posn-2567m-q3': q('theory2567m', 3, 2), 'posn-2567m-q4': q('theory2567m', 4, 2),
  'posn-2567m-q5': q('theory2567m', 5, 2), 'posn-2567m-q6': q('theory2567m', 6, 3), 'posn-2567m-q7': q('theory2567m', 7, 2),
  'posn-2567m-q8': q('theory2567m', 8, 2), 'posn-2567m-q9': q('theory2567m', 9, 3),
  'posn-py2568-q33': q('posn1-68', 33, 1),
};

/**
 * The lessons that have a review card in the deck (lesson idea 6, trapCard.ts: a quiz stop and a rule for it), so the
 * lessons page can count the learner's deck without loading any lesson text: the trace lessons with a trap card, then
 * (card 8, the Owner 27 Oct: the whole course) every Python and block step lesson, each of which has its trap.
 * trap-card.test.ts checks it against trapCard over every shipped trace lesson and against the step lessons.
 */
export const trapCardSlugs: ReadonlySet<string> = new Set([
  'posn-2560-q1', 'posn-2560-q2', 'posn-2560-q3', 'posn-2562-q2', 'posn-2567m-q1', 'posn-2560-q9', 'posn-2566m-q3',
  'posn-2566m-q7', 'posn-2564-q6', 'posn-2566e-q6', 'posn-2566m-q6', 'posn-2567m-q4', 'posn-2567m-q6', 'posn-2564-q7',
  'posn-2567m-q3', 'posn-2564-q1', 'posn-2565-q9', 'posn-2561-q5', 'posn-2562-q8', 'posn-2563-q2', 'posn-2564-q4',
  'posn-2565-q1', 'posn-2566m-q2', 'posn-2566m-q5', 'posn-2567m-q5', 'posn-2567m-q7', 'posn-2567m-q9', 'posn-2560-q4',
  'posn-2563-q3', 'posn-2565-q2', 'posn-2565-q3', 'posn-2567m-q8', 'posn-2564-q2', 'posn-py2568-q33',
  ...[...lessonSlugs].filter(slug => /-(py|bl|sc)\d+-(l\d+|final)$/.test(slug)),
]);
