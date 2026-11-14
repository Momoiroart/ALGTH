// PY9 L2: giving an answer back with return, and names that stay inside a call (module 9, functions and toolkit; my 24 Oct
// START). Our own programs, fix and write code steps (Show me how full), and our own challenge in the POSN paper's style,
// labelled as ours, recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and
// "Show me how" plans are in pysteps-keys/posn-py9-l2.json, not here.
import type { PyStepsLesson } from './types.ts';

export const posnPy9L2: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py9-l2', module: 'posn-py-functions', order: 2, time: 25, language: 'python',
  title: { en: 'Giving an answer back: return', th: 'ส่งคำตอบกลับ: return' },
  story: {
    en: 'Pong\'s def can print, but Nana wants more: she wants the def to work out a price and hand it back, so the shop can add the bag fee on top. That is what return does.',
    th: 'def ของป๋องพิมพ์ได้แล้ว แต่นานาอยากได้มากกว่านั้น เธออยากให้ def คิดราคาแล้วส่งราคากลับมา ร้านจะได้บวกค่าถุงเพิ่ม นี่คือหน้าที่ของ return',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: {
        en: 'return gives a value back to the line that called the def. What shows on the screen? Pick 1, then press \'Check\'. Just guess, this one has no points.',
        th: 'return ส่งค่ากลับไปให้บรรทัดที่เรียก def จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ทายได้เลย ข้อนี้ไม่คิดคะแนน',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '50', th: '50' }, note: { en: 'add(2, 3) gives back 5, so x is 5 and x * 10 is 50.', th: 'add(2, 3) ส่ง 5 กลับมา x จึงเป็น 5 และ x * 10 เป็น 50' } },
        { id: 'b', text: { en: '5', th: '5' }, note: { en: 'x holds what add gives back, and line 4 multiplies it before printing.', th: 'x เก็บค่าที่ add ส่งกลับมา และบรรทัด 4 คูณค่านั้นก่อนพิมพ์' } },
        { id: 'c', text: { en: '230', th: '230' }, note: { en: 'a and b are numbers, so + adds them. It does not join them.', th: 'a และ b เป็นตัวเลข + จึงบวกกัน ไม่ได้ต่อกัน' } },
        { id: 'd', text: { en: 'Nothing shows', th: 'จอไม่ขึ้นอะไร' }, note: { en: 'return hands the value to line 3, and the print on line 4 shows something.', th: 'return ส่งค่าให้บรรทัด 3 และ print ในบรรทัด 4 แสดงผลออกจอ' } },
      ] },
    },
    {
      id: 'half', phase: 'learn', program: 'half', runner: 'half', points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. There are two boxes called n: watch both. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ มีกล่องชื่อ n อยู่ 2 ใบ ดูทั้งสองใบ 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'A call gets its own boxes, even when a name is the same as one outside. return sends one value back out of the call.',
        th: 'การเรียกแต่ละครั้งมีกล่องของตัวเอง แม้ชื่อจะซ้ำกับกล่องข้างนอก และ return ส่งค่า 1 ค่าออกจากการเรียกกลับไป',
        math: [{ en: 'k = half(n) → k gets what half gives back', th: 'k = half(n) → k ได้ค่าที่ half ส่งกลับมา' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'After the call, the n outside is 5 too.', th: 'หลังการเรียก n ข้างนอกก็เป็น 5 ด้วย' }, note: { en: 'Only the call\'s own n changed. The program\'s n is a different box.', th: 'มีแค่ n ของการเรียกที่เปลี่ยน ส่วน n ของโปรแกรมเป็นกล่องอีกใบ' } },
        { id: 'b', text: { en: 'Inside half, n is a box of the call. Changing it does not change the n outside.', th: 'ใน half กล่อง n เป็นของการเรียก การเปลี่ยนค่าในกล่องนี้ไม่ทำให้ n ข้างนอกเปลี่ยน' }, note: { en: 'The call\'s n goes from 10 to 5, while the program\'s n stays 10.', th: 'n ของการเรียกเปลี่ยนจาก 10 เป็น 5 ส่วน n ของโปรแกรมยังเป็น 10' } },
        { id: 'c', text: { en: 'return shows its value on the screen.', th: 'return แสดงค่าออกจอ' }, note: { en: 'return only hands the value back. Only print shows things on the screen.', th: 'return แค่ส่งค่ากลับ มีแต่ print ที่แสดงผลออกจอ' } },
        { id: 'd', text: { en: 'return n sends 5 back to line 5, so k is 5.', th: 'return n ส่ง 5 กลับไปที่บรรทัด 5 k จึงเป็น 5' }, note: { en: 'The value comes back to the line with the call, and = puts it in k.', th: 'ค่ากลับมาที่บรรทัดที่เรียก แล้ว = ใส่ค่านั้นลงในกล่อง k' } },
      ] },
    },
    {
      id: 'field', phase: 'practise', program: 'field', points: 2,
      prompt: {
        en: 'Pong writes big(a, b) to give back the bigger of two numbers, and calls it twice in one print. What shows on the screen? Pick 1, then press \'Check\'.',
        th: 'ป๋องเขียน big(a, b) ให้ส่งตัวเลขที่มากกว่ากลับมา แล้วเรียกใช้ 2 ครั้งใน print เดียว จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'return stops the def at once. If a > b is True, the line return b never runs.',
        th: 'return หยุด def ทันที ถ้า a > b เป็น True บรรทัด return b จะไม่ได้ทำงานเลย',
        math: [{ en: 'big(5, 1): 5 > 1 is True → return a → 5', th: 'big(5, 1): 5 > 1 เป็น True → return a → 5' }],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '4 7', th: '4 7' }, note: { en: 'big gives back the bigger of its two values, each time.', th: 'big ส่งค่าที่มากกว่าในสองค่ากลับมาทุกครั้ง' } },
        { id: 'b', text: { en: '9 9', th: '9 9' }, note: { en: 'Each call is a new start, with its own a and b.', th: 'การเรียกแต่ละครั้งเริ่มใหม่ และมี a กับ b ของตัวเอง' } },
        { id: 'c', text: { en: '9 7', th: '9 7' }, note: { en: 'big(4, 9) gives back 9 and big(7, 2) gives back 7.', th: 'big(4, 9) ส่ง 9 กลับมา และ big(7, 2) ส่ง 7 กลับมา' } },
        { id: 'd', text: { en: '9', th: '9' }, note: { en: 'print shows a value for each call, one after the other.', th: 'print แสดงค่าของการเรียกแต่ละครั้งต่อกัน' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: {
        en: 'One word is missing on line 2 (the ____). Pick the word that makes the screen show 17. Then press \'Check\'. If it is not right, you will see what that word really does, and you can try another.',
        th: 'บรรทัด 2 มีคำหายไป 1 คำ (ตรง ____) {learner} เลือกคำที่ทำให้จอขึ้น 17 แล้วกด \'ตรวจคำตอบ\' ถ้ายังไม่ใช่ จะได้เห็นว่าคำนั้นทำให้เกิดอะไร แล้วลองคำอื่นได้',
      },
      hint: {
        en: 'Line 3 needs sq(4) to hand a number back, so that x + 1 can work.',
        th: 'บรรทัด 3 ต้องการให้ sq(4) ส่งตัวเลขกลับมา x + 1 จึงจะทำงานได้',
        math: [{ en: 'a def with no return → gives back None', th: 'def ที่ไม่มี return → ส่ง None กลับมา' }],
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'return', text: { en: 'return', th: 'return' }, note: { en: 'return hands 16 back, so x is 16 and x + 1 is 17.', th: 'return ส่ง 16 กลับมา x จึงเป็น 16 และ x + 1 เป็น 17' } },
        { id: 'print', text: { en: 'print', th: 'print' }, note: { en: 'print shows 16 but hands nothing back, so x is None, and None + 1 is a TypeError.', th: 'print แสดง 16 แต่ไม่ได้ส่งอะไรกลับมา x จึงเป็น None และ None + 1 เป็น TypeError' } },
        { id: 'str', text: { en: 'str', th: 'str' }, note: { en: 'str(n * n) makes a text and then drops it. sq hands back None, so x + 1 is a TypeError.', th: 'str(n * n) สร้างข้อความแล้วทิ้งไป sq ส่ง None กลับมา x + 1 จึงเป็น TypeError' } },
      ] },
    },
    {
      id: 'fix', phase: 'fix', points: 5,
      prompt: {
        en: 'The shop adds 20 baht for a bag. The program should show the price times how many, plus 20. In the example we enter 12 and 3, so the screen should show 56. Press \'Run\' first, fix the bugs, then press \'Check\'. Careful: there is more than one bug.',
        th: 'ร้านคิดค่าถุงเพิ่ม 20 บาท โปรแกรมควรแสดงราคาคูณจำนวนชิ้น แล้วบวก 20 ในตัวอย่าง ป้อน 12 และ 3 จอจึงควรขึ้น 56 {learner} กด \'รัน\' ดูก่อน แก้บั๊กให้ถูก แล้วกด \'ตรวจคำตอบ\' ระวังนะ บั๊กมีมากกว่า 1 ที่',
      },
      hint: {
        en: 'Press \'Run\' and read the error. A def with no return hands back None. And input() gives text, so turn it into a number first.',
        th: 'กด \'รัน\' แล้วอ่านข้อความแจ้งข้อผิดพลาด def ที่ไม่มี return ส่ง None กลับมา และ input() ให้ข้อความ จึงต้องเปลี่ยนเป็นตัวเลขก่อน',
        math: [
          { en: 'return total → the call gives back total', th: 'return total → การเรียกส่ง total กลับมา' },
          { en: 'int("3") → 3', th: 'int("3") → 3' },
        ],
      },
      ask: { kind: 'code', mode: 'fix',
        starter: 'def cost(price, qty):\n    total = price * qty\na = int(input())\nb = input()\nprint(cost(a, b) + 20)\n',
        visibleCases: [{ id: 'case-1', input: ['12', '3'], expected: ['56'] }], skeleton: 'def cost(price, qty):\n    total = price * qty\n    # check: does cost hand its answer back?\n    ___\na = int(input())\n# check: is b a number?\nb = ___\nprint(cost(a, b) + 20)\n', skeletonTh: 'def cost(price, qty):\n    total = price * qty\n    # ตรวจดู: cost ส่งคำตอบกลับไหม\n    ___\na = int(input())\n# ตรวจดู: b เป็นตัวเลขไหม\nb = ___\nprint(cost(a, b) + 20)\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: {
        en: 'Write a def biggest(a, b, c) that gives back the biggest of three numbers, without using max(). Then read three numbers, one on each line, and print biggest(a, b, c). In the example we enter 4, 9 and 2, so the screen should show 9. Press \'Run\' to try it, then press \'Check\'.',
        th: '{learner} ช่วยเขียน def biggest(a, b, c) ที่ส่งตัวเลขที่มากที่สุดในสามตัวกลับมา โดยไม่ใช้ max() แล้วรับตัวเลข 3 ตัว บรรทัดละ 1 ตัว และพิมพ์ biggest(a, b, c) ในตัวอย่าง ป้อน 4, 9 และ 2 จอควรขึ้น 9 กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Keep the biggest so far in m. Start with a, then let b and c take its place if they are bigger. Last, return m.',
        th: 'เก็บค่าที่มากที่สุดเท่าที่เจอไว้ใน m เริ่มจาก a แล้วให้ b และ c แทนที่ถ้ามากกว่า สุดท้าย return m',
        math: [{ en: 'm = 1, then 6 > 1 → m = 6', th: 'm = 1 แล้ว 6 > 1 → m = 6' }],
      },
      ask: { kind: 'code', mode: 'write',
        starter: '# 1. A def that gives back the biggest of a, b and c\n\n# 2. Read three numbers\n\n# 3. Print what biggest gives back\n',
        visibleCases: [{ id: 'case-1', input: ['4', '9', '2'], expected: ['9'] }], skeleton: '# 1. A def that gives back the biggest of a, b and c\ndef biggest(a, b, c):\n    m = a\n    if b > m:\n        m = ___\n    if c > m:\n        m = ___\n    return ___\n# 2. Read three numbers\na = int(input())\nb = int(input())\nc = int(input())\n# 3. Print what biggest gives back\nprint(biggest(a, b, c))\n', skeletonTh: '# 1. def ที่ส่งค่าที่มากที่สุดใน a, b และ c กลับมา\ndef biggest(a, b, c):\n    m = a\n    if b > m:\n        m = ___\n    if c > m:\n        m = ___\n    return ___\n# 2. รับตัวเลข 3 ตัว\na = int(input())\nb = int(input())\nc = int(input())\n# 3. พิมพ์ค่าที่ biggest ส่งกลับมา\nprint(biggest(a, b, c))\n' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'Our own question in the style of the POSN camp 1 selection test (functions). It is not from a paper.', th: 'โจทย์ของเราเอง เขียนตามแนวข้อสอบคัดเลือกค่าย 1 สอวน. (หัวข้อฟังก์ชัน) ไม่ได้มาจากข้อสอบจริง' },
      prompt: {
        en: 'Challenge in the POSN style! f changes its n and then gives back n * 2. The program also has a box called n. What shows on the screen? Pick 1 card, then press \'Check\'. Stuck? Open \'Hint 1\' below.',
        th: 'โจทย์ท้าทายแนว สอวน.! f เปลี่ยนค่า n ของตัวเอง แล้วส่ง n * 2 กลับมา และโปรแกรมก็มีกล่องชื่อ n เหมือนกัน จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '7 14', th: '7 14' }, note: { en: 'The n inside f is a box of the call. The program\'s own n never changes.', th: 'n ใน f เป็นกล่องของการเรียก n ของโปรแกรมเองไม่เปลี่ยนเลย' } },
        { id: 'b', text: { en: '4 8', th: '4 8' }, note: { en: 'f adds 3 to its own n before it multiplies by 2.', th: 'f บวก 3 กับ n ของตัวเองก่อนคูณ 2' } },
        { id: 'c', text: { en: '4 14', th: '4 14' }, note: { en: 'Inside f, n becomes 7 and f gives back 14. The program\'s n is still 4.', th: 'ใน f n กลายเป็น 7 และ f ส่ง 14 กลับมา ส่วน n ของโปรแกรมยังเป็น 4' } },
        { id: 'd', text: { en: '7 7', th: '7 7' }, note: { en: 'return n * 2 hands back twice the call\'s n.', th: 'return n * 2 ส่งค่าสองเท่าของ n ในการเรียกกลับมา' } },
      ] },
    },
  ],
  hints: [
    { en: 'Draw two boxes called n: one for the program and one for the call f(n). Only return sends a value out of the call.', th: 'วาดกล่องชื่อ n 2 ใบ: ใบหนึ่งของโปรแกรม อีกใบของการเรียก f(n) มีแต่ return ที่ส่งค่าออกจากการเรียก',
      math: [{ en: 'n = 4 → m = f(4)', th: 'n = 4 → m = f(4)' }] },
    { en: 'Step by step:', th: 'คิดทีละขั้น:',
      math: [
        { en: 'Inside f: n = 4 + 3 = 7, return 7 * 2 → 14', th: 'ใน f: n = 4 + 3 = 7, return 7 * 2 → 14' },
        { en: 'Outside: n is still 4, and m = 14', th: 'ข้างนอก: n ยังเป็น 4 และ m = 14' },
        { en: 'print(n, m) shows 4 14. Answer: C (ค)', th: 'print(n, m) จอขึ้น 4 14 (ข้อ ค)' },
      ] },
  ],
  recap: {
    en: 'return hands a value back to the line that called the def, and stops the def there. A def with no return hands back None. print shows a value on the screen; return passes it on so the program can keep using it. The names inside a def, even one with the same name as outside, are boxes of that call only.',
    th: 'return ส่งค่ากลับไปให้บรรทัดที่เรียก def และหยุด def ตรงนั้น def ที่ไม่มี return ส่ง None กลับมา print แสดงค่าออกจอ ส่วน return ส่งค่าต่อให้โปรแกรมใช้ต่อได้ ชื่อใน def แม้จะซ้ำกับชื่อข้างนอก ก็เป็นกล่องของการเรียกครั้งนั้นเท่านั้น',
  },
  notePrompt: { en: 'What is the difference between print and return?', th: 'print กับ return ต่างกันอย่างไร' },
  trap: {
    line: 2, code: '    n = n + 3', habit: null,
    trap: { en: 'Thinking n = n + 3 inside f changes the program\'s n too.', th: 'คิดว่า n = n + 3 ใน f ทำให้ n ของโปรแกรมเปลี่ยนด้วย' },
    rule: { en: 'Names made inside a def belong to that call. Only return sends a value out.', th: 'ชื่อที่สร้างใน def เป็นของการเรียกครั้งนั้น มีแต่ return ที่ส่งค่าออกมา' },
  },
};
