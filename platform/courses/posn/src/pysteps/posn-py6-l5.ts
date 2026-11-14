// PY6 L5: filtering with a list of divisors (module 6, lists; my 24 Oct 15:54 START, built on its recommendation under
// the Owner's 11:40 rule). Our own programs, fix and write code steps (Show me how full: lists are new), and the
// challenge on POSN camp 1 selection test 2569 Q49 (its code, spacing as printed, and its 4 choices as printed; the
// program prints many lines, so the question asks for the first one), recorded with CPython
// (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/posn-py6-l5.json, not here.
import type { PyStepsLesson } from './types.ts';

export const posnPy6L5: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py6-l5', module: 'posn-py-lists', order: 5, time: 25, language: 'python',
  title: { en: 'The gate stones: filtering with a list', th: 'หินประตู: คัดกรองด้วยลิสต์' },
  story: {
    en: 'On Captain Tao\'s island, a stone gate opens only for special numbers: numbers that none of the gate\'s keys divides exactly. Nana keeps the keys in a list and tries a number against every key.',
    th: 'บนเกาะของกัปตันเต๋า ประตูหินจะเปิดให้เฉพาะตัวเลขพิเศษ คือตัวเลขที่ไม่มีกุญแจของประตูดอกไหนหารลงตัว นานาเก็บกุญแจไว้ในลิสต์ แล้วลองเอาตัวเลขไปเทียบกับกุญแจทุกดอก',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: {
        en: '% gives the remainder: what is left after dividing. What shows on the screen? Pick 1, then press \'Check\'. Just guess, this one has no points.',
        th: '% ให้ค่าเศษ คือส่วนที่เหลือหลังการหาร จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ทายได้เลย ข้อนี้ไม่คิดคะแนน',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '5 6', th: '5 6' }, note: { en: 'That is //, how many whole times 3 fits. % gives what is left over.', th: 'นั่นคือ // ว่า 3 ใส่ได้กี่ครั้งเต็ม ๆ แต่ % ให้ส่วนที่เหลือ' } },
        { id: 'b', text: { en: '2 0', th: '2 0' }, note: { en: '17 = 3 × 5 + 2 leaves 2, and 18 = 3 × 6 leaves 0.', th: '17 = 3 × 5 + 2 เหลือเศษ 2 และ 18 = 3 × 6 เหลือเศษ 0' } },
        { id: 'c', text: { en: '0 2', th: '0 2' }, note: { en: 'print shows the values in the order they are written: 17 % 3 comes first.', th: 'print แสดงค่าตามลำดับที่เขียน: 17 % 3 มาก่อน' } },
        { id: 'd', text: { en: '1 0', th: '1 0' }, note: { en: 'Count again how many 3s fit into 17, then see how much of 17 they leave.', th: 'ลองนับใหม่ว่า 3 ใส่ใน 17 ได้กี่ครั้ง แล้วดูว่าเหลือจาก 17 เท่าไร' } },
      ] },
    },
    {
      id: 'divides', phase: 'learn', program: 'divides', runner: 'divides', points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch x % a[j] and c. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ ดูค่า x % a[j] และ c 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Work out 9 % 2, 9 % 3 and 9 % 5. Which of them are not 0?',
        th: 'หา 9 % 2, 9 % 3 และ 9 % 5 แล้วดูว่าตัวไหนไม่ใช่ 0',
        math: [{ en: 'd divides x exactly ⇔ x % d == 0', th: 'd หาร x ลงตัว ⇔ x % d == 0' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'x % a[j] != 0 is True when a[j] does not divide x exactly.', th: 'x % a[j] != 0 เป็น True เมื่อ a[j] หาร x ไม่ลงตัว' }, note: { en: 'A remainder that is not 0 means something is left over.', th: 'เศษที่ไม่ใช่ 0 แปลว่ายังมีส่วนที่เหลืออยู่' } },
        { id: 'b', text: { en: 'c counts the cells that divide 9.', th: 'c นับช่องที่หาร 9 ลงตัว' }, note: { en: 'c grows when the remainder is not 0, so it counts the cells that do not divide x.', th: 'c เพิ่มขึ้นเมื่อเศษไม่ใช่ 0 จึงนับช่องที่หาร x ไม่ลงตัว' } },
        { id: 'c', text: { en: 'If c ends equal to len(a), no cell divides x.', th: 'ถ้า c ตอนจบเท่ากับ len(a) แสดงว่าไม่มีช่องไหนหาร x ลงตัว' }, note: { en: 'Every cell left a remainder, so every cell was counted.', th: 'ทุกช่องเหลือเศษ ทุกช่องจึงถูกนับ' } },
        { id: 'd', text: { en: 'The loop stops as soon as it finds a cell that divides x.', th: 'ลูปหยุดทันทีเมื่อเจอช่องที่หาร x ลงตัว' }, note: { en: 'Nothing stops the loop early: j runs over every cell.', th: 'ไม่มีอะไรทำให้ลูปหยุดก่อน j วิ่งครบทุกช่อง' } },
      ] },
    },
    {
      id: 'field', phase: 'practise', program: 'field', points: 2,
      prompt: {
        en: 'Now an outer loop tries every x from 20 to 39, and prints the ones that no cell divides. Which number shows first on the screen? Pick 1, then press \'Check\'.',
        th: 'รอบนี้ลูปนอกลองทุกค่า x ตั้งแต่ 20 ถึง 39 แล้วพิมพ์ค่าที่ไม่มีช่องไหนหารลงตัว ตัวเลขใดขึ้นบนจอเป็นตัวแรก {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Test 20, 21, 22 … in order against 2, 3 and 5. The first one with no divisor is printed first.',
        th: 'ทดสอบ 20, 21, 22 … ตามลำดับกับ 2, 3 และ 5 ตัวแรกที่ไม่มีตัวไหนหารลงตัวจะถูกพิมพ์ก่อน',
        math: [{ en: 'c = 0 is inside the outer loop: every x starts again', th: 'c = 0 อยู่ในลูปนอก: x แต่ละค่าเริ่มนับใหม่' }],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '21', th: '21' }, note: { en: '21 % 3 is 0: 3 divides 21, so c stays below len(a).', th: '21 % 3 เป็น 0: 3 หาร 21 ลงตัว c จึงน้อยกว่า len(a)' } },
        { id: 'b', text: { en: '23', th: '23' }, note: { en: '20, 21 and 22 each have a divisor in the list. 23 has none, so it shows first.', th: '20, 21 และ 22 ต่างมีตัวหารอยู่ในลิสต์ แต่ 23 ไม่มีเลย จึงขึ้นเป็นตัวแรก' } },
        { id: 'c', text: { en: '25', th: '25' }, note: { en: '5 divides 25, so 25 never shows.', th: '5 หาร 25 ลงตัว 25 จึงไม่ขึ้นบนจอเลย' } },
        { id: 'd', text: { en: '27', th: '27' }, note: { en: '3 divides 27, so 27 never shows.', th: '3 หาร 27 ลงตัว 27 จึงไม่ขึ้นบนจอเลย' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: {
        en: 'One sign is missing on line 6 (the ____). Pick the sign that makes the screen show 2, then press \'Check\'. If it is not right, you will see what that sign really does, and you can try another.',
        th: 'บรรทัด 6 มีเครื่องหมายหายไป 1 ตัว (ตรง ____) {learner} เลือกเครื่องหมายที่ทำให้จอขึ้น 2 แล้วกด \'ตรวจคำตอบ\' ถ้ายังไม่ใช่ จะได้เห็นว่าเครื่องหมายนั้นทำให้เกิดอะไร แล้วลองตัวอื่นได้',
      },
      hint: {
        en: 'Work out 21 % 2, 21 % 3 and 21 % 5 first, then test each sign.',
        th: 'หา 21 % 2, 21 % 3 และ 21 % 5 ก่อน แล้วลองแต่ละเครื่องหมาย',
        math: [{ en: 'a remainder is 0 or more', th: 'เศษมีค่าตั้งแต่ 0 ขึ้นไป' }],
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'eq', text: { en: '==', th: '==' }, note: { en: '== counts the cells that do divide 21, and only 3 does.', th: '== นับช่องที่หาร 21 ลงตัว และมีแค่ 3 ที่หารลงตัว' } },
        { id: 'ne', text: { en: '!=', th: '!=' }, note: { en: '!= counts the cells that do not divide 21: 2 and 5, so 2.', th: '!= นับช่องที่หาร 21 ไม่ลงตัว: 2 และ 5 จึงได้ 2' } },
        { id: 'lt', text: { en: '<', th: '<' }, note: { en: 'A remainder is never below 0, so x % a[j] < 0 is never True.', th: 'เศษไม่มีทางน้อยกว่า 0 x % a[j] < 0 จึงไม่เคยเป็น True' } },
      ] },
    },
    {
      id: 'fix', phase: 'fix', points: 5,
      prompt: {
        en: 'The gate keys are a = [2, 3, 5, 7]. Read x. Print yes if no key divides x exactly, and no otherwise. In the example we enter 11, so the screen should show yes. Press \'Run\' first, fix the bugs, then press \'Check\'. Careful: there is more than one bug.',
        th: 'กุญแจประตูคือ a = [2, 3, 5, 7] รับค่า x แล้วพิมพ์ yes ถ้าไม่มีกุญแจดอกไหนหาร x ลงตัว ถ้าไม่ใช่ให้พิมพ์ no ในตัวอย่าง ป้อน 11 จอจึงควรขึ้น yes {learner} กด \'รัน\' ดูก่อน แก้บั๊กให้ถูก แล้วกด \'ตรวจคำตอบ\' ระวังนะ บั๊กมีมากกว่า 1 ที่',
      },
      hint: {
        en: 'Press \'Run\' with 11: the screen shows no. Is the first key, a[0], ever tried? And c must count the keys that leave a remainder, because the test after the loop is c == len(a).',
        th: 'กด \'รัน\' แล้วป้อน 11: จอขึ้น no กุญแจดอกแรก a[0] ถูกลองหรือเปล่า และ c ต้องนับกุญแจที่หารแล้วเหลือเศษ เพราะเงื่อนไขหลังลูปคือ c == len(a)',
        math: [
          { en: 'the first key is a[0]', th: 'กุญแจดอกแรกคือ a[0]' },
          { en: 'leaves a remainder ⇔ x % a[j] != 0', th: 'เหลือเศษ ⇔ x % a[j] != 0' },
        ],
      },
      ask: { kind: 'code', mode: 'fix',
        starter: 'x = int(input())\na = [2, 3, 5, 7]\nc = 0\nj = 1\nwhile j < len(a):\n    if x % a[j] == 0:\n        c = c + 1\n    j = j + 1\nif c == len(a):\n    print(\'yes\')\nelse:\n    print(\'no\')\n',
        visibleCases: [{ id: 'case-1', input: ['11'], expected: ['yes'] }], skeleton: 'x = int(input())\na = [2, 3, 5, 7]\nc = 0\n# check: which index is the first key?\nj = ___\nwhile j < len(a):\n    # check: c counts the keys that leave a remainder\n    if x % a[j] ___ 0:\n        c = c + 1\n    j = j + 1\nif c == len(a):\n    print(\'yes\')\nelse:\n    print(\'no\')\n', skeletonTh: 'x = int(input())\na = [2, 3, 5, 7]\nc = 0\n# ตรวจดู: กุญแจดอกแรกมีเลขตำแหน่งอะไร\nj = ___\nwhile j < len(a):\n    # ตรวจดู: c นับกุญแจที่หารแล้วเหลือเศษ\n    if x % a[j] ___ 0:\n        c = c + 1\n    j = j + 1\nif c == len(a):\n    print(\'yes\')\nelse:\n    print(\'no\')\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: {
        en: 'Write a program. The keys are a = [2, 3, 5, 7]. Read x, then y on the next line. Print every number from x to y (both included) that no key divides exactly, one per line. In the example we enter 10 and 20, so the screen should show 11, 13, 17 and 19, one per line. Press \'Run\' to try it, then press \'Check\'.',
        th: '{learner} ช่วยเขียนโปรแกรม กุญแจคือ a = [2, 3, 5, 7] รับค่า x แล้วรับ y ในบรรทัดถัดไป พิมพ์ทุกตัวเลขตั้งแต่ x ถึง y (รวมทั้งสองค่า) ที่ไม่มีกุญแจดอกไหนหารลงตัว บรรทัดละหนึ่งตัว ในตัวอย่าง ป้อน 10 และ 20 จอควรขึ้น 11, 13, 17 และ 19 บรรทัดละตัว กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'An outer loop takes each number from x to y. Inside it, start c at 0, test the number against every key, and print it when c == len(a).',
        th: 'ลูปนอกไล่ตัวเลขตั้งแต่ x ถึง y ข้างในให้เริ่ม c ที่ 0 ทดสอบตัวเลขกับกุญแจทุกดอก แล้วพิมพ์เมื่อ c == len(a)',
        math: [
          { en: 'x = x … y → while x <= y', th: 'x = x … y → while x <= y' },
          { en: 'c = 0 inside the outer loop', th: 'c = 0 อยู่ในลูปนอก' },
        ],
      },
      ask: { kind: 'code', mode: 'write',
        starter: '# 1. Read x and y; the keys are a = [2, 3, 5, 7]\n\n# 2. For each number from x to y: count the keys that leave a remainder\n\n# 3. Print the number when no key divides it\n',
        visibleCases: [{ id: 'case-1', input: ['10', '20'], expected: ['11', '13', '17', '19'] }], skeleton: '# 1. Read x and y\nx = int(input())\ny = int(input())\na = [2, 3, 5, 7]\nwhile x ___ y:\n    # 2. Every number starts a new count\n    c = ___\n    j = 0\n    while j < len(a):\n        if x % a[j] != 0:\n            c = c + 1\n        j = j + 1\n    # 3. No key divides x\n    if c == ___:\n        print(x)\n    x = x + 1\n', skeletonTh: '# 1. รับค่า x และ y\nx = int(input())\ny = int(input())\na = [2, 3, 5, 7]\nwhile x ___ y:\n    # 2. ตัวเลขแต่ละตัวเริ่มนับใหม่\n    c = ___\n    j = 0\n    while j < len(a):\n        if x % a[j] != 0:\n            c = c + 1\n        j = j + 1\n    # 3. ไม่มีกุญแจดอกไหนหาร x ลงตัว\n    if c == ___:\n        print(x)\n    x = x + 1\n' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2569, question 49: the code (spacing as printed) and the 4 choices as printed.', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 49: โค้ด (เว้นวรรคตามที่พิมพ์) และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ' },
      prompt: {
        en: 'Challenge from a real POSN paper! The program tries every i from 325 up, and prints the ones that no cell of a divides. It prints many numbers: which number shows first? Pick 1 card, then press \'Check\'. Stuck? Open \'Hint 1\' below.',
        th: 'โจทย์ท้าทายจากข้อสอบ สอวน. จริง! โปรแกรมลองทุกค่า i ตั้งแต่ 325 ขึ้นไป แล้วพิมพ์ค่าที่ไม่มีช่องไหนใน a หารลงตัว โปรแกรมพิมพ์หลายตัวเลข ตัวเลขใดขึ้นบนจอเป็นตัวแรก {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '327', th: '327' }, note: { en: '327 = 3 × 109, so 3 divides it and it never shows.', th: '327 = 3 × 109 จึงหารด้วย 3 ลงตัว และไม่ขึ้นบนจอเลย' } },
        { id: 'b', text: { en: '331', th: '331' }, note: { en: '325 to 330 each have a divisor in the list. 331 has none of 2, 3, 5, 7, 11, 13, 17 or 53, so it shows first.', th: '325 ถึง 330 ต่างมีตัวหารอยู่ในลิสต์ แต่ 331 ไม่มี 2, 3, 5, 7, 11, 13, 17 หรือ 53 หารลงตัวเลย จึงขึ้นเป็นตัวแรก' } },
        { id: 'c', text: { en: '359', th: '359' }, note: { en: 'Test the numbers in order from 325: a smaller number passes before this one.', th: 'ทดสอบตัวเลขตามลำดับตั้งแต่ 325: มีตัวเลขที่เล็กกว่าผ่านก่อนตัวนี้' } },
        { id: 'd', text: { en: '391', th: '391' }, note: { en: '391 = 17 × 23, so 17 divides it and it never shows.', th: '391 = 17 × 23 จึงหารด้วย 17 ลงตัว และไม่ขึ้นบนจอเลย' } },
      ] },
    },
  ],
  hints: [
    { en: 'Start at i = 325 and test each number in order against every cell. The first number that no cell divides is printed first.', th: 'เริ่มที่ i = 325 แล้วทดสอบตัวเลขตามลำดับกับทุกช่อง ตัวเลขตัวแรกที่ไม่มีช่องไหนหารลงตัวจะถูกพิมพ์ก่อน',
      math: [
        { en: 'a = [2, 3, 5, 7, 11, 13, 17, 53]', th: 'a = [2, 3, 5, 7, 11, 13, 17, 53]' },
        { en: 'printed ⇔ c == len(a) ⇔ no cell divides i', th: 'ถูกพิมพ์ ⇔ c == len(a) ⇔ ไม่มีช่องไหนหาร i ลงตัว' },
      ] },
    { en: 'Number by number (the divisor in brackets):', th: 'คิดทีละตัวเลข (ตัวหารอยู่ในวงเล็บ):',
      math: [
        { en: '325 (5), 326 (2), 327 (3)', th: '325 (5), 326 (2), 327 (3)' },
        { en: '328 (2), 329 (7), 330 (2)', th: '328 (2), 329 (7), 330 (2)' },
        { en: '331: no cell divides it → it is printed first. Answer: B (ข)', th: '331: ไม่มีช่องไหนหารลงตัว → ถูกพิมพ์เป็นตัวแรก (ข้อ ข)' },
      ] },
  ],
  recap: {
    en: 'A list of divisors lets one inner loop test a number against all of them. x % d != 0 means d does not divide x. Count the cells that leave a remainder: if the count equals len(a), no cell divides x. Put c = 0 inside the outer loop, so every number starts a fresh count, and test the numbers in order when the question asks which comes first.',
    th: 'ลิสต์ของตัวหารทำให้ลูปในลูปเดียวทดสอบตัวเลขกับตัวหารทุกตัวได้ x % d != 0 แปลว่า d หาร x ไม่ลงตัว นับช่องที่หารแล้วเหลือเศษ ถ้าจำนวนเท่ากับ len(a) แสดงว่าไม่มีช่องไหนหาร x ลงตัว ใส่ c = 0 ไว้ในลูปนอก เพื่อให้ตัวเลขแต่ละตัวเริ่มนับใหม่ และถ้าโจทย์ถามว่าตัวไหนมาก่อน ให้ทดสอบตัวเลขตามลำดับ',
  },
  notePrompt: { en: 'What does c == len(a) tell you after the inner loop?', th: 'c == len(a) หลังลูปในบอกอะไร' },
  trap: {
    line: 10, code: '    if c == len(a):', habit: null,
    trap: { en: 'Picking a number that looks prime without testing it, or skipping the smaller numbers that pass first.', th: 'เลือกตัวเลขที่ดูเหมือนจำนวนเฉพาะโดยไม่ได้ทดสอบ หรือข้ามตัวเลขที่เล็กกว่าซึ่งผ่านก่อน' },
    rule: { en: 'c == len(a) means every cell left a remainder. Test the numbers in order and stop at the first one that passes.', th: 'c == len(a) แปลว่าทุกช่องหารแล้วเหลือเศษ ทดสอบตัวเลขตามลำดับ แล้วหยุดที่ตัวแรกที่ผ่าน' },
  },
};
