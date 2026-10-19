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
    en: 'Census day at the Ranger Station. The animals file past one tag number at a time. Pong reads each tag, and Nana\'s tally board clicks up only when the tag matches today\'s rule. The board starts at 0, because nothing has been counted yet.',
    th: 'วันนับสำมะโนที่สถานีเรนเจอร์ สัตว์เดินผ่านทีละตัวตามหมายเลขป้าย ป๋องอ่านป้ายทีละใบ กระดานนับของนานาจะเพิ่มขึ้นก็ต่อเมื่อป้ายตรงกับกฎของวันนี้ กระดานเริ่มที่ 0 เพราะยังไม่ได้นับอะไรเลย',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: {
        en: 'A counter that moves only sometimes. The loop visits every n, but count goes up only when the if is True. What shows on the screen? Pick 1, then press \'Check\'. Just guess, this one has no points.',
        th: 'ตัวนับที่ขยับเป็นบางรอบ ลูปไปครบทุกค่าของ n แต่ count จะเพิ่มเฉพาะรอบที่ if เป็น True จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ทายได้เลย ข้อนี้ไม่คิดคะแนน',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '1', th: '1' }, note: { en: 'That is what while n < 6 would give. With <=, the round with n = 6 runs, and 6 % 3 == 0.', th: 'นั่นคือผลของ while n < 6 แต่ <= ให้รอบที่ n = 6 ทำงานด้วย และ 6 % 3 == 0' } },
        { id: 'b', text: { en: '2', th: '2' }, note: { en: 'n runs from 1 to 6. Only 3 and 6 pass n % 3 == 0, so count goes up twice.', th: 'n วิ่งจาก 1 ถึง 6 มีแค่ 3 กับ 6 ที่ n % 3 == 0 count จึงเพิ่มขึ้น 2 ครั้ง' } },
        { id: 'c', text: { en: '3', th: '3' }, note: { en: '3 is the number in the test, not how many numbers passed it.', th: '3 คือเลขในเงื่อนไข ไม่ใช่จำนวนที่ผ่านเงื่อนไข' } },
        { id: 'd', text: { en: '6', th: '6' }, note: { en: '6 is the number of rounds. count goes up only in the rounds where the if is True.', th: '6 คือจำนวนรอบ แต่ count เพิ่มเฉพาะรอบที่ if เป็น True' } },
      ] },
    },
    {
      id: 'rounds', phase: 'learn', program: 'rounds', runner: 'rounds', points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch count after every if. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ ดูค่า count หลัง if ทุกครั้ง 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Say True or False for the if in every round, and count only the Trues.',
        th: 'บอกว่า if เป็น True หรือ False ในทุกรอบ แล้วนับเฉพาะรอบที่เป็น True',
        math: [{ en: 'n = 10: n % 2 == 0 is True, n % 5 == 0 is True → True or True = ?', th: 'n = 10: n % 2 == 0 เป็น True และ n % 5 == 0 เป็น True → True or True = ?' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'count goes up only in the rounds where the if is True.', th: 'count เพิ่มขึ้นเฉพาะรอบที่ if เป็น True' }, note: { en: 'The loop runs 10 rounds (a version that counts every round prints 10), but count moves 6 times: 2, 4, 5, 6, 8, 10.', th: 'ลูปทำงาน 10 รอบ แต่ count ขยับแค่ 6 ครั้ง: 2, 4, 5, 6, 8, 10' } },
        { id: 'b', text: { en: '10 is counted twice, because it passes both tests.', th: '10 ถูกนับ 2 ครั้ง เพราะผ่านทั้งสองเงื่อนไข' }, note: { en: 'or asks one question: is at least one test True? For 10 the answer is yes, once, so count goes up by 1.', th: 'or ถามคำถามเดียวว่ามีอย่างน้อยหนึ่งเงื่อนไขที่เป็น True ไหม สำหรับ 10 คำตอบคือใช่ ครั้งเดียว count จึงเพิ่มแค่ 1' } },
        { id: 'c', text: { en: 'With or, a number is counted when at least one of the two tests is True.', th: 'เมื่อใช้ or จำนวนจะถูกนับถ้ามีอย่างน้อยหนึ่งเงื่อนไขเป็น True' }, note: { en: '5 is counted for % 5, and 4 for % 2.', th: '5 ถูกนับเพราะ % 5 ส่วน 4 ถูกนับเพราะ % 2' } },
        { id: 'd', text: { en: 'The loop runs 6 rounds.', th: 'ลูปทำงาน 6 รอบ' }, note: { en: 'n goes from 1 to 10, so there are 10 rounds; 6 is how many matched.', th: 'n วิ่งจาก 1 ถึง 10 จึงมี 10 รอบ ส่วน 6 คือจำนวนที่ตรงเงื่อนไข' } },
      ] },
    },
    {
      id: 'andor', phase: 'practise', program: 'andor', points: 2,
      prompt: {
        en: 'This time the if uses and. What shows on the screen? Pick 1, then press \'Check\'.',
        th: 'รอบนี้ if ใช้ and จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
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
        en: '1) Press \'Next line\' to the end. Watch which values of a reach the if. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนจบ ดูว่าค่า a ไหนบ้างที่ไปถึง if 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Watch which values of a reach the if, and which value stops the loop.',
        th: 'ดูว่าค่า a ไหนบ้างที่ไปถึง if และค่าไหนทำให้ลูปหยุด',
        math: [{ en: 'a > 0 is checked before every round: a = 1 → ?, a = 0 → ?', th: 'ตรวจ a > 0 ก่อนทุกรอบ: a = 1 → ?, a = 0 → ?' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'Counting down from 20 finds the same matches as counting up from 1 to 20.', th: 'การนับถอยหลังจาก 20 เจอตัวที่ตรงเงื่อนไขชุดเดียวกับการนับขึ้นจาก 1 ถึง 20' }, note: { en: 'Both visit 1 to 20, and the order does not change which numbers pass. The counting-up version also counts 3 (there a ends at 21).', th: 'ทั้งสองแบบไปครบ 1 ถึง 20 ลำดับไม่ได้เปลี่ยนว่าจำนวนไหนผ่าน' } },
        { id: 'b', text: { en: 'The loop stops when a is 1.', th: 'ลูปหยุดตอน a เป็น 1' }, note: { en: 'The round with a = 1 runs (1 > 0 is True). Then a becomes 0, and 0 > 0 is False.', th: 'รอบที่ a = 1 ยังทำงาน (1 > 0 เป็น True) แล้ว a กลายเป็น 0 และ 0 > 0 เป็น False' } },
        { id: 'c', text: { en: '0 is counted, because 0 % 6 == 0.', th: '0 ถูกนับด้วย เพราะ 0 % 6 == 0' }, note: { en: 'When a is 0 the loop has already stopped, so the if never sees 0.', th: 'ตอน a เป็น 0 ลูปหยุดไปแล้ว if จึงไม่เคยเห็น 0' } },
        { id: 'd', text: { en: 'After the loop, a is 0.', th: 'หลังลูปจบ a เป็น 0' }, note: { en: '0 is the first value that makes a > 0 False.', th: '0 คือค่าแรกที่ทำให้ a > 0 เป็น False' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: {
        en: 'One sign is missing on line 3 (the ____). Pick the sign that makes the screen show 5, then press \'Check\'. If it is not right, you will see what that sign really does, and you can try another.',
        th: 'บรรทัด 3 มีเครื่องหมายหายไป 1 ตัว (ตรง ____) {learner} เลือกเครื่องหมายที่ทำให้จอขึ้น 5 แล้วกด \'ตรวจคำตอบ\' ถ้ายังไม่ใช่ จะได้เห็นว่าเครื่องหมายนั้นทำให้เกิดอะไร แล้วลองตัวอื่นได้',
      },
      hint: {
        en: 'Is the last number, 35, one of the matches? Which sign lets n = 35 in?',
        th: '35 ซึ่งเป็นจำนวนสุดท้ายตรงเงื่อนไขไหม เครื่องหมายไหนให้ n = 35 ผ่านเข้าไป',
        math: [{ en: '< leaves 35 out; <= lets 35 in', th: '< ไม่รวม 35 ส่วน <= รวม 35 ด้วย' }],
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
        en: 'From a real POSN paper: n goes from 55 to 80, and count goes up when n is even or a multiple of 7. What shows on the screen? Pick 1, then press \'Check\'.',
        th: 'จากข้อสอบ สอวน. จริง: n วิ่งจาก 55 ถึง 80 และ count เพิ่มเมื่อ n เป็นเลขคู่ หรือหาร 7 ลงตัว จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Count the even numbers first, then add the multiples of 7 that are odd.',
        th: 'นับเลขคู่ก่อน แล้วบวกจำนวนที่หาร 7 ลงตัวแต่เป็นเลขคี่',
        math: [
          { en: 'even numbers from 56 to 80: (80 − 56) ÷ 2 + 1', th: 'เลขคู่ตั้งแต่ 56 ถึง 80: (80 − 56) ÷ 2 + 1' },
          { en: 'a number that passes both tests is counted once', th: 'จำนวนที่ผ่านทั้งสองข้อถูกนับครั้งเดียว' },
        ],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '14', th: '14' }, note: { en: 'That is what while n < 80 would give: 80 is even, and <= lets it in.', th: 'นั่นคือผลของ while n < 80 แต่ 80 เป็นเลขคู่ และ <= ให้ 80 ผ่านเข้าไปด้วย' } },
        { id: 'b', text: { en: '15', th: '15' }, note: { en: '13 even numbers from 56 to 80, plus the odd multiples of 7, 63 and 77: 13 + 2 = 15. 56 and 70 pass both tests but are counted once.', th: 'เลขคู่ตั้งแต่ 56 ถึง 80 มี 13 ตัว บวกจำนวนคี่ที่หาร 7 ลงตัวคือ 63 และ 77 ได้ 13 + 2 = 15 ส่วน 56 กับ 70 ผ่านทั้งสองข้อแต่ถูกนับครั้งเดียว' } },
        { id: 'c', text: { en: '16', th: '16' }, note: { en: 'One too many. Check the ends: 55 is odd and not a multiple of 7, and 80 is even and is counted once.', th: 'เกินมา 1 ลองตรวจที่ขอบ: 55 เป็นเลขคี่และหาร 7 ไม่ลงตัว ส่วน 80 เป็นเลขคู่และถูกนับครั้งเดียว' } },
        { id: 'd', text: { en: '17', th: '17' }, note: { en: '17 counts 56 and 70 twice (13 evens + 4 multiples of 7). or counts a number once, even when both tests pass.', th: '17 คือการนับ 56 กับ 70 ซ้ำ (เลขคู่ 13 ตัว + จำนวนที่หาร 7 ลงตัว 4 ตัว) แต่ or นับแต่ละจำนวนครั้งเดียว แม้จะผ่านทั้งสองข้อ' } },
      ] },
    },
    {
      id: 'fix', phase: 'fix', points: 5,
      prompt: {
        en: 'Pong reads the tags 1 to n, and Nana counts the tags divisible by 3 or by 4. Read n (a whole number, at least 1). Print the count. In the example we enter 10, so the screen should show 5. Press \'Run\' first, fix the bugs, then press \'Check\'. Careful: there is more than one bug.',
        th: 'ป๋องอ่านป้ายหมายเลข 1 ถึง n นานานับป้ายที่หาร 3 ลงตัว หรือหาร 4 ลงตัว รับค่า n (เลขจำนวนเต็ม อย่างน้อย 1) แล้วพิมพ์จำนวนที่นับได้ ในตัวอย่าง ป้อน 10 จอจึงควรขึ้น 5 {learner} กด \'รัน\' ดูก่อน แก้บั๊กให้ถูก แล้วกด \'ตรวจคำตอบ\' ระวังนะ บั๊กมีมากกว่า 1 ที่',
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
        en: 'Write a program. Read a, then b (whole numbers). Count the numbers from a to b that are divisible by 3 or by 5, and print the count. If a is bigger than b, there are no numbers to count. In the example we enter 1 and then 15, so the screen should show 7. Press \'Run\' to try it, then press \'Check\'.',
        th: '{learner} ช่วยเขียนโปรแกรม รับค่า a แล้วตามด้วย b (เลขจำนวนเต็ม) นับจำนวนตั้งแต่ a ถึง b ที่หาร 3 ลงตัว หรือหาร 5 ลงตัว แล้วพิมพ์จำนวนที่นับได้ ถ้า a มากกว่า b ก็ไม่มีจำนวนให้นับ ในตัวอย่าง ป้อน 1 แล้วตามด้วย 15 จอควรขึ้น 7 กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Start the counter at 0 before the loop. Visit every number from a to b, and count it when at least one test is True.',
        th: 'เริ่มตัวนับที่ 0 ก่อนลูป ไปทีละจำนวนตั้งแต่ a ถึง b และนับเมื่อมีอย่างน้อยหนึ่งเงื่อนไขเป็น True',
        math: [
          { en: 'from a to b → keep going while a <= b', th: 'ตั้งแต่ a ถึง b → ทำต่อไปตราบที่ a <= b' },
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
        en: 'Challenge from a real POSN paper! A starts at 50 and goes down by 1 each round, and x counts the A that pass the if. What shows on the screen? Pick 1 card, then press \'Check\'. Stuck? Open \'Hint 1\' below.',
        th: 'โจทย์ท้าทายจากข้อสอบ สอวน. จริง! A เริ่มที่ 50 แล้วลดลงทีละ 1 ทุกรอบ ส่วน x นับค่า A ที่ผ่าน if จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '8', th: '8' }, note: { en: 'Too few. Count both lists: the multiples of 7 from 49 down to 7, and the multiples of 11 from 44 down to 11. With or, both lists count.', th: 'น้อยเกินไป ลองนับทั้งสองชุด: จำนวนที่หาร 7 ลงตัวจาก 49 ลงไปถึง 7 และจำนวนที่หาร 11 ลงตัวจาก 44 ลงไปถึง 11 เมื่อใช้ or ทั้งสองชุดถูกนับหมด' } },
        { id: 'b', text: { en: '10', th: '10' }, note: { en: 'One is missing. Check the ends: 49 and 7 are multiples of 7, 44 and 11 are multiples of 11, and A reaches 1 before the loop stops.', th: 'ขาดไป 1 ลองตรวจที่ขอบ: 49 กับ 7 หาร 7 ลงตัว 44 กับ 11 หาร 11 ลงตัว และ A ลงไปถึง 1 ก่อนที่ลูปจะหยุด' } },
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
    en: 'A counter of matches starts at 0 before the loop and goes up inside an if. The loop visits every number; the counter moves only when the if is True. or counts a number when at least one test passes, and counts it once. Counting down visits the same numbers. The checks only look at the screen, so a formula can print the same count, but the loop is the point: it works for any rule.',
    th: 'ตัวนับจำนวนที่ตรงเงื่อนไขเริ่มที่ 0 ก่อนลูป และเพิ่มขึ้นใน if ลูปไปครบทุกจำนวน แต่ตัวนับขยับเฉพาะตอนที่ if เป็น True or นับจำนวนที่ผ่านอย่างน้อยหนึ่งข้อ และนับครั้งเดียว การนับถอยหลังก็ไปครบจำนวนชุดเดียวกัน การตรวจคำตอบดูแค่สิ่งที่ขึ้นบนจอ สูตรคำนวณจึงอาจพิมพ์ค่าเดียวกันได้ แต่หัวใจของบทนี้คือลูป เพราะลูปใช้ได้กับทุกกฎ',
  },
  notePrompt: { en: 'How do you make sure no number is counted twice and none at the ends is missed?', th: 'ตรวจอย่างไรว่าไม่มีจำนวนไหนถูกนับซ้ำ และไม่มีจำนวนที่ขอบหลุดไป' },
  trap: {
    line: 3, code: 'while A > 0 and A < 100:', habit: null,
    trap: { en: 'Reading A < 100 as the range, as if the numbers up to 99 were checked, or counting A = 0 as a multiple.', th: 'อ่าน A < 100 เป็นช่วงที่ตรวจ เหมือนตรวจไปถึง 99 หรือนับ A = 0 เป็นจำนวนที่หารลงตัวด้วย' },
    rule: { en: 'A starts at 50 and only goes down, so A < 100 is always True, and A > 0 stops the loop before 0. The numbers checked are 50 down to 1.', th: 'A เริ่มที่ 50 และลดลงอย่างเดียว A < 100 จึงเป็น True ตลอด และ A > 0 หยุดลูปก่อนถึง 0 จำนวนที่ถูกตรวจคือ 50 ลงไปถึง 1' },
  },
};
