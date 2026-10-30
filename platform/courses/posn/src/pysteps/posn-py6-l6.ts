// PY6 L6: building a list with append (module 6, lists; my 24 Oct 15:54 START, built on its recommendation under the
// Owner's 11:40 rule). Our own programs, fix and write code steps (Show me how full: lists are new), and two steps on
// POSN camp 1 selection test 2569 Q64 and Q65 (the paper gives the steps in words: here they are written in Python,
// with the 4 choices as printed), recorded with CPython (scripts/py-run-steps.py); the right answers, code cases,
// references and "Show me how" plans are in pysteps-keys/posn-py6-l6.json, not here.
import type { PyStepsLesson } from './types.ts';

export const posnPy6L6: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py6-l6', module: 'posn-py-lists', order: 6, time: 25, language: 'python',
  title: { en: 'The stepping stones: building a list', th: 'หินก้าว: สร้างลิสต์' },
  story: {
    en: 'Captain Tao\'s crew lays stepping stones across a stream. Nana starts with an empty list and adds the number of each stone as it goes down, so the whole path is kept in order.',
    th: 'ลูกเรือของกัปตันเต๋าวางหินก้าวข้ามลำธาร นานาเริ่มจากลิสต์ว่าง แล้วเติมเลขของหินแต่ละก้อนตอนที่วางลงไป ทางเดินทั้งหมดจึงถูกเก็บไว้ตามลำดับ',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: {
        en: '[] is an empty list, and a.append(x) adds x to the end of a. What shows on the screen? Pick 1, then press \'Check\'. Just guess, this one has no points.',
        th: '[] คือลิสต์ว่าง และ a.append(x) เติม x ต่อท้ายลิสต์ a จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ทายได้เลย ข้อนี้ไม่คิดคะแนน',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '[4, 7] 2', th: '[4, 7] 2' }, note: { en: '4 goes in first and 7 is added after it, so the list has 2 cells.', th: '4 เข้าไปก่อน แล้ว 7 ต่อท้าย ลิสต์จึงมี 2 ช่อง' } },
        { id: 'b', text: { en: '[7, 4] 2', th: '[7, 4] 2' }, note: { en: 'append adds to the end, so the value added first stays first.', th: 'append เติมต่อท้าย ค่าที่เติมก่อนจึงอยู่หน้า' } },
        { id: 'c', text: { en: '[4, 7] 7', th: '[4, 7] 7' }, note: { en: 'len counts the cells. It does not give the last value.', th: 'len นับจำนวนช่อง ไม่ได้ให้ค่าตัวสุดท้าย' } },
        { id: 'd', text: { en: '4 7 2', th: '4 7 2' }, note: { en: 'print shows a list with its square brackets and commas.', th: 'print แสดงลิสต์พร้อมวงเล็บเหลี่ยมและจุลภาค' } },
      ] },
    },
    {
      id: 'build', phase: 'learn', program: 'build', runner: 'build', points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch a and i. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ ดูค่า a และ i 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Watch what a looks like before the loop, and count how many times a.append runs.',
        th: 'ดูว่า a เป็นอย่างไรก่อนเข้าลูป แล้วนับว่า a.append ทำงานกี่ครั้ง',
        math: [{ en: 'one a.append per round → one more cell per round', th: 'a.append 1 ครั้งต่อรอบ → ลิสต์ยาวขึ้น 1 ช่องต่อรอบ' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'a starts as an empty list, [].', th: 'a เริ่มต้นเป็นลิสต์ว่าง []' }, note: { en: 'a = [] makes a list with no cells yet.', th: 'a = [] สร้างลิสต์ที่ยังไม่มีช่องเลย' } },
        { id: 'b', text: { en: 'a.append(i * i) puts the new value at the front of a.', th: 'a.append(i * i) ใส่ค่าใหม่ไว้หน้าสุดของ a' }, note: { en: 'append adds at the end, so the values stay in the order they are made.', th: 'append เติมต่อท้าย ค่าจึงเรียงตามลำดับที่สร้างขึ้น' } },
        { id: 'c', text: { en: 'After the loop, len(a) is 4.', th: 'หลังลูป len(a) เท่ากับ 4' }, note: { en: 'i takes 1, 2, 3 and 4, and every round adds one cell.', th: 'i มีค่า 1, 2, 3 และ 4 และทุกรอบเติม 1 ช่อง' } },
        { id: 'd', text: { en: 'a.append(i * i) also changes i.', th: 'a.append(i * i) ทำให้ i เปลี่ยนด้วย' }, note: { en: 'append changes only the list a. i = i + 1 is the line that moves i.', th: 'append เปลี่ยนแค่ลิสต์ a บรรทัด i = i + 1 ต่างหากที่ทำให้ i เปลี่ยน' } },
      ] },
    },
    {
      id: 'field', phase: 'practise', program: 'field', points: 2,
      prompt: {
        en: 'This time n starts at 6 and goes down by 2 each round, and every n is added to the list. What shows on the screen? Pick 1, then press \'Check\'.',
        th: 'รอบนี้ n เริ่มที่ 6 และลดลงรอบละ 2 แล้วเติม n ทุกค่าลงในลิสต์ จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Write down n for every round, and check n > 0 before each one.',
        th: 'เขียนค่า n ของทุกรอบ และตรวจ n > 0 ก่อนทุกรอบ',
        math: [{ en: 'n > 0 is False → the loop stops before append', th: 'n > 0 เป็น False → ลูปหยุดก่อนถึง append' }],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '[6, 4, 2, 0]', th: '[6, 4, 2, 0]' }, note: { en: 'When n is 0, n > 0 is False, so 0 is never added.', th: 'เมื่อ n เป็น 0 เงื่อนไข n > 0 เป็น False จึงไม่มีการเติม 0' } },
        { id: 'b', text: { en: '[6, 4, 2]', th: '[6, 4, 2]' }, note: { en: '6, 4 and 2 pass n > 0 and are added in that order. Then n is 0 and the loop stops.', th: '6, 4 และ 2 ผ่าน n > 0 และถูกเติมตามลำดับนั้น จากนั้น n เป็น 0 ลูปจึงหยุด' } },
        { id: 'c', text: { en: '[2, 4, 6]', th: '[2, 4, 6]' }, note: { en: 'append adds at the end, so the first value added stays first.', th: 'append เติมต่อท้าย ค่าที่เติมก่อนจึงอยู่หน้า' } },
        { id: 'd', text: { en: '[6, 4]', th: '[6, 4]' }, note: { en: 'Trace once more: when n is 2, n > 0 is still True.', th: 'ลองไล่อีกครั้ง: เมื่อ n เป็น 2 เงื่อนไข n > 0 ยังเป็น True' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: {
        en: 'Something is missing on line 4 (the ____). Pick the tile that makes the screen show [1, 4, 9], then press \'Check\'. If it is not right, you will see what that tile really does, and you can try another.',
        th: 'บรรทัด 4 มีบางอย่างหายไป (ตรง ____) {learner} เลือกชิ้นที่ทำให้จอขึ้น [1, 4, 9] แล้วกด \'ตรวจคำตอบ\' ถ้ายังไม่ใช่ จะได้เห็นว่าชิ้นนั้นทำให้เกิดอะไร แล้วลองชิ้นอื่นได้',
      },
      hint: {
        en: 'i is 1, 2 and 3. Which tile turns them into 1, 4 and 9?',
        th: 'i มีค่า 1, 2 และ 3 ชิ้นไหนเปลี่ยนค่าเหล่านี้เป็น 1, 4 และ 9',
        math: [{ en: '1 × 1 = 1, 2 × 2 = 4, 3 × 3 = 9', th: '1 × 1 = 1, 2 × 2 = 4, 3 × 3 = 9' }],
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'sq', text: { en: 'i * i', th: 'i * i' }, note: { en: 'i * i adds 1, 4 and 9.', th: 'i * i เติม 1, 4 และ 9' } },
        { id: 'i', text: { en: 'i', th: 'i' }, note: { en: 'i adds each i as it is: 1, 2 and 3.', th: 'i เติมค่า i ตรง ๆ: 1, 2 และ 3' } },
        { id: 'dbl', text: { en: 'i + i', th: 'i + i' }, note: { en: 'i + i doubles: 2, 4 and 6.', th: 'i + i ได้ค่าสองเท่า: 2, 4 และ 6' } },
      ] },
    },
    {
      id: 'q64', phase: 'practise', program: 'q64', points: 2,
      source: { en: 'POSN camp 1 selection test 2569, question 64: the steps as printed in words, written here in Python, and the 4 choices as printed.', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 64: ขั้นตอนที่พิมพ์เป็นคำบรรยายในข้อสอบ เขียนเป็น Python ที่นี่ และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ' },
      prompt: {
        en: 'From a real POSN paper: n keeps changing by three rules until it is 1, and every n goes into seq. We enter 8. What shows on the screen? Pick 1, then press \'Check\'.',
        th: 'จากข้อสอบ สอวน. จริง: n เปลี่ยนไปตามกฎ 3 ข้อจนกลายเป็น 1 และ n ทุกค่าถูกเติมลงใน seq ป้อน 8 จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Test the rules from the top: the even rule comes before the multiple-of-3 rule.',
        th: 'ตรวจกฎจากบนลงล่าง: กฎเลขคู่มาก่อนกฎหารด้วย 3 ลงตัว',
        math: [{ en: 'n even → n // 2', th: 'n เป็นเลขคู่ → n // 2' }],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '[8, 4, 2, 1]', th: '[8, 4, 2, 1]' }, note: { en: '8, 4 and 2 are even, so each is halved, and 1 is added after the loop.', th: '8, 4 และ 2 เป็นเลขคู่ จึงถูกหารครึ่งทีละตัว และ 1 ถูกเติมหลังลูป' } },
        { id: 'b', text: { en: '[4, 2, 1]', th: '[4, 2, 1]' }, note: { en: 'seq.append(n) runs before n changes, so the first n is kept too.', th: 'seq.append(n) ทำงานก่อน n เปลี่ยน n ตัวแรกจึงถูกเก็บด้วย' } },
        { id: 'c', text: { en: '[8, 3, 2, 1]', th: '[8, 3, 2, 1]' }, note: { en: '8 is even, and the even test comes first, so 8 is halved.', th: '8 เป็นเลขคู่ และกฎเลขคู่ถูกตรวจก่อน 8 จึงถูกหารครึ่ง' } },
        { id: 'd', text: { en: '[3, 2, 1]', th: '[3, 2, 1]' }, note: { en: 'The first n goes in before it changes, and an even n is halved.', th: 'n ตัวแรกถูกเติมก่อนเปลี่ยนค่า และ n ที่เป็นเลขคู่จะถูกหารครึ่ง' } },
      ] },
    },
    {
      id: 'fix', phase: 'fix', points: 5,
      prompt: {
        en: 'Read n. Keep halving n with n // 2, and put every value in the list a, down to 1 (1 included). In the example we enter 10, so the screen should show [10, 5, 2, 1]. Press \'Run\' first, fix the bugs, then press \'Check\'. Careful: there is more than one bug.',
        th: 'รับค่า n แล้วหารครึ่งด้วย n // 2 ไปเรื่อย ๆ เติมทุกค่าลงในลิสต์ a จนถึง 1 (รวม 1 ด้วย) ในตัวอย่าง ป้อน 10 จอจึงควรขึ้น [10, 5, 2, 1] {learner} กด \'รัน\' ดูก่อน แก้บั๊กให้ถูก แล้วกด \'ตรวจคำตอบ\' ระวังนะ บั๊กมีมากกว่า 1 ที่',
      },
      hint: {
        en: 'Press \'Run\' with 10: the program stops with an error. a.append(n) changes a by itself and gives back None, so a = a.append(n) loses the list. And 1 must go into the list too.',
        th: 'กด \'รัน\' แล้วป้อน 10: โปรแกรมหยุดพร้อมข้อผิดพลาด a.append(n) เปลี่ยน a ได้เองและคืนค่า None ออกมา a = a.append(n) จึงทำให้ลิสต์หายไป และ 1 ต้องอยู่ในลิสต์ด้วย',
        math: [
          { en: 'a.append(n) on its own line, no a = in front', th: 'a.append(n) อยู่บรรทัดเดียว ไม่มี a = ข้างหน้า' },
          { en: '1 included → while n >= 1', th: 'รวม 1 ด้วย → while n >= 1' },
        ],
      },
      ask: { kind: 'code', mode: 'fix',
        starter: 'n = int(input())\na = []\nwhile n > 1:\n    a = a.append(n)\n    n = n // 2\nprint(a)\n',
        visibleCases: [{ id: 'case-1', input: ['10'], expected: ['[10, 5, 2, 1]'] }], skeleton: 'n = int(input())\na = []\n# check: does 1 go into the list too?\nwhile n ___ 1:\n    # check: append changes a by itself\n    ___\n    n = n // 2\nprint(a)\n', skeletonTh: 'n = int(input())\na = []\n# ตรวจดู: 1 ต้องอยู่ในลิสต์ด้วยไหม\nwhile n ___ 1:\n    # ตรวจดู: append เปลี่ยน a ได้เอง\n    ___\n    n = n // 2\nprint(a)\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: {
        en: 'Write a program. Read k, then k numbers, one per line. Put the even numbers into a list, in the order they come, and print the list. In the example we enter 4, then 3, 8, 5 and 6, so the screen should show [8, 6]. Press \'Run\' to try it, then press \'Check\'.',
        th: '{learner} ช่วยเขียนโปรแกรม รับค่า k แล้วรับตัวเลขอีก k ตัว บรรทัดละตัว เติมเฉพาะเลขคู่ลงในลิสต์ตามลำดับที่รับเข้ามา แล้วพิมพ์ลิสต์ ในตัวอย่าง ป้อน 4 แล้วตามด้วย 3, 8, 5 และ 6 จอควรขึ้น [8, 6] กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Start with a = [] before the loop. The loop runs k times: read one number each round, and append it when it is even.',
        th: 'เริ่มด้วย a = [] ก่อนลูป ลูปทำงาน k รอบ: แต่ละรอบรับตัวเลข 1 ตัว และเติมลงลิสต์เมื่อเป็นเลขคู่',
        math: [
          { en: 'x is even ⇔ x % 2 == 0', th: 'x เป็นเลขคู่ ⇔ x % 2 == 0' },
          { en: 'a = [] before the loop, print(a) after it', th: 'a = [] ก่อนลูป และ print(a) หลังลูป' },
        ],
      },
      ask: { kind: 'code', mode: 'write',
        starter: '# 1. Read k, and start with an empty list\n\n# 2. Read k numbers and keep the even ones\n\n# 3. Print the list\n',
        visibleCases: [{ id: 'case-1', input: ['4', '3', '8', '5', '6'], expected: ['[8, 6]'] }], skeleton: '# 1. Read k, and start with an empty list\nk = int(input())\na = ___\ni = 0\nwhile i < k:\n    # 2. One number per round\n    x = int(input())\n    if x % 2 == ___:\n        a.append(x)\n    i = i + 1\n# 3. After the loop: the list\n___\n', skeletonTh: '# 1. รับค่า k และเริ่มด้วยลิสต์ว่าง\nk = int(input())\na = ___\ni = 0\nwhile i < k:\n    # 2. รับตัวเลขรอบละ 1 ตัว\n    x = int(input())\n    if x % 2 == ___:\n        a.append(x)\n    i = i + 1\n# 3. หลังลูป: แสดงลิสต์\n___\n' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2569, question 65: the steps as printed in words, written here in Python, and the 4 choices as printed.', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 65: ขั้นตอนที่พิมพ์เป็นคำบรรยายในข้อสอบ เขียนเป็น Python ที่นี่ และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ' },
      prompt: {
        en: 'Challenge from a real POSN paper! The same three rules, and this time we enter 5. How many numbers are in seq at the end? Pick 1 card, then press \'Check\'. Stuck? Open \'Hint 1\' below.',
        th: 'โจทย์ท้าทายจากข้อสอบ สอวน. จริง! ใช้กฎ 3 ข้อเดิม และรอบนี้ป้อน 5 ตอนจบ seq มีตัวเลขกี่ตัว {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '4', th: '4' }, note: { en: '5 is odd and not a multiple of 3, so the third rule makes it bigger first.', th: '5 เป็นเลขคี่และหารด้วย 3 ไม่ลงตัว กฎข้อที่ 3 จึงทำให้มันใหญ่ขึ้นก่อน' } },
        { id: 'b', text: { en: '6', th: '6' }, note: { en: 'Keep going after 13: n grows again before it falls to 1.', th: 'ไล่ต่อหลัง 13: n ใหญ่ขึ้นอีกครั้งก่อนลดลงไปถึง 1' } },
        { id: 'c', text: { en: '8', th: '8' }, note: { en: 'Count every number, the starting 5 and the last 1 as well.', th: 'นับทุกตัว รวมทั้ง 5 ตัวแรกและ 1 ตัวสุดท้าย' } },
        { id: 'd', text: { en: '10', th: '10' }, note: { en: '5, 26, 13, 66, 33, 12, 6, 3, 2 and 1 go into seq: that is 10 numbers.', th: '5, 26, 13, 66, 33, 12, 6, 3, 2 และ 1 ถูกเติมลงใน seq: รวม 10 ตัว' } },
      ] },
    },
  ],
  hints: [
    { en: 'Start with n = 5 and test the rules from the top for every n. Write each n down: it goes into seq before it changes, and 1 is added after the loop.', th: 'เริ่มที่ n = 5 แล้วตรวจกฎจากบนลงล่างกับ n ทุกค่า เขียน n แต่ละค่าไว้: มันถูกเติมลงใน seq ก่อนเปลี่ยนค่า และ 1 ถูกเติมหลังลูป',
      math: [
        { en: 'n even → n // 2', th: 'n เป็นเลขคู่ → n // 2' },
        { en: 'n a multiple of 3 → n // 3 + 1', th: 'n หารด้วย 3 ลงตัว → n // 3 + 1' },
        { en: 'otherwise → n * 5 + 1', th: 'นอกนั้น → n * 5 + 1' },
      ] },
    { en: 'Step by step (the rule in brackets):', th: 'คิดทีละขั้น (กฎอยู่ในวงเล็บ):',
      math: [
        { en: '5 → 26 (× 5 + 1) → 13 (// 2) → 66 (× 5 + 1) → 33 (// 2)', th: '5 → 26 (× 5 + 1) → 13 (// 2) → 66 (× 5 + 1) → 33 (// 2)' },
        { en: '33 → 12 (// 3 + 1) → 6 (// 2) → 3 (// 2) → 2 (// 3 + 1) → 1 (// 2)', th: '33 → 12 (// 3 + 1) → 6 (// 2) → 3 (// 2) → 2 (// 3 + 1) → 1 (// 2)' },
        { en: 'seq has 10 numbers. Answer: D (ง)', th: 'seq มี 10 ตัว (ข้อ ง)' },
      ] },
  ],
  recap: {
    en: 'Start a list with a = [], then a.append(x) adds x to the end, so the values stay in the order they were made. append changes the list by itself: never write a = a.append(x). To keep every value of a loop, append it before it changes, and remember any value added after the loop.',
    th: 'เริ่มลิสต์ด้วย a = [] แล้ว a.append(x) จะเติม x ต่อท้าย ค่าจึงเรียงตามลำดับที่สร้างขึ้น append เปลี่ยนลิสต์ได้เอง ห้ามเขียน a = a.append(x) ถ้าอยากเก็บทุกค่าในลูป ให้เติมก่อนที่ค่าจะเปลี่ยน และอย่าลืมค่าที่เติมหลังลูป',
  },
  notePrompt: { en: 'Why must a = [] come before the loop and not inside it?', th: 'ทำไม a = [] ต้องอยู่ก่อนลูป ไม่ใช่ในลูป' },
  trap: {
    line: 8, code: '        n = n // 3 + 1', habit: null,
    trap: { en: 'Using n // 3 and forgetting the + 1, or skipping a value while counting.', th: 'ใช้ n // 3 แล้วลืม + 1 หรือข้ามบางค่าไปตอนนับ' },
    rule: { en: 'Test the rules from the top for every n, write every value down, then count them all, the first and the last too.', th: 'ตรวจกฎจากบนลงล่างกับ n ทุกค่า เขียนทุกค่าไว้ แล้วนับให้ครบ รวมทั้งตัวแรกและตัวสุดท้าย' },
  },
};
