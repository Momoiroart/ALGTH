// PY5 L4: pairs that pass a test (module 5, nested loops; the content checkpoint of 24 Oct 01:32, built on its
// recommended picks under the Owner's 11:40 rule). Our own programs, fix and write code steps (Show me how partial), and
// two POSN camp 1 selection test 2569 items as printed (Q55 as a practise step, Q52 as the challenge: their code, spacing
// as printed, and their 4 choices), recorded with CPython (scripts/py-run-steps.py); the right answers, code cases,
// references and "Show me how" plans are in pysteps-keys/posn-py5-l4.json, not here.
import type { PyStepsLesson } from './types.ts';

export const posnPy5L4: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py5-l4', module: 'posn-py-nested', order: 4, time: 25, language: 'python',
  title: { en: 'Pairs that pass a test: Captain Tao\'s raft', th: 'คู่ที่ผ่านเงื่อนไข: แพของกัปตันเต่า' },
  story: {
    en: 'Captain Tao loads the raft: sacks of 3 kg and jugs of 2 kg. Nana tries every pair of counts, one loop for each, and counts the pairs the raft can carry. The same two loops find the points on a map grid that sit on a circle.',
    th: 'กัปตันเต่าขนของขึ้นแพ มีกระสอบหนัก 3 กก. และเหยือกน้ำหนัก 2 กก. นานาลองทุกคู่ของจำนวน ใช้ลูปหนึ่งต่อหนึ่งชนิด แล้วนับคู่ที่แพรับได้ ลูปสองชั้นแบบเดียวกันยังใช้หาจุดบนตารางแผนที่ที่อยู่บนวงกลมได้',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: {
        en: 'Two loops try every pair (a, b), and the if counts some of them. What shows on the screen? Pick 1, then press \'Check\'. Just guess, this one has no points.',
        th: 'ลูปสองชั้นลองทุกคู่ (a, b) และ if นับบางคู่ จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ทายได้เลย ข้อนี้ไม่คิดคะแนน',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '2', th: '2' }, note: { en: '(1, 3) counts too: b does not have to be a + 1, only bigger than a.', th: '(1, 3) ก็นับด้วย b ไม่จำเป็นต้องเป็น a + 1 แค่มากกว่า a ก็พอ' } },
        { id: 'b', text: { en: '3', th: '3' }, note: { en: '(1, 2), (1, 3) and (2, 3) have a < b.', th: '(1, 2), (1, 3) และ (2, 3) มี a < b' } },
        { id: 'c', text: { en: '6', th: '6' }, note: { en: 'That counts the equal pairs too, a <= b. 2 < 2 is False.', th: 'นั่นคือนับคู่ที่เท่ากันด้วย (a <= b) แต่ 2 < 2 เป็น False' } },
        { id: 'd', text: { en: '9', th: '9' }, note: { en: '9 is every pair. The if lets only some of them count.', th: '9 คือทุกคู่ แต่ if ให้นับแค่บางคู่' } },
      ] },
    },
    {
      id: 'grid', phase: 'learn', program: 'grid', runner: 'grid', points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch a, b and count. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ ดูค่า a, b และ count 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'For each a, which b makes a + b equal 5? Is that b between 1 and 4?',
        th: 'สำหรับ a แต่ละตัว b ตัวไหนทำให้ a + b เท่ากับ 5 และ b ตัวนั้นอยู่ระหว่าง 1 ถึง 4 ไหม',
        math: [{ en: 'b = 5 − a', th: 'b = 5 − a' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: '(4, 1) is counted.', th: '(4, 1) ถูกนับ' }, note: { en: 'a stops at 3, so a = 4 never comes.', th: 'a หยุดที่ 3 จึงไม่มี a = 4' } },
        { id: 'b', text: { en: '(2, 3) and (3, 2) count as two pairs.', th: '(2, 3) และ (3, 2) นับเป็น 2 คู่' }, note: { en: 'a = 2 meets b = 3, and later a = 3 meets b = 2: two different rounds.', th: 'a = 2 เจอ b = 3 และต่อมา a = 3 เจอ b = 2 เป็นคนละรอบ' } },
        { id: 'c', text: { en: 'count shows 4.', th: 'count แสดง 4' }, note: { en: '4 would need (4, 1) too, and a stops at 3.', th: 'จะได้ 4 ต้องมี (4, 1) ด้วย แต่ a หยุดที่ 3' } },
        { id: 'd', text: { en: 'The if is checked 12 times.', th: 'if ถูกตรวจ 12 ครั้ง' }, note: { en: '3 rows × 4 rounds.', th: '3 แถว × 4 รอบ' } },
      ] },
    },
    {
      id: 'ineq', phase: 'practise', program: 'ineq', points: 2,
      prompt: {
        en: 'Count the pairs with x + y at most 4. What shows on the screen? Pick 1, then press \'Check\'.',
        th: 'นับคู่ที่ x + y ไม่เกิน 4 จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Go row by row: for x = 1, which y pass? Then x = 2, and so on.',
        th: 'ไล่ทีละแถว: x = 1 มี y ไหนผ่านบ้าง แล้วต่อด้วย x = 2 ไปเรื่อย ๆ',
        math: [{ en: 'row x: y = 1 … 4 − x', th: 'แถว x: y = 1 … 4 − x' }],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '3', th: '3' }, note: { en: 'That leaves out the pairs that make exactly 4, as < would. <= lets 4 in.', th: 'นั่นคือไม่นับคู่ที่ได้ 4 พอดี เหมือนใช้ < แต่ <= ให้ 4 ผ่านด้วย' } },
        { id: 'b', text: { en: '4', th: '4' }, note: { en: '4 is the number of rows. count goes up once per pair that passes.', th: '4 คือจำนวนแถว แต่ count เพิ่มหนึ่งครั้งต่อคู่ที่ผ่าน' } },
        { id: 'c', text: { en: '6', th: '6' }, note: { en: 'x = 1 has 3, x = 2 has 2, x = 3 has 1, x = 4 has none: 3 + 2 + 1 = 6.', th: 'x = 1 มี 3 คู่ x = 2 มี 2 คู่ x = 3 มี 1 คู่ x = 4 ไม่มีเลย: 3 + 2 + 1 = 6' } },
        { id: 'd', text: { en: '16', th: '16' }, note: { en: '16 is every pair. The if counts only the small ones.', th: '16 คือทุกคู่ แต่ if นับเฉพาะคู่ที่ผลบวกน้อย' } },
      ] },
    },
    {
      id: 'ring', phase: 'learn', program: 'ring', runner: 'ring', points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch x, y and count. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ ดูค่า x, y และ count 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Which squares can add to 4? Remember that (−2) × (−2) is 4 too.',
        th: 'กำลังสองตัวไหนบวกกันได้ 4 อย่าลืมว่า (−2) × (−2) ก็เป็น 4',
        math: [{ en: '4 + 0 = 4; 1 + 1 = 2', th: '4 + 0 = 4; 1 + 1 = 2' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: '(0, 2) and (2, 0) both count.', th: '(0, 2) และ (2, 0) ถูกนับทั้งคู่' }, note: { en: '0 + 4 = 4 and 4 + 0 = 4.', th: '0 + 4 = 4 และ 4 + 0 = 4' } },
        { id: 'b', text: { en: '(1, 1) counts.', th: '(1, 1) ถูกนับ' }, note: { en: '1 + 1 = 2, not 4.', th: '1 + 1 = 2 ไม่ใช่ 4' } },
        { id: 'c', text: { en: 'count shows 2.', th: 'count แสดง 2' }, note: { en: 'The negative points (−2, 0) and (0, −2) count too: 4 points.', th: 'จุดที่เป็นลบ (−2, 0) และ (0, −2) ก็ถูกนับด้วย รวม 4 จุด' } },
        { id: 'd', text: { en: '25 pairs are checked.', th: 'มีการตรวจ 25 คู่' }, note: { en: 'x and y each take 5 values, −2 to 2: 5 × 5.', th: 'x และ y มีค่าละ 5 ค่า ตั้งแต่ −2 ถึง 2: 5 × 5' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: {
        en: 'One sign is missing on line 6 (the ____). Pick the sign that makes the screen show 4, then press \'Check\'. If it is not right, you will see what that sign really does, and you can try another.',
        th: 'บรรทัด 6 มีเครื่องหมายหายไป 1 ตัว (ตรง ____) {learner} เลือกเครื่องหมายที่ทำให้จอขึ้น 4 แล้วกด \'ตรวจคำตอบ\' ถ้ายังไม่ใช่ จะได้เห็นว่าเครื่องหมายนั้นทำให้เกิดอะไร แล้วลองตัวอื่นได้',
      },
      hint: {
        en: 'Work out 2 × a + b for every pair, then count with each sign.',
        th: 'หาค่า 2 × a + b ของทุกคู่ แล้วลองนับด้วยแต่ละเครื่องหมาย',
        math: [{ en: 'a = 1: 3, 4, 5; a = 2: 5, 6, 7; a = 3: 7, 8, 9', th: 'a = 1: 3, 4, 5; a = 2: 5, 6, 7; a = 3: 7, 8, 9' }],
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'lt', text: { en: '<', th: '<' }, note: { en: '3, 4, 5 and 5 are below 6.', th: '3, 4, 5 และ 5 น้อยกว่า 6' } },
        { id: 'le', text: { en: '<=', th: '<=' }, note: { en: '(2, 2) makes exactly 6, so it counts too.', th: '(2, 2) ได้ 6 พอดี จึงถูกนับด้วย' } },
        { id: 'eq', text: { en: '==', th: '==' }, note: { en: 'Only (2, 2) makes exactly 6.', th: 'มีแค่ (2, 2) ที่ได้ 6 พอดี' } },
      ] },
    },
    {
      id: 'q55', phase: 'practise', program: 'q55', points: 2,
      source: { en: 'POSN camp 1 selection test 2569, question 55: the code (spacing as printed) and the 4 choices as printed.', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 55: โค้ด (เว้นวรรคตามที่พิมพ์) และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ' },
      prompt: {
        en: 'From a real POSN paper: x and y run from −4 to 4, and the if needs both tests. What shows on the screen? Pick 1, then press \'Check\'.',
        th: 'จากข้อสอบ สอวน. จริง: x และ y วิ่งตั้งแต่ −4 ถึง 4 และ if ต้องผ่านทั้งสองเงื่อนไข จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'First find the points with x × x + y × y == 1, then keep those with x + y == 1.',
        th: 'หาจุดที่ x × x + y × y == 1 ก่อน แล้วเก็บเฉพาะจุดที่ x + y == 1',
        math: [{ en: 'x × x + y × y == 1 → one of x, y is 0, the other is 1 or −1', th: 'x × x + y × y == 1 → ตัวหนึ่งเป็น 0 อีกตัวเป็น 1 หรือ −1' }],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '0', th: '0' }, note: { en: 'Some whole points do pass: (0, 1) gives 0 + 1 = 1 for both tests.', th: 'มีจุดที่เป็นจำนวนเต็มผ่านจริง: (0, 1) ได้ 0 + 1 = 1 ทั้งสองเงื่อนไข' } },
        { id: 'b', text: { en: '1', th: '1' }, note: { en: '(0, 1) and (1, 0) are two different points; both pass.', th: '(0, 1) และ (1, 0) เป็นคนละจุด ผ่านทั้งคู่' } },
        { id: 'c', text: { en: '2', th: '2' }, note: { en: 'The circle has 4 whole points: (0, 1), (1, 0), (0, −1), (−1, 0). Only the first two have x + y == 1.', th: 'วงกลมมีจุดที่เป็นจำนวนเต็ม 4 จุด: (0, 1), (1, 0), (0, −1), (−1, 0) มีแค่สองจุดแรกที่ x + y == 1' } },
        { id: 'd', text: { en: '3', th: '3' }, note: { en: '(0, −1) and (−1, 0) have x + y == −1, and (1, 1) is not on the circle: x*x + y*y is too big.', th: '(0, −1) และ (−1, 0) มี x + y == −1 ส่วน (1, 1) ไม่อยู่บนวงกลม เพราะ x*x + y*y มากเกินไป' } },
      ] },
    },
    {
      id: 'fix', phase: 'fix', points: 5,
      prompt: {
        en: 'Captain Tao loads the raft with sacks of 3 kg and water jugs of 2 kg, at least one of each. Read n, the most the raft can carry in kg (a whole number, at least 5). Count the pairs (sacks a, jugs b) with 3 × a + 2 × b at most n, and print the count. In the example we enter 12, so the screen should show 8. Press \'Run\' first, fix the bugs, then press \'Check\'. Careful: there is more than one bug.',
        th: 'กัปตันเต่าขนกระสอบหนัก 3 กก. และเหยือกน้ำหนัก 2 กก. ขึ้นแพ อย่างน้อยอย่างละ 1 ชิ้น รับค่า n คือน้ำหนักมากที่สุดที่แพรับได้เป็นกิโลกรัม (เลขจำนวนเต็ม อย่างน้อย 5) นับคู่ (กระสอบ a, เหยือก b) ที่ 3 × a + 2 × b ไม่เกิน n แล้วพิมพ์จำนวนที่นับได้ ในตัวอย่าง ป้อน 12 จอจึงควรขึ้น 8 {learner} กด \'รัน\' ดูก่อน แก้บั๊กให้ถูก แล้วกด \'ตรวจคำตอบ\' ระวังนะ บั๊กมีมากกว่า 1 ที่',
      },
      hint: {
        en: 'Press \'Run\' with 12: the board shows 10, not 8. Does the raft really carry a jug in every pair counted, and is a load of exactly 12 kg allowed?',
        th: 'กด \'รัน\' ด้วย 12 กระดานขึ้น 10 ไม่ใช่ 8 ทุกคู่ที่นับมีเหยือกจริงไหม และน้ำหนัก 12 กก. พอดีบรรทุกได้ไหม',
        math: [
          { en: 'at least one jug → b starts at 1', th: 'มีเหยือกอย่างน้อย 1 ใบ → b เริ่มที่ 1' },
          { en: 'at most n → <= n', th: 'ไม่เกิน n → <= n' },
        ],
      },
      ask: { kind: 'code', mode: 'fix', showHow: 'partial',
        starter: 'n = int(input())\ncount = 0\na = 1\nwhile a <= n:\n    b = 0\n    while b <= n:\n        if 3 * a + 2 * b < n:\n            count = count + 1\n        b = b + 1\n    a = a + 1\nprint(count)\n',
        visibleCases: [{ id: 'case-1', input: ['12'], expected: ['8'] }], skeleton: 'n = int(input())\ncount = 0\na = 1\nwhile a <= n:\n    # check: the raft carries at least one water jug\n    b = ___\n    while b <= n:\n        # check: is a load of exactly n kg allowed?\n        if 3 * a + 2 * b ___ n:\n            count = count + 1\n        b = b + 1\n    a = a + 1\nprint(count)\n', skeletonTh: 'n = int(input())\ncount = 0\na = 1\nwhile a <= n:\n    # ตรวจดู: บนแพมีเหยือกน้ำอย่างน้อย 1 ใบ\n    b = ___\n    while b <= n:\n        # ตรวจดู: น้ำหนักเท่ากับ n กิโลกรัมพอดีบรรทุกได้ไหม\n        if 3 * a + 2 * b ___ n:\n            count = count + 1\n        b = b + 1\n    a = a + 1\nprint(count)\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: {
        en: 'Nana marks a circle of radius r around the camp on the map grid. Write a program. Read r (a whole number, at least 0). Count the grid points (x, y), both whole numbers from −r to r, with x × x + y × y at most r × r, and print the count. In the example we enter 2, so the screen should show 13. Press \'Run\' to try it, then press \'Check\'.',
        th: 'นานาวาดวงกลมรัศมี r รอบค่ายบนตารางแผนที่ {learner} ช่วยเขียนโปรแกรม รับค่า r (เลขจำนวนเต็ม อย่างน้อย 0) นับจุด (x, y) บนตาราง ที่ทั้งสองเป็นจำนวนเต็มตั้งแต่ −r ถึง r และ x × x + y × y ไม่เกิน r × r แล้วพิมพ์จำนวนที่นับได้ ในตัวอย่าง ป้อน 2 จอควรขึ้น 13 กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Both loops run from −r to r. Count a point when x × x + y × y is at most r × r.',
        th: 'ทั้งสองลูปวิ่งตั้งแต่ −r ถึง r นับจุดเมื่อ x × x + y × y ไม่เกิน r × r',
        math: [
          { en: 'from −r → x = -r', th: 'เริ่มที่ −r → x = -r' },
          { en: 'inside or on the circle → <=', th: 'อยู่ในหรือบนวงกลม → <=' },
        ],
      },
      ask: { kind: 'code', mode: 'write', showHow: 'partial',
        starter: '# 1. Read r (a whole number, at least 0)\n\n# 2. For every x and y from -r to r: count the points with x * x + y * y <= r * r\n\n# 3. Print the count\n',
        visibleCases: [{ id: 'case-1', input: ['2'], expected: ['13'] }], skeleton: '# 1. Read r\nr = int(input())\ncount = 0\n# 2. Both loops start at -r and stop after r\nx = ___\nwhile x <= r:\n    y = ___\n    while y <= r:\n        if x * x + y * y ___ r * r:\n            count = count + 1\n        y = y + 1\n    x = x + 1\n# 3. After both loops: the count\nprint(count)\n', skeletonTh: '# 1. รับค่า r\nr = int(input())\ncount = 0\n# 2. ทั้งสองลูปเริ่มที่ -r และหยุดหลัง r\nx = ___\nwhile x <= r:\n    y = ___\n    while y <= r:\n        if x * x + y * y ___ r * r:\n            count = count + 1\n        y = y + 1\n    x = x + 1\n# 3. หลังจบทั้งสองลูป: จำนวนที่นับได้\nprint(count)\n' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2569, question 52: the code (spacing as printed) and the 4 choices as printed.', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 52: โค้ด (เว้นวรรคตามที่พิมพ์) และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ' },
      prompt: {
        en: 'Challenge from a real POSN paper! Two loops try every pair (a, b), and the if counts the pairs with 3 × a + 2 × b below 10. What shows on the screen? Pick 1 card, then press \'Check\'. Stuck? Open \'Hint 1\' below.',
        th: 'โจทย์ท้าทายจากข้อสอบ สอวน. จริง! ลูปสองชั้นลองทุกคู่ (a, b) และ if นับคู่ที่ 3 × a + 2 × b น้อยกว่า 10 จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '1', th: '1' }, note: { en: '1 is row a = 2 alone: (2, 1) gives 8. Row a = 1 has pairs too.', th: '1 คือแถว a = 2 อย่างเดียว: (2, 1) ได้ 8 แต่แถว a = 1 ก็มีคู่ที่ผ่าน' } },
        { id: 'b', text: { en: '2', th: '2' }, note: { en: '(1, 1) gives 5 and (1, 2) gives 7, but (1, 3) gives 9 and (2, 1) gives 8: both are below 10 too.', th: '(1, 1) ได้ 5 และ (1, 2) ได้ 7 แต่ (1, 3) ได้ 9 และ (2, 1) ได้ 8 ซึ่งน้อยกว่า 10 เหมือนกัน' } },
        { id: 'c', text: { en: '3', th: '3' }, note: { en: '3 is row a = 1 alone. Row a = 2 adds (2, 1), 3 × 2 + 2 = 8.', th: '3 คือแถว a = 1 อย่างเดียว แถว a = 2 ยังมี (2, 1) ได้ 3 × 2 + 2 = 8' } },
        { id: 'd', text: { en: '4', th: '4' }, note: { en: '(1, 1) 5, (1, 2) 7, (1, 3) 9, (2, 1) 8 are below 10; rows a = 3 and 4 start at 11 and 14.', th: '(1, 1) 5, (1, 2) 7, (1, 3) 9, (2, 1) 8 น้อยกว่า 10 ส่วนแถว a = 3 และ 4 เริ่มที่ 11 และ 14' } },
      ] },
    },
  ],
  hints: [
    { en: 'Go row by row. In row a, the smallest load is 3 × a + 2 (b = 1), and each next b adds 2.', th: 'ไล่ทีละแถว ในแถว a น้ำหนักที่น้อยที่สุดคือ 3 × a + 2 (b = 1) และ b ถัดไปแต่ละตัวเพิ่มอีก 2',
      math: [{ en: 'below 10 → 9 counts, 10 does not', th: 'น้อยกว่า 10 → 9 นับ แต่ 10 ไม่นับ' }] },
    { en: 'Row by row:', th: 'คิดทีละแถว:',
      math: [
        { en: 'a = 1: 5, 7, 9 → 3 pairs (11 is too big)', th: 'a = 1: 5, 7, 9 → 3 คู่ (11 มากเกินไป)' },
        { en: 'a = 2: 8 → 1 pair (10 is not below 10)', th: 'a = 2: 8 → 1 คู่ (10 ไม่น้อยกว่า 10)' },
        { en: 'a = 3: 11 → none', th: 'a = 3: 11 → ไม่มี' },
        { en: 'a = 4: 14 → none', th: 'a = 4: 14 → ไม่มี' },
        { en: '3 + 1 = 4. Answer: D (ง)', th: '3 + 1 = 4 (ข้อ ง)' },
      ] },
  ],
  recap: {
    en: 'Two loops try every pair, and an if counts the pairs that pass. The if is checked rows × columns times, and (2, 3) and (3, 2) are two different pairs. Watch the sign: < leaves out the edge, <= lets it in. To count points on a grid, run both loops over the negative numbers too. Go row by row: for each first value, find which second values pass.',
    th: 'ลูปสองชั้นลองทุกคู่ และ if นับคู่ที่ผ่าน if ถูกตรวจ จำนวนแถว × จำนวนคอลัมน์ ครั้ง และ (2, 3) กับ (3, 2) เป็นคนละคู่ ระวังเครื่องหมาย < ไม่รวมค่าขอบ ส่วน <= รวมค่าขอบ จะนับจุดบนตาราง ให้ทั้งสองลูปวิ่งผ่านจำนวนลบด้วย ไล่ทีละแถว: สำหรับค่าแรกแต่ละตัว หาว่าค่าที่สองตัวไหนผ่าน',
  },
  notePrompt: { en: 'How do you count the pairs that pass a test without running both loops in your head?', th: 'นับคู่ที่ผ่านเงื่อนไขอย่างไร โดยไม่ต้องไล่ลูปทั้งสองชั้นในหัว' },
  trap: {
    line: 6, code: '              if   (3*a +2*b ) <10:', habit: null,
    trap: { en: 'Counting only one row, or counting a load of exactly 10.', th: 'นับแค่แถวเดียว หรือนับน้ำหนัก 10 พอดีด้วย' },
    rule: { en: 'Go row by row, and use the sign as written: < 10 lets 9 in, not 10.', th: 'ไล่ทีละแถว และใช้เครื่องหมายตามที่เขียน < 10 ให้ 9 ผ่าน แต่ 10 ไม่ผ่าน' },
  },
};
