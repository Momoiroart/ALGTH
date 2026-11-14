// HKICO PY1 final: module 1's closing lesson is five real HKICO questions, each with its code and its 5 choices (A-E) as
// printed: four practise steps with one hint each, then the challenge with the lesson's hint pair (the Owner-approved plan of
// 19 Oct). Final 2024-25 Q7 keeps its stray second line and sample 0.1 Q12 shows straight quotes in the code (the paper's
// curly quotes stay in the stem and the cards), each said in its source line.
// Recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/hkico-py1-final.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoPy1Final: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-py1-final',
  module: 'hkico-py-operators',
  order: 6,
  time: 10,
  language: 'python',
  title: { en: 'Module 1 challenge: real HKICO questions', th: 'โจทย์ท้าทายท้ายบทที่ 1: ข้อสอบ HKICO จริง' },
  story: {
    en: 'Exam day for Pong at camp. Five real HKICO questions, each with five cards A to E: everything from module 1 comes together here.',
    th: 'วันสอบของป๋องที่แคมป์ ข้อสอบ HKICO จริง 5 ข้อ แต่ละข้อมีตัวเลือก A ถึง E ทุกอย่างในบทที่ 1 มารวมกันที่นี่',
  },
  steps: [
    {
      id: 'q1',
      phase: 'practise',
      program: 'q1',
      points: 2,
      source: {
        en: 'HKICO Final Round 2024-2025 (Python), question 6: the code and the 5 choices as printed.',
        th: 'HKICO รอบชิงชนะเลิศ 2024-2025 (Python) ข้อ 6: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'Solve this question from a real HKICO paper.\nWhat does expression 3 ^ 4 evaluate to?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to answer real HKICO questions from Module 1.',
        th: 'ลองทำข้อสอบ HKICO จริงข้อนี้\nWhat does expression 3 ^ 4 evaluate to?\n3 ^ 4 มีค่าเท่าไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การตอบข้อสอบ HKICO จริงของบทที่ 1',
      },
      task: {
        chip: { en: 'Exam · question 1 of 5', th: 'ข้อสอบ · ข้อ 1 จาก 5' },
        look: 'blocks',
        goal: { en: 'Real HKICO question: what is 3 ^ 4?', th: 'ข้อสอบ HKICO จริง: 3 ^ 4 มีค่าเท่าไร' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? A hint is free.', th: 'ติดอยู่ใช่ไหม ใช้คำใบ้ได้ฟรี' },
        ],
        done: { en: 'Your card matches the value it gives.', th: 'ข้อที่เลือกตรงกับค่าที่ได้' },
        why: { en: 'You\'ll answer a real HKICO question from Module 1.', th: 'จะได้ตอบข้อสอบ HKICO จริงของบทที่ 1' },
      },
      hint: {
        en: '^ is not a power in Python. Write 3 and 4 in base 2.',
        th: 'ใน Python ^ ไม่ใช่การยกกำลัง ลองเขียน 3 กับ 4 ในฐานสอง',
        math: [{ en: '011 ^ 100 = ?', th: '011 ^ 100 = ?' }],
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '7', th: '7' },
            note: { en: '011 ^ 100 = 111, which is 7: no place has a 1 in both.', th: '011 ^ 100 = 111 คือ 7 เพราะไม่มีหลักไหนที่เป็น 1 ทั้งคู่' },
          },
          { id: 'b', text: { en: '12', th: '12' }, note: { en: 'That is 3 * 4. ^ is XOR.', th: 'นั่นคือ 3 * 4 แต่ ^ คือ XOR (ได้ 1 ในหลักที่บิตของสองจำนวนต่างกัน)' } },
          { id: 'c', text: { en: '0.75', th: '0.75' }, note: { en: 'That is 3 / 4.', th: 'นั่นคือ 3 / 4' } },
          {
            id: 'd',
            text: { en: '81', th: '81' },
            note: { en: 'That is 3 ** 4. In Python, power is **, and ^ is XOR.', th: 'นั่นคือ 3 ** 4 ใน Python การยกกำลังคือ ** ส่วน ^ คือ XOR' },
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
        en: 'HKICO Final Round 2024-2025 (Python), question 7: the code and the 5 choices as printed. The second line is on the paper too; it prints nothing.',
        th: 'HKICO รอบชิงชนะเลิศ 2024-2025 (Python) ข้อ 7: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ บรรทัดที่สองก็อยู่ในข้อสอบด้วย บรรทัดนี้ไม่ได้พิมพ์อะไร',
      },
      prompt: {
        en: 'Solve this question from a real HKICO paper.\nWhich of the following will be printed after the execution of the following script?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to answer real HKICO questions from Module 1.',
        th: 'ลองทำข้อสอบ HKICO จริงข้อนี้\nWhich of the following will be printed after the execution of the following script?\nรันสคริปต์นี้แล้ว จอจะพิมพ์ข้อใดออกมา\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การตอบข้อสอบ HKICO จริงของบทที่ 1',
      },
      task: {
        chip: { en: 'Exam · question 2 of 5', th: 'ข้อสอบ · ข้อ 2 จาก 5' },
        look: 'blocks',
        goal: { en: 'Real HKICO question: what does it print?', th: 'ข้อสอบ HKICO จริง: โค้ดพิมพ์อะไรออกมา' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? A hint is free.', th: 'ติดอยู่ใช่ไหม ใช้คำใบ้ได้ฟรี' },
        ],
        done: { en: 'Your card matches what the code does.', th: 'ข้อที่เลือกตรงกับผลเมื่อรันโค้ด' },
        why: { en: 'You\'ll answer a real HKICO question from Module 1.', th: 'จะได้ตอบข้อสอบ HKICO จริงของบทที่ 1' },
      },
      hint: {
        en: 'Work out each bin() as text, then + joins the two texts. The second line prints nothing.',
        th: 'หา bin() แต่ละตัวให้เป็นข้อความ แล้ว + ต่อข้อความสองข้อความ บรรทัดที่สองไม่ได้พิมพ์อะไร',
        math: [{ en: '12 ^ 4: 1100 ^ 0100', th: '12 ^ 4: 1100 ^ 0100' }],
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '0b10000', th: '0b10000' },
            note: {
              en: 'That adds the two numbers before bin(). But bin() gives text, and + joins the texts.',
              th: 'แบบนั้นนำตัวเลขมาบวกกันก่อนใช้ bin() แต่ bin() ให้ข้อความ และ + ต่อข้อความ',
            },
          },
          {
            id: 'b',
            text: { en: '0b10001000', th: '0b10001000' },
            note: { en: 'Each bin() gives a whole text of its own. Check what + keeps when it joins two of them.', th: 'bin() แต่ละตัวให้ข้อความครบของตัวเอง ลองดูว่า + เก็บอะไรไว้บ้างเมื่อต่อสองข้อความนั้น' },
          },
          {
            id: 'c',
            text: { en: '0b1000b1000', th: '0b1000b1000' },
            note: { en: 'Check how many digits each bin() gives after its 0b. Count the zeros carefully.', th: 'ลองตรวจว่า bin() แต่ละตัวมีเลขกี่หลักหลัง 0b แล้วนับเลขศูนย์ให้ดี' },
          },
          {
            id: 'd',
            text: { en: '0b10000b1000', th: '0b10000b1000' },
            note: {
              en: '10-2 = 8 and 12^4 = 8, so it is "0b1000" + "0b1000". The second line is a value that is never printed.',
              th: '10-2 = 8 และ 12^4 = 8 จึงเป็น "0b1000" + "0b1000" ส่วนบรรทัดที่สองเป็นค่าที่ไม่ได้พิมพ์ออกมา',
            },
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
        en: 'HKICO Final Round 2024-2025 (Python), question 8: the code and the 5 choices as printed.',
        th: 'HKICO รอบชิงชนะเลิศ 2024-2025 (Python) ข้อ 8: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'Solve this question from a real HKICO paper.\nWhich of the following will be printed after the execution of the following script?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to answer real HKICO questions from Module 1.',
        th: 'ลองทำข้อสอบ HKICO จริงข้อนี้\nWhich of the following will be printed after the execution of the following script?\nรันสคริปต์นี้แล้ว จอจะพิมพ์ข้อใดออกมา\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การตอบข้อสอบ HKICO จริงของบทที่ 1',
      },
      task: {
        chip: { en: 'Exam · question 3 of 5', th: 'ข้อสอบ · ข้อ 3 จาก 5' },
        look: 'blocks',
        goal: { en: 'Real HKICO question: what does it print?', th: 'ข้อสอบ HKICO จริง: โค้ดพิมพ์อะไรออกมา' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? A hint is free.', th: 'ติดอยู่ใช่ไหม ใช้คำใบ้ได้ฟรี' },
        ],
        done: { en: 'Your card matches what the code does.', th: 'ข้อที่เลือกตรงกับผลเมื่อรันโค้ด' },
        why: { en: 'You\'ll answer a real HKICO question from Module 1.', th: 'จะได้ตอบข้อสอบ HKICO จริงของบทที่ 1' },
      },
      hint: {
        en: '[\'f\', \'t\'] is a list: position 0 is \'f\' and position 1 is \'t\'. True works as 1.',
        th: '[\'f\', \'t\'] คือลิสต์: ตำแหน่ง 0 คือ \'f\' และตำแหน่ง 1 คือ \'t\' และ True ใช้เป็น 1 ได้',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 't', th: 't' },
            note: {
              en: '\'spam\' is not empty, so bool(\'spam\') is True, which is 1: position 1 is \'t\'.',
              th: '\'spam\' ไม่ว่าง bool(\'spam\') จึงเป็น True และ True มีค่าเท่ากับ 1 ตำแหน่ง 1 คือ \'t\'',
            },
          },
          {
            id: 'b',
            text: { en: 'f', th: 'f' },
            note: { en: 'That would need bool(\'spam\') to be False. Only empty text is False.', th: 'แบบนั้น bool(\'spam\') ต้องเป็น False แต่มีแค่ข้อความว่างที่เป็น False' },
          },
          { id: 'c', text: { en: 'No Output', th: 'No Output (ไม่มีอะไรพิมพ์ออกมา)' }, note: { en: 'print shows the picked letter.', th: 'print แสดงตัวอักษรที่เลือกไว้' } },
          {
            id: 'd',
            text: { en: 'Runtime Error', th: 'Runtime Error (เกิดข้อผิดพลาดตอนรัน)' },
            note: { en: 'A True or False value can be used as a list position, so the line runs.', th: 'ค่า True หรือ False ใช้เป็นตำแหน่งในลิสต์ได้ บรรทัดนี้จึงทำงานได้' },
          },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
        ],
      },
    },
    {
      id: 'q4',
      phase: 'practise',
      program: 'q4',
      points: 2,
      source: {
        en: 'HKICO Python Preliminary Round 2021-2022 sample paper (0.2), question 4: the code and the 5 choices as printed.',
        th: 'ข้อสอบตัวอย่าง HKICO Python รอบคัดเลือก 2021-2022 (ชุด 0.2) ข้อ 4: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'Solve this question from a real HKICO paper.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to answer real HKICO questions from Module 1.',
        th: 'ลองทำข้อสอบ HKICO จริงข้อนี้\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การตอบข้อสอบ HKICO จริงของบทที่ 1',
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
        done: { en: 'Your card matches what the code does.', th: 'ข้อที่เลือกตรงกับผลเมื่อรันโค้ด' },
        why: { en: 'You\'ll answer a real HKICO question from Module 1.', th: 'จะได้ตอบข้อสอบ HKICO จริงของบทที่ 1' },
      },
      hint: { en: 'Number the letters from 0. The slice stops before position 3.', th: 'ใส่เลขตำแหน่งตัวอักษรเริ่มจาก 0 การตัดหยุดก่อนตำแหน่ง 3' },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          { id: 'a', text: { en: 'py', th: 'py' }, note: { en: 'That is [0:2]. Position 1 is the second letter.', th: 'นั่นคือ [0:2] ตำแหน่ง 1 คือตัวที่สอง' } },
          { id: 'b', text: { en: 'yn', th: 'yn' }, note: { en: 'Positions 1 and 2: y and n. Position 3 is not taken.', th: 'ตำแหน่ง 1 และ 2: y และ n ตำแหน่ง 3 ไม่ถูกเอา' } },
          { id: 'c', text: { en: 'pyn', th: 'pyn' }, note: { en: 'That is [0:3]: it starts at position 0.', th: 'นั่นคือ [0:3] ที่เริ่มตำแหน่ง 0' } },
          {
            id: 'd',
            text: { en: 'yna', th: 'yna' },
            note: { en: 'That would take position 3 too. A slice stops before its end.', th: 'แบบนั้นเอาตำแหน่ง 3 ด้วย แต่การตัดหยุดก่อนปลาย' },
          },
          {
            id: 'e',
            text: { en: 'pn', th: 'pn' },
            note: { en: 'That is [0:3:2], every second letter. [1:3] takes the letters side by side.', th: 'นั่นคือ [0:3:2] ที่เว้นทีละตัว แต่ [1:3] เอาตัวที่อยู่ติดกัน' },
          },
        ],
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      program: 'challenge',
      points: 5,
      source: {
        en: 'HKICO Python sample question paper 0.1, question 12: the code and the 5 choices as printed. The paper prints curly quotes (“Hello”); the code shows straight quotes, which Python needs.',
        th: 'ข้อสอบตัวอย่าง HKICO Python ชุด 0.1 ข้อ 12: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ ข้อสอบพิมพ์เครื่องหมายคำพูดแบบโค้ง (“Hello”) ส่วนโค้ดใช้เครื่องหมายคำพูดแบบตรง เพราะ Python ต้องใช้แบบตรง',
      },
      prompt: {
        en: 'Solve this question from a real HKICO paper.\nWhat is the value of  “Hello”.lower().capitalize() ?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to answer real HKICO questions from Module 1.',
        th: 'ลองทำข้อสอบ HKICO จริงข้อนี้\nWhat is the value of  “Hello”.lower().capitalize() ?\n“Hello”.lower().capitalize() มีค่าเท่าไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การตอบข้อสอบ HKICO จริงของบทที่ 1',
      },
      task: {
        chip: { en: 'Exam · question 5 of 5', th: 'ข้อสอบ · ข้อ 5 จาก 5' },
        look: 'blocks',
        goal: { en: 'Real HKICO question: what is its value?', th: 'ข้อสอบ HKICO จริง: โค้ดนี้มีค่าเป็นอะไร' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? [Hint 1] is free.', th: 'ติดอยู่ใช่ไหม เปิด [คำใบ้ 1] ได้ฟรี' },
        ],
        done: { en: 'Your card matches the value it gives.', th: 'ข้อที่เลือกตรงกับค่าที่ได้' },
        why: { en: 'You\'ll answer a real HKICO question from Module 1.', th: 'จะได้ตอบข้อสอบ HKICO จริงของบทที่ 1' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '“Hello”', th: '“Hello”' },
            note: {
              en: 'lower() gives "hello", then capitalize() makes the first letter a capital: "Hello" again.',
              th: 'lower() ได้ "hello" แล้ว capitalize() ทำให้ตัวแรกเป็นตัวพิมพ์ใหญ่ จึงได้ "Hello" อีกครั้ง',
            },
          },
          {
            id: 'b',
            text: { en: '“hello”', th: '“hello”' },
            note: { en: 'That is the value after lower() only. capitalize() runs next.', th: 'นั่นคือค่าหลัง lower() อย่างเดียว แต่ capitalize() ยังทำงานต่อ' },
          },
          {
            id: 'c',
            text: { en: '“HELLO”', th: '“HELLO”' },
            note: { en: 'That is upper(). capitalize() makes only the first letter a capital.', th: 'นั่นคือ upper() แต่ capitalize() ทำให้แค่ตัวแรกเป็นตัวพิมพ์ใหญ่' },
          },
          {
            id: 'd',
            text: { en: 'Runtime Error', th: 'Runtime Error (เกิดข้อผิดพลาดตอนรัน)' },
            note: { en: 'Each method gives new text, so the next method can run on it.', th: 'แต่ละเมธอดให้ข้อความใหม่ เมธอดถัดไปจึงทำงานต่อได้' },
          },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
        ],
      },
    },
  ],
  hints: [
    {
      en: 'Methods run left to right, each on the text the last one gave.',
      th: 'เมธอดทำงานจากซ้ายไปขวา แต่ละตัวทำกับข้อความที่ตัวก่อนหน้าให้มา',
      math: [{ en: 'lower(): all small; capitalize(): first capital, rest small', th: 'lower(): ตัวเล็กทั้งหมด; capitalize(): ตัวแรกใหญ่ ที่เหลือเล็ก' }],
    },
    {
      en: 'Step by step:',
      th: 'ทีละขั้น:',
      math: [
        { en: '"Hello".lower() = "hello"', th: '"Hello".lower() = "hello"' },
        { en: '"hello".capitalize() = "Hello"', th: '"hello".capitalize() = "Hello"' },
        { en: 'Answer: A', th: 'ตอบข้อ A' },
      ],
    },
  ],
  recap: {
    en: 'Exam habits: read every operator as Python reads it (^ is XOR, ** is power), work out each part as its type (bin() gives text, bool() gives True/False, which is 1/0), and count slice ends carefully. In the real paper a wrong answer costs 1 point and a blank costs 0.',
    th: 'นิสัยในห้องสอบ: อ่านตัวดำเนินการทุกตัวแบบที่ Python อ่าน (^ คือ XOR ** คือการยกกำลัง) คิดแต่ละส่วนตามชนิดข้อมูล (bin() ให้ข้อความ bool() ให้ True/False ที่มีค่าเท่ากับ 1/0) และนับปลายของการตัดให้ดี ในข้อสอบจริง ตอบผิดเสีย 1 คะแนน เว้นว่างได้ 0 คะแนน',
  },
  notePrompt: { en: 'Which trap from module 1 do you most need to watch for?', th: 'กับดักไหนในบทที่ 1 ที่ต้องระวังมากที่สุด' },
  trap: {
    line: 1,
    code: '"Hello".lower().capitalize()',
    habit: null,
    trap: { en: 'Stopping after the first method ("hello").', th: 'หยุดคิดหลังเมธอดแรก ("hello")' },
    rule: {
      en: 'Chained methods run left to right; capitalize() makes the first letter a capital and the rest small.',
      th: 'เมธอดที่ต่อกันทำงานจากซ้ายไปขวา capitalize() ทำให้ตัวแรกเป็นตัวพิมพ์ใหญ่ และที่เหลือเป็นตัวพิมพ์เล็ก',
    },
  },
};
