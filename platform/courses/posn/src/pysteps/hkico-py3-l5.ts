// HKICO PY3 L5: Nested loops (HKICO Python module 3, loops; the Owner-approved
// module 3 plan). Our own HKICO-style steps with 5 cards (A-E), fix and write code steps, and the challenge on
// HKICO Preliminary Round 2021-2022 sample paper (Python) 0.2, question 14 with its code and 5 choices as printed.
// Recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/hkico-py3-l5.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoPy3L5: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-py3-l5',
  module: 'hkico-py-loops',
  order: 5,
  time: 20,
  language: 'python',
  title: { en: 'Nested loops', th: 'ลูปซ้อนลูป' },
  story: {
    en: 'The stone tower at the oasis has floors, and every floor has windows. Pong checks floor by floor; on each floor, every window: a loop inside a loop.',
    th: 'หอคอยหินที่โอเอซิสมีหลายชั้น และแต่ละชั้นมีหลายหน้าต่าง ป๋องตรวจทีละชั้น และในแต่ละชั้นก็ตรวจทุกหน้าต่าง คือลูป (loop: ส่วนที่ทำซ้ำเป็นรอบ ๆ) ซ้อนอยู่ในลูป',
  },
  steps: [
    {
      id: 'predict',
      phase: 'predict',
      program: 'predict',
      points: 0,
      prompt: {
        en: 'Read the code and guess what it prints. This one has no points.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if your guess was right.\nYou\'ll learn: how much you already know about nested loops.',
        th: 'อ่านโค้ด แล้วลองทายว่าจอจะพิมพ์อะไร ข้อนี้ไม่คิดคะแนน\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าทายถูกไหม\nสิ่งที่จะได้เรียนรู้: ตัวเองรู้เรื่องลูปซ้อนลูปมากแค่ไหนแล้ว',
      },
      task: {
        chip: { en: 'Guess · nested loops', th: 'ลองทาย · ลูปซ้อนลูป' },
        look: 'blocks',
        goal: { en: 'What does this code print? Have a guess.', th: 'โค้ดนี้พิมพ์อะไร ลองทายดู' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'You picked 1 card and pressed [Check].', th: 'เลือก 1 ข้อและกด [ตรวจคำตอบ] แล้ว' },
        why: { en: 'You\'ll find out what you already know about nested loops.', th: 'จะได้รู้ว่าตอนนี้รู้เรื่องลูปซ้อนลูปแค่ไหนแล้ว' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '0 0\n1 1', th: '0 0\n1 1' },
            note: { en: 'The loops do not move together. Check what the inner loop does in each outer round.', th: 'ลูปทั้งสองไม่ได้ขยับไปพร้อมกัน ลองเช็กว่าลูปในทำอะไรในแต่ละรอบของลูปนอก' },
          },
          {
            id: 'b',
            text: { en: '0 0\n0 1\n0 2', th: '0 0\n0 1\n0 2' },
            note: { en: 'That is one outer round only. Check how many rounds the outer loop has.', th: 'นั่นคือลูปนอกแค่รอบเดียว ลองเช็กว่าลูปนอกมีกี่รอบ' },
          },
          {
            id: 'c',
            text: { en: '0 0\n0 1\n0 2\n1 0\n1 1\n1 2', th: '0 0\n0 1\n0 2\n1 0\n1 1\n1 2' },
            note: {
              en: 'For a = 0, b runs 0, 1, 2; then for a = 1, b runs 0, 1, 2 again: 2 × 3 = 6 lines.',
              th: 'ตอน a = 0 ตัวแปร b วิ่ง 0, 1, 2 แล้วตอน a = 1 b ก็วิ่ง 0, 1, 2 อีกครั้ง: 2 × 3 = 6 บรรทัด',
            },
          },
          {
            id: 'd',
            text: { en: '0 0\n1 0\n0 1\n1 1\n0 2\n1 2', th: '0 0\n1 0\n0 1\n1 1\n0 2\n1 2' },
            note: {
              en: 'That is what you get with the loops swapped (b outside). Here a is the outer loop, so a changes slowest.',
              th: 'นั่นคือผลเมื่อสลับลูป (b อยู่นอก) แต่ข้อนี้ a เป็นลูปนอก a จึงเปลี่ยนช้าที่สุด',
            },
          },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'Python can run this program without an error.', th: 'Python รันโปรแกรมนี้ได้โดยไม่มีข้อผิดพลาด' } },
        ],
      },
    },
    {
      id: 'stairs',
      phase: 'learn',
      program: 'stairs',
      runner: 'stairs',
      points: 2,
      prompt: {
        en: 'Press \'Next line\' until the program finishes. Then tick the 2 true sentences.\nYou have: the program, its boxes, and 4 sentences.\nDone when: 2 sentences are ticked.\nCheck: press \'Check\' to see if both are right.\nYou\'ll learn: to follow code with nested loops one line at a time.',
        th: 'กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ แล้วติ๊ก 2 ข้อที่ถูก\nสิ่งที่มีให้: โปรแกรม กล่องเก็บค่า และประโยค 4 ข้อ\nเสร็จเมื่อ: ติ๊กครบ 2 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกทั้ง 2 ข้อไหม\nสิ่งที่จะได้เรียนรู้: การไล่ดูโค้ดเรื่องลูปซ้อนลูปทีละบรรทัด',
      },
      task: {
        chip: { en: 'Learn · a loop in a loop', th: 'เรียนรู้ · ลูปในลูป' },
        look: 'next',
        goal: { en: 'Which 2 sentences are true for this program?', th: 'ประโยค 2 ข้อไหนที่ถูกกับโปรแกรมนี้' },
        steps: [
          { en: 'Press [Next line] until the end.', th: 'กด [บรรทัดถัดไป] จนจบ' },
          { en: 'Watch r, line and c in the boxes.', th: 'ดูค่า r, line และ c ในกล่อง' },
          { en: 'Tick 2, then press [Check].', th: 'ติ๊ก 2 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your 2 ticks match what the program did.', th: '2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำ' },
        why: { en: 'You\'ll see the inner loop run in full each outer round.', th: 'จะได้เห็นว่าลูปในทำงานครบทุกรอบของลูปนอก' },
      },
      hint: { en: 'For each r, line starts empty again, and the inner loop adds r stars.', th: 'สำหรับ r แต่ละค่า line เริ่มเป็นข้อความว่างใหม่ และลูปในเติม \'*\' r ตัว' },
      ask: {
        kind: 'choice',
        mode: 'true',
        many: true,
        count: 2,
        options: [
          {
            id: 'a',
            text: { en: 'The inner loop runs 1, then 2, then 3 times.', th: 'ลูปในทำงาน 1 รอบ แล้ว 2 รอบ แล้ว 3 รอบ' },
            note: { en: 'range(r) has r rounds, and r is 1, 2, 3.', th: 'range(r) มี r รอบ และ r เป็น 1, 2, 3' },
          },
          {
            id: 'b',
            text: { en: 'line keeps growing across rows, so the last row has 6 stars.', th: 'line ยาวขึ้นเรื่อย ๆ ข้ามแถว แถวสุดท้ายจึงมี 6 ดาว' },
            note: { en: 'line = \'\' runs at the start of every row, so each row starts empty.', th: 'line = \'\' ทำงานตอนต้นทุกแถว แต่ละแถวจึงเริ่มจากว่าง' },
          },
          {
            id: 'c',
            text: { en: 'The program prints 4 lines.', th: 'โปรแกรมพิมพ์ 4 บรรทัด' },
            note: { en: 'range(1, 4) stops before its end. Count the values of r again.', th: 'range(1, 4) หยุดก่อนตัวเลขปลาย ลองนับค่าของ r ใหม่อีกครั้ง' },
          },
          {
            id: 'd',
            text: { en: 'The last line printed is ***.', th: 'บรรทัดสุดท้ายที่พิมพ์คือ ***' },
            note: { en: 'For r = 3 the inner loop adds 3 stars.', th: 'ตอน r = 3 ลูปในเติม \'*\' 3 ตัว' },
          },
        ],
      },
    },
    {
      id: 'inner-break',
      phase: 'practise',
      program: 'inner-break',
      points: 2,
      prompt: {
        en: 'Work out what the code prints. Careful: the break is inside the inner loop.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses nested loops.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา ระวัง break อยู่ในลูปใน\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้ลูปซ้อนลูป',
      },
      task: {
        chip: { en: 'Practise · break in the inner loop', th: 'ฝึก · break ในลูปใน' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'The break is in the inner loop.', th: 'break อยู่ในลูปใน' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll see which loop a break stops.', th: 'จะได้เห็นว่า break หยุดลูปไหน' },
      },
      hint: { en: 'break ends the loop it stands in, and only that one.', th: 'break จบเฉพาะลูปที่ break อยู่ข้างในเท่านั้น' },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '0 0', th: '0 0' },
            note: { en: 'break leaves only the inner loop. Check what the outer loop does next.', th: 'break ออกจากลูปในเท่านั้น ลองเช็กว่าลูปนอกทำอะไรต่อ' },
          },
          {
            id: 'b',
            text: { en: '0 0\n0 2\n1 0\n1 2\n2 0\n2 2', th: '0 0\n0 2\n1 0\n1 2\n2 0\n2 2' },
            note: { en: 'That is what continue would give. Check what break does to the inner loop.', th: 'นั่นคือผลของ continue ลองเช็กว่า break ทำอะไรกับลูปใน' },
          },
          { id: 'c', text: { en: '1 0\n2 0', th: '1 0\n2 0' }, note: { en: 'Check the first outer round: which i does the outer loop start with?', th: 'ลองดูรอบแรกของลูปนอก ลูปนอกเริ่มที่ i ค่าไหน' } },
          {
            id: 'd',
            text: { en: '0 0\n1 0\n2 0', th: '0 0\n1 0\n2 0' },
            note: {
              en: 'In every outer round, j = 0 is printed, then at j = 1 break ends the inner loop and the next i starts.',
              th: 'ทุกรอบของลูปนอก พิมพ์ j = 0 แล้วพอ j = 1 คำสั่ง break จบลูปใน แล้วเริ่ม i ถัดไป',
            },
          },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'Python can run this program without an error.', th: 'Python รันโปรแกรมนี้ได้โดยไม่มีข้อผิดพลาด' } },
        ],
      },
    },
    {
      id: 'count-pairs',
      phase: 'practise',
      program: 'count-pairs',
      points: 2,
      prompt: {
        en: 'Work out what the code prints. The inner range starts at x.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses nested loops.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา range ของลูปในเริ่มที่ x\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้ลูปซ้อนลูป',
      },
      task: {
        chip: { en: 'Practise · counting pairs', th: 'ฝึก · นับคู่' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'The inner range starts at x.', th: 'range ของลูปในเริ่มที่ x' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll count how many times an inner loop runs.', th: 'จะได้นับว่าลูปในทำงานกี่รอบ' },
      },
      hint: {
        en: 'Count the inner rounds for each x, then add them up.',
        th: 'นับรอบของลูปในสำหรับ x แต่ละค่า แล้วนำมาบวกกัน',
        math: [{ en: 'x = 1: y = 1, 2, 3. Now do the same for the other x.', th: 'x = 1: y = 1, 2, 3 แล้วทำแบบเดียวกันกับ x ค่าอื่น' }],
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '6', th: '6' },
            note: { en: 'x = 1 gives 3 rounds, x = 2 gives 2, x = 3 gives 1: 3 + 2 + 1 = 6.', th: 'x = 1 ได้ 3 รอบ x = 2 ได้ 2 รอบ x = 3 ได้ 1 รอบ: 3 + 2 + 1 = 6' },
          },
          {
            id: 'b',
            text: { en: '9', th: '9' },
            note: {
              en: 'That is 3 × 3, as range(1, 4) inside would give. Here the inner loop starts at x, so it gets shorter.',
              th: 'นั่นคือ 3 × 3 เหมือนใช้ range(1, 4) ในลูปใน แต่ข้อนี้ลูปในเริ่มที่ x จึงสั้นลงเรื่อย ๆ',
            },
          },
          {
            id: 'c',
            text: { en: '3', th: '3' },
            note: { en: 'That counts the outer rounds only. count grows in every inner round.', th: 'นั่นคือนับแค่รอบของลูปนอก แต่ count เพิ่มขึ้นทุกรอบของลูปใน' },
          },
          {
            id: 'd',
            text: { en: '4', th: '4' },
            note: {
              en: 'That misses some rounds. Count the inner rounds for every x, then add them all up.',
              th: 'แบบนั้นนับรอบขาดไป ลองนับรอบของลูปในสำหรับ x ทุกค่า แล้วนำมาบวกกันทั้งหมด',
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
        en: 'Fix the program. It should do this: The tower has n floors with n windows each, and window c on floor r has the number r * c. Read n and print one list per floor, floor 1 first, each with windows 1 to n.\nYou have: a program that tries to do this but has more than one bug.\nDone when: you enter 3 and the screen shows [1, 2, 3], [2, 4, 6] and [3, 6, 9] on three lines.\nCheck: press \'Run\' first to see what goes wrong. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to find and fix bugs in code that uses nested loops.',
        th: '{learner} ช่วยแก้โปรแกรมให้ทำงานแบบนี้: หอคอยมี n ชั้น ชั้นละ n หน้าต่าง หน้าต่าง c ของชั้น r มีหมายเลข r * c รับ n แล้วพิมพ์ลิสต์ชั้นละ 1 ลิสต์ เริ่มจากชั้น 1 แต่ละลิสต์มีหน้าต่าง 1 ถึง n\nสิ่งที่มีให้: โปรแกรมที่พยายามทำงานนี้ แต่มีบั๊ก (จุดที่เขียนผิด) มากกว่า 1 ที่\nเสร็จเมื่อ: ป้อน 3 แล้วจอขึ้น [1, 2, 3], [2, 4, 6] และ [3, 6, 9] รวม 3 บรรทัด\nตรวจ: กด \'รัน\' ดูก่อนว่าผิดตรงไหน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การหาและแก้บั๊กในโค้ดที่ใช้ลูปซ้อนลูป',
      },
      task: {
        chip: { en: 'Fix · tower windows', th: 'แก้บั๊ก · หน้าต่างหอคอย' },
        look: 'blocks',
        goal: { en: 'Print a list of r * c for each floor.', th: 'พิมพ์ลิสต์ r * c ของแต่ละชั้น' },
        steps: [
          { en: 'Press [Run] and enter 3.', th: 'กด [รัน] แล้วป้อน 3' },
          { en: 'Find and fix every bug.', th: 'หาและแก้บั๊กให้ครบทุกจุด' },
          { en: 'Press [Run] again, then [Check].', th: 'กด [รัน] อีกครั้ง แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'It shows 3 lists, ending 3, 6, 9.', th: 'จอขึ้น 3 ลิสต์ ลิสต์ท้ายคือ 3, 6, 9' },
        why: { en: 'You\'ll fix a loop inside a loop that builds rows.', th: 'จะได้แก้ลูปซ้อนที่สร้างทีละแถว' },
      },
      hint: {
        en: 'Press \'Run\' with 3. Every floor should start with an empty list: where must that empty list be made? And the inner range must reach n.',
        th: 'กด \'รัน\' ด้วย 3 ทุกชั้นควรเริ่มจากลิสต์ว่าง ลิสต์ว่างนั้นต้องสร้างตรงไหน และ range ของลูปในต้องไปถึง n',
      },
      ask: {
        kind: 'code',
        mode: 'fix',
        showHow: 'partial',
        starter: 'n = int(input())\nrow = []\nfor r in range(1, n + 1):\n    for c in range(1, n):\n        row.append(r * c)\n    print(row)\n',
        visibleCases: [{ id: 'case-1', input: ['3'], expected: ['[1, 2, 3]', '[2, 4, 6]', '[3, 6, 9]'] }],
        skeleton: 'n = int(input())\nfor r in range(1, n + 1):\n    # a new, empty row for every floor\n    row = ___\n    # windows 1 to n: range stops before its end\n    for c in range(1, ___):\n        row.append(r * c)\n    print(row)\n',
        skeletonTh: 'n = int(input())\nfor r in range(1, n + 1):\n    # ลิสต์ว่างใหม่สำหรับทุกชั้น\n    row = ___\n    # หน้าต่าง 1 ถึง n: range หยุดก่อนตัวเลขปลาย\n    for c in range(1, ___):\n        row.append(r * c)\n    print(row)\n',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 5,
      prompt: {
        en: 'Write a program. Read a whole number n. Print n lines: line r shows the digits 1 to r with no spaces.\nYou have: an editor with lines that start with #. They list the steps (these are notes, not code that runs).\nDone when: you enter 3 and the screen shows 1, 12 and 123 on three lines.\nCheck: press \'Run\' to try the example. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to write a program that uses nested loops.',
        th: '{learner} ช่วยเขียนโปรแกรม รับจำนวนเต็ม n แล้วพิมพ์ n บรรทัด บรรทัดที่ r แสดงเลข 1 ถึง r ติดกันไม่มีช่องว่าง\nสิ่งที่มีให้: ช่องเขียนโค้ดที่มีบรรทัดขึ้นต้นด้วย # บอกขั้นตอนไว้ให้ (บรรทัดพวกนี้เป็นโน้ต ไม่ทำงาน)\nเสร็จเมื่อ: ป้อน 3 แล้วจอขึ้น 1, 12 และ 123 รวม 3 บรรทัด\nตรวจ: กด \'รัน\' ลองกับตัวอย่างก่อน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การเขียนโปรแกรมที่ใช้ลูปซ้อนลูป',
      },
      task: {
        chip: { en: 'Write · number stairs', th: 'เขียนเอง · บันไดตัวเลข' },
        look: 'blocks',
        goal: { en: 'Line r shows 1 to r with no spaces.', th: 'บรรทัดที่ r แสดงเลข 1 ถึง r ติดกัน' },
        steps: [
          { en: 'Follow the # notes in the editor.', th: 'ทำตามโน้ต # ในช่องเขียนโค้ด' },
          { en: 'Press [Run] and enter 3.', th: 'กด [รัน] แล้วป้อน 3' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Lines show 1, 12, then 123.', th: 'จอขึ้น 1, 12 แล้ว 123 คนละบรรทัด' },
        why: { en: 'You\'ll build each line with an inner loop.', th: 'จะได้สร้างแต่ละบรรทัดด้วยลูปใน' },
      },
      hint: {
        en: 'An outer loop for the lines and an inner loop for the digits. str(c) turns a number into text that + can join.',
        th: 'ใช้ลูปนอกสำหรับบรรทัด และลูปในสำหรับตัวเลข str(c) แปลงตัวเลขเป็นข้อความที่ + ต่อกันได้',
      },
      ask: {
        kind: 'code',
        mode: 'write',
        starter: '# 1. Read n\n\n# 2. For each line r: build the digits 1 to r, then print the line\n',
        visibleCases: [{ id: 'case-1', input: ['3'], expected: ['1', '12', '123'] }],
        skeleton: 'n = int(input())\nfor r in range(1, n + 1):\n    line = \'\'\n    # the digits 1 to r\n    for c in range(1, ___):\n        line = line + str(c)\n    print(line)\n',
        skeletonTh: 'n = int(input())\nfor r in range(1, n + 1):\n    line = \'\'\n    # เลข 1 ถึง r\n    for c in range(1, ___):\n        line = line + str(c)\n    print(line)\n',
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      program: 'challenge',
      points: 5,
      source: {
        en: 'HKICO Preliminary Round 2021-2022 sample paper (Python) 0.2, question 14: the code and the 5 choices as printed.',
        th: 'ข้อสอบตัวอย่าง HKICO รอบคัดเลือก 2021-2022 (Python) ชุด 0.2 ข้อ 14: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'Solve this challenge from a real HKICO paper.\nWhat is the output of the following nested loop\nYou have: the code, 5 answers to pick from, and \'Hint 1\' below if you get stuck.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to solve a real exam question on nested loops.',
        th: 'ลองแก้โจทย์ท้าทายจากข้อสอบ HKICO จริงข้อนี้\nWhat is the output of the following nested loop\nลูปซ้อนนี้ (ลูปที่อยู่ในลูปอีกชั้น) ให้ผลลัพธ์อะไร\nสิ่งที่มีให้: โค้ด คำตอบให้เลือก 5 ข้อ และ \'คำใบ้ 1\' ด้านล่างถ้าติด\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การแก้ข้อสอบจริงเรื่องลูปซ้อนลูป',
      },
      task: {
        chip: { en: 'Challenge · a real HKICO question', th: 'ท้าทาย · ข้อสอบ HKICO จริง' },
        look: 'blocks',
        goal: { en: 'Real HKICO question: what does it print?', th: 'ข้อสอบ HKICO จริง: โค้ดพิมพ์อะไรออกมา' },
        steps: [
          { en: 'The inner loop runs in full each time.', th: 'ลูปในทำงานครบทุกครั้งที่ลูปนอกวน' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? [Hint 1] is free.', th: 'ติดอยู่ใช่ไหม เปิด [คำใบ้ 1] ได้ฟรี' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll solve a real exam question on nested loops.', th: 'จะได้แก้ข้อสอบจริงเรื่องลูปซ้อนลูป' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '10 Chair\n10 Table\n20 Chair\n20 Table', th: '10 Chair\n10 Table\n20 Chair\n20 Table' },
            note: {
              en: 'For each x, the inner loop runs through both items: 10 Chair, 10 Table, then 20 Chair, 20 Table.',
              th: 'สำหรับ x แต่ละค่า ลูปในวิ่งผ่านทั้งสองชิ้น: 10 Chair, 10 Table แล้ว 20 Chair, 20 Table',
            },
          },
          {
            id: 'b',
            text: { en: '10 Chair\n10 Table', th: '10 Chair\n10 Table' },
            note: { en: 'That is only the first outer round. Check how many rounds the outer loop has.', th: 'นั่นคือลูปนอกแค่รอบแรก ลองเช็กว่าลูปนอกมีกี่รอบ' },
          },
          {
            id: 'c',
            text: { en: '20 Chair\n20 Table', th: '20 Chair\n20 Table' },
            note: { en: 'That is only the last outer round. Check what the first outer round prints.', th: 'นั่นคือลูปนอกแค่รอบสุดท้าย ลองเช็กว่ารอบแรกของลูปนอกพิมพ์อะไร' },
          },
          {
            id: 'd',
            text: { en: '10 Chair\n20 Table', th: '10 Chair\n20 Table' },
            note: {
              en: 'That pairs the lists side by side, one item from each. Check what the inner loop does in each outer round.',
              th: 'นั่นคือจับคู่ลิสต์แบบเคียงกันทีละตัว ลองเช็กว่าลูปในทำอะไรในแต่ละรอบของลูปนอก',
            },
          },
          {
            id: 'e',
            text: { en: '20 Chair\n10 Table', th: '20 Chair\n10 Table' },
            note: { en: 'Check which x the outer loop starts with, and what the inner loop does for it.', th: 'ลองเช็กว่าลูปนอกเริ่มที่ x ค่าไหน และลูปในทำอะไรกับ x ตัวนั้น' },
          },
        ],
      },
    },
  ],
  hints: [
    {
      en: 'The inner loop runs all its rounds for each round of the outer loop. Count the lines first.',
      th: 'ลูปในทำงานครบทุกรอบ สำหรับลูปนอกแต่ละรอบ ลองนับจำนวนบรรทัดก่อน',
      math: [{ en: 'lines = rounds of the outer loop × rounds of the inner loop', th: 'จำนวนบรรทัด = รอบของลูปนอก × รอบของลูปใน' }],
    },
    {
      en: 'Round by round:',
      th: 'ทีละรอบ:',
      math: [
        { en: 'x = 10: y = Chair, Table → 10 Chair, 10 Table', th: 'x = 10: y = Chair, Table → 10 Chair, 10 Table' },
        { en: 'x = 20: y = Chair, Table → 20 Chair, 20 Table', th: 'x = 20: y = Chair, Table → 20 Chair, 20 Table' },
        { en: 'Answer: A', th: 'ตอบข้อ A' },
      ],
    },
  ],
  recap: {
    en: 'In nested loops the inner loop runs all its rounds, from the start, for every round of the outer loop, so the total is outer × inner rounds (fewer when the inner range uses the outer variable). A break inside the inner loop ends only the inner loop. Start a fresh row inside the outer loop.',
    th: 'ในลูปซ้อน ลูปในทำงานครบทุกรอบตั้งแต่ต้น สำหรับลูปนอกแต่ละรอบ จำนวนรอบทั้งหมดจึงเป็น รอบลูปนอก × รอบลูปใน (น้อยลงถ้า range ของลูปในใช้ตัวแปรของลูปนอก) break ในลูปในจบแค่ลูปใน และควรเริ่มแถวใหม่ไว้ในลูปนอก',
  },
  notePrompt: { en: 'How many lines does a loop of 3 rounds inside a loop of 4 rounds print?', th: 'ลูป 3 รอบที่ซ้อนอยู่ในลูป 4 รอบ พิมพ์ทั้งหมดกี่บรรทัด' },
  trap: {
    line: 4,
    code: '  for y in items:',
    habit: null,
    trap: { en: 'Pairing 10 with Chair and 20 with Table only.', th: 'จับคู่แค่ 10 กับ Chair และ 20 กับ Table' },
    rule: { en: 'In nested loops the inner loop starts again from its beginning in every round of the outer loop.', th: 'ในลูปซ้อน ลูปในจะเริ่มใหม่ตั้งแต่ต้นทุกรอบของลูปนอก' },
  },
};
