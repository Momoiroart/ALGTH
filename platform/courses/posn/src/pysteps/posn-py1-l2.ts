// PY1 L2 (stepping stone, no paper question): numbers. / always gives a decimal, // rounds down, % follows //, and int()
// cuts toward zero; the trap card compares Python with C. Our own programs, recorded with CPython; right answers in
// pysteps-keys/posn-py1-l2.json.
import type { PyStepsLesson } from './types.ts';

export const posnPy1L2: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py1-l2', module: 'posn-py-values', order: 2, time: 15, language: 'python',
  title: { en: 'Numbers: /, //, % and int()', th: 'ตัวเลข: /, //, % และ int()' },
  story: {
    en: 'Wun shares 7 lanterns between 2 friends. Python has three ways to divide; let us see what each one gives.',
    th: 'วุ่นแบ่งโคม 7 ดวงให้เพื่อน 2 คน Python หารได้สามแบบ มาดูกันว่าแต่ละแบบได้อะไร',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'div', points: 0,
      prompt: { en: 'Have a guess. Being wrong is OK. What will the screen show? Pick 1 card, then press \'Check\'.', th: 'ลองทายดูก่อน ผิดก็ไม่เป็นไร จอจะขึ้นอะไร เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'' },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '3', th: '3' }, note: { en: 'That is C\'s whole-number division. In Python, / keeps the decimal part.', th: 'แบบนั้นคือการหารแบบจำนวนเต็มของภาษา C ใน Python เครื่องหมาย / เก็บส่วนทศนิยมไว้' } },
        { id: 'b', text: { en: '3.5', th: '3.5' }, note: { en: 'In Python, / always gives a decimal number (a float).', th: 'ใน Python เครื่องหมาย / ให้ผลเป็นทศนิยม (float) เสมอ' } },
        { id: 'c', text: { en: '4', th: '4' }, note: { en: '/ does not round; it keeps the .5.', th: '/ ไม่ได้ปัดเศษ แต่เก็บ .5 ไว้' } },
        { id: 'd', text: { en: '3.0', th: '3.0' }, note: { en: 'The answer is a float, but the .5 is not dropped.', th: 'ผลเป็นทศนิยมก็จริง แต่ .5 ไม่ได้หายไป' } },
      ] },
    },
    {
      id: 'three', phase: 'learn', program: 'numbers', runner: 'numbers', points: 2, intro: 'CC-1',
      prompt: { en: 'Keep pressing \'Next line\' until the program ends. Watch the boxes q, f and r fill up. Then read the 4 sentences and tick every true one (there may be more than one). Press \'Check\'.', th: 'กด \'บรรทัดถัดไป\' ไปเรื่อย ๆ จนโปรแกรมทำงานจบ ดูกล่อง q, f และ r ว่าได้เลขอะไร แล้วอ่าน 4 ข้อ ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'' },
      hint: { en: 'Each box keeps what its own line worked out. Read the boxes at the end, then test each sentence against them. Think of sharing sweets.', th: 'กล่องแต่ละกล่องเก็บผลที่บรรทัดของมันคิดได้ ดูกล่องตอนโปรแกรมจบ แล้วเทียบทีละข้อ นึกถึงการแบ่งลูกอม',
        math: [
          { en: '/ shares exactly; // counts whole shares; % counts what is left (the remainder)', th: '/ แบ่งเท่า ๆ แบบละเอียด // นับส่วนที่ได้เต็ม ๆ % นับส่วนที่เหลือ (เศษ)' },
          { en: 'a = b × (a // b) + a % b', th: 'a = b × (a // b) + a % b' },
        ] },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: '/ always gives a decimal (a float).', th: '/ ให้ผลเป็นทศนิยม (float) เสมอ' }, note: { en: 'Yes: q holds 3.5.', th: 'ใช่ q เก็บค่า 3.5' } },
        { id: 'b', text: { en: '// gives the whole-number part, rounded down.', th: '// ให้ส่วนที่เป็นจำนวนเต็ม โดยปัดลง' }, note: { en: 'Yes: f holds 3.', th: 'ใช่ f เก็บค่า 3' } },
        { id: 'c', text: { en: '% gives the percent of a.', th: '% คือเปอร์เซ็นต์ของ a' }, note: { en: '% is the remainder after //: 7 = 2 × 3 + 1, so r is 1.', th: '% คือเศษที่เหลือจากการหาร //: 7 = 2 × 3 + 1 จึงได้ r เป็น 1' } },
        { id: 'd', text: { en: 'In Python, 7 / 2 is 3.', th: 'ใน Python 7 / 2 ได้ 3' }, note: { en: 'That is C; Python\'s 7 / 2 is 3.5.', th: 'แบบนั้นคือภาษา C ใน Python 7 / 2 ได้ 3.5' } },
      ] },
    },
    {
      id: 'even', phase: 'practise', program: 'even', points: 2,
      prompt: { en: 'This one divides evenly, with nothing left over. Think back to the boxes in the last step. What will the screen show? Pick 1 card, then press \'Check\'.', th: 'ข้อนี้หารลงตัว ไม่มีเศษ นึกถึงกล่องในข้อที่แล้ว จอจะขึ้นอะไร เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'' },
      hint: { en: 'Look back at box q in step 2: what kind of number did / put there? Ask whether dividing evenly changes that kind of number.', th: 'ย้อนดูกล่อง q ในข้อ 2 ว่า / ให้ตัวเลขแบบไหน แล้วถามตัวเองว่าหารลงตัวแล้ว ชนิดของตัวเลขเปลี่ยนไปไหม',
        math: [{ en: '8 = 4 × 2 + 0 (nothing left over)', th: '8 = 4 × 2 + 0 (ไม่มีเศษ)' }] },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '2', th: '2' }, note: { en: 'Even when it divides exactly, / gives a float.', th: 'แม้หารลงตัว / ก็ยังให้ผลเป็นทศนิยม' } },
        { id: 'b', text: { en: '2.00', th: '2.00' }, note: { en: 'Python prints a float with as few digits as it needs.', th: 'Python พิมพ์ทศนิยมเท่าที่จำเป็นเท่านั้น' } },
        { id: 'c', text: { en: '2.0', th: '2.0' }, note: { en: '/ gives a float, and a whole float prints with .0.', th: '/ ให้ทศนิยม และทศนิยมที่เป็นจำนวนเต็มจะพิมพ์ .0 ต่อท้าย' } },
        { id: 'd', text: { en: '4', th: '4' }, note: { en: '8 / 4 is two, not four.', th: '8 / 4 ได้สอง ไม่ใช่สี่' } },
      ] },
    },
    {
      id: 'negative', phase: 'learn', program: 'neg', runner: 'neg', points: 2, intro: 'CC-2',
      prompt: { en: 'Now a is a minus number. Press \'Next line\' until the program ends. Each print adds 1 line on the screen, in order. Tick every true sentence (there may be more than one). Press \'Check\'.', th: 'คราวนี้ a เป็นเลขติดลบ กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ print 1 ครั้ง = จอขึ้น 1 บรรทัด เรียงตามลำดับ ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'' },
      hint: { en: 'Match each screen line to its print: the first print gives the first line, and so on. Then check each sentence against its line. Picture the number line from the card.', th: 'จับคู่บรรทัดบนจอกับ print ทีละตัว print ตัวแรกได้บรรทัดแรก ตัวต่อไปได้บรรทัดถัดไป แล้วเทียบแต่ละข้อกับบรรทัดของมัน นึกถึงเส้นจำนวนในการ์ด',
        math: [
          { en: 'a = b × (a // b) + a % b still holds, with 0 ≤ a % b < b when b is positive', th: 'a = b × (a // b) + a % b ยังจริงเสมอ โดย 0 ≤ a % b < b เมื่อ b เป็นบวก' },
          { en: '// rounds down: jump left on the number line; int() drops the decimal part (moves toward 0)', th: '// ปัดลง = กระโดดไปทางซ้ายบนเส้นจำนวน ส่วน int() ตัดทศนิยมทิ้ง (ขยับเข้าหา 0)' },
        ] },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: '// rounds down, so -7 // 2 is -4.', th: '// ปัดลง ดังนั้น -7 // 2 ได้ -4' }, note: { en: 'Yes: -3.5 rounded down is -4.', th: 'ใช่ -3.5 ปัดลงได้ -4' } },
        { id: 'b', text: { en: '-7 % 2 is -1 in Python.', th: 'ใน Python -7 % 2 ได้ -1' }, note: { en: 'Python keeps % the same sign as the divisor: -7 = 2 × (-4) + 1.', th: 'Python ให้เศษมีเครื่องหมายเดียวกับตัวหาร: -7 = 2 × (-4) + 1' } },
        { id: 'c', text: { en: 'int() drops the decimal part (moves toward 0), so int(-3.5) is -3.', th: 'int() ตัดทศนิยมทิ้ง (ขยับเข้าหา 0) ดังนั้น int(-3.5) ได้ -3' }, note: { en: 'Yes: int() drops the decimal part.', th: 'ใช่ int() ตัดส่วนทศนิยมทิ้ง' } },
        { id: 'd', text: { en: '// and int(a / b) always agree.', th: '// กับ int(a / b) ได้ผลเท่ากันเสมอ' }, note: { en: 'Not for negatives: -4 and -3 here.', th: 'ไม่เสมอไปสำหรับจำนวนลบ ในโปรแกรมนี้ได้ -4 กับ -3' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: { en: 'Fill the gap ____ with a sign so the screen shows 3. Press \'Check\'. If it is not right, you will see what your sign really shows. Then try another.', th: 'เลือกเครื่องหมายใส่ช่อง ____ ให้จอขึ้นเลข 3 แล้วกด \'ตรวจคำตอบ\' ถ้ายังไม่ใช่ จะเห็นว่าเครื่องหมายนั้นทำให้จอขึ้นอะไร แล้วลองอันอื่นนะ' },
      hint: { en: '3 is a whole number with no decimal part. Think what each sign does with 17 and 5: share exactly, count the whole shares, count what is left, or multiply.', th: '3 เป็นเลขเต็ม ไม่มีทศนิยม ลองคิดว่าแต่ละเครื่องหมายทำอะไรกับ 17 และ 5 แบ่งเท่า ๆ แบบละเอียด นับส่วนที่ได้เต็ม ๆ นับเศษที่เหลือ หรือคูณ',
        math: [{ en: '17 = 5 × (whole shares) + (left over)', th: '17 = 5 × (ส่วนที่ได้เต็ม ๆ) + (เศษ)' }] },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'div', text: { en: '/', th: '/' }, note: { en: '17 / 5 keeps the decimal part.', th: '17 / 5 เก็บส่วนทศนิยมไว้' } },
        { id: 'mod', text: { en: '%', th: '%' }, note: { en: '% gives the remainder, not the whole part.', th: '% ให้เศษ ไม่ใช่ส่วนจำนวนเต็ม' } },
        { id: 'floor', text: { en: '//', th: '//' }, note: { en: '// keeps the whole part: 17 = 5 × 3 + 2.', th: '// เก็บส่วนจำนวนเต็ม: 17 = 5 × 3 + 2' } },
        { id: 'mul', text: { en: '*', th: '*' }, note: { en: '* multiplies.', th: '* คือการคูณ' } },
      ] },
    },
    {
      id: 'mix', phase: 'practise', program: 'mix', points: 3,
      prompt: { en: 'Do not copy the code. Pretend you are the computer. Type only what the screen shows, 1 line in the box for each screen line (press Enter for a new line). For example, if the screen shows hi and then 5, type hi, press Enter, type 5. Press \'Check\'.', th: 'ไม่ต้องลอกโค้ดนะ ลองทำตัวเป็นคอมพิวเตอร์ แล้วพิมพ์ลงช่องเฉพาะสิ่งที่ขึ้นบนจอ จอขึ้นกี่บรรทัด ก็พิมพ์กี่บรรทัด (กด Enter เพื่อขึ้นบรรทัดใหม่) ตัวอย่าง: ถ้าจอขึ้น hi แล้วขึ้น 5 ให้พิมพ์ hi กด Enter แล้วพิมพ์ 5 จากนั้นกด \'ตรวจคำตอบ\'' },
      // The handoff's tip chips for this step (print(a, b) spacing, -x // 5) live in Hint 1: PyStep has no chip field.
      hint: { en: 'Work one line of code at a time and keep x in your head. Each print makes 1 line on the screen.', th: 'คิดทีละบรรทัด จำค่า x ไว้ในใจ print 1 ครั้ง = จอขึ้น 1 บรรทัด',
        math: [
          { en: 'print(a, b) shows a, then 1 space, then b', th: 'print(a, b) ขึ้นเว้นวรรค 1 ช่องระหว่าง a กับ b' },
          { en: 'The minus sticks to x first: -x // 5 is (-x) // 5', th: 'เครื่องหมายลบติดกับ x ก่อน: -x // 5 คือ (-x) // 5' },
          { en: 'x = 5 × (x // 5) + x % 5, and // rounds down', th: 'x = 5 × (x // 5) + x % 5 และ // ปัดลง' },
        ] },
      ask: { kind: 'console' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      prompt: { en: 'Challenge! When the program asks, we have already entered 23 and then 4 for you (see \'What we enter\'). Do not put 23 or 4 in the answer box. Type only what the screen shows, 1 line each. Press \'Check\'. Stuck? Open \'Hint 1\' below.', th: 'โจทย์ท้าทาย! ตอนโปรแกรมถาม เราป้อน 23 แล้วตามด้วย 4 ให้แล้ว (ดูที่ \'สิ่งที่เราป้อน\') ไม่ต้องใส่ 23 กับ 4 ในช่องคำตอบ พิมพ์ลงช่องเฉพาะสิ่งที่ขึ้นบนจอ บรรทัดละ 1 แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย' },
      ask: { kind: 'console' },
    },
  ],
  hints: [
    { en: 'Use the division rule: the whole part and the remainder always rebuild the number.', th: 'ใช้กฎการหาร: ส่วนจำนวนเต็มกับเศษ ประกอบกลับเป็นตัวตั้งได้เสมอ',
      math: [
        { en: 'a = b × q + r, with 0 ≤ r < b (b positive)', th: 'a = b × q + r โดย 0 ≤ r < b (เมื่อ b เป็นบวก)' },
        { en: 'a // b = q (rounded down), a % b = r, a / b = the exact quotient', th: 'a // b = q (ปัดลง), a % b = r, a / b = ผลหารจริง' },
        { en: 'For a negative a, q goes down to the next whole number below', th: 'ถ้า a เป็นลบ q จะปัดลงไปจำนวนเต็มที่น้อยกว่า' },
      ] },
    { en: 'a is 23 and b is 4.', th: 'a คือ 23 และ b คือ 4',
      math: [
        { en: '23 = 4 × 5 + 3, so 23 // 4 = 5 and 23 % 4 = 3', th: '23 = 4 × 5 + 3 ดังนั้น 23 // 4 = 5 และ 23 % 4 = 3' },
        { en: '23 / 4 = 5.75', th: '23 / 4 = 5.75' },
        { en: '-23 = 4 × (-6) + 1, so -23 // 4 = -6', th: '-23 = 4 × (-6) + 1 ดังนั้น -23 // 4 = -6' },
      ] },
  ],
  // Concept cards (clarity list §3): their own tiny examples (9 among 4, -5 / 2), never a step's values.
  intros: [
    { id: 'CC-1', kind: 'concept', title: { en: 'Sharing sweets: /, // and %', th: 'แบ่งลูกอม: /, // และ %' },
      panels: [
        { say: { en: '9 sweets shared among 4 friends. / shares them equally and gives a decimal.', th: 'ลูกอม 9 เม็ด แบ่งให้เพื่อน 4 คน / แบ่งเท่า ๆ ได้ทศนิยม' }, code: 'print(9 / 4)', screen: '2.25' },
        { say: { en: '// counts the whole sweets each friend gets. % counts the sweets left over (the remainder).', th: '// นับลูกอมเต็มเม็ดที่ได้ต่อคน % นับลูกอมที่เหลือ (เศษ)' }, code: 'print(9 // 4)\nprint(9 % 4)', screen: '2\n1' },
        { say: { en: 'They always fit back together: 9 = 4 × (each) + (left over) = 4 × 2 + 1.', th: 'ประกอบกลับได้เสมอ: 9 = 4 × (คนละ) + (เศษ) = 4 × 2 + 1' } },
      ] },
    { id: 'CC-2', kind: 'concept', title: { en: 'Rounding a minus number', th: 'ปัดเลขติดลบ' },
      panels: [
        { say: { en: '-5 / 2 is -2.5. On the number line it sits between -3 and -2.', th: '-5 / 2 ได้ -2.5 บนเส้นจำนวนอยู่ระหว่าง -3 กับ -2' }, code: 'print(-5 / 2)', screen: '-2.5' },
        { say: { en: '// rounds down: jump left to the next whole number.', th: '// ปัดลง = กระโดดไปทางซ้าย ถึงเลขเต็มตัวถัดไป' }, code: 'print(-5 // 2)', screen: '-3' },
        { say: { en: 'int() drops the decimal part: move toward 0.', th: 'int() ตัดทศนิยมทิ้ง = ขยับเข้าหา 0' }, code: 'print(int(-5 / 2))', screen: '-2' },
      ] },
  ],
  recap: {
    en: '/ always gives a float. // rounds down and % is what is left: a = b × (a // b) + a % b. int() drops the decimal part (moves toward 0).',
    th: '/ ให้ทศนิยมเสมอ // ปัดลง และ % คือเศษที่เหลือ: a = b × (a // b) + a % b ส่วน int() ตัดทศนิยมทิ้ง (ขยับเข้าหา 0)',
  },
  notePrompt: { en: 'Which division surprised you, and why?', th: 'การหารแบบไหนที่ทำให้แปลกใจ เพราะอะไร' },
  trap: {
    line: 2, code: 'print(a // 2)', habit: null,
    trap: { en: 'In C, -7 / 2 is -3, so it seems -7 // 2 is -3 in Python too.', th: 'ในภาษา C -7 / 2 ได้ -3 เลยคิดว่าใน Python -7 // 2 ก็ได้ -3' },
    rule: { en: 'Python\'s // rounds down: -7 // 2 is -4, and int() is the one that drops the decimal part (moves toward 0).', th: '// ของ Python ปัดลง: -7 // 2 ได้ -4 ส่วนที่ตัดทศนิยมทิ้ง (ขยับเข้าหา 0) คือ int()' },
  },
};
