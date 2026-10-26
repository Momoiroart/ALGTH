// PY3 L2: loops that may print nothing (module 3, while loops; the Owner-approved content checkpoint of 19 Oct). Our own
// programs, then fix and write code steps, and the challenge on POSN camp 1 selection test 2568 Q35 (its code and its
// choices as printed; choice ง in our own words), recorded with CPython; right answers in pysteps-keys/posn-py3-l2.json.
import type { PyStepsLesson } from './types.ts';

export const posnPy3L2: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py3-l2', module: 'posn-py-loops', order: 2, time: 25, language: 'python',
  title: { en: 'Loops that may print nothing', th: 'ลูปที่อาจไม่มีอะไรขึ้นบนจอเลย' },
  story: {
    en: 'Pong pops up at the river\'s edge to check before the first zebra steps in. If the check already says no, not one zebra crosses, and Nana\'s log stays empty. When zebras do cross, Nana writes down only the ones her rule picks.',
    th: 'ป๋องโผล่ขึ้นมาตรวจที่ริมแม่น้ำก่อนม้าลายตัวแรกจะก้าวลงน้ำ ถ้าตรวจแล้วได้คำตอบว่าไม่ ก็ไม่มีม้าลายข้ามเลยสักตัว และสมุดบันทึกของนานาก็ว่างเปล่า ถ้ามีม้าลายข้าม นานาจะจดเฉพาะตัวที่ตรงกับกฎของนานา',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: {
        en: 'Guess what shows on the screen. Just guess, this one has no points.\nwhile asks its question before every round, even the first one.\nPick 1 card, then press \'Check\'.\nYou\'ll learn: how while decides, each time, whether to run its body.',
        th: 'ลองทายว่าจอจะขึ้นอะไร ทายได้เลย ข้อนี้ไม่คิดคะแนน\nwhile ถามคำถามก่อนทุกรอบ รวมทั้งรอบแรกด้วย\n{learner} เลือก 1 การ์ด แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: while ตัดสินอย่างไรว่าจะทำส่วนที่ทำซ้ำอีกหรือไม่',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: 'cross\ndone', th: 'cross\ndone' }, note: { en: 'That is what a loop that always runs once would do. Python checks first: work out 3 > 5 before any round.', th: 'นั่นคือสิ่งที่ลูป (loop: ส่วนที่ทำซ้ำ) ที่ทำงานอย่างน้อย 1 รอบเสมอจะทำ แต่ Python ตรวจก่อน: ลองคิด 3 > 5 ก่อนเริ่มรอบแรก' } },
        { id: 'b', text: { en: 'cross\ncross\ncross\ndone', th: 'cross\ncross\ncross\ndone' }, note: { en: 'Three rounds need the check to be True three times. Start with the very first check: 3 > 5.', th: 'จะได้ 3 รอบ การตรวจต้องเป็น True 3 ครั้ง เริ่มจากการตรวจครั้งแรกก่อน: 3 > 5' } },
        { id: 'c', text: { en: 'done', th: 'done' }, note: { en: '3 > 5 is False before the first round, so the body (the part that repeats) is skipped, and print("done") runs once.', th: '3 > 5 เป็น False ตั้งแต่ก่อนรอบแรก จึงข้ามส่วนในลูปไป แล้ว print("done") ทำงานครั้งเดียว' } },
        { id: 'd', text: { en: 'Nothing is printed', th: 'ไม่มีอะไรขึ้นบนจอ' }, note: { en: 'Look at the indents: a line with no indent is not part of the loop.', th: 'ดูการย่อหน้า: บรรทัดที่ไม่ได้ย่อหน้าไม่ได้เป็นส่วนของลูป' } },
      ] },
    },
    {
      id: 'check-first', phase: 'learn', program: 'check-first', runner: 'check-first', points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch where the arrow goes after the while line.\n2) Tick every true sentence (there may be more than one), then press \'Check\'.\nYou\'ll learn: where the program goes when the while question is False.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ ดูว่าลูกศรไปไหนต่อหลังบรรทัด while\n2) {learner} ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: โปรแกรมไปต่อที่ไหนเมื่อคำถามของ while เป็น False',
      },
      hint: {
        en: 'Check 2 < 2 before anything runs.',
        th: 'ตรวจ 2 < 2 ก่อนเลย ก่อนที่บรรทัดไหนจะทำงาน',
        math: [
          { en: 'True: run the body, then check again', th: 'เป็น True: ทำส่วนในลูป แล้วตรวจใหม่' },
          { en: 'False: skip to the line after the loop', th: 'เป็น False: ข้ามไปบรรทัดหลังลูป' },
        ],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'The condition is checked before the first round, so the body can run 0 times.', th: 'Python ตรวจเงื่อนไขก่อนรอบแรก ส่วนในลูปจึงอาจไม่ได้ทำงานเลยสักรอบ' }, note: { en: 'Yes: n = 2, and 2 < 2 is False at the very start, so 0 rounds run and the screen shows end 2. (Starting from n = 0, the screen would show 0, 1, then end 2.)', th: 'ใช่ n = 2 แล้ว 2 < 2 เป็น False ตั้งแต่เริ่ม จึงไม่มีรอบไหนทำงานเลย จอขึ้น end 2 (ถ้าเริ่มที่ n = 0 จอจะขึ้น 0, 1 แล้วตามด้วย end 2)' } },
        { id: 'b', text: { en: 'A while body always runs at least once.', th: 'ส่วนในลูป while ทำงานอย่างน้อย 1 รอบเสมอ' }, note: { en: 'Only if the first check is True. Work out 2 < 2 before any round runs.', th: 'จะทำงานก็ต่อเมื่อการตรวจครั้งแรกเป็น True ลองคิด 2 < 2 ก่อนที่รอบไหนจะทำงาน' } },
        { id: 'c', text: { en: 'After the loop, n still holds 2.', th: 'หลังลูปจบ n ยังเก็บค่า 2' }, note: { en: 'Yes: no round ran, so n = n + 1 never happened.', th: 'ใช่ ไม่มีรอบไหนทำงาน n = n + 1 จึงไม่เคยเกิดขึ้น' } },
        { id: 'd', text: { en: 'print("end", n) is part of the loop.', th: 'print("end", n) เป็นส่วนหนึ่งของลูป' }, note: { en: 'It has no indent, so it runs once, after the loop.', th: 'บรรทัดนี้ไม่ได้ย่อหน้า จึงทำงานครั้งเดียวหลังลูปจบ' } },
      ] },
    },
    {
      id: 'rounds', phase: 'practise', program: 'rounds', points: 2,
      prompt: {
        en: 'Work out what shows on the screen.\nCheck the condition before the first round.\nPick 1 card, then press \'Check\'.\nYou\'ll learn: to test the while question before the first round.',
        th: 'ลองคิดว่าจอจะขึ้นอะไร\nตรวจเงื่อนไขก่อนรอบแรก\n{learner} เลือก 1 การ์ด แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ตรวจคำถามของ while ก่อนรอบแรก',
      },
      hint: {
        en: 'Check k < 10 with k = 10, before the first round.',
        th: 'ตรวจ k < 10 ตอน k = 10 ก่อนรอบแรก',
        math: [{ en: 'while checks first, even before round 1', th: 'while ตรวจก่อนเสมอ แม้แต่ก่อนรอบที่ 1' }],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '13', th: '13' }, note: { en: 'That needs one round, and a round needs the first check to be True. Check k < 10 before round 1.', th: 'จะได้ค่านี้ต้องทำ 1 รอบ และจะเริ่มรอบได้ การตรวจครั้งแรกต้องเป็น True ก่อน ลองตรวจ k < 10 ก่อนรอบที่ 1' } },
        { id: 'b', text: { en: '10', th: '10' }, note: { en: '10 < 10 is False, so the body is skipped and print(k) shows 10.', th: '10 < 10 เป็น False จึงข้ามส่วนในลูป แล้ว print(k) แสดง 10' } },
        { id: 'c', text: { en: '0', th: '0' }, note: { en: 'A loop that runs 0 rounds does not reset k. Check what k holds before the loop.', th: 'ลูปที่ไม่ได้ทำงานเลยไม่ได้ล้างค่า k ทิ้ง ลองดูว่าก่อนลูป k เก็บค่าอะไรไว้' } },
        { id: 'd', text: { en: 'Nothing is printed', th: 'ไม่มีอะไรขึ้นบนจอ' }, note: { en: 'print(k) is after the loop, so it always runs.', th: 'print(k) อยู่หลังลูป จึงทำงานเสมอ' } },
      ] },
    },
    {
      id: 'print-in-if', phase: 'learn', program: 'print-in-if', runner: 'print-in-if', points: 2,
      prompt: {
        en: '1) Press \'Next line\' to the end. Count the rounds, and count the lines on the screen.\n2) Tick every true sentence (there may be more than one), then press \'Check\'.\nYou\'ll learn: how a print inside an if changes what shows.',
        th: '1) กด \'บรรทัดถัดไป\' จนจบ นับจำนวนรอบ และนับบรรทัดที่ขึ้นบนจอ\n2) {learner} ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: print ที่อยู่ใน if ทำให้จอขึ้นต่างไปอย่างไร',
      },
      hint: {
        en: 'Each round: the minus first, then the if.',
        th: 'แต่ละรอบ: ลบก่อน แล้วค่อยตรวจ if',
        math: [{ en: 'x % 3 == 0 asks "does 3 divide x?"', th: 'x % 3 == 0 ถามว่า 3 หาร x ลงตัวไหม' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'The loop runs 3 rounds but prints only 1 line.', th: 'ลูปทำงาน 3 รอบ แต่จอขึ้นแค่ 1 บรรทัด' }, note: { en: 'Yes: x becomes 5, 3, 1, and only 3 % 3 == 0. Round 1: 5 % 3 = 2, no print. Round 2: 3 % 3 = 0, prints 3. Round 3: 1 % 3 = 1, no print. Then 1 > 1 is False.', th: 'ใช่ x เป็น 5, 3, 1 มีแค่ 3 ที่ 3 % 3 == 0 จอจึงขึ้น 3 บรรทัดเดียว รอบ 1: 5 % 3 = 2 ไม่พิมพ์ รอบ 2: 3 % 3 = 0 พิมพ์ 3 รอบ 3: 1 % 3 = 1 ไม่พิมพ์ แล้ว 1 > 1 เป็น False' } },
        { id: 'b', text: { en: 'print(x) runs only in the rounds where the if is True.', th: 'print(x) ทำงานเฉพาะรอบที่ if เป็น True' }, note: { en: 'Yes: it is indented under the if, which is inside the loop.', th: 'ใช่ print(x) ย่อหน้าอยู่ใต้ if และ if นี้ก็อยู่ในลูปอีกที' } },
        { id: 'c', text: { en: 'Every round prints one line.', th: 'ทุกรอบจอขึ้น 1 บรรทัด' }, note: { en: 'The print is inside the if. Check the if in each round: is it True every time?', th: 'print อยู่ใน if ลองตรวจ if ทีละรอบ: เป็น True ทุกรอบไหม' } },
        { id: 'd', text: { en: 'The loop stops when x reaches 0.', th: 'ลูปหยุดเมื่อ x เป็น 0' }, note: { en: 'It stops when x > 1 is False: at x = 1, never 0.', th: 'ลูปหยุดเมื่อ x > 1 เป็น False คือตอน x = 1 ไม่เคยถึง 0' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: {
        en: 'Pick the sign that makes the screen show 3, 2, 1, 0 on four lines.\nOne sign is missing on line 2 (the ____).\nPress \'Check\'. If it is not right, you will see what that sign really does, and you can try another.\nYou\'ll learn: to pick the sign that lets a loop count down to 0.',
        th: 'เลือกเครื่องหมายที่ทำให้จอขึ้น 3, 2, 1, 0 บรรทัดละตัว\nบรรทัด 2 มีเครื่องหมายหายไป 1 ตัว (ตรง ____)\n{learner} กด \'ตรวจคำตอบ\' ถ้ายังไม่ใช่ จะได้เห็นว่าเครื่องหมายนั้นทำให้เกิดอะไร แล้วลองตัวอื่นได้\nสิ่งที่จะได้เรียนรู้: เลือกเครื่องหมายที่ทำให้ลูปนับถอยหลังได้ถึง 0',
      },
      hint: {
        en: 'Look at the last round: with n = 0, should the loop go round again?',
        th: 'ดูรอบสุดท้าย: ตอน n = 0 ลูปควรวนอีกรอบไหม',
        math: [{ en: '> leaves the edge out; >= keeps it in', th: '> ไม่รวมค่าที่ขอบ >= รวมค่าที่ขอบด้วย' }],
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'ge', text: { en: '>=', th: '>=' }, note: { en: 'One round too many: 0 >= 0 is True, so n goes on to -1.', th: 'เกินมา 1 รอบ: 0 >= 0 เป็น True n จึงลดต่อไปเป็น -1' } },
        { id: 'lt', text: { en: '<', th: '<' }, note: { en: '4 < 0 is False before the first round, so the loop never runs.', th: '4 < 0 เป็น False ตั้งแต่ก่อนรอบแรก ลูปจึงไม่ได้ทำงานเลย' } },
        { id: 'gt', text: { en: '>', th: '>' }, note: { en: 'The rounds start at n = 4, 3, 2, 1 and print 3, 2, 1, 0. Then 0 > 0 is False.', th: 'รอบเริ่มที่ n = 4, 3, 2, 1 และจอขึ้น 3, 2, 1, 0 แล้ว 0 > 0 เป็น False' } },
      ] },
    },
    {
      id: 'two-loops', phase: 'practise', program: 'two-loops', points: 3,
      prompt: {
        en: 'Work out in your head what this program shows on the screen, and type only that in the box.\nTwo loops run one after the other, and the second one prints only when its if is True.\nType one line for each time print runs, in order, with no quotes. Don\'t copy the code.\nExample of the format: print(10, 20) then print(30) shows 10 20 on the first line and 30 on the next.\nPress \'Check\'. It compares each line you type with what the program really shows.\nYou\'ll learn: to follow two loops in a row in your head.',
        th: 'ลองคิดในใจว่าโปรแกรมนี้จะขึ้นอะไรบนจอ แล้วพิมพ์ลงช่องเฉพาะสิ่งนั้น\nมีลูปสองลูปทำงานต่อกัน และลูปที่สองให้จอขึ้นเฉพาะตอนที่ if เป็น True\nprint ทำงาน 1 ครั้ง = 1 บรรทัด พิมพ์เรียงตามลำดับ ไม่ต้องใส่เครื่องหมายคำพูด และไม่ต้องลอกโค้ด\nตัวอย่างรูปแบบ: print(10, 20) แล้ว print(30) จอขึ้น 10 20 ในบรรทัดแรก และ 30 ในบรรทัดถัดไป\n{learner} กด \'ตรวจคำตอบ\' ระบบจะเทียบทีละบรรทัดกับสิ่งที่โปรแกรมขึ้นบนจอจริง\nสิ่งที่จะได้เรียนรู้: ไล่ลูปสองลูปที่ทำงานต่อกันในใจ',
      },
      hint: {
        en: 'Work out each loop on its own, top to bottom.',
        th: 'คิดทีละลูปจากบนลงล่าง',
        math: [
          { en: 'loop A: check 9 < 5 first', th: 'ลูป A: ตรวจ 9 < 5 ก่อน' },
          { en: 'loop B: double first, then the if', th: 'ลูป B: คูณ 2 ก่อน แล้วค่อยตรวจ if' },
        ],
      },
      ask: { kind: 'console' },
    },
    {
      id: 'fix', phase: 'fix', points: 5,
      prompt: {
        en: 'Fix this program so Pong can count the zebras crossing. The program in the editor has more than one bug.\nRead: n, the zebras waiting.\nPrint: zebras 1 to n cross, one per round, so print each number.\nThen: when the loop ends, Nana closes the log, so print log closed once. Do this even when n is 0 and no zebra crosses.\nExample: we enter 3, so the screen should show 1, 2, 3, then log closed. We enter 0, so it shows only log closed.\nPress \'Run\' to see what happens now, then fix the bugs.\nPress \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to find bugs in a loop that counts.',
        th: 'แก้โปรแกรมนี้ให้ป๋องนับม้าลายที่ข้ามแม่น้ำได้ โปรแกรมในช่องโค้ดมีบั๊ก (bug: จุดที่ผิดในโค้ด) มากกว่า 1 ที่\nรับค่า: n คือจำนวนม้าลายที่รออยู่\nแสดงผล: ม้าลายตัวที่ 1 ถึงตัวที่ n ข้ามรอบละตัว ให้จอขึ้นหมายเลขของแต่ละตัว\nจากนั้น: พอลูปจบ นานาปิดสมุดบันทึก ให้จอขึ้น log closed ครั้งเดียว แม้ n เป็น 0 และไม่มีม้าลายข้ามเลยก็ต้องขึ้น\nตัวอย่าง: เราป้อน 3 จอจึงควรขึ้น 1, 2, 3 แล้วตามด้วย log closed ถ้าป้อน 0 จอขึ้นแค่ log closed\n{learner} กด \'รัน\' ดูก่อนว่าตอนนี้เกิดอะไรขึ้น แล้วแก้บั๊กให้ครบ\nกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: หาบั๊กในลูปที่นับเลข',
      },
      hint: {
        en: 'Run with 3. Which zebra is missing? Then count how many times log closed shows.',
        th: 'รันด้วย 3 ม้าลายตัวไหนหายไป แล้วนับว่า log closed ขึ้นกี่ครั้ง',
        math: [
          { en: 'i < n stops before n; i <= n includes n', th: 'i < n หยุดก่อนถึง n ส่วน i <= n รวม n ด้วย' },
          { en: 'A line indented under while runs every round', th: 'บรรทัดที่ย่อหน้าอยู่ใต้ while ทำงานทุกรอบ' },
        ],
      },
      ask: { kind: 'code', mode: 'fix', showHow: 'partial',
        starter: 'n = int(input())\ni = 1\nwhile i < n:\n    print(i)\n    i = i + 1\n    print("log closed")\n',
        visibleCases: [{ id: 'case-1', input: ['3'], expected: ['1', '2', '3', 'log closed'] }, { id: 'case-3', input: ['0'], expected: ['log closed'] }], skeleton: 'n = int(input())\ni = 1\n# check: should zebra number n cross too?\nwhile i ___ n:\n    print(i)\n    i = i + 1\n    # check: once per round, or once after the loop?\n    print("log closed")\n', skeletonTh: 'n = int(input())\ni = 1\n# ตรวจดู: ม้าลายตัวที่ n ได้ข้ามด้วยไหม\nwhile i ___ n:\n    print(i)\n    i = i + 1\n    # ตรวจดู: ขึ้นทุกรอบ หรือขึ้นครั้งเดียวหลังลูปจบ\n    print("log closed")\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: {
        en: 'Write a program that helps Nana count down from n to 1. The editor already has 3 comment lines (they start with #) that list the steps.\nRead: n (a whole number).\nWork out: count down from n to 1.\nPrint: each even number on its own line. After the loop, print done.\nExample: we enter 7, so the screen should show 6, 4, 2, then done.\nPress \'Run\' to try it.\nPress \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to use an if inside a loop that counts down.',
        th: 'เขียนโปรแกรมช่วยนานานับถอยหลังจาก n ลงไปถึง 1 ในช่องโค้ดมีบรรทัดที่ขึ้นต้นด้วย # บอกขั้นตอนไว้ 3 ขั้น\nรับค่า: เลขจำนวนเต็ม n\nคำนวณ: นับถอยหลังจาก n ถึง 1\nแสดงผล: ให้จอขึ้นเฉพาะเลขคู่ บรรทัดละตัว หลังลูปจบให้ขึ้น done\nตัวอย่าง: เราป้อน 7 จอจึงควรขึ้น 6, 4, 2 แล้วตามด้วย done\n{learner} กด \'รัน\' เพื่อลองดู\nกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: ใช้ if ในลูปนับถอยหลัง',
      },
      hint: {
        en: 'One loop counts down; an if inside it picks the even numbers. The step down must run in every round, so it sits at the if\'s indent, not under it.',
        th: 'ลูปหนึ่งลูปนับถอยหลัง และ if ข้างในเลือกเฉพาะเลขคู่ บรรทัดที่ลดค่าต้องทำงานทุกรอบ จึงย่อหน้าเท่ากับ if ไม่ใช่อยู่ใต้ if',
        math: [
          { en: 'even: n % 2 == 0', th: 'เลขคู่: n % 2 == 0' },
          { en: 'at least 1: >= 1', th: 'อย่างน้อย 1: >= 1' },
        ],
      },
      ask: { kind: 'code', mode: 'write',
        starter: '# 1. Read n (a whole number)\n\n# 2. Count down from n to 1: print only the even numbers\n\n# 3. After the loop, print done\n',
        visibleCases: [{ id: 'case-1', input: ['7'], expected: ['6', '4', '2', 'done'] }], skeleton: '# 1. Read n\nn = int(input())\n# 2. Count down: keep going while n is at least 1\nwhile n ___ 1:\n    # 3. Only the even values: remainder after ÷ 2 is 0\n    if n % 2 == ___:\n        print(n)\n    # 4. One step down, every round (not only when even)\n    n = ___\n# 5. After the loop\nprint("done")\n', skeletonTh: '# 1. รับค่า n\nn = int(input())\n# 2. นับถอยหลัง: ถ้า n ยังเป็น 1 ขึ้นไป ก็ทำต่อ\nwhile n ___ 1:\n    # 3. เฉพาะเลขคู่: หารด้วย 2 แล้วเหลือเศษ 0\n    if n % 2 == ___:\n        print(n)\n    # 4. ลดลงทีละ 1 ทุกรอบ (ไม่ใช่เฉพาะตอนเป็นเลขคู่)\n    n = ___\n# 5. หลังลูปจบ\nprint("done")\n' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2568, question 35: the code and the choices as printed (choice ง in our own words).', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2568 ข้อ 35: โค้ดและตัวเลือกตามที่พิมพ์ในข้อสอบ (ตัวเลือก ง ใช้คำของเราเอง)' },
      prompt: {
        en: 'Work out what shows on the screen.\nThis challenge comes from a real POSN paper. Watch which values the if lets through.\nPick 1 card, then press \'Check\'. Stuck? Open \'Hint 1\' below.\nYou\'ll learn: to follow an if inside a loop from a real exam.',
        th: 'ลองคิดว่าจอจะขึ้นอะไร\nโจทย์ท้าทายนี้มาจากข้อสอบ สอวน. จริง ดูให้ดีว่า if ปล่อยค่าไหนผ่านบ้าง\n{learner} เลือก 1 การ์ด แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย\nสิ่งที่จะได้เรียนรู้: ไล่ if ที่อยู่ในลูปจากข้อสอบจริง',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '3', th: '3' }, note: { en: 'The print is under the if, so a value shows only when the if is True for it. Check the if after each minus.', th: 'print อยู่ใต้ if ค่าจะขึ้นบนจอก็ต่อเมื่อ if เป็น True ลองตรวจ if หลังลบแต่ละครั้ง' } },
        { id: 'b', text: { en: '4', th: '4' }, note: { en: 'Start from 5 and write x after each minus. Is 4 ever one of them?', th: 'เริ่มจาก 5 แล้วเขียนค่า x หลังลบแต่ละครั้ง มี 4 อยู่ในนั้นไหม' } },
        { id: 'c', text: { en: '4\n2\n0', th: '4\n2\n0' }, note: { en: 'Those are the even values from a start of 6. Here x starts at 5: write its values round by round.', th: 'นั่นคือค่าเลขคู่ถ้าเริ่มที่ 6 แต่ที่นี่ x เริ่มที่ 5 ลองเขียนค่า x ทีละรอบ' } },
        { id: 'd', text: { en: 'Nothing is printed', th: 'ไม่มีอะไรขึ้นบนจอ' }, note: { en: 'Right: the loop runs 3 times, but x is 3, 1, then −1, all odd, so print never runs.', th: 'ถูกต้อง: ลูปทำงาน 3 รอบ แต่ x เป็น 3, 1 แล้วก็ −1 เป็นเลขคี่ทั้งหมด print จึงไม่ทำงานเลย' } },
      ] },
    },
  ],
  hints: [
    { en: 'Each round subtracts first, then asks the if. x % 2 == 0 asks "is x even?".', th: 'แต่ละรอบลบก่อน แล้วค่อยถาม if ส่วน x % 2 == 0 ถามว่า x เป็นเลขคู่ไหม',
      math: [
        { en: 'odd − 2 = odd', th: 'เลขคี่ − 2 = เลขคี่' },
        { en: 'x % 2 == 0 ⇔ x is even', th: 'x % 2 == 0 ⇔ x เป็นเลขคู่' },
      ] },
    { en: 'x = 5. Round by round:', th: 'x = 5 คิดทีละรอบ:',
      math: [
        { en: 'round 1: 5 > 0 → x = 3, 3 % 2 = 1 → no print', th: 'รอบ 1: 5 > 0 → x = 3, 3 % 2 = 1 → ไม่พิมพ์' },
        { en: 'round 2: 3 > 0 → x = 1, 1 % 2 = 1 → no print', th: 'รอบ 2: 3 > 0 → x = 1, 1 % 2 = 1 → ไม่พิมพ์' },
        { en: 'round 3: 1 > 0 → x = −1, −1 % 2 = 1 → no print', th: 'รอบ 3: 1 > 0 → x = −1, −1 % 2 = 1 → ไม่พิมพ์' },
        { en: '−1 > 0 is False → stop: nothing is printed. Answer: D (ง)', th: '−1 > 0 เป็น False → หยุด: ไม่มีอะไรขึ้นบนจอ (ข้อ ง)' },
      ] },
  ],
  recap: {
    en: 'while checks its question before every round, the first one too. So the part that repeats can run 0 times, and the box keeps its start value. A print inside an if runs only in the rounds where the if is True, so a loop can run many rounds and print nothing. A line indented into the loop runs every round. With no indent, it runs once after the loop.',
    th: 'while ถามคำถามก่อนทุกรอบ รวมทั้งรอบแรก ส่วนที่ทำซ้ำจึงอาจไม่ได้ทำงานเลยสักรอบ และกล่องยังเก็บค่าเริ่มต้นไว้ print ที่อยู่ใน if จะทำงานเฉพาะรอบที่ if เป็นจริง ลูปจึงวนได้หลายรอบโดยไม่มีอะไรขึ้นบนจอเลย บรรทัดที่ย่อหน้าเข้าไปในลูปทำงานทุกรอบ ถ้าไม่ย่อหน้าจะทำงานครั้งเดียวหลังลูปจบ',
  },
  notePrompt: { en: 'How can you tell, before running, that a loop might print nothing?', th: 'ก่อนรัน ดูอย่างไรว่าลูปนี้อาจไม่มีอะไรขึ้นบนจอเลย' },
  trap: {
    line: 4, code: 'if x % 2 == 0:', habit: null,
    trap: { en: 'The loop runs, so it seems something must print, and the even choices (4; 4, 2, 0) look likely.', th: 'ลูปทำงานอยู่ ก็เลยคิดว่าต้องมีอะไรขึ้นบนจอแน่ ๆ ตัวเลือกเลขคู่ (4 หรือ 4, 2, 0) จึงดูน่าจะถูก' },
    rule: { en: 'Track x round by round: from 5, subtracting 2 keeps it odd (3, 1, −1), so the if is never True and nothing prints. Running rounds is not the same as printing.', th: 'ไล่ค่า x ทีละรอบ เริ่มจาก 5 ลบ 2 ไปเรื่อย ๆ ได้เลขคี่เสมอ (3, 1, −1) if จึงไม่เคยเป็นจริง และไม่มีอะไรขึ้นบนจอ ลูปวนอยู่ไม่ได้แปลว่าจอต้องขึ้นอะไร' },
  },
};
