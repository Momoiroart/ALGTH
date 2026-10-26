// HKICO PY5 L1: class, __init__ and attributes (HKICO Python module 5, classes and objects; the Owner-approved
// module 5 plan). Our own HKICO-style steps with 5 cards (A-E), fix and write code steps, and the challenge on
// HKICO Final Round 2024-2025 (Python), question 11 with its code and 5 choices as printed.
// Recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/hkico-py5-l1.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoPy5L1: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-py5-l1',
  module: 'hkico-py-classes',
  order: 1,
  time: 20,
  language: 'python',
  title: { en: 'class, __init__ and attributes', th: 'class, __init__ และแอตทริบิวต์' },
  story: {
    en: 'The island shipyard. Wun uses class to draw one blueprint for a boat. Every boat built from it gets its own name plate and cargo hold, and __init__ writes them in.',
    th: 'อู่ต่อเรือบนเกาะ วุ้นใช้ class วาดพิมพ์เขียวเรือไว้ 1 แบบ เรือทุกลำที่ต่อจากพิมพ์เขียวนี้จะได้ป้ายชื่อและช่องเก็บของเป็นของตัวเอง โดยมี __init__ เป็นคนเขียนให้',
  },
  steps: [
    {
      id: 'predict',
      phase: 'predict',
      program: 'predict',
      points: 0,
      prompt: {
        en: 'Have a guess, this one has no points. What is the output of the following code? Pick 1, then press \'Check\'.',
        th: 'ลองทายดูก่อน ข้อนี้ไม่คิดคะแนน\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'name seats', th: 'name seats' },
            note: { en: 'b.name and b.seats are the values stored on the boat, not the words name and seats.', th: 'b.name และ b.seats คือค่าที่เก็บไว้ในเรือ ไม่ใช่คำว่า name และ seats' },
          },
          {
            id: 'b',
            text: { en: 'Kite 4', th: 'Kite 4' },
            note: {
              en: 'Boat(\'Kite\', 4) runs __init__ with name = \'Kite\' and seats = 4, which stores them on b; print shows both.',
              th: 'Boat(\'Kite\', 4) เรียก __init__ โดย name = \'Kite\' และ seats = 4 แล้วเก็บไว้ใน b จากนั้น print แสดงทั้งสองค่า',
            },
          },
          { id: 'c', text: { en: 'Kite', th: 'Kite' }, note: { en: 'Look at the print line again: count how many values it prints.', th: 'ลองดูบรรทัด print อีกครั้ง นับว่าพิมพ์กี่ค่า' } },
          {
            id: 'd',
            text: { en: '4 Kite', th: '4 Kite' },
            note: { en: 'That is print(b.seats, b.name). Check the order of the values in the print line.', th: 'นั่นคือ print(b.seats, b.name) ลองดูลำดับของค่าในบรรทัด print' },
          },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'Python can run this program without an error.', th: 'Python รันโปรแกรมนี้ได้โดยไม่มีข้อผิดพลาด' } },
        ],
      },
    },
    {
      id: 'blueprint',
      phase: 'learn',
      program: 'blueprint',
      runner: 'blueprint',
      points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Each call Boat(...) makes a new object and runs __init__ for it, with self standing for that object. Follow which box (a or b) each later line changes.',
        th: 'ทุกครั้งที่เรียก Boat(...) จะได้ออบเจกต์ (object: ของ 1 ชิ้นที่สร้างจากคลาส) ใหม่และ __init__ ทำงานให้ออบเจกต์นั้น โดย self คือออบเจกต์นั้น ดูว่าบรรทัดหลังจากนั้นแก้กล่องไหน (a หรือ b)',
        math: [{ en: 'obj.attr = value changes that one object only', th: 'obj.attr = ค่า แก้เฉพาะออบเจกต์นั้นตัวเดียว' }],
      },
      ask: {
        kind: 'choice',
        mode: 'true',
        many: true,
        count: 2,
        options: [
          {
            id: 'a',
            text: { en: 'Boat(\'Kite\') runs __init__ with self being the new boat.', th: 'Boat(\'Kite\') เรียก __init__ โดย self คือเรือลำใหม่' },
            note: {
              en: 'Each call Boat(...) builds a new object, and Python passes it to __init__ as self.',
              th: 'การเรียก Boat(...) แต่ละครั้งสร้างออบเจกต์ใหม่ และ Python ส่งออบเจกต์นั้นให้ __init__ เป็น self',
            },
          },
          {
            id: 'b',
            text: { en: 'b.cargo = 5 changes the cargo of both boats.', th: 'b.cargo = 5 เปลี่ยน cargo ของเรือทั้งสองลำ' },
            note: { en: 'Each boat has its own cargo. Check which box b.cargo = 5 writes in.', th: 'เรือแต่ละลำมี cargo ของตัวเอง ลองดูว่า b.cargo = 5 เขียนลงกล่องไหน' },
          },
          {
            id: 'c',
            text: { en: 'The first line printed is Kite 0.', th: 'บรรทัดแรกที่พิมพ์คือ Kite 0' },
            note: { en: 'a was built as Kite with cargo 0, and nothing changed it.', th: 'a สร้างขึ้นเป็น Kite ที่มี cargo 0 และไม่มีบรรทัดไหนแก้' },
          },
          {
            id: 'd',
            text: { en: 'self is passed in the call, like Boat(self, \'Kite\').', th: 'self ต้องส่งในการเรียกด้วย เช่น Boat(self, \'Kite\')' },
            note: { en: 'Look at the call again: only \'Kite\' is inside the brackets. Think about where self comes from.', th: 'ลองดูการเรียกอีกครั้ง ในวงเล็บมีแค่ \'Kite\' ลองคิดว่า self มาจากไหน' },
          },
        ],
      },
    },
    {
      id: 'same-object',
      phase: 'practise',
      program: 'same-object',
      points: 2,
      prompt: {
        en: 'Careful: q = p does not build a new box. What is the output of the following code? Pick 1, then press \'Check\'.',
        th: 'ระวัง q = p ไม่ได้สร้างกล่องใบใหม่\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Count the boxes: how many times is Box(...) called? Then ask which box q.n = 8 changes.',
        th: 'นับกล่อง: โค้ดเรียก Box(...) กี่ครั้ง แล้วถามว่า q.n = 8 แก้กล่องใบไหน',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '3', th: '3' },
            note: {
              en: 'That needs a second box, for example q = Box(3). Here q and p name the same box.',
              th: 'แบบนั้นต้องมีกล่องใบที่สอง เช่น q = Box(3) แต่ข้อนี้ q กับ p เป็นชื่อของกล่องใบเดียวกัน',
            },
          },
          { id: 'b', text: { en: '11', th: '11' }, note: { en: 'That adds the numbers. Check what = does to the old value of n.', th: 'นั่นคือการบวกเลข ลองดูว่า = ทำอะไรกับค่าเดิมของ n' } },
          { id: 'c', text: { en: 'None', th: 'None' }, note: { en: 'p.n does hold a number, so it is not None. Follow each line that changes n.', th: 'p.n เก็บตัวเลขไว้จริง จึงไม่ใช่ None ลองไล่ทุกบรรทัดที่แก้ n' } },
          {
            id: 'd',
            text: { en: '8', th: '8' },
            note: {
              en: 'Box(3) runs once, so there is one box with two names. q.n = 8 changes that box, and p.n reads it: 8.',
              th: 'Box(3) ทำงานครั้งเดียว จึงมีกล่องใบเดียวที่มี 2 ชื่อ q.n = 8 แก้กล่องใบนั้น และ p.n อ่านได้ 8',
            },
          },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'Python can run this program without an error.', th: 'Python รันโปรแกรมนี้ได้โดยไม่มีข้อผิดพลาด' } },
        ],
      },
    },
    {
      id: 'two-lamps',
      phase: 'practise',
      program: 'two-lamps',
      points: 2,
      prompt: {
        en: 'What is the output of the following code? Pick 1, then press \'Check\'.',
        th: 'What is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Write down colour and on for x and for y after each line. Which lamp does y.on = True touch?',
        th: 'เขียน colour และ on ของ x และ y หลังแต่ละบรรทัด y.on = True แตะหลอดไฟดวงไหน',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'red False\nred True', th: 'red False\nred True' },
            note: { en: 'That is what y = Lamp() would give. Check what Lamp(\'blue\') passes in for colour.', th: 'นั่นคือผลของ y = Lamp() ลองดูว่า Lamp(\'blue\') ส่งค่าอะไรเข้าไปเป็น colour' },
          },
          {
            id: 'b',
            text: { en: 'blue True\nblue True', th: 'blue True\nblue True' },
            note: { en: 'x and y are two lamps; what happens to y does not happen to x.', th: 'x กับ y เป็นหลอดไฟ 2 ดวง สิ่งที่เกิดกับ y ไม่ได้เกิดกับ x' },
          },
          {
            id: 'c',
            text: { en: 'red False\nblue True', th: 'red False\nblue True' },
            note: {
              en: 'x = Lamp() uses the default red and on = False; y is blue, and y.on = True changes only y.',
              th: 'x = Lamp() ใช้ค่าเริ่มต้น red และ on = False ส่วน y เป็น blue และ y.on = True แก้แค่ y',
            },
          },
          {
            id: 'd',
            text: { en: 'red True\nblue True', th: 'red True\nblue True' },
            note: { en: 'That has x switched on too. Check which lamp y.on = True changes.', th: 'แบบนั้น x ก็เปิดด้วย ลองดูว่า y.on = True แก้หลอดไฟดวงไหน' },
          },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'Python can run this program without an error.', th: 'Python รันโปรแกรมนี้ได้โดยไม่มีข้อผิดพลาด' } },
        ],
      },
    },
    {
      id: 'fix',
      phase: 'fix',
      points: 5,
      prompt: {
        en: 'A sail needs 3 metres of cloth for each metre of boat. Read a boat name and its whole-number length on two lines, build a Boat, and print the boat\'s name and the cloth needed.\nIn the example we enter Kite and 4, so the screen should show Kite 12.\nPress \'Run\' first, fix the bugs, then press \'Check\'. Careful: there is more than one bug.',
        th: 'ใบเรือต้องใช้ผ้า 3 เมตรต่อความยาวเรือ 1 เมตร รับชื่อเรือและความยาวเป็นจำนวนเต็ม คนละบรรทัด สร้าง Boat แล้วพิมพ์ชื่อเรือและผ้าที่ต้องใช้\nในตัวอย่าง ป้อน Kite และ 4 จอจึงควรขึ้น Kite 12\n{learner} กด \'รัน\' ดูก่อน แก้บั๊กให้ถูก แล้วกด \'ตรวจคำตอบ\' ระวังนะ บั๊กมีมากกว่า 1 ที่',
      },
      hint: {
        en: 'Press \'Run\' and read the error: which attribute does the boat not have? A plain name inside __init__ is not stored on the object. Then check what input() gives.',
        th: 'กด \'รัน\' แล้วอ่านข้อผิดพลาด เรือไม่มีแอตทริบิวต์ไหน ชื่อธรรมดาใน __init__ ไม่ได้เก็บไว้ในออบเจกต์ แล้วตรวจดูว่า input() ให้ค่าอะไร',
      },
      ask: {
        kind: 'code',
        mode: 'fix',
        starter: 'class Boat:\n    def __init__(self, name, length):\n        name = name\n        self.length = length\n\nname = input()\nlength = input()\nb = Boat(name, length)\nprint(b.name, b.length * 3)\n',
        visibleCases: [{ id: 'case-1', input: ['Kite', '4'], expected: ['Kite 12'] }],
        skeleton: 'class Boat:\n    def __init__(self, name, length):\n        # store name on this boat object\n        ___ = name\n        self.length = length\n\nname = input()\nlength = ___(input())\nb = Boat(name, length)\nprint(b.name, b.length * 3)\n',
        skeletonTh: 'class Boat:\n    def __init__(self, name, length):\n        # เก็บ name ไว้ในออบเจกต์เรือลำนี้\n        ___ = name\n        self.length = length\n\nname = input()\nlength = ___(input())\nb = Boat(name, length)\nprint(b.name, b.length * 3)\n',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 5,
      prompt: {
        en: 'Write a class Crate whose __init__(self, rows, cols) stores rows and cols on the object. Read two whole numbers rows and cols on two lines, build a Crate, and print how many bottles fit in it (rows times cols), using the crate\'s attributes.\nIn the example we enter 3 and 4, so the screen should show 12.\nPress \'Run\' to try it, then press \'Check\'.',
        th: '{learner} ช่วยเขียนคลาส Crate ที่ __init__(self, rows, cols) เก็บ rows และ cols ไว้ในออบเจกต์ รับจำนวนเต็ม rows และ cols คนละบรรทัด สร้าง Crate แล้วพิมพ์จำนวนขวดที่ใส่ได้ (rows คูณ cols) โดยใช้แอตทริบิวต์ของลัง\nในตัวอย่าง ป้อน 3 และ 4 จอควรขึ้น 12\nกด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: '__init__ writes each value onto self; after building the crate, read the two attributes back from the object.',
        th: '__init__ เขียนแต่ละค่าลงใน self พอสร้างลังเสร็จ ให้อ่านแอตทริบิวต์ทั้งสองกลับจากออบเจกต์',
        math: [{ en: 'bottles = rows × cols', th: 'จำนวนขวด = rows × cols' }],
      },
      ask: {
        kind: 'code',
        mode: 'write',
        starter: '# 1. class Crate: __init__(self, rows, cols) stores both on self\n\n# 2. Read rows and cols, build a Crate, print rows × cols from its attributes\n',
        visibleCases: [{ id: 'case-1', input: ['3', '4'], expected: ['12'] }],
        skeleton: 'class Crate:\n    def __init__(self, rows, cols):\n        # store both values on this crate\n        self.rows = ___\n        self.cols = ___\n\nrows = int(input())\ncols = int(input())\nc = Crate(rows, cols)\nprint(___)\n',
        skeletonTh: 'class Crate:\n    def __init__(self, rows, cols):\n        # เก็บทั้งสองค่าไว้ในลังใบนี้\n        self.rows = ___\n        self.cols = ___\n\nrows = int(input())\ncols = int(input())\nc = Crate(rows, cols)\nprint(___)\n',
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      program: 'challenge',
      points: 5,
      source: {
        en: 'HKICO Final Round 2024-2025 (Python), question 11: the code and the 5 choices as printed.',
        th: 'HKICO รอบชิงชนะเลิศ 2024-2025 (Python) ข้อ 11: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'Challenge from a real HKICO paper! getattr(x, \'a\') reads x.a, and setattr(x, \'a\', v) sets x.a to v. Which of the following will be printed after the execution of the following script? Pick 1, then press \'Check\'. Stuck? Open \'Hint 1\' below.',
        th: 'โจทย์ท้าทายจากข้อสอบ HKICO จริง! getattr(x, \'a\') อ่านค่า x.a และ setattr(x, \'a\', v) ตั้งค่า x.a เป็น v\nWhich of the following will be printed after the execution of the following script?\nรันสคริปต์นี้แล้ว จอจะพิมพ์ข้อใดออกมา\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '6', th: '6' },
            note: { en: 'That is x.a before the setattr line. Check what setattr does to x.a.', th: 'นั่นคือ x.a ก่อนบรรทัด setattr ลองดูว่า setattr ทำอะไรกับ x.a' },
          },
          {
            id: 'b',
            text: { en: '7', th: '7' },
            note: {
              en: 'change(1,2,3) stores self.a = 1 + 2 + 3 = 6; y = getattr(x, \'a\') = 6; setattr(x, \'a\', y+1) makes x.a = 7.',
              th: 'change(1,2,3) เก็บ self.a = 1 + 2 + 3 = 6 แล้ว y = getattr(x, \'a\') = 6 และ setattr(x, \'a\', y+1) ทำให้ x.a = 7',
            },
          },
          {
            id: 'c',
            text: { en: '0', th: '0' },
            note: { en: 'x.a does not start at 0. Work out what __init__ stores in self.a first.', th: 'x.a ไม่ได้เริ่มที่ 0 ลองหาก่อนว่า __init__ เก็บอะไรไว้ใน self.a' },
          },
          {
            id: 'd',
            text: { en: 'Runtime Error', th: 'Runtime Error (เกิดข้อผิดพลาดตอนรัน)' },
            note: {
              en: 'getattr and setattr are built-in functions, and x has the attribute a, so nothing goes wrong.',
              th: 'getattr และ setattr เป็นฟังก์ชันที่มีอยู่แล้วใน Python และ x มีแอตทริบิวต์ a จึงไม่มีข้อผิดพลาด',
            },
          },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
        ],
      },
    },
  ],
  hints: [
    {
      en: 'First work out what __init__ stores in x.a for change(1,2,3). Then follow y and the setattr line in order.',
      th: 'หาก่อนว่า __init__ เก็บอะไรไว้ใน x.a สำหรับ change(1,2,3) แล้วไล่ y และบรรทัด setattr ตามลำดับ',
      math: [{ en: 'getattr(obj, \'a\') is obj.a; setattr(obj, \'a\', v) is obj.a = v', th: 'getattr(obj, \'a\') คือ obj.a และ setattr(obj, \'a\', v) คือ obj.a = v' }],
    },
    {
      en: 'Step by step:',
      th: 'ทีละขั้น:',
      math: [
        { en: 'x = change(1,2,3): self.a = 1 + 2 + 3 = 6', th: 'x = change(1,2,3): self.a = 1 + 2 + 3 = 6' },
        { en: 'y = getattr(x, \'a\') = 6', th: 'y = getattr(x, \'a\') = 6' },
        { en: 'setattr(x, \'a\', 6 + 1) → x.a = 7, so 7 is printed. Answer: B', th: 'setattr(x, \'a\', 6 + 1) → x.a = 7 จึงพิมพ์ 7 ตอบข้อ B' },
      ],
    },
  ],
  recap: {
    en: 'class makes a blueprint; Boat(...) builds a new object and runs __init__ with self = that object. self.name = name stores an attribute on the object, and obj.name reads it. Every object has its own attributes; obj.attr = v changes one object only. q = p gives the same object a second name, it does not copy it.',
    th: 'class สร้างพิมพ์เขียว Boat(...) สร้างออบเจกต์ใหม่และเรียก __init__ โดย self คือออบเจกต์นั้น self.name = name เก็บแอตทริบิวต์ไว้ในออบเจกต์ และ obj.name อ่านค่านั้น ออบเจกต์แต่ละตัวมีแอตทริบิวต์ของตัวเอง obj.attr = v แก้แค่ออบเจกต์ตัวเดียว ส่วน q = p ให้ออบเจกต์เดิมมีชื่อที่สอง ไม่ได้คัดลอก',
  },
  notePrompt: { en: 'What is the difference between name = name and self.name = name inside __init__?', th: 'ใน __init__ การเขียน name = name ต่างจาก self.name = name อย่างไร' },
  trap: {
    line: 6,
    code: 'setattr(x, \'a\', y+1)',
    habit: null,
    trap: { en: 'Stopping at the value __init__ stored and answering 6.', th: 'หยุดที่ค่าที่ __init__ เก็บไว้แล้วตอบ 6' },
    rule: { en: 'setattr(obj, \'a\', v) is the same as obj.a = v: it changes the attribute.', th: 'setattr(obj, \'a\', v) เหมือนกับ obj.a = v คือแก้แอตทริบิวต์' },
  },
};
