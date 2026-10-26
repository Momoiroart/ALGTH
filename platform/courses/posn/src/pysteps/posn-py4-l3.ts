// PY4 L3: off-by-one and equivalent programs (module 4, loop patterns; the Owner-approved content checkpoint of 19 Oct).
// Our own programs, fix and write code steps, and the challenge on POSN camp 1 selection test 2568 Q41 (its four programs
// as printed; the body indents the paper draws by position are written as 4 spaces). The paper's choices are combinations
// of programs, so the child ticks the programs instead (M4 decision 1: mode program, many, count 3, no runs). Recorded with
// CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/posn-py4-l3.json, not here.
import type { PyStepsLesson } from './types.ts';

export const posnPy4L3: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py4-l3', module: 'posn-py-patterns', order: 3, time: 25, language: 'python',
  title: { en: 'Off by one: two programs, one board', th: 'คลาดไปหนึ่ง: สองโปรแกรม กระดานเดียว' },
  story: {
    en: 'Captain Tao and Wun each write a program for the same board total. Same result? Pong checks only two things in each loop: the first value that is added and the last one. Nana writes both totals side by side.',
    th: 'กัปตันเต่ากับวุ้นต่างเขียนโปรแกรมหาผลรวมบนกระดานเดียวกัน ได้ผลเท่ากันไหม ป๋องตรวจแค่สองอย่างในแต่ละลูป (loop: ส่วนที่ทำซ้ำ) คือค่าแรกที่บวกเข้าไป และค่าสุดท้ายที่บวกเข้าไป นานาจดผลรวมของทั้งสองโปรแกรมไว้คู่กัน',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: {
        en: 'Guess what shows on the screen. Just guess, this one has no points.\nHere i goes up before it is added.\nPick 1 card, then press \'Check\'.\nYou\'ll learn: how the order of two lines changes what gets added.',
        th: 'ลองทายว่าจอจะขึ้นอะไร ทายได้เลย ข้อนี้ไม่คิดคะแนน\nโปรแกรมนี้เพิ่มค่า i ก่อนแล้วค่อยบวก\n{learner} เลือก 1 การ์ด แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ลำดับของสองบรรทัดเปลี่ยนค่าที่นำมาบวกอย่างไร',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '0', th: '0' }, note: { en: 'The loop does run: 0 < 3 is True at the first check.', th: 'ลูปทำงานแน่นอน เพราะตรวจครั้งแรก 0 < 3 เป็น True' } },
        { id: 'b', text: { en: '3', th: '3' }, note: { en: 'That is the order "add, then go up" (0 + 1 + 2). Here i goes up before it is added.', th: 'นั่นคือลำดับ "บวกก่อน แล้วค่อยเพิ่ม" (0 + 1 + 2) แต่โปรแกรมนี้เพิ่ม i ก่อนบวก' } },
        { id: 'c', text: { en: '6', th: '6' }, note: { en: 'i goes up first, then is added: 1 + 2 + 3 = 6.', th: 'i เพิ่มก่อนแล้วค่อยบวก: 1 + 2 + 3 = 6' } },
        { id: 'd', text: { en: '10', th: '10' }, note: { en: '10 needs a 4th round. After i becomes 3, the check 3 < 3 is False.', th: '10 ต้องมีรอบที่ 4 แต่หลัง i เป็น 3 การตรวจ 3 < 3 เป็น False' } },
      ] },
    },
    {
      id: 'same', phase: 'learn', program: 'same', runner: 'same', points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch the first and the last value of i that is added.\n2) Tick every true sentence (there may be more than one), then press \'Check\'.\nYou\'ll learn: to find the first and last value a loop adds.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ ดูค่าแรกและค่าสุดท้ายของ i ที่บวกเข้าไป\n2) {learner} ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: หาค่าแรกและค่าสุดท้ายที่ลูปบวก',
      },
      hint: {
        en: 'For each version, write the first and the last value that is added.',
        th: 'ในแต่ละแบบ เขียนค่าแรกและค่าสุดท้ายที่บวกเข้าไป',
        math: [{ en: 'write the values each test lets in: i < 5 → 1, 2, …; i <= 4 → 1, 2, …', th: 'เขียนค่าที่แต่ละเงื่อนไขให้ผ่าน: i < 5 → 1, 2, …; i <= 4 → 1, 2, …' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'while i < 5 would print the same.', th: 'ถ้าใช้ while i < 5 จอจะขึ้นค่าเดิม' }, note: { en: 'i < 5 lets in 1, 2, 3, 4, the same as i <= 4.', th: 'i < 5 ให้ 1, 2, 3, 4 ผ่าน เหมือน i <= 4' } },
        { id: 'b', text: { en: 'Swapping the two lines inside the loop would print the same.', th: 'สลับสองบรรทัดในลูปแล้ว จอจะขึ้นค่าเดิม' }, note: { en: 'Then i goes up before it is added: 2 + 3 + 4 + 5.', th: 'ถ้าสลับ i จะเพิ่มก่อนบวก: 2 + 3 + 4 + 5' } },
        { id: 'c', text: { en: 'Starting at i = 0, with while i < 4 and i going up first, also prints 10.', th: 'เริ่มที่ i = 0 ใช้ while i < 4 และเพิ่มค่าก่อน จอก็ขึ้น 10 เหมือนกัน' }, note: { en: 'Going up first shifts the values up by one: 1, 2, 3, 4 are added.', th: 'การเพิ่มค่าก่อนทำให้ค่าที่ใช้เลื่อนขึ้น 1: บวก 1, 2, 3, 4' } },
        { id: 'd', text: { en: 'The loop runs 5 rounds.', th: 'ลูปนี้ทำงาน 5 รอบ' }, note: { en: 'i is 1, 2, 3, 4 inside the loop: 4 rounds.', th: 'ในลูป i เป็น 1, 2, 3, 4: 4 รอบ' } },
      ] },
    },
    {
      id: 'first', phase: 'practise', program: 'first', points: 2,
      prompt: {
        en: 'Work out what shows on the screen.\ni goes up before it is added.\nPick 1 card, then press \'Check\'.\nYou\'ll learn: which values are added when i goes up first.',
        th: 'ลองคิดว่าจอจะขึ้นอะไร\ni เพิ่มค่าก่อนแล้วค่อยบวก\n{learner} เลือก 1 การ์ด แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ค่าไหนบ้างที่ได้บวก เมื่อ i เพิ่มค่าก่อน',
      },
      hint: {
        en: 'The value added in each round is the new i. Find the first and the last one.',
        th: 'ค่าที่บวกในแต่ละรอบคือ i ตัวใหม่ หาค่าแรกและค่าสุดท้าย',
        math: [{ en: 'the round that starts with i = 5 still runs (5 <= 5)', th: 'รอบที่เริ่มด้วย i = 5 ยังทำงาน (5 <= 5)' }],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '12', th: '12' }, note: { en: 'That stops one round early. Check the loop condition: does the round that starts with i = 5 run too?', th: 'แบบนี้หยุดเร็วไป 1 รอบ ลองตรวจเงื่อนไขของลูป: รอบที่เริ่มด้วย i = 5 ได้ทำงานด้วยไหม' } },
        { id: 'b', text: { en: '14', th: '14' }, note: { en: '2 + 3 + 4 + 5 is the order "add, then go up". Here 2 is never added.', th: '2 + 3 + 4 + 5 คือลำดับ "บวกก่อน แล้วค่อยเพิ่ม" แต่โปรแกรมนี้ไม่เคยบวก 2' } },
        { id: 'c', text: { en: '18', th: '18' }, note: { en: 'i goes up before it is added: 3 + 4 + 5 + 6 = 18. The last check, 6 <= 5, is False.', th: 'i เพิ่มก่อนบวก: 3 + 4 + 5 + 6 = 18 การตรวจครั้งสุดท้าย 6 <= 5 เป็น False' } },
        { id: 'd', text: { en: '20', th: '20' }, note: { en: '2 + 3 + 4 + 5 + 6 adds both ends, but 2 is never added: i is already 3 when the first add happens.', th: '2 + 3 + 4 + 5 + 6 บวกทั้งสองขอบ แต่ไม่เคยบวก 2 เพราะตอนบวกครั้งแรก i เป็น 3 แล้ว' } },
      ] },
    },
    {
      id: 'count', phase: 'learn', program: 'count', runner: 'count', points: 2,
      prompt: {
        en: '1) Press \'Next line\' to the end. Watch the values k takes inside the loop.\n2) Tick every true sentence (there may be more than one), then press \'Check\'.\nYou\'ll learn: to list the values a box takes inside a loop.',
        th: '1) กด \'บรรทัดถัดไป\' จนจบ ดูว่าในลูป k มีค่าอะไรบ้าง\n2) {learner} ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ไล่ค่าทั้งหมดที่กล่องหนึ่งมีในลูป',
      },
      hint: {
        en: 'Count the values k takes inside the loop.',
        th: 'นับว่าในลูป k มีค่าอะไรบ้าง',
        math: [{ en: 'rounds = last − first + 1', th: 'จำนวนรอบ = ค่าสุดท้าย − ค่าแรก + 1' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'From 5 to 12 with <= there are 12 − 5 + 1 = 8 rounds.', th: 'จาก 5 ถึง 12 ใช้ <= มี 12 − 5 + 1 = 8 รอบ' }, note: { en: 'k is 5, 6, …, 12 inside the loop.', th: 'ในลูป k เป็น 5, 6, …, 12' } },
        { id: 'b', text: { en: 'With while k < 12 there are also 8 rounds.', th: 'ถ้าใช้ while k < 12 ก็มี 8 รอบเหมือนกัน' }, note: { en: '< 12 leaves 12 out: 7 rounds.', th: '< 12 ไม่รวม 12: มี 7 รอบ' } },
        { id: 'c', text: { en: 'After the loop, k is 12.', th: 'หลังลูปจบ k เป็น 12' }, note: { en: 'The round with k = 12 runs and makes k 13.', th: 'รอบที่ k = 12 ยังทำงาน และทำให้ k เป็น 13' } },
        { id: 'd', text: { en: 'Starting at k = 4 with while k < 12 also gives 8 rounds.', th: 'เริ่มที่ k = 4 ใช้ while k < 12 ก็ได้ 8 รอบเหมือนกัน' }, note: { en: 'k is 4, 5, …, 11: 11 − 4 + 1 = 8.', th: 'k เป็น 4, 5, …, 11: 11 − 4 + 1 = 8' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: {
        en: 'Pick the sign that makes the screen show 30.\nOne sign is missing on line 3 (the ____).\nPress \'Check\'. If it is not right, you will see what that sign really does, and you can try another.\nYou\'ll learn: how the sign in the while question sets the last value.',
        th: 'เลือกเครื่องหมายที่ทำให้จอขึ้น 30\nบรรทัด 3 มีเครื่องหมายหายไป 1 ตัว (ตรง ____)\n{learner} กด \'ตรวจคำตอบ\' ถ้ายังไม่ใช่ จะได้เห็นว่าเครื่องหมายนั้นทำให้เกิดอะไร แล้วลองตัวอื่นได้\nสิ่งที่จะได้เรียนรู้: เครื่องหมายในคำถามของ while กำหนดค่าสุดท้ายอย่างไร',
      },
      hint: {
        en: 'The update comes first, so the round that starts with i = 3 already squares 4.',
        th: 'โปรแกรมเพิ่มค่าก่อน รอบที่เริ่มด้วย i = 3 จึงยกกำลังสอง 4 ไปแล้ว',
        math: [{ en: 'which values of i get squared before the loop stops?', th: 'ก่อนลูปหยุด โปรแกรมยกกำลังสองค่า i ไหนบ้าง' }],
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'lt', text: { en: '<', th: '<' }, note: { en: '1, 2, 3 and 4 are squared: 1 + 4 + 9 + 16 = 30. Then 4 < 4 is False.', th: 'ยกกำลังสอง 1, 2, 3 และ 4: 1 + 4 + 9 + 16 = 30 แล้ว 4 < 4 เป็น False' } },
        { id: 'le', text: { en: '<=', th: '<=' }, note: { en: '4 <= 4 is True, so one more round adds 5 × 5.', th: '4 <= 4 เป็น True จึงมีอีกรอบที่บวก 5 × 5' } },
        { id: 'gt', text: { en: '>', th: '>' }, note: { en: '0 > 4 is False at once, so nothing is added.', th: '0 > 4 เป็น False ทันที จึงไม่ได้บวกอะไรเลย' } },
      ] },
    },
    {
      id: 'console', phase: 'practise', program: 'console', points: 3,
      prompt: {
        en: 'Work out in your head what this program shows on the screen, and type only that in the box.\nTwo loops run one after the other.\nType one line for each time print runs, in order, with no quotes. Don\'t copy the code.\nExample of the format: print(10, 20) then print(30) shows 10 20 on the first line and 30 on the next.\nPress \'Check\'. It compares each line you type with what the program really shows.\nYou\'ll learn: to follow two loops in a row in your head.',
        th: 'ลองคิดในใจว่าโปรแกรมนี้จะขึ้นอะไรบนจอ แล้วพิมพ์ลงช่องเฉพาะสิ่งนั้น\nมีสองลูป ลูปหนึ่งทำงานต่อจากอีกลูปหนึ่ง\nprint ทำงาน 1 ครั้ง = 1 บรรทัด พิมพ์เรียงตามลำดับ ไม่ต้องใส่เครื่องหมายคำพูด และไม่ต้องลอกโค้ด\nตัวอย่างรูปแบบ: print(10, 20) แล้ว print(30) จอขึ้น 10 20 ในบรรทัดแรก และ 30 ในบรรทัดถัดไป\n{learner} กด \'ตรวจคำตอบ\' ระบบจะเทียบทีละบรรทัดกับสิ่งที่โปรแกรมขึ้นบนจอจริง\nสิ่งที่จะได้เรียนรู้: ไล่ลูปสองลูปที่ทำงานต่อกันในใจ',
      },
      hint: {
        en: 'For each loop, find the first and the last value that is added.',
        th: 'ในแต่ละลูป หาค่าแรกและค่าสุดท้ายที่บวกเข้าไป',
        math: [
          { en: 'loop 1 adds a, then a goes up', th: 'ลูปที่ 1 บวก a ก่อน แล้ว a ค่อยเพิ่ม' },
          { en: 'loop 2: b goes up, then is added', th: 'ลูปที่ 2: b เพิ่มก่อน แล้วค่อยบวก' },
        ],
      },
      ask: { kind: 'console' },
    },
    {
      id: 'fix', phase: 'fix', points: 5,
      prompt: {
        en: 'Fix this program so Nana\'s water log shows the right total. The program in the editor has one bug.\nOn day d, the herd drinks d buckets.\nRead: the first day a, then the last day b (whole numbers, a is not bigger than b).\nPrint: the total buckets from day a to day b, both days included.\nExample: we enter 2 and then 5, so the screen should show 14 (2 + 3 + 4 + 5).\nPress \'Run\' to see what happens now, then fix the bug.\nPress \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to check the first and last value a loop uses.',
        th: 'แก้โปรแกรมนี้ให้บันทึกน้ำของนานาขึ้นยอดรวมที่ถูก โปรแกรมในช่องโค้ดมีบั๊ก (bug: จุดที่ผิดในโปรแกรม) 1 ที่\nวันที่ d ฝูงดื่มน้ำ d ถัง\nรับค่า: วันแรก a แล้วตามด้วยวันสุดท้าย b (เลขจำนวนเต็ม a ไม่เกิน b)\nแสดงผล: ให้จอขึ้นจำนวนถังรวมตั้งแต่วันที่ a ถึงวันที่ b นับรวมทั้งสองวัน\nตัวอย่าง: เราป้อน 2 แล้วตามด้วย 5 จอจึงควรขึ้น 14 (2 + 3 + 4 + 5)\n{learner} กด \'รัน\' ดูก่อนว่าตอนนี้เกิดอะไรขึ้น แล้วแก้บั๊ก\nกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: ตรวจค่าแรกและค่าสุดท้ายที่ลูปใช้',
      },
      hint: {
        en: 'Press \'Run\' with 2 and 5: the screen shows 9 = 2 + 3 + 4. Which day is missing, and which sign lets it in?',
        th: 'กด \'รัน\' ด้วย 2 กับ 5 จอขึ้น 9 = 2 + 3 + 4 วันไหนหายไป และเครื่องหมายไหนให้วันนั้นผ่านเข้าไป',
        math: [{ en: 'd < b leaves b out; d <= b lets b in', th: 'd < b ไม่รวม b ส่วน d <= b รวม b ด้วย' }],
      },
      ask: { kind: 'code', mode: 'fix', showHow: 'partial',
        starter: 'a = int(input())\nb = int(input())\ntotal = 0\nd = a\nwhile d < b:\n    total = total + d\n    d = d + 1\nprint(total)\n',
        visibleCases: [{ id: 'case-1', input: ['2', '5'], expected: ['14'] }], skeleton: 'a = int(input())\nb = int(input())\ntotal = 0\nd = a\n# check: should day b itself be added? Which sign lets d = b in?\nwhile d ___ b:\n    total = total + d\n    d = d + 1\nprint(total)\n', skeletonTh: 'a = int(input())\nb = int(input())\ntotal = 0\nd = a\n# ตรวจดู: วันที่ b ต้องบวกด้วยไหม เครื่องหมายไหนให้ d = b ผ่านได้\nwhile d ___ b:\n    total = total + d\n    d = d + 1\nprint(total)\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: {
        en: 'Write a program that adds up the grass tufts on Wun\'s square plots. The editor already has 3 comment lines (they start with #) that list the steps.\nPlot k has k × k grass tufts.\nRead: a, then b (whole numbers).\nWork out: the total tufts on plots a to b. If a is bigger than b, there are no plots.\nPrint: the total.\nExample: we enter 2 and then 4, so the screen should show 29 (4 + 9 + 16).\nPress \'Run\' to try it.\nPress \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to add up squares over a range with a loop.',
        th: 'เขียนโปรแกรมรวมกอหญ้าในแปลงสี่เหลี่ยมของวุ้น ในช่องโค้ดมีบรรทัดที่ขึ้นต้นด้วย # บอกขั้นตอนไว้ 3 ขั้น\nแปลงที่ k มีกอหญ้า k × k กอ\nรับค่า: a แล้วตามด้วย b (เลขจำนวนเต็ม)\nคำนวณ: หาจำนวนกอหญ้ารวมของแปลงที่ a ถึงแปลงที่ b ถ้า a มากกว่า b ก็ไม่มีแปลงเลย\nแสดงผล: ให้จอขึ้นผลรวม\nตัวอย่าง: เราป้อน 2 แล้วตามด้วย 4 จอจึงควรขึ้น 29 (4 + 9 + 16)\n{learner} กด \'รัน\' เพื่อลองดู\nกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: บวกเลขยกกำลังสองในช่วงหนึ่งด้วยลูป',
      },
      hint: {
        en: 'One round for each plot from a to b: add a * a, then move to the next plot.',
        th: 'วนหนึ่งรอบต่อหนึ่งแปลงตั้งแต่ a ถึง b: บวก a * a แล้วไปแปลงถัดไป',
        math: [
          { en: 'from a to b → while a <= b', th: 'ตั้งแต่ a ถึง b → while a <= b' },
          { en: 'the square of a → a * a', th: 'กำลังสองของ a → a * a' },
        ],
      },
      ask: { kind: 'code', mode: 'write', showHow: 'partial',
        starter: '# 1. Read a, then b (whole numbers)\n\n# 2. Add up the squares a*a, (a+1)*(a+1), ... up to b*b\n\n# 3. Print the total\n',
        visibleCases: [{ id: 'case-1', input: ['2', '4'], expected: ['29'] }], skeleton: '# 1. Read a, then b\na = int(input())\nb = int(input())\ntotal = 0\n# 2. One round for each number from a to b: add its square\nwhile a ___ b:\n    total = total + ___\n    a = a + 1\n# 3. After the loop: the total\nprint(total)\n', skeletonTh: '# 1. รับค่า a แล้วตามด้วย b\na = int(input())\nb = int(input())\ntotal = 0\n# 2. วนหนึ่งรอบต่อหนึ่งจำนวน ตั้งแต่ a ถึง b: บวกกำลังสองของจำนวนนั้น\nwhile a ___ b:\n    total = total + ___\n    a = a + 1\n# 3. หลังลูป: ผลรวม\nprint(total)\n' },
    },
    {
      id: 'challenge', phase: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2568, question 41: the four programs as printed; the paper\'s answer choices are the combinations of programs.', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2568 ข้อ 41: โปรแกรมทั้งสี่ตามที่พิมพ์ในข้อสอบ ตัวเลือกในข้อสอบเป็นชุดของโปรแกรม' },
      prompt: {
        en: 'Find the programs that show the sum of (i + 1)² for i = 11 to 22, that is 12² + 13² + … + 23².\nThis challenge comes from a real POSN paper.\nTick all 3 programs that do, then press \'Check\'. Stuck? Open \'Hint 1\' below.\nYou\'ll learn: to check the first and last value in programs from a real exam.',
        th: 'หาโปรแกรมที่แสดงผลบวกของ (i + 1)² ตั้งแต่ i = 11 ถึง 22 คือ 12² + 13² + … + 23²\nโจทย์ท้าทายนี้มาจากข้อสอบ สอวน. จริง\n{learner} ติ๊กโปรแกรมที่ถูกให้ครบ 3 โปรแกรม แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย\nสิ่งที่จะได้เรียนรู้: ตรวจค่าแรกและค่าสุดท้ายในโปรแกรมจากข้อสอบจริง',
      },
      // Decision 1: no run is shown after Check for a pick-several step, so the nudge must not promise one.
      nudge: { en: 'Check each program\'s first and last value used, then tick again.', th: 'ตรวจค่าแรกและค่าสุดท้ายที่แต่ละโปรแกรมใช้จริง แล้วติ๊กใหม่อีกครั้ง' },
      ask: { kind: 'choice', mode: 'program', many: true, count: 3, options: [
        { id: 'a', text: { en: 'Program A', th: 'โปรแกรม A' }, code: 'i = 11\nans = 0\nwhile i <= 22:\n    ans = ans + (i+1)*(i+1)\n    i = i + 1\nprint(ans)', note: { en: 'i runs 11 to 22, and (i+1)*(i+1) squares 12 to 23.', th: 'i วิ่งจาก 11 ถึง 22 และ (i+1)*(i+1) ยกกำลังสอง 12 ถึง 23' } },
        { id: 'b', text: { en: 'Program B', th: 'โปรแกรม B' }, code: 'i = 12\nans = 0\nwhile i < 24:\n    ans = ans + i * i\n    i = i + 1\nprint(ans)', note: { en: 'i runs 12 to 23 (i < 24 stops before 24), squared directly.', th: 'i วิ่งจาก 12 ถึง 23 (i < 24 หยุดก่อน 24) แล้วยกกำลังสองตรง ๆ' } },
        { id: 'c', text: { en: 'Program C', th: 'โปรแกรม C' }, code: 'i = 11\nans = 0\nwhile i <= 22:\n    i = i + 1\n    ans = ans + i * i\nprint(ans)', note: { en: 'The update comes first, so the values squared are 12 to 23: the last round starts with i = 22.', th: 'โปรแกรมเพิ่มค่าก่อน ค่าที่ยกกำลังสองจึงเป็น 12 ถึง 23 รอบสุดท้ายเริ่มด้วย i = 22' } },
        { id: 'd', text: { en: 'Program D', th: 'โปรแกรม D' }, code: 'i = 12\nans = 0\nwhile i <= 23:\n    i = i + 1\n    ans = ans + i * i\nprint(ans)', note: { en: 'The update comes first from i = 12, so it squares 13 to 24: 12² is missing and 24² is extra.', th: 'เพิ่มค่าก่อนโดยเริ่มจาก i = 12 จึงยกกำลังสอง 13 ถึง 24: ขาด 12² และเกิน 24²' } },
      ] },
    },
  ],
  hints: [
    { en: 'For each program, write the first and the last value that is squared.', th: 'ในแต่ละโปรแกรม เขียนค่าแรกและค่าสุดท้ายที่ยกกำลังสอง',
      math: [
        { en: '(i + 1)² for i = 11 to 22 = 12² + … + 23²', th: '(i + 1)² ตั้งแต่ i = 11 ถึง 22 = 12² + … + 23²' },
        { en: 'update first → the value used is one more than the value checked', th: 'เพิ่มค่าก่อน → ค่าที่ใช้มากกว่าค่าที่ตรวจอยู่ 1' },
      ] },
    { en: 'Each program, one at a time:', th: 'คิดทีละโปรแกรม:',
      math: [
        { en: 'A: squares 11 + 1 = 12 … 22 + 1 = 23 ✓', th: 'A: ยกกำลังสอง 11 + 1 = 12 … 22 + 1 = 23 ✓' },
        { en: 'B: squares 12 … 23 (24 < 24 is False) ✓', th: 'B: ยกกำลังสอง 12 … 23 (24 < 24 เป็น False) ✓' },
        { en: 'C: i becomes 12 … 23 before it is squared ✓', th: 'C: i กลายเป็น 12 … 23 ก่อนยกกำลังสอง ✓' },
        { en: 'D: i becomes 13 … 24 before it is squared ✗', th: 'D: i กลายเป็น 13 … 24 ก่อนยกกำลังสอง ✗' },
        { en: 'A, B and C print the same sum, D does not. Answer: A, B and C (the paper\'s choice ง)', th: 'A, B และ C ให้ผลบวกเท่ากัน ส่วน D ไม่เท่า คำตอบ: A, B และ C (ข้อ ง ในข้อสอบ)' },
      ] },
  ],
  recap: {
    en: 'To compare two loops, find the first and the last value each one uses. < 5 and <= 4 let in the same whole numbers. If the value goes up before it is used, every value shifts up by one, so start one lower to match. The number of rounds is last − first + 1. \'Check\' only looks at the screen, so a maths formula could print the same total. But this lesson is about the loop, because a loop works for any rule.',
    th: 'จะเทียบสองลูป ให้หาค่าแรกและค่าสุดท้ายที่แต่ละลูปใช้ < 5 กับ <= 4 ให้จำนวนเต็มชุดเดียวกันผ่าน ถ้าเพิ่มค่าก่อนแล้วค่อยใช้ ทุกค่าจะเลื่อนขึ้น 1 จึงต้องเริ่มต่ำลง 1 ถึงจะเท่ากัน จำนวนรอบ = ค่าสุดท้าย − ค่าแรก + 1 ปุ่ม \'ตรวจคำตอบ\' ดูแค่สิ่งที่ขึ้นบนจอ ใช้สูตรคณิตก็อาจได้คำตอบเท่ากัน แต่บทนี้ฝึกลูป เพราะลูปใช้ได้กับทุกกฎ',
  },
  notePrompt: { en: 'Which two values do you check to see whether two loops add the same numbers?', th: 'ตรวจค่าไหนสองค่าเพื่อดูว่าสองลูปบวกจำนวนชุดเดียวกันหรือไม่' },
  trap: {
    line: 3, code: 'while i <= 23:', habit: null,
    trap: { en: 'D ends its check at 23, so it looks as if it squares up to 23.', th: 'D ตรวจถึง 23 จึงดูเหมือนยกกำลังสองไปถึง 23' },
    rule: { en: 'With the update first, the value used is one more than the value checked: D squares 13 to 24. Check the first and the last value used, not the numbers in the condition.', th: 'ถ้าเพิ่มค่าก่อน ค่าที่ใช้จะมากกว่าค่าที่ตรวจอยู่ 1 D จึงยกกำลังสอง 13 ถึง 24 ให้ตรวจค่าแรกและค่าสุดท้ายที่ใช้จริง ไม่ใช่ตัวเลขในเงื่อนไข' },
  },
};
