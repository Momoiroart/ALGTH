// Coding Knight Level 1 words, TH + EN. Plain, warm, child-level; the Thai reads like a Thai teacher. Pong is written
// ป๋อง (word joiners) so the Thai line breaker never splits the name.
// Ages 5-7, icon-first (2 Dec 2026): the board and the buttons carry the meaning, so on-screen lines stay short.
// Screen-reader-only names (board, reading, trail, stopState, pongTicks, arrow key names) keep their full words.
type Locale = 'en' | 'th';
const pongTh = 'ป๋อง';
// Kit the Knight walks the board (C1); Pong gives the hints. อัศวิน\u2060คิด keeps a word joiner so the name never splits.
const kitTh = 'อัศวิน\u2060คิด';

export interface KnightCopy {
  title: string;
  level: string;
  trail: string;
  taskOf: (n: number, total: number) => string;
  stopState: (state: 'done' | 'now' | 'open' | 'ahead', stars?: number) => string;
  parts: { do: string; have: string; done: string; check: string; learn: string };
  partText: { done: string; check: string; learn: string };
  /** You have: the stage's own buttons, named. */
  have: (keys: string[], light: boolean) => string;
  keys: { left: string; right: string; up: string; down: string; light: string };
  board: string;
  reading: (row: number, col: number, lit: number, total: number) => string;
  taps: (n: number) => string;
  fewest: (n: number) => string;
  lanterns: (lit: number, total: number) => string;
  reset: string;
  nextTask: string;
  finish: string;
  replay: string;
  keysHint: string;
  /** The keyboard line on a stage with no Space action (AppSheet ac909c8d). */
  keysMoveOnly: string;
  pongName: string;
  /** The board hero's name under his reaction face. */
  kitName: string;
  pongTicks: string;
  hint: (stage: number, lit?: boolean) => string;
  say: {
    /** Pong's first line on a stage: a nudge to start, never the stage heading again. */
    start: string;
    edge: string; rock: string; gap: string; noLantern: string; already: string;
    lit: (shown: number) => string;
    won: (stars: number, taps: number, fewest: number) => string;
    allDone: string;
    saving: string;
    saveFailed: string;
  };
}

export const knightCopy: Record<Locale, KnightCopy> = {
  en: {
    title: 'Coding Knight · Lesson 1',
    level: 'Lesson 1 · Light the camp',
    trail: 'Lesson 1 steps',
    taskOf: (n, total) => `Step ${n} of ${total}`,
    stopState: (state, stars) => (state === 'done' ? `done, ${stars ?? 0} of 3 stars` : state === 'now' ? 'playing now' : state === 'open' ? 'ready to play' : 'locked: finish the step before it'),
    parts: { do: 'Do', have: 'You have', done: 'Done when', check: 'Check', learn: "You'll learn" },
    partText: {
      done: 'Kit is standing on the flag.',
      check: 'Pong tells you after every tap. A lit lantern shows a hidden path.',
      learn: 'To plan a program one step at a time: each tap is one command.',
    },
    have: (keys, light) => `${keys.join(', ')}. Each tap is one step${light ? '; Light lights the lantern Kit stands on' : ''}.`,
    keys: { left: 'Move left', right: 'Move right', up: 'Move up', down: 'Move down', light: 'Light' },
    board: 'The camp board',
    reading: (row, col, lit, total) => `Kit is on row ${row}, column ${col}. ${lit} of ${total} lanterns lit.`,
    taps: (n) => `${n} ${n === 1 ? 'tap' : 'taps'}`,
    fewest: (n) => `Fewest: ${n}`,
    lanterns: (lit, total) => `Lanterns ${lit}/${total}`,
    reset: 'Restart',
    nextTask: 'Next step',
    finish: 'Finish',
    replay: 'Replay',
    keysHint: 'Space = Light',
    keysMoveOnly: '←↑↓→',
    pongName: 'Pong',
    kitName: 'Kit',
    pongTicks: 'Steps so far',
    hint: (stage: number, lit = false) => (stage === 6 ? (lit ? 'Follow the lit path to the flag.' : 'Stand on the lantern, then Light.') : stage === 12 ? 'Pick the right lanterns.' : 'Go to the flag.'),
    say: {
      start: 'One tap, one step!',
      edge: 'Edge! Turn back.',
      rock: 'Bonk! Go around.',
      gap: 'Gap! Go around.',
      noLantern: 'Get on a lantern!',
      already: 'Already lit!',
      lit: () => 'Lit! New path!',
      // The win card's star row (WinCelebration) shows and names the stars, so the title carries none.
      won: () => 'Flag!',
      allDone: 'Lesson done!',
      saving: 'Saving…',
      saveFailed: 'Not saved. Tap Finish.',
    },
  },
  th: {
    title: 'อัศวินนักโค้ด · บทที่ 1',
    level: 'บทที่ 1 · จุดไฟให้แคมป์',
    trail: 'ขั้นย่อยในบทที่ 1',
    taskOf: (n, total) => `ขั้นที่ ${n} จาก ${total}`,
    stopState: (state, stars) => (state === 'done' ? `ผ่านแล้ว ได้ ${stars ?? 0} จาก 3 ดาว` : state === 'now' ? 'กำลังเล่น' : state === 'open' ? 'พร้อมเล่น' : 'ยังล็อกอยู่ ทำขั้นก่อนหน้าให้ผ่านก่อนนะ'),
    parts: { do: 'สิ่งที่ต้องทำ', have: 'สิ่งที่มีให้', done: 'เสร็จเมื่อ', check: 'ตรวจ', learn: 'สิ่งที่จะได้เรียนรู้' },
    partText: {
      done: `${kitTh}ยืนอยู่บนธง`,
      check: `${pongTh}จะบอกทุกครั้งที่กด ตะเกียงที่ติดไฟจะทำให้ทางที่ซ่อนอยู่ปรากฏ`,
      learn: 'การวางแผนโปรแกรมทีละขั้น กดหนึ่งครั้งคือคำสั่งหนึ่งคำสั่ง',
    },
    have: (keys, light) => `${keys.join(' ')} กดหนึ่งครั้งเดินหนึ่งช่อง${light ? ` ปุ่มจุดไฟจุดตะเกียงที่${kitTh}ยืนอยู่` : ''}`,
    keys: { left: 'เดินไปทางซ้าย', right: 'เดินไปทางขวา', up: 'เดินขึ้น', down: 'เดินลง', light: 'จุดไฟ' },
    board: 'กระดานแคมป์',
    reading: (row, col, lit, total) => `${kitTh}อยู่แถวที่ ${row} ช่องที่ ${col} ตะเกียงติดแล้ว ${lit} จาก ${total} ดวง`,
    taps: (n) => `${n} ครั้ง`,
    fewest: (n) => `น้อยสุด ${n}`,
    lanterns: (lit, total) => `ตะเกียง ${lit}/${total}`,
    reset: 'เริ่มใหม่',
    nextTask: 'ขั้นต่อไป',
    finish: 'จบบท',
    replay: 'อีกรอบ',
    keysHint: 'Space = จุดไฟ',
    keysMoveOnly: '←↑↓→',
    pongName: pongTh,
    kitName: kitTh,
    pongTicks: 'ความคืบหน้าแต่ละขั้น',
    hint: (stage: number, lit = false) => (stage === 6 ? (lit ? 'เดินตามทางที่สว่างไปถึงธง' : 'ยืนบนตะเกียง กดจุดไฟ') : stage === 12 ? 'เลือกตะเกียงดวงที่ใช่' : 'ไปที่ธงนะ'),
    say: {
      start: 'กด 1 ที เดิน 1 ช่อง',
      edge: 'สุดขอบ! ถอยนะ',
      rock: 'โป๊ก! อ้อมไป',
      gap: 'ไม่มีพื้น! อ้อมไป',
      noLantern: 'ยืนบนตะเกียงนะ',
      already: 'ไฟติดอยู่แล้ว',
      lit: () => 'ไฟติด! มีทางใหม่',
      won: () => 'ถึงธง!',
      allDone: 'จบบทแล้ว!',
      saving: 'กำลังบันทึก…',
      saveFailed: 'ยังไม่บันทึก กดจบบท',
    },
  },
};

/** The win card's celebration in every Worlds 1-2 lesson (WinCelebration.tsx): a short badge line per star count, and
 *  the star row's spoken name (screen readers only). */
export interface WinCopy {
  badge: (stars: number) => string;
  starsLabel: (stars: number) => string;
}
export const winCopy: Record<Locale, WinCopy> = {
  en: {
    badge: (stars) => (stars >= 3 ? 'Super path!' : stars === 2 ? 'Great job!' : 'You did it!'),
    starsLabel: (stars) => `${stars} of 3 stars`,
  },
  th: {
    badge: (stars) => (stars >= 3 ? 'เส้นทางสุดยอด!' : stars === 2 ? 'เก่งมาก!' : 'ทำได้แล้ว!'),
    starsLabel: (stars) => `ได้ ${stars} จาก 3 ดาว`,
  },
};
