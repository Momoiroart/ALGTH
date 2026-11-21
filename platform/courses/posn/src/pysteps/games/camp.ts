// The camp games: one small game per lesson of HKICO Python module 1 (P2, Owner 19 Nov 21:12 "All 30, in batches of 5":
// each lesson its own game, real play, Pong reacts to right and wrong, rounds). They play in the kit's PlayGame frame.
//   py1-l1 Crate or jug   sort each value: a whole number in a crate, a decimal in a jug (/ // % ** and floats)
//   py1-l2 Lantern checks put every check that is True in the lantern, then light it (comparisons, bool())
//   py1-l3 Signal lamps   flip the lamps a ^ b turns over, then send (bits); round 3 the ~ lever
//   py1-l4 Sign painter   build the painted text from word stamps, in order (string + and *)
//   py1-l5 Flag picker    tap the flags a slice reads, in order (indexing and slicing)
// Rounds 1-2 use the game's own values: none of them is a value, an expression or an answer of a lesson step (games.test.ts
// checks this against each lesson's programs). Round 3 is the lesson's own HKICO challenge, so it stays locked until the
// Challenge is answered right or its answer shown: the game never gives the exam answer away. Every value was run in
// CPython 3. Coins are the game's own; XP is written only by complete_lesson.
import type { PlayCopy, PlayRound } from '@algorithmics/ui';

type Locale = 'en' | 'th';
export type CampGame = 'jugs' | 'lantern' | 'lamps' | 'sign' | 'flags';

const art = {
  crate: new URL('./camp-crate.webp', import.meta.url).href,
  jug: new URL('./camp-jug.webp', import.meta.url).href,
  lantern: new URL('./camp-lantern.webp', import.meta.url).href,
  lamp: new URL('./camp-lamp.webp', import.meta.url).href,
  paint: new URL('./camp-paint.webp', import.meta.url).href,
  flag: new URL('./camp-flag.webp', import.meta.url).href,
};

const lock = (th: boolean) => (th
  ? 'รอบที่ 3 คือข้อสอบจริง จะเปิดเมื่อตอบข้อท้าทายถูก หรือดูเฉลยแล้ว'
  : 'Round 3 is the real exam. It opens when the Challenge is right or shown.');

function base(th: boolean, own: Pick<PlayCopy, 'title' | 'go' | 'looking'> & Partial<PlayCopy>): PlayCopy {
  return th
    ? {
      roundOf: (n, total) => `รอบที่ ${n} จาก ${total}`,
      next: 'รอบต่อไป', again: 'เล่นอีกรอบ', nextShort: 'ต่อไป', againShort: 'อีกรอบ',
      coin: '+5', coinName: 'ได้ 5 เหรียญในเกม', coins: (n) => `${n} เหรียญ`,
      ...own,
    }
    : {
      roundOf: (n, total) => `Round ${n} of ${total}`,
      next: 'Next round', again: 'Play again', nextShort: 'Next', againShort: 'Again',
      coin: '+5', coinName: '5 game coins', coins: (n) => `${n} coins`,
      ...own,
    };
}

// py1-l1 · Crate or jug ------------------------------------------------------------------------------------------------
function jugs(th: boolean, examOpen: boolean): PlayRound[] {
  const bins = [
    { id: 'crate', label: th ? 'ลัง = จำนวนเต็ม' : 'crate = whole number', art: art.crate },
    { id: 'jug', label: th ? 'เหยือก = ทศนิยม' : 'jug = decimal', art: art.jug },
  ];
  const tile = (id: string, label: string, after: string) => ({ id, label, after, name: label });
  return [
    {
      id: 'mixed', mode: 'sort', bins,
      scene: 'print(9 / 3, 9 // 2, 9 % 4)', result: '3.0 4 1',
      tiles: [tile('a', '9 / 3', '3.0'), tile('b', '9 // 2', '4'), tile('c', '9 % 4', '1')],
      answer: ['jug', 'crate', 'crate'],
      ask: th ? 'เก็บค่าแต่ละค่า: จำนวนเต็มใส่ลัง ทศนิยมใส่เหยือก แล้วกดเก็บ' : 'Pack each value: a whole number in a crate, a decimal in a jug. Then Pack.',
      right: th ? 'เก็บถูกหมด! / ให้ทศนิยมเสมอ แม้ 9 / 3 ก็ได้ 3.0' : 'All packed right! / always makes a decimal, even 9 / 3 gives 3.0.',
      wrong: th ? 'ดูอีกที / ให้ทศนิยมเสมอ 9 / 3 จึงได้ 3.0 (เหยือก) ส่วน // กับ % ได้ 4 กับ 1' : 'Look again: / always makes a decimal, so 9 / 3 is 3.0 (a jug). // and % give 4 and 1.',
    },
    {
      id: 'hidden', mode: 'sort', bins,
      scene: 'print(2 ** 3, 6 * 0.5, 10 // 4.0)', result: '8 3.0 2.0',
      tiles: [tile('a', '2 ** 3', '8'), tile('b', '6 * 0.5', '3.0'), tile('c', '10 // 4.0', '2.0')],
      answer: ['crate', 'jug', 'jug'],
      ask: th ? 'ต่อไปสามค่านี้ ระวังทศนิยมที่ซ่อนอยู่ข้างใน' : 'Now these three. Watch for a decimal hiding inside.',
      right: th ? 'ใช่เลย! มีทศนิยมอยู่ข้างใน คำตอบก็เป็นทศนิยม 10 // 4.0 ได้ 2.0' : 'Yes! A decimal inside makes a decimal answer: 10 // 4.0 is 2.0.',
      wrong: th ? 'ดูอีกที 2 ** 3 ได้ 8 (ลัง) แต่ 0.5 กับ 4.0 เป็นทศนิยม 3.0 กับ 2.0 จึงใส่เหยือก' : 'Look again: 2 ** 3 is 8 (a crate). 0.5 and 4.0 are decimals, so 3.0 and 2.0 go in jugs.',
    },
    {
      id: 'exam', mode: 'sort', bins,
      scene: 'print((2+4.00, 2**4.0))', result: '(6.0, 16.0)',
      tiles: [tile('a', '2+4.00', '6.0'), tile('b', '2**4.0', '16.0')],
      answer: ['jug', 'jug'],
      ask: th ? 'ข้อสอบจริง: เก็บทั้งสองค่าในวงเล็บ' : 'The real exam: pack both values in the pair.',
      right: th ? 'เหยือกทั้งคู่! ได้ 6.0 กับ 16.0 และ Python ตัดเลขศูนย์ที่เกินออก' : 'Two jugs! 6.0 and 16.0, and Python drops the extra zeros.',
      wrong: th ? 'ทั้งสองค่ามีทศนิยม (4.00 กับ 4.0) จึงได้ 6.0 กับ 16.0 ใส่เหยือกทั้งคู่' : 'Both have a decimal (4.00 and 4.0), so they give 6.0 and 16.0: two jugs.',
      locked: !examOpen, lockLine: lock(th),
    },
  ];
}

// py1-l2 · Lantern checks ----------------------------------------------------------------------------------------------
function lantern(th: boolean, examOpen: boolean): PlayRound[] {
  const tile = (id: string, label: string, value: boolean) => ({ id, label, name: label, after: value ? 'True' : 'False' });
  return [
    {
      id: 'compare', mode: 'set',
      scene: 'print(8 > 3, 2 == 2.0, 6 != 6, 1 > 4)', result: 'True True False False',
      tiles: [tile('a', '8 > 3', true), tile('b', '2 == 2.0', true), tile('c', '6 != 6', false), tile('d', '1 > 4', false)],
      answer: ['a', 'b'],
      ask: th ? 'แตะการตรวจที่ได้ True ใส่ตะเกียงให้ครบ แล้วกดจุดไฟ' : 'Put every check that is True in the lantern, then light it.',
      right: th ? 'ตะเกียงติดแล้ว! 8 > 3 กับ 2 == 2.0 ได้ True เพราะ 2 กับ 2.0 เท่ากัน' : 'It lights! 8 > 3 and 2 == 2.0 are True: 2 and 2.0 are equal.',
      wrong: th ? 'ยังไม่ติด มีแค่ 8 > 3 กับ 2 == 2.0 ที่ได้ True ส่วนอีกสองข้อได้ False' : 'Not lit. Only 8 > 3 and 2 == 2.0 are True; the other two are False.',
    },
    {
      id: 'truthy', mode: 'set',
      scene: "print(bool('0'), bool([]), bool(0.5), not True)", result: 'True False True False',
      tiles: [tile('a', "bool('0')", true), tile('b', 'bool([])', false), tile('c', 'bool(0.5)', true), tile('d', 'not True', false)],
      answer: ['a', 'c'],
      ask: th ? 'ต่อไปชุดนี้ ระวัง บางค่าดูเหมือนว่างแต่ไม่ว่าง' : 'Now these. Careful: some values look empty but are not.',
      right: th ? "สว่างเลย! '0' มีตัวอักษร 1 ตัว และ 0.5 ไม่ใช่ศูนย์ ทั้งคู่ได้ True" : "Bright! '0' has one letter and 0.5 is not zero: both True.",
      wrong: th ? "ดูอีกที '0' มีตัวอักษร และ 0.5 ไม่ใช่ศูนย์ จึงได้ True ส่วน [] ว่าง และ not True ได้ False" : "Look again: '0' has a letter and 0.5 is not zero, so both are True. [] is empty; not True is False.",
    },
    {
      id: 'exam', mode: 'set',
      scene: 'print(bool(0), bool(3.14159), bool(-3), bool(1.0+1j))', result: 'False True True True',
      tiles: [tile('a', 'bool(0)', false), tile('b', 'bool(3.14159)', true), tile('c', 'bool(-3)', true), tile('d', 'bool(1.0+1j)', true)],
      answer: ['b', 'c', 'd'],
      ask: th ? 'ข้อสอบจริง: สี่ค่านี้ ค่าไหนได้ True' : 'The real exam: which of these four are True?',
      right: th ? 'ติดแล้ว! มีแค่ 0 ที่ได้ False ตัวเลขอื่น แม้ -3 กับ 1.0+1j ก็ได้ True' : 'Lit! Only 0 is False; any other number, even -3 and 1.0+1j, is True.',
      wrong: th ? 'มีแค่ bool(0) ที่ได้ False ตัวเลขที่ไม่ใช่ศูนย์ แม้ -3 หรือ 1.0+1j ก็ได้ True' : 'Only bool(0) is False. A number that is not zero, even -3 or 1.0+1j, is True.',
      locked: !examOpen, lockLine: lock(th),
    },
  ];
}

// py1-l3 · Signal lamps ------------------------------------------------------------------------------------------------
function lamps(th: boolean, examOpen: boolean): PlayRound[] {
  // Four lamps, worth 8 4 2 1 from the left; a lamp starts lit where a has a 1.
  const row = (a: number) => [8, 4, 2, 1].map((worth) => ({ id: `l${worth}`, label: String(worth), name: th ? `ตะเกียงดวง ${worth}` : `lamp ${worth}`, art: art.lamp, on: (a & worth) !== 0 }));
  const lit = (n: number) => [8, 4, 2, 1].filter((worth) => n & worth).map((worth) => `l${worth}`);
  return [
    {
      id: 'flip-two', mode: 'set',
      scene: 'a = 0b0110   b = 0b0011   a ^ b', result: '0b0110 ^ 0b0011 = 0b0101 (5)',
      tiles: row(0b0110), answer: lit(0b0110 ^ 0b0011),
      ask: th ? 'ตะเกียงตอนนี้คือ a ให้สลับดวงที่ b เป็น 1 แล้วกดส่งสัญญาณ' : 'The lamps show a. Flip each lamp where b has a 1, then Send.',
      right: th ? 'ส่งสัญญาณแล้ว ได้ 0b0101 คือ 5 เพราะ ^ สลับเฉพาะดวงที่ b เป็น 1' : 'Signal sent: 0b0101, that is 5. ^ flips a lamp only where b has a 1.',
      wrong: th ? 'ดูอีกที b = 0b0011 สลับแค่ดวง 2 กับดวง 1 ได้ 0b0101 คือ 5' : 'Look again: b = 0b0011 flips only lamps 2 and 1. That gives 0b0101, which is 5.',
    },
    {
      id: 'flip-all', mode: 'set',
      scene: 'a = 0b1001   b = 0b1111   a ^ b', result: '0b1001 ^ 0b1111 = 0b0110 (6)',
      tiles: row(0b1001), answer: lit(0b1001 ^ 0b1111),
      ask: th ? 'ทีนี้ b คือ 0b1111 สลับตะเกียงแล้วกดส่งสัญญาณ' : 'Now b is 0b1111. Flip the lamps, then Send.',
      right: th ? 'สลับครบทุกดวง ได้ 0b0110 คือ 6' : 'Every lamp flipped: 0b0110, that is 6.',
      wrong: th ? 'b เป็น 1 ทุกดวง ตะเกียงจึงสลับทุกดวง ได้ 0b0110 คือ 6' : 'b has a 1 under every lamp, so every lamp flips: 0b0110, that is 6.',
    },
    {
      id: 'exam', mode: 'one',
      scene: '~~~~~~~6', result: '~~~~~~~6 → -7',
      tiles: ['6', '-7', '7', '-6'].map((n) => ({ id: n, label: n, name: n })), answer: ['-7'],
      ask: th ? 'ข้อสอบจริง: ~ แต่ละตัวเปลี่ยน n เป็น -n-1 มี 7 ตัวกับเลข 6 สุดท้ายได้เท่าไร' : 'The real exam: each ~ turns n into -n-1. Seven of them on 6: where does it end?',
      right: th ? 'ใช่! 6 → -7 → 6 → … สลับ 7 ครั้งจบที่ -7' : 'Yes! 6 → -7 → 6 → … seven flips end on -7.',
      wrong: th ? '~ สลับไปมาระหว่าง 6 กับ -7 สลับ 7 ครั้งเป็นจำนวนคี่ จึงจบที่ -7' : '~ swaps 6 and -7. Seven swaps is an odd number, so it ends on -7.',
      locked: !examOpen, lockLine: lock(th),
    },
  ];
}

// py1-l4 · Sign painter ------------------------------------------------------------------------------------------------
function sign(th: boolean, examOpen: boolean): PlayRound[] {
  const stamp = (word: string) => ({ id: word, label: word, name: th ? `ตัวปั๊ม ${word}` : `stamp ${word}` });
  return [
    {
      id: 'laugh', mode: 'order',
      scene: '"ha" * 3 + "!"', result: "'hahaha!'",
      tiles: [stamp('ha'), stamp('!'), stamp('oh')], answer: ['ha', 'ha', 'ha', '!'],
      ask: th ? 'ทาสีสิ่งที่ Python สร้าง แตะตัวปั๊มตามลำดับ แล้วกดทาสี' : 'Paint what Python makes: tap the stamps in order, then Paint.',
      right: th ? 'ทาสีแล้ว: hahaha! เพราะ * ทำซ้ำ ha สามครั้ง แล้ว + ต่อ ! ท้าย' : 'Painted: hahaha! The * repeats ha three times, then + adds the !.',
      wrong: th ? 'ดูอีกที * ทำซ้ำ ha 3 ครั้ง แล้ว + ต่อ ! ท้ายสุด ได้ hahaha!' : 'Look again: * repeats ha 3 times, then + adds ! at the end: hahaha!',
    },
    {
      id: 'first', mode: 'order',
      scene: '"go" + "on" * 2', result: "'goonon'",
      tiles: [stamp('go'), stamp('on')], answer: ['go', 'on', 'on'],
      ask: th ? 'ป้ายนี้ล่ะ เครื่องหมาย + หรือ * ทำก่อน' : 'Now this sign. Which comes first, + or *?',
      right: th ? 'ใช่ * ทำก่อน on จึงซ้ำสองครั้ง แล้วต่อ go ข้างหน้า ได้ goonon' : 'Yes: * comes first, so on is doubled, then go goes in front: goonon.',
      wrong: th ? '* ทำก่อน + : "on" * 2 ได้ onon แล้ว "go" + onon ได้ goonon' : '* comes before +: "on" * 2 is onon, then "go" + onon is goonon.',
    },
    {
      id: 'exam', mode: 'order',
      scene: 'var = "James" * 2 * 3', result: "'James' × 6",
      tiles: [stamp('James')], answer: Array(6).fill('James') as string[],
      ask: th ? 'ข้อสอบจริง: James ถูกทาสีกี่ครั้ง' : 'The real exam: how many times is James painted?',
      right: th ? 'หกครั้ง! * 2 ได้ James สองครั้ง แล้ว * 3 ทำซ้ำเป็นหกครั้ง' : 'Six! * 2 gives two James, then * 3 makes those six.',
      wrong: th ? '* 2 ได้ JamesJames แล้ว * 3 ทำซ้ำอีก 3 รอบ ได้ James หกครั้ง' : '* 2 gives JamesJames, and * 3 repeats that 3 times: James six times.',
      locked: !examOpen, lockLine: lock(th),
    },
  ];
}

// py1-l5 · Flag picker -------------------------------------------------------------------------------------------------
function flags(th: boolean, examOpen: boolean): PlayRound[] {
  const pole = (word: string) => [...word].map((letter, i) => ({
    id: `f${i}`, label: letter === ' ' ? '␣' : letter, note: String(i), art: art.flag,
    name: th ? `ธง ${i}: ${letter === ' ' ? 'ช่องว่าง' : letter}` : `flag ${i}: ${letter === ' ' ? 'space' : letter}`,
  }));
  const pick = (...at: number[]) => at.map((i) => `f${i}`);
  return [
    {
      id: 'slice', mode: 'order', numbered: true,
      scene: 's = "DESERT"   s[3:6]', result: "s[3:6] → 'ERT'",
      tiles: pole('DESERT'), answer: pick(3, 4, 5),
      ask: th ? 'แตะธงที่ s[3:6] อ่านตามลำดับ แล้วกดชักธง (แตะซ้ำเพื่อเอาออก)' : 'Tap the flags s[3:6] reads, in order, then Hoist. Tap again to take one back.',
      right: th ? 'ชักธงแล้ว: ERT เริ่มที่ธง 3 และหยุดก่อนถึงธง 6' : 'Hoisted: ERT. The slice starts at 3 and stops before 6.',
      wrong: th ? 'ดูอีกที s[3:6] อ่านธง 3, 4 และ 5 แล้วหยุดก่อนธง 6 ได้ ERT' : 'Look again: s[3:6] reads flags 3, 4 and 5 and stops before 6: ERT.',
    },
    {
      id: 'step', mode: 'order', numbered: true,
      scene: 's = "CAMELS"   s[::2]', result: "s[::2] → 'CML'",
      tiles: pole('CAMELS'), answer: pick(0, 2, 4),
      ask: th ? 'ทีนี้ s[::2] อ่านเว้นทีละผืน เริ่มจากต้นแถว' : 'Now s[::2]: every second flag, from the start.',
      right: th ? 'CML! ก้าวทีละ 2 ข้ามไปทีละผืน: ธง 0, 2, 4' : 'CML! Step 2 skips a flag each time: 0, 2, 4.',
      wrong: th ? 's[::2] เริ่มที่ธง 0 ก้าวทีละ 2: ธง 0, 2, 4 ได้ CML' : 's[::2] starts at 0 and steps 2: flags 0, 2, 4 read CML.',
    },
    {
      id: 'exam', mode: 'order', numbered: true,
      scene: 'var = "James Bond"   var[2::-1]', result: "var[2::-1] → 'maJ'",
      tiles: pole('James Bond'), answer: pick(2, 1, 0),
      ask: th ? 'ข้อสอบจริง: var[2::-1] เริ่มที่ธง 2 แล้วเดินถอยหลัง' : 'The real exam: var[2::-1] starts at flag 2 and walks backwards.',
      right: th ? 'maJ! จากธง 2 ถอยกลับไปต้นแถว: m, a, J' : 'maJ! From flag 2 back to the start: m, a, J.',
      wrong: th ? 'ก้าว -1 เดินถอยหลังจากธง 2: m, a, J จึงพิมพ์ maJ' : 'Step -1 walks backwards from flag 2: m, a, J, so it prints maJ.',
      locked: !examOpen, lockLine: lock(th),
    },
  ];
}

const games: Record<CampGame, { rounds: (th: boolean, examOpen: boolean) => PlayRound[]; copy: (th: boolean) => PlayCopy; picture?: string }> = {
  jugs: { rounds: jugs, copy: (th) => base(th, th ? { title: 'ลังหรือเหยือก', go: 'เก็บ', looking: 'กำลังเก็บ…' } : { title: 'Crate or jug', go: 'Pack', looking: 'Packing…' }) },
  lantern: {
    rounds: lantern, picture: art.lantern,
    copy: (th) => base(th, th ? { title: 'ตะเกียงตรวจค่า', go: 'จุดไฟ', looking: 'กำลังจุดไฟ…', onName: 'อยู่ในตะเกียง' } : { title: 'Lantern checks', go: 'Light it', looking: 'Lighting…', onName: 'in the lantern' }),
  },
  lamps: {
    rounds: lamps,
    copy: (th) => base(th, th ? { title: 'ตะเกียงสัญญาณ', go: 'ส่ง', looking: 'กำลังส่งสัญญาณ…', onName: 'เปิดอยู่' } : { title: 'Signal lamps', go: 'Send', looking: 'Sending…', onName: 'lit' }),
  },
  sign: {
    rounds: sign, picture: art.paint,
    copy: (th) => base(th, th ? { title: 'ช่างทาสีป้าย', go: 'ทาสี', looking: 'กำลังทาสี…', undo: 'ย้อน', built: 'ป้าย' } : { title: 'Sign painter', go: 'Paint', looking: 'Painting…', undo: 'Undo', built: 'The sign' }),
  },
  flags: {
    rounds: flags,
    copy: (th) => base(th, th ? { title: 'เลือกธง', go: 'ชักธง', looking: 'กำลังชักธง…', placeName: (n) => `เลือกเป็นผืนที่ ${n}` } : { title: 'Flag picker', go: 'Hoist', looking: 'Hoisting…', placeName: (n) => `picked ${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}` }),
  },
};

export const campGames = Object.keys(games) as CampGame[];
export function isCampGame(play: string | undefined): play is CampGame {
  return !!play && play in games;
}
export function campRounds(game: CampGame, locale: Locale, examOpen: boolean): PlayRound[] {
  return games[game].rounds(locale === 'th', examOpen);
}
export function campCopy(game: CampGame, locale: Locale): PlayCopy {
  return games[game].copy(locale === 'th');
}
export function campPicture(game: CampGame): string | undefined {
  return games[game].picture;
}
