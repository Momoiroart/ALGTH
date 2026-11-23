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
  say: {
    start: string; edge: string; rock: string; gap: string; blockedCrate: string; noCrate: string;
    pushed: string; bridge: string; won: (stars: number, taps: number, fewest: number) => string;
    allDone: string; saving: string; saveFailed: string;
    guardianCleared?: (count: number) => string; noGuardian?: string; gateClosed?: (left: number) => string;
  };
}

export const planCopy: Record<Locale, PlanCopy> = {
  en: {
    title: 'Coding Knight · Level 4 · Plan then go', level: 'Level 4 · Plan then go', trail: 'Program stages', overflowHint: 'Swipe for more stages', trailPrevious: 'Previous stages', trailNext: 'Next stages',
    taskOf: (n, total) => `Stage ${n} of ${total}`,
    stopState: (state, stars = 0) => state === 'done' ? `done, ${stars} stars` : state === 'now' ? 'current' : state === 'ahead' ? 'locked' : 'open',
    parts: { do: 'Plan', have: 'Tools', done: 'Run', check: 'Check', learn: 'Learn' },
    partText: { done: 'Queue the steps, then play them in order.', check: 'Watch Kit follow the program.', learn: 'A crate can fill a gap.' },
    have: (keys, push) => `${keys.join(', ')}.${push ? ' Push a crate while standing next to it.' : ''}`,
    keys: { left: 'Left', right: 'Right', up: 'Up', down: 'Down', push: 'Push crate' },
    board: 'Cave board', reading: (row, col) => `Kit is on row ${row}, column ${col}.`,
    taps: n => `${n} steps run`, queued: n => `${n} queued`, fewest: n => `Fewest: ${n}`,
    reset: 'Reset stage', nextTask: 'Next stage', finish: 'Finish level', replay: 'Play stage again',
    keysHint: action => `Arrow keys queue moves.${action ? ` Space queues ${action}.` : ''} Press Play to run the program.`,
    pongName: 'Pong the sand seal', kitName: 'Kit the Knight', pongTicks: 'Program steps',
    hint: stage => stage <= 3 ? 'Count the steps, queue them, then press Play.' : stage <= 6 ? 'Stand beside the crate and push it toward the gap.' : 'Check the whole route before pressing Play.',
    program: 'Queued program', play: 'Play', clear: 'Clear', removeStep: n => `Remove step ${n}`,
    say: {
      start: 'Plan the route, then press Play.', edge: 'That is the edge. Clear the plan and try again.',
      rock: 'A rock blocks the route. Clear the plan and try again.', gap: 'There is no path there. A crate can bridge a gap.',
      blockedCrate: 'A crate blocks the route. Push it first.', noCrate: 'There is no crate beside Kit to push.',
      pushed: 'The crate slides forward!', bridge: 'The crate fills the gap. The path is open!',
      won: (stars, taps, fewest) => `Gate reached! ${'★'.repeat(stars)} in ${taps} steps (fewest ${fewest}).`,
      allDone: 'Level 4 complete!', saving: 'Saving…', saveFailed: 'Not saved yet. Try Finish again.',
    },
  },
  th: {
    title: 'อัศวินนักโค้ด · ด่านที่ 4 · วางแผนแล้วลุย', level: 'ด่านที่ 4 · วางแผนแล้วลุย', trail: 'ด่านวางแผน', overflowHint: 'เลื่อนดูด่านถัดไป', trailPrevious: 'เลื่อนดูด่านก่อนหน้า', trailNext: 'เลื่อนดูด่านถัดไป',
    taskOf: (n, total) => `ด่านย่อยที่ ${n} จาก ${total}`,
    stopState: (state, stars = 0) => state === 'done' ? `ผ่านแล้ว ${stars} ดาว` : state === 'now' ? 'ด่านปัจจุบัน' : state === 'ahead' ? 'ล็อกอยู่' : 'เปิดแล้ว',
    parts: { do: 'วางแผน', have: 'เครื่องมือ', done: 'เล่น', check: 'ตรวจสอบ', learn: 'เรียนรู้' },
    partText: { done: 'จัดคิวคำสั่ง แล้วกดเล่นตามลำดับ', check: 'ดูคิดเดินตามโปรแกรม', learn: 'ลังหินใช้ถมช่องว่างได้' },
    have: (keys, push) => `${keys.join(', ')}${push ? ' ยืนข้างลังแล้วกดผลัก' : ''}`,
    keys: { left: 'ซ้าย', right: 'ขวา', up: 'ขึ้น', down: 'ลง', push: 'ผลักลัง' },
    board: 'กระดานถ้ำ', reading: (row, col) => `คิดอยู่แถว ${row} คอลัมน์ ${col}`,
    taps: n => `เล่นแล้ว ${n} ขั้น`, queued: n => `เข้าคิว ${n} ขั้น`, fewest: n => `น้อยที่สุด ${n}`,
    reset: 'เริ่มด่านนี้ใหม่', nextTask: 'ด่านถัดไป', finish: 'จบด่าน', replay: 'เล่นด่านนี้อีกครั้ง',
    keysHint: action => `ใช้ปุ่มลูกศรเพิ่มคำสั่งเดิน${action ? ` ใช้ Space เพิ่มคำสั่ง${action}` : ''} แล้วกดเล่นเพื่อเริ่มโปรแกรม`,
    pongName: 'ป๋อง แมวน้ำทราย', kitName: 'อัศวินคิด', pongTicks: 'ขั้นโปรแกรม',
    hint: stage => stage <= 3 ? 'นับขั้นตอน เข้าคิว แล้วกดเล่นนะ' : stage <= 6 ? 'ยืนข้างลังแล้วผลักไปทางช่องว่าง' : 'ตรวจเส้นทางทั้งหมดก่อนกดเล่นนะ',
    program: 'คิวโปรแกรม', play: 'เล่น', clear: 'ล้าง', removeStep: n => `ลบขั้นที่ ${n}`,
    say: {
      start: 'วางแผนเส้นทาง แล้วกดเล่นนะ', edge: 'ถึงขอบทางแล้ว ล้างแผนแล้วลองใหม่นะ',
      rock: 'ก้อนหินขวางทาง ล้างแผนแล้วลองใหม่นะ', gap: 'ตรงนั้นไม่มีพื้น ลังช่วยทำสะพานได้',
      blockedCrate: 'ลังขวางทาง ต้องผลักก่อนนะ', noCrate: 'ไม่มีลังอยู่ข้างคิดให้ผลัก',
      pushed: 'ลังเลื่อนไปแล้ว!', bridge: 'ลังถมช่องว่างแล้ว ทางเปิดแล้ว!',
      won: (stars, taps, fewest) => `ถึงประตูแล้ว! ${'★'.repeat(stars)} ใช้ ${taps} ขั้น (น้อยที่สุด ${fewest})`,
      allDone: 'จบด่านที่ 4 แล้ว!', saving: 'กำลังบันทึก…', saveFailed: 'ยังไม่บันทึก ลองกดจบอีกครั้งนะ',
    },
  },
};
