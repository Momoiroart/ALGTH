// HKICO PY1 L5: Indexing and slicing (HKICO Python module 1, operators and strings; the Owner-approved plan of
// 19 Oct). Our own HKICO-style steps with 5 cards (A-E), fix and write code steps, and the challenge on
// HKICO Python Preliminary Round 2021-2022 sample paper (0.2), question 7 with its code and 5 choices as printed.
// Recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/hkico-py1-l5.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoPy1L5: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-py1-l5',
  module: 'hkico-py-operators',
  order: 5,
  time: 20,
  language: 'python',
  title: { en: 'Indexing and slicing', th: 'ดัชนีและการตัดข้อความ' },
  story: {
    en: 'Signal flags hang in a row on the Beacon mast, numbered from 0. Wun picks one flag, a run of flags, every second flag, and finally reads the row backwards.',
    th: 'ธงสัญญาณแขวนเรียงกันบนเสาประภาคาร เริ่มนับจาก 0 วุ้นเลือกธงหนึ่งผืน ธงหลายผืนติดกัน ธงเว้นผืน และสุดท้ายอ่านแถวธงย้อนกลับ',
  },
  steps: [
    {
      id: 'predict',
      phase: 'predict',
      program: 'predict',
      points: 0,
      prompt: {
        en: 'Read the code and guess what it prints. This one has no points.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if your guess was right.\nYou\'ll learn: how much you already know about indexing and slicing.',
        th: 'อ่านโค้ด แล้วลองทายว่าจอจะพิมพ์อะไร ข้อนี้ไม่คิดคะแนน\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: {learner} เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าทายถูกไหม\nสิ่งที่จะได้เรียนรู้: {learner} รู้เรื่องดัชนีและการตัดข้อความมากแค่ไหนแล้ว',
      },
      task: {
        chip: { en: 'Guess · indexing and slicing', th: 'ลองทาย · index และ slice' },
        look: 'blocks',
        goal: { en: 'What does this code print? Have a guess.', th: 'โค้ดนี้พิมพ์อะไร ลองทายดู' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'You picked 1 card and pressed [Check].', th: 'เลือก 1 ข้อและกด [ตรวจคำตอบ] แล้ว' },
        why: { en: 'You\'ll find out what you already know about indexing and slicing.', th: 'จะได้รู้ว่าตอนนี้รู้เรื่อง index และ slice แค่ไหนแล้ว' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'p n ytho', th: 'p n ytho' },
            note: { en: 'A slice stops before its end: 1:4 does not take position 4.', th: 'การตัดหยุดก่อนตำแหน่งปลาย 1:4 ไม่เอาตำแหน่ง 4' },
          },
          {
            id: 'b',
            text: { en: 'p n yth', th: 'p n yth' },
            note: { en: 'Position 0 is p, -1 is the last letter n, and 1:4 takes positions 1, 2, 3.', th: 'ตำแหน่ง 0 คือ p ตำแหน่ง -1 คือตัวสุดท้าย n และ 1:4 เอาตำแหน่ง 1, 2, 3' },
          },
          {
            id: 'c',
            text: { en: 'y n yth', th: 'y n yth' },
            note: { en: 'Counting starts at 0, so s[0] is the very first letter. Re-check the first value.', th: 'การนับเริ่มที่ 0 ดังนั้น s[0] คือตัวแรกสุด ลองตรวจค่าแรกอีกที' },
          },
          { id: 'd', text: { en: 'p o yth', th: 'p o yth' }, note: { en: '-1 is the very last letter, not the one before it.', th: '-1 คือตัวสุดท้ายสุด ไม่ใช่ตัวก่อนหน้านั้น' } },
          { id: 'e', text: { en: 'p n pyt', th: 'p n pyt' }, note: { en: '1:4 starts at position 1, the second letter.', th: '1:4 เริ่มที่ตำแหน่ง 1 คือตัวที่สอง' } },
        ],
      },
    },
    {
      id: 'slices',
      phase: 'learn',
      program: 'slices',
      runner: 'slices',
      points: 2,
      prompt: {
        en: 'Press \'Next line\' until the program finishes. Then tick the 2 true sentences.\nYou have: the program, its boxes, and 4 sentences.\nDone when: 2 sentences are ticked.\nCheck: press \'Check\' to see if both are right.\nYou\'ll learn: to follow code with indexing and slicing one line at a time.',
        th: 'กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ แล้วติ๊ก 2 ข้อที่ถูก\nสิ่งที่มีให้: โปรแกรม กล่องเก็บค่า และประโยค 4 ข้อ\nเสร็จเมื่อ: ติ๊กครบ 2 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกทั้ง 2 ข้อไหม\nสิ่งที่จะได้เรียนรู้: การไล่ดูโค้ดเรื่องดัชนีและการตัดข้อความทีละบรรทัด',
      },
      task: {
        chip: { en: 'Learn · slices', th: 'เรียนรู้ · slice' },
        look: 'next',
        goal: { en: 'Which 2 sentences about this program are true?', th: 'ประโยค 2 ข้อไหนที่ถูกกับโปรแกรมนี้' },
        steps: [
          { en: 'Press [Next line] until the end.', th: 'กด [บรรทัดถัดไป] จนจบ' },
          { en: 'Number the letters of COMPUTER from 0.', th: 'เขียนเลขกำกับ COMPUTER เริ่มจาก 0' },
          { en: 'Tick 2, then press [Check].', th: 'ติ๊ก 2 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your 2 ticks match what the program did.', th: '2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำ' },
        why: { en: 'You\'ll follow slices one line at a time.', th: 'จะได้ไล่ดูการ slice ทีละบรรทัด' },
      },
      hint: {
        en: 'Number the letters 0 to 7 under the word first.',
        th: 'เขียนเลข 0 ถึง 7 ใต้ตัวอักษรแต่ละตัวก่อน',
        math: [{ en: 's[a:b] takes a, a+1, …, b-1', th: 's[a:b] เอาตำแหน่ง a, a+1, …, b-1' }],
      },
      ask: {
        kind: 'choice',
        mode: 'true',
        many: true,
        count: 2,
        options: [
          { id: 'a', text: { en: 's[2:5] takes positions 2, 3 and 4.', th: 's[2:5] เอาตำแหน่ง 2, 3 และ 4' }, note: { en: 'M, P and U: MPU.', th: 'M, P และ U: MPU' } },
          { id: 'b', text: { en: 's[::-1] reads the text backwards.', th: 's[::-1] อ่านข้อความย้อนกลับ' }, note: { en: 'RETUPMOC.', th: 'RETUPMOC' } },
          {
            id: 'c',
            text: { en: 's[2:5] also takes position 5.', th: 's[2:5] เอาตำแหน่ง 5 ด้วย' },
            note: { en: 'The end is not taken: position 5 (T) is left out.', th: 'ตำแหน่งปลายไม่ถูกเอา ตำแหน่ง 5 (T) จึงไม่อยู่ในผล' },
          },
          {
            id: 'd',
            text: { en: 's[::3] takes every third letter, starting at position 3.', th: 's[::3] เอาทุกตัวที่สาม โดยเริ่มที่ตำแหน่ง 3' },
            note: { en: 'With no start it begins at 0: positions 0, 3, 6 → CPE.', th: 'ถ้าไม่ระบุจุดเริ่ม จะเริ่มที่ 0: ตำแหน่ง 0, 3, 6 → CPE' },
          },
        ],
      },
    },
    {
      id: 'step',
      phase: 'practise',
      program: 'step',
      points: 2,
      prompt: {
        en: 'Work out what the code prints.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses indexing and slicing.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: {learner} เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้ดัชนีและการตัดข้อความ',
      },
      task: {
        chip: { en: 'Practise · a slice with a step', th: 'ฝึก · slice แบบกระโดด' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll see how a step and a minus start work in a slice.', th: 'จะได้เห็นว่าการกระโดดและจุดเริ่มติดลบใน slice ทำงานยังไง' },
      },
      hint: {
        en: '1:7:2 starts at 1, jumps 2 each time, and stops before 7. -3: starts 3 from the end.',
        th: '1:7:2 เริ่มที่ 1 กระโดดทีละ 2 และหยุดก่อน 7 ส่วน -3: เริ่มที่ตำแหน่งที่ 3 นับจากท้าย',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          { id: 'a', text: { en: 'bdfh fgh', th: 'bdfh fgh' }, note: { en: 'Position 7 (h) is the end, and the end is not taken.', th: 'ตำแหน่ง 7 (h) คือปลาย และปลายไม่ถูกเอา' } },
          { id: 'b', text: { en: 'ace fgh', th: 'ace fgh' }, note: { en: 'That starts at 0. This slice starts at 1.', th: 'นั่นคือการเริ่มที่ 0 แต่การตัดนี้เริ่มที่ 1' } },
          { id: 'c', text: { en: 'bdf fg', th: 'bdf fg' }, note: { en: 'With no end, -3: goes to the last letter.', th: 'ถ้าไม่ระบุปลาย -3: ไปจนถึงตัวสุดท้าย' } },
          {
            id: 'd',
            text: { en: 'bdf fgh', th: 'bdf fgh' },
            note: { en: 'Positions 1, 3, 5 are b, d, f. -3: is the last three letters.', th: 'ตำแหน่ง 1, 3, 5 คือ b, d, f ส่วน -3: คือ 3 ตัวสุดท้าย' },
          },
          { id: 'e', text: { en: 'bdf gh', th: 'bdf gh' }, note: { en: '-3 counts 3 from the end. Re-check which letter sits at -3.', th: '-3 นับถอยมา 3 ตัวจากท้าย ลองตรวจว่าตัวไหนอยู่ที่ -3' } },
        ],
      },
    },
    {
      id: 'past',
      phase: 'practise',
      program: 'past',
      points: 2,
      prompt: {
        en: 'Work out what the code prints. A slice that runs past the end.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses indexing and slicing.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา การตัดที่เลยปลายข้อความ\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: {learner} เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้ดัชนีและการตัดข้อความ',
      },
      task: {
        chip: { en: 'Practise · past the end', th: 'ฝึก · เลยท้ายคำ' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'One slice runs past the end.', th: 'มี slice ที่เลยท้ายคำ' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll see what a slice past the end of a word gives.', th: 'จะได้รู้ว่า slice ที่เลยท้ายคำได้อะไรออกมา' },
      },
      hint: {
        en: 'A slice that goes past the end just stops at the end. A slice that starts past the end is empty.',
        th: 'การตัดที่เลยปลายจะหยุดที่ปลายเอง ส่วนการตัดที่เริ่มเลยปลายได้ข้อความว่าง',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'at!', th: 'at!' },
            note: { en: 's[1:10] stops at the end: at. s[5:] is empty. Then the !.', th: 's[1:10] หยุดที่ปลาย: at ส่วน s[5:] ว่างเปล่า แล้วต่อ !' },
          },
          { id: 'b', text: { en: 'cat!', th: 'cat!' }, note: { en: 's[1:10] starts at position 1, so c is left out.', th: 's[1:10] เริ่มที่ตำแหน่ง 1 จึงไม่มี c' } },
          { id: 'c', text: { en: 'at', th: 'at' }, note: { en: 'The "!" is still joined at the end.', th: '"!" ยังต่อท้ายอยู่เหมือนเดิม' } },
          { id: 'd', text: { en: 't!', th: 't!' }, note: { en: 'That starts one letter too late. Re-check which letter sits at position 1.', th: 'แบบนั้นเริ่มช้าไป 1 ตัว ลองตรวจว่าตัวไหนอยู่ที่ตำแหน่ง 1' } },
          {
            id: 'e',
            text: { en: 'Error', th: 'Error' },
            note: {
              en: 'Slices never go out of range. Only a single index such as s[5] stops with an IndexError.',
              th: 'การตัดไม่มีวันเกินขอบเขต มีแค่ดัชนีเดี่ยวอย่าง s[5] ที่หยุดพร้อม IndexError',
            },
          },
        ],
      },
    },
    {
      id: 'fix',
      phase: 'fix',
      points: 5,
      prompt: {
        en: 'Fix the program. It should do this: Read a word (at least 3 letters). Print its first 3 letters, a space, then its last 3 letters.\nYou have: a program that tries to do this but has more than one bug.\nDone when: you enter elephant and the screen shows ele ant.\nCheck: press \'Run\' first to see what goes wrong. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to find and fix bugs in code that uses indexing and slicing.',
        th: '{learner} ช่วยแก้โปรแกรมให้ทำงานแบบนี้: รับคำ (อย่างน้อย 3 ตัวอักษร) พิมพ์ 3 ตัวแรก ช่องว่าง แล้วตามด้วย 3 ตัวสุดท้าย\nสิ่งที่มีให้: โปรแกรมที่พยายามทำงานนี้ แต่มีบั๊ก (จุดที่เขียนผิด) มากกว่า 1 ที่\nเสร็จเมื่อ: ป้อน elephant แล้วจอขึ้น ele ant\nตรวจ: กด \'รัน\' ดูก่อนว่าผิดตรงไหน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การหาและแก้บั๊กในโค้ดที่ใช้ดัชนีและการตัดข้อความ',
      },
      task: {
        chip: { en: 'Fix · first and last letters', th: 'แก้บั๊ก · ตัวหน้าและตัวท้าย' },
        look: 'blocks',
        goal: { en: 'Print the first 3 letters, a space, then the last 3.', th: 'พิมพ์ 3 ตัวแรก เว้นวรรค แล้วพิมพ์ 3 ตัวท้าย' },
        steps: [
          { en: 'Press [Run] and enter elephant.', th: 'กด [รัน] แล้วป้อน elephant' },
          { en: 'Find and fix every bug.', th: 'หาและแก้บั๊กให้ครบทุกจุด' },
          { en: 'Press [Run] again, then [Check].', th: 'กด [รัน] อีกครั้ง แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Enter elephant: it shows ele ant.', th: 'ป้อน elephant จอขึ้น ele ant' },
        why: { en: 'You\'ll fix where a slice starts and stops.', th: 'จะได้แก้จุดเริ่มและจุดจบของ slice' },
      },
      hint: {
        en: 'Press \'Run\' with elephant: the screen shows le an. Where does the first letter sit, and does a slice take its end?',
        th: 'กด \'รัน\' ด้วย elephant จอขึ้น le an ตัวแรกอยู่ตำแหน่งไหน และการตัดเอาตำแหน่งปลายไหม',
        math: [{ en: 'first 3: positions 0, 1, 2; last 3: from -3 to the end', th: '3 ตัวแรก: ตำแหน่ง 0, 1, 2; 3 ตัวสุดท้าย: จาก -3 ถึงปลาย' }],
      },
      ask: {
        kind: 'code',
        mode: 'fix',
        showHow: 'partial',
        starter: 'w = input()\nprint(w[1:3], w[-3:-1])\n',
        visibleCases: [{ id: 'case-1', input: ['elephant'], expected: ['ele ant'] }],
        skeleton: 'w = input()\n# check: where does the first letter sit? where does the end go?\nprint(w[___:3], w[-3:___])\n',
        skeletonTh: 'w = input()\n# ตรวจดู: ตัวแรกอยู่ตำแหน่งไหน และปลายไปถึงไหน\nprint(w[___:3], w[-3:___])\n',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 5,
      prompt: {
        en: 'Write a program. Read a word. Print it backwards, then True if it reads the same both ways, else False.\nYou have: an editor with lines that start with #. They list the steps (these are notes, not code that runs).\nDone when: you enter level and the screen shows level True.\nCheck: press \'Run\' to try the example. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to write a program that uses indexing and slicing.',
        th: '{learner} ช่วยเขียนโปรแกรม รับคำ 1 คำ พิมพ์คำนั้นแบบย้อนกลับ แล้วตามด้วย True ถ้าอ่านจากหน้าไปหลังและหลังไปหน้าได้เหมือนกัน ถ้าไม่ใช่ให้พิมพ์ False\nสิ่งที่มีให้: ช่องเขียนโค้ดที่มีบรรทัดขึ้นต้นด้วย # บอกขั้นตอนไว้ให้ (บรรทัดพวกนี้เป็นโน้ต ไม่ทำงาน)\nเสร็จเมื่อ: ป้อน level แล้วจอขึ้น level True\nตรวจ: กด \'รัน\' ลองกับตัวอย่างก่อน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การเขียนโปรแกรมที่ใช้ดัชนีและการตัดข้อความ',
      },
      task: {
        chip: { en: 'Write · backwards', th: 'เขียนเอง · กลับหลัง' },
        look: 'blocks',
        goal: { en: 'Print the word backwards, then True if it reads the same.', th: 'พิมพ์คำกลับหลัง แล้วพิมพ์ True ถ้าอ่านได้เหมือนกัน' },
        steps: [
          { en: 'Follow the # notes in the editor.', th: 'ทำตามโน้ต # ในช่องเขียนโค้ด' },
          { en: 'Press [Run] and enter level.', th: 'กด [รัน] แล้วป้อน level' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Enter level: it shows level True.', th: 'ป้อน level จอขึ้น level True' },
        why: { en: 'You\'ll turn a word backwards with a slice and compare.', th: 'จะได้กลับคำด้วย slice แล้วเปรียบเทียบ' },
      },
      hint: { en: '[::-1] reverses a text. Compare the word with its reverse using ==.', th: '[::-1] กลับข้อความ แล้วเทียบคำกับคำที่กลับแล้วด้วย ==' },
      ask: {
        kind: 'code',
        mode: 'write',
        showHow: 'partial',
        starter: '# 1. Read the word\n\n# 2. Make it backwards\n\n# 3. Print the backwards word, then whether it is the same as the word\n',
        visibleCases: [{ id: 'case-1', input: ['level'], expected: ['level True'] }],
        skeleton: '# 1. Read the word\nw = input()\n# 2. Backwards\nr = w[___]\n# 3. The reverse, then: same?\nprint(r, w ___ r)\n',
        skeletonTh: '# 1. รับคำ\nw = input()\n# 2. กลับคำ\nr = w[___]\n# 3. คำที่กลับแล้ว ตามด้วย: เหมือนกันไหม\nprint(r, w ___ r)\n',
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      program: 'challenge',
      points: 5,
      source: {
        en: 'HKICO Python Preliminary Round 2021-2022 sample paper (0.2), question 7: the code and the 5 choices as printed.',
        th: 'ข้อสอบตัวอย่าง HKICO Python รอบคัดเลือก 2021-2022 (ชุด 0.2) ข้อ 7: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'Solve this challenge from a real HKICO paper. A slice with a start and a negative step.\nWhat is the output of the following code?\nYou have: the code, 5 answers to pick from, and \'Hint 1\' below if you get stuck.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to solve a real exam question on indexing and slicing.',
        th: 'ลองแก้โจทย์ท้าทายจากข้อสอบ HKICO จริงข้อนี้ การตัดที่มีจุดเริ่มและก้าวติดลบ\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด คำตอบให้เลือก 5 ข้อ และ \'คำใบ้ 1\' ด้านล่างถ้าติด\nเสร็จเมื่อ: {learner} เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การแก้ข้อสอบจริงเรื่องดัชนีและการตัดข้อความ',
      },
      task: {
        chip: { en: 'Challenge · a real HKICO question', th: 'ท้าทาย · ข้อสอบ HKICO จริง' },
        look: 'blocks',
        goal: { en: 'A real HKICO question: what does the code print?', th: 'ข้อสอบ HKICO จริง: โค้ดพิมพ์อะไรออกมา' },
        steps: [
          { en: 'Number the letters from 0, space too.', th: 'เขียนเลขกำกับจาก 0 นับช่องว่างด้วย' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? [Hint 1] is free.', th: 'ติดอยู่ใช่ไหม เปิด [คำใบ้ 1] ได้ฟรี' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll solve a real exam question on a backwards slice.', th: 'จะได้แก้ข้อสอบจริงเรื่อง slice แบบถอยหลัง' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'Jam', th: 'Jam' },
            note: {
              en: 'That reads forwards. A step of -1 reads backwards: re-check where it starts.',
              th: 'แบบนั้นอ่านไปข้างหน้า แต่ก้าว -1 อ่านย้อนกลับ ลองตรวจว่าเริ่มที่ตำแหน่งไหน',
            },
          },
          {
            id: 'b',
            text: { en: 'dno', th: 'dno' },
            note: {
              en: 'That is the last three letters backwards, [:-4:-1]. This slice starts at position 2.',
              th: 'นั่นคือ 3 ตัวสุดท้ายแบบย้อนกลับ [:-4:-1] แต่การตัดนี้เริ่มที่ตำแหน่ง 2',
            },
          },
          {
            id: 'c',
            text: { en: 'maJ', th: 'maJ' },
            note: {
              en: 'Start at position 2 (m) and step back: m, a, J. With no end, it runs to the start.',
              th: 'เริ่มที่ตำแหน่ง 2 (m) แล้วก้าวถอยหลัง: m, a, J เมื่อไม่ระบุปลาย จะไปจนถึงต้นข้อความ',
            },
          },
          {
            id: 'd',
            text: { en: 'dnoB semaJ', th: 'dnoB semaJ' },
            note: { en: 'That is the whole text backwards, [::-1]. The 2 makes it start at position 2.', th: 'นั่นคือข้อความทั้งหมดแบบย้อนกลับ [::-1] แต่เลข 2 ทำให้เริ่มที่ตำแหน่ง 2' },
          },
          {
            id: 'e',
            text: { en: 'Bon', th: 'Bon' },
            note: { en: 'Bon is at positions 6 to 8. This slice starts at position 2 and goes back.', th: 'Bon อยู่ที่ตำแหน่ง 6 ถึง 8 แต่การตัดนี้เริ่มที่ตำแหน่ง 2 แล้วถอยหลัง' },
          },
        ],
      },
    },
  ],
  hints: [
    {
      en: 'Number the letters from 0. A step of -1 walks backwards from the start position.',
      th: 'ใส่เลขตำแหน่งให้ตัวอักษรเริ่มจาก 0 ก้าว -1 คือเดินถอยหลังจากตำแหน่งเริ่ม',
      math: [{ en: 's[i::-1] takes i, i-1, …, 0', th: 's[i::-1] เอาตำแหน่ง i, i-1, …, 0' }],
    },
    {
      en: 'Letter by letter:',
      th: 'ทีละตัว:',
      math: [{ en: 'J=0, a=1, m=2', th: 'J=0, a=1, m=2' }, { en: 'from 2 back to 0: m, a, J', th: 'จาก 2 ถอยไปถึง 0: m, a, J' }, { en: 'maJ. Answer: C', th: 'maJ ตอบข้อ C' }],
    },
  ],
  recap: {
    en: 'Positions start at 0, and -1 is the last. s[a:b] takes a up to b - 1; s[a:b:step] jumps by step; leave a part out and it runs to the end (or the start). s[::-1] reverses, and s[i::-1] walks back from i. A slice past the end is fine; a single index past the end is an IndexError.',
    th: 'ตำแหน่งเริ่มที่ 0 และ -1 คือตัวสุดท้าย s[a:b] เอาตำแหน่ง a ถึง b - 1 ส่วน s[a:b:step] กระโดดทีละ step ถ้าไม่ระบุส่วนไหน จะไปจนสุดปลาย (หรือสุดต้น) s[::-1] กลับข้อความ และ s[i::-1] เดินถอยจาก i การตัดที่เลยปลายไม่เป็นไร แต่ดัชนีเดี่ยวที่เลยปลายจะเกิด IndexError',
  },
  notePrompt: { en: 'How do you read a slice with a negative step?', th: 'อ่านการตัดที่ก้าวติดลบอย่างไร' },
  trap: {
    line: 2,
    code: 'print(var[2::-1])',
    habit: null,
    trap: { en: 'Reading [2::-1] as "the first 3 letters" (Jam) or as the whole text backwards.', th: 'อ่าน [2::-1] เป็น "3 ตัวแรก" (Jam) หรืออ่านเป็นข้อความทั้งหมดแบบย้อนกลับ' },
    rule: {
      en: 'With a negative step the slice starts at the given position and walks back to the start: positions 2, 1, 0.',
      th: 'เมื่อก้าวติดลบ การตัดเริ่มที่ตำแหน่งที่กำหนด แล้วเดินถอยไปจนถึงต้นข้อความ: ตำแหน่ง 2, 1, 0',
    },
  },
};
