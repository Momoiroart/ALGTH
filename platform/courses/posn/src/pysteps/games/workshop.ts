// The workshop and loop games: one small game per lesson of HKICO Python module 3 final and module 4 (P2 / G4, Owner 19 Nov
// 21:12 "All 30, in batches of 5": each lesson its own game, real play, Pong reacts to right and wrong, rounds).
// They play in the kit's PlayGame frame.
//   hkico-py3-l5:    tower     Stone tower (nested loops, floor by floor, window by window)
//   hkico-py3-final: loopExam  Loop exam at oasis (comprehensive loop review: for, while, break, continue, else)
//   hkico-py4-l1:    recipes   Machine recipes (def, calling and return: return value vs None)
//   hkico-py4-l2:    knobs     Machine dials (default parameters, keyword arguments, returning tuples)
//   hkico-py4-l3:    drawers   Workshop drawers (local vs global scope, mutating lists in functions, UnboundLocalError)
// Rounds 1-2 use the game's own values: none of them is a value, an expression or an answer of a lesson step (workshop.test.ts
// checks this against each lesson's programs). Round 3 is the lesson's own HKICO challenge, so it stays locked until the
// Challenge is answered right or its answer shown: the game never gives the exam answer away. Every value was run in
// CPython 3. Coins are the game's own; XP is written only by complete_lesson.
import type { PlayCopy, PlayRound } from '@algorithmics/ui';

type Locale = 'en' | 'th';
export type WorkshopGame = 'tower' | 'loopExam' | 'recipes' | 'knobs' | 'drawers';
export const workshopGames: readonly WorkshopGame[] = ['tower', 'loopExam', 'recipes', 'knobs', 'drawers'];

export function isWorkshopGame(game: unknown): game is WorkshopGame {
  return typeof game === 'string' && (workshopGames as readonly string[]).includes(game);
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

// hkico-py3-l5 · Stone tower -------------------------------------------------------------------------------------------
function tower(th: boolean, examOpen: boolean): PlayRound[] {
  const tile = (id: string, label: string) => ({ id, label, name: label });
  return [
    {
      id: 'nested-pairs', mode: 'one',
      scene: 'for p in [1, 2]:\n    for q in [10, 20]:\n        print(p + q, end=" ")', result: '11 21 12 22 ',
      tiles: [tile('a', '11 21 12 22 '), tile('b', '11 12 21 22 '), tile('c', '11 21 '), tile('d', '21 22 ')],
      answer: ['a'],
      ask: th ? 'ลูปซ้อนลูป: ลูปในวิ่งครบก่อนแล้วลูปนอกจึงเปลี่ยน ได้ค่าอะไร' : 'Nested loops: inner loop finishes each round before outer changes. What prints?',
      right: th ? '11 21 12 22 ! p=1 ทำ q=10, 20 จากนั้น p=2 ทำ q=10, 20' : '11 21 12 22 ! p=1 pairs with 10, 20, then p=2 pairs with 10, 20.',
      wrong: th ? 'ลูปในวิ่ง q=10, 20 สำหรับแต่ละ p: ได้ 1+10, 1+20, 2+10, 2+20' : 'Inner loop runs 10, 20 for each p: 1+10, 1+20, 2+10, 2+20.',
    },
    {
      id: 'inner-break', mode: 'one',
      scene: 'for r in range(2):\n    for c in range(2):\n        if c == 1:\n            break\n        print(r, c, end=" ")', result: '0 0 1 0 ',
      tiles: [tile('a', '0 0 1 0 '), tile('b', '0 0 '), tile('c', '0 0 0 1 1 0 1 1 '), tile('d', '1 0 ')],
      answer: ['a'],
      ask: th ? 'break ในลูปในหยุดแค่ลูปใน ไม่ได้หยุดลูปนอก! พิมพ์อะไรบ้าง' : 'break in inner loop stops only inner loop, not outer! What prints?',
      right: th ? '0 0 1 0 ! break หยุดแค่ลูปใน ลูปนอก r=1 ยังทำงานต่อ' : '0 0 1 0 ! break only exits inner loop; outer loop continues with r=1.',
      wrong: th ? 'break ข้ามเฉพาะ c=1 ในแต่ละชั้น ลูปนอก r ยังทำครบทั้ง 0 และ 1' : 'break only stops c=1 for each floor; outer r runs both 0 and 1.',
    },
    {
      id: 'exam', mode: 'one',
      scene: 'numbers = [10, 20]\nitems = ["Chair", "Table"]\nfor x in numbers:\n  for y in items:\n    print(x, y)', result: '10 Chair 10 Table 20 Chair 20 Table',
      tiles: [tile('a', '10 Chair, 10 Table, 20 Chair, 20 Table'), tile('b', '10 Chair, 20 Table'), tile('c', '10 20 Chair Table'), tile('d', 'Chair 10, Table 20')],
      answer: ['a'],
      ask: th ? 'ข้อสอบจริง: ลูปตัวเลขกับสิ่งของพิมพ์ผลลัพธ์แบบไหน' : 'Real exam: what does the nested loop over numbers and items print?',
      right: th ? '10 Chair, 10 Table, 20 Chair, 20 Table! 10 จับคู่กับทั้ง 2 อย่าง แล้วตามด้วย 20' : '10 Chair, 10 Table, 20 Chair, 20 Table! 10 pairs with both, then 20.',
      wrong: th ? 'ลูป x=10 วิ่งครบทั้ง Chair และ Table ก่อน แล้ว x=20 จึงวิ่งต่อ' : 'For x=10 it prints Chair then Table; then x=20 prints Chair then Table.',
      locked: !examOpen, lockLine: lock(th),
    },
  ];
}

// hkico-py3-final · Loop exam ------------------------------------------------------------------------------------------
function loopExam(th: boolean, examOpen: boolean): PlayRound[] {
  const tile = (id: string, label: string) => ({ id, label, name: label });
  return [
    {
      id: 'comp-sum', mode: 'one',
      scene: 'total = sum([x for x in range(5) if x % 2 == 1])\nprint(total)', result: '4',
      tiles: [tile('a', '4'), tile('b', '10'), tile('c', '6'), tile('d', '9')],
      answer: ['a'],
      ask: th ? 'รวมเลขคี่ใน range(5) คือ 1 + 3 ได้ผลรวมเท่าไร' : 'Sum of odd numbers in range(5) is 1 + 3. What is the sum?',
      right: th ? '4! เลขคี่ใน 0, 1, 2, 3, 4 มีแค่ 1 กับ 3 รวมได้ 4' : '4! Odd numbers in 0, 1, 2, 3, 4 are 1 and 3: 1 + 3 = 4.',
      wrong: th ? 'range(5) คือ 0, 1, 2, 3, 4 เลขคี่คือ 1 กับ 3 บวกกันได้ 4' : 'range(5) gives 0, 1, 2, 3, 4; odd numbers are 1 and 3 (sum = 4).',
    },
    {
      id: 'while-break-val', mode: 'one',
      scene: 'k = 0\nwhile k < 6:\n    k += 2\n    if k == 4:\n        break\nprint(k)', result: '4',
      tiles: [tile('a', '4'), tile('b', '6'), tile('c', '2'), tile('d', '0')],
      answer: ['a'],
      ask: th ? 'ลูปเพิ่มทีละ 2 พอ k เป็น 4 ก็ break จบแล้ว k คืออะไร' : 'Loop adds 2 each step, breaking when k is 4. What is k at the end?',
      right: th ? '4! เมื่อ k เพิ่มเป็น 4 เงื่อนไข if สั่ง break ทันที' : '4! As soon as k reaches 4, if condition triggers break.',
      wrong: th ? 'k เริ่ม 0 -> บวก 2 เป็น 2 -> บวก 2 เป็น 4 -> เจอ if k==4 สั่ง break จบที่ 4' : 'k starts at 0 -> 2 -> 4 -> breaks at 4.',
    },
    {
      id: 'exam', mode: 'one',
      scene: 'def short(str):\n    out = ""\n    for char in str:\n        if char == "i":\n            break\n        if char == "a":\n            continue\n        out += char\n    return out\nprint(short("talking"))', result: 'tlk',
      tiles: [tile('a', 'tlk'), tile('b', 'talk'), tile('c', 'tlking'), tile('d', 't')],
      answer: ['a'],
      ask: th ? 'ข้อสอบจริง: short("talking") ได้ผลลัพธ์เป็นคำว่าอะไร' : 'Real exam: what does short("talking") return?',
      right: th ? 'tlk! "a" ถูกข้ามด้วย continue และหยุดทันทีที่เจอ "i"' : 'tlk! "a" is skipped by continue, and loop breaks at "i".',
      wrong: th ? 'ข้าม a (continue) และหยุดที่ i (break) เหลือเฉพาะ t, l, k' : 'Skips a (continue) and breaks at i, leaving t, l, k ("tlk").',
      locked: !examOpen, lockLine: lock(th),
    },
  ];
}

// hkico-py4-l1 · Machine recipes ---------------------------------------------------------------------------------------
function recipes(th: boolean, examOpen: boolean): PlayRound[] {
  const tile = (id: string, label: string) => ({ id, label, name: label });
  return [
    {
      id: 'return-math', mode: 'one',
      scene: 'def cube(n):\n    return n ** 3\n\nprint(cube(2) + 1)', result: '9',
      tiles: [tile('a', '9'), tile('b', '8'), tile('c', '7'), tile('d', 'None')],
      answer: ['a'],
      ask: th ? 'ฟังก์ชันส่งค่ากลับ: cube(2) ได้ 8 แล้วบวก 1 พิมพ์อะไร' : 'Function returns value: cube(2) is 8, plus 1. What prints?',
      right: th ? '9! cube(2) ส่ง 8 กลับมา 8 + 1 = 9' : '9! cube(2) returns 8; 8 + 1 = 9.',
      wrong: th ? 'cube(2) คือ 2 ** 3 = 8 จากนั้น 8 + 1 ได้ 9' : 'cube(2) is 2 ** 3 = 8; then 8 + 1 = 9.',
    },
    {
      id: 'no-return-none', mode: 'one',
      scene: 'def shout(msg):\n    print(msg)\n\nres = shout("Hi")\nprint(res)', result: 'Hi\nNone',
      tiles: [tile('a', 'None'), tile('b', 'Hi'), tile('c', '""'), tile('d', 'Error')],
      answer: ['a'],
      ask: th ? 'ฟังก์ชันที่ไม่มีคำสั่ง return จะส่งค่าอะไรกลับมา' : 'What does a function with no return statement evaluate to?',
      right: th ? 'None! ใน Python ถ้าไม่มี return ฟังก์ชันจะคืนค่า None เสมอ' : 'None! In Python, functions without return give None.',
      wrong: th ? 'จำไว้ว่าถ้าไม่มี return ฟังก์ชันจะส่งค่าพิเศษคือ None กลับมา' : 'Remember: without a return statement, a function returns None.',
    },
    {
      id: 'exam', mode: 'one',
      scene: 'def outerFun(a, b):\n    def innerFun(c, d):\n        return c + d\n    return innerFun(a, b)\n    return a\n\nresult = outerFun(5, 10)\nprint(result)', result: '15',
      tiles: [tile('a', '15'), tile('b', '5'), tile('c', '10'), tile('d', 'None')],
      answer: ['a'],
      ask: th ? 'ข้อสอบจริง: ฟังก์ชันซ้อนฟังก์ชัน outerFun(5, 10) คืนค่าอะไร' : 'Real exam: nested function outerFun(5, 10). What does it return?',
      right: th ? '15! innerFun(5, 10) คืนค่า 5 + 10 = 15 บรรทัด return a ไม่ทำงาน' : '15! innerFun(5, 10) returns 5 + 10 = 15; return a is unreachable.',
      wrong: th ? 'return แรกส่งผลของ innerFun(5, 10) = 15 ทันที คำสั่ง return a ด้านล่างไม่ถูกเรียก' : 'First return gives innerFun(5, 10) = 15; the return a below it never runs.',
      locked: !examOpen, lockLine: lock(th),
    },
  ];
}

// hkico-py4-l2 · Machine dials -----------------------------------------------------------------------------------------
function knobs(th: boolean, examOpen: boolean): PlayRound[] {
  const tile = (id: string, label: string) => ({ id, label, name: label });
  return [
    {
      id: 'default-arg', mode: 'one',
      scene: 'def brew(cups, milk=True):\n    print(cups, milk)\n\nbrew(2)', result: '2 True',
      tiles: [tile('a', '2 True'), tile('b', '2'), tile('c', '2 None'), tile('d', 'TypeError')],
      answer: ['a'],
      ask: th ? 'อาร์กิวเมนต์เริ่มต้น: ถ้าไม่ระบุค่า milk จะใช้ค่าเริ่มต้นอะไร' : 'Default argument: if milk is omitted, what value is used?',
      right: th ? '2 True! milk มีค่าเริ่มต้นเป็น True' : '2 True! milk defaults to True.',
      wrong: th ? 'brew(2) ไม่ได้ส่งค่า milk ไป จึงใช้ค่าเริ่มต้นคือ True' : 'brew(2) omits milk, so default True is used: 2 True.',
    },
    {
      id: 'multi-return', mode: 'one',
      scene: 'def stats(a, b):\n    return a + b, a - b\n\nprint(stats(7, 3))', result: '(10, 4)',
      tiles: [tile('a', '(10, 4)'), tile('b', '[10, 4]'), tile('c', '10 4'), tile('d', '10')],
      answer: ['a'],
      ask: th ? 'การคืนค่าหลายค่าคั่นด้วยจุลภาค ผลลัพธ์จะอยู่ในรูปอะไร' : 'Multiple return values separated by comma. What type is returned?',
      right: th ? '(10, 4)! ใน Python การ return หลายค่าจะรวมเป็นทูเพิล ()' : '(10, 4)! In Python, returning multiple values packs them into a tuple.',
      wrong: th ? 'การ return หลายค่าใน Python จะได้ทูเพิลเสมอ: (10, 4)' : 'Returning multiple values in Python always produces a tuple: (10, 4).',
    },
    {
      id: 'exam', mode: 'one',
      scene: 'def add(a, b):\n    return a + 5, b + 5\n\nresult = add(3, 2)\nprint(result)', result: '(8, 7)',
      tiles: [tile('a', '(8, 7)'), tile('b', '[8, 7]'), tile('c', '8, 7'), tile('d', '15')],
      answer: ['a'],
      ask: th ? 'ข้อสอบจริง: add(3, 2) คืนค่า a+5, b+5 จะพิมพ์อะไรออกมา' : 'Real exam: add(3, 2) returns a+5, b+5. What does print(result) show?',
      right: th ? '(8, 7)! คืน 3+5=8 และ 2+5=7 บรรจุในทูเพิล (8, 7)' : '(8, 7)! Returns 3+5=8 and 2+5=7 packed as a tuple (8, 7).',
      wrong: th ? 'การส่งค่าหลายค่าแยกด้วยจุลภาคจะสร้างทูเพิล (8, 7)' : 'Returning values separated by comma creates tuple (8, 7).',
      locked: !examOpen, lockLine: lock(th),
    },
  ];
}

// hkico-py4-l3 · Workshop drawers --------------------------------------------------------------------------------------
function drawers(th: boolean, examOpen: boolean): PlayRound[] {
  const tile = (id: string, label: string) => ({ id, label, name: label });
  return [
    {
      id: 'scope-local', mode: 'one',
      scene: 'val = 10\ndef change():\n    val = 99\n    print(val, end=" ")\n\nchange()\nprint(val)', result: '99 10',
      tiles: [tile('a', '99 10'), tile('b', '99 99'), tile('c', '10 10'), tile('d', '10 99')],
      answer: ['a'],
      ask: th ? 'ขอบเขตตัวแปร: val ในฟังก์ชันไม่กระทบ val ด้านนอก พิมพ์อะไร' : 'Variable scope: local val does not change outer val. What prints?',
      right: th ? '99 10! val=99 เป็นตัวแปรเฉพาะในฟังก์ชัน ตัวนอกยังเป็น 10' : '99 10! val=99 is local to function; outer val remains 10.',
      wrong: th ? 'ในฟังก์ชันพิมพ์ 99 แต่นอกฟังก์ชัน val ยังคงเป็น 10' : 'Inside function prints 99, but outer val is still 10.',
    },
    {
      id: 'mutate-list', mode: 'one',
      scene: 'def add_gear(lst):\n    lst.append("gear")\n\nparts = ["cog"]\nadd_gear(parts)\nprint(parts)', result: '["cog", "gear"]',
      tiles: [tile('a', '["cog", "gear"]'), tile('b', '["cog"]'), tile('c', '["gear"]'), tile('d', 'None')],
      answer: ['a'],
      ask: th ? 'การส่งลิสต์เข้าไปในฟังก์ชัน ลิสต์เดิมจะถูกเปลี่ยนหรือไม่' : 'When passing a list to a function, does modifying it affect the original?',
      right: th ? '["cog", "gear"]! ลิสต์เป็นออบเจกต์เดียวกัน การ append ในฟังก์ชันเปลี่ยนลิสต์เดิม' : '["cog", "gear"]! Lists are mutable; appending in function alters original list.',
      wrong: th ? 'ลิสต์ที่ส่งเข้าไปเป็นลิสต์เดียวกัน การ append จึงเพิ่ม "gear" เข้าไปจริง ๆ' : 'The list passed in is shared; append adds "gear" to the original list.',
    },
    {
      id: 'exam', mode: 'one',
      scene: 'x = 75\ndef myfunc():\n    x = x + 1\n    print(x)\nmyfunc()\nprint(x)', result: 'UnboundLocalError',
      tiles: [tile('a', 'UnboundLocalError'), tile('b', '76 76'), tile('c', '76 75'), tile('d', '75 75')],
      answer: ['a'],
      ask: th ? 'ข้อสอบจริง: กับดักตัวแปรท้องถิ่น! กำหนด x ในฟังก์ชันแต่ดึงค่าก่อนกำหนด จะเกิดอะไร' : 'Real exam: local variable trap! Reading x in x = x + 1 without global. What happens?',
      right: th ? 'UnboundLocalError! มีการกำหนดค่า x ในฟังก์ชัน ทำให้ x เป็นตัวแปรท้องถิ่น แต่อ่านก่อนกำหนด' : 'UnboundLocalError! Assigning x marks it local, but reading x before assignment fails.',
      wrong: th ? 'ระวังกับดัก! การมี x = ... ทำให้ x เป็นตัวแปรท้องถิ่น การเขียน x = x + 1 จึงเกิด UnboundLocalError' : 'Assigning x in function scope makes it local, causing UnboundLocalError when read.',
      locked: !examOpen, lockLine: lock(th),
    },
  ];
}

const games: Record<WorkshopGame, { rounds: (th: boolean, examOpen: boolean) => PlayRound[]; copy: (th: boolean) => PlayCopy; picture?: string }> = {
  tower: {
    rounds: tower,
    copy: (th) => base(th, th ? { title: 'หอคอยหิน', go: 'ตรวจหอคอย', looking: 'กำลังตรวจ…' } : { title: 'Stone tower', go: 'Climb', looking: 'Climbing…' }),
  },
  loopExam: {
    rounds: loopExam,
    copy: (th) => base(th, th ? { title: 'สอบเรื่องลูปที่โอเอซิส', go: 'ส่งกระดาษ', looking: 'กำลังตรวจ…' } : { title: 'Loop exam', go: 'Hand in', looking: 'Checking…' }),
  },
  recipes: {
    rounds: recipes,
    copy: (th) => base(th, th ? { title: 'สูตรเครื่องจักร', go: 'เดินเครื่อง', looking: 'กำลังเดินเครื่อง…' } : { title: 'Machine recipes', go: 'Run machine', looking: 'Running…' }),
  },
  knobs: {
    rounds: knobs,
    copy: (th) => base(th, th ? { title: 'ปุ่มหมุนเครื่องจักร', go: 'หมุนปุ่ม', looking: 'กำลังหมุนปุ่ม…' } : { title: 'Machine dials', go: 'Set dials', looking: 'Setting…' }),
  },
  drawers: {
    rounds: drawers,
    copy: (th) => base(th, th ? { title: 'ลิ้นชักโรงช่าง', go: 'เปิดลิ้นชัก', looking: 'กำลังเปิด…' } : { title: 'Workshop drawers', go: 'Open drawer', looking: 'Opening…' }),
  },
};

export function workshopRounds(game: WorkshopGame, locale: Locale, examOpen: boolean): PlayRound[] {
  return games[game].rounds(locale === 'th', examOpen);
}

export function workshopCopy(game: WorkshopGame, locale: Locale): PlayCopy {
  return games[game].copy(locale === 'th');
}

export function workshopPicture(game: WorkshopGame): string | undefined {
  return games[game].picture;
}
