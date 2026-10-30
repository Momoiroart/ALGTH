// HKICO PY1 L2: True, False and comparisons (HKICO Python module 1, operators and strings; the Owner-approved plan of
// 19 Oct). Our own HKICO-style steps with 5 cards (A-E), fix and write code steps, and the challenge on
// HKICO Python sample question paper 0.1, question 18 with its code and 5 choices as printed.
// Recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/hkico-py1-l2.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoPy1L2: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-py1-l2',
  module: 'hkico-py-operators',
  order: 2,
  time: 20,
  language: 'python',
  title: { en: 'True, False and comparisons', th: 'จริง เท็จ และการเปรียบเทียบ' },
  story: {
    en: 'The Beacon only lights when the keeper\'s checks say True. Wun reads each check aloud: equal or not, between two numbers, and what Python counts as empty.',
    th: 'ประภาคารจะส่องแสงก็ต่อเมื่อการตรวจของผู้ดูแลได้ True วุ้นอ่านการตรวจแต่ละข้อออกเสียง: เท่ากันหรือไม่ อยู่ระหว่างสองจำนวนไหม และ Python นับอะไรว่าว่างเปล่า',
  },
  steps: [
    {
      id: 'predict',
      phase: 'predict',
      program: 'predict',
      points: 0,
      prompt: {
        en: 'Read the code and guess what it prints. This one has no points.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if your guess was right.\nYou\'ll learn: how much you already know about True, False and comparisons.',
        th: 'อ่านโค้ด แล้วลองทายว่าจอจะพิมพ์อะไร ข้อนี้ไม่คิดคะแนน\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: {learner} เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าทายถูกไหม\nสิ่งที่จะได้เรียนรู้: {learner} รู้เรื่องค่าจริง เท็จ และการเปรียบเทียบมากแค่ไหนแล้ว',
      },
      task: {
        chip: { en: 'Guess · True and False', th: 'ลองทาย · True และ False' },
        look: 'blocks',
        goal: { en: 'What does this code print? Have a guess.', th: 'โค้ดนี้พิมพ์อะไร ลองทายดู' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'You picked 1 card and pressed [Check].', th: 'เลือก 1 ข้อและกด [ตรวจคำตอบ] แล้ว' },
        why: { en: 'You\'ll find out what you already know about True, False and ==.', th: 'จะได้รู้ว่าตอนนี้รู้เรื่อง True, False และ == แค่ไหนแล้ว' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'False False False', th: 'False False False' },
            note: { en: 'An int and a float with the same value count as equal. Re-check the first comparison.', th: 'จำนวนเต็มกับทศนิยมที่ค่าเท่ากันถือว่าเท่ากัน ลองตรวจการเปรียบเทียบแรกอีกที' },
          },
          {
            id: 'b',
            text: { en: 'True True False', th: 'True True False' },
            note: { en: '!= means "not equal". Ask it about 5 and 5: are they different?', th: '!= แปลว่า "ไม่เท่ากับ" ลองถามกับ 5 และ 5 ดูว่าต่างกันไหม' },
          },
          {
            id: 'c',
            text: { en: 'True False True', th: 'True False True' },
            note: { en: 'That reads 0 as True. Think again about which number counts as False.', th: 'แบบนั้นคิดว่า 0 เป็น True ลองคิดอีกทีว่าจำนวนไหนนับเป็น False' },
          },
          {
            id: 'd',
            text: { en: 'True False False', th: 'True False False' },
            note: { en: '5 and 5.0 are the same number; 5 != 5 asks "different?"; 0 counts as False.', th: '5 กับ 5.0 เป็นจำนวนเดียวกัน 5 != 5 ถามว่า "ต่างกันไหม" และ 0 นับเป็น False' },
          },
          {
            id: 'e',
            text: { en: 'Error', th: 'Error' },
            note: { en: 'Comparing an int with a float is fine in Python.', th: 'การเปรียบเทียบจำนวนเต็มกับทศนิยมทำได้ปกติใน Python' },
          },
        ],
      },
    },
    {
      id: 'checks',
      phase: 'learn',
      program: 'checks',
      runner: 'checks',
      points: 2,
      prompt: {
        en: 'Press \'Next line\' until the program finishes. Then tick the 2 true sentences.\nYou have: the program, its boxes, and 4 sentences.\nDone when: 2 sentences are ticked.\nCheck: press \'Check\' to see if both are right.\nYou\'ll learn: to follow code with True, False and comparisons one line at a time.',
        th: 'กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ แล้วติ๊ก 2 ข้อที่ถูก\nสิ่งที่มีให้: โปรแกรม กล่องเก็บค่า และประโยค 4 ข้อ\nเสร็จเมื่อ: ติ๊กครบ 2 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกทั้ง 2 ข้อไหม\nสิ่งที่จะได้เรียนรู้: การไล่ดูโค้ดเรื่องค่าจริง เท็จ และการเปรียบเทียบทีละบรรทัด',
      },
      task: {
        chip: { en: 'Learn · and, or, not', th: 'เรียนรู้ · and, or, not' },
        look: 'next',
        goal: { en: 'Which 2 sentences about this program are true?', th: 'ประโยค 2 ข้อไหนที่ถูกกับโปรแกรมนี้' },
        steps: [
          { en: 'Press [Next line] until the end.', th: 'กด [บรรทัดถัดไป] จนจบ' },
          { en: 'Watch a and b in the boxes.', th: 'ดูค่า a และ b ในกล่อง' },
          { en: 'Tick 2, then press [Check].', th: 'ติ๊ก 2 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your 2 ticks match what the program did.', th: '2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำ' },
        why: { en: 'You\'ll follow True, False and comparisons one line at a time.', th: 'จะได้ไล่ดู True, False และการเปรียบเทียบทีละบรรทัด' },
      },
      hint: {
        en: 'Work out a and b first, then use them.',
        th: 'หาค่า a กับ b ก่อน แล้วค่อยใช้',
        math: [{ en: 'and: both True; or: at least one True', th: 'and: ต้องจริงทั้งคู่; or: จริงอย่างน้อยหนึ่งข้อ' }],
      },
      ask: {
        kind: 'choice',
        mode: 'true',
        many: true,
        count: 2,
        options: [
          {
            id: 'a',
            text: { en: 'and gives True when one side is True.', th: 'and ให้ True เมื่อข้างใดข้างหนึ่งเป็น True' },
            note: { en: 'That is or. and needs both: True and False is False.', th: 'นั่นคือ or ส่วน and ต้องจริงทั้งคู่: True and False เป็น False' },
          },
          {
            id: 'b',
            text: { en: '1 < x < 10 checks both 1 < x and x < 10.', th: '1 < x < 10 ตรวจทั้ง 1 < x และ x < 10' },
            note: { en: 'A chain is two checks joined by and.', th: 'การเขียนต่อกันแบบนี้คือการตรวจ 2 ข้อที่เชื่อมด้วย and' },
          },
          {
            id: 'c',
            text: { en: 'not b turns False into True.', th: 'not b เปลี่ยน False เป็น True' },
            note: { en: 'b is False (7 is odd), so not b is True.', th: 'b เป็น False (7 เป็นเลขคี่) not b จึงเป็น True' },
          },
          {
            id: 'd',
            text: { en: 'x % 2 == 0 is True because 7 is odd.', th: 'x % 2 == 0 เป็น True เพราะ 7 เป็นเลขคี่' },
            note: { en: '7 % 2 is 1, and 1 == 0 is False.', th: '7 % 2 ได้ 1 และ 1 == 0 เป็น False' },
          },
        ],
      },
    },
    {
      id: 'empty',
      phase: 'practise',
      program: 'empty',
      points: 2,
      prompt: {
        en: 'Work out what the code prints.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses True, False and comparisons.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: {learner} เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้ค่าจริง เท็จ และการเปรียบเทียบ',
      },
      task: {
        chip: { en: 'Practise · bool()', th: 'ฝึก · bool()' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll see which values bool() turns into False.', th: 'จะได้รู้ว่าค่าไหนที่ bool() เปลี่ยนเป็น False' },
      },
      hint: { en: '"Empty" values are False: zero, the empty text, None and empty lists.', th: 'ค่าที่ "ว่างเปล่า" เป็น False: ศูนย์ ข้อความว่าง None และลิสต์ว่าง [] (ลิสต์ หรือ list คือรายการที่เก็บได้หลายค่า)' },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'False True False True', th: 'False True False True' },
            note: { en: '\'\' is empty, \' \' holds a space, 0.0 is zero, -1 is not zero.', th: '\'\' ว่างเปล่า \' \' มีช่องว่าง 1 ตัว 0.0 คือศูนย์ และ -1 ไม่ใช่ศูนย์' },
          },
          {
            id: 'b',
            text: { en: 'False False False True', th: 'False False False True' },
            note: { en: 'Look closely at \' \': is there anything between the quotes?', th: 'ดู \' \' ให้ดี ระหว่างเครื่องหมายคำพูดมีอะไรอยู่ไหม' },
          },
          {
            id: 'c',
            text: { en: 'False True False False', th: 'False True False False' },
            note: { en: 'That reads -1 as empty. Re-check which numbers count as False.', th: 'แบบนั้นคิดว่า -1 ว่างเปล่า ลองตรวจอีกทีว่าจำนวนไหนนับเป็น False' },
          },
          {
            id: 'd',
            text: { en: 'True True False True', th: 'True True False True' },
            note: { en: 'That reads \'\' as True. Check what sits between its quotes.', th: 'แบบนั้นคิดว่า \'\' เป็น True ลองดูว่าระหว่างเครื่องหมายคำพูดมีอะไรอยู่' },
          },
          {
            id: 'e',
            text: { en: 'False False False False', th: 'False False False False' },
            note: { en: 'Not every value here is empty. Check each one: is there anything in it, or is it zero?', th: 'ไม่ใช่ทุกค่าในข้อนี้ที่ว่างเปล่า ลองดูทีละค่าว่ามีอะไรอยู่ข้างในไหม หรือเป็นศูนย์ไหม' },
          },
        ],
      },
    },
    {
      id: 'chain',
      phase: 'practise',
      program: 'chain',
      points: 2,
      prompt: {
        en: 'Work out what the code prints. Two traps in one line.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses True, False and comparisons.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา มีกับดัก 2 จุดในบรรทัดเดียว\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: {learner} เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้ค่าจริง เท็จ และการเปรียบเทียบ',
      },
      task: {
        chip: { en: 'Practise · chained comparisons', th: 'ฝึก · เปรียบเทียบต่อกัน' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'This line has two traps.', th: 'บรรทัดนี้มีกับดัก 2 จุด' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll see how True adds up and how a chain of comparisons works.', th: 'จะได้รู้ว่า True บวกกันยังไง และการเปรียบเทียบต่อกันทำงานยังไง' },
      },
      hint: {
        en: 'True counts as 1 in sums. Every chain of comparisons means "this and that".',
        th: 'True นับเป็น 1 ในการคำนวณ และการเปรียบเทียบที่เขียนต่อกันแปลว่า "ข้อนี้ and ข้อนั้น"',
        math: [{ en: '3 > 2 == True means 3 > 2 and 2 == True', th: '3 > 2 == True แปลว่า 3 > 2 and 2 == True' }],
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '4 True True', th: '4 True True' },
            note: {
              en: 'That is (3 > 2) == True. Without brackets, the chain is two checks joined by and: re-check the second one.',
              th: 'นั่นคือผลของ (3 > 2) == True ถ้าไม่มีวงเล็บ การเขียนต่อกันคือการตรวจ 2 ข้อที่เชื่อมด้วย and ลองตรวจข้อที่สองอีกที',
            },
          },
          {
            id: 'b',
            text: { en: '6 True False', th: '6 True False' },
            note: { en: 'That is (True + True) * 3. * comes before +.', th: 'นั่นคือผลของ (True + True) * 3 แต่ * ทำก่อน +' },
          },
          {
            id: 'c',
            text: { en: '4 True False', th: '4 True False' },
            note: {
              en: 'True + True * 3 = 1 + 3 = 4. 3 > 2 > 1 is True. 3 > 2 == True is 3 > 2 and 2 == True, and 2 is not 1.',
              th: 'True + True * 3 = 1 + 3 = 4 ส่วน 3 > 2 > 1 เป็น True และ 3 > 2 == True คือ 3 > 2 and 2 == True แต่ 2 ไม่เท่ากับ 1',
            },
          },
          {
            id: 'd',
            text: { en: 'True True False', th: 'True True False' },
            note: { en: 'Adding True values gives a number, not True or False.', th: 'การบวกค่า True ได้ผลเป็นตัวเลข ไม่ใช่ True หรือ False' },
          },
          {
            id: 'e',
            text: { en: 'Error', th: 'Error' },
            note: { en: 'True works as 1 in arithmetic, so the line runs.', th: 'True ใช้เป็น 1 ในการคำนวณได้ บรรทัดนี้จึงทำงานได้' },
          },
        ],
      },
    },
    {
      id: 'fix',
      phase: 'fix',
      points: 5,
      prompt: {
        en: 'Fix the program. It should do this: The Beacon lights for ships between two marks. Read lo, then hi, then x (whole numbers, lo <= hi). Print True if x is from lo to hi, both ends included, else False.\nYou have: a program that tries to do this but has more than one bug.\nDone when: you enter 13, 18 and 18, and the screen shows True.\nCheck: press \'Run\' first to see what goes wrong. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to find and fix bugs in code that uses True, False and comparisons.',
        th: '{learner} ช่วยแก้โปรแกรมให้ทำงานแบบนี้: ประภาคารส่องแสงให้เรือที่อยู่ระหว่างสองหลัก รับค่า lo แล้วตามด้วย hi และ x (จำนวนเต็ม lo <= hi) พิมพ์ True ถ้า x อยู่ตั้งแต่ lo ถึง hi โดยนับปลายทั้งสองข้างด้วย ถ้าไม่ใช่ให้พิมพ์ False\nสิ่งที่มีให้: โปรแกรมที่พยายามทำงานนี้ แต่มีบั๊ก (จุดที่เขียนผิด) มากกว่า 1 ที่\nเสร็จเมื่อ: ป้อน 13, 18 และ 18 แล้วจอขึ้น True\nตรวจ: กด \'รัน\' ดูก่อนว่าผิดตรงไหน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การหาและแก้บั๊กในโค้ดที่ใช้ค่าจริง เท็จ และการเปรียบเทียบ',
      },
      task: {
        chip: { en: 'Fix · a range check', th: 'แก้บั๊ก · เช็กช่วงตัวเลข' },
        look: 'blocks',
        goal: { en: 'Print True if x is from lo to hi.', th: 'พิมพ์ True ถ้า x อยู่ในช่วง lo ถึง hi' },
        steps: [
          { en: 'Press [Run], enter 13, 18, 18.', th: 'กด [รัน] แล้วป้อน 13, 18, 18' },
          { en: 'Find and fix every bug.', th: 'หาและแก้บั๊กให้ครบทุกจุด' },
          { en: 'Press [Run] again, then [Check].', th: 'กด [รัน] อีกครั้ง แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Enter 13, 18, 18: it shows True.', th: 'ป้อน 13, 18, 18 จอขึ้น True' },
        why: { en: 'You\'ll fix the type of an input and the ends of a range.', th: 'จะได้แก้ชนิดของค่าที่รับเข้ามา และปลายของช่วง' },
      },
      hint: {
        en: 'Press \'Run\': the program stops with a TypeError. What does input() give, and does < let the end number in?',
        th: 'กด \'รัน\' โปรแกรมหยุดพร้อม TypeError ลองคิดว่า input() ให้ค่าอะไรออกมา และ < ให้เลขที่ปลายผ่านไหม',
        math: [{ en: 'both ends included → <=', th: 'นับปลายทั้งสองข้าง → <=' }],
      },
      ask: {
        kind: 'code',
        mode: 'fix',
        showHow: 'partial',
        starter: 'lo = int(input())\nhi = int(input())\nx = input()\nprint(lo < x < hi)\n',
        visibleCases: [{ id: 'case-1', input: ['13', '18', '18'], expected: ['True'] }],
        skeleton: 'lo = int(input())\nhi = int(input())\n# check: is x a number or text?\nx = ___\n# check: are both ends included?\nprint(lo ___ x ___ hi)\n',
        skeletonTh: 'lo = int(input())\nhi = int(input())\n# ตรวจดู: x เป็นตัวเลขหรือข้อความ\nx = ___\n# ตรวจดู: นับปลายทั้งสองข้างไหม\nprint(lo ___ x ___ hi)\n',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 5,
      prompt: {
        en: 'Write a program. Read a year y. Print True if y is a leap year, else False. A leap year is divisible by 4 but not by 100, or it is divisible by 400.\nYou have: an editor with lines that start with #. They list the steps (these are notes, not code that runs).\nDone when: you enter 2024 and the screen shows True.\nCheck: press \'Run\' to try the example. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to write a program that uses True, False and comparisons.',
        th: '{learner} ช่วยเขียนโปรแกรม รับค่าปี y แล้วพิมพ์ True ถ้า y เป็นปีอธิกสุรทิน ถ้าไม่ใช่ให้พิมพ์ False ปีอธิกสุรทินคือปีที่หาร 4 ลงตัวแต่หาร 100 ไม่ลงตัว หรือเป็นปีที่หาร 400 ลงตัว\nสิ่งที่มีให้: ช่องเขียนโค้ดที่มีบรรทัดขึ้นต้นด้วย # บอกขั้นตอนไว้ให้ (บรรทัดพวกนี้เป็นโน้ต ไม่ทำงาน)\nเสร็จเมื่อ: ป้อน 2024 แล้วจอขึ้น True\nตรวจ: กด \'รัน\' ลองกับตัวอย่างก่อน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การเขียนโปรแกรมที่ใช้ค่าจริง เท็จ และการเปรียบเทียบ',
      },
      task: {
        chip: { en: 'Write · leap year', th: 'เขียนเอง · ปีอธิกสุรทิน' },
        look: 'blocks',
        goal: { en: 'Print True if the year y is a leap year, else False.', th: 'พิมพ์ True ถ้าปี y เป็นปีอธิกสุรทิน ถ้าไม่ใช่พิมพ์ False' },
        steps: [
          { en: 'Follow the # notes in the editor.', th: 'ทำตามโน้ต # ในช่องเขียนโค้ด' },
          { en: 'Press [Run] and enter 2024.', th: 'กด [รัน] แล้วป้อน 2024' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Enter 2024: it shows True.', th: 'ป้อน 2024 แล้วจอขึ้น True' },
        why: { en: 'You\'ll turn a rule into one check with and / or.', th: 'จะได้เปลี่ยนกฎเป็นเงื่อนไขด้วย and / or' },
      },
      hint: {
        en: 'Turn each part of the rule into a check with % and join them with and / or. Brackets make the order clear.',
        th: 'แปลงกฎแต่ละส่วนเป็นการตรวจด้วย % แล้วเชื่อมด้วย and / or วงเล็บช่วยให้ลำดับชัดเจน',
        math: [{ en: 'divisible by 4 → y % 4 == 0; not by 100 → y % 100 != 0', th: 'หาร 4 ลงตัว → y % 4 == 0; หาร 100 ไม่ลงตัว → y % 100 != 0' }],
      },
      ask: {
        kind: 'code',
        mode: 'write',
        showHow: 'partial',
        starter: '# 1. Read the year\n\n# 2. Check the leap-year rule\n\n# 3. Print True or False\n',
        visibleCases: [{ id: 'case-1', input: ['2024'], expected: ['True'] }],
        skeleton: '# 1. Read the year\ny = int(input())\n# 2-3. (divisible by 4 and not by 100) or divisible by 400\nprint((y % 4 == 0 ___ y % 100 != 0) ___ y % 400 == 0)\n',
        skeletonTh: '# 1. รับค่าปี\ny = int(input())\n# 2-3. (หาร 4 ลงตัว และหาร 100 ไม่ลงตัว) หรือหาร 400 ลงตัว\nprint((y % 4 == 0 ___ y % 100 != 0) ___ y % 400 == 0)\n',
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      program: 'challenge',
      points: 5,
      source: {
        en: 'HKICO Python sample question paper 0.1, question 18: the code and the 5 choices as printed. Cards A and C are printed the same on the paper.',
        th: 'ข้อสอบตัวอย่าง HKICO Python ชุด 0.1 ข้อ 18: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ ข้อ A และข้อ C พิมพ์เหมือนกันในข้อสอบ',
      },
      prompt: {
        en: 'Solve this challenge from a real HKICO paper. Four values are turned into True or False.\nWhat is the output of the following code?\nYou have: the code, 5 answers to pick from, and \'Hint 1\' below if you get stuck.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to solve a real exam question on True, False and comparisons.',
        th: 'ลองแก้โจทย์ท้าทายจากข้อสอบ HKICO จริงข้อนี้ Python แปลงค่าทั้ง 4 ค่าเป็น True หรือ False\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด คำตอบให้เลือก 5 ข้อ และ \'คำใบ้ 1\' ด้านล่างถ้าติด\nเสร็จเมื่อ: {learner} เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การแก้ข้อสอบจริงเรื่องค่าจริง เท็จ และการเปรียบเทียบ',
      },
      task: {
        chip: { en: 'Challenge · a real HKICO question', th: 'ท้าทาย · ข้อสอบ HKICO จริง' },
        look: 'blocks',
        goal: { en: 'A real HKICO question: what does the code print?', th: 'ข้อสอบ HKICO จริง: โค้ดพิมพ์อะไรออกมา' },
        steps: [
          { en: 'Turn each value into True or False.', th: 'เปลี่ยนแต่ละค่าเป็น True หรือ False' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? [Hint 1] is free.', th: 'ติดอยู่ใช่ไหม เปิด [คำใบ้ 1] ได้ฟรี' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll solve a real exam question on True and False.', th: 'จะได้แก้ข้อสอบจริงเรื่อง True และ False' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'True True False True', th: 'True True False True' },
            note: { en: 'That reads 0 as True and -3 as False. Re-check which numbers count as False.', th: 'แบบนั้นคิดว่า 0 เป็น True และ -3 เป็น False ลองตรวจอีกทีว่าจำนวนไหนนับเป็น False' },
          },
          {
            id: 'b',
            text: { en: 'False True True True', th: 'False True True True' },
            note: {
              en: 'Only zero is False. 3.14159, -3 and 1.0+1j (a complex number) are not zero.',
              th: 'มีแค่ศูนย์ที่เป็น False ส่วน 3.14159, -3 และ 1.0+1j (จำนวนเชิงซ้อน) ไม่ใช่ศูนย์',
            },
          },
          {
            id: 'c',
            text: { en: 'True True False True', th: 'True True False True' },
            note: { en: 'On the paper this card prints the same as another card. Check each value again, one by one.', th: 'ในข้อสอบ ข้อนี้พิมพ์เหมือนอีกข้อหนึ่ง ลองดูทีละค่าอีกรอบ' },
          },
          {
            id: 'd',
            text: { en: 'False True False True', th: 'False True False True' },
            note: { en: 'That reads -3 as False. Only one number counts as False: is -3 that number?', th: 'แบบนั้นคิดว่า -3 เป็น False มีจำนวนเดียวที่นับเป็น False แล้ว -3 ใช่จำนวนนั้นไหม' },
          },
          {
            id: 'e',
            text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' },
            note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' },
          },
        ],
      },
    },
  ],
  hints: [
    {
      en: 'A number is False only when it is zero. A complex number like 1.0+1j is zero only when both parts are 0.',
      th: 'จำนวนจะเป็น False ก็ต่อเมื่อเป็นศูนย์ จำนวนเชิงซ้อนอย่าง 1.0+1j เป็นศูนย์ก็ต่อเมื่อทั้งสองส่วนเป็น 0',
      math: [{ en: 'bool(n) is False ⇔ n == 0', th: 'bool(n) เป็น False ⇔ n == 0' }],
    },
    {
      en: 'Value by value:',
      th: 'ทีละค่า:',
      math: [
        { en: 'bool(0) = False', th: 'bool(0) = False' },
        { en: 'bool(3.14159) = True, bool(-3) = True', th: 'bool(3.14159) = True, bool(-3) = True' },
        { en: '1.0+1j is not 0 → True. Answer: B', th: '1.0+1j ไม่ใช่ 0 → True ตอบข้อ B' },
      ],
    },
  ],
  recap: {
    en: '== and != compare values, so 5 == 5.0 is True. A chain like 1 < x < 10 means 1 < x and x < 10, and so does 3 > 2 == True (3 > 2 and 2 == True). bool() is False for empty values: zero, empty text, None and empty lists. True counts as 1 in sums.',
    th: '== และ != เปรียบเทียบค่า ดังนั้น 5 == 5.0 จึงเป็น True การเขียนต่อกันอย่าง 1 < x < 10 แปลว่า 1 < x and x < 10 ส่วน 3 > 2 == True ก็แปลว่า 3 > 2 and 2 == True เช่นกัน ค่าว่างทำให้ bool() ได้ False ได้แก่ ศูนย์ ข้อความว่าง None และลิสต์ว่าง ส่วน True นับเป็น 1 เมื่อนำไปบวก',
  },
  notePrompt: { en: 'Which values count as False in Python?', th: 'ค่าอะไรบ้างที่ Python นับว่าเป็น False' },
  trap: {
    line: 1,
    code: 'print(bool(0), bool(3.14159), bool(-3), bool(1.0+1j))',
    habit: null,
    trap: { en: 'Reading a negative number as False.', th: 'คิดว่าจำนวนลบเป็น False' },
    rule: {
      en: 'Only zero (and empty text) is False; any other number, negative or complex, is True.',
      th: 'มีแค่ศูนย์ (และข้อความว่าง) ที่เป็น False จำนวนอื่นทั้งหมด จะติดลบหรือเป็นจำนวนเชิงซ้อนก็เป็น True',
    },
  },
};
