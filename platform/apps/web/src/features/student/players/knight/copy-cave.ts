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
    trail: 'Level 3 stages',
    taskOf: (n, total) => `Stage ${n} of ${total}`,
    stopState: (state, stars) => (state === 'done' ? `done, ${stars ?? 0} of 3 stars` : state === 'now' ? 'playing now' : state === 'open' ? 'ready to play' : 'locked: finish the stage before it'),
    keys: { left: 'Move left', right: 'Move right', up: 'Move up', down: 'Move down', light: 'Light', torch: 'Torch' },
    board: 'The crab cave',
    reading: (row, col, scared, total) => `Kit is on row ${row}, column ${col}. ${scared} of ${total} crabs scared away.`,
    taps: (n) => `${n} ${n === 1 ? 'tap' : 'taps'}`,
    fewest: (n) => `Fewest: ${n}`,
    crabs: (scared, total) => `Crabs ${scared}/${total}`,
    lanterns: (lit, total) => `Lanterns ${lit}/${total}`,
    reset: 'Start this stage again',
    nextTask: 'Next stage',
    finish: 'Finish Level 3',
    replay: 'Play again for more stars',
    keysHint: 'Keyboard: arrow keys move, Space uses the torch.',
    keysMoveOnly: 'Keyboard: arrow keys move.',
    pongName: 'Pong the sand seal',
    kitName: 'Kit the Knight',
    pongTicks: 'Stages so far',
    hint: (stage) => (stage >= 8 ? 'Light the lanterns to see the path, and use the torch on crabs.' : stage >= 4 ? 'Walk around the dark pits.' : 'Stand next to the crab, then press Torch.'),
    say: {
      start: 'The cave is dark. Tap an arrow and Kit takes one step.',
      edge: "That's the cave wall. Try another way.",
      rock: 'Bonk! A rock is in the way. Go around it.',
      gap: 'No floor there! Kit only walks on the cave path.',
      crab: 'A crab is in the way! Stand next to it and press Torch.',
      pit: 'Oops, a dark pit! Kit climbs out and goes back to the start.',
      noCrab: 'No crab next to Kit. Walk right up to a crab first.',
      noLantern: 'No lantern here. Stand on a lantern to light it.',
      already: 'That lantern is already lit.',
      lit: (shown) => (shown > 0 ? `The lantern lights up ${shown} more path ${shown === 1 ? 'tile' : 'tiles'}!` : 'The lantern is lit!'),
      scared: (left) => (left === 0 ? 'The crab scuttles away! The path is clear.' : `The crab scuttles away! ${left} more ${left === 1 ? 'crab' : 'crabs'} to go.`),
      won: (stars, taps, fewest) => `Out of the cave! ${'★'.repeat(stars)} in ${taps} taps (fewest is ${fewest}).`,
      allDone: 'Level 3 complete! Kit made it through the crab cave to the mountains!',
      saving: 'Saving…',
      saveFailed: 'Not saved yet. Your stars stay on this screen; try Finish again.',
    },
  },
  th: {
    title: 'อัศวินนักโค้ด · ด่านที่ 3',
    level: 'บทที่ 3 · ถ้ำปู',
    trail: 'ด่านย่อยในด่านที่ 3',
    taskOf: (n, total) => `ด่านย่อยที่ ${n} จาก ${total}`,
    stopState: (state, stars) => (state === 'done' ? `ผ่านแล้ว ได้ ${stars ?? 0} จาก 3 ดาว` : state === 'now' ? 'กำลังเล่น' : state === 'open' ? 'พร้อมเล่น' : 'ยังล็อกอยู่ ผ่านด่านย่อยก่อนหน้าก่อนนะ'),
    keys: { left: 'เดินซ้าย', right: 'เดินขวา', up: 'เดินขึ้น', down: 'เดินลง', light: 'จุดไฟ', torch: 'คบเพลิง' },
    board: 'ถ้ำปู',
    reading: (row, col, scared, total) => `${kitTh}อยู่แถวที่ ${row} ช่องที่ ${col} ไล่ปูไปแล้ว ${scared} จาก ${total} ตัว`,
    taps: (n) => `กดไป ${n} ครั้ง`,
    fewest: (n) => `น้อยที่สุด ${n}`,
    crabs: (scared, total) => `ปู ${scared}/${total}`,
    lanterns: (lit, total) => `ตะเกียง ${lit}/${total}`,
    reset: 'เริ่มด่านย่อยนี้ใหม่',
    nextTask: 'ด่านย่อยถัดไป',
    finish: 'จบด่านที่ 3',
    replay: 'เล่นอีกครั้งเพื่อเก็บดาว',
    keysHint: 'คีย์บอร์ด: ปุ่มลูกศรเดิน ปุ่ม Space ใช้คบเพลิง',
    keysMoveOnly: 'คีย์บอร์ด: ปุ่มลูกศรเดิน',
    pongName: 'ป๋อง แมวน้ำทราย',
    kitName: kitTh,
    pongTicks: 'ความคืบหน้าแต่ละด่านย่อย',
    hint: (stage) => (stage >= 8 ? 'จุดตะเกียงให้เห็นทาง แล้วใช้คบเพลิงไล่ปู' : stage >= 4 ? 'เดินอ้อมหลุมมืดนะ' : 'ยืนข้างปู แล้วกดปุ่มคบ\u2060เพลิง'),
    say: {
      start: `ในถ้ำมืดมาก กดลูกศร แล้ว${kitTh}จะเดินหนึ่งช่อง`,
      edge: 'ตรงนั้นเป็นผนังถ้ำ ลองไปทางอื่นนะ',
      rock: 'โป๊ก! มีหินขวางอยู่ เดินอ้อมไปนะ',
      gap: `ตรงนั้นไม่มีพื้น ${kitTh}เดินได้แค่บนทางในถ้ำ`,
      crab: 'มีปูขวางทาง! ยืนข้างมันแล้วกดปุ่มคบ\u2060เพลิง',
      pit: `อุ๊ย หลุมมืด! ${kitTh}ปีนขึ้นมาแล้วกลับไปที่จุดเริ่มต้น`,
      noCrab: `ข้าง${kitTh}ไม่มีปู เดินไปยืนข้างปูก่อนนะ`,
      noLantern: 'ตรงนี้ไม่มีตะเกียง ยืนบนตะเกียงก่อนแล้วค่อยจุด',
      already: 'ตะเกียงดวงนี้สว่างอยู่แล้ว',
      lit: (shown) => (shown > 0 ? `ตะเกียงส่องให้เห็นทางเพิ่มอีก ${shown} ช่อง!` : 'ตะเกียงสว่างแล้ว!'),
      scared: (left) => (left === 0 ? 'ปูวิ่งหนีไปแล้ว! ทางโล่งแล้ว' : `ปูวิ่งหนีไปแล้ว! เหลืออีก ${left} ตัว`),
      won: (stars, taps, fewest) => `ออกจากถ้ำได้แล้ว! ${'★'.repeat(stars)} กดไป ${taps} ครั้ง (น้อยที่สุดคือ ${fewest})`,
      allDone: `ผ่านด่านที่ 3 แล้ว! ${kitTh}ผ่านถ้ำปูไปถึงภูเขาแล้ว ${pongTh}ภูมิใจมาก!`,
      saving: 'กำลังบันทึก…',
      saveFailed: 'ยังบันทึกไม่ได้ ดาวยังอยู่บนหน้านี้ ลองกดจบด่านอีกครั้งนะ',
    },
  },
};
