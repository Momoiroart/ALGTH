// The sand-boat yard games: one small game per lesson of HKICO Python module 5 (P2 / G4, Owner 19 Nov 21:12
// "All 30, in batches of 5": each lesson its own game, real play, Pong reacts to right and wrong, rounds).
// They play in the kit's PlayGame frame.
//   hkico-py5-l4:    special   Name plates and parts (__str__, __eq__, __add__ operator overloading)
//   hkico-py5-l5:    ferry     Passenger boats (inheritance, super(), method overriding)
//   hkico-py5-final: yardExam  Sand-boat yard exam (OOP review: private attribute mangling, class attributes, isinstance)
// Note: hkico-py5-l3 uses 'lookup' (Logbook first, logbookFirst.ts).
// Rounds 1-2 use the game's own values: none of them is a value, an expression or an answer of a lesson step (yard.test.ts
// checks this against each lesson's programs). Round 3 is the lesson's own HKICO challenge, so it stays locked until the
// Challenge is answered right or its answer shown: the game never gives the exam answer away. Every value was run in
// CPython 3. Coins are the game's own; XP is written only by complete_lesson.
import type { PlayCopy, PlayRound } from '@algorithmics/ui';

type Locale = 'en' | 'th';
export type YardGame = 'special' | 'ferry' | 'yardExam';
export const yardGames: readonly YardGame[] = ['special', 'ferry', 'yardExam'];

export function isYardGame(game: unknown): game is YardGame {
  return typeof game === 'string' && (yardGames as readonly string[]).includes(game);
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

// hkico-py5-l4 · Name plates and parts ----------------------------------------------------------------------------------
function special(th: boolean, examOpen: boolean): PlayRound[] {
  const tile = (id: string, label: string) => ({ id, label, name: label });
  return [
    {
      id: 'str-plate', mode: 'one',
      scene: 'class Tag:\n    def __init__(self, text):\n        self.text = text\n    def __str__(self):\n        return "Tag: " + self.text\n\nprint(Tag("Cargo"))', result: 'Tag: Cargo',
      tiles: [tile('a', 'Tag: Cargo'), tile('b', 'Cargo'), tile('c', '<Tag object>'), tile('d', 'Tag')],
      answer: ['a'],
      ask: th ? '__str__ กำหนดข้อความเมื่อ print ออบเจกต์ ได้ผลลัพธ์อะไร' : '__str__ defines the string for print. What is printed?',
      right: th ? 'Tag: Cargo! __str__ ส่ง "Tag: Cargo" ให้คำสั่ง print' : 'Tag: Cargo! __str__ returns "Tag: Cargo" to print.',
      wrong: th ? 'เมื่อพิมพ์ออบเจกต์ Python จะเรียก __str__ และได้ข้อความ "Tag: Cargo"' : 'Printing the object invokes __str__, outputting "Tag: Cargo".',
    },
    {
      id: 'eq-parts', mode: 'one',
      scene: 'class Part:\n    def __init__(self, size):\n        self.size = size\n    def __eq__(self, other):\n        return self.size == other.size\n\nprint(Part(10) == Part(10), Part(10) == Part(20))', result: 'True False',
      tiles: [tile('a', 'True False'), tile('b', 'False False'), tile('c', 'True True'), tile('d', 'Error')],
      answer: ['a'],
      ask: th ? '__eq__ เปรียบเทียบที่ค่า self.size ผลการตรวจคืออะไร' : '__eq__ compares self.size. What does the comparison print?',
      right: th ? 'True False! ขนาดเท่ากันได้ True, ขนาดต่างกันได้ False' : 'True False! Same size is True; different size is False.',
      wrong: th ? '__eq__ ตรวจความเท่ากันของ size: 10 == 10 เป็น True, 10 == 20 เป็น False' : '__eq__ checks size: 10 == 10 is True, 10 == 20 is False.',
    },
    {
      id: 'exam', mode: 'one',
      scene: 'class Hello:\n    def __init__(self, a, b):\n        self.a = a\n        self.b = b\n    def __str__(self):\n        return "Hello (%d, %d)" % (self.a, self.b)\n    def __add__(self, other):\n        return Hello(self.a + other.a, self.b + other.b)\n\nv1 = Hello(2, 10)\nv2 = Hello(5, -2)\nprint(v1 + v2)', result: 'Hello (7, 8)',
      tiles: [tile('a', 'Hello (7, 8)'), tile('b', 'Hello (2, 10)'), tile('c', 'Hello (5, -2)'), tile('d', 'Hello (7, 12)')],
      answer: ['a'],
      ask: th ? 'ข้อสอบจริง: v1 + v2 เรียก __add__ และพิมพ์ด้วย __str__ ได้ข้อความใด' : 'Real exam: v1 + v2 calls __add__ and prints with __str__. What shows?',
      right: th ? 'Hello (7, 8)! 2+5=7 และ 10+(-2)=8 พิมพ์เป็น Hello (7, 8)' : 'Hello (7, 8)! 2+5=7 and 10+(-2)=8, formatted as Hello (7, 8).',
      wrong: th ? '__add__ บวกพิกัด (2+5, 10-2) ได้ (7, 8) และ __str__ จัดรูปแบบเป็น Hello (7, 8)' : '__add__ adds coordinates: (2+5, 10-2) = (7, 8), formatted by __str__.',
      locked: !examOpen, lockLine: lock(th),
    },
  ];
}

// hkico-py5-l5 · Passenger boats ----------------------------------------------------------------------------------------
function ferry(th: boolean, examOpen: boolean): PlayRound[] {
  const tile = (id: string, label: string) => ({ id, label, name: label });
  return [
    {
      id: 'inherit-method', mode: 'one',
      scene: 'class Craft:\n    def bell(self):\n        return "ding"\n\nclass Ferry(Craft):\n    pass\n\nprint(Ferry().bell())', result: 'ding',
      tiles: [tile('a', 'ding'), tile('b', 'Ferry'), tile('c', 'Craft'), tile('d', 'AttributeError')],
      answer: ['a'],
      ask: th ? 'คลาสลูก Ferry สืบทอดเมธอด bell() จากคลาสแม่ Craft ได้ผลลัพธ์อะไร' : 'Subclass Ferry inherits bell() from parent Craft. What prints?',
      right: th ? 'ding! Ferry เรียกใช้เมธอด bell() ที่สืบทอดมาได้ทันที' : 'ding! Ferry can directly use the inherited bell() method.',
      wrong: th ? 'Ferry สืบทอดทุกอย่างจาก Craft การเรียก Ferry().bell() จึงได้ "ding"' : 'Ferry inherits from Craft, so Ferry().bell() returns "ding".',
    },
    {
      id: 'override-method', mode: 'one',
      scene: 'class Craft:\n    def chime(self):\n        return "beep"\n\nclass Barge(Craft):\n    def chime(self):\n        return "honk"\n\nprint(Barge().chime())', result: 'honk',
      tiles: [tile('a', 'honk'), tile('b', 'beep'), tile('c', 'beep honk'), tile('d', 'None')],
      answer: ['a'],
      ask: th ? 'คลาสลูก Barge นิยาม chime() ทับของคลาสแม่ (override) จะได้ยินเสียงอะไร' : 'Subclass Barge overrides parent chime(). What sound is returned?',
      right: th ? 'honk! เมธอดของคลาสลูกจะทำงานแทนที่คลาสแม่' : 'honk! The subclass method overrides the parent method.',
      wrong: th ? 'Barge เขียนทับ chime() ด้วย "honk" ดังนั้น Barge().chime() จึงได้ "honk"' : 'Barge overrides chime() to return "honk", which takes precedence.',
    },
    {
      id: 'exam', mode: 'one',
      scene: 'class A:\n    def __init__(self, x):\n        self.x = x\n    def count(self, x):\n        self.x = self.x + 1\nclass B(A):\n    def __init__(self, y=0):\n        A.__init__(self, 3)\n        self.y = y\n    def count(self):\n        self.y += 1\ndef main():\n    obj = B()\n    obj.count()\n    print(obj.x, obj.y)\nmain()', result: '3 1',
      tiles: [tile('a', '3 1'), tile('b', '4 1'), tile('c', '3 0'), tile('d', '4 0')],
      answer: ['a'],
      ask: th ? 'ข้อสอบจริง: obj.count() เรียกของคลาส B ซึ่งเพิ่มเฉพาะ y ค่าของ x และ y คืออะไร' : 'Real exam: obj.count() calls B.count(), which increments y. What are x and y?',
      right: th ? '3 1! A.__init__ ตั้ง x=3, obj.count() เรียก B.count() เพิ่ม y เป็น 1 ส่วน x คงเดิม' : '3 1! A.__init__ sets x=3; B.count() increments y to 1; x stays 3.',
      wrong: th ? 'obj.count() เรียก B.count() ซึ่งเพิ่มแค่ self.y! self.x ยังคงเป็น 3 เหมือนเดิม' : 'obj.count() executes B.count() which only increments y, leaving x at 3.',
      locked: !examOpen, lockLine: lock(th),
    },
  ];
}

// hkico-py5-final · Sand-boat yard exam ---------------------------------------------------------------------------------
function yardExam(th: boolean, examOpen: boolean): PlayRound[] {
  const tile = (id: string, label: string) => ({ id, label, name: label });
  return [
    {
      id: 'isinstance-check', mode: 'one',
      scene: 'class Vessel: pass\nclass Ferry(Vessel): pass\n\nf = Ferry()\nprint(isinstance(f, Vessel), issubclass(Ferry, Vessel))', result: 'True True',
      tiles: [tile('a', 'True True'), tile('b', 'True False'), tile('c', 'False True'), tile('d', 'False False')],
      answer: ['a'],
      ask: th ? 'f เป็นอินสแตนซ์ของ Vessel หรือไม่ และ Ferry เป็นคลาสลูกของ Vessel ไหม' : 'Is f an instance of Vessel, and is Ferry a subclass of Vessel?',
      right: th ? 'True True! f สืบทอดจาก Vessel และ Ferry เป็นคลาสลูกจริง' : 'True True! f inherits from Vessel, and Ferry is a subclass.',
      wrong: th ? 'ทั้งคู่เป็น True: ออบเจกต์ของคลาสลูกถือเป็นอินสแตนซ์ของคลาสแม่ด้วย' : 'Both are True: subclass instances are also instances of the parent class.',
    },
    {
      id: 'class-vs-instance-attr', mode: 'one',
      scene: 'class Gear:\n    power = 100\n\ng1 = Gear()\ng2 = Gear()\ng1.power = 50\nprint(g1.power, g2.power)', result: '50 100',
      tiles: [tile('a', '50 100'), tile('b', '50 50'), tile('c', '100 100'), tile('d', '100 50')],
      answer: ['a'],
      ask: th ? 'g1.power = 50 เปลี่ยนเฉพาะใน g1 ค่า g2.power ยังดึงจากคลาสเป็นเท่าไร' : 'g1.power = 50 is local to g1. What does g2.power evaluate to?',
      right: th ? '50 100! g1 มี power ของตัวเองเป็น 50 ส่วน g2 ยังใช้ 100 ของคลาส' : '50 100! g1 gets its own power=50; g2 uses class power=100.',
      wrong: th ? 'การกำหนด g1.power สร้างแอตทริบิวต์เฉพาะตัวของ g1 ไม่กระทบ g2' : 'Setting g1.power creates an instance attribute on g1; g2 still uses class power.',
    },
    {
      id: 'exam', mode: 'one',
      scene: 'class A:\n    def __init__(self):\n        self.__i = 1\n        self.j = 5\n    def display(self):\n        print(self.__i, self.j)\nclass B(A):\n    def __init__(self):\n        super().__init__()\n        self.__i = 2\n        self.j = 7\nc = B()\nc.display()', result: '1 7',
      tiles: [tile('a', '1 7'), tile('b', '2 7'), tile('c', '1 5'), tile('d', '2 5')],
      answer: ['a'],
      ask: th ? 'ข้อสอบจริง: กับดักแอตทริบิวต์ส่วนตัว __i! c.display() ของคลาส A จะพิมพ์ค่าใด' : 'Real exam: private attribute mangling __i! What does c.display() print?',
      right: th ? '1 7! __i ในคลาส A ถูกแปลงเป็น _A__i จึงได้ 1 ส่วน j ถูกแก้เป็น 7' : '1 7! __i in class A is mangled to _A__i (1); public j is updated to 7.',
      wrong: th ? 'กับดัก name mangling: __i ใน A คือ _A__i (ค่า 1) ไม่โดนแทนที่ด้วย __i ของ B! ได้ 1 7' : 'Name mangling trap: __i in A is _A__i (1), not overwritten by B._B__i; j is 7.',
      locked: !examOpen, lockLine: lock(th),
    },
  ];
}

const games: Record<YardGame, { rounds: (th: boolean, examOpen: boolean) => PlayRound[]; copy: (th: boolean) => PlayCopy; picture?: string }> = {
  special: {
    rounds: special,
    copy: (th) => base(th, th ? { title: 'ป้ายชื่อและชิ้นส่วน', go: 'ติดป้าย', looking: 'กำลังติดป้าย…' } : { title: 'Name plates & parts', go: 'Mount plate', looking: 'Mounting…' }),
  },
  ferry: {
    rounds: ferry,
    copy: (th) => base(th, th ? { title: 'เรือโดยสาร', go: 'ปล่อยเรือ', looking: 'กำลังปล่อยเรือ…' } : { title: 'Passenger boats', go: 'Launch ferry', looking: 'Launching…' }),
  },
  yardExam: {
    rounds: yardExam,
    copy: (th) => base(th, th ? { title: 'สอบเรื่องคลาสที่อู่เรือทราย', go: 'ส่งกระดาษ', looking: 'กำลังตรวจ…' } : { title: 'Sand-boat yard exam', go: 'Hand in', looking: 'Checking…' }),
  },
};

export function yardRounds(game: YardGame, locale: Locale, examOpen: boolean): PlayRound[] {
  return games[game].rounds(locale === 'th', examOpen);
}

export function yardCopy(game: YardGame, locale: Locale): PlayCopy {
  return games[game].copy(locale === 'th');
}

export function yardPicture(game: YardGame): string | undefined {
  return games[game].picture;
}
