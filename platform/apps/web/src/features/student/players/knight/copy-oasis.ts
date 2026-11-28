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
    trail: 'Level 2 stages',
    taskOf: (n, total) => `Stage ${n} of ${total}`,
    stopState: (state, stars) => (state === 'done' ? `done, ${stars ?? 0} of 3 stars` : state === 'now' ? 'playing now' : state === 'open' ? 'ready to play' : 'locked: finish the stage before it'),
    parts: { do: 'Do', have: 'You have', done: 'Done when', check: 'Check', learn: "You'll learn" },
    partText: {
      done: 'Kit is on the flag with every seed bed planted.',
      check: 'Pong guides each step. Planting turns dry sand into green palms and water.',
      learn: 'To visit every goal on the way to the flag: order and path planning.',
    },
    have: (keys, plant) => `${keys.join(', ')}. Each tap is one step${plant ? '; the sprout button plants seeds and fills the well' : ''}.`,
    taskComplete: 'All gardens are planted. Walk to the purple flag!',
    taskNext: (left) => `Keep planting: ${left} ${left === 1 ? 'garden' : 'gardens'} left.`,
    keys: { left: 'Move left', right: 'Move right', up: 'Move up', down: 'Move down', plant: 'Plant' },
    board: 'The oasis board',
    reading: (row, col, planted, total) => `Kit is on row ${row}, column ${col}. ${planted} of ${total} seed beds planted.`,
    taps: (n) => `${n} ${n === 1 ? 'tap' : 'taps'}`,
    fewest: (n) => `Fewest: ${n}`,
    beds: (planted, total) => `Gardens ${planted}/${total}`,
    reset: 'Start this stage again',
    nextTask: 'Next stage',
    finish: 'Finish Level 2',
    replay: 'Play again for more stars',
    keysHint: 'Keyboard: arrow keys move, Space plants.',
    keysMoveOnly: 'Keyboard: arrow keys move.',
    pongName: 'Pong the sand seal',
    kitName: 'Kit the Knight',
    pongTicks: 'Stages so far',
    hint: (stage: number) => (stage >= 10 ? 'Plant all palms and flowers first, then fill the well!' : stage >= 4 ? 'Plant every seed bed before walking to the flag.' : 'Stand on the seed bed and press Plant.'),
    say: {
      start: 'Bring life to the oasis! Stand on each seed bed and plant it.',
      edge: "That's the edge of the oasis. Try another way.",
      rock: 'Bonk! Sandstone rocks in the way. Go around them.',
      gap: 'No path there! Kit only walks on oasis tiles.',
      noBed: 'No seed bed here. Stand on a bed to plant.',
      alreadyPlanted: 'This bed is already blooming with life!',
      wellEarly: (left) => `The well needs water from the palms first! Plant ${left} more ${left === 1 ? 'bed' : 'beds'} first.`,
      planted: (grew, left) => (
        grew === 'well' ? 'The oasis well is full and sparkling!'
          : grew === 'flower' ? (left === 0 ? 'Desert flowers bloom! All beds are planted!' : 'Beautiful flowers bloom!')
            : (left === 0 ? 'A tall palm sprouted! All beds are planted!' : 'A green palm sprouted!')
      ),
      needBeds: (left) => `Almost there! Plant ${left} more ${left === 1 ? 'garden' : 'gardens'} before the flag.`,
      won: (stars, taps, fewest) => `The oasis is blooming! ${'★'.repeat(stars)} in ${taps} taps (fewest is ${fewest}).`,
      allDone: 'Level 2 complete! The whole oasis is full of water and green palms!',
      saving: 'Saving…',
      saveFailed: 'Not saved yet. Your stars stay on this screen; try Finish again.',
    },
  },
  th: {
    title: 'อัศวินนักโค้ด · ด่านที่ 2',
    level: 'บทที่ 2 · ชุบชีวิตโอเอซิส',
    trail: 'ด่านย่อยในด่านที่ 2',
    taskOf: (n, total) => `ด่านย่อยที่ ${n} จาก ${total}`,
    stopState: (state, stars) => (state === 'done' ? `ผ่านแล้ว ได้ ${stars ?? 0} จาก 3 ดาว` : state === 'now' ? 'กำลังเล่น' : state === 'open' ? 'พร้อมเล่น' : 'ยังล็อกอยู่ ผ่านด่านย่อยก่อนหน้าก่อนนะ'),
    parts: { do: 'สิ่งที่ต้องทำ', have: 'สิ่งที่มีให้', done: 'เสร็จเมื่อ', check: 'ตรวจ', learn: 'สิ่งที่จะได้เรียนรู้' },
    partText: {
      done: `${kitTh}ยืนอยู่บนธง และปลูกแปลงพืชครบทุกแปลงแล้ว`,
      check: `${pongTh}คอยบอกทุกก้าว การปลูกจะเปลี่ยนผืนทรายแห้งให้เป็นต้นตาลและบ่อน้ำ`,
      learn: 'การวางแผนเส้นทางเพื่อแวะจุดสำคัญทุกจุดก่อนไปถึงเป้าหมาย',
    },
    have: (keys, plant) => `${keys.join(', ')} กดหนึ่งครั้งคือเดินหนึ่งช่อง${plant ? ' ปุ่มต้นกล้าใช้ปลูกพืชและเติมน้ำในบ่อ' : ''}`,
    taskComplete: 'ปลูกครบทุกแปลงแล้ว เดินไปที่ธงสีม่วงได้เลยนะ',
    taskNext: (left) => `ปลูกต่ออีก ${left} แปลงนะ`,
    keys: { left: 'เดินซ้าย', right: 'เดินขวา', up: 'เดินขึ้น', down: 'เดินลง', plant: 'ปลูก' },
    board: 'กระดานโอเอซิส',
    reading: (row, col, planted, total) => `${kitTh}อยู่แถวที่ ${row} ช่องที่ ${col} ปลูกแล้ว ${planted} จาก ${total} แปลง`,
    taps: (n) => `กดไป ${n} ครั้ง`,
    fewest: (n) => `น้อยที่สุด ${n}`,
    beds: (planted, total) => `แปลงพืช ${planted}/${total}`,
    reset: 'เริ่มด่านย่อยนี้ใหม่',
    nextTask: 'ด่านย่อยถัดไป',
    finish: 'จบด่านที่ 2',
    replay: 'เล่นอีกครั้งเพื่อเก็บดาว',
    keysHint: 'คีย์บอร์ด: ปุ่มลูกศรเดิน ปุ่ม Space ปลูก',
    keysMoveOnly: 'คีย์บอร์ด: ปุ่มลูกศรเดิน',
    pongName: 'ป๋อง แมวน้ำทราย',
    kitName: kitTh,
    pongTicks: 'ความคืบหน้าแต่ละด่านย่อย',
    hint: (stage: number) => (stage >= 10 ? 'ปลูกต้นตาลและดอกไม้ให้ครบก่อน แล้วค่อยเติมน้ำที่บ่อนะ' : stage >= 4 ? 'ปลูกแปลงพืชให้ครบทุกแปลงก่อนเดินไปที่ธงนะ' : 'ยืนบนแปลงดินแล้วกดปุ่มปลูกเลย'),
    say: {
      start: 'มาชุบชีวิตโอเอซิสกัน! เดินไปที่แปลงดินแล้วกดปลูกนะ',
      edge: 'สุดขอบโอเอซิสแล้ว ลองไปทางอื่นนะ',
      rock: 'โป๊ก! กองหินทรายขวางอยู่ เดินอ้อมไปนะ',
      gap: `ตรงนั้นไม่มีพื้น ${kitTh}เดินได้แค่บนช่องโอเอซิสเท่านั้น`,
      noBed: 'ตรงนี้ไม่มีแปลงปลูก ต้องยืนบนแปลงก่อนแล้วกดปลูกนะ',
      alreadyPlanted: 'แปลงนี้ปลูกต้นไม้เจริญเติบโตแล้ว!',
      wellEarly: (left) => `บ่อน้ำต้องการน้ำจากต้นตาลก่อน ต้องปลูกแปลงอื่นให้ครบก่อนนะ (เหลืออีก ${left} แปลง)`,
      planted: (grew, left) => (
        grew === 'well' ? 'บ่อน้ำโอเอซิสเต็มเปี่ยมและใสแจ๋วเลย!'
          : grew === 'flower' ? (left === 0 ? 'ดอกไม้ทะเลทรายบานสะพรั่ง! ปลูกครบทุกแปลงแล้ว' : 'ดอกไม้สวยงามบานแล้ว!')
            : (left === 0 ? 'ต้นตาลสูงใหญ่โตแล้ว! ปลูกครบทุกแปลงแล้ว' : 'ต้นตาลสีเขียวงอกขึ้นมาแล้ว!')
      ),
      needBeds: (left) => `เกือบแล้ว! แต่ต้องปลูกแปลงพืชให้ครบอีก ${left} แปลงก่อนไปถึงธงนะ`,
      won: (stars, taps, fewest) => `โอเอซิสกลับมามีชีวิตชีวาแล้ว! ${'★'.repeat(stars)} กดไป ${taps} ครั้ง (น้อยที่สุดคือ ${fewest})`,
      allDone: 'ผ่านด่านที่ 2 แล้ว! โอเอซิสเขียวชอุ่มและบ่อน้ำใสสะอาดกลับคืนมาแล้ว!',
      saving: 'กำลังบันทึก…',
      saveFailed: 'ยังบันทึกไม่ได้ ดาวยังอยู่บนหน้านี้ ลองกดจบด่านอีกครั้งนะ',
    },
  },
};
