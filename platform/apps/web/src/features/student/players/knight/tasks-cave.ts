// Coding Knight Level 3 "The crab cave": eleven stages of our own (coding-knight-mechanics.md M1 L3).
// X a cave crab (blocks the way until Kit, standing next to it, presses Torch)   O a dark pit (a gentle trap: Kit goes back
// to the start). Lanterns (A-D) and their hidden paths (a-d) return in the finale to light the cave.
// tasks-cave.test.ts proves each stage can be finished, pins its fewest taps, and checks that the torch is needed.
import type { Tap, Task } from './rules';

export interface CaveTask extends Task {
  idea: { en: string; th: string };
  fewest: number;
}

export const CAVE_VERSION = 'ck-l3-2026-11-v1';

const rTorch: Tap[] = ['right', 'torch'];
const rlTorch: Tap[] = ['left', 'right', 'torch'];
const rluTorch: Tap[] = ['left', 'right', 'up', 'torch'];
const allTorch: Tap[] = ['left', 'right', 'up', 'down', 'torch'];
const fullCave: Tap[] = ['left', 'right', 'up', 'down', 'light', 'torch'];

export const caveTasks: readonly CaveTask[] = [
  // 1-3: scare the crabs
  { id: 'ck3-t1', fewest: 6, keys: rTorch, rows: ['P.X..F'],
    idea: { en: 'A crab blocks the cave! Stand next to it and press Torch.', th: 'ปูขวางทางในถ้ำ ยืนข้างมันแล้วกดปุ่มคบ\u2060เพลิง' } },
  { id: 'ck3-t2', fewest: 9, keys: rlTorch, rows: ['F...X...P'],
    idea: { en: 'The exit is on the left. Scare the crab on the way.', th: 'ทางออกอยู่ทางซ้าย ไล่ปูที่ขวางทางไปก่อน' } },
  { id: 'ck3-t3', fewest: 8, keys: rluTorch, rows: ['##.X.F', '##.R##', 'P.....'],
    idea: { en: 'Climb up, then scare the crab by the exit.', th: 'ปีนขึ้นไป แล้วไล่ปูที่อยู่ใกล้ทางออก' } },
  // 4-7: pits and torches
  { id: 'ck3-t4', fewest: 7, keys: allTorch, rows: ['P.O..#', '#...XF'],
    idea: { en: 'A dark pit! Step around it, or Kit goes back to the start.', th: 'หลุมมืด! เดินอ้อม ไม่อย่างนั้นอัศวิน\u2060คิดจะกลับไปจุดเริ่มต้น' } },
  { id: 'ck3-t5', fewest: 6, keys: allTorch, rows: ['P.O##', '...XF'],
    idea: { en: 'Skip the pit and take the low path past the crab.', th: 'อย่าเดินลงหลุม ใช้ทางด้านล่างแล้วไล่ปูไป' } },
  { id: 'ck3-t6', fewest: 12, keys: allTorch, rows: ['P.X..#', '##O#.#', 'F.X...'],
    idea: { en: 'Two crabs, two tunnels. The pit is not a shortcut!', th: 'ปูสองตัว อุโมงค์สองทาง หลุมไม่ใช่ทางลัดนะ' } },
  { id: 'ck3-t7', fewest: 16, keys: allTorch, rows: ['P.X...', '#R#R#.', 'O...X.', '#.R###', 'F....O'],
    idea: { en: 'A twisty cave. Find the safe way past both crabs.', th: 'ถ้ำวกวน หาทางที่ปลอดภัยผ่านปูทั้งสองตัว' } },
  // 8-11: cave maze finale: lanterns light the bridges, the torch clears the crabs
  { id: 'ck3-t8', fewest: 8, keys: fullCave, rows: ['P.A###', '##a###', '##aXF#'],
    idea: { en: 'Light the lantern to show the path, then scare the crab.', th: 'จุดตะเกียงให้เห็นทาง แล้วไล่ปูไป' } },
  { id: 'ck3-t9', fewest: 9, keys: fullCave, rows: ['P.X.A#', '####a#', '#O#.aF'],
    idea: { en: 'Crab first, then the lantern bridge over the dark.', th: 'ไล่ปูก่อน แล้วจุดตะเกียงสร้างทางข้ามความมืด' } },
  { id: 'ck3-t10', fewest: 20, keys: fullCave, rows: ['P.A#####', '##a#####', '##aaX.B#', '######b#', 'F..Xbbb#'],
    idea: { en: 'Two lanterns in a chain, a crab in each tunnel.', th: 'ตะเกียงสองดวงต่อกัน และมีปูในแต่ละอุโมงค์' } },
  { id: 'ck3-t11', fewest: 29, keys: fullCave, rows: ['P.A######', '##a##O###', '##aX..B##', '######b##', '#C..Xbbb#', '#c#######', '#cX....F#'],
    idea: { en: 'The great cave! Three lanterns, three crabs, then out to the mountains.', th: 'ถ้ำใหญ่! ตะเกียงสามดวง ปูสามตัว แล้วออกไปสู่ภูเขา' } },
];
