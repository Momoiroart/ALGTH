// HKICO PY3 final: module 3's closing lesson is five real HKICO questions on loops, each with its code and its 5
// choices (A-E) as printed: four practise steps with one hint each, then the challenge with the lesson's hint pair
// (the Owner-approved module 3 plan).
// Recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/hkico-py3-final.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoPy3Final: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-py3-final',
  module: 'hkico-py-loops',
  order: 6,
  time: 10,
  language: 'python',
  title: { en: 'Module 3 challenge: real HKICO questions', th: 'โจทย์ท้าทายท้ายบทที่ 3: ข้อสอบ HKICO จริง' },
  story: {
    en: 'Exam day for Pong at the oasis. Five real HKICO questions on loops, each with five cards A to E.',
    th: 'วันสอบของป๋องที่โอเอซิส ข้อสอบ HKICO จริง 5 ข้อ เรื่องลูป (loop: ส่วนที่ทำซ้ำเป็นรอบ ๆ) แต่ละข้อมีตัวเลือก A ถึง E',
  },
  steps: [
    {
      id: 'q1',
      phase: 'practise',
      program: 'q1',
      points: 2,
      source: {
        en: 'HKICO Final Round 2023-2024 (Python), question 13: the code and the 5 choices as printed.',
        th: 'HKICO รอบชิงชนะเลิศ 2023-2024 (Python) ข้อ 13: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'Solve this question from a real HKICO paper.\nWhich of the following is the output of the program below?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to answer real HKICO questions from Module 3.',
        th: 'ลองทำข้อสอบ HKICO จริงข้อนี้\nWhich of the following is the output of the program below?\nข้อใดคือผลลัพธ์ของโปรแกรมนี้\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การตอบข้อสอบ HKICO จริงของบทที่ 3',
      },
      task: {
        chip: { en: 'Exam · question 1 of 5', th: 'ข้อสอบ · ข้อ 1 จาก 5' },
        look: 'blocks',
        goal: { en: 'Real HKICO question: what does it print?', th: 'ข้อสอบ HKICO จริง: โค้ดพิมพ์อะไรออกมา' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? A hint is free.', th: 'ติดอยู่ใช่ไหม ใช้คำใบ้ได้ฟรี' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll answer a real HKICO question from Module 3.', th: 'จะได้ตอบข้อสอบ HKICO จริงของบทที่ 3' },
      },
      hint: { en: 'range(len(x)) gives the positions of x. Does print(i) show a position or a letter?', th: 'range(len(x)) ให้ตำแหน่งของ x แล้ว print(i) แสดงตำแหน่งหรือตัวอักษร' },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '0\n1\n2\n3', th: '0\n1\n2\n3' },
            note: {
              en: 'len(x) is 4, so range(4) gives 0, 1, 2, 3, and print(i) prints those positions, not the letters.',
              th: 'len(x) คือ 4 ดังนั้น range(4) ให้ 0, 1, 2, 3 และ print(i) พิมพ์ตำแหน่งเหล่านั้น ไม่ใช่ตัวอักษร',
            },
          },
          { id: 'b', text: { en: '1\n2\n3\n4', th: '1\n2\n3\n4' }, note: { en: 'Check where range(len(x)) starts and where it stops.', th: 'ลองเช็กว่า range(len(x)) เริ่มที่ไหนและหยุดที่ไหน' } },
          {
            id: 'c',
            text: { en: 'a\nb\nc\nd', th: 'a\nb\nc\nd' },
            note: { en: 'That is print(x[i]). Here print(i) prints the position.', th: 'นั่นคือ print(x[i]) แต่ข้อนี้ print(i) พิมพ์ตำแหน่ง' },
          },
          {
            id: 'd',
            text: { en: 'd\nc\nb\na', th: 'd\nc\nb\na' },
            note: { en: 'Nothing here goes backwards, and print(i) prints numbers, not letters.', th: 'ไม่มีอะไรในข้อนี้ที่ย้อนกลับ และ print(i) พิมพ์ตัวเลข ไม่ใช่ตัวอักษร' },
          },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
        ],
      },
    },
    {
      id: 'q2',
      phase: 'practise',
      program: 'q2',
      points: 2,
      source: {
        en: 'HKICO Final Round 2019-2020 mock paper (Python), question 8: the code and the 5 choices as printed.',
        th: 'ข้อสอบจำลอง HKICO รอบชิงชนะเลิศ 2019-2020 (Python) ข้อ 8: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'Solve this question from a real HKICO paper.\nThe value of sum([a * 2 for a in range(10) if a % 2 == 0]) is?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to answer real HKICO questions from Module 3.',
        th: 'ลองทำข้อสอบ HKICO จริงข้อนี้\nThe value of sum([a * 2 for a in range(10) if a % 2 == 0]) is?\nsum([a * 2 for a in range(10) if a % 2 == 0]) มีค่าเท่าไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การตอบข้อสอบ HKICO จริงของบทที่ 3',
      },
      task: {
        chip: { en: 'Exam · question 2 of 5', th: 'ข้อสอบ · ข้อ 2 จาก 5' },
        look: 'blocks',
        goal: { en: 'Real HKICO question: what is its value?', th: 'ข้อสอบ HKICO จริง: โค้ดนี้มีค่าเท่าไร' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? A hint is free.', th: 'ติดอยู่ใช่ไหม ใช้คำใบ้ได้ฟรี' },
        ],
        done: { en: 'Your card matches the value it gives.', th: 'ข้อที่เลือกตรงกับค่าที่ได้' },
        why: { en: 'You\'ll answer a real HKICO question from Module 3.', th: 'จะได้ตอบข้อสอบ HKICO จริงของบทที่ 3' },
      },
      hint: { en: 'Which a from range(10) pass a % 2 == 0? Double each one, then add.', th: 'a ตัวไหนจาก range(10) ที่ผ่าน a % 2 == 0 คูณแต่ละตัวด้วย 2 แล้วนำมาบวกกัน' },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '30', th: '30' },
            note: {
              en: 'Too small. List every a that passes a % 2 == 0, double each one, then add them again.',
              th: 'น้อยเกินไป ลองเขียน a ทุกตัวที่ผ่าน a % 2 == 0 คูณแต่ละตัวด้วย 2 แล้วบวกกันใหม่',
            },
          },
          {
            id: 'b',
            text: { en: '40', th: '40' },
            note: { en: 'a takes 0, 2, 4, 6, 8; doubled they are 0, 4, 8, 12, 16, and the sum is 40.', th: 'a เป็น 0, 2, 4, 6, 8 คูณ 2 ได้ 0, 4, 8, 12, 16 และผลรวมคือ 40' },
          },
          {
            id: 'c',
            text: { en: '50', th: '50' },
            note: { en: 'That doubles the odd numbers. a % 2 == 0 keeps the even ones.', th: 'นั่นคือคูณ 2 กับเลขคี่ แต่ a % 2 == 0 เก็บเลขคู่' },
          },
          {
            id: 'd',
            text: { en: '60', th: '60' },
            note: { en: 'That is range(11), which includes 10. range(10) stops at 9.', th: 'นั่นคือ range(11) ที่มี 10 ด้วย แต่ range(10) หยุดที่ 9' },
          },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
        ],
      },
    },
    {
      id: 'q3',
      phase: 'practise',
      program: 'q3',
      points: 2,
      source: {
        en: 'HKICO Heat Round 2021-2022 (Python), question 9: the code and the 5 choices as printed. The paper\'s line numbers are left out; the question asks for the 5th line printed.',
        th: 'HKICO รอบแรก 2021-2022 (Python) ข้อ 9: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ ไม่ได้ใส่เลขบรรทัดตามข้อสอบ และโจทย์ถามบรรทัดที่ 5 ที่พิมพ์ออกมา',
      },
      prompt: {
        en: 'Solve this question from a real HKICO paper.\nWhat is the 5th expected output?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to answer real HKICO questions from Module 3.',
        th: 'ลองทำข้อสอบ HKICO จริงข้อนี้\nWhat is the 5th expected output?\nค่าที่พิมพ์ออกมาเป็นตัวที่ 5 คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การตอบข้อสอบ HKICO จริงของบทที่ 3',
      },
      task: {
        chip: { en: 'Exam · question 3 of 5', th: 'ข้อสอบ · ข้อ 3 จาก 5' },
        look: 'blocks',
        goal: { en: 'Real HKICO question: what is the 5th output?', th: 'ข้อสอบ HKICO จริง: ค่าที่พิมพ์ตัวที่ 5 คืออะไร' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? A hint is free.', th: 'ติดอยู่ใช่ไหม ใช้คำใบ้ได้ฟรี' },
        ],
        done: { en: 'Your card matches the 5th line printed.', th: 'ข้อที่เลือกตรงกับบรรทัดที่ 5 ที่พิมพ์ออกมา' },
        why: { en: 'You\'ll answer a real HKICO question from Module 3.', th: 'จะได้ตอบข้อสอบ HKICO จริงของบทที่ 3' },
      },
      hint: { en: 'The inner loop prints 3 lines for each x. Which x and which y make line 5?', th: 'ลูปในพิมพ์ 3 บรรทัดต่อ x แต่ละค่า x กับ y ค่าไหนที่ทำให้เกิดบรรทัดที่ 5' },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '[A , F]', th: '[A , F]' },
            note: {
              en: 'Count the lines round by round: which round is line 5 in? Python also prints strings in a list with quotes.',
              th: 'ลองนับบรรทัดทีละรอบ บรรทัดที่ 5 อยู่ในรอบไหน และ Python พิมพ์ข้อความในลิสต์พร้อมเครื่องหมายคำพูดด้วย',
            },
          },
          {
            id: 'b',
            text: { en: '[‘A’ , ‘F’]', th: '[‘A’ , ‘F’]' },
            note: {
              en: '[\'A\', \'F\'] is line 3, the end of the first round. Keep counting the lines up to line 5.',
              th: '[\'A\', \'F\'] คือบรรทัดที่ 3 เป็นบรรทัดท้ายของรอบแรก ลองนับบรรทัดต่อไปจนถึงบรรทัดที่ 5',
            },
          },
          {
            id: 'c',
            text: { en: '[B , E]', th: '[B , E]' },
            note: {
              en: 'Look at how print shows strings inside a list: does it leave out the quotes?',
              th: 'ลองดูว่า print แสดงข้อความในลิสต์อย่างไร ไม่มีเครื่องหมายคำพูดจริงหรือ',
            },
          },
          {
            id: 'd',
            text: { en: '[‘B’ , ‘E’]', th: '[‘B’ , ‘E’]' },
            note: {
              en: 'Lines 1-3 are the A round (D, E, F); line 4 is [\'B\', \'D\'], so line 5 is [\'B\', \'E\']. (The paper prints curly quotes; Python prints [\'B\', \'E\'].)',
              th: 'บรรทัด 1-3 คือรอบ A (D, E, F) บรรทัดที่ 4 คือ [\'B\', \'D\'] บรรทัดที่ 5 จึงเป็น [\'B\', \'E\'] (ข้อสอบพิมพ์เครื่องหมายคำพูดแบบโค้ง ส่วน Python พิมพ์ [\'B\', \'E\'])',
            },
          },
          {
            id: 'e',
            text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' },
            note: { en: 'One of the cards above matches; Python just prints the list with quotes around each letter.', th: 'ข้อข้างบนข้อหนึ่งตรงแล้ว แค่ Python พิมพ์ลิสต์โดยมีเครื่องหมายคำพูดรอบตัวอักษรแต่ละตัว' },
          },
        ],
      },
    },
    {
      id: 'q4',
      phase: 'practise',
      program: 'q4',
      points: 2,
      source: {
        en: 'HKICO Final Round 2023-2024 (Python), question 12: the code and the 5 choices as printed.',
        th: 'HKICO รอบชิงชนะเลิศ 2023-2024 (Python) ข้อ 12: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'Solve this question from a real HKICO paper.\nWhich of the following is the output of the program below?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to answer real HKICO questions from Module 3.',
        th: 'ลองทำข้อสอบ HKICO จริงข้อนี้\nWhich of the following is the output of the program below?\nข้อใดคือผลลัพธ์ของโปรแกรมนี้\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การตอบข้อสอบ HKICO จริงของบทที่ 3',
      },
      task: {
        chip: { en: 'Exam · question 4 of 5', th: 'ข้อสอบ · ข้อ 4 จาก 5' },
        look: 'blocks',
        goal: { en: 'Real HKICO question: what does it print?', th: 'ข้อสอบ HKICO จริง: โค้ดพิมพ์อะไรออกมา' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? A hint is free.', th: 'ติดอยู่ใช่ไหม ใช้คำใบ้ได้ฟรี' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll answer a real HKICO question from Module 3.', th: 'จะได้ตอบข้อสอบ HKICO จริงของบทที่ 3' },
      },
      hint: {
        en: 'Follow i round by round. When does break run, and what does break do to the while loop\'s else?',
        th: 'ไล่ i ทีละรอบ break ทำงานตอนไหน และ break ทำอะไรกับ else ของลูป while',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '0\n1', th: '0\n1' },
            note: { en: 'print(i) comes before i+=1. Follow i round by round up to the break.', th: 'print(i) อยู่ก่อน i+=1 ลองไล่ i ทีละรอบจนถึง break' },
          },
          {
            id: 'b',
            text: { en: '0\n1\n2', th: '0\n1\n2' },
            note: {
              en: 'i = 0, 1, 2 are printed; then i becomes 3 and break ends the loop, which also skips the else, so no 0 is printed.',
              th: 'พิมพ์ i = 0, 1, 2 แล้ว i เป็น 3 และ break จบลูป และ break ยังข้าม else ไปด้วย จึงไม่พิมพ์ 0',
            },
          },
          {
            id: 'c',
            text: { en: '0\n1\n2\n0', th: '0\n1\n2\n0' },
            note: {
              en: 'The else runs only when i<5 becomes False. Check how this loop ends.',
              th: 'else ทำงานเฉพาะเมื่อ i<5 เป็น False ลองเช็กว่าลูปนี้จบแบบไหน',
            },
          },
          {
            id: 'd',
            text: { en: '0\n1\n2\n3\n0', th: '0\n1\n2\n3\n0' },
            note: { en: 'Check the order in each round: print, then i+=1, then the if. And what does break do to the else?', th: 'ลองดูลำดับในแต่ละรอบ: print แล้ว i+=1 แล้วจึง if และ break ทำอะไรกับ else' },
          },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
        ],
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      program: 'challenge',
      points: 5,
      source: {
        en: 'HKICO Final Round 2024-2025 (Python), question 24: the code and the 5 choices as printed. The code is shown as printed; the paper asks what prints if break is replaced by continue.',
        th: 'HKICO รอบชิงชนะเลิศ 2024-2025 (Python) ข้อ 24: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ โค้ดแสดงตามที่พิมพ์ในข้อสอบ ข้อสอบถามว่าจะพิมพ์อะไรถ้าเปลี่ยน break เป็น continue',
      },
      prompt: {
        en: 'Solve this question from a real HKICO paper.\nWhich of the following will be printed after the execution of the script if break is replaced by continue?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to answer real HKICO questions from Module 3.',
        th: 'ลองทำข้อสอบ HKICO จริงข้อนี้\nWhich of the following will be printed after the execution of the script if break is replaced by continue?\nถ้าเปลี่ยน break เป็น continue แล้วรันสคริปต์นี้ จอจะพิมพ์ข้อใดออกมา\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การตอบข้อสอบ HKICO จริงของบทที่ 3',
      },
      task: {
        chip: { en: 'Exam · question 5 of 5', th: 'ข้อสอบ · ข้อ 5 จาก 5' },
        look: 'blocks',
        goal: { en: 'Real HKICO question: what does it print?', th: 'ข้อสอบ HKICO จริง: โค้ดพิมพ์อะไรออกมา' },
        steps: [
          { en: 'Imagine break is swapped for continue.', th: 'ลองนึกว่าเปลี่ยน break เป็น continue' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? [Hint 1] is free.', th: 'ติดอยู่ใช่ไหม เปิด [คำใบ้ 1] ได้ฟรี' },
        ],
        done: { en: 'Your card matches the output with continue.', th: 'ข้อที่เลือกตรงกับผลเมื่อใช้ continue' },
        why: { en: 'You\'ll answer a real HKICO question from Module 3.', th: 'จะได้ตอบข้อสอบ HKICO จริงของบทที่ 3' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'tlk', th: 'tlk' },
            note: {
              en: 'That is the answer with break (question 23). With continue the loop does not stop at the i.',
              th: 'นั่นคือคำตอบเมื่อใช้ break (ข้อ 23) แต่ถ้าเป็น continue ลูปจะไม่หยุดที่ i',
            },
          },
          {
            id: 'b',
            text: { en: 'talk', th: 'talk' },
            note: { en: 'That keeps the a. Check which if the a meets.', th: 'นั่นคือเก็บ a ไว้ด้วย ลองเช็กว่า a เจอ if ตัวไหน' },
          },
          {
            id: 'c',
            text: { en: 'ting', th: 'ting' },
            note: { en: 'Go letter by letter through talking and check both ifs for each letter.', th: 'ลองไล่ทีละตัวอักษรของ talking แล้วตรวจ if ทั้งสองกับทุกตัว' },
          },
          {
            id: 'd',
            text: { en: 'tlkng', th: 'tlkng' },
            note: {
              en: 'With continue at the i, only i and a are skipped: t, l, k, n, g are added, so short gives tlkng.',
              th: 'ถ้าเป็น continue ตอนเจอ i ลูปจะข้ามแค่ i กับ a แล้วเติม t, l, k, n, g short จึงส่ง tlkng กลับมา',
            },
          },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
        ],
      },
    },
  ],
  hints: [
    {
      en: 'Now both ifs only skip a letter, and the loop always reaches the end of the word. Which letters of talking are skipped?',
      th: 'ตอนนี้ if ทั้งสองแค่ข้ามตัวอักษร และลูปไปถึงท้ายคำเสมอ ลูปข้ามตัวอักษรไหนของ talking',
      math: [{ en: 'talking = t, a, l, k, i, n, g', th: 'talking = t, a, l, k, i, n, g' }],
    },
    {
      en: 'Letter by letter:',
      th: 'ทีละตัวอักษร:',
      math: [
        { en: 'a and i → continue: skipped', th: 'a และ i → continue: ข้าม' },
        { en: 't, l, k, n, g → added in order', th: 't, l, k, n, g → เติมต่อกันตามลำดับ' },
        { en: 'short gives tlkng. Answer: D', th: 'short ให้ tlkng ตอบข้อ D' },
      ],
    },
  ],
  recap: {
    en: 'Exam habits for loops: range stops before its end and takes whole numbers only; a while loop checks its condition at the top of each round; enumerate gives (position, item); break ends the loop and skips its else, while continue skips one round; nested loops run the inner loop in full for every outer round. In the real paper a wrong answer costs 1 point and a blank costs 0.',
    th: 'นิสัยในห้องสอบเรื่องลูป: range หยุดก่อนตัวเลขปลายและรับแค่จำนวนเต็ม ลูป while ตรวจเงื่อนไขตอนต้นทุกรอบ enumerate ให้ (ตำแหน่ง, สมาชิก) break จบลูปและข้าม else ส่วน continue ข้ามแค่รอบเดียว ลูปซ้อนทำลูปในครบทุกรอบต่อลูปนอก 1 รอบ ในข้อสอบจริง ตอบผิดเสีย 1 คะแนน เว้นว่างได้ 0 คะแนน',
  },
  notePrompt: { en: 'Which loop trap from module 3 do you most need to watch for?', th: 'กับดักเรื่องลูปข้อไหนในบทที่ 3 ที่ต้องระวังมากที่สุด' },
  trap: {
    line: 5,
    code: 'break',
    habit: null,
    trap: { en: 'Replacing break with continue and still stopping at the i.', th: 'เปลี่ยน break เป็น continue แต่ยังหยุดที่ i' },
    rule: { en: 'continue only skips the current round; the loop goes on to the last item.', th: 'continue แค่ข้ามรอบปัจจุบัน ลูปยังทำต่อจนถึงสมาชิกตัวสุดท้าย' },
  },
};
