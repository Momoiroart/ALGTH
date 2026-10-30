// HKICO PY1 L3: Binary, hex and bit operators (HKICO Python module 1, operators and strings; the Owner-approved plan of
// 19 Oct). Our own HKICO-style steps with 5 cards (A-E), fix and write code steps, and the challenge on
// HKICO Final Round 2024-2025 (Python), question 4 with its code and 5 choices as printed.
// Recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/hkico-py1-l3.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoPy1L3: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-py1-l3',
  module: 'hkico-py-operators',
  order: 3,
  time: 20,
  language: 'python',
  title: { en: 'Binary, hex and bit operators', th: 'เลขฐานสอง ฐานสิบหก และตัวดำเนินการบิต' },
  story: {
    en: 'The Beacon sends its signal as a row of lamps, on or off: a number in base 2. Wun learns to read the lamps, flip them with ^, and why ~ makes a number negative.',
    th: 'ประภาคารส่งสัญญาณเป็นแถวตะเกียงที่เปิดหรือปิด แถวตะเกียงนี้ก็คือจำนวนในฐานสอง วุ้นฝึกอ่านแถวตะเกียง สลับด้วย ^ และดูว่าทำไม ~ ทำให้จำนวนติดลบ',
  },
  steps: [
    {
      id: 'predict',
      phase: 'predict',
      program: 'predict',
      points: 0,
      prompt: {
        en: 'Read the code and guess what it prints. This one has no points.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if your guess was right.\nYou\'ll learn: how much you already know about binary, hex and bit operators.',
        th: 'อ่านโค้ด แล้วลองทายว่าจอจะพิมพ์อะไร ข้อนี้ไม่คิดคะแนน\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: {learner} เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าทายถูกไหม\nสิ่งที่จะได้เรียนรู้: {learner} รู้เรื่องเลขฐานสอง ฐานสิบหก และตัวดำเนินการบิตมากแค่ไหนแล้ว',
      },
      task: {
        chip: { en: 'Guess · binary and hex', th: 'ลองทาย · เลขฐาน 2 และฐาน 16' },
        look: 'blocks',
        goal: { en: 'What does this code print? Have a guess.', th: 'โค้ดนี้พิมพ์อะไร ลองทายดู' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'You picked 1 card and pressed [Check].', th: 'เลือก 1 ข้อและกด [ตรวจคำตอบ] แล้ว' },
        why: { en: 'You\'ll find out what you already know about binary and hex.', th: 'จะได้รู้ว่าตอนนี้รู้เรื่องเลขฐาน 2 และฐาน 16 แค่ไหนแล้ว' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '101 1F', th: '101 1F' },
            note: { en: 'The digits are how the number is written in the code. print shows the value in base 10.', th: 'เลขโดดเหล่านี้คือวิธีเขียนจำนวนในโค้ด แต่ print แสดงค่าในฐานสิบ' },
          },
          {
            id: 'b',
            text: { en: '0b101 0x1F', th: '0b101 0x1F' },
            note: { en: 'Only bin() and hex() give text with 0b / 0x. A plain number prints in base 10.', th: 'มีแค่ bin() กับ hex() ที่ให้ข้อความที่มี 0b / 0x จำนวนธรรมดาพิมพ์ในฐานสิบ' },
          },
          { id: 'c', text: { en: '5 16', th: '5 16' }, note: { en: 'That reads only the 1 of 0x1F. F is a base-16 digit too: re-check what it is worth.', th: 'แบบนั้นอ่านแค่เลข 1 ของ 0x1F แต่ F ก็เป็นเลขโดดฐานสิบหกด้วย ลองตรวจว่ามีค่าเท่าไร' } },
          { id: 'd', text: { en: '3 31', th: '3 31' }, note: { en: 'That counts the digits of 0b101. In base 2 each place has its own worth: re-check them.', th: 'แบบนั้นนับจำนวนหลักของ 0b101 แต่ในฐานสองแต่ละหลักมีค่าของตัวเอง ลองตรวจอีกที' } },
          {
            id: 'e',
            text: { en: '5 31', th: '5 31' },
            note: { en: '0b101 = 4 + 0 + 1 = 5 and 0x1F = 16 + 15 = 31. print shows numbers in base 10.', th: '0b101 = 4 + 0 + 1 = 5 และ 0x1F = 16 + 15 = 31 print แสดงจำนวนในฐานสิบ' },
          },
        ],
      },
    },
    {
      id: 'bits',
      phase: 'learn',
      program: 'bits',
      runner: 'bits',
      points: 2,
      prompt: {
        en: 'Press \'Next line\' until the program finishes. Then tick the 2 true sentences.\nYou have: the program, its boxes, and 4 sentences.\nDone when: 2 sentences are ticked.\nCheck: press \'Check\' to see if both are right.\nYou\'ll learn: to follow code with binary, hex and bit operators one line at a time.',
        th: 'กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ แล้วติ๊ก 2 ข้อที่ถูก\nสิ่งที่มีให้: โปรแกรม กล่องเก็บค่า และประโยค 4 ข้อ\nเสร็จเมื่อ: ติ๊กครบ 2 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกทั้ง 2 ข้อไหม\nสิ่งที่จะได้เรียนรู้: การไล่ดูโค้ดเรื่องเลขฐานสอง ฐานสิบหก และตัวดำเนินการบิตทีละบรรทัด',
      },
      task: {
        chip: { en: 'Learn · &, | and ^', th: 'เรียนรู้ · &, | และ ^' },
        look: 'next',
        goal: { en: 'Which 2 sentences about this program are true?', th: 'ประโยค 2 ข้อไหนที่ถูกกับโปรแกรมนี้' },
        steps: [
          { en: 'Press [Next line] until the end.', th: 'กด [บรรทัดถัดไป] จนจบ' },
          { en: 'Compare a and b bit by bit.', th: 'เทียบ a กับ b ทีละบิต' },
          { en: 'Tick 2, then press [Check].', th: 'ติ๊ก 2 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your 2 ticks match what the program did.', th: '2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำ' },
        why: { en: 'You\'ll follow bit operators one line at a time.', th: 'จะได้ไล่ดูตัวดำเนินการระดับบิตทีละบรรทัด' },
      },
      hint: {
        en: 'Write 12 and 10 in base 2 one above the other and compare the columns.',
        th: 'เขียน 12 กับ 10 ในฐานสองซ้อนกัน แล้วเทียบทีละหลัก',
        math: [{ en: '1100 / 1010: & both 1, | at least one 1, ^ different', th: '1100 / 1010: & เป็น 1 ทั้งคู่, | มี 1 อย่างน้อยหนึ่งตัว, ^ ต่างกัน' }],
      },
      ask: {
        kind: 'choice',
        mode: 'true',
        many: true,
        count: 2,
        options: [
          {
            id: 'a',
            text: { en: '^ keeps the bits where a and b differ.', th: '^ เก็บบิต (bit: หลักหนึ่งหลักของฐานสอง เป็น 0 หรือ 1) ที่ a กับ b ต่างกัน' },
            note: { en: '1100 ^ 1010 = 0110, which is 6.', th: '1100 ^ 1010 = 0110 หรือก็คือ 6' },
          },
          {
            id: 'b',
            text: { en: 'a ^ b means a to the power b.', th: 'a ^ b แปลว่า a ยกกำลัง b' },
            note: { en: 'Power is **. ^ is XOR, bit by bit.', th: 'การยกกำลังคือ ** ส่วน ^ คือ XOR ทีละบิต' },
          },
          {
            id: 'c',
            text: { en: 'a | b adds them: 12 + 10 = 22.', th: 'a | b คือการบวก: 12 + 10 = 22' },
            note: { en: '| sets a bit when either number has it: 1100 | 1010 = 1110, which is 14.', th: '| ให้บิตเป็น 1 เมื่อจำนวนใดจำนวนหนึ่งมีบิตนั้น: 1100 | 1010 = 1110 หรือก็คือ 14' },
          },
          {
            id: 'd',
            text: { en: 'bin() gives text that starts with 0b.', th: 'bin() ให้ข้อความที่ขึ้นต้นด้วย 0b' },
            note: { en: 'bin(12) is the text 0b1100.', th: 'bin(12) คือข้อความ 0b1100' },
          },
        ],
      },
    },
    {
      id: 'tilde',
      phase: 'practise',
      program: 'tilde',
      points: 2,
      prompt: {
        en: 'Work out what the code prints.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses binary, hex and bit operators.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: {learner} เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้เลขฐานสอง ฐานสิบหก และตัวดำเนินการบิต',
      },
      task: {
        chip: { en: 'Practise · ~', th: 'ฝึก · ~' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll see what ~ does to a whole number.', th: 'จะได้รู้ว่า ~ ทำอะไรกับจำนวนเต็ม' },
      },
      hint: {
        en: '~ flips every bit. For whole numbers in Python that always gives -x - 1.',
        th: '~ สลับทุกบิต สำหรับจำนวนเต็มใน Python จะได้ -x - 1 เสมอ',
        math: [{ en: '~x = -x - 1', th: '~x = -x - 1' }],
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '-5 3', th: '-5 3' },
            note: { en: '~ is not just a minus sign: it also takes 1 away. ~x = -x - 1.', th: '~ ไม่ใช่แค่เครื่องหมายลบ แต่ยังลบออกอีก 1 ด้วย ~x = -x - 1' },
          },
          { id: 'b', text: { en: '-6 2', th: '-6 2' }, note: { en: '~5 = -5 - 1 = -6 and ~-3 = 3 - 1 = 2.', th: '~5 = -5 - 1 = -6 และ ~-3 = 3 - 1 = 2' } },
          { id: 'c', text: { en: '-4 2', th: '-4 2' }, note: { en: 'That adds 1 after the minus. ~ takes 1 away: ~x = -x - 1.', th: 'แบบนั้นบวก 1 หลังเครื่องหมายลบ แต่ ~ ลบออก 1: ~x = -x - 1' } },
          {
            id: 'd',
            text: { en: '6 -2', th: '6 -2' },
            note: { en: 'The signs are swapped: ~ of a positive number is negative.', th: 'เครื่องหมายสลับกัน ~ ของจำนวนบวกได้จำนวนลบ' },
          },
          { id: 'e', text: { en: '-6 -4', th: '-6 -4' }, note: { en: 'Careful with ~-3: minus a negative number is positive. Use ~x = -x - 1 again.', th: 'ระวัง ~-3 นะ ลบของจำนวนลบได้จำนวนบวก ลองใช้ ~x = -x - 1 อีกครั้ง' } },
        ],
      },
    },
    {
      id: 'xor',
      phase: 'practise',
      program: 'xor',
      points: 2,
      prompt: {
        en: 'Work out what the code prints.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses binary, hex and bit operators.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: {learner} เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้เลขฐานสอง ฐานสิบหก และตัวดำเนินการบิต',
      },
      task: {
        chip: { en: 'Practise · ^ (XOR)', th: 'ฝึก · ^ (XOR)' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll see what ^ does, bit by bit.', th: 'จะได้รู้ว่า ^ ทำอะไรทีละบิต' },
      },
      hint: { en: '5 is 101 and 3 is 011 in base 2. Keep the places that differ.', th: '5 คือ 101 และ 3 คือ 011 ในฐานสอง เก็บหลักที่ต่างกันไว้' },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '0b111 False', th: '0b111 False' },
            note: { en: 'That is 5 | 3, which is 7. ^ drops the place where both have a 1.', th: 'นั่นคือผลของ 5 | 3 ที่ได้ 7 แต่ ^ ตัดหลักที่มี 1 ทั้งคู่ออก' },
          },
          {
            id: 'b',
            text: { en: '0b1 False', th: '0b1 False' },
            note: { en: 'That is 5 & 3: only the last place has a 1 in both.', th: 'นั่นคือผลของ 5 & 3 ที่มีแค่หลักสุดท้ายเป็น 1 ทั้งคู่' },
          },
          {
            id: 'c',
            text: { en: '0b1111101 False', th: '0b1111101 False' },
            note: { en: 'That is 5 ** 3 = 125. ^ is not a power in Python.', th: 'นั่นคือผลของ 5 ** 3 = 125 แต่ใน Python ^ ไม่ใช่การยกกำลัง' },
          },
          {
            id: 'd',
            text: { en: '0b110 True', th: '0b110 True' },
            note: { en: '101 ^ 011 = 110, which is 6. bin(6) is 0b110, and 6 == 6 is True.', th: '101 ^ 011 = 110 หรือก็คือ 6 bin(6) คือ 0b110 และ 6 == 6 เป็น True' },
          },
          {
            id: 'e',
            text: { en: '6 True', th: '6 True' },
            note: { en: 'bin() does not give a plain number. Check what kind of text it gives.', th: 'bin() ไม่ได้ให้ตัวเลขธรรมดา ลองดูว่า bin() ให้ข้อความแบบไหน' },
          },
        ],
      },
    },
    {
      id: 'fix',
      phase: 'fix',
      points: 5,
      prompt: {
        en: 'Fix the program. It should do this: Read a, then b (whole numbers, 0 or more). Print a XOR b, then a AND b, bit by bit.\nYou have: a program that tries to do this but has more than one bug.\nDone when: you enter 12 and 10, and the screen shows 6 8.\nCheck: press \'Run\' first to see what goes wrong. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to find and fix bugs in code that uses binary, hex and bit operators.',
        th: '{learner} ช่วยแก้โปรแกรมให้ทำงานแบบนี้: รับค่า a แล้วตามด้วย b (จำนวนเต็ม ตั้งแต่ 0 ขึ้นไป) พิมพ์ a XOR b แล้วตามด้วย a AND b แบบทีละบิต\nสิ่งที่มีให้: โปรแกรมที่พยายามทำงานนี้ แต่มีบั๊ก (จุดที่เขียนผิด) มากกว่า 1 ที่\nเสร็จเมื่อ: ป้อน 12 และ 10 แล้วจอขึ้น 6 8\nตรวจ: กด \'รัน\' ดูก่อนว่าผิดตรงไหน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การหาและแก้บั๊กในโค้ดที่ใช้เลขฐานสอง ฐานสิบหก และตัวดำเนินการบิต',
      },
      task: {
        chip: { en: 'Fix · bit signs', th: 'แก้บั๊ก · เครื่องหมายระดับบิต' },
        look: 'blocks',
        goal: { en: 'Print a XOR b, then a AND b.', th: 'พิมพ์ a XOR b แล้วตามด้วย a AND b' },
        steps: [
          { en: 'Press [Run] and enter 12 and 10.', th: 'กด [รัน] แล้วป้อน 12 และ 10' },
          { en: 'Find and fix every bug.', th: 'หาและแก้บั๊กให้ครบทุกจุด' },
          { en: 'Press [Run] again, then [Check].', th: 'กด [รัน] อีกครั้ง แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Enter 12 and 10: it shows 6 8.', th: 'ป้อน 12 และ 10 จอขึ้น 6 8' },
        why: { en: 'You\'ll use the right signs for XOR and AND.', th: 'จะได้ใช้เครื่องหมาย XOR และ AND ให้ถูก' },
      },
      hint: {
        en: 'Press \'Run\' with 12 and 10: the first number is huge. Which sign is XOR, and is the word and the same as the sign &?',
        th: 'กด \'รัน\' ด้วย 12 และ 10 ค่าแรกใหญ่มาก เครื่องหมายไหนคือ XOR และคำว่า and เหมือนกับเครื่องหมาย & ไหม',
        math: [{ en: 'XOR → ^, AND bit by bit → &', th: 'XOR → ^, AND ทีละบิต → &' }],
      },
      ask: {
        kind: 'code',
        mode: 'fix',
        showHow: 'partial',
        starter: 'a = int(input())\nb = int(input())\nprint(a ** b, a and b)\n',
        visibleCases: [{ id: 'case-1', input: ['12', '10'], expected: ['6 8'] }],
        skeleton: 'a = int(input())\nb = int(input())\n# check: which sign is XOR, and which is AND bit by bit?\nprint(a ___ b, a ___ b)\n',
        skeletonTh: 'a = int(input())\nb = int(input())\n# ตรวจดู: เครื่องหมายไหนคือ XOR และเครื่องหมายไหนคือ AND ทีละบิต\nprint(a ___ b, a ___ b)\n',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 5,
      prompt: {
        en: 'Write a program. The Beacon\'s lamps are the bits of a. Read a, then b (whole numbers, 0 or more): b says which lamps to flip. Print the new lamps with bin().\nYou have: an editor with lines that start with #. They list the steps (these are notes, not code that runs).\nDone when: you enter 10 and 6, and the screen shows 0b1100.\nCheck: press \'Run\' to try the example. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to write a program that uses binary, hex and bit operators.',
        th: '{learner} ช่วยเขียนโปรแกรม ตะเกียงของประภาคารคือบิตของ a รับค่า a แล้วตามด้วย b (จำนวนเต็ม ตั้งแต่ 0 ขึ้นไป) b บอกว่าต้องสลับตะเกียงดวงไหน พิมพ์แถวตะเกียงใหม่ด้วย bin()\nสิ่งที่มีให้: ช่องเขียนโค้ดที่มีบรรทัดขึ้นต้นด้วย # บอกขั้นตอนไว้ให้ (บรรทัดพวกนี้เป็นโน้ต ไม่ทำงาน)\nเสร็จเมื่อ: ป้อน 10 และ 6 แล้วจอขึ้น 0b1100\nตรวจ: กด \'รัน\' ลองกับตัวอย่างก่อน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การเขียนโปรแกรมที่ใช้เลขฐานสอง ฐานสิบหก และตัวดำเนินการบิต',
      },
      task: {
        chip: { en: 'Write · flip the lamps', th: 'เขียนเอง · สลับหลอดไฟ' },
        look: 'blocks',
        goal: { en: 'Flip a\'s lamps where b has a 1. Print with bin().', th: 'สลับหลอดไฟของ a ตรงที่ b เป็น 1 แล้วพิมพ์ด้วย bin()' },
        steps: [
          { en: 'Follow the # notes in the editor.', th: 'ทำตามโน้ต # ในช่องเขียนโค้ด' },
          { en: 'Press [Run] and enter 10 and 6.', th: 'กด [รัน] แล้วป้อน 10 และ 6' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Enter 10 and 6: it shows 0b1100.', th: 'ป้อน 10 และ 6 จอขึ้น 0b1100' },
        why: { en: 'You\'ll flip chosen bits and print them in base 2.', th: 'จะได้สลับบิตที่เลือก แล้วพิมพ์เป็นเลขฐาน 2' },
      },
      hint: {
        en: 'Flipping a lamp where b has a 1 is XOR. bin() writes the answer in base 2.',
        th: 'การสลับตะเกียงตรงที่ b เป็น 1 คือ XOR และ bin() เขียนคำตอบเป็นฐานสอง',
        math: [{ en: '1010 ^ 0110 = ?', th: '1010 ^ 0110 = ?' }],
      },
      ask: {
        kind: 'code',
        mode: 'write',
        showHow: 'partial',
        starter: '# 1. Read a, then b\n\n# 2. Flip the lamps of a where b has a 1\n\n# 3. Print the new lamps with bin()\n',
        visibleCases: [{ id: 'case-1', input: ['10', '6'], expected: ['0b1100'] }],
        skeleton: '# 1. Read a, then b\na = int(input())\nb = int(input())\n# 2-3. Flip, then print in base 2\nprint(___(a ___ b))\n',
        skeletonTh: '# 1. รับค่า a แล้วตามด้วย b\na = int(input())\nb = int(input())\n# 2-3. สลับ แล้วพิมพ์เป็นฐานสอง\nprint(___(a ___ b))\n',
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      program: 'challenge',
      points: 5,
      source: {
        en: 'HKICO Final Round 2024-2025 (Python), question 4: the code and the 5 choices as printed.',
        th: 'HKICO รอบชิงชนะเลิศ 2024-2025 (Python) ข้อ 4: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'Solve this challenge from a real HKICO paper. Count the ~ signs.\nWhat does expression ~~~~~~~6 evaluate to?\nYou have: the code, 5 answers to pick from, and \'Hint 1\' below if you get stuck.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to solve a real exam question on binary, hex and bit operators.',
        th: 'ลองแก้โจทย์ท้าทายจากข้อสอบ HKICO จริงข้อนี้ นับเครื่องหมาย ~ ให้ดี\nWhat does expression ~~~~~~~6 evaluate to?\n~~~~~~~6 มีค่าเท่าไร\nสิ่งที่มีให้: โค้ด คำตอบให้เลือก 5 ข้อ และ \'คำใบ้ 1\' ด้านล่างถ้าติด\nเสร็จเมื่อ: {learner} เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การแก้ข้อสอบจริงเรื่องเลขฐานสอง ฐานสิบหก และตัวดำเนินการบิต',
      },
      task: {
        chip: { en: 'Challenge · a real HKICO question', th: 'ท้าทาย · ข้อสอบ HKICO จริง' },
        look: 'blocks',
        goal: { en: 'A real HKICO question: what does ~~~~~~~6 give?', th: 'ข้อสอบ HKICO จริง: ~~~~~~~6 ได้ค่าเท่าไร' },
        steps: [
          { en: 'Count the ~ signs first.', th: 'นับจำนวน ~ ก่อน' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? [Hint 1] is free.', th: 'ติดอยู่ใช่ไหม เปิด [คำใบ้ 1] ได้ฟรี' },
        ],
        done: { en: 'Your card matches the value it gives.', th: 'ข้อที่เลือกตรงกับค่าที่ได้' },
        why: { en: 'You\'ll solve a real exam question on the ~ sign.', th: 'จะได้แก้ข้อสอบจริงเรื่องเครื่องหมาย ~' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '6', th: '6' },
            note: { en: 'Two ~ cancel out. Count the ~ signs again: is the count even or odd?', th: '~ สองตัวหักล้างกัน ลองนับเครื่องหมาย ~ อีกครั้ง ได้จำนวนคู่หรือจำนวนคี่' },
          },
          { id: 'b', text: { en: '-6', th: '-6' }, note: { en: '~ is not a plain minus: it also takes 1 away.', th: '~ ไม่ใช่เครื่องหมายลบธรรมดา แต่ยังลบออกอีก 1 ด้วย' } },
          { id: 'c', text: { en: '7', th: '7' }, note: { en: '7 is the number of ~ signs, not the value.', th: '7 คือจำนวนเครื่องหมาย ~ ไม่ใช่ค่าของนิพจน์' } },
          {
            id: 'd',
            text: { en: '-7', th: '-7' },
            note: {
              en: 'Each pair ~~ gives back the same number. 7 signs = 3 pairs + 1, so the value is ~6 = -7.',
              th: '~~ แต่ละคู่ให้จำนวนเดิมกลับมา 7 ตัว = 3 คู่ + 1 ค่าจึงเป็น ~6 = -7',
            },
          },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
        ],
      },
    },
  ],
  hints: [
    {
      en: '~ twice gives the number back. How many ~ are left after the pairs cancel?',
      th: '~ สองครั้งได้จำนวนเดิมกลับมา หลังจากจับคู่หักล้างกันแล้ว เหลือ ~ กี่ตัว',
      math: [{ en: '~~x = x; ~x = -x - 1', th: '~~x = x; ~x = -x - 1' }],
    },
    {
      en: 'Count and cancel:',
      th: 'นับแล้วหักล้าง:',
      math: [
        { en: '7 signs = 3 pairs + 1', th: '7 ตัว = 3 คู่ + 1' },
        { en: '~~~~~~~6 = ~6', th: '~~~~~~~6 = ~6' },
        { en: '~6 = -6 - 1 = -7. Answer: D', th: '~6 = -6 - 1 = -7 ตอบข้อ D' },
      ],
    },
  ],
  recap: {
    en: 'In base 2, each place is worth twice the place on its right. Numbers written with 0b or 0x still print in base 10. bin() and hex() give text that starts with 0b or 0x. & keeps a bit as 1 when both numbers have 1 there. | keeps it when either one has 1. ^ keeps it when exactly one has 1 (^ is not power). ~x = -x - 1, and two ~ cancel out.',
    th: 'ในฐานสอง แต่ละหลักมีค่าเป็น 2 เท่าของหลักทางขวา เลขที่เขียนแบบ 0b หรือ 0x พอพิมพ์ออกมาจะเป็นฐานสิบ ส่วน bin() และ hex() ให้ข้อความที่ขึ้นต้นด้วย 0b หรือ 0x เครื่องหมาย & ให้บิตเป็น 1 เมื่อทั้งสองจำนวนมี 1 ที่หลักนั้น ส่วน | ให้เป็น 1 เมื่อตัวใดตัวหนึ่งมี 1 และ ^ ให้เป็น 1 เมื่อมี 1 แค่ตัวเดียว (^ ไม่ใช่การยกกำลัง) ~x = -x - 1 และ ~ สองตัวหักล้างกันพอดี',
  },
  notePrompt: { en: 'How do you tell ^ and ** apart in a question?', th: 'แยก ^ กับ ** ในโจทย์อย่างไร' },
  trap: {
    line: 1,
    code: '~~~~~~~6',
    habit: null,
    trap: { en: 'Reading ~ as a plain minus (-6 or 6), or giving the count of signs (7).', th: 'อ่าน ~ เป็นเครื่องหมายลบธรรมดา (-6 หรือ 6) หรือตอบเป็นจำนวนเครื่องหมาย (7)' },
    rule: { en: '~x = -x - 1, and ~~x = x: an odd number of ~ leaves one ~.', th: '~x = -x - 1 และ ~~x = x: ถ้ามี ~ เป็นจำนวนคี่ จะเหลือ ~ 1 ตัว' },
  },
};
