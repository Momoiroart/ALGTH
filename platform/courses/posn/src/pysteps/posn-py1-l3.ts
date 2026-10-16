// PY1 L3: order of operations and **. Practice on the expression of POSN camp 1 test 2568 Q31 and the challenge on the
// program of POSN camp 1 test 2569 Q29, both shown as printed and cited; our own prompts and options (each option is a
// real CPython run of a natural misreading). Right answers in pysteps-keys/posn-py1-l3.json.
import type { PyStepsLesson } from './types.ts';

export const posnPy1L3: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py1-l3', module: 'posn-py-values', order: 3, time: 15, language: 'python',
  title: { en: 'Order of operations and **', th: 'ลำดับการคำนวณและ **' },
  story: {
    en: 'Wun\'s calculator does the jobs in a fixed order. Find the order, and long expressions become easy.',
    th: 'เครื่องคิดเลขของวุ่นทำงานตามลำดับที่แน่นอน ถ้ารู้ลำดับนี้ นิพจน์ยาว ๆ ก็ง่ายขึ้น',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'order', points: 0,
      prompt: { en: 'What does this print?', th: 'โปรแกรมนี้พิมพ์อะไร' },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '20', th: '20' }, note: { en: 'That adds first. Python multiplies before it adds.', th: 'แบบนั้นคือบวกก่อน แต่ Python คูณก่อนบวก' } },
        { id: 'b', text: { en: '24', th: '24' }, note: { en: 'Only 3 is multiplied by 4, then 2 is added.', th: 'มีแค่ 3 ที่คูณ 4 แล้วค่อยบวก 2' } },
        { id: 'c', text: { en: '14', th: '14' }, note: { en: '* comes before +: 3 * 4 = 12, then 2 + 12 = 14.', th: '* มาก่อน +: 3 * 4 = 12 แล้ว 2 + 12 = 14' } },
        { id: 'd', text: { en: 'An error', th: 'เกิดข้อผิดพลาด' }, note: { en: 'Mixing + and * in one expression is allowed.', th: 'ใช้ + กับ * ในนิพจน์เดียวกันได้' } },
      ] },
    },
    {
      id: 'order', phase: 'learn', program: 'steps', runner: 'steps', points: 2,
      prompt: { en: 'The program splits an expression into steps. Step through it and tick every true sentence.', th: 'โปรแกรมนี้แยกนิพจน์ออกเป็นขั้น ๆ กดดูทีละบรรทัดแล้วเลือกทุกข้อที่ถูก' },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: '** is done before * and /.', th: '** ทำก่อน * และ /' }, note: { en: 'Yes: the power is worked out first.', th: 'ใช่ ยกกำลังคิดก่อน' } },
        { id: 'b', text: { en: '+ is done before *.', th: '+ ทำก่อน *' }, note: { en: 'It is the other way round: * and / before + and -.', th: 'กลับกัน: * และ / ทำก่อน + และ -' } },
        { id: 'c', text: { en: 'One / anywhere makes the result a float.', th: 'มี / แม้แค่ตัวเดียว ผลลัพธ์ก็เป็นทศนิยม' }, note: { en: 'Yes: 10 / 2 is 5.0, so c is 23.0.', th: 'ใช่ 10 / 2 ได้ 5.0 จึงได้ c เป็น 23.0' } },
        { id: 'd', text: { en: 'Python works strictly from left to right.', th: 'Python คิดจากซ้ายไปขวาอย่างเดียว' }, note: { en: 'Left to right only among signs of the same rank; ** goes right to left.', th: 'ซ้ายไปขวาเฉพาะเครื่องหมายระดับเดียวกัน ส่วน ** คิดจากขวาไปซ้าย' } },
      ] },
    },
    {
      id: 'power', phase: 'practise', program: 'power', points: 2,
      prompt: { en: 'Two powers in a row. What does this print?', th: 'ยกกำลังสองครั้งติดกัน โปรแกรมนี้พิมพ์อะไร' },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '64', th: '64' }, note: { en: 'That works left to right; ** works right to left.', th: 'แบบนั้นคิดจากซ้ายไปขวา แต่ ** คิดจากขวาไปซ้าย' } },
        { id: 'b', text: { en: '512', th: '512' }, note: { en: 'Right to left: 3 ** 2 = 9, then 2 ** 9 = 512.', th: 'ขวาไปซ้าย: 3 ** 2 = 9 แล้ว 2 ** 9 = 512' } },
        { id: 'c', text: { en: '36', th: '36' }, note: { en: '** is a power, not a multiplication.', th: '** คือการยกกำลัง ไม่ใช่การคูณ' } },
        { id: 'd', text: { en: 'An error', th: 'เกิดข้อผิดพลาด' }, note: { en: 'Two ** in a row are allowed.', th: 'ใช้ ** สองครั้งติดกันได้' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: { en: 'Pick the expression for the gap so the program prints 20. Check shows what your pick really prints.', th: 'เลือกนิพจน์เติมช่องว่างให้โปรแกรมพิมพ์ 20 แล้วกดตรวจคำตอบเพื่อดูว่านิพจน์ที่เลือกพิมพ์อะไรจริง ๆ' },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'plain', text: { en: '2 + 3 * 4', th: '2 + 3 * 4' }, note: { en: 'Without brackets * comes first.', th: 'ถ้าไม่มีวงเล็บ * จะทำก่อน' } },
        { id: 'paren', text: { en: '(2 + 3) * 4', th: '(2 + 3) * 4' }, note: { en: 'Brackets go first: 5 * 4 = 20.', th: 'วงเล็บทำก่อน: 5 * 4 = 20' } },
        { id: 'pow', text: { en: '2 + 3 ** 2', th: '2 + 3 ** 2' }, note: { en: '** squares 3: 2 + 9.', th: '** ยกกำลังสอง 3: 2 + 9' } },
      ] },
    },
    {
      id: 'q31', phase: 'practise', program: 'q31', points: 3,
      source: { en: 'POSN camp 1 selection test 2568, question 31 (expression as printed).', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2568 ข้อ 31 (นิพจน์ตามที่พิมพ์ในข้อสอบ)' },
      prompt: { en: 'What does Python print for this expression?', th: 'Python พิมพ์ค่าของนิพจน์นี้ออกมาเป็นเท่าไร' },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '221.0', th: '221.0' }, note: { en: 'That does 2*3 before the power; ** binds tighter than *.', th: 'แบบนั้นคิด 2*3 ก่อนยกกำลัง แต่ ** มาก่อน *' } },
        { id: 'b', text: { en: '59', th: '59' }, note: { en: '10/2 is 5.0, so the total is a float.', th: '10/2 ได้ 5.0 ผลรวมจึงเป็นทศนิยม' } },
        { id: 'c', text: { en: '23.0', th: '23.0' }, note: { en: '3**3 is 27, not 3*3.', th: '3**3 ได้ 27 ไม่ใช่ 3*3' } },
        { id: 'd', text: { en: '59.0', th: '59.0' }, note: { en: '3**3 = 27, 2*27 = 54, 10/2 = 5.0, so 54 + 5.0 = 59.0.', th: '3**3 = 27, 2*27 = 54, 10/2 = 5.0 ดังนั้น 54 + 5.0 = 59.0' } },
      ] },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2569, question 29 (program as printed).', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 29 (โปรแกรมตามที่พิมพ์ในข้อสอบ)' },
      prompt: { en: 'The challenge. Type what this program prints.', th: 'โจทย์ท้าทาย พิมพ์สิ่งที่โปรแกรมนี้พิมพ์ออกมา' },
      ask: { kind: 'console' },
    },
  ],
  hints: [
    { en: 'Find the order first: brackets, then **, then * and /, then + and -. Two ** in a row go right to left.', th: 'หาลำดับก่อน: วงเล็บ แล้ว ** แล้ว * และ / แล้ว + และ - ถ้ามี ** ติดกันให้คิดจากขวาไปซ้าย',
      math: [
        { en: 'x ** y ** z = x ** (y ** z)', th: 'x ** y ** z = x ** (y ** z)' },
        { en: 'p + q * r = p + (q * r)', th: 'p + q * r = p + (q * r)' },
        { en: 'For example 3 ** 1 ** 2 = 3 ** 1 = 3', th: 'เช่น 3 ** 1 ** 2 = 3 ** 1 = 3' },
      ] },
    { en: 'a is 2, b is 3 and c is 4.', th: 'a คือ 2, b คือ 3 และ c คือ 4',
      math: [
        { en: 'a**b = 2 ** 3 = 8', th: 'a**b = 2 ** 3 = 8' },
        { en: '2 ** 8 = 256', th: '2 ** 8 = 256' },
        { en: 'c * 256 = 1024, so x = 2 + 1024 = 1026', th: 'c * 256 = 1024 ดังนั้น x = 2 + 1024 = 1026' },
      ] },
  ],
  mathLinks: [],
  recap: {
    en: 'Brackets, then **, then * / // %, then + -. Two ** in a row go right to left, and one / makes the result a float.',
    th: 'วงเล็บ แล้ว ** แล้ว * / // % แล้ว + - ถ้ามี ** ติดกันให้คิดจากขวาไปซ้าย และมี / ตัวเดียวผลก็เป็นทศนิยม',
  },
  notePrompt: { en: 'Which rule of order will you check first next time?', th: 'ครั้งหน้าจะเช็กกฎลำดับข้อไหนก่อน' },
  trap: {
    line: 4, code: 'x = a + c *2 **a**b', habit: null,
    trap: { en: 'The spacing makes it look like c *2 happens first.', th: 'การเว้นวรรคทำให้ดูเหมือน c *2 ทำก่อน' },
    rule: { en: 'Spaces do not change the order: ** first, right to left, then *, then +.', th: 'การเว้นวรรคไม่เปลี่ยนลำดับ: ** ก่อน คิดจากขวาไปซ้าย แล้ว * แล้ว +' },
  },
};
