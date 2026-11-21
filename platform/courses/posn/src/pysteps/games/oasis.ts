// The oasis night watch games: one small game per lesson of HKICO Python module 2 final and module 3 (P2 / G4, Owner 19 Nov
// 21:12 "All 30, in batches of 5": each lesson its own game, real play, Pong reacts to right and wrong, rounds).
// They play in the kit's PlayGame frame.
//   hkico-py2-final: tentExam  Supply tent exam (module 2 collections review: lists, tuples, sets, dicts)
//   hkico-py3-l1:    range     Range lanterns (for loops, range start/stop/step, integer check)
//   hkico-py3-l2:    tally     Watchkeeper's tally (while loops, running totals, enumerate index/value)
//   hkico-py3-l3:    signals   Caravan signals (break stops immediately, continue skips round)
//   hkico-py3-l4:    dawn      Dawn report (loops with else: break skips else, normal completion runs else)
// Rounds 1-2 use the game's own values: none of them is a value, an expression or an answer of a lesson step (oasis.test.ts
// checks this against each lesson's programs). Round 3 is the lesson's own HKICO challenge, so it stays locked until the
// Challenge is answered right or its answer shown: the game never gives the exam answer away. Every value was run in
// CPython 3. Coins are the game's own; XP is written only by complete_lesson.
import type { PlayCopy, PlayRound } from '@algorithmics/ui';

type Locale = 'en' | 'th';
export type OasisGame = 'tentExam' | 'range' | 'tally' | 'signals' | 'dawn';
export const oasisGames: readonly OasisGame[] = ['tentExam', 'range', 'tally', 'signals', 'dawn'];

export function isOasisGame(game: unknown): game is OasisGame {
  return typeof game === 'string' && (oasisGames as readonly string[]).includes(game);
}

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

// hkico-py2-final · Supply tent exam -----------------------------------------------------------------------------------
function tentExam(th: boolean, examOpen: boolean): PlayRound[] {
  const tile = (id: string, label: string) => ({ id, label, name: label });
  return [
    {
      id: 'collections-types', mode: 'one',
      scene: 'print(len([4, 8]), len((9,)), len({"k": 3}))', result: '2 1 1',
      tiles: [tile('a', '2 1 1'), tile('b', '2 0 1'), tile('c', '2 2 1'), tile('d', '2 1 2')],
      answer: ['a'],
      ask: th ? 'เลือกผลลัพธ์ของจำนวนสมาชิกในลิสต์ ทูเพิล และดิกชันนารี' : 'Pick the counts for the list, tuple and dictionary.',
      right: th ? 'ถูกต้อง! (9,) มี 1 ตัว และ {"k": 3} มี 1 คู่คีย์-ค่า' : 'Right! (9,) has 1 item, and {"k": 3} has 1 key-value pair.',
      wrong: th ? 'ดูอีกที: [4, 8] มี 2 ตัว, (9,) มี 1 ตัว และ {"k": 3} มี 1 คีย์' : 'Look again: [4, 8] has 2, (9,) has 1, and {"k": 3} has 1 key.',
    },
    {
      id: 'set-difference', mode: 'one',
      scene: 's1 = {10, 20, 30}\ns2 = {20, 40}\nprint(sorted(s1 - s2))', result: '[10, 30]',
      tiles: [tile('a', '[10, 30]'), tile('b', '[10, 20, 30]'), tile('c', '[20]'), tile('d', '[10, 30, 40]')],
      answer: ['a'],
      ask: th ? 's1 - s2 ตัดสมาชิกที่ซ้ำใน s2 ออก จะเหลือค่าอะไร' : 's1 - s2 removes items in s2. What remains in sorted order?',
      right: th ? '[10, 30]! 20 ถูกตัดออกเพราะอยู่ใน s2' : '[10, 30]! 20 is removed because it is in s2.',
      wrong: th ? 'การลบเซตจะเอาสมาชิกใน s1 ที่ไม่อยู่ใน s2 คือ 10 และ 30' : 'Set difference keeps items in s1 that are not in s2: 10 and 30.',
    },
    {
      id: 'exam', mode: 'one',
      scene: 'list1=[1,2,3,4]; list2=[2,4,5,6]; list3=[2,6,7,8]\nresult=list()\nresult.extend(i for i in list1 if i not in (list2+list3) and i not in result)\nresult.extend(i for i in list2 if i not in (list1+list3) and i not in result)\nresult.extend(i for i in list3 if i not in (list1+list2) and i not in result)\nprint(result)', result: '[1, 3, 5, 7, 8]',
      tiles: [tile('a', '[1, 3, 5, 7, 8]'), tile('b', '[1, 2, 3, 5, 7, 8]'), tile('c', '[1, 3, 5, 6, 7, 8]'), tile('d', '[1, 2, 4, 6]')],
      answer: ['a'],
      ask: th ? 'ข้อสอบจริง: result รวมสมาชิกที่มีเฉพาะในลิสต์เดียว ได้อะไร' : 'Real exam: result collects items unique to a single list. What is it?',
      right: th ? '[1, 3, 5, 7, 8]! 1, 3 จาก list1, 5 จาก list2 และ 7, 8 จาก list3' : '[1, 3, 5, 7, 8]! 1, 3 from list1, 5 from list2, and 7, 8 from list3.',
      wrong: th ? '2, 4, 6 ปรากฏในหลายลิสต์ จึงเหลือเฉพาะ [1, 3, 5, 7, 8]' : '2, 4 and 6 appear in multiple lists, leaving only [1, 3, 5, 7, 8].',
      locked: !examOpen, lockLine: lock(th),
    },
  ];
}

// hkico-py3-l1 · Range lanterns ----------------------------------------------------------------------------------------
function range(th: boolean, examOpen: boolean): PlayRound[] {
  const tile = (id: string, label: string) => ({ id, label, name: label });
  return [
    {
      id: 'step-size', mode: 'order',
      scene: 'for step in range(1, 8, 2):\n    print(step)', result: '1 3 5 7',
      tiles: [tile('1', '1'), tile('3', '3'), tile('5', '5'), tile('7', '7')],
      answer: ['1', '3', '5', '7'],
      ask: th ? 'range(1, 8, 2) เริ่มที่ 1 ก้าวทีละ 2 แตะเลขตามลำดับ' : 'range(1, 8, 2) starts at 1 with step 2. Tap numbers in order.',
      right: th ? '1, 3, 5, 7! หยุดก่อนถึง 8' : '1, 3, 5, 7! Stops before 8.',
      wrong: th ? 'เริ่ม 1, ก้าวทีละ 2 ได้ 1, 3, 5, 7 และไม่รวม 8' : 'Starts at 1, steps by 2: 1, 3, 5, 7 and stops before 8.',
    },
    {
      id: 'countdown', mode: 'order',
      scene: 'for step in range(7, 1, -2):\n    print(step)', result: '7 5 3',
      tiles: [tile('7', '7'), tile('5', '5'), tile('3', '3')],
      answer: ['7', '5', '3'],
      ask: th ? 'range(7, 1, -2) นับถอยหลังก้าวละ 2 แตะเลขตามลำดับ' : 'range(7, 1, -2) counts down by 2. Tap numbers in order.',
      right: th ? '7, 5, 3! นับถอยหลังและหยุดก่อนถึง 1' : '7, 5, 3! Counts down and stops before 1.',
      wrong: th ? 'เริ่ม 7 ก้าวถอยหลังทีละ 2 ได้ 7, 5, 3' : 'Starts at 7, steps by -2: 7, 5, 3.',
    },
    {
      id: 'exam', mode: 'one',
      scene: 'for x in range(0.5, 5.5, 0.5):\n    print(x)', result: 'TypeError',
      tiles: [tile('a', 'TypeError'), tile('b', '0.5 1.0 1.5 2.0'), tile('c', '0.5 5.0'), tile('d', '5.5')],
      answer: ['a'],
      ask: th ? 'ข้อสอบจริง: range() รับทศนิยม 0.5 ได้หรือไม่' : 'Real exam: can range() accept float 0.5 as an argument?',
      right: th ? 'TypeError! range() รับได้เฉพาะจำนวนเต็ม (int) ห้ามใส่ทศนิยม' : 'TypeError! range() only accepts integers, never floats.',
      wrong: th ? 'ระวัง! ใน Python ฟังก์ชัน range() ห้ามใช้ทศนิยม จะเกิด TypeError' : 'Watch out! In Python, range() cannot take float arguments (TypeError).',
      locked: !examOpen, lockLine: lock(th),
    },
  ];
}

// hkico-py3-l2 · Watchkeeper's tally -----------------------------------------------------------------------------------
function tally(th: boolean, examOpen: boolean): PlayRound[] {
  const tile = (id: string, label: string) => ({ id, label, name: label });
  return [
    {
      id: 'while-count', mode: 'one',
      scene: 'val = 0\nwhile val < 4:\n    val += 1\nprint(val)', result: '4',
      tiles: [tile('a', '4'), tile('b', '3'), tile('c', '5'), tile('d', '0')],
      answer: ['a'],
      ask: th ? 'ลูป while วิ่งจนกว่า val จะไม่น้อยกว่า 4 จบแล้ว val มีค่าเท่าไร' : 'The while loop runs until val is not < 4. What is val at the end?',
      right: th ? '4! เมื่อ val เป็น 4 เงื่อนไข 4 < 4 เป็นเท็จ ลูปจึงหยุด' : '4! When val reaches 4, 4 < 4 is False and the loop exits.',
      wrong: th ? 'val เพิ่มทีละ 1 จาก 0 จนถึง 4 จึงหยุดลูป' : 'val increments by 1 from 0 until reaching 4, then stops.',
    },
    {
      id: 'enum-unpack', mode: 'one',
      scene: 'pets = ["cat", "dog"]\nfor idx, val in enumerate(pets):\n    pass\nprint(idx, val)', result: '1 dog',
      tiles: [tile('a', '1 dog'), tile('b', '0 cat'), tile('c', 'dog 1'), tile('d', '2 dog')],
      answer: ['a'],
      ask: th ? 'enumerate() ให้ (ดัชนี, ค่า) รอบสุดท้ายพิมพ์อะไร' : 'enumerate() yields (index, value). What does the last round print?',
      right: th ? '1 dog! ดัชนีสุดท้ายคือ 1 และค่าคือ dog' : '1 dog! Final index is 1 and value is dog.',
      wrong: th ? 'รอบแรกได้ 0 cat รอบสุดท้ายคือ 1 dog' : 'First is 0 cat; last is 1 dog.',
    },
    {
      id: 'exam', mode: 'one',
      scene: 'sum = 0\nfor a, index in enumerate([4, 3, 2, 1]):\n    sum += a\nprint(sum)', result: '6',
      tiles: [tile('a', '6'), tile('b', '10'), tile('c', '4'), tile('d', '0')],
      answer: ['a'],
      ask: th ? 'ข้อสอบจริง: กับดักตัวแปร! a คือดัชนี (0, 1, 2, 3) ผลรวม sum += a คืออะไร' : 'Real exam: variable trap! a is the index (0, 1, 2, 3). What is sum?',
      right: th ? '6! a เป็นตัวแปรตัวแรกจึงได้ดัชนี 0 + 1 + 2 + 3 = 6' : '6! a is the first loop variable so it gets indices: 0 + 1 + 2 + 3 = 6.',
      wrong: th ? 'สังเกตชื่อตัวแปร: for a, index... ตัว a รับดัชนี ไม่ใช่ค่า! 0+1+2+3 = 6' : 'Notice variable names: for a, index... a gets the index, not value! 0+1+2+3 = 6.',
      locked: !examOpen, lockLine: lock(th),
    },
  ];
}

// hkico-py3-l3 · Caravan signals ---------------------------------------------------------------------------------------
function signals(th: boolean, examOpen: boolean): PlayRound[] {
  const tile = (id: string, label: string) => ({ id, label, name: label });
  return [
    {
      id: 'break-stop', mode: 'order',
      scene: 'for x in [2, 7, 4]:\n    if x > 5:\n        break\n    print(x)', result: '2',
      tiles: [tile('2', '2'), tile('7', '7'), tile('4', '4')],
      answer: ['2'],
      ask: th ? 'เมื่อ x เป็น 7 คำสั่ง break ทำงานทันที พิมพ์ค่าอะไรบ้าง' : 'When x is 7, break triggers immediately. What gets printed?',
      right: th ? '2 ตัวเดียว! พอเจอ 7 ลูปหยุดทันที' : 'Only 2! When 7 is reached, the loop breaks instantly.',
      wrong: th ? 'break สั่งหยุดลูปทันที 7 และ 4 จึงไม่ได้พิมพ์' : 'break terminates the loop immediately; 7 and 4 are never printed.',
    },
    {
      id: 'continue-skip', mode: 'order',
      scene: 'for x in [1, 2, 3]:\n    if x == 2:\n        continue\n    print(x)', result: '1 3',
      tiles: [tile('1', '1'), tile('3', '3')],
      answer: ['1', '3'],
      ask: th ? 'คำสั่ง continue ข้ามเลข 2 ไป แตะเลขที่พิมพ์ตามลำดับ' : 'continue skips number 2. Tap the printed numbers in order.',
      right: th ? '1, 3! 2 ถูกข้ามและลูปทำงานต่อ' : '1, 3! 2 is skipped and the loop continues.',
      wrong: th ? 'continue ข้ามรอบปัจจุบัน 2 จึงไม่ถูกพิมพ์ แต่ 1 กับ 3 พิมพ์ปกติ' : 'continue skips the current iteration: 2 is skipped, 1 and 3 print.',
    },
    {
      id: 'exam', mode: 'one',
      scene: 'def short(str):\n    out = ""\n    for char in str:\n        if char == "i":\n            break\n        if char == "a":\n            continue\n        out += char\n    return out\nprint(short("talking"))', result: 'tlk',
      tiles: [tile('a', 'tlk'), tile('b', 'talk'), tile('c', 'tlking'), tile('d', 't')],
      answer: ['a'],
      ask: th ? 'ข้อสอบจริง: short("talking") ข้าม "a" และหยุดที่ "i" ได้คำว่าอะไร' : 'Real exam: short("talking") skips "a" and breaks at "i". What is returned?',
      right: th ? 'tlk! \'t\' เก็บ, \'a\' ข้าม, \'l\' เก็บ, \'k\' เก็บ และพอเจอ \'i\' ก็ break' : 'tlk! \'t\' added, \'a\' skipped, \'l\' and \'k\' added, then breaks at \'i\'.',
      wrong: th ? '\'a\' ถูกข้ามด้วย continue และ \'i\' สั่ง break ลูปจึงหยุด ได้ "tlk"' : '\'a\' is skipped by continue, and \'i\' triggers break, returning "tlk".',
      locked: !examOpen, lockLine: lock(th),
    },
  ];
}

// hkico-py3-l4 · Dawn report -------------------------------------------------------------------------------------------
function dawn(th: boolean, examOpen: boolean): PlayRound[] {
  const tile = (id: string, label: string) => ({ id, label, name: label });
  return [
    {
      id: 'normal-else', mode: 'one',
      scene: 'for num in range(2):\n    print(num)\nelse:\n    print("ok")', result: '0 1 ok',
      tiles: [tile('a', '0 1 ok'), tile('b', '0 1'), tile('c', 'ok'), tile('d', '0 1 2 ok')],
      answer: ['a'],
      ask: th ? 'ถ้าลูปทำงานครบโดยไม่เจอ break บรรทัด else จะทำงานหรือไม่' : 'If the loop finishes naturally without break, does the else block run?',
      right: th ? '0 1 ok! ลูปครบตามปกติ บรรทัด else จึงทำงาน' : '0 1 ok! Loop finishes normally, so the else block executes.',
      wrong: th ? 'เมื่อลูปทำงานครบโดยไม่มี break บรรทัด else จะทำงานต่อเสมอ' : 'When a loop finishes without break, the else clause always runs.',
    },
    {
      id: 'break-skips-else', mode: 'one',
      scene: 'for num in [10, 20]:\n    if num == 20:\n        break\nelse:\n    print("ok")', result: '',
      tiles: [tile('a', 'nothing'), tile('b', 'ok'), tile('c', '10 ok'), tile('d', '20')],
      answer: ['a'],
      ask: th ? 'ถ้าลูปเจอ break บรรทัด else จะทำงานไหม' : 'If the loop encounters break, does the else block run?',
      right: th ? 'ไม่พิมพ์อะไรเลย! break ทำให้ข้ามบล็อก else ไปทันที' : 'nothing! break skips the else block completely.',
      wrong: th ? 'จำไว้ว่าถ้าลูปหยุดเพราะ break บล็อก else จะถูกข้ามเสมอ' : 'Remember: if a loop exits via break, the else block is always skipped.',
    },
    {
      id: 'exam', mode: 'one',
      scene: 'i = 0\nwhile i < 5:\n    print(i, end=", ")\n    i += 1\n    if i == 3:\n        break\nelse:\n    print(0, end=", ")', result: '0, 1, 2, ',
      tiles: [tile('a', '0, 1, 2, '), tile('b', '0, 1, 2, 0, '), tile('c', '0, 1, 2, 3, '), tile('d', '0, 1, 2, 3, 0, ')],
      answer: ['a'],
      ask: th ? 'ข้อสอบจริง: เมื่อ i กลายเป็น 3 เจอ break บล็อก else จะทำงานหรือไม่' : 'Real exam: when i becomes 3 and breaks, does the else block run?',
      right: th ? '0, 1, 2, ! ลูป break ตอน i==3 บล็อก else ไม่ทำงาน' : '0, 1, 2, ! Loop breaks at i==3, so the else block does not run.',
      wrong: th ? 'เพราะลูปหยุดด้วย break บรรทัด else จึงถูกข้าม ได้เฉพาะ 0, 1, 2,' : 'Because the loop exited via break, the else branch is skipped: 0, 1, 2, .',
      locked: !examOpen, lockLine: lock(th),
    },
  ];
}

const games: Record<OasisGame, { rounds: (th: boolean, examOpen: boolean) => PlayRound[]; copy: (th: boolean) => PlayCopy; picture?: string }> = {
  tentExam: {
    rounds: tentExam,
    copy: (th) => base(th, th ? { title: 'วันสอบที่เต็นท์เสบียง', go: 'ส่งกระดาษ', looking: 'กำลังตรวจ…' } : { title: 'Supply tent exam', go: 'Hand in', looking: 'Checking…' }),
  },
  range: {
    rounds: range,
    copy: (th) => base(th, th ? { title: 'จุดตะเกียงตามรอบ', go: 'ตรวจรอบ', looking: 'กำลังตรวจ…' } : { title: 'Range lanterns', go: 'Check range', looking: 'Checking…' }),
  },
  tally: {
    rounds: tally,
    copy: (th) => base(th, th ? { title: 'บันทึกผลรวมของคนเฝ้ายาม', go: 'นับยอด', looking: 'กำลังนับ…' } : { title: 'Watchkeeper tally', go: 'Count', looking: 'Counting…' }),
  },
  signals: {
    rounds: signals,
    copy: (th) => base(th, th ? { title: 'สัญญาณคาราวาน', go: 'ส่งสัญญาณ', looking: 'กำลังส่ง…' } : { title: 'Caravan signals', go: 'Signal', looking: 'Signaling…' }),
  },
  dawn: {
    rounds: dawn,
    copy: (th) => base(th, th ? { title: 'รายงานยามเช้า', go: 'ส่งรายงาน', looking: 'กำลังส่ง…' } : { title: 'Dawn report', go: 'Report', looking: 'Reporting…' }),
  },
};

export function oasisRounds(game: OasisGame, locale: Locale, examOpen: boolean): PlayRound[] {
  return games[game].rounds(locale === 'th', examOpen);
}

export function oasisCopy(game: OasisGame, locale: Locale): PlayCopy {
  return games[game].copy(locale === 'th');
}

export function oasisPicture(game: OasisGame): string | undefined {
  return games[game].picture;
}
