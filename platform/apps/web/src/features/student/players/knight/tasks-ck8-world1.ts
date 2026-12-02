// CK8 World 1 — "Circuit Isle": twelve new stages appended after the accepted Modules 1-2 (Owner 2 Dec 2026).
// Mechanics follow the reference order the Director specified: right alone, then left, up, obstacles, lightning from
// stage 6, all four arrows by stage 8, then chain and branching lantern routes. IDs are new (ck8-w1-*) and never reuse or
// rename the accepted ck-l1..ck-l8 lessons. Layouts are our own Knight boards restyled for the circuit world.
import type { Tap, Task } from './rules';

export interface CircuitTask extends Task {
  /** The one new idea this stage adds. */
  idea: { en: string; th: string };
  /** Fewest taps to finish, verified by fewestTaps in the test. */
  fewest: number;
}

const arrows: Tap[] = ['left', 'right', 'up', 'down'];
const all: Tap[] = [...arrows, 'light'];

export const circuitTasks: readonly CircuitTask[] = [
  { id: 'ck8-w1-s01', fewest: 6, keys: ['right'], rows: ['P.....F'],
    idea: { en: 'One arrow: walk to the flag.', th: 'มีลูกศรขวาอันเดียว เดินไปที่ธง' } },
  { id: 'ck8-w1-s02', fewest: 8, keys: ['left', 'right'], rows: ['#.#..#.##', 'F.......P', '##.#..#.#'],
    idea: { en: 'Add left. The flag is behind you.', th: 'เพิ่มลูกศรซ้าย ธงอยู่ข้างหลัง' } },
  { id: 'ck8-w1-s03', fewest: 4, keys: ['left', 'right', 'up'], rows: ['..F', '...', 'P..'],
    idea: { en: 'Add up. Climb the circuit.', th: 'เพิ่มลูกศรขึ้น ปีนเส้นวงจร' } },
  { id: 'ck8-w1-s04', fewest: 8, keys: ['left', 'right', 'up', 'down'], rows: ['P.R...', '..R.R.', '#...R.', '##R..F'],
    idea: { en: 'Down is new. Go around the chips.', th: 'มีลูกศรลงเพิ่มมา เดินอ้อมชิป' } },
  { id: 'ck8-w1-s05', fewest: 19, keys: ['left', 'right', 'up', 'down'], rows: ['...R...', '.R.R.R.', 'PR...R.', 'RRRRRR.', '...F...'],
    idea: { en: 'All four arrows on a winding board.', th: 'ใช้ลูกศรครบสี่ทิศบนกระดานคดเคี้ยว' } },
  { id: 'ck8-w1-s06', fewest: 11, keys: all, rows: ['P..#aaF', '#.##a##', '#..Aa##'],
    idea: { en: 'Lightning! Stand on it, press it, and reveal the path.', th: 'สายฟ้า! ยืนบนช่อง แล้วกดเพื่อเปิดทาง' } },
  { id: 'ck8-w1-s07', fewest: 12, keys: all, rows: ['P.A####', '##a####', '##aaB##', '####b##', '####bbF'],
    idea: { en: 'The first lightning opens the way to the second; the second opens the flag.', th: 'สายฟ้าดวงแรกเปิดทางไปดวงที่สอง ดวงที่สองเปิดทางถึงธง' } },
  { id: 'ck8-w1-s08', fewest: 26, keys: arrows, rows: ['P..R.....', 'RR.R.RRR.', '...R...R.', '.RRRR.RR.', '.......RF'],
    idea: { en: 'All four arrows on a big board. Plan before you tap.', th: 'ลูกศรครบสี่ทิศบนกระดานใหญ่ วางแผนก่อนกด' } },
  { id: 'ck8-w1-s09', fewest: 21, keys: all, rows: ['P..A#####', '###a#####', '###aaaaB#', '#######b#', 'F.ccCbbb#'],
    idea: { en: 'Three lightning tiles in a chain.', th: 'สายฟ้าสามช่องต่อกัน' } },
  { id: 'ck8-w1-s10', fewest: 14, keys: arrows, rows: ['P.#.....#', '#...#.#..', '..#...#.#', '.#.#.#...', '...#...#F'],
    idea: { en: 'A maze with no lightning. Find the way.', th: 'ทางวกวนที่ไม่มีสายฟ้า หาทางออก' } },
  { id: 'ck8-w1-s11', fewest: 20, keys: all, rows: ['P.A#####F', '##a###Ddd', '##aaB#c##', '####b#c##', '####bbC##'],
    idea: { en: 'Four lightning tiles, one after another.', th: 'สายฟ้าสี่ช่องต่อกัน' } },
  { id: 'ck8-w1-s12', fewest: 13, keys: all, rows: ['P.A.##dF#', '#.a.B#d##', 'C.a.bbD##', 'c.a#b####', 'cccab####'],
    idea: { en: 'Some tiles build the bridge. Which ones?', th: 'บางช่องสร้างสะพาน ช่องไหนบ้าง' } },
];

export const CIRCUIT_WORLD_VERSION = 'ck8-world1-v1';
export const circuitCheckIds = circuitTasks.map(task => task.id);
