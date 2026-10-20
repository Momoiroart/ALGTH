// HKICO PY5 L5: Inheritance and super() (HKICO Python module 5, classes and objects; the Owner-approved
// module 5 plan). Our own HKICO-style steps with 5 cards (A-E), fix and write code steps, and the challenge on
// HKICO Final Round 2024-2025 (Python), question 15 with its code and 5 choices as printed.
// Recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/hkico-py5-l5.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoPy5L5: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-py5-l5',
  module: 'hkico-py-classes',
  order: 5,
  time: 20,
  language: 'python',
  title: { en: 'Inheritance and super()', th: 'การสืบทอดคลาสและ super()' },
  story: {
    en: 'A ferry is a boat with seats; a barge is a boat that carries more. Wun writes their blueprints on top of the boat blueprint, keeping what a boat does and changing only what is new.',
    th: 'เรือข้ามฟากคือเรือที่มีที่นั่ง เรือบรรทุกคือเรือที่บรรทุกได้มากกว่า วุ่นเขียนพิมพ์เขียวของเรือทั้งสองต่อจากพิมพ์เขียวเรือ เก็บสิ่งที่เรือทำได้ไว้ และเปลี่ยนเฉพาะส่วนที่ใหม่',
  },
  steps: [
    {
      id: 'predict',
      phase: 'predict',
      program: 'predict',
      points: 0,
      prompt: {
        en: 'Have a guess, this one has no points. What is the output of the following code? Pick 1, then press \'Check\'.',
        th: 'ลองทายดูก่อน ข้อนี้ไม่คิดคะแนน What is the output of the following code? {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'None', th: 'None' },
            note: { en: 'horn returns \'toot\', and a Ferry uses Boat\'s horn.', th: 'horn ส่ง \'toot\' กลับมา และ Ferry ใช้ horn ของ Boat' },
          },
          {
            id: 'b',
            text: { en: 'toot', th: 'toot' },
            note: {
              en: 'Ferry(Boat) gets every method of Boat. Ferry has no horn of its own, so f.horn() runs Boat\'s horn: toot.',
              th: 'Ferry(Boat) ได้ทุกเมธอดของ Boat และ Ferry ไม่มี horn ของตัวเอง f.horn() จึงเรียก horn ของ Boat ได้ toot',
            },
          },
          { id: 'c', text: { en: 'Ferry', th: 'Ferry' }, note: { en: 'print shows what horn returns, not the class name.', th: 'print แสดงค่าที่ horn ส่งกลับมา ไม่ใช่ชื่อคลาส' } },
          {
            id: 'd',
            text: { en: 'pass', th: 'pass' },
            note: { en: 'pass only means "nothing more here"; it is not printed.', th: 'pass แค่หมายถึง "ไม่มีอะไรเพิ่ม" และไม่ได้ถูกพิมพ์' },
          },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'Python can run this program without an error.', th: 'Python รันโปรแกรมนี้ได้โดยไม่มีข้อผิดพลาด' } },
        ],
      },
    },
    {
      id: 'ferry',
      phase: 'learn',
      program: 'ferry',
      runner: 'ferry',
      points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'The runner steps the lines at the bottom. When an object is made, super().__init__(name) runs the parent\'s __init__ first; when info() is called, the child\'s own info wins if it has one.',
        th: 'ตัวรันเดินทีละบรรทัดด้านล่าง ตอนสร้างออบเจกต์ super().__init__(name) จะเรียก __init__ ของคลาสแม่ก่อน และตอนเรียก info() ถ้าคลาสลูกมี info ของตัวเอง ก็ใช้ของคลาสลูก',
        math: [{ en: 'Python looks for a method on the object\'s own class first, then on the parent', th: 'Python หาเมธอดที่คลาสของออบเจกต์เองก่อน แล้วจึงหาที่คลาสแม่' }],
      },
      ask: {
        kind: 'choice',
        mode: 'true',
        many: true,
        count: 2,
        options: [
          {
            id: 'a',
            text: { en: 'super().__init__(name) runs Boat\'s __init__, which sets self.name.', th: 'super().__init__(name) เรียก __init__ ของ Boat ซึ่งตั้งค่า self.name' },
            note: {
              en: 'Ferry\'s __init__ hands name to the parent, and Boat\'s __init__ stores it on the ferry.',
              th: '__init__ ของ Ferry ส่ง name ให้คลาสแม่ แล้ว __init__ ของ Boat เก็บไว้ในเรือข้ามฟาก',
            },
          },
          {
            id: 'b',
            text: { en: 'Ferry\'s info replaces Boat\'s info for a Ferry.', th: 'info ของ Ferry ใช้แทน info ของ Boat สำหรับออบเจกต์ Ferry' },
            note: { en: 'A method with the same name in the child class overrides the parent one.', th: 'เมธอดชื่อเดียวกันในคลาสลูกใช้แทนเมธอดของคลาสแม่' },
          },
          {
            id: 'c',
            text: { en: 'The second line printed is Swan sails.', th: 'บรรทัดที่สองที่พิมพ์คือ Swan sails' },
            note: { en: 'The ferry runs Ferry\'s info: Swan carries 40.', th: 'เรือข้ามฟากเรียก info ของ Ferry จึงได้ Swan carries 40' },
          },
          {
            id: 'd',
            text: { en: 'A Ferry has no name, because Ferry\'s __init__ never writes self.name.', th: 'Ferry ไม่มี name เพราะ __init__ ของ Ferry ไม่เคยเขียน self.name' },
            note: { en: 'super().__init__(name) runs Boat\'s __init__, and that writes self.name.', th: 'super().__init__(name) เรียก __init__ ของ Boat และบรรทัดนั้นเขียน self.name' },
          },
        ],
      },
    },
    {
      id: 'override',
      phase: 'practise',
      program: 'override',
      points: 2,
      prompt: {
        en: 'Careful: leave is written in Boat, but the object is a Ship. What is the output of the following code? Pick 1, then press \'Check\'.',
        th: 'ระวัง leave เขียนไว้ใน Boat แต่ออบเจกต์เป็น Ship What is the output of the following code? {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Inside leave, self is the Ship object. Where does Python look first for self.horn?',
        th: 'ใน leave ตัว self คือออบเจกต์ Ship แล้ว Python หา self.horn ที่ไหนก่อน',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'toot, bye', th: 'toot, bye' },
            note: {
              en: 'That is Boat().leave(). For a Ship, self.horn() finds Ship\'s own horn first.',
              th: 'นั่นคือ Boat().leave() แต่สำหรับ Ship การเรียก self.horn() เจอ horn ของ Ship ก่อน',
            },
          },
          { id: 'b', text: { en: 'HONK', th: 'HONK' }, note: { en: 'leave adds \', bye\' after the horn.', th: 'leave ต่อ \', bye\' ไว้หลังเสียงแตร' } },
          {
            id: 'c',
            text: { en: 'toot', th: 'toot' },
            note: { en: 'Ship\'s horn overrides Boat\'s, and leave adds \', bye\' too.', th: 'horn ของ Ship ใช้แทนของ Boat และ leave ยังต่อ \', bye\' ด้วย' },
          },
          {
            id: 'd',
            text: { en: 'HONK, bye', th: 'HONK, bye' },
            note: {
              en: 'Ship has no leave, so Boat\'s leave runs with self = the Ship; self.horn() finds Ship\'s horn, HONK, and \', bye\' is added.',
              th: 'Ship ไม่มี leave จึงเรียก leave ของ Boat โดย self คือ Ship แล้ว self.horn() เจอ horn ของ Ship คือ HONK และต่อ \', bye\'',
            },
          },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'Python can run this program without an error.', th: 'Python รันโปรแกรมนี้ได้โดยไม่มีข้อผิดพลาด' } },
        ],
      },
    },
    {
      id: 'barge',
      phase: 'practise',
      program: 'barge',
      points: 2,
      prompt: {
        en: 'What is the output of the following code? Pick 1, then press \'Check\'.',
        th: 'What is the output of the following code? {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Follow Barge(): which __init__ runs first, and what does the next line do to load? Is a Barge also a Boat?',
        th: 'ไล่ Barge(): __init__ ตัวไหนทำงานก่อน แล้วบรรทัดถัดไปทำอะไรกับ load และ Barge เป็น Boat ด้วยไหม',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '10 True', th: '10 True' },
            note: {
              en: 'super().__init__() sets load = 1, then Barge makes it 1 * 10 = 10. A Barge is a child of Boat, so isinstance gives True.',
              th: 'super().__init__() ตั้ง load = 1 แล้ว Barge ทำให้เป็น 1 * 10 = 10 และ Barge เป็นคลาสลูกของ Boat ดังนั้น isinstance ให้ True',
            },
          },
          {
            id: 'b',
            text: { en: '1 True', th: '1 True' },
            note: { en: 'Barge\'s __init__ goes on after super().__init__() and multiplies load by 10.', th: '__init__ ของ Barge ทำงานต่อหลัง super().__init__() และคูณ load ด้วย 10' },
          },
          {
            id: 'c',
            text: { en: '10 False', th: '10 False' },
            note: { en: 'Barge(Boat) makes every Barge a Boat too, so isinstance(b, Boat) is True.', th: 'Barge(Boat) ทำให้ Barge ทุกตัวเป็น Boat ด้วย isinstance(b, Boat) จึงเป็น True' },
          },
          { id: 'd', text: { en: '11 True', th: '11 True' }, note: { en: 'load is multiplied by 10, not added to.', th: 'load ถูกคูณด้วย 10 ไม่ได้บวก' } },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'Python can run this program without an error.', th: 'Python รันโปรแกรมนี้ได้โดยไม่มีข้อผิดพลาด' } },
        ],
      },
    },
    {
      id: 'fix',
      phase: 'fix',
      points: 5,
      prompt: {
        en: 'A Ferry is a Boat that also has seats. Read a name and the number of seats on two lines, make a Ferry, and print f.info(), which must show the name and the seats, like Swan has 40 seats. In the example we enter Swan and 40, so the screen should show Swan has 40 seats. Press \'Run\' first, fix the bugs, then press \'Check\'. Careful: there is more than one bug.',
        th: 'Ferry คือ Boat ที่มีที่นั่งด้วย รับชื่อและจำนวนที่นั่ง คนละบรรทัด สร้าง Ferry แล้วพิมพ์ f.info() ซึ่งต้องแสดงชื่อและจำนวนที่นั่ง เช่น Swan has 40 seats ในตัวอย่าง ป้อน Swan และ 40 จอจึงควรขึ้น Swan has 40 seats {learner} กด \'รัน\' ดูก่อน แก้บั๊กให้ถูก แล้วกด \'ตรวจคำตอบ\' ระวังนะ บั๊กมีมากกว่า 1 ที่',
      },
      hint: {
        en: 'Press \'Run\' and read the error: which __init__ ran, and did anything set self.name? Then compare the two method names letter by letter: Python names are case-sensitive.',
        th: 'กด \'รัน\' แล้วอ่านข้อผิดพลาด __init__ ตัวไหนทำงาน และมีอะไรตั้งค่า self.name ไหม แล้วเทียบชื่อเมธอดทั้งสองทีละตัวอักษร ชื่อใน Python แยกตัวพิมพ์เล็กพิมพ์ใหญ่',
      },
      ask: {
        kind: 'code',
        mode: 'fix',
        showHow: 'partial',
        starter: 'class Boat:\n    def __init__(self, name):\n        self.name = name\n    def info(self):\n        return self.name\n\nclass Ferry(Boat):\n    def __init__(self, name, seats):\n        self.seats = seats\n    def Info(self):\n        return self.name + \' has \' + str(self.seats) + \' seats\'\n\nf = Ferry(input(), int(input()))\nprint(f.info())\n',
        visibleCases: [{ id: 'case-1', input: ['Swan', '40'], expected: ['Swan has 40 seats'] }],
        skeleton: 'class Boat:\n    def __init__(self, name):\n        self.name = name\n    def info(self):\n        return self.name\n\nclass Ferry(Boat):\n    def __init__(self, name, seats):\n        # let Boat\'s __init__ store the name\n        ___.__init__(name)\n        self.seats = seats\n    # same name as Boat\'s method, so it overrides it\n    def ___(self):\n        return self.name + \' has \' + str(self.seats) + \' seats\'\n\nf = Ferry(input(), int(input()))\nprint(f.info())\n',
        skeletonTh: 'class Boat:\n    def __init__(self, name):\n        self.name = name\n    def info(self):\n        return self.name\n\nclass Ferry(Boat):\n    def __init__(self, name, seats):\n        # ให้ __init__ ของ Boat เก็บชื่อ\n        ___.__init__(name)\n        self.seats = seats\n    # ชื่อเดียวกับเมธอดของ Boat จึงใช้แทนกันได้\n    def ___(self):\n        return self.name + \' has \' + str(self.seats) + \' seats\'\n\nf = Ferry(input(), int(input()))\nprint(f.info())\n',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 5,
      prompt: {
        en: 'The starter has a class Rect with __init__(self, w, h) and area(). Write a class Square that is a child of Rect: its __init__(self, s) uses super() to set up a Rect that is s by s. Read a whole number s and print the square\'s area. In the example we enter 3, so the screen should show 9. Press \'Run\' to try it, then press \'Check\'.',
        th: 'โค้ดเริ่มต้นมีคลาส Rect ที่มี __init__(self, w, h) และ area() {learner} ช่วยเขียนคลาส Square ที่เป็นคลาสลูกของ Rect โดย __init__(self, s) ใช้ super() สร้าง Rect ขนาด s คูณ s รับจำนวนเต็ม s แล้วพิมพ์พื้นที่ของสี่เหลี่ยมจัตุรัส ในตัวอย่าง ป้อน 3 จอควรขึ้น 9 กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'A square is a rectangle whose width and height are the same, so Square only needs its own __init__: it hands s twice to Rect\'s __init__, and area comes from Rect.',
        th: 'สี่เหลี่ยมจัตุรัสคือสี่เหลี่ยมผืนผ้าที่กว้างและสูงเท่ากัน Square จึงต้องมีแค่ __init__ ของตัวเอง ซึ่งส่ง s 2 ครั้งให้ __init__ ของ Rect ส่วน area ได้มาจาก Rect',
        math: [{ en: 'area of a square = s × s', th: 'พื้นที่สี่เหลี่ยมจัตุรัส = s × s' }],
      },
      ask: {
        kind: 'code',
        mode: 'write',
        showHow: 'partial',
        starter: 'class Rect:\n    def __init__(self, w, h):\n        self.w = w\n        self.h = h\n    def area(self):\n        return self.w * self.h\n\n# write class Square(Rect): its __init__(self, s) sets up a Rect s by s\n\ns = int(input())\nsq = Square(s)\nprint(sq.area())\n',
        visibleCases: [{ id: 'case-1', input: ['3'], expected: ['9'] }],
        skeleton: 'class Rect:\n    def __init__(self, w, h):\n        self.w = w\n        self.h = h\n    def area(self):\n        return self.w * self.h\n\n# Square is a child of Rect\nclass Square(___):\n    def __init__(self, s):\n        # width and height are both s\n        super().__init__(___, ___)\n\ns = int(input())\nsq = Square(s)\nprint(sq.area())\n',
        skeletonTh: 'class Rect:\n    def __init__(self, w, h):\n        self.w = w\n        self.h = h\n    def area(self):\n        return self.w * self.h\n\n# Square เป็นคลาสลูกของ Rect\nclass Square(___):\n    def __init__(self, s):\n        # กว้างและสูงเท่ากับ s ทั้งคู่\n        super().__init__(___, ___)\n\ns = int(input())\nsq = Square(s)\nprint(sq.area())\n',
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      program: 'challenge',
      points: 5,
      source: {
        en: 'HKICO Final Round 2024-2025 (Python), question 15: the code and the 5 choices as printed.',
        th: 'HKICO รอบชิงชนะเลิศ 2024-2025 (Python) ข้อ 15: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'Challenge from a real HKICO paper! A.__init__(self, 3) runs the parent\'s __init__, like super().__init__(3). Which of the following will be printed after the execution of the following script? Pick 1, then press \'Check\'. Stuck? Open \'Hint 1\' below.',
        th: 'โจทย์ท้าทายจากข้อสอบ HKICO จริง! A.__init__(self, 3) เรียก __init__ ของคลาสแม่ เหมือน super().__init__(3) Which of the following will be printed after the execution of the following script? {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          { id: 'a', text: { en: '3 0', th: '3 0' }, note: { en: 'obj.count() runs, and it adds 1 to obj.y.', th: 'obj.count() ทำงานจริง และบวก 1 ให้ obj.y' } },
          {
            id: 'b',
            text: { en: '3 1', th: '3 1' },
            note: {
              en: 'B() runs B\'s __init__: A.__init__(self, 3) sets x = 3, then y = 0. obj.count() runs B\'s count (it overrides A\'s), so y becomes 1 and x stays 3.',
              th: 'B() เรียก __init__ ของ B: A.__init__(self, 3) ตั้ง x = 3 แล้ว y = 0 จากนั้น obj.count() เรียก count ของ B (ใช้แทนของ A) y จึงเป็น 1 และ x ยังเป็น 3',
            },
          },
          {
            id: 'c',
            text: { en: '0 1', th: '0 1' },
            note: { en: 'A.__init__(self, 3) gives x the 3; y is the one that starts at 0.', th: 'A.__init__(self, 3) ให้ x เป็น 3 ตัวที่เริ่มที่ 0 คือ y' },
          },
          {
            id: 'd',
            text: { en: '1 0', th: '1 0' },
            note: { en: 'For a B, count is B\'s count, which changes y, not x.', th: 'สำหรับ B ตัว count คือ count ของ B ซึ่งแก้ y ไม่ใช่ x' },
          },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
        ],
      },
    },
  ],
  hints: [
    {
      en: 'Follow B(): which lines set x and y? Then, for obj.count(), which count runs: the one in A or the one in B?',
      th: 'ไล่ B(): บรรทัดไหนตั้งค่า x และ y แล้วตอน obj.count() ตัว count ไหนทำงาน ของ A หรือของ B',
      math: [
        {
          en: 'a child method with the same name replaces the parent one for the child\'s objects',
          th: 'เมธอดชื่อเดียวกันในคลาสลูกใช้แทนเมธอดของคลาสแม่สำหรับออบเจกต์ของคลาสลูก',
        },
      ],
    },
    {
      en: 'Step by step:',
      th: 'ทีละขั้น:',
      math: [
        { en: 'obj = B(): A.__init__(self, 3) → x = 3; then y = 0', th: 'obj = B(): A.__init__(self, 3) → x = 3 แล้ว y = 0' },
        { en: 'obj.count() runs B\'s count: y = 0 + 1 = 1 (x is untouched)', th: 'obj.count() เรียก count ของ B: y = 0 + 1 = 1 (x ไม่ถูกแตะ)' },
        { en: 'print(obj.x, obj.y) → 3 1. Answer: B', th: 'print(obj.x, obj.y) → 3 1 ตอบข้อ B' },
      ],
    },
  ],
  recap: {
    en: 'class Ferry(Boat) makes a child class that gets every method of Boat; a method with the same name in the child overrides the parent\'s. super().__init__(...) runs the parent\'s __init__ so its attributes are set. A parent method that calls self.m() runs the child\'s m for a child object. isinstance(child_object, Parent) is True.',
    th: 'class Ferry(Boat) สร้างคลาสลูกที่ได้ทุกเมธอดของ Boat และเมธอดชื่อเดียวกันในคลาสลูกใช้แทนของคลาสแม่ super().__init__(...) เรียก __init__ ของคลาสแม่เพื่อตั้งค่าแอตทริบิวต์ เมธอดของคลาสแม่ที่เรียก self.m() จะเรียก m ของคลาสลูกเมื่อออบเจกต์เป็นของคลาสลูก และ isinstance(ออบเจกต์ของคลาสลูก, คลาสแม่) เป็น True',
  },
  notePrompt: { en: 'What goes wrong when a child __init__ forgets to call super().__init__()?', th: 'จะเกิดอะไรขึ้นถ้า __init__ ของคลาสลูกลืมเรียก super().__init__()' },
  trap: {
    line: 14,
    code: 'obj.count()',
    habit: null,
    trap: { en: 'Running A\'s count and adding 1 to x.', th: 'เรียก count ของ A แล้วบวก 1 ให้ x' },
    rule: {
      en: 'Python looks for a method on the object\'s own class first: B\'s count overrides A\'s.',
      th: 'Python หาเมธอดที่คลาสของออบเจกต์เองก่อน count ของ B จึงใช้แทนของ A',
    },
  },
};
