// HKICO PY3 L1: for loops and range (HKICO Python module 3, loops; the Owner-approved
// module 3 plan). Our own HKICO-style steps with 5 cards (A-E), fix and write code steps, and the challenge on
// HKICO Preliminary Round 2021-2022 sample paper (Python) 0.2, question 8 with its code and 5 choices as printed.
// Recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/hkico-py3-l1.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoPy3L1: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-py3-l1',
  module: 'hkico-py-loops',
  order: 1,
  time: 20,
  language: 'python',
  title: { en: 'for loops and range', th: 'ลูป for และ range' },
  story: {
    en: 'Night watch at the oasis. Pong signals with the lantern in rounds, and range counts the rounds: it starts at 0 and stops before its end.',
    th: 'เฝ้ายามกลางคืนที่โอเอซิส ป๋องส่งสัญญาณไฟจากตะเกียงเป็นรอบ ๆ และ range นับรอบให้ โดยเริ่มจาก 0 และหยุดก่อนถึงตัวเลขปลาย',
  },
  steps: [
    {
      id: 'predict',
      phase: 'predict',
      program: 'predict',
      points: 0,
      prompt: {
        en: 'Read the code and guess what it prints. This one has no points.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if your guess was right.\nYou\'ll learn: how much you already know about for loops and range.',
        th: 'อ่านโค้ด แล้วลองทายว่าจอจะพิมพ์อะไร ข้อนี้ไม่คิดคะแนน\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าทายถูกไหม\nสิ่งที่จะได้เรียนรู้: ตัวเองรู้เรื่องลูป for และ range มากแค่ไหนแล้ว',
      },
      task: {
        chip: { en: 'Guess · for and range', th: 'ลองทาย · for และ range' },
        look: 'blocks',
        goal: { en: 'What does this code print? Have a guess.', th: 'โค้ดนี้พิมพ์อะไร ลองทายดู' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'You picked 1 card and pressed [Check].', th: 'เลือก 1 ข้อและกด [ตรวจคำตอบ] แล้ว' },
        why: { en: 'You\'ll find out what you already know about for loops.', th: 'จะได้รู้ว่าตอนนี้รู้เรื่องลูป for แค่ไหนแล้ว' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '2\n4\n6', th: '2\n4\n6' },
            note: { en: 'That is range(1, 4). range(3) starts at 0: check the first value of i.', th: 'นั่นคือ range(1, 4) แต่ range(3) เริ่มที่ 0 ลองเช็กค่าแรกของ i ดูนะ' },
          },
          {
            id: 'b',
            text: { en: '0\n2\n4', th: '0\n2\n4' },
            note: {
              en: 'range(3) gives i = 0, 1, 2 (it stops before 3), and each round prints i * 2 on its own line.',
              th: 'range(3) ให้ i = 0, 1, 2 (หยุดก่อน 3) และแต่ละรอบพิมพ์ i * 2 คนละบรรทัด',
            },
          },
          {
            id: 'c',
            text: { en: '0\n2\n4\n6', th: '0\n2\n4\n6' },
            note: { en: 'That is range(4). range(3) stops before 3: count its rounds again.', th: 'นั่นคือ range(4) แต่ range(3) หยุดก่อน 3 ลองนับจำนวนรอบใหม่อีกครั้ง' },
          },
          {
            id: 'd',
            text: { en: '4', th: '4' },
            note: {
              en: 'print is inside the loop, so it runs in every round. 4 alone is what a print after the loop would give.',
              th: 'print อยู่ในลูป (loop: ส่วนที่ทำซ้ำเป็นรอบ ๆ) จึงทำงานทุกรอบ ถ้าได้ 4 ตัวเดียว คือ print ที่อยู่หลังลูป',
            },
          },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'Python can run this program without an error.', th: 'Python รันโปรแกรมนี้ได้โดยไม่มีข้อผิดพลาด' } },
        ],
      },
    },
    {
      id: 'range-step',
      phase: 'learn',
      program: 'range-step',
      runner: 'range-step',
      points: 2,
      prompt: {
        en: 'Press \'Next line\' until the program finishes. Then tick the 2 true sentences.\nYou have: the program, its boxes, and 4 sentences.\nDone when: 2 sentences are ticked.\nCheck: press \'Check\' to see if both are right.\nYou\'ll learn: to follow code with for loops and range one line at a time.',
        th: 'กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ แล้วติ๊ก 2 ข้อที่ถูก\nสิ่งที่มีให้: โปรแกรม กล่องเก็บค่า และประโยค 4 ข้อ\nเสร็จเมื่อ: ติ๊กครบ 2 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกทั้ง 2 ข้อไหม\nสิ่งที่จะได้เรียนรู้: การไล่ดูโค้ดเรื่องลูป for และ range ทีละบรรทัด',
      },
      task: {
        chip: { en: 'Learn · range with a step', th: 'เรียนรู้ · range ที่มีระยะก้าว' },
        look: 'next',
        goal: { en: 'Which 2 sentences are true for this program?', th: 'ประโยค 2 ข้อไหนที่ถูกกับโปรแกรมนี้' },
        steps: [
          { en: 'Press [Next line] until the end.', th: 'กด [บรรทัดถัดไป] จนจบ' },
          { en: 'Watch total and k in the boxes.', th: 'ดูค่า total และ k ในกล่อง' },
          { en: 'Tick 2, then press [Check].', th: 'ติ๊ก 2 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your 2 ticks match what the program did.', th: '2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำ' },
        why: { en: 'You\'ll see which numbers range(2, 9, 3) gives.', th: 'จะได้เห็นว่า range(2, 9, 3) ให้เลขอะไรบ้าง' },
      },
      hint: {
        en: 'Write down k and total after every round.',
        th: 'เขียน k และ total ใหม่ทุกครั้งหลังจบแต่ละรอบ',
        math: [{ en: 'range(a, b, s) gives a, a + s, a + 2s, ... while the number is below b', th: 'range(a, b, s) ให้ a, a + s, a + 2s, ... ไปเรื่อย ๆ ถ้ายังน้อยกว่า b' }],
      },
      ask: {
        kind: 'choice',
        mode: 'true',
        many: true,
        count: 2,
        options: [
          {
            id: 'a',
            text: { en: 'k takes the values 2, 5 and 8.', th: 'k มีค่าเป็น 2, 5 และ 8' },
            note: { en: 'Start at 2 and add 3 each time: 2, 5, 8. The next one, 11, is not below 9.', th: 'เริ่มที่ 2 แล้วบวก 3 ทุกครั้ง: 2, 5, 8 ตัวถัดไปคือ 11 แต่ 11 ไม่น้อยกว่า 9' },
          },
          { id: 'b', text: { en: 'The body runs 4 times.', th: 'ส่วนในลูปทำงาน 4 รอบ' }, note: { en: 'k grows by 3 each round and must stay below 9. Count the rounds again.', th: 'k เพิ่มทีละ 3 ทุกรอบ และต้องน้อยกว่า 9 ลองนับจำนวนรอบใหม่อีกครั้ง' } },
          {
            id: 'c',
            text: { en: 'The last line printed is 8 15.', th: 'บรรทัดสุดท้ายที่พิมพ์คือ 8 15' },
            note: { en: 'total goes 2, 7, 15, so the last round prints 8 15.', th: 'total เป็น 2, 7, 15 รอบสุดท้ายจึงพิมพ์ 8 15' },
          },
          {
            id: 'd',
            text: { en: 'range(2, 9, 3) gives 9 too, because 9 is its end.', th: 'range(2, 9, 3) ให้ 9 ด้วย เพราะ 9 คือตัวเลขปลาย' },
            note: { en: 'range always stops before its end, so its end is never one of its values.', th: 'range หยุดก่อนตัวเลขปลายเสมอ ตัวเลขปลายจึงไม่เคยเป็นค่าหนึ่งของ range' },
          },
        ],
      },
    },
    {
      id: 'count-down',
      phase: 'practise',
      program: 'count-down',
      points: 2,
      prompt: {
        en: 'Work out what the code prints. Careful: this range counts down.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses for loops and range.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา ระวัง range นี้นับถอยหลัง\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้ลูป for และ range',
      },
      task: {
        chip: { en: 'Practise · counting down', th: 'ฝึก · นับถอยหลัง' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'Watch out: this range counts down.', th: 'ระวัง range นี้นับถอยหลัง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll see how a range counts down.', th: 'จะได้เห็นว่า range นับถอยหลังยังไง' },
      },
      hint: {
        en: 'A negative step counts down. range still stops before its end.',
        th: 'step ติดลบคือการนับถอยหลัง และ range ยังคงหยุดก่อนตัวเลขปลาย',
        math: [{ en: 'range(start, stop, -k): start, start − k, start − 2k, ... while the number is above stop', th: 'range(start, stop, -k): start, start − k, start − 2k, ... ไปเรื่อย ๆ ถ้ายังมากกว่า stop' }],
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '5\n4\n3\n2\n1', th: '5\n4\n3\n2\n1' },
            note: { en: 'That is step -1. Here the step is -2: 2 less each time.', th: 'นั่นคือ step -1 แต่ข้อนี้ step เป็น -2 ลดทีละ 2' },
          },
          {
            id: 'b',
            text: { en: '5\n3\n1\n-1', th: '5\n3\n1\n-1' },
            note: {
              en: 'Counting down, range still never reaches or passes its end. Check where this range stops.',
              th: 'ตอนนับถอยหลัง range ก็ไม่เคยถึงหรือเลยตัวเลขปลาย ลองเช็กว่า range นี้หยุดตรงไหน',
            },
          },
          { id: 'c', text: { en: '4\n2\n0', th: '4\n2\n0' }, note: { en: 'range starts at its first number, 5, not at 4.', th: 'range เริ่มที่ตัวเลขแรก คือ 5 ไม่ใช่ 4' } },
          {
            id: 'd',
            text: { en: '5\n3\n1', th: '5\n3\n1' },
            note: {
              en: 'Start at 5 and take 2 away each time: 5, 3, 1. The next, -1, is not above 0, so the loop ends.',
              th: 'เริ่มที่ 5 แล้วลดทีละ 2: 5, 3, 1 ตัวถัดไปคือ -1 แต่ -1 ไม่มากกว่า 0 ลูปจึงจบ',
            },
          },
          {
            id: 'e',
            text: { en: 'Nothing is printed', th: 'ไม่มีอะไรพิมพ์ออกมา' },
            note: {
              en: 'A negative step counts down, so a start above the end is fine: the loop does run.',
              th: 'step ติดลบนับถอยหลัง การเริ่มที่ค่ามากกว่าตัวเลขปลายจึงทำได้ ลูปทำงานจริง',
            },
          },
        ],
      },
    },
    {
      id: 'positions',
      phase: 'practise',
      program: 'positions',
      points: 2,
      prompt: {
        en: 'Work out what the code prints.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses for loops and range.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้ลูป for และ range',
      },
      task: {
        chip: { en: 'Practise · positions in a word', th: 'ฝึก · ตำแหน่งในคำ' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'Number the letters from 0.', th: 'ใส่เลขตำแหน่งตัวอักษรเริ่มจาก 0' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll use range(len()) to walk along a word.', th: 'จะได้ใช้ range(len()) ไล่ไปตามคำ' },
      },
      hint: {
        en: 'len(w) is 3, so range(len(w)) is range(3). i is a position; w[i] is the letter there.',
        th: 'len(w) คือ 3 ดังนั้น range(len(w)) คือ range(3) โดย i เป็นตำแหน่ง และ w[i] คือตัวอักษรที่ตำแหน่งนั้น',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '1 m\n2 a\n3 p', th: '1 m\n2 a\n3 p' },
            note: { en: 'Positions start at 0, and range(3) starts at 0 too.', th: 'ตำแหน่งเริ่มจาก 0 และ range(3) ก็เริ่มที่ 0 เช่นกัน' },
          },
          {
            id: 'b',
            text: { en: 'm\na\np', th: 'm\na\np' },
            note: { en: 'That is for c in w: print(c). Here each line prints the position i as well.', th: 'นั่นคือ for c in w: print(c) แต่ข้อนี้แต่ละบรรทัดพิมพ์ตำแหน่ง i ด้วย' },
          },
          {
            id: 'c',
            text: { en: '0 m\n1 a\n2 p', th: '0 m\n1 a\n2 p' },
            note: { en: 'range(len(w)) gives the positions 0, 1, 2, and w[i] is the letter at each one.', th: 'range(len(w)) ให้ตำแหน่ง 0, 1, 2 และ w[i] คือตัวอักษรที่แต่ละตำแหน่ง' },
          },
          {
            id: 'd',
            text: { en: 'Error', th: 'Error' },
            note: {
              en: 'range(len(w)) gives only positions that exist in w, so w[i] never goes past the end. (range(len(w) + 1) would.)',
              th: 'range(len(w)) ให้เฉพาะตำแหน่งที่มีจริงใน w ดังนั้น w[i] จึงไม่เกินท้ายข้อความ (ถ้าเป็น range(len(w) + 1) จะเกิน)',
            },
          },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
        ],
      },
    },
    {
      id: 'fix',
      phase: 'fix',
      points: 5,
      prompt: {
        en: 'Fix the program. It should do this: Pong counts down before the lantern turns on. Read a whole number n. Print n, n - 1, ..., 1, each on its own line, then Go!.\nYou have: a program that tries to do this but has more than one bug.\nDone when: you enter 3 and the screen shows 3, 2, 1 and Go! on four lines.\nCheck: press \'Run\' first to see what goes wrong. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to find and fix bugs in code that uses for loops and range.',
        th: '{learner} ช่วยแก้โปรแกรมให้ทำงานแบบนี้: ป๋องนับถอยหลังก่อนเปิดตะเกียง รับจำนวนเต็ม n แล้วพิมพ์ n, n - 1, ..., 1 บรรทัดละตัว จากนั้นพิมพ์ Go!\nสิ่งที่มีให้: โปรแกรมที่พยายามทำงานนี้ แต่มีบั๊ก (จุดที่เขียนผิด) มากกว่า 1 ที่\nเสร็จเมื่อ: ป้อน 3 แล้วจอขึ้น 3, 2, 1 และ Go! รวม 4 บรรทัด\nตรวจ: กด \'รัน\' ดูก่อนว่าผิดตรงไหน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การหาและแก้บั๊กในโค้ดที่ใช้ลูป for และ range',
      },
      task: {
        chip: { en: 'Fix · the countdown', th: 'แก้บั๊ก · นับถอยหลัง' },
        look: 'blocks',
        goal: { en: 'Count down from n to 1, then print Go!', th: 'นับถอยหลังจาก n ถึง 1 แล้วพิมพ์ Go!' },
        steps: [
          { en: 'Press [Run] and enter 3.', th: 'กด [รัน] แล้วป้อน 3' },
          { en: 'Find and fix every bug.', th: 'หาและแก้บั๊กให้ครบทุกจุด' },
          { en: 'Press [Run] again, then [Check].', th: 'กด [รัน] อีกครั้ง แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Lines show 3, 2, 1, then Go!', th: 'จอขึ้น 3, 2, 1 แล้ว Go! บรรทัดละตัว' },
        why: { en: 'You\'ll fix a for loop that counts down.', th: 'จะได้แก้ลูป for ที่นับถอยหลัง' },
      },
      hint: {
        en: 'Press \'Run\' with 3 and read the error. input() gives text, and range needs whole numbers. range stops before its end: which end lets 1 be printed?',
        th: 'กด \'รัน\' ด้วย 3 แล้วอ่านข้อผิดพลาด input() ให้ข้อความ แต่ range ต้องใช้จำนวนเต็ม และ range หยุดก่อนตัวเลขปลาย ต้องใช้ค่าปลายเท่าไร เลข 1 จึงจะถูกพิมพ์ออกมา',
      },
      ask: {
        kind: 'code',
        mode: 'fix',
        starter: 'n = input()\nfor k in range(n, 1, -1):\n    print(k)\nprint(\'Go!\')\n',
        visibleCases: [{ id: 'case-1', input: ['3'], expected: ['3', '2', '1', 'Go!'] }],
        skeleton: 'n = ___(input())\n# count down from n; stop before ___ so that 1 is printed\nfor k in range(n, ___, -1):\n    print(k)\nprint(\'Go!\')\n',
        skeletonTh: 'n = ___(input())\n# นับถอยหลังจาก n และหยุดก่อน ___ เพื่อให้ 1 ถูกพิมพ์\nfor k in range(n, ___, -1):\n    print(k)\nprint(\'Go!\')\n',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 5,
      prompt: {
        en: 'Write a program. Read a word, then a whole number k, on two lines. Print the word k times, each time after its number from 1 to k.\nYou have: an editor with lines that start with #. They list the steps (these are notes, not code that runs).\nDone when: you enter Lamp and 3, and the screen shows 1 Lamp, 2 Lamp and 3 Lamp on three lines.\nCheck: press \'Run\' to try the example. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to write a program that uses for loops and range.',
        th: '{learner} ช่วยเขียนโปรแกรม รับคำ 1 คำ แล้วรับจำนวนเต็ม k คนละบรรทัด พิมพ์คำนั้น k ครั้ง โดยมีเลขลำดับ 1 ถึง k นำหน้า\nสิ่งที่มีให้: ช่องเขียนโค้ดที่มีบรรทัดขึ้นต้นด้วย # บอกขั้นตอนไว้ให้ (บรรทัดพวกนี้เป็นโน้ต ไม่ทำงาน)\nเสร็จเมื่อ: ป้อน Lamp และ 3 แล้วจอขึ้น 1 Lamp, 2 Lamp และ 3 Lamp รวม 3 บรรทัด\nตรวจ: กด \'รัน\' ลองกับตัวอย่างก่อน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การเขียนโปรแกรมที่ใช้ลูป for และ range',
      },
      task: {
        chip: { en: 'Write · numbered lines', th: 'เขียนเอง · บรรทัดมีเลขลำดับ' },
        look: 'blocks',
        goal: { en: 'Print the word k times, numbered 1 to k.', th: 'พิมพ์คำนั้น k ครั้ง มีเลข 1 ถึง k นำหน้า' },
        steps: [
          { en: 'Follow the # notes in the editor.', th: 'ทำตามโน้ต # ในช่องเขียนโค้ด' },
          { en: 'Press [Run], enter Lamp, then 3.', th: 'กด [รัน] ป้อน Lamp แล้ว 3' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'It shows 1 Lamp, 2 Lamp, 3 Lamp.', th: 'จอขึ้น 1 Lamp, 2 Lamp, 3 Lamp' },
        why: { en: 'You\'ll use range to count from 1 to k.', th: 'จะได้ใช้ range นับตั้งแต่ 1 ถึง k' },
      },
      hint: {
        en: 'range(a, b) stops before b. Which range gives 1, 2, ..., k?',
        th: 'range(a, b) หยุดก่อน b แล้ว range แบบไหนที่ให้ 1, 2, ..., k',
        math: [{ en: 'range(1, k + 1) → 1, 2, ..., k', th: 'range(1, k + 1) → 1, 2, ..., k' }],
      },
      ask: {
        kind: 'code',
        mode: 'write',
        starter: '# 1. Read the word and the number\n\n# 2. Print the word k times, numbered from 1\n',
        visibleCases: [{ id: 'case-1', input: ['Lamp', '3'], expected: ['1 Lamp', '2 Lamp', '3 Lamp'] }],
        skeleton: 'w = input()\nk = int(input())\n# i goes 1, 2, ..., k: range stops before its end\nfor i in range(___, ___):\n    print(i, w)\n',
        skeletonTh: 'w = input()\nk = int(input())\n# i เป็น 1, 2, ..., k: range หยุดก่อนตัวเลขปลาย\nfor i in range(___, ___):\n    print(i, w)\n',
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      program: 'challenge',
      points: 5,
      source: {
        en: 'HKICO Preliminary Round 2021-2022 sample paper (Python) 0.2, question 8: the code and the 5 choices as printed.',
        th: 'ข้อสอบตัวอย่าง HKICO รอบคัดเลือก 2021-2022 (Python) ชุด 0.2 ข้อ 8: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'Solve this challenge from a real HKICO paper. Look closely at the numbers given to range.\nWhat is the Output of the following code?\nYou have: the code, 5 answers to pick from, and \'Hint 1\' below if you get stuck.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to solve a real exam question on for loops and range.',
        th: 'ลองแก้โจทย์ท้าทายจากข้อสอบ HKICO จริงข้อนี้ ดูให้ดีว่า range ได้รับตัวเลขอะไร\nWhat is the Output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด คำตอบให้เลือก 5 ข้อ และ \'คำใบ้ 1\' ด้านล่างถ้าติด\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การแก้ข้อสอบจริงเรื่องลูป for และ range',
      },
      task: {
        chip: { en: 'Challenge · a real HKICO question', th: 'ท้าทาย · ข้อสอบ HKICO จริง' },
        look: 'blocks',
        goal: { en: 'Real HKICO question: what does it print?', th: 'ข้อสอบ HKICO จริง: โค้ดพิมพ์อะไรออกมา' },
        steps: [
          { en: 'Look closely at the numbers given to range.', th: 'ดูให้ดีว่า range ได้รับตัวเลขอะไร' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? [Hint 1] is free.', th: 'ติดอยู่ใช่ไหม เปิด [คำใบ้ 1] ได้ฟรี' },
        ],
        done: { en: 'Your card matches what happens when it runs.', th: 'ข้อที่เลือกตรงกับที่เกิดขึ้นตอนรัน' },
        why: { en: 'You\'ll solve a real exam question on range.', th: 'จะได้แก้ข้อสอบจริงเรื่อง range' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '[0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5]', th: '[0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5]' },
            note: {
              en: 'range never gives floats, and it never reaches its end. Look at the numbers range is given.',
              th: 'range ไม่เคยให้ทศนิยม และไม่เคยถึงตัวเลขปลาย ลองดูตัวเลขที่ range ได้รับนะ',
            },
          },
          {
            id: 'b',
            text: { en: '[0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5]', th: '[0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5]' },
            note: {
              en: 'That is the list you would get if range could count in halves. Check which kind of numbers range accepts.',
              th: 'นั่นคือลิสต์ที่จะได้ถ้า range นับทีละครึ่งได้ ลองเช็กว่า range รับตัวเลขแบบไหน',
            },
          },
          {
            id: 'c',
            text: { en: '[0.5, 1, 1.5, 2]', th: '[0.5, 1, 1.5, 2]' },
            note: {
              en: 'Nothing here makes range stop early. Check which kind of numbers range accepts.',
              th: 'ไม่มีอะไรในโค้ดนี้ที่ทำให้ range หยุดก่อนกำหนด ลองเช็กว่า range รับตัวเลขแบบไหน',
            },
          },
          {
            id: 'd',
            text: { en: '[0.5, 1, 5.5]', th: '[0.5, 1, 5.5]' },
            note: { en: 'Nothing in this code builds a list of only those numbers. Look at the numbers range is given.', th: 'ไม่มีอะไรในโค้ดนี้ที่สร้างลิสต์ของตัวเลขแค่นั้น ลองดูตัวเลขที่ range ได้รับนะ' },
          },
          {
            id: 'e',
            text: { en: 'The Program executed with errors', th: 'The Program executed with errors (โปรแกรมทำงานแล้วเกิดข้อผิดพลาด)' },
            note: {
              en: 'range takes whole numbers only. Given 0.5, Python stops at line 1 with TypeError: \'float\' object cannot be interpreted as an integer, so print never runs.',
              th: 'range รับแค่จำนวนเต็ม พอได้ 0.5 Python จะหยุดที่บรรทัด 1 พร้อม TypeError: \'float\' object cannot be interpreted as an integer บรรทัด print จึงไม่ได้ทำงาน',
            },
          },
        ],
      },
    },
  ],
  hints: [
    {
      en: 'Which kind of numbers does range accept? Look at the first number it is given.',
      th: 'range รับตัวเลขแบบไหน ลองดูตัวเลขแรกที่ range ได้รับ',
      math: [{ en: 'range(start, stop, step): start, stop and step must be whole numbers', th: 'range(start, stop, step): start, stop และ step ต้องเป็นจำนวนเต็ม' }],
    },
    {
      en: 'Step by step:',
      th: 'ทีละขั้น:',
      math: [
        { en: 'range(0.5, 5.5, 0.5) is given floats', th: 'range(0.5, 5.5, 0.5) ได้รับทศนิยม' },
        { en: 'range takes whole numbers only, so Python stops with TypeError', th: 'range รับแค่จำนวนเต็ม Python จึงหยุดพร้อม TypeError' },
        { en: 'print(x) never runs. Answer: E', th: 'print(x) ไม่ได้ทำงาน ตอบข้อ E' },
      ],
    },
  ],
  recap: {
    en: 'A for loop runs its body once for each item. range(stop) gives 0 up to stop - 1; range(start, stop, step) starts at start and stops before stop, and a negative step counts down. range(len(s)) gives the positions of s. range takes whole numbers only: a float is a TypeError.',
    th: 'ลูป for ทำงานส่วนในลูป 1 รอบต่อสมาชิก 1 ตัว range(stop) ให้ 0 ถึง stop - 1 ส่วน range(start, stop, step) เริ่มที่ start และหยุดก่อน stop ถ้า step ติดลบจะนับถอยหลัง range(len(s)) ให้ตำแหน่งของ s และ range รับแค่จำนวนเต็ม ถ้าเป็นทศนิยมจะเกิด TypeError',
  },
  notePrompt: { en: 'Which range gives 1 up to n, and why does it need n + 1?', th: 'range แบบไหนที่ให้ 1 ถึง n และทำไมต้องใช้ n + 1' },
  trap: {
    line: 1,
    code: 'for x in range(0.5, 5.5, 0.5):',
    habit: null,
    trap: { en: 'Reading range as if it could count in halves.', th: 'อ่าน range เหมือนนับทีละครึ่งได้' },
    rule: {
      en: 'range takes whole numbers only; a float anywhere in it stops the program with TypeError.',
      th: 'range รับแค่จำนวนเต็ม ถ้ามีทศนิยมตรงไหน โปรแกรมจะหยุดพร้อม TypeError',
    },
  },
};
