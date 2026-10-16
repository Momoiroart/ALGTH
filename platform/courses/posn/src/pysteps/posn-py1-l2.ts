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
      prompt: { en: 'What does this print?', th: 'โปรแกรมนี้พิมพ์อะไร' },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '3', th: '3' }, note: { en: 'That is C\'s whole-number division. In Python, / keeps the decimal part.', th: 'แบบนั้นคือการหารแบบจำนวนเต็มของภาษา C ใน Python เครื่องหมาย / เก็บส่วนทศนิยมไว้' } },
        { id: 'b', text: { en: '3.5', th: '3.5' }, note: { en: 'In Python, / always gives a decimal number (a float).', th: 'ใน Python เครื่องหมาย / ให้ผลเป็นทศนิยม (float) เสมอ' } },
        { id: 'c', text: { en: '4', th: '4' }, note: { en: '/ does not round; it keeps the .5.', th: '/ ไม่ได้ปัดเศษ แต่เก็บ .5 ไว้' } },
        { id: 'd', text: { en: '3.0', th: '3.0' }, note: { en: 'The answer is a float, but the .5 is not dropped.', th: 'ผลเป็นทศนิยมก็จริง แต่ .5 ไม่ได้หายไป' } },
      ] },
    },
    {
      id: 'three', phase: 'learn', program: 'numbers', runner: 'numbers', points: 2,
      prompt: { en: 'Step through and watch q, f and r. Tick every true sentence.', th: 'กดดูทีละบรรทัด สังเกต q, f และ r แล้วเลือกทุกข้อที่ถูก' },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: '/ always gives a decimal (a float).', th: '/ ให้ผลเป็นทศนิยม (float) เสมอ' }, note: { en: 'Yes: q holds 3.5.', th: 'ใช่ q เก็บค่า 3.5' } },
        { id: 'b', text: { en: '// gives the whole-number part, rounded down.', th: '// ให้ส่วนที่เป็นจำนวนเต็ม โดยปัดลง' }, note: { en: 'Yes: f holds 3.', th: 'ใช่ f เก็บค่า 3' } },
        { id: 'c', text: { en: '% gives the percent of a.', th: '% คือเปอร์เซ็นต์ของ a' }, note: { en: '% is the remainder after //: 7 = 2 × 3 + 1, so r is 1.', th: '% คือเศษที่เหลือจากการหาร //: 7 = 2 × 3 + 1 จึงได้ r เป็น 1' } },
        { id: 'd', text: { en: 'In Python, 7 / 2 is 3.', th: 'ใน Python 7 / 2 ได้ 3' }, note: { en: 'That is C; Python\'s 7 / 2 is 3.5.', th: 'แบบนั้นคือภาษา C ใน Python 7 / 2 ได้ 3.5' } },
      ] },
    },
    {
      id: 'even', phase: 'practise', program: 'even', points: 2,
      prompt: { en: 'This one divides exactly. What does it print?', th: 'ข้อนี้หารลงตัว โปรแกรมพิมพ์อะไร' },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '2', th: '2' }, note: { en: 'Even when it divides exactly, / gives a float.', th: 'แม้หารลงตัว / ก็ยังให้ผลเป็นทศนิยม' } },
        { id: 'b', text: { en: '2.00', th: '2.00' }, note: { en: 'Python prints a float with as few digits as it needs.', th: 'Python พิมพ์ทศนิยมเท่าที่จำเป็นเท่านั้น' } },
        { id: 'c', text: { en: '2.0', th: '2.0' }, note: { en: '/ gives a float, and a whole float prints with .0.', th: '/ ให้ทศนิยม และทศนิยมที่เป็นจำนวนเต็มจะพิมพ์ .0 ต่อท้าย' } },
        { id: 'd', text: { en: '4', th: '4' }, note: { en: '8 / 4 is two, not four.', th: '8 / 4 ได้สอง ไม่ใช่สี่' } },
      ] },
    },
    {
      id: 'negative', phase: 'learn', program: 'neg', runner: 'neg', points: 2,
      prompt: { en: 'Now a negative number. Step through and tick every true sentence.', th: 'คราวนี้เป็นจำนวนลบ กดดูทีละบรรทัดแล้วเลือกทุกข้อที่ถูก' },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: '// rounds down, so -7 // 2 is -4.', th: '// ปัดลง ดังนั้น -7 // 2 ได้ -4' }, note: { en: 'Yes: -3.5 rounded down is -4.', th: 'ใช่ -3.5 ปัดลงได้ -4' } },
        { id: 'b', text: { en: '-7 % 2 is -1 in Python.', th: 'ใน Python -7 % 2 ได้ -1' }, note: { en: 'Python keeps % the same sign as the divisor: -7 = 2 × (-4) + 1.', th: 'Python ให้เศษมีเครื่องหมายเดียวกับตัวหาร: -7 = 2 × (-4) + 1' } },
        { id: 'c', text: { en: 'int() cuts toward zero, so int(-3.5) is -3.', th: 'int() ตัดเข้าหาศูนย์ ดังนั้น int(-3.5) ได้ -3' }, note: { en: 'Yes: int() drops the decimal part.', th: 'ใช่ int() ตัดส่วนทศนิยมทิ้ง' } },
        { id: 'd', text: { en: '// and int(a / b) always agree.', th: '// กับ int(a / b) ได้ผลเท่ากันเสมอ' }, note: { en: 'Not for negatives: -4 and -3 here.', th: 'ไม่เสมอไปสำหรับจำนวนลบ ในโปรแกรมนี้ได้ -4 กับ -3' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: { en: 'Pick the sign for the gap so the program prints 3. Check shows what your pick really prints.', th: 'เลือกเครื่องหมายเติมช่องว่างให้โปรแกรมพิมพ์ 3 แล้วกดตรวจคำตอบเพื่อดูว่าเครื่องหมายที่เลือกพิมพ์อะไรจริง ๆ' },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'div', text: { en: '/', th: '/' }, note: { en: '17 / 5 keeps the decimal part.', th: '17 / 5 เก็บส่วนทศนิยมไว้' } },
        { id: 'mod', text: { en: '%', th: '%' }, note: { en: '% gives the remainder, not the whole part.', th: '% ให้เศษ ไม่ใช่ส่วนจำนวนเต็ม' } },
        { id: 'floor', text: { en: '//', th: '//' }, note: { en: '// keeps the whole part: 17 = 5 × 3 + 2.', th: '// เก็บส่วนจำนวนเต็ม: 17 = 5 × 3 + 2' } },
        { id: 'mul', text: { en: '*', th: '*' }, note: { en: '* multiplies.', th: '* คือการคูณ' } },
      ] },
    },
    {
      id: 'mix', phase: 'practise', program: 'mix', points: 3,
      prompt: { en: 'Type every line this program prints, exactly.', th: 'พิมพ์ทุกบรรทัดที่โปรแกรมนี้พิมพ์ออกมา ให้ตรงทุกตัว' },
      ask: { kind: 'console' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      prompt: { en: 'The challenge. We type 23, then 4. Type every line it prints.', th: 'โจทย์ท้าทาย เราพิมพ์ 23 แล้วพิมพ์ 4 พิมพ์ทุกบรรทัดที่โปรแกรมพิมพ์ออกมา' },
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
  recap: {
    en: '/ always gives a float. // rounds down and % is what is left: a = b × (a // b) + a % b. int() cuts toward zero.',
    th: '/ ให้ทศนิยมเสมอ // ปัดลง และ % คือเศษที่เหลือ: a = b × (a // b) + a % b ส่วน int() ตัดเข้าหาศูนย์',
  },
  notePrompt: { en: 'Which division surprised you, and why?', th: 'การหารแบบไหนที่ทำให้แปลกใจ เพราะอะไร' },
  trap: {
    line: 2, code: 'print(a // 2)', habit: null,
    trap: { en: 'In C, -7 / 2 is -3, so it seems -7 // 2 is -3 in Python too.', th: 'ในภาษา C -7 / 2 ได้ -3 เลยคิดว่าใน Python -7 // 2 ก็ได้ -3' },
    rule: { en: 'Python\'s // rounds down: -7 // 2 is -4, and int() is the one that cuts toward zero.', th: '// ของ Python ปัดลง: -7 // 2 ได้ -4 ส่วนที่ตัดเข้าหาศูนย์คือ int()' },
  },
};
