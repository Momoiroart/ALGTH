// PY6 L2: neighbours (module 6, lists; my 24 Oct 15:54 START, built on its recommendation under the Owner's 11:40 rule).
// Our own programs, fix and write code steps (Show me how full: lists are new), and the challenge on POSN camp 1
// selection test 2569 Q42 (its code, spacing as printed, and its 4 choices as printed), recorded with CPython
// (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/posn-py6-l2.json, not here.
import type { PyStepsLesson } from './types.ts';

export const posnPy6L2: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py6-l2', module: 'posn-py-lists', order: 2, time: 25, language: 'python',
  title: { en: 'The tide strip: neighbours', th: 'แถบบันทึกน้ำขึ้นน้ำลง: ค่าที่อยู่ติดกัน' },
  story: {
    en: 'Captain Tao writes the height of the tide every hour on a long paper strip. Pong walks along the strip and looks at each reading next to the one just before it: is it the same, or higher?',
    th: 'กัปตันเต๋าจดความสูงของน้ำทุกชั่วโมงไว้บนแถบกระดาษยาว ป๋องเดินดูไปตามแถบ แล้วเทียบแต่ละค่ากับค่าที่อยู่ก่อนหน้ามัน: เท่ากัน หรือสูงขึ้น',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: {
        en: 'With i = 2, t[i - 1] is the cell just before t[i]. What shows on the screen? Pick 1, then press \'Check\'. Just guess, this one has no points.',
        th: 'เมื่อ i = 2 t[i - 1] คือช่องที่อยู่ก่อน t[i] หนึ่งช่อง จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ทายได้เลย ข้อนี้ไม่คิดคะแนน',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '3 8', th: '3 8' }, note: { en: 'Those are cells 0 and 1. With i = 2, i - 1 is 1, so the first value printed is t[1].', th: 'นั่นคือช่อง 0 กับช่อง 1 เมื่อ i = 2 ค่า i - 1 คือ 1 ค่าแรกที่พิมพ์จึงเป็น t[1]' } },
        { id: 'b', text: { en: '8 6', th: '8 6' }, note: { en: 't[1] is 8 and t[2] is 6: the cell before, then the cell itself.', th: 't[1] คือ 8 และ t[2] คือ 6: ช่องก่อนหน้า แล้วตามด้วยช่องของมันเอง' } },
        { id: 'c', text: { en: '6 1', th: '6 1' }, note: { en: 'That is t[i] and the cell after it. i - 1 looks one cell back, not forward.', th: 'นั่นคือ t[i] กับช่องถัดไป แต่ i - 1 มองย้อนกลับไปหนึ่งช่อง ไม่ได้มองไปข้างหน้า' } },
        { id: 'd', text: { en: '6 8', th: '6 8' }, note: { en: 'print shows the values in the order they are written: t[i - 1] comes first.', th: 'print แสดงค่าตามลำดับที่เขียน: t[i - 1] มาก่อน' } },
      ] },
    },
    {
      id: 'pairs', phase: 'learn', program: 'pairs', runner: 'pairs', points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch which two cells each test compares. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ ดูว่าแต่ละครั้งเทียบช่องไหนกับช่องไหน 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Write the pairs the loop looks at: (t[0], t[1]), (t[1], t[2]) and so on. Which pairs are equal?',
        th: 'เขียนคู่ที่ลูปเทียบ: (t[0], t[1]), (t[1], t[2]) ไปเรื่อย ๆ แล้วดูว่าคู่ไหนเท่ากัน',
        math: [{ en: 'i = 1 … len(t) − 1 → compare t[i − 1] and t[i]', th: 'i = 1 … len(t) − 1 → เทียบ t[i − 1] กับ t[i]' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'i starts at 1, so the first test compares t[1] with t[0].', th: 'i เริ่มที่ 1 การเทียบครั้งแรกจึงเป็น t[1] กับ t[0]' }, note: { en: 'With i = 1, t[i - 1] is t[0]: the first cell is always the left one of a pair.', th: 'เมื่อ i = 1 t[i - 1] คือ t[0]: ช่องแรกจะเป็นตัวซ้ายของคู่เสมอ' } },
        { id: 'b', text: { en: 'The loop also compares t[0] with the cell before it.', th: 'ลูปเทียบ t[0] กับช่องที่อยู่ก่อนมันด้วย' }, note: { en: 'Nothing sits before t[0]. The loop starts at i = 1, so t[0] is only ever the left one of a pair.', th: 'ไม่มีช่องไหนอยู่ก่อน t[0] ลูปเริ่มที่ i = 1 t[0] จึงเป็นได้แค่ตัวซ้ายของคู่' } },
        { id: 'c', text: { en: 'Three 5s side by side make 2 equal neighbour pairs.', th: 'เลข 5 สามตัวที่อยู่ติดกัน ทำให้เกิดคู่ที่อยู่ติดกันและเท่ากัน 2 คู่' }, note: { en: 'The 5s at cells 2, 3, 4 give the pairs (2, 3) and (3, 4).', th: 'เลข 5 ที่ช่อง 2, 3, 4 ให้คู่ (2, 3) และ (3, 4)' } },
        { id: 'd', text: { en: 'c counts how many different values the list holds.', th: 'c นับว่าลิสต์มีค่าที่ต่างกันกี่แบบ' }, note: { en: 'c only grows when a cell equals the cell just before it. Watch c in the boxes.', th: 'c เพิ่มขึ้นเฉพาะเมื่อช่องหนึ่งเท่ากับช่องที่อยู่ก่อนหน้ามัน ลองดู c ในกล่องตัวแปร' } },
      ] },
    },
    {
      id: 'field', phase: 'practise', program: 'field', points: 2,
      prompt: {
        en: 'Now the test is t[i] > t[i - 1]: a reading higher than the one before. What shows on the screen? Pick 1, then press \'Check\'.',
        th: 'รอบนี้เงื่อนไขคือ t[i] > t[i - 1]: ค่าที่สูงกว่าค่าก่อนหน้า จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Write each neighbour pair and mark it "up" or "down".',
        th: 'เขียนคู่ที่อยู่ติดกันทุกคู่ แล้วทำเครื่องหมายว่า "ขึ้น" หรือ "ลง"',
        math: [{ en: '[1, 4, 2, 6, 7, 3] has 5 neighbour pairs', th: '[1, 4, 2, 6, 7, 3] มีคู่ที่อยู่ติดกัน 5 คู่' }],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '2', th: '2' }, note: { en: 'Check every pair from (1, 4) to (7, 3). Count each pair where the right value is bigger.', th: 'ตรวจทุกคู่ตั้งแต่ (1, 4) ถึง (7, 3) นับทุกคู่ที่ค่าทางขวามากกว่า' } },
        { id: 'b', text: { en: '3', th: '3' }, note: { en: 'Rises: 1 to 4, 2 to 6, 6 to 7. That is 3.', th: 'ค่าที่สูงขึ้น: 1 ไป 4, 2 ไป 6, 6 ไป 7 รวม 3 ครั้ง' } },
        { id: 'c', text: { en: '4', th: '4' }, note: { en: 'Pairs where the value falls do not count: 4 to 2 and 7 to 3 go down.', th: 'คู่ที่ค่าลดลงไม่นับ: 4 ไป 2 และ 7 ไป 3 เป็นขาลง' } },
        { id: 'd', text: { en: '5', th: '5' }, note: { en: 'A list of 6 cells has 5 neighbour pairs, but only the pairs that go up count.', th: 'ลิสต์ 6 ช่องมีคู่ที่อยู่ติดกัน 5 คู่ แต่นับเฉพาะคู่ที่เป็นขาขึ้น' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: {
        en: 'One sign is missing on line 5 (the ____). Pick the sign that makes the screen show 2, then press \'Check\'. If it is not right, you will see what that sign really does, and you can try another.',
        th: 'บรรทัด 5 มีเครื่องหมายหายไป 1 ตัว (ตรง ____) {learner} เลือกเครื่องหมายที่ทำให้จอขึ้น 2 แล้วกด \'ตรวจคำตอบ\' ถ้ายังไม่ใช่ จะได้เห็นว่าเครื่องหมายนั้นทำให้เกิดอะไร แล้วลองตัวอื่นได้',
      },
      hint: {
        en: 'For each sign, go through the 5 neighbour pairs and count the ones that pass.',
        th: 'สำหรับแต่ละเครื่องหมาย ไล่ดูคู่ที่อยู่ติดกันทั้ง 5 คู่ แล้วนับคู่ที่ผ่านเงื่อนไข',
        math: [{ en: 'pairs: (5, 5) (5, 3) (3, 3) (3, 3) (3, 8)', th: 'คู่: (5, 5) (5, 3) (3, 3) (3, 3) (3, 8)' }],
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'eq', text: { en: '==', th: '==' }, note: { en: '== counts the pairs that stay the same, the 5s and the 3s.', th: '== นับคู่ที่ค่าเท่าเดิม คือคู่ของเลข 5 และคู่ของเลข 3' } },
        { id: 'ne', text: { en: '!=', th: '!=' }, note: { en: '!= counts every place the value changes: 5 to 3 and 3 to 8, so 2.', th: '!= นับทุกจุดที่ค่าเปลี่ยน: 5 ไป 3 และ 3 ไป 8 จึงได้ 2' } },
        { id: 'gt', text: { en: '>', th: '>' }, note: { en: '> counts only the rises, and only 3 to 8 goes up.', th: '> นับเฉพาะขาขึ้น และมีแค่ 3 ไป 8 ที่สูงขึ้น' } },
      ] },
    },
    {
      id: 'fix', phase: 'fix', points: 5,
      prompt: {
        en: 'Pong types the tide readings on one line, with spaces between. Count how many times a reading is the same as the one just before it, and print the count. In the example we enter 4 4 7 7 7, so the screen should show 3. Press \'Run\' first, fix the bugs, then press \'Check\'. Careful: there is more than one bug.',
        th: 'ป๋องพิมพ์ค่าระดับน้ำไว้ในบรรทัดเดียว คั่นด้วยช่องว่าง นับว่ามีกี่ครั้งที่ค่าหนึ่งเท่ากับค่าที่อยู่ก่อนหน้ามัน แล้วพิมพ์จำนวนครั้ง ในตัวอย่าง ป้อน 4 4 7 7 7 จอจึงควรขึ้น 3 {learner} กด \'รัน\' ดูก่อน แก้บั๊กให้ถูก แล้วกด \'ตรวจคำตอบ\' ระวังนะ บั๊กมีมากกว่า 1 ที่',
      },
      hint: {
        en: 'Press \'Run\': Python stops with an IndexError. Then think about i = 0: in Python, a[-1] is the last cell, so the first reading gets compared with the last one.',
        th: 'กด \'รัน\' Python หยุดพร้อม IndexError แล้วลองคิดถึง i = 0: ใน Python a[-1] คือช่องสุดท้าย ค่าแรกจึงถูกเอาไปเทียบกับค่าสุดท้าย',
        math: [
          { en: 'the first pair is (a[0], a[1]) → i starts at 1', th: 'คู่แรกคือ (a[0], a[1]) → i เริ่มที่ 1' },
          { en: 'the last cell is a[len(a) − 1]', th: 'ช่องสุดท้ายคือ a[len(a) − 1]' },
        ],
      },
      ask: { kind: 'code', mode: 'fix',
        starter: 'a = input().split()\nc = 0\ni = 0\nwhile i <= len(a):\n    if a[i] == a[i - 1]:\n        c = c + 1\n    i = i + 1\nprint(c)\n',
        visibleCases: [{ id: 'case-1', input: ['4 4 7 7 7'], expected: ['3'] }], skeleton: 'a = input().split()\nc = 0\n# check: a[i - 1] must be a real cell before a[i]\ni = ___\n# check: is i = len(a) a real cell?\nwhile i ___ len(a):\n    if a[i] == a[i - 1]:\n        c = c + 1\n    i = i + 1\nprint(c)\n', skeletonTh: 'a = input().split()\nc = 0\n# ตรวจดู: a[i - 1] ต้องเป็นช่องที่มีอยู่จริงก่อน a[i]\ni = ___\n# ตรวจดู: i = len(a) เป็นช่องที่มีอยู่จริงไหม\nwhile i ___ len(a):\n    if a[i] == a[i - 1]:\n        c = c + 1\n    i = i + 1\nprint(c)\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: {
        en: 'Write a program. Read the tide readings on one line, with spaces between (a = input().split()). Count how many times a reading is higher than the one just before it, and print the count. In the example we enter 2 5 3 8 9, so the screen should show 3. Press \'Run\' to try it, then press \'Check\'.',
        th: '{learner} ช่วยเขียนโปรแกรม รับค่าระดับน้ำในบรรทัดเดียว คั่นด้วยช่องว่าง (a = input().split()) นับว่ามีกี่ครั้งที่ค่าหนึ่งสูงกว่าค่าที่อยู่ก่อนหน้ามัน แล้วพิมพ์จำนวนครั้ง ในตัวอย่าง ป้อน 2 5 3 8 9 จอควรขึ้น 3 กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Compare each cell with the cell before it, starting from the second cell. Compare numbers, not text: as text, "10" is smaller than "9".',
        th: 'เทียบแต่ละช่องกับช่องก่อนหน้า โดยเริ่มจากช่องที่สอง และเทียบเป็นตัวเลข ไม่ใช่ข้อความ เพราะถ้าเป็นข้อความ "10" น้อยกว่า "9"',
        math: [
          { en: 'i = 1, 2 … len(a) − 1', th: 'i = 1, 2 … len(a) − 1' },
          { en: 'int(a[i]) > int(a[i − 1])', th: 'int(a[i]) > int(a[i − 1])' },
        ],
      },
      ask: { kind: 'code', mode: 'write',
        starter: '# 1. Read the readings into a list\n\n# 2. Count the readings higher than the one before\n\n# 3. Print the count\n',
        visibleCases: [{ id: 'case-1', input: ['2 5 3 8 9'], expected: ['3'] }], skeleton: '# 1. Read the readings into a list\na = input().split()\nc = 0\ni = ___\n# 2. Each cell with the cell just before it\nwhile i < len(a):\n    if int(a[i]) ___ int(a[i - 1]):\n        c = c + 1\n    i = i + 1\n# 3. The count\nprint(c)\n', skeletonTh: '# 1. รับค่าระดับน้ำเป็นลิสต์\na = input().split()\nc = 0\ni = ___\n# 2. เทียบแต่ละช่องกับช่องที่อยู่ก่อนหน้า\nwhile i < len(a):\n    if int(a[i]) ___ int(a[i - 1]):\n        c = c + 1\n    i = i + 1\n# 3. จำนวนครั้ง\nprint(c)\n' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2569, question 42: the code (spacing as printed) and the 4 choices as printed.', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 42: โค้ด (เว้นวรรคตามที่พิมพ์) และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ' },
      prompt: {
        en: 'Challenge from a real POSN paper! The list has runs of equal values side by side. The line c = c + 1 is indented further than usual, but it still belongs to the if. What shows on the screen? Pick 1 card, then press \'Check\'. Stuck? Open \'Hint 1\' below.',
        th: 'โจทย์ท้าทายจากข้อสอบ สอวน. จริง! ลิสต์นี้มีค่าที่เท่ากันอยู่ติดกันเป็นกลุ่ม บรรทัด c = c + 1 ย่อหน้าลึกกว่าปกติ แต่ยังอยู่ใน if จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '7', th: '7' }, note: { en: 'Go run by run: a run of k equal cells side by side has k − 1 equal pairs. Check the run of 4s too.', th: 'คิดทีละกลุ่ม: กลุ่มที่มีค่าเท่ากัน k ช่องติดกันมีคู่ที่เท่ากัน k − 1 คู่ อย่าลืมกลุ่มของเลข 4' } },
        { id: 'b', text: { en: '8', th: '8' }, note: { en: 'Count the pairs in every run, the long ones too: four equal cells side by side make three pairs.', th: 'นับคู่ในทุกกลุ่ม รวมกลุ่มยาว ๆ ด้วย: ค่าเท่ากัน 4 ช่องติดกันมีคู่ 3 คู่' } },
        { id: 'c', text: { en: '9', th: '9' }, note: { en: 'Four 1s give 3, four 3s give 3, two 2s give 1, three 4s give 2, one 5 gives 0: 3 + 3 + 1 + 2 = 9.', th: 'เลข 1 สี่ตัวให้ 3, เลข 3 สี่ตัวให้ 3, เลข 2 สองตัวให้ 1, เลข 4 สามตัวให้ 2, เลข 5 ตัวเดียวให้ 0: 3 + 3 + 1 + 2 = 9' } },
        { id: 'd', text: { en: '10', th: '10' }, note: { en: 'The first cell of a run has no equal cell before it, so it does not count.', th: 'ช่องแรกของแต่ละกลุ่มไม่มีช่องที่เท่ากันอยู่ก่อนหน้า จึงไม่ถูกนับ' } },
      ] },
    },
  ],
  hints: [
    { en: 'Group the list into runs of equal values side by side. A run of k cells has k − 1 neighbour pairs that are equal.', th: 'แบ่งลิสต์เป็นกลุ่มของค่าที่เท่ากันและอยู่ติดกัน กลุ่มที่มี k ช่องมีคู่ที่อยู่ติดกันและเท่ากัน k − 1 คู่',
      math: [
        { en: 't = [1, 1, 1, 1, 3, 3, 3, 3, 2, 2, 4, 4, 4, 5]', th: 't = [1, 1, 1, 1, 3, 3, 3, 3, 2, 2, 4, 4, 4, 5]' },
        { en: 'a run of k equal cells → k − 1 pairs', th: 'กลุ่มที่เท่ากัน k ช่อง → k − 1 คู่' },
      ] },
    { en: 'Run by run:', th: 'คิดทีละกลุ่ม:',
      math: [
        { en: 'four 1s → 3, four 3s → 3', th: 'เลข 1 สี่ตัว → 3, เลข 3 สี่ตัว → 3' },
        { en: 'two 2s → 1, three 4s → 2, one 5 → 0', th: 'เลข 2 สองตัว → 1, เลข 4 สามตัว → 2, เลข 5 ตัวเดียว → 0' },
        { en: '3 + 3 + 1 + 2 + 0 = 9 → print(c) shows 9. Answer: C (ค)', th: '3 + 3 + 1 + 2 + 0 = 9 → จอขึ้น 9 (ข้อ ค)' },
      ] },
  ],
  recap: {
    en: 'To compare a cell with its neighbour, start i at 1 and look at t[i - 1] and t[i]. Starting at 0 does not crash in Python, because t[-1] is the last cell, so the first value gets compared with the last one by mistake. Stop at i < len(t). == counts pairs that stay the same, != counts changes, > counts rises. A run of k equal cells gives k − 1 equal pairs.',
    th: 'เวลาเทียบช่องกับช่องข้าง ๆ ให้เริ่ม i ที่ 1 แล้วดู t[i - 1] กับ t[i] ถ้าเริ่มที่ 0 Python จะไม่หยุดทำงาน เพราะ t[-1] คือช่องสุดท้าย ค่าแรกจึงถูกเอาไปเทียบกับค่าสุดท้ายโดยไม่ตั้งใจ และหยุดที่ i < len(t) เครื่องหมาย == นับคู่ที่เท่าเดิม != นับจุดที่เปลี่ยน > นับขาขึ้น กลุ่มที่เท่ากัน k ช่องให้คู่ที่เท่ากัน k − 1 คู่',
  },
  notePrompt: { en: 'Why does the neighbour loop start at i = 1 and not at 0?', th: 'ทำไมลูปเทียบช่องข้าง ๆ เริ่มที่ i = 1 ไม่ใช่ 0' },
  trap: {
    line: 5, code: '    if t[i] == t[i - 1]:', habit: null,
    trap: { en: 'Counting every cell of a run, as if the first cell of a run had an equal cell before it.', th: 'นับทุกช่องในกลุ่ม เหมือนช่องแรกของกลุ่มมีช่องที่เท่ากันอยู่ก่อนหน้า' },
    rule: { en: 'Find the runs of equal values first. A run of k cells adds k − 1, and a single cell adds nothing.', th: 'หากลุ่มของค่าที่เท่ากันก่อน กลุ่ม k ช่องบวก k − 1 ส่วนช่องเดี่ยวไม่บวกอะไรเลย' },
  },
};
