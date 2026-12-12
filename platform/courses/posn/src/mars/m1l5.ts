// Data only: the map imports the lesson catalogue without loading Blockly.
import type { MarsMission } from './m1l1.ts';

export const exhibition: MarsMission = {
  id: 'showpiece', build: true, firstTime: ['mars.showpiece'],
  map: { start: [0, 0], facing: 'e', tiles: [[0, 0], [1, 0]], docks: [[2, 0]] },
  palette: ['rover_flag', 'rover_forward', 'rover_left', 'rover_right', 'rover_repeat', 'rover_drop'],
  starter: ['rover_flag', { repeat: 1, body: ['rover_forward'] }, 'rover_drop'],
  maxBlocks: 16,
  copy: {
    en: { title: 'Mars exhibition', goal: 'Choose a story. Drive to the dock and power two signs.',
      coach: 'Repeat forward twice, then drop the battery. Give signs A and B different lines from your story.' },
    th: { title: 'นิทรรศการ Mars', goal: 'เลือกเรื่อง พา Rover ไปที่แท่น แล้วเปิดป้ายสองจุด',
      coach: 'เดินหน้าซ้ำ 2 ครั้ง แล้ววางแบตเตอรี่ เลือกคำพูดคนละแบบให้ป้าย A และ B ตรงกับเรื่อง' },
  },
};
export const exhibitionChecks = [
  { id: 'project-plan', label: { en: 'Story', th: 'เลือกเรื่อง' } },
  { id: 'start-scene', label: { en: 'Power dock', th: 'ชาร์จที่แท่น' } },
  { id: 'repeat-effect', label: { en: 'Repeat moves', th: 'เดินซ้ำ' } },
  { id: 'item-events', label: { en: 'Try A + B', th: 'ลองป้าย A + B' } },
] as const;
