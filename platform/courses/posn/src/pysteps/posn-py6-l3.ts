// PY6 L3: pairs (module 6, lists; my 24 Oct 15:54 START, built on its recommendation under the Owner's 11:40 rule).
// Our own programs, fix and write code steps (Show me how full: lists are new), and the challenge on POSN camp 1
// selection test 2568 Q44 (its code, spacing as printed, and its 4 choices as printed), recorded with CPython
// (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/posn-py6-l3.json, not here.
import type { PyStepsLesson } from './types.ts';

export const posnPy6L3: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py6-l3', module: 'posn-py-lists', order: 3, time: 25, language: 'python',
  title: { en: 'Raft pairs: every pair once', th: 'คู่ขึ้นแพ: ทุกคู่ครั้งเดียว' },
  story: {
    en: 'Captain Tao\'s raft carries exactly two passengers at a time. Nana lines everyone up and checks each possible pair once: the first person with everyone after them, then the second person with everyone after them, and so on.',
    th: 'แพของกัปตันเต๋าบรรทุกผู้โดยสารได้ครั้งละสองคนพอดี นานาให้ทุกคนเข้าแถว แล้วตรวจทุกคู่ที่เป็นไปได้คู่ละครั้ง: คนแรกกับทุกคนที่อยู่ถัดไป แล้วคนที่สองกับทุกคนที่อยู่ถัดไป ไปเรื่อย ๆ',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: {
        en: 'The inner loop starts j at i + 1, the cell after i. Each round prints one pair. How many lines show on the screen? Pick 1, then press \'Check\'. Just guess, this one has no points.',
        th: 'ลูปในเริ่ม j ที่ i + 1 คือช่องที่อยู่ถัดจาก i แต่ละรอบพิมพ์หนึ่งคู่ จอจะขึ้นกี่บรรทัด {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ทายได้เลย ข้อนี้ไม่คิดคะแนน',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '2', th: '2' }, note: { en: 'Count the rounds for i = 1 too: j can still take the cell after it.', th: 'นับรอบของ i = 1 ด้วย: j ยังไปช่องที่อยู่ถัดไปได้' } },
        { id: 'b', text: { en: '3', th: '3' }, note: { en: 'The pairs are (1, 2), (1, 3) and (2, 3): 3 lines.', th: 'คู่ที่ได้คือ (1, 2), (1, 3) และ (2, 3): 3 บรรทัด' } },
        { id: 'c', text: { en: '6', th: '6' }, note: { en: 'That prints each pair twice, both ways round. j starts after i, so j is always the later cell.', th: 'นั่นคือการพิมพ์แต่ละคู่สองครั้ง สลับกัน แต่ j เริ่มหลัง i ดังนั้น j เป็นช่องที่อยู่ทีหลังเสมอ' } },
        { id: 'd', text: { en: '9', th: '9' }, note: { en: 'That is every i with every j, a cell with itself too. j starts at i + 1, never at 0.', th: 'นั่นคือทุก i คู่กับทุก j รวมทั้งคู่กับตัวเองด้วย แต่ j เริ่มที่ i + 1 ไม่ใช่ 0' } },
      ] },
    },
    {
      id: 'pairs', phase: 'learn', program: 'pairs', runner: 'pairs', points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch i, j and the two cells they add. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ ดูค่า i, j และสองช่องที่ถูกนำมาบวกกัน 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Write a small table: one row per i, and the values j takes in that row.',
        th: 'เขียนตารางเล็ก ๆ: หนึ่งแถวต่อค่า i แล้วเขียนค่าที่ j เป็นในแถวนั้น',
        math: [{ en: 'i = 0 → j = 1, 2, 3; i = 1 → j = 2, 3; …', th: 'i = 0 → j = 1, 2, 3; i = 1 → j = 2, 3; …' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'j always starts one cell after i, so no cell is paired with itself.', th: 'j เริ่มหลัง i หนึ่งช่องเสมอ จึงไม่มีช่องไหนจับคู่กับตัวเอง' }, note: { en: 'j = i + 1 is set again at the start of every outer round.', th: 'j = i + 1 ถูกตั้งค่าใหม่ทุกครั้งที่เริ่มรอบของลูปนอก' } },
        { id: 'b', text: { en: 'The pair 4 and 1 is counted again later as 1 and 4.', th: 'คู่ 4 กับ 1 ถูกนับซ้ำอีกครั้งในภายหลังเป็น 1 กับ 4' }, note: { en: 'j is always after i, so each pair of cells is looked at only once.', th: 'j อยู่หลัง i เสมอ แต่ละคู่จึงถูกตรวจแค่ครั้งเดียว' } },
        { id: 'c', text: { en: 'The inner loop runs fewer rounds as i grows.', th: 'ลูปในทำงานน้อยรอบลงเมื่อ i มากขึ้น' }, note: { en: 'j runs from i + 1 to the end, so the rounds go 3, 2, 1, 0.', th: 'j วิ่งจาก i + 1 ถึงท้ายลิสต์ จำนวนรอบจึงเป็น 3, 2, 1, 0' } },
        { id: 'd', text: { en: 'c counts the cells that hold 5.', th: 'c นับช่องที่มีค่าเป็น 5' }, note: { en: 'c grows when two different cells add up to 5. Watch c in the boxes.', th: 'c เพิ่มขึ้นเมื่อสองช่องที่ต่างกันบวกกันได้ 5 ลองดู c ในกล่องตัวแปร' } },
      ] },
    },
    {
      id: 'field', phase: 'practise', program: 'field', points: 2,
      prompt: {
        en: 'Now the test is a[i] == a[j]: two cells with the same value, anywhere in the list. What shows on the screen? Pick 1, then press \'Check\'.',
        th: 'รอบนี้เงื่อนไขคือ a[i] == a[j]: สองช่องที่มีค่าเท่ากัน อยู่ตรงไหนในลิสต์ก็ได้ จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Group the cells by value, then count the pairs inside each group.',
        th: 'แบ่งช่องเป็นกลุ่มตามค่า แล้วนับคู่ในแต่ละกลุ่ม',
        math: [{ en: 'k equal cells → k × (k − 1) ÷ 2 pairs', th: 'ค่าเท่ากัน k ช่อง → k × (k − 1) ÷ 2 คู่' }],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '0', th: '0' }, note: { en: 'That is the count for cells side by side. Here j runs over every cell after i, not only the next one.', th: 'นั่นคือการนับเฉพาะช่องที่อยู่ติดกัน แต่ที่นี่ j วิ่งไปทุกช่องหลัง i ไม่ใช่แค่ช่องถัดไป' } },
        { id: 'b', text: { en: '4', th: '4' }, note: { en: 'Three 2s give 3 pairs and two 7s give 1: 3 + 1 = 4.', th: 'เลข 2 สามตัวให้ 3 คู่ และเลข 7 สองตัวให้ 1 คู่: 3 + 1 = 4' } },
        { id: 'c', text: { en: '8', th: '8' }, note: { en: 'That counts every equal pair twice, once each way round. j starts after i, so each pair is checked once.', th: 'นั่นคือการนับคู่ที่เท่ากันคู่ละสองครั้ง สลับกัน แต่ j เริ่มหลัง i แต่ละคู่จึงถูกตรวจครั้งเดียว' } },
        { id: 'd', text: { en: '10', th: '10' }, note: { en: 'That is how many pairs there are in all. Only the pairs with equal values count.', th: 'นั่นคือจำนวนคู่ทั้งหมด แต่นับเฉพาะคู่ที่มีค่าเท่ากัน' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: {
        en: 'One start is missing on line 5 (the ____). Pick the start for j that makes the screen show 1, then press \'Check\'. If it is not right, you will see what that start really does, and you can try another.',
        th: 'บรรทัด 5 ค่าเริ่มต้นหายไป 1 ค่า (ตรง ____) {learner} เลือกค่าเริ่มต้นของ j ที่ทำให้จอขึ้น 1 แล้วกด \'ตรวจคำตอบ\' ถ้ายังไม่ใช่ จะได้เห็นว่าค่านั้นทำให้เกิดอะไร แล้วลองค่าอื่นได้',
      },
      hint: {
        en: 'Which pairs of two different cells in [1, 2, 3, 4] add up to 4? Which start counts each of them once?',
        th: 'ใน [1, 2, 3, 4] คู่ของสองช่องที่ต่างกันคู่ไหนบวกกันได้ 4 และค่าเริ่มต้นไหนนับแต่ละคู่แค่ครั้งเดียว',
        math: [{ en: 'one pair: a cell and a later cell', th: 'หนึ่งคู่: ช่องหนึ่งกับช่องที่อยู่ทีหลัง' }],
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'same', text: { en: 'i', th: 'i' }, note: { en: 'j = i pairs a cell with itself, so 2 + 2 counts too.', th: 'j = i ทำให้ช่องจับคู่กับตัวเอง 2 + 2 จึงถูกนับด้วย' } },
        { id: 'next', text: { en: 'i + 1', th: 'i + 1' }, note: { en: 'j starts after i: only 1 + 3 makes 4, so 1.', th: 'j เริ่มหลัง i: มีแค่ 1 + 3 ที่ได้ 4 จึงได้ 1' } },
        { id: 'zero', text: { en: '0', th: '0' }, note: { en: 'j = 0 goes back over the cells before i, so 1 + 3 comes again as 3 + 1, and 2 + 2 pairs a cell with itself.', th: 'j = 0 ย้อนกลับไปดูช่องก่อน i ด้วย 1 + 3 จึงมาอีกครั้งเป็น 3 + 1 และ 2 + 2 ก็จับคู่ช่องกับตัวเอง' } },
      ] },
    },
    {
      id: 'fix', phase: 'fix', points: 5,
      prompt: {
        en: 'Pong types the passengers\' weights on one line, with spaces between, and the raft\'s exact load t on the next line. Count the pairs of two different passengers whose weights add up to t, and print the count. In the example we enter 3 1 4 2 and 5, so the screen should show 2. Press \'Run\' first, fix the bugs, then press \'Check\'. Careful: there is more than one bug.',
        th: 'ป๋องพิมพ์น้ำหนักของผู้โดยสารไว้ในบรรทัดเดียว คั่นด้วยช่องว่าง และน้ำหนักพอดีของแพ t ในบรรทัดถัดไป นับคู่ของผู้โดยสารสองคนที่ต่างกันซึ่งน้ำหนักรวมกันได้ t แล้วพิมพ์จำนวนคู่ ในตัวอย่าง ป้อน 3 1 4 2 และ 5 จอจึงควรขึ้น 2 {learner} กด \'รัน\' ดูก่อน แก้บั๊กให้ถูก แล้วกด \'ตรวจคำตอบ\' ระวังนะ บั๊กมีมากกว่า 1 ที่',
      },
      hint: {
        en: 'Press \'Run\': the count is 0. The cells are text, and "3" + "1" joins into "31", not a number. Then look at where j starts: j = 0 pairs a cell with itself and meets every pair twice.',
        th: 'กด \'รัน\' จำนวนที่ได้คือ 0 เพราะค่าในช่องเป็นข้อความ "3" + "1" ต่อกันเป็น "31" ไม่ใช่ตัวเลข แล้วดูว่า j เริ่มที่ไหน j = 0 ทำให้ช่องจับคู่กับตัวเอง และเจอทุกคู่สองครั้ง',
        math: [
          { en: 'int(a[i]) + int(a[j]) adds numbers', th: 'int(a[i]) + int(a[j]) บวกกันเป็นตัวเลข' },
          { en: 'each pair once → j starts at i + 1', th: 'แต่ละคู่ครั้งเดียว → j เริ่มที่ i + 1' },
        ],
      },
      ask: { kind: 'code', mode: 'fix',
        starter: 'a = input().split()\nt = int(input())\nc = 0\ni = 0\nwhile i < len(a):\n    j = 0\n    while j < len(a):\n        if a[i] + a[j] == t:\n            c = c + 1\n        j = j + 1\n    i = i + 1\nprint(c)\n',
        visibleCases: [{ id: 'case-1', input: ['3 1 4 2', '5'], expected: ['2'] }], skeleton: 'a = input().split()\nt = int(input())\nc = 0\ni = 0\nwhile i < len(a):\n    # check: j must be a later cell than i\n    j = ___\n    while j < len(a):\n        # check: are you adding numbers or joining text?\n        if ___ + ___ == t:\n            c = c + 1\n        j = j + 1\n    i = i + 1\nprint(c)\n', skeletonTh: 'a = input().split()\nt = int(input())\nc = 0\ni = 0\nwhile i < len(a):\n    # ตรวจดู: j ต้องเป็นช่องที่อยู่หลัง i\n    j = ___\n    while j < len(a):\n        # ตรวจดู: กำลังบวกตัวเลข หรือต่อข้อความ\n        if ___ + ___ == t:\n            c = c + 1\n        j = j + 1\n    i = i + 1\nprint(c)\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: {
        en: 'Write a program. Read numbers on one line, with spaces between (a = input().split()). Count the pairs where an earlier number is bigger than a later number, and print the count. In the example we enter 3 1 2, so the screen should show 2. Press \'Run\' to try it, then press \'Check\'.',
        th: '{learner} ช่วยเขียนโปรแกรม รับตัวเลขในบรรทัดเดียว คั่นด้วยช่องว่าง (a = input().split()) นับคู่ที่ตัวเลขที่อยู่ก่อนมากกว่าตัวเลขที่อยู่ทีหลัง แล้วพิมพ์จำนวนคู่ ในตัวอย่าง ป้อน 3 1 2 จอควรขึ้น 2 กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Use the pairs loop: i for the earlier cell, j for a later cell. Compare them as numbers.',
        th: 'ใช้ลูปจับคู่: i เป็นช่องที่อยู่ก่อน j เป็นช่องที่อยู่ทีหลัง แล้วเทียบกันเป็นตัวเลข',
        math: [
          { en: 'j starts at i + 1', th: 'j เริ่มที่ i + 1' },
          { en: 'int(a[i]) > int(a[j])', th: 'int(a[i]) > int(a[j])' },
        ],
      },
      ask: { kind: 'code', mode: 'write',
        starter: '# 1. Read the numbers into a list\n\n# 2. Every pair once: count when the earlier one is bigger\n\n# 3. Print the count\n',
        visibleCases: [{ id: 'case-1', input: ['3 1 2'], expected: ['2'] }], skeleton: '# 1. Read the numbers into a list\na = input().split()\nc = 0\ni = 0\nwhile i < len(a):\n    # 2. j is a later cell than i\n    j = ___\n    while j < len(a):\n        if int(a[i]) ___ int(a[j]):\n            c = c + 1\n        j = j + 1\n    i = i + 1\n# 3. The count\nprint(c)\n', skeletonTh: '# 1. รับตัวเลขเป็นลิสต์\na = input().split()\nc = 0\ni = 0\nwhile i < len(a):\n    # 2. j เป็นช่องที่อยู่หลัง i\n    j = ___\n    while j < len(a):\n        if int(a[i]) ___ int(a[j]):\n            c = c + 1\n        j = j + 1\n    i = i + 1\n# 3. จำนวนคู่\nprint(c)\n' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2568, question 44: the code (spacing as printed) and the 4 choices as printed.', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2568 ข้อ 44: โค้ด (เว้นวรรคตามที่พิมพ์) และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ' },
      prompt: {
        en: 'Challenge from a real POSN paper! The program counts the pairs of two different cells that add up to target_sum, and j starts after i. What shows on the screen? Pick 1 card, then press \'Check\'. Stuck? Open \'Hint 1\' below.',
        th: 'โจทย์ท้าทายจากข้อสอบ สอวน. จริง! โปรแกรมนับคู่ของสองช่องที่ต่างกันซึ่งบวกกันได้ target_sum และ j เริ่มหลัง i จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '0', th: '0' }, note: { en: 'Several pairs do reach 7. Try the first cell, 5, with each cell after it.', th: 'มีหลายคู่ที่บวกกันได้ 7 ลองเอาช่องแรก คือ 5 ไปบวกกับทุกช่องที่อยู่หลังมัน' } },
        { id: 'b', text: { en: '4', th: '4' }, note: { en: '5 + 2, 1 + 6, 4 + 3 (cells 3 and 4) and 3 + 4 (cells 4 and 6): 4 pairs.', th: '5 + 2, 1 + 6, 4 + 3 (ช่อง 3 กับ 4) และ 3 + 4 (ช่อง 4 กับ 6): 4 คู่' } },
        { id: 'c', text: { en: '5', th: '5' }, note: { en: 'Each pair counts once, with j after i. Check that no cell was paired with itself.', th: 'แต่ละคู่นับครั้งเดียว โดย j อยู่หลัง i ตรวจดูว่าไม่มีช่องไหนจับคู่กับตัวเอง' } },
        { id: 'd', text: { en: '6', th: '6' }, note: { en: 'j = i + 1 checks each pair of cells once. Do not count a pair again the other way round.', th: 'j = i + 1 ตรวจแต่ละคู่ของช่องแค่ครั้งเดียว อย่านับคู่เดิมซ้ำแบบสลับกัน' } },
      ] },
    },
  ],
  hints: [
    { en: 'Take each cell in turn and look only at the cells after it. Write down every pair that adds up to 7.', th: 'ไล่ทีละช่อง แล้วดูเฉพาะช่องที่อยู่หลังมัน จดทุกคู่ที่บวกกันได้ 7',
      math: [
        { en: 'numbers = [5, 2, 1, 4, 3, 6, 4], target_sum = 7', th: 'numbers = [5, 2, 1, 4, 3, 6, 4], target_sum = 7' },
        { en: 'pairs: (i, j) with j > i', th: 'คู่: (i, j) โดย j > i' },
      ] },
    { en: 'Cell by cell:', th: 'คิดทีละช่อง:',
      math: [
        { en: '5 → 5 + 2; 2 → none after it; 1 → 1 + 6', th: '5 → 5 + 2; 2 → ไม่มีช่องหลังที่ได้ 7; 1 → 1 + 6' },
        { en: '4 → 4 + 3; 3 → 3 + 4 (the last cell); 6 and the last 4 → none', th: '4 → 4 + 3; 3 → 3 + 4 (ช่องสุดท้าย); 6 และ 4 ตัวสุดท้าย → ไม่มี' },
        { en: '1 + 1 + 1 + 1 = 4 → print(count) shows 4. Answer: B (ข)', th: '1 + 1 + 1 + 1 = 4 → จอขึ้น 4 (ข้อ ข)' },
      ] },
  ],
  recap: {
    en: 'To check every pair of two different cells once, put a loop inside a loop and start the inner one at j = i + 1. Then j is always after i: no cell meets itself and no pair comes twice. j = 0 counts each pair twice and pairs cells with themselves. The inner loop gets shorter as i grows. The cells from input().split() are text, so use int() before adding them.',
    th: 'ถ้าจะตรวจทุกคู่ของสองช่องที่ต่างกันคู่ละครั้ง ให้ใช้ลูปซ้อน และให้ลูปในเริ่มที่ j = i + 1 แล้ว j จะอยู่หลัง i เสมอ ไม่มีช่องไหนเจอตัวเอง และไม่มีคู่ไหนมาซ้ำ ถ้าใช้ j = 0 จะนับทุกคู่สองครั้งและจับคู่ช่องกับตัวเองด้วย ลูปในจะสั้นลงเมื่อ i มากขึ้น ค่าที่ได้จาก input().split() เป็นข้อความ ต้องใช้ int() ก่อนนำมาบวกกัน',
  },
  notePrompt: { en: 'Why does j start at i + 1 when you count pairs?', th: 'ทำไม j ต้องเริ่มที่ i + 1 เวลานับคู่' },
  trap: {
    line: 9, code: '        if numbers[i] + numbers[j] == target_sum:', habit: null,
    trap: { en: 'Counting a pair twice, once each way round, or missing that the same value at two different cells makes two different pairs.', th: 'นับคู่เดียวกันสองครั้งแบบสลับกัน หรือลืมว่าค่าเดียวกันที่อยู่คนละช่องทำให้เกิดคู่ที่ต่างกัน' },
    rule: { en: 'Go cell by cell and pair it only with the cells after it. Two cells with the same value are still two different cells.', th: 'ไล่ทีละช่อง แล้วจับคู่เฉพาะกับช่องที่อยู่หลังมัน สองช่องที่มีค่าเท่ากันก็ยังเป็นสองช่องที่ต่างกัน' },
  },
};
