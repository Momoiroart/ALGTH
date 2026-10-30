// PY5 L1: a loop inside a loop (module 5, nested loops; the content checkpoint of 24 Oct 01:32, built on its recommended
// picks under the Owner's 11:40 rule). Our own programs, POSN camp 1 selection test 2569 Q32 as a practise step, fix and
// write code steps (Show me how full: the loop inside a loop is new), and the challenge on 2569 Q31 (its code, spacing as
// printed, and its 4 choices as printed), recorded with CPython (scripts/py-run-steps.py); the right answers, code cases,
// references and "Show me how" plans are in pysteps-keys/posn-py5-l1.json, not here.
import type { PyStepsLesson } from './types.ts';

export const posnPy5L1: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py5-l1', module: 'posn-py-nested', order: 1, time: 25, language: 'python',
  title: { en: 'Rows and burrows: a loop inside a loop', th: 'แถวและโพรง: ลูปในลูป' },
  story: {
    en: 'Night watch begins. Nana walks the rows of the burrow field, one row at a time. In every row Pong starts again at burrow 1 and checks each burrow, and the tally board clicks once per burrow. Row 1 has 1 burrow, row 2 has 2, and so on.',
    th: 'เริ่มเฝ้ายามกลางคืน นานาเดินตรวจทุ่งโพรงทีละแถว ในทุกแถว ป๋องเริ่มใหม่ที่โพรงที่ 1 แล้วตรวจทีละโพรง กระดานนับเพิ่มขึ้น 1 ทุกครั้งที่ตรวจหนึ่งโพรง แถวที่ 1 มี 1 โพรง แถวที่ 2 มี 2 โพรง ไปเรื่อย ๆ',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: {
        en: 'A loop inside a loop. The outer loop walks the rows, and in each row the inner loop checks the burrows. What shows on the screen? Pick 1, then press \'Check\'. Just guess, this one has no points.',
        th: 'ลูปซ้อนอยู่ในลูป ลูปนอกเดินไปทีละแถว และในแต่ละแถว ลูปในตรวจทีละโพรง จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ทายได้เลย ข้อนี้ไม่คิดคะแนน',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '3', th: '3' }, note: { en: '3 is the number of rows. count goes up once per burrow, not once per row.', th: '3 คือจำนวนแถว แต่ count เพิ่มทีละ 1 ต่อหนึ่งโพรง ไม่ใช่ต่อหนึ่งแถว' } },
        { id: 'b', text: { en: '4', th: '4' }, note: { en: '4 is r after the loop. print shows count.', th: '4 คือค่า r หลังลูป แต่ print แสดงค่า count' } },
        { id: 'c', text: { en: '6', th: '6' }, note: { en: 'Row 1 has 1 burrow, row 2 has 2, row 3 has 3: 1 + 2 + 3 = 6.', th: 'แถว 1 มี 1 โพรง แถว 2 มี 2 โพรง แถว 3 มี 3 โพรง: 1 + 2 + 3 = 6' } },
        { id: 'd', text: { en: '9', th: '9' }, note: { en: 'That is 3 burrows in every row, while b <= 3. Here the inner limit is r, so each row has its own size.', th: 'นั่นคือแถวละ 3 โพรง (while b <= 3) แต่ที่นี่ขีดจำกัดของลูปในคือ r แต่ละแถวจึงมีขนาดไม่เท่ากัน' } },
      ] },
    },
    {
      id: 'rows', phase: 'learn', program: 'rows', runner: 'rows', points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch b in every row. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ ดูค่า b ในทุกแถว 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Watch b: where is it set back to 1, and how often?',
        th: 'ดูค่า b ว่าถูกตั้งกลับเป็น 1 ที่บรรทัดไหน และบ่อยแค่ไหน',
        math: [{ en: 'rounds of print = rows × burrows per row', th: 'จำนวนครั้งที่ print = จำนวนแถว × จำนวนโพรงต่อแถว' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'The outer loop runs all its rounds first, then the inner loop.', th: 'ลูปนอกทำงานครบทุกรอบก่อน แล้วลูปในจึงทำงาน' }, note: { en: 'The inner loop runs all its rounds inside each outer round: 1 1, 1 2, then row 2.', th: 'ลูปในทำงานครบทุกรอบข้างในลูปนอกแต่ละรอบ: 1 1, 1 2 แล้วจึงไปแถว 2' } },
        { id: 'b', text: { en: 'The inner loop starts again at b = 1 in every row.', th: 'ลูปในเริ่มใหม่ที่ b = 1 ในทุกแถว' }, note: { en: 'b = 1 sits inside the outer loop, so it runs once per row.', th: 'b = 1 อยู่ข้างในลูปนอก จึงทำงานหนึ่งครั้งต่อหนึ่งแถว' } },
        { id: 'c', text: { en: 'After the program, b is 2.', th: 'หลังโปรแกรมจบ b เป็น 2' }, note: { en: 'The inner loop stops when b <= 2 is False. Watch b at the very end.', th: 'ลูปในหยุดเมื่อ b <= 2 เป็น False ลองดูค่า b ตอนจบ' } },
        { id: 'd', text: { en: 'print runs 6 times.', th: 'print ทำงาน 6 ครั้ง' }, note: { en: '3 rows × 2 burrows = 6 lines.', th: '3 แถว × 2 โพรง = 6 บรรทัด' } },
      ] },
    },
    {
      id: 'field', phase: 'practise', program: 'field', points: 2,
      prompt: {
        en: 'Now the rows start at 2. What shows on the screen? Pick 1, then press \'Check\'.',
        th: 'รอบนี้แถวเริ่มที่ 2 จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Write how many burrows each row has, then add the rows.',
        th: 'เขียนว่าแต่ละแถวมีกี่โพรง แล้วบวกทุกแถว',
        math: [{ en: 'row r has r burrows', th: 'แถว r มี r โพรง' }],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '3', th: '3' }, note: { en: '3 is the number of rows, not the number of burrows.', th: '3 คือจำนวนแถว ไม่ใช่จำนวนโพรง' } },
        { id: 'b', text: { en: '9', th: '9' }, note: { en: 'Rows 2, 3 and 4 have 2, 3 and 4 burrows: 2 + 3 + 4 = 9.', th: 'แถว 2, 3 และ 4 มี 2, 3 และ 4 โพรง: 2 + 3 + 4 = 9' } },
        { id: 'c', text: { en: '10', th: '10' }, note: { en: 'That counts row 1 too. Here r starts at 2.', th: 'นั่นคือการนับแถว 1 ด้วย แต่ที่นี่ r เริ่มที่ 2' } },
        { id: 'd', text: { en: '12', th: '12' }, note: { en: 'That is 4 burrows in every row. The limit is r.', th: 'นั่นคือแถวละ 4 โพรง แต่ขีดจำกัดคือ r' } },
      ] },
    },
    {
      id: 'sums', phase: 'learn', program: 'sums', runner: 'sums', points: 2,
      prompt: {
        en: '1) Press \'Next line\' to the end. Watch which b is added to s. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนจบ ดูว่า b ค่าไหนถูกบวกเข้า s 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'In each row, write the values of b that are added.',
        th: 'ในแต่ละแถว เขียนค่า b ที่ถูกบวก',
        math: [{ en: 'row r adds 1 + 2 + … + r', th: 'แถว r บวก 1 + 2 + … + r' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 's counts the burrows, so it ends at 6.', th: 's นับจำนวนโพรง จึงจบที่ 6' }, note: { en: 's adds b, not 1: 1 + (1 + 2) + (1 + 2 + 3).', th: 's บวก b ไม่ใช่บวก 1: 1 + (1 + 2) + (1 + 2 + 3)' } },
        { id: 'b', text: { en: 'In row 3, s gains 1 + 2 + 3.', th: 'ในแถว 3 s เพิ่มขึ้น 1 + 2 + 3' }, note: { en: 'b runs 1, 2, 3 in row 3, and each b is added.', th: 'ในแถว 3 b วิ่ง 1, 2, 3 และบวก b ทุกค่า' } },
        { id: 'c', text: { en: 'The last value added to s is 3.', th: 'ค่าสุดท้ายที่บวกเข้า s คือ 3' }, note: { en: 'The last round of the whole program is row 3, burrow 3.', th: 'รอบสุดท้ายของทั้งโปรแกรมคือแถว 3 โพรง 3' } },
        { id: 'd', text: { en: 's is set back to 0 at the start of every row.', th: 's ถูกตั้งกลับเป็น 0 ทุกครั้งที่เริ่มแถวใหม่' }, note: { en: 's = 0 is above the outer loop, so it runs once; only b starts again per row.', th: 's = 0 อยู่เหนือลูปนอก จึงทำงานครั้งเดียว มีแค่ b ที่เริ่มใหม่ทุกแถว' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: {
        en: 'One sign is missing on line 5 (the ____). Pick the sign that makes the screen show 6, then press \'Check\'. If it is not right, you will see what that sign really does, and you can try another.',
        th: 'บรรทัด 5 มีเครื่องหมายหายไป 1 ตัว (ตรง ____) {learner} เลือกเครื่องหมายที่ทำให้จอขึ้น 6 แล้วกด \'ตรวจคำตอบ\' ถ้ายังไม่ใช่ จะได้เห็นว่าเครื่องหมายนั้นทำให้เกิดอะไร แล้วลองตัวอื่นได้',
      },
      hint: {
        en: 'With each sign, how many burrows does row 4 get?',
        th: 'ถ้าใช้แต่ละเครื่องหมาย แถว 4 จะมีกี่โพรง',
        math: [{ en: 'b < r → row r has r − 1 burrows', th: 'b < r → แถว r มี r − 1 โพรง' }],
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'le', text: { en: '<=', th: '<=' }, note: { en: 'Row r gets r burrows: 1 + 2 + 3 + 4.', th: 'แถว r มี r โพรง: 1 + 2 + 3 + 4' } },
        { id: 'lt', text: { en: '<', th: '<' }, note: { en: 'Row r gets r − 1 burrows: 0 + 1 + 2 + 3 = 6.', th: 'แถว r มี r − 1 โพรง: 0 + 1 + 2 + 3 = 6' } },
        { id: 'gt', text: { en: '>', th: '>' }, note: { en: '1 > r is False in every row, so the inner loop never runs.', th: '1 > r เป็น False ทุกแถว ลูปในจึงไม่ทำงานเลย' } },
      ] },
    },
    {
      id: 'q32', phase: 'practise', program: 'q32', points: 2,
      source: { en: 'POSN camp 1 selection test 2569, question 32: the code (spacing as printed) and the 4 choices as printed.', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 32: โค้ด (เว้นวรรคตามที่พิมพ์) และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ' },
      prompt: {
        en: 'From a real POSN paper: x walks 5 rows, and row x has x burrows. What shows on the screen? Pick 1, then press \'Check\'.',
        th: 'จากข้อสอบ สอวน. จริง: x เดินไป 5 แถว และแถว x มี x โพรง จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Count the inner rounds row by row.',
        th: 'นับจำนวนรอบของลูปในทีละแถว',
        math: [{ en: 'row x: y = 1 … x → x rounds', th: 'แถว x: y = 1 … x → x รอบ' }],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '5', th: '5' }, note: { en: '5 is the number of rows (outer rounds). counter goes up in every inner round.', th: '5 คือจำนวนแถว (รอบของลูปนอก) แต่ counter เพิ่มในทุกรอบของลูปใน' } },
        { id: 'b', text: { en: '10', th: '10' }, note: { en: 'That is what while x < 5 would give: row 5 is left out.', th: 'นั่นคือผลของ while x < 5 ซึ่งไม่รวมแถว 5' } },
        { id: 'c', text: { en: '15', th: '15' }, note: { en: '1 + 2 + 3 + 4 + 5 = 15 inner rounds.', th: 'ลูปในทำงาน 1 + 2 + 3 + 4 + 5 = 15 รอบ' } },
        { id: 'd', text: { en: '20', th: '20' }, note: { en: 'That is 4 rounds in every row. The limit is x, so row 5 has 5 and row 1 has 1.', th: 'นั่นคือแถวละ 4 รอบ แต่ขีดจำกัดคือ x แถว 5 จึงมี 5 รอบ และแถว 1 มี 1 รอบ' } },
      ] },
    },
    {
      id: 'fix', phase: 'fix', points: 5,
      prompt: {
        en: 'Row r of the burrow field has r burrows. Read n, the number of rows (a whole number, at least 1). Count all the burrows in rows 1 to n and print the count. In the example we enter 4, so the screen should show 10. Press \'Run\' first, fix the bugs, then press \'Check\'. Careful: there is more than one bug.',
        th: 'แถว r ของทุ่งโพรงมี r โพรง รับค่า n คือจำนวนแถว (เลขจำนวนเต็ม อย่างน้อย 1) นับโพรงทั้งหมดในแถว 1 ถึง n แล้วพิมพ์จำนวนที่นับได้ ในตัวอย่าง ป้อน 4 จอจึงควรขึ้น 10 {learner} กด \'รัน\' ดูก่อน แก้บั๊กให้ถูก แล้วกด \'ตรวจคำตอบ\' ระวังนะ บั๊กมีมากกว่า 1 ที่',
      },
      hint: {
        en: 'Press \'Run\' with 4: the board shows 12, not 10. Ask two questions: is the last row visited, and how many burrows does row r have?',
        th: 'กด \'รัน\' ด้วย 4 กระดานขึ้น 12 ไม่ใช่ 10 ลองถามสองข้อ: แถวสุดท้ายถูกตรวจไหม และแถว r มีกี่โพรง',
        math: [
          { en: 'rows 1 to n → r <= n', th: 'แถว 1 ถึง n → r <= n' },
          { en: 'row r has r burrows → b <= r', th: 'แถว r มี r โพรง → b <= r' },
        ],
      },
      ask: { kind: 'code', mode: 'fix',
        starter: 'n = int(input())\ntotal = 0\nr = 1\nwhile r < n:\n    b = 1\n    while b <= n:\n        total = total + 1\n        b = b + 1\n    r = r + 1\nprint(total)\n',
        visibleCases: [{ id: 'case-1', input: ['4'], expected: ['10'] }], skeleton: 'n = int(input())\ntotal = 0\nr = 1\n# check: is the last row, r = n, visited?\nwhile r ___ n:\n    b = 1\n    # check: how many burrows does row r have?\n    while b <= ___:\n        total = total + 1\n        b = b + 1\n    r = r + 1\nprint(total)\n', skeletonTh: 'n = int(input())\ntotal = 0\nr = 1\n# ตรวจดู: แถวสุดท้าย r = n ถูกตรวจด้วยไหม\nwhile r ___ n:\n    b = 1\n    # ตรวจดู: แถว r มีโพรงกี่โพรง\n    while b <= ___:\n        total = total + 1\n        b = b + 1\n    r = r + 1\nprint(total)\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: {
        en: 'Write a program. In this part of the field, row r has 2 × r − 1 burrows: 1, 3, 5, and so on. Read n, the number of rows (a whole number, at least 1). Count all the burrows in rows 1 to n and print the count. In the example we enter 3, so the screen should show 9. Press \'Run\' to try it, then press \'Check\'.',
        th: '{learner} ช่วยเขียนโปรแกรม ทุ่งส่วนนี้ แถว r มี 2 × r − 1 โพรง คือ 1, 3, 5 ไปเรื่อย ๆ รับค่า n คือจำนวนแถว (เลขจำนวนเต็ม อย่างน้อย 1) นับโพรงทั้งหมดในแถว 1 ถึง n แล้วพิมพ์จำนวนที่นับได้ ในตัวอย่าง ป้อน 3 จอควรขึ้น 9 กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Use one loop for the rows and one inside it for the burrows. Set b back to 1 at the start of every row.',
        th: 'ใช้ลูปหนึ่งสำหรับแถว และอีกลูปข้างในสำหรับโพรง ตั้ง b กลับเป็น 1 ทุกครั้งที่เริ่มแถวใหม่',
        math: [
          { en: 'row r: b = 1 … 2 × r − 1', th: 'แถว r: b = 1 … 2 × r − 1' },
          { en: 'print after both loops', th: 'print หลังจบทั้งสองลูป' },
        ],
      },
      ask: { kind: 'code', mode: 'write',
        starter: '# 1. Read n (a whole number, at least 1)\n\n# 2. For each row r from 1 to n, count the burrows 1 to 2 * r - 1\n\n# 3. Print the count\n',
        visibleCases: [{ id: 'case-1', input: ['3'], expected: ['9'] }], skeleton: '# 1. Read n\nn = int(input())\ncount = 0\nr = 1\n# 2. One outer round per row; the inner loop counts that row\'s burrows\nwhile r <= n:\n    b = ___\n    while b <= ___:\n        count = count + 1\n        b = b + 1\n    r = ___\n# 3. After both loops: the count\nprint(count)\n', skeletonTh: '# 1. รับค่า n\nn = int(input())\ncount = 0\nr = 1\n# 2. ลูปนอกวนหนึ่งรอบต่อหนึ่งแถว ลูปในนับโพรงของแถวนั้น\nwhile r <= n:\n    b = ___\n    while b <= ___:\n        count = count + 1\n        b = b + 1\n    r = ___\n# 3. หลังจบทั้งสองลูป: จำนวนที่นับได้\nprint(count)\n' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2569, question 31: the code (spacing as printed) and the 4 choices as printed.', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 31: โค้ด (เว้นวรรคตามที่พิมพ์) และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ' },
      prompt: {
        en: 'Challenge from a real POSN paper! x walks the rows, and in row x the inner loop adds y = 1 up to x to s. What shows on the screen? Pick 1 card, then press \'Check\'. Stuck? Open \'Hint 1\' below.',
        th: 'โจทย์ท้าทายจากข้อสอบ สอวน. จริง! x เดินไปทีละแถว และในแถว x ลูปในบวก y ตั้งแต่ 1 ถึง x เข้า s จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '4', th: '4' }, note: { en: '4 is the last row, x = 4, not the sum.', th: '4 คือแถวสุดท้าย x = 4 ไม่ใช่ผลรวม' } },
        { id: 'b', text: { en: '10', th: '10' }, note: { en: '10 is the number of inner rounds (1 + 2 + 3 + 4), as if s added 1. It is also what you get if y is never set back to 1. s adds y.', th: '10 คือจำนวนรอบของลูปใน (1 + 2 + 3 + 4) เหมือน s บวกทีละ 1 และยังเป็นผลถ้า y ไม่ถูกตั้งกลับเป็น 1 แต่ s บวก y' } },
        { id: 'c', text: { en: '15', th: '15' }, note: { en: '15 is 1 + 2 + 3 + 4 + 5, one loop\'s sum. Here each row adds its own 1 + … + x.', th: '15 คือ 1 + 2 + 3 + 4 + 5 ซึ่งเป็นผลบวกของลูปเดียว แต่ที่นี่แต่ละแถวบวก 1 + … + x ของแถวนั้น' } },
        { id: 'd', text: { en: '20', th: '20' }, note: { en: 'The rows add 1, 3, 6 and 10: 1 + 3 + 6 + 10 = 20.', th: 'แต่ละแถวบวก 1, 3, 6 และ 10: 1 + 3 + 6 + 10 = 20' } },
      ] },
    },
  ],
  hints: [
    { en: 'In row x, the inner loop adds 1 + 2 + … + x. Work out each row, then add the rows.', th: 'ในแถว x ลูปในบวก 1 + 2 + … + x หาผลของแต่ละแถว แล้วบวกทุกแถว',
      math: [
        { en: 'row x adds 1 + … + x', th: 'แถว x บวก 1 + … + x' },
        { en: 'y = 1 again at the start of every row', th: 'y = 1 ใหม่ทุกครั้งที่เริ่มแถว' },
      ] },
    { en: 'Row by row:', th: 'คิดทีละแถว:',
      math: [
        { en: 'x = 1: s = 1', th: 'x = 1: s = 1' },
        { en: 'x = 2: s = 1 + (1 + 2) = 4', th: 'x = 2: s = 1 + (1 + 2) = 4' },
        { en: 'x = 3: s = 4 + (1 + 2 + 3) = 10', th: 'x = 3: s = 4 + (1 + 2 + 3) = 10' },
        { en: 'x = 4: s = 10 + (1 + 2 + 3 + 4) = 20', th: 'x = 4: s = 10 + (1 + 2 + 3 + 4) = 20' },
        { en: 'x = 5: 5 <= 4 is False → print(s) shows 20. Answer: D (ง)', th: 'x = 5: 5 <= 4 เป็น False → จอขึ้น 20 (ข้อ ง)' },
      ] },
  ],
  recap: {
    en: 'A loop inside a loop runs all its inner rounds in every outer round. Set the inner counter back to its start inside the outer loop, so every row starts again. The inner limit can use the outer variable: b <= r gives row r its own size. The total is the rows added together. A formula can print the same count, but the loops are the point: they work for any shape of field.',
    th: 'ลูปที่ซ้อนในลูปจะทำงานครบทุกรอบของลูปใน ในแต่ละรอบของลูปนอก ตั้งตัวนับของลูปในกลับไปที่ค่าเริ่มต้นข้างในลูปนอก ทุกแถวจึงเริ่มใหม่ ขีดจำกัดของลูปในใช้ตัวแปรของลูปนอกได้ b <= r ทำให้แถว r มีขนาดของแถวนั้นเอง ผลรวมคือผลของทุกแถวบวกกัน สูตรคำนวณอาจพิมพ์ค่าเดียวกันได้ แต่หัวใจของบทนี้คือลูป เพราะลูปใช้ได้กับทุกรูปแบบของทุ่ง',
  },
  notePrompt: { en: 'How do you count the rounds of a loop inside a loop without running it?', th: 'นับจำนวนรอบของลูปซ้อนอย่างไรโดยไม่ต้องรันโปรแกรม' },
  trap: {
    line: 6, code: '             s=s+y', habit: null,
    trap: { en: 'Counting the inner rounds (10) as if s added 1, or adding only the last row.', th: 'นับจำนวนรอบของลูปใน (10) เหมือน s บวกทีละ 1 หรือบวกแค่แถวสุดท้าย' },
    rule: { en: 's adds y, and y runs 1 to x in every row: add each row\'s 1 + … + x, then add the rows.', th: 's บวก y และ y วิ่ง 1 ถึง x ในทุกแถว ให้หา 1 + … + x ของแต่ละแถว แล้วบวกทุกแถว' },
  },
};
