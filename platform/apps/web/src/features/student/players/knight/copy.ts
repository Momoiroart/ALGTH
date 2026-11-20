// Coding Knight Level 1 words, TH + EN. Plain, warm, child-level; the Thai reads like a Thai teacher. Pong is written
// ป๋⁠อ⁠ง (word joiners) so the Thai line breaker never splits the name.
type Locale = 'en' | 'th';
const pongTh = 'ป๋⁠อ⁠ง';

export interface KnightCopy {
  title: string;
  level: string;
  trail: string;
  taskOf: (n: number, total: number) => string;
  stopState: (state: 'done' | 'now' | 'open' | 'ahead', stars?: number) => string;
  parts: { do: string; have: string; done: string; check: string; learn: string };
  partText: { have: string; done: string; check: string; learn: string };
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
  say: {
    edge: string; rock: string; gap: string; noLantern: string; already: string;
    lit: (lit: number, total: number) => string;
    early: (left: number) => string;
    won: (stars: number, taps: number, fewest: number) => string;
    allDone: string;
    saving: string;
    saveFailed: string;
  };
}

export const knightCopy: Record<Locale, KnightCopy> = {
  en: {
    title: 'Coding Knight · Level 1',
    level: 'Level 1 · Light the camp',
    trail: 'Level 1 tasks',
    taskOf: (n, total) => `Task ${n} of ${total}`,
    stopState: (state, stars) => (state === 'done' ? `done, ${stars ?? 0} of 3 stars` : state === 'now' ? 'playing now' : state === 'open' ? 'ready to play' : 'locked: finish the task before it'),
    parts: { do: 'Do', have: 'You have', done: 'Done when', check: 'Check', learn: "You'll learn" },
    partText: {
      have: 'Four arrow buttons (one tile per tap) and the lightning button, which lights the lantern Pong is standing on.',
      done: 'Pong is on the flag and every lantern is lit.',
      check: 'Pong tells you after every tap. The flag waits until all the lanterns are lit.',
      learn: 'To plan a program one step at a time: each tap is one command.',
    },
    keys: { left: 'Move left', right: 'Move right', up: 'Move up', down: 'Move down', light: 'Light the lantern' },
    board: 'The camp board',
    reading: (row, col, lit, total) => `Pong is on row ${row}, column ${col}. ${lit} of ${total} lanterns lit.`,
    taps: (n) => `${n} ${n === 1 ? 'tap' : 'taps'}`,
    fewest: (n) => `Fewest: ${n}`,
    lanterns: (lit, total) => `Lanterns ${lit}/${total}`,
    reset: 'Start this task again',
    nextTask: 'Next task',
    finish: 'Finish Level 1',
    replay: 'Play again for more stars',
    keysHint: 'Keyboard: arrow keys move, Space lights.',
    say: {
      edge: "That's the edge of the camp. Try another way.",
      rock: 'Bonk! A rock is in the way. Go around it.',
      gap: 'No floor there! Pong only walks on tiles.',
      noLantern: 'No lantern here. Stand on a lantern, then press the lightning button.',
      already: 'This lantern is already lit.',
      lit: (lit, total) => `It's lit! ${lit} of ${total} lanterns.`,
      early: (left) => `The flag can wait: ${left} ${left === 1 ? 'lantern is' : 'lanterns are'} still dark.`,
      won: (stars, taps, fewest) => `Home, and every lantern is lit! ${'★'.repeat(stars)} in ${taps} taps (fewest is ${fewest}).`,
      allDone: 'Level 1 done! The whole camp is glowing.',
      saving: 'Saving…',
      saveFailed: 'Not saved yet. Your stars stay on this screen; try Finish again.',
    },
  },
  th: {
    title: 'อัศวินนักโค้ด · ด่านที่ 1',
    level: 'ด่านที่ 1 · จุดไฟให้แคมป์',
    trail: 'ภารกิจในด่านที่ 1',
    taskOf: (n, total) => `ภารกิจที่ ${n} จาก ${total}`,
    stopState: (state, stars) => (state === 'done' ? `ผ่านแล้ว ได้ ${stars ?? 0} จาก 3 ดาว` : state === 'now' ? 'กำลังเล่น' : state === 'open' ? 'พร้อมเล่น' : 'ยังล็อกอยู่ ทำภารกิจก่อนหน้าให้ผ่านก่อน'),
    parts: { do: 'สิ่งที่ต้องทำ', have: 'สิ่งที่มีให้', done: 'เสร็จเมื่อ', check: 'ตรวจ', learn: 'สิ่งที่จะได้เรียนรู้' },
    partText: {
      have: 'ปุ่มลูกศร 4 ปุ่ม (กดหนึ่งครั้งเดินหนึ่งช่อง) และปุ่มสายฟ้าสำหรับจุดตะเกียงที่ป๋⁠อ⁠งยืนอยู่',
      done: `${pongTh}ยืนอยู่บนธง และตะเกียงทุกดวงติดไฟแล้ว`,
      check: `${pongTh}จะบอกทุกครั้งที่กด ธงจะรอจนกว่าตะเกียงจะติดครบทุกดวง`,
      learn: 'การวางแผนโปรแกรมทีละขั้น กดหนึ่งครั้งคือคำสั่งหนึ่งคำสั่ง',
    },
    keys: { left: 'เดินไปทางซ้าย', right: 'เดินไปทางขวา', up: 'เดินขึ้น', down: 'เดินลง', light: 'จุดตะเกียง' },
    board: 'กระดานแคมป์',
    reading: (row, col, lit, total) => `${pongTh}อยู่แถวที่ ${row} ช่องที่ ${col} ตะเกียงติดแล้ว ${lit} จาก ${total} ดวง`,
    taps: (n) => `กดไป ${n} ครั้ง`,
    fewest: (n) => `น้อยที่สุด ${n}`,
    lanterns: (lit, total) => `ตะเกียง ${lit}/${total}`,
    reset: 'เริ่มภารกิจนี้ใหม่',
    nextTask: 'ภารกิจถัดไป',
    finish: 'จบด่านที่ 1',
    replay: 'เล่นอีกครั้งเพื่อเก็บดาว',
    keysHint: 'คีย์บอร์ด: ปุ่มลูกศรเดิน ปุ่ม Space จุดไฟ',
    say: {
      edge: 'สุดขอบแคมป์แล้ว ลองไปทางอื่นนะ',
      rock: 'โป๊ก! มีหินขวางอยู่ เดินอ้อมไปนะ',
      gap: `ตรงนั้นไม่มีพื้น ${pongTh}เดินได้แค่บนช่องเท่านั้น`,
      noLantern: 'ตรงนี้ไม่มีตะเกียง ไปยืนบนตะเกียงก่อน แล้วกดปุ่มสายฟ้า',
      already: 'ตะเกียงดวงนี้ติดไฟแล้ว',
      lit: (lit, total) => `ไฟติดแล้ว! ${lit} จาก ${total} ดวง`,
      early: (left) => `ธงยังรอได้ ตะเกียงยังมืดอยู่อีก ${left} ดวง`,
      won: (stars, taps, fewest) => `ถึงธงแล้ว ตะเกียงติดครบทุกดวง! ${'★'.repeat(stars)} กดไป ${taps} ครั้ง (น้อยที่สุดคือ ${fewest})`,
      allDone: 'ผ่านด่านที่ 1 แล้ว! ทั้งแคมป์สว่างไสวเลย',
      saving: 'กำลังบันทึก…',
      saveFailed: 'ยังบันทึกไม่ได้ ดาวยังอยู่บนหน้านี้ ลองกดจบด่านอีกครั้งนะ',
    },
  },
};
