// The shipyard and function games: one small game per lesson of HKICO Python module 4 final and module 5 (P2 / G4, Owner 19 Nov
// 21:12 "All 30, in batches of 5": each lesson its own game, real play, Pong reacts to right and wrong, rounds).
// They play in the kit's PlayGame frame.
//   hkico-py4-l4:    belt        Conveyor belt (lambda, map, filter, boolean sets)
//   hkico-py4-l5:    nested      Nested boxes (recursion, call stack, Collatz base case)
//   hkico-py4-final: funExam     Function exam (def, lambda, default arguments, recursive countdown)
//   hkico-py5-l1:    blueprints  Boat blueprints (class, __init__, self attributes, getattr/setattr)
//   hkico-py5-l2:    fleet       Fleet roster (methods changing attributes, objects in list, local parameter trap)
// Rounds 1-2 use the game's own values: none of them is a value, an expression or an answer of a lesson step (shipyard.test.ts
// checks this against each lesson's programs). Round 3 is the lesson's own HKICO challenge, so it stays locked until the
// Challenge is answered right or its answer shown: the game never gives the exam answer away. Every value was run in
// CPython 3. Coins are the game's own; XP is written only by complete_lesson.
import type { PlayCopy, PlayRound } from '@algorithmics/ui';

type Locale = 'en' | 'th';
export type ShipyardGame = 'belt' | 'nested' | 'funExam' | 'blueprints' | 'fleet';
export const shipyardGames: readonly ShipyardGame[] = ['belt', 'nested', 'funExam', 'blueprints', 'fleet'];

export function isShipyardGame(game: unknown): game is ShipyardGame {
  return typeof game === 'string' && (shipyardGames as readonly string[]).includes(game);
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

// hkico-py4-l4 · Conveyor belt -----------------------------------------------------------------------------------------
function belt(th: boolean, examOpen: boolean): PlayRound[] {
  const tile = (id: string, label: string) => ({ id, label, name: label });
  return [
    {
      id: 'map-lambda', mode: 'one',
      scene: 'items = [2, 5]\nres = list(map(lambda x: x * 3, items))\nprint(res)', result: '[6, 15]',
      tiles: [tile('a', '[6, 15]'), tile('b', '[2, 5, 2, 5, 2, 5]'), tile('c', '[5, 8]'), tile('d', '21')],
      answer: ['a'],
      ask: th ? 'map ใช้ lambda x: x * 3 กับสมาชิกแต่ละตัว ได้ลิสต์อะไร' : 'map applies lambda x: x * 3 to each item. What list is produced?',
      right: th ? '[6, 15]! 2 * 3 = 6 และ 5 * 3 = 15' : '[6, 15]! 2 * 3 = 6 and 5 * 3 = 15.',
      wrong: th ? 'map จะนำฟังก์ชันไปคำนวณกับสมาชิกทุกตัว: 2*3=6, 5*3=15' : 'map applies the lambda to all items: 2*3=6, 5*3=15.',
    },
    {
      id: 'filter-lambda', mode: 'one',
      scene: 'vals = [10, 3, 12, 1]\nbig = list(filter(lambda x: x > 5, vals))\nprint(big)', result: '[10, 12]',
      tiles: [tile('a', '[10, 12]'), tile('b', '[3, 1]'), tile('c', '[True, False, True, False]'), tile('d', '2')],
      answer: ['a'],
      ask: th ? 'filter เก็บเฉพาะตัวที่มากกว่า 5 ได้สมาชิกตัวไหนบ้าง' : 'filter keeps only elements > 5. Which items remain?',
      right: th ? '[10, 12]! มีเฉพาะ 10 และ 12 ที่มากกว่า 5' : '[10, 12]! Only 10 and 12 are strictly greater than 5.',
      wrong: th ? 'filter คัดเฉพาะค่าที่เงื่อนไขเป็น True: 10 และ 12' : 'filter keeps values where condition is True: 10 and 12.',
    },
    {
      id: 'exam', mode: 'one',
      scene: 'res = sum(set(map(lambda x: x % 3 == 0, range(30))))\nprint(res)', result: '1',
      tiles: [tile('a', '1'), tile('b', '10'), tile('c', '0'), tile('d', '30')],
      answer: ['a'],
      ask: th ? 'ข้อสอบจริง: map ให้ True กับ False เซตเก็บแค่ {True, False} ผลรวมคืออะไร' : 'Real exam: map gives booleans, set keeps {True, False}. What is the sum?',
      right: th ? '1! เซตตัดตัวซ้ำเหลือแค่ {True, False} และ True นับเป็น 1 ส่วน False นับเป็น 0' : '1! set removes duplicates leaving {True, False}; True is 1, False is 0.',
      wrong: th ? 'กับดักเซต! set() เก็บเฉพาะค่าไม่ซ้ำคือ True และ False ผลรวม 1 + 0 = 1' : 'Set trap! set() keeps only unique values {True, False}. Sum is 1 + 0 = 1.',
      locked: !examOpen, lockLine: lock(th),
    },
  ];
}

// hkico-py4-l5 · Nested boxes ------------------------------------------------------------------------------------------
function nested(th: boolean, examOpen: boolean): PlayRound[] {
  const tile = (id: string, label: string) => ({ id, label, name: label });
  return [
    {
      id: 'recur-sum', mode: 'one',
      scene: 'def add_up(n):\n    if n <= 1:\n        return 10\n    return n + add_up(n - 1)\n\nprint(add_up(3))', result: '15',
      tiles: [tile('a', '15'), tile('b', '10'), tile('c', '6'), tile('d', 'RecursionError')],
      answer: ['a'],
      ask: th ? 'ฟังก์ชันเรียกตัวเอง: 3 + 2 + 10 ได้ผลรวมเท่าไร' : 'Recursive function: 3 + 2 + 10. What is the return value?',
      right: th ? '15! 3 + add_up(2) = 3 + 2 + 10 = 15' : '15! 3 + add_up(2) = 3 + 2 + 10 = 15.',
      wrong: th ? 'ฟังก์ชันจะบวกถอยหลังทีละ 1 จนถึงฐาน n<=1: 3 + 2 + 10 = 15' : 'The function adds down to base case n<=1: 3 + 2 + 10 = 15.',
    },
    {
      id: 'base-case', mode: 'one',
      scene: 'def steps(k):\n    if k <= 1:\n        return 10\n    return steps(k - 1) + 2\n\nprint(steps(3))', result: '14',
      tiles: [tile('a', '14'), tile('b', '12'), tile('c', '10'), tile('d', '16')],
      answer: ['a'],
      ask: th ? 'เริ่ม steps(3) -> steps(2)+2 -> steps(1)+2+2 โดย steps(1)=10 ได้เท่าไร' : 'steps(3) recurses down to steps(1)=10. What is the result?',
      right: th ? '14! steps(1)=10, steps(2)=12, steps(3)=14' : '14! steps(1)=10, steps(2)=12, steps(3)=14.',
      wrong: th ? 'ไล่ย้อนกลับ: steps(1) คือ 10, steps(2) คือ 10+2=12, steps(3) คือ 12+2=14' : 'Backtrack: steps(1)=10, steps(2)=10+2=12, steps(3)=12+2=14.',
    },
    {
      id: 'exam', mode: 'one',
      scene: 'def func(a):\n     if a == 1:\n         return 1\n     elif a % 2 == 0:\n         return func(a / 2)\n     else:\n         return func(3 * a + 1)\nprint(func(24))', result: '1',
      tiles: [tile('a', '1'), tile('b', '24'), tile('c', '12'), tile('d', 'None')],
      answer: ['a'],
      ask: th ? 'ข้อสอบจริง: ลำดับ Collatz สุดท้ายจะหยุดที่เงื่อนไข a == 1 คืนค่าอะไร' : 'Real exam: Collatz recursion eventually reaches a == 1. What is returned?',
      right: th ? '1! ไม่ว่าจะหารหรือคูณ สุดท้ายจะวนมาถึง 1 และ return 1' : '1! Through even halvings and odd steps, it terminates at a == 1 returning 1.',
      wrong: th ? 'เมื่อ a ลดลงจนถึง 1 เงื่อนไขแรก a == 1 จะทำงานและส่ง 1 กลับมา' : 'When a reaches 1, the base case `if a == 1` returns 1.',
      locked: !examOpen, lockLine: lock(th),
    },
  ];
}

// hkico-py4-final · Function exam --------------------------------------------------------------------------------------
function funExam(th: boolean, examOpen: boolean): PlayRound[] {
  const tile = (id: string, label: string) => ({ id, label, name: label });
  return [
    {
      id: 'lambda-default', mode: 'one',
      scene: 'calc = lambda a, b=2: a ** b\nprint(calc(4))', result: '16',
      tiles: [tile('a', '16'), tile('b', '8'), tile('c', '4'), tile('d', 'TypeError')],
      answer: ['a'],
      ask: th ? 'lambda มีค่าเริ่มต้น b=2 คำสั่ง calc(4) ยกกำลังได้เท่าไร' : 'lambda with default b=2. What does calc(4) evaluate to?',
      right: th ? '16! 4 ** 2 = 16' : '16! 4 ** 2 = 16.',
      wrong: th ? 'b มีค่าเริ่มต้นเป็น 2 ดังนั้น calc(4) คือ 4 ** 2 = 16' : 'b defaults to 2, so calc(4) is 4 ** 2 = 16.',
    },
    {
      id: 'compose-lambda', mode: 'one',
      scene: 'f1 = lambda x: x * 2\nf2 = lambda y: y + 3\nprint(f1(f2(2)))', result: '10',
      tiles: [tile('a', '10'), tile('b', '7'), tile('c', '8'), tile('d', '12')],
      answer: ['a'],
      ask: th ? 'f2(2) ได้ 5 แล้วส่งต่อให้ f1(5) ได้ผลลัพธ์เท่าไร' : 'f2(2) yields 5, passed to f1(5). What prints?',
      right: th ? '10! f2(2) ได้ 2 + 3 = 5 และ f1(5) ได้ 5 * 2 = 10' : '10! f2(2) is 2 + 3 = 5, and f1(5) is 5 * 2 = 10.',
      wrong: th ? 'คำนวณข้างในก่อน: f2(2) ได้ 5 จากนั้น f1(5) ได้ 10' : 'Inside out: f2(2) is 5, then f1(5) is 10.',
    },
    {
      id: 'exam', mode: 'one',
      scene: 'def recur(i):\n    if i > 0:\n        return recur(i - 1)\n    if i < 0:\n        return recur(5)\n    return i\nprint(recur(-14))', result: '0',
      tiles: [tile('a', '0'), tile('b', '-14'), tile('c', '5'), tile('d', '-1')],
      answer: ['a'],
      ask: th ? 'ข้อสอบจริง: recur(-14) เรียก recur(5) แล้วนับถอยหลังจนจบที่ค่าใด' : 'Real exam: recur(-14) jumps to recur(5) and counts down to what?',
      right: th ? '0! recur(5) ลดทีละ 1 จนถึง i == 0 แล้ว return 0' : '0! recur(5) counts down to i == 0 and returns 0.',
      wrong: th ? 'i < 0 เรียก recur(5) จากนั้น i > 0 ลดลงเรื่อย ๆ จนกระทั่ง i เป็น 0 จึงคืนค่า 0' : 'i < 0 calls recur(5), which decrements until i is 0, returning 0.',
      locked: !examOpen, lockLine: lock(th),
    },
  ];
}

// hkico-py5-l1 · Boat blueprints ---------------------------------------------------------------------------------------
function blueprints(th: boolean, examOpen: boolean): PlayRound[] {
  const tile = (id: string, label: string) => ({ id, label, name: label });
  return [
    {
      id: 'init-attr', mode: 'one',
      scene: 'class Vessel:\n    def __init__(self, title):\n        self.title = title\n\nb = Vessel("Swift")\nprint(b.title)', result: 'Swift',
      tiles: [tile('a', 'Swift'), tile('b', 'title'), tile('c', 'Vessel'), tile('d', 'None')],
      answer: ['a'],
      ask: th ? '__init__ กำหนด self.title ให้เรือ คำสั่ง print(b.title) พิมพ์อะไร' : '__init__ sets self.title. What does print(b.title) show?',
      right: th ? 'Swift! b.title เก็บค่าข้อความ "Swift" ที่ส่งเข้าไป' : 'Swift! b.title holds the string "Swift" passed in.',
      wrong: th ? 'b.title คือแอตทริบิวต์ที่เก็บชื่อ "Swift"' : 'b.title is the instance attribute holding "Swift".',
    },
    {
      id: 'two-instances', mode: 'one',
      scene: 'class Vessel:\n    def __init__(self, title):\n        self.title = title\n\nb1 = Vessel("A")\nb2 = Vessel("B")\nb1.cargo = 5\nprint(b1.cargo, hasattr(b2, "cargo"))', result: '5 False',
      tiles: [tile('a', '5 False'), tile('b', '5 True'), tile('c', '5 5'), tile('d', 'Error')],
      answer: ['a'],
      ask: th ? 'การเพิ่ม cargo ให้ b1 กระทบ b2 หรือไม่' : 'Does adding cargo to b1 affect b2?',
      right: th ? '5 False! ออบเจกต์แยกจากกัน b2 จึงไม่มี cargo' : '5 False! Objects are independent; b2 does not have cargo.',
      wrong: th ? 'b1 และ b2 เป็นคนละออบเจกต์ การตั้งค่าให้ b1 ไม่เปลี่ยน b2' : 'b1 and b2 are separate instances; modifying b1 does not alter b2.',
    },
    {
      id: 'exam', mode: 'one',
      scene: 'class change:\n    def __init__(self, x, y, z):\n        self.a = x + y + z\n\nx = change(1,2,3)\ny = getattr(x, "a")\nsetattr(x, "a", y+1)\nprint(x.a)', result: '7',
      tiles: [tile('a', '7'), tile('b', '6'), tile('c', '1'), tile('d', 'Error')],
      answer: ['a'],
      ask: th ? 'ข้อสอบจริง: self.a เริ่มจาก 1+2+3=6 ใช้ setattr บวก 1 เพิ่ม ได้ค่าเท่าไร' : 'Real exam: self.a is 1+2+3=6. setattr adds 1. What is x.a?',
      right: th ? '7! 1+2+3 = 6 และ setattr เปลี่ยนค่าเป็น 6 + 1 = 7' : '7! 1+2+3 = 6, and setattr updates it to 6 + 1 = 7.',
      wrong: th ? 'getattr(x, "a") ดึงค่า 6 ออกมา แล้ว setattr ตั้งค่าใหม่เป็น 6 + 1 = 7' : 'getattr reads 6, and setattr assigns 6 + 1 = 7.',
      locked: !examOpen, lockLine: lock(th),
    },
  ];
}

// hkico-py5-l2 · Fleet roster ------------------------------------------------------------------------------------------
function fleet(th: boolean, examOpen: boolean): PlayRound[] {
  const tile = (id: string, label: string) => ({ id, label, name: label });
  return [
    {
      id: 'method-call', mode: 'one',
      scene: 'class Skiff:\n    def __init__(self, craft_name):\n        self.craft_name = craft_name\n        self.oars = 0\n    def add_oar(self):\n        self.oars += 1\n\nb = Skiff("Gull")\nb.add_oar()\nprint(b.oars)', result: '1',
      tiles: [tile('a', '1'), tile('b', '0'), tile('c', '2'), tile('d', 'None')],
      answer: ['a'],
      ask: th ? 'เมธอด add_oar() เพิ่มค่า self.oars ขึ้น 1 จบแล้ว b.oars คืออะไร' : 'add_oar() increments self.oars by 1. What is b.oars?',
      right: th ? '1! add_oar() เพิ่ม oars จาก 0 เป็น 1' : '1! add_oar() increases oars from 0 to 1.',
      wrong: th ? 'oars เริ่มต้น 0 เมื่อเรียก add_oar() จะเพิ่ม 1 เป็น 1' : 'oars starts at 0; calling add_oar() increments it to 1.',
    },
    {
      id: 'fleet-loop', mode: 'one',
      scene: 'class Skiff:\n    def __init__(self, speed):\n        self.speed = speed\n\nfleet = [Skiff(2), Skiff(4)]\nprint(sum(b.speed for b in fleet))', result: '6',
      tiles: [tile('a', '6'), tile('b', '2'), tile('c', '4'), tile('d', '8')],
      answer: ['a'],
      ask: th ? 'วนลูปดึง speed ของเรือทุกลำในลิสต์มารวมกัน ได้ผลรวมเท่าไร' : 'Looping over fleet speeds (2 and 4). What is the total sum?',
      right: th ? '6! 2 + 4 = 6' : '6! 2 + 4 = 6.',
      wrong: th ? 'เรือลำแรกเร็ว 2 ลำที่สองเร็ว 4 รวมกันได้ 2 + 4 = 6' : 'First boat speed is 2, second is 4: 2 + 4 = 6.',
    },
    {
      id: 'exam', mode: 'one',
      scene: 'class test:\n    def __init__(self):\n        self.variable = "Old"\n        self.Change(self.variable)\n    def Change(self, var):\n        var = "New"\nobj = test()\nprint(obj.variable)', result: 'Old',
      tiles: [tile('a', 'Old'), tile('b', 'New'), tile('c', 'None'), tile('d', 'Error')],
      answer: ['a'],
      ask: th ? 'ข้อสอบจริง: กับดักตัวแปร! Change เปลี่ยนเฉพาะตัวแปร var ท้องถิ่น obj.variable ยังเป็นอะไร' : 'Real exam: Change reassigns local param var. What is obj.variable?',
      right: th ? 'Old! var = "New" เปลี่ยนแค่ตัวแปรพารามิเตอร์ ไม่กระทบ self.variable' : 'Old! var = "New" reassigns only the parameter, leaving self.variable as "Old".',
      wrong: th ? 'เพราะใน Change ไม่มีคำสั่ง self.variable = ... ค่าของ self.variable จึงยังคงเป็น "Old"' : 'Change never modifies self.variable, so it stays "Old".',
      locked: !examOpen, lockLine: lock(th),
    },
  ];
}

const games: Record<ShipyardGame, { rounds: (th: boolean, examOpen: boolean) => PlayRound[]; copy: (th: boolean) => PlayCopy; picture?: string }> = {
  belt: {
    rounds: belt,
    copy: (th) => base(th, th ? { title: 'สายพานโรงช่าง', go: 'เดินสายพาน', looking: 'กำลังกรอง…' } : { title: 'Conveyor belt', go: 'Start belt', looking: 'Filtering…' }),
  },
  nested: {
    rounds: nested,
    copy: (th) => base(th, th ? { title: 'กล่องซ้อนกล่อง', go: 'เปิดกล่อง', looking: 'กำลังเปิดกล่อง…' } : { title: 'Nested boxes', go: 'Unpack', looking: 'Unpacking…' }),
  },
  funExam: {
    rounds: funExam,
    copy: (th) => base(th, th ? { title: 'สอบเรื่องฟังก์ชัน', go: 'ส่งกระดาษ', looking: 'กำลังตรวจ…' } : { title: 'Function exam', go: 'Hand in', looking: 'Checking…' }),
  },
  blueprints: {
    rounds: blueprints,
    copy: (th) => base(th, th ? { title: 'แบบแปลนเรือ', go: 'ต่อเรือ', looking: 'กำลังต่อเรือ…' } : { title: 'Boat blueprints', go: 'Build boat', looking: 'Building…' }),
  },
  fleet: {
    rounds: fleet,
    copy: (th) => base(th, th ? { title: 'สมุดกองเรือ', go: 'ตรวจกองเรือ', looking: 'กำลังตรวจ…' } : { title: 'Fleet roster', go: 'Inspect fleet', looking: 'Inspecting…' }),
  },
};

export function shipyardRounds(game: ShipyardGame, locale: Locale, examOpen: boolean): PlayRound[] {
  return games[game].rounds(locale === 'th', examOpen);
}

export function shipyardCopy(game: ShipyardGame, locale: Locale): PlayCopy {
  return games[game].copy(locale === 'th');
}

export function shipyardPicture(game: ShipyardGame): string | undefined {
  return games[game].picture;
}
