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
    en: 'Exam day at the Beacon. Five real HKICO questions on loops, each with five cards A to E.',
    th: 'วันสอบที่ประภาคาร ข้อสอบ HKICO จริง 5 ข้อ เรื่องลูป แต่ละข้อมีตัวเลือก A ถึง E',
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
        en: 'From a real HKICO paper! Which of the following is the output of the program below? Pick 1, then press \'Check\'.',
        th: 'จากข้อสอบ HKICO จริง! Which of the following is the output of the program below? {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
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
          { id: 'b', text: { en: '1\n2\n3\n4', th: '1\n2\n3\n4' }, note: { en: 'range(4) starts at 0 and stops before 4.', th: 'range(4) เริ่มที่ 0 และหยุดก่อน 4' } },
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
          { id: 'e', text: { en: 'None of the above', th: 'None of the above' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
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
        en: 'From a real HKICO paper! The value of sum([a * 2 for a in range(10) if a % 2 == 0]) is? Pick 1, then press \'Check\'.',
        th: 'จากข้อสอบ HKICO จริง! The value of sum([a * 2 for a in range(10) if a % 2 == 0]) is? {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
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
              en: 'Too small: the even a are 0, 2, 4, 6, 8, and doubled they add up to 0 + 4 + 8 + 12 + 16 = 40.',
              th: 'น้อยเกินไป a ที่เป็นเลขคู่คือ 0, 2, 4, 6, 8 คูณ 2 แล้วรวมกันได้ 0 + 4 + 8 + 12 + 16 = 40',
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
            note: { en: 'That is range(11), which includes 10. range(10) stops at 9.', th: 'นั่นคือ range(11) ซึ่งมี 10 ด้วย แต่ range(10) หยุดที่ 9' },
          },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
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
        en: 'From a real HKICO paper! What is the 5th expected output? Pick 1, then press \'Check\'.',
        th: 'จากข้อสอบ HKICO จริง! What is the 5th expected output? {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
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
              en: 'Line 5 is in the second round (x = \'B\'), and Python prints strings in a list with quotes.',
              th: 'บรรทัดที่ 5 อยู่ในรอบที่สอง (x = \'B\') และ Python พิมพ์ข้อความในลิสต์พร้อมเครื่องหมายคำพูด',
            },
          },
          {
            id: 'b',
            text: { en: '[‘A’ , ‘F’]', th: '[‘A’ , ‘F’]' },
            note: {
              en: '[\'A\', \'F\'] is line 3, the end of the first round. Line 5 is in the second round, x = \'B\'.',
              th: '[\'A\', \'F\'] คือบรรทัดที่ 3 ซึ่งเป็นท้ายรอบแรก บรรทัดที่ 5 อยู่ในรอบที่สอง x = \'B\'',
            },
          },
          {
            id: 'c',
            text: { en: '[B , E]', th: '[B , E]' },
            note: {
              en: 'The right pair, but print shows the strings in a list with quotes: [\'B\', \'E\'].',
              th: 'คู่ถูกแล้ว แต่ print แสดงข้อความในลิสต์พร้อมเครื่องหมายคำพูด: [\'B\', \'E\']',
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
            text: { en: 'None of the above', th: 'None of the above' },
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
        en: 'From a real HKICO paper! Which of the following is the output of the program below? Pick 1, then press \'Check\'.',
        th: 'จากข้อสอบ HKICO จริง! Which of the following is the output of the program below? {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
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
            note: { en: 'print(i) comes before i+=1, so 2 is printed before i becomes 3.', th: 'print(i) อยู่ก่อน i+=1 จึงพิมพ์ 2 ก่อนที่ i จะเป็น 3' },
          },
          {
            id: 'b',
            text: { en: '0\n1\n2', th: '0\n1\n2' },
            note: {
              en: 'i = 0, 1, 2 are printed; then i becomes 3 and break ends the loop, which also skips the else, so no 0 is printed.',
              th: 'พิมพ์ i = 0, 1, 2 แล้ว i เป็น 3 และ break จบลูป ซึ่งข้าม else ด้วย จึงไม่พิมพ์ 0',
            },
          },
          {
            id: 'c',
            text: { en: '0\n1\n2\n0', th: '0\n1\n2\n0' },
            note: {
              en: 'The else runs only when i<5 becomes False. Here break ends the loop, so the else is skipped.',
              th: 'else ทำงานเฉพาะเมื่อ i<5 เป็น False แต่ข้อนี้ break จบลูป else จึงถูกข้าม',
            },
          },
          {
            id: 'd',
            text: { en: '0\n1\n2\n3\n0', th: '0\n1\n2\n3\n0' },
            note: { en: 'break runs as soon as i becomes 3, before 3 can be printed, and it skips the else.', th: 'break ทำงานทันทีที่ i เป็น 3 ก่อนจะได้พิมพ์ 3 และข้าม else ด้วย' },
          },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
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
        en: 'From a real HKICO paper! Which of the following will be printed after the execution of the script if break is replaced by continue? Pick 1, then press \'Check\'.',
        th: 'จากข้อสอบ HKICO จริง! Which of the following will be printed after the execution of the script if break is replaced by continue? {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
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
            note: { en: 'The a is still skipped by the second continue, and the loop goes on past the i.', th: 'a ยังถูก continue ตัวที่สองข้ามไป และลูปทำต่อเลย i ไป' },
          },
          {
            id: 'c',
            text: { en: 'ting', th: 'ting' },
            note: { en: 'Only i and a are skipped; t, l, k, n and g are all added.', th: 'มีแค่ i และ a ที่ถูกข้าม ส่วน t, l, k, n และ g ถูกเพิ่มทั้งหมด' },
          },
          {
            id: 'd',
            text: { en: 'tlkng', th: 'tlkng' },
            note: {
              en: 'With continue at the i, only i and a are skipped: t, l, k, n, g are added, so short gives tlkng.',
              th: 'เมื่อเป็น continue ที่ i จะข้ามแค่ i และ a: t, l, k, n, g ถูกเพิ่ม short จึงให้ tlkng',
            },
          },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
        ],
      },
    },
  ],
  hints: [
    {
      en: 'Now both ifs only skip a letter, and the loop always reaches the end of the word. Which letters of talking are skipped?',
      th: 'ตอนนี้ if ทั้งสองแค่ข้ามตัวอักษร และลูปไปถึงท้ายคำเสมอ ตัวอักษรไหนของ talking ที่ถูกข้าม',
      math: [{ en: 'talking = t, a, l, k, i, n, g', th: 'talking = t, a, l, k, i, n, g' }],
    },
    {
      en: 'Letter by letter:',
      th: 'ทีละตัวอักษร:',
      math: [
        { en: 'a and i → continue: skipped', th: 'a และ i → continue: ข้าม' },
        { en: 't, l, k, n, g → added in order', th: 't, l, k, n, g → ถูกเพิ่มตามลำดับ' },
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
