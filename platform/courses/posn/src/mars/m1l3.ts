// Mars Academy M1 L03 "Initial arrangement and planning" (source plan: Visual Programming M1 L03; SCOPE-MARS §3.6, §9-10
// CP4). Planning is the lesson: before a run the stage shows the intended route as ghost markers (mission.route), the
// Rover starts facing north and turns east at the corner, and the fix mission has its turns in the wrong order. The
// route is proved legal and equal to the reference run's own path (m1l3.test.ts) so the plan never lies. The open build
// finale carries no route: the student plans their own.
import { road, trail, planned } from './trail.ts';
import type { Cell, RoverBlock, RoverMap, RoverStarter } from '../blocks/rover.ts';

export type MarsM1L3Slug = 'mars-m1l3';
export type MarsM1L3MissionId = 'arrange-north' | 'plan-two-turns' | 'plan-long' | 'plan-fix' | 'build-plan';
export interface MarsM1L3Mission {
  id: MarsM1L3MissionId;
  map: RoverMap;
  /** The intended route the stage shows before the run (tiles in order); the build finale has none. */
  route?: readonly Cell[];
  /** Unused in M1L3 (events are M1L4); present so a lesson's missions share one shape. */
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

export const m1l3Missions: readonly MarsM1L3Mission[] = [
  {
    id: 'arrange-north', maxBlocks: 9, starter: ['rover_flag'], palette: ALL,
    firstTime: ['mars.plan'],
    ...planned(trail([0,2],[3,2]), 'n'),
    copy: {
      en: { title: 'Mission 1 of 4 · Facing north', goal: 'The rover faces north. Follow the rings to the charging dock.', coach: 'Drive north first. Turn right at the corner to head east.' },
      th: { title: 'ภารกิจ 1 จาก 4 · เริ่มจากทิศเหนือ', goal: 'รถหันไปทางเหนือ ขับตามวงแหวนไปที่แท่น', coach: 'เดินหน้าขึ้นเหนือก่อน ถึงมุมแล้วเลี้ยวขวาไปทางตะวันออก' },
    },
  },
  {
    id: 'plan-two-turns', maxBlocks: 13, starter: ['rover_flag'], palette: ALL, firstTime: [],
    ...planned(trail([3,0],[3,3],[0,3])),
    copy: {
      en: { title: 'Mission 2 of 4 · Plan two turns', goal: 'Plan a way around the hollow. Name both turns before running.', coach: 'Count three equal stretches. You should face west at the dock.' },
      th: { title: 'ภารกิจ 2 จาก 4 · วางแผนสองเลี้ยว', goal: 'วางแผนอ้อมแอ่ง บอกทิศเลี้ยวทั้งสองครั้งก่อนกดเริ่ม', coach: 'นับทางตรงสามช่วงที่ยาวเท่ากัน รถต้องหันตะวันตกเมื่อถึงแท่น' },
    },
  },
  {
    id: 'plan-long', maxBlocks: 12, starter: ['rover_flag'], palette: ALL, firstTime: [],
    ...planned(trail([5,0],[5,2],[0,2],[0,4],[5,4])),
    copy: {
      en: { title: 'Mission 3 of 4 · The long plan', goal: 'Follow three survey lanes. Change direction at each end.', coach: 'Repeat five moves along each long lane. Turn left twice around one end, right twice around the other.' },
      th: { title: 'ภารกิจ 3 จาก 4 · แผนยาว', goal: 'ขับตามแนวสำรวจสามแถว กลับทิศที่ปลายแต่ละแถว', coach: 'แถวยาวเดิน 5 ช่อง ใช้ทำซ้ำ แล้วอ้อมปลายแถวแรกทางซ้าย ปลายอีกด้านทางขวา' },
    },
  },
  {
    id: 'plan-fix', maxBlocks: 13, palette: ALL, firstTime: [],
    starter: ['rover_flag', 'rover_forward', 'rover_forward', 'rover_left', 'rover_forward', 'rover_forward', 'rover_right', 'rover_forward', 'rover_forward', 'rover_forward', 'rover_right', 'rover_forward', 'rover_drop'],
    ...planned(trail([1,0],[1,3],[4,3],[4,2])),
    copy: {
      en: { title: 'Mission 4 of 4 · The plan is out of order', goal: 'A late turn takes the rover off the trail. Repair the order.', coach: 'Move the first left turn one block earlier. Follow the rings around the ridge.' },
      th: { title: 'ภารกิจ 4 จาก 4 · แผนสลับที่', goal: 'รถเลี้ยวช้าไปจนหลุดทาง สลับลำดับให้ถูก', coach: 'ขยับเลี้ยวซ้ายครั้งแรกให้เร็วขึ้นหนึ่งบล็อก แล้วตามวงแหวนอ้อมสันหิน' },
    },
  },
  {
    id: 'build-plan', build: true, maxBlocks: 14, starter: ['rover_flag'], palette: ALL, firstTime: [],
    map: road(trail([2,0],[2,2],[0,2],[0,4]), trail([2,0],[2,-2],[5,-2],[5,1])),
    copy: {
      en: { title: 'Build your own · Plan then build', goal: 'Choose one dock. Plan the bends without guide rings.', coach: 'Sketch the turns from the fork to your dock. Watch the heading before each move.' },
      th: { title: 'สร้างเอง · วางแผนแล้วสร้าง', goal: 'เลือกหนึ่งแท่น วางแผนทางเลี้ยวเองโดยไม่มีวงแหวน', coach: 'ร่างเส้นทางจากจุดแยกไปยังแท่นที่เลือก เช็กทิศรถก่อนเดินแต่ละช่วง' },
    },
  },
];
