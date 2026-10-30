// POSN P2 (2 Oct 2026): the course's units are topic modules, in the order of the topic path (coverage.ts topics), and
// not paper years. A module exists only once it has a lesson. The scheme is fixed so later modules slot in:
//   id e1310000-0000-4000-8000-00000000000N and sort_order 100 + 10 × N, for topic N (1-9; POSN Python adds 10, padded to 12 digits)
// sort_order 100+ keeps Luau's units (1-5) first on the course map, which sorts the units of all courses together.
// The seed and supabase/bootstrap/posn-topic-modules.sql insert exactly these rows (modules.test.ts).
// The paper and year of each lesson stay in its title, slug, citation and source; only the unit changed.
import type { Topic } from './coverage.ts';
import type { Copy } from './types.ts';

/** POSN C (the C topic modules) and POSN Python, its own course since the Owner's 16 Oct decision. */
export const POSN_COURSE_ID = 'd1000000-0000-4000-8000-000000000003';
export const POSN_PYTHON_COURSE_ID = 'd1000000-0000-4000-8000-000000000004';
/** HKICO Python (the Owner 19 Oct): its own course, built in this package so the py-steps player, keys and recorder are reused. */
export const HKICO_PYTHON_COURSE_ID = 'd1000000-0000-4000-8000-000000000005';
/** HKICO Blockly (the Owner 24 Oct 11:40): its own course on the same py-steps player, with the blocks drawn by Blockly. */
export const HKICO_BLOCKLY_COURSE_ID = 'd1000000-0000-4000-8000-000000000006';
/** HKICO Scratch (the Owner 24 Oct 11:40): its own course on the same player, Scratch-look blocks and a sprite stage. */
export const HKICO_SCRATCH_COURSE_ID = 'd1000000-0000-4000-8000-000000000007';

// Python module 10 (Think like an algorithm, PY-R 24 Oct) has no C ledger topic, so a module topic may also be 10.
export interface PosnModule { topic: Topic | 10; id: string; slug: string; sortOrder: number; title: Copy;
  /** A module of the POSN Python course (POSN_PYTHON_COURSE_ID; the Owner 16 Oct): ids e1400000-…-N and sort_order
   * 200 + 10 × N, unless the module passes its own (topic 8: 245). Its lessons' sort_order is 100 × N + their place in
   * the module, so a module can grow without renumbering the next one. */
  language?: 'python' }

const topicModule = (topic: Topic, slug: string, en: string, th: string): PosnModule => ({
  topic, id: `e1310000-0000-4000-8000-00000000000${topic}`, slug, sortOrder: 100 + 10 * topic, title: { en, th },
});

const pythonModule = (topic: Topic | 10, slug: string, en: string, th: string, sortOrder = 200 + 10 * topic): PosnModule => ({
  topic, id: `e1400000-0000-4000-8000-${String(topic).padStart(12, '0')}`, slug, sortOrder, title: { en, th }, language: 'python',
});

/** The topic modules that have lessons, in course order: the C modules (POSN C), then the POSN Python course's. */
export const posnModules: readonly PosnModule[] = [
  topicModule(4, 'posn-loops', 'POSN · Loops', 'สอวน. · ลูป'),
  topicModule(5, 'posn-nested-loops', 'POSN · Nested loops and patterns', 'สอวน. · ลูปซ้อนและรูปแบบ'),
  topicModule(6, 'posn-arrays-strings', 'POSN · Arrays and strings', 'สอวน. · อาร์เรย์และสตริง'),
  // Module 2 (posn-py-operators, e1400000-…-0002) merged into module 1 (the Owner's pick A, CP-C); its id is never reused.
  pythonModule(1, 'posn-py-values', 'POSN Python · Variables, input/output and operators', 'สอวน. Python · ตัวแปร การรับส่งข้อมูล และตัวดำเนินการ'),
  // Python module 2 for the learner is topic 3 (if/else), so it takes id e1400000-…-0003 (0002 stays retired).
  pythonModule(3, 'posn-py-decisions', 'POSN Python · Decisions', 'สอวน. Python · การตัดสินใจ'),
  // Renamed for the learner by the M3 content checkpoint (the Owner 19 Oct, decision 27).
  pythonModule(4, 'posn-py-loops', 'POSN Python · while loops', 'สอวน. Python · วนซ้ำด้วย while'),
  // Nested loops (the M5 content checkpoint, 24 Oct): topic 5 at the default 250, right after loop patterns (245).
  pythonModule(5, 'posn-py-nested', 'POSN Python · Nested loops', 'สอวน. Python · ลูปซ้อน'),
  // Lists (24 Oct): topic 6 at the default 260, right after nested loops (250).
  pythonModule(6, 'posn-py-lists', 'POSN Python · Lists', 'สอวน. Python · ลิสต์'),
  // Strings (24 Oct): topic 7 at the default 270, right after lists (260).
  pythonModule(7, 'posn-py-strings', 'POSN Python · Strings', 'สอวน. Python · สตริง'),
  // Loop patterns (the M4 content checkpoint, the Owner 19 Oct): topic 8, sorted right after while loops (240) by its own sort_order.
  pythonModule(8, 'posn-py-patterns', 'POSN Python · Loop patterns', 'สอวน. Python · รูปแบบการวนซ้ำ', 245),
  // Functions and toolkit (24 Oct): topic 9 at the default 290, after strings (270).
  pythonModule(9, 'posn-py-functions', 'POSN Python · Functions and toolkit', 'สอวน. Python · ฟังก์ชันและเครื่องมือ'),
  // Think like an algorithm (PY-R, 24 Oct): topic 10 at the default 300, after functions (290).
  pythonModule(10, 'posn-py-reasoning', 'POSN Python · Think like an algorithm', 'สอวน. Python · คิดแบบอัลกอริทึม'),
];

/** The HKICO Python course's modules (not POSN topics): module N has id e1500000-…-N and sort_order 300 + 10 × N; its lessons'
 * sort_order is 100 × N + their place. The seed and supabase/bootstrap/hkico-python-course.sql insert exactly these rows. */
export const hkicoModules: readonly { id: string; slug: string; sortOrder: number; title: Copy }[] = [
  { id: 'e1500000-0000-4000-8000-000000000001', slug: 'hkico-py-operators', sortOrder: 310, title: { en: 'HKICO Python · Operators and strings', th: 'HKICO Python · ตัวดำเนินการและข้อความ' } },
  { id: 'e1500000-0000-4000-8000-000000000002', slug: 'hkico-py-collections', sortOrder: 320, title: { en: 'HKICO Python · Lists, tuples, dicts and sets', th: 'HKICO Python · ลิสต์ ทูเพิล ดิกชันนารี และเซต' } },
  { id: 'e1500000-0000-4000-8000-000000000003', slug: 'hkico-py-loops', sortOrder: 330, title: { en: 'HKICO Python · Loops', th: 'HKICO Python · ลูป' } },
  { id: 'e1500000-0000-4000-8000-000000000004', slug: 'hkico-py-functions', sortOrder: 340, title: { en: 'HKICO Python · Functions', th: 'HKICO Python · ฟังก์ชัน' } },
  { id: 'e1500000-0000-4000-8000-000000000005', slug: 'hkico-py-classes', sortOrder: 350, title: { en: 'HKICO Python · Classes and objects', th: 'HKICO Python · คลาสและออบเจกต์' } },
];

/** The HKICO Blockly course's modules: module N has id e1600000-…-N and sort_order 400 + 10 × N, lessons 100 × N + their place. */
export const hkicoBlocklyModules: readonly { id: string; slug: string; sortOrder: number; title: Copy }[] = [
  { id: 'e1600000-0000-4000-8000-000000000001', slug: 'hkico-bl-values', sortOrder: 410, title: { en: 'HKICO Blockly · Values, text and logic', th: 'HKICO Blockly · ค่า ข้อความ และตรรกะ' } },
];

/** The HKICO Scratch course's modules: module N has id e1700000-…-N and sort_order 500 + 10 × N, lessons 100 × N + their place. */
export const hkicoScratchModules: readonly { id: string; slug: string; sortOrder: number; title: Copy }[] = [
  { id: 'e1700000-0000-4000-8000-000000000001', slug: 'hkico-sc-motion', sortOrder: 510, title: { en: 'HKICO Scratch · Motion and the stage', th: 'HKICO Scratch · การเคลื่อนที่และเวที' } },
];

/**
 * The paper units the 20 lessons of batches 1-3b lived in before P2 (the seed and content.sql created them). They are
 * deleted once empty; their ids and slugs are never reused.
 */
export const paperUnits: readonly { id: string; slug: string }[] = [
  { id: 'e1300000-0000-4000-8000-000000002560', slug: 'posn-2560' },
  { id: 'e1300000-0000-4000-8000-000000002562', slug: 'posn-2562' },
  { id: 'e1300000-0000-4000-8000-000000025671', slug: 'posn-2567m' },
  { id: 'e1300000-0000-4000-8000-000000002564', slug: 'posn-2564' },
  { id: 'e1300000-0000-4000-8000-000000002565', slug: 'posn-2565' },
  { id: 'e1300000-0000-4000-8000-000000025661', slug: 'posn-2566m' },
  { id: 'e1300000-0000-4000-8000-000000002563', slug: 'posn-2563' },
];
