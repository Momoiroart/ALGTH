// Coding Knight Level 8 "The Dragon Tower": twelve advanced loop stages and dragon finale (World 8 Reference).
// Mechanics: Tower stairs, lava ledges, torch scaring fire-crabs (X), and the friendly dragon encounter!
import type { Tap, Task } from './rules';
import { type FrostProgramItem, unrollProgram } from './tasks-frost';

export const DRAGON_VERSION = 'ck-l8-2026-11-v1';

export interface DragonTask extends Task {
  idea: { en: string; th: string };
  fewest: number;
  program: readonly FrostProgramItem[];
  solution: readonly Tap[];
}

const keys: Tap[] = ['left', 'right', 'up', 'down', 'torch'];

function stage(
  id: number,
  rows: readonly string[],
  program: readonly FrostProgramItem[],
  en: string,
  th: string
): DragonTask {
  const solution = unrollProgram(program);
  return {
    id: `ck8-t${id}`,
    ...(id === 12 ? { requiresTorchTargets: true } : {}),
    rows,
    keys,
    fewest: solution.length,
    program,
    solution,
    idea: { en, th },
  };
}

export const dragonTasks: readonly DragonTask[] = [
  // 1-3: Ascending the Dragon Tower stairs
  stage(1, ['P.....F'], [{ times: 6, tap: 'right' }],
    'The tower entrance: repeat 5 steps right to the fiery staircase.',
    'ทางเข้าหอคอย: วนซ้ำ 5 ก้าวไปทางขวาขึ้นบันไดเปลวเพลิงนะ'),
  stage(2, [
    'P.....',
    '#.....',
    '#....F'
  ], [{ times: 5, tap: 'right' }, { times: 2, tap: 'down' }],
    'First tower tier: loop along the parapet and down to the bridge.',
    'ชั้นแรกของหอคอย: วนซ้ำตามเชิงเทินแล้วลงไปที่สะพาน'),
  stage(3, [
    '....F#',
    '.....#',
    'P....#'
  ], [{ times: 2, tap: 'up' }, { times: 4, tap: 'right' }],
    'Climbing higher: loop 2 up, then loop 4 right above the lava canyon.',
    'ปีนขึ้นสูงขึ้น: วนซ้ำ 2 ขึ้น แล้ววนซ้ำ 4 ขวาเหนือหุบเหวลาวา'),

  // 4-6: Torches and embers along the volcanic ledges
  stage(4, ['P...X...F'], [{ times: 3, tap: 'right' }, 'torch', { times: 5, tap: 'right' }],
    'A fire guardian on the bridge: repeat 3, wave torch, repeat 4 across.',
    'ผู้พิทักษ์เพลิงบนสะพาน: วนซ้ำ 3 โบกคบเพลิง แล้ววนซ้ำ 4 ข้ามไปนะ'),
  stage(5, ['F...X...P'], [{ times: 3, tap: 'left' }, 'torch', { times: 5, tap: 'left' }],
    'Walking back along the volcanic rim: loop 3 left, torch, loop 4 to the ramp.',
    'เดินกลับตามขอบภูเขาไฟ: วนซ้ำ 3 ซ้าย คบเพลิง วนซ้ำ 4 ไปที่ทางลาด'),
  stage(6, ['P..X..F'], [{ times: 2, tap: 'right' }, 'torch', { times: 4, tap: 'right' }],
    'The narrow volcanic catwalk: precision loops past the fiery guards.',
    'ทางแคบภูเขาไฟ: วนซ้ำก้าวอย่างแม่นยำผ่านยามเพลิงนะ'),

  // 7-9: Floating sky platforms & high tower bridges
  stage(7, ['P......X...F'], [{ times: 6, tap: 'right' }, 'torch', { times: 5, tap: 'right' }],
    'Long sky bridge: repeat 6 steps across the sky, calm the guardian, on to the tower!',
    'สะพานลอยฟ้าทอดยาว: วนซ้ำ 6 ก้าวข้ามท้องฟ้า ปลอบผู้พิทักษ์ แล้วไปที่หอคอย!'),
  stage(8, [
    'P........',
    '#........',
    '#.......F'
  ], [{ times: 8, tap: 'right' }, { times: 2, tap: 'down' }],
    'The Dragon Summit approach: repeat 7 along the outer ring.',
    'เข้าสู่ยอดหอคอยมังกร: วนซ้ำ 7 ตามวงแหวนรอบนอก'),
  stage(9, [
    '.......F#',
    '.........',
    'P.......#'
  ], [{ times: 2, tap: 'up' }, { times: 7, tap: 'right' }],
    'High above the clouds: loop 2 up, loop 7 right into the dragon sanctum.',
    'สูงเหนือเมฆ: วนซ้ำ 2 ขึ้น วนซ้ำ 7 ขวาเข้าสู่ห้องศักดิ์สิทธิ์ของมังกร'),

  // 10-12: The Dragon Encounter & Coding Knight Grand Finale!
  stage(10, [
    'P.....',
    '#....X',
    '#....F'
  ], [{ times: 5, tap: 'right' }, 'torch', { times: 2, tap: 'down' }],
    'Gently illuminate the dragon perch: the golden dragon welcomes the knight!',
    'ส่องคบเพลิงอย่างนุ่มนวล: มังกรทองผู้ใจดีต้อนรับอัศวินคิดแล้ว!'),
  stage(11, [
    'P.....',
    '#...X.',
    '#...#F'
  ], [{ times: 3, tap: 'right' }, 'down', 'torch', 'right', 'right', 'down'],
    'Dragon wings unfold: light the final beacon together!',
    'ปีกมังกรกางออก: จุดประภาคารสุดท้ายไปด้วยกัน!'),
  stage(12, ['P......X....F'], [{ times: 6, tap: 'right' }, 'torch', { times: 6, tap: 'right' }],
    'THE GRAND FINALE! Master the longest loop, light the Dragon Hearth, and save the entire realm!',
    'ด่านสุดท้ายอันยิ่งใหญ่! พิชิตลูปที่ยาวที่สุด จุดเตาผิงมังกร แล้วกอบกู้ดินแดนทั้งหมดได้สำเร็จ!')
];
