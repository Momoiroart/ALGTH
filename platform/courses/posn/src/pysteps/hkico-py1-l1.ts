// HKICO PY1 L1: Division, remainder and power (HKICO Python module 1, operators and strings; the Owner-approved plan of
// 19 Oct). Our own HKICO-style steps with 5 cards (A-E), fix and write code steps, and the challenge on
// HKICO Final Round 2024-2025 (Python), question 18 with its code and 5 choices as printed.
// Recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/hkico-py1-l1.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoPy1L1: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-py1-l1',
  module: 'hkico-py-operators',
  order: 1,
  time: 20,
  language: 'python',
  title: { en: 'Division, remainder and power', th: 'การหาร เศษ และการยกกำลัง' },
  story: {
    en: 'Wun is training for the HKICO paper at the Beacon. Today the keeper\'s lamp counts in three ways: / shares out exactly, // counts whole groups, and % keeps what is left.',
    th: 'วุ้นฝึกทำข้อสอบ HKICO ที่ประภาคาร วันนี้ตะเกียงของผู้ดูแลนับได้ 3 แบบ: / แบ่งได้ละเอียดเป๊ะ // นับกลุ่มเต็ม และ % เก็บเศษที่เหลือ',
  },
  steps: [
    {
      id: 'predict',
      phase: 'predict',
      program: 'predict',
      points: 0,
      prompt: {
        en: 'Read the code and guess what it prints. This one has no points.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if your guess was right.\nYou\'ll learn: how much you already know about division, remainder and power.',
        th: 'อ่านโค้ด แล้วลองทายว่าจอจะพิมพ์อะไร ข้อนี้ไม่คิดคะแนน\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: {learner} เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าทายถูกไหม\nสิ่งที่จะได้เรียนรู้: {learner} รู้เรื่องการหาร เศษ และการยกกำลังมากแค่ไหนแล้ว',
      },
      task: {
        chip: { en: 'Guess · /, // and %', th: 'ลองทาย · /, // และ %' },
        look: 'blocks',
        goal: { en: 'What does this code print? Have a guess.', th: 'โค้ดนี้พิมพ์อะไร ลองทายดู' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'You picked 1 card and pressed [Check].', th: 'เลือก 1 ข้อและกด [ตรวจคำตอบ] แล้ว' },
        why: { en: 'You\'ll find out what you already know about /, // and %.', th: 'จะได้รู้ว่าตอนนี้รู้เรื่อง /, // และ % แค่ไหนแล้ว' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '3 3 1', th: '3 3 1' },
            note: { en: 'In Python 3, / always gives a float, even when both numbers are whole. Re-check the first value.', th: 'ใน Python 3 เครื่องหมาย / ให้ผลเป็นทศนิยมเสมอ แม้ทั้งสองตัวเป็นจำนวนเต็ม ลองตรวจค่าแรกอีกที' },
          },
          {
            id: 'b',
            text: { en: '3.5 3.5 1', th: '3.5 3.5 1' },
            note: { en: '// is floor division: it keeps only the whole part. Re-check the middle value.', th: '// คือการหารปัดลง เก็บแค่ส่วนจำนวนเต็ม ลองตรวจค่าตรงกลางอีกที' },
          },
          {
            id: 'c',
            text: { en: '3.5 3 1', th: '3.5 3 1' },
            note: { en: '/ gives 3.5 (always a float), // keeps the whole groups (3), % the remainder (1).', th: '/ ได้ 3.5 (ได้ทศนิยมเสมอ) // เก็บจำนวนกลุ่มเต็ม (3) และ % เก็บเศษ (1)' },
          },
          {
            id: 'd',
            text: { en: '3.5 3 0.5', th: '3.5 3 0.5' },
            note: { en: '% gives what is left after the whole groups, as a whole number, not a decimal part.', th: '% ให้เศษที่เหลือหลังแบ่งกลุ่มเต็มแล้ว เป็นจำนวนเต็ม ไม่ใช่ส่วนทศนิยม' },
          },
          { id: 'e', text: { en: '3 4 1', th: '3 4 1' }, note: { en: 'That rounds 7 // 2 up. // always rounds down.', th: 'แบบนั้นปัด 7 // 2 ขึ้น แต่ // ปัดลงเสมอ' } },
        ],
      },
    },
    {
      id: 'groups',
      phase: 'learn',
      program: 'groups',
      runner: 'groups',
      points: 2,
      prompt: {
        en: 'Press \'Next line\' until the program finishes. Then tick the 2 true sentences.\nYou have: the program, its boxes, and 4 sentences.\nDone when: 2 sentences are ticked.\nCheck: press \'Check\' to see if both are right.\nYou\'ll learn: to follow code with division, remainder and power one line at a time.',
        th: 'กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ แล้วติ๊ก 2 ข้อที่ถูก\nสิ่งที่มีให้: โปรแกรม กล่องเก็บค่า และประโยค 4 ข้อ\nเสร็จเมื่อ: ติ๊กครบ 2 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกทั้ง 2 ข้อไหม\nสิ่งที่จะได้เรียนรู้: การไล่ดูโค้ดเรื่องการหาร เศษ และการยกกำลังทีละบรรทัด',
      },
      task: {
        chip: { en: 'Learn · // and %', th: 'เรียนรู้ · // และ %' },
        look: 'next',
        goal: { en: 'Which 2 sentences about this program are true?', th: 'ประโยค 2 ข้อไหนที่ถูกกับโปรแกรมนี้' },
        steps: [
          { en: 'Press [Next line] until the end.', th: 'กด [บรรทัดถัดไป] จนจบ' },
          { en: 'Watch q and r in the boxes.', th: 'ดูค่า q และ r ในกล่อง' },
          { en: 'Tick 2, then press [Check].', th: 'ติ๊ก 2 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your 2 ticks match what the program did.', th: '2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำ' },
        why: { en: 'You\'ll follow // and % one line at a time.', th: 'จะได้ไล่ดู // และ % ทีละบรรทัด' },
      },
      hint: {
        en: 'Write 17 as 5 × something + something smaller than 5.',
        th: 'เขียน 17 ให้อยู่ในรูป 5 × บางจำนวน + จำนวนที่น้อยกว่า 5',
        math: [{ en: 'a = b × (a // b) + a % b', th: 'a = b × (a // b) + a % b' }],
      },
      ask: {
        kind: 'choice',
        mode: 'true',
        many: true,
        count: 2,
        options: [
          {
            id: 'a',
            text: { en: 'q * b + r gives back a.', th: 'q * b + r ได้ค่า a กลับมา' },
            note: { en: '3 × 5 + 2 = 17: whole groups times the size, plus the rest.', th: '3 × 5 + 2 = 17: จำนวนกลุ่มคูณขนาดกลุ่ม แล้วบวกเศษ' },
          },
          {
            id: 'b',
            text: { en: 'a / b would print 3.', th: 'ถ้าใช้ a / b จะพิมพ์ 3' },
            note: { en: '/ keeps the decimal part: 17 / 5 is 3.4.', th: '/ เก็บส่วนทศนิยมไว้ 17 / 5 ได้ 3.4' },
          },
          { id: 'c', text: { en: '% gives the remainder, 2.', th: '% ให้เศษ คือ 2' }, note: { en: '17 = 5 × 3 + 2, so 17 % 5 is 2.', th: '17 = 5 × 3 + 2 ดังนั้น 17 % 5 ได้ 2' } },
          { id: 'd', text: { en: 'a // b would print 3.4.', th: 'a // b จะพิมพ์ 3.4' }, note: { en: '// keeps only the whole groups: 3.', th: '// เก็บแค่จำนวนกลุ่มเต็ม คือ 3' } },
        ],
      },
    },
    {
      id: 'order',
      phase: 'practise',
      program: 'order',
      points: 2,
      prompt: {
        en: 'Work out what the code prints.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses division, remainder and power.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: {learner} เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้การหาร เศษ และการยกกำลัง',
      },
      task: {
        chip: { en: 'Practise · which sign goes first', th: 'ฝึก · เครื่องหมายไหนทำก่อน' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'Work it out one sign at a time.', th: 'คิดทีละเครื่องหมาย' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll see which sign Python works out first.', th: 'จะได้รู้ว่า Python คิดเครื่องหมายไหนก่อน' },
      },
      hint: {
        en: 'Do ** first, then * and // from left to right, then +.',
        th: 'ทำ ** ก่อน แล้วทำ * กับ // จากซ้ายไปขวา แล้วจึงบวก',
        math: [{ en: '** before * / // %, and those before + -', th: '** มาก่อน * / // % และกลุ่มนี้มาก่อน + -' }],
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '16', th: '16' },
            note: {
              en: 'That is (2 + 3) * 4 ** 2 // 5: the + was done first. Without brackets, + comes last.',
              th: 'นั่นคือผลของ (2 + 3) * 4 ** 2 // 5 ที่ทำ + ก่อน ถ้าไม่มีวงเล็บ + ทำทีหลังสุด',
            },
          },
          { id: 'b', text: { en: '11.6', th: '11.6' }, note: { en: 'That is what / would give. // throws the decimal part away.', th: 'นั่นคือผลของ / แต่ // ทิ้งส่วนทศนิยม' } },
          {
            id: 'c',
            text: { en: '39', th: '39' },
            note: { en: 'That is (2 + 3 * 4) ** 2 // 5: ** binds only to the 4 next to it.', th: 'นั่นคือผลของ (2 + 3 * 4) ** 2 // 5 แต่ ** จับแค่เลข 4 ที่อยู่ติดกัน' },
          },
          {
            id: 'd',
            text: { en: '30', th: '30' },
            note: {
              en: 'That is 2 + (3 * 4) ** 2 // 5: ** comes before *, so it squares only the 4.',
              th: 'นั่นคือผลของ 2 + (3 * 4) ** 2 // 5 แต่ ** มาก่อน * จึงยกกำลังแค่เลข 4',
            },
          },
          { id: 'e', text: { en: '11', th: '11' }, note: { en: '4 ** 2 = 16, 3 * 16 = 48, 48 // 5 = 9, 2 + 9 = 11.', th: '4 ** 2 = 16, 3 * 16 = 48, 48 // 5 = 9, 2 + 9 = 11' } },
        ],
      },
    },
    {
      id: 'negative',
      phase: 'practise',
      program: 'negative',
      points: 2,
      prompt: {
        en: 'Work out what the code prints. Careful with the minus signs.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses division, remainder and power.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา ระวังเครื่องหมายลบ\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: {learner} เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้การหาร เศษ และการยกกำลัง',
      },
      task: {
        chip: { en: 'Practise · minus signs', th: 'ฝึก · เลขติดลบ' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'Watch out for the minus signs.', th: 'ระวังเครื่องหมายลบ' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll see how //, % and ** work with negative numbers.', th: 'จะได้เห็นว่า //, % และ ** ทำงานกับเลขติดลบยังไง' },
      },
      hint: {
        en: '// rounds down, towards the smaller number. ** is done before the minus in front of 2.',
        th: '// ปัดลงไปทางจำนวนที่น้อยกว่า และ ** ทำก่อนเครื่องหมายลบหน้าเลข 2',
        math: [{ en: '-7 = 2 × (-7 // 2) + (-7 % 2)', th: '-7 = 2 × (-7 // 2) + (-7 % 2)' }, { en: '-2 ** 2 = -(2 ** 2)', th: '-2 ** 2 = -(2 ** 2)' }],
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '-3 -1 4', th: '-3 -1 4' },
            note: {
              en: 'That is cutting towards 0 and squaring -2. Python\'s // rounds down, and ** comes before the minus.',
              th: 'นั่นคือการตัดเข้าหา 0 และยกกำลัง -2 แต่ // ของ Python ปัดลง และ ** ทำก่อนเครื่องหมายลบ',
            },
          },
          {
            id: 'b',
            text: { en: '-4 1 -4', th: '-4 1 -4' },
            note: { en: '-3.5 rounds down to -4; then -7 = 2 × (-4) + 1; and -2 ** 2 is -(2 ** 2).', th: '-3.5 ปัดลงเป็น -4 แล้ว -7 = 2 × (-4) + 1 และ -2 ** 2 คือ -(2 ** 2)' },
          },
          {
            id: 'c',
            text: { en: '-4 1 4', th: '-4 1 4' },
            note: {
              en: 'That squares (-2) as a whole. Without brackets, the minus comes after **: re-check the last value.',
              th: 'แบบนั้นยกกำลัง (-2) ทั้งก้อน แต่ถ้าไม่มีวงเล็บ เครื่องหมายลบทำหลัง ** ลองตรวจค่าสุดท้ายอีกที',
            },
          },
          { id: 'd', text: { en: '-3 1 -4', th: '-3 1 -4' }, note: { en: 'That cuts -3.5 towards 0. Python\'s // rounds down, towards the smaller number.', th: 'แบบนั้นตัด -3.5 เข้าหา 0 แต่ // ของ Python ปัดลงไปทางจำนวนที่น้อยกว่า' } },
          {
            id: 'e',
            text: { en: '-4 -1 -4', th: '-4 -1 -4' },
            note: { en: 'With a positive number after %, the remainder is never negative. Re-check the middle value.', th: 'เมื่อตัวหารหลัง % เป็นบวก เศษจะไม่ติดลบ ลองตรวจค่าตรงกลางอีกที' },
          },
        ],
      },
    },
    {
      id: 'fix',
      phase: 'fix',
      points: 5,
      prompt: {
        en: 'Fix the program. It should do this: The Beacon clock counts minutes. Read m (a whole number, 0 or more). Print the hours and the minutes left over, as two whole numbers.\nYou have: a program that tries to do this but has more than one bug.\nDone when: you enter 135 and the screen shows 2 15.\nCheck: press \'Run\' first to see what goes wrong. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to find and fix bugs in code that uses division, remainder and power.',
        th: '{learner} ช่วยแก้โปรแกรมให้ทำงานแบบนี้: นาฬิกาประภาคารนับเป็นนาที รับค่า m (จำนวนเต็ม ตั้งแต่ 0 ขึ้นไป) แล้วพิมพ์จำนวนชั่วโมง และนาทีที่เหลือ เป็นจำนวนเต็ม 2 ค่า\nสิ่งที่มีให้: โปรแกรมที่พยายามทำงานนี้ แต่มีบั๊ก (จุดที่เขียนผิด) มากกว่า 1 ที่\nเสร็จเมื่อ: ป้อน 135 แล้วจอขึ้น 2 15\nตรวจ: กด \'รัน\' ดูก่อนว่าผิดตรงไหน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การหาและแก้บั๊กในโค้ดที่ใช้การหาร เศษ และการยกกำลัง',
      },
      task: {
        chip: { en: 'Fix · hours and minutes', th: 'แก้บั๊ก · ชั่วโมงกับนาที' },
        look: 'blocks',
        goal: { en: 'Print the hours and the minutes left in m minutes.', th: 'พิมพ์ชั่วโมง และนาทีที่เหลือจาก m นาที' },
        steps: [
          { en: 'Press [Run] and enter 135.', th: 'กด [รัน] แล้วป้อน 135' },
          { en: 'Find and fix every bug.', th: 'หาและแก้บั๊กให้ครบทุกจุด' },
          { en: 'Press [Run] again, then [Check].', th: 'กด [รัน] อีกครั้ง แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Enter 135: it shows 2 15.', th: 'ป้อน 135 แล้วจอขึ้น 2 15' },
        why: { en: 'You\'ll find and fix bugs in code with // and %.', th: 'จะได้หาและแก้บั๊กในโค้ดที่ใช้ // และ %' },
      },
      hint: {
        en: 'Press \'Run\' with 135: the screen shows 2.25 2. Which sign gives whole hours, and which gives what is left?',
        th: 'กด \'รัน\' ด้วย 135 จอขึ้น 2.25 2 เครื่องหมายไหนให้ชั่วโมงเต็ม และเครื่องหมายไหนให้ส่วนที่เหลือ',
        math: [{ en: 'whole hours: m // 60; left over: m % 60', th: 'ชั่วโมงเต็ม: m // 60 ส่วนที่เหลือ: m % 60' }],
      },
      ask: {
        kind: 'code',
        mode: 'fix',
        starter: 'm = int(input())\nh = m / 60\nr = m // 60\nprint(h, r)\n',
        visibleCases: [{ id: 'case-1', input: ['135'], expected: ['2 15'] }],
        skeleton: 'm = int(input())\n# whole hours: which sign drops the decimal part?\nh = m ___ 60\n# minutes left over: which sign keeps the rest?\nr = m ___ 60\nprint(h, r)\n',
        skeletonTh: 'm = int(input())\n# ชั่วโมงเต็ม: เครื่องหมายไหนทิ้งส่วนทศนิยม\nh = m ___ 60\n# นาทีที่เหลือ: เครื่องหมายไหนเก็บเศษไว้\nr = m ___ 60\nprint(h, r)\n',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 5,
      prompt: {
        en: 'Write a program. Read a whole number from 0 to 999. Print the sum of its digits.\nYou have: an editor with lines that start with #. They list the steps (these are notes, not code that runs).\nDone when: you enter 472 and the screen shows 13.\nCheck: press \'Run\' to try the example. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to write a program that uses division, remainder and power.',
        th: '{learner} ช่วยเขียนโปรแกรม รับจำนวนเต็มตั้งแต่ 0 ถึง 999 แล้วพิมพ์ผลบวกของเลขโดดทุกหลัก\nสิ่งที่มีให้: ช่องเขียนโค้ดที่มีบรรทัดขึ้นต้นด้วย # บอกขั้นตอนไว้ให้ (บรรทัดพวกนี้เป็นโน้ต ไม่ทำงาน)\nเสร็จเมื่อ: ป้อน 472 แล้วจอขึ้น 13\nตรวจ: กด \'รัน\' ลองกับตัวอย่างก่อน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การเขียนโปรแกรมที่ใช้การหาร เศษ และการยกกำลัง',
      },
      task: {
        chip: { en: 'Write · add the digits', th: 'เขียนเอง · บวกเลขโดด' },
        look: 'blocks',
        goal: { en: 'Print the digit sum of a number from 0 to 999.', th: 'พิมพ์ผลบวกเลขโดดของจำนวน 0 ถึง 999' },
        steps: [
          { en: 'Follow the # notes in the editor.', th: 'ทำตามโน้ต # ในช่องเขียนโค้ด' },
          { en: 'Press [Run] and enter 472.', th: 'กด [รัน] แล้วป้อน 472' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Enter 472: it shows 13.', th: 'ป้อน 472 แล้วจอขึ้น 13' },
        why: { en: 'You\'ll pull the digits out of a number with // and %.', th: 'จะได้แยกเลขโดดออกจากจำนวนด้วย // และ %' },
      },
      hint: {
        en: '// 100 gives the hundreds digit, % 10 the units digit. For the tens: drop the units first, then keep the last digit.',
        th: '// 100 ได้เลขหลักร้อย % 10 ได้เลขหลักหน่วย ส่วนหลักสิบ: ตัดหลักหน่วยทิ้งก่อน แล้วเก็บเลขหลักสุดท้าย',
        math: [{ en: 'tens digit: n // 10 % 10', th: 'เลขหลักสิบ: n // 10 % 10' }],
      },
      ask: {
        kind: 'code',
        mode: 'write',
        starter: '# 1. Read the number\n\n# 2. Find the hundreds, tens and units digits\n\n# 3. Print their sum\n',
        visibleCases: [{ id: 'case-1', input: ['472'], expected: ['13'] }],
        skeleton: '# 1. Read the number\nn = int(input())\n# 2. The three digits\na = n ___ 100\nb = n // 10 ___ 10\nc = n ___ 10\n# 3. Their sum\nprint(___)\n',
        skeletonTh: '# 1. รับค่าจำนวน\nn = int(input())\n# 2. เลขโดดทั้ง 3 หลัก\na = n ___ 100\nb = n // 10 ___ 10\nc = n ___ 10\n# 3. ผลบวก\nprint(___)\n',
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      program: 'challenge',
      points: 5,
      source: {
        en: 'HKICO Final Round 2024-2025 (Python), question 18: the code and the 5 choices as printed.',
        th: 'HKICO รอบชิงชนะเลิศ 2024-2025 (Python) ข้อ 18: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'Solve this challenge from a real HKICO paper. Two numbers are printed as a pair in brackets.\nWhich of the following will be printed after the execution of the following script?\nYou have: the code, 5 answers to pick from, and \'Hint 1\' below if you get stuck.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to solve a real exam question on division, remainder and power.',
        th: 'ลองแก้โจทย์ท้าทายจากข้อสอบ HKICO จริงข้อนี้ โปรแกรมพิมพ์ตัวเลข 2 ค่าเป็นคู่ในวงเล็บ\nWhich of the following will be printed after the execution of the following script?\nรันสคริปต์นี้แล้ว จอจะพิมพ์ข้อใดออกมา\nสิ่งที่มีให้: โค้ด คำตอบให้เลือก 5 ข้อ และ \'คำใบ้ 1\' ด้านล่างถ้าติด\nเสร็จเมื่อ: {learner} เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การแก้ข้อสอบจริงเรื่องการหาร เศษ และการยกกำลัง',
      },
      task: {
        chip: { en: 'Challenge · a real HKICO question', th: 'ท้าทาย · ข้อสอบ HKICO จริง' },
        look: 'blocks',
        goal: { en: 'A real HKICO question: what does the code print?', th: 'ข้อสอบ HKICO จริง: โค้ดพิมพ์อะไรออกมา' },
        steps: [
          { en: 'Work out each value in the pair.', th: 'คิดทีละค่าในวงเล็บ' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? [Hint 1] is free.', th: 'ติดอยู่ใช่ไหม เปิด [คำใบ้ 1] ได้ฟรี' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll solve a real exam question on floats and powers.', th: 'จะได้แก้ข้อสอบจริงเรื่องทศนิยมและการยกกำลัง' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '(6.0, 16.0)', th: '(6.0, 16.0)' },
            note: {
              en: 'A float in a sum or as a power makes the result a float, and Python prints 6.0, not 6.00: the zeros typed in 4.00 are not kept.',
              th: 'ถ้ามีทศนิยมอยู่ในการบวกหรือการยกกำลัง ผลจะเป็นทศนิยม และ Python พิมพ์ 6.0 ไม่ใช่ 6.00 เลขศูนย์ที่เขียนไว้ในโค้ด 4.00 Python ไม่ได้เก็บไว้',
            },
          },
          {
            id: 'b',
            text: { en: '(6.00, 16.00)', th: '(6.00, 16.00)' },
            note: { en: 'Python does not remember how many zeros were typed. 4.00 is the float 4.0.', th: 'Python ไม่จำว่าพิมพ์เลขศูนย์มากี่ตัว 4.00 คือทศนิยม 4.0' },
          },
          {
            id: 'c',
            text: { en: '(6, 16)', th: '(6, 16)' },
            note: { en: 'That would need two whole numbers: 2+4 and 2**4. Here each part has a float.', th: 'แบบนั้นต้องเป็นจำนวนเต็มทั้งคู่ คือ 2+4 และ 2**4 แต่ข้อนี้แต่ละส่วนมีทศนิยม' },
          },
          {
            id: 'd',
            text: { en: '(6.00, 16.0)', th: '(6.00, 16.0)' },
            note: { en: 'Python prints each float in its shortest form, with no extra zeros at the end.', th: 'Python พิมพ์ทศนิยมแต่ละค่าในรูปที่สั้นที่สุด ไม่มีเลขศูนย์เกินท้าย' },
          },
          {
            id: 'e',
            text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' },
            note: { en: 'One of the cards does match. Work out each part: a float in + or ** gives a float.', th: 'มีตัวเลือกหนึ่งที่ตรง ลองคิดทีละส่วน: ถ้ามีทศนิยมใน + หรือ ** ผลจะเป็นทศนิยม' },
          },
        ],
      },
    },
  ],
  hints: [
    {
      en: 'If one side is a float, the answer is a float. Python prints a float in its shortest form.',
      th: 'ถ้าข้างใดข้างหนึ่งเป็นทศนิยม ผลจะเป็นทศนิยม และ Python พิมพ์ทศนิยมในรูปที่สั้นที่สุด',
      math: [{ en: 'int + float → float; int ** float → float', th: 'จำนวนเต็ม + ทศนิยม → ทศนิยม; จำนวนเต็ม ** ทศนิยม → ทศนิยม' }],
    },
    {
      en: 'Part by part:',
      th: 'คิดทีละส่วน:',
      math: [
        { en: '2+4.00 = 6.0 (4.00 is the float 4.0)', th: '2+4.00 = 6.0 (4.00 คือทศนิยม 4.0)' },
        { en: '2**4.0 = 16.0', th: '2**4.0 = 16.0' },
        { en: 'the pair prints as (6.0, 16.0). Answer: A', th: 'คู่นี้พิมพ์เป็น (6.0, 16.0) ตอบข้อ A' },
      ],
    },
  ],
  recap: {
    en: '/ always gives a decimal number (a float). // gives how many whole groups, and % gives the remainder (what is left over), so a == b * (a // b) + a % b. // always rounds down, even for negative numbers, and % goes along with it. Python does ** first (even before a minus sign in front), then * / // %, then + -. If any number is a decimal, the answer is a decimal too.',
    th: '/ ให้ผลเป็นทศนิยมเสมอ ส่วน // บอกว่าได้กี่กลุ่มเต็ม และ % บอกเศษที่เหลือ ดังนั้น a == b * (a // b) + a % b นอกจากนี้ // ปัดลงเสมอ แม้เป็นเลขติดลบ (และ % ก็คิดตามนั้น) Python ทำ ** ก่อน (ก่อนเครื่องหมายลบด้านหน้าด้วย) แล้วจึงทำ * / // % แล้วค่อยทำ + - ถ้ามีเลขทศนิยมอยู่ตรงไหน คำตอบก็จะเป็นทศนิยม',
  },
  notePrompt: { en: 'How do you check a // and % answer quickly?', th: 'ตรวจคำตอบของ // และ % อย่างรวดเร็วได้อย่างไร' },
  trap: {
    line: 1,
    code: 'print((2+4.00, 2**4.0))',
    habit: null,
    trap: { en: 'Keeping the typed zeros (6.00) or dropping the float (6).', th: 'คิดว่าเลขศูนย์ที่พิมพ์ไว้ยังอยู่ (6.00) หรือคิดว่าทศนิยมหายไป (6)' },
    rule: {
      en: 'A float anywhere in + or ** gives a float, printed in its shortest form: 6.0 and 16.0.',
      th: 'มีทศนิยมอยู่ใน + หรือ ** ผลเป็นทศนิยม และพิมพ์ในรูปสั้นที่สุด: 6.0 และ 16.0',
    },
  },
};
