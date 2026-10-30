// PY7 L2: changing case and building text (module 7, strings; my 24 Oct 16:38 START). Our own programs, fix and write code
// steps (Show me how full), and the challenge on POSN camp 1 selection test 2568 Q45 (its code, spacing as printed, and its
// 4 choices as printed), recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and
// "Show me how" plans are in pysteps-keys/posn-py7-l2.json, not here.
import type { PyStepsLesson } from './types.ts';

export const posnPy7L2: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py7-l2', module: 'posn-py-strings', order: 2, time: 25, language: 'python',
  title: { en: 'Changing case and building text', th: 'เปลี่ยนตัวพิมพ์และสร้างข้อความ' },
  story: {
    en: 'Nana writes name cards for the garden party. Some names come in all small letters and some in all capitals, so Pong builds each card letter by letter and makes every name look right.',
    th: 'นานาเขียนป้ายชื่อสำหรับงานเลี้ยงในสวน บางชื่อเป็นตัวพิมพ์เล็กทั้งหมด บางชื่อเป็นตัวพิมพ์ใหญ่ทั้งหมด ป๋องจึงสร้างป้ายทีละตัวอักษร และทำให้ทุกชื่อดูถูกต้อง',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: {
        en: 'w.upper() gives a copy of w in capital letters, and w.lower() gives one in small letters. What shows on the screen? Pick 1, then press \'Check\'. Just guess, this one has no points.',
        th: 'w.upper() ให้สำเนาของ w ที่เป็นตัวพิมพ์ใหญ่ และ w.lower() ให้สำเนาที่เป็นตัวพิมพ์เล็ก จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ทายได้เลย ข้อนี้ไม่คิดคะแนน',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: 'Tea tea', th: 'Tea tea' }, note: { en: 'upper() makes every letter a capital, not only the first one.', th: 'upper() ทำให้ทุกตัวอักษรเป็นตัวพิมพ์ใหญ่ ไม่ใช่แค่ตัวแรก' } },
        { id: 'b', text: { en: 'TEA tea', th: 'TEA tea' }, note: { en: 'upper() turns every letter into a capital, and lower() every letter into a small one.', th: 'upper() เปลี่ยนทุกตัวอักษรเป็นตัวพิมพ์ใหญ่ และ lower() เปลี่ยนทุกตัวเป็นตัวพิมพ์เล็ก' } },
        { id: 'c', text: { en: 'TEA Tea', th: 'TEA Tea' }, note: { en: 'lower() makes every letter small, the T too.', th: 'lower() ทำให้ทุกตัวอักษรเป็นตัวพิมพ์เล็ก รวมถึง T ด้วย' } },
        { id: 'd', text: { en: 'tea TEA', th: 'tea TEA' }, note: { en: 'print shows its values in order, and w.upper() comes first.', th: 'print แสดงค่าตามลำดับ และ w.upper() มาก่อน' } },
      ] },
    },
    {
      id: 'build', phase: 'learn', program: 'build', runner: 'build', points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch s[i] and out. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ ดู s[i] และ out 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Watch out after each round. What is added each time?',
        th: 'ดู out หลังจบแต่ละรอบ แต่ละรอบเพิ่มอะไรเข้าไป',
        math: [{ en: '"c".upper() → "C"', th: '"c".upper() → "C"' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'Each round adds one capital letter and then a -.', th: 'แต่ละรอบเพิ่มตัวพิมพ์ใหญ่ 1 ตัว แล้วตามด้วย -' }, note: { en: 's[i].upper() + "-" adds 2 characters each round.', th: 's[i].upper() + "-" เพิ่ม 2 ตัวอักขระในแต่ละรอบ' } },
        { id: 'b', text: { en: 's[i].upper() changes s itself into capitals.', th: 's[i].upper() เปลี่ยน s เองให้เป็นตัวพิมพ์ใหญ่' }, note: { en: 'upper() gives a new text. Watch s in the boxes: it stays the same to the end.', th: 'upper() ให้ข้อความใหม่ ลองดู s ในกล่องตัวแปร s ยังเหมือนเดิมจนจบ' } },
        { id: 'c', text: { en: 'out ends with a -, because every round adds one after its letter.', th: 'out ลงท้ายด้วย - เพราะทุกรอบเติม - หลังตัวอักษรของรอบนั้น' }, note: { en: 'The last round adds a - too, after its letter.', th: 'รอบสุดท้ายก็เติม - หลังตัวอักษรเหมือนกัน' } },
        { id: 'd', text: { en: 'out = out + … puts the new piece in front of out.', th: 'out = out + … ใส่ชิ้นใหม่ไว้หน้า out' }, note: { en: 'out is on the left of +, so the new piece goes after it.', th: 'out อยู่ทางซ้ายของ + ชิ้นใหม่จึงไปต่อท้าย' } },
      ] },
    },
    {
      id: 'field', phase: 'practise', program: 'field', points: 2,
      prompt: {
        en: 'Now only some rounds use upper(). What shows on the screen? Pick 1, then press \'Check\'.',
        th: 'รอบนี้มีแค่บางรอบที่ใช้ upper() จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Write i under each letter. For which i is i % 2 == 0 True?',
        th: 'เขียนค่า i ใต้ตัวอักษรแต่ละตัว i ค่าไหนบ้างที่ทำให้ i % 2 == 0 เป็น True',
        math: [{ en: 'i % 2 == 0 → i = 0, 2, 4 …', th: 'i % 2 == 0 → i = 0, 2, 4 …' }],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: 'BaNaNa', th: 'BaNaNa' }, note: { en: 'Indexes 0, 2 and 4 get upper(), and the others stay as they are.', th: 'เลขตำแหน่ง 0, 2 และ 4 ผ่าน upper() ส่วนตัวอื่นเหมือนเดิม' } },
        { id: 'b', text: { en: 'bAnAnA', th: 'bAnAnA' }, note: { en: 'i % 2 == 0 is True at the even indexes, and the first letter is index 0, an even one.', th: 'i % 2 == 0 เป็น True ที่เลขตำแหน่งคู่ และตัวอักษรตัวแรกคือเลขตำแหน่ง 0 ซึ่งเป็นเลขคู่' } },
        { id: 'c', text: { en: 'BANANA', th: 'BANANA' }, note: { en: 'Only the rounds where i % 2 == 0 add a capital. The others add s[i] as it is.', th: 'มีแค่รอบที่ i % 2 == 0 ที่เพิ่มตัวพิมพ์ใหญ่ รอบอื่นเพิ่ม s[i] ตามเดิม' } },
        { id: 'd', text: { en: 'Banana', th: 'Banana' }, note: { en: 'The test is i % 2 == 0, not i == 0, so it is True every second round.', th: 'เงื่อนไขคือ i % 2 == 0 ไม่ใช่ i == 0 จึงเป็น True ทุกรอบเว้นรอบ' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: {
        en: 'One method is missing on line 5 (the ____). Pick the method that makes the screen show HELLO, then press \'Check\'. If it is not right, you will see what that method really does, and you can try another.',
        th: 'บรรทัด 5 มีเมธอดหายไป 1 ตัว (ตรง ____) {learner} เลือกเมธอดที่ทำให้จอขึ้น HELLO แล้วกด \'ตรวจคำตอบ\' ถ้ายังไม่ใช่ จะได้เห็นว่าเมธอดนั้นทำให้เกิดอะไร แล้วลองตัวอื่นได้',
      },
      hint: {
        en: 'Which method makes a letter a capital, whatever it was before?',
        th: 'เมธอดไหนทำให้ตัวอักษรเป็นตัวพิมพ์ใหญ่ ไม่ว่าเดิมจะเป็นแบบไหน',
        math: [{ en: '"e" → "E", and "H" stays "H"', th: '"e" → "E" และ "H" ยังเป็น "H"' }],
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'lower', text: { en: 'lower', th: 'lower' }, note: { en: 'lower() makes every letter small, the H too.', th: 'lower() ทำให้ทุกตัวอักษรเป็นตัวพิมพ์เล็ก รวมถึง H ด้วย' } },
        { id: 'swapcase', text: { en: 'swapcase', th: 'swapcase' }, note: { en: 'swapcase() flips each letter: capitals become small and small letters become capitals.', th: 'swapcase() สลับตัวพิมพ์ของแต่ละตัว ตัวพิมพ์ใหญ่กลายเป็นตัวเล็ก และตัวเล็กกลายเป็นตัวพิมพ์ใหญ่' } },
        { id: 'upper', text: { en: 'upper', th: 'upper' }, note: { en: 'Every letter comes out as a capital, and the H stays one.', th: 'ทุกตัวอักษรออกมาเป็นตัวพิมพ์ใหญ่ และ H ก็ยังเป็นตัวพิมพ์ใหญ่' } },
      ] },
    },
    {
      id: 'fix', phase: 'fix', points: 5,
      prompt: {
        en: 'Make a name card: the first letter a capital and the rest small. w[1:] is the rest of the word, from index 1 to the end. In the example we enter pYTHON, so the screen should show Python. Press \'Run\' first, fix the bugs, then press \'Check\'. Careful: there is more than one bug.',
        th: 'ทำป้ายชื่อ: ตัวอักษรตัวแรกเป็นตัวพิมพ์ใหญ่ ที่เหลือเป็นตัวพิมพ์เล็ก w[1:] คือส่วนที่เหลือของคำ ตั้งแต่เลขตำแหน่ง 1 ไปจนสุด ในตัวอย่าง ป้อน pYTHON จอจึงควรขึ้น Python {learner} กด \'รัน\' ดูก่อน แก้บั๊กให้ถูก แล้วกด \'ตรวจคำตอบ\' ระวังนะ บั๊กมีมากกว่า 1 ที่',
      },
      hint: {
        en: 'Press \'Run\': Python stops with a TypeError. A method needs () to run. And does w[1] hold the rest of the word, or one letter?',
        th: 'กด \'รัน\' Python หยุดพร้อม TypeError เมธอดต้องมี () จึงจะทำงาน แล้ว w[1] เก็บส่วนที่เหลือของคำ หรือแค่ตัวอักษรตัวเดียว',
        math: [
          { en: 'w.upper → the method itself; w.upper() → its result', th: 'w.upper → ตัวเมธอดเอง ส่วน w.upper() → ผลลัพธ์ของมัน' },
          { en: 'w[1] → one letter', th: 'w[1] → ตัวอักษร 1 ตัว' },
        ],
      },
      ask: { kind: 'code', mode: 'fix',
        starter: 'w = input()\nprint(w[0].upper + w[1].lower())\n',
        visibleCases: [{ id: 'case-1', input: ['pYTHON'], expected: ['Python'] }], skeleton: 'w = input()\n# check: does a method run without ()?\n# check: one letter, or the rest of the word?\nprint(w[0].___ + w[___].lower())\n', skeletonTh: 'w = input()\n# ตรวจดู: เมธอดทำงานได้โดยไม่มี () ไหม\n# ตรวจดู: ตัวอักษรตัวเดียว หรือส่วนที่เหลือของคำ\nprint(w[0].___ + w[___].lower())\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: {
        en: 'Write a program. Read a word and print its letters with a - between each pair, and no - at the start or the end. In the example we enter cat, so the screen should show c-a-t. Press \'Run\' to try it, then press \'Check\'.',
        th: '{learner} ช่วยเขียนโปรแกรม รับคำมา 1 คำ แล้วพิมพ์ตัวอักษรของคำนั้นโดยมี - คั่นระหว่างตัวอักษรแต่ละคู่ และไม่มี - ที่ต้นหรือท้าย ในตัวอย่าง ป้อน cat จอควรขึ้น c-a-t กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Start out with the first letter. Then each round adds a - and the next letter.',
        th: 'เริ่ม out ด้วยตัวอักษรตัวแรก จากนั้นแต่ละรอบเติม - แล้วตามด้วยตัวอักษรตัวถัดไป',
        math: [{ en: 'one round: out + "-" + w[i]', th: 'หนึ่งรอบ: out + "-" + w[i]' }],
      },
      ask: { kind: 'code', mode: 'write',
        starter: '# 1. Read the word\n\n# 2. Start with the first letter, then add - and each next letter\n\n# 3. Print the result\n',
        visibleCases: [{ id: 'case-1', input: ['cat'], expected: ['c-a-t'] }], skeleton: '# 1. Read the word\nw = input()\nout = w[___]\ni = 1\n# 2. A - and the next letter, each round\nwhile i < len(w):\n    out = out + ___ + w[i]\n    i = i + 1\n# 3. The letters with - between\nprint(out)\n', skeletonTh: '# 1. รับคำ\nw = input()\nout = w[___]\ni = 1\n# 2. แต่ละรอบเติม - แล้วตามด้วยตัวอักษรถัดไป\nwhile i < len(w):\n    out = out + ___ + w[i]\n    i = i + 1\n# 3. ตัวอักษรที่มี - คั่น\nprint(out)\n' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2568, question 45: the code (spacing as printed) and the 4 choices as printed.', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2568 ข้อ 45: โค้ด (เว้นวรรคตามที่พิมพ์) และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ' },
      prompt: {
        en: 'Challenge from a real POSN paper! Even indexes go through lower() and odd ones through upper(), but watch the second if. What shows on the screen? Pick 1 card, then press \'Check\'. Stuck? Open \'Hint 1\' below.',
        th: 'โจทย์ท้าทายจากข้อสอบ สอวน. จริง! เลขตำแหน่งคู่ผ่าน lower() และเลขตำแหน่งคี่ผ่าน upper() แต่ระวัง if ตัวที่สอง จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: 'pOstEsT', th: 'pOstEsT' }, note: { en: 'i takes 0, 1, 2, 4, 5, 6 and 7: index 3, the N, is skipped. Even indexes come out small and odd ones capital.', th: 'i เป็น 0, 1, 2, 4, 5, 6 และ 7: เลขตำแหน่ง 3 คือ N ถูกข้ามไป เลขตำแหน่งคู่ออกมาเป็นตัวเล็ก และเลขคี่เป็นตัวพิมพ์ใหญ่' } },
        { id: 'b', text: { en: 'pOsNtEsT', th: 'pOsNtEsT' }, note: { en: 'Look at the second if: when i reaches 3, it moves i on once more, so one letter never gets printed.', th: 'ดู if ตัวที่สอง: เมื่อ i ถึง 3 มันเลื่อน i ไปอีกหนึ่ง ตัวอักษรหนึ่งตัวจึงไม่ถูกพิมพ์เลย' } },
        { id: 'c', text: { en: 'PoNTeSt', th: 'PoNTeSt' }, note: { en: 'i % 2 == 0 sends index 0 to lower(), so the first letter comes out small. Then check which letter the second if skips.', th: 'i % 2 == 0 ส่งเลขตำแหน่ง 0 ไปที่ lower() ตัวอักษรตัวแรกจึงออกมาเป็นตัวเล็ก แล้วดูว่า if ตัวที่สองข้ามตัวอักษรตัวไหน' } },
        { id: 'd', text: { en: 'PoSnTeSt', th: 'PoSnTeSt' }, note: { en: 'Even indexes go to lower(), and index 0 is even. Then check what if i == 3 does.', th: 'เลขตำแหน่งคู่ไปที่ lower() และ 0 เป็นเลขคู่ จากนั้นดูว่า if i == 3 ทำอะไร' } },
      ] },
    },
  ],
  hints: [
    { en: 'Write the index under each letter of POSNTEST. Then follow i: after i = i + 1, the if i == 3 can move i on once more.', th: 'เขียนเลขตำแหน่งใต้ตัวอักษรแต่ละตัวของ POSNTEST แล้วไล่ค่า i: หลัง i = i + 1 คำสั่ง if i == 3 อาจเลื่อน i ไปอีกหนึ่ง',
      math: [
        { en: 'P O S N T E S T → indexes 0 … 7', th: 'P O S N T E S T → เลขตำแหน่ง 0 … 7' },
        { en: 'even i → lower(), odd i → upper()', th: 'i คู่ → lower(), i คี่ → upper()' },
      ] },
    { en: 'Round by round:', th: 'คิดทีละรอบ:',
      math: [
        { en: 'i = 0: p; i = 1: O; i = 2: s, then i = 3 → i == 3 → i = 4', th: 'i = 0: p; i = 1: O; i = 2: s แล้ว i = 3 → i == 3 → i = 4' },
        { en: 'i = 4, 5, 6, 7: t, E, s, T', th: 'i = 4, 5, 6, 7: t, E, s, T' },
        { en: 'output = pOstEsT. Answer: A (ก)', th: 'output = pOstEsT (ข้อ ก)' },
      ] },
  ],
  recap: {
    en: 'upper() and lower() give a new text in capitals or small letters; they never change the string itself, and they need () to run. Build a new text with out = out + piece: the piece goes at the end. When a loop changes i in more than one place, write the values i really takes before you trace the letters.',
    th: 'upper() และ lower() ให้ข้อความใหม่ที่เป็นตัวพิมพ์ใหญ่หรือตัวพิมพ์เล็ก ไม่ได้เปลี่ยนสตริงเดิม และต้องมี () จึงจะทำงาน สร้างข้อความใหม่ด้วย out = out + ชิ้นส่วน ชิ้นส่วนจะไปต่อท้าย ถ้าลูปเปลี่ยนค่า i มากกว่าหนึ่งที่ ให้เขียนค่าที่ i เป็นจริง ๆ ก่อนไล่ตัวอักษร',
  },
  notePrompt: { en: 'When a loop changes i in two places, how do you keep track of the letters it really reads?', th: 'ถ้าลูปเปลี่ยนค่า i สองที่ จะติดตามอย่างไรว่าอ่านตัวอักษรตัวไหนจริง ๆ' },
  trap: {
    line: 10, code: '    if i == 3:', habit: null,
    trap: { en: 'Missing the extra jump at i == 3, so the N is printed too, or sending index 0 to upper().', th: 'มองข้ามการกระโดดเพิ่มตอน i == 3 ทำให้พิมพ์ N ด้วย หรือส่งเลขตำแหน่ง 0 ไปที่ upper()' },
    rule: { en: 'Write the index under each letter. After every i = i + 1, check the second if before the next round.', th: 'เขียนเลขตำแหน่งใต้ตัวอักษรแต่ละตัว หลัง i = i + 1 ทุกครั้ง ให้ตรวจ if ตัวที่สองก่อนเริ่มรอบถัดไป' },
  },
};
