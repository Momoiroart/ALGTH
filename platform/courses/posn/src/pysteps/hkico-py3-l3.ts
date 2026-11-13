// HKICO PY3 L3: break and continue (HKICO Python module 3, loops; the Owner-approved
// module 3 plan). Our own HKICO-style steps with 5 cards (A-E), fix and write code steps, and the challenge on
// HKICO Final Round 2024-2025 (Python), question 23 with its code and 5 choices as printed.
// Recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/hkico-py3-l3.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoPy3L3: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-py3-l3',
  module: 'hkico-py-loops',
  order: 3,
  time: 20,
  language: 'python',
  title: { en: 'break and continue', th: 'break และ continue' },
  story: {
    en: 'Pong watches the desert. At the first caravan the watch ends (break); a dusty minute is skipped and the watch goes on (continue).',
    th: 'ป๋องเฝ้ามองทะเลทราย พอเห็นกองคาราวานกองแรกก็เลิกเฝ้า (break) ส่วนนาทีที่มีฝุ่นก็ข้ามไปแล้วเฝ้าต่อ (continue)',
  },
  steps: [
    {
      id: 'predict',
      phase: 'predict',
      program: 'predict',
      points: 0,
      prompt: {
        en: 'Read the code and guess what it prints. This one has no points.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if your guess was right.\nYou\'ll learn: how much you already know about break and continue.',
        th: 'อ่านโค้ด แล้วลองทายว่าจอจะพิมพ์อะไร ข้อนี้ไม่คิดคะแนน\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าทายถูกไหม\nสิ่งที่จะได้เรียนรู้: ตัวเองรู้เรื่อง break และ continue มากแค่ไหนแล้ว',
      },
      task: {
        chip: { en: 'Guess · break', th: 'ลองทาย · break' },
        look: 'blocks',
        goal: { en: 'What does this code print? Have a guess.', th: 'โค้ดนี้พิมพ์อะไร ลองทายดู' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'You picked 1 card and pressed [Check].', th: 'เลือก 1 ข้อและกด [ตรวจคำตอบ] แล้ว' },
        why: { en: 'You\'ll find out what you already know about break.', th: 'จะได้รู้ว่าตอนนี้รู้เรื่อง break แค่ไหนแล้ว' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '3\n1', th: '3\n1' },
            note: { en: 'That is what continue would give: skip a number and go on. Check what break does instead.', th: 'นั่นคือผลของ continue ที่ข้ามตัวเลขแล้วทำต่อ ลองเช็กว่า break ทำอะไรต่างไป' },
          },
          { id: 'b', text: { en: '3\n8', th: '3\n8' }, note: { en: 'Check the order inside the loop: does print still run in the round where break happens?', th: 'ลองดูลำดับในลูป (loop: ส่วนที่ทำซ้ำเป็นรอบ ๆ) ในรอบที่เจอ break คำสั่ง print ยังได้ทำงานไหม' } },
          {
            id: 'c',
            text: { en: '3\n8\n1\n9', th: '3\n8\n1\n9' },
            note: { en: 'That is the loop without break. Check what break does once n > 5 is True.', th: 'นั่นคือลูปที่ไม่มี break ลองเช็กว่า break ทำอะไรเมื่อ n > 5 เป็น True' },
          },
          {
            id: 'd',
            text: { en: '3', th: '3' },
            note: {
              en: '3 is printed; at 8, n > 5 is True and break ends the whole loop, so 1 and 9 are never checked.',
              th: 'พิมพ์ 3 แล้วพอถึง 8 เงื่อนไข n > 5 เป็น True และ break จบทั้งลูป จึงไม่ได้ดู 1 และ 9 เลย',
            },
          },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'Python can run this program without an error.', th: 'Python รันโปรแกรมนี้ได้โดยไม่มีข้อผิดพลาด' } },
        ],
      },
    },
    {
      id: 'skip-and-stop',
      phase: 'learn',
      program: 'skip-and-stop',
      runner: 'skip-and-stop',
      points: 2,
      prompt: {
        en: 'Press \'Next line\' until the program finishes. Then tick the 2 true sentences.\nYou have: the program, its boxes, and 4 sentences.\nDone when: 2 sentences are ticked.\nCheck: press \'Check\' to see if both are right.\nYou\'ll learn: to follow code with break and continue one line at a time.',
        th: 'กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ แล้วติ๊ก 2 ข้อที่ถูก\nสิ่งที่มีให้: โปรแกรม กล่องเก็บค่า และประโยค 4 ข้อ\nเสร็จเมื่อ: ติ๊กครบ 2 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกทั้ง 2 ข้อไหม\nสิ่งที่จะได้เรียนรู้: การไล่ดูโค้ดเรื่อง break และ continue ทีละบรรทัด',
      },
      task: {
        chip: { en: 'Learn · skip and stop', th: 'เรียนรู้ · ข้ามและหยุด' },
        look: 'next',
        goal: { en: 'Which 2 sentences are true for this program?', th: 'ประโยค 2 ข้อไหนที่ถูกกับโปรแกรมนี้' },
        steps: [
          { en: 'Press [Next line] until the end.', th: 'กด [บรรทัดถัดไป] จนจบ' },
          { en: 'Watch k in its box.', th: 'ดูค่า k ในกล่อง' },
          { en: 'Tick 2, then press [Check].', th: 'ติ๊ก 2 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your 2 ticks match what the program did.', th: '2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำ' },
        why: { en: 'You\'ll see what continue skips and where break stops.', th: 'จะได้เห็นว่า continue ข้ามอะไร และ break หยุดตรงไหน' },
      },
      hint: {
        en: 'For each k, check the two ifs in order. continue goes to the next k; break ends the loop.',
        th: 'สำหรับ k แต่ละค่า ให้ตรวจ if ทั้งสองตามลำดับ continue ไป k ถัดไป ส่วน break จบลูป',
      },
      ask: {
        kind: 'choice',
        mode: 'true',
        many: true,
        count: 2,
        options: [
          {
            id: 'a',
            text: { en: 'continue skips the print for k = 3 and goes on with k = 4.', th: 'continue ข้าม print ตอน k = 3 แล้วทำต่อที่ k = 4' },
            note: { en: '3 % 3 == 0, so continue jumps to the next round.', th: '3 % 3 == 0 continue จึงข้ามไปรอบถัดไป' },
          },
          {
            id: 'b',
            text: { en: 'When k is 5 the loop ends, so 6 is never checked.', th: 'พอ k เป็น 5 ลูปจะจบ จึงไม่ได้ตรวจ 6 เลย' },
            note: { en: 'break ends the whole loop at k = 5.', th: 'break จบทั้งลูปตอน k = 5' },
          },
          {
            id: 'c',
            text: { en: 'continue ends the loop, like break does.', th: 'continue จบลูปเหมือน break' },
            note: {
              en: 'continue only skips the rest of one round; the loop goes on.',
              th: 'continue แค่ข้ามส่วนที่เหลือของรอบนั้น ลูปยังทำต่อ',
            },
          },
          {
            id: 'd',
            text: { en: 'The program prints 1, 2, 4 and 6.', th: 'โปรแกรมพิมพ์ 1, 2, 4 และ 6' },
            note: { en: 'Not every k gets printed. Check the two ifs for each k, in order.', th: 'ไม่ใช่ k ทุกค่าที่พิมพ์ออกมา ลองตรวจ if ทั้งสองกับ k แต่ละค่าตามลำดับ' },
          },
        ],
      },
    },
    {
      id: 'while-continue',
      phase: 'practise',
      program: 'while-continue',
      points: 2,
      prompt: {
        en: 'Work out what the code prints. Careful: i grows before the continue.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses break and continue.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา ระวัง i เพิ่มขึ้นก่อน continue\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้ break และ continue',
      },
      task: {
        chip: { en: 'Practise · continue in a while', th: 'ฝึก · continue ในลูป while' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'Watch when i grows: before continue.', th: 'ดูให้ดีว่า i เพิ่มขึ้นก่อน continue' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll see what continue skips in a while loop.', th: 'จะได้เห็นว่า continue ข้ามอะไรในลูป while' },
      },
      hint: { en: 'Go round by round: first i grows, then the if, then print.', th: 'ไล่ทีละรอบ: i เพิ่มก่อน แล้วตรวจ if แล้วจึง print' },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '1\n2\n3\n4\n5', th: '1\n2\n3\n4\n5' },
            note: { en: 'That is the loop without continue. Check which i makes continue skip the print.', th: 'นั่นคือลูปที่ไม่มี continue ลองเช็กว่า i ค่าไหนที่ทำให้ continue ข้าม print' },
          },
          {
            id: 'b',
            text: { en: '1\n3\n4\n5', th: '1\n3\n4\n5' },
            note: { en: 'i grows first, so the prints are 1, 3, 4, 5: only i = 2 is skipped.', th: 'i เพิ่มก่อน จึงพิมพ์ 1, 3, 4, 5 มีแค่ i = 2 ที่ลูปข้ามไป' },
          },
          {
            id: 'c',
            text: { en: '0\n1\n3\n4', th: '0\n1\n3\n4' },
            note: { en: 'i grows before print. Check which i the first and the last print show.', th: 'i เพิ่มก่อน print ลองเช็กว่า print ครั้งแรกและครั้งสุดท้ายแสดง i ค่าไหน' },
          },
          {
            id: 'd',
            text: { en: '1', th: '1' },
            note: { en: 'That is what break would give. continue skips one round and the loop goes on.', th: 'นั่นคือผลของ break แต่ continue ข้ามแค่รอบเดียวแล้วลูปทำต่อ' },
          },
          {
            id: 'e',
            text: { en: 'It never stops', th: 'ไม่มีวันหยุด' },
            note: { en: 'i grows before continue, so i still reaches 5 and the loop ends.', th: 'i เพิ่มก่อน continue i จึงยังไปถึง 5 และลูปจบ' },
          },
        ],
      },
    },
    {
      id: 'first-match',
      phase: 'practise',
      program: 'first-match',
      points: 2,
      prompt: {
        en: 'Work out what the code prints.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses break and continue.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้ break และ continue',
      },
      task: {
        chip: { en: 'Practise · the first match', th: 'ฝึก · ตัวแรกที่เจอ' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'Number the words from 0.', th: 'ใส่เลขตำแหน่งคำเริ่มจาก 0' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll see which i is left after a break.', th: 'จะได้เห็นว่า i เหลือค่าอะไรหลัง break' },
      },
      hint: { en: 'After a for loop, i keeps the value it had when the loop ended.', th: 'หลังลูป for ตัวแปร i ยังเก็บค่าตอนที่ลูปจบไว้' },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '1', th: '1' },
            note: { en: '\'oar\' is first at position 1, and break ends the loop there, so i stays 1.', th: '\'oar\' อยู่ครั้งแรกที่ตำแหน่ง 1 และ break จบลูปตรงนั้น i จึงค้างที่ 1' },
          },
          {
            id: 'b',
            text: { en: '3', th: '3' },
            note: { en: 'That is the loop without break: it runs to the end, and i is 3.', th: 'นั่นคือลูปที่ไม่มี break ลูปแบบนั้นทำงานจนจบ และ i เป็น 3' },
          },
          {
            id: 'c',
            text: { en: '2', th: '2' },
            note: { en: 'Positions start at 0. Count again up to the first \'oar\'.', th: 'ตำแหน่งเริ่มจาก 0 ลองนับใหม่จนถึง \'oar\' ตัวแรก' },
          },
          {
            id: 'd',
            text: { en: '4', th: '4' },
            note: { en: 'range(len(words)) is range(4), which stops at 3, so i is never 4.', th: 'range(len(words)) คือ range(4) และ range(4) หยุดที่ 3 i จึงไม่มีวันเป็น 4' },
          },
          {
            id: 'e',
            text: { en: 'Error', th: 'Error' },
            note: { en: 'After a for loop its variable keeps its last value, so print(i) works.', th: 'หลังลูป for ตัวแปรของลูปยังเก็บค่าสุดท้ายไว้ print(i) จึงทำงานได้' },
          },
        ],
      },
    },
    {
      id: 'fix',
      phase: 'fix',
      points: 5,
      prompt: {
        en: 'Fix the program. It should do this: Pong reads caravan names, one per line, until the word end. A line that starts with # is a note: skip it. Print a list of the caravan names.\nYou have: a program that tries to do this but has more than one bug.\nDone when: you enter Gull, #late, Tern and end, and the screen shows [\'Gull\', \'Tern\'].\nCheck: press \'Run\' first to see what goes wrong. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to find and fix bugs in code that uses break and continue.',
        th: '{learner} ช่วยแก้โปรแกรมให้ทำงานแบบนี้: ป๋องรับชื่อกองคาราวานทีละบรรทัดจนเจอคำว่า end บรรทัดที่ขึ้นต้นด้วย # เป็นบันทึก ให้ข้ามไป แล้วพิมพ์ลิสต์ชื่อกองคาราวาน\nสิ่งที่มีให้: โปรแกรมที่พยายามทำงานนี้ แต่มีบั๊ก (จุดที่เขียนผิด) มากกว่า 1 ที่\nเสร็จเมื่อ: ป้อน Gull, #late, Tern และ end แล้วจอขึ้น [\'Gull\', \'Tern\']\nตรวจ: กด \'รัน\' ดูก่อนว่าผิดตรงไหน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การหาและแก้บั๊กในโค้ดที่ใช้ break และ continue',
      },
      task: {
        chip: { en: 'Fix · skip the notes', th: 'แก้บั๊ก · ข้ามบันทึก' },
        look: 'blocks',
        goal: { en: 'Read to end; skip lines starting with #.', th: 'รับชื่อจนเจอ end ข้ามบรรทัดที่ขึ้นต้นด้วย #' },
        steps: [
          { en: 'Press [Run], enter Gull, #late, Tern, end.', th: 'กด [รัน] ป้อน Gull, #late, Tern, end' },
          { en: 'Find and fix every bug.', th: 'หาและแก้บั๊กให้ครบทุกจุด' },
          { en: 'Press [Run] again, then [Check].', th: 'กด [รัน] อีกครั้ง แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'It shows a list of Gull and Tern.', th: 'จอขึ้น ลิสต์ของ Gull กับ Tern' },
        why: { en: 'You\'ll use continue to skip and break to stop.', th: 'จะได้ใช้ continue เพื่อข้าม และ break เพื่อหยุด' },
      },
      hint: {
        en: 'Press \'Run\' with the example. break ends the whole loop; continue skips to the next round. Which one fits end, and which fits a note?',
        th: 'กด \'รัน\' ด้วยตัวอย่าง break จบทั้งลูป ส่วน continue ข้ามไปรอบถัดไป อันไหนเหมาะกับ end และอันไหนเหมาะกับบันทึก',
      },
      ask: {
        kind: 'code',
        mode: 'fix',
        showHow: 'partial',
        starter: 'kept = []\nwhile True:\n    w = input()\n    if w == \'end\':\n        continue\n    if w[0] == \'#\':\n        break\n    kept.append(w)\nprint(kept)\n',
        visibleCases: [{ id: 'case-1', input: ['Gull', '#late', 'Tern', 'end'], expected: ['[\'Gull\', \'Tern\']'] }],
        skeleton: 'kept = []\nwhile True:\n    w = input()\n    # end: stop reading for good\n    if w == \'end\':\n        ___\n    # a note: skip it, keep reading\n    if w[0] == \'#\':\n        ___\n    kept.append(w)\nprint(kept)\n',
        skeletonTh: 'kept = []\nwhile True:\n    w = input()\n    # end: เลิกอ่านไปเลย\n    if w == \'end\':\n        ___\n    # บันทึก: ข้ามไป แล้วอ่านต่อ\n    if w[0] == \'#\':\n        ___\n    kept.append(w)\nprint(kept)\n',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 5,
      prompt: {
        en: 'Write a program. Read a whole number n (2 or more). Try d = 2, 3, 4, ... and stop at the first d that divides n (n % d == 0); then print that d.\nYou have: an editor with lines that start with #. They list the steps (these are notes, not code that runs).\nDone when: you enter 15 and the screen shows 3.\nCheck: press \'Run\' to try the example. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to write a program that uses break and continue.',
        th: '{learner} ช่วยเขียนโปรแกรม รับจำนวนเต็ม n (2 ขึ้นไป) ลอง d = 2, 3, 4, ... แล้วหยุดที่ d ตัวแรกที่หาร n ลงตัว (n % d == 0) จากนั้นพิมพ์ d ตัวนั้น\nสิ่งที่มีให้: ช่องเขียนโค้ดที่มีบรรทัดขึ้นต้นด้วย # บอกขั้นตอนไว้ให้ (บรรทัดพวกนี้เป็นโน้ต ไม่ทำงาน)\nเสร็จเมื่อ: ป้อน 15 แล้วจอขึ้น 3\nตรวจ: กด \'รัน\' ลองกับตัวอย่างก่อน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การเขียนโปรแกรมที่ใช้ break และ continue',
      },
      task: {
        chip: { en: 'Write · the first divisor', th: 'เขียนเอง · ตัวหารตัวแรก' },
        look: 'blocks',
        goal: { en: 'Print the first d from 2 up that divides n.', th: 'พิมพ์ d ตัวแรกตั้งแต่ 2 ที่หาร n ลงตัว' },
        steps: [
          { en: 'Follow the # notes in the editor.', th: 'ทำตามโน้ต # ในช่องเขียนโค้ด' },
          { en: 'Press [Run] and enter 15.', th: 'กด [รัน] แล้วป้อน 15' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'It shows 3.', th: 'จอขึ้น 3' },
        why: { en: 'You\'ll use break to stop at the first divisor.', th: 'จะได้ใช้ break หยุดลูปที่ตัวหารตัวแรก' },
      },
      hint: {
        en: 'A for loop over range(2, n + 1) always meets a number that goes into n exactly (n itself at the latest). Use break at that point: after the loop, the loop variable still keeps that number.',
        th: 'ลูป for บน range(2, n + 1) เจอตัวเลขที่หาร n ลงตัวเสมอ (อย่างน้อยคือ n เอง) ให้ break ตรงนั้น และหลังลูป ตัวแปรของลูปยังเก็บตัวเลขนั้นไว้',
      },
      ask: {
        kind: 'code',
        mode: 'write',
        starter: '# 1. Read n\n\n# 2. Try d = 2, 3, ...; stop at the first d that divides n\n\n# 3. Print d\n',
        visibleCases: [{ id: 'case-1', input: ['15'], expected: ['3'] }],
        skeleton: 'n = int(input())\nfor d in range(2, n + 1):\n    if n % d == 0:\n        # the first one found: stop the loop\n        ___\nprint(d)\n',
        skeletonTh: 'n = int(input())\nfor d in range(2, n + 1):\n    if n % d == 0:\n        # เจอตัวแรกแล้ว: หยุดลูป\n        ___\nprint(d)\n',
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      program: 'challenge',
      points: 5,
      source: {
        en: 'HKICO Final Round 2024-2025 (Python), question 23: the code and the 5 choices as printed.',
        th: 'HKICO รอบชิงชนะเลิศ 2024-2025 (Python) ข้อ 23: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'Solve this challenge from a real HKICO paper. short() runs its loop over the letters of "talking" and gives back out.\nWhich of the following will be printed after the execution of the script?\nYou have: the code, 5 answers to pick from, and \'Hint 1\' below if you get stuck.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to solve a real exam question on break and continue.',
        th: 'ลองแก้โจทย์ท้าทายจากข้อสอบ HKICO จริงข้อนี้ short() วนลูปทีละตัวอักษรของ "talking" แล้วส่ง out กลับมา\nWhich of the following will be printed after the execution of the script?\nรันสคริปต์นี้แล้ว จอจะพิมพ์ข้อใดออกมา\nสิ่งที่มีให้: โค้ด คำตอบให้เลือก 5 ข้อ และ \'คำใบ้ 1\' ด้านล่างถ้าติด\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การแก้ข้อสอบจริงเรื่อง break และ continue',
      },
      task: {
        chip: { en: 'Challenge · a real HKICO question', th: 'ท้าทาย · ข้อสอบ HKICO จริง' },
        look: 'blocks',
        goal: { en: 'Real HKICO question: what does it print?', th: 'ข้อสอบ HKICO จริง: โค้ดพิมพ์อะไรออกมา' },
        steps: [
          { en: 'Go through \'talking\' one letter at a time.', th: 'ไล่ \'talking\' ทีละตัวอักษร' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? [Hint 1] is free.', th: 'ติดอยู่ใช่ไหม เปิด [คำใบ้ 1] ได้ฟรี' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll solve a real exam question on break and continue.', th: 'จะได้แก้ข้อสอบจริงเรื่อง break และ continue' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'tlk', th: 'tlk' },
            note: {
              en: 'The loop adds t, then continue skips a, then the loop adds l and k. At i, break ends the loop, so short gives back tlk.',
              th: 'ลูปเติม t ก่อน จากนั้น continue ข้าม a ไป แล้วลูปเติม l กับ k พอถึง i คำสั่ง break ก็จบลูป short จึงส่ง tlk กลับมา',
            },
          },
          {
            id: 'b',
            text: { en: 'talk', th: 'talk' },
            note: {
              en: 'That keeps the a. Check what continue does to the rest of that round.',
              th: 'นั่นคือเก็บ a ไว้ด้วย ลองเช็กว่า continue ทำอะไรกับส่วนที่เหลือของรอบนั้น',
            },
          },
          {
            id: 'c',
            text: { en: 'ting', th: 'ting' },
            note: {
              en: 'The loop starts at the first letter, t. Go letter by letter and check each if.',
              th: 'ลูปเริ่มที่ตัวอักษรแรก t ลองไล่ทีละตัวอักษรแล้วตรวจ if ทุกตัว',
            },
          },
          {
            id: 'd',
            text: { en: 'tlkng', th: 'tlkng' },
            note: { en: 'That keeps going after the i. Check what break does there.', th: 'นั่นคือทำต่อหลัง i ลองเช็กว่า break ทำอะไรตรงนั้น' },
          },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
        ],
      },
    },
  ],
  hints: [
    {
      en: 'Go letter by letter through talking. continue skips the rest of the round (the letter is not added); break ends the loop.',
      th: 'ไล่ทีละตัวอักษรของ talking: continue ข้ามส่วนที่เหลือของรอบ (ไม่ได้เติมตัวอักษรนั้นลงไป) ส่วน break จบลูป',
      math: [{ en: 'talking = t, a, l, k, i, n, g', th: 'talking = t, a, l, k, i, n, g' }],
    },
    {
      en: 'Letter by letter:',
      th: 'ทีละตัวอักษร:',
      math: [
        { en: 't → out = \'t\'', th: 't → out = \'t\'' },
        { en: 'a → continue: skipped', th: 'a → continue: ข้าม' },
        { en: 'l, k → out = \'tlk\'', th: 'l, k → out = \'tlk\'' },
        { en: 'i → break: the loop ends, short gives tlk. Answer: A', th: 'i → break: ลูปจบ short ให้ tlk ตอบข้อ A' },
      ],
    },
  ],
  recap: {
    en: 'break ends the whole loop at once; continue skips the rest of this round and goes on with the next. Both work in for and while loops. After a for loop, its variable keeps the last value it had. while True: runs until a break.',
    th: 'break จบทั้งลูปทันที ส่วน continue ข้ามส่วนที่เหลือของรอบนี้แล้วทำรอบถัดไป ใช้ได้ทั้งในลูป for และ while หลังลูป for ตัวแปรของลูปยังเก็บค่าสุดท้ายไว้ และ while True: ทำงานไปจนกว่าจะเจอ break',
  },
  notePrompt: { en: 'When do you use break, and when continue?', th: 'เมื่อไหร่ใช้ break และเมื่อไหร่ใช้ continue' },
  trap: {
    line: 5,
    code: 'break',
    habit: null,
    trap: { en: 'Thinking break only skips the letter i, like continue.', th: 'คิดว่า break แค่ข้ามตัว i เหมือน continue' },
    rule: { en: 'break ends the whole loop at once; continue only skips to the next round.', th: 'break จบทั้งลูปทันที ส่วน continue แค่ข้ามไปรอบถัดไป' },
  },
};
