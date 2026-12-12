type Locale = 'en' | 'th';

export interface PlanCopy {
  title: string; level: string; trail: string; overflowHint: string; trailPrevious: string; trailNext: string;
  taskOf: (n: number, total: number) => string;
  stopState: (state: 'done' | 'now' | 'open' | 'ahead', stars?: number) => string;
  parts: { do: string; have: string; done: string; check: string; learn: string };
  partText: { done: string; check: string; learn: string };
  have: (keys: string[], push: boolean) => string;
  keys: { left: string; right: string; up: string; down: string; push: string; sword?: string };
  board: string; reading: (row: number, col: number) => string;
  taps: (n: number) => string; queued: (n: number) => string; fewest: (n: number) => string;
  reset: string; nextTask: string; finish: string; replay: string; keysHint: (action?: string) => string;
  pongName: string; kitName: string; pongTicks: string; hint: (stage: number) => string;
  program: string; play: string; clear: string; removeStep: (n: number) => string;
  /** Screen-reader line after a key is dragged into the plan: the action, how many times, and the plan's new length. */
  dropped: (name: string, times: number, count: number) => string;
  say: {
    start: string; edge: string; rock: string; gap: string; blockedCrate: string; noCrate: string;
    pushed: string; bridge: string; won: (stars: number, taps: number, fewest: number) => string;
    allDone: string; saving: string; saveFailed: string;
    guardianCleared?: (count: number) => string; noGuardian?: string; gateClosed?: (left: number) => string;
  };
}

export const planCopy: Record<Locale, PlanCopy> = {
  en: {
    title: 'Coding Knight · Lesson 4 · Plan then go', level: 'Lesson 4 · Plan then go', trail: 'Program steps', overflowHint: 'Swipe →', trailPrevious: 'Previous steps', trailNext: 'Next steps',
    taskOf: (n, total) => `Step ${n} of ${total}`,
    stopState: (state, stars = 0) => state === 'done' ? `done, ${stars} stars` : state === 'now' ? 'current' : state === 'ahead' ? 'locked' : 'open',
    parts: { do: 'Plan', have: 'Tools', done: 'Run', check: 'Check', learn: 'Learn' },
    partText: { done: 'Queue the steps, then play them in order.', check: 'Watch Kit follow the program.', learn: 'A crate can fill a gap.' },
    have: (keys, push) => `${keys.join(', ')}.${push ? ' Push a crate while standing next to it.' : ''}`,
    keys: { left: 'Left', right: 'Right', up: 'Up', down: 'Down', push: 'Push' },
    board: 'Planning Courtyard', reading: (row, col) => `Kit is on row ${row}, column ${col}.`,
    taps: n => `${n} steps run`, queued: n => `${n} queued`, fewest: n => `Fewest: ${n}`,
    reset: 'Restart', nextTask: 'Next step', finish: 'Finish', replay: 'Replay',
    // Same move-only form as the GridPlayer (←↑↓→), plus the Play step that runs the program.
    keysHint: action => `${action ? `Space = ${action}` : '←↑↓→'}, then press Play.`,
    pongName: 'Pong', kitName: 'Kit', pongTicks: 'Program steps',
    hint: stage => stage <= 3 ? 'Count, then Play.' : stage <= 6 ? 'Crate into the gap!' : 'Check, then Play.',
    program: 'Drag commands here', play: 'Play', clear: 'Clear', removeStep: n => `Remove step ${n}`,
    dropped: (name, times, count) => `${times > 1 ? `${name} ×${times}` : name} added. ${count} in plan.`,
    say: {
      start: 'Plan, then Play!', edge: 'The edge! Fix the plan.',
      rock: 'Rock! Fix the plan.', gap: 'Gap! Use a crate.',
      blockedCrate: 'A crate! Push it first.', noCrate: 'Stand by a crate!',
      pushed: 'Crate moved!', bridge: 'Gap filled!',
      won: (stars, taps) => `Gate reached! ${'★'.repeat(stars)} ${taps} steps`,
      allDone: 'Lesson 4 done!', saving: 'Saving…', saveFailed: 'Not saved. Tap Finish.',
    },
  },
  th: {
    title: 'อัศวินนักโค้ด · บทที่ 4 · วางแผนแล้วลุย', level: 'บทที่ 4 · วางแผนแล้วลุย', trail: 'ขั้นวางแผน', overflowHint: 'เลื่อน →', trailPrevious: 'เลื่อนดูขั้นก่อนหน้า', trailNext: 'เลื่อนดูขั้นต่อไป',
    taskOf: (n, total) => `ขั้นที่ ${n} จาก ${total}`,
    stopState: (state, stars = 0) => state === 'done' ? `ผ่านแล้ว ${stars} ดาว` : state === 'now' ? 'ขั้นปัจจุบัน' : state === 'ahead' ? 'ล็อกอยู่' : 'เปิดแล้ว',
    parts: { do: 'วางแผน', have: 'เครื่องมือ', done: 'เล่น', check: 'ตรวจสอบ', learn: 'เรียนรู้' },
    partText: { done: 'จัดคิวคำสั่ง แล้วกดเล่นตามลำดับ', check: 'ดูคิดเดินตามโปรแกรม', learn: 'ลังหินใช้ถมช่องว่างได้' },
    have: (keys, push) => `${keys.join(', ')}${push ? ' ยืนข้างลังแล้วกดผลัก' : ''}`,
    keys: { left: 'ซ้าย', right: 'ขวา', up: 'ขึ้น', down: 'ลง', push: 'ผลัก' },
    board: 'ลานวางแผน', reading: (row, col) => `คิดอยู่แถว ${row} คอลัมน์ ${col}`,
    taps: n => `เล่นแล้ว ${n} ขั้น`, queued: n => `${n} คำสั่ง`, fewest: n => `น้อยสุด ${n}`,
    reset: 'เริ่มใหม่', nextTask: 'ขั้นต่อไป', finish: 'จบบท', replay: 'อีกรอบ',
    keysHint: action => `${action ? `Space = ${action}` : '←↑↓→'} แล้วกดเล่น`,
    pongName: 'ป๋อง', kitName: 'อัศวิน\u2060คิด', pongTicks: 'ขั้นโปรแกรม',
    hint: stage => stage <= 3 ? 'นับช่อง กดเล่น' : stage <= 6 ? 'ผลักลังลงช่อง' : 'ตรวจแผน กดเล่น',
    program: 'ลากคำสั่งมาที่นี่', play: 'เล่น', clear: 'ล้าง', removeStep: n => `ลบขั้นที่ ${n}`,
    dropped: (name, times, count) => `เพิ่มคำสั่ง${name}${times > 1 ? ` ${times} ครั้ง` : ''}แล้ว แผนมี ${count} คำสั่ง`,
    say: {
      start: 'วางแผน แล้วกดเล่น!', edge: 'สุดขอบแล้ว แก้แผนนะ',
      rock: 'ชนหิน! แก้แผน', gap: 'ช่องว่าง! ใช้ลัง',
      blockedCrate: 'ลังขวาง! ผลักก่อนนะ', noCrate: 'ยืนข้างลังนะ',
      pushed: 'ลังเลื่อน!', bridge: 'ถมช่องแล้ว!',
      won: (stars, taps) => `ถึงประตู! ${'★'.repeat(stars)} ${taps} ขั้น`,
      allDone: 'จบบทแล้ว!', saving: 'กำลังบันทึก…', saveFailed: 'ยังไม่บันทึก กดจบบท',
    },
  },
};
