// HKICO PY4 L5: Recursion (HKICO Python module 4, functions; the Owner-approved
// module 4 plan). Our own HKICO-style steps with 5 cards (A-E), fix and write code steps, and the challenge on
// HKICO Final Round 2019-2020 mock paper (Python), question 13 with its code and 5 choices as printed.
// Recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/hkico-py4-l5.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoPy4L5: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-py4-l5',
  module: 'hkico-py-functions',
  order: 5,
  time: 20,
  language: 'python',
  title: { en: 'Recursion', th: 'การเรียกตัวเอง (recursion)' },
  story: {
    en: 'Nested crates in the workshop. To count the crates, Pong opens one and asks the same question about the smaller crate inside, until the last crate is empty.',
    th: 'ลังซ้อนกันในโรงช่าง เพื่อจะนับลัง ป๋องเปิดลังหนึ่งใบแล้วถามคำถามเดิมกับลังที่เล็กกว่าข้างใน จนถึงลังใบสุดท้ายที่ว่างเปล่า',
  },
  steps: [
    {
      id: 'predict',
      phase: 'predict',
      program: 'predict',
      points: 0,
      prompt: {
        en: 'Read the code and guess what it prints. This one has no points.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if your guess was right.\nYou\'ll learn: how much you already know about recursion.',
        th: 'อ่านโค้ด แล้วลองทายว่าจอจะพิมพ์อะไร ข้อนี้ไม่คิดคะแนน\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าทายถูกไหม\nสิ่งที่จะได้เรียนรู้: ตัวเองรู้เรื่องการเรียกตัวเอง (recursion) มากแค่ไหนแล้ว',
      },
      task: {
        chip: { en: 'Guess · recursion', th: 'ลองทาย · การเรียกตัวเอง' },
        look: 'blocks',
        goal: { en: 'What does this code print? Have a guess.', th: 'โค้ดนี้พิมพ์อะไร ลองทายดู' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'You picked 1 card and pressed [Check].', th: 'เลือก 1 ข้อและกด [ตรวจคำตอบ] แล้ว' },
        why: { en: 'You\'ll find out what you already know about recursion.', th: 'จะได้รู้ว่าตอนนี้รู้เรื่องการเรียกตัวเองแค่ไหนแล้ว' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '0', th: '0' },
            note: {
              en: 'count(3) is not the base case: it adds 1 and asks count(2), and so on down to count(0).',
              th: 'count(3) ไม่ใช่กรณีฐาน จึงบวก 1 แล้วถาม count(2) ต่อไปเรื่อย ๆ จนถึง count(0)',
            },
          },
          {
            id: 'b',
            text: { en: '4', th: '4' },
            note: {
              en: 'count(0) is the base case and adds nothing. Trace each call above the base case carefully.',
              th: 'count(0) เป็นกรณีฐานและไม่ได้บวกอะไร ลองไล่การเรียกแต่ละครั้งที่อยู่เหนือก่อนถึงกรณีฐานให้รอบคอบ',
            },
          },
          {
            id: 'c',
            text: { en: '3', th: '3' },
            note: { en: 'count(3) = 1 + count(2) = 1 + 1 + count(1) = 1 + 1 + 1 + count(0) = 3.', th: 'count(3) = 1 + count(2) = 1 + 1 + count(1) = 1 + 1 + 1 + count(0) = 3' },
          },
          {
            id: 'd',
            text: { en: '6', th: '6' },
            note: {
              en: 'That is return n + count(n - 1), which adds 3 + 2 + 1. Here each call adds 1.',
              th: 'นั่นคือ return n + count(n - 1) ที่บวก 3 + 2 + 1 แต่ข้อนี้แต่ละการเรียกบวก 1',
            },
          },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'Python can run this program without an error.', th: 'Python รันโปรแกรมนี้ได้โดยไม่มีข้อผิดพลาด' } },
        ],
      },
    },
    {
      id: 'call-stack',
      phase: 'learn',
      program: 'call-stack',
      runner: 'call-stack',
      points: 2,
      prompt: {
        en: 'Press \'Next line\' until the program finishes. Then tick the 2 true sentences.\nYou have: the program, its boxes, and 4 sentences.\nDone when: 2 sentences are ticked.\nCheck: press \'Check\' to see if both are right.\nYou\'ll learn: to follow code with recursion one line at a time.',
        th: 'กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ แล้วติ๊ก 2 ข้อที่ถูก\nสิ่งที่มีให้: โปรแกรม กล่องเก็บค่า และประโยค 4 ข้อ\nเสร็จเมื่อ: ติ๊กครบ 2 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกทั้ง 2 ข้อไหม\nสิ่งที่จะได้เรียนรู้: การไล่ดูโค้ดเรื่องการเรียกตัวเอง (recursion) ทีละบรรทัด',
      },
      task: {
        chip: { en: 'Learn · in and out of calls', th: 'เรียนรู้ · เข้าและออกจากการเรียก' },
        look: 'next',
        goal: { en: 'Which 2 sentences are true for this program?', th: 'ประโยค 2 ข้อไหนที่ถูกกับโปรแกรมนี้' },
        steps: [
          { en: 'Press [Next line] until the end.', th: 'กด [บรรทัดถัดไป] จนจบ' },
          { en: 'Watch the in and out lines print.', th: 'ดูบรรทัด in และ out ที่พิมพ์ออกมา' },
          { en: 'Tick 2, then press [Check].', th: 'ติ๊ก 2 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your 2 ticks match what the program did.', th: '2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำ' },
        why: { en: 'You\'ll see each call wait for the one inside it.', th: 'จะได้เห็นว่าแต่ละการเรียกรอการเรียกข้างในให้เสร็จก่อน' },
      },
      hint: {
        en: 'Each call waits at down(n - 1) until the smaller call has finished. Keep a list of the calls that are still waiting.',
        th: 'แต่ละการเรียกจะรออยู่ที่ down(n - 1) จนกว่าการเรียกที่เล็กกว่าจะจบ ให้จดรายการการเรียกที่ยังรออยู่',
      },
      ask: {
        kind: 'choice',
        mode: 'true',
        many: true,
        count: 2,
        options: [
          {
            id: 'a',
            text: { en: 'out 2 is printed before out 1.', th: 'out 2 พิมพ์ออกมาก่อน out 1' },
            note: { en: 'down(2) waits for down(1) to finish, so out 1 comes first.', th: 'down(2) รอให้ down(1) จบก่อน out 1 จึงมาก่อน' },
          },
          {
            id: 'b',
            text: { en: 'down is called 3 times: with 2, 1 and 0.', th: 'Python เรียก down 3 ครั้ง: ด้วย 2, 1 และ 0' },
            note: { en: 'down(2) calls down(1), which calls down(0), the base case.', th: 'down(2) เรียก down(1) แล้ว down(1) เรียก down(0) ที่เป็นกรณีฐาน' },
          },
          {
            id: 'c',
            text: { en: 'The base case is print(\'in\', n).', th: 'กรณีฐานคือ print(\'in\', n)' },
            note: { en: 'The base case is n == 0: it prints go and returns without calling down again.', th: 'กรณีฐานคือ n == 0 ตอนนั้นจะพิมพ์ go แล้ว return โดยไม่เรียก down อีก' },
          },
          {
            id: 'd',
            text: { en: 'go is the third line printed.', th: 'go เป็นบรรทัดที่สามที่พิมพ์' },
            note: { en: 'The lines are in 2, in 1, go, out 1, out 2.', th: 'บรรทัดคือ in 2, in 1, go, out 1, out 2' },
          },
        ],
      },
    },
    {
      id: 'power',
      phase: 'practise',
      program: 'power',
      points: 2,
      prompt: {
        en: 'Work out what the code prints.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses recursion.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้การเรียกตัวเอง (recursion)',
      },
      task: {
        chip: { en: 'Practise · power by recursion', th: 'ฝึก · ยกกำลังด้วยการเรียกตัวเอง' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'Follow e down to 0.', th: 'ไล่ e ลงไปจนถึง 0' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code does.', th: 'ข้อที่เลือกตรงกับผลเมื่อรันโค้ด' },
        why: { en: 'You\'ll follow a recursive function to its base case.', th: 'จะได้ไล่ฟังก์ชันเรียกตัวเองจนถึงกรณีฐาน' },
      },
      hint: {
        en: 'Write the calls one under another until e is 0, then multiply on the way back.',
        th: 'เขียนการเรียกต่อกันลงมาจน e เป็น 0 แล้วคูณกลับขึ้นไป',
        math: [{ en: 'power(b, e) = b × power(b, e - 1), power(b, 0) = 1', th: 'power(b, e) = b × power(b, e - 1) และ power(b, 0) = 1' }],
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '8', th: '8' },
            note: { en: 'That is power(2, 3). Check how many times 2 is multiplied when e is 4.', th: 'นั่นคือ power(2, 3) ลองเช็กว่าเมื่อ e เป็น 4 ต้องคูณ 2 ทั้งหมดกี่ตัว' },
          },
          {
            id: 'b',
            text: { en: '16', th: '16' },
            note: { en: 'power(2, 4) = 2 × 2 × 2 × 2 × power(2, 0) = 2 × 2 × 2 × 2 × 1 = 16.', th: 'power(2, 4) = 2 × 2 × 2 × 2 × power(2, 0) = 2 × 2 × 2 × 2 × 1 = 16' },
          },
          {
            id: 'c',
            text: { en: '0', th: '0' },
            note: {
              en: 'That is a base case of return 0, which makes every product 0. Here the base case returns 1.',
              th: 'นั่นคือกรณีฐาน return 0 ที่ทำให้ผลคูณเป็น 0 หมด แต่ข้อนี้กรณีฐานคืนค่า 1',
            },
          },
          {
            id: 'd',
            text: { en: '32', th: '32' },
            note: { en: 'That is power(2, 5). The base case power(2, 0) gives 1, not another 2.', th: 'นั่นคือ power(2, 5) กรณีฐาน power(2, 0) ให้ 1 ไม่ใช่ 2 อีกตัว' },
          },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'Python can run this program without an error.', th: 'Python รันโปรแกรมนี้ได้โดยไม่มีข้อผิดพลาด' } },
        ],
      },
    },
    {
      id: 'reverse',
      phase: 'practise',
      program: 'reverse',
      points: 2,
      prompt: {
        en: 'Work out what the code prints. Careful: look where s[0] goes.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses recursion.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา ระวัง ดูว่า s[0] ไปอยู่ตรงไหน\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้การเรียกตัวเอง (recursion)',
      },
      task: {
        chip: { en: 'Practise · reverse a word', th: 'ฝึก · กลับคำ' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'Look where the first letter goes.', th: 'ดูว่าตัวอักษรแรกไปอยู่ตรงไหน' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code does.', th: 'ข้อที่เลือกตรงกับผลเมื่อรันโค้ด' },
        why: { en: 'You\'ll see recursion build a word back to front.', th: 'จะได้เห็นการเรียกตัวเองสร้างคำจากหลังมาหน้า' },
      },
      hint: {
        en: 'Each call keeps its first letter and puts it after the result for the rest of the word.',
        th: 'แต่ละการเรียกเก็บตัวอักษรแรกไว้ แล้ววางไว้หลังผลลัพธ์ของส่วนที่เหลือของคำ',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'cat', th: 'cat' },
            note: { en: 'That is s[0] + rev(s[1:]). Here the first letter is added at the end.', th: 'นั่นคือ s[0] + rev(s[1:]) แต่ข้อนี้เอาตัวอักษรแรกไปต่อไว้ท้าย' },
          },
          {
            id: 'b',
            text: { en: 't', th: 't' },
            note: {
              en: 'Every call adds its own first letter on the way back, so all three letters are kept.',
              th: 'ทุกการเรียกต่อตัวอักษรแรกของตัวเองตอนกลับขึ้นมา ตัวอักษรทั้งสามตัวจึงยังอยู่',
            },
          },
          {
            id: 'c',
            text: { en: 'c', th: 'c' },
            note: { en: 'rev(\'cat\') puts its first letter \'c\' at the end, not at the beginning.', th: 'rev(\'cat\') วางตัวอักษรแรก \'c\' ไว้ข้างหลัง ไม่ใช่ข้างหน้า' },
          },
          {
            id: 'd',
            text: { en: 'tac', th: 'tac' },
            note: {
              en: 'rev(\'t\') = \'\' + \'t\' = \'t\'; rev(\'at\') = \'t\' + \'a\' = \'ta\'; rev(\'cat\') = \'ta\' + \'c\' = \'tac\'.',
              th: 'rev(\'t\') = \'\' + \'t\' = \'t\' จากนั้น rev(\'at\') = \'t\' + \'a\' = \'ta\' และ rev(\'cat\') = \'ta\' + \'c\' = \'tac\'',
            },
          },
          {
            id: 'e',
            text: { en: 'Error', th: 'Error' },
            note: { en: 's[1:] gets shorter each call, so s == \'\' is reached and the calls stop.', th: 's[1:] สั้นลงทุกการเรียก จึงถึง s == \'\' และการเรียกหยุดลง' },
          },
        ],
      },
    },
    {
      id: 'fix',
      phase: 'fix',
      points: 5,
      prompt: {
        en: 'Fix the program. It should do this: Read a whole number n (0 or more) and print 1 + 2 + ... + n, worked out by the recursive function total(n). For n = 0 the sum is 0.\nYou have: a program that tries to do this but has more than one bug.\nDone when: you enter 4 and the screen shows 10.\nCheck: press \'Run\' first to see what goes wrong. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to find and fix bugs in code that uses recursion.',
        th: '{learner} ช่วยแก้โปรแกรมให้ทำงานแบบนี้: รับจำนวนเต็ม n (ตั้งแต่ 0 ขึ้นไป) แล้วพิมพ์ 1 + 2 + ... + n ที่คำนวณด้วยฟังก์ชันเรียกตัวเอง (recursive function: ฟังก์ชันที่เรียกตัวเองกับโจทย์ที่เล็กลง) total(n) เมื่อ n = 0 ผลรวมคือ 0\nสิ่งที่มีให้: โปรแกรมที่พยายามทำงานนี้ แต่มีบั๊ก (จุดที่เขียนผิด) มากกว่า 1 ที่\nเสร็จเมื่อ: ป้อน 4 แล้วจอขึ้น 10\nตรวจ: กด \'รัน\' ดูก่อนว่าผิดตรงไหน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การหาและแก้บั๊กในโค้ดที่ใช้การเรียกตัวเอง (recursion)',
      },
      task: {
        chip: { en: 'Fix · sum to n', th: 'แก้บั๊ก · ผลรวมถึง n' },
        look: 'blocks',
        goal: { en: 'Make total(n) add 1 + 2 + ... + n.', th: 'ให้ total(n) บวก 1 + 2 + ... + n' },
        steps: [
          { en: 'Press [Run] and enter 4.', th: 'กด [รัน] แล้วป้อน 4' },
          { en: 'Find and fix every bug.', th: 'หาและแก้บั๊กให้ครบทุกจุด' },
          { en: 'Press [Run] again, then [Check].', th: 'กด [รัน] อีกครั้ง แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'It shows 10.', th: 'จอขึ้น 10' },
        why: { en: 'You\'ll fix a recursive function and its base case.', th: 'จะได้แก้ฟังก์ชันเรียกตัวเองและกรณีฐาน' },
      },
      hint: {
        en: 'Press \'Run\' with 4 and read the error. Does each call ask about a smaller number? And which base case also works when n is 0?',
        th: 'กด \'รัน\' ด้วย 4 แล้วอ่านข้อผิดพลาด แต่ละการเรียกถามถึงตัวเลขที่เล็กลงไหม และกรณีฐานแบบไหนที่ใช้ได้เมื่อ n เป็น 0 ด้วย',
        math: [{ en: 'sum to n = n + sum to (n - 1); sum to 0 = 0', th: 'ผลรวมถึง n = n + ผลรวมถึง (n - 1) และผลรวมถึง 0 = 0' }],
      },
      ask: {
        kind: 'code',
        mode: 'fix',
        showHow: 'partial',
        starter: 'def total(n):\n    if n == 1:\n        return 1\n    return n + total(n)\n\nn = int(input())\nprint(total(n))\n',
        visibleCases: [{ id: 'case-1', input: ['4'], expected: ['10'] }],
        skeleton: 'def total(n):\n    # the base case must also cover n = 0\n    if n == ___:\n        return ___\n    # ask about a smaller number\n    return n + total(___)\n\nn = int(input())\nprint(total(n))\n',
        skeletonTh: 'def total(n):\n    # กรณีฐานต้องครอบคลุม n = 0 ด้วย\n    if n == ___:\n        return ___\n    # ถามถึงตัวเลขที่เล็กลง\n    return n + total(___)\n\nn = int(input())\nprint(total(n))\n',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 5,
      // Relief 11:25 P2: a pass with len(str(n)) or a loop still points to recursion.
      passNote: {
        en: 'Right! If your digits(n) did not call itself, try it again with recursion: a number below 10 has 1 digit, otherwise it has 1 + digits(n // 10).',
        th: 'ถูกแล้ว! ถ้า digits(n) ที่เขียนยังไม่ได้เรียกตัวเอง ลองเขียนใหม่แบบเรียกตัวเอง: จำนวนที่น้อยกว่า 10 มี 1 หลัก นอกนั้นมี 1 + digits(n // 10) หลัก',
      },
      prompt: {
        en: 'Write a recursive function digits(n) that returns how many digits a whole number n (0 or more) has. Read n and print digits(n).\nYou have: an editor with lines that start with #. They list the steps (these are notes, not code that runs).\nDone when: you enter 4071 and the screen shows 4.\nCheck: press \'Run\' to try the example. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to write a program that uses recursion.',
        th: '{learner} ช่วยเขียนฟังก์ชันเรียกตัวเอง digits(n) ที่คืนค่าจำนวนหลักของจำนวนเต็ม n (ตั้งแต่ 0 ขึ้นไป) รับ n แล้วพิมพ์ digits(n)\nสิ่งที่มีให้: ช่องเขียนโค้ดที่มีบรรทัดขึ้นต้นด้วย # บอกขั้นตอนไว้ให้ (บรรทัดพวกนี้เป็นโน้ต ไม่ทำงาน)\nเสร็จเมื่อ: ป้อน 4071 แล้วจอขึ้น 4\nตรวจ: กด \'รัน\' ลองกับตัวอย่างก่อน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การเขียนโปรแกรมที่ใช้การเรียกตัวเอง (recursion)',
      },
      task: {
        chip: { en: 'Write · count the digits', th: 'เขียนเอง · นับหลัก' },
        look: 'blocks',
        goal: { en: 'digits(n) returns how many digits n has.', th: 'digits(n) ส่งจำนวนหลักของ n กลับมา' },
        steps: [
          { en: 'Follow the # notes in the editor.', th: 'ทำตามโน้ต # ในช่องเขียนโค้ด' },
          { en: 'Press [Run] and enter 4071.', th: 'กด [รัน] แล้วป้อน 4071' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'It shows 4.', th: 'จอขึ้น 4' },
        why: { en: 'You\'ll write your own recursive function.', th: 'จะได้เขียนฟังก์ชันเรียกตัวเองด้วยตัวเอง' },
      },
      hint: {
        en: 'A number below 10 has one digit: that is the base case. Otherwise drop the last digit and count one more.',
        th: 'ตัวเลขที่น้อยกว่า 10 มีหลักเดียว นั่นคือกรณีฐาน ถ้าไม่ใช่ให้ตัดหลักสุดท้ายออกแล้วนับเพิ่มอีก 1',
        math: [{ en: 'n // 10 drops the last digit: 4071 // 10 = 407', th: 'n // 10 ตัดหลักสุดท้ายออก: 4071 // 10 = 407' }],
      },
      ask: {
        kind: 'code',
        mode: 'write',
        showHow: 'partial',
        starter: '# 1. def digits(n): base case, then the smaller call\n\n# 2. Read n and print digits(n)\n',
        visibleCases: [{ id: 'case-1', input: ['4071'], expected: ['4'] }],
        skeleton: 'def digits(n):\n    # one digit: no smaller call needed\n    if n < ___:\n        return 1\n    # one digit plus the digits of n without its last digit\n    return 1 + digits(___)\n\nn = int(input())\nprint(digits(n))\n',
        skeletonTh: 'def digits(n):\n    # หลักเดียว: ไม่ต้องเรียกต่อ\n    if n < ___:\n        return 1\n    # 1 หลัก บวกจำนวนหลักของ n ที่ตัดหลักสุดท้ายออก\n    return 1 + digits(___)\n\nn = int(input())\nprint(digits(n))\n',
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      program: 'challenge',
      points: 5,
      source: {
        en: 'HKICO Final Round 2019-2020 mock paper (Python), question 13: the code and the 5 choices as printed. The paper gives the definition and asks for the value of func(24).',
        th: 'ข้อสอบจำลอง HKICO รอบชิงชนะเลิศ 2019-2020 (Python) ข้อ 13: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ ข้อสอบให้นิยามของฟังก์ชันและถามค่าของ func(24)',
      },
      prompt: {
        en: 'Solve this challenge from a real HKICO paper. Follow the calls from func(24) until the base case.\nWhat is the value of func(24)?\nYou have: the code, 5 answers to pick from, and \'Hint 1\' below if you get stuck.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to solve a real exam question on recursion.',
        th: 'ลองแก้โจทย์ท้าทายจากข้อสอบ HKICO จริงข้อนี้ ไล่การเรียกจาก func(24) ไปจนถึงกรณีฐาน\nWhat is the value of func(24)?\nfunc(24) มีค่าเท่าไร\nสิ่งที่มีให้: โค้ด คำตอบให้เลือก 5 ข้อ และ \'คำใบ้ 1\' ด้านล่างถ้าติด\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การแก้ข้อสอบจริงเรื่องการเรียกตัวเอง (recursion)',
      },
      task: {
        chip: { en: 'Challenge · a real HKICO question', th: 'ท้าทาย · ข้อสอบ HKICO จริง' },
        look: 'blocks',
        goal: { en: 'Real HKICO question: what is func(24)?', th: 'ข้อสอบ HKICO จริง: func(24) มีค่าเท่าไร' },
        steps: [
          { en: 'Follow the calls from func(24) to the end.', th: 'ไล่การเรียกจาก func(24) จนจบ' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? [Hint 1] is free.', th: 'ติดอยู่ใช่ไหม เปิด [คำใบ้ 1] ได้ฟรี' },
        ],
        done: { en: 'Your card matches the value it gives.', th: 'ข้อที่เลือกตรงกับค่าที่ได้' },
        why: { en: 'You\'ll solve a real exam question on recursion.', th: 'จะได้แก้ข้อสอบจริงเรื่องการเรียกตัวเอง' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '24', th: '24' },
            note: { en: 'func(24) does not return its own a: it returns what the next call returns.', th: 'func(24) ไม่ได้คืนค่า a ของตัวเอง แต่คืนค่าที่การเรียกถัดไปคืนมา' },
          },
          {
            id: 'b',
            text: { en: '12', th: '12' },
            note: { en: '12 is only the next call, func(24 / 2). Follow the calls further down.', th: '12 เป็นแค่การเรียกถัดไป func(24 / 2) ให้ไล่การเรียกต่อลงไป' },
          },
          {
            id: 'c',
            text: { en: '6', th: '6' },
            note: {
              en: '6 is passed on to another call too. Follow the chain down to the base case.',
              th: 'โค้ดส่ง 6 ต่อไปยังการเรียกอื่นเช่นกัน ให้ไล่สายการเรียกต่อจนถึงกรณีฐาน',
            },
          },
          {
            id: 'd',
            text: { en: '1', th: '1' },
            note: {
              en: 'func(24) → func(12.0) → func(6.0) → func(3.0) → func(10.0) → func(5.0) → func(16.0) → func(8.0) → func(4.0) → func(2.0) → func(1.0), where a == 1 is True and return 1 runs; every call hands that 1 back.',
              th: 'func(24) → func(12.0) → func(6.0) → func(3.0) → func(10.0) → func(5.0) → func(16.0) → func(8.0) → func(4.0) → func(2.0) → func(1.0) ตรงนี้ a == 1 เป็น True และ return 1 ทำงาน ทุกการเรียกส่ง 1 นั้นกลับมา',
            },
          },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
        ],
      },
    },
  ],
  hints: [
    {
      en: 'Every branch except the first returns another call, so func(24) is whatever the last call returns. Which call reaches the base case?',
      th: 'ทุกทางยกเว้นทางแรกคืนค่าการเรียกอีกครั้ง ดังนั้น func(24) คือค่าที่การเรียกสุดท้ายคืนมา การเรียกไหนถึงกรณีฐาน',
      math: [{ en: 'even a → a / 2; odd a → 3 × a + 1', th: 'a เป็นเลขคู่ → a / 2 และ a เป็นเลขคี่ → 3 × a + 1' }],
    },
    {
      en: 'Step by step:',
      th: 'ทีละขั้น:',
      math: [
        {
          en: '24 → 12 → 6 → 3 → 10 → 5 → 16 → 8 → 4 → 2 → 1 (as floats after the first / 2)',
          th: '24 → 12 → 6 → 3 → 10 → 5 → 16 → 8 → 4 → 2 → 1 (เป็นทศนิยมหลังการ / 2 ครั้งแรก)',
        },
        { en: 'func(1.0): 1.0 == 1 is True → return 1', th: 'func(1.0): 1.0 == 1 เป็น True → return 1' },
        { en: 'every call returns that 1, so func(24) is 1. Answer: D', th: 'ทุกการเรียกคืนค่า 1 นั้น func(24) จึงเป็น 1 ตอบข้อ D' },
      ],
    },
  ],
  recap: {
    en: 'A recursive function calls itself with a smaller value each time, until it reaches the base case, which stops without calling again. Every call waits until the call it started is finished. So lines written after the self-call run on the way back, from the last call to the first. If a return calls the function, it sends back whatever that call gives in the end. If the base case is never reached, Python stops with RecursionError.',
    th: 'ฟังก์ชันที่เรียกตัวเองจะเรียกซ้ำด้วยค่าที่เล็กลง จนถึงกรณีฐานที่หยุดและไม่เรียกต่อ การเรียกแต่ละครั้งต้องรอให้ครั้งถัดไปทำเสร็จก่อน บรรทัดที่อยู่หลังการเรียกตัวเองจึงทำงานตอนย้อนกลับ จากครั้งสุดท้ายไล่กลับไปครั้งแรก ถ้า return เรียกฟังก์ชัน ก็จะส่งค่าที่การเรียกนั้นได้ในตอนท้ายกลับมา ถ้าไปไม่ถึงกรณีฐานเลย Python จะหยุดและขึ้น RecursionError',
  },
  notePrompt: { en: 'What are the two parts every recursive function needs?', th: 'ฟังก์ชันเรียกตัวเองทุกตัวต้องมี 2 ส่วนอะไรบ้าง' },
  trap: {
    line: 5,
    code: 'return func(a / 2)',
    habit: null,
    trap: { en: 'Stopping at the first call and answering 12.', th: 'หยุดที่การเรียกแรกแล้วตอบ 12' },
    rule: {
      en: 'A return that calls the function again hands back whatever that call finally returns; follow it to the base case.',
      th: 'return ที่เรียกฟังก์ชันอีกครั้งจะส่งค่าที่การเรียกนั้นคืนมาในที่สุด ให้ไล่ไปจนถึงกรณีฐาน',
    },
  },
};
