// HKICO PY3 L2: while loops and running totals (HKICO Python module 3, loops; the Owner-approved
// module 3 plan). Our own HKICO-style steps with 5 cards (A-E), fix and write code steps, and the challenge on
// HKICO Final Round 2019-2020 mock paper (Python), question 10 with its code and 5 choices as printed.
// Recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/hkico-py3-l2.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoPy3L2: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-py3-l2',
  module: 'hkico-py-loops',
  order: 2,
  time: 20,
  language: 'python',
  title: { en: 'while loops and running totals', th: 'ลูป while และผลรวมสะสม' },
  story: {
    en: 'Pong keeps watch at the oasis while the night lasts. A while loop checks its condition before every round and stops when the condition is False.',
    th: 'ป๋องเฝ้ายามที่โอเอซิสตลอดคืน ลูป while (ลูป คือส่วนที่ทำซ้ำเป็นรอบ ๆ) ตรวจเงื่อนไขก่อนทุกรอบ และหยุดเมื่อเงื่อนไขเป็น False',
  },
  steps: [
    {
      id: 'predict',
      phase: 'predict',
      program: 'predict',
      points: 0,
      prompt: {
        en: 'Read the code and guess what it prints. This one has no points.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if your guess was right.\nYou\'ll learn: how much you already know about while loops and running totals.',
        th: 'อ่านโค้ด แล้วลองทายว่าจอจะพิมพ์อะไร ข้อนี้ไม่คิดคะแนน\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าทายถูกไหม\nสิ่งที่จะได้เรียนรู้: ตัวเองรู้เรื่องลูป while และผลรวมสะสมมากแค่ไหนแล้ว',
      },
      task: {
        chip: { en: 'Guess · while loops', th: 'ลองทาย · ลูป while' },
        look: 'blocks',
        goal: { en: 'What does this code print? Have a guess.', th: 'โค้ดนี้พิมพ์อะไร ลองทายดู' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'You picked 1 card and pressed [Check].', th: 'เลือก 1 ข้อและกด [ตรวจคำตอบ] แล้ว' },
        why: { en: 'You\'ll find out what you already know about while loops.', th: 'จะได้รู้ว่าตอนนี้รู้เรื่องลูป while แค่ไหนแล้ว' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '2', th: '2' },
            note: { en: 'Check the condition again after each increase. Does your value make it False yet?', th: 'ตรวจเงื่อนไขอีกครั้งหลังเพิ่มค่าทุกรอบ ค่าที่เลือกทำให้เงื่อนไขเป็น False แล้วหรือยัง?' },
          },
          { id: 'b', text: { en: '0', th: '0' }, note: { en: '0 < 3 is True, so the body runs and n grows.', th: '0 < 3 เป็น True ส่วนในลูปจึงทำงานและ n เพิ่มขึ้น' } },
          {
            id: 'c',
            text: { en: '3', th: '3' },
            note: { en: 'n goes 1, 2, 3. Then 3 < 3 is False, the loop ends, and print shows 3.', th: 'n เป็น 1, 2, 3 แล้ว 3 < 3 เป็น False ลูปจึงจบ และ print แสดง 3' },
          },
          {
            id: 'd',
            text: { en: '4', th: '4' },
            note: { en: 'Check the condition before increasing n again. If it is False, skip the body and go to print.', th: 'ตรวจเงื่อนไขก่อนเพิ่ม n อีกครั้ง ถ้าเป็น False ให้ข้ามส่วนในลูปแล้วไปที่ print' },
          },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'Python can run this program without an error.', th: 'Python รันโปรแกรมนี้ได้โดยไม่มีข้อผิดพลาด' } },
        ],
      },
    },
    {
      id: 'checked-at-top',
      phase: 'learn',
      program: 'checked-at-top',
      runner: 'checked-at-top',
      points: 2,
      prompt: {
        en: 'Press \'Next line\' until the program finishes. Then tick the 2 true sentences.\nYou have: the program, its boxes, and 4 sentences.\nDone when: 2 sentences are ticked.\nCheck: press \'Check\' to see if both are right.\nYou\'ll learn: to follow code with while loops and running totals one line at a time.',
        th: 'กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ แล้วติ๊ก 2 ข้อที่ถูก\nสิ่งที่มีให้: โปรแกรม กล่องเก็บค่า และประโยค 4 ข้อ\nเสร็จเมื่อ: ติ๊กครบ 2 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกทั้ง 2 ข้อไหม\nสิ่งที่จะได้เรียนรู้: การไล่ดูโค้ดเรื่องลูป while และผลรวมสะสมทีละบรรทัด',
      },
      task: {
        chip: { en: 'Learn · the check at the top', th: 'เรียนรู้ · เงื่อนไขบนหัวลูป' },
        look: 'next',
        goal: { en: 'Which 2 sentences are true for this program?', th: 'ประโยค 2 ข้อไหนที่ถูกกับโปรแกรมนี้' },
        steps: [
          { en: 'Press [Next line] until the end.', th: 'กด [บรรทัดถัดไป] จนจบ' },
          { en: 'Watch total and k in the boxes.', th: 'ดูค่า total และ k ในกล่อง' },
          { en: 'Tick 2, then press [Check].', th: 'ติ๊ก 2 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your 2 ticks match what the program did.', th: '2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำ' },
        why: { en: 'You\'ll see that while checks before each round.', th: 'จะได้เห็นว่า while ตรวจเงื่อนไขก่อนทุกรอบ' },
      },
      hint: { en: 'Make a table with total and k, one row per round. Check the condition only at the top.', th: 'ทำตาราง total กับ k รอบละ 1 แถว และตรวจเงื่อนไขเฉพาะตอนต้นรอบ' },
      ask: {
        kind: 'choice',
        mode: 'true',
        many: true,
        count: 2,
        options: [
          {
            id: 'a',
            text: { en: 'The loop stops as soon as total passes 10, in the middle of the body.', th: 'ลูปหยุดทันทีที่ total เกิน 10 แม้อยู่กลางส่วนในลูป' },
            note: { en: 'The condition is checked only at the top of each round, so a round always finishes.', th: 'Python ตรวจเงื่อนไขแค่ตอนต้นรอบ แต่ละรอบจึงทำงานจนจบเสมอ' },
          },
          {
            id: 'b',
            text: { en: 'The body runs 4 times.', th: 'ส่วนในลูปทำงาน 4 รอบ' },
            note: { en: 'total goes 1, 4, 9, 16: four rounds.', th: 'total เป็น 1, 4, 9, 16 รวม 4 รอบ' },
          },
          {
            id: 'c',
            text: { en: 'The program prints 7 9.', th: 'โปรแกรมพิมพ์ 7 9' },
            note: { en: 'Check the condition again with that total: if it is still below 10, there is one more round.', th: 'ลองตรวจเงื่อนไขอีกครั้งด้วย total ตอนนั้น ถ้ายังน้อยกว่า 10 ก็ยังมีอีกรอบ' },
          },
          {
            id: 'd',
            text: { en: 'After the loop, total is 16, more than 10.', th: 'หลังลูป total เป็น 16 และ 16 มากกว่า 10' },
            note: { en: 'The last round starts at total = 9 (still below 10) and adds 7.', th: 'รอบสุดท้ายเริ่มตอน total = 9 (ยังน้อยกว่า 10) แล้วบวก 7' },
          },
        ],
      },
    },
    {
      id: 'odd-steps',
      phase: 'practise',
      program: 'odd-steps',
      points: 2,
      prompt: {
        en: 'Work out what the code prints. Careful: the condition is n != 9.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses while loops and running totals.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา ระวัง เงื่อนไขคือ n != 9\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้ลูป while และผลรวมสะสม',
      },
      task: {
        chip: { en: 'Practise · when a while stops', th: 'ฝึก · while หยุดเมื่อไร' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'The loop runs while n != 9.', th: 'ลูปทำงานตราบที่ n != 9' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll see when a while loop stops.', th: 'จะได้เห็นว่าลูป while หยุดเมื่อไร' },
      },
      hint: { en: 'Write down n after each round. Does n ever equal 9 exactly?', th: 'เขียน n ใหม่หลังจบแต่ละรอบ n เท่ากับ 9 พอดีบ้างไหม' },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '1\n3\n5\n7', th: '1\n3\n5\n7' },
            note: {
              en: 'n goes 1, 3, 5, 7, 9. At 9 the condition n != 9 is False, so 9 itself is never printed.',
              th: 'n เป็น 1, 3, 5, 7, 9 พอถึง 9 เงื่อนไข n != 9 เป็น False จึงไม่ได้พิมพ์ 9',
            },
          },
          {
            id: 'b',
            text: { en: '1\n3\n5\n7\n9', th: '1\n3\n5\n7\n9' },
            note: { en: 'print is inside the loop, so it runs only when the condition is True. Check the condition for the last n.', th: 'print อยู่ในลูป จึงทำงานเฉพาะตอนเงื่อนไขเป็น True ลองตรวจเงื่อนไขกับ n ค่าสุดท้ายดูนะ' },
          },
          {
            id: 'c',
            text: { en: '3\n5\n7\n9', th: '3\n5\n7\n9' },
            note: { en: 'print comes before n = n + 2, so the first number printed is 1.', th: 'print อยู่ก่อน n = n + 2 ตัวเลขแรกที่พิมพ์จึงเป็น 1' },
          },
          {
            id: 'd',
            text: { en: 'It never stops', th: 'ไม่มีวันหยุด' },
            note: {
              en: 'Here n lands on 9 exactly, so the loop ends. With n != 10 it would never stop: n jumps from 9 to 11.',
              th: 'ข้อนี้ n ตกที่ 9 พอดี ลูปจึงจบ ถ้าเป็น n != 10 จะไม่มีวันหยุด เพราะ n กระโดดจาก 9 ไป 11',
            },
          },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'Python can run this program without an error.', th: 'Python รันโปรแกรมนี้ได้โดยไม่มีข้อผิดพลาด' } },
        ],
      },
    },
    {
      id: 'enumerate',
      phase: 'practise',
      program: 'enumerate',
      points: 2,
      prompt: {
        en: 'Work out what the code prints. enumerate gives pairs (position, item).\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses while loops and running totals.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา enumerate ให้คู่ (ตำแหน่ง, สมาชิก)\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้ลูป while และผลรวมสะสม',
      },
      task: {
        chip: { en: 'Practise · enumerate', th: 'ฝึก · enumerate' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'enumerate gives (position, item) pairs.', th: 'enumerate ให้คู่ (ตำแหน่ง, สมาชิก)' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll see what enumerate gives each round.', th: 'จะได้เห็นว่า enumerate ให้ค่าอะไรในแต่ละรอบ' },
      },
      hint: {
        en: 'Write out the pairs enumerate gives. Positions start at 0.',
        th: 'เขียนคู่ที่ enumerate ให้ออกมา ตำแหน่งเริ่มจาก 0',
        math: [{ en: 'enumerate([5, 6, 7]) → (0, 5), (1, 6), (2, 7)', th: 'enumerate([5, 6, 7]) → (0, 5), (1, 6), (2, 7)' }],
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '18', th: '18' },
            note: { en: 'That adds the items only. Here each item is multiplied by its position first.', th: 'นั่นคือบวกแค่สมาชิก แต่ข้อนี้คูณสมาชิกแต่ละตัวด้วยตำแหน่งก่อน' },
          },
          { id: 'b', text: { en: '3', th: '3' }, note: { en: 'That adds the positions only (0 + 1 + 2).', th: 'นั่นคือบวกแค่ตำแหน่ง (0 + 1 + 2)' } },
          {
            id: 'c',
            text: { en: '38', th: '38' },
            note: {
              en: 'That counts positions from 1, as enumerate(..., 1) does. With no start, enumerate starts at 0.',
              th: 'นั่นคือนับตำแหน่งจาก 1 เหมือน enumerate(..., 1) ถ้าไม่ระบุจุดเริ่ม enumerate เริ่มที่ 0',
            },
          },
          {
            id: 'd',
            text: { en: '20', th: '20' },
            note: { en: 'The pairs are (0, 5), (1, 6), (2, 7): s = 0 * 5 + 1 * 6 + 2 * 7 = 20.', th: 'คู่คือ (0, 5), (1, 6), (2, 7): s = 0 * 5 + 1 * 6 + 2 * 7 = 20' },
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
        en: 'Fix the program. It should do this: read whole numbers, one per line, until a 0 (the 0 is not a caravan). Print how many numbers came before the 0 and their total.\nYou have: a program that tries to do this but has more than one bug.\nDone when: you enter 4, 6 and 0, and the screen shows 2 10.\nCheck: press \'Run\' first to see what goes wrong. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to find and fix bugs in code that uses while loops and running totals.',
        th: '{learner} ช่วยแก้โปรแกรมให้ทำงานแบบนี้: รับจำนวนเต็มทีละบรรทัดจนเจอ 0 (0 ไม่ใช่กองคาราวาน) แล้วพิมพ์จำนวนตัวเลขที่มาก่อน 0 และผลรวมของตัวเลขเหล่านั้น\nสิ่งที่มีให้: โปรแกรมที่พยายามทำงานนี้ แต่มีบั๊ก (จุดที่เขียนผิด) มากกว่า 1 ที่\nเสร็จเมื่อ: ป้อน 4, 6 และ 0 แล้วจอขึ้น 2 10\nตรวจ: กด \'รัน\' ดูก่อนว่าผิดตรงไหน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การหาและแก้บั๊กในโค้ดที่ใช้ลูป while และผลรวมสะสม',
      },
      task: {
        chip: { en: 'Fix · count and total', th: 'แก้บั๊ก · นับและรวม' },
        look: 'blocks',
        goal: { en: 'Read numbers until 0; print count and total.', th: 'รับเลขจนเจอ 0 แล้วพิมพ์จำนวนตัวและผลรวม' },
        steps: [
          { en: 'Press [Run] and enter 4, 6, then 0.', th: 'กด [รัน] แล้วป้อน 4, 6 แล้ว 0' },
          { en: 'Find and fix every bug.', th: 'หาและแก้บั๊กให้ครบทุกจุด' },
          { en: 'Press [Run] again, then [Check].', th: 'กด [รัน] อีกครั้ง แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'It shows 2 10.', th: 'จอขึ้น 2 10' },
        why: { en: 'You\'ll fix a while loop that keeps a running total.', th: 'จะได้แก้ลูป while ที่เก็บผลรวมสะสม' },
      },
      hint: {
        en: 'Press \'Run\' with 4, 6 and 0. How many numbers came before the 0? total = x keeps only the newest number.',
        th: 'กด \'รัน\' ด้วย 4, 6 และ 0 มีตัวเลขกี่ตัวก่อน 0 และ total = x เก็บไว้แค่ตัวเลขล่าสุด',
      },
      ask: {
        kind: 'code',
        mode: 'fix',
        starter: 'total = 0\ncount = 1\nx = int(input())\nwhile x != 0:\n    total = x\n    count = count + 1\n    x = int(input())\nprint(count, total)\n',
        visibleCases: [{ id: 'case-1', input: ['4', '6', '0'], expected: ['2 10'] }],
        skeleton: 'total = 0\n# no numbers counted yet\ncount = ___\nx = int(input())\nwhile x != 0:\n    # add x to what is already there\n    total = ___\n    count = count + 1\n    x = int(input())\nprint(count, total)\n',
        skeletonTh: 'total = 0\n# ยังไม่ได้นับตัวเลขเลย\ncount = ___\nx = int(input())\nwhile x != 0:\n    # บวก x เข้ากับค่าที่มีอยู่แล้ว\n    total = ___\n    count = count + 1\n    x = int(input())\nprint(count, total)\n',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 5,
      prompt: {
        en: 'Write a program. Read a whole number n. While n is more than 1, replace n with n // 2 and print the new n. At the end, print steps and how many times n was halved.\nYou have: an editor with lines that start with #. They list the steps (these are notes, not code that runs).\nDone when: you enter 20 and the screen shows 10, 5, 2, 1 and steps 4 on five lines.\nCheck: press \'Run\' to try the example. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to write a program that uses while loops and running totals.',
        th: '{learner} ช่วยเขียนโปรแกรม รับจำนวนเต็ม n ถ้า n ยังมากกว่า 1 ให้แทน n ด้วย n // 2 แล้วพิมพ์ n ใหม่ ทำซ้ำไปจนกว่า n จะไม่มากกว่า 1 ตอนจบให้พิมพ์คำว่า steps ตามด้วยจำนวนครั้งที่แบ่งครึ่ง n\nสิ่งที่มีให้: ช่องเขียนโค้ดที่มีบรรทัดขึ้นต้นด้วย # บอกขั้นตอนไว้ให้ (บรรทัดพวกนี้เป็นโน้ต ไม่ทำงาน)\nเสร็จเมื่อ: ป้อน 20 แล้วจอขึ้น 10, 5, 2, 1 และ steps 4 รวม 5 บรรทัด\nตรวจ: กด \'รัน\' ลองกับตัวอย่างก่อน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การเขียนโปรแกรมที่ใช้ลูป while และผลรวมสะสม',
      },
      task: {
        chip: { en: 'Write · halve until 1', th: 'เขียนเอง · แบ่งครึ่งจนเหลือ 1' },
        look: 'blocks',
        goal: { en: 'Halve n until 1, then print the steps.', th: 'แบ่งครึ่ง n จนเหลือ 1 แล้วพิมพ์จำนวนครั้ง' },
        steps: [
          { en: 'Follow the # notes in the editor.', th: 'ทำตามโน้ต # ในช่องเขียนโค้ด' },
          { en: 'Press [Run] and enter 20.', th: 'กด [รัน] แล้วป้อน 20' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Lines: 10, 5, 2, 1, then \'steps 4\'.', th: 'จอขึ้น 10, 5, 2, 1 แล้ว \'steps 4\'' },
        why: { en: 'You\'ll count steps with a while loop.', th: 'จะได้นับจำนวนรอบด้วยลูป while' },
      },
      hint: {
        en: 'Keep a counter that starts at 0 and grows by 1 in every round. The loop goes on while n > 1.',
        th: 'ใช้ตัวนับที่เริ่มจาก 0 และเพิ่มทีละ 1 ทุกรอบ ลูปทำงานต่อถ้า n > 1 ยังเป็นจริง',
        math: [{ en: '20 // 2 = 10, 5 // 2 = 2', th: '20 // 2 = 10, 5 // 2 = 2' }],
      },
      ask: {
        kind: 'code',
        mode: 'write',
        showHow: 'partial',
        starter: '# 1. Read n and start a counter\n\n# 2. While n > 1: halve n, count it, print n\n\n# 3. Print steps and the count\n',
        visibleCases: [{ id: 'case-1', input: ['20'], expected: ['10', '5', '2', '1', 'steps 4'] }],
        skeleton: 'n = int(input())\nsteps = 0\n# go on while n is more than 1\nwhile n ___ 1:\n    n = n // 2\n    steps = steps + ___\n    print(n)\nprint(\'steps\', steps)\n',
        skeletonTh: 'n = int(input())\nsteps = 0\n# ทำต่อตราบที่ n มากกว่า 1\nwhile n ___ 1:\n    n = n // 2\n    steps = steps + ___\n    print(n)\nprint(\'steps\', steps)\n',
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      program: 'challenge',
      points: 5,
      source: {
        en: 'HKICO Final Round 2019-2020 mock paper (Python), question 10: the code and the 5 choices as printed.',
        th: 'ข้อสอบจำลอง HKICO รอบชิงชนะเลิศ 2019-2020 (Python) ข้อ 10: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'Solve this challenge from a real HKICO paper. Look closely at which name gets which part of each pair.\nWhat is the output of the following code?\nYou have: the code, 5 answers to pick from, and \'Hint 1\' below if you get stuck.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to solve a real exam question on while loops and running totals.',
        th: 'ลองแก้โจทย์ท้าทายจากข้อสอบ HKICO จริงข้อนี้ ดูให้ดีว่าชื่อไหนได้ค่าส่วนไหนของแต่ละคู่\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด คำตอบให้เลือก 5 ข้อ และ \'คำใบ้ 1\' ด้านล่างถ้าติด\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การแก้ข้อสอบจริงเรื่องลูป while และผลรวมสะสม',
      },
      task: {
        chip: { en: 'Challenge · a real HKICO question', th: 'ท้าทาย · ข้อสอบ HKICO จริง' },
        look: 'blocks',
        goal: { en: 'Real HKICO question: what does it print?', th: 'ข้อสอบ HKICO จริง: โค้ดพิมพ์อะไรออกมา' },
        steps: [
          { en: 'Which name gets which part of each pair?', th: 'ชื่อไหนได้ค่าส่วนไหนของแต่ละคู่' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? [Hint 1] is free.', th: 'ติดอยู่ใช่ไหม เปิด [คำใบ้ 1] ได้ฟรี' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll solve a real exam question on enumerate.', th: 'จะได้แก้ข้อสอบจริงเรื่อง enumerate' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '6', th: '6' },
            note: {
              en: 'enumerate puts the position first, so a is 0, 1, 2, 3 and sum is 6. The name index does not change which value goes where.',
              th: 'enumerate ให้ตำแหน่งมาก่อน a จึงเป็น 0, 1, 2, 3 และ sum เป็น 6 ชื่อ index ไม่ได้เปลี่ยนว่าค่าไหนไปอยู่ที่ไหน',
            },
          },
          {
            id: 'b',
            text: { en: '10', th: '10' },
            note: {
              en: 'That adds the items 4 + 3 + 2 + 1, as sum += index would. Here a gets the first value of each pair: the position.',
              th: 'นั่นคือบวกสมาชิก 4 + 3 + 2 + 1 เหมือน sum += index แต่ข้อนี้ a ได้ค่าแรกของแต่ละคู่ คือตำแหน่ง',
            },
          },
          { id: 'c', text: { en: '16', th: '16' }, note: { en: 'That adds the positions and the items together. a gets only one part of each pair: which one?', th: 'นั่นคือบวกทั้งตำแหน่งและสมาชิกรวมกัน แต่ a ได้แค่ส่วนเดียวของแต่ละคู่ ส่วนไหนล่ะ' } },
          { id: 'd', text: { en: '4', th: '4' }, note: { en: '4 is how many rounds the loop makes, not the total.', th: '4 คือจำนวนรอบของลูป ไม่ใช่ผลรวม' } },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
        ],
      },
    },
  ],
  hints: [
    {
      en: 'enumerate gives pairs (position, item). In for a, index in ..., the first name gets the position, whatever it is called.',
      th: 'enumerate ให้คู่ (ตำแหน่ง, สมาชิก) ใน for a, index in ... ชื่อแรกได้ตำแหน่งเสมอ ไม่ว่าจะตั้งชื่อว่าอะไร',
      math: [{ en: 'enumerate([4, 3, 2, 1]) → (0, 4), (1, 3), (2, 2), (3, 1)', th: 'enumerate([4, 3, 2, 1]) → (0, 4), (1, 3), (2, 2), (3, 1)' }],
    },
    {
      en: 'Round by round:',
      th: 'ทีละรอบ:',
      math: [
        { en: 'a takes the first value of each pair: 0, 1, 2, 3', th: 'a ได้ค่าแรกของแต่ละคู่: 0, 1, 2, 3' },
        { en: 'sum = 0 + 1 + 2 + 3 = 6', th: 'sum = 0 + 1 + 2 + 3 = 6' },
        { en: 'Answer: A', th: 'ตอบข้อ A' },
      ],
    },
  ],
  recap: {
    en: 'A while loop checks its condition before every round and stops when it is False; the body must change something, or the loop never ends. A counter adds 1 each round; a running total adds each value. enumerate gives (position, item) pairs, with positions from 0.',
    th: 'ลูป while ตรวจเงื่อนไขก่อนทุกรอบ และหยุดเมื่อเงื่อนไขเป็น False ส่วนในลูปต้องเปลี่ยนค่าบางอย่าง ไม่อย่างนั้นลูปจะไม่มีวันจบ ตัวนับบวก 1 ทุกรอบ ผลรวมสะสมบวกค่าทุกตัว และ enumerate ให้คู่ (ตำแหน่ง, สมาชิก) โดยตำแหน่งเริ่มจาก 0',
  },
  notePrompt: { en: 'What must change inside a while loop so that it ends?', th: 'ในลูป while ต้องมีอะไรเปลี่ยนไป ลูปจึงจะจบ' },
  trap: {
    line: 2,
    code: 'for a, index in enumerate([4, 3, 2, 1]):',
    habit: null,
    trap: { en: 'Taking a as the item because the other name is index.', th: 'คิดว่า a คือสมาชิก เพราะอีกชื่อหนึ่งคือ index' },
    rule: {
      en: 'enumerate gives (position, item): the first name always gets the position, whatever the names say.',
      th: 'enumerate ให้ (ตำแหน่ง, สมาชิก) ชื่อแรกได้ตำแหน่งเสมอ ไม่ว่าชื่อจะสื่อว่าอะไร',
    },
  },
};
