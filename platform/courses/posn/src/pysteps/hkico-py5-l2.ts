// HKICO PY5 L2: Methods and objects in a list (HKICO Python module 5, classes and objects; the Owner-approved
// module 5 plan). Our own HKICO-style steps with 5 cards (A-E), fix and write code steps, and the challenge on
// HKICO Final Round 2024-2025 (Python), question 12 with its code and 5 choices as printed.
// Recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/hkico-py5-l2.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoPy5L2: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-py5-l2',
  module: 'hkico-py-classes',
  order: 2,
  time: 20,
  language: 'python',
  title: { en: 'Methods and objects in a list', th: 'เมธอดและออบเจกต์ในลิสต์' },
  story: {
    en: 'Every boat in the sand-boat yard can do things: sail, take on crew, count its trips. Pong writes these jobs inside the blueprint as methods, and lines the boats up in a list.',
    th: 'เรือทุกลำในอู่ทำงานได้ เช่น แล่นเรือ รับลูกเรือ นับจำนวนเที่ยว ป๋องเขียนงานเหล่านี้ไว้ในพิมพ์เขียวเป็นเมธอด (method: งานที่เขียนไว้ในคลาส) แล้วเรียงเรือไว้ในลิสต์',
  },
  steps: [
    {
      id: 'predict',
      phase: 'predict',
      program: 'predict',
      points: 0,
      prompt: {
        en: 'Read the code and guess what it prints. This one has no points.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if your guess was right.\nYou\'ll learn: how much you already know about methods and objects in a list.',
        th: 'อ่านโค้ด แล้วลองทายว่าจอจะพิมพ์อะไร ข้อนี้ไม่คิดคะแนน\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าทายถูกไหม\nสิ่งที่จะได้เรียนรู้: ตัวเองรู้เรื่องเมธอดและออบเจกต์ในลิสต์มากแค่ไหนแล้ว',
      },
      task: {
        chip: { en: 'Guess · methods', th: 'ลองทาย · เมธอด' },
        look: 'blocks',
        goal: { en: 'What does this code print? Have a guess.', th: 'โค้ดนี้พิมพ์อะไร ลองทายดู' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'You picked 1 card and pressed [Check].', th: 'เลือก 1 ข้อและกด [ตรวจคำตอบ] แล้ว' },
        why: { en: 'You\'ll find out what you already know about methods.', th: 'จะได้รู้ว่าตอนนี้รู้เรื่องเมธอดแค่ไหนแล้ว' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '7', th: '7' },
            note: { en: 'c starts with n = 0; add(2) makes it 2, add(5) makes it 2 + 5 = 7.', th: 'c เริ่มที่ n = 0 แล้ว add(2) ทำให้เป็น 2 และ add(5) ทำให้เป็น 2 + 5 = 7' },
          },
          {
            id: 'b',
            text: { en: '5', th: '5' },
            note: {
              en: 'That is self.n = k, which keeps only the last number. Here each call adds k to self.n.',
              th: 'นั่นคือ self.n = k ที่เก็บแค่ตัวเลขตัวสุดท้าย แต่ข้อนี้การเรียกแต่ละครั้งบวก k เข้ากับ self.n',
            },
          },
          {
            id: 'c',
            text: { en: '0', th: '0' },
            note: { en: 'add stores the new total in self.n, so the calls do change c.n.', th: 'add เก็บผลรวมใหม่ไว้ใน self.n การเรียกจึงแก้ c.n จริง' },
          },
          { id: 'd', text: { en: '2', th: '2' }, note: { en: 'That counts only the first call. Check how many times add is called.', th: 'นั่นนับแค่การเรียกครั้งแรก ลองดูว่าโค้ดเรียก add กี่ครั้ง' } },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'Python can run this program without an error.', th: 'Python รันโปรแกรมนี้ได้โดยไม่มีข้อผิดพลาด' } },
        ],
      },
    },
    {
      id: 'trips',
      phase: 'learn',
      program: 'trips',
      runner: 'trips',
      points: 2,
      prompt: {
        en: 'Press \'Next line\' until the program finishes. Then tick the 2 true sentences.\nYou have: the program, its boxes, and 4 sentences.\nDone when: 2 sentences are ticked.\nCheck: press \'Check\' to see if both are right.\nYou\'ll learn: to follow code with methods and objects in a list one line at a time.',
        th: 'กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ แล้วติ๊ก 2 ข้อที่ถูก\nสิ่งที่มีให้: โปรแกรม กล่องเก็บค่า และประโยค 4 ข้อ\nเสร็จเมื่อ: ติ๊กครบ 2 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกทั้ง 2 ข้อไหม\nสิ่งที่จะได้เรียนรู้: การไล่ดูโค้ดเรื่องเมธอดและออบเจกต์ในลิสต์ทีละบรรทัด',
      },
      task: {
        chip: { en: 'Learn · a method changes its object', th: 'เรียนรู้ · เมธอดแก้ออบเจกต์' },
        look: 'next',
        goal: { en: 'Which 2 sentences are true for this program?', th: 'ประโยค 2 ข้อไหนที่ถูกกับโปรแกรมนี้' },
        steps: [
          { en: 'Press [Next line] until the end.', th: 'กด [บรรทัดถัดไป] จนจบ' },
          { en: 'Watch k in its box.', th: 'ดูค่า k ในกล่อง' },
          { en: 'Tick 2, then press [Check].', th: 'ติ๊ก 2 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your 2 ticks match what the program did.', th: '2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำ' },
        why: { en: 'You\'ll see a method change its own object.', th: 'จะได้เห็นว่าเมธอดแก้ค่าในออบเจกต์ของตัวเอง' },
      },
      hint: {
        en: 'For each line, ask: is sail called here, and is its returned text printed?',
        th: 'ทุกบรรทัดให้ถามว่า มีการเรียก sail ไหม และมีการพิมพ์ข้อความที่ส่งกลับมาหรือเปล่า',
      },
      ask: {
        kind: 'choice',
        mode: 'true',
        many: true,
        count: 2,
        options: [
          {
            id: 'a',
            text: { en: 'k.sail() needs the boat in the brackets too, like k.sail(k).', th: 'k.sail() ต้องใส่เรือในวงเล็บด้วย เช่น k.sail(k)' },
            note: { en: 'Python passes k as self by itself; k.sail() is right as it is.', th: 'Python ส่ง k เป็น self ให้เอง k.sail() จึงถูกแล้ว' },
          },
          {
            id: 'b',
            text: { en: 'Each call of sail adds 1 to k.trips.', th: 'การเรียก sail แต่ละครั้งบวก 1 ให้ k.trips' },
            note: { en: 'self is k, so self.trips += 1 changes k.trips.', th: 'self คือ k ดังนั้น self.trips += 1 แก้ k.trips' },
          },
          {
            id: 'c',
            text: { en: 'The second k.sail() prints Kite sails too.', th: 'k.sail() ครั้งที่สองก็พิมพ์ Kite sails ด้วย' },
            note: { en: 'sail returns its text; on a line of its own nothing prints it.', th: 'sail ส่งข้อความกลับมา เมื่ออยู่บรรทัดเดี่ยว ๆ จึงไม่มีอะไรพิมพ์ข้อความนั้น' },
          },
          {
            id: 'd',
            text: { en: 'The last line printed is 2.', th: 'บรรทัดสุดท้ายที่พิมพ์คือ 2' },
            note: { en: 'sail ran twice, so k.trips is 2.', th: 'sail ทำงาน 2 ครั้ง k.trips จึงเป็น 2' },
          },
        ],
      },
    },
    {
      id: 'local-name',
      phase: 'practise',
      program: 'local-name',
      points: 2,
      prompt: {
        en: 'Work out what the code prints. Careful: look at what fill assigns to.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses methods and objects in a list.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา ระวัง ดูว่า fill กำหนดค่าให้อะไร\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้เมธอดและออบเจกต์ในลิสต์',
      },
      task: {
        chip: { en: 'Practise · self.level or level', th: 'ฝึก · self.level หรือ level' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'Look at what fill assigns to.', th: 'ดูว่า fill กำหนดค่าให้อะไร' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code does.', th: 'ข้อที่เลือกตรงกับผลเมื่อรันโค้ด' },
        why: { en: 'You\'ll see when a method changes its object, and when not.', th: 'จะได้เห็นว่าเมื่อไรเมธอดแก้ออบเจกต์ และเมื่อไรไม่แก้' },
      },
      hint: {
        en: 'Inside fill, is level the same as self.level? Which one does print(t.level) show?',
        th: 'ใน fill ตัว level เป็นตัวเดียวกับ self.level ไหม แล้ว print(t.level) แสดงตัวไหน',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '15\n15', th: '15\n15' },
            note: {
              en: 'That needs self.level = self.level + amount. A plain name level does not change the tank.',
              th: 'แบบนั้นต้องเป็น self.level = self.level + amount ชื่อธรรมดา level ไม่ได้แก้ถัง',
            },
          },
          {
            id: 'b',
            text: { en: '10\n10', th: '10\n10' },
            note: { en: 'Look at what fill returns: that is the first line printed.', th: 'ลองดูว่า fill ส่งค่าอะไรกลับมา นั่นคือบรรทัดแรกที่พิมพ์' },
          },
          {
            id: 'c',
            text: { en: '15\n10', th: '15\n10' },
            note: {
              en: 'fill works out 10 + 5 in a plain local name and returns it, so the first line is 15; t.level was never changed, so it is still 10.',
              th: 'fill คำนวณ 10 + 5 ใส่ชื่อธรรมดาภายในแล้วส่งกลับ บรรทัดแรกจึงเป็น 15 ส่วน t.level ไม่มีบรรทัดไหนแก้ จึงยังเป็น 10',
            },
          },
          { id: 'd', text: { en: '15', th: '15' }, note: { en: 'print(t.level) runs too, so there is a second line.', th: 'print(t.level) ก็ทำงานด้วย จึงมีบรรทัดที่สอง' } },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'Python can run this program without an error.', th: 'Python รันโปรแกรมนี้ได้โดยไม่มีข้อผิดพลาด' } },
        ],
      },
    },
    {
      id: 'fleet',
      phase: 'practise',
      program: 'fleet',
      points: 2,
      prompt: {
        en: 'Work out what the code prints.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses methods and objects in a list.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้เมธอดและออบเจกต์ในลิสต์',
      },
      task: {
        chip: { en: 'Practise · objects in a list', th: 'ฝึก · ออบเจกต์ในลิสต์' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'Follow each boat through the loop.', th: 'ไล่เรือทีละลำในลูป' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code does.', th: 'ข้อที่เลือกตรงกับผลเมื่อรันโค้ด' },
        why: { en: 'You\'ll call a method on every object in a list.', th: 'จะได้เรียกเมธอดกับทุกออบเจกต์ในลิสต์' },
      },
      hint: { en: 'The loop calls board once on each boat. Which boat is fleet[1]?', th: 'ลูปเรียก board ครั้งเดียวกับเรือทุกลำ fleet[1] คือเรือลำไหน' },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'Kite 4', th: 'Kite 4' },
            note: { en: 'That is fleet[0]. A list starts at position 0, so fleet[1] is the second boat.', th: 'นั่นคือ fleet[0] ลิสต์เริ่มที่ตำแหน่ง 0 ดังนั้น fleet[1] คือเรือลำที่สอง' },
          },
          {
            id: 'b',
            text: { en: 'Swan 5', th: 'Swan 5' },
            note: { en: 'b is each boat in the list itself, so b.board() changes the boats in fleet.', th: 'b คือเรือแต่ละลำในลิสต์เอง b.board() จึงแก้เรือใน fleet' },
          },
          {
            id: 'c',
            text: { en: 'Swan 7', th: 'Swan 7' },
            note: { en: 'That adds too much to Swan. Count how many times board runs on it.', th: 'แบบนั้นบวกให้ Swan มากเกินไป ลองนับว่า board ทำงานกับเรือลำนี้กี่ครั้ง' },
          },
          {
            id: 'd',
            text: { en: 'Swan 6', th: 'Swan 6' },
            note: {
              en: 'fleet[1] is Swan with crew 5; the loop calls board on it once, so its crew is 6.',
              th: 'fleet[1] คือ Swan ที่มี crew 5 ลูปเรียก board กับเรือลำนี้ 1 ครั้ง crew จึงเป็น 6',
            },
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
        en: 'Fix the program. It should do this: Pong keeps coins in a purse. Read whole numbers, one per line, until 0: each number is put in the purse (a negative number takes coins out). Use the class Purse and its method put, then print the coins left in the purse.\nYou have: a program that tries to do this but has more than one bug.\nDone when: you enter 5, 8, -3 and 0, and the screen shows 10.\nCheck: press \'Run\' first to see what goes wrong. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to find and fix bugs in code that uses methods and objects in a list.',
        th: '{learner} ช่วยแก้โปรแกรมให้ทำงานแบบนี้: ป๋องเก็บเหรียญไว้ในกระเป๋า รับจำนวนเต็มบรรทัดละตัวจนกว่าจะเจอ 0 แล้วใส่ทุกตัวลงกระเป๋า (จำนวนติดลบคือหยิบเหรียญออก) ใช้คลาส Purse และเมธอด put แล้วพิมพ์จำนวนเหรียญที่เหลือในกระเป๋า\nสิ่งที่มีให้: โปรแกรมที่พยายามทำงานนี้ แต่มีบั๊ก (จุดที่เขียนผิด) มากกว่า 1 ที่\nเสร็จเมื่อ: ป้อน 5, 8, -3 และ 0 แล้วจอขึ้น 10\nตรวจ: กด \'รัน\' ดูก่อนว่าผิดตรงไหน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การหาและแก้บั๊กในโค้ดที่ใช้เมธอดและออบเจกต์ในลิสต์',
      },
      task: {
        chip: { en: 'Fix · the coin purse', th: 'แก้บั๊ก · กระเป๋าเหรียญ' },
        look: 'blocks',
        goal: { en: 'Fill the Purse; print the coins left.', th: 'ใส่เหรียญลง Purse แล้วพิมพ์เหรียญที่เหลือ' },
        steps: [
          { en: 'Press [Run] and enter 5, 8, -3, 0.', th: 'กด [รัน] แล้วป้อน 5, 8, -3, 0' },
          { en: 'Find and fix every bug.', th: 'หาและแก้บั๊กให้ครบทุกจุด' },
          { en: 'Press [Run] again, then [Check].', th: 'กด [รัน] อีกครั้ง แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'It shows 10.', th: 'จอขึ้น 10' },
        why: { en: 'You\'ll fix a class and the method that changes it.', th: 'จะได้แก้คลาสและเมธอดที่แก้ค่าในคลาส' },
      },
      hint: {
        en: 'Press \'Run\' and read the error. When a method is called on an object, what does Python pass in first? Then: outside the class, which object holds the coins?',
        th: 'กด \'รัน\' แล้วอ่านข้อผิดพลาด เมื่อเรียกเมธอดผ่านออบเจกต์ Python ส่งอะไรเข้าไปเป็นตัวแรก แล้วนอกคลาส ออบเจกต์ไหนเป็นตัวเก็บเหรียญ',
      },
      ask: {
        kind: 'code',
        mode: 'fix',
        showHow: 'partial',
        starter: 'class Purse:\n    def __init__(self):\n        self.money = 0\n    def put(n):\n        self.money = self.money + n\n\np = Purse()\nn = int(input())\nwhile n != 0:\n    p.put(n)\n    n = int(input())\nprint(money)\n',
        visibleCases: [{ id: 'case-1', input: ['5', '8', '-3', '0'], expected: ['10'] }],
        skeleton: 'class Purse:\n    def __init__(self):\n        self.money = 0\n    # a method gets the object itself as its first parameter\n    def put(___, n):\n        self.money = self.money + n\n\np = Purse()\nn = int(input())\nwhile n != 0:\n    p.put(n)\n    n = int(input())\n# the coins are an attribute of the purse p\nprint(___)\n',
        skeletonTh: 'class Purse:\n    def __init__(self):\n        self.money = 0\n    # เมธอดได้รับออบเจกต์เองเป็นพารามิเตอร์ตัวแรก\n    def put(___, n):\n        self.money = self.money + n\n\np = Purse()\nn = int(input())\nwhile n != 0:\n    p.put(n)\n    n = int(input())\n# เหรียญเป็นแอตทริบิวต์ของกระเป๋า p\nprint(___)\n',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 5,
      prompt: {
        en: 'Finish the program: print the name of the longest boat (if two are equally long, the first of them).\nYou have: a starter that reads n, then n lines, each with a boat name and its whole-number length, and keeps a Boat for each one in the list fleet.\nDone when: you enter 3, then Kite 4, Swan 9 and Gull 6, and the screen shows Swan.\nCheck: press \'Run\' to try the example. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to write a program that uses methods and objects in a list.',
        th: '{learner} ช่วยเขียนโปรแกรมต่อให้เสร็จ: พิมพ์ชื่อเรือที่ยาวที่สุด (ถ้ายาวเท่ากัน ให้เอาลำที่มาก่อน)\nสิ่งที่มีให้: โค้ดเริ่มต้นที่รับ n แล้วรับอีก n บรรทัด แต่ละบรรทัดมีชื่อเรือและความยาวเป็นจำนวนเต็ม แล้วเก็บ Boat ของแต่ละลำไว้ในลิสต์ fleet\nเสร็จเมื่อ: ป้อน 3 แล้วตามด้วย Kite 4, Swan 9 และ Gull 6 ครบแล้ว จอขึ้น Swan\nตรวจ: กด \'รัน\' ลองกับตัวอย่างก่อน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การเขียนโปรแกรมที่ใช้เมธอดและออบเจกต์ในลิสต์',
      },
      task: {
        chip: { en: 'Write · the longest boat', th: 'เขียนเอง · เรือที่ยาวที่สุด' },
        look: 'blocks',
        goal: { en: 'Print the name of the longest boat.', th: 'พิมพ์ชื่อเรือที่ยาวที่สุด' },
        steps: [
          { en: 'Follow the # notes, then press [Run].', th: 'ทำตามโน้ต # แล้วกด [รัน]' },
          { en: 'Enter 3, \'Kite 4\', \'Swan 9\', \'Gull 6\'.', th: 'ป้อน 3, \'Kite 4\', \'Swan 9\', \'Gull 6\'' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'It shows Swan.', th: 'จอขึ้น Swan' },
        why: { en: 'You\'ll search a list of objects for the longest.', th: 'จะได้ค้นหาเรือที่ยาวที่สุดในลิสต์ออบเจกต์' },
      },
      hint: {
        en: 'Keep the best boat so far in one name. Visit every boat in fleet and swap in a boat only when it is strictly longer than the best so far.',
        th: 'เก็บเรือที่ดีที่สุดจนถึงตอนนี้ไว้ในชื่อเดียว ไล่ดูเรือทุกลำใน fleet แล้วเปลี่ยนเป็นลำใหม่เฉพาะเมื่อยาวกว่าลำที่ดีที่สุดจริง ๆ',
        math: [
          {
            en: 'start with the first boat; \'strictly longer\' (>) keeps the first of two equal boats',
            th: 'เริ่มจากเรือลำแรก และการใช้ \'ยาวกว่าจริง ๆ\' (>) ทำให้ได้ลำที่มาก่อนเมื่อยาวเท่ากัน',
          },
        ],
      },
      ask: {
        kind: 'code',
        mode: 'write',
        showHow: 'partial',
        starter: 'class Boat:\n    def __init__(self, name, length):\n        self.name = name\n        self.length = length\n\nn = int(input())\nfleet = []\nfor i in range(n):\n    name, length = input().split()\n    fleet.append(Boat(name, int(length)))\n# find the longest boat in fleet and print its name\n',
        visibleCases: [{ id: 'case-1', input: ['3', 'Kite 4', 'Swan 9', 'Gull 6'], expected: ['Swan'] }],
        skeleton: 'class Boat:\n    def __init__(self, name, length):\n        self.name = name\n        self.length = length\n\nn = int(input())\nfleet = []\nfor i in range(n):\n    name, length = input().split()\n    fleet.append(Boat(name, int(length)))\nbest = fleet[0]\nfor b in fleet:\n    # swap only when b is strictly longer\n    if b.length ___ best.length:\n        best = ___\nprint(___)\n',
        skeletonTh: 'class Boat:\n    def __init__(self, name, length):\n        self.name = name\n        self.length = length\n\nn = int(input())\nfleet = []\nfor i in range(n):\n    name, length = input().split()\n    fleet.append(Boat(name, int(length)))\nbest = fleet[0]\nfor b in fleet:\n    # เปลี่ยนเฉพาะเมื่อ b ยาวกว่าจริง ๆ\n    if b.length ___ best.length:\n        best = ___\nprint(___)\n',
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      program: 'challenge',
      points: 5,
      source: {
        en: 'HKICO Final Round 2024-2025 (Python), question 12: the code and the 5 choices as printed.',
        th: 'HKICO รอบชิงชนะเลิศ 2024-2025 (Python) ข้อ 12: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'Solve this challenge from a real HKICO paper. __init__ calls a method on the new object.\nWhich of the following will be printed after the execution of the following script?\nYou have: the code, 5 answers to pick from, and \'Hint 1\' below if you get stuck.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to solve a real exam question on methods and objects in a list.',
        th: 'ลองแก้โจทย์ท้าทายจากข้อสอบ HKICO จริงข้อนี้ __init__ เรียกเมธอดผ่านออบเจกต์ใหม่\nWhich of the following will be printed after the execution of the following script?\nรันสคริปต์นี้แล้ว จอจะพิมพ์ข้อใดออกมา\nสิ่งที่มีให้: โค้ด คำตอบให้เลือก 5 ข้อ และ \'คำใบ้ 1\' ด้านล่างถ้าติด\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การแก้ข้อสอบจริงเรื่องเมธอดและออบเจกต์ในลิสต์',
      },
      task: {
        chip: { en: 'Challenge · a real HKICO question', th: 'ท้าทาย · ข้อสอบ HKICO จริง' },
        look: 'blocks',
        goal: { en: 'Real HKICO question: what does it print?', th: 'ข้อสอบ HKICO จริง: โค้ดพิมพ์อะไรออกมา' },
        steps: [
          { en: 'Follow self.variable line by line.', th: 'ไล่ค่า self.variable ทีละบรรทัด' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? [Hint 1] is free.', th: 'ติดอยู่ใช่ไหม เปิด [คำใบ้ 1] ได้ฟรี' },
        ],
        done: { en: 'Your card matches what the code does.', th: 'ข้อที่เลือกตรงกับผลเมื่อรันโค้ด' },
        why: { en: 'You\'ll solve a real exam question on methods.', th: 'จะได้แก้ข้อสอบจริงเรื่องเมธอด' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'Old', th: 'Old' },
            note: {
              en: 'self.Change(self.variable) hands the text \'Old\' to the parameter var; var = \'New\' only changes that local name, so self.variable is still \'Old\'.',
              th: 'self.Change(self.variable) ส่งข้อความ \'Old\' ให้พารามิเตอร์ var แล้ว var = \'New\' แก้แค่ชื่อภายในนั้น self.variable จึงยังเป็น \'Old\'',
            },
          },
          {
            id: 'b',
            text: { en: 'New', th: 'New' },
            note: {
              en: 'That would need self.variable = \'New\' inside Change. Check which name var = \'New\' changes.',
              th: 'แบบนั้นต้องเขียน self.variable = \'New\' ใน Change ลองดูว่า var = \'New\' แก้ชื่อไหน',
            },
          },
          {
            id: 'c',
            text: { en: 'No Output', th: 'No Output (ไม่มีอะไรพิมพ์ออกมา)' },
            note: { en: 'print(obj.variable) runs at the end and shows the attribute.', th: 'print(obj.variable) ทำงานตอนท้ายและแสดงแอตทริบิวต์' },
          },
          {
            id: 'd',
            text: { en: 'Runtime Error', th: 'Runtime Error (เกิดข้อผิดพลาดตอนรัน)' },
            note: {
              en: 'Calling a method from __init__ through self is allowed, and Change has the two parameters it needs.',
              th: 'การเรียกเมธอดผ่าน self ใน __init__ ทำได้ และ Change มีพารามิเตอร์ 2 ตัวครบตามที่ต้องใช้',
            },
          },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
        ],
      },
    },
  ],
  hints: [
    {
      en: 'Follow obj=test(): __init__ stores self.variable, then calls Change with its value. Inside Change, which name does var = ... change?',
      th: 'ไล่ obj=test(): __init__ เก็บ self.variable แล้วเรียก Change พร้อมค่านั้น ใน Change บรรทัด var = ... แก้ชื่อไหน',
      math: [
        {
          en: 'assigning to a parameter changes only that local name; self.attr = ... changes the object',
          th: 'การกำหนดค่าให้พารามิเตอร์แก้แค่ชื่อภายในนั้น ส่วน self.attr = ... แก้ออบเจกต์',
        },
      ],
    },
    {
      en: 'Step by step:',
      th: 'ทีละขั้น:',
      math: [
        { en: 'obj=test(): self.variable = \'Old\'', th: 'obj=test(): self.variable = \'Old\'' },
        { en: 'self.Change(\'Old\'): var = \'Old\', then var = \'New\' changes only var', th: 'self.Change(\'Old\'): var = \'Old\' แล้ว var = \'New\' แก้แค่ var' },
        { en: 'self.variable is still \'Old\', so Old is printed. Answer: A', th: 'self.variable ยังเป็น \'Old\' จึงพิมพ์ Old ตอบข้อ A' },
      ],
    },
  ],
  recap: {
    en: 'A method is a def written inside the class. When you write obj.m(...), self is obj. A method uses self to read and change the object\'s values. A plain name or a name in the brackets only lives inside the method and does not change the object. A value a method sends back shows only if you print it. You can keep objects in a list and use a for loop to call a method on each one.',
    th: 'เมธอดคือ def ที่เขียนไว้ในคลาส เวลาเขียน obj.m(...) ตัว self ก็คือ obj เมธอดใช้ self อ่านและแก้ค่าของออบเจกต์ ส่วนชื่อธรรมดาหรือชื่อในวงเล็บของเมธอดใช้ได้แค่ข้างในเมธอด ไม่ได้เปลี่ยนออบเจกต์ ค่าที่เมธอดส่งกลับมาจะขึ้นบนจอก็ต่อเมื่อเราสั่ง print เราเก็บออบเจกต์ไว้ในลิสต์ได้ แล้วใช้ลูป for เรียกเมธอดทีละตัว',
  },
  notePrompt: { en: 'Why does a method need self, and what is self when you call k.sail()?', th: 'ทำไมเมธอดต้องมี self และ self คืออะไรเมื่อเรียก k.sail()' },
  trap: {
    line: 6,
    code: 'var = \'New\'',
    habit: null,
    trap: { en: 'Thinking that changing the parameter var changes self.variable.', th: 'คิดว่าการแก้พารามิเตอร์ var ทำให้ self.variable เปลี่ยน' },
    rule: {
      en: 'Only self.attr = ... changes an attribute; a parameter or plain name inside a method is local.',
      th: 'มีแค่ self.attr = ... ที่แก้แอตทริบิวต์ได้ พารามิเตอร์หรือชื่อธรรมดาในเมธอดเป็นชื่อภายใน',
    },
  },
};
