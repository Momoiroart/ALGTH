// PY3 L4: if inside a loop (module 3, while loops; the Owner-approved content checkpoint of 19 Oct). Our own programs,
// POSN camp 1 selection test 2569 Q33 as a practise step (code with spacing as printed, choices as printed), fix and write
// code steps, and the challenge on 2569 Q39 (its code with the paper's tab stops written as 4/8 spaces, its 4 choices as
// printed), recorded with CPython; right answers in pysteps-keys/posn-py3-l4.json.
import type { PyStepsLesson } from './types.ts';

export const posnPy3L4: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py3-l4', module: 'posn-py-loops', order: 4, time: 25, language: 'python',
  title: { en: 'if inside a loop: a road picked every round', th: 'if ในลูป: เลือกทางทุกรอบ' },
  story: {
    en: 'The herd reaches the river mouth, and one zebra crosses each round. Pong pops up on every check and reads the zebra\'s number: even zebras go to the left bank, odd ones to the right. Nana keeps a running tally for each bank.',
    th: 'ฝูงม้าลายมาถึงปากแม่น้ำ แต่ละรอบมีม้าลายข้ามไป 1 ตัว ป๋องโผล่ขึ้นมาตรวจทุกรอบและอ่านหมายเลขของม้าลาย ตัวเลขคู่ไปฝั่งซ้าย ตัวเลขคี่ไปฝั่งขวา นานาจดยอดรวมของแต่ละฝั่งไว้',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: {
        en: 'Guess what shows on the screen. Just guess, this one has no points.\nThe if sits inside the loop.\nPick 1 card, then press \'Check\'.\nYou\'ll learn: how an if inside a loop is checked in every round.',
        th: 'ลองทายว่าจอจะขึ้นอะไร ทายได้เลย ข้อนี้ไม่คิดคะแนน\nif อยู่ในลูป (loop: ส่วนที่ทำซ้ำ)\n{learner} เลือก 1 การ์ด แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: Python ตรวจ if ที่อยู่ในลูปทุกรอบอย่างไร',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: 'odd', th: 'odd' }, note: { en: 'The if is checked in every round, not once.', th: 'Python ตรวจ if ทุกรอบ ไม่ใช่ครั้งเดียว' } },
        { id: 'b', text: { en: 'even\neven', th: 'even\neven' }, note: { en: 'The odd rounds go to the else road.', th: 'รอบที่เป็นเลขคี่ไปทาง else' } },
        { id: 'c', text: { en: 'odd\neven\nodd\neven', th: 'odd\neven\nodd\neven' }, note: { en: 'n is 1, 2, 3, 4, and every round checks the if again: odd, even, odd, even.', th: 'n เป็น 1, 2, 3, 4 ทุกรอบตรวจ if ใหม่ จึงได้ odd, even, odd, even' } },
        { id: 'd', text: { en: 'odd\neven', th: 'odd\neven' }, note: { en: 'The loop goes on longer than that. Write n at every check and count the rounds.', th: 'ลูปทำงานนานกว่านั้น ลองเขียนค่า n ทุกครั้งที่ตรวจ แล้วนับจำนวนรอบ' } },
      ] },
    },
    {
      id: 'branch', phase: 'learn', program: 'branch', runner: 'branch', points: 2,
      prompt: {
        en: '1) Press \'Next line\' to the end and watch total.\n2) Tick every true sentence (there may be more than one), then press \'Check\'.\nYou\'ll learn: which road of an if/else runs in each round.',
        th: '1) กด \'บรรทัดถัดไป\' จนจบ ดูค่า total ไปด้วย\n2) {learner} ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ทางไหนของ if/else ทำงานในแต่ละรอบ',
      },
      hint: {
        en: 'Follow total one round at a time: k = 1 adds 1, k = 2 adds 10, k = 3 adds 1.',
        th: 'ไล่ค่า total ทีละรอบ: k = 1 บวก 1, k = 2 บวก 10, k = 3 บวก 1',
        math: [{ en: 'total: 0 → 1 → 11 → 12', th: 'total: 0 → 1 → 11 → 12' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'The if is checked once in every round.', th: 'Python ตรวจ if รอบละหนึ่งครั้ง' }, note: { en: 'Yes: k = 1, 2, 3 each meet the if.', th: 'ใช่ k = 1, 2, 3 ผ่าน if รอบละครั้ง' } },
        { id: 'b', text: { en: 'total keeps its value from round to round, so each round adds onto it.', th: 'total เก็บค่าไว้ข้ามรอบ แต่ละรอบจึงบวกเพิ่มจากเดิม' }, note: { en: 'Yes: 0 → 1 → 11 → 12.', th: 'ใช่ 0 → 1 → 11 → 12' } },
        { id: 'c', text: { en: 'k = k + 1 belongs to the else.', th: 'k = k + 1 เป็นของ else' }, note: { en: 'It has the same indent as if, so it runs every round.', th: 'บรรทัดนี้ย่อหน้าเท่ากับ if จึงทำงานทุกรอบ' } },
        { id: 'd', text: { en: 'print(total) runs in every round.', th: 'print(total) ทำงานทุกรอบ' }, note: { en: 'It has no indent, so it runs once, after the loop.', th: 'บรรทัดนี้ไม่ได้ย่อหน้า จึงทำงานครั้งเดียวหลังลูป' } },
      ] },
    },
    {
      id: 'odd-sum', phase: 'practise', program: 'odd-sum', points: 2,
      prompt: {
        en: 'Work out what shows on the screen.\nOnly some rounds add to s.\nPick 1 card, then press \'Check\'.\nYou\'ll learn: to add only the values that pass an if.',
        th: 'ลองคิดว่าจอจะขึ้นอะไร\nมีแค่บางรอบที่บวกเข้า s\n{learner} เลือก 1 การ์ด แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: บวกเฉพาะค่าที่ผ่าน if',
      },
      hint: {
        en: 'Only the odd rounds add i to s.',
        th: 'บวกเฉพาะรอบที่ i เป็นเลขคี่',
        math: [{ en: 'i % 2 == 1 ↔ i is odd', th: 'i % 2 == 1 ↔ i เป็นเลขคี่' }],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '15', th: '15' }, note: { en: '15 = 1 + 2 + 3 + 4 + 5: every i added, as if there were no if.', th: '15 = 1 + 2 + 3 + 4 + 5 คือบวกทุกค่า เหมือนไม่มี if' } },
        { id: 'b', text: { en: '9', th: '9' }, note: { en: '1 + 3 + 5 = 9: only the odd rounds add.', th: '1 + 3 + 5 = 9 บวกเฉพาะรอบเลขคี่' } },
        { id: 'c', text: { en: '6', th: '6' }, note: { en: '6 = 2 + 4: that is the even rounds.', th: '6 = 2 + 4 นั่นคือรอบเลขคู่' } },
        { id: 'd', text: { en: '5', th: '5' }, note: { en: '5 is only the last odd i, as if the line were s = i and did not add up.', th: '5 คือ i ตัวคี่ตัวสุดท้ายเท่านั้น เหมือน s = i ที่ไม่ได้บวกสะสม' } },
      ] },
    },
    {
      id: 'update', phase: 'learn', program: 'update', runner: 'update', points: 2,
      prompt: {
        en: '1) Press \'Next line\' to the end. Watch where x = x + 1 sits.\n2) Tick every true sentence (there may be more than one), then press \'Check\'.\nYou\'ll learn: where the line that changes x belongs in a loop.',
        th: '1) กด \'บรรทัดถัดไป\' จนจบ ดูว่า x = x + 1 อยู่ตรงไหน\n2) {learner} ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: บรรทัดที่เปลี่ยนค่า x ควรอยู่ตรงไหนในลูป',
      },
      hint: {
        en: 'Check the indent of x = x + 1: it decides whether x moves in every round.',
        th: 'ดูย่อหน้าของ x = x + 1 ย่อหน้านี้บอกว่า x ขยับทุกรอบหรือไม่',
        math: [
          { en: 'x: 1 → 2 → 3 → 4 → 5', th: 'x: 1 → 2 → 3 → 4 → 5' },
          { en: 'c: 0 → 0 → 1 → 1 → 2', th: 'c: 0 → 0 → 1 → 1 → 2' },
          { en: '5 <= 4 is False', th: '5 <= 4 เป็น False' },
        ],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'c counts the even rounds, x = 2 and x = 4.', th: 'c นับรอบที่เป็นเลขคู่ คือ x = 2 และ x = 4' }, note: { en: 'Yes: c goes up only when x % 2 == 0.', th: 'ใช่ c เพิ่มเฉพาะตอน x % 2 == 0' } },
        { id: 'b', text: { en: 'After the loop, x is 5, the first value that makes x <= 4 False.', th: 'หลังลูป x เป็น 5 ค่าแรกที่ทำให้ x <= 4 เป็น False' }, note: { en: 'Yes: x leaves the loop one past the last round.', th: 'ใช่ x ออกจากลูปเกินรอบสุดท้ายไปหนึ่ง' } },
        { id: 'c', text: { en: 'x = x + 1 runs only when x is even.', th: 'x = x + 1 ทำงานเฉพาะตอน x เป็นเลขคู่' }, note: { en: 'It has the same indent as if, so it runs every round. If it were indented under the if, x would stay 1 (odd) and the loop would never end.', th: 'บรรทัดนี้ย่อหน้าเท่ากับ if จึงทำงานทุกรอบ ถ้าย่อหน้าเข้าไปอยู่ใต้ if ค่า x จะเป็น 1 (เลขคี่) ตลอด และลูปจะไม่มีวันจบ' } },
        { id: 'd', text: { en: 'print(c, x) shows a line every round.', th: 'print(c, x) ขึ้นบรรทัดทุกรอบ' }, note: { en: 'It has no indent, so it shows one line, after the loop.', th: 'บรรทัดนี้ไม่ได้ย่อหน้า จึงขึ้นครั้งเดียวหลังลูป' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: {
        en: 'Pick the test that makes the program print 12.\nOne test is missing on line 4 (the ____).\nPress \'Check\'. If it is not right, you will see what that test really does, and you can try another.\nYou\'ll learn: to pick the if test that adds only the numbers you want.',
        th: 'เลือกเงื่อนไขที่ทำให้จอขึ้น 12\nบรรทัด 4 มีเงื่อนไขหายไป (ตรง ____)\n{learner} กด \'ตรวจคำตอบ\' ถ้ายังไม่ใช่ จะได้เห็นว่าเงื่อนไขนั้นทำให้เกิดอะไร แล้วลองตัวอื่นได้\nสิ่งที่จะได้เรียนรู้: เลือกเงื่อนไขของ if ให้บวกเฉพาะเลขที่ต้องการ',
      },
      hint: {
        en: 'Which of the numbers in the loop add up to 12? Find what they have in common.',
        th: 'เลขตัวไหนบ้างในลูปที่บวกกันได้ 12 ลองหาว่าเลขพวกนั้นมีอะไรเหมือนกัน',
        math: [{ en: 'n % 2 is the remainder after dividing by 2', th: 'n % 2 คือเศษจากการหารด้วย 2' }],
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'odd', text: { en: '% 2 == 1', th: '% 2 == 1' }, note: { en: 'It adds the odd numbers: 1 + 3 + 5 = 9.', th: 'บวกเลขคี่: 1 + 3 + 5 = 9' } },
        { id: 'big', text: { en: '> 3', th: '> 3' }, note: { en: 'It adds 4 + 5 + 6 = 15.', th: 'บวก 4 + 5 + 6 = 15' } },
        { id: 'even', text: { en: '% 2 == 0', th: '% 2 == 0' }, note: { en: 'It adds the even numbers: 2 + 4 + 6 = 12.', th: 'บวกเลขคู่: 2 + 4 + 6 = 12' } },
        { id: 'assign', text: { en: '% 2 = 0', th: '% 2 = 0' }, note: { en: '= puts a value in a box, so Python stops with a SyntaxError before anything runs.', th: '= คือใส่ค่าลงกล่อง Python จึงหยุดด้วย SyntaxError ก่อนจะเริ่มทำงาน' } },
      ] },
    },
    {
      id: 'q33', phase: 'practise', program: 'q33', points: 3,
      source: { en: 'POSN camp 1 selection test 2569, question 33: the code (spacing as printed) and the 4 choices as printed.', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 33: โค้ด (เว้นวรรคตามที่พิมพ์) และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ' },
      prompt: {
        en: 'Work out what shows on the screen.\nThis question comes from a real POSN paper (2569, question 33). counter grows only in some rounds.\nPick 1 card, then press \'Check\'.\nYou\'ll learn: to count only the rounds where the if is True.',
        th: 'ลองคิดว่าจอจะขึ้นอะไร\nโจทย์นี้มาจากข้อสอบ สอวน. จริง (ปี 2569 ข้อ 33) counter เพิ่มเฉพาะบางรอบ\n{learner} เลือก 1 การ์ด แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: นับเฉพาะรอบที่ if เป็น True',
      },
      hint: {
        en: 'Count the rounds, then take away the rounds the if skips.',
        th: 'นับจำนวนรอบ แล้วหักรอบที่ if ข้ามออก',
        math: [
          { en: 'x % 5 != 0 ↔ x is not a multiple of 5', th: 'x % 5 != 0 ↔ x ไม่ใช่พหุคูณของ 5' },
          { en: 'rounds = 20 (x = 1 to 20)', th: 'จำนวนรอบ = 20 (x = 1 ถึง 20)' },
        ],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '16', th: '16' }, note: { en: 'Right: x goes 1, 2, …, 20 (x grows before the check). Four of those are multiples of 5 (5, 10, 15, 20), so 20 − 4 = 16 rounds count.', th: 'ถูกต้อง: x เป็น 1, 2, …, 20 (x เพิ่มก่อนตรวจ) มี 4 ตัวที่หารด้วย 5 ลงตัว (5, 10, 15, 20) จึงนับ 20 − 4 = 16 รอบ' } },
        { id: 'b', text: { en: '18', th: '18' }, note: { en: 'That skips only 2 rounds. List every x the loop meets (x grows before the check), then mark each multiple of 5.', th: 'แบบนี้ข้ามแค่ 2 รอบ ลองเขียน x ทุกค่าที่ลูปเจอ (x เพิ่มก่อนตรวจ) แล้ววงพหุคูณของ 5 ทุกตัว' } },
        { id: 'c', text: { en: '20', th: '20' }, note: { en: '20 is the number of rounds. The if lets counter grow only when x % 5 != 0, "x is not a multiple of 5".', th: '20 คือจำนวนรอบทั้งหมด แต่ if ให้ counter เพิ่มเฉพาะเมื่อ x % 5 != 0 คือ x ไม่ใช่พหุคูณของ 5' } },
        { id: 'd', text: { en: '22', th: '22' }, note: { en: 'There are only 20 rounds, and counter grows by at most 1 per round, so it cannot pass 20.', th: 'มีแค่ 20 รอบ และ counter เพิ่มได้อย่างมากรอบละ 1 จึงเกิน 20 ไม่ได้' } },
      ] },
    },
    {
      id: 'fix', phase: 'fix', points: 5,
      prompt: {
        en: 'Fix this program so Nana can count the oxpecker birds riding the zebras. The program in the editor has more than one bug.\nZebras numbered 1 to n cross the river.\nRead: n.\nWork out: an even-numbered zebra carries 2 birds, an odd one carries 1.\nPrint: the total number of birds, once.\nExample: we enter 3, so the screen should show 4, on one line.\nPress \'Run\' to see what happens now, then fix the bugs.\nPress \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to use if and else inside a loop.',
        th: 'แก้โปรแกรมนี้ให้นานานับนกบนหลังม้าลายได้ โปรแกรมในช่องโค้ดมีบั๊ก (bug: จุดที่ผิดในโปรแกรม) มากกว่า 1 ที่\nม้าลายหมายเลข 1 ถึง n ข้ามแม่น้ำ\nรับค่า: n\nคำนวณ: ม้าลายเลขคู่มีนก 2 ตัว เลขคี่มีนก 1 ตัว\nแสดงผล: ให้จอขึ้นจำนวนนกทั้งหมดครั้งเดียว\nตัวอย่าง: เราป้อน 3 จอจึงควรขึ้น 4 บรรทัดเดียว\n{learner} กด \'รัน\' ดูก่อนว่าตอนนี้เกิดอะไรขึ้น แล้วแก้บั๊กให้ครบ\nกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: ใช้ if กับ else ในลูป',
      },
      hint: {
        en: 'Read the error line first: what must come under else:? Then ask how many times the total should show.',
        th: 'อ่านบรรทัดที่แจ้งข้อผิดพลาดก่อน: ใต้ else: ต้องมีอะไร จากนั้นถามว่ายอดรวมควรขึ้นกี่ครั้ง',
        math: [
          { en: 'the lines under if or else go one step further in', th: 'ส่วนที่อยู่ใต้ if หรือ else ต้องย่อหน้าเข้าไปอีกขั้น' },
          { en: 'a line at the if\'s indent runs every round; a line with no indent runs once after the loop', th: 'บรรทัดที่ย่อหน้าเท่ากับ if ทำงานทุกรอบ บรรทัดที่ไม่ได้ย่อหน้าทำงานครั้งเดียวหลังลูป' },
          { en: 'birds = n + (n // 2): each zebra 1, and each even one 1 more', th: 'จำนวนนก = n + (n // 2): ม้าลายทุกตัวมี 1 ตัว และตัวเลขคู่มีเพิ่มอีก 1' },
        ],
      },
      ask: { kind: 'code', mode: 'fix', showHow: 'partial',
        starter: 'n = int(input())\nk = 1\nbirds = 0\nwhile k <= n:\n    if k % 2 == 0:\n        birds = birds + 2\n    else:\n    birds = birds + 1\n    k = k + 1\n    print(birds)\n',
        visibleCases: [{ id: 'case-1', input: ['3'], expected: ['4'] }], skeleton: 'n = int(input())\nk = 1\nbirds = 0\nwhile k <= n:\n    if k % 2 == 0:\n        birds = birds + 2\n    # check: else lines up with if; the line under else goes one step further in\n    ___:\n        birds = birds + ___\n    k = ___\n# check: print the total once, after the loop\nprint(___)\n', skeletonTh: 'n = int(input())\nk = 1\nbirds = 0\nwhile k <= n:\n    if k % 2 == 0:\n        birds = birds + 2\n    # ตรวจดู: else ต้องตรงกับ if และบรรทัดใต้ else ต้องย่อหน้าเข้าไปอีกขั้น\n    ___:\n        birds = birds + ___\n    k = ___\n# ตรวจดู: ให้จอขึ้นยอดรวมครั้งเดียว หลังจบลูป\nprint(___)\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: {
        en: 'Write a program that sends even zebras to the left bank and odd ones to the right. The editor already has 3 comment lines (they start with #) that list the steps.\nRead: a whole number x.\nWork out: for each number from x up to 7, add it to the even total if it is even, or to the odd total if it is odd.\nPrint: the even total on the first line, then the odd total on the second.\nExample: we enter 1, so the screen should show 12 on the first line and 16 on the second.\nPress \'Run\' to try it.\nPress \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to keep two totals with an if/else in one loop.',
        th: 'เขียนโปรแกรมแยกม้าลายเลขคู่ไปฝั่งซ้าย เลขคี่ไปฝั่งขวา ในช่องโค้ดมีบรรทัดที่ขึ้นต้นด้วย # บอกขั้นตอนไว้ 3 ขั้น\nรับค่า: เลขจำนวนเต็ม x\nคำนวณ: ไล่เลขตั้งแต่ x ถึง 7 ถ้าเป็นเลขคู่ให้บวกเข้ายอดเลขคู่ ถ้าเป็นเลขคี่ให้บวกเข้ายอดเลขคี่\nแสดงผล: บรรทัดที่ 1 ให้จอขึ้นยอดเลขคู่ บรรทัดที่ 2 ขึ้นยอดเลขคี่\nตัวอย่าง: เราป้อน 1 จอจึงควรขึ้น 12 ในบรรทัดแรก และ 16 ในบรรทัดที่สอง\n{learner} กด \'รัน\' เพื่อลองดู\nกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: เก็บยอดรวม 2 ยอดด้วย if/else ในลูปเดียว',
      },
      hint: {
        en: 'Two totals, both start at 0. In every round one if/else picks which total grows, then x moves on.',
        th: 'มียอดรวมสองตัว เริ่มที่ 0 ทั้งคู่ ทุกรอบ if/else เลือกว่ายอดไหนเพิ่ม แล้ว x ขยับไปตัวถัดไป',
        math: [
          { en: '"up to 7" includes 7: x <= 7', th: '"ถึง 7" รวม 7 ด้วย: x <= 7' },
          { en: 'even ↔ x % 2 == 0', th: 'เลขคู่ ↔ x % 2 == 0' },
          { en: 'example: 2 + 4 + 6 = 12 and 1 + 3 + 5 + 7 = 16', th: 'ตัวอย่าง: 2 + 4 + 6 = 12 และ 1 + 3 + 5 + 7 = 16' },
        ],
      },
      ask: { kind: 'code', mode: 'write', showHow: 'partial',
        starter: '# 1. Read x (a whole number)\n\n# 2. While x is at most 7: add x to even or to odd, then go to the next number\n\n# 3. Print the even total, then the odd total\n',
        visibleCases: [{ id: 'case-1', input: ['1'], expected: ['12', '16'] }], skeleton: '# 1. Read x and start both totals at 0\nx = int(input())\neven = 0\nodd = 0\n# 2. One round for each number up to 7\nwhile x ___ 7:\n    if x % 2 == ___:\n        even = even + x\n    else:\n        odd = ___\n    x = x + 1\n# 3. After the loop\nprint(even)\nprint(___)\n', skeletonTh: '# 1. รับ x และเริ่มยอดรวมทั้งสองที่ 0\nx = int(input())\neven = 0\nodd = 0\n# 2. หนึ่งรอบต่อเลขหนึ่งตัว จนถึง 7\nwhile x ___ 7:\n    if x % 2 == ___:\n        even = even + x\n    else:\n        odd = ___\n    x = x + 1\n# 3. หลังจบลูป\nprint(even)\nprint(___)\n' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2569, question 39: the code (the paper\'s tab stops written as 4/8 spaces) and the 4 choices as printed.', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 39: โค้ด (ย่อหน้าแบบแท็บในข้อสอบเขียนเป็นเว้นวรรค 4/8 ช่อง) และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ' },
      prompt: {
        en: 'Work out what shows on the screen.\nThis challenge comes from a real POSN paper. Watch both x and y, and what x is after the loop.\nPick 1 card, then press \'Check\'. Stuck? Open \'Hint 1\' below.\nYou\'ll learn: to follow two boxes and an if through a loop from a real exam.',
        th: 'ลองคิดว่าจอจะขึ้นอะไร\nโจทย์ท้าทายนี้มาจากข้อสอบ สอวน. จริง ดูทั้ง x และ y และดูว่าหลังลูปจบ x เป็นเท่าไร\n{learner} เลือก 1 การ์ด แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย\nสิ่งที่จะได้เรียนรู้: ไล่ค่า 2 กล่องกับ if ในลูปจากข้อสอบจริง',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '18', th: '18' }, note: { en: 'That counts only the even rounds into y. The else adds 1 in every odd round too: follow y again round by round.', th: 'แบบนี้นับเข้า y แค่รอบเลขคู่ แต่ else ก็บวก 1 ในทุกรอบเลขคี่ด้วย ลองไล่ค่า y ใหม่ทีละรอบ' } },
        { id: 'b', text: { en: '19', th: '19' }, note: { en: 'That is what while x < 7 would print. Look at the sign again: which x gets the last round?', th: 'นี่คือผลของ while x < 7 ลองดูเครื่องหมายอีกครั้ง: x ค่าไหนได้ทำรอบสุดท้าย' } },
        { id: 'c', text: { en: '20', th: '20' }, note: { en: 'y is right, but x is not 7 after the loop. The last round still runs x = x + 1: check x when x <= 7 turns False.', th: 'y ถูกแล้ว แต่หลังจบลูป x ไม่ใช่ 7 รอบสุดท้ายยังทำ x = x + 1 ลองดูค่า x ตอนที่ x <= 7 กลายเป็น False' } },
        { id: 'd', text: { en: '21', th: '21' }, note: { en: 'Right: y = 1 + 4 + 1 + 6 + 1 = 13, and after the loop x = 8. 8 + 13 = 21.', th: 'ถูกต้อง: y = 1 + 4 + 1 + 6 + 1 = 13 และหลังจบลูป x = 8 ได้ 8 + 13 = 21' } },
      ] },
    },
  ],
  hints: [
    { en: 'One round for each x from 3 to 7. An even x adds x to y, an odd x adds 1. After the loop, x is the first value that broke x <= 7.', th: 'หนึ่งรอบต่อ x หนึ่งค่า ตั้งแต่ 3 ถึง 7 ถ้า x เป็นเลขคู่ y บวก x ถ้า x เป็นเลขคี่ y บวก 1 หลังลูปจบ x คือค่าแรกที่ทำให้ x <= 7 ไม่จริง',
      math: [
        { en: 'x % 2 == 0 → y = y + x, otherwise y = y + 1', th: 'x % 2 == 0 → y = y + x ไม่อย่างนั้น y = y + 1' },
        { en: 'the loop stops when x <= 7 is False', th: 'ลูปหยุดเมื่อ x <= 7 เป็น False' },
      ] },
    { en: 'x = 3, y = 0. Round by round:', th: 'x = 3, y = 0 คิดทีละรอบ:',
      math: [
        { en: 'x = 3 odd → y = 1; x = 4 even → y = 5', th: 'x = 3 คี่ → y = 1; x = 4 คู่ → y = 5' },
        { en: 'x = 5 odd → y = 6; x = 6 even → y = 12', th: 'x = 5 คี่ → y = 6; x = 6 คู่ → y = 12' },
        { en: 'x = 7 odd → y = 13; x = 8: 8 <= 7 is False, stop', th: 'x = 7 คี่ → y = 13; x = 8: 8 <= 7 เป็น False หยุด' },
        { en: 'print(x+y) = 8 + 13 = 21 → ง', th: 'print(x+y) = 8 + 13 = 21 → ข้อ ง' },
      ] },
  ],
  recap: {
    en: 'Python checks an if inside a loop again in every round, and each round picks one road. A total keeps its value between rounds, so it adds up. The line that moves x on sits at the if\'s indent, so it runs every round. The line with no indent runs once after the loop.',
    th: 'Python ตรวจ if ที่อยู่ในลูปใหม่ทุกรอบ และแต่ละรอบเลือกทางเดียว ยอดรวมเก็บค่าไว้ข้ามรอบ จึงบวกสะสมไปเรื่อย ๆ บรรทัดเพิ่มค่าต้องย่อหน้าเท่ากับ if จึงทำงานทุกรอบ ส่วนบรรทัดที่ไม่ได้ย่อหน้าทำงานครั้งเดียวหลังจบลูป',
  },
  notePrompt: { en: 'How can you tell which lines run every round and which run only in one branch?', th: 'ดูอย่างไรว่าบรรทัดไหนทำงานทุกรอบ และบรรทัดไหนทำงานเฉพาะในทางเดียว' },
  trap: {
    line: 9, code: 'print(x+y)', habit: null,
    trap: { en: 'x seems to be 7 after the loop, the last number that had a round.', th: 'ดูเหมือนหลังจบลูป x จะเป็น 7 เพราะ 7 เป็นเลขสุดท้ายที่ได้ทำรอบ' },
    rule: { en: 'The loop stops only when its check is False, so x leaves the loop as 8, one past the last round.', th: 'ลูปหยุดเมื่อเงื่อนไขเป็น False เท่านั้น x จึงออกจากลูปเป็น 8 เกินรอบสุดท้ายไปหนึ่ง' },
  },
};
