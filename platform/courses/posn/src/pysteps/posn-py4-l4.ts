// PY4 L4: two-variable patterns (module 4, loop patterns; the Owner-approved content checkpoint of 19 Oct). Our own
// programs, fix and write code steps, and the challenge on POSN camp 1 selection test 2568 Q37 (its code, spacing as
// printed, and its 4 choices as printed), recorded with CPython (scripts/py-run-steps.py); the right answers, code cases,
// references and "Show me how" plans are in pysteps-keys/posn-py4-l4.json, not here.
import type { PyStepsLesson } from './types.ts';

export const posnPy4L4: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py4-l4', module: 'posn-py-patterns', order: 4, time: 25, language: 'python',
  title: { en: 'Two-number patterns: the burrow count', th: 'รูปแบบสองตัวแปร: นับโพรงเมียร์แคต' },
  story: {
    en: 'Pong\'s meerkat colony digs new burrows by a pattern: each new count is made from the two counts before it. Nana keeps only the last two numbers on the board, a and b, and slides them along every round. Wun reads the new number aloud before the old one is wiped.',
    th: 'ฝูงเมียร์แคตของป๋องขุดโพรงใหม่ตามรูปแบบ จำนวนใหม่แต่ละครั้งได้มาจากสองจำนวนก่อนหน้า นานาเก็บไว้บนกระดานแค่สองจำนวนล่าสุด คือ a กับ b และเลื่อนทั้งสองจำนวนไปข้างหน้าทุกรอบ วุ้นอ่านจำนวนใหม่ออกเสียงก่อนที่นานาจะลบจำนวนเก่า',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: {
        en: 'Guess what shows on the screen. Just guess, this one has no points.\na and b slide along: each round makes a new number from the two before it.\nPick 1 card, then press \'Check\'.\nYou\'ll learn: how two boxes slide along to make a pattern.',
        th: 'ลองทายว่าจอจะขึ้นอะไร ทายได้เลย ข้อนี้ไม่คิดคะแนน\na กับ b เลื่อนไปเรื่อย ๆ แต่ละรอบสร้างจำนวนใหม่จากสองจำนวนก่อนหน้า\n{learner} เลือก 1 การ์ด แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: กล่อง 2 กล่องเลื่อนไปเรื่อย ๆ จนเกิดเป็นรูปแบบได้อย่างไร',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '6', th: '6' }, note: { en: '6 is the first new number, c in round 1.', th: '6 คือจำนวนใหม่ตัวแรก คือ c ในรอบที่ 1' } },
        { id: 'b', text: { en: '11', th: '11' }, note: { en: '11 is b after 2 rounds. k < 3 gives a 3rd round.', th: '11 คือค่า b หลัง 2 รอบ แต่ k < 3 ให้มีรอบที่ 3' } },
        { id: 'c', text: { en: '17', th: '17' }, note: { en: 'a, b go 1, 5 → 5, 6 → 6, 11 → 11, 17. Three rounds, so b is 17.', th: 'a, b เป็น 1, 5 → 5, 6 → 6, 11 → 11, 17 สามรอบ b จึงเป็น 17' } },
        { id: 'd', text: { en: '28', th: '28' }, note: { en: '28 needs a 4th round.', th: '28 ต้องมีรอบที่ 4' } },
      ] },
    },
    {
      id: 'table', phase: 'learn', program: 'table', runner: 'table', points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch c, a and b in every round.\n2) Tick every true sentence (there may be more than one), then press \'Check\'.\nYou\'ll learn: to follow three boxes round by round.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ ดูค่า c, a และ b ทุกรอบ\n2) {learner} ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ไล่ค่ากล่อง 3 กล่องทีละรอบ',
      },
      hint: {
        en: 'Fill a table with one row per round: c, a, b.',
        th: 'เขียนตารางรอบละหนึ่งแถว: c, a, b',
        math: [{ en: 'round 1: c = 2 + 3 = ?, then a = ?, then b = ?', th: 'รอบที่ 1: c = 2 + 3 = ? แล้ว a = ? แล้ว b = ?' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'After each round, a holds the old b.', th: 'หลังจบแต่ละรอบ a เก็บค่า b เดิม' }, note: { en: 'That is the line a = b.', th: 'นั่นคือบรรทัด a = b' } },
        { id: 'b', text: { en: 'Without c (a = b, then b = a + b), b would double every round.', th: 'ถ้าไม่มี c (a = b แล้ว b = a + b) b จะเพิ่มเป็นสองเท่าทุกรอบ' }, note: { en: 'After a = b, a + b is b + b: that version goes 3 → 6 → 12 → 24.', th: 'หลัง a = b แล้ว a + b ก็คือ b + b: แบบนั้นจะเป็น 3 → 6 → 12 → 24' } },
        { id: 'c', text: { en: 'The program prints 3 lines.', th: 'โปรแกรมนี้ทำให้จอขึ้น 3 บรรทัด' }, note: { en: 'print is after the loop, so it runs once.', th: 'print อยู่หลังลูป (loop: ส่วนที่ทำซ้ำ) จึงทำงานครั้งเดียว' } },
        { id: 'd', text: { en: 'b doubles every round.', th: 'b เพิ่มเป็นสองเท่าทุกรอบ' }, note: { en: 'b goes 3, 5, 8, 13: each new b is the sum of the last two.', th: 'b เป็น 3, 5, 8, 13 แต่ละค่าใหม่คือผลบวกของสองค่าก่อนหน้า' } },
      ] },
    },
    {
      id: 'order', phase: 'practise', program: 'order', points: 2,
      prompt: {
        en: 'Work out what shows on the screen.\nThis time there is no c.\nPick 1 card, then press \'Check\'.\nYou\'ll learn: why the order of two update lines matters.',
        th: 'ลองคิดว่าจอจะขึ้นอะไร\nรอบนี้ไม่มี c\n{learner} เลือก 1 การ์ด แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ทำไมลำดับของบรรทัดที่เปลี่ยนค่า 2 บรรทัดจึงสำคัญ',
      },
      hint: {
        en: 'After a = b, what is a + b?',
        th: 'หลัง a = b แล้ว a + b เท่ากับอะไร',
        math: [{ en: 'round 1: a = 2, then b = a + b = ?', th: 'รอบที่ 1: a = 2 แล้ว b = a + b = ?' }],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '4', th: '4' }, note: { en: '4 is b after round 1.', th: '4 คือค่า b หลังรอบที่ 1' } },
        { id: 'b', text: { en: '8', th: '8' }, note: { en: '8 is what keeping the old a in c would give. Here the old a is lost.', th: '8 คือผลเมื่อเก็บ a เดิมไว้ (ใช้ c) แต่โปรแกรมนี้ทำ a เดิมหายไป' } },
        { id: 'c', text: { en: '16', th: '16' }, note: { en: 'a = b comes first, so a + b is b + b, and b doubles: 4, 8, 16.', th: 'a = b มาก่อน a + b จึงเป็น b + b และ b เพิ่มเป็นสองเท่า: 4, 8, 16' } },
        { id: 'd', text: { en: '32', th: '32' }, note: { en: 'There are 3 rounds (i = 0, 1, 2); 32 would need a 4th.', th: 'มี 3 รอบ (i = 0, 1, 2) ถ้าจะได้ 32 ต้องมีรอบที่ 4' } },
      ] },
    },
    {
      id: 'xy', phase: 'learn', program: 'xy', runner: 'xy', points: 2,
      prompt: {
        en: '1) Press \'Next line\' to the end. Watch x and y after every line.\n2) Tick every true sentence (there may be more than one), then press \'Check\'.\nYou\'ll learn: to see how each line changes x and y.',
        th: '1) กด \'บรรทัดถัดไป\' จนจบ ดูค่า x และ y หลังทุกบรรทัด\n2) {learner} ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ดูว่าแต่ละบรรทัดเปลี่ยนค่า x และ y อย่างไร',
      },
      hint: {
        en: 'Write x and y after every line, not only after every round.',
        th: 'เขียนค่า x และ y หลังทุกบรรทัด ไม่ใช่แค่หลังจบรอบ',
        math: [{ en: 'round 1: y = 0 + 1 = ?, then x = 1 + y = ?', th: 'รอบที่ 1: y = 0 + 1 = ? แล้ว x = 1 + y = ?' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'In each round, x is updated with the new y.', th: 'ในแต่ละรอบ x อัปเดต (update: เปลี่ยนเป็นค่าใหม่) โดยใช้ค่า y ใหม่' }, note: { en: 'y changes on the line above, so x = x + y uses the new y.', th: 'y เปลี่ยนที่บรรทัดก่อนหน้า x = x + y จึงใช้ y ใหม่' } },
        { id: 'b', text: { en: 'Swapping the two lines inside the loop prints the same.', th: 'สลับสองบรรทัดในลูปแล้ว จอขึ้นค่าเดิม' }, note: { en: 'Then x uses the old y, so the result is different.', th: 'ถ้าสลับ x จะใช้ y เดิม ผลจึงไม่เท่ากัน' } },
        { id: 'c', text: { en: 'The loop runs 4 rounds.', th: 'ลูปนี้ทำงาน 4 รอบ' }, note: { en: 'x is 1, then 2, then 5: 5 <= 4 is False after 2 rounds.', th: 'x เป็น 1 แล้ว 2 แล้ว 5 หลัง 2 รอบ 5 <= 4 เป็น False' } },
        { id: 'd', text: { en: 'After round 1, x is 2 and y is 1.', th: 'หลังรอบที่ 1 x เป็น 2 และ y เป็น 1' }, note: { en: 'y = 0 + 1 = 1, then x = 1 + 1 = 2.', th: 'y = 0 + 1 = 1 แล้ว x = 1 + 1 = 2' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: {
        en: 'Pick the name that makes the screen show 8.\nOne name is missing on line 6 (the ____).\nPress \'Check\'. If it is not right, you will see what that name really does, and you can try another.\nYou\'ll learn: to pick which box gets the new value.',
        th: 'เลือกชื่อที่ทำให้จอขึ้น 8\nบรรทัด 6 มีชื่อกล่องหายไป 1 ชื่อ (ตรง ____)\n{learner} กด \'ตรวจคำตอบ\' ถ้ายังไม่ใช่ จะได้เห็นว่าชื่อนั้นทำให้เกิดอะไร แล้วลองตัวอื่นได้\nสิ่งที่จะได้เรียนรู้: เลือกว่ากล่องไหนควรได้ค่าใหม่',
      },
      hint: {
        en: 'a and b must always hold the last two numbers. After c = a + b is made, which of the old numbers should a hold now?',
        th: 'a กับ b ต้องเก็บสองจำนวนล่าสุดไว้เสมอ หลังสร้าง c = a + b แล้ว a ควรเก็บจำนวนเดิมตัวไหน',
        math: [{ en: '1, 1, 2, 3, 5, 8: each number = the two before it added', th: '1, 1, 2, 3, 5, 8: แต่ละจำนวน = ผลบวกของสองจำนวนก่อนหน้า' }],
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'a', text: { en: 'a', th: 'a' }, note: { en: 'a never moves (a = a), so b grows by only 1 each round.', th: 'a ไม่เคยขยับ (a = a) b จึงเพิ่มแค่ทีละ 1' } },
        { id: 'b', text: { en: 'b', th: 'b' }, note: { en: 'a takes the old b, and b takes the new sum: 1, 1 → 1, 2 → 2, 3 → 3, 5 → 5, 8.', th: 'a รับ b เดิม b รับผลบวกใหม่: 1, 1 → 1, 2 → 2, 3 → 3, 5 → 5, 8' } },
        { id: 'c', text: { en: 'c', th: 'c' }, note: { en: 'a and b both become the new sum, so the board doubles.', th: 'a และ b เป็นผลบวกใหม่ทั้งคู่ กระดานจึงเพิ่มเป็นสองเท่า' } },
      ] },
    },
    {
      id: 'console', phase: 'practise', program: 'console', points: 3,
      prompt: {
        en: 'Work out in your head what this program shows on the screen, and type only that in the box.\nThe print is inside the loop, so it runs once per round.\nType one line for each time print runs, in order, with no quotes. Don\'t copy the code.\nExample of the format: print(10, 20) then print(30) shows 10 20 on the first line and 30 on the next.\nPress \'Check\'. It compares each line you type with what the program really shows.\nYou\'ll learn: to run a loop with a print inside in your head.',
        th: 'ลองคิดในใจว่าโปรแกรมนี้จะขึ้นอะไรบนจอ แล้วพิมพ์ลงช่องเฉพาะสิ่งนั้น\nprint อยู่ในลูป จึงทำงานรอบละครั้ง\nprint ทำงาน 1 ครั้ง = 1 บรรทัด พิมพ์เรียงตามลำดับ ไม่ต้องใส่เครื่องหมายคำพูด และไม่ต้องลอกโค้ด\nตัวอย่างรูปแบบ: print(10, 20) แล้ว print(30) จอขึ้น 10 20 ในบรรทัดแรก และ 30 ในบรรทัดถัดไป\n{learner} กด \'ตรวจคำตอบ\' ระบบจะเทียบทีละบรรทัดกับสิ่งที่โปรแกรมขึ้นบนจอจริง\nสิ่งที่จะได้เรียนรู้: ไล่ลูปที่มี print อยู่ข้างในในใจ',
      },
      hint: {
        en: 'print comes first in each round, so the last b printed is the last one below 20.',
        th: 'print อยู่ต้นรอบ b ตัวสุดท้ายที่ขึ้นบนจอจึงเป็นตัวสุดท้ายที่น้อยกว่า 20',
        math: [{ en: 'each new b = a + b', th: 'b ใหม่แต่ละตัว = a + b' }],
      },
      ask: { kind: 'console' },
    },
    {
      id: 'fix', phase: 'fix', points: 5,
      prompt: {
        en: 'Fix this program so Pong\'s burrow count is right. The program in the editor has one bug.\nThe counts start 1, 2, and each next count is the sum of the two before it.\nRead: n (a whole number, at least 2).\nPrint: count number n.\nExample: we enter 6, so the screen should show 13.\nPress \'Run\' to see what happens now, then fix the bug.\nPress \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to follow two boxes that change together in a loop.',
        th: 'แก้โปรแกรมนี้ให้นับโพรงของป๋องได้ถูก โปรแกรมในช่องโค้ดมีบั๊ก (bug: จุดที่ผิดในโปรแกรม) 1 ที่\nจำนวนโพรงเริ่มที่ 1, 2 และจำนวนถัดไปแต่ละครั้งคือผลบวกของสองจำนวนก่อนหน้า\nรับค่า: n (เลขจำนวนเต็ม อย่างน้อย 2)\nแสดงผล: ให้จอขึ้นจำนวนลำดับที่ n\nตัวอย่าง: เราป้อน 6 จอจึงควรขึ้น 13\n{learner} กด \'รัน\' ดูก่อนว่าตอนนี้เกิดอะไรขึ้น แล้วแก้บั๊ก\nกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: ไล่ค่ากล่อง 2 กล่องที่เปลี่ยนไปพร้อมกันในลูป',
      },
      hint: {
        en: 'Press \'Run\' with 6: the screen shows 32, and every new count is double the last one. Which old value is lost when a changes first?',
        th: 'กด \'รัน\' ด้วย 6 จอขึ้น 32 และจำนวนใหม่ทุกครั้งเป็นสองเท่าของจำนวนก่อน ค่าเดิมค่าไหนหายไปเมื่อ a เปลี่ยนก่อน',
        math: [{ en: 'the new count = a + b, made before a changes', th: 'จำนวนใหม่ = a + b ต้องคำนวณก่อน a เปลี่ยน' }],
      },
      ask: { kind: 'code', mode: 'fix', showHow: 'partial',
        starter: 'n = int(input())\na = 1\nb = 2\ni = 2\nwhile i < n:\n    a = b\n    b = a + b\n    i = i + 1\nprint(b)\n',
        visibleCases: [{ id: 'case-1', input: ['6'], expected: ['13'] }], skeleton: 'n = int(input())\na = 1\nb = 2\ni = 2\nwhile i < n:\n    # check: keep the new term in c before a changes\n    c = a ___ b\n    a = b\n    b = ___\n    i = i + 1\nprint(b)\n', skeletonTh: 'n = int(input())\na = 1\nb = 2\ni = 2\nwhile i < n:\n    # ตรวจดู: เก็บพจน์ใหม่ไว้ใน c ก่อนที่ a จะเปลี่ยน\n    c = a ___ b\n    a = b\n    b = ___\n    i = i + 1\nprint(b)\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: {
        en: 'Write a program that finds term n of a two-number pattern. The editor already has 3 comment lines (they start with #) that list the steps.\nRead: n (a whole number, at least 2).\nWork out: terms 1 and 2 are both 1, and every next term = the last term + 2 × the term before it: 1, 1, 3, 5, 11, …\nPrint: term n.\nExample: we enter 5, so the screen should show 11.\nPress \'Run\' to try it.\nPress \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to build a two-number pattern with a loop.',
        th: 'เขียนโปรแกรมหาพจน์ที่ n ของรูปแบบสองตัวแปร ในช่องโค้ดมีบรรทัดที่ขึ้นต้นด้วย # บอกขั้นตอนไว้ 3 ขั้น\nรับค่า: n (เลขจำนวนเต็ม อย่างน้อย 2)\nคำนวณ: พจน์ที่ 1 และพจน์ที่ 2 เป็น 1 ทั้งคู่ พจน์ถัดไปแต่ละพจน์ = พจน์สุดท้าย + 2 × พจน์ก่อนหน้านั้น: 1, 1, 3, 5, 11, …\nแสดงผล: ให้จอขึ้นพจน์ที่ n\nตัวอย่าง: เราป้อน 5 จอจึงควรขึ้น 11\n{learner} กด \'รัน\' เพื่อลองดู\nกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: สร้างรูปแบบสองตัวแปรด้วยลูป',
      },
      hint: {
        en: 'Keep the last two terms in a and b, as in the burrow count; only the rule for the new term changes.',
        th: 'เก็บสองพจน์ล่าสุดไว้ใน a และ b เหมือนการนับโพรง เปลี่ยนแค่กฎของพจน์ใหม่',
        math: [
          { en: 'new term = b + 2 × a', th: 'พจน์ใหม่ = b + 2 × a' },
          { en: 'after the loop, b is term n', th: 'หลังลูป b คือพจน์ที่ n' },
        ],
      },
      ask: { kind: 'code', mode: 'write', showHow: 'partial',
        starter: '# 1. Read n (a whole number, at least 2)\n\n# 2. Start with the terms 1 and 1; each new term = the last term + 2 * the term before it\n\n# 3. Print term number n\n',
        visibleCases: [{ id: 'case-1', input: ['5'], expected: ['11'] }], skeleton: '# 1. Read n\nn = int(input())\na = 1\nb = 1\ni = 2\n# 2. One round makes the next term, until term n\nwhile i ___ n:\n    c = ___\n    a = b\n    b = c\n    i = i + 1\n# 3. Term n\nprint(b)\n', skeletonTh: '# 1. รับค่า n\nn = int(input())\na = 1\nb = 1\ni = 2\n# 2. วนหนึ่งรอบได้พจน์ถัดไป จนถึงพจน์ที่ n\nwhile i ___ n:\n    c = ___\n    a = b\n    b = c\n    i = i + 1\n# 3. พจน์ที่ n\nprint(b)\n' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2568, question 37: the code (spacing as printed) and the 4 choices as printed.', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2568 ข้อ 37: โค้ด (เว้นวรรคตามที่พิมพ์) และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ' },
      prompt: {
        en: 'Work out what shows on the screen.\nThis challenge comes from a real POSN paper. a and b slide along while i goes from 3 to n.\nPick 1 card, then press \'Check\'. Stuck? Open \'Hint 1\' below.\nYou\'ll learn: to follow a two-number pattern from a real exam.',
        th: 'ลองคิดว่าจอจะขึ้นอะไร\nโจทย์ท้าทายนี้มาจากข้อสอบ สอวน. จริง a กับ b เลื่อนไปเรื่อย ๆ ขณะที่ i วิ่งจาก 3 ถึง n\n{learner} เลือก 1 การ์ด แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย\nสิ่งที่จะได้เรียนรู้: ไล่รูปแบบสองตัวแปรจากข้อสอบจริง',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '5', th: '5' }, note: { en: '5 is a Fibonacci number (1, 1, 2, 3, 5). Check the starting values here: a = 2 and b = 1, so write c for each round from those start numbers.', th: '5 เป็นจำนวนฟีโบนัชชี (1, 1, 2, 3, 5) แต่ลองตรวจค่าเริ่มต้นตรงนี้: a = 2 และ b = 1 ให้เริ่มเขียนค่า c แต่ละรอบจากสองค่านี้' } },
        { id: 'b', text: { en: '7', th: '7' }, note: { en: 'c = 3, then 4, then 7: three rounds (i = 3, 4, 5), and print(c) shows the last one.', th: 'c = 3 แล้ว 4 แล้ว 7: สามรอบ (i = 3, 4, 5) และ print(c) แสดงค่าสุดท้าย' } },
        { id: 'c', text: { en: '8', th: '8' }, note: { en: '8 comes from starting with a = 1 and b = 2, or from losing a value in the update (no c). Start from a = 2, b = 1 as written in the code, and keep c first.', th: '8 ได้จากการเริ่มที่ a = 1 และ b = 2 หรือจากการทำค่าหายตอนอัปเดต (ไม่มี c) ให้เริ่มจาก a = 2, b = 1 ตามที่เขียนไว้ในโค้ด และเก็บ c ก่อน' } },
        { id: 'd', text: { en: '9', th: '9' }, note: { en: '9 is not in this pattern. Trace c, a and b round by round until the loop condition becomes False.', th: '9 ไม่อยู่ในรูปแบบนี้ ลองไล่ค่า c, a และ b ทีละรอบจนกระทั่งเงื่อนไขลูปเป็น False' } },
      ] },
    },
  ],
  hints: [
    { en: '5 <= 2 is False, so the else part runs. Make a table with i, c, a and b.', th: '5 <= 2 เป็น False ส่วน else จึงทำงาน เขียนตาราง i, c, a และ b',
      math: [
        { en: 'c = a + b, then a = b, then b = c', th: 'c = a + b แล้ว a = b แล้ว b = c' },
        { en: 'i = 3, 4, 5 → 3 rounds', th: 'i = 3, 4, 5 → 3 รอบ' },
      ] },
    { en: 'Round by round:', th: 'คิดทีละรอบ:',
      math: [
        { en: 'i = 3: c = 2 + 1 = 3, a = 1, b = 3', th: 'i = 3: c = 2 + 1 = 3, a = 1, b = 3' },
        { en: 'i = 4: c = 1 + 3 = 4, a = 3, b = 4', th: 'i = 4: c = 1 + 3 = 4, a = 3, b = 4' },
        { en: 'i = 5: c = 3 + 4 = 7, a = 4, b = 7', th: 'i = 5: c = 3 + 4 = 7, a = 4, b = 7' },
        { en: 'i = 6: 6 <= 5 is False → print(c) shows 7. Answer: B (ข)', th: 'i = 6: 6 <= 5 เป็น False → จอขึ้น 7 (ข้อ ข)' },
      ] },
  ],
  recap: {
    en: 'Two variables (boxes) can carry a pattern: a and b hold the last two terms. Make the new term first (c = a + b), then slide along: a = b, b = c. If a changes before the new term is made, the old a is lost. A table with one row per round keeps every value in view.',
    th: 'ใช้กล่องสองกล่องพารูปแบบต่อไปได้: a กับ b เก็บสองพจน์ล่าสุด ให้สร้างพจน์ใหม่ก่อน (c = a + b) แล้วค่อยเลื่อน: a = b, b = c ถ้า a เปลี่ยนก่อนสร้างพจน์ใหม่ ค่า a เดิมจะหายไป ตารางรอบละหนึ่งแถวช่วยให้เห็นทุกค่า',
  },
  notePrompt: { en: 'Why does the new term go into c before a and b change?', th: 'ทำไมต้องเก็บพจน์ใหม่ไว้ใน c ก่อนที่ a และ b จะเปลี่ยน' },
  trap: {
    line: 5, code: '   a = 2', habit: null,
    trap: { en: 'c = a + b looks like Fibonacci, so 1, 1, 2, 3, 5 is counted and 5 is picked.', th: 'c = a + b ดูเหมือนฟีโบนัชชี จึงนับ 1, 1, 2, 3, 5 แล้วเลือก 5' },
    rule: { en: 'Start from the values written in the code, a = 2 and b = 1, and count the rounds i = 3, 4, 5: c = 3, 4, 7.', th: 'เริ่มจากค่าที่เขียนไว้ในโค้ด a = 2 และ b = 1 แล้วนับรอบ i = 3, 4, 5: c = 3, 4, 7' },
  },
};
