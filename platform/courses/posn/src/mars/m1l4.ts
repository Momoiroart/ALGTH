// Mars Academy M1 L04 "Events" (source plan: Visual Programming M1 L04; SCOPE-MARS §3.6, §9-10 CP5). An event is a
// trigger beside the green flag: here "when Rover touches the beacon" runs its stack the moment the Rover steps on a
// beacon tile (map.beacons). Missions carry requiresEvent/minEvents, so a program that reaches the dock but never fires
// the event fails with 'no-event' - the lesson is that the event, not the flag, does the work after the touch.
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
const ALL: readonly RoverBlock[] = ['rover_flag', 'rover_forward', 'rover_left', 'rover_right', 'rover_drop', 'rover_repeat', 'rover_touch'];
const EVENT: readonly RoverBlock[] = ['rover_flag', 'rover_forward', 'rover_left', 'rover_right', 'rover_drop', 'rover_touch'];
const row = (from: number, to: number, y = 0): [number, number][] => Array.from({ length: to - from + 1 }, (_, i) => [from + i, y]);

export const m1l4Missions: readonly MarsM1L4Mission[] = [
  {
    id: 'signal-drop', maxBlocks: 7, starter: ['rover_flag'], palette: EVENT,
    firstTime: ['mars.event'], requiresEvent: true,
    map: { tiles: [[0, 0], [1, 0]], start: [0, 0], facing: 'e', docks: [[2, 0]], beacons: [[2, 0]] },
    copy: {
      en: { title: 'Mission 1 of 4 · The touch event', goal: 'The flag drives the Rover onto the dock beacon; the touch event drops the battery when it arrives', coach: 'Two hats: "when clicked" drives forward, "when Rover touches the beacon" drops the battery. Put the drop under the event, not under the flag.' },
      th: { title: 'ภารกิจ 1 จาก 4 · เหตุการณ์แตะสัญญาณ', goal: 'ธงเขียวขับ Rover ไปบนสัญญาณที่แท่น ส่วนเหตุการณ์แตะจะวางแบตเตอรี่เมื่อไปถึง', coach: 'มีสองหมวก: “เมื่อคลิก” เดินหน้า และ “เมื่อ Rover แตะสัญญาณ” วางแบตเตอรี่ ให้วางการวางแบตเตอรี่ไว้ใต้เหตุการณ์ ไม่ใช่ใต้ธง' },
    },
  },
  {
    id: 'signal-twice', maxBlocks: 8, starter: ['rover_flag'], palette: EVENT,
    firstTime: [], requiresEvent: true, minEvents: 2,
    map: { tiles: row(0, 2), start: [0, 0], facing: 'e', docks: [[3, 0]], beacons: [[1, 0], [3, 0]] },
    copy: {
      en: { title: 'Mission 2 of 4 · Two signals', goal: 'The Rover passes two beacons on the way: the event must fire both times', coach: 'One event hat fires again and again: every beacon the Rover touches runs its blocks once more.' },
      th: { title: 'ภารกิจ 2 จาก 4 · สัญญาณสองจุด', goal: 'Rover ผ่านสัญญาณสองจุดระหว่างทาง เหตุการณ์ต้องทำงานทั้งสองครั้ง', coach: 'หมวกเหตุการณ์ทำงานซ้ำได้ทุกครั้งที่แตะสัญญาณ ไม่ใช่แค่ครั้งเดียว' },
    },
  },
  {
    id: 'signal-turn', maxBlocks: 8, starter: ['rover_flag'], palette: ALL,
    firstTime: [], requiresEvent: true,
    map: { tiles: [[0, 0], [1, 0], [1, -1], [1, -2]], start: [0, 0], facing: 'e', docks: [[1, -2]], beacons: [[1, 0]] },
    copy: {
      en: { title: 'Mission 3 of 4 · The event turns the Rover', goal: 'At the beacon the event turns the Rover south; the flag blocks after the touch then drive it down to the dock', coach: 'The event changes the Rover\'s direction mid-run, so the flag blocks after the touch go a different way.' },
      th: { title: 'ภารกิจ 3 จาก 4 · เหตุการณ์สั่งให้เลี้ยว', goal: 'ที่สัญญาณ เหตุการณ์จะเลี้ยว Rover ไปทางใต้ แล้วบล็อกใต้ธงที่ตามมาจะขับลงไปที่แท่น', coach: 'เหตุการณ์เปลี่ยนทิศของ Rover กลางทาง บล็อกหลังจากนั้นจึงเดินไปคนละทาง' },
    },
  },
  {
    id: 'signal-fix', maxBlocks: 8, palette: EVENT, firstTime: [],
    starter: ['rover_flag', 'rover_forward', 'rover_forward', 'rover_drop'],
    requiresEvent: true,
    map: { tiles: [[0, 0], [1, 0]], start: [0, 0], facing: 'e', docks: [[2, 0]], beacons: [[2, 0]] },
    copy: {
      en: { title: 'Mission 4 of 4 · The missing event', goal: 'This program reaches the dock but has no event. Run it, read the message, add the touch hat', coach: 'The Rover arrives but the base is dark: nothing fired the event. Add "when Rover touches the beacon" and move the drop under it.' },
      th: { title: 'ภารกิจ 4 จาก 4 · เหตุการณ์ที่หายไป', goal: 'โปรแกรมนี้อาจถึงแท่นแต่ยังไม่มีเหตุการณ์ กดเริ่ม อ่านข้อความ แล้วเพิ่มหมวกเหตุการณ์', coach: 'Rover ถึงแท่นแล้วแต่ไฟไม่ติด เพราะยังไม่มีเหตุการณ์ ลาก “เมื่อ Rover แตะสัญญาณ” มาใส่แล้วย้ายการวางแบตเตอรี่ไปไว้ใต้มัน' },
    },
  },
  {
    id: 'build-events', build: true, maxBlocks: 12, starter: ['rover_flag'], palette: ALL, firstTime: [],
    requiresEvent: true,
    map: { tiles: [...row(0, 2), [2, -1], [3, -1]], start: [0, 0], facing: 'e', docks: [[4, -1]], beacons: [[1, 0], [2, -1]] },
    copy: {
      en: { title: 'Build your own · Events at work', goal: 'The dock needs power and your route must touch a beacon so the event fires. Plan it your own way', coach: 'Any route works, as long as the Rover touches a beacon and the battery ends on a dock.' },
      th: { title: 'สร้างเอง · เหตุการณ์ทำงาน', goal: 'แท่นต้องมีไฟ และเส้นทางต้องแตะสัญญาณให้เหตุการณ์ทำงาน วางแผนเองได้เลย', coach: 'เส้นทางไหนก็ได้ ขอให้ Rover แตะสัญญาณและแบตเตอรี่ไปจบที่แท่น' },
    },
  },
];
