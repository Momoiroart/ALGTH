// The supply tent games: one small game per lesson of HKICO Python module 1 final and module 2 (P2 / G4, Owner 19 Nov 21:12
// "All 30, in batches of 5": each lesson its own game, real play, Pong reacts to right and wrong, rounds).
// They play in the kit's PlayGame frame.
//   hkico-py1-final: desk     Exam desk (module 1 exam review: operators, bits, string slicing and methods)
//   hkico-py2-l1:    crates   Crate loader (list indexing, negative indices, length, append vs insert)
//   hkico-py2-l2:    sorter   Crate sorter (in-place .sort() vs sorted(), same-list alias trap)
//   hkico-py2-l3:    bundles  Bundles and badges (tuple comma trap, set uniqueness, add vs update)
//   hkico-py2-l4:    shelf    Supply shelf (dictionary key lookup, 'in' checks keys, sorted keys)
// Rounds 1-2 use the game's own values: none of them is a value, an expression or an answer of a lesson step (tent.test.ts
// checks this against each lesson's programs). Round 3 is the lesson's own HKICO challenge, so it stays locked until the
// Challenge is answered right or its answer shown: the game never gives the exam answer away. Every value was run in
// CPython 3. Coins are the game's own; XP is written only by complete_lesson.
import type { PlayCopy, PlayRound } from '@algorithmics/ui';

type Locale = 'en' | 'th';
export type TentGame = 'desk' | 'crates' | 'sorter' | 'bundles' | 'shelf';
export const tentGames: readonly TentGame[] = ['desk', 'crates', 'sorter', 'bundles', 'shelf'];

export function isTentGame(game: unknown): game is TentGame {
  return typeof game === 'string' && (tentGames as readonly string[]).includes(game);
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

// hkico-py1-final · Exam desk ------------------------------------------------------------------------------------------
function desk(th: boolean, examOpen: boolean): PlayRound[] {
  const tile = (id: string, label: string) => ({ id, label, name: label });
  return [
    {
      id: 'operators', mode: 'one',
      scene: 'print(11 // 3, 11 % 3, 2 ** 3)', result: '3 2 8',
      tiles: [tile('a', '3 2 8'), tile('b', '3.6 2 8'), tile('c', '3 2 6'), tile('d', '3 1 8')],
      answer: ['a'],
      ask: th ? 'เลือกการ์ดที่พิมพ์ค่าถูกต้องสำหรับ //, % และ **' : 'Pick the card that prints the right values for //, % and **.',
      right: th ? 'ถูกต้อง! 11 // 3 ได้ 3, 11 % 3 ได้ 2 และ 2 ** 3 ได้ 8' : 'Right! 11 // 3 is 3, 11 % 3 is 2, and 2 ** 3 is 8.',
      wrong: th ? 'ลองดูใหม่: // ตัดเศษทิ้ง, % เก็บเศษ, และ ** คือยกกำลัง' : 'Look again: // drops the remainder, % keeps it, and ** is power.',
    },
    {
      id: 'slice', mode: 'one',
      scene: 'print("PyNative"[2:5])', result: 'Nat',
      tiles: [tile('a', 'Nat'), tile('b', 'yNa'), tile('c', 'Nati'), tile('d', 'at')],
      answer: ['a'],
      ask: th ? 'ตำแหน่งเริ่มจาก 0 ข้อความ "PyNative"[2:5] ตัดได้คำว่าอะไร' : 'Positions start at 0. What does "PyNative"[2:5] slice?',
      right: th ? 'Nat! ตำแหน่ง 2, 3 และ 4 คือ N, a และ t' : 'Nat! Positions 2, 3 and 4 are N, a and t.',
      wrong: th ? 'ตรวจตำแหน่งดู: P คือ 0, y คือ 1, N คือ 2 การตัดหยุดก่อนตำแหน่ง 5' : 'Check positions: P is 0, y is 1, N is 2. The slice stops before 5.',
    },
    {
      id: 'exam', mode: 'one',
      scene: 'print("Hello".lower().capitalize())', result: 'Hello',
      tiles: [tile('a', 'Hello'), tile('b', 'hello'), tile('c', 'HELLO'), tile('d', 'Runtime Error')],
      answer: ['a'],
      ask: th ? 'ข้อสอบจริง: "Hello".lower().capitalize() พิมพ์อะไรออกมา' : 'Real exam: what does "Hello".lower().capitalize() print?',
      right: th ? 'Hello! lower() ทำให้เป็น "hello" แล้ว capitalize() ทำให้ตัวแรกเป็นตัวพิมพ์ใหญ่' : 'Hello! lower() makes "hello", then capitalize() capitalizes the first letter.',
      wrong: th ? 'ลองดูใหม่: lower() ทำให้ตัวเล็กทั้งหมด แล้ว capitalize() เปลี่ยนตัว H เป็นตัวใหญ่' : 'Look again: lower() makes all letters small, then capitalize() capitalizes the H.',
      locked: !examOpen, lockLine: lock(th),
    },
  ];
}

// hkico-py2-l1 · Crate loader ------------------------------------------------------------------------------------------
function crates(th: boolean, examOpen: boolean): PlayRound[] {
  const tile = (id: string, label: string) => ({ id, label, name: label });
  return [
    {
      id: 'indexing', mode: 'one',
      scene: 'nums = [8, 16, 24, 32]\nprint(nums[1], nums[-1], len(nums))', result: '16 32 4',
      tiles: [tile('a', '16 32 4'), tile('b', '8 32 4'), tile('c', '16 24 4'), tile('d', '16 32 3')],
      answer: ['a'],
      ask: th ? 'เลือกผลลัพธ์ของ nums[1], nums[-1] และ len(nums)' : 'Pick the output for nums[1], nums[-1] and len(nums).',
      right: th ? 'เป๊ะเลย! ตำแหน่งเริ่มจาก 0, -1 คือตัวสุดท้าย และ len คือ 4' : 'Spot on! Positions start at 0, -1 is the last item, and len is 4.',
      wrong: th ? 'จำไว้ว่า nums[0] คือ 8 ดังนั้น nums[1] คือ 16 ส่วน nums[-1] คือ 32' : 'Remember: nums[0] is 8, so nums[1] is 16. nums[-1] is 32.',
    },
    {
      id: 'insert-pop', mode: 'order',
      scene: 'items = ["box"]\nitems.append("oar")\nitems.insert(1, "net")\nprint(items)', result: '["box", "net", "oar"]',
      tiles: [tile('box', '"box"'), tile('net', '"net"'), tile('oar', '"oar"')],
      answer: ['box', 'net', 'oar'],
      ask: th ? 'แตะลังเรียงตามลำดับสุดท้ายที่อยู่ในลิสต์' : 'Tap the crates in the order they end up in the list.',
      right: th ? 'เยี่ยม! insert(1, "net") แทรก net อยู่ระหว่าง box กับ oar' : 'Great! insert(1, "net") put net between box and oar.',
      wrong: th ? 'ลองดูใหม่: append เพิ่ม oar ที่ท้าย แล้ว insert(1) แทรก net ที่ตำแหน่ง 1' : 'Look again: append added oar at the end, then insert(1) placed net at position 1.',
    },
    {
      id: 'exam', mode: 'one',
      scene: 'sampleList = ["Jon", "Kelly", "Jessa"]\nsampleList.append(2, "Scott")\nprint(sampleList)', result: 'TypeError',
      tiles: [tile('a', 'TypeError'), tile('b', '["Jon", "Kelly", "Scott", "Jessa"]'), tile('c', '["Jon", "Kelly", "Jessa", "Scott"]'), tile('d', '["Jon", "Scott", "Kelly", "Jessa"]')],
      answer: ['a'],
      ask: th ? 'ข้อสอบจริง: เกิดอะไรขึ้นเมื่อรัน append(2, "Scott")' : 'Real exam: what happens when append(2, "Scott") runs?',
      right: th ? 'TypeError! append รับได้แค่ 1 อาร์กิวเมนต์ ถ้าจะแทรกตามตำแหน่งต้องใช้ insert' : 'TypeError! append takes only 1 argument; insert takes 2.',
      wrong: th ? 'ระวัง! append รับได้แค่ค่าเดียวเพื่อต่อท้าย การใส่ 2 ค่าทำให้เกิด TypeError' : 'Watch out! append only takes 1 value to add at the end. Giving 2 causes a TypeError.',
      locked: !examOpen, lockLine: lock(th),
    },
  ];
}

// hkico-py2-l2 · Crate sorter ------------------------------------------------------------------------------------------
function sorter(th: boolean, examOpen: boolean): PlayRound[] {
  const bins = [
    { id: 'inplace', label: th ? 'เปลี่ยนในลิสต์เดิม (.sort)' : 'in-place (.sort)' },
    { id: 'newlist', label: th ? 'สร้างลิสต์ใหม่ (sorted)' : 'new list (sorted)' },
  ];
  const tile = (id: string, label: string) => ({ id, label, name: label });
  return [
    {
      id: 'sort-vs-sorted', mode: 'sort', bins,
      scene: 'p = [3, 1, 2]\nq = [2, 3, 1]\nprint(p.sort(), sorted(q))', result: 'None [1, 2, 3]',
      tiles: [tile('a', 'p.sort()'), tile('b', 'sorted(q)'), tile('c', 'p.reverse()')],
      answer: ['inplace', 'newlist', 'inplace'],
      ask: th ? 'แยกแต่ละคำสั่งว่าเปลี่ยนค่าในลิสต์เดิม (ได้ None) หรือสร้างลิสต์ใหม่' : 'Sort each into in-place change (returns None) vs new list.',
      right: th ? 'ถูกต้องเป๊ะ! p.sort() เปลี่ยนใน p โดยตรง ขณะที่ sorted(q) สร้างลิสต์ใหม่' : 'Exact! p.sort() changes p directly, while sorted(q) returns a fresh list.',
      wrong: th ? 'ตรวจให้ดี: เมธอด .sort() แก้ไขที่เดิม ส่วนฟังก์ชัน sorted() จะสร้างลิสต์ใหม่' : 'Check carefully: methods like .sort() modify in-place; sorted() creates a new list.',
    },
    {
      id: 'alias', mode: 'one',
      scene: 'x = [6, 2]\ny = x\ny.append(9)\nprint(x)', result: '[6, 2, 9]',
      tiles: [tile('a', '[6, 2, 9]'), tile('b', '[6, 2]'), tile('c', 'None'), tile('d', 'Error')],
      answer: ['a'],
      ask: th ? 'y = x ชี้ไปที่ลิสต์เดียวกัน print(x) จะได้อะไร' : 'y = x links to the same list. What does print(x) output?',
      right: th ? 'ใช่แล้ว! y กับ x คือลิสต์เดียวกัน การเพิ่มใน y จึงทำให้ x เปลี่ยนด้วย' : 'Yes! y and x are the very same list, so appending to y changes x too.',
      wrong: th ? 'ระวังกับดักลิสต์เดียวกัน: y = x ไม่ได้ทำสำเนา ทั้งสองตัวแปรชี้ไปที่ลิสต์เดียวกัน' : 'Watch the alias trap: y = x does not copy; both variables point to the same list.',
    },
    {
      id: 'exam', mode: 'one',
      scene: 'list1 = [1, 3]\nlist2 = list1\nlist1[0] = 4\nprint(list2)', result: '[4, 3]',
      tiles: [tile('a', '[4, 3]'), tile('b', '[1, 3]'), tile('c', '[1, 4]'), tile('d', '[4, 1, 3]')],
      answer: ['a'],
      ask: th ? 'ข้อสอบจริง: list1[0] = 4 เปลี่ยนค่าใน list1 แล้ว print(list2) จะแสดงอะไร' : 'Real exam: list1[0] = 4 changes list1. What does print(list2) show?',
      right: th ? '[4, 3]! list2 กับ list1 ชี้ไปที่ลิสต์เดียวกัน list2[0] จึงเปลี่ยนเป็น 4' : '[4, 3]! list2 and list1 share the same list, so list2[0] changed to 4.',
      wrong: th ? 'กับดักลิสต์เดียวกัน: list2 ชี้ไปที่ list1 การเปลี่ยน list1[0] จึงกระทบ list2 ด้วย' : 'The alias trap: list2 points to list1, so changing list1[0] changes list2[0] too.',
      locked: !examOpen, lockLine: lock(th),
    },
  ];
}

// hkico-py2-l3 · Bundles and badges ------------------------------------------------------------------------------------
function bundles(th: boolean, examOpen: boolean): PlayRound[] {
  const bins = [
    { id: 'tuple', label: th ? 'ทูเพิล (tuple)' : 'tuple ()' },
    { id: 'set', label: th ? 'เซต (set)' : 'set {}' },
  ];
  const tile = (id: string, label: string) => ({ id, label, name: label });
  return [
    {
      id: 'types', mode: 'sort', bins,
      scene: 't = (1, 2, 3)\ns = {1, 2, 3}\nprint(type(t).__name__, type(s).__name__)', result: 'tuple set',
      tiles: [tile('a', '(1, 2, 3)'), tile('b', '{1, 2, 3}'), tile('c', 'set("noon")'), tile('d', '(42,)')],
      answer: ['tuple', 'set', 'set', 'tuple'],
      ask: th ? 'แยกว่าค่าไหนคือทูเพิล และค่าไหนคือเซต' : 'Sort each value into tuple vs set.',
      right: th ? 'แยกถูกหมด! จุลภาคทำให้ (1, 2, 3) กับ (42,) เป็นทูเพิล ส่วน {1, 2, 3} กับ set("noon") เป็นเซต' : 'All sorted! Commas make (1, 2, 3) and (42,) tuples. {1, 2, 3} and set("noon") are sets.',
      wrong: th ? 'ดูจุลภาคให้ดี: (42,) เป็นทูเพิล แต่ (42) เป็นจำนวนเต็ม และ {} ที่ว่างเป็นดิกชันนารี ไม่ใช่เซต' : 'Watch the comma: (42,) is a tuple, but (42) is an int. Empty {} is a dictionary, not a set.',
    },
    {
      id: 'comma-trap', mode: 'one',
      scene: 'x = (5)\ny = (5,)\nprint(x * 2, y * 2)', result: '10 (5, 5)',
      tiles: [tile('a', '10 (5, 5)'), tile('b', '(10) (10, 10)'), tile('c', '(5, 5) (5, 5)'), tile('d', '10 10')],
      answer: ['a'],
      ask: th ? '(5) คือจำนวนเต็ม แต่ (5,) คือทูเพิล การคูณแต่ละตัวด้วย 2 จะได้อะไร' : '(5) is an int, but (5,) is a tuple. What does multiplying each by 2 give?',
      right: th ? 'ถูกต้อง! (5) * 2 คือ 5 * 2 = 10 ส่วน (5,) * 2 ทำซ้ำทูเพิลเป็น (5, 5)' : 'Exactly! (5) * 2 is 5 * 2 = 10; (5,) * 2 repeats the tuple to (5, 5).',
      wrong: th ? 'ระวังจุลภาค: ถ้าไม่มีจุลภาค (5) คือเลข 5 ธรรมดา ส่วน (5,) จึงจะเป็นทูเพิล' : 'Watch the comma: without a comma, (5) is just the number 5. (5,) is a tuple.',
    },
    {
      id: 'exam', mode: 'one',
      scene: 'z = set("abc")\nz.add("san")\nz.update(set(["p", "q"]))\nprint(len(z))', result: '6',
      tiles: [tile('a', '6'), tile('b', '4'), tile('c', '8'), tile('d', 'TypeError')],
      answer: ['a'],
      ask: th ? 'ข้อสอบจริง: ในเซต z มีสมาชิกไม่ซ้ำกันกี่ตัวหลัง add("san") และ update(["p", "q"])' : 'Real exam: how many unique items are in set z after add("san") and update(["p", "q"])?',
      right: th ? '6 ตัว! "a", "b", "c" (3 ตัว), "san" เพิ่มเป็นคำเดียว (+1), และ "p", "q" (+2) รวมเป็น 6' : '6! "a", "b", "c" (3), "san" added as one word (+1), and "p", "q" (+2) = 6.',
      wrong: th ? 'สังเกต: add("san") เพิ่มข้อความ "san" ทั้งก้อนเป็น 1 สมาชิก จึงได้ 3 + 1 + 2 = 6' : 'Notice: add("san") adds the whole string "san" as 1 item, so 3 + 1 + 2 = 6.',
      locked: !examOpen, lockLine: lock(th),
    },
  ];
}

// hkico-py2-l4 · Supply shelf ------------------------------------------------------------------------------------------
function shelf(th: boolean, examOpen: boolean): PlayRound[] {
  const tile = (id: string, label: string) => ({ id, label, name: label });
  return [
    {
      id: 'in-keys', mode: 'one',
      scene: 'd = {"rope": 3, "net": 5}\nprint("net" in d, 5 in d)', result: 'True False',
      tiles: [tile('a', 'True False'), tile('b', 'True True'), tile('c', 'False True'), tile('d', 'False False')],
      answer: ['a'],
      ask: th ? '"in" ตรวจที่คีย์ (key) ไม่ใช่ค่า (value)! โค้ดนี้พิมพ์อะไร' : '"in" checks keys, not values! What does the check print?',
      right: th ? 'True False! "net" เป็นคีย์ แต่ 5 เป็นค่า 5 in d จึงได้ False' : 'True False! "net" is a key, but 5 is a value, so 5 in d is False.',
      wrong: th ? 'ตัวดำเนินการ "in" ใช้ตรวจว่ามีคีย์นั้นอยู่ในดิกชันนารีหรือไม่ ไม่ได้ตรวจที่ค่า' : 'The "in" operator checks whether a key exists in the dictionary, not its values.',
    },
    {
      id: 'sorted-keys', mode: 'order',
      scene: 'd = {"oar": 2, "map": 7, "box": 1}\nprint(sorted(d))', result: '["box", "map", "oar"]',
      tiles: [tile('box', '"box"'), tile('map', '"map"'), tile('oar', '"oar"')],
      answer: ['box', 'map', 'oar'],
      ask: th ? 'sorted(d) เรียงคีย์ตามลำดับตัวอักษร แตะคีย์เรียงตามลำดับ' : 'sorted(d) sorts keys alphabetically. Tap the keys in order.',
      right: th ? 'ยอดเยี่ยม! "box", "map", "oar" เรียงตามลำดับพยัญชนะ A-Z' : 'Perfect! "box", "map", "oar" are in alphabetical order.',
      wrong: th ? 'เรียงตามตัวอักษร: "box" (b) มาก่อน ตามด้วย "map" (m) แล้วจึง "oar" (o)' : 'Alphabetical order: "box" (b), "map" (m), "oar" (o).',
    },
    {
      id: 'exam', mode: 'order',
      scene: 'a = {"B": 5, "A": 9, "C": 7}\nprint(sorted(a))', result: '["A", "B", "C"]',
      tiles: [tile('A', '"A"'), tile('B', '"B"'), tile('C', '"C"')],
      answer: ['A', 'B', 'C'],
      ask: th ? 'ข้อสอบจริง: sorted(a) แสดงผลลัพธ์อย่างไรสำหรับ {"B": 5, "A": 9, "C": 7}' : 'Real exam: what does sorted(a) output for {"B": 5, "A": 9, "C": 7}?',
      right: th ? '["A", "B", "C"]! sorted(dict) ส่งคืนลิสต์ของคีย์ที่เรียงลำดับแล้ว' : '["A", "B", "C"]! sorted(dict) returns the sorted list of keys.',
      wrong: th ? 'sorted(a) เรียงตามคีย์ตัวอักษร ได้เป็น ["A", "B", "C"]' : 'sorted(a) iterates over keys, giving ["A", "B", "C"].',
      locked: !examOpen, lockLine: lock(th),
    },
  ];
}

const games: Record<TentGame, { rounds: (th: boolean, examOpen: boolean) => PlayRound[]; copy: (th: boolean) => PlayCopy; picture?: string }> = {
  desk: {
    rounds: desk,
    copy: (th) => base(th, th ? { title: 'โต๊ะสอบที่แคมป์', go: 'ตรวจ', looking: 'กำลังตรวจ…' } : { title: 'Exam desk', go: 'Check', looking: 'Checking…' }),
  },
  crates: {
    rounds: crates,
    copy: (th) => base(th, th ? { title: 'คนขนลัง', go: 'จัดลัง', looking: 'กำลังจัดลัง…' } : { title: 'Crate loader', go: 'Load', looking: 'Loading…' }),
  },
  sorter: {
    rounds: sorter,
    copy: (th) => base(th, th ? { title: 'คนคัดแยกแถวลัง', go: 'จัดเรียง', looking: 'กำลังจัดเรียง…' } : { title: 'Crate sorter', go: 'Sort', looking: 'Sorting…' }),
  },
  bundles: {
    rounds: bundles,
    copy: (th) => base(th, th ? { title: 'มัดของและตราสัญลักษณ์', go: 'ตรวจสอบ', looking: 'กำลังตรวจสอบ…' } : { title: 'Bundles and badges', go: 'Seal', looking: 'Sealing…' }),
  },
  shelf: {
    rounds: shelf,
    copy: (th) => base(th, th ? { title: 'ชั้นวางเสบียง', go: 'ตรวจชั้น', looking: 'กำลังตรวจชั้น…' } : { title: 'Supply shelf', go: 'Check shelf', looking: 'Checking…' }),
  },
};

export function tentRounds(game: TentGame, locale: Locale, examOpen: boolean): PlayRound[] {
  return games[game].rounds(locale === 'th', examOpen);
}

export function tentCopy(game: TentGame, locale: Locale): PlayCopy {
  return games[game].copy(locale === 'th');
}

export function tentPicture(game: TentGame): string | undefined {
  return games[game].picture;
}
