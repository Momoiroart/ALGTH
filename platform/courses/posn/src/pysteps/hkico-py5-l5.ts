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
    en: 'A passenger boat (Ferry in the code) is a boat with seats; a barge is a boat that carries more. Pong writes their blueprints on top of the boat blueprint, keeping what a boat does and changing only what is new.',
    th: 'เรือโดยสาร (Ferry ในโค้ด) คือเรือที่มีที่นั่ง เรือบรรทุกคือเรือที่บรรทุกได้มากกว่า ป๋องเขียนพิมพ์เขียวของเรือทั้งสองต่อจากพิมพ์เขียวเรือ เก็บสิ่งที่เรือทำได้ไว้ และเปลี่ยนเฉพาะส่วนที่ใหม่',
  },
  steps: [
    {
      id: 'predict',
      phase: 'predict',
      program: 'predict',
      points: 0,
      prompt: {
        en: 'Read the code and guess what it prints. This one has no points.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if your guess was right.\nYou\'ll learn: how much you already know about inheritance and super().',
        th: 'อ่านโค้ด แล้วลองทายว่าจอจะพิมพ์อะไร ข้อนี้ไม่คิดคะแนน\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าทายถูกไหม\nสิ่งที่จะได้เรียนรู้: ตัวเองรู้เรื่องการสืบทอดคลาสและ super() มากแค่ไหนแล้ว',
      },
      task: {
        chip: { en: 'Guess · inheritance', th: 'ลองทาย · การสืบทอดคลาส' },
        look: 'blocks',
        goal: { en: 'What does this code print? Have a guess.', th: 'โค้ดนี้พิมพ์อะไร ลองทายดู' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'You picked 1 card and pressed [Check].', th: 'เลือก 1 ข้อและกด [ตรวจคำตอบ] แล้ว' },
        why: { en: 'You\'ll find out what you already know about inheritance.', th: 'จะได้รู้ว่าตอนนี้รู้เรื่องการสืบทอดคลาสแค่ไหนแล้ว' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'None', th: 'None' },
            note: { en: 'horn returns a str, not None. Check which horn f.horn() runs.', th: 'horn ส่ง str กลับมา ไม่ใช่ None ลองดูว่า f.horn() เรียก horn ตัวไหน' },
          },
          {
            id: 'b',
            text: { en: 'toot', th: 'toot' },
            note: {
              en: 'Ferry(Boat) gets every method of Boat. Ferry has no horn of its own, so f.horn() runs Boat\'s horn: toot.',
              th: 'Ferry(Boat) ได้ทุกเมธอด (method: งานที่เขียนไว้ในคลาส) ของ Boat และ Ferry ไม่มี horn ของตัวเอง f.horn() จึงเรียก horn ของ Boat ได้ toot',
            },
          },
          { id: 'c', text: { en: 'Ferry', th: 'Ferry' }, note: { en: 'print shows what horn returns, not the class name.', th: 'print แสดงค่าที่ horn ส่งกลับมา ไม่ใช่ชื่อคลาส' } },
          {
            id: 'd',
            text: { en: 'pass', th: 'pass' },
            note: { en: 'pass only means "nothing more here"; it is not printed.', th: 'pass แค่หมายถึง "ไม่มีอะไรเพิ่ม" และไม่ได้พิมพ์อะไรออกมา' },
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
        en: 'Press \'Next line\' until the program finishes. Then tick the 2 true sentences.\nYou have: the program, its boxes, and 4 sentences.\nDone when: 2 sentences are ticked.\nCheck: press \'Check\' to see if both are right.\nYou\'ll learn: to follow code with inheritance and super() one line at a time.',
        th: 'กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ แล้วติ๊ก 2 ข้อที่ถูก\nสิ่งที่มีให้: โปรแกรม กล่องเก็บค่า และประโยค 4 ข้อ\nเสร็จเมื่อ: ติ๊กครบ 2 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกทั้ง 2 ข้อไหม\nสิ่งที่จะได้เรียนรู้: การไล่ดูโค้ดเรื่องการสืบทอดคลาสและ super() ทีละบรรทัด',
      },
      task: {
        chip: { en: 'Learn · a child class', th: 'เรียนรู้ · คลาสลูก' },
        look: 'next',
        goal: { en: 'Which 2 sentences are true for this program?', th: 'ประโยค 2 ข้อไหนที่ถูกกับโปรแกรมนี้' },
        steps: [
          { en: 'Press [Next line] until the end.', th: 'กด [บรรทัดถัดไป] จนจบ' },
          { en: 'Watch which info runs each time.', th: 'ดูว่า info ตัวไหนทำงานในแต่ละครั้ง' },
          { en: 'Tick 2, then press [Check].', th: 'ติ๊ก 2 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your 2 ticks match what the program did.', th: '2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำ' },
        why: { en: 'You\'ll see a child class use super() and its own info.', th: 'จะได้เห็นคลาสลูกใช้ super() และ info ของตัวเอง' },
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
            text: { en: 'super().__init__(name) runs Boat\'s __init__, which sets self.name.', th: 'super().__init__(name) เรียก __init__ ของ Boat และ __init__ นั้นตั้งค่า self.name' },
            note: {
              en: 'Ferry\'s __init__ hands name to the parent, and Boat\'s __init__ stores it on the Ferry.',
              th: '__init__ ของ Ferry ส่ง name ให้คลาสแม่ แล้ว __init__ ของ Boat เก็บไว้ในออบเจกต์ Ferry',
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
            note: { en: 'Check which info a Ferry runs: its own or Boat\'s.', th: 'ลองดูว่าออบเจกต์ Ferry เรียก info ตัวไหน ของตัวเองหรือของ Boat' },
          },
          {
            id: 'd',
            text: { en: 'A Ferry has no name, because Ferry\'s __init__ never writes self.name.', th: 'Ferry ไม่มี name เพราะ __init__ ของ Ferry ไม่เคยเขียน self.name' },
            note: { en: 'Look at the first line of Ferry\'s __init__ and follow where it goes.', th: 'ลองดูบรรทัดแรกใน __init__ ของ Ferry แล้วไล่ดูว่าบรรทัดนั้นไปทำงานที่ไหน' },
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
        en: 'Work out what the code prints. Careful: leave is written in Boat, but the object is a Ship.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses inheritance and super().',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา ระวัง leave เขียนไว้ใน Boat แต่ออบเจกต์เป็น Ship\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้การสืบทอดคลาสและ super()',
      },
      task: {
        chip: { en: 'Practise · overriding a method', th: 'ฝึก · เขียนเมธอดทับ' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'Watch out: the object is a Ship.', th: 'ระวัง ออบเจกต์นี้เป็น Ship' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code does.', th: 'ข้อที่เลือกตรงกับผลเมื่อรันโค้ด' },
        why: { en: 'You\'ll see which horn runs inside leave.', th: 'จะได้เห็นว่า horn ตัวไหนทำงานใน leave' },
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
              en: 'That is Boat().leave(). Here self is a Ship: check which horn self.horn() finds first.',
              th: 'นั่นคือ Boat().leave() แต่ข้อนี้ self คือ Ship ลองดูว่า self.horn() เจอ horn ตัวไหนก่อน',
            },
          },
          { id: 'b', text: { en: 'HONK', th: 'HONK' }, note: { en: 'That is only what horn returns. Read the whole return line of leave.', th: 'นั่นคือแค่ค่าที่ horn ส่งกลับมา ลองอ่านบรรทัด return ของ leave ให้ครบ' } },
          {
            id: 'c',
            text: { en: 'toot', th: 'toot' },
            note: { en: 'That is Boat\'s horn alone. Check which horn a Ship uses, and read all of leave\'s return line.', th: 'นั่นคือ horn ของ Boat อย่างเดียว ลองดูว่า Ship ใช้ horn ตัวไหน และอ่านบรรทัด return ของ leave ให้ครบ' },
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
        en: 'Work out what the code prints.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses inheritance and super().',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้การสืบทอดคลาสและ super()',
      },
      task: {
        chip: { en: 'Practise · super() and isinstance', th: 'ฝึก · super() และ isinstance' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'Follow load through both __init__s.', th: 'ไล่ค่า load ผ่าน __init__ ทั้งสองตัว' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code does.', th: 'ข้อที่เลือกตรงกับผลเมื่อรันโค้ด' },
        why: { en: 'You\'ll see super() run the parent\'s __init__ first.', th: 'จะได้เห็น super() เรียก __init__ ของคลาสแม่ก่อน' },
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
            note: { en: 'Barge\'s __init__ does not stop after super().__init__(). Read the next line too.', th: '__init__ ของ Barge ไม่ได้จบหลัง super().__init__() ลองอ่านบรรทัดถัดไปด้วย' },
          },
          {
            id: 'c',
            text: { en: '10 False', th: '10 False' },
            note: { en: 'Look at the line class Barge(Boat): what does it make a Barge?', th: 'ลองดูบรรทัด class Barge(Boat) ว่าทำให้ Barge เป็นอะไร' },
          },
          { id: 'd', text: { en: '11 True', th: '11 True' }, note: { en: 'Look at the operator on the line that changes load.', th: 'ลองดูเครื่องหมายในบรรทัดที่แก้ load' } },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'Python can run this program without an error.', th: 'Python รันโปรแกรมนี้ได้โดยไม่มีข้อผิดพลาด' } },
        ],
      },
    },
    {
      id: 'fix',
      phase: 'fix',
      points: 5,
      prompt: {
        en: 'Fix the program. It should do this: A Ferry is a Boat that also has seats. Read a name and the number of seats on two lines, make a Ferry, and print f.info(), which must show the name and the seats, like Swan has 40 seats.\nYou have: a program that tries to do this but has more than one bug.\nDone when: you enter Swan and 40, and the screen shows Swan has 40 seats.\nCheck: press \'Run\' first to see what goes wrong. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to find and fix bugs in code that uses inheritance and super().',
        th: '{learner} ช่วยแก้โปรแกรมให้ทำงานแบบนี้: Ferry คือ Boat ที่มีที่นั่งด้วย รับชื่อและจำนวนที่นั่ง คนละบรรทัด สร้าง Ferry แล้วพิมพ์ f.info() ให้แสดงชื่อและจำนวนที่นั่ง เช่น Swan has 40 seats\nสิ่งที่มีให้: โปรแกรมที่พยายามทำงานนี้ แต่มีบั๊ก (จุดที่เขียนผิด) มากกว่า 1 ที่\nเสร็จเมื่อ: ป้อน Swan และ 40 แล้วจอขึ้น Swan has 40 seats\nตรวจ: กด \'รัน\' ดูก่อนว่าผิดตรงไหน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การหาและแก้บั๊กในโค้ดที่ใช้การสืบทอดคลาสและ super()',
      },
      task: {
        chip: { en: 'Fix · the ferry', th: 'แก้บั๊ก · เรือเฟอร์รี' },
        look: 'blocks',
        goal: { en: 'Make f.info() show \'Swan has 40 seats\'.', th: 'ให้ f.info() แสดง \'Swan has 40 seats\'' },
        steps: [
          { en: 'Press [Run], enter Swan, then 40.', th: 'กด [รัน] ป้อน Swan แล้ว 40' },
          { en: 'Find and fix every bug.', th: 'หาและแก้บั๊กให้ครบทุกจุด' },
          { en: 'Press [Run] again, then [Check].', th: 'กด [รัน] อีกครั้ง แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'It shows \'Swan has 40 seats\'.', th: 'จอขึ้น \'Swan has 40 seats\'' },
        why: { en: 'You\'ll fix a child class that uses super().', th: 'จะได้แก้คลาสลูกที่ใช้ super()' },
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
        en: 'Write a class Square that is a child of Rect: its __init__(self, s) uses super() to set up a Rect that is s by s.\nYou have: a starter with a class Rect that has __init__(self, w, h) and area(). It already reads a whole number s and prints the square\'s area with sq.area().\nDone when: you enter 3 and the screen shows 9.\nCheck: press \'Run\' to try the example. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to write a program that uses inheritance and super().',
        th: '{learner} ช่วยเขียนคลาส Square ที่เป็นคลาสลูกของ Rect โดย __init__(self, s) ใช้ super() สร้าง Rect ขนาด s คูณ s\nสิ่งที่มีให้: โค้ดเริ่มต้นที่มีคลาส Rect พร้อม __init__(self, w, h) และ area() ส่วนที่รับจำนวนเต็ม s แล้วพิมพ์พื้นที่ด้วย sq.area() มีให้แล้ว\nเสร็จเมื่อ: ป้อน 3 แล้วจอขึ้น 9\nตรวจ: กด \'รัน\' ลองกับตัวอย่างก่อน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การเขียนโปรแกรมที่ใช้การสืบทอดคลาสและ super()',
      },
      task: {
        chip: { en: 'Write · a square is a rectangle', th: 'เขียนเอง · สี่เหลี่ยมจัตุรัส' },
        look: 'blocks',
        goal: { en: 'Write Square as a child of Rect.', th: 'เขียน Square เป็นคลาสลูกของ Rect' },
        steps: [
          { en: 'Follow the # notes in the editor.', th: 'ทำตามโน้ต # ในช่องเขียนโค้ด' },
          { en: 'Press [Run] and enter 3.', th: 'กด [รัน] แล้วป้อน 3' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'It shows 9.', th: 'จอขึ้น 9' },
        why: { en: 'You\'ll use super() to build on a parent class.', th: 'จะได้ใช้ super() ต่อยอดจากคลาสแม่' },
      },
      hint: {
        en: 'A square is a rectangle whose width and height are the same, so Square only needs its own __init__: it hands s twice to Rect\'s __init__, and area comes from Rect.',
        th: 'สี่เหลี่ยมจัตุรัสคือสี่เหลี่ยมผืนผ้าที่กว้างและสูงเท่ากัน Square จึงต้องมีแค่ __init__ ของตัวเอง ที่ส่ง s 2 ครั้งให้ __init__ ของ Rect ส่วน area ได้มาจาก Rect',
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
        en: 'Solve this challenge from a real HKICO paper. A.__init__(self, 3) runs the parent\'s __init__, like super().__init__(3).\nWhich of the following will be printed after the execution of the following script?\nYou have: the code, 5 answers to pick from, and \'Hint 1\' below if you get stuck.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to solve a real exam question on inheritance and super().',
        th: 'ลองแก้โจทย์ท้าทายจากข้อสอบ HKICO จริงข้อนี้ A.__init__(self, 3) เรียก __init__ ของคลาสแม่ เหมือน super().__init__(3)\nWhich of the following will be printed after the execution of the following script?\nรันสคริปต์นี้แล้ว จอจะพิมพ์ข้อใดออกมา\nสิ่งที่มีให้: โค้ด คำตอบให้เลือก 5 ข้อ และ \'คำใบ้ 1\' ด้านล่างถ้าติด\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การแก้ข้อสอบจริงเรื่องการสืบทอดคลาสและ super()',
      },
      task: {
        chip: { en: 'Challenge · a real HKICO question', th: 'ท้าทาย · ข้อสอบ HKICO จริง' },
        look: 'blocks',
        goal: { en: 'Real HKICO question: what does it print?', th: 'ข้อสอบ HKICO จริง: โค้ดพิมพ์อะไรออกมา' },
        steps: [
          { en: 'Follow A.__init__ line by line first.', th: 'ไล่ A.__init__ ทีละบรรทัดก่อน' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? [Hint 1] is free.', th: 'ติดอยู่ใช่ไหม เปิด [คำใบ้ 1] ได้ฟรี' },
        ],
        done: { en: 'Your card matches what the code does.', th: 'ข้อที่เลือกตรงกับผลเมื่อรันโค้ด' },
        why: { en: 'You\'ll solve a real exam question on inheritance.', th: 'จะได้แก้ข้อสอบจริงเรื่องการสืบทอดคลาส' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          { id: 'a', text: { en: '3 0', th: '3 0' }, note: { en: 'That skips obj.count(). Check what that call changes.', th: 'นั่นข้าม obj.count() ไป ลองดูว่าการเรียกนั้นแก้อะไร' } },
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
            note: { en: 'Check which attribute A.__init__(self, 3) sets, and which one B\'s __init__ sets.', th: 'ลองดูว่า A.__init__(self, 3) ตั้งค่าแอตทริบิวต์ตัวไหน และ __init__ ของ B ตั้งค่าตัวไหน' },
          },
          {
            id: 'd',
            text: { en: '1 0', th: '1 0' },
            note: { en: 'Follow B() again: what are x and y before obj.count(), and which count runs?', th: 'ไล่ B() อีกครั้ง ก่อน obj.count() x และ y เป็นเท่าไร แล้ว count ตัวไหนทำงาน' },
          },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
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
