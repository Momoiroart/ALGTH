// HKICO PY4 final: module 4's closing lesson is five real HKICO questions on functions, each with its code and its 5
// choices (A-E) as printed: four practise steps with one hint each, then the challenge with the lesson's hint pair
// (the Owner-approved module 4 plan).
// Recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/hkico-py4-final.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoPy4Final: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-py4-final',
  module: 'hkico-py-functions',
  order: 6,
  time: 10,
  language: 'python',
  title: { en: 'Module 4 challenge: real HKICO questions', th: 'โจทย์ท้าทายท้ายบทที่ 4: ข้อสอบ HKICO จริง' },
  story: {
    en: 'Exam day for Pong in Nana’s workshop. Five real HKICO questions on functions, each with five cards A to E.',
    th: 'วันสอบของป๋องที่โรงช่างของนานา ข้อสอบ HKICO จริง 5 ข้อ เรื่องฟังก์ชัน (function) แต่ละข้อมีตัวเลือก A ถึง E',
  },
  steps: [
    {
      id: 'q1',
      phase: 'practise',
      program: 'q1',
      points: 2,
      source: {
        en: 'HKICO Final Round 2023-2024 (Python), question 14: the code and the 5 choices as printed.',
        th: 'HKICO รอบชิงชนะเลิศ 2023-2024 (Python) ข้อ 14: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'Solve this question from a real HKICO paper.\nWhich of the following is the output of the program below?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to answer real HKICO questions from Module 4.',
        th: 'ลองทำข้อสอบ HKICO จริงข้อนี้\nWhich of the following is the output of the program below?\nข้อใดคือผลลัพธ์ของโปรแกรมนี้\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การตอบข้อสอบ HKICO จริงของบทที่ 4',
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
        done: { en: 'Your card matches what the code does.', th: 'ข้อที่เลือกตรงกับผลเมื่อรันโค้ด' },
        why: { en: 'You\'ll answer a real HKICO question from Module 4.', th: 'จะได้ตอบข้อสอบ HKICO จริงของบทที่ 4' },
      },
      hint: {
        en: 'listParam is a second name for mylist. For a list, does += change the same list or make a new one?',
        th: 'listParam เป็นอีกชื่อหนึ่งของ mylist สำหรับลิสต์ += แก้ลิสต์เดิมหรือสร้างลิสต์ใหม่',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '2', th: '2' },
            note: { en: 'len(mylist) counts the whole list, not only the two items added.', th: 'len(mylist) นับทั้งลิสต์ ไม่ใช่แค่ 2 ตัวที่เติมเข้าไป' },
          },
          {
            id: 'b',
            text: { en: '4', th: '4' },
            note: {
              en: 'That would be right for listParam = listParam + [0,1], which builds a new list. For a list, += changes the list itself.',
              th: 'แบบนั้นจะถูกถ้าเป็น listParam = listParam + [0,1] เพราะบรรทัดนี้สร้างลิสต์ใหม่ แต่สำหรับลิสต์ += แก้ตัวลิสต์เอง',
            },
          },
          { id: 'c', text: { en: '5', th: '5' }, note: { en: 'Check how many items [0, 1] has, and what += does with them.', th: 'ลองเช็กดูว่า [0, 1] มีสมาชิกกี่ตัว และ += ทำอะไรกับสมาชิกเหล่านั้น' } },
          {
            id: 'd',
            text: { en: '6', th: '6' },
            note: {
              en: 'listParam and mylist are the same list; += adds 0 and 1 to it, so mylist is [1, 2, 3, 4, 0, 1] and its length is 6.',
              th: 'listParam กับ mylist เป็นลิสต์เดียวกัน += เติม 0 และ 1 เข้าไป mylist จึงเป็น [1, 2, 3, 4, 0, 1] และยาว 6',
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
        en: 'HKICO Python sample question paper 0.1, question 5: the code and the 5 choices as printed.',
        th: 'ข้อสอบตัวอย่าง HKICO Python ชุด 0.1 ข้อ 5: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'Solve this question from a real HKICO paper.\nWhat is the output of the following displayPerson() function call\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to answer real HKICO questions from Module 4.',
        th: 'ลองทำข้อสอบ HKICO จริงข้อนี้\nWhat is the output of the following displayPerson() function call\nเรียก displayPerson() แบบนี้แล้วได้ผลลัพธ์อะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การตอบข้อสอบ HKICO จริงของบทที่ 4',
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
        why: { en: 'You\'ll answer a real HKICO question from Module 4.', th: 'จะได้ตอบข้อสอบ HKICO จริงของบทที่ 4' },
      },
      hint: {
        en: '*args only collects values sent without a name. This call sends name= and age=. Do those values have a name or not?',
        th: '*args เก็บเฉพาะค่าที่ส่งมาแบบไม่มีชื่อ แต่การเรียกนี้ส่ง name= และ age= มา ค่าพวกนี้มีชื่อกำกับหรือเปล่า',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'Emma\n25', th: 'Emma\n25' },
            note: {
              en: 'That is displayPerson("Emma", "25"), with positional arguments. Keyword arguments do not go into *args.',
              th: 'นั่นคือ displayPerson("Emma", "25") ที่ส่งตามตำแหน่ง อาร์กิวเมนต์แบบระบุชื่อไม่ได้เข้าไปใน *args',
            },
          },
          {
            id: 'b',
            text: { en: 'name\nage', th: 'name\nage' },
            note: {
              en: 'Those are the names in the call, not values that went into *args. Check: can *args take values that come with a name?',
              th: 'นั่นเป็นชื่อที่เขียนไว้ตอนเรียก ไม่ใช่ค่าที่เข้าไปอยู่ใน *args ลองเช็กดูว่า *args รับค่าที่มีชื่อกำกับได้ไหม',
            },
          },
          {
            id: 'c',
            text: { en: '25', th: '25' },
            note: { en: 'Check whether the body of the function can run with these arguments.', th: 'ลองเช็กดูว่าส่วนในของฟังก์ชันจะทำงานได้หรือไม่เมื่อส่งอาร์กิวเมนต์แบบนี้' },
          },
          {
            id: 'd',
            text: { en: 'TypeError', th: 'TypeError' },
            note: {
              en: '*args takes positional arguments only, so name="Emma" stops the call with TypeError: displayPerson() got an unexpected keyword argument \'name\'.',
              th: '*args รับเฉพาะอาร์กิวเมนต์ตามตำแหน่ง name="Emma" จึงทำให้การเรียกหยุดพร้อม TypeError: displayPerson() got an unexpected keyword argument \'name\'',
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
        en: 'HKICO Final Round 2019-2020 mock paper (Python), question 16: the code and the 5 choices as printed.',
        th: 'ข้อสอบจำลอง HKICO รอบชิงชนะเลิศ 2019-2020 (Python) ข้อ 16: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'Solve this question from a real HKICO paper.\nWhat is the value of (lambda a, b=3: a ** b)(3) ?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to answer real HKICO questions from Module 4.',
        th: 'ลองทำข้อสอบ HKICO จริงข้อนี้\nWhat is the value of (lambda a, b=3: a ** b)(3) ?\n(lambda a, b=3: a ** b)(3) มีค่าเท่าไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การตอบข้อสอบ HKICO จริงของบทที่ 4',
      },
      task: {
        chip: { en: 'Exam · question 3 of 5', th: 'ข้อสอบ · ข้อ 3 จาก 5' },
        look: 'blocks',
        goal: { en: 'Real HKICO question: what is its value?', th: 'ข้อสอบ HKICO จริง: โค้ดนี้มีค่าเท่าไร' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? A hint is free.', th: 'ติดอยู่ใช่ไหม ใช้คำใบ้ได้ฟรี' },
        ],
        done: { en: 'Your card matches the value it gives.', th: 'ข้อที่เลือกตรงกับค่าที่ได้' },
        why: { en: 'You\'ll answer a real HKICO question from Module 4.', th: 'จะได้ตอบข้อสอบ HKICO จริงของบทที่ 4' },
      },
      hint: {
        en: 'The lambda runs straight away, and one value goes in. Look at the names after lambda: which one gets the 3, and which one keeps its default?',
        th: 'lambda ทำงานทันทีและได้รับค่ามา 1 ค่า ดูชื่อที่อยู่หลัง lambda นะ ชื่อไหนได้ 3 และชื่อไหนใช้ค่าเริ่มต้น',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          { id: 'a', text: { en: '1', th: '1' }, note: { en: 'Check what value each parameter receives, and what ** does.', th: 'ลองเช็กดูว่าพารามิเตอร์แต่ละตัวได้ค่าอะไร และ ** ทำอะไร' } },
          { id: 'b', text: { en: '3', th: '3' }, note: { en: 'The lambda does not hand back a alone: it returns a ** b.', th: 'lambda ไม่ได้คืนค่า a ตัวเดียว แต่คืนค่า a ** b' } },
          {
            id: 'c',
            text: { en: '9', th: '9' },
            note: { en: 'That would be 3 ** 2. Check whether the call gives a value for b.', th: 'แบบนั้นจะเป็น 3 ** 2 ลองเช็กดูว่าการเรียกได้ส่งค่าให้ b หรือไม่' },
          },
          {
            id: 'd',
            text: { en: '27', th: '27' },
            note: { en: 'The 3 goes into a and b keeps its default 3, so a ** b = 3 ** 3 = 27.', th: '3 เข้าไปใน a และ b ใช้ค่าเริ่มต้น 3 ดังนั้น a ** b = 3 ** 3 = 27' },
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
        en: 'HKICO Final Round 2019-2020 mock paper (Python), question 17: the code and the 5 choices as printed.',
        th: 'ข้อสอบจำลอง HKICO รอบชิงชนะเลิศ 2019-2020 (Python) ข้อ 17: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'Solve this question from a real HKICO paper.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to answer real HKICO questions from Module 4.',
        th: 'ลองทำข้อสอบ HKICO จริงข้อนี้\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การตอบข้อสอบ HKICO จริงของบทที่ 4',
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
        why: { en: 'You\'ll answer a real HKICO question from Module 4.', th: 'จะได้ตอบข้อสอบ HKICO จริงของบทที่ 4' },
      },
      hint: {
        en: 'Work from the inside out: b(c) first, then a of that. What does b do with its argument?',
        th: 'ไล่จากข้างในออกมา: b(c) ก่อน แล้วจึง a ของผลนั้น b ทำอะไรกับอาร์กิวเมนต์ของตัวเอง',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          { id: 'a', text: { en: '2', th: '2' }, note: { en: 'a doubles its argument; it does not give back 2 alone.', th: 'a คูณ 2 ให้อาร์กิวเมนต์ ไม่ได้คืนค่า 2 ตัวเดียว' } },
          {
            id: 'b',
            text: { en: '6', th: '6' },
            note: { en: 'That is only the inside call. Check what is done with its result.', th: 'นั่นเป็นแค่การเรียกข้างใน ลองดูว่าโค้ดเอาผลลัพธ์นั้นไปทำอะไรต่อ' },
          },
          { id: 'c', text: { en: '12', th: '12' }, note: { en: 'b(3) calls a(3) = 6; then a(6) = 12.', th: 'b(3) เรียก a(3) = 6 จากนั้น a(6) = 12' } },
          { id: 'd', text: { en: '8', th: '8' }, note: { en: 'Nothing here adds. Check what operation each function performs.', th: 'ไม่มีการบวกในข้อนี้ ลองเช็กว่าแต่ละฟังก์ชันทำการคำนวณแบบไหน' } },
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
        en: 'HKICO Heat Round 2019-2020 mock paper (Python), question 5: the code and the 5 choices as printed. The paper gives the definition and asks for the value of recur(-14).',
        th: 'ข้อสอบจำลอง HKICO รอบแรก 2019-2020 (Python) ข้อ 5: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ ข้อสอบให้นิยามของฟังก์ชันและถามค่าของ recur(-14)',
      },
      prompt: {
        en: 'Solve this question from a real HKICO paper.\nFollowing is a definition of a recursive function, what is the value of recur(-14)?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to answer real HKICO questions from Module 4.',
        th: 'ลองทำข้อสอบ HKICO จริงข้อนี้\nFollowing is a definition of a recursive function, what is the value of recur(-14)?\nข้างล่างคือฟังก์ชันที่เรียกตัวเอง recur(-14) มีค่าเท่าไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การตอบข้อสอบ HKICO จริงของบทที่ 4',
      },
      task: {
        chip: { en: 'Exam · question 5 of 5', th: 'ข้อสอบ · ข้อ 5 จาก 5' },
        look: 'blocks',
        goal: { en: 'Real HKICO question: what is recur(-14)?', th: 'ข้อสอบ HKICO จริง: recur(-14) มีค่าเท่าไร' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? [Hint 1] is free.', th: 'ติดอยู่ใช่ไหม เปิด [คำใบ้ 1] ได้ฟรี' },
        ],
        done: { en: 'Your card matches the value it gives.', th: 'ข้อที่เลือกตรงกับค่าที่ได้' },
        why: { en: 'You\'ll answer a real HKICO question from Module 4.', th: 'จะได้ตอบข้อสอบ HKICO จริงของบทที่ 4' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'The recursive function never terminates', th: 'The recursive function never terminates (ฟังก์ชันเรียกตัวเองไปไม่มีวันหยุด)' },
            note: {
              en: 'Check the condition for negative numbers: does recur(-14) jump somewhere that terminates?',
              th: 'ลองดูเงื่อนไขสำหรับจำนวนลบ: recur(-14) กระโดดไปยังจุดที่ทำงานจนจบได้หรือไม่',
            },
          },
          {
            id: 'b',
            text: { en: '-1', th: '-1' },
            note: { en: 'recur(-14) does not count up to -1: i < 0 sends it straight to recur(5).', th: 'recur(-14) ไม่ได้นับขึ้นไปที่ -1 เพราะ i < 0 ส่งไปที่ recur(5) ทันที' },
          },
          {
            id: 'c',
            text: { en: '5', th: '5' },
            note: { en: 'recur(5) is not the end: check what happens when i > 0.', th: 'recur(5) ยังไม่จบ ลองเช็กดูว่าเมื่อ i > 0 จะเกิดอะไรขึ้นต่อ' },
          },
          {
            id: 'd',
            text: { en: '0', th: '0' },
            note: {
              en: 'recur(-14) → recur(5) → recur(4) → ... → recur(0). At 0 neither if is True, so return i gives 0, and every call hands that 0 back.',
              th: 'recur(-14) → recur(5) → recur(4) → ... → recur(0) ที่ 0 ไม่มี if ไหนเป็น True จึง return i ได้ 0 และทุกการเรียกส่ง 0 นั้นกลับมา',
            },
          },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
        ],
      },
    },
  ],
  hints: [
    {
      en: 'Follow the calls: which if is True for -14, and where does that lead? Then follow the new calls until neither if is True.',
      th: 'ไล่การเรียก: if ไหนเป็น True สำหรับ -14 และพาไปที่ไหน จากนั้นไล่การเรียกใหม่จนไม่มี if ไหนเป็น True',
      math: [{ en: 'i > 0 → recur(i - 1); i < 0 → recur(5); i == 0 → return i', th: 'i > 0 → recur(i - 1) และ i < 0 → recur(5) และ i == 0 → return i' }],
    },
    {
      en: 'Step by step:',
      th: 'ทีละขั้น:',
      math: [
        { en: 'recur(-14): i < 0 → recur(5)', th: 'recur(-14): i < 0 → recur(5)' },
        { en: 'recur(5) → recur(4) → recur(3) → recur(2) → recur(1) → recur(0)', th: 'recur(5) → recur(4) → recur(3) → recur(2) → recur(1) → recur(0)' },
        { en: 'recur(0): return 0, handed back by every call. Answer: D', th: 'recur(0): return 0 และทุกการเรียกส่งค่านี้กลับมา ตอบข้อ D' },
      ],
    },
  ],
  recap: {
    en: 'Exam habits for functions: return ends the call and a function with no return gives None; defaults fill only the arguments a call leaves out, and *args takes no keyword arguments; return x, y gives a tuple; assigning a name in a function makes it local; a list passed in is the same list (+= and append change it); a lambda returns its expression; follow recursion to its base case. In the real paper a wrong answer costs 1 point and a blank costs 0.',
    th: 'นิสัยในห้องสอบเรื่องฟังก์ชัน: return จบการเรียก และฟังก์ชันที่ไม่มี return ให้ None ค่าเริ่มต้นเติมเฉพาะอาร์กิวเมนต์ที่การเรียกไม่ได้ส่งมา และ *args ไม่รับอาร์กิวเมนต์แบบระบุชื่อ return x, y ให้ทูเพิล การกำหนดค่าให้ชื่อในฟังก์ชันทำให้เป็นตัวแปรภายใน ลิสต์ที่ส่งเข้าไปเป็นลิสต์เดียวกัน (+= และ append แก้ลิสต์นั้น) lambda คืนค่านิพจน์ของตัวเอง และไล่ recursion ไปจนถึงกรณีฐาน ในข้อสอบจริง ตอบผิดเสีย 1 คะแนน เว้นว่างได้ 0 คะแนน',
  },
  notePrompt: { en: 'Which function trap from module 4 do you most need to watch for?', th: 'กับดักเรื่องฟังก์ชันข้อไหนในบทที่ 4 ที่ต้องระวังมากที่สุด' },
  trap: {
    line: 5,
    code: 'return recur(5)',
    habit: null,
    trap: { en: 'Thinking the jump to recur(5) makes the calls go on for ever.', th: 'คิดว่าการกระโดดไปที่ recur(5) ทำให้การเรียกไม่มีวันจบ' },
    rule: {
      en: 'Follow every call to a base case: from 5 the calls count down to 0, where return i ends them.',
      th: 'ไล่ทุกการเรียกไปจนถึงกรณีฐาน: จาก 5 การเรียกนับลงจนถึง 0 แล้ว return i ก็จบการเรียก',
    },
  },
};
