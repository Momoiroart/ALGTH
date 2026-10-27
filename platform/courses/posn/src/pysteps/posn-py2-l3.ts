// PY2 L3: True and False in boxes, with not, and, or inside if (module 2, Decisions; the Owner-approved content checkpoint
// of 18 Oct). Our own programs, then fix and write code steps, and the challenge from POSN 2569 Q37 (its 11 lines as
// printed, the tab indents written as 4 spaces, plus one print of ours), recorded with CPython; right answers in
// pysteps-keys/posn-py2-l3.json.
import type { PyStepsLesson } from './types.ts';

export const posnPy2L3: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py2-l3', module: 'posn-py-decisions', order: 3, time: 20, language: 'python',
  title: { en: 'True and False in boxes: not, and, or in if', th: 'กล่อง True/False: not, and, or ใน if' },
  story: {
    en: 'The signposts carry lamps (True/False): dry season, full tank. Pong learns that a lamp\'s name does not tell whether it is on.',
    th: 'ป้ายมีไฟ True/False เช่น หน้าแล้ง ถังเต็ม ป๋องได้รู้ว่าชื่อไฟไม่ได้บอกว่าไฟติดหรือดับ',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'rain', points: 0,
      prompt: {
        en: 'Guess what shows on the screen.\nYou have a program with rain = False, and 4 cards. A box can hold True or False, and if can use the box as its question.\nYou\'re done when you have picked 1 card. Just guess, this one has no points.\nPress \'Check\'.\nYou\'ll learn: how if reads a True/False box.',
        th: 'ทายดูว่าจอจะขึ้นอะไร\nในหน้านี้มีโปรแกรมที่ rain = False และตัวเลือก 4 ข้อ กล่องเก็บ True หรือ False ได้ และ if ใช้กล่องนั้นเป็นคำถามได้เลย\nเสร็จเมื่อเลือกได้ 1 ข้อ ทายได้เลย ข้อนี้ไม่คิดคะแนน\nกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: if อ่านกล่อง True/False อย่างไร',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: 'mud', th: 'mud' }, note: { en: 'mud needs rain to be True. Look at line 1: what does the box rain hold?', th: 'จะขึ้น mud ได้ rain ต้องเป็น True ลองดูบรรทัด 1 ว่ากล่อง rain เก็บค่าอะไร' } },
        { id: 'b', text: { en: 'dust', th: 'dust' }, note: { en: 'rain holds False, so if rain: is False and the else road runs.', th: 'rain เก็บ False ดังนั้น if rain: เป็น False จึงไปทาง else' } },
        { id: 'c', text: { en: 'False', th: 'False' }, note: { en: 'The if only uses the value to pick a road; the prints show mud or dust.', th: 'if ใช้ค่านั้นเลือกทางเท่านั้น สิ่งที่ขึ้นบนจอคือ mud หรือ dust' } },
        { id: 'd', text: { en: 'An error', th: 'เกิดข้อผิดพลาด' }, note: { en: 'if rain: is allowed: the box already holds True or False.', th: 'if rain: เขียนได้ เพราะกล่องเก็บ True หรือ False อยู่แล้ว' } },
      ] },
    },
    {
      id: 'lamps', phase: 'learn', program: 'lamps', runner: 'lamps', points: 2,
      prompt: {
        en: 'Press \'Next line\' to the end, then tick every true sentence.\nYou have a program with the boxes dry and full, the \'Boxes\' panel and 4 sentences. Watch \'Boxes\': what goes into full?\nYou\'re done when you have ticked every true sentence. There may be more than one.\nPress \'Check\'.\nYou\'ll learn: how to work out and and not with True/False boxes.',
        th: 'กด \'บรรทัดถัดไป\' จนจบ แล้วติ๊กทุกข้อที่ถูก\nในหน้านี้มีโปรแกรมที่มีกล่อง dry กับ full ช่อง \'กล่อง\' และประโยค 4 ข้อ ดูช่อง \'กล่อง\' ว่า full ได้ค่าอะไร\nเสร็จเมื่อติ๊กครบทุกข้อที่ถูก (อาจถูกหลายข้อ)\nกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: คิด and กับ not เมื่อใช้กับกล่อง True/False',
      },
      hint: {
        en: 'full = 5 > 8 works out the comparison first, then puts its answer in the box. Then work out not full, then the and.',
        th: 'full = 5 > 8 คิดการเปรียบเทียบก่อน แล้วค่อยเอาคำตอบใส่กล่อง จากนั้นหา not full แล้วค่อยหา and',
        math: [
          { en: 'not flips True and False', th: 'not กลับค่า True กับ False' },
          { en: 'p and q is True only when both are True', th: 'p and q เป็นจริงเมื่อจริงทั้งคู่เท่านั้น' },
        ],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'full holds False, because 5 > 8 is not true.', th: 'full เก็บ False เพราะ 5 > 8 ไม่จริง' }, note: { en: 'Yes: the box shows False.', th: 'ใช่ กล่องแสดง False' } },
        { id: 'b', text: { en: 'full holds the text 5 > 8.', th: 'full เก็บข้อความ 5 > 8' }, note: { en: 'Python works the comparison out first and puts its answer in the box. Look at box full.', th: 'Python คิดการเปรียบเทียบก่อน แล้วเอาคำตอบใส่กล่อง ลองดูกล่อง full' } },
        { id: 'c', text: { en: 'not full is True, so dry and not full is True.', th: 'not full เป็น True ดังนั้น dry and not full เป็น True' }, note: { en: 'Yes: True and True is True, so the long road prints.', th: 'ใช่ True and True ได้ True จึงขึ้น long road' } },
        { id: 'd', text: { en: 'and needs only one side to be True.', th: 'and ต้องการแค่ฝั่งเดียวที่เป็น True' }, note: { en: 'That is or. and needs both sides.', th: 'แบบนั้นคือ or ส่วน and ต้องจริงทั้งสองฝั่ง' } },
      ] },
    },
    {
      id: 'string-true', phase: 'practise', program: 'string-true', points: 2,
      prompt: {
        en: 'Look closely at the quotes on line 1, then pick the card that shows on the screen.\nYou have a program with ok = "True", and 4 cards. Read every choice carefully.\nYou\'re done when you have picked 1 card.\nPress \'Check\'.\nYou\'ll learn: how quotes change what a box holds.',
        th: 'ดูเครื่องหมายคำพูดในบรรทัด 1 ให้ดี แล้วเลือกสิ่งที่ขึ้นบนจอ\nในหน้านี้มีโปรแกรมที่ ok = "True" และตัวเลือก 4 ข้อ อ่านทุกตัวเลือกให้ดี\nเสร็จเมื่อเลือกได้ 1 ข้อ\nกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: เครื่องหมายคำพูดเปลี่ยนค่าในกล่องอย่างไร',
      },
      hint: {
        en: 'A value in quotes is text. True with no quotes is a bool (a True/False value). Can text ever be equal to it?',
        th: 'ค่าที่มีเครื่องหมายคำพูดคือข้อความ ข้อความจะเท่ากับ True ที่ไม่มีเครื่องหมายคำพูดได้ไหม',
        math: [{ en: '"True" (text) and True (a bool) are different kinds of value', th: '"True" (ข้อความ) กับ True (ค่าความจริง) เป็นค่าคนละแบบ' }],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: 'yes', th: 'yes' }, note: { en: 'Look at the quotes on line 1: ok holds text. Can text be the same as the bool True?', th: 'ดูเครื่องหมายคำพูดในบรรทัด 1 ok เก็บข้อความ ข้อความจะเหมือนกับ True ที่เป็นค่าความจริงได้ไหม' } },
        { id: 'b', text: { en: 'no', th: 'no' }, note: { en: 'ok holds the text "True", and "True" == True is False, so the else road runs.', th: 'ok เก็บข้อความ "True" และ "True" == True เป็น False จึงไปทาง else' } },
        { id: 'c', text: { en: 'True', th: 'True' }, note: { en: 'The prints show yes or no here, never the comparison.', th: 'print ในข้อนี้ขึ้น yes หรือ no ไม่ได้ขึ้นผลการเปรียบเทียบ' } },
        { id: 'd', text: { en: 'An error', th: 'เกิดข้อผิดพลาด' }, note: { en: 'Comparing text with True is allowed: Python just works out True or False.', th: 'เปรียบเทียบข้อความกับ True ได้ Python แค่คิดออกมาเป็น True หรือ False' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: {
        en: 'Pick the word for the gap ____ on line 3 so the screen shows go.\nYou have a program with a = 4 and b = 9, and 3 word cards.\nYou\'re done when the screen shows go. If it is not right, you will see what it really does, and you can try another.\nPress \'Check\'. It runs the program with your word.\nYou\'ll learn: to tell and, or and not apart.',
        th: 'เลือกคำมาเติมช่อง ____ ในบรรทัด 3 ให้จอขึ้น go\nในหน้านี้มีโปรแกรมที่ a = 4 และ b = 9 และการ์ดคำ 3 ใบ\nเสร็จเมื่อจอขึ้น go ถ้ายังไม่ใช่ จะได้เห็นว่าจอขึ้นอะไร แล้วลองอันอื่นได้\nกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมกับคำที่เลือก\nสิ่งที่จะได้เรียนรู้: แยก and, or และ not ออกจากกัน',
      },
      hint: {
        en: 'Work out each side of the gap ____ first: is a > 5? Is b > 5? Then ask which word turns those two answers into True.',
        th: 'คิดสองฝั่งของช่อง ____ ก่อน: a > 5 ไหม b > 5 ไหม แล้วถามตัวเองว่าคำไหนทำให้สองคำตอบนั้นรวมเป็น True',
        math: [
          { en: 'and: both must be True; or: at least one', th: 'and: ต้องจริงทั้งคู่ or: จริงอย่างน้อยหนึ่ง' },
          { en: 'not goes in front of one question, never between two', th: 'not อยู่หน้าคำถามเดียว ไม่ได้อยู่ระหว่างสองคำถาม' },
        ],
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'and', text: { en: 'and', th: 'and' }, note: { en: 'and needs both: 4 > 5 is False, so the else runs: stop.', th: 'and ต้องจริงทั้งคู่ แต่ 4 > 5 เป็น False จึงไปทาง else: stop' } },
        { id: 'or', text: { en: 'or', th: 'or' }, note: { en: 'or needs only one: 9 > 5 is True, so go.', th: 'or ต้องการแค่ฝั่งเดียว: 9 > 5 เป็น True จึงขึ้น go' } },
        { id: 'not', text: { en: 'not', th: 'not' }, note: { en: 'not flips one question; it cannot join two. Python stops with SyntaxError: invalid syntax.', th: 'not กลับค่าคำถามเดียว เชื่อมสองคำถามไม่ได้ Python จึงหยุดด้วย SyntaxError: invalid syntax' } },
      ] },
    },
    {
      id: 'names', phase: 'learn', program: 'names', runner: 'names', points: 2,
      prompt: {
        en: 'Press \'Next line\' to the end, then tick every true sentence.\nYou have a program with boxes named yes and no, the \'Boxes\' panel and 4 sentences. Watch \'Boxes\': what is inside yes and no?\nYou\'re done when you have ticked every true sentence. There may be more than one.\nPress \'Check\'.\nYou\'ll learn: how to read True/False boxes in a chain.',
        th: 'กด \'บรรทัดถัดไป\' จนจบ แล้วติ๊กทุกข้อที่ถูก\nในหน้านี้มีโปรแกรมที่มีกล่องชื่อ yes กับ no ช่อง \'กล่อง\' และประโยค 4 ข้อ ดูช่อง \'กล่อง\' ว่าใน yes กับ no มีค่าอะไร\nเสร็จเมื่อติ๊กครบทุกข้อที่ถูก (อาจถูกหลายข้อ)\nกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: อ่านกล่อง True/False ในชุดป้าย',
      },
      hint: {
        en: 'Forget what the words mean in English. Read only the value inside each box, then follow the chain.',
        th: 'ลืมความหมายของคำในภาษาอังกฤษไปก่อน ดูแค่ค่าที่อยู่ในกล่องแต่ละใบ แล้วตามชุดป้ายไป',
        math: [{ en: 'if box: runs when the box holds True', th: 'if กล่อง: ทำงานเมื่อกล่องเก็บ True' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'A box name is only a label: look inside the box.', th: 'ชื่อกล่องเป็นแค่ป้ายชื่อ ต้องดูค่าข้างในกล่อง' }, note: { en: 'Yes: the box yes holds False.', th: 'ใช่ กล่อง yes เก็บ False' } },
        { id: 'b', text: { en: 'if yes: runs, because the word yes means True.', th: 'if yes: ทำงาน เพราะคำว่า yes แปลว่าใช่' }, note: { en: 'Python never reads the name\'s meaning. Look at what the box yes holds.', th: 'Python ไม่ได้อ่านความหมายของชื่อ ลองดูว่ากล่อง yes เก็บค่าอะไร' } },
        { id: 'c', text: { en: 'elif no: runs, because the box no holds True.', th: 'elif no: ทำงาน เพราะกล่อง no เก็บ True' }, note: { en: 'Yes: so B prints.', th: 'ใช่ จึงขึ้น B' } },
        { id: 'd', text: { en: 'Nothing prints, because no means False.', th: 'ไม่มีอะไรขึ้น เพราะ no แปลว่าไม่' }, note: { en: 'Python never reads what a name means. Look at what the box no holds.', th: 'Python ไม่ได้อ่านความหมายของชื่อ ลองดูว่ากล่อง no เก็บค่าอะไร' } },
      ] },
    },
    {
      id: 'flags', phase: 'practise', program: 'flags', points: 3,
      prompt: {
        en: 'Work out each sign from top to bottom, and type only what shows on the screen. Don\'t copy the code.\nYou have a program with x = 12 and the boxes big and even. print(big, even) shows both values on one line, with a space between them.\nYou\'re done when the box has one line for each print. Use a capital T and a capital F. Example: print(1 > 2, 5) shows False 5.\nPress \'Check\'.\nYou\'ll learn: how not, and, or and brackets work together.',
        th: 'คิดทีละป้ายจากบนลงล่าง แล้วพิมพ์ลงช่องเฉพาะสิ่งที่ขึ้นบนจอ ไม่ต้องลอกโค้ด\nในหน้านี้มีโปรแกรมที่ x = 12 และมีกล่อง big กับ even print(big, even) แสดงทั้งสองค่าในบรรทัดเดียว คั่นด้วยเว้นวรรค\nเสร็จเมื่อในช่องมี 1 บรรทัดต่อ print 1 ครั้ง (T กับ F ตัวใหญ่) ตัวอย่าง: print(1 > 2, 5) จอขึ้น False 5\nกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: not, and, or และวงเล็บทำงานร่วมกันอย่างไร',
      },
      hint: {
        en: 'Write down big and even first. not is done before and, and and before or. Brackets go first of all.',
        th: 'จดค่า big กับ even ไว้ก่อน ทำ not ก่อน and และทำ and ก่อน or ส่วนวงเล็บทำก่อนทั้งหมด',
        math: [
          { en: 'order: not, then and, then or', th: 'ลำดับ: not แล้ว and แล้ว or' },
          { en: 'not (p and q): work out p and q, then flip it', th: 'not (p and q): หา p and q ก่อน แล้วกลับค่า' },
        ],
      },
      ask: { kind: 'console' },
    },
    {
      id: 'fix', phase: 'fix', points: 5,
      prompt: {
        en: 'Fix the bugs in Captain Tao\'s road sign. Careful: there is more than one bug.\nYou have the program. It reads the fuel (a whole number), then the season: dry or wet.\nLine 1: long road if it is the dry season and the fuel is at least 30, otherwise short road.\nLine 2: dust in the dry season, puddles in the wet season.\nYou\'re done when we enter 40, then dry, and the screen shows long road on the first line and dust on the second.\nPress \'Run\' to see what happens now. When it works, press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: how to read True/False boxes in an if with and and not.',
        th: 'แก้บั๊ก (bug: จุดที่ผิดในโปรแกรม) ในป้ายถนนของกัปตันเต่า ระวังนะ บั๊กมีมากกว่า 1 ที่\nในหน้านี้มีโปรแกรมที่รับปริมาณน้ำมัน (เลขจำนวนเต็ม) แล้วตามด้วยฤดู: dry หรือ wet\nบรรทัดที่ 1: long road ถ้าเป็นหน้าแล้งและน้ำมันมีอย่างน้อย 30 ไม่อย่างนั้นขึ้น short road\nบรรทัดที่ 2: dust ในหน้าแล้ง และ puddles ในหน้าฝน\nเสร็จเมื่อเราป้อน 40 แล้วตามด้วย dry แล้วจอขึ้น long road ในบรรทัดแรก และ dust ในบรรทัดที่สอง\n{learner} กด \'รัน\' ดูก่อนว่าตอนนี้เกิดอะไรขึ้น พอแก้เสร็จแล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: อ่านกล่อง True/False ใน if ที่มี and กับ not',
      },
      hint: {
        en: 'There is no error message here: the program runs but shows the wrong roads. Look at what dry and full hold, and at what the ifs compare them with.',
        th: 'ข้อนี้ไม่มีข้อความแจ้งข้อผิดพลาด โปรแกรมทำงานได้แต่ขึ้นทางผิด ลองดูว่า dry กับ full เก็บค่าอะไร และ if เอาไปเทียบกับอะไร',
        math: [
          { en: 'dry and full hold True or False; "True" in quotes is text', th: 'dry กับ full เก็บ True หรือ False ส่วน "True" ที่มีเครื่องหมายคำพูดคือข้อความ' },
          { en: 'a bool never equals text, so that comparison is always False', th: 'ค่าความจริงไม่มีทางเท่ากับข้อความ การเปรียบเทียบแบบนั้นจึงเป็น False เสมอ' },
          { en: 'not dry is True in the wet season', th: 'not dry เป็น True ในหน้าฝน' },
        ],
      },
      ask: { kind: 'code', mode: 'fix', showHow: 'partial',
        starter: 'fuel = int(input())\nseason = input()\ndry = season == "dry"\nfull = fuel >= 30\nif dry == "True" and full == "True":\n    print("long road")\nelse:\n    print("short road")\nif not dry:\n    print("dust")\nelse:\n    print("puddles")\n',
        visibleCases: [{ id: 'case-1', input: ['40', 'dry'], expected: ['long road', 'dust'] }], skeleton: 'fuel = int(input())\nseason = input()\ndry = season == "dry"\nfull = fuel >= 30\n# check: dry and full already hold True or False\nif ___:\n    print("long road")\nelse:\n    print("short road")\n# check: not dry is True in which season?\nif not dry:\n    print(___)\nelse:\n    print(___)\n', skeletonTh: 'fuel = int(input())\nseason = input()\ndry = season == "dry"\nfull = fuel >= 30\n# ตรวจดู: dry กับ full เก็บ True หรือ False อยู่แล้ว\nif ___:\n    print("long road")\nelse:\n    print("short road")\n# ตรวจดู: not dry เป็น True ในฤดูไหน\nif not dry:\n    print(___)\nelse:\n    print(___)\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: {
        en: 'Write a program for Captain Tao\'s dust rule.\nYou have a starter with a numbered # note for each part.\nRead: the speed s (a whole number), then yes or no: is there a dust storm?\nPrint D if there is dust and s is more than 40. Print C if only one of those two things is true. Otherwise print A.\nYou\'re done when we enter 50, then no, and the screen shows C.\nPress \'Run\' to try it, then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: how to turn facts into True/False boxes and use them in a chain.',
        th: '{learner} ช่วยกัปตันเต่าเขียนโปรแกรมตามกฎฝุ่น\nในหน้านี้มีโค้ดตั้งต้นที่มีบรรทัด # บอกไว้ทีละส่วน\nส่วนรับค่า: รับความเร็ว s (เลขจำนวนเต็ม) แล้วตามด้วย yes หรือ no ว่ามีพายุฝุ่นไหม\nส่วนแสดงผล: ให้จอขึ้น D ถ้ามีฝุ่นและ s มากกว่า 40 ขึ้น C ถ้าจริงแค่ข้อเดียวจากสองข้อนี้ ไม่อย่างนั้นขึ้น A\nเสร็จเมื่อเราป้อน 50 แล้วตามด้วย no แล้วจอขึ้น C\nกด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: เปลี่ยนข้อเท็จจริงเป็นกล่อง True/False แล้วใช้ในชุดป้าย',
      },
      hint: {
        en: 'Turn each fact into a True/False box first, then write one if / elif / else chain: both, then one of them, then neither.',
        th: 'เปลี่ยนแต่ละเรื่องให้เป็นกล่อง True/False ก่อน แล้วเขียนชุดป้าย if / elif / else ชุดเดียว: จริงทั้งคู่ แล้วจริงอย่างเดียว แล้วไม่จริงเลย',
        math: [
          { en: 'a comparison gives True or False, so it can go straight into a box', th: 'การเปรียบเทียบให้ True หรือ False จึงใส่ลงกล่องได้เลย' },
          { en: 'more than 40: 40 itself is not more', th: 'มากกว่า 40: 40 เองไม่นับว่ามากกว่า' },
          { en: 'both: and; at least one: or (checked after both, so it means only one)', th: 'ทั้งคู่: and จริงอย่างน้อยหนึ่ง: or (ตรวจหลังป้าย and จึงหมายถึงจริงแค่อย่างเดียว)' },
        ],
      },
      ask: { kind: 'code', mode: 'write', showHow: 'partial',
        starter: '# 1. Read the speed s, then yes or no for a dust storm\n\n# 2. D if both, C if only one, otherwise A\n',
        visibleCases: [{ id: 'case-1', input: ['50', 'no'], expected: ['C'] }], skeleton: '# 1. Read: the speed, then yes/no turned into True or False\ns = int(input())\ndust = input() == ___\nfast = ___\n# 2. Both first, then one of them, then neither\nif dust ___ fast:\n    print("D")\nelif dust ___ fast:\n    print("C")\nelse:\n    print("A")\n', skeletonTh: '# 1. รับค่า: ความเร็ว แล้วตามด้วย yes/no ที่เปลี่ยนเป็น True หรือ False\ns = int(input())\ndust = input() == ___\nfast = ___\n# 2. จริงทั้งคู่ก่อน แล้วจริงอย่างเดียว แล้วไม่จริงเลย\nif dust ___ fast:\n    print("D")\nelif dust ___ fast:\n    print("C")\nelse:\n    print("A")\n' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2569, question 37 (its 11 lines as printed, the tab indents written as 4 spaces; the last print is ours).', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 37 (11 บรรทัดตามที่พิมพ์ในข้อสอบ เขียนย่อหน้าแท็บเป็น 4 ช่อง ส่วน print บรรทัดสุดท้ายเราเพิ่มเอง)' },
      prompt: {
        en: 'Work out what shows on the screen, and type only that. Don\'t copy the code.\nYou have a program from a real POSN paper! It has no input. The last line prints three values on one line, with a space between them.\nYou\'re done when the box has one line for each print. Example: print(1, True, 5) shows 1 True 5.\nPress \'Check\'. Stuck? Open \'Hint 1\' first (\'Hint 2\' shows the answer and halves your points).\nYou\'ll learn: how to work out a chain with True/False boxes, not, and and or.',
        th: 'คิดว่าจอจะขึ้นอะไร แล้วพิมพ์ลงช่องเฉพาะสิ่งนั้น ไม่ต้องลอกโค้ด\nในหน้านี้มีโจทย์ท้าทายจากข้อสอบ สอวน. จริง! โปรแกรมนี้ไม่มีการป้อนข้อมูล บรรทัดสุดท้ายทำให้จอขึ้น 3 ค่าในบรรทัดเดียว คั่นด้วยเว้นวรรค\nเสร็จเมื่อในช่องมี 1 บรรทัดต่อ print 1 ครั้ง ตัวอย่าง: print(1, True, 5) จอขึ้น 1 True 5\nกด \'ตรวจคำตอบ\' ถ้าติด เปิด \'คำใบ้ 1\' ก่อน (คำใบ้ 2 จะเฉลย คะแนนเหลือครึ่งเดียว)\nสิ่งที่จะได้เรียนรู้: คิดชุดป้ายที่มีกล่อง True/False กับ not, and และ or',
      },
      ask: { kind: 'console' },
    },
  ],
  hints: [
    { en: 'Look inside the boxes, not at the names: T holds False and F holds True. The chain runs only its first true branch.', th: 'ดูค่าในกล่อง อย่าดูที่ชื่อ: T เก็บ False และ F เก็บ True ชุดป้ายทำงานแค่ทางแรกที่เป็นจริง',
      math: [
        { en: 'not flips True and False', th: 'not กลับค่า True กับ False' },
        { en: 'p and q needs both True; p or q needs one', th: 'p and q ต้องจริงทั้งคู่ p or q จริงอย่างเดียวก็พอ' },
        { en: 'X % 3 = the remainder of X ÷ 3', th: 'X % 3 = เศษของ X ÷ 3' },
      ] },
    { en: 'The boxes first, then each sign:', th: 'ดูค่าในกล่องก่อน แล้วคิดทีละป้าย:',
      math: [
        { en: 'T = False, F = True, X = 10', th: 'T = False, F = True, X = 10' },
        { en: 'T == True: False == True → False, so A is skipped', th: 'T == True: False == True → False จึงข้าม A' },
        { en: 'not T = True; X % 3 = 10 % 3 = 1, and 1 == 0 → False; True and False → False, so B is skipped', th: 'not T = True; X % 3 = 10 % 3 = 1 และ 1 == 0 → False; True and False → False จึงข้าม B' },
        { en: 'T == False → True, so the or is True: C prints', th: 'T == False → True ดังนั้น or เป็น True: ขึ้น C' },
        { en: 'last line: not T = True, X % 3 = 1, F == False → False, so it shows True 1 False', th: 'บรรทัดสุดท้าย: not T = True, X % 3 = 1, F == False → False จึงขึ้น True 1 False' },
      ] },
  ],
  recap: {
    en: 'A box can hold True or False, and if can use it directly: if rain:. not flips, and needs both, or needs one. "True" in quotes is text, never True, and a box\'s name never tells you what is inside.',
    th: 'กล่องเก็บ True หรือ False ได้ และ if ใช้กล่องได้เลย เช่น if rain: ส่วน not กลับค่า and ต้องจริงทั้งคู่ or จริงอย่างเดียวก็พอ "True" ที่มีเครื่องหมายคำพูดคือข้อความ ไม่ใช่ True และชื่อกล่องไม่ได้บอกว่าข้างในมีอะไร',
  },
  notePrompt: { en: 'Which box name tricked you, and how will you check next time?', th: 'ชื่อกล่องไหนที่หลอกได้ และครั้งหน้าจะตรวจอย่างไร' },
  trap: {
    line: 4, code: 'if T == True:', habit: null,
    trap: { en: 'T sounds like True, so T == True seems true.', th: 'T ฟังดูเหมือน True เลยคิดว่า T == True เป็นจริง' },
    rule: { en: 'A name is only a label: look in the box. Here T holds False.', th: 'ชื่อเป็นแค่ป้ายชื่อ ต้องดูค่าในกล่อง ข้อนี้ T เก็บ False' },
  },
};
