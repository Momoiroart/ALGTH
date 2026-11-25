// Coding Knight Level 6 "Snowy Peaks": twelve repeat-loop stages (Owner 24 Nov, World 6 Reference).
// The child learns repetition: placing an action inside a yellow Repeat-N loop block.
// Obstacles: Ice blocks (G) broken by sword into clear snow.
import type { Tap, Task } from './rules';

export const FROST_VERSION = 'ck-l6-2026-11-v1';

export interface LoopBlock {
  times: number;
  tap: Tap;
}

export type FrostProgramItem = Tap | LoopBlock;

export interface FrostTask extends Task {
  idea: { en: string; th: string };
  fewest: number;
  program: readonly FrostProgramItem[];
  solution: readonly Tap[];
}

export function unrollProgram(items: readonly FrostProgramItem[]): Tap[] {
  const result: Tap[] = [];
  for (const item of items) {
    if (typeof item === 'string') {
      result.push(item);
    } else {
      for (let i = 0; i < item.times; i++) {
        result.push(item.tap);
      }
    }
  }
  return result;
}

const keys: Tap[] = ['left', 'right', 'up', 'down', 'sword'];

function stage(
  id: number,
  rows: readonly string[],
  program: readonly FrostProgramItem[],
  en: string,
  th: string
): FrostTask {
  const solution = unrollProgram(program);
  return {
    id: `ck6-t${id}`,
    rows,
    keys,
    fewest: solution.length,
    program,
    solution,
    idea: { en, th },
  };
}

export const frostTasks: readonly FrostTask[] = [
  // 1-3: Straight snow paths
  stage(1, ['P.....F'], [{ times: 6, tap: 'right' }],
    'Repeat 6 times: march right across the snow to the flag.',
    'วนซ้ำ 6 ครั้ง: เดินขวาบนหิมะไปที่ธงนะ'),
  stage(2, ['P.......F'], [{ times: 8, tap: 'right' }],
    'A longer drift! Repeat 8 steps right.',
    'ทางหิมะยาวขึ้นแล้ว! วนซ้ำ 8 ก้าวไปทางขวานะ'),
  stage(3, ['F.......P'], [{ times: 8, tap: 'left' }],
    'Marching left into the mountain wind: repeat 8 steps left.',
    'เดินต้านลมหนาวไปทางซ้าย: วนซ้ำ 8 ก้าวไปทางซ้ายนะ'),

  // 4-6: Corners and multi-direction loops
  stage(4, [
    'P....',
    '.....',
    '....F'
  ], [{ times: 4, tap: 'right' }, { times: 2, tap: 'down' }],
    'First loop right, then loop down the snowy ridge.',
    'วนซ้ำไปทางขวาก่อน แล้ววนซ้ำลงตามสันเขาหิมะนะ'),
  stage(5, [
    'P......',
    '.......',
    '......F'
  ], [{ times: 6, tap: 'right' }, { times: 2, tap: 'down' }],
    'Loop across the icy ledge, then step down to the flag.',
    'วนซ้ำข้ามผาน้ำแข็ง แล้วก้าวลงหาธงนะ'),
  stage(6, [
    '....F',
    '.....',
    'P....'
  ], [{ times: 2, tap: 'up' }, { times: 4, tap: 'right' }],
    'Climb up 2 steps, then loop 4 steps to the camp.',
    'ปีนขึ้น 2 ก้าว แล้ววนซ้ำ 4 ก้าวไปที่แคมป์นะ'),

  // 7-9: Loops + Sword breaking Ice blocks (G)
  stage(7, ['P..G..F'], [{ times: 2, tap: 'right' }, 'sword', { times: 4, tap: 'right' }],
    'An ice wall blocks the pass! Loop up to it, strike with sword, then loop through.',
    'กำแพงน้ำแข็งขวางทาง! วนซ้ำไปข้างหน้า ฟันด้วยดาบ แล้ววนซ้ำข้ามไปนะ'),
  stage(8, ['P...G...F'], [{ times: 3, tap: 'right' }, 'sword', { times: 5, tap: 'right' }],
    'Another frozen barrier: repeat 3, break the ice, repeat 5 to the goal.',
    'แนวน้ำแข็งอีกชั้น: วนซ้ำ 3 ทำลายน้ำแข็ง แล้ววนซ้ำ 5 ไปถึงเป้าหมายนะ'),
  stage(9, ['F..G..P'], [{ times: 2, tap: 'left' }, 'sword', { times: 4, tap: 'left' }],
    'Break through the frozen gate from the right, then loop home.',
    'ฟันเปิดประตูก้อนน้ำแข็งจากทางขวา แล้ววนซ้ำกลับบ้านนะ'),

  // 10-12: Mountain pass mastery & Dragon nest approach
  stage(10, [
    'P....',
    '....G',
    '....F'
  ], [{ times: 4, tap: 'right' }, 'sword', { times: 2, tap: 'down' }],
    'Four steps along the frost peak, strike the ice block below, then step to the flag.',
    'สี่ก้าวข้ามยอดเขาหิมะ ฟันน้ำแข็งด้านล่าง แล้วก้าวสู่ธงนะ'),
  stage(11, [
    'P..G.',
    '.....',
    '....F'
  ], [{ times: 2, tap: 'right' }, 'sword', { times: 2, tap: 'right' }, { times: 2, tap: 'down' }],
    'Strike through the ice block, then loop down the winding pass.',
    'ฟันผ่านก้อนน้ำแข็ง แล้ววนซ้ำลงตามช่องเขาคดเคี้ยว'),
  stage(12, [
    'P....',
    '....G',
    '....F'
  ], [{ times: 4, tap: 'right' }, 'sword', { times: 2, tap: 'down' }],
    'The summit pass! Repeat 4 right, break the ice below, then repeat 2 down.',
    'ช่องเขาสู่ยอด! วนซ้ำไปทางขวา 4 ครั้ง ฟันน้ำแข็งด้านล่าง แล้ววนซ้ำลง 2 ครั้งนะ')
];
