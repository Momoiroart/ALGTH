// Coding Knight Level 3 "The crab cave" words, TH + EN. Plain, warm, child-level. The crabs are only scared away by the
// torch light: they scuttle off and are never hurt. A pit is a gentle trap that sends Kit back to the start.
type Locale = 'en' | 'th';
const pongTh = 'ป๋อง';
const kitTh = 'อัศวิน\u2060คิด';

export interface CaveCopy {
  title: string;
  level: string;
  trail: string;
  taskOf: (n: number, total: number) => string;
  stopState: (state: 'done' | 'now' | 'open' | 'ahead', stars?: number) => string;
  keys: { left: string; right: string; up: string; down: string; light: string; torch: string };
  board: string;
  reading: (row: number, col: number, scared: number, total: number) => string;
  taps: (n: number) => string;
  fewest: (n: number) => string;
  crabs: (scared: number, total: number) => string;
  lanterns: (lit: number, total: number) => string;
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
    crab: string;
    pit: string;
    noCrab: string;
    noLantern: string;
    already: string;
    lit: (shown: number) => string;
    scared: (left: number) => string;
    won: (stars: number, taps: number, fewest: number) => string;
    allDone: string;
    saving: string;
    saveFailed: string;
  };
}

export const caveCopy: Record<Locale, CaveCopy> = {
  en: {
    title: 'Coding Knight · Level 3',
    level: 'Lesson 3 · The crab cave',
    trail: 'Lesson 3 steps',
    taskOf: (n, total) => `Step ${n} of ${total}`,
    stopState: (state, stars) => (state === 'done' ? `done, ${stars ?? 0} of 3 stars` : state === 'now' ? 'playing now' : state === 'open' ? 'ready to play' : 'locked: finish the step before it'),
    keys: { left: 'Move left', right: 'Move right', up: 'Move up', down: 'Move down', light: 'Light', torch: 'Torch' },
    board: 'The crab cave',
    reading: (row, col, scared, total) => `Kit is on row ${row}, column ${col}. ${scared} of ${total} crabs scared away.`,
    taps: (n) => `${n} ${n === 1 ? 'tap' : 'taps'}`,
    fewest: (n) => `Fewest: ${n}`,
    crabs: (scared, total) => `Crabs ${scared}/${total}`,
    lanterns: (lit, total) => `Lanterns ${lit}/${total}`,
    reset: 'Restart',
    nextTask: 'Next step',
    finish: 'Finish',
    replay: 'Replay',
    keysHint: 'Space = Torch',
    keysMoveOnly: '←↑↓→',
    pongName: 'Pong',
    kitName: 'Kit',
    pongTicks: 'Steps so far',
    hint: (stage) => (stage >= 8 ? 'Light, then Torch.' : stage >= 4 ? 'Go around pits.' : 'Stand by the crab, tap Torch.'),
    say: {
      start: 'The cave is dark. Go!',
      edge: 'Wall! Turn back.',
      rock: 'Bonk! Go around.',
      gap: 'Gap! Go around.',
      crab: 'Crab! Stand by it, tap Torch.',
      pit: 'A pit! Back to start.',
      noCrab: 'Stand by a crab!',
      noLantern: 'Get on a lantern!',
      already: 'Already lit!',
      lit: (shown) => (shown > 0 ? 'Lit! New path!' : 'Lit!'),
      scared: (left) => (left === 0 ? 'Crab scuttles away!' : `Crab scuttles away! ${left} left.`),
      // The win card's star row (WinCelebration) shows and names the stars, so the title carries none.
      won: () => 'Out of the cave!',
      allDone: 'Lesson done!',
      saving: 'Saving…',
      saveFailed: 'Not saved. Tap Finish.',
    },
  },
  th: {
    title: 'อัศวินนักโค้ด · ด่านที่ 3',
    level: 'บทที่ 3 · ถ้ำปู',
    trail: 'ขั้นในบทที่ 3',
    taskOf: (n, total) => `ขั้นที่ ${n} จาก ${total}`,
    stopState: (state, stars) => (state === 'done' ? `ผ่านแล้ว ได้ ${stars ?? 0} จาก 3 ดาว` : state === 'now' ? 'กำลังเล่น' : state === 'open' ? 'พร้อมเล่น' : 'ยังล็อกอยู่ ทำขั้นก่อนหน้าให้ผ่านก่อนนะ'),
    keys: { left: 'เดินซ้าย', right: 'เดินขวา', up: 'เดินขึ้น', down: 'เดินลง', light: 'จุดไฟ', torch: 'คบเพลิง' },
    board: 'ถ้ำปู',
    reading: (row, col, scared, total) => `${kitTh}อยู่แถวที่ ${row} ช่องที่ ${col} ไล่ปูไปแล้ว ${scared} จาก ${total} ตัว`,
    taps: (n) => `${n} ครั้ง`,
    fewest: (n) => `น้อยสุด ${n}`,
    crabs: (scared, total) => `ปู ${scared}/${total}`,
    lanterns: (lit, total) => `ตะเกียง ${lit}/${total}`,
    reset: 'เริ่มใหม่',
    nextTask: 'ขั้นต่อไป',
    finish: 'จบบท',
    replay: 'อีกรอบ',
    keysHint: 'Space = คบเพลิง',
    keysMoveOnly: '←↑↓→',
    pongName: pongTh,
    kitName: kitTh,
    pongTicks: 'ความคืบหน้าแต่ละขั้น',
    hint: (stage) => (stage >= 8 ? 'จุดไฟ แล้วไล่ปู' : stage >= 4 ? 'อ้อมหลุมนะ' : 'ยืนข้างปู กดคบ\u2060เพลิง'),
    say: {
      start: 'ถ้ำมืด ไปเลย!',
      edge: 'ผนังถ้ำ! ถอยนะ',
      rock: 'โป๊ก! อ้อมไป',
      gap: 'ไม่มีพื้น! อ้อมไป',
      crab: 'มีปู! ยืนข้างปู กดคบ\u2060เพลิง',
      pit: 'หลุม! กลับจุดเริ่มต้น',
      noCrab: 'ยืนข้างปูนะ',
      noLantern: 'ยืนบนตะเกียงนะ',
      already: 'ไฟติดอยู่แล้ว',
      lit: (shown) => (shown > 0 ? 'ไฟติด! มีทางใหม่' : 'ไฟติดแล้ว!'),
      scared: (left) => (left === 0 ? 'ปูหนีแล้ว!' : `ปูหนี! อีก ${left} ตัว`),
      won: () => 'ออกจากถ้ำ!',
      allDone: 'จบบทแล้ว!',
      saving: 'กำลังบันทึก…',
      saveFailed: 'ยังไม่บันทึก กดจบบท',
    },
  },
};
