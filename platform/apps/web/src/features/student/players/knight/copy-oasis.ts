// Coding Knight Level 2 "Bring the oasis back" words, TH + EN. Plain, warm, child-level.
import type { BedKind } from './rules';

type Locale = 'en' | 'th';
const pongTh = 'ป๋อง';
const kitTh = 'อัศวิน\u2060คิด';

export interface OasisCopy {
  title: string;
  level: string;
  trail: string;
  taskOf: (n: number, total: number) => string;
  stopState: (state: 'done' | 'now' | 'open' | 'ahead', stars?: number) => string;
  parts: { do: string; have: string; done: string; check: string; learn: string };
  partText: { done: string; check: string; learn: string };
  have: (keys: string[], plant: boolean) => string;
  taskComplete: string;
  taskNext: (left: number) => string;
  keys: { left: string; right: string; up: string; down: string; plant: string };
  board: string;
  reading: (row: number, col: number, planted: number, total: number) => string;
  taps: (n: number) => string;
  fewest: (n: number) => string;
  beds: (planted: number, total: number) => string;
  reset: string;
  nextTask: string;
  finish: string;
  replay: string;
  keysHint: string;
  keysMoveOnly: string;
  pongName: string;
  kitName: string;
  pongTicks: string;
  hint: (stage: number) => string;
  say: {
    start: string;
    edge: string;
    rock: string;
    gap: string;
    noBed: string;
    alreadyPlanted: string;
    wellEarly: (left: number) => string;
    planted: (grew: BedKind, left: number) => string;
    needBeds: (left: number) => string;
    restartAtUnplantedFlag: string;
    won: (stars: number, taps: number, fewest: number) => string;
    allDone: string;
    saving: string;
    saveFailed: string;
  };
}

export const oasisCopy: Record<Locale, OasisCopy> = {
  en: {
    title: 'Coding Knight · Level 2',
    level: 'Lesson 2 · Bring the oasis back',
    trail: 'Lesson 2 steps',
    taskOf: (n, total) => `Step ${n} of ${total}`,
    stopState: (state, stars) => (state === 'done' ? `done, ${stars ?? 0} of 3 stars` : state === 'now' ? 'playing now' : state === 'open' ? 'ready to play' : 'locked: finish the step before it'),
    parts: { do: 'Do', have: 'You have', done: 'Done when', check: 'Check', learn: "You'll learn" },
    partText: {
      done: 'Kit is on the flag with every seed bed planted.',
      check: 'Pong guides each step. Planting turns dry sand into green palms and water.',
      learn: 'To visit every goal on the way to the flag: order and path planning.',
    },
    have: (keys, plant) => `${keys.join(', ')}. Each tap is one step${plant ? '; the sprout button plants seeds and fills the well' : ''}.`,
    taskComplete: 'Now the purple flag!',
    taskNext: (left) => `Plant ${left} more.`,
    keys: { left: 'Move left', right: 'Move right', up: 'Move up', down: 'Move down', plant: 'Plant' },
    board: 'The oasis board',
    reading: (row, col, planted, total) => `Kit is on row ${row}, column ${col}. ${planted} of ${total} seed beds planted.`,
    taps: (n) => `${n} ${n === 1 ? 'tap' : 'taps'}`,
    fewest: (n) => `Fewest: ${n}`,
    beds: (planted, total) => `Gardens ${planted}/${total}`,
    reset: 'Restart',
    nextTask: 'Next step',
    finish: 'Finish',
    replay: 'Replay',
    keysHint: 'Space = Plant',
    keysMoveOnly: '←↑↓→',
    pongName: 'Pong',
    kitName: 'Kit',
    pongTicks: 'Steps so far',
    hint: (stage: number) => (stage >= 10 ? 'Plant palms and flowers first.' : stage >= 4 ? 'Plant all beds.' : 'Stand on the bed, tap Plant.'),
    say: {
      start: 'Plant every bed!',
      edge: 'Edge! Turn back.',
      rock: 'Bonk! Go around.',
      gap: 'Gap! Go around.',
      noBed: 'Get on a bed!',
      alreadyPlanted: 'Already planted!',
      wellEarly: (left) => `Plant ${left} more!`,
      planted: (grew, left) => (
        grew === 'well' ? 'Well is full!'
          : grew === 'flower' ? (left === 0 ? 'Flowers! All planted!' : 'Flowers!')
            : (left === 0 ? 'A palm! All planted!' : 'A palm!')
      ),
      needBeds: (left) => `Plant ${left} more!`,
      restartAtUnplantedFlag: 'Tap Restart, then plant the palm before walking to the flag.',
      // The win card's star row (WinCelebration) shows and names the stars, so the title carries none.
      won: () => 'Flag!',
      allDone: 'Lesson done!',
      saving: 'Saving…',
      saveFailed: 'Not saved. Tap Finish.',
    },
  },
  th: {
    title: 'อัศวินนักโค้ด · ด่านที่ 2',
    level: 'บทที่ 2 · ชุบชีวิตโอเอซิส',
    trail: 'ขั้นในบทที่ 2',
    taskOf: (n, total) => `ขั้นที่ ${n} จาก ${total}`,
    stopState: (state, stars) => (state === 'done' ? `ผ่านแล้ว ได้ ${stars ?? 0} จาก 3 ดาว` : state === 'now' ? 'กำลังเล่น' : state === 'open' ? 'พร้อมเล่น' : 'ยังล็อกอยู่ ทำขั้นก่อนหน้าให้ผ่านก่อนนะ'),
    parts: { do: 'สิ่งที่ต้องทำ', have: 'สิ่งที่มีให้', done: 'เสร็จเมื่อ', check: 'ตรวจ', learn: 'สิ่งที่จะได้เรียนรู้' },
    partText: {
      done: `${kitTh}ยืนอยู่บนธง และปลูกแปลงพืชครบทุกแปลงแล้ว`,
      check: `${pongTh}คอยบอกทุกก้าว การปลูกจะเปลี่ยนผืนทรายแห้งให้เป็นต้นตาลและบ่อน้ำ`,
      learn: 'การวางแผนเส้นทางเพื่อแวะจุดสำคัญทุกจุดก่อนไปถึงเป้าหมาย',
    },
    have: (keys, plant) => `${keys.join(', ')} กดหนึ่งครั้งคือเดินหนึ่งช่อง${plant ? ' ปุ่มต้นกล้าใช้ปลูกพืชและเติมน้ำในบ่อ' : ''}`,
    taskComplete: 'ไปที่ธงสีม่วงเลย!',
    taskNext: (left) => `ปลูกอีก ${left} แปลง`,
    keys: { left: 'เดินซ้าย', right: 'เดินขวา', up: 'เดินขึ้น', down: 'เดินลง', plant: 'ปลูก' },
    board: 'กระดานโอเอซิส',
    reading: (row, col, planted, total) => `${kitTh}อยู่แถวที่ ${row} ช่องที่ ${col} ปลูกแล้ว ${planted} จาก ${total} แปลง`,
    taps: (n) => `${n} ครั้ง`,
    fewest: (n) => `น้อยสุด ${n}`,
    beds: (planted, total) => `แปลง ${planted}/${total}`,
    reset: 'เริ่มใหม่',
    nextTask: 'ขั้นต่อไป',
    finish: 'จบบท',
    replay: 'อีกรอบ',
    keysHint: 'Space = ปลูก',
    keysMoveOnly: '←↑↓→',
    pongName: pongTh,
    kitName: kitTh,
    pongTicks: 'ความคืบหน้าแต่ละขั้น',
    hint: (stage: number) => (stage >= 10 ? 'ปลูกต้นตาลกับดอกไม้ให้ครบก่อน' : stage >= 4 ? 'ปลูกให้ครบนะ' : 'ยืนบนแปลง กดปลูก'),
    say: {
      start: 'ปลูกทุกแปลงนะ!',
      edge: 'สุดขอบ! ถอยนะ',
      rock: 'โป๊ก! อ้อมไป',
      gap: 'ไม่มีทาง! อ้อมไป',
      noBed: 'ยืนบนแปลงนะ',
      alreadyPlanted: 'ปลูกแล้วนะ!',
      wellEarly: (left) => `ปลูกอีก ${left} แปลงก่อน`,
      planted: (grew, left) => (
        grew === 'well' ? 'บ่อน้ำเต็ม!'
          : grew === 'flower' ? (left === 0 ? 'ดอกไม้บาน! ครบแล้ว' : 'ดอกไม้บาน!')
            : (left === 0 ? 'ต้นตาลขึ้น! ครบแล้ว' : 'ต้นตาลขึ้น!')
      ),
      needBeds: (left) => `ปลูกอีก ${left} แปลงก่อน`,
      restartAtUnplantedFlag: 'กดเริ่มใหม่ แล้วปลูกต้นตาลก่อนไปถึงธงนะ',
      won: () => 'ถึงธง!',
      allDone: 'จบบทแล้ว!',
      saving: 'กำลังบันทึก…',
      saveFailed: 'ยังไม่บันทึก กดจบบท',
    },
  },
};
