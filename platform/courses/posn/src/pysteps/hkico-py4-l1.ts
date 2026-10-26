// HKICO PY4 L1: def, calling and return (HKICO Python module 4, functions; the Owner-approved
// module 4 plan). Our own HKICO-style steps with 5 cards (A-E), fix and write code steps, and the challenge on
// HKICO Python sample question paper 0.1, question 6 with its code and 5 choices as printed.
// Recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/hkico-py4-l1.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoPy4L1: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-py4-l1',
  module: 'hkico-py-functions',
  order: 1,
  time: 20,
  language: 'python',
  title: { en: 'def, calling and return', th: 'def การเรียกใช้ และ return' },
  story: {
    en: 'The Beacon workshop. Wun writes a recipe card for a little machine with def; the machine works only when it is called, and return hands its result back.',
    th: 'โรงช่างที่ประภาคาร วุ้นเขียนการ์ดสูตรเครื่องจักรเล็ก ๆ ด้วย def เครื่องจะทำงานก็ต่อเมื่อเราเรียกใช้ และ return ส่งผลลัพธ์กลับมา',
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
            text: { en: '8', th: '8' },
            note: { en: 'That is print(double(4)). Look again at what is done with the value double gives back.', th: 'นั่นคือ print(double(4)) ลองดูอีกครั้งว่าโค้ดเอาค่าที่ double คืนมาไปทำอะไรต่อ' },
          },
          {
            id: 'b',
            text: { en: '10', th: '10' },
            note: { en: 'That is double(4 + 1). Check which comes first here: the call or the + 1.', th: 'นั่นคือ double(4 + 1) ลองเช็กว่าข้อนี้อะไรทำก่อน การเรียกฟังก์ชัน (function: ชุดคำสั่งที่ตั้งชื่อไว้แล้วเรียกใช้ได้) หรือการบวก 1' },
          },
          {
            id: 'c',
            text: { en: '9', th: '9' },
            note: { en: 'double(4) puts 4 into n and returns 4 * 2 = 8; then 8 + 1 = 9 is printed.', th: 'double(4) ใส่ 4 ลงใน n และคืนค่า 4 * 2 = 8 จากนั้นพิมพ์ 8 + 1 = 9' },
          },
          {
            id: 'd',
            text: { en: 'None', th: 'None' },
            note: {
              en: 'double has a return, so it does hand a value back. Only a function with no return gives None.',
              th: 'double มี return จึงคืนค่ากลับมาจริง ฟังก์ชันที่ไม่มี return เท่านั้นที่ให้ None',
            },
          },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'Python can run this program without an error.', th: 'Python รันโปรแกรมนี้ได้โดยไม่มีข้อผิดพลาด' } },
        ],
      },
    },
    {
      id: 'return-or-print',
      phase: 'learn',
      program: 'return-or-print',
      runner: 'return-or-print',
      points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Watch which line runs when. def only stores the function. What does greet hand back?',
        th: 'ดูว่าบรรทัดไหนทำงานตอนไหน def แค่เก็บฟังก์ชันไว้ แล้ว greet คืนค่าอะไรกลับมา',
        math: [{ en: 'a function with no return gives back None', th: 'ฟังก์ชันที่ไม่มี return จะคืนค่า None' }],
      },
      ask: {
        kind: 'choice',
        mode: 'true',
        many: true,
        count: 2,
        options: [
          {
            id: 'a',
            text: { en: 'The body of greet runs when Python reads the def line.', th: 'ส่วนในของ greet ทำงานตอนที่ Python อ่านบรรทัด def' },
            note: { en: 'def only stores the function. The body runs at the call greet(\'Wun\').', th: 'def แค่เก็บฟังก์ชันไว้ ส่วนในจะทำงานตอนเรียก greet(\'Wun\')' },
          },
          {
            id: 'b',
            text: { en: 'greet(\'Wun\') prints Hi Wun.', th: 'greet(\'Wun\') พิมพ์ Hi Wun' },
            note: { en: 'The call puts \'Wun\' into name, and the body prints Hi Wun.', th: 'การเรียกใส่ \'Wun\' ลงใน name แล้วส่วนในพิมพ์ Hi Wun' },
          },
          {
            id: 'c',
            text: { en: 'r is None, because greet has no return.', th: 'r เป็น None เพราะ greet ไม่มี return' },
            note: { en: 'greet shows a line but hands nothing back, so r gets None.', th: 'greet แสดงบรรทัดหนึ่งบนจอแต่ไม่คืนค่าอะไร r จึงได้ None' },
          },
          {
            id: 'd',
            text: { en: 'The last line printed is Hi Wun.', th: 'บรรทัดสุดท้ายที่พิมพ์คือ Hi Wun' },
            note: { en: 'print(r) runs after the call. Check what r holds at that point.', th: 'print(r) ทำงานหลังการเรียก ลองเช็กว่าตอนนั้น r เก็บค่าอะไรอยู่' },
          },
        ],
      },
    },
    {
      id: 'early-return',
      phase: 'practise',
      program: 'early-return',
      points: 2,
      prompt: {
        en: 'Careful: a return ends the call. What is the output of the following code? Pick 1, then press \'Check\'.',
        th: 'ระวัง return จบการทำงานของฟังก์ชันทันที\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: { en: 'Follow each call to its first return. Does any line after a return run?', th: 'ไล่แต่ละการเรียกไปจนถึง return ตัวแรก มีบรรทัดไหนหลัง return ที่ได้ทำงานไหม' },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'big\nsmall', th: 'big\nsmall' },
            note: {
              en: 'check(7) returns big at the first return; check(2) skips the if and returns small. print(\'done\') sits after a return, so it never runs.',
              th: 'check(7) คืน big ที่ return ตัวแรก ส่วน check(2) ข้าม if แล้วคืน small บรรทัด print(\'done\') อยู่หลัง return จึงไม่เคยทำงาน',
            },
          },
          {
            id: 'b',
            text: { en: 'big\nsmall\ndone', th: 'big\nsmall\ndone' },
            note: {
              en: 'Look where print(\'done\') sits. Does a line after a return ever run?',
              th: 'ลองดูว่า print(\'done\') อยู่ตรงไหน บรรทัดหลัง return ได้ทำงานบ้างไหม',
            },
          },
          {
            id: 'c',
            text: { en: 'big\nbig', th: 'big\nbig' },
            note: { en: 'Follow check(2) on its own: is 2 > 5 True? Then see which return it reaches.', th: 'ลองไล่ check(2) แยกต่างหาก 2 > 5 เป็น True ไหม แล้วดูว่าไปถึง return ตัวไหน' },
          },
          {
            id: 'd',
            text: { en: 'small\nbig', th: 'small\nbig' },
            note: { en: 'The calls run in order: check(7) is printed first.', th: 'การเรียกทำงานตามลำดับ จึงพิมพ์ check(7) ก่อน' },
          },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'Python can run this program without an error.', th: 'Python รันโปรแกรมนี้ได้โดยไม่มีข้อผิดพลาด' } },
        ],
      },
    },
    {
      id: 'print-not-return',
      phase: 'practise',
      program: 'print-not-return',
      points: 2,
      prompt: {
        en: 'What is the output of the following code? Pick 1, then press \'Check\'.',
        th: 'What is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: { en: 'add shows a + b on the screen. What does it hand back to total?', th: 'add แสดง a + b บนจอ แล้วส่งค่าอะไรกลับไปให้ total' },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '5\n5', th: '5\n5' },
            note: { en: 'That needs return a + b in add as well. Check what add hands back to total.', th: 'แบบนั้นต้องมี return a + b ใน add ด้วย ลองเช็กว่า add ส่งค่าอะไรกลับไปให้ total' },
          },
          { id: 'b', text: { en: '5', th: '5' }, note: { en: 'print(total) runs too, so there is a second line.', th: 'print(total) ก็ทำงานด้วย จึงมีบรรทัดที่สอง' } },
          {
            id: 'c',
            text: { en: 'None\n5', th: 'None\n5' },
            note: { en: 'Check the order: which runs first, the call to add or print(total)?', th: 'ลองดูลำดับ อะไรทำงานก่อน การเรียก add หรือ print(total)' },
          },
          {
            id: 'd',
            text: { en: '5\nNone', th: '5\nNone' },
            note: {
              en: 'add(2, 3) prints 5 but has no return, so total is None and the last line is None.',
              th: 'add(2, 3) พิมพ์ 5 แต่ไม่มี return ดังนั้น total เป็น None และบรรทัดสุดท้ายคือ None',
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
        en: 'The workshop has a squaring machine. Read a whole number n and print n × n + 1, using a function square(n) that gives back n * n.\nIn the example we enter 4, so the screen should show 17.\nPress \'Run\' first, fix the bugs, then press \'Check\'. Careful: there is more than one bug.',
        th: 'โรงช่างมีเครื่องยกกำลังสอง รับจำนวนเต็ม n แล้วพิมพ์ n × n + 1 โดยใช้ฟังก์ชัน square(n) ที่คืนค่า n * n\nในตัวอย่าง ป้อน 4 จอจึงควรขึ้น 17\n{learner} กด \'รัน\' ดูก่อน แก้บั๊กให้ถูก แล้วกด \'ตรวจคำตอบ\' ระวังนะ บั๊กมีมากกว่า 1 ที่',
      },
      hint: {
        en: 'Press \'Run\' with 4 and read the error. input() gives text. And can 1 be added to what a function prints, or only to what it returns?',
        th: 'กด \'รัน\' ด้วย 4 แล้วอ่านข้อผิดพลาด input() ให้ข้อความ และบวก 1 กับสิ่งที่ฟังก์ชันพิมพ์ได้ไหม หรือบวกได้เฉพาะสิ่งที่ฟังก์ชันคืนค่า',
      },
      ask: {
        kind: 'code',
        mode: 'fix',
        starter: 'def square(n):\n    print(n * n)\n\nn = input()\nprint(square(n) + 1)\n',
        visibleCases: [{ id: 'case-1', input: ['4'], expected: ['17'] }],
        skeleton: 'def square(n):\n    # hand n * n back to the caller (do not print it here)\n    ___ n * n\n\nn = ___(input())\nprint(square(n) + 1)\n',
        skeletonTh: 'def square(n):\n    # คืนค่า n * n ให้ผู้เรียก (ไม่ต้องพิมพ์ตรงนี้)\n    ___ n * n\n\nn = ___(input())\nprint(square(n) + 1)\n',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 5,
      prompt: {
        en: 'Write a program with a function perimeter(w, h) that returns the perimeter of a w by h rectangle. Read two whole numbers w and h on two lines and print perimeter(w, h).\nIn the example we enter 3 and 5, so the screen should show 16.\nPress \'Run\' to try it, then press \'Check\'.',
        th: '{learner} ช่วยเขียนโปรแกรมที่มีฟังก์ชัน perimeter(w, h) ที่คืนค่าความยาวรอบรูปของสี่เหลี่ยมผืนผ้าขนาด w คูณ h รับจำนวนเต็ม w และ h คนละบรรทัด แล้วพิมพ์ perimeter(w, h)\nในตัวอย่าง ป้อน 3 และ 5 จอควรขึ้น 16\nกด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'The function works out the answer and hands it back with return; the main part reads the two numbers and prints what the function gives back.',
        th: 'ฟังก์ชันคำนวณคำตอบแล้วส่งกลับด้วย return ส่วนโปรแกรมหลักรับตัวเลข 2 ตัวและพิมพ์ค่าที่ฟังก์ชันคืนมา',
        math: [{ en: 'perimeter = 2 × (w + h)', th: 'ความยาวรอบรูป = 2 × (w + h)' }],
      },
      ask: {
        kind: 'code',
        mode: 'write',
        starter: '# 1. def perimeter(w, h): return the perimeter\n\n# 2. Read w and h, then print perimeter(w, h)\n',
        visibleCases: [{ id: 'case-1', input: ['3', '5'], expected: ['16'] }],
        skeleton: 'def perimeter(w, h):\n    # hand the perimeter back\n    ___ 2 * (w + h)\n\nw = int(input())\nh = int(input())\nprint(___)\n',
        skeletonTh: 'def perimeter(w, h):\n    # คืนค่าความยาวรอบรูป\n    ___ 2 * (w + h)\n\nw = int(input())\nh = int(input())\nprint(___)\n',
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      program: 'challenge',
      points: 5,
      source: {
        en: 'HKICO Python sample question paper 0.1, question 6: the code and the 5 choices as printed.',
        th: 'ข้อสอบตัวอย่าง HKICO Python ชุด 0.1 ข้อ 6: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'Challenge from a real HKICO paper! A function can be defined inside another one. Which return runs first? What is the output of the following function call Pick 1, then press \'Check\'. Stuck? Open \'Hint 1\' below.',
        th: 'โจทย์ท้าทายจากข้อสอบ HKICO จริง! ฟังก์ชันประกาศไว้ในฟังก์ชันอื่นได้ return ตัวไหนทำงานก่อน\nWhat is the output of the following function call\nเรียกฟังก์ชันแบบนี้แล้วได้ผลลัพธ์อะไร\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '5', th: '5' },
            note: { en: 'return a is never reached: the return before it already ended the call.', th: 'ไปไม่ถึง return a เพราะ return ก่อนหน้าจบการเรียกไปแล้ว' },
          },
          {
            id: 'b',
            text: { en: '15', th: '15' },
            note: {
              en: 'outerFun(5, 10) returns innerFun(5, 10), which is 5 + 10 = 15. That return ends the call, so return a never runs.',
              th: 'outerFun(5, 10) คืนค่า innerFun(5, 10) หรือก็คือ 5 + 10 = 15 และ return นั้นจบการเรียกทันที return a จึงไม่ได้ทำงาน',
            },
          },
          {
            id: 'c',
            text: { en: '(15, 5)', th: '(15, 5)' },
            note: { en: 'Two return lines do not make a tuple: the first return ends the call.', th: 'return 2 บรรทัดไม่ได้รวมเป็นทูเพิล return ตัวแรกจบการเรียกทันที' },
          },
          {
            id: 'd',
            text: { en: '10', th: '10' },
            note: { en: 'Look at what innerFun returns: is it b alone?', th: 'ลองดูว่า innerFun คืนค่าอะไร ใช่ b ตัวเดียวหรือเปล่า' },
          },
          {
            id: 'e',
            text: { en: 'Syntax Error', th: 'Syntax Error' },
            note: {
              en: 'A def inside a def is allowed, and a line after a return is allowed too (it just never runs).',
              th: 'การมี def ซ้อนใน def ทำได้ และบรรทัดหลัง return ก็เขียนได้ (แค่ไม่เคยทำงาน)',
            },
          },
        ],
      },
    },
  ],
  hints: [
    {
      en: 'Follow the call outerFun(5, 10) line by line. Which return is reached first, and what does it hand back?',
      th: 'ไล่การเรียก outerFun(5, 10) ทีละบรรทัด Python เจอ return ตัวไหนก่อน และคืนค่าอะไร',
      math: [{ en: 'a return ends the call at once', th: 'return จบการเรียกทันที' }],
    },
    {
      en: 'Step by step:',
      th: 'ทีละขั้น:',
      math: [
        { en: 'outerFun(5, 10): a = 5, b = 10; the inner def only stores innerFun', th: 'outerFun(5, 10): a = 5, b = 10 และ def ข้างในแค่เก็บ innerFun ไว้' },
        { en: 'return innerFun(5, 10) → 5 + 10 = 15, and the call ends', th: 'return innerFun(5, 10) → 5 + 10 = 15 แล้วการเรียกจบลง' },
        { en: 'return a never runs, so 15 is printed. Answer: B', th: 'return a ไม่ได้ทำงาน จึงพิมพ์ 15 ตอบข้อ B' },
      ],
    },
  ],
  recap: {
    en: 'def saves a function. The code inside runs only when you call it. The values in the brackets of the call go into the names in the def, in order. return sends a value back and ends the call at once. With no return, the function gives None. print only shows a value on the screen, so you cannot do sums with what a function prints.',
    th: 'def เก็บฟังก์ชันไว้ก่อน โค้ดข้างในจะทำงานก็ต่อเมื่อเราเรียกใช้ ค่าในวงเล็บตอนเรียกจะไปลงชื่อในวงเล็บของ def ตามลำดับ return ส่งค่ากลับมาและจบการเรียกทันที ถ้าไม่มี return ฟังก์ชันจะให้ None ส่วน print แค่โชว์ค่าขึ้นบนจอ เราจึงเอาสิ่งที่ฟังก์ชันพิมพ์ไปคิดเลขต่อไม่ได้',
  },
  notePrompt: { en: 'What is the difference between a function that prints its answer and one that returns it?', th: 'ฟังก์ชันที่พิมพ์คำตอบ ต่างจากฟังก์ชันที่คืนค่าคำตอบอย่างไร' },
  trap: {
    line: 5,
    code: 'return a',
    habit: null,
    trap: { en: 'Thinking both return lines run and give two values.', th: 'คิดว่า return ทั้งสองบรรทัดทำงานและให้ 2 ค่า' },
    rule: { en: 'The first return that runs ends the call; lines after it are never reached.', th: 'return ตัวแรกที่ทำงานจะจบการเรียกทันที บรรทัดหลังจากนั้นจะไม่ได้ทำงาน' },
  },
};
