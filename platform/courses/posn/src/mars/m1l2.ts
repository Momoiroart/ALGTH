// Mars Academy M1 L02 "Loops" (source plan: Visual Programming M1 L02; SCOPE-MARS §9-10, Owner #11777 recommend Q2=A
// with the existing Blockly repeat idea and Q4=C: 3-5 progressive puzzles + an open-ended build finale). The repeat
// block (`rover_repeat`, rover.ts) folds a long stack of moves into "repeat N times"; the lap badge on the stage shows
// which of the N laps the Rover is on. Every mission is proved finishable within its block limit (m1l2.test.ts).
import type { Cell, RoverBlock, RoverMap, RoverStarter } from '../blocks/rover.ts';

export type MarsM1L2Slug = 'mars-m1l2';
export type MarsM1L2MissionId = 'repeat-straight' | 'repeat-turn' | 'repeat-count' | 'repeat-fix' | 'build-loops';
export interface MarsM1L2Mission {
  id: MarsM1L2MissionId;
  map: RoverMap;
  /** Unused in M1L2 (planning is M1L3, events are M1L4); present so a lesson's missions share one shape. */
  route?: readonly Cell[];
  requiresEvent?: true;
  minEvents?: number;
  palette: readonly RoverBlock[];
  maxBlocks: number;
  starter: readonly RoverStarter[];
  firstTime: readonly string[];
  build?: true;
  copy: Record<'en' | 'th', { title: string; goal: string; coach: string }>;
}
const ALL: readonly RoverBlock[] = ['rover_flag', 'rover_forward', 'rover_left', 'rover_right', 'rover_drop', 'rover_repeat'];
const LOOP: readonly RoverBlock[] = ['rover_flag', 'rover_repeat', 'rover_drop'];
const row = (from: number, to: number, y = 0): [number, number][] => Array.from({ length: to - from + 1 }, (_, i) => [from + i, y]);

export const m1l2Missions: readonly MarsM1L2Mission[] = [
  {
    id: 'repeat-straight', maxBlocks: 5, starter: ['rover_flag'], palette: LOOP,
    firstTime: ['mars.repeat'],
    map: { tiles: row(0, 4), start: [0, 0], facing: 'e', docks: [[5, 0]] },
    copy: {
      en: { title: 'Mission 1 of 4 · Repeat the road', goal: 'Five tiles is five moves: fold them into one repeat block, then drop the battery', coach: 'Drag "repeat 5 times" under "when clicked" and put "drive forward 1" inside it.' },
      th: { title: 'ภารกิจ 1 จาก 4 · ทางที่ซ้ำกัน', goal: 'ห้าช่องคือเดินห้าครั้ง ม้วนมันเป็นบล็อกทำซ้ำบล็อกเดียว แล้ววางแบตเตอรี่', coach: 'ลาก “ทำซ้ำ 5 ครั้ง” มาไว้ใต้ “เมื่อคลิก” แล้ววาง “เดินหน้า 1 ช่อง” ไว้ข้างใน' },
    },
  },
  {
    id: 'repeat-turn', maxBlocks: 8, starter: ['rover_flag'], palette: ALL, firstTime: [],
    map: { tiles: [...row(0, 4), [4, 1], [4, 2]], start: [0, 0], facing: 'e', docks: [[4, 2]] },
    copy: {
      en: { title: 'Mission 2 of 4 · Repeat, then turn', goal: 'A repeat drives the straight part, then turn and drive to the dock', coach: 'Put "drive forward 1" inside "repeat 4 times", then add "turn left" and drive two more.' },
      th: { title: 'ภารกิจ 2 จาก 4 · ทำซ้ำแล้วเลี้ยว', goal: 'ใช้ทำซ้ำเดินทางตรง แล้วเลี้ยวเดินต่อไปที่แท่นชาร์จ', coach: 'วาง “เดินหน้า 1 ช่อง” ไว้ใน “ทำซ้ำ 4 ครั้ง” แล้วต่อ “เลี้ยวซ้าย” และเดินอีกสองช่อง' },
    },
  },
  {
    id: 'repeat-count', maxBlocks: 9, starter: ['rover_flag'], palette: ALL, firstTime: [],
    map: { tiles: [...row(0, 3), [3, -1], [3, -2]], start: [0, 0], facing: 'e', docks: [[3, -2]] },
    copy: {
      en: { title: 'Mission 3 of 4 · The number matters', goal: 'Two repeats, two different counts: three tiles straight, then two down', coach: 'The same block, a different number: repeat 3 times, turn right, repeat 2 times.' },
      th: { title: 'ภารกิจ 3 จาก 4 · ตัวเลขสำคัญ', goal: 'ทำซ้ำสองท่อนนับไม่เท่ากัน ตรงไปสามช่อง แล้วลงสองช่อง', coach: 'บล็อกเดิมเปลี่ยนแค่ตัวเลข ทำซ้ำ 3 ครั้ง เลี้ยวขวา แล้วทำซ้ำ 2 ครั้ง' },
    },
  },
  {
    id: 'repeat-fix', maxBlocks: 8, palette: ALL, firstTime: [],
    starter: ['rover_flag', { repeat: 2, body: ['rover_forward'] }, 'rover_drop'],
    map: { tiles: row(0, 3), start: [0, 0], facing: 'e', docks: [[4, 0]] },
    copy: {
      en: { title: 'Mission 4 of 4 · Fix the repeat', goal: 'This repeat counts wrong. Run it, watch where the Rover stops, fix one number', coach: 'The Rover stops too soon: the repeat needs more laps. Change the number, run again.' },
      th: { title: 'ภารกิจ 4 จาก 4 · แก้ทำซ้ำ', goal: 'ทำซ้ำอันนี้นับผิด กดเริ่ม ดูว่า Rover หยุดตรงไหน แล้วแก้ตัวเลขเดียว', coach: 'Rover หยุดก่อนถึงแท่น ทำซ้ำต้องเดินเพิ่ม แก้ตัวเลขแล้วกดเริ่มใหม่' },
    },
  },
  {
    id: 'build-loops', build: true, maxBlocks: 12, starter: ['rover_flag'], palette: ALL, firstTime: [],
    map: { tiles: [...row(0, 2), [2, 1], [2, -1], [3, 1], [3, -1]], start: [0, 0], facing: 'e', docks: [[3, 2], [4, -1]] },
    copy: {
      en: { title: 'Build your own · Loops at work', goal: 'Two docks need power. Write your own route — the fewer blocks, the cleaner the program', coach: 'A repeat folds every run of the same move into one block. Any route works if the battery ends on a dock.' },
      th: { title: 'สร้างเอง · ลูปที่ทำงาน', goal: 'มีแท่นชาร์จสองแท่น เขียนเส้นทางของตัวเอง ยิ่งใช้บล็อกน้อย โปรแกรมยิ่งเรียบร้อย', coach: 'ทำซ้ำม้วนการเดินแบบเดิมให้เหลือบล็อกเดียว เส้นทางไหนก็ได้ ขอแค่แบตเตอรี่ไปจบที่แท่น' },
    },
  },
];
