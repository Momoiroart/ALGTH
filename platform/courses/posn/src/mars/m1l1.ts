// Mars Academy M1 L01 "Linear algorithm" (source plan: Visual Programming M1 L01; design note CP0, Owner #11777 Mars =
// recommend: missions then "build your own", progress form C). Four graded missions on path tiles, then a build mission
// with two docks where any route counts. Every mission is proved finishable within its block limit (m1l1.test.ts).
import { road, trail } from './trail.ts';
import type { Cell, RoverBlock, RoverMap, RoverStarter } from '../blocks/rover.ts';
import { m1l2Missions, type MarsM1L2Slug } from './m1l2.ts';
import { m1l3Missions, type MarsM1L3Slug } from './m1l3.ts';
import { m1l4Missions, type MarsM1L4Slug } from './m1l4.ts';
import { exhibition, exhibitionChecks } from './m1l5.ts';

export const MARS_M1_VERSION = 'mars-m1-2026-12-v2';
export type MarsSlug = 'mars-m1l1' | MarsM1L2Slug | MarsM1L3Slug | MarsM1L4Slug | 'mars-m1l5';
export interface MarsMission {
  id: string;
  map: RoverMap;
  /** The intended route the stage shows before the run (M1L3 planning); the open build finale has none. */
  route?: readonly Cell[];
  /** Events (M1L4): this mission passes only when the touch event fired at least `minEvents` times. */
  requiresEvent?: true;
  minEvents?: number;
  palette: readonly RoverBlock[];
  maxBlocks: number;
  /** The program the mission opens with (blocks under the flag); the fix-it missions start with a wrong one. */
  starter: readonly RoverStarter[];
  /** Blocks this mission uses for the first time: their tutorial (and the shared cutscene) shows once. */
  firstTime: readonly string[];
  build?: true;
  copy: Record<'en' | 'th', { title: string; goal: string; coach: string }>;
}
const ALL: readonly RoverBlock[] = ['rover_flag', 'rover_forward', 'rover_left', 'rover_right', 'rover_drop'];
const row = (from: number, to: number, y = 0): [number, number][] => Array.from({ length: to - from + 1 }, (_, i) => [from + i, y]);

export const m1l1Missions: readonly MarsMission[] = [
  {
    id: 'straight', maxBlocks: 6, starter: ['rover_flag'], palette: ['rover_flag', 'rover_forward', 'rover_drop'],
    firstTime: ['mars.drag-block', 'mars.green-flag', 'mars.drop-battery'],
    map: { tiles: row(0, 3), start: [0, 0], facing: 'e', docks: [[4, 0]] },
    copy: {
      en: { title: 'Mission 1 of 4 · Straight road', goal: 'Drive the Rover to the charging dock, then drop the battery', coach: 'Drag "drive forward 1" under "when clicked". One block, one tile.' },
      th: { title: 'ภารกิจ 1 จาก 4 · ทางตรง', goal: 'พา Rover ไปที่แท่นชาร์จ แล้ววางแบตเตอรี่', coach: 'ลาก “เดินหน้า 1 ช่อง” มาต่อใต้ “เมื่อคลิก” หนึ่งบล็อกเดินหนึ่งช่อง' },
    },
  },
  {
    id: 'turn', maxBlocks: 8, starter: ['rover_flag'], palette: ALL, firstTime: ['mars.turn'],
    map: { tiles: [...row(0, 3), [3, 1]], start: [0, 0], facing: 'e', docks: [[3, 2]] },
    copy: {
      en: { title: 'Mission 2 of 4 · The turn', goal: 'Drive the Rover to the charging dock, then drop the battery', coach: 'At the corner, add "turn left" before driving forward.' },
      th: { title: 'ภารกิจ 2 จาก 4 · ทางเลี้ยว', goal: 'พา Rover ไปที่แท่นชาร์จ แล้ววางแบตเตอรี่', coach: 'ถึงมุมแล้ว ลาก “เลี้ยวซ้าย” มาต่อได้เลย' },
    },
  },
  {
    id: 'zigzag', maxBlocks: 14, starter: ['rover_flag'], palette: ALL, firstTime: [],
    map: road(trail([2,0],[2,2],[4,2],[4,3],[5,3])),
    copy: {
      en: { title: 'Mission 3 of 4 · Zigzag', goal: 'Climb the steps around the rocks and deliver the battery.', coach: 'Count each straight stretch. Turn left to climb and right to face east again.' },
      th: { title: 'ภารกิจ 3 จาก 4 · ซิกแซก', goal: 'เดินตามทางขั้นบันไดอ้อมก้อนหิน แล้วส่งแบตเตอรี่', coach: 'นับช่องทีละช่วง เลี้ยวซ้ายเพื่อขึ้น แล้วเลี้ยวขวาเพื่อหันไปทางตะวันออก' },
    },
  },
  {
    id: 'fix', maxBlocks: 10, palette: ALL, firstTime: ['mars.fix-bug'],
    starter: ['rover_flag', 'rover_forward', 'rover_forward', 'rover_right', 'rover_forward', 'rover_forward', 'rover_left', 'rover_forward', 'rover_forward', 'rover_drop'],
    map: road(trail([2,0],[2,2],[0,2])),
    copy: {
      en: { title: 'Mission 4 of 4 · Fix the bug', goal: 'The rover misses the bend. Find the wrong turn and fix it.', coach: 'Trace the U. Both corners turn the same way.' },
      th: { title: 'ภารกิจ 4 จาก 4 · แก้บั๊ก', goal: 'รถเลี้ยวพลาด ลองรันแล้วแก้ทิศที่ผิด', coach: 'ลากนิ้วตามทางรูปตัวยู ทั้งสองมุมเลี้ยวทางเดียวกัน' },
    },
  },
  {
    id: 'build', build: true, maxBlocks: 13, starter: ['rover_flag'], palette: ALL, firstTime: [],
    map: road(trail([2,0],[2,2],[4,2]), trail([2,0],[2,-2],[5,-2],[5,-1])),
    copy: {
      en: { title: 'Build your own · Pick a dock', goal: 'Choose one dock at the fork. Stay on the tiles and deliver the battery.', coach: 'At the fork, the upper road has two bends. The lower one has three.' },
      th: { title: 'สร้างเอง · เลือกแท่นเอง', goal: 'เลือกแท่นหนึ่งแห่งที่ทางแยก ขับตามแผ่นทางแล้ววางแบตเตอรี่', coach: 'ถึงทางแยกแล้วเลือกทางบนที่เลี้ยวสองครั้ง หรือทางล่างที่เลี้ยวสามครั้ง' },
    },
  },
];

export const marsLessons = {
  'mars-m1l1': {
    slug: 'mars-m1l1' as const, missions: m1l1Missions,
    title: { en: 'Linear algorithm: Deliver the Battery', th: 'อัลกอริทึมเชิงเส้น: ส่งแบตเตอรี่เข้าฐาน' },
    short: { en: 'Deliver the Battery', th: 'ส่งแบตเตอรี่เข้าฐาน' },
  },
  'mars-m1l2': {
    slug: 'mars-m1l2' as const, missions: m1l2Missions,
    title: { en: 'Loops: Power the Panels', th: 'ลูป: เปิดพลังแผงโซลาร์' },
    short: { en: 'Loops', th: 'ลูป' },
  },
  'mars-m1l3': {
    slug: 'mars-m1l3' as const, missions: m1l3Missions,
    title: { en: 'Initial arrangement and planning: Plan the Route', th: 'การจัดวางและวางแผนเริ่มต้น: วางแผนเส้นทาง' },
    short: { en: 'Plan the Route', th: 'วางแผนเส้นทาง' },
  },
  'mars-m1l4': {
    slug: 'mars-m1l4' as const, missions: m1l4Missions,
    title: { en: 'Events: Wake the Base', th: 'เหตุการณ์: ปลุกฐานให้ทำงาน' },
    short: { en: 'Events', th: 'เหตุการณ์' },
  },
  'mars-m1l5': {
    slug: 'mars-m1l5' as const, missions: [exhibition],
    title: { en: 'Project: Mars exhibition', th: 'โปรเจกต์ป้ายแนะนำตัวบนฐาน Mars' },
    short: { en: 'Showpiece', th: 'นิทรรศการ' },
  },
};
export const isMarsSlug = (slug: string): slug is MarsSlug => Object.hasOwn(marsLessons, slug);
/** The final project has one workspace and four checks. Earlier lessons use one check per mission. */
export const marsCheckIds = (slug: MarsSlug) => slug === 'mars-m1l5'
  ? exhibitionChecks.map(check => check.id) : marsLessons[slug].missions.map(mission => mission.id);
