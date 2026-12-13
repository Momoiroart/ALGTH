// Mars Academy M1 L04 "Events" (source plan: Visual Programming M1 L04; SCOPE-MARS §3.6, §9-10 CP5). An event is a
// trigger beside the green flag: here "when Rover touches the beacon" runs its stack the moment the Rover steps on a
// beacon tile (map.beacons). Missions carry requiresEvent/minEvents, so a program that reaches the dock but never fires
// the event fails with 'no-event' - the lesson is that the event, not the flag, does the work after the touch.
import { road, trail } from './trail.ts';
import type { Cell, RoverBlock, RoverMap, RoverStarter } from '../blocks/rover.ts';

export type MarsM1L4Slug = 'mars-m1l4';
export type MarsM1L4MissionId = 'signal-drop' | 'signal-twice' | 'signal-turn' | 'signal-fix' | 'build-events';
export interface MarsM1L4Mission {
  id: MarsM1L4MissionId;
  map: RoverMap;
  /** Unused in M1L4 (planning is M1L3); present so a lesson's missions share one shape. */
  route?: readonly Cell[];
  /** This mission only passes when the touch event fired (at least `minEvents` times). */
  requiresEvent?: true;
  minEvents?: number;
  palette: readonly RoverBlock[];
  maxBlocks: number;
  starter: readonly RoverStarter[];
  firstTime: readonly string[];
  build?: true;
  copy: Record<'en' | 'th', { title: string; goal: string; coach: string }>;
}
const ALL: readonly RoverBlock[] = ['rover_flag', 'rover_forward', 'rover_touch', 'rover_repeat', 'rover_left', 'rover_right', 'rover_drop'];
const EVENT: readonly RoverBlock[] = ['rover_flag', 'rover_forward', 'rover_touch', 'rover_drop', 'rover_left', 'rover_right'];

export const m1l4Missions: readonly MarsM1L4Mission[] = [
  {
    id: 'signal-drop', maxBlocks: 7, starter: ['rover_flag'], palette: EVENT,
    firstTime: ['mars.event'], requiresEvent: true,
    map: { tiles: [[0, 0], [1, 0]], start: [0, 0], facing: 'e', docks: [[2, 0]], beacons: [[2, 0]] },
    copy: {
      en: { title: 'Mission 1 of 4 · The touch event', goal: 'The flag drives the Rover onto the dock beacon; the touch event drops the battery when it arrives', coach: 'Drive two tiles under the flag. In a separate beacon block, put Drop Battery.' },
      th: { title: 'ภารกิจ 1 จาก 4 · เหตุการณ์แตะสัญญาณ', goal: 'ธงเขียวขับ Rover ไปบนสัญญาณที่แท่น ส่วนเหตุการณ์แตะจะวางแบตเตอรี่เมื่อไปถึง', coach: 'ใต้ธงเดินหน้า 2 ช่อง แยกบล็อกแตะสัญญาณไว้ข้างธง แล้วใส่วางแบตเตอรี่ข้างใน' },
    },
  },
  {
    id: 'signal-twice', maxBlocks: 7, starter: ['rover_flag'], palette: ALL,
    firstTime: [], requiresEvent: true, minEvents: 2,
    map: { ...road(trail([3,0],[3,2],[0,2])), beacons: [[3,0],[3,2]] },
    copy: {
      en: { title: 'Mission 2 of 4 · Two signals', goal: 'Make both beacons turn the rover left on the way around the crater.', coach: 'Put a left turn in a separate touch stack. Count eight moves under the flag, then drop.' },
      th: { title: 'ภารกิจ 2 จาก 4 · สัญญาณสองจุด', goal: 'ให้สัญญาณทั้งสองจุดสั่งรถเลี้ยวซ้ายอ้อมหลุม', coach: 'แยกบล็อกเหตุการณ์ใส่เลี้ยวซ้าย ใต้ธงใช้ทำซ้ำเดิน 8 ช่องแล้ววางแบตเตอรี่' },
    },
  },
  {
    id: 'signal-turn', maxBlocks: 7, starter: ['rover_flag'], palette: ALL,
    firstTime: [], requiresEvent: true, minEvents: 3,
    map: { ...road(trail([3,0],[3,-3],[0,-3],[0,-2])), beacons: [[3,0],[3,-3],[0,-3]] },
    copy: {
      en: { title: 'Mission 3 of 4 · The event turns the Rover', goal: 'Circle the crater. Each of three beacons turns the rover right.', coach: 'Put turn right inside the touch block. Repeat only forward under the flag. Count 3 + 3 + 3 + 1.' },
      th: { title: 'ภารกิจ 3 จาก 4 · เหตุการณ์สั่งให้เลี้ยว', goal: 'ขับอ้อมหลุม ให้แต่ละสัญญาณสั่งเลี้ยวขวา รวมสามจุด', coach: 'ใส่เลี้ยวขวาในบล็อกแตะสัญญาณ ใต้ธงทำซ้ำเฉพาะเดินหน้า นับ 3 + 3 + 3 + 1 ช่อง' },
    },
  },
  {
    id: 'signal-fix', maxBlocks: 11, palette: EVENT, firstTime: [],
    starter: ['rover_flag', 'rover_forward', 'rover_forward', 'rover_left', 'rover_forward', 'rover_forward', 'rover_right', 'rover_forward', 'rover_forward', 'rover_drop'],
    requiresEvent: true,
    map: { ...road(trail([2,0],[2,2],[4,2])), beacons: [[4,2]] },
    copy: {
      en: { title: 'Mission 4 of 4 · The missing event', goal: 'The route works, but the dock must receive the battery from the beacon event.', coach: 'Run once. Move the last drop into a separate beacon block.' },
      th: { title: 'ภารกิจ 4 จาก 4 · เหตุการณ์ที่หายไป', goal: 'เส้นทางถูกแล้ว แต่ต้องให้เหตุการณ์ที่แท่นสั่งวางแบตเตอรี่', coach: 'ลองรัน แล้วย้ายบล็อกวางแบตเตอรี่ไปไว้ในบล็อกแตะสัญญาณที่แยกจากธง' },
    },
  },
  {
    id: 'build-events', build: true, maxBlocks: 10, starter: ['rover_flag'], palette: ALL, firstTime: [],
    requiresEvent: true, minEvents: 3,
    map: { ...road(trail([2,0],[2,-1],[4,-1],[4,-2],[6,-2],[6,-3],[7,-3])), beacons: [[2,0],[4,-1],[6,-2]] },
    copy: {
      en: { title: 'Build your own · Events at work', goal: 'Descend three stairs. Use one beacon program at every step.', coach: 'Each touch turns right, drives one and turns left. Count only the eastward moves under the flag.' },
      th: { title: 'สร้างเอง · เหตุการณ์ทำงาน', goal: 'ลงบันไดสามขั้น ใช้โปรแกรมสัญญาณชุดเดียวทุกขั้น', coach: 'เมื่อแตะสัญญาณให้เลี้ยวขวา เดินหนึ่งช่อง แล้วเลี้ยวซ้าย ใต้ธงนับเฉพาะช่องไปตะวันออก' },
    },
  },
];
