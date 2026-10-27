// PY3 L3: doubling and halving (module 3, while loops; the Owner-approved content checkpoint of 19 Oct). Our own programs,
// POSN camp 1 selection test 2569 Q26 as a practise step (code with spacing as printed, choices as printed), fix and write
// code steps, and the challenge on 2569 Q34 (its 5 lines with the tab indent written as 4 spaces, its 4 choices as printed;
// the line n = <card> before them is ours), recorded with CPython; right answers in pysteps-keys/posn-py3-l3.json.
import type { PyStepsLesson } from './types.ts';

export const posnPy3L3: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py3-l3', module: 'posn-py-loops', order: 3, time: 25, language: 'python',
  title: { en: 'Doubling and halving: loops that grow and shrink fast', th: 'เพิ่มเป็นสองเท่าและแบ่งครึ่ง: ลูปที่โตเร็วและหดเร็ว' },
  story: {
    en: 'At the wide bend, the herd doubles every round as new zebras join, and Captain Tao counts the rounds until the bank is full. At the ford, the waiting line splits in two each round. One half waits for the next round, and the rest cross. If one zebra is left over, Pong waves it across and Nana writes 1 in the log. If not, she writes 0.',
    th: 'ที่โค้งกว้างของแม่น้ำ ฝูงม้าลายเพิ่มเป็นสองเท่าทุกรอบเพราะมีม้าลายตัวใหม่มาสมทบ กัปตันเต่านับรอบจนตลิ่งเต็ม ส่วนที่ท่าข้าม แถวม้าลายที่รออยู่แบ่งเป็นสองส่วนทุกรอบ ครึ่งหนึ่งรอรอบถัดไป ที่เหลือข้ามไป ถ้ามีม้าลายเหลือ 1 ตัว ป๋องจะโบกให้ข้ามไป แล้วนานาจดเลข 1 ลงสมุด ถ้าไม่มีตัวเหลือ นานาจด 0',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: {
        en: 'Guess what shows on the screen. Just guess, this one has no points.\ny = y * 2 doubles y in every round.\nPick 1 card, then press \'Check\'.\nYou\'ll learn: how fast a box grows when it doubles in every round.',
        th: 'ลองทายว่าจอจะขึ้นอะไร ทายได้เลย ข้อนี้ไม่คิดคะแนน\ny = y * 2 ทำให้ y เพิ่มเป็นสองเท่าทุกรอบ\n{learner} เลือก 1 การ์ด แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ค่า y โตเร็วแค่ไหนเมื่อคูณสองทุกรอบ',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '8', th: '8' }, note: { en: '8 < 10 is still True, so the loop does not stop yet.', th: '8 < 10 ยังเป็น True ลูป (loop: ส่วนที่ทำซ้ำ) จึงยังไม่หยุด' } },
        { id: 'b', text: { en: '10', th: '10' }, note: { en: 'Doubling from 1 never lands on 10. Write y after each round and find the first one that fails y < 10.', th: 'การเพิ่มเป็นสองเท่าจาก 1 ไม่มีทางได้ 10 ลองเขียนค่า y หลังแต่ละรอบ แล้วหาค่าแรกที่ทำให้ y < 10 ไม่จริง' } },
        { id: 'c', text: { en: '16', th: '16' }, note: { en: '1 → 2 → 4 → 8 → 16. 8 < 10 is still True, so one more round runs. 16 < 10 is False, so the loop stops.', th: '1 → 2 → 4 → 8 → 16 ตอน y เป็น 8 ยังได้ 8 < 10 เป็น True จึงวนอีกรอบ ได้ 16 แล้ว 16 < 10 เป็น False ลูปจึงหยุด' } },
        { id: 'd', text: { en: 'An error', th: 'เกิดข้อผิดพลาด' }, note: { en: 'Each line is fine, and the body (the part that repeats) is indented.', th: 'ทุกบรรทัดถูกต้อง และส่วนในลูปย่อหน้าแล้ว' } },
      ] },
    },
    {
      id: 'doubling', phase: 'learn', program: 'doubling', runner: 'doubling', points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch y double and x count the rounds.\n2) Tick every true sentence (there may be more than one), then press \'Check\'.\nYou\'ll learn: to use one box to count rounds while another box grows.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ ดู y เพิ่มเป็นสองเท่า และ x นับจำนวนรอบ\n2) {learner} ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ใช้กล่องหนึ่งนับรอบ ขณะที่อีกกล่องหนึ่งโตขึ้น',
      },
      hint: {
        en: 'Write y at every check: does it ever equal 50?',
        th: 'เขียนค่า y ทุกครั้งที่ตรวจ: y เคยเท่ากับ 50 ไหม',
        math: [{ en: 'after k rounds, y = 3 × 2 × 2 × … (k times)', th: 'หลังวน k รอบ y = 3 × 2 × 2 × … (k ครั้ง)' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'The loop stops at the first y that is not below 50, so y ends at 96, past 50.', th: 'ลูปหยุดที่ y ตัวแรกที่ไม่น้อยกว่า 50 y จึงจบที่ 96 เกิน 50 ไปแล้ว' }, note: { en: 'Yes: y goes 3, 6, 12, 24, 48, 96, and 96 < 50 is False.', th: 'ใช่ y เป็น 3, 6, 12, 24, 48, 96 และ 96 < 50 เป็น False' } },
        { id: 'b', text: { en: 'x counts the rounds: the body ran 5 times.', th: 'x นับจำนวนรอบ: ส่วนในลูปทำงาน 5 ครั้ง' }, note: { en: 'Yes: x goes up once in every round, 0 → 5.', th: 'ใช่ x เพิ่มขึ้นรอบละครั้ง จาก 0 เป็น 5' } },
        { id: 'c', text: { en: 'y stops at exactly 50.', th: 'y หยุดที่ 50 พอดี' }, note: { en: 'Write y at every check: does doubling from 3 ever land exactly on 50?', th: 'เขียนค่า y ทุกครั้งที่ตรวจ: เพิ่มเป็นสองเท่าจาก 3 ไปเรื่อย ๆ จะได้ 50 พอดีไหม' } },
        { id: 'd', text: { en: 'After the check turns False, the body runs one more time.', th: 'หลังจากเงื่อนไขเป็น False ส่วนในลูปยังทำงานอีก 1 ครั้ง' }, note: { en: 'The check comes before every round. When it is False, the loop ends straight away.', th: 'Python ตรวจเงื่อนไขก่อนทุกรอบ พอเป็น False ลูปก็จบทันที' } },
      ] },
    },
    {
      id: 'q26', phase: 'practise', program: 'q26', points: 2,
      source: { en: 'POSN camp 1 selection test 2569, question 26: the code (spacing as printed) and the 4 choices as printed.', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 26: โค้ด (เว้นวรรคตามที่พิมพ์) และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ' },
      prompt: {
        en: 'Work out what shows on the screen.\nThis question comes from a real POSN paper. y doubles every round and x counts the rounds.\nPick 1 card, then press \'Check\'.\nYou\'ll learn: to count how many rounds a doubling loop runs.',
        th: 'ลองคิดว่าจอจะขึ้นอะไร\nโจทย์นี้มาจากข้อสอบ สอวน. จริง y เพิ่มเป็นสองเท่าทุกรอบ และ x นับจำนวนรอบ\n{learner} เลือก 1 การ์ด แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: นับว่าลูปที่คูณสองทำงานกี่รอบ',
      },
      hint: {
        en: 'x counts the doublings, so find the first power of 2 past 100.',
        th: 'x นับจำนวนครั้งที่เพิ่มเป็นสองเท่า ลองหาเลขยกกำลังของ 2 ตัวแรกที่เกิน 100',
        math: [
          { en: 'after x rounds, y = 2 × 2 × … (x times)', th: 'หลังวน x รอบ y = 2 × 2 × … (x ครั้ง)' },
          { en: 'the loop stops at the first y > 100', th: 'ลูปหยุดที่ y ตัวแรกที่มากกว่า 100' },
        ],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '7', th: '7' }, note: { en: '7 doublings: y = 2 (x 1), 4 (2), 8 (3), 16 (4), 32 (5), 64 (6), 128 (7). 128 <= 100 is False, so print(x) shows 7.', th: 'เพิ่มเป็นสองเท่า 7 ครั้ง: y = 2 (x 1), 4 (2), 8 (3), 16 (4), 32 (5), 64 (6), 128 (7) แล้ว 128 <= 100 เป็น False print(x) จึงแสดง 7' } },
        { id: 'b', text: { en: '8', th: '8' }, note: { en: 'One round too many. Once the check is False, x is not counted up again: stop at the first y past 100.', th: 'เกินมา 1 รอบ พอเงื่อนไขเป็น False แล้ว x จะไม่นับเพิ่มอีก ให้หยุดนับที่ y ตัวแรกที่เกิน 100' } },
        { id: 'c', text: { en: '9', th: '9' }, note: { en: 'x only goes up inside the loop, once per doubling. Count the doublings up to the first y past 100.', th: 'x เพิ่มเฉพาะในลูป คือเพิ่ม 1 ทุกครั้งที่ y เพิ่มเป็นสองเท่า ลองนับจนถึง y ตัวแรกที่เกิน 100' } },
        { id: 'd', text: { en: '10', th: '10' }, note: { en: 'y doubles each round, so it passes 100 fast. Count the doublings again, one by one.', th: 'y เพิ่มเป็นสองเท่าทุกรอบ จึงเกิน 100 เร็วมาก ลองนับจำนวนครั้งที่คูณ 2 ใหม่ทีละครั้ง' } },
      ] },
    },
    {
      id: 'peel', phase: 'learn', program: 'peel', runner: 'peel', points: 2,
      prompt: {
        en: '1) Press \'Next line\' to the end and watch n and the screen.\nBase 2 (binary) writes numbers with only the digits 0 and 1. Each place is worth twice the place on its right: 6 is 110 in base 2, because 4 + 2 + 0 = 6.\n2) Tick every true sentence (there may be more than one), then press \'Check\'.\nYou\'ll learn: to read the binary digits a loop peels off.',
        th: '1) กด \'บรรทัดถัดไป\' จนจบ ดูค่า n และสิ่งที่ขึ้นบนจอ\nเลขฐานสองเขียนตัวเลขด้วยเลขโดดแค่ 0 กับ 1 แต่ละหลักมีค่าเป็นสองเท่าของหลักทางขวา เช่น 6 ในฐานสองคือ 110 เพราะ 4 + 2 + 0 = 6\n2) {learner} ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: อ่านเลขฐานสองที่ลูปแกะออกมาทีละหลัก',
      },
      hint: {
        en: 'n % 2 is what is left over after halving; n // 2 is the half, rounded down.',
        th: 'n % 2 คือเศษที่เหลือหลังแบ่งครึ่ง ส่วน n // 2 คือครึ่งหนึ่งแบบปัดลง',
        math: [{ en: 'n = 2 × (n // 2) + n % 2', th: 'n = 2 × (n // 2) + n % 2' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'n % 2 is the last binary digit: 0 when n is even, 1 when n is odd.', th: 'n % 2 คือเลขหลักสุดท้ายในฐานสอง: เป็น 0 เมื่อ n เป็นเลขคู่ และเป็น 1 เมื่อ n เป็นเลขคี่' }, note: { en: 'Yes: 6 % 2 = 0, 3 % 2 = 1, 1 % 2 = 1.', th: 'ใช่ 6 % 2 = 0, 3 % 2 = 1, 1 % 2 = 1' } },
        { id: 'b', text: { en: 'n // 2 drops that digit: 6 → 3 → 1 → 0, and then the loop stops.', th: 'n // 2 ตัดหลักนั้นทิ้ง: 6 → 3 → 1 → 0 แล้วลูปก็หยุด' }, note: { en: 'Yes: 0 > 0 is False.', th: 'ใช่ 0 > 0 เป็น False' } },
        { id: 'c', text: { en: 'The digits come out in the order we write them, first digit first.', th: 'เลขโดดออกมาเรียงจากหลักแรกไปหลักสุดท้าย' }, note: { en: 'Watch the screen as each digit appears, and compare the order with how 110 is written.', th: 'ดูจอตอนที่เลขโดดแต่ละตัวขึ้นมา แล้วเทียบลำดับกับการเขียน 110' } },
        { id: 'd', text: { en: 'The loop stops when n % 2 is 0.', th: 'ลูปหยุดเมื่อ n % 2 เป็น 0' }, note: { en: 'In round 1 n is even, yet the loop goes on. Read what the while line really checks.', th: 'รอบแรก n เป็นเลขคู่ แต่ลูปก็ยังทำต่อ ลองอ่านดูว่าบรรทัด while ตรวจอะไรจริง ๆ' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: {
        en: 'Pick the sign that halves n and keeps it a whole number, so the screen shows 3.\nOne sign is missing on line 2 (the ____).\nPress \'Check\'. If it is not right, you will see what that sign really does, and you can try another.\nYou\'ll learn: to halve a number and keep it a whole number.',
        th: 'เลือกเครื่องหมายที่แบ่งครึ่ง n แล้วยังเป็นจำนวนเต็ม จอจะได้ขึ้น 3\nบรรทัด 2 มีเครื่องหมายหายไป 1 ตัว (ตรง ____)\n{learner} กด \'ตรวจคำตอบ\' ถ้ายังไม่ใช่ จะได้เห็นว่าเครื่องหมายนั้นทำให้เกิดอะไร แล้วลองตัวอื่นได้\nสิ่งที่จะได้เรียนรู้: แบ่งครึ่งตัวเลขโดยยังได้จำนวนเต็ม',
      },
      hint: {
        en: 'Three ways to divide by 2 give three different answers.',
        th: 'การหารด้วย 2 สามแบบให้คำตอบสามแบบที่ต่างกัน',
        math: [{ en: '// halves and rounds down; / gives a decimal; % gives the remainder', th: '// หารแล้วปัดลง / ให้ทศนิยม % ให้เศษ' }],
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'div', text: { en: '/', th: '/' }, note: { en: '/ always gives a decimal, so n becomes 3.5 and is no longer a whole number.', th: '/ ให้ทศนิยมเสมอ n จึงกลายเป็น 3.5 และไม่ใช่จำนวนเต็มอีกต่อไป' } },
        { id: 'mod', text: { en: '%', th: '%' }, note: { en: '% gives the remainder, not the half.', th: '% ให้เศษ ไม่ใช่ครึ่งหนึ่ง' } },
        { id: 'floordiv', text: { en: '//', th: '//' }, note: { en: '// halves and rounds down: 7 // 2 = 3 (7 = 2 × 3 + 1). 7 / 2 = 3.5 and 7 % 2 = 1 do not give 3.', th: '// หารแล้วปัดลง: 7 // 2 = 3 (7 = 2 × 3 + 1) ส่วน 7 / 2 = 3.5 และ 7 % 2 = 1 ไม่ได้ 3' } },
      ] },
    },
    {
      id: 'table', phase: 'practise', program: 'table', points: 3,
      prompt: {
        en: 'Work out in your head what this program shows on the screen, and type only that in the box.\nThis is Nana\'s log. Each round prints n and n % 2 on one line, then halves n.\nType one line for each time print runs, in order, with no quotes. Don\'t copy the code.\nExample of the format: print(10, 20) then print(30) shows 10 20 on the first line and 30 on the next.\nPress \'Check\'. It compares each line you type with what the program really shows.\nYou\'ll learn: to fill in a loop\'s table in your head.',
        th: 'ลองคิดในใจว่าโปรแกรมนี้จะขึ้นอะไรบนจอ แล้วพิมพ์ลงช่องเฉพาะสิ่งนั้น\nนี่คือสมุดบันทึกของนานา แต่ละรอบจอขึ้น n และ n % 2 ในบรรทัดเดียว แล้วแบ่งครึ่ง n\nprint ทำงาน 1 ครั้ง = 1 บรรทัด พิมพ์เรียงตามลำดับ ไม่ต้องใส่เครื่องหมายคำพูด และไม่ต้องลอกโค้ด\nตัวอย่างรูปแบบ: print(10, 20) แล้ว print(30) จอขึ้น 10 20 ในบรรทัดแรก และ 30 ในบรรทัดถัดไป\n{learner} กด \'ตรวจคำตอบ\' ระบบจะเทียบทีละบรรทัดกับสิ่งที่โปรแกรมขึ้นบนจอจริง\nสิ่งที่จะได้เรียนรู้: ไล่ตารางค่าของลูปในใจ',
      },
      hint: {
        en: 'Each row: n, then n % 2. The next n is n // 2.',
        th: 'แต่ละแถว: n แล้วตามด้วย n % 2 ค่า n ถัดไปคือ n // 2',
        math: [{ en: 'print(a, b) puts one space between a and b', th: 'print(a, b) เว้นวรรค 1 ช่องระหว่าง a กับ b' }],
      },
      ask: { kind: 'console' },
    },
    {
      id: 'fix', phase: 'fix', points: 5,
      prompt: {
        en: 'Fix this program so Nana can log how many zebras still wait after each round at the ford. The program in the editor has more than one bug.\nRead: n (a whole number, at least 1).\nWork out: each round, half of them (rounded down) keep waiting, and the rest cross. Stop when only 1 is waiting.\nPrint: how many are still waiting after each round, one number per line. The last line is the number of rounds.\nExample: we enter 12, so the screen should show 6, 3, 1, then 3.\nPress \'Run\' first and look at the first line, then fix the bugs.\nPress \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to find bugs in a loop that halves a number.',
        th: 'แก้โปรแกรมนี้ให้นานาจดจำนวนม้าลายที่ยังรออยู่หลังแต่ละรอบที่ท่าข้ามได้ โปรแกรมในช่องโค้ดมีบั๊ก (bug: จุดที่ผิดในโปรแกรม) มากกว่า 1 ที่\nรับค่า: n (เลขจำนวนเต็ม อย่างน้อย 1)\nคำนวณ: แต่ละรอบ ครึ่งหนึ่ง (ปัดลง) ยังรอต่อ ที่เหลือข้ามไป หยุดเมื่อเหลือรออยู่ 1 ตัว\nแสดงผล: ให้จอขึ้นจำนวนที่ยังรออยู่หลังแต่ละรอบ บรรทัดละค่า บรรทัดสุดท้ายคือจำนวนรอบ\nตัวอย่าง: เราป้อน 12 จอจึงควรขึ้น 6, 3, 1 แล้วตามด้วย 3\n{learner} กด \'รัน\' ดูบรรทัดแรกก่อน แล้วแก้บั๊กให้ครบ\nกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: หาบั๊กในลูปที่แบ่งครึ่งตัวเลข',
      },
      hint: {
        en: 'Run the example and look at the first line: is 6.0 a number of zebras? Then count the rounds: once only 1 zebra is left, should another round run?',
        th: 'รันตัวอย่างแล้วดูบรรทัดแรก: 6.0 เป็นจำนวนม้าลายได้ไหม จากนั้นนับรอบ: เมื่อเหลือม้าลาย 1 ตัวแล้ว ควรวนอีกรอบไหม',
        math: [
          { en: '/ always gives a decimal; // halves and rounds down', th: '/ ให้ทศนิยมเสมอ ส่วน // หารแล้วปัดลง' },
          { en: 'stop when 1 is left: keep going while more than 1 wait', th: 'หยุดเมื่อเหลือ 1: ถ้ายังรออยู่มากกว่า 1 ก็ทำต่อไป' },
        ],
      },
      ask: { kind: 'code', mode: 'fix', showHow: 'partial',
        starter: 'n = int(input())\nrounds = 0\nwhile n >= 1:\n    n = n / 2\n    print(n)\n    rounds = rounds + 1\nprint(rounds)\n',
        visibleCases: [{ id: 'case-1', input: ['12'], expected: ['6', '3', '1', '3'] }], skeleton: 'n = int(input())\nrounds = 0\n# check: stop when only 1 zebra is waiting. Does 1 still go round?\nwhile n ___ 1:\n    # check: / gives a decimal. Which sign keeps a whole number?\n    n = n ___ 2\n    print(n)\n    rounds = rounds + 1\nprint(rounds)\n', skeletonTh: 'n = int(input())\nrounds = 0\n# ตรวจดู: หยุดเมื่อเหลือม้าลายรออยู่ 1 ตัว แล้ว 1 ยังต้องวนอีกรอบไหม\nwhile n ___ 1:\n    # ตรวจดู: / ให้ทศนิยม เครื่องหมายไหนทำให้ยังเป็นจำนวนเต็ม\n    n = n ___ 2\n    print(n)\n    rounds = rounds + 1\nprint(rounds)\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: {
        en: 'Write a program that counts the 1s in n\'s base-2 digits, and all its digits. The editor already has 3 comment lines (they start with #) that list the steps.\nRead: n (a whole number, at least 1).\nPrint line 1: how many of n\'s binary digits are 1.\nPrint line 2: how many binary digits n has.\nExample: we enter 13 (1101 in base 2), so the screen should show 3 on the first line and 4 on the second.\nPress \'Run\' to try it.\nPress \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to peel binary digits with % and //.',
        th: 'เขียนโปรแกรมนับเลข 1 ในเลขฐานสองของ n และนับจำนวนหลักทั้งหมด ในช่องโค้ดมีบรรทัดที่ขึ้นต้นด้วย # บอกขั้นตอนไว้ 3 ขั้น\nรับค่า: เลขจำนวนเต็ม n (อย่างน้อย 1)\nแสดงผล บรรทัดที่ 1: เลขฐานสองของ n มีเลข 1 กี่ตัว\nแสดงผล บรรทัดที่ 2: เลขฐานสองของ n มีกี่หลัก\nตัวอย่าง: เราป้อน 13 (ฐานสองคือ 1101) จอจึงควรขึ้น 3 ในบรรทัดแรก และ 4 ในบรรทัดที่สอง\n{learner} กด \'รัน\' เพื่อลองดู\nกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: แกะเลขฐานสองทีละหลักด้วย % และ //',
      },
      hint: {
        en: 'One round per binary digit. n % 2 is 1 only when the last digit is 1, so adding it counts the 1s.',
        th: 'วน 1 รอบต่อเลขฐานสอง 1 หลัก n % 2 เป็น 1 เฉพาะตอนที่หลักสุดท้ายเป็น 1 ถ้าบวกค่านี้สะสมไปเรื่อย ๆ ก็คือการนับเลข 1',
        math: [
          { en: 'ones grows by n % 2 in every round', th: 'ones เพิ่มขึ้นทีละ n % 2 ทุกรอบ' },
          { en: 'digits grows by 1 in every round', th: 'digits เพิ่มขึ้นทีละ 1 ทุกรอบ' },
        ],
      },
      ask: { kind: 'code', mode: 'write', showHow: 'partial',
        starter: '# 1. Read n (a whole number, at least 1)\n\n# 2. Peel the binary digits: n % 2 is the last digit, n // 2 drops it\n\n# 3. Line 1: how many digits are 1. Line 2: how many digits in all\n',
        visibleCases: [{ id: 'case-1', input: ['13'], expected: ['3', '4'] }], skeleton: '# 1. Read n\nn = int(input())\nones = 0\ndigits = 0\n# 2. One round for each binary digit, until nothing is left\nwhile n ___ 0:\n    ones = ones + ___\n    n = n // 2\n    digits = ___\n# 3. Two lines\nprint(ones)\nprint(digits)\n', skeletonTh: '# 1. รับค่า n\nn = int(input())\nones = 0\ndigits = 0\n# 2. วน 1 รอบต่อเลขฐานสอง 1 หลัก จนไม่เหลืออะไร\nwhile n ___ 0:\n    ones = ones + ___\n    n = n // 2\n    digits = ___\n# 3. ให้จอขึ้น 2 บรรทัด\nprint(ones)\nprint(digits)\n' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2569, question 34: the 5 lines (the tab indent written as 4 spaces) and the 4 choices as printed; the line n = <card> before them is ours.', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 34: โค้ด 5 บรรทัด (ย่อหน้าแบบแท็บเขียนเป็นเว้นวรรค 4 ช่อง) และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ ส่วนบรรทัด n = <การ์ด> ข้างหน้าเราเพิ่มเอง' },
      prompt: {
        en: 'Try each card as n, and find the one that makes the program end with count = 3.\nThis challenge comes from a real POSN paper. You met the two lines inside this loop in module 1, where they were written out twice. Now they repeat in a loop.\nPick 1 card, then press \'Check\'. Stuck? Open \'Hint 1\' below.\nYou\'ll learn: to test inputs one by one to find the one that fits.',
        th: 'ลองใส่แต่ละการ์ดเป็นค่า n แล้วหาการ์ดที่ทำให้ count จบที่ 3\nโจทย์ท้าทายนี้มาจากข้อสอบ สอวน. จริง สองบรรทัดในลูปนี้เคยเจอแล้วในบทที่ 1 ตอนนั้นเขียนซ้ำสองครั้ง ตอนนี้สองบรรทัดนั้นวนเป็นลูป\n{learner} เลือก 1 การ์ด แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย\nสิ่งที่จะได้เรียนรู้: ลองป้อนค่าทีละตัวเพื่อหาค่าที่ใช่',
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'v17', text: { en: '17', th: '17' }, note: { en: '17 is 10001 in binary: only two 1s (17 and 1 are the odd rounds).', th: '17 ในฐานสองคือ 10001 มีเลข 1 แค่ 2 ตัว (รอบที่เป็นเลขคี่คือ 17 กับ 1)' } },
        { id: 'v31', text: { en: '31', th: '31' }, note: { en: '31 is 11111: every round is odd, so count gets 1 five times.', th: '31 คือ 11111 ทุกรอบเป็นเลขคี่ count จึงได้ 1 ห้าครั้ง' } },
        { id: 'v33', text: { en: '33', th: '33' }, note: { en: '33 is 100001: it has more digits than 17, but still only two 1s.', th: '33 คือ 100001 มีหลักมากกว่า 17 แต่ก็ยังมีเลข 1 แค่ 2 ตัว' } },
        { id: 'v67', text: { en: '67', th: '67' }, note: { en: 'Right: 67 → 33 → 16 → 8 → 4 → 2 → 1. The odd ones are 67, 33 and 1, so count = 3. In binary, 1000011.', th: 'ถูกต้อง: 67 → 33 → 16 → 8 → 4 → 2 → 1 ตัวที่เป็นเลขคี่คือ 67, 33 และ 1 count จึงเป็น 3 ในฐานสองคือ 1000011' } },
      ] },
    },
  ],
  hints: [
    { en: 'count goes up only in rounds where n is odd, so count is the number of 1s in n written in base 2.', th: 'count เพิ่มเฉพาะรอบที่ n เป็นเลขคี่ count จึงเท่ากับจำนวนเลข 1 ในเลขฐานสองของ n',
      math: [
        { en: 'count = count + (n % 2): + 1 when n is odd, + 0 when n is even', th: 'count = count + (n % 2): บวก 1 เมื่อ n เป็นเลขคี่ บวก 0 เมื่อ n เป็นเลขคู่' },
        { en: 'n = n // 2: halve, rounding down', th: 'n = n // 2: หารครึ่งแล้วปัดลง' },
      ] },
    { en: 'Each card, round by round:', th: 'คิดทีละการ์ด ทีละรอบ:',
      math: [
        { en: '17: 17 % 2 = 1, 8 % 2 = 0, 4 % 2 = 0, 2 % 2 = 0, 1 % 2 = 1 → 2', th: '17: 17 % 2 = 1, 8 % 2 = 0, 4 % 2 = 0, 2 % 2 = 0, 1 % 2 = 1 → 2' },
        { en: '31: 31, 15, 7, 3, 1 are all odd → 5', th: '31: 31, 15, 7, 3, 1 เป็นเลขคี่ทั้งหมด → 5' },
        { en: '33: 33 % 2 = 1, 16 % 2 = 0, 8 % 2 = 0, 4 % 2 = 0, 2 % 2 = 0, 1 % 2 = 1 → 2', th: '33: 33 % 2 = 1, 16 % 2 = 0, 8 % 2 = 0, 4 % 2 = 0, 2 % 2 = 0, 1 % 2 = 1 → 2' },
        { en: '67: 67 % 2 = 1, 33 % 2 = 1, 16 % 2 = 0, 8 % 2 = 0, 4 % 2 = 0, 2 % 2 = 0, 1 % 2 = 1 → 3: the answer is 67', th: '67: 67 % 2 = 1, 33 % 2 = 1, 16 % 2 = 0, 8 % 2 = 0, 4 % 2 = 0, 2 % 2 = 0, 1 % 2 = 1 → 3: คำตอบคือ 67' },
      ] },
  ],
  recap: {
    en: 'y = y * 2 grows very fast, and a counter beside it counts the rounds. The loop stops at the first value that fails its check. n % 2 is the last binary digit, and n // 2 drops it: Nana\'s log for 13, read from the bottom up, is 1101. Use //, not /, to keep n a whole number.',
    th: 'y = y * 2 โตเร็วมาก ตัวนับที่อยู่คู่กันนับจำนวนรอบ ลูปหยุดที่ค่าแรกที่ไม่ผ่านเงื่อนไข n % 2 คือเลขหลักสุดท้ายในฐานสอง และ n // 2 ตัดหลักนั้นทิ้ง สมุดบันทึกของนานาสำหรับ 13 อ่านจากล่างขึ้นบนได้ 1101 ใช้ // ไม่ใช่ / เพื่อให้ n ยังเป็นจำนวนเต็ม',
  },
  notePrompt: { en: 'How can you tell, without running it, how many rounds a halving loop makes?', th: 'ดูอย่างไรโดยไม่ต้องรันว่าลูปที่แบ่งครึ่งจะวนกี่รอบ' },
  trap: {
    line: 4, code: '    count = count + (n % 2)', habit: null,
    trap: { en: 'count goes up by 1 every round, so count is the number of rounds.', th: 'count เพิ่มขึ้น 1 ทุกรอบ count จึงเท่ากับจำนวนรอบ' },
    rule: { en: 'This line adds n % 2, and that is always 0 or 1. So count goes up only when n is odd. It counts the 1s in n written in base 2 (binary), not the rounds.', th: 'บรรทัดนี้บวก n % 2 เข้าไป ค่านี้เป็นได้แค่ 0 หรือ 1 count จึงเพิ่มเฉพาะตอนที่ n เป็นเลขคี่ สิ่งที่นับได้คือจำนวนเลข 1 เมื่อเขียน n เป็นเลขฐานสอง ไม่ใช่จำนวนรอบ' },
  },
};
