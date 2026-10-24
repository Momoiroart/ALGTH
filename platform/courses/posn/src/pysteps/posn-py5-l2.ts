// PY5 L2: where the print sits in a loop inside a loop (module 5, nested loops; the content checkpoint of 24 Oct 01:32,
// built on its recommended picks under the Owner's 11:40 rule). Our own programs, fix and write code steps (Show me how
// partial), and the challenge on POSN camp 1 selection test 2569 Q35 (its code, spacing as printed, and its 4 choices as
// printed), recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how"
// plans are in pysteps-keys/posn-py5-l2.json, not here.
import type { PyStepsLesson } from './types.ts';

export const posnPy5L2: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py5-l2', module: 'posn-py-nested', order: 2, time: 25, language: 'python',
  title: { en: 'Where the print sits: Nana\'s log', th: 'print อยู่ตรงไหน: บันทึกของนานา' },
  story: {
    en: 'Wun calls out the burrow numbers so Nana can write the log. Where the print line sits decides what is written: inside the inner loop, one line per burrow; after it, one line per row.',
    th: 'วุ่นขานเลขโพรงออกเสียงให้นานาจดบันทึก บรรทัด print อยู่ตรงไหนเป็นตัวกำหนดว่าจะจดอะไร ถ้าอยู่ในลูปใน จะได้ 1 บรรทัดต่อโพรง ถ้าอยู่หลังลูปใน จะได้ 1 บรรทัดต่อแถว',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: {
        en: 'print sits inside the inner loop. How many lines show on the screen? Pick 1, then press \'Check\'. Just guess, this one has no points.',
        th: 'print อยู่ข้างในลูปใน จอจะขึ้นกี่บรรทัด {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ทายได้เลย ข้อนี้ไม่คิดคะแนน',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '2', th: '2' }, note: { en: '2 is the number of rows. print is inside the inner loop, so it runs once per (i, j) pair.', th: '2 คือจำนวนแถว แต่ print อยู่ในลูปใน จึงทำงานหนึ่งครั้งต่อหนึ่งคู่ (i, j)' } },
        { id: 'b', text: { en: '3', th: '3' }, note: { en: '3 is one row only. j = 1 sits inside the outer loop, so row 2 runs its 3 rounds too.', th: '3 คือแถวเดียว แต่ j = 1 อยู่ข้างในลูปนอก แถว 2 จึงทำงาน 3 รอบด้วย' } },
        { id: 'c', text: { en: '5', th: '5' }, note: { en: '2 + 3 adds the two loops. The inner loop runs all 3 rounds in each of the 2 rows, so multiply, do not add.', th: '2 + 3 คือการบวกจำนวนรอบของสองลูป แต่ลูปในทำงานครบ 3 รอบในทุกแถวจาก 2 แถว จึงต้องคูณ ไม่ใช่บวก' } },
        { id: 'd', text: { en: '6', th: '6' }, note: { en: '2 rows × 3 inner rounds = 6 lines, from 1 1 to 2 3.', th: '2 แถว × 3 รอบของลูปใน = 6 บรรทัด ตั้งแต่ 1 1 ถึง 2 3' } },
      ] },
    },
    {
      id: 'where', phase: 'learn', program: 'where', runner: 'where', points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch when each print runs. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ ดูว่า print แต่ละตัวทำงานตอนไหน 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Look at the indent of each print: which loop is it inside?',
        th: 'ดูการย่อหน้าของ print แต่ละตัว ว่าอยู่ข้างในลูปไหน',
        math: [
          { en: 'inside the inner loop → once per pair', th: 'อยู่ในลูปใน → หนึ่งครั้งต่อหนึ่งคู่' },
          { en: 'after the inner loop → once per row', th: 'อยู่หลังลูปใน → หนึ่งครั้งต่อหนึ่งแถว' },
        ],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'print(i * j) runs 4 times.', th: 'print(i * j) ทำงาน 4 ครั้ง' }, note: { en: 'It is inside the inner loop: 2 rows × 2 rounds.', th: 'อยู่ในลูปใน: 2 แถว × 2 รอบ' } },
        { id: 'b', text: { en: '"end" shows after every number.', th: '"end" ขึ้นหลังเลขทุกตัว' }, note: { en: 'It runs only when the inner loop has finished: after 1 and 2, then after 2 and 4.', th: 'จะทำงานก็ต่อเมื่อลูปในจบแล้ว: หลัง 1 และ 2 แล้วหลัง 2 และ 4' } },
        { id: 'c', text: { en: 'The last line is 4.', th: 'บรรทัดสุดท้ายคือ 4' }, note: { en: 'Row 2 ends with end 2, after its inner loop.', th: 'แถว 2 จบด้วย end 2 หลังลูปในของแถวนั้น' } },
        { id: 'd', text: { en: '"end" shows once in every row.', th: '"end" ขึ้นหนึ่งครั้งในทุกแถว' }, note: { en: 'print("end", i) sits after the inner loop, inside the outer loop.', th: 'print("end", i) อยู่หลังลูปใน แต่อยู่ข้างในลูปนอก' } },
      ] },
    },
    {
      id: 'pairs', phase: 'practise', program: 'pairs', points: 2,
      prompt: {
        en: 'The if checks every pair (i, j). How many lines show on the screen? Pick 1, then press \'Check\'.',
        th: 'if ตรวจทุกคู่ (i, j) จอจะขึ้นกี่บรรทัด {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'List the pairs with i + j == 5 where both numbers are 1 to 3.',
        th: 'เขียนคู่ที่ i + j == 5 โดยทั้งสองตัวอยู่ระหว่าง 1 ถึง 3',
        math: [{ en: 'i + j == 5 → (2, 3) or (3, 2)', th: 'i + j == 5 → (2, 3) หรือ (3, 2)' }],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '1', th: '1' }, note: { en: 'Swapping i and j gives a different pair: one round has i smaller than j, and a later round has i bigger.', th: 'สลับ i กับ j ได้คนละคู่ รอบหนึ่ง i น้อยกว่า j และอีกรอบต่อมา i มากกว่า j' } },
        { id: 'b', text: { en: '2', th: '2' }, note: { en: '(2, 3) and (3, 2) pass: two lines, both 6.', th: '(2, 3) และ (3, 2) ผ่าน: 2 บรรทัด เป็น 6 ทั้งคู่' } },
        { id: 'c', text: { en: '3', th: '3' }, note: { en: '3 is the number of rows. print sits inside the if, not after the inner loop.', th: '3 คือจำนวนแถว แต่ print อยู่ใน if ไม่ได้อยู่หลังลูปใน' } },
        { id: 'd', text: { en: '9', th: '9' }, note: { en: '9 is every pair, as if the if were not there.', th: '9 คือทุกคู่ เหมือนไม่มี if' } },
      ] },
    },
    {
      id: 'rowsum', phase: 'learn', program: 'rowsum', runner: 'rowsum', points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch s in every row. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ ดูค่า s ในทุกแถว 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Watch where s = 0 and print(s) sit: both are in the outer loop, not the inner one.',
        th: 'ดูว่า s = 0 และ print(s) อยู่ตรงไหน ทั้งสองอยู่ในลูปนอก ไม่ใช่ลูปใน',
        math: [{ en: 'row i prints 1 + 2 + … + i', th: 'แถว i พิมพ์ 1 + 2 + … + i' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'The last line is 6.', th: 'บรรทัดสุดท้ายคือ 6' }, note: { en: 'Row 3 adds 1 + 2 + 3 = 6, then prints.', th: 'แถว 3 บวก 1 + 2 + 3 = 6 แล้วพิมพ์' } },
        { id: 'b', text: { en: 'Moving print(s) into the inner loop, under s = s + j, still prints 3 lines.', th: 'ถ้าย้าย print(s) เข้าไปในลูปใน ใต้ s = s + j ก็ยังพิมพ์ 3 บรรทัด' }, note: { en: 'Then it prints once per inner round: 1 + 2 + 3 = 6 lines.', th: 'แบบนั้นจะพิมพ์หนึ่งครั้งต่อรอบของลูปใน: 1 + 2 + 3 = 6 บรรทัด' } },
        { id: 'c', text: { en: 's goes back to 0 at the start of every row.', th: 's กลับเป็น 0 ทุกครั้งที่เริ่มแถวใหม่' }, note: { en: 's = 0 sits inside the outer loop, before the inner loop.', th: 's = 0 อยู่ข้างในลูปนอก ก่อนลูปใน' } },
        { id: 'd', text: { en: 'print(s) runs once for every j.', th: 'print(s) ทำงานหนึ่งครั้งต่อ j ทุกตัว' }, note: { en: 'It sits after the inner loop: once per row, 3 times.', th: 'อยู่หลังลูปใน: หนึ่งครั้งต่อหนึ่งแถว รวม 3 ครั้ง' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: {
        en: 'One sign is missing on line 5 (the ____). Pick the sign that makes the screen show exactly these 6 lines: 1 1, 1 2, 1 3, 2 2, 2 3, 3 3. Then press \'Check\'. If it is not right, you will see what that sign really does, and you can try another.',
        th: 'บรรทัด 5 มีเครื่องหมายหายไป 1 ตัว (ตรง ____) {learner} เลือกเครื่องหมายที่ทำให้จอขึ้นตรงกับ 6 บรรทัดนี้ทุกบรรทัด: 1 1, 1 2, 1 3, 2 2, 2 3, 3 3 แล้วกด \'ตรวจคำตอบ\' ถ้ายังไม่ใช่ จะได้เห็นว่าเครื่องหมายนั้นทำให้เกิดอะไร แล้วลองตัวอื่นได้',
      },
      hint: {
        en: 'Look at the target: is a pair like 2 2 in it, and is 2 1?',
        th: 'ดูบรรทัดเป้าหมาย มีคู่แบบ 2 2 ไหม และมี 2 1 ไหม',
        math: [{ en: '2 2 is in → equal pairs pass', th: 'มี 2 2 → คู่ที่เท่ากันผ่าน' }],
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'lt', text: { en: '<', th: '<' }, note: { en: 'The equal pairs 1 1, 2 2 and 3 3 are left out.', th: 'คู่ที่เท่ากัน 1 1, 2 2 และ 3 3 ไม่ผ่าน' } },
        { id: 'le', text: { en: '<=', th: '<=' }, note: { en: 'Every pair with i at most j: 6 lines, with 1 1, 2 2 and 3 3.', th: 'ทุกคู่ที่ i ไม่เกิน j: 6 บรรทัด มี 1 1, 2 2 และ 3 3' } },
        { id: 'gt', text: { en: '>', th: '>' }, note: { en: 'These are the pairs with i bigger than j, like 2 1.', th: 'นี่คือคู่ที่ i มากกว่า j เช่น 2 1' } },
      ] },
    },
    {
      id: 'console', phase: 'practise', program: 'console', points: 3,
      prompt: {
        en: 'Don\'t copy the code. The inner loop starts at j = i, not at 1. Work out in your head what shows on the screen, and type only that: one line for each print, no quotes.',
        th: 'ไม่ต้องลอกโค้ด ลูปในเริ่มที่ j = i ไม่ใช่ที่ 1 ลองคิดในใจว่าจอจะขึ้นอะไร แล้วพิมพ์ลงช่องเฉพาะสิ่งนั้น print 1 ครั้ง = 1 บรรทัด ไม่ต้องใส่เครื่องหมายคำพูด',
      },
      hint: {
        en: 'The inner loop starts at j = i, so each row starts one later.',
        th: 'ลูปในเริ่มที่ j = i แต่ละแถวจึงเริ่มช้าลงหนึ่งตัว',
        math: [{ en: 'row i: j = i … 3', th: 'แถว i: j = i … 3' }],
      },
      ask: { kind: 'console' },
    },
    {
      id: 'fix', phase: 'fix', points: 5,
      prompt: {
        en: 'In row i, Wun calls the burrow numbers 1, 2, …, i, and Nana writes each number on its own line. Read n, the number of rows (a whole number, at least 1). Print every number Wun calls, from row 1 to row n. In the example we enter 3, so the screen should show 1, 1, 2, 1, 2, 3, one number per line. Press \'Run\' first, fix the bugs, then press \'Check\'. Careful: there is more than one bug.',
        th: 'ในแถว i วุ่นขานเลขโพรง 1, 2, …, i และนานาจดเลขแต่ละตัวไว้คนละบรรทัด รับค่า n คือจำนวนแถว (เลขจำนวนเต็ม อย่างน้อย 1) พิมพ์เลขทุกตัวที่วุ่นขาน ตั้งแต่แถว 1 ถึงแถว n ในตัวอย่าง ป้อน 3 จอจึงควรขึ้น 1, 1, 2, 1, 2, 3 บรรทัดละหนึ่งตัว {learner} กด \'รัน\' ดูก่อน แก้บั๊กให้ถูก แล้วกด \'ตรวจคำตอบ\' ระวังนะ บั๊กมีมากกว่า 1 ที่',
      },
      hint: {
        en: 'Press \'Run\' with 3: the board shows one number per row. Which line must run once per number, and does row i reach i?',
        th: 'กด \'รัน\' ด้วย 3 กระดานขึ้นแถวละหนึ่งตัว บรรทัดไหนต้องทำงานหนึ่งครั้งต่อเลขหนึ่งตัว และแถว i ไปถึง i ไหม',
        math: [
          { en: 'once per number → print inside the inner loop', th: 'หนึ่งครั้งต่อเลขหนึ่งตัว → print อยู่ในลูปใน' },
          { en: '1 to i → j <= i', th: '1 ถึง i → j <= i' },
        ],
      },
      ask: { kind: 'code', mode: 'fix', showHow: 'partial',
        starter: 'n = int(input())\ni = 1\nwhile i <= n:\n    j = 1\n    while j < i:\n        j = j + 1\n    print(j)\n    i = i + 1\n',
        visibleCases: [{ id: 'case-1', input: ['3'], expected: ['1', '1', '2', '1', '2', '3'] }], skeleton: 'n = int(input())\ni = 1\nwhile i <= n:\n    j = 1\n    # check: does Wun call the number i too?\n    while j ___ i:\n        # check: one line for every number called, so print sits ___\n        ___\n        j = j + 1\n    i = i + 1\n', skeletonTh: 'n = int(input())\ni = 1\nwhile i <= n:\n    j = 1\n    # ตรวจดู: วุ่นเรียกเลข i ด้วยไหม\n    while j ___ i:\n        # ตรวจดู: เรียกเลขหนึ่งตัวขึ้นหนึ่งบรรทัด print จึงอยู่ ___\n        ___\n        j = j + 1\n    i = i + 1\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: {
        en: 'Captain Tao pairs the rafts. Write a program. Read n (a whole number, at least 2). For every i and j from 1 to n with i smaller than j, print i × j, one number per line, with i going round the outer loop. In the example we enter 3, so the screen should show 2, 3 and 6. Press \'Run\' to try it, then press \'Check\'.',
        th: 'กัปตันเต่าจับคู่แพ {learner} ช่วยเขียนโปรแกรม รับค่า n (เลขจำนวนเต็ม อย่างน้อย 2) สำหรับ i และ j ทุกตัวตั้งแต่ 1 ถึง n ที่ i น้อยกว่า j ให้พิมพ์ i × j บรรทัดละหนึ่งตัว โดยให้ i เป็นลูปนอก ในตัวอย่าง ป้อน 3 จอควรขึ้น 2, 3 และ 6 กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Two loops from 1 to n, and an if inside both that lets only i < j through.',
        th: 'ลูปสองชั้นตั้งแต่ 1 ถึง n และ if ข้างในทั้งสองลูปที่ให้ผ่านเฉพาะ i < j',
        math: [
          { en: 'every pair → two loops', th: 'ทุกคู่ → ลูปสองชั้น' },
          { en: 'i smaller than j → if i < j', th: 'i น้อยกว่า j → if i < j' },
        ],
      },
      ask: { kind: 'code', mode: 'write', showHow: 'partial',
        starter: '# 1. Read n (a whole number, at least 2)\n\n# 2. For every i and j from 1 to n: when i < j, print i * j\n\n# 3. (nothing after the loops)\n',
        visibleCases: [{ id: 'case-1', input: ['3'], expected: ['2', '3', '6'] }], skeleton: '# 1. Read n\nn = int(input())\ni = 1\n# 2. Outer loop: i from 1 to n; inner loop: j from 1 to n\nwhile i <= n:\n    j = ___\n    while j <= ___:\n        if i ___ j:\n            print(___)\n        j = j + 1\n    i = i + 1\n', skeletonTh: '# 1. รับค่า n\nn = int(input())\ni = 1\n# 2. ลูปนอก: i ตั้งแต่ 1 ถึง n ลูปใน: j ตั้งแต่ 1 ถึง n\nwhile i <= n:\n    j = ___\n    while j <= ___:\n        if i ___ j:\n            print(___)\n        j = j + 1\n    i = i + 1\n' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2569, question 35: the code (spacing as printed) and the 4 choices as printed.', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 35: โค้ด (เว้นวรรคตามที่พิมพ์) และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ' },
      prompt: {
        en: 'Challenge from a real POSN paper! The if checks every pair (i, j). How many numbers show on the screen? Pick 1 card, then press \'Check\'. Stuck? Open \'Hint 1\' below.',
        th: 'โจทย์ท้าทายจากข้อสอบ สอวน. จริง! if ตรวจทุกคู่ (i, j) จอจะขึ้นตัวเลขกี่ตัว {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '2', th: '2' }, note: { en: '2 numbers leaves row 4 out, as i < 4 would. i <= 4 runs row 4 too, and (4, 2) gives 8.', th: '2 ตัวคือไม่นับแถว 4 เหมือนใช้ i < 4 แต่ i <= 4 ทำแถว 4 ด้วย และ (4, 2) ได้ 8' } },
        { id: 'b', text: { en: '3', th: '3' }, note: { en: 'The pairs with an even i + j are (1, 1), (1, 3), (2, 2), (3, 1), (3, 3), (4, 2); only 4, 9 and 8 are bigger than 3.', th: 'คู่ที่ i + j เป็นเลขคู่คือ (1, 1), (1, 3), (2, 2), (3, 1), (3, 3), (4, 2) มีแค่ 4, 9 และ 8 ที่มากกว่า 3' } },
        { id: 'c', text: { en: '4', th: '4' }, note: { en: '4 is the first number that shows, not how many.', th: '4 คือตัวเลขตัวแรกที่ขึ้น ไม่ใช่จำนวนตัวเลข' } },
        { id: 'd', text: { en: '6', th: '6' }, note: { en: '6 pairs have an even i + j, but and needs i * j > 3 too: 1, 3 and 3 fail it.', th: 'มี 6 คู่ที่ i + j เป็นเลขคู่ แต่ and ต้องการ i * j > 3 ด้วย: 1, 3 และ 3 ไม่ผ่าน' } },
      ] },
    },
  ],
  hints: [
    { en: 'List every pair whose i + j is even, then keep the ones whose i × j is bigger than 3.', th: 'เขียนทุกคู่ที่ i + j เป็นเลขคู่ แล้วเก็บเฉพาะคู่ที่ i × j มากกว่า 3',
      math: [
        { en: 'and → both tests must be True', th: 'and → ต้องเป็น True ทั้งสองเงื่อนไข' },
        { en: 'i = 1 … 4, j = 1 … 3', th: 'i = 1 … 4, j = 1 … 3' },
      ] },
    { en: 'Pair by pair:', th: 'คิดทีละคู่:',
      math: [
        { en: 'i + j even: (1, 1) (1, 3) (2, 2) (3, 1) (3, 3) (4, 2)', th: 'i + j เป็นเลขคู่: (1, 1) (1, 3) (2, 2) (3, 1) (3, 3) (4, 2)' },
        { en: 'i × j: 1, 3, 4, 3, 9, 8', th: 'i × j: 1, 3, 4, 3, 9, 8' },
        { en: 'bigger than 3: 4, 9, 8', th: 'มากกว่า 3: 4, 9, 8' },
        { en: '3 numbers show. Answer: B (ข)', th: 'ตัวเลขขึ้น 3 ตัว (ข้อ ข)' },
      ] },
  ],
  recap: {
    en: 'Where a print sits decides how often it runs. Inside the inner loop, it runs once for every pair; after the inner loop, inside the outer loop, once for every row. An if inside both loops checks every pair, and and needs both tests to be True. A row total starts at 0 inside the outer loop and is printed after the inner loop.',
    th: 'print อยู่ตรงไหนเป็นตัวกำหนดว่าจะทำงานบ่อยแค่ไหน ถ้าอยู่ในลูปใน จะทำงานหนึ่งครั้งต่อทุกคู่ ถ้าอยู่หลังลูปใน แต่ยังอยู่ในลูปนอก จะทำงานหนึ่งครั้งต่อทุกแถว if ที่อยู่ข้างในทั้งสองลูปจะตรวจทุกคู่ และ and ต้องการให้ทั้งสองเงื่อนไขเป็น True ผลรวมของแถวเริ่มที่ 0 ข้างในลูปนอก แล้วพิมพ์หลังลูปใน',
  },
  notePrompt: { en: 'How can you tell from the indents how many times a print runs?', th: 'ดูการย่อหน้าอย่างไรถึงจะรู้ว่า print ทำงานกี่ครั้ง' },
  trap: {
    line: 5, code: '         if (i + j) % 2 == 0 and i * j > 3:', habit: null,
    trap: { en: 'Counting the pairs that pass only the even test (6), or giving the first number shown (4).', th: 'นับเฉพาะคู่ที่ผ่านเงื่อนไขเลขคู่ (6) หรือตอบตัวเลขตัวแรกที่ขึ้น (4)' },
    rule: { en: 'and needs both tests: list the pairs that pass the first, then keep those that pass the second, and count what is printed.', th: 'and ต้องผ่านทั้งสองเงื่อนไข เขียนคู่ที่ผ่านเงื่อนไขแรก แล้วเก็บคู่ที่ผ่านเงื่อนไขที่สอง แล้วนับสิ่งที่พิมพ์' },
  },
};
