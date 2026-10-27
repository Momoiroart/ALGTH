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
        en: 'Guess what shows on the screen.\nYou have a short program and 4 cards. The rover reaches its first fork. if n > 5: asks a question. The indented line under it runs only when the answer is True.\nYou\'re done when you have picked 1 card. Just guess, this one has no points.\nPress \'Check\'.\nYou\'ll learn: how if decides whether a line runs.',
        th: 'ทายดูว่าจอจะขึ้นอะไร\nในหน้านี้มีโปรแกรมสั้น ๆ และตัวเลือก 4 ข้อ รถมาถึงทางแยกแรก if n > 5: คือการถามคำถาม บรรทัดที่ย่อหน้าอยู่ข้างใต้จะทำงานก็ต่อเมื่อคำตอบเป็น True\nเสร็จเมื่อเลือกได้ 1 ข้อ ทายได้เลย ข้อนี้ไม่คิดคะแนน\nกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: if ตัดสินอย่างไรว่าบรรทัดไหนทำงาน',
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
        en: 'Press \'Next line\' until the program finishes, then tick every true sentence.\nYou have a program with if and else, and 4 sentences. Watch which print the arrow jumps to.\nYou\'re done when you have ticked every true sentence. There may be more than one.\nPress \'Check\'.\nYou\'ll learn: how the arrow moves through if and else.',
        th: 'กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ แล้วติ๊กทุกข้อที่ถูก\nในหน้านี้มีโปรแกรมที่มี if กับ else และประโยค 4 ข้อ ดูว่าลูกศรกระโดดไปที่ print ไหน\nเสร็จเมื่อติ๊กครบทุกข้อที่ถูก (อาจถูกหลายข้อ)\nกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ลูกศรเดินผ่าน if กับ else อย่างไร',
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
        en: 'Work out what shows on the screen, then pick that card.\nYou have a program with n = 15, and 4 cards. % gives the remainder of a division, so n % 2 == 0 asks "is n even?".\nYou\'re done when you have picked 1 card.\nPress \'Check\'.\nYou\'ll learn: how to use % in the question of an if.',
        th: 'คิดว่าจอจะขึ้นอะไร แล้วเลือกข้อนั้น\nในหน้านี้มีโปรแกรมที่ n = 15 และตัวเลือก 4 ข้อ % ให้เศษจากการหาร ดังนั้น n % 2 == 0 คือการถามว่า n เป็นเลขคู่ไหม\nเสร็จเมื่อเลือกได้ 1 ข้อ\nกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ใช้ % ในคำถามของ if',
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
        en: 'Press \'Next line\' to the end, then tick every true sentence.\nYou have a program with x = 3, one if and 3 prints, and 4 sentences. Look at the spaces in front of each print.\nYou\'re done when you have ticked every true sentence. There may be more than one.\nPress \'Check\'.\nYou\'ll learn: how the spaces in front of a line show what sits under an if.',
        th: 'กด \'บรรทัดถัดไป\' จนจบ แล้วติ๊กทุกข้อที่ถูก\nในหน้านี้มีโปรแกรมที่ x = 3 มี if 1 ตัว print 3 บรรทัด และประโยค 4 ข้อ ดูช่องว่างหน้า print แต่ละบรรทัด\nเสร็จเมื่อติ๊กครบทุกข้อที่ถูก (อาจถูกหลายข้อ)\nกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ช่องว่างหน้าบรรทัดบอกว่าบรรทัดไหนอยู่ใต้ if',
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
        en: 'Pick the sign for the gap ____ on line 3 so the screen shows same.\nYou have a program where a and b are both 4, and 3 sign cards.\nYou\'re done when the screen shows same. If it is not right, you will see what it really does, and you can try another.\nPress \'Check\'. It runs the program with your sign.\nYou\'ll learn: to tell the signs =, == and != apart.',
        th: 'เลือกเครื่องหมายมาเติมช่อง ____ ในบรรทัด 3 ให้จอขึ้น same\nในหน้านี้มีโปรแกรมที่ a กับ b เป็น 4 ทั้งคู่ และการ์ดเครื่องหมาย 3 ใบ\nเสร็จเมื่อจอขึ้น same ถ้ายังไม่ใช่ จะได้เห็นว่าจอขึ้นอะไร แล้วลองอันอื่นได้\nกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมกับเครื่องหมายที่เลือก\nสิ่งที่จะได้เรียนรู้: แยกเครื่องหมาย =, == และ != ออกจากกัน',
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
        en: 'Work out in your head what shows on the screen, and type only that. Don\'t copy the code.\nYou have a program with two separate signs. Each if/else prints one line.\nYou\'re done when the box has one line for each print, no quotes. Example: for print("hi") then print(5), you type:\nhi\n5\nPress \'Check\'.\nYou\'ll learn: how to work out two separate if/else signs, one after the other.',
        th: 'คิดในใจว่าจอจะขึ้นอะไร แล้วพิมพ์ลงช่องเฉพาะสิ่งนั้น ไม่ต้องลอกโค้ด\nในหน้านี้มีโค้ดที่มีป้ายสองป้ายแยกกัน แต่ละ if/else ทำให้จอขึ้น 1 บรรทัด\nเสร็จเมื่อในช่องมี 1 บรรทัดต่อ print 1 ครั้ง ไม่ต้องใส่เครื่องหมายคำพูด ตัวอย่าง: ถ้าโค้ดคือ print("hi") แล้ว print(5) ให้พิมพ์ลงช่องว่า\nhi\n5\nกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: คิดป้าย if/else สองป้ายที่แยกกัน ทีละป้าย',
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
        en: 'Fix the bugs in Pong\'s fuel program. Careful: there is more than one bug.\nYou have Pong\'s program. It reads the fuel gauge (a whole number) and should show 2 lines.\nLine 1: long if the fuel is at least 20, otherwise short.\nLine 2: full if the fuel is exactly 40, otherwise not full.\nYou\'re done when we enter 25 and the screen shows long on the first line and not full on the second.\nPress \'Run\' to see what happens now. When it works, press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: how to read an error and fix the signs in if/else.',
        th: 'แก้บั๊ก (bug: จุดที่ผิดในโปรแกรม) ในโปรแกรมน้ำมันของป๋อง ระวังนะ บั๊กมีมากกว่า 1 ที่\nในหน้านี้มีโปรแกรมของป๋อง รับค่าจากเกจน้ำมัน (หน้าปัดบอกระดับน้ำมัน) เป็นเลขจำนวนเต็ม แล้วจอควรขึ้น 2 บรรทัด\nบรรทัดที่ 1: long ถ้าน้ำมันมีอย่างน้อย 20 ไม่อย่างนั้นขึ้น short\nบรรทัดที่ 2: full ถ้าน้ำมันเท่ากับ 40 พอดี ไม่อย่างนั้นขึ้น not full\nเสร็จเมื่อเราป้อน 25 แล้วจอขึ้น long ในบรรทัดแรก และ not full ในบรรทัดที่สอง\n{learner} กด \'รัน\' ดูก่อนว่าตอนนี้เกิดอะไรขึ้น พอแก้เสร็จแล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: อ่านข้อความแจ้งข้อผิดพลาด แล้วแก้เครื่องหมายใน if/else',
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
        en: 'Write a program for the two zebra herds that meet at the waterhole.\nYou have a starter with a numbered # note for each part.\nRead: 2 whole numbers, herd a, then herd b.\nPrint 2 lines.\nLine 1: pairs if a + b is even, otherwise one left.\nLine 2: big if a × b is more than 50, otherwise small.\nYou\'re done when we enter 3, then 5, and the screen shows pairs on the first line and small on the second.\nPress \'Run\' to try it, then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: how to write two separate if/else signs in your own program.',
        th: '{learner} ช่วยเขียนโปรแกรมให้ม้าลายสองฝูงที่มาเจอกันที่แหล่งน้ำ\nในหน้านี้มีโค้ดตั้งต้นที่มีบรรทัด # บอกไว้ทีละส่วน\nส่วนรับค่า: รับเลขจำนวนเต็ม 2 ตัว ฝูง a แล้วตามด้วยฝูง b\nส่วนแสดงผล: ให้จอขึ้น 2 บรรทัด\nบรรทัดที่ 1: pairs ถ้า a + b เป็นเลขคู่ ไม่อย่างนั้นขึ้น one left\nบรรทัดที่ 2: big ถ้า a × b มากกว่า 50 ไม่อย่างนั้นขึ้น small\nเสร็จเมื่อเราป้อน 3 แล้วตามด้วย 5 แล้วจอขึ้น pairs ในบรรทัดแรก และ small ในบรรทัดที่สอง\nกด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: เขียนป้าย if/else สองป้ายแยกกันในโปรแกรมที่เขียนเอง',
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
        en: 'Work out what shows on the screen, and type only that. Don\'t copy the code.\nYou have a program from a real POSN paper! It has no input. Each if/else prints one line.\nYou\'re done when the box has one line for each print. Example: for print("hi") then print(5), you type:\nhi\n5\nPress \'Check\'. Stuck? Open \'Hint 1\' first (\'Hint 2\' shows the answer and halves your points).\nYou\'ll learn: how a box that changes value can change the road an if takes.',
        th: 'คิดว่าจอจะขึ้นอะไร แล้วพิมพ์ลงช่องเฉพาะสิ่งนั้น ไม่ต้องลอกโค้ด\nในหน้านี้มีโจทย์ท้าทายจากข้อสอบ สอวน. จริง! โปรแกรมนี้ไม่มีการป้อนข้อมูล แต่ละ if/else ทำให้จอขึ้น 1 บรรทัด\nเสร็จเมื่อในช่องมี 1 บรรทัดต่อ print 1 ครั้ง ตัวอย่าง: ถ้าโค้ดคือ print("hi") แล้ว print(5) ให้พิมพ์ลงช่องว่า\nhi\n5\nกด \'ตรวจคำตอบ\' ถ้าติด เปิด \'คำใบ้ 1\' ก่อน (คำใบ้ 2 จะเฉลย คะแนนเหลือครึ่งเดียว)\nสิ่งที่จะได้เรียนรู้: ค่าในกล่องที่เปลี่ยนไป ทำให้ if เลือกทางต่างไปได้อย่างไร',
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
