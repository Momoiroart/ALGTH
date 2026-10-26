// PY2 L4: reading backwards, which values reach a road (module 2, Decisions; the Owner-approved content checkpoint of
// 18 Oct). Pick-the-value steps are tiles: the gap is the value and each card runs its own recorded program. Then fix and
// write code steps, and the challenge on POSN 2568 Q38 (the code as printed; each card puts the age and member lines
// before it, the 100 Baht target and the cards are ours). Recorded with CPython; right answers in pysteps-keys/posn-py2-l4.json.
import type { PyStepsLesson } from './types.ts';

export const posnPy2L4: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py2-l4', module: 'posn-py-decisions', order: 4, time: 20, language: 'python',
  title: { en: 'Reading backwards: which values reach this road?', th: 'อ่านย้อนกลับ: ค่าไหนพาไปถึงทางนี้' },
  story: {
    en: 'Captain Tao wants to reach one particular track. Which settings send the rover there? The crew reads the signs backwards.',
    th: 'กัปตันเต่าอยากไปถนนเส้นหนึ่ง ต้องตั้งค่าอะไรรถจึงจะไปทางนั้น ทีมจึงอ่านป้ายย้อนกลับ',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'ask', points: 0,
      prompt: {
        en: 'This time the screen is known and the value is missing. Which value of n in the gap ____ makes the screen show hill? Pick 1 card, then press \'Check\'. Just guess, this one has no points.',
        th: 'คราวนี้เรารู้ว่าจอขึ้นอะไร แต่ไม่รู้ค่า ค่า n ไหนในช่อง ____ ทำให้จอขึ้น hill เลือก 1 การ์ด แล้วกด \'ตรวจคำตอบ\' ทายได้เลย ข้อนี้ไม่คิดคะแนน',
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'v15', text: { en: '15', th: '15' }, note: { en: '15 > 10 is True, so the rover takes the river.', th: '15 > 10 เป็น True รถจึงไปทาง river' } },
        { id: 'v11', text: { en: '11', th: '11' }, note: { en: '11 > 10 is True: 11 is just past the line, still the river.', th: '11 > 10 เป็น True: 11 เลยเส้นมานิดเดียว ก็ยังไปทาง river' } },
        { id: 'v10', text: { en: '10', th: '10' }, note: { en: '10 > 10 is False (10 is not more than 10), so the else runs: hill.', th: '10 > 10 เป็น False (10 ไม่ได้มากกว่า 10) จึงไปทาง else: hill' } },
        { id: 'v100', text: { en: '100', th: '100' }, note: { en: 'Any n more than 10 goes to the river.', th: 'n ที่มากกว่า 10 ไปทาง river ทั้งหมด' } },
      ] },
    },
    {
      id: 'boundary', phase: 'learn', program: 'boundary', runner: 'boundary', points: 2,
      prompt: {
        en: '1) Press \'Next line\' to the end. Which road does age 12 take? 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนจบ อายุ 12 ไปทางไหน 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'The number on the line itself is the edge. Does <= let the edge in? Then try 13 in your head.',
        th: 'เลขที่อยู่ในเงื่อนไขคือค่าขอบ <= นับค่าขอบด้วยไหม แล้วลองคิด 13 ในใจ',
        math: [
          { en: '<= means less than or equal to: the number itself counts', th: '<= คือน้อยกว่าหรือเท่ากับ: นับเลขนั้นด้วย' },
          { en: '< means less than: the number itself does not count', th: '< คือน้อยกว่า: ไม่นับเลขนั้น' },
        ],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: '12 <= 12 is True, because <= includes the number itself.', th: '12 <= 12 เป็น True เพราะ <= นับเลขนั้นด้วย' }, note: { en: 'Yes: so kid prints.', th: 'ใช่ จึงขึ้น kid' } },
        { id: 'b', text: { en: 'Age 12 goes to teen, because 12 is not less than 12.', th: 'อายุ 12 ไปทาง teen เพราะ 12 ไม่ได้น้อยกว่า 12' }, note: { en: 'That is how < works. Look at the sign again: is it < or <=?', th: 'แบบนั้นคือการทำงานของ < ลองดูป้ายอีกครั้งว่าใช้ < หรือ <=' } },
        { id: 'c', text: { en: 'With age = 13, the screen would show teen.', th: 'ถ้า age = 13 จอจะขึ้น teen' }, note: { en: 'Yes: 13 <= 12 is False, so the else runs.', th: 'ใช่ 13 <= 12 เป็น False จึงไปทาง else' } },
        { id: 'd', text: { en: '<= and < give the same answer for 12.', th: '<= กับ < ให้คำตอบเดียวกันเมื่อเป็น 12' }, note: { en: 'Not at the edge. Try the age with each sign: does the number itself count?', th: 'ไม่ใช่ตรงค่าขอบ ลองเอาอายุไปเทียบกับทั้งสองป้าย ว่านับเลขนั้นด้วยไหม' } },
      ] },
    },
    {
      id: 'tile-right', phase: 'practise', program: 'tile-right', points: 2,
      prompt: {
        en: 'Pick the value for the gap ____ so the screen shows right. Press \'Check\' to see what it really shows. Not that? Try another card.',
        th: 'เลือกค่ามาเติมช่อง ____ ให้จอขึ้น right กด \'ตรวจคำตอบ\' เพื่อดูว่าจอขึ้นอะไรจริง ๆ ถ้ายังไม่ใช่ ลองการ์ดอื่นได้',
      },
      hint: {
        en: 'right is the second sign. To get there, the first sign must be False and the second one True.',
        th: 'right คือป้ายที่สอง จะไปถึงได้ ป้ายแรกต้องเป็น False และป้ายที่สองต้องเป็น True',
        math: [
          { en: 'a > b and a % 2 == 1: bigger than 4 and odd', th: 'a > b and a % 2 == 1: มากกว่า 4 และเป็นเลขคี่' },
          { en: 'elif a > b: bigger than 4 (reached only when the first sign was False)', th: 'elif a > b: มากกว่า 4 (มาถึงได้เมื่อป้ายแรกเป็น False เท่านั้น)' },
        ],
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'v5', text: { en: '5', th: '5' }, note: { en: '5 > 4 and 5 % 2 == 1 are both True, so the first sign wins: left.', th: '5 > 4 และ 5 % 2 == 1 เป็น True ทั้งคู่ ป้ายแรกจึงชนะ: left' } },
        { id: 'v6', text: { en: '6', th: '6' }, note: { en: '6 > 4 is True but 6 % 2 is 0, so the first sign is False; elif a > b is True: right.', th: '6 > 4 เป็น True แต่ 6 % 2 ได้ 0 ป้ายแรกจึงเป็น False ส่วน elif a > b เป็น True: right' } },
        { id: 'v3', text: { en: '3', th: '3' }, note: { en: '3 > 4 is False for both signs, so the else runs: stay.', th: '3 > 4 เป็น False ทั้งสองป้าย จึงไปทาง else: stay' } },
        { id: 'v7', text: { en: '7', th: '7' }, note: { en: '7 is bigger and odd, so the first sign catches it: left.', th: '7 มากกว่าและเป็นเลขคี่ ป้ายแรกจึงรับไป: left' } },
      ] },
    },
    {
      id: 'no-else', phase: 'learn', program: 'no-else', runner: 'no-else', points: 2,
      prompt: {
        en: 'This chain has no else. 1) Press \'Next line\' to the end and watch the screen. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: 'ชุดป้ายนี้ไม่มี else 1) กด \'บรรทัดถัดไป\' จนจบ แล้วดูจอ 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'x is 4. Check each sign: is 4 more than 5? Is 4 more than 4? If no sign is True and there is no else, what is left to run?',
        th: 'x คือ 4 ตรวจทีละป้าย: 4 มากกว่า 5 ไหม 4 มากกว่า 4 ไหม ถ้าไม่มีป้ายไหนเป็น True และไม่มี else จะเหลืออะไรให้ทำงาน',
        math: [{ en: 'x > 4 asks "more than 4?": 4 itself is not', th: 'x > 4 ถามว่ามากกว่า 4 ไหม: 4 เองไม่นับ' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'No sign is True and there is no else, so nothing prints.', th: 'ไม่มีป้ายไหนเป็น True และไม่มี else จึงไม่มีอะไรขึ้นบนจอ' }, note: { en: 'Yes: the screen stays empty.', th: 'ใช่ จอว่างเปล่า' } },
        { id: 'b', text: { en: 'x > 4 is True, so mid prints.', th: 'x > 4 เป็น True จึงขึ้น mid' }, note: { en: '4 > 4 is False: 4 is not more than 4.', th: '4 > 4 เป็น False: 4 ไม่ได้มากกว่า 4' } },
        { id: 'c', text: { en: 'Python stops with an error when no branch runs.', th: 'Python หยุดด้วยข้อผิดพลาดเมื่อไม่มีทางไหนทำงาน' }, note: { en: 'No error: the program just goes on past the chain.', th: 'ไม่มีข้อผิดพลาด โปรแกรมแค่ทำงานต่อจากชุดป้ายไป' } },
        { id: 'd', text: { en: 'A chain without else may run no branch at all.', th: 'ชุดป้ายที่ไม่มี else อาจไม่มีทางไหนทำงานเลย' }, note: { en: 'Yes: only an else makes sure one branch runs.', th: 'ใช่ มีแค่ else ที่ทำให้แน่ใจว่าจะมีทางหนึ่งทำงานเสมอ' } },
      ] },
    },
    {
      id: 'tile-b', phase: 'practise', program: 'tile-b', points: 2,
      prompt: {
        en: 'Pick the value for the gap ____ so the screen shows B. Press \'Check\' to see what it really shows. Not B? Try another card.',
        th: 'เลือกค่ามาเติมช่อง ____ ให้จอขึ้น B กด \'ตรวจคำตอบ\' เพื่อดูว่าจอขึ้นอะไรจริง ๆ ถ้ายังไม่ใช่ B ลองการ์ดอื่นได้',
      },
      hint: {
        en: 'B needs the first sign False and the second True. Check k % 3 == 0 first for every card, before k % 2 == 0.',
        th: 'จะขึ้น B ได้ ป้ายแรกต้องเป็น False และป้ายที่สองต้องเป็น True ตรวจ k % 3 == 0 ของทุกการ์ดก่อน แล้วค่อยตรวจ k % 2 == 0',
        math: [
          { en: 'k % 3 == 0: k is in the 3 times table', th: 'k % 3 == 0: k อยู่ในแม่ 3' },
          { en: 'k % 2 == 0: k is even', th: 'k % 2 == 0: k เป็นเลขคู่' },
        ],
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'v6', text: { en: '6', th: '6' }, note: { en: '6 is even, but k % 3 == 0 is checked first and is True: A. The first true sign hides the rest.', th: '6 เป็นเลขคู่ แต่ Python ตรวจ k % 3 == 0 ก่อน และได้ True: A ป้ายแรกที่เป็นจริงบังป้ายที่เหลือ' } },
        { id: 'v8', text: { en: '8', th: '8' }, note: { en: '8 % 3 is 2, so the first sign is False; 8 % 2 is 0: B.', th: '8 % 3 ได้ 2 ป้ายแรกจึงเป็น False ส่วน 8 % 2 ได้ 0: B' } },
        { id: 'v9', text: { en: '9', th: '9' }, note: { en: '9 % 3 == 0 is True: A.', th: '9 % 3 == 0 เป็น True: A' } },
        { id: 'v7', text: { en: '7', th: '7' }, note: { en: '7 fits neither sign: C.', th: '7 ไม่ตรงกับป้ายไหนเลย: C' } },
      ] },
    },
    {
      id: 'compass', phase: 'practise', program: 'compass', points: 3,
      prompt: {
        en: 'Don\'t copy the code. h and w pick a road in the nested if; then h changes, and a plain if/else runs. Work out in your head what shows on the screen, and type only that: one line for each print, no quotes.',
        th: 'ไม่ต้องลอกโค้ด h กับ w เลือกทางใน if ซ้อน จากนั้น h เปลี่ยนค่า แล้ว if/else ธรรมดาทำงาน ลองคิดในใจว่าจอจะขึ้นอะไร แล้วพิมพ์ลงช่องเฉพาะสิ่งนั้น print 1 ครั้ง = 1 บรรทัด ไม่ต้องใส่เครื่องหมายคำพูด',
      },
      hint: {
        en: 'Check the outer if first, then the inner one. Then look at h again: it gets a new value before the last sign.',
        th: 'ตรวจ if ตัวนอกก่อน แล้วค่อยตรวจตัวใน จากนั้นดู h อีกครั้ง เพราะ h ได้ค่าใหม่ก่อนป้ายสุดท้าย',
        math: [
          { en: '>= 3 includes 3; < 9 does not include 9', th: '>= 3 นับ 3 ด้วย ส่วน < 9 ไม่นับ 9' },
        ],
      },
      ask: { kind: 'console' },
    },
    {
      id: 'fix', phase: 'fix', points: 5,
      prompt: {
        en: 'Nana logs every herd that comes to drink. The program reads the number of animals n (a whole number). The screen should show one word:\nherd for 21 or more, group for 5 to 20, few for fewer than 5.\nExample: we enter 3, so the screen should show few.\nPress \'Run\' to see what happens now, fix the bugs, then press \'Check\'. Careful: there is more than one bug.',
        th: 'นานาจดบันทึกทุกฝูงที่มากินน้ำ โปรแกรมรับจำนวนสัตว์ n (เลขจำนวนเต็ม) แล้วจอควรขึ้น 1 คำ:\nherd ถ้ามี 21 ตัวขึ้นไป, group ถ้ามี 5 ถึง 20 ตัว, few ถ้าน้อยกว่า 5 ตัว\nตัวอย่าง: เราป้อน 3 จอจึงควรขึ้น few\n{learner} กด \'รัน\' ดูก่อนว่าตอนนี้เกิดอะไรขึ้น แก้บั๊ก (bug: จุดที่ผิดในโปรแกรม) ให้ถูก แล้วกด \'ตรวจคำตอบ\' ระวังนะ บั๊กมีมากกว่า 1 ที่',
      },
      hint: {
        en: 'Press \'Run\' with 3: the screen stays empty. Which sign should catch 3? Then think about 5: is 5 a group?',
        th: 'กด \'รัน\' ด้วย 3: จอว่างเปล่า ป้ายไหนควรรับ 3 แล้วคิดถึง 5: 5 ตัวนับเป็น group ไหม',
        math: [
          { en: '5 to 20 includes 5, so the sign needs >=', th: '5 ถึง 20 นับ 5 ด้วย ป้ายจึงต้องใช้ >=' },
          { en: 'with no else, a number that fits no sign prints nothing', th: 'ถ้าไม่มี else เลขที่ไม่ตรงกับป้ายไหนเลยจะไม่มีอะไรขึ้นบนจอ' },
          { en: 'else: catches every number the signs above missed', th: 'else: รับทุกเลขที่ป้ายข้างบนไม่ได้รับ' },
        ],
      },
      ask: { kind: 'code', mode: 'fix', showHow: 'partial',
        starter: 'n = int(input())\nif n > 20:\n    print("herd")\nelif n > 5:\n    print("group")\n',
        visibleCases: [{ id: 'case-1', input: ['3'], expected: ['few'] }], skeleton: 'n = int(input())\nif n > 20:\n    print("herd")\n# check: does 5 count as a group?\nelif n ___ 5:\n    print("group")\n# check: what catches fewer than 5?\n___:\n    print("few")\n', skeletonTh: 'n = int(input())\nif n > 20:\n    print("herd")\n# ตรวจดู: 5 ตัวนับเป็น group ไหม\nelif n ___ 5:\n    print("group")\n# ตรวจดู: อะไรรับกรณีที่น้อยกว่า 5\n___:\n    print("few")\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: {
        en: 'The rover comes to a river. Write a program.\nRead: 2 whole numbers, the wheel height w, then the water depth d (both in cm).\nPrint: cross if d is less than w, slow if d is less than 2 × w, otherwise wait.\nExample: we enter 60 and then 30, so the screen should show cross.\nPress \'Run\' to try it, then press \'Check\'.',
        th: 'รถมาถึงแม่น้ำ {learner} ช่วยเขียนโปรแกรม\nส่วนรับค่า: รับเลขจำนวนเต็ม 2 ตัว ความสูงของล้อ w แล้วตามด้วยความลึกของน้ำ d (หน่วยเป็นเซนติเมตรทั้งคู่)\nส่วนแสดงผล: ให้จอขึ้น cross ถ้า d น้อยกว่า w, slow ถ้า d น้อยกว่า 2 × w ไม่อย่างนั้นขึ้น wait\nตัวอย่าง: เราป้อน 60 แล้วตามด้วย 30 จอจึงควรขึ้น cross\nกด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Read w, then d. Then one if / elif / else chain. Which check must come first so the shallow water is caught before the deeper one?',
        th: 'รับ w แล้วตามด้วย d จากนั้นเขียนชุดป้าย if / elif / else ชุดเดียว ป้ายไหนต้องมาก่อน จึงจะรับน้ำตื้นไว้ได้ก่อนน้ำที่ลึกกว่า',
        math: [
          { en: 'less than: < (the number itself does not count)', th: 'น้อยกว่า: < (ไม่นับเลขนั้น)' },
          { en: '2 × w is written 2 * w in Python', th: '2 × w เขียนใน Python ว่า 2 * w' },
        ],
      },
      ask: { kind: 'code', mode: 'write', showHow: 'partial',
        starter: '# 1. Read the wheel height w, then the depth d (whole numbers)\n\n# 2. cross, slow or wait\n',
        visibleCases: [{ id: 'case-1', input: ['60', '30'], expected: ['cross'] }], skeleton: '# 1. Read: w, then d\nw = int(input())\nd = ___\n# 2. The first true sign wins: the shallowest water first\nif d < ___:\n    print("cross")\nelif d < ___:\n    print("slow")\nelse:\n    print(___)\n', skeletonTh: '# 1. รับค่า: w แล้วตามด้วย d\nw = int(input())\nd = ___\n# 2. ป้ายแรกที่เป็นจริงชนะ: น้ำตื้นที่สุดก่อน\nif d < ___:\n    print("cross")\nelif d < ___:\n    print("slow")\nelse:\n    print(___)\n' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2568, question 38 (the code as printed; the paper names age and member in its question, so each card puts those two lines before the code; the 100 Baht target and the four cards are ours).', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2568 ข้อ 38 (โค้ดตามที่พิมพ์ในข้อสอบ โจทย์บอกชื่อ age กับ member ไว้ แต่ละการ์ดจึงใส่สองบรรทัดนั้นไว้หน้าโค้ด ส่วนเป้าหมาย 100 บาทและการ์ดทั้ง 4 ใบ เราตั้งเอง)' },
      prompt: {
        en: 'Challenge from a real POSN paper! The gap ____ stands for two lines that set age and member. Which card makes the screen show Ticket price is 100 Baht.? Pick 1 card, then press \'Check\'. Stuck? Open \'Hint 1\' below.',
        th: 'โจทย์ท้าทายจากข้อสอบ สอวน. จริง! ช่อง ____ แทนสองบรรทัดที่กำหนดค่า age กับ member การ์ดไหนทำให้จอขึ้น Ticket price is 100 Baht. {learner} เลือก 1 การ์ด แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย',
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'v18t', text: { en: 'age = 18, member = True', th: 'age = 18, member = True' }, note: { en: '18 <= 18 is True: 18 still counts as young, so 60 Baht.', th: '18 <= 18 เป็น True: อายุ 18 ยังนับเป็นเด็ก จึงได้ 60 บาท' } },
        { id: 'v19t', text: { en: 'age = 19, member = True', th: 'age = 19, member = True' }, note: { en: '19 <= 18 is False, so the outer else; member is True, so 100 Baht.', th: '19 <= 18 เป็น False จึงไปทาง else ตัวนอก และ member เป็น True จึงได้ 100 บาท' } },
        { id: 'v18f', text: { en: 'age = 18, member = False', th: 'age = 18, member = False' }, note: { en: 'Young and not a member: 80 Baht.', th: 'เป็นเด็กและไม่ใช่สมาชิก: 80 บาท' } },
        { id: 'v40f', text: { en: 'age = 40, member = False', th: 'age = 40, member = False' }, note: { en: 'member is False here, so the inner if takes its other road: 120 Baht.', th: 'ข้อนี้ member เป็น False if ตัวในจึงไปอีกทาง: ได้ 120 บาท' } },
      ] },
    },
  ],
  hints: [
    { en: 'Read backwards from the 100 Baht line: which half of the outer if is it in, and which half of the inner if?', th: 'อ่านย้อนกลับจากบรรทัด 100 บาท: อยู่ครึ่งไหนของ if ตัวนอก และครึ่งไหนของ if ตัวใน',
      math: [
        { en: '<= 18 means 18 or less: 18 is still young', th: '<= 18 คือ 18 หรือน้อยกว่า: อายุ 18 ยังนับเป็นเด็ก' },
        { en: '100 Baht: age <= 18 must be False, and member must be True', th: '100 บาท: age <= 18 ต้องเป็น False และ member ต้องเป็น True' },
      ] },
    { en: 'Check the card that reaches 100 Baht, one sign at a time:', th: 'ตรวจการ์ดที่ไปถึง 100 บาท ทีละป้าย:',
      math: [
        { en: 'age = 19, member = True', th: 'age = 19, member = True' },
        { en: 'age <= 18: 19 <= 18 → False → the outer else', th: 'age <= 18: 19 <= 18 → False → else ตัวนอก' },
        { en: 'member == True: True == True → True', th: 'member == True: True == True → True' },
        { en: 'it prints Ticket price is 100 Baht.', th: 'จอขึ้น Ticket price is 100 Baht.' },
      ] },
  ],
  recap: {
    en: 'To reach a road, read the signs backwards: which values make that sign the first true one? <= and >= include the number itself, a chain with no else may print nothing, and the first true sign hides the ones below it.',
    th: 'จะไปถึงทางไหน ให้อ่านป้ายย้อนกลับ: ค่าไหนทำให้ป้ายนั้นเป็นป้ายแรกที่เป็นจริง <= กับ >= นับเลขนั้นด้วย ชุดป้ายที่ไม่มี else อาจไม่มีอะไรขึ้นบนจอ และป้ายแรกที่เป็นจริงบังป้ายที่อยู่ข้างล่าง',
  },
  notePrompt: { en: 'Which edge number tricked you, and how will you check it next time?', th: 'เลขขอบตัวไหนที่หลอกได้ และครั้งหน้าจะตรวจอย่างไร' },
  trap: {
    line: 2, code: 'if age <= 18:', habit: null,
    trap: { en: '18 feels like the first grown-up age, so age 18 seems to go to the else.', th: '18 ฟังดูเหมือนอายุผู้ใหญ่ เลยคิดว่าอายุ 18 จะไปทาง else' },
    rule: { en: '<= includes the number itself: 18 <= 18 is True.', th: '<= นับเลขนั้นด้วย: 18 <= 18 เป็น True' },
  },
};
