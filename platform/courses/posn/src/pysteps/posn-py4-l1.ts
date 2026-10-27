// PY4 L1: counting matches (module 4, loop patterns; the Owner-approved content checkpoint of 19 Oct). Our own programs,
// POSN camp 1 selection test 2569 Q53 as a practise step (one stray space before print removed, M4 decision 2), fix and
// write code steps, and the challenge on 2568 Q39 (its code, spacing as printed, and its 4 choices as printed), recorded
// with CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/posn-py4-l1.json, not here.
import type { PyStepsLesson } from './types.ts';

export const posnPy4L1: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py4-l1', module: 'posn-py-patterns', order: 1, time: 25, language: 'python',
  title: { en: 'Counting matches: Nana\'s tally board', th: 'นับเฉพาะตัวที่ตรงเงื่อนไข: กระดานนับของนานา' },
  story: {
    en: 'Counting day at the Ranger Station. The animals walk past one at a time, each with a tag number. Pong reads each tag, and Nana\'s tally board goes up by one only when the tag matches today\'s rule. The board starts at 0, because nothing has been counted yet.',
    th: 'วันนับสัตว์ที่สถานีเรนเจอร์ สัตว์เดินผ่านมาทีละตัว แต่ละตัวมีป้ายหมายเลข ป๋องอ่านป้ายทีละใบ กระดานนับของนานาจะเพิ่มขึ้น 1 เฉพาะตอนที่ป้ายตรงกับกฎของวันนี้ กระดานเริ่มที่ 0 เพราะยังไม่ได้นับอะไรเลย',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: {
        en: 'Guess what shows on the screen. Just guess, this one has no points.\nA counter that moves only sometimes. The loop visits every n, but count goes up only when the if is True.\nPick 1 card, then press \'Check\'.\nYou\'ll learn: how a counter grows only when its if is True.',
        th: 'ลองทายว่าจอจะขึ้นอะไร ทายได้เลย ข้อนี้ไม่คิดคะแนน\nตัวนับที่ขยับเป็นบางรอบ ลูป (loop: ส่วนที่ทำซ้ำ) ไปครบทุกค่าของ n แต่ count จะเพิ่มเฉพาะรอบที่ if เป็น True\n{learner} เลือก 1 การ์ด แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ตัวนับเพิ่มเฉพาะตอนที่ if เป็น True อย่างไร',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '1', th: '1' }, note: { en: 'That is what while n < 6 would give. Look at the sign again: which n gets the last round?', th: 'นั่นคือผลของ while n < 6 ลองดูเครื่องหมายอีกครั้ง: n ค่าไหนได้ทำรอบสุดท้าย' } },
        { id: 'b', text: { en: '2', th: '2' }, note: { en: 'n runs from 1 to 6. Only 3 and 6 pass n % 3 == 0, so count goes up twice.', th: 'n วิ่งจาก 1 ถึง 6 มีแค่ 3 กับ 6 ที่ n % 3 == 0 count จึงเพิ่มขึ้น 2 ครั้ง' } },
        { id: 'c', text: { en: '3', th: '3' }, note: { en: '3 is the number in the test, not how many numbers passed it.', th: '3 คือเลขในเงื่อนไข ไม่ใช่จำนวนที่ผ่านเงื่อนไข' } },
        { id: 'd', text: { en: '6', th: '6' }, note: { en: '6 is the number of rounds. count goes up only in the rounds where the if is True.', th: '6 คือจำนวนรอบ แต่ count เพิ่มเฉพาะรอบที่ if เป็น True' } },
      ] },
    },
    {
      id: 'rounds', phase: 'learn', program: 'rounds', runner: 'rounds', points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch count after every if.\n2) Tick every true sentence (there may be more than one), then press \'Check\'.\nYou\'ll learn: when count goes up and when it stays the same.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ ดูค่า count หลัง if ทุกครั้ง\n2) {learner} ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: count เพิ่มตอนไหน และคงเดิมตอนไหน',
      },
      hint: {
        en: 'Say True or False for the if in every round, and count only the Trues.',
        th: 'บอกว่า if เป็น True หรือ False ในทุกรอบ แล้วนับเฉพาะรอบที่เป็น True',
        math: [{ en: 'n = 10: n % 2 == 0 is True, n % 5 == 0 is True → True or True = ?', th: 'n = 10: n % 2 == 0 เป็น True และ n % 5 == 0 เป็น True → True or True = ?' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'count goes up only in the rounds where the if is True.', th: 'count เพิ่มขึ้นเฉพาะรอบที่ if เป็น True' }, note: { en: 'The loop runs 10 rounds, but count moves only 6 times: 2, 4, 5, 6, 8, 10.', th: 'ลูปทำงาน 10 รอบ แต่ count ขยับแค่ 6 ครั้ง: 2, 4, 5, 6, 8, 10' } },
        { id: 'b', text: { en: '10 is counted twice, because it passes both tests.', th: 'นับ 10 ไป 2 ครั้ง เพราะผ่านทั้งสองเงื่อนไข' }, note: { en: 'Watch count in the round with n = 10: how many times does the line under the if run in that one round?', th: 'ดูค่า count ในรอบที่ n = 10: บรรทัดใต้ if ทำงานกี่ครั้งในรอบนั้น' } },
        { id: 'c', text: { en: 'With or, a number counts when at least one of the two tests is True.', th: 'ถ้าใช้ or จำนวนไหนผ่านเงื่อนไขอย่างน้อย 1 ข้อ ก็นับจำนวนนั้น' }, note: { en: '5 counts because n % 5 == 0 is True for it, and 4 counts because n % 2 == 0 is True for it.', th: 'นับ 5 เพราะ n % 5 == 0 เป็น True และนับ 4 เพราะ n % 2 == 0 เป็น True' } },
        { id: 'd', text: { en: 'The loop runs 6 rounds.', th: 'ลูปทำงาน 6 รอบ' }, note: { en: 'n goes from 1 to 10, so there are 10 rounds; 6 is how many matched.', th: 'n วิ่งจาก 1 ถึง 10 จึงมี 10 รอบ ส่วน 6 คือจำนวนที่ตรงเงื่อนไข' } },
      ] },
    },
    {
      id: 'andor', phase: 'practise', program: 'andor', points: 2,
      prompt: {
        en: 'Work out what shows on the screen.\nThis time the if uses and.\nPick 1 card, then press \'Check\'.\nYou\'ll learn: how and changes which rounds are counted.',
        th: 'ลองคิดว่าจอจะขึ้นอะไร\nรอบนี้ if ใช้ and\n{learner} เลือก 1 การ์ด แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: and ทำให้รอบที่นับเปลี่ยนไปอย่างไร',
      },
      hint: {
        en: 'and needs both tests True in the same round.',
        th: 'and ต้องเป็น True ทั้งสองข้อในรอบเดียวกัน',
        math: [{ en: 'n % 2 == 0 and n % 3 == 0 ⇔ 6 goes into n', th: 'n % 2 == 0 and n % 3 == 0 ⇔ 6 หาร n ลงตัว' }],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '3', th: '3' }, note: { en: 'and needs both: n must be even and a multiple of 3, so only 6, 12 and 18 count.', th: 'and ต้องจริงทั้งสองข้อ n ต้องเป็นเลขคู่และหาร 3 ลงตัว จึงนับได้แค่ 6, 12 และ 18' } },
        { id: 'b', text: { en: '6', th: '6' }, note: { en: '6 is the first number that passes, not how many pass.', th: '6 คือจำนวนแรกที่ผ่าน ไม่ใช่จำนวนที่ผ่านทั้งหมด' } },
        { id: 'c', text: { en: '10', th: '10' }, note: { en: '10 is how many even numbers there are from 1 to 20 (the first test only). The second test removes most of them.', th: '10 คือจำนวนเลขคู่ตั้งแต่ 1 ถึง 20 แต่เงื่อนไขที่สองตัดออกไปเกือบหมด' } },
        { id: 'd', text: { en: '13', th: '13' }, note: { en: 'That is the or version: it counts n that pass at least one test. and needs both.', th: 'นั่นคือผลของ or ที่นับเมื่อผ่านอย่างน้อยหนึ่งข้อ แต่ and ต้องผ่านทั้งสองข้อ' } },
      ] },
    },
    {
      id: 'down', phase: 'learn', program: 'down', runner: 'down', points: 2,
      prompt: {
        en: '1) Press \'Next line\' to the end. Watch which values of a reach the if.\n2) Tick every true sentence (there may be more than one), then press \'Check\'.\nYou\'ll learn: which values reach the if in a loop that counts down.',
        th: '1) กด \'บรรทัดถัดไป\' จนจบ ดูว่าค่า a ไหนบ้างที่ไปถึง if\n2) {learner} ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ค่าไหนบ้างที่ไปถึง if ในลูปที่นับถอยหลัง',
      },
      hint: {
        en: 'Watch which values of a reach the if, and which value stops the loop.',
        th: 'ดูว่าค่า a ไหนบ้างที่ไปถึง if และค่าไหนทำให้ลูปหยุด',
        math: [{ en: 'a > 0 is checked before every round: a = 1 → ?, a = 0 → ?', th: 'ตรวจ a > 0 ก่อนทุกรอบ: a = 1 → ?, a = 0 → ?' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'Counting down from 20 finds the same matches as counting up from 1 to 20.', th: 'การนับถอยหลังจาก 20 เจอตัวที่ตรงเงื่อนไขชุดเดียวกับการนับขึ้นจาก 1 ถึง 20' }, note: { en: 'Both visit 1 to 20, and the order does not change which numbers pass.', th: 'ทั้งสองแบบไปครบ 1 ถึง 20 ลำดับไม่ได้เปลี่ยนว่าจำนวนไหนผ่าน' } },
        { id: 'b', text: { en: 'The loop stops when a is 1.', th: 'ลูปหยุดตอน a เป็น 1' }, note: { en: 'The round with a = 1 still runs, because 1 > 0 is True. Watch what a becomes next.', th: 'รอบที่ a = 1 ยังทำงาน เพราะ 1 > 0 เป็น True ลองดูว่าหลังจากนั้น a เป็นเท่าไร' } },
        { id: 'c', text: { en: '0 is counted, because 0 % 6 == 0.', th: 'นับ 0 ด้วย เพราะ 0 % 6 == 0' }, note: { en: 'The check a > 0 comes before the if. Does the if ever get a turn with that value?', th: 'การตรวจ a > 0 มาก่อน if ลองดูว่า if เคยได้ตรวจค่านั้นไหม' } },
        { id: 'd', text: { en: 'After the loop, a is 0.', th: 'หลังลูปจบ a เป็น 0' }, note: { en: '0 is the first value that makes a > 0 False.', th: '0 คือค่าแรกที่ทำให้ a > 0 เป็น False' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: {
        en: 'Pick the sign that makes the screen show 5.\nOne sign is missing on line 3 (the ____).\nPress \'Check\'. If it is not right, you will see what that sign really does, and you can try another.\nYou\'ll learn: how the sign in the while question sets the last round.',
        th: 'เลือกเครื่องหมายที่ทำให้จอขึ้น 5\nบรรทัด 3 มีเครื่องหมายหายไป 1 ตัว (ตรง ____)\n{learner} กด \'ตรวจคำตอบ\' ถ้ายังไม่ใช่ จะได้เห็นว่าเครื่องหมายนั้นทำให้เกิดอะไร แล้วลองตัวอื่นได้\nสิ่งที่จะได้เรียนรู้: เครื่องหมายในคำถามของ while กำหนดรอบสุดท้ายอย่างไร',
      },
      hint: {
        en: 'Is the last number, 35, one of the matches? Which sign lets n = 35 in?',
        th: 'จำนวนสุดท้ายคือ 35 แล้ว 35 ตรงเงื่อนไขไหม เครื่องหมายไหนให้ n = 35 ผ่านเข้าไป',
        math: [{ en: 'is 35 < 35 True or False? and 35 <= 35?', th: '35 < 35 เป็น True หรือ False แล้ว 35 <= 35 ล่ะ' }],
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'lt', text: { en: '<', th: '<' }, note: { en: '35 < 35 is False, so 35 is never checked.', th: '35 < 35 เป็น False จึงไม่เคยตรวจ 35' } },
        { id: 'le', text: { en: '<=', th: '<=' }, note: { en: '35 <= 35 is True, so 35 is checked too: 7, 14, 21, 28, 35.', th: '35 <= 35 เป็น True จึงตรวจ 35 ด้วย: 7, 14, 21, 28, 35' } },
        { id: 'gt', text: { en: '>', th: '>' }, note: { en: '7 > 35 is False at the first check, so no round runs.', th: '7 > 35 เป็น False ตั้งแต่การตรวจครั้งแรก จึงไม่มีรอบไหนทำงาน' } },
      ] },
    },
    {
      id: 'q53', phase: 'practise', program: 'q53', points: 2,
      source: { en: 'POSN camp 1 selection test 2569, question 53: the code (spacing as printed, except one stray space before print, removed so that Python can run it) and the 4 choices as printed.', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 53: โค้ด (เว้นวรรคตามที่พิมพ์ ยกเว้นช่องว่าง 1 ช่องหน้า print ที่ตัดออกเพื่อให้ Python รันได้) และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ' },
      prompt: {
        en: 'Work out what shows on the screen.\nThis question comes from a real POSN paper. n goes from 55 to 80, and count goes up when n is even or a multiple of 7.\nPick 1 card, then press \'Check\'.\nYou\'ll learn: to count with or in a loop from a real exam.',
        th: 'ลองคิดว่าจอจะขึ้นอะไร\nโจทย์นี้มาจากข้อสอบ สอวน. จริง n วิ่งจาก 55 ถึง 80 และ count เพิ่มเมื่อ n เป็นเลขคู่ หรือหาร 7 ลงตัว\n{learner} เลือก 1 การ์ด แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: นับด้วย or ในลูปจากข้อสอบจริง',
      },
      hint: {
        en: 'Count the even numbers first, then add the multiples of 7 that are odd.',
        th: 'นับเลขคู่ก่อน แล้วบวกจำนวนที่หาร 7 ลงตัวแต่เป็นเลขคี่',
        math: [
          { en: 'even numbers from 56 to 80: (80 − 56) ÷ 2 + 1', th: 'เลขคู่ตั้งแต่ 56 ถึง 80: (80 − 56) ÷ 2 + 1' },
          { en: 'a number that passes both tests is counted once', th: 'จำนวนที่ผ่านทั้งสองข้อ นับแค่ครั้งเดียว' },
        ],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '14', th: '14' }, note: { en: 'That is what while n < 80 would give. Look at the sign again: is the last n checked too?', th: 'นั่นคือผลของ while n < 80 ลองดูเครื่องหมายอีกครั้ง: Python ตรวจ n ตัวสุดท้ายด้วยไหม' } },
        { id: 'b', text: { en: '15', th: '15' }, note: { en: '13 even numbers from 56 to 80, plus the odd multiples of 7, 63 and 77: 13 + 2 = 15. 56 and 70 pass both tests but are counted once.', th: 'เลขคู่ตั้งแต่ 56 ถึง 80 มี 13 ตัว บวกจำนวนคี่ที่หาร 7 ลงตัวคือ 63 และ 77 ได้ 13 + 2 = 15 ส่วน 56 กับ 70 ผ่านทั้งสองข้อแต่นับแค่ครั้งเดียว' } },
        { id: 'c', text: { en: '16', th: '16' }, note: { en: 'One too many. Check the two ends of the range, and count each number at most once.', th: 'เกินมา 1 ลองตรวจจำนวนที่ขอบทั้งสองข้าง และนับแต่ละจำนวนไม่เกินครั้งเดียว' } },
        { id: 'd', text: { en: '17', th: '17' }, note: { en: 'That counts some numbers twice, once for each test. or counts a number once, even when both tests pass.', th: 'แบบนี้นับบางจำนวนซ้ำ ข้อละครั้ง แต่ or นับแต่ละจำนวนครั้งเดียว แม้จะผ่านทั้งสองข้อ' } },
      ] },
    },
    {
      id: 'fix', phase: 'fix', points: 5,
      prompt: {
        en: 'Fix this program so Nana can count the right tags. The program in the editor has more than one bug.\nPong reads the tags 1 to n, and Nana counts the tags divisible by 3 or by 4.\nRead: n (a whole number, at least 1).\nPrint: the count.\nExample: we enter 10, so the screen should show 5.\nPress \'Run\' to see what happens now, then fix the bugs.\nPress \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to fix a counting loop with an if inside.',
        th: 'แก้โปรแกรมนี้ให้นานานับป้ายได้ถูก โปรแกรมในช่องโค้ดมีบั๊ก (bug: จุดที่ผิดในโปรแกรม) มากกว่า 1 ที่\nป๋องอ่านป้ายหมายเลข 1 ถึง n นานานับป้ายที่หาร 3 ลงตัว หรือหาร 4 ลงตัว\nรับค่า: n (เลขจำนวนเต็ม อย่างน้อย 1)\nแสดงผล: ให้จอขึ้นจำนวนที่นับได้\nตัวอย่าง: เราป้อน 10 จอจึงควรขึ้น 5\n{learner} กด \'รัน\' ดูก่อนว่าตอนนี้เกิดอะไรขึ้น แล้วแก้บั๊กให้ครบ\nกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: แก้ลูปนับเลขที่มี if อยู่ข้างใน',
      },
      hint: {
        en: 'Press \'Run\' with 10: the board shows 1, not 5. Ask two questions: what should the board show before any tag is read, and must a tag pass both tests or just one?',
        th: 'กด \'รัน\' ด้วย 10 กระดานขึ้น 1 ไม่ใช่ 5 ลองถามสองข้อ: ก่อนอ่านป้ายใบแรก กระดานควรเป็นเท่าไร และป้ายต้องผ่านทั้งสองข้อ หรือผ่านข้อเดียวก็พอ',
        math: [
          { en: 'a counter starts at 0: nothing counted yet', th: 'ตัวนับเริ่มที่ 0 เพราะยังไม่ได้นับอะไร' },
          { en: 'divisible by 3 or by 4 → or', th: 'หาร 3 ลงตัว หรือหาร 4 ลงตัว → or' },
        ],
      },
      ask: { kind: 'code', mode: 'fix', showHow: 'partial',
        starter: 'n = int(input())\nt = 1\ncount = 1\nwhile t <= n:\n    if t % 3 == 0 and t % 4 == 0:\n        count = count + 1\n    t = t + 1\nprint(count)\n',
        visibleCases: [{ id: 'case-1', input: ['10'], expected: ['5'] }], skeleton: 'n = int(input())\nt = 1\n# check: how many tags has Pong counted before the first one?\ncount = ___\nwhile t <= n:\n    # check: should a tag pass both tests, or one of them?\n    if t % 3 == 0 ___ t % 4 == 0:\n        count = count + 1\n    t = t + 1\nprint(count)\n', skeletonTh: 'n = int(input())\nt = 1\n# ตรวจดู: ก่อนเจอป้ายแรก ป๋องนับไปแล้วกี่ป้าย\ncount = ___\nwhile t <= n:\n    # ตรวจดู: ป้ายต้องผ่านทั้งสองข้อ หรือผ่านข้อใดข้อหนึ่งก็พอ\n    if t % 3 == 0 ___ t % 4 == 0:\n        count = count + 1\n    t = t + 1\nprint(count)\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: {
        en: 'Write a program that counts the numbers from a to b that are divisible by 3 or by 5. The editor already has 3 comment lines (they start with #) that list the steps.\nRead: a, then b (whole numbers).\nWork out: if a is bigger than b, there are no numbers to count.\nPrint: the count.\nExample: we enter 1 and then 15, so the screen should show 7.\nPress \'Run\' to try it.\nPress \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to count the numbers in a range that pass an or test.',
        th: 'เขียนโปรแกรมนับจำนวนตั้งแต่ a ถึง b ที่หาร 3 ลงตัว หรือหาร 5 ลงตัว ในช่องโค้ดมีบรรทัดที่ขึ้นต้นด้วย # บอกขั้นตอนไว้ 3 ขั้น\nรับค่า: a แล้วตามด้วย b (เลขจำนวนเต็ม)\nคำนวณ: ถ้า a มากกว่า b ก็ไม่มีจำนวนให้นับ\nแสดงผล: ให้จอขึ้นจำนวนที่นับได้\nตัวอย่าง: เราป้อน 1 แล้วตามด้วย 15 จอจึงควรขึ้น 7\n{learner} กด \'รัน\' เพื่อลองดู\nกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: นับจำนวนในช่วงที่ผ่านเงื่อนไขแบบ or',
      },
      hint: {
        en: 'Start the counter at 0 before the loop. Visit every number from a to b, and count it when at least one test is True.',
        th: 'เริ่มตัวนับที่ 0 ก่อนลูป ไปทีละจำนวนตั้งแต่ a ถึง b และนับเมื่อมีอย่างน้อยหนึ่งเงื่อนไขเป็น True',
        math: [
          { en: 'from a to b → keep going while a <= b', th: 'ตั้งแต่ a ถึง b → ทำซ้ำต่อไปถ้า a <= b ยังเป็น True' },
          { en: 'divisible by 3 → a % 3 == 0', th: 'หาร 3 ลงตัว → a % 3 == 0' },
          { en: 'print after the loop', th: 'print หลังลูป' },
        ],
      },
      ask: { kind: 'code', mode: 'write', showHow: 'partial',
        starter: '# 1. Read a, then b (whole numbers)\n\n# 2. Go through every number from a to b, and count the ones divisible by 3 or by 5\n\n# 3. Print the count\n',
        visibleCases: [{ id: 'case-1', input: ['1', '15'], expected: ['7'] }], skeleton: '# 1. Read a, then b\na = int(input())\nb = int(input())\ncount = 0\n# 2. One round for each number from a to b\nwhile a ___ b:\n    if a % 3 == 0 ___ a % 5 == 0:\n        count = ___\n    a = a + 1\n# 3. After the loop: the count\nprint(count)\n', skeletonTh: '# 1. รับค่า a แล้วตามด้วย b\na = int(input())\nb = int(input())\ncount = 0\n# 2. วนหนึ่งรอบต่อหนึ่งจำนวน ตั้งแต่ a ถึง b\nwhile a ___ b:\n    if a % 3 == 0 ___ a % 5 == 0:\n        count = ___\n    a = a + 1\n# 3. หลังลูป: จำนวนที่นับได้\nprint(count)\n' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2568, question 39: the code (spacing as printed) and the 4 choices as printed.', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2568 ข้อ 39: โค้ด (เว้นวรรคตามที่พิมพ์) และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ' },
      prompt: {
        en: 'Work out what shows on the screen.\nThis challenge comes from a real POSN paper. A starts at 50 and goes down by 1 each round, and x counts the A that pass the if.\nPick 1 card, then press \'Check\'. Stuck? Open \'Hint 1\' below.\nYou\'ll learn: to follow a counter in a loop that counts down, from a real exam.',
        th: 'ลองคิดว่าจอจะขึ้นอะไร\nโจทย์ท้าทายนี้มาจากข้อสอบ สอวน. จริง A เริ่มที่ 50 แล้วลดลงทีละ 1 ทุกรอบ ส่วน x นับค่า A ที่ผ่าน if\n{learner} เลือก 1 การ์ด แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย\nสิ่งที่จะได้เรียนรู้: ไล่ตัวนับในลูปนับถอยหลังจากข้อสอบจริง',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '8', th: '8' }, note: { en: 'Too few. With or, a number counts when it passes either test, so count both kinds of match.', th: 'น้อยเกินไป เมื่อใช้ or จำนวนไหนผ่านข้อใดข้อหนึ่งก็นับแล้ว จึงต้องนับตัวที่ตรงทั้งสองแบบ' } },
        { id: 'b', text: { en: '10', th: '10' }, note: { en: 'One is missing. Check the numbers near both ends of the range, for both tests.', th: 'ขาดไป 1 ลองตรวจจำนวนที่อยู่ใกล้ขอบทั้งสองข้างของช่วง ทั้งสองเงื่อนไข' } },
        { id: 'c', text: { en: '11', th: '11' }, note: { en: '7 multiples of 7 (49, 42, 35, 28, 21, 14, 7) plus 4 multiples of 11 (44, 33, 22, 11). None is in both lists (77 is the first), so x = 7 + 4 = 11.', th: 'หาร 7 ลงตัว 7 ตัว (49, 42, 35, 28, 21, 14, 7) บวกหาร 11 ลงตัว 4 ตัว (44, 33, 22, 11) ไม่มีตัวไหนอยู่ทั้งสองชุด (77 คือตัวแรก) x จึงเป็น 7 + 4 = 11' } },
        { id: 'd', text: { en: '15', th: '15' }, note: { en: 'Too many. A < 100 is always True here, because A starts at 50 and only goes down, so only 50 down to 1 are checked.', th: 'มากเกินไป A < 100 เป็น True ตลอด เพราะ A เริ่มที่ 50 และลดลงอย่างเดียว จึงตรวจแค่ 50 ลงไปถึง 1' } },
      ] },
    },
  ],
  hints: [
    { en: 'A visits 50, 49, …, 1. Count the multiples of 7 and the multiples of 11 among them.', th: 'A ไล่จาก 50, 49, …, 1 ให้นับจำนวนที่หาร 7 ลงตัว และจำนวนที่หาร 11 ลงตัวในช่วงนี้',
      math: [
        { en: 'multiples of 7: 7, 14, 21, …', th: 'จำนวนที่หาร 7 ลงตัว: 7, 14, 21, …' },
        { en: 'multiples of 11: 11, 22, …', th: 'จำนวนที่หาร 11 ลงตัว: 11, 22, …' },
        { en: 'a number in both lists is a multiple of 7 × 11', th: 'จำนวนที่อยู่ทั้งสองชุดต้องหาร 7 × 11 ลงตัว' },
      ] },
    { en: 'List by list:', th: 'คิดทีละชุด:',
      math: [
        { en: '7: 49, 42, 35, 28, 21, 14, 7 → 7 numbers', th: '7: 49, 42, 35, 28, 21, 14, 7 → 7 ตัว' },
        { en: '11: 44, 33, 22, 11 → 4 numbers', th: '11: 44, 33, 22, 11 → 4 ตัว' },
        { en: 'no number is in both lists → x = 7 + 4 = 11', th: 'ไม่มีจำนวนไหนอยู่ทั้งสองชุด → x = 7 + 4 = 11' },
        { en: 'A = 0: 0 > 0 is False, so the loop stops → print(x) shows 11. Answer: C (ค)', th: 'A = 0: 0 > 0 เป็น False ลูปจึงหยุด → จอขึ้น 11 (ข้อ ค)' },
      ] },
  ],
  recap: {
    en: 'A counter for matches starts at 0 before the loop and goes up inside an if. The loop visits every number, but the counter moves only when the if is True. With or, a number counts when at least one test passes, and it counts only once. Counting down visits the same numbers. \'Check\' only looks at the screen, so a maths formula could print the same count. But this lesson is about the loop, because a loop works for any rule.',
    th: 'ตัวนับจำนวนที่ตรงเงื่อนไขเริ่มที่ 0 ก่อนลูป และเพิ่มขึ้นใน if ลูปไปครบทุกจำนวน แต่ตัวนับเพิ่มเฉพาะตอนที่ if เป็น True ถ้าใช้ or จำนวนไหนผ่านอย่างน้อย 1 ข้อก็นับ และนับแค่ครั้งเดียว นับถอยหลังก็ไปครบจำนวนชุดเดียวกัน ปุ่ม \'ตรวจคำตอบ\' ดูแค่สิ่งที่ขึ้นบนจอ ใช้สูตรคณิตก็อาจได้คำตอบเท่ากัน แต่บทนี้ฝึกลูป เพราะลูปใช้ได้กับทุกกฎ',
  },
  notePrompt: { en: 'How do you make sure no number is counted twice and none at the ends is missed?', th: 'ตรวจอย่างไรว่าไม่ได้นับจำนวนไหนซ้ำ และไม่ได้ลืมจำนวนที่ขอบ' },
  trap: {
    line: 3, code: 'while A > 0 and A < 100:', habit: null,
    trap: { en: 'Reading A < 100 as the range, as if the numbers up to 99 were checked, or counting A = 0 as a multiple.', th: 'อ่าน A < 100 เป็นช่วงที่ตรวจ เหมือนตรวจไปถึง 99 หรือนับ A = 0 เป็นจำนวนที่หารลงตัวด้วย' },
    rule: { en: 'A starts at 50 and only goes down, so A < 100 is always True, and A > 0 stops the loop before 0. The numbers checked are 50 down to 1.', th: 'A เริ่มที่ 50 และลดลงอย่างเดียว A < 100 จึงเป็น True ตลอด และ A > 0 หยุดลูปก่อนถึง 0 Python จึงตรวจแค่ 50 ลงไปถึง 1' },
  },
};
