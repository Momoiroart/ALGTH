// HKICO PY5 L4: __str__, comparing objects, special methods (HKICO Python module 5, classes and objects; the Owner-approved
// module 5 plan). Our own HKICO-style steps with 5 cards (A-E), fix and write code steps, and the challenge on
// HKICO Heat Round 2021-2022 (Python), question 17 with its code and 5 choices as printed.
// Recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/hkico-py5-l4.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoPy5L4: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-py5-l4',
  module: 'hkico-py-classes',
  order: 4,
  time: 20,
  language: 'python',
  title: { en: '__str__, comparing objects, special methods', th: '__str__ การเปรียบเทียบออบเจกต์ และเมธอดพิเศษ' },
  story: {
    en: 'Every boat gets a painted name plate, so print shows a real name. Pong also teaches the boats what "equal", "smaller" and "plus" mean, with special methods whose names start and end with two underscores.',
    th: 'เรือทุกลำได้ป้ายชื่อที่ทาสีไว้ print จึงแสดงชื่อจริง ป๋องยังสอนเรือว่า "เท่ากัน" "เล็กกว่า" และ "บวก" หมายถึงอะไร ด้วยเมธอดพิเศษ (special method: เมธอดที่ Python เรียกให้เอง) ที่ชื่อขึ้นต้นและลงท้ายด้วยขีดล่าง 2 ตัว',
  },
  steps: [
    {
      id: 'predict',
      phase: 'predict',
      program: 'predict',
      points: 0,
      prompt: {
        en: 'Read the code and guess what it prints. This one has no points.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if your guess was right.\nYou\'ll learn: how much you already know about __str__, comparing objects and special methods.',
        th: 'อ่านโค้ด แล้วลองทายว่าจอจะพิมพ์อะไร ข้อนี้ไม่คิดคะแนน\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าทายถูกไหม\nสิ่งที่จะได้เรียนรู้: ตัวเองรู้เรื่อง __str__ การเปรียบเทียบออบเจกต์ และเมธอดพิเศษมากแค่ไหนแล้ว',
      },
      task: {
        chip: { en: 'Guess · __str__', th: 'ลองทาย · __str__' },
        look: 'blocks',
        goal: { en: 'What does this code print? Have a guess.', th: 'โค้ดนี้พิมพ์อะไร ลองทายดู' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'You picked 1 card and pressed [Check].', th: 'เลือก 1 ข้อและกด [ตรวจคำตอบ] แล้ว' },
        why: { en: 'You\'ll find out what you already know about __str__.', th: 'จะได้รู้ว่าตอนนี้รู้เรื่อง __str__ แค่ไหนแล้ว' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'Kite', th: 'Kite' },
            note: { en: 'print(b) does not show b.name by itself. Look at what __str__ returns.', th: 'print(b) ไม่ได้แสดงแค่ b.name ลองดูว่า __str__ ส่งอะไรกลับมา' },
          },
          {
            id: 'b',
            text: { en: '\'Boat Kite\'', th: '\'Boat Kite\'' },
            note: { en: 'Think about what print does with a str: does it show the quote marks?', th: 'ลองคิดว่า print ทำอะไรกับ str แล้ว print แสดงเครื่องหมายคำพูดด้วยไหม' },
          },
          {
            id: 'c',
            text: { en: 'Boat Kite', th: 'Boat Kite' },
            note: {
              en: 'print(b) calls b.__str__(), which returns \'Boat \' + \'Kite\'; print shows that text.',
              th: 'print(b) เรียก b.__str__() แล้ว __str__ ส่ง \'Boat \' + \'Kite\' กลับมา แล้ว print แสดงข้อความนั้น',
            },
          },
          {
            id: 'd',
            text: { en: 'Boat', th: 'Boat' },
            note: { en: 'Look again at everything __str__ joins together.', th: 'ลองดูอีกครั้งว่า __str__ ต่ออะไรเข้าด้วยกันบ้าง' },
          },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'Python can run this program without an error.', th: 'Python รันโปรแกรมนี้ได้โดยไม่มีข้อผิดพลาด' } },
        ],
      },
    },
    {
      id: 'same-or-equal',
      phase: 'learn',
      program: 'same-or-equal',
      runner: 'same-or-equal',
      points: 2,
      prompt: {
        en: 'Press \'Next line\' until the program finishes. Then tick the 2 true sentences.\nYou have: the program, its boxes, and 4 sentences.\nDone when: 2 sentences are ticked.\nCheck: press \'Check\' to see if both are right.\nYou\'ll learn: to follow code with __str__, comparing objects and special methods one line at a time.',
        th: 'กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ แล้วติ๊ก 2 ข้อที่ถูก\nสิ่งที่มีให้: โปรแกรม กล่องเก็บค่า และประโยค 4 ข้อ\nเสร็จเมื่อ: ติ๊กครบ 2 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกทั้ง 2 ข้อไหม\nสิ่งที่จะได้เรียนรู้: การไล่ดูโค้ดเรื่อง __str__ การเปรียบเทียบออบเจกต์ และเมธอดพิเศษทีละบรรทัด',
      },
      task: {
        chip: { en: 'Learn · the same or equal', th: 'เรียนรู้ · ตัวเดียวกันหรือเท่ากัน' },
        look: 'next',
        goal: { en: 'Which 2 sentences are true for this program?', th: 'ประโยค 2 ข้อไหนที่ถูกกับโปรแกรมนี้' },
        steps: [
          { en: 'Press [Next line] until the end.', th: 'กด [บรรทัดถัดไป] จนจบ' },
          { en: 'Watch a, b and c in the boxes.', th: 'ดูค่า a, b และ c ในกล่อง' },
          { en: 'Tick 2, then press [Check].', th: 'ติ๊ก 2 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your 2 ticks match what the program did.', th: '2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำ' },
        why: { en: 'You\'ll see when == says two objects are equal.', th: 'จะได้เห็นว่าเมื่อไร == บอกว่าออบเจกต์สองตัวเท่ากัน' },
      },
      hint: {
        en: 'P has no __eq__. Count the objects: how many times is P(...) called?',
        th: 'P ไม่มี __eq__ ลองนับออบเจกต์ดูว่าโค้ดเรียก P(...) กี่ครั้ง',
        math: [{ en: 'with no __eq__, a == b asks: are a and b the very same object?', th: 'ถ้าไม่มี __eq__ การเขียน a == b ถามว่า a กับ b เป็นออบเจกต์ตัวเดียวกันหรือไม่' }],
      },
      ask: {
        kind: 'choice',
        mode: 'true',
        many: true,
        count: 2,
        options: [
          {
            id: 'a',
            text: { en: 'a == b is True, because both have x = 1.', th: 'a == b เป็น True เพราะทั้งคู่มี x = 1' },
            note: {
              en: 'With no __eq__, == does not look at x. Check what == asks instead.',
              th: 'ถ้าไม่มี __eq__ เครื่องหมาย == ไม่ได้ดู x ลองดูว่า == ถามอะไรแทน',
            },
          },
          {
            id: 'b',
            text: { en: 'c = a makes c the same object as a.', th: 'c = a ทำให้ c เป็นออบเจกต์ตัวเดียวกับ a' },
            note: { en: 'No new object is built: c is a second name for a.', th: 'ไม่มีการสร้างออบเจกต์ใหม่ c เป็นชื่อที่สองของ a' },
          },
          {
            id: 'c',
            text: { en: 'The program prints False True.', th: 'โปรแกรมพิมพ์ False True' },
            note: { en: 'a and b are different objects; a and c are the same one.', th: 'a กับ b เป็นคนละออบเจกต์ ส่วน a กับ c เป็นตัวเดียวกัน' },
          },
          {
            id: 'd',
            text: { en: 'print(a) would show 1.', th: 'print(a) จะแสดง 1' },
            note: {
              en: 'P has no __str__, so print(a) shows something like <__main__.P object at 0x...>, with a number that changes every run.',
              th: 'P ไม่มี __str__ ดังนั้น print(a) จะแสดงคล้าย <__main__.P object at 0x...> และตัวเลขนี้เปลี่ยนทุกครั้งที่รัน',
            },
          },
        ],
      },
    },
    {
      id: 'coin-eq',
      phase: 'practise',
      program: 'coin-eq',
      points: 2,
      prompt: {
        en: 'Work out what the code prints.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses __str__, comparing objects and special methods.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้ __str__ การเปรียบเทียบออบเจกต์ และเมธอดพิเศษ',
      },
      task: {
        chip: { en: 'Practise · __eq__', th: 'ฝึก · __eq__' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'Read what __eq__ compares.', th: 'ดูว่า __eq__ เทียบอะไร' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code does.', th: 'ข้อที่เลือกตรงกับผลเมื่อรันโค้ด' },
        why: { en: 'You\'ll see how __eq__ changes what == means.', th: 'จะได้เห็นว่า __eq__ เปลี่ยนความหมายของ == ยังไง' },
      },
      hint: { en: 'Coin has __eq__. What does it compare, the objects or their values?', th: 'Coin มี __eq__ เมธอดนี้เปรียบเทียบอะไร ตัวออบเจกต์ หรือค่าที่เก็บไว้ข้างใน' },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'True False', th: 'True False' },
            note: { en: '== calls __eq__, which compares the values: 5 == 5 is True, 5 == 2 is False.', th: '== เรียก __eq__ ที่เปรียบเทียบค่า: 5 == 5 เป็น True และ 5 == 2 เป็น False' },
          },
          {
            id: 'b',
            text: { en: 'False False', th: 'False False' },
            note: {
              en: 'That is what happens with no __eq__ (four different objects). Here __eq__ compares the values.',
              th: 'นั่นคือผลเมื่อไม่มี __eq__ (ออบเจกต์ 4 ตัวที่ต่างกัน) แต่ข้อนี้ __eq__ เปรียบเทียบค่า',
            },
          },
          {
            id: 'c',
            text: { en: 'True True', th: 'True True' },
            note: { en: 'That makes both pairs equal. Look again at the values in the second comparison.', th: 'แบบนั้นแปลว่าทั้งสองคู่เท่ากัน ลองดูค่าในการเปรียบเทียบครั้งที่สองอีกครั้ง' },
          },
          {
            id: 'd',
            text: { en: 'False True', th: 'False True' },
            note: { en: 'Check each comparison on its own: which coins hold equal values?', th: 'ลองดูการเปรียบเทียบทีละครั้ง เหรียญคู่ไหนมีค่าเท่ากัน' },
          },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'Python can run this program without an error.', th: 'Python รันโปรแกรมนี้ได้โดยไม่มีข้อผิดพลาด' } },
        ],
      },
    },
    {
      id: 'min-max',
      phase: 'practise',
      program: 'min-max',
      points: 2,
      prompt: {
        en: 'Work out what the code prints. Careful: min and max use __lt__, and print uses __str__.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses __str__, comparing objects and special methods.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา ระวัง min และ max ใช้ __lt__ ส่วน print ใช้ __str__\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้ __str__ การเปรียบเทียบออบเจกต์ และเมธอดพิเศษ',
      },
      task: {
        chip: { en: 'Practise · min, max and __lt__', th: 'ฝึก · min, max และ __lt__' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'Watch out: print uses __str__.', th: 'ระวัง print ใช้ __str__' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code does.', th: 'ข้อที่เลือกตรงกับผลเมื่อรันโค้ด' },
        why: { en: 'You\'ll see min and max use __lt__ to compare.', th: 'จะได้เห็นว่า min และ max ใช้ __lt__ เทียบกัน' },
      },
      hint: {
        en: '__lt__ tells Python when one box is smaller. Which box is the smallest and which the largest? Then how does print show a box?',
        th: '__lt__ บอก Python ว่ากล่องไหนเล็กกว่า กล่องไหนเล็กที่สุดและกล่องไหนใหญ่ที่สุด แล้ว print แสดงกล่องอย่างไร',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'B3 B1', th: 'B3 B1' },
            note: {
              en: 'That is what a reversed __lt__ (self.w > other.w) would give. Read the __lt__ here once more.',
              th: 'นั่นคือผลของ __lt__ ที่กลับด้าน (self.w > other.w) ลองอ่าน __lt__ ในข้อนี้อีกครั้ง',
            },
          },
          {
            id: 'b',
            text: { en: 'B1 B3', th: 'B1 B3' },
            note: {
              en: '__lt__ compares w, so min is the box with w = 1 and max the box with w = 3; print shows each through __str__: B1 B3.',
              th: '__lt__ เปรียบเทียบ w ดังนั้น min คือกล่องที่ w = 1 และ max คือกล่องที่ w = 3 แล้ว print แสดงแต่ละกล่องผ่าน __str__ ได้ B1 B3',
            },
          },
          {
            id: 'c',
            text: { en: '1 3', th: '1 3' },
            note: { en: 'print shows a box through __str__. Look at what __str__ returns.', th: 'print แสดงกล่องผ่าน __str__ ลองดูว่า __str__ ส่งอะไรกลับมา' },
          },
          { id: 'd', text: { en: 'B3 B3', th: 'B3 B3' }, note: { en: 'min gives the smallest box, not the largest.', th: 'min ให้กล่องที่เล็กที่สุด ไม่ใช่ใหญ่ที่สุด' } },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'Python can run this program without an error.', th: 'Python รันโปรแกรมนี้ได้โดยไม่มีข้อผิดพลาด' } },
        ],
      },
    },
    {
      id: 'fix',
      phase: 'fix',
      points: 5,
      prompt: {
        en: 'Fix the program. It should do this: Read a top and a bottom whole number on two lines, make a Frac and print it: print(f) must show the top, a slash and the bottom, with no spaces.\nYou have: a program that tries to do this but has more than one bug.\nDone when: you enter 3 and 4, and the screen shows 3/4.\nCheck: press \'Run\' first to see what goes wrong. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to find and fix bugs in code that uses __str__, comparing objects and special methods.',
        th: '{learner} ช่วยแก้โปรแกรมให้ทำงานแบบนี้: รับจำนวนเต็มตัวเศษและตัวส่วน คนละบรรทัด สร้าง Frac แล้วพิมพ์ออกมา print(f) ต้องแสดงตัวเศษ เครื่องหมาย / และตัวส่วน โดยไม่มีช่องว่าง\nสิ่งที่มีให้: โปรแกรมที่พยายามทำงานนี้ แต่มีบั๊ก (จุดที่เขียนผิด) มากกว่า 1 ที่\nเสร็จเมื่อ: ป้อน 3 และ 4 แล้วจอขึ้น 3/4\nตรวจ: กด \'รัน\' ดูก่อนว่าผิดตรงไหน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การหาและแก้บั๊กในโค้ดที่ใช้ __str__ การเปรียบเทียบออบเจกต์ และเมธอดพิเศษ',
      },
      task: {
        chip: { en: 'Fix · print a fraction', th: 'แก้บั๊ก · พิมพ์เศษส่วน' },
        look: 'blocks',
        goal: { en: 'Make a Frac; print it like 3/4.', th: 'สร้าง Frac แล้วพิมพ์แบบ 3/4' },
        steps: [
          { en: 'Press [Run], enter 3, then 4.', th: 'กด [รัน] ป้อน 3 แล้ว 4' },
          { en: 'Find and fix every bug.', th: 'หาและแก้บั๊กให้ครบทุกจุด' },
          { en: 'Press [Run] again, then [Check].', th: 'กด [รัน] อีกครั้ง แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'It shows \'3/4\'.', th: 'จอขึ้น \'3/4\'' },
        why: { en: 'You\'ll fix __str__ so print shows what you want.', th: 'จะได้แก้ __str__ ให้ print แสดงแบบที่ต้องการ' },
      },
      hint: {
        en: 'Press \'Run\' and read the error: what must __str__ give back to print? Then check which value each attribute stores.',
        th: 'กด \'รัน\' แล้วอ่านข้อผิดพลาด __str__ ต้องส่งอะไรกลับให้ print แล้วตรวจดูว่าแอตทริบิวต์แต่ละตัวเก็บค่าอะไร',
      },
      ask: {
        kind: 'code',
        mode: 'fix',
        showHow: 'partial',
        starter: 'class Frac:\n    def __init__(self, top, bottom):\n        self.top = top\n        self.bottom = top\n    def __str__(self):\n        print(self.top, \'/\', self.bottom)\n\ntop = int(input())\nbottom = int(input())\nf = Frac(top, bottom)\nprint(f)\n',
        visibleCases: [{ id: 'case-1', input: ['3', '4'], expected: ['3/4'] }],
        skeleton: 'class Frac:\n    def __init__(self, top, bottom):\n        self.top = top\n        # store the bottom number here\n        self.bottom = ___\n    def __str__(self):\n        # give the text back to print (as one str)\n        ___ str(self.top) + \'/\' + str(self.bottom)\n\ntop = int(input())\nbottom = int(input())\nf = Frac(top, bottom)\nprint(f)\n',
        skeletonTh: 'class Frac:\n    def __init__(self, top, bottom):\n        self.top = top\n        # เก็บตัวส่วนไว้ตรงนี้\n        self.bottom = ___\n    def __str__(self):\n        # ส่งข้อความกลับให้ print (เป็น str ก้อนเดียว)\n        ___ str(self.top) + \'/\' + str(self.bottom)\n\ntop = int(input())\nbottom = int(input())\nf = Frac(top, bottom)\nprint(f)\n',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 5,
      prompt: {
        en: 'Write a class Pair(a, b) whose __eq__ makes two pairs equal when they hold the same two numbers in any order, so Pair(2, 5) == Pair(5, 2) is True. Read two lines, each with two whole numbers, make two Pairs p and q, and print p == q.\nYou have: an editor with lines that start with #. They list the steps (these are notes, not code that runs).\nDone when: you enter 4 9 and 9 4, and the screen shows True.\nCheck: press \'Run\' to try the example. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to write a program that uses __str__, comparing objects and special methods.',
        th: '{learner} ช่วยเขียนคลาส Pair(a, b) ที่มี __eq__ ทำให้ 2 คู่เท่ากันเมื่อมีตัวเลข 2 ตัวเดียวกันไม่ว่าจะเรียงแบบไหน เช่น Pair(2, 5) == Pair(5, 2) เป็น True รับ 2 บรรทัด แต่ละบรรทัดมีจำนวนเต็ม 2 ตัว สร้าง Pair p และ q แล้วพิมพ์ p == q\nสิ่งที่มีให้: ช่องเขียนโค้ดที่มีบรรทัดขึ้นต้นด้วย # บอกขั้นตอนไว้ให้ (บรรทัดพวกนี้เป็นโน้ต ไม่ทำงาน)\nเสร็จเมื่อ: ป้อน 4 9 และ 9 4 แล้วจอขึ้น True\nตรวจ: กด \'รัน\' ลองกับตัวอย่างก่อน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การเขียนโปรแกรมที่ใช้ __str__ การเปรียบเทียบออบเจกต์ และเมธอดพิเศษ',
      },
      task: {
        chip: { en: 'Write · equal pairs', th: 'เขียนเอง · คู่ที่เท่ากัน' },
        look: 'blocks',
        goal: { en: 'Write __eq__: same 2 numbers, any order.', th: 'เขียน __eq__ ให้คู่ที่เลขตรงกันเท่ากัน' },
        steps: [
          { en: 'Follow the # notes in the editor.', th: 'ทำตามโน้ต # ในช่องเขียนโค้ด' },
          { en: 'Press [Run], enter \'4 9\' then \'9 4\'.', th: 'กด [รัน] ป้อน \'4 9\' แล้ว \'9 4\'' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'It shows True.', th: 'จอขึ้น True' },
        why: { en: 'You\'ll write __eq__ to decide when objects are equal.', th: 'จะได้เขียน __eq__ กำหนดเองว่าเมื่อไรออบเจกต์เท่ากัน' },
      },
      hint: {
        en: '__eq__(self, other) returns True or False. Put the two numbers of each pair in the same order first, then compare.',
        th: '__eq__(self, other) ส่ง True หรือ False กลับมา ให้เรียงตัวเลข 2 ตัวของแต่ละคู่ให้เป็นลำดับเดียวกันก่อน แล้วจึงเปรียบเทียบ',
        math: [{ en: 'sorted([x, y]) gives the two numbers smallest first', th: 'sorted([x, y]) ให้ตัวเลข 2 ตัวเรียงจากน้อยไปมาก' }],
      },
      ask: {
        kind: 'code',
        mode: 'write',
        showHow: 'partial',
        starter: '# 1. class Pair: __init__(self, a, b) stores a and b; __eq__(self, other) compares in any order\n\n# 2. Read two lines of two numbers, make p and q, print p == q\n',
        visibleCases: [{ id: 'case-1', input: ['4 9', '9 4'], expected: ['True'] }],
        skeleton: 'class Pair:\n    def __init__(self, a, b):\n        self.a = a\n        self.b = b\n    def __eq__(self, other):\n        # same two numbers in any order: sort both pairs first\n        return sorted([self.a, self.b]) == ___\n\na, b = input().split()\nc, d = input().split()\np = Pair(int(a), int(b))\nq = Pair(int(c), int(d))\nprint(___)\n',
        skeletonTh: 'class Pair:\n    def __init__(self, a, b):\n        self.a = a\n        self.b = b\n    def __eq__(self, other):\n        # ตัวเลข 2 ตัวเดียวกันไม่ว่าเรียงแบบไหน: เรียงทั้งสองคู่ก่อน\n        return sorted([self.a, self.b]) == ___\n\na, b = input().split()\nc, d = input().split()\np = Pair(int(a), int(b))\nq = Pair(int(c), int(d))\nprint(___)\n',
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      program: 'challenge',
      points: 5,
      source: {
        en: 'HKICO Heat Round 2021-2022 (Python), question 17: the code and the 5 choices as printed.',
        th: 'HKICO รอบแรก 2021-2022 (Python) ข้อ 17: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'Solve this challenge from a real HKICO paper. v1 + v2 calls __add__, and print calls __str__.\nWhat is the expected output of the code?\nYou have: the code, 5 answers to pick from, and \'Hint 1\' below if you get stuck.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to solve a real exam question on __str__, comparing objects and special methods.',
        th: 'ลองแก้โจทย์ท้าทายจากข้อสอบ HKICO จริงข้อนี้ v1 + v2 เรียก __add__ และ print เรียก __str__\nWhat is the expected output of the code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด คำตอบให้เลือก 5 ข้อ และ \'คำใบ้ 1\' ด้านล่างถ้าติด\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การแก้ข้อสอบจริงเรื่อง __str__ การเปรียบเทียบออบเจกต์ และเมธอดพิเศษ',
      },
      task: {
        chip: { en: 'Challenge · a real HKICO question', th: 'ท้าทาย · ข้อสอบ HKICO จริง' },
        look: 'blocks',
        goal: { en: 'Real HKICO question: what does it print?', th: 'ข้อสอบ HKICO จริง: โค้ดพิมพ์อะไรออกมา' },
        steps: [
          { en: 'Follow v1 + v2 into __add__, then __str__.', th: 'ไล่ v1 + v2 ผ่าน __add__ กับ __str__' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? [Hint 1] is free.', th: 'ติดอยู่ใช่ไหม เปิด [คำใบ้ 1] ได้ฟรี' },
        ],
        done: { en: 'Your card matches what the code does.', th: 'ข้อที่เลือกตรงกับผลเมื่อรันโค้ด' },
        why: { en: 'You\'ll solve a real exam question on special methods.', th: 'จะได้แก้ข้อสอบจริงเรื่องเมธอดพิเศษ' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'Hello (7)  Hello (8)', th: 'Hello (7)  Hello (8)' },
            note: {
              en: 'That prints v1 and v2 one by one. Look at what __add__ returns.',
              th: 'นั่นคือการพิมพ์ v1 และ v2 ทีละตัว ลองดูว่า __add__ ส่งอะไรกลับมา',
            },
          },
          {
            id: 'b',
            text: { en: 'Hello (7, 8)', th: 'Hello (7, 8)' },
            note: {
              en: '__add__ builds Hello(2 + 5, 10 + (-2)) = Hello(7, 8); print calls its __str__, which fills the two %d with 7 and 8.',
              th: '__add__ สร้าง Hello(2 + 5, 10 + (-2)) = Hello(7, 8) แล้ว print เรียก __str__ ที่ใส่ 7 และ 8 แทน %d ทั้งสองตัว',
            },
          },
          {
            id: 'c',
            text: { en: 'Hello (15)', th: 'Hello (15)' },
            note: { en: 'That adds all four numbers into one. Look at how __add__ builds the new Hello.', th: 'นั่นคือการบวกตัวเลขทั้ง 4 ตัวรวมกัน ลองดูว่า __add__ สร้าง Hello ตัวใหม่อย่างไร' },
          },
          {
            id: 'd',
            text: { en: 'The code has runtime error', th: 'The code has runtime error (โค้ดเกิดข้อผิดพลาดตอนรัน)' },
            note: {
              en: '__add__ makes + work for Hello objects, and __str__ returns a str, so the program runs.',
              th: '__add__ ทำให้ + ใช้กับออบเจกต์ Hello ได้ และ __str__ ส่ง str กลับมา โปรแกรมจึงทำงานได้',
            },
          },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
        ],
      },
    },
  ],
  hints: [
    {
      en: 'First work out the new Hello that __add__ returns (a with a, b with b). Then see how __str__ shows that object.',
      th: 'หาก่อนว่า __add__ ส่ง Hello ตัวใหม่แบบไหนกลับมา (a กับ a และ b กับ b) แล้วดูว่า __str__ แสดงออบเจกต์นั้นอย่างไร',
      math: [{ en: '\'%d, %d\' % (x, y) puts x and y in place of the two %d', th: '\'%d, %d\' % (x, y) ใส่ x และ y แทน %d ทั้งสองตัว' }],
    },
    {
      en: 'Step by step:',
      th: 'ทีละขั้น:',
      math: [
        { en: 'v1 + v2 → __add__ → Hello(2 + 5, 10 + (-2)) = Hello(7, 8)', th: 'v1 + v2 → __add__ → Hello(2 + 5, 10 + (-2)) = Hello(7, 8)' },
        { en: 'print calls __str__: \'Hello (%d, %d)\' % (7, 8) → Hello (7, 8)', th: 'print เรียก __str__: \'Hello (%d, %d)\' % (7, 8) → Hello (7, 8)' },
        { en: 'Answer: B', th: 'ตอบข้อ B' },
      ],
    },
  ],
  recap: {
    en: 'print(obj) shows the str that __str__ returns; without __str__ it shows <__main__.X object at 0x...>, which changes every run. With no __eq__, == is True only for the very same object; __eq__ decides what == means. __lt__ makes <, min, max and sorted work; __add__ decides what + gives.',
    th: 'print(obj) แสดง str ที่ __str__ ส่งกลับมา ถ้าไม่มี __str__ จะแสดง <__main__.X object at 0x...> และตัวเลขในนั้นเปลี่ยนทุกครั้งที่รัน ถ้าไม่มี __eq__ เครื่องหมาย == เป็น True เฉพาะออบเจกต์ตัวเดียวกันเท่านั้น และ __eq__ เป็นตัวกำหนดความหมายของ == ส่วน __lt__ ทำให้ <, min, max และ sorted ใช้ได้ และ __add__ กำหนดว่า + ให้ผลอะไร',
  },
  notePrompt: { en: 'Why can a == b be False for two objects that hold the same values?', th: 'ทำไม a == b จึงเป็น False ได้ ทั้งที่ออบเจกต์ 2 ตัวเก็บค่าเหมือนกัน' },
  trap: {
    line: 10,
    code: 'return Hello(self.a + other.a, self.b + other.b)',
    habit: null,
    trap: { en: 'Adding all four numbers into one, or printing the two objects one by one.', th: 'บวกตัวเลขทั้ง 4 ตัวรวมกัน หรือพิมพ์ออบเจกต์ 2 ตัวทีละตัว' },
    rule: {
      en: '__add__ decides what + gives: here a new Hello made from a + a and b + b; print then uses its __str__.',
      th: '__add__ เป็นตัวกำหนดว่า + ให้ผลอะไร ในข้อนี้คือ Hello ตัวใหม่ที่ได้จาก a + a และ b + b แล้ว print ใช้ __str__ ของตัวนั้น',
    },
  },
};
