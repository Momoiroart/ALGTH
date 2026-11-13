// HKICO PY2 final: module 2's closing lesson is five real HKICO questions on lists, tuples, sets and dictionaries,
// each with its code and its 5 choices (A-E) as printed: four practise steps with one hint each, then the challenge with the
// lesson's hint pair (the Owner-approved module 2 plan).
// Recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/hkico-py2-final.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoPy2Final: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-py2-final',
  module: 'hkico-py-collections',
  order: 5,
  time: 10,
  language: 'python',
  title: { en: 'Module 2 challenge: real HKICO questions', th: 'โจทย์ท้าทายท้ายบทที่ 2: ข้อสอบ HKICO จริง' },
  story: {
    en: 'Exam day for Pong at the supply tent. Five real HKICO questions on lists, tuples, sets and dictionaries, each with five cards A to E.',
    th: 'วันสอบของป๋องที่เต็นท์เสบียง ข้อสอบ HKICO จริง 5 ข้อ เรื่องลิสต์ (list) ทูเพิล (tuple) เซต (set) และดิกชันนารี (dictionary) แต่ละข้อมีตัวเลือก A ถึง E',
  },
  steps: [
    {
      id: 'q1',
      phase: 'practise',
      program: 'q1',
      points: 2,
      source: {
        en: 'HKICO Heat Round 2019-2020 mock paper (Python), question 18: the code and the 5 choices as printed. The paper\'s line numbers are left out.',
        th: 'ข้อสอบจำลอง HKICO รอบแรก 2019-2020 (Python) ข้อ 18: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ ไม่ได้ใส่เลขบรรทัดตามข้อสอบ',
      },
      prompt: {
        en: 'Solve this question from a real HKICO paper.\nWhat is the output of the program?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to answer real HKICO questions from Module 2.',
        th: 'ลองทำข้อสอบ HKICO จริงข้อนี้\nWhat is the output of the program?\nผลลัพธ์ของโปรแกรมนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การตอบข้อสอบ HKICO จริงของบทที่ 2',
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
        why: { en: 'You\'ll answer a real HKICO question from Module 2.', th: 'จะได้ตอบข้อสอบ HKICO จริงของบทที่ 2' },
      },
      hint: {
        en: 'A slice never stops with an error for being past the end. Where is a[6:] in a list of 3 items?',
        th: 'การตัดลิสต์ไม่เกิดข้อผิดพลาดแม้เลยท้ายลิสต์ไปแล้ว a[6:] อยู่ตรงไหนในลิสต์ที่มี 3 ตัว',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          { id: 'a', text: { en: '7', th: '7' }, note: { en: 'print(a) prints the whole list, not one item.', th: 'print(a) พิมพ์ทั้งลิสต์ ไม่ใช่สมาชิกตัวเดียว' } },
          {
            id: 'b',
            text: { en: '[1, 2, 3]', th: '[1, 2, 3]' },
            note: { en: 'The slice a[6:] starts past the end, but [7] is assigned to it. Does the list stay the same?', th: 'ช่วง a[6:] เริ่มเลยท้ายลิสต์ แต่มีการกำหนดค่า [7] ลงไป ลิสต์จะเหมือนเดิมไหม' },
          },
          {
            id: 'c',
            text: { en: '[1, 2, 3, None, None, None, 7]', th: '[1, 2, 3, None, None, None, 7]' },
            note: {
              en: 'Python never fills a gap with None. Re-check what happens when a slice starts past the end.',
              th: 'Python ไม่เติมช่องว่างด้วย None ลองตรวจอีกทีว่าจะเกิดอะไรขึ้นเมื่อการตัดเริ่มเลยท้ายลิสต์',
            },
          },
          {
            id: 'd',
            text: { en: '[1, 2, 3, 7]', th: '[1, 2, 3, 7]' },
            note: {
              en: 'a[6:] starts past the end, so it is the empty place after the last item, and [7] goes there.',
              th: 'a[6:] เริ่มเลยท้ายลิสต์ จึงเป็นที่ว่างต่อจากตัวสุดท้าย และ [7] ไปอยู่ตรงนั้น',
            },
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
        en: 'HKICO Final Round 2019-2020 mock paper (Python), question 7: the code and the 5 choices as printed.',
        th: 'ข้อสอบจำลอง HKICO รอบชิงชนะเลิศ 2019-2020 (Python) ข้อ 7: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'Solve this question from a real HKICO paper.\nThe value of (2,) == (2,) != [2,] is ?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to answer real HKICO questions from Module 2.',
        th: 'ลองทำข้อสอบ HKICO จริงข้อนี้\nThe value of (2,) == (2,) != [2,] is ?\n(2,) == (2,) != [2,] มีค่าเป็นอะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การตอบข้อสอบ HKICO จริงของบทที่ 2',
      },
      task: {
        chip: { en: 'Exam · question 2 of 5', th: 'ข้อสอบ · ข้อ 2 จาก 5' },
        look: 'blocks',
        goal: { en: 'Real HKICO question: what is its value?', th: 'ข้อสอบ HKICO จริง: โค้ดนี้มีค่าเป็นอะไร' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? A hint is free.', th: 'ติดอยู่ใช่ไหม ใช้คำใบ้ได้ฟรี' },
        ],
        done: { en: 'Your card matches the value it gives.', th: 'ข้อที่เลือกตรงกับค่าที่ได้' },
        why: { en: 'You\'ll answer a real HKICO question from Module 2.', th: 'จะได้ตอบข้อสอบ HKICO จริงของบทที่ 2' },
      },
      hint: { en: 'Python reads a == b != c as (a == b) and (b != c). Work out each part.', th: 'Python อ่าน a == b != c เป็น (a == b) and (b != c) ลองหาค่าทีละส่วน' },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'True', th: 'True' },
            note: {
              en: 'The chain means (2,) == (2,) and (2,) != [2,]. Both are True: a tuple is never equal to a list.',
              th: 'โซ่นี้หมายถึง (2,) == (2,) and (2,) != [2,] ทั้งสองส่วนเป็น True เพราะทูเพิลไม่มีวันเท่ากับลิสต์',
            },
          },
          {
            id: 'b',
            text: { en: 'False', th: 'False' },
            note: {
              en: 'That is (2,) == ((2,) != [2,]), as if != went first. Python reads a chain as two comparisons joined by and.',
              th: 'นั่นคือ (2,) == ((2,) != [2,]) เหมือนทำ != ก่อน แต่ Python อ่านโซ่เป็นการเปรียบเทียบ 2 ครั้งที่เชื่อมด้วย and',
            },
          },
          {
            id: 'c',
            text: { en: 'None', th: 'None' },
            note: { en: 'Comparing tuples and lists gives True or False, never None.', th: 'การเปรียบเทียบทูเพิลกับลิสต์ให้ True หรือ False ไม่เคยให้ None' },
          },
          {
            id: 'd',
            text: { en: 'Runtime Error', th: 'Runtime Error (เกิดข้อผิดพลาดตอนรัน)' },
            note: { en: '== and != between a tuple and a list are allowed; they do not stop the program.', th: 'ใช้ == และ != ระหว่างทูเพิลกับลิสต์ได้ ไม่ทำให้โปรแกรมหยุด' },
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
        en: 'HKICO Final Round 2024-2025 (Python), question 21: the code and the 5 choices as printed.',
        th: 'HKICO รอบชิงชนะเลิศ 2024-2025 (Python) ข้อ 21: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'Solve this question from a real HKICO paper.\nDoes the following script have error(s) during execution? If so, what is the error?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to answer real HKICO questions from Module 2.',
        th: 'ลองทำข้อสอบ HKICO จริงข้อนี้\nDoes the following script have error(s) during execution? If so, what is the error?\nสคริปต์นี้มีข้อผิดพลาดตอนรันไหม ถ้ามี เป็นข้อผิดพลาดอะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การตอบข้อสอบ HKICO จริงของบทที่ 2',
      },
      task: {
        chip: { en: 'Exam · question 3 of 5', th: 'ข้อสอบ · ข้อ 3 จาก 5' },
        look: 'blocks',
        goal: { en: 'Real HKICO question: is there an error?', th: 'ข้อสอบ HKICO จริง: โค้ดนี้มีข้อผิดพลาดไหม' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? A hint is free.', th: 'ติดอยู่ใช่ไหม ใช้คำใบ้ได้ฟรี' },
        ],
        done: { en: 'Your card matches what happens when it runs.', th: 'ข้อที่เลือกตรงกับที่เกิดขึ้นตอนรัน' },
        why: { en: 'You\'ll answer a real HKICO question from Module 2.', th: 'จะได้ตอบข้อสอบ HKICO จริงของบทที่ 2' },
      },
      hint: { en: 'Which methods does a tuple have? Think about what update() would do to it.', th: 'ทูเพิลมีเมธอดอะไรบ้าง ลองคิดว่า update() จะทำอะไรกับทูเพิล' },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'No, the script doesn’t have errors', th: 'No, the script doesn’t have errors (สคริปต์นี้ไม่มีข้อผิดพลาด)' },
            note: {
              en: 'Can you call update() on a tuple? Check what methods a tuple has.',
              th: 'ทูเพิลมีเมธอด update() ให้เรียกใช้ไหม ลองตรวจดูว่าทูเพิลมีเมธอดอะไรบ้าง',
            },
          },
          {
            id: 'b',
            text: {
              en: 'Yes, There is an error because there is no second argument for update() method.',
              th: 'Yes, There is an error because there is no second argument for update() method. (มีข้อผิดพลาด เพราะไม่ได้ส่งค่าที่ 2 ให้เมธอด update())',
            },
            note: {
              en: 'The arguments are not the reason. Check whether a tuple even has an update() method.',
              th: 'เหตุผลไม่ได้อยู่ที่อาร์กิวเมนต์ ลองตรวจดูว่าทูเพิลมีเมธอด update() หรือไม่',
            },
          },
          {
            id: 'c',
            text: { en: 'Yes, There is an error because the tuples are immutable.', th: 'Yes, There is an error because the tuples are immutable. (มีข้อผิดพลาด เพราะทูเพิลแก้ค่าไม่ได้)' },
            note: {
              en: 'A tuple cannot be changed after it is made, so it has no method such as update() that would change it. CPython stops with AttributeError: \'tuple\' object has no attribute \'update\'.',
              th: 'ทูเพิลเปลี่ยนไม่ได้หลังสร้างแล้ว จึงไม่มีเมธอดอย่าง update() ที่จะเปลี่ยนทูเพิล CPython หยุดพร้อม AttributeError: \'tuple\' object has no attribute \'update\'',
            },
          },
          {
            id: 'd',
            text: {
              en: 'Yes, There is an error because the second argument is missing for update() method.',
              th: 'Yes, There is an error because the second argument is missing for update() method. (มีข้อผิดพลาด เพราะเมธอด update() ขาดค่าที่ 2)',
            },
            note: {
              en: 'The arguments are not the reason. Think about what a tuple allows you to change.',
              th: 'เหตุผลไม่ได้อยู่ที่อาร์กิวเมนต์ ลองคิดว่าทูเพิลยอมให้เปลี่ยนอะไรได้บ้าง',
            },
          },
          {
            id: 'e',
            text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' },
            note: { en: 'One of the cards above gives the real reason. Think about what a tuple can and cannot change.', th: 'ข้อข้างบนข้อหนึ่งให้เหตุผลที่ถูก ลองคิดว่าทูเพิลเปลี่ยนอะไรได้บ้าง' },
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
        en: 'HKICO Final Round 2024-2025 (Python), question 19: the code and the 5 choices as printed.',
        th: 'HKICO รอบชิงชนะเลิศ 2024-2025 (Python) ข้อ 19: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'Solve this question from a real HKICO paper.\nWhich of the following will be printed after the execution of the following script?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to answer real HKICO questions from Module 2.',
        th: 'ลองทำข้อสอบ HKICO จริงข้อนี้\nWhich of the following will be printed after the execution of the following script?\nรันสคริปต์นี้แล้ว จอจะพิมพ์ข้อใดออกมา\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การตอบข้อสอบ HKICO จริงของบทที่ 2',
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
        why: { en: 'You\'ll answer a real HKICO question from Module 2.', th: 'จะได้ตอบข้อสอบ HKICO จริงของบทที่ 2' },
      },
      hint: {
        en: 'Which numbers does range(6) give? Each one becomes a key with its square as the value.',
        th: 'range(6) ให้ตัวเลขอะไรบ้าง แต่ละตัวเป็นคีย์ และมีค่าเป็นกำลังสองของตัวเอง',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '{0: 0, 1: 1, 2: 4, 3: 9, 4: 16, 5: 25, 6:36, 7:49}', th: '{0: 0, 1: 1, 2: 4, 3: 9, 4: 16, 5: 25, 6:36, 7:49}' },
            note: { en: 'range(6) stops before 6. Does it reach 6 and 7? Re-check where range(6) stops.', th: 'range(6) หยุดก่อน 6 แล้วจะไปถึง 6 กับ 7 ได้ไหม ลองตรวจอีกทีว่า range(6) หยุดตรงไหน' },
          },
          {
            id: 'b',
            text: { en: '{0: 0, 1: 1, 2: 4, 3: 9, 4: 16, 5: 25, 6:36}', th: '{0: 0, 1: 1, 2: 4, 3: 9, 4: 16, 5: 25, 6:36}' },
            note: { en: 'That is range(7). Re-check whether range(6) includes 6.', th: 'นั่นคือ range(7) ลองตรวจอีกทีว่า range(6) รวม 6 ด้วยไหม' },
          },
          {
            id: 'c',
            text: { en: '{0: 0, 1: 1, 2: 4, 3: 9, 4: 16, 5: 25}', th: '{0: 0, 1: 1, 2: 4, 3: 9, 4: 16, 5: 25}' },
            note: { en: 'range(6) gives i = 0 to 5, and each key i gets the value i*i.', th: 'range(6) ให้ i = 0 ถึง 5 และคีย์ i แต่ละตัวมีค่า i*i' },
          },
          {
            id: 'd',
            text: { en: '{0: 0, 1: 1, 2: 4, 3: 9, 4: 16}', th: '{0: 0, 1: 1, 2: 4, 3: 9, 4: 16}' },
            note: { en: 'That is range(5). Re-check whether range(6) stops before 5 or before 6.', th: 'นั่นคือ range(5) ลองตรวจอีกทีว่า range(6) หยุดก่อน 5 หรือก่อน 6' },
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
        en: 'HKICO Final Round 2023-2024 (Python), question 5: the code and the 5 choices as printed. The paper wraps each long line; the code shows it as one line.',
        th: 'HKICO รอบชิงชนะเลิศ 2023-2024 (Python) ข้อ 5: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ ข้อสอบตัดบรรทัดยาวขึ้นบรรทัดใหม่ ส่วนโค้ดแสดงเป็นบรรทัดเดียว',
      },
      prompt: {
        en: 'Solve this question from a real HKICO paper.\nWhich of the following is the value of variable ‘result’ in the program below?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to answer real HKICO questions from Module 2.',
        th: 'ลองทำข้อสอบ HKICO จริงข้อนี้\nWhich of the following is the value of variable ‘result’ in the program below?\nในโปรแกรมนี้ ตัวแปร result มีค่าเท่าไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การตอบข้อสอบ HKICO จริงของบทที่ 2',
      },
      task: {
        chip: { en: 'Exam · question 5 of 5', th: 'ข้อสอบ · ข้อ 5 จาก 5' },
        look: 'blocks',
        goal: { en: 'Real HKICO question: what ends up in result?', th: 'ข้อสอบ HKICO จริง: result มีค่าเป็นอะไร' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? [Hint 1] is free.', th: 'ติดอยู่ใช่ไหม เปิด [คำใบ้ 1] ได้ฟรี' },
        ],
        done: { en: 'Your card matches the value of result.', th: 'ข้อที่เลือกตรงกับค่าของ result' },
        why: { en: 'You\'ll answer a real HKICO question from Module 2.', th: 'จะได้ตอบข้อสอบ HKICO จริงของบทที่ 2' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '[1, 3, 5, 7, 8]', th: '[1, 3, 5, 7, 8]' },
            note: {
              en: 'Each line keeps the items found only in its own list: 1 and 3 from list1, 5 from list2, 7 and 8 from list3.',
              th: 'แต่ละบรรทัดเก็บสมาชิกที่มีอยู่แค่ในลิสต์ของตัวเอง: 1 และ 3 จาก list1, 5 จาก list2, 7 และ 8 จาก list3',
            },
          },
          {
            id: 'b',
            text: { en: '[1, 7, 8]', th: '[1, 7, 8]' },
            note: { en: 'Did you check every list? Look again at list1 and list2 for items that appear in no other list.', th: 'ตรวจครบทุกลิสต์หรือยัง ลองดู list1 กับ list2 อีกทีว่ามีสมาชิกที่ไม่ซ้ำกับลิสต์อื่นไหม' },
          },
          {
            id: 'c',
            text: { en: '[1, 2, 4, 7, 8]', th: '[1, 2, 4, 7, 8]' },
            note: {
              en: '2 and 4 appear in more than one list. Re-check what i not in (list2+list3) leaves out.',
              th: '2 และ 4 ปรากฏในหลายลิสต์ ลองตรวจอีกทีว่า i not in (list2+list3) คัดตัวไหนออก',
            },
          },
          {
            id: 'd',
            text: { en: '[1, 2, 4, 7]', th: '[1, 2, 4, 7]' },
            note: {
              en: '2 and 4 appear in more than one list. Also check the end of list3: does any other list contain that last number?',
              th: '2 และ 4 ปรากฏในหลายลิสต์ และลองตรวจท้าย list3 อีกที มีลิสต์อื่นที่มีเลขตัวสุดท้ายนั้นไหม',
            },
          },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
        ],
      },
    },
  ],
  hints: [
    {
      en: 'i not in (list2+list3) is True only when neither other list has i. Go list by list.',
      th: 'i not in (list2+list3) เป็น True ก็ต่อเมื่อไม่มี i ในอีก 2 ลิสต์เลย ลองดูทีละลิสต์',
      math: [{ en: 'list2+list3 = [2, 4, 5, 6, 2, 6, 7, 8]', th: 'list2+list3 = [2, 4, 5, 6, 2, 6, 7, 8]' }],
    },
    {
      en: 'List by list:',
      th: 'ทีละลิสต์:',
      math: [
        { en: 'list1: 1 and 3 are in neither list2 nor list3 → [1, 3]', th: 'list1: 1 และ 3 ไม่อยู่ทั้งใน list2 และ list3 → [1, 3]' },
        { en: 'list2: only 5 is in neither list1 nor list3 → [1, 3, 5]', th: 'list2: มีแค่ 5 ที่ไม่อยู่ทั้งใน list1 และ list3 → [1, 3, 5]' },
        { en: 'list3: 7 and 8 → [1, 3, 5, 7, 8]. Answer: A', th: 'list3: 7 และ 8 → [1, 3, 5, 7, 8] ตอบข้อ A' },
      ],
    },
  ],
  recap: {
    en: 'Exam habits for collections: = never copies a list; sort() gives back None while sorted() gives a new list; a tuple cannot change and never equals a list; a set has no repeats and no fixed order; a dictionary keeps each key once, and sorted(), in and for use its keys. In the real paper a wrong answer costs 1 point and a blank costs 0.',
    th: 'นิสัยในห้องสอบเรื่องข้อมูลแบบกลุ่ม: = ไม่เคยคัดลอกลิสต์ sort() ส่ง None กลับมา ส่วน sorted() ให้ลิสต์ใหม่ ทูเพิลเปลี่ยนไม่ได้และไม่มีวันเท่ากับลิสต์ เซตไม่มีตัวซ้ำและไม่มีลำดับตายตัว ดิกชันนารีเก็บคีย์แต่ละตัวครั้งเดียว และ sorted(), in กับ for ใช้คีย์ ในข้อสอบจริง ตอบผิดเสีย 1 คะแนน เว้นว่างได้ 0 คะแนน',
  },
  notePrompt: { en: 'Which trap from module 2 do you most need to watch for?', th: 'กับดักไหนในบทที่ 2 ที่ต้องระวังมากที่สุด' },
  trap: {
    line: 5,
    code: 'result.extend(i for i in list1 if i not in (list2+list3) and i not in result)',
    habit: null,
    trap: { en: 'Keeping an item that is also in another list.', th: 'เก็บสมาชิกที่อยู่ในลิสต์อื่นด้วย' },
    rule: {
      en: 'x not in a list is True only when no item of the list equals x; extend adds every item the loop gives, at the end.',
      th: 'x not in ลิสต์ เป็น True ก็ต่อเมื่อไม่มีสมาชิกตัวใดในลิสต์เท่ากับ x และ extend เพิ่มทุกตัวที่ลูปให้ต่อท้าย',
    },
  },
};
