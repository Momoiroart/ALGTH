// Data only: the map imports the lesson catalogue without loading Blockly.
import { road, trail } from './trail.ts';
import type { MarsMission } from './m1l1.ts';

export const exhibition: MarsMission = {
  id: 'showpiece', build: true, firstTime: ['mars.showpiece'],
  map: road(trail([2,0],[2,1],[4,1],[4,2])),
  palette: ['rover_flag', 'rover_forward', 'rover_left', 'rover_right', 'rover_repeat', 'rover_drop'],
  starter: ['rover_flag', { repeat: 1, body: ['rover_forward', 'rover_forward', 'rover_left', 'rover_forward', 'rover_right'] }, 'rover_drop'],
  maxBlocks: 16,
  copy: {
    en: { title: 'Mars exhibition', goal: 'Choose a story. Drive to the dock and power two signs.',
      coach: 'Repeat the stair pattern twice, then drop the battery. Give signs A and B different lines from your story.' },
    th: { title: 'นิทรรศการ Mars', goal: 'เลือกเรื่อง พา Rover ไปที่แท่น แล้วเปิดป้ายสองจุด',
      coach: 'ทำซ้ำชุดขึ้นบันได 2 รอบ แล้ววางแบตเตอรี่ เลือกคำพูดคนละแบบให้ป้าย A และ B ตรงกับเรื่อง' },
  },
};
export const exhibitionChecks = [
  { id: 'project-plan', label: { en: 'Story', th: 'เลือกเรื่อง' } },
  { id: 'start-scene', label: { en: 'Power dock', th: 'ชาร์จที่แท่น' } },
  { id: 'repeat-effect', label: { en: 'Repeat moves', th: 'เดินซ้ำ' } },
  { id: 'item-events', label: { en: 'Try A + B', th: 'ลองป้าย A + B' } },
] as const;
