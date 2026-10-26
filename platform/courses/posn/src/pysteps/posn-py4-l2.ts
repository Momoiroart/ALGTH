// PY4 L2: sum and product accumulators (module 4, loop patterns; the Owner-approved content checkpoint of 19 Oct). Our
// own programs, POSN camp 1 selection test 2569 Q47 as a pick-the-program practise step (its four programs as printed),
// fix and write code steps, and the challenge on 2569 Q28 (its code, spacing as printed, and its 4 choices as printed),
// recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans
// are in pysteps-keys/posn-py4-l2.json, not here.
import type { PyStepsLesson } from './types.ts';

export const posnPy4L2: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py4-l2', module: 'posn-py-patterns', order: 2, time: 25, language: 'python',
  title: { en: 'Sums and products: the water board and the growth board', th: 'ผลบวกและผลคูณ: กระดานน้ำและกระดานการเติบโต' },
  story: {
    en: 'At the waterhole, Nana keeps two boards. The water board adds up the buckets drunk each day, so it starts at 0. The growth board multiplies by the herd\'s growth each season, so it starts at 1, because anything times 0 is still 0. Captain Tao reads the brackets out loud, because a missing bracket changes what gets multiplied.',
    th: 'ที่แหล่งน้ำ นานามีกระดาน 2 แผ่น กระดานน้ำบวกจำนวนถังน้ำที่สัตว์ดื่มในแต่ละวัน จึงเริ่มที่ 0 กระดานการเติบโตคูณการเติบโตของฝูงในแต่ละฤดู จึงเริ่มที่ 1 เพราะถ้าเริ่มที่ 0 คูณอะไรก็ยังเป็น 0 ตลอด กัปตันเต่าอ่านวงเล็บออกเสียงด้วย เพราะถ้าวงเล็บหายไป สิ่งที่เอามาคูณก็จะเปลี่ยน',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: {
        en: 'Guess what shows on the screen. Just guess, this one has no points.\ntotal collects a number in every round.\nPick 1 card, then press \'Check\'.\nYou\'ll learn: how a total collects a number in every round.',
        th: 'ลองทายว่าจอจะขึ้นอะไร ทายได้เลย ข้อนี้ไม่คิดคะแนน\ntotal เก็บสะสมตัวเลขทุกรอบ\n{learner} เลือก 1 การ์ด แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ผลรวมสะสมตัวเลขทีละรอบอย่างไร',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '4', th: '4' }, note: { en: '4 is the last number added, not the total.', th: '4 คือตัวเลขสุดท้ายที่บวก ไม่ใช่ผลรวม' } },
        { id: 'b', text: { en: '5', th: '5' }, note: { en: '5 is k after the loop. print shows total.', th: '5 คือค่า k หลังลูป (loop: ส่วนที่ทำซ้ำ) จบ แต่ print แสดงค่า total' } },
        { id: 'c', text: { en: '6', th: '6' }, note: { en: 'That is what while k < 4 would give. <= lets k = 4 in.', th: 'นั่นคือผลของ while k < 4 แต่ <= ให้ k = 4 ผ่านเข้าไปด้วย' } },
        { id: 'd', text: { en: '10', th: '10' }, note: { en: 'total adds 1 + 2 + 3 + 4 = 10.', th: 'total บวก 1 + 2 + 3 + 4 = 10' } },
      ] },
    },
    {
      id: 'product', phase: 'learn', program: 'product', runner: 'product', points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch p after every round.\n2) Tick every true sentence (there may be more than one), then press \'Check\'.\nYou\'ll learn: how a product grows round by round.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ ดูค่า p หลังจบแต่ละรอบ\n2) {learner} ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ผลคูณโตขึ้นทีละรอบอย่างไร',
      },
      hint: {
        en: 'Write p after every round.',
        th: 'เขียนค่า p หลังจบแต่ละรอบ',
        math: [{ en: '0 × k = ?   1 × k = ?', th: '0 × k = ?   1 × k = ?' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'p starts at 1, because multiplying by 1 changes nothing.', th: 'p เริ่มที่ 1 เพราะการคูณด้วย 1 ไม่ทำให้อะไรเปลี่ยน' }, note: { en: '1 × 1 × 2 × 3 × 4 = 24.', th: '1 × 1 × 2 × 3 × 4 = 24' } },
        { id: 'b', text: { en: 'Starting with p = 0 would also print 24.', th: 'ถ้าเริ่มที่ p = 0 จอก็จะขึ้น 24 เหมือนกัน' }, note: { en: '0 times anything is 0: with p = 0, the screen shows 0.', th: '0 คูณอะไรก็ได้ 0 ถ้าเริ่มที่ p = 0 จอจะขึ้น 0' } },
        { id: 'c', text: { en: 'After round 2, p is 2.', th: 'หลังรอบที่ 2 p เป็น 2' }, note: { en: 'Round 1: p = 1 × 1 = 1. Round 2: p = 1 × 2 = 2.', th: 'รอบที่ 1: p = 1 × 1 = 1 รอบที่ 2: p = 1 × 2 = 2' } },
        { id: 'd', text: { en: 'p = p * k adds k to p.', th: 'p = p * k คือการบวก k เข้าไปใน p' }, note: { en: 'It multiplies: p becomes p times k.', th: 'บรรทัดนี้คูณ p กลายเป็น p คูณ k' } },
      ] },
    },
    {
      id: 'bracket', phase: 'practise', program: 'bracket', points: 2,
      prompt: {
        en: 'Work out what shows on the screen.\nThere is no bracket in the update line.\nPick 1 card, then press \'Check\'.\nYou\'ll learn: why brackets matter in an update line.',
        th: 'ลองคิดว่าจอจะขึ้นอะไร\nบรรทัดที่อัปเดต (update: เปลี่ยนเป็นค่าใหม่) ค่าในกล่องไม่มีวงเล็บ\n{learner} เลือก 1 การ์ด แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ทำไมวงเล็บในบรรทัดอัปเดตจึงสำคัญ',
      },
      hint: {
        en: 'In every round, do the * first, then the + 1.',
        th: 'ทุกรอบให้คูณก่อน แล้วค่อยบวก 1',
        math: [{ en: 'ans * x + 1 = (ans * x) + 1', th: 'ans * x + 1 = (ans * x) + 1' }],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '5', th: '5' }, note: { en: 'That stops one round early. Check the loop\'s sign with the last x again.', th: 'แบบนี้หยุดเร็วไป 1 รอบ ลองตรวจเครื่องหมายของลูปกับ x ตัวสุดท้ายอีกครั้ง' } },
        { id: 'b', text: { en: '6', th: '6' }, note: { en: '1 × 2 × 3 = 6 forgets the + 1 in every round.', th: '1 × 2 × 3 = 6 ลืมบวก 1 ในทุกรอบ' } },
        { id: 'c', text: { en: '16', th: '16' }, note: { en: 'No bracket, so * comes first: 1 × 1 + 1 = 2, 2 × 2 + 1 = 5, 5 × 3 + 1 = 16.', th: 'ไม่มีวงเล็บ จึงคูณก่อน: 1 × 1 + 1 = 2, 2 × 2 + 1 = 5, 5 × 3 + 1 = 16' } },
        { id: 'd', text: { en: '24', th: '24' }, note: { en: 'That needs brackets: ans * (x + 1) gives 2 × 3 × 4 = 24. Without them, * is done before +.', th: 'ต้องมีวงเล็บถึงจะได้ 24: ans * (x + 1) ได้ 2 × 3 × 4 แต่ถ้าไม่มีวงเล็บ จะคูณก่อนบวก' } },
      ] },
    },
    {
      id: 'water', phase: 'learn', program: 'water', runner: 'water', points: 2,
      prompt: {
        en: '1) Press \'Next line\' to the end. Watch the bracket\'s value and water in every round.\n2) Tick every true sentence (there may be more than one), then press \'Check\'.\nYou\'ll learn: to work out the bracket first in every round.',
        th: '1) กด \'บรรทัดถัดไป\' จนจบ ดูค่าในวงเล็บและค่า water ทุกรอบ\n2) {learner} ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: คิดค่าในวงเล็บก่อนในทุกรอบ',
      },
      hint: {
        en: 'Work out the bracket for day = 1, 2 and 3 first.',
        th: 'หาค่าในวงเล็บตอน day = 1, 2 และ 3 ก่อน',
        math: [{ en: '2 × day + 1: day = 1 → 3', th: '2 × day + 1: day = 1 → 3' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'In round 2, the bracket gives 5.', th: 'ในรอบที่ 2 วงเล็บมีค่าเป็น 5' }, note: { en: 'day = 2: 2 × 2 + 1 = 5.', th: 'day = 2: 2 × 2 + 1 = 5' } },
        { id: 'b', text: { en: 'Without the bracket, water + 2 * day + 1 gives a different total.', th: 'ถ้าไม่มีวงเล็บ water + 2 * day + 1 จะได้ผลรวมไม่เท่าเดิม' }, note: { en: 'In a sum the bracket changes nothing: * is done first anyway, and adding in any order gives the same total.', th: 'ในการบวก วงเล็บไม่ทำให้อะไรเปลี่ยน เพราะคูณก่อนอยู่แล้ว และบวกลำดับไหนก็ได้ผลเท่าเดิม' } },
        { id: 'c', text: { en: 'water starts at 0, because adding 0 changes nothing.', th: 'water เริ่มที่ 0 เพราะการบวก 0 ไม่ทำให้อะไรเปลี่ยน' }, note: { en: '0 + 3 + 5 + 7 = 15.', th: '0 + 3 + 5 + 7 = 15' } },
        { id: 'd', text: { en: 'The loop adds 4 numbers.', th: 'ลูปนี้บวกตัวเลข 4 ตัว' }, note: { en: 'Count the rounds: write day at every check, and stop when the check is False.', th: 'ลองนับรอบ: เขียนค่า day ทุกครั้งที่ตรวจ แล้วหยุดเมื่อเงื่อนไขเป็น False' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: {
        en: 'Pick the value that makes the screen show 48.\nThe start value is missing (the ____).\nPress \'Check\'. If it is not right, you will see what that value really does, and you can try another.\nYou\'ll learn: why a product needs the right start value.',
        th: 'เลือกค่าที่ทำให้จอขึ้น 48\nค่าเริ่มต้นหายไป (ตรง ____)\n{learner} กด \'ตรวจคำตอบ\' ถ้ายังไม่ใช่ จะได้เห็นว่าค่านั้นทำให้เกิดอะไร แล้วลองตัวอื่นได้\nสิ่งที่จะได้เรียนรู้: ทำไมผลคูณต้องเริ่มด้วยค่าที่ถูก',
      },
      hint: {
        en: 'Which start value changes nothing when something is multiplied by it?',
        th: 'ค่าเริ่มต้นไหนที่คูณแล้วไม่ทำให้อะไรเปลี่ยน',
        math: [{ en: 'what is 0 × a? what is 1 × a?', th: '0 × a ได้เท่าไร แล้ว 1 × a ล่ะ' }],
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'zero', text: { en: '0', th: '0' }, note: { en: '0 times anything stays 0, round after round.', th: '0 คูณอะไรก็ยังเป็น 0 ทุกรอบ' } },
        { id: 'one', text: { en: '1', th: '1' }, note: { en: '1 × 2 × 4 × 6 = 48.', th: '1 × 2 × 4 × 6 = 48' } },
        { id: 'two', text: { en: '2', th: '2' }, note: { en: 'Starting at 2 doubles the whole product.', th: 'เริ่มที่ 2 ทำให้ผลคูณทั้งหมดเป็นสองเท่า' } },
      ] },
    },
    {
      id: 'q47', phase: 'practise', points: 2,
      source: { en: 'POSN camp 1 selection test 2569, question 47: the four programs as printed.', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 47: โปรแกรมทั้งสี่ตามที่พิมพ์ในข้อสอบ' },
      prompt: {
        en: 'Find the program that shows the product of (2i + 1) for i = 1 to 29, that is 3 × 5 × 7 × … × 59.\nThis question comes from a real POSN paper. You met two of these lines in module 1. Now they sit inside a loop.\nPick 1 program, then press \'Check\'.\nYou\'ll learn: to match a program to a product from a real exam.',
        th: 'หาโปรแกรมที่แสดงผลคูณของ (2i + 1) ตั้งแต่ i = 1 ถึง 29 คือ 3 × 5 × 7 × … × 59\nโจทย์นี้มาจากข้อสอบ สอวน. จริง มี 2 บรรทัดในนี้ที่เคยเจอแล้วในบทที่ 1 คราวนี้ 2 บรรทัดนั้นอยู่ในลูป\n{learner} เลือก 1 โปรแกรม แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: จับคู่โปรแกรมกับผลคูณจากข้อสอบจริง',
      },
      hint: {
        en: 'Check two things in each program: the start value of ans, and what each round multiplies by.',
        th: 'ตรวจสองอย่างในแต่ละโปรแกรม: ค่าเริ่มต้นของ ans และแต่ละรอบคูณด้วยอะไร',
        math: [
          { en: 'ans * 2*i+1 = ((ans × 2) × i) + 1', th: 'ans * 2*i+1 = ((ans × 2) × i) + 1' },
          { en: 'a product starts at 1', th: 'ผลคูณเริ่มที่ 1' },
        ],
      },
      ask: { kind: 'choice', mode: 'program', options: [
        { id: 'a', text: { en: 'Program A', th: 'โปรแกรม ก' }, code: 'ans =1\ni = 1\nwhile i <= 29:\n     ans = ans * (2*i+1)\n     i = i+1\nprint(ans)', note: { en: 'ans starts at 1, and the bracket multiplies by the whole (2i + 1): 3 × 5 × … × 59.', th: 'ans เริ่มที่ 1 และวงเล็บทำให้คูณด้วย (2i + 1) ทั้งก้อน: 3 × 5 × … × 59' } },
        { id: 'b', text: { en: 'Program B', th: 'โปรแกรม ข' }, code: 'ans =1\ni = 1\nwhile i <= 29:\n     ans = ans * 2*i+1\n     i = i+1\nprint(ans)', note: { en: 'No bracket: ans * 2*i+1 is (ans × 2 × i) + 1, so each round multiplies by 2i and then adds 1.', th: 'ไม่มีวงเล็บ: ans * 2*i+1 คือ (ans × 2 × i) + 1 แต่ละรอบจึงคูณด้วย 2i แล้วค่อยบวก 1' } },
        { id: 'c', text: { en: 'Program C', th: 'โปรแกรม ค' }, code: 'ans =1\ni = 1\nwhile i <= 29:\n     ans = 2*i+1\n     i = i+1\nprint(ans)', note: { en: 'ans = 2*i+1 replaces ans every round instead of multiplying, so only the last value, 59, is left.', th: 'ans = 2*i+1 แทนค่า ans ใหม่ทุกรอบแทนที่จะคูณ จึงเหลือแค่ค่าสุดท้ายคือ 59' } },
        { id: 'd', text: { en: 'Program D', th: 'โปรแกรม ง' }, code: 'ans =0\ni = 1\nwhile i <= 29:\n     ans = ans * (2*i+1)\n     i = i+1\nprint(ans)', note: { en: 'ans starts at 0, and 0 times anything stays 0.', th: 'ans เริ่มที่ 0 และ 0 คูณอะไรก็ยังเป็น 0' } },
      ] },
    },
    {
      id: 'fix', phase: 'fix', points: 5,
      prompt: {
        en: 'Fix this program so Nana\'s growth board shows the right number. The program in the editor has more than one bug.\nOn day i, the herd grows (i + 1) times bigger. We call (i + 1) the factor.\nRead: n, the number of days (a whole number, at least 1).\nWork out: multiply the factors of days 1 to n.\nPrint: the board.\nExample: we enter 3, so the screen should show 24 (2 × 3 × 4).\nPress \'Run\' to see what happens now, then fix the bugs.\nPress \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to fix a loop that multiplies.',
        th: 'แก้โปรแกรมนี้ให้กระดานการเติบโตของนานาขึ้นค่าที่ถูก โปรแกรมในช่องโค้ดมีบั๊ก (bug: จุดที่ผิดในโปรแกรม) มากกว่า 1 ที่\nวันที่ i ฝูงโตขึ้น (i + 1) เท่า เราเรียก (i + 1) ว่าตัวคูณ\nรับค่า: n คือจำนวนวัน (เลขจำนวนเต็ม อย่างน้อย 1)\nคำนวณ: คูณตัวคูณของวันที่ 1 ถึง n\nแสดงผล: ให้จอขึ้นค่าบนกระดาน\nตัวอย่าง: เราป้อน 3 จอจึงควรขึ้น 24 (2 × 3 × 4)\n{learner} กด \'รัน\' ดูก่อนว่าตอนนี้เกิดอะไรขึ้น แล้วแก้บั๊กให้ครบ\nกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: แก้ลูปที่คูณสะสม',
      },
      hint: {
        en: 'Press \'Run\' with 3: the board shows 10, not 2 × 3 × 4. Look at the start value first, then at what each round multiplies by.',
        th: 'กด \'รัน\' ด้วย 3 กระดานขึ้น 10 ไม่ใช่ 2 × 3 × 4 ดูค่าเริ่มต้นก่อน แล้วดูว่าแต่ละรอบคูณด้วยอะไร',
        math: [
          { en: 'a product starts at 1', th: 'ผลคูณเริ่มที่ 1' },
          { en: 'ans * i + 1 = (ans × i) + 1, but the factor is (i + 1)', th: 'ans * i + 1 = (ans × i) + 1 แต่ตัวคูณคือ (i + 1)' },
        ],
      },
      ask: { kind: 'code', mode: 'fix', showHow: 'partial',
        starter: 'n = int(input())\nans = 0\ni = 1\nwhile i <= n:\n    ans = ans * i + 1\n    i = i + 1\nprint(ans)\n',
        visibleCases: [{ id: 'case-1', input: ['3'], expected: ['24'] }], skeleton: 'n = int(input())\n# check: what start value leaves a product unchanged?\nans = ___\ni = 1\nwhile i <= n:\n    # check: the factor is (i + 1). What does Python do first without brackets?\n    ans = ans * ___\n    i = i + 1\nprint(ans)\n', skeletonTh: 'n = int(input())\n# ตรวจดู: ค่าเริ่มต้นแบบไหนที่คูณแล้วผลไม่เปลี่ยน\nans = ___\ni = 1\nwhile i <= n:\n    # ตรวจดู: ตัวคูณคือ (i + 1) ถ้าไม่มีวงเล็บ Python ทำอะไรก่อน\n    ans = ans * ___\n    i = i + 1\nprint(ans)\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: {
        en: 'Write a program that adds up the numbers from a to b, and multiplies them too. The editor already has 3 comment lines (they start with #) that list the steps.\nRead: a, then b (whole numbers).\nWork out: if a is bigger than b, there are no numbers, so each board keeps its start value.\nPrint: one line, the sum and then the product.\nExample: we enter 2 and then 5, so the screen should show 14 120.\nPress \'Run\' to try it.\nPress \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to keep a sum and a product in one loop.',
        th: 'เขียนโปรแกรมบวกจำนวนตั้งแต่ a ถึง b และคูณจำนวนชุดเดียวกันด้วย ในช่องโค้ดมีบรรทัดที่ขึ้นต้นด้วย # บอกขั้นตอนไว้ 3 ขั้น\nรับค่า: a แล้วตามด้วย b (เลขจำนวนเต็ม)\nคำนวณ: ถ้า a มากกว่า b ก็ไม่มีจำนวนเลย กระดานแต่ละแผ่นจึงคงค่าเริ่มต้นไว้\nแสดงผล: ให้จอขึ้น 1 บรรทัด คือผลบวก ตามด้วยผลคูณ\nตัวอย่าง: เราป้อน 2 แล้วตามด้วย 5 จอจึงควรขึ้น 14 120\n{learner} กด \'รัน\' เพื่อลองดู\nกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: เก็บผลบวกและผลคูณในลูปเดียว',
      },
      hint: {
        en: 'Two boards: a sum and a product. Each starts at the value that changes nothing.',
        th: 'กระดาน 2 แผ่น: ผลบวกกับผลคูณ แต่ละแผ่นเริ่มที่ค่าที่ไม่ทำให้อะไรเปลี่ยน',
        math: [
          { en: 'sum: 0 + a = a', th: 'ผลบวก: 0 + a = a' },
          { en: 'product: 1 × a = a', th: 'ผลคูณ: 1 × a = a' },
          { en: 'from a to b → while a <= b', th: 'ตั้งแต่ a ถึง b → while a <= b' },
        ],
      },
      ask: { kind: 'code', mode: 'write', showHow: 'partial',
        starter: '# 1. Read a, then b (whole numbers)\n\n# 2. Add up the numbers from a to b, and multiply them too\n\n# 3. Print the sum, then the product, on one line\n',
        visibleCases: [{ id: 'case-1', input: ['2', '5'], expected: ['14 120'] }], skeleton: '# 1. Read a, then b\na = int(input())\nb = int(input())\n# a sum starts at ___, a product starts at ___\ntotal = ___\nproduct = ___\n# 2. One round for each number from a to b\nwhile a <= b:\n    total = total + a\n    product = product * a\n    a = a + 1\n# 3. The sum, then the product\nprint(total, product)\n', skeletonTh: '# 1. รับค่า a แล้วตามด้วย b\na = int(input())\nb = int(input())\n# ผลบวกเริ่มที่ ___ ผลคูณเริ่มที่ ___\ntotal = ___\nproduct = ___\n# 2. วนหนึ่งรอบต่อหนึ่งจำนวน ตั้งแต่ a ถึง b\nwhile a <= b:\n    total = total + a\n    product = product * a\n    a = a + 1\n# 3. ผลบวก แล้วตามด้วยผลคูณ\nprint(total, product)\n' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2569, question 28: the code (spacing as printed) and the 4 choices as printed.', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 28: โค้ด (เว้นวรรคตามที่พิมพ์) และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ' },
      prompt: {
        en: 'Work out what shows on the screen.\nThis challenge comes from a real POSN paper. In every round, ans is multiplied by a new factor.\nPick 1 card, then press \'Check\'. Stuck? Open \'Hint 1\' below.\nYou\'ll learn: to follow a product through a loop from a real exam.',
        th: 'ลองคิดว่าจอจะขึ้นอะไร\nโจทย์ท้าทายนี้มาจากข้อสอบ สอวน. จริง ทุกรอบ ans จะคูณกับตัวคูณตัวใหม่\n{learner} เลือก 1 การ์ด แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย\nสิ่งที่จะได้เรียนรู้: ไล่ผลคูณในลูปจากข้อสอบจริง',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '105', th: '105' }, note: { en: 'That is one round short (what x < 5 would give). Look at the sign: does x = 5 get a round too?', th: 'แบบนี้ขาดไป 1 รอบ (ผลของ x < 5) ลองดูเครื่องหมาย: รอบที่ x = 5 ได้ทำงานด้วยไหม' } },
        { id: 'b', text: { en: '315', th: '315' }, note: { en: 'A factor is missing. Write the factor 2 * x - 1 for every x the loop visits, then multiply them all.', th: 'ขาดตัวคูณไป 1 ตัว ลองเขียนตัวคูณ 2 * x - 1 ของ x ทุกค่าที่ลูปไปถึง แล้วคูณกันทั้งหมด' } },
        { id: 'c', text: { en: '945', th: '945' }, note: { en: 'x = 1 to 5 gives 2x − 1 = 1, 3, 5, 7, 9, and 1 × 3 × 5 × 7 × 9 = 945.', th: 'x = 1 ถึง 5 ได้ 2x − 1 = 1, 3, 5, 7, 9 และ 1 × 3 × 5 × 7 × 9 = 945' } },
        { id: 'd', text: { en: '10395', th: '10395' }, note: { en: 'One round too many (what x <= 6 would give). Look at the sign: which x gets the last round?', th: 'เกินมา 1 รอบ (ผลของ x <= 6) ลองดูเครื่องหมาย: x ค่าไหนได้ทำรอบสุดท้าย' } },
      ] },
    },
  ],
  hints: [
    { en: 'Write the factor 2 * x - 1 for each x from 1 to 5, then multiply them.', th: 'เขียนตัวคูณ 2 * x - 1 ของ x แต่ละค่าตั้งแต่ 1 ถึง 5 แล้วคูณกัน',
      math: [
        { en: 'ans starts at 1, so the first factor changes nothing', th: 'ans เริ่มที่ 1 ตัวคูณตัวแรกจึงไม่ทำให้อะไรเปลี่ยน' },
        { en: 'x = 1, 2, 3, 4, 5 → 2x − 1 = ?', th: 'x = 1, 2, 3, 4, 5 → 2x − 1 = ?' },
      ] },
    { en: 'Round by round:', th: 'คิดทีละรอบ:',
      math: [
        { en: 'x = 1: ans = 1 × 1 = 1', th: 'x = 1: ans = 1 × 1 = 1' },
        { en: 'x = 2: ans = 1 × 3 = 3', th: 'x = 2: ans = 1 × 3 = 3' },
        { en: 'x = 3: ans = 3 × 5 = 15', th: 'x = 3: ans = 3 × 5 = 15' },
        { en: 'x = 4: ans = 15 × 7 = 105', th: 'x = 4: ans = 15 × 7 = 105' },
        { en: 'x = 5: ans = 105 × 9 = 945', th: 'x = 5: ans = 105 × 9 = 945' },
        { en: 'x = 6: 6 <= 5 is False → print(ans) shows 945. Answer: C (ค)', th: 'x = 6: 6 <= 5 เป็น False → จอขึ้น 945 (ข้อ ค)' },
      ] },
  ],
  recap: {
    en: 'A sum starts at 0 and a product at 1: the start value must change nothing. If the loop runs no round, the board keeps its start value. Brackets decide what is multiplied: ans * x + 1 multiplies first and then adds 1, while ans * (x + 1) multiplies by the whole bracket. In a sum, a bracket around a number you add changes nothing.',
    th: 'ผลบวกเริ่มที่ 0 ผลคูณเริ่มที่ 1 ค่าเริ่มต้นต้องไม่ทำให้อะไรเปลี่ยน ถ้าลูปไม่ทำงานเลยสักรอบ กระดานจะคงค่าเริ่มต้นไว้ วงเล็บเป็นตัวกำหนดว่าคูณอะไร ans * x + 1 คูณก่อนแล้วค่อยบวก 1 ส่วน ans * (x + 1) คูณด้วยทั้งวงเล็บ ในการบวก วงเล็บรอบจำนวนที่บวกไม่ทำให้อะไรเปลี่ยน',
  },
  notePrompt: { en: 'Why does a product start at 1 and a sum at 0?', th: 'ทำไมผลคูณเริ่มที่ 1 แต่ผลบวกเริ่มที่ 0' },
  trap: {
    line: 3, code: 'while  x <= 5:', habit: null,
    trap: { en: 'Stopping at x = 4 gives 105, or running on to x = 6 gives 10395.', th: 'หยุดตอน x = 4 ได้ 105 หรือทำต่อไปถึง x = 6 ได้ 10395' },
    rule: { en: 'x <= 5 includes 5 and stops before 6: five factors, 1, 3, 5, 7 and 9.', th: 'x <= 5 รวม 5 ด้วย และหยุดก่อน 6: ตัวคูณ 5 ตัวคือ 1, 3, 5, 7 และ 9' },
  },
};
