// Mars Academy M1 L02 "Loops" (source plan: Visual Programming M1 L02; SCOPE-MARS §9-10, Owner #11777 recommend Q2=A
// with the existing Blockly repeat idea and Q4=C: 3-5 progressive puzzles + an open-ended build finale). The repeat
// block (`rover_repeat`, rover.ts) folds a long stack of moves into "repeat N times"; the lap badge on the stage shows
// which of the N laps the Rover is on. Every mission is proved finishable within its block limit (m1l2.test.ts).
import { road, trail } from './trail.ts';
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
const LOOP: readonly RoverBlock[] = ['rover_flag', 'rover_forward', 'rover_repeat', 'rover_drop'];
const row = (from: number, to: number, y = 0): [number, number][] => Array.from({ length: to - from + 1 }, (_, i) => [from + i, y]);

export const m1l2Missions: readonly MarsM1L2Mission[] = [
  {
    id: 'repeat-straight', maxBlocks: 5, starter: ['rover_flag'], palette: LOOP,
    firstTime: ['mars.repeat'],
    map: { tiles: row(0, 4), start: [0, 0], facing: 'e', docks: [[5, 0]] },
    copy: {
      en: { title: 'Mission 1 of 4 · Repeat the road', goal: 'Use one loop to move five tiles. Drop the battery after the loop.', coach: 'Set Repeat from 3 to 5 under the flag. Put Drive Forward inside and Drop Battery below the loop.' },
      th: { title: 'ภารกิจ 1 จาก 4 · ทางที่ซ้ำกัน', goal: 'ใช้ทำซ้ำพารถไป 5 ช่อง แล้ววางแบตเตอรี่หลังจบลูป', coach: 'ต่อทำซ้ำใต้ธง เปลี่ยน 3 เป็น 5 ใส่ “เดินหน้า 1 ช่อง” ข้างใน แล้วต่อวางแบตเตอรี่ไว้ใต้ลูป' },
    },
  },
  {
    id: 'repeat-turn', maxBlocks: 7, starter: ['rover_flag'], palette: ALL, firstTime: [],
    map: road(trail([4,0],[4,3])),
    copy: {
      en: { title: 'Mission 2 of 4 · Repeat, then turn', goal: 'Cross four tiles, then climb three to reach the dock.', coach: 'Use one repeat on each side of the left turn. Drop at the end.' },
      th: { title: 'ภารกิจ 2 จาก 4 · ทำซ้ำแล้วเลี้ยว', goal: 'เดินหน้า 4 ช่อง แล้วขึ้นอีก 3 ช่องถึงแท่น', coach: 'ใช้ทำซ้ำก่อนและหลังเลี้ยวซ้าย วางแบตเตอรี่เมื่อถึงแท่น' },
    },
  },
  {
    id: 'repeat-count', maxBlocks: 10, starter: ['rover_flag'], palette: ALL, firstTime: [],
    map: road(trail([4,0],[4,-2],[0,-2])),
    copy: {
      en: { title: 'Mission 3 of 4 · The number matters', goal: 'Follow the U around the gap. The crossing is shorter than the two lanes.', coach: 'Count four, two, four. Put a right turn between each pair of repeats.' },
      th: { title: 'ภารกิจ 3 จาก 4 · ตัวเลขสำคัญ', goal: 'ขับอ้อมช่องว่างรูปตัวยู ช่วงข้ามสั้นกว่าทางตรงสองฝั่ง', coach: 'นับ 4, 2, 4 ช่อง คั่นบล็อกทำซ้ำแต่ละช่วงด้วยเลี้ยวขวา' },
    },
  },
  {
    id: 'repeat-fix', maxBlocks: 8, palette: ALL, firstTime: [],
    starter: ['rover_flag', { repeat: 2, body: ['rover_forward', 'rover_forward', 'rover_left', 'rover_forward', 'rover_right'] }, 'rover_drop'],
    map: road(trail([2,0],[2,1],[4,1],[4,2],[6,2],[6,3])),
    copy: {
      en: { title: 'Mission 4 of 4 · Fix the repeat', goal: 'One lap climbs one stair. Change the repeat count to reach the third stair.', coach: 'Run the starter and count the steps still ahead. Keep the turn back inside the loop.' },
      th: { title: 'ภารกิจ 4 จาก 4 · แก้ทำซ้ำ', goal: 'หนึ่งรอบขึ้นหนึ่งขั้น แก้จำนวนรอบให้ถึงขั้นที่สาม', coach: 'ลองโปรแกรมเดิม แล้วนับขั้นที่ยังขาด เก็บคำสั่งเลี้ยวกลับไว้ในลูป' },
    },
  },
  {
    id: 'build-loops', build: true, maxBlocks: 11, starter: ['rover_flag'], palette: ALL, firstTime: [],
    map: road(trail([3,0],[3,2],[6,2],[6,1]), trail([3,0],[3,-2],[0,-2],[0,-3])),
    copy: {
      en: { title: 'Build your own · Loops at work', goal: 'Pick one of the two docks. Use repeats to save space on the long lanes.', coach: 'At the junction choose north or south. Count the three-tile runs before you code.' },
      th: { title: 'สร้างเอง · ลูปที่ทำงาน', goal: 'เลือกหนึ่งในสองแท่น ใช้ทำซ้ำย่อทางตรงยาว', coach: 'ถึงทางแยกแล้วเลือกขึ้นหรือลง มองหาช่วงที่เดินตรงสามช่องก่อนต่อบล็อก' },
    },
  },
];
