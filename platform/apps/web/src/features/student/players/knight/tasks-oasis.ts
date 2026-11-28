// Coding Knight Level 2 "Bring the oasis back": twelve stages of our own (Owner 20 Nov, coding-knight-mechanics.md M1 L2).
// Marked seed beds:  S palm bed (grows palm)   Y flower bed (blooms flowers)   W well (fills only once every other bed is planted).
// The stage is done when Kit stands on the flag with every bed planted.
// tasks-oasis.test.ts proves each stage can be finished, pins its fewest taps, and checks that every button is needed.
import type { Tap, Task } from './rules';

export interface OasisTask extends Task {
  idea: { en: string; th: string };
  fewest: number;
}

export const OASIS_VERSION = 'ck-l2-2026-11-v1';

const rPlant: Tap[] = ['right', 'plant'];
const rlPlant: Tap[] = ['left', 'right', 'plant'];
const rluPlant: Tap[] = ['left', 'right', 'up', 'plant'];
const allPlant: Tap[] = ['left', 'right', 'up', 'down', 'plant'];

export const oasisTasks: readonly OasisTask[] = [
  // 1-3: One seed bed, plant action, simple route
  { id: 'ck2-t1', fewest: 6, keys: rPlant, rows: ['P.S..F'],
    idea: { en: 'A dry palm bed! Stand on it and press Plant.', th: 'แปลงปลูกตาลแห้ง ยืนบนนั้นแล้วกดปุ่มปลูก' } },
  { id: 'ck2-t2', fewest: 8, keys: rlPlant, rows: ['F..P.S'],
    idea: { en: 'Go left to the palm bed, plant it, then walk to the flag.', th: 'เดินไปปลูกต้นตาลก่อน แล้วเดินกลับไป\u2060หา\u2060ธง' } },
  { id: 'ck2-t3', fewest: 8, keys: rluPlant, rows: [
    '#..S.F',
    '#..R..',
    'P.....',
  ], idea: { en: 'The up arrow is back. Climb up to plant the seed.', th: 'มีลูกศรขึ้นแล้ว ปีนขึ้นไปปลูกต้นตาล' } },

  // 4-6: Two seed beds (S and S). Stage 4 adds the down arrow.
  { id: 'ck2-t4', fewest: 8, keys: allPlant, rows: [
    'P..#',
    '#.S.',
    '#.S.',
    '##.F',
  ], idea: { en: 'The down arrow is here! Walk down through two palm beds.', th: 'มีลูกศรลงแล้ว เดินลงไปปลูกแปลงตาลทั้งสองแปลง' } },
  { id: 'ck2-t5', fewest: 12, keys: allPlant, rows: [
    'P...S',
    '..R..',
    'S...F',
  ], idea: { en: 'Two palm beds across the dunes. Plant both before the flag.', th: 'แปลงตาลสองฟากเนินทราย ปลูกให้ครบทั้งคู่ก่อนไป\u2060หา\u2060ธง' } },
  { id: 'ck2-t6', fewest: 13, keys: allPlant, rows: [
    'S..R.F',
    '...R..',
    'P....S',
  ], idea: { en: 'Go around the rocks to reach both corners.', th: 'เดินอ้อมกองหินไปปลูกให้ครบทั้งสองมุม' } },

  // 7-9: Flower beds (Y blooms flowers)
  { id: 'ck2-t7', fewest: 7, keys: allPlant, rows: [
    'P...F',
    '.R.Y.',
  ], idea: { en: 'A flower bed! Plant it to see desert flowers bloom.', th: 'แปลงดอกไม้! ปลูกเพื่อให้ดอกไม้ทะเลทรายบานสะพรั่ง' } },
  { id: 'ck2-t8', fewest: 9, keys: allPlant, rows: [
    'P.S.R.',
    '..R.Y.',
    '..R..F',
  ], idea: { en: 'A palm bed and a flower bed. Bring life to both.', th: 'ต้นตาลและดอกไม้ ปลูกให้โอเอซิสกลับมามีชีวิต' } },
  { id: 'ck2-t9', fewest: 13, keys: allPlant, rows: [
    'P.Y.S',
    '..R..',
    '..Y.F',
  ], idea: { en: 'Three beds! Two flower beds and one tall palm.', th: 'สามแปลงเลย! ดอกไม้สองแปลงและต้นตาลหนึ่งต้น' } },

  // 10-12: The Well (W). The well only fills with water once every other bed is planted!
  { id: 'ck2-t10', fewest: 12, keys: allPlant, rows: [
    'P.W.S.F',
  ], idea: { en: 'The oasis well! Plant the palm first, then fill the well.', th: 'บ่อน้ำโอเอซิส! ปลูกต้นตาลก่อน แล้วบ่อน้ำถึงจะมีน้ำ' } },
  { id: 'ck2-t11', fewest: 13, keys: allPlant, rows: [
    'P.S...F',
    '..R.W..',
    '...Y...',
  ], idea: { en: 'Plant the palm and flower, then draw water at the well.', th: 'ปลูกตาลและดอกไม้ให้ครบ แล้วเติมน้ำที่บ่อกลาง' } },
  { id: 'ck2-t12', fewest: 16, keys: allPlant, rows: [
    'P..S..F',
    '..S.Y..',
    '..R.W..',
  ], idea: { en: 'The Grand Oasis! Plant all gardens, fill the well, and light the whole oasis!', th: 'โอเอซิสอันยิ่งใหญ่! ปลูกให้ครบทั้งสวน เติมน้ำเต็มบ่อ และชุบชีวิตทั้งโอเอซิส!' } },
];
