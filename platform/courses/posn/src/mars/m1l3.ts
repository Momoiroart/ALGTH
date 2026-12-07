// Mars Academy M1 L03 "Initial arrangement and planning" (source plan: Visual Programming M1 L03; SCOPE-MARS §3.6, §9-10
// CP4). Planning is the lesson: before a run the stage shows the intended route as ghost markers (mission.route), the
// Rover starts in an arrangement that needs a first turn, and the fix mission has its turns in the wrong order. The
// route is proved legal and equal to the reference run's own path (m1l3.test.ts) so the plan never lies. The open build
// finale carries no route: the student plans their own.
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
const row = (from: number, to: number, y = 0): [number, number][] => Array.from({ length: to - from + 1 }, (_, i) => [from + i, y]);

export const m1l3Missions: readonly MarsM1L3Mission[] = [
  {
    id: 'arrange-north', maxBlocks: 9, starter: ['rover_flag'], palette: ALL,
    firstTime: ['mars.plan'],
    route: [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2], [3, 2]],
    map: { tiles: [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]], start: [0, 0], facing: 'n', docks: [[3, 2]] },
    copy: {
      en: { title: 'Mission 1 of 4 · Facing the wrong way', goal: 'The Rover starts facing north. Plan the first turn, then follow the ghost route to the dock', coach: 'Look at the plan: the Rover must turn right before it drives east. Write the route, then run.' },
      th: { title: 'ภารกิจ 1 จาก 4 · หันผิดทาง', goal: 'Rover เริ่มหันไปทางเหนือ วางแผนการเลี้ยวแรก แล้วเดินตามเส้นทางรางไปที่แท่นชาร์จ', coach: 'ดูแผนก่อน: Rover ต้องเลี้ยวขวาก่อนจึงจะเดินไปทางตะวันออก วางแผนแล้วค่อยกดเริ่ม' },
    },
  },
  {
    id: 'plan-two-turns', maxBlocks: 8, starter: ['rover_flag'], palette: ALL, firstTime: [],
    route: [[0, 0], [1, 0], [1, 1], [2, 1]],
    map: { tiles: [[0, 0], [1, 0], [1, 1]], start: [0, 0], facing: 'e', docks: [[2, 1]] },
    copy: {
      en: { title: 'Mission 2 of 4 · Plan two turns', goal: 'Two turns stand between the Rover and the dock. Say the route out loud, then write it', coach: 'Follow the ghost route: forward, turn left, forward, turn left, forward.' },
      th: { title: 'ภารกิจ 2 จาก 4 · วางแผนสองเลี้ยว', goal: 'มีสองเลี้ยวระหว่าง Rover กับแท่นชาร์จ ลองบอกเส้นทางก่อน แล้วจึงเขียนโปรแกรม', coach: 'เดินตามเส้นทางราง: เดินหน้า เลี้ยวซ้าย เดินหน้า เลี้ยวซ้าย เดินหน้า' },
    },
  },
  {
    id: 'plan-long', maxBlocks: 12, starter: ['rover_flag'], palette: ALL, firstTime: [],
    route: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [4, 1], [4, 2], [3, 2]],
    map: { tiles: [...row(0, 4), [4, 1], [4, 2]], start: [0, 0], facing: 'e', docks: [[3, 2]] },
    copy: {
      en: { title: 'Mission 3 of 4 · The long plan', goal: 'A longer route needs a plan before the blocks: drive east, up, then west to the dock', coach: 'Count the tiles on the plan first. Four forward, turn, two forward, turn, one forward.' },
      th: { title: 'ภารกิจ 3 จาก 4 · แผนยาว', goal: 'เส้นทางยาวต้องวางแผนก่อนวางบล็อก ตรงไปทางตะวันออก ขึ้น แล้วย้อนตะวันตกไปที่แท่น', coach: 'นับช่องบนแผนก่อน เดินหน้า 4 เลี้ยว เดินหน้า 2 เลี้ยว เดินหน้า 1' },
    },
  },
  {
    id: 'plan-fix', maxBlocks: 7, palette: ALL, firstTime: [],
    starter: ['rover_flag', 'rover_forward', 'rover_forward', 'rover_left', 'rover_forward', 'rover_drop'],
    route: [[0, 0], [1, 0], [1, 1], [1, 2]],
    map: { tiles: [[0, 0], [1, 0], [1, 1], [1, 2]], start: [0, 0], facing: 'e', docks: [[1, 2]] },
    copy: {
      en: { title: 'Mission 4 of 4 · The plan is out of order', goal: 'This route turns too late. Plan the right order, then fix the blocks', coach: 'The plan turns at the first tile, the program turns at the second. Move the turn one step earlier.' },
      th: { title: 'ภารกิจ 4 จาก 4 · แผนสลับที่', goal: 'เส้นทางนี้เลี้ยวช้าเกินไป วางแผนลำดับให้ถูก แล้วแก้บล็อก', coach: 'แผนเลี้ยวที่ช่องแรก แต่โปรแกรมเลี้ยวที่ช่องที่สอง ย้ายการเลี้ยวมาเร็วขึ้นหนึ่งก้าว' },
    },
  },
  {
    id: 'build-plan', build: true, maxBlocks: 12, starter: ['rover_flag'], palette: ALL, firstTime: [],
    map: { tiles: [...row(0, 2), [2, 1], [2, -1], [3, 1], [3, -1]], start: [0, 0], facing: 'e', docks: [[3, 2], [4, -1]] },
    copy: {
      en: { title: 'Build your own · Plan then build', goal: 'Two docks need power. Plan your own route first, then write it — no ghost route this time', coach: 'Sketch the route in your head, then drag the blocks to match it. Any route works if the battery ends on a dock.' },
      th: { title: 'สร้างเอง · วางแผนแล้วสร้าง', goal: 'มีแท่นชาร์จสองแท่น ลองวางแผนเส้นทางเองก่อน แล้วจึงเขียนโปรแกรม คราวนี้ไม่มีเส้นทางรางให้', coach: 'นึกภาพเส้นทางในหัวก่อน แล้วลากบล็อกให้ตรงกับที่คิดไว้ เส้นทางไหนก็ได้ ขอแค่แบตเตอรี่ไปจบที่แท่น' },
    },
  },
];
