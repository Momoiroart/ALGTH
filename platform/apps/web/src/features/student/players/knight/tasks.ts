// Coding Knight Level 1: Pong the knight lights the camp's lanterns. Seven tasks of our own (Owner 20 Nov 11:24: "our own
// 7 puzzle layouts with the same difficulty steps"): a small open yard first, then a bigger one with a rock, then a rock
// maze with no lantern, then two more mazes, then narrow paths over gaps with several lanterns. tasks.test.ts proves each
// can be finished and pins its fewest taps (moves + lights), so a layout edit never makes a task impossible.
// Legend in rules.ts: . sand, L lantern, R rock, # gap, P Pong's start, F the flag.
import type { Task } from './rules';

export interface KnightTask extends Task {
  /** The one new idea this task adds, for its card. */
  idea: { en: string; th: string };
  /** Fewest taps to finish (moves + lights), measured by fewestTaps; the test keeps it true. */
  fewest: number;
}

export const knightTasks: readonly KnightTask[] = [
  {
    id: 'ck-t1', fewest: 6,
    rows: ['F...', '.L..', '...P', '....'],
    idea: { en: 'Walk to the lantern, light it, then walk to the flag.', th: 'เดินไปที่ตะเกียง จุดไฟ แล้วเดินไปที่ธง' },
  },
  {
    id: 'ck-t2', fewest: 11,
    rows: ['F....', '.R...', '....P', '.....', 'L....'],
    idea: { en: 'A rock is in the way: go around it.', th: 'มีหินขวางทาง ให้เดินอ้อมไป' },
  },
  {
    id: 'ck-t3', fewest: 15,
    rows: ['P..R....', '..R...R.', '.R..R...', '...R..R.', '.R....RF'],
    idea: { en: 'No lantern this time: find a way through the rocks to the flag.', th: 'รอบนี้ไม่มีตะเกียง หาทางผ่านกองหินไปที่ธง' },
  },
  {
    id: 'ck-t4', fewest: 15,
    rows: ['P.R.....', '..R.RRR.', '..R.R...', '....R.R.', 'RRR...RF'],
    idea: { en: 'A longer maze: plan the turns before you tap.', th: 'ทางวกวนยาวขึ้น วางแผนการเลี้ยวก่อนกด' },
  },
  {
    id: 'ck-t5', fewest: 22,
    rows: ['P..#####', '.#.#####', '.#L..L.#', '.####.##', 'L####..F'],
    idea: { en: 'Three lanterns on narrow paths. Gaps have no floor.', th: 'ตะเกียงสามดวงบนทางแคบ ช่องว่างไม่มีพื้นให้เดิน' },
  },
  {
    id: 'ck-t6', fewest: 34,
    rows: ['F..R...L', '.R.R.R..', '.R...R.R', '.RRR.R..', 'P....R.L'],
    idea: { en: 'Two lanterns at the far side: which one first?', th: 'ตะเกียงสองดวงอยู่อีกฝั่ง จุดดวงไหนก่อนดี' },
  },
  {
    id: 'ck-t7', fewest: 21,
    rows: ['###L####', '###.##L#', 'F.......', '###.##.#', '###L##P#'],
    idea: { en: 'The cross roads: three lanterns, one flag. Fewest taps wins three stars.', th: 'ทางแยก: ตะเกียงสามดวง ธงหนึ่งผืน กดน้อยที่สุดได้สามดาว' },
  },
];

export const knightCheckIds = knightTasks.map((task) => `${task.id}`);
export const KNIGHT_VERSION = 'ck-l1-2026-11-v1';
