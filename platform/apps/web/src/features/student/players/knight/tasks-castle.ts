// Coding Knight Level 7 "The Castle of Keys": twelve loop stages with keys and locks (World 7 Reference).
// Mechanics: Looping around banquet halls, corridors, and stone battlements.
import type { Tap, Task } from './rules';
import { type FrostProgramItem, unrollProgram } from './tasks-frost';

export const CASTLE_VERSION = 'ck-l7-2026-11-v1'; // = lessons.content_version (20261124120000); v2 was never in a migration (Engineer 13:24).

export interface CastleTask extends Task {
  idea: { en: string; th: string };
  fewest: number;
  program: readonly FrostProgramItem[];
  solution: readonly Tap[];
}

const keys: Tap[] = ['left', 'right', 'up', 'down'];

function stage(
  id: number,
  rows: readonly string[],
  program: readonly FrostProgramItem[],
  en: string,
  th: string
): CastleTask {
  const solution = unrollProgram(program);
  return {
    id: `ck7-t${id}`,
    rows,
    keys,
    fewest: solution.length,
    program,
    solution,
    idea: { en, th },
  };
}

export const castleTasks: readonly CastleTask[] = [
  // 1-3: Loops along the castle corridors
  stage(1, ['P.K..LF'], [{ times: 6, tap: 'right' }],
    'Walk over the key to pick it up. Walk into the lock to use it, then reach the flag.',
    'เดินผ่านกุญแจเพื่อเก็บ แล้วเดินเข้าประตูที่ล็อกเพื่อใช้กุญแจ จากนั้นไปให้ถึงธงนะ'),
  stage(2, ['P.K.LK.LF'], [{ times: 8, tap: 'right' }],
    'Past the stone gargoyles: repeat 8 steps forward.',
    'เดินผ่านรูปปั้นการ์กอยล์หิน: วนซ้ำ 8 ก้าวไปข้างหน้า'),
  stage(3, ['FL.KL.K.P'], [{ times: 8, tap: 'left' }],
    'Returning to the armory: repeat 8 steps left.',
    'กลับไปยังคลังอาวุธ: วนซ้ำ 8 ก้าวไปทางซ้ายนะ'),

  // 4-6: Turns and corridors
  stage(4, ['P.K...', '#####L', '#####F'], [{ times: 5, tap: 'right' }, { times: 2, tap: 'down' }],
    'Loop along the stone battlements, then loop down the spiral stairs.',
    'วนซ้ำไปตามกำแพงหิน แล้ววนซ้ำลงบันไดเวียนนะ'),
  stage(5, ['K..LF#', '.#####', 'P#####'], [{ times: 2, tap: 'up' }, { times: 4, tap: 'right' }],
    'Climb up 2 steps, then cross the castle bridge.',
    'ปีนขึ้น 2 ก้าว แล้วข้ามสะพานปราสาทนะ'),
  stage(6, ['P..K##', '###.##', 'FL..##'], [{ times: 3, tap: 'right' }, { times: 2, tap: 'down' }, { times: 3, tap: 'left' }],
    'Around the watchtower: right 3, down 2, left 3 to the courtyard gate.',
    'วนรอบหอสังเกตการณ์: ขวา 3 ลง 2 ซ้าย 3 สู่ประตูลานปราสาท'),

  // 7-9: Looping around the Great Banquet Table
  stage(7, ['P.K..LK..', '########L', '########F'], [{ times: 8, tap: 'right' }, { times: 2, tap: 'down' }],
    'The great banquet hall: collect both keys on the way to the throne door.',
    'ห้องจัดเลี้ยงใหญ่: เก็บกุญแจทั้งสองดอกระหว่างทางไปประตูห้องบัลลังก์นะ'),
  stage(8, ['FL..K..##', '######L##', 'P..K...##'], [{ times: 6, tap: 'right' }, { times: 2, tap: 'up' }, { times: 6, tap: 'left' }],
    'Loop around the banquet table: right 6, up 2, left 6 to the secret door.',
    'วนรอบโต๊ะเลี้ยง: ขวา 6 ขึ้น 2 ซ้าย 6 สู่ประตูลับนะ'),
  stage(9, ['P.K###', '##LK.L', '#####F'], [{ times: 2, tap: 'right' }, 'down', { times: 3, tap: 'right' }, 'down'],
    'Staircase switchbacks: two steps right, down, three steps right, down to the dungeon.',
    'บันไดสลับฟันปลา: สองก้าวขวา ลง สามก้าวขวา ลงสู่ห้องใต้ดิน'),

  // 10-12: Castle inner sanctuary & dungeon escape
  stage(10, ['P.K.LK.', '######L', '######F'], [{ times: 6, tap: 'right' }, { times: 2, tap: 'down' }],
    'The dungeon descent: loop 6 right, loop 2 down to the gate.',
    'ลงสู่คุกใต้ดิน: วนซ้ำ 6 ขวา วนซ้ำ 2 ลงสู่ประตูนะ'),
  stage(11, ['P...K##', '####.##', 'FL.KL##'], [{ times: 4, tap: 'right' }, { times: 2, tap: 'down' }, { times: 4, tap: 'left' }],
    'Four steps along the tapestry gallery, down, and four steps back to the dragon tower stairs.',
    'สี่ก้าวตามแนวพรมแขวนผนัง ลง และสี่ก้าวย้อนกลับสู่บันไดหอคอยมังกร!'),
  stage(12, ['P.K.LK.LK', '########L', '########F'], [{ times: 8, tap: 'right' }, { times: 2, tap: 'down' }],
    'The castle grand finale! Loop across the grand hall and unlock the high tower!',
    'ด่านสุดท้ายของปราสาท! วนซ้ำข้ามห้องโถงใหญ่ แล้วเปิดประตูหอคอยสูงได้เลย!')
];
