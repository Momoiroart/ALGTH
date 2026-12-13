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
    'The tower entrance: repeat 6 steps right to the fiery staircase.',
    'ทางเข้าหอคอย: วนซ้ำ 6 ก้าวไปทางขวาขึ้นบันไดเปลวเพลิงนะ'),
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
    'Right 3, Torch beside the fire crab, then right 5.',
    'ขวา 3 ก้าว ใช้คบเพลิงข้างปูไฟ แล้วขวาอีก 5 ก้าว'),
  stage(5, ['F...X...P'], [{ times: 3, tap: 'left' }, 'torch', { times: 5, tap: 'left' }],
    'Left 3, Torch, then left 5 to the flag.',
    'ซ้าย 3 ก้าว ใช้คบเพลิง แล้วซ้ายอีก 5 ก้าวถึงธง'),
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
    'The Dragon Summit approach: repeat 8 right, then 2 down.',
    'เข้าสู่ยอดหอคอยมังกร: วนซ้ำ 8 ขวา แล้วลง 2 ก้าว'),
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
    'Go right 3, down 1, use Torch beside the crab, then right 2 and down 1.',
    'ขวา 3 ลง 1 ใช้คบเพลิงข้างปู แล้วไปขวา 2 ลง 1'),
  stage(12, ['P......X....F'], [{ times: 6, tap: 'right' }, 'torch', { times: 6, tap: 'right' }],
    'Right 6, light the Dragon Hearth with Torch, then right 6 to the flag.',
    'ขวา 6 ก้าว ใช้คบเพลิงจุดเตามังกร แล้วขวาอีก 6 ก้าวถึงธง')
];
