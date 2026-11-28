// Coding Knight Level 1 words, TH + EN. Plain, warm, child-level; the Thai reads like a Thai teacher. Pong is written
// ป๋อง (word joiners) so the Thai line breaker never splits the name.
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
  hint: (stage: number) => string;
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
    taskOf: (n, total) => `Stage ${n} of ${total}`,
    stopState: (state, stars) => (state === 'done' ? `done, ${stars ?? 0} of 3 stars` : state === 'now' ? 'playing now' : state === 'open' ? 'ready to play' : 'locked: finish the stage before it'),
    parts: { do: 'Do', have: 'You have', done: 'Done when', check: 'Check', learn: "You'll learn" },
    partText: {
      done: 'Kit is standing on the flag.',
      check: 'Pong tells you after every tap. A lit lantern shows a hidden path.',
      learn: 'To plan a program one step at a time: each tap is one command.',
    },
    have: (keys, light) => `${keys.join(', ')}. Each tap is one step${light ? '; lightning lights the lantern Kit stands on' : ''}.`,
    keys: { left: 'Move left', right: 'Move right', up: 'Move up', down: 'Move down', light: 'Light the lantern' },
    board: 'The camp board',
    reading: (row, col, lit, total) => `Kit is on row ${row}, column ${col}. ${lit} of ${total} lanterns lit.`,
    taps: (n) => `${n} ${n === 1 ? 'tap' : 'taps'}`,
    fewest: (n) => `Fewest: ${n}`,
    lanterns: (lit, total) => `Lanterns ${lit}/${total}`,
    reset: 'Start this stage again',
    nextTask: 'Next stage',
    finish: 'Finish Lesson 1',
    replay: 'Play again for more stars',
    keysHint: 'Keyboard: arrow keys move, Space lights.',
    keysMoveOnly: 'Keyboard: arrow keys move.',
    pongName: 'Pong the sand seal',
    kitName: 'Kit the Knight',
    pongTicks: 'Stages so far',
    hint: (stage: number) => (stage === 6 ? 'Stand on the lantern, then light it.' : stage === 12 ? 'Pick the right lanterns to make a bridge.' : 'Walk to the purple flag.'),
    say: {
      start: "Your turn! Tap an arrow and Kit takes one step.",
      edge: "That's the edge of the camp. Try another way.",
      rock: 'Bonk! A rock is in the way. Go around it.',
      gap: 'No floor there! Kit only walks on tiles.',
      noLantern: 'No lantern here. Stand on a lantern, then press the lightning button.',
      already: 'This lantern is already lit.',
      lit: (shown) => `It's lit! ${shown} hidden ${shown === 1 ? 'tile appears' : 'tiles appear'}.`,
      won: (stars, taps, fewest) => `Made it to the flag! ${'★'.repeat(stars)} in ${taps} taps (fewest is ${fewest}).`,
      allDone: 'Lesson 1 done! The whole camp is glowing.',
      saving: 'Saving…',
      saveFailed: 'Not saved yet. Your stars stay on this screen; try Finish again.',
    },
  },
  th: {
    title: 'อัศวินนักโค้ด · บทที่ 1',
    level: 'บทที่ 1 · จุดไฟให้แคมป์',
    trail: 'ขั้นย่อยในบทที่ 1',
    taskOf: (n, total) => `ด่านย่อยที่ ${n} จาก ${total}`,
    stopState: (state, stars) => (state === 'done' ? `ผ่านแล้ว ได้ ${stars ?? 0} จาก 3 ดาว` : state === 'now' ? 'กำลังเล่น' : state === 'open' ? 'พร้อมเล่น' : 'ยังล็อกอยู่ ผ่านด่านย่อยก่อนหน้าก่อนนะ'),
    parts: { do: 'สิ่งที่ต้องทำ', have: 'สิ่งที่มีให้', done: 'เสร็จเมื่อ', check: 'ตรวจ', learn: 'สิ่งที่จะได้เรียนรู้' },
    partText: {
      done: `${kitTh}ยืนอยู่บนธง`,
      check: `${pongTh}จะบอกทุกครั้งที่กด ตะเกียงที่ติดไฟจะทำให้ทางที่ซ่อนอยู่ปรากฏ`,
      learn: 'การวางแผนโปรแกรมทีละขั้น กดหนึ่งครั้งคือคำสั่งหนึ่งคำสั่ง',
    },
    have: (keys, light) => `${keys.join(' ')} กดหนึ่งครั้งเดินหนึ่งช่อง${light ? ` ปุ่มสายฟ้าจุดตะเกียงที่${kitTh}ยืนอยู่` : ''}`,
    keys: { left: 'เดินไปทางซ้าย', right: 'เดินไปทางขวา', up: 'เดินขึ้น', down: 'เดินลง', light: 'จุดตะเกียง' },
    board: 'กระดานแคมป์',
    reading: (row, col, lit, total) => `${kitTh}อยู่แถวที่ ${row} ช่องที่ ${col} ตะเกียงติดแล้ว ${lit} จาก ${total} ดวง`,
    taps: (n) => `กดไป ${n} ครั้ง`,
    fewest: (n) => `น้อยที่สุด ${n}`,
    lanterns: (lit, total) => `ตะเกียง ${lit}/${total}`,
    reset: 'เริ่มด่านย่อยนี้ใหม่',
    nextTask: 'ด่านย่อยถัดไป',
    finish: 'จบบทที่ 1',
    replay: 'เล่นอีกครั้งเพื่อเก็บดาว',
    keysHint: 'คีย์บอร์ด: ปุ่มลูกศรเดิน ปุ่ม Space จุดไฟ',
    keysMoveOnly: 'คีย์บอร์ด: ปุ่มลูกศรเดิน',
    pongName: 'ป๋อง แมวน้ำทราย',
    kitName: kitTh,
    pongTicks: 'ความคืบหน้าแต่ละด่านย่อย',
    hint: (stage: number) => (stage === 6 ? 'ยืนบนโคมไฟแล้วกดจุดโคม' : stage === 12 ? 'เลือกจุดโคมที่ถูกเพื่อต่อสะพาน' : 'เดินไปให้ถึงธงสีม่วงนะ'),
    say: {
      start: `ถึงตาเราแล้ว! กดลูกศร ${kitTh}จะเดินหนึ่งช่อง`,
      edge: 'สุดขอบแคมป์แล้ว ลองไปทางอื่นนะ',
      rock: 'โป๊ก! มีหินขวางอยู่ เดินอ้อมไปนะ',
      gap: `ตรงนั้นไม่มีพื้น ${kitTh}เดินได้แค่บนช่องเท่านั้น`,
      noLantern: 'ตรงนี้ไม่มีตะเกียง ไปยืนบนตะเกียงก่อน แล้วกดปุ่มสายฟ้า',
      already: 'ตะเกียงดวงนี้ติดไฟแล้ว',
      lit: (shown) => `ไฟติดแล้ว! ทางที่ซ่อนอยู่ปรากฏ ${shown} ช่อง`,
      won: (stars, taps, fewest) => `ถึงธงแล้ว! ${'★'.repeat(stars)} กดไป ${taps} ครั้ง (น้อยที่สุดคือ ${fewest})`,
      allDone: 'จบบทที่ 1 แล้ว! ทั้งแคมป์สว่างไสวเลย',
      saving: 'กำลังบันทึก…',
      saveFailed: 'ยังบันทึกไม่ได้ ดาวยังอยู่บนหน้านี้ ลองกดจบด่านอีกครั้งนะ',
    },
  },
};
