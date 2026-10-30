// PY7 L3: letters as numbers on the alphabet wheel, % 26 (module 7, strings; my 24 Oct 16:38 START). Our own programs, fix
// and write code steps (Show me how full), and the challenge on POSN camp 1 selection test 2569 Q54 (its code, spacing as
// printed, and its 4 choices as printed), recorded with CPython (scripts/py-run-steps.py); the right answers, code cases,
// references and "Show me how" plans are in pysteps-keys/posn-py7-l3.json, not here.
import type { PyStepsLesson } from './types.ts';

export const posnPy7L3: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py7-l3', module: 'posn-py-strings', order: 3, time: 25, language: 'python',
  title: { en: 'The alphabet wheel: letters as numbers', th: 'วงล้อตัวอักษร: ตัวอักษรเป็นตัวเลข' },
  story: {
    en: 'Pong and Nana send secret notes across the garden. They write the alphabet round a paper wheel, A at 0 and Z at 25, and move every letter a few places along it. After Z the wheel comes back to A.',
    th: 'ป๋องกับนานาส่งข้อความลับถึงกันข้ามสวน ทั้งคู่เขียนตัวอักษรรอบวงล้อกระดาษ A อยู่ที่ 0 และ Z อยู่ที่ 25 แล้วเลื่อนตัวอักษรทุกตัวไปตามวงล้อสองสามช่อง พอเลย Z วงล้อก็วนกลับมาที่ A',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: {
        en: '% gives the remainder after dividing, so % 26 keeps a number on a wheel of 26 places. What shows on the screen? Pick 1, then press \'Check\'. Just guess, this one has no points.',
        th: '% ให้เศษจากการหาร % 26 จึงทำให้ตัวเลขอยู่บนวงล้อ 26 ช่อง จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ทายได้เลย ข้อนี้ไม่คิดคะแนน',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '27', th: '27' }, note: { en: '% 26 keeps the remainder after dividing by 26, so the result is always below 26.', th: '% 26 เก็บเศษจากการหารด้วย 26 ผลลัพธ์จึงน้อยกว่า 26 เสมอ' } },
        { id: 'b', text: { en: '1', th: '1' }, note: { en: '24 + 3 is 27, and one 26 fits into 27 with 1 left over.', th: '24 + 3 ได้ 27 และ 26 หาร 27 ได้ 1 ครั้ง เหลือเศษ 1' } },
        { id: 'c', text: { en: '0', th: '0' }, note: { en: 'The sum is not a multiple of 26: one 26 fits, and something is left over.', th: 'ผลบวกไม่ใช่พหุคูณของ 26 หารด้วย 26 ได้ครั้งเดียว และยังมีเศษเหลือ' } },
        { id: 'd', text: { en: '26', th: '26' }, note: { en: 'A remainder after dividing by 26 is never 26 itself: the wheel has places 0 to 25.', th: 'เศษจากการหารด้วย 26 ไม่มีทางเป็น 26 วงล้อมีช่อง 0 ถึง 25' } },
      ] },
    },
    {
      id: 'wheel', phase: 'learn', program: 'wheel', runner: 'wheel', points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch n: first the letter\'s place on the wheel, then the place after the move. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ ดูค่า n: ตอนแรกคือช่องของตัวอักษรบนวงล้อ แล้วเป็นช่องหลังเลื่อน 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'ord gives each letter a code number. Taking away ord("A") makes A 0, B 1 and so on.',
        th: 'ord ให้เลขรหัสของตัวอักษรแต่ละตัว ลบด้วย ord("A") จะทำให้ A เป็น 0, B เป็น 1 ไปเรื่อย ๆ',
        math: [
          { en: 'ord(letter) − ord("A") → A 0, B 1, … Z 25', th: 'ord(ตัวอักษร) − ord("A") → A 0, B 1, … Z 25' },
          { en: 'chr(n + ord("A")) → the letter at place n', th: 'chr(n + ord("A")) → ตัวอักษรที่ช่อง n' },
        ],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'ord(w[i]) - ord("A") turns X into 23.', th: 'ord(w[i]) - ord("A") เปลี่ยน X เป็น 23' }, note: { en: 'X is the 24th letter, and counting from A = 0 makes it 23.', th: 'X เป็นตัวอักษรตัวที่ 24 ถ้านับ A เป็น 0 จะได้ 23' } },
        { id: 'b', text: { en: 'chr turns a letter into a number.', th: 'chr เปลี่ยนตัวอักษรเป็นตัวเลข' }, note: { en: 'It goes the other way: chr turns a code number back into a letter, and ord turns a letter into its number.', th: 'กลับกัน chr เปลี่ยนเลขรหัสกลับเป็นตัวอักษร ส่วน ord เปลี่ยนตัวอักษรเป็นเลขรหัส' } },
        { id: 'c', text: { en: 'For Y, (24 + 2) % 26 is 0, so it becomes A.', th: 'สำหรับ Y ค่า (24 + 2) % 26 เป็น 0 จึงกลายเป็น A' }, note: { en: '26 % 26 leaves nothing over, and place 0 is A: the wheel goes round.', th: '26 % 26 ไม่มีเศษเหลือ และช่อง 0 คือ A วงล้อจึงวนกลับ' } },
        { id: 'd', text: { en: 'The loop changes w into the new word.', th: 'ลูปเปลี่ยน w ให้เป็นคำใหม่' }, note: { en: 'Watch w in the boxes: it stays the same. The new letters go into out.', th: 'ลองดู w ในกล่องตัวแปร w ยังเหมือนเดิม ตัวอักษรใหม่ไปอยู่ใน out' } },
      ] },
    },
    {
      id: 'field', phase: 'practise', program: 'field', points: 2,
      prompt: {
        en: 'The numbers in code are places on the wheel (A is 0). Each round moves one 4 places and wraps it with % 26. What shows on the screen? Pick 1, then press \'Check\'.',
        th: 'ตัวเลขใน code คือช่องบนวงล้อ (A คือ 0) แต่ละรอบเลื่อนตัวเลข 1 ตัวไป 4 ช่อง แล้ววนด้วย % 26 จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Add 4 to each number. If the sum is 26 or more, take 26 away.',
        th: 'บวก 4 กับตัวเลขแต่ละตัว ถ้าผลบวกเป็น 26 ขึ้นไป ให้ลบ 26 ออก',
        math: [{ en: '(n + 4) % 26: 26 → 0, 27 → 1, 28 → 2', th: '(n + 4) % 26: 26 → 0, 27 → 1, 28 → 2' }],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '27\n5\n29', th: '27\n5\n29' }, note: { en: '% 26 works on every sum, so nothing on the screen can be 26 or more.', th: '% 26 ใช้กับผลบวกทุกตัว จอจึงไม่มีตัวเลขที่เป็น 26 ขึ้นไป' } },
        { id: 'b', text: { en: '1\n5\n3', th: '1\n5\n3' }, note: { en: '23 + 4 and 25 + 4 go past 25, so % 26 wraps them round. 1 + 4 stays below 26.', th: '23 + 4 และ 25 + 4 เลย 25 ไป % 26 จึงวนกลับ ส่วน 1 + 4 ยังน้อยกว่า 26' } },
        { id: 'c', text: { en: '1\n5\n29', th: '1\n5\n29' }, note: { en: 'The last number goes past 25 too, so % 26 wraps it as well.', th: 'ตัวเลขตัวสุดท้ายก็เลย 25 เหมือนกัน % 26 จึงวนกลับด้วย' } },
        { id: 'd', text: { en: '23\n1\n25', th: '23\n1\n25' }, note: { en: 'Those are the numbers in code. Each round prints code[i] + 4, after % 26.', th: 'นั่นคือตัวเลขใน code แต่ละรอบพิมพ์ code[i] + 4 หลังผ่าน % 26' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: {
        en: 'One number is missing on line 6 (the ____). Pick the number that makes the screen show IBM, then press \'Check\'. If it is not right, you will see what that number really does, and you can try another.',
        th: 'บรรทัด 6 มีตัวเลขหายไป 1 ตัว (ตรง ____) {learner} เลือกตัวเลขที่ทำให้จอขึ้น IBM แล้วกด \'ตรวจคำตอบ\' ถ้ายังไม่ใช่ จะได้เห็นว่าตัวเลขนั้นทำให้เกิดอะไร แล้วลองตัวอื่นได้',
      },
      hint: {
        en: 'How many places is it from H to I? From L to M?',
        th: 'จาก H ไป I ห่างกันกี่ช่อง จาก L ไป M ล่ะ',
        math: [{ en: 'H → 7, I → 8', th: 'H → 7, I → 8' }],
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'k25', text: { en: '25', th: '25' }, note: { en: 'Moving 25 places goes nearly all the way round, so each letter lands one place back.', th: 'การเลื่อน 25 ช่องเกือบวนครบรอบ ตัวอักษรแต่ละตัวจึงไปตกที่ช่องก่อนหน้าหนึ่งช่อง' } },
        { id: 'k1', text: { en: '1', th: '1' }, note: { en: 'Each letter moves one place: H to I, A to B, L to M.', th: 'ตัวอักษรแต่ละตัวเลื่อนไปหนึ่งช่อง: H เป็น I, A เป็น B, L เป็น M' } },
        { id: 'k2', text: { en: '2', th: '2' }, note: { en: 'Each letter moves two places. Count the places from H to I.', th: 'ตัวอักษรแต่ละตัวเลื่อนไปสองช่อง ลองนับช่องจาก H ไป I' } },
      ] },
    },
    {
      id: 'fix', phase: 'fix', points: 5,
      prompt: {
        en: 'Pong\'s secret code moves every capital letter 3 places along the wheel: A becomes D, and Z goes round to C. In the example we enter ZOO, so the screen should show CRR. Press \'Run\' first, fix the bugs, then press \'Check\'. Careful: there is more than one bug.',
        th: 'รหัสลับของป๋องเลื่อนตัวพิมพ์ใหญ่ทุกตัวไป 3 ช่องตามวงล้อ: A กลายเป็น D และ Z วนไปเป็น C ในตัวอย่าง ป้อน ZOO จอจึงควรขึ้น CRR {learner} กด \'รัน\' ดูก่อน แก้บั๊กให้ถูก แล้วกด \'ตรวจคำตอบ\' ระวังนะ บั๊กมีมากกว่า 1 ที่',
      },
      hint: {
        en: 'Press \'Run\': only one letter shows. Does out keep the letters it already had? And what stops Z going past the end of the wheel?',
        th: 'กด \'รัน\' จอขึ้นแค่ตัวอักษรตัวเดียว out เก็บตัวอักษรที่มีอยู่แล้วไว้ไหม และอะไรทำให้ Z ไม่เลยปลายวงล้อ',
        math: [
          { en: 'out = out + … keeps the earlier letters', th: 'out = out + … เก็บตัวอักษรก่อนหน้าไว้' },
          { en: 'a place on the wheel is 0 … 25', th: 'ช่องบนวงล้อคือ 0 … 25' },
        ],
      },
      ask: { kind: 'code', mode: 'fix',
        starter: 'w = input()\nout = ""\ni = 0\nwhile i < len(w):\n    n = ord(w[i]) - ord("A")\n    out = chr((n + 3) + ord("A"))\n    i = i + 1\nprint(out)\n',
        visibleCases: [{ id: 'case-1', input: ['ZOO'], expected: ['CRR'] }], skeleton: 'w = input()\nout = ""\ni = 0\nwhile i < len(w):\n    n = ord(w[i]) - ord("A")\n    # check: does out keep the letters it already has?\n    # check: what keeps the number on the wheel, 0 to 25?\n    out = ___ + chr((n + 3) ___ + ord("A"))\n    i = i + 1\nprint(out)\n', skeletonTh: 'w = input()\nout = ""\ni = 0\nwhile i < len(w):\n    n = ord(w[i]) - ord("A")\n    # ตรวจดู: out เก็บตัวอักษรที่มีอยู่แล้วไว้ไหม\n    # ตรวจดู: อะไรทำให้ตัวเลขอยู่บนวงล้อ 0 ถึง 25\n    out = ___ + chr((n + 3) ___ + ord("A"))\n    i = i + 1\nprint(out)\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: {
        en: 'Write a program that reads Pong\'s note: move every capital letter 3 places back along the wheel, so A goes round to X. In the example we enter DEF, so the screen should show ABC. Press \'Run\' to try it, then press \'Check\'.',
        th: '{learner} ช่วยเขียนโปรแกรมอ่านข้อความของป๋อง: เลื่อนตัวพิมพ์ใหญ่ทุกตัวถอยหลัง 3 ช่องตามวงล้อ A จึงวนไปเป็น X ในตัวอย่าง ป้อน DEF จอควรขึ้น ABC กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Turn each letter into its place, take 3 away, wrap it with % 26, then turn it back into a letter. In Python, % 26 also wraps a minus number: -1 % 26 is 25.',
        th: 'เปลี่ยนตัวอักษรแต่ละตัวเป็นเลขช่อง ลบ 3 วนด้วย % 26 แล้วเปลี่ยนกลับเป็นตัวอักษร ใน Python % 26 วนเลขติดลบได้ด้วย: -1 % 26 เป็น 25',
        math: [{ en: 'A → 0 → -3 → 23 → X', th: 'A → 0 → -3 → 23 → X' }],
      },
      ask: { kind: 'code', mode: 'write',
        starter: '# 1. Read the note\n\n# 2. Move each letter 3 places back on the wheel\n\n# 3. Print the new word\n',
        visibleCases: [{ id: 'case-1', input: ['DEF'], expected: ['ABC'] }], skeleton: '# 1. Read the note\nw = input()\nout = ""\ni = 0\nwhile i < len(w):\n    # 2. The letter\'s place, 3 places back, kept on the wheel\n    n = ord(w[i]) - ord("A")\n    n = (n ___ 3) % ___\n    out = out + chr(n + ord("A"))\n    i = i + 1\n# 3. The word Pong meant\nprint(out)\n', skeletonTh: '# 1. รับข้อความ\nw = input()\nout = ""\ni = 0\nwhile i < len(w):\n    # 2. เลขช่องของตัวอักษร ถอยหลัง 3 ช่อง และอยู่บนวงล้อ\n    n = ord(w[i]) - ord("A")\n    n = (n ___ 3) % ___\n    out = out + chr(n + ord("A"))\n    i = i + 1\n# 3. คำที่ป๋องตั้งใจเขียน\nprint(out)\n' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2569, question 54: the code (spacing as printed) and the 4 choices as printed.', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 54: โค้ด (เว้นวรรคตามที่พิมพ์) และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ' },
      prompt: {
        en: 'Challenge from a real POSN paper! The word is kept as numbers (A is 0 and Z is 25), and each one moves shift places along the wheel of 26. What shows on the screen? Pick 1 card, then press \'Check\'. Stuck? Open \'Hint 1\' below.',
        th: 'โจทย์ท้าทายจากข้อสอบ สอวน. จริง! คำถูกเก็บเป็นตัวเลข (A คือ 0 และ Z คือ 25) และตัวเลขแต่ละตัวเลื่อนไป shift ช่องบนวงล้อ 26 ช่อง จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '15\n3\n22\n10', th: '15\n3\n22\n10' }, note: { en: 'Each number gains shift, which is 3. No sum reaches 26, so % 26 changes nothing.', th: 'ตัวเลขแต่ละตัวบวก shift ซึ่งเป็น 3 ไม่มีผลบวกไหนถึง 26 % 26 จึงไม่เปลี่ยนอะไร' } },
        { id: 'b', text: { en: '15\n3\n21\n10', th: '15\n3\n21\n10' }, note: { en: 'Check the third number again: it gains the same shift as the others.', th: 'ลองตรวจตัวเลขตัวที่สามอีกครั้ง มันบวก shift เท่ากับตัวอื่น' } },
        { id: 'c', text: { en: '14\n3\n22\n10', th: '14\n3\n22\n10' }, note: { en: 'Look at the first number: word[0] + shift, and shift is 3 for every letter.', th: 'ดูตัวเลขตัวแรก: word[0] + shift และ shift เป็น 3 สำหรับทุกตัวอักษร' } },
        { id: 'd', text: { en: '15\n4\n22\n10', th: '15\n4\n22\n10' }, note: { en: 'word[1] is 0, the A. Adding shift moves it 3 places, not 4.', th: 'word[1] คือ 0 ซึ่งก็คือ A การบวก shift เลื่อนไป 3 ช่อง ไม่ใช่ 4' } },
      ] },
    },
  ],
  hints: [
    { en: 'Add shift to each number in word. If a sum reaches 26 or more, % 26 takes 26 away; below 26 it changes nothing.', th: 'บวก shift กับตัวเลขแต่ละตัวใน word ถ้าผลบวกถึง 26 ขึ้นไป % 26 จะลบ 26 ออก ถ้าน้อยกว่า 26 ก็ไม่เปลี่ยน',
      math: [{ en: 'word = [12, 0, 19, 7], shift = 3', th: 'word = [12, 0, 19, 7], shift = 3' }] },
    { en: 'Number by number:', th: 'คิดทีละตัว:',
      math: [
        { en: 'i = 0: (12 + 3) % 26 = 15', th: 'i = 0: (12 + 3) % 26 = 15' },
        { en: 'i = 1: (0 + 3) % 26 = 3', th: 'i = 1: (0 + 3) % 26 = 3' },
        { en: 'i = 2: (19 + 3) % 26 = 22', th: 'i = 2: (19 + 3) % 26 = 22' },
        { en: 'i = 3: (7 + 3) % 26 = 10. Answer: A (ก)', th: 'i = 3: (7 + 3) % 26 = 10 (ข้อ ก)' },
      ] },
  ],
  recap: {
    en: 'ord turns a letter into a code number and chr turns a number back into a letter. Taking away ord("A") puts the letters on a wheel, A at 0 to Z at 25. To move a letter, add to its place and use % 26 so the wheel goes round: 25 + 1 becomes 0, the A. % 26 changes only the numbers that reach 26.',
    th: 'ord เปลี่ยนตัวอักษรเป็นเลขรหัส และ chr เปลี่ยนเลขกลับเป็นตัวอักษร การลบ ord("A") ทำให้ตัวอักษรอยู่บนวงล้อ A ที่ 0 ไปจนถึง Z ที่ 25 ถ้าจะเลื่อนตัวอักษร ให้บวกเลขช่องแล้วใช้ % 26 ให้วงล้อวนกลับ: 25 + 1 กลายเป็น 0 ซึ่งก็คือ A และ % 26 เปลี่ยนเฉพาะตัวเลขที่ถึง 26',
  },
  notePrompt: { en: 'When does % 26 change a number, and when does it leave it alone?', th: '% 26 เปลี่ยนตัวเลขเมื่อไร และเมื่อไรที่ไม่เปลี่ยน' },
  trap: {
    line: 5, code: '      y = (word[i] + shift) % 26', habit: null,
    trap: { en: 'Adding one place too few or too many, or thinking % 26 changes numbers below 26.', th: 'บวกขาดหรือเกินไปหนึ่งช่อง หรือคิดว่า % 26 เปลี่ยนตัวเลขที่น้อยกว่า 26' },
    rule: { en: 'Add the shift to every number, then take 26 away only if the sum is 26 or more.', th: 'บวก shift กับตัวเลขทุกตัว แล้วลบ 26 ออกเฉพาะเมื่อผลบวกเป็น 26 ขึ้นไป' },
  },
};
