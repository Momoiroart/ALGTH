// PY2 L1: if and else (module 2, Decisions; the Owner-approved content checkpoint of 18 Oct). Our own programs, then fix
// and write code steps, and the challenge from POSN 2568 Q34 (its 6 lines as printed, then the same if/else twice more with
// new values), recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and model
// programs are in pysteps-keys/posn-py2-l1.json, not here.
import type { PyStepsLesson } from './types.ts';

export const posnPy2L1: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py2-l1', module: 'posn-py-decisions', order: 1, time: 25, language: 'python',
  title: { en: 'if and else: one road or the other', th: 'if กับ else: เลือกทางใดทางหนึ่ง' },
  story: {
    en: 'The first fork: one sign, two roads. Pong checks the fuel gauge, and the code sends the rover left or right.',
    th: 'ทางแยกแรก ป้ายเดียวสองทาง ป๋องตรวจเกจน้ำมัน (มาตรวัดน้ำมัน) แล้วโค้ดพารถไปทางซ้ายหรือขวา',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'fork', points: 0,
      prompt: {
        en: 'The rover reaches its first fork. if n > 5: asks a question. The indented line under it runs only when the answer is True. What shows on the screen? Pick 1, then press \'Check\'. Just guess, this one has no points.',
        th: 'รถมาถึงทางแยกแรก if n > 5: คือการถามคำถาม บรรทัดที่ย่อหน้าอยู่ข้างใต้จะทำงานก็ต่อเมื่อคำตอบเป็น True จอจะขึ้นอะไร เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ทายได้เลย ข้อนี้ไม่คิดคะแนน',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: 'long road\ndone', th: 'long road\ndone' }, note: { en: 'n is 7, so n > 5 is True and the indented line runs. print("done") has no indent, so it runs either way.', th: 'n คือ 7 จึงได้ n > 5 เป็น True บรรทัดที่ย่อหน้าจึงทำงาน ส่วน print("done") ไม่ได้ย่อหน้า จึงทำงานเสมอ' } },
        { id: 'b', text: { en: 'done', th: 'done' }, note: { en: 'Work out n > 5 first: is it True or False? That tells you whether the indented line runs.', th: 'คิดก่อนว่า n > 5 เป็น True หรือ False คำตอบนี้บอกว่าบรรทัดที่ย่อหน้าจะทำงานหรือไม่' } },
        { id: 'c', text: { en: 'long road', th: 'long road' }, note: { en: 'Look at the spaces in front of print("done"): is it inside the if?', th: 'ลองดูช่องว่างหน้า print("done") บรรทัดนี้อยู่ในส่วนของ if หรือเปล่า' } },
        { id: 'd', text: { en: 'An error', th: 'เกิดข้อผิดพลาด' }, note: { en: 'The if line ends with a colon and its line is indented, so this runs fine.', th: 'บรรทัด if ลงท้ายด้วยโคลอน และบรรทัดข้างใต้ย่อหน้าแล้ว จึงทำงานได้ปกติ' } },
      ] },
    },
    {
      id: 'branch', phase: 'learn', program: 'branch', runner: 'branch', points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch which print the arrow jumps to. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ ดูว่าลูกศรกระโดดไปที่ print ไหน 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Step to the end and count the lines the arrow visited. water is 12: is 12 at least 10?',
        th: 'กดจนจบแล้วนับว่าลูกศรผ่านบรรทัดไหนบ้าง water คือ 12 แล้ว 12 มีค่าอย่างน้อย 10 ไหม',
        math: [{ en: 'if … else …: exactly one of the two blocks runs', th: 'if … else …: ทำงานแค่หนึ่งในสองส่วนเท่านั้น' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'Only one of the two branches runs.', th: 'มีแค่ทางเดียวจากสองทางที่ทำงาน' }, note: { en: 'Yes: 12 >= 10 is True, so go prints and the else block is skipped.', th: 'ใช่ 12 >= 10 เป็น True จึงขึ้น go และข้ามส่วน else ไป' } },
        { id: 'b', text: { en: 'Both print("go") and print("wait") run.', th: 'ทั้ง print("go") และ print("wait") ทำงาน' }, note: { en: 'Step through again and watch the arrow: does it ever visit print("wait")?', th: 'กดทีละบรรทัดอีกรอบ แล้วดูว่าลูกศรไปที่ print("wait") บ้างไหม' } },
        { id: 'c', text: { en: 'else has no question of its own: it runs when the if is False.', th: 'else ไม่มีคำถามของตัวเอง จะทำงานเมื่อ if เป็น False' }, note: { en: 'Yes: else: is just the other road.', th: 'ใช่ else: คืออีกทางหนึ่งเท่านั้น' } },
        { id: 'd', text: { en: 'print("end") runs only after the else branch.', th: 'print("end") ทำงานหลังจากทาง else เท่านั้น' }, note: { en: 'print("end") has no indent, so it runs after either road.', th: 'print("end") ไม่ได้ย่อหน้า จึงทำงานไม่ว่าจะไปทางไหน' } },
      ] },
    },
    {
      id: 'parity', phase: 'practise', program: 'parity', points: 2,
      prompt: {
        en: '% gives the remainder of a division, so n % 2 == 0 asks "is n even?". What shows on the screen? Pick 1, then press \'Check\'.',
        th: '% ให้เศษจากการหาร ดังนั้น n % 2 == 0 คือการถามว่า n เป็นเลขคู่ไหม จอจะขึ้นอะไร เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Work out n % 2 first, then compare it with 0. True picks the if road, False the else road.',
        th: 'คิด n % 2 ก่อน แล้วเทียบกับ 0 ถ้าเป็น True ไปทาง if ถ้าเป็น False ไปทาง else',
        math: [{ en: 'n % 2 = the remainder of n ÷ 2 (0 for even, 1 for odd)', th: 'n % 2 = เศษของ n ÷ 2 (เลขคู่ได้ 0 เลขคี่ได้ 1)' }],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: 'even', th: 'even' }, note: { en: 'even needs n % 2 == 0. Work out 15 % 2 first, then compare it with 0.', th: 'จะขึ้น even ได้ n % 2 ต้องเท่ากับ 0 ลองคิด 15 % 2 ก่อน แล้วเทียบกับ 0' } },
        { id: 'b', text: { en: 'odd', th: 'odd' }, note: { en: '15 % 2 = 1, and 1 == 0 is False, so the else road runs.', th: '15 % 2 = 1 และ 1 == 0 เป็น False จึงไปทาง else' } },
        { id: 'c', text: { en: 'even\nodd', th: 'even\nodd' }, note: { en: 'if/else runs exactly one of its two roads.', th: 'if/else ทำงานแค่หนึ่งในสองทางเท่านั้น' } },
        { id: 'd', text: { en: 'An error', th: 'เกิดข้อผิดพลาด' }, note: { en: '% works fine inside an if question.', th: 'ใช้ % ในคำถามของ if ได้ปกติ' } },
      ] },
    },
    {
      id: 'indent', phase: 'learn', program: 'indent', runner: 'indent', points: 2,
      prompt: {
        en: '1) Press \'Next line\' to the end. Look at the spaces in front of each print. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนจบ ดูช่องว่างหน้า print แต่ละบรรทัด 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Lines with the same 4 spaces under the if line are its block. x is 3: is 3 > 5? Watch where the arrow goes next.',
        th: 'บรรทัดที่ย่อหน้า 4 ช่องเท่ากันใต้บรรทัด if คือส่วนของ if นั้น x คือ 3 แล้ว 3 > 5 ไหม ดูว่าลูกศรไปไหนต่อ',
        math: [{ en: 'indented under if = runs only when the question is True', th: 'ย่อหน้าใต้ if = ทำงานเมื่อคำตอบเป็น True เท่านั้น' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'Only print("A") belongs to the if; print("B") always runs.', th: 'มีแค่ print("A") ที่เป็นของ if ส่วน print("B") ทำงานเสมอ' }, note: { en: 'Count the spaces in front of print("B"): does it line up with print("A")?', th: 'ลองนับช่องว่างหน้า print("B") ดูว่าตรงแนวเดียวกับ print("A") ไหม' } },
        { id: 'b', text: { en: 'The indented lines A and B both belong to the if.', th: 'บรรทัด A และ B ที่ย่อหน้าเป็นของ if ทั้งคู่' }, note: { en: 'Yes: 3 > 5 is False, so the arrow skips both of them.', th: 'ใช่ 3 > 5 เป็น False ลูกศรจึงข้ามทั้งสองบรรทัด' } },
        { id: 'c', text: { en: 'print("C") has no indent, so it runs whether the if is True or False.', th: 'print("C") ไม่ได้ย่อหน้า จึงทำงานไม่ว่า if จะเป็น True หรือ False' }, note: { en: 'Yes: C is after the block.', th: 'ใช่ C อยู่ต่อจากส่วนของ if' } },
        { id: 'd', text: { en: 'x > 5 is False, so the program stops at the if.', th: 'x > 5 เป็น False โปรแกรมจึงหยุดที่ if' }, note: { en: 'Keep pressing \'Next line\' after the if: does the arrow really stop there?', th: 'กด \'บรรทัดถัดไป\' ต่อหลังบรรทัด if ลูกศรหยุดอยู่ตรงนั้นจริงไหม' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: {
        en: 'One sign is missing on line 3 (the ____). a and b are both 4. Pick the sign that makes the screen show same, then press \'Check\'. If it is not right, you will see what that sign really does, and you can try another.',
        th: 'บรรทัด 3 มีเครื่องหมายหายไป 1 ตัว (ตรง ____) a กับ b เป็น 4 ทั้งคู่ เลือกเครื่องหมายที่ทำให้จอขึ้น same แล้วกด \'ตรวจคำตอบ\' ถ้ายังไม่ใช่ จะได้เห็นว่าเครื่องหมายนั้นทำให้เกิดอะไร แล้วลองตัวอื่นได้',
      },
      hint: {
        en: 'The if line needs a question: "is a equal to b?". Which card asks that, and which one puts a value in a box?',
        th: 'บรรทัด if ต้องเป็นคำถาม: a เท่ากับ b ไหม การ์ดไหนเป็นการถามแบบนั้น และการ์ดไหนเป็นการใส่ค่าลงกล่อง',
        math: [
          { en: '== asks "equal?"; != asks "not equal?"', th: '== ถามว่าเท่ากันไหม != ถามว่าไม่เท่ากันใช่ไหม' },
          { en: '= puts a value in a box', th: '= คือการใส่ค่าลงกล่อง' },
        ],
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'eq', text: { en: '==', th: '==' }, note: { en: '== asks "is a equal to b?". 4 == 4 is True, so same.', th: '== ถามว่า a เท่ากับ b ไหม 4 == 4 เป็น True จึงขึ้น same' } },
        { id: 'assign', text: { en: '=', th: '=' }, note: { en: '= puts a value in a box. In an if line, Python stops with a SyntaxError before anything runs.', th: '= คือการใส่ค่าลงกล่อง ถ้าอยู่ในบรรทัด if Python จะหยุดด้วย SyntaxError ก่อนที่อะไรจะทำงาน' } },
        { id: 'ne', text: { en: '!=', th: '!=' }, note: { en: '!= asks "not equal?". 4 != 4 is False, so the else runs: different.', th: '!= ถามว่าไม่เท่ากันใช่ไหม 4 != 4 เป็น False จึงไปทาง else: different' } },
      ] },
    },
    {
      id: 'two-signs', phase: 'practise', program: 'signs', points: 3,
      prompt: {
        en: 'Don\'t copy the code. These are two separate signs, and each if/else prints one line. Work out in your head what shows on the screen, and type only that: one line for each print, no quotes.',
        th: 'ไม่ต้องลอกโค้ด โค้ดนี้มีป้ายสองป้ายแยกกัน แต่ละ if/else ทำให้จอขึ้น 1 บรรทัด ลองคิดในใจว่าจอจะขึ้นอะไร แล้วพิมพ์ลงช่องเฉพาะสิ่งนั้น print 1 ครั้ง = 1 บรรทัด ไม่ต้องใส่เครื่องหมายคำพูด',
      },
      hint: {
        en: 'Work out each sign on its own, top to bottom: first the sum on the left of the comparison, then the comparison.',
        th: 'คิดทีละป้ายจากบนลงล่าง: คำนวณฝั่งซ้ายของการเปรียบเทียบก่อน แล้วค่อยเปรียบเทียบ',
        math: [
          { en: 'a % b = the remainder of a ÷ b', th: 'a % b = เศษของ a ÷ b' },
          { en: 'a // b = how many whole times b fits in a', th: 'a // b = b ใส่ลงใน a ได้กี่ครั้งเต็ม' },
        ],
      },
      ask: { kind: 'console' },
    },
    {
      id: 'fix', phase: 'fix', points: 5,
      prompt: {
        en: 'Pong reads the fuel gauge (a whole number). The program should show 2 lines.\nLine 1: long if the fuel is at least 20, otherwise short.\nLine 2: full if the fuel is exactly 40, otherwise not full.\nExample: we enter 25, so the screen should show long on the first line and not full on the second.\nPress \'Run\' to see what happens now, fix the bugs, then press \'Check\'. Careful: there is more than one bug.',
        th: 'ป๋องอ่านเกจน้ำมัน (เลขจำนวนเต็ม) จอควรขึ้น 2 บรรทัด\nบรรทัดที่ 1: long ถ้าน้ำมันมีอย่างน้อย 20 ไม่อย่างนั้นขึ้น short\nบรรทัดที่ 2: full ถ้าน้ำมันเท่ากับ 40 พอดี ไม่อย่างนั้นขึ้น not full\nตัวอย่าง: เราป้อน 25 จอจึงควรขึ้น long ในบรรทัดแรก และ not full ในบรรทัดที่สอง\n{learner} กด \'รัน\' ดูก่อนว่าตอนนี้เกิดอะไรขึ้น แก้บั๊ก (bug: จุดที่ผิดในโปรแกรม) ให้ถูก แล้วกด \'ตรวจคำตอบ\' ระวังนะ บั๊กมีมากกว่า 1 ที่',
      },
      hint: {
        en: 'Read the error first: which line stops? After each fix, press \'Run\' again. Then think about the edge: what should a fuel of exactly 20 show?',
        th: 'อ่านข้อความแจ้งข้อผิดพลาดก่อนว่าหยุดที่บรรทัดไหน แก้แต่ละครั้งแล้วกด \'รัน\' ใหม่ จากนั้นคิดถึงค่าขอบ: น้ำมัน 20 พอดีควรขึ้นอะไร',
        math: [
          { en: 'An if line ends with a colon :', th: 'บรรทัด if ต้องลงท้ายด้วยโคลอน :' },
          { en: 'at least 20 means 20 counts too: >=', th: 'อย่างน้อย 20 หมายถึงนับ 20 ด้วย: >=' },
          { en: '= puts a value in a box; == asks whether two values are equal', th: '= ใส่ค่าลงกล่อง ส่วน == ถามว่าสองค่าเท่ากันไหม' },
        ],
      },
      ask: { kind: 'code', mode: 'fix',
        starter: 'fuel = int(input())\nif fuel > 20\n    print("long")\nelse:\n    print("short")\nif fuel = 40:\n    print("full")\nelse:\n    print("not full")\n',
        visibleCases: [{ id: 'case-1', input: ['25'], expected: ['long', 'not full'] }], skeleton: 'fuel = int(input())\n# check: what must an if line end with? Does 20 count?\nif fuel ___ 20___\n    print("long")\nelse:\n    print("short")\n# check: does = ask a question, or put a value in a box?\nif fuel ___ 40:\n    print("full")\nelse:\n    print("not full")\n', skeletonTh: 'fuel = int(input())\n# ตรวจดู: บรรทัด if ต้องลงท้ายด้วยอะไร และนับ 20 ด้วยไหม\nif fuel ___ 20___\n    print("long")\nelse:\n    print("short")\n# ตรวจดู: = เป็นการถาม หรือเป็นการใส่ค่าลงกล่อง\nif fuel ___ 40:\n    print("full")\nelse:\n    print("not full")\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: {
        en: 'Two zebra herds meet at the waterhole. Write a program.\nRead: 2 whole numbers, herd a, then herd b.\nPrint 2 lines.\nLine 1: pairs if a + b is even, otherwise one left.\nLine 2: big if a × b is more than 50, otherwise small.\nExample: we enter 3 and then 5. The screen should show pairs on the first line and small on the second.\nPress \'Run\' to try it, then press \'Check\'.',
        th: 'ม้าลายสองฝูงมาเจอกันที่แหล่งน้ำ {learner} ช่วยเขียนโปรแกรม\nส่วนรับค่า: รับเลขจำนวนเต็ม 2 ตัว ฝูง a แล้วตามด้วยฝูง b\nส่วนแสดงผล: ให้จอขึ้น 2 บรรทัด\nบรรทัดที่ 1: pairs ถ้า a + b เป็นเลขคู่ ไม่อย่างนั้นขึ้น one left\nบรรทัดที่ 2: big ถ้า a × b มากกว่า 50 ไม่อย่างนั้นขึ้น small\nตัวอย่าง: เราป้อน 3 แล้วตามด้วย 5 จอควรขึ้น pairs ในบรรทัดแรก และ small ในบรรทัดที่สอง\nกด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Read each number into its own box with int(input()). Then write two separate if/else signs, one for each line.',
        th: 'รับเลขแต่ละตัวด้วย int(input()) ใส่กล่องแยกกัน ตัวละกล่อง แล้วเขียน if/else สองป้ายแยกกัน ป้ายละบรรทัด',
        math: [
          { en: 'even: the remainder after ÷ 2 is 0 (n % 2 == 0)', th: 'เลขคู่: เศษจากการหารด้วย 2 เป็น 0 (n % 2 == 0)' },
          { en: 'brackets first: add a and b, then take % 2', th: 'วงเล็บก่อน: บวก a กับ b แล้วค่อยหา % 2' },
          { en: 'more than 50: > 50 (50 itself is not more)', th: 'มากกว่า 50: > 50 (50 เองไม่นับว่ามากกว่า)' },
        ],
      },
      ask: { kind: 'code', mode: 'write',
        starter: '# 1. Read a, then b (whole numbers)\n\n# 2. Line 1: pairs if a + b is even, otherwise one left\n\n# 3. Line 2: big if a × b is more than 50, otherwise small\n',
        visibleCases: [{ id: 'case-1', input: ['3', '5'], expected: ['pairs', 'small'] }], skeleton: '# 1. Read: a, then b\na = int(input())\nb = ___\n# 2. Line 1: even means the remainder after ÷ 2 is 0\nif (a + b) % 2 == ___:\n    print("pairs")\nelse:\n    print(___)\n# 3. Line 2: a new if, checked on its own\nif a * b ___ 50:\n    print("big")\nelse:\n    print("small")\n', skeletonTh: '# 1. รับค่า: a แล้วตามด้วย b\na = int(input())\nb = ___\n# 2. บรรทัดที่ 1: เลขคู่คือหารด้วย 2 แล้วเหลือเศษ 0\nif (a + b) % 2 == ___:\n    print("pairs")\nelse:\n    print(___)\n# 3. บรรทัดที่ 2: if ใหม่ ตรวจแยกกัน\nif a * b ___ 50:\n    print("big")\nelse:\n    print("small")\n' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2568, question 34 (its 6 lines as printed; the same if/else twice more with new values is ours).', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2568 ข้อ 34 (6 บรรทัดแรกตามที่พิมพ์ในข้อสอบ ส่วน if/else อีก 2 รอบที่ใช้ค่าใหม่ เราเพิ่มเอง)' },
      prompt: {
        en: 'Challenge from a real POSN paper! This program has no input. Each if/else prints one line. Type only what shows on the screen, one line per print, not the code. Stuck? Open \'Hint 1\' first (\'Hint 2\' shows the answer and halves your points).',
        th: 'โจทย์ท้าทายจากข้อสอบ สอวน. จริง! โปรแกรมนี้ไม่มีการป้อนข้อมูล แต่ละ if/else ทำให้จอขึ้น 1 บรรทัด พิมพ์ลงช่องเฉพาะสิ่งที่ขึ้นบนจอ print 1 ครั้ง = 1 บรรทัด ไม่ต้องลอกโค้ด ถ้าติด เปิด \'คำใบ้ 1\' ก่อน (คำใบ้ 2 จะเฉลย คะแนนเหลือครึ่งเดียว)',
      },
      ask: { kind: 'console' },
    },
  ],
  hints: [
    { en: '* and % are worked from left to right: x * y first, then % 2. Keep the boxes in mind: y and then x get new values.', th: '* กับ % คิดจากซ้ายไปขวา: x * y ก่อน แล้วค่อย % 2 จำค่าในกล่องไว้ด้วย เพราะ y แล้วก็ x ได้ค่าใหม่',
      math: [
        { en: 'x * y % 2 = (x * y) % 2', th: 'x * y % 2 = (x * y) % 2' },
        { en: 'remainder 0 → the if road (A); otherwise the else road (B)', th: 'เศษเป็น 0 → ทาง if (A) ไม่อย่างนั้นไปทาง else (B)' },
      ] },
    { en: 'Each if/else, one at a time:', th: 'คิดทีละ if/else:',
      math: [
        { en: 'x = 4, y = 3: 4 * 3 = 12, 12 % 2 = 0 → A', th: 'x = 4, y = 3: 4 * 3 = 12, 12 % 2 = 0 → A' },
        { en: 'y = 5: 4 * 5 = 20, 20 % 2 = 0 → A', th: 'y = 5: 4 * 5 = 20, 20 % 2 = 0 → A' },
        { en: 'x = 3: 3 * 5 = 15, 15 % 2 = 1 → B', th: 'x = 3: 3 * 5 = 15, 15 % 2 = 1 → B' },
      ] },
  ],
  recap: {
    en: 'if asks a question. Its indented block runs only when the answer is True, and else runs when it is False: exactly one of the two. A line after the block always runs. == asks; = puts a value in a box.',
    th: 'if คือการถามคำถาม ส่วนที่ย่อหน้าอยู่จะทำงานเมื่อคำตอบเป็น True เท่านั้น และ else ทำงานเมื่อเป็น False จึงทำงานแค่หนึ่งในสองทาง บรรทัดที่อยู่ต่อจากส่วนนั้นทำงานเสมอ == คือการถาม ส่วน = คือการใส่ค่าลงกล่อง',
  },
  notePrompt: { en: 'How do you tell which lines belong to an if?', th: 'ดูอย่างไรว่าบรรทัดไหนเป็นของ if' },
  trap: {
    line: 3, code: 'if a == b:', habit: null,
    trap: { en: '= and == look alike, so if a = b: seems fine too.', th: '= กับ == หน้าตาคล้ายกัน เลยคิดว่า if a = b: ก็ใช้ได้' },
    rule: { en: 'An if asks with ==. = only puts a value in a box, and in an if line it is a SyntaxError.', th: 'if ต้องถามด้วย == ส่วน = แค่ใส่ค่าลงกล่อง และถ้าอยู่ในบรรทัด if จะเกิด SyntaxError' },
  },
};
