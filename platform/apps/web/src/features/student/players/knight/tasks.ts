// Coding Knight Level 1 "Light the camp": twelve stages of our own (Owner 20 Nov 13:04: follow the reference lesson's
// order of ideas, our own layouts, art and words). Each stage adds one idea: the right arrow alone, then left, up, down,
// all four round the rocks, the first lantern that shows a hidden path, lanterns in a chain, a big board, a maze, and
// last a choice of which lanterns build the bridge. tasks.test.ts proves each stage can be finished with only its own
// buttons, pins its fewest taps, and checks that the buttons it adds are needed.
// Legend in rules.ts: . sand, R rock, # nothing, P Pong, F flag, A-D lanterns, a-d the path each lantern shows.
import type { Tap, Task } from './rules';

export interface KnightTask extends Task {
  /** The one new idea this stage adds, for its card and Pong's first line. */
  idea: { en: string; th: string };
  /** Fewest taps to finish (moves + lights), measured by fewestTaps; the test keeps it true. */
  fewest: number;
}

const arrows: Tap[] = ['left', 'right', 'up', 'down'];
const all: Tap[] = [...arrows, 'light'];

export const knightTasks: readonly KnightTask[] = [
  { id: 'ck-t1', fewest: 6, keys: ['right'], rows: ['P.....F'],
    idea: { en: 'One button: the right arrow. Walk Kit to the flag.', th: 'มีปุ่มเดียวคือลูกศรขวา พาอัศวิน\u2060คิด\u2060เดิน\u2060ไป\u2060ที่\u2060ธง' } },
  { id: 'ck-t2', fewest: 8, keys: ['left', 'right'], rows: ['#.#..#.##', 'F.......P', '##.#..#.#'],
    idea: { en: 'Now left too. The flag is on the other side.', th: 'มีลูกศรซ้ายเพิ่มแล้ว ธงอยู่อีกฝั่ง' } },
  { id: 'ck-t3', fewest: 7, keys: ['left', 'right', 'up'], rows: ['#F...#', '#.#R.#', '#..#.#', '##...#', 'P..###'],
    idea: { en: 'The up arrow is new. Climb to the flag.', th: 'มีลูกศรขึ้นเพิ่มมา ปีนขึ้นไป\u2060หา\u2060ธง' } },
  { id: 'ck-t4', fewest: 8, keys: arrows, rows: ['P.R...', '..R.R.', '#...R.', '##R..F'],
    idea: { en: 'The down arrow is new. Go round the rocks.', th: 'มีลูกศรลงเพิ่มมา เดินอ้อมกองหิน' } },
  { id: 'ck-t5', fewest: 19, keys: arrows, rows: ['...R...', '.R.R.R.', 'PR...R.', 'RRRRRR.', '...F...'],
    idea: { en: 'All four arrows. The rocks make a winding road.', th: 'ใช้ลูกศรครบสี่ทิศ หินทำให้ทางคดเคี้ยว' } },
  { id: 'ck-t6', fewest: 11, keys: all, rows: ['P..#aaF', '#.##a##', '#..Aa##'],
    idea: { en: 'A lantern! Stand on it, press the lightning button, and a hidden path appears.', th: 'ตะเกียง! ยืนบนตะเกียงแล้วกดปุ่มสายฟ้า ทางที่ซ่อนอยู่จะปรากฏ' } },
  { id: 'ck-t7', fewest: 12, keys: all, rows: ['P.A####', '##a####', '##aaB##', '####b##', '####bbF'],
    idea: { en: 'Two lanterns: the first one shows the way to the second.', th: 'ตะเกียงสองดวง ดวงแรกพาไปหาดวงที่สอง' } },
  { id: 'ck-t8', fewest: 26, keys: arrows, rows: ['P..R.....', 'RR.R.RRR.', '...R...R.', '.RRRR.RR.', '.......RF'],
    idea: { en: 'A big board and a long road. Plan the turns before you tap.', th: 'กระดานใหญ่และทางยาว วางแผนการเลี้ยวก่อนกด' } },
  { id: 'ck-t9', fewest: 21, keys: all, rows: ['P..A#####', '###a#####', '###aaaaB#', '#######b#', 'F.ccCbbb#'],
    idea: { en: 'Three lanterns in a chain across the camp.', th: 'ตะเกียงสามดวงต่อกันเป็นทอดข้ามแคมป์' } },
  { id: 'ck-t10', fewest: 14, keys: arrows, rows: ['P.#.....#', '#...#.#..', '..#...#.#', '.#.#.#...', '...#...#F'],
    idea: { en: 'A maze with no lanterns. Find the one way through.', th: 'ทางวกวนที่ไม่มีตะเกียง หาทางที่ผ่านไปได้' } },
  { id: 'ck-t11', fewest: 20, keys: all, rows: ['P.A#####F', '##a###Ddd', '##aaB#c##', '####b#c##', '####bbC##'],
    idea: { en: 'Four lanterns, one after another. The last one leads home.', th: 'ตะเกียงสี่ดวงต่อกัน ดวงสุดท้ายพากลับแคมป์' } },
  { id: 'ck-t12', fewest: 13, keys: all, rows: ['P.A.##dF#', '#.a.B#d##', 'C.a.bbD##', 'c.a#b####', 'cccab####'],
    idea: { en: 'Four lanterns, but only some build the bridge to the flag. Which ones?', th: 'ตะเกียงสี่ดวง แต่มีแค่บางดวงที่สร้างสะพานไปถึงธง ดวงไหนบ้าง' } },
];

export const knightCheckIds = knightTasks.map((task) => task.id);
export const KNIGHT_VERSION = 'ck-l1-2026-11-v2';
