// PY1 L3: order of operations and **. Practice on the expression of POSN camp 1 test 2568 Q31 and the challenge on the
// program of POSN camp 1 test 2569 Q29, both shown as printed and cited; our own prompts and options (each option is a
// real CPython run of a natural misreading). Right answers in pysteps-keys/posn-py1-l3.json.
import type { PyStepsLesson } from './types.ts';

export const posnPy1L3: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py1-l3', module: 'posn-py-operators', order: 3, time: 15, language: 'python',
  title: { en: 'Order of operations and **', th: 'ลำดับการคำนวณและ **' },
  story: {
    en: 'Wun\'s calculator does the jobs in a fixed order. Find the order, and long expressions become easy.',
    th: 'เครื่องคิดเลขของวุ่นทำงานตามลำดับที่แน่นอน ถ้ารู้ลำดับนี้ นิพจน์ยาว ๆ ก็ง่ายขึ้น',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'order', points: 0,
      prompt: {
        en: 'Guess first. This step has no points, so a wrong guess costs nothing. Read the line of code. What will show on the screen? Pick one. Then press \'Check\'.',
        th: 'ทายก่อน ข้อนี้ไม่มีคะแนน ทายผิดก็ไม่เสียอะไร อ่านโค้ดบรรทัดนี้ แล้วเลือกว่าจอจะขึ้นอะไร จากนั้นกด \'ตรวจคำตอบ\'',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '20', th: '20' }, note: { en: 'That adds first. Python multiplies before it adds.', th: 'แบบนั้นคือบวกก่อน แต่ Python คูณก่อนบวก' } },
        { id: 'b', text: { en: '24', th: '24' }, note: { en: 'Only 3 is multiplied by 4, then 2 is added.', th: 'มีแค่ 3 ที่คูณ 4 แล้วค่อยบวก 2' } },
        { id: 'c', text: { en: '14', th: '14' }, note: { en: '* comes before +: 3 * 4 = 12, then 2 + 12 = 14.', th: '* มาก่อน +: 3 * 4 = 12 แล้ว 2 + 12 = 14' } },
        { id: 'd', text: { en: 'An error', th: 'เกิดข้อผิดพลาด' }, note: { en: 'Mixing + and * in one expression is allowed.', th: 'ใช้ + กับ * ในนิพจน์เดียวกันได้' } },
      ] },
    },
    {
      id: 'order', phase: 'learn', program: 'steps', runner: 'steps', points: 2,
      prompt: {
        en: 'Python works out c = 2 * 3 ** 2 + 10 / 2 in its own order. This program does one job per line, in that same order. Press \'Next line\' until the program finishes, and watch the Boxes. Then read the 4 sentences and tick every true one (there may be more than one). Press \'Check\'.',
        th: 'Python คิด c = 2 * 3 ** 2 + 10 / 2 ตามลำดับของมันเอง โปรแกรมนี้ทำทีละงาน บรรทัดละงาน เรียงตามลำดับนั้น กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ แล้วดูว่ากล่องเปลี่ยนอย่างไร จากนั้นอ่านทั้ง 4 ข้อ แล้วติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Each line of the program is one job, and the lines run from top to bottom. So the first line shows the job Python does first. Match each line with its sign in c = 2 * 3 ** 2 + 10 / 2, and look at how the number in box c is written.',
        th: 'โปรแกรมนี้ทำบรรทัดละงาน เรียงจากบนลงล่าง บรรทัดแรกจึงบอกว่า Python ทำงานไหนก่อน ลองจับคู่แต่ละบรรทัดกับเครื่องหมายใน c = 2 * 3 ** 2 + 10 / 2 แล้วดูว่าเลขในกล่อง c เขียนแบบไหน',
        math: [
          { en: 'line 1 → the job Python does first', th: 'บรรทัด 1 → งานที่ Python ทำก่อน' },
          { en: '6 / 3 = 2.0 but 6 // 3 = 2', th: '6 / 3 = 2.0 แต่ 6 // 3 = 2' },
        ] },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: '** is done before * and /.', th: '** ทำก่อน * และ /' }, note: { en: 'Yes: the power is worked out first.', th: 'ใช่ ยกกำลังคิดก่อน' } },
        { id: 'b', text: { en: '+ is done before *.', th: '+ ทำก่อน *' }, note: { en: 'It is the other way round: * and / before + and -.', th: 'กลับกัน: * และ / ทำก่อน + และ -' } },
        { id: 'c', text: { en: 'One / anywhere makes the result a float.', th: 'มี / แม้แค่ตัวเดียว ผลลัพธ์ก็เป็นทศนิยม' }, note: { en: 'Yes: 10 / 2 is 5.0, so c is 23.0.', th: 'ใช่ 10 / 2 ได้ 5.0 จึงได้ c เป็น 23.0' } },
        { id: 'd', text: { en: 'Python works out 2 * 3 before anything else.', th: 'Python คิด 2 * 3 ก่อนงานอื่น' }, note: { en: 'The first line is a = 3 ** 2, so 2 * 3 is never worked out: 2 multiplies the 9.', th: 'บรรทัดแรกคือ a = 3 ** 2 จึงไม่มีการคิด 2 * 3 เลย 2 คูณกับ 9 ต่างหาก' } },
      ] },
    },
    {
      id: 'power', phase: 'practise', program: 'power', points: 2,
      intro: 'CC-3',
      prompt: {
        en: 'New rule: when two ** sit side by side, Python starts on the right. Example: 3 ** 1 ** 2. First 1 ** 2 = 1. Then 3 ** 1 = 3. Use the same rule here. What will show on the screen? Pick one, then press \'Check\'.',
        th: 'กฎใหม่: ถ้ามี ** สองตัวติดกัน Python เริ่มคิดจากทางขวา ตัวอย่าง 3 ** 1 ** 2 คิด 1 ** 2 = 1 ก่อน แล้วจึงคิด 3 ** 1 = 3 ใช้กฎเดียวกันกับข้อนี้ จอจะขึ้นอะไร เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Work out the ** on the right first. Its result becomes the power of the number on the left.',
        th: 'คิด ** ตัวทางขวาก่อน ผลที่ได้จะกลายเป็นเลขชี้กำลังของเลขทางซ้าย',
        math: [
          { en: 'x ** y ** z = x ** (y ** z)', th: 'x ** y ** z = x ** (y ** z)' },
          { en: '4 ** 0 ** 3 = 4 ** (0 ** 3) = 4 ** 0 = 1', th: '4 ** 0 ** 3 = 4 ** (0 ** 3) = 4 ** 0 = 1' },
        ] },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '64', th: '64' }, note: { en: 'That works left to right; ** works right to left.', th: 'แบบนั้นคิดจากซ้ายไปขวา แต่ ** คิดจากขวาไปซ้าย' } },
        { id: 'b', text: { en: '512', th: '512' }, note: { en: 'Right to left: 3 ** 2 = 9, then 2 ** 9 = 512.', th: 'ขวาไปซ้าย: 3 ** 2 = 9 แล้ว 2 ** 9 = 512' } },
        { id: 'c', text: { en: '36', th: '36' }, note: { en: '** is a power, not a multiplication.', th: '** คือการยกกำลัง ไม่ใช่การคูณ' } },
        { id: 'd', text: { en: 'An error', th: 'เกิดข้อผิดพลาด' }, note: { en: 'Two ** in a row are allowed.', th: 'ใช้ ** สองครั้งติดกันได้' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: {
        en: 'The code has a gap: print(____). Pick the card that goes in the gap so the screen shows 20. Then press \'Check\'. You will see what your card really shows, and you can try again.',
        th: 'โค้ดมีช่อง print(____) เลือกการ์ดไปใส่ในช่อง ให้จอขึ้น 20 แล้วกด \'ตรวจคำตอบ\' จะได้เห็นว่าการ์ดที่เลือกทำให้จอขึ้นอะไร ถ้ายังไม่ใช่ก็ลองใหม่ได้',
      },
      hint: {
        en: 'Work out each card in Python\'s order: brackets first, then **, then *, then +. Only one card gives 20.',
        th: 'คิดการ์ดทีละใบตามลำดับของ Python: วงเล็บก่อน แล้ว ** แล้ว * แล้วค่อย + มีการ์ดใบเดียวที่ได้ 20',
        math: [
          { en: '1 + 1 * 3 = 1 + 3 = 4', th: '1 + 1 * 3 = 1 + 3 = 4' },
          { en: '(1 + 1) * 3 = 2 * 3 = 6', th: '(1 + 1) * 3 = 2 * 3 = 6' },
        ] },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'plain', text: { en: '2 + 3 * 4', th: '2 + 3 * 4' }, note: { en: 'Without brackets * comes first.', th: 'ถ้าไม่มีวงเล็บ * จะทำก่อน' } },
        { id: 'paren', text: { en: '(2 + 3) * 4', th: '(2 + 3) * 4' }, note: { en: 'Brackets go first: 5 * 4 = 20.', th: 'วงเล็บทำก่อน: 5 * 4 = 20' } },
        { id: 'pow', text: { en: '2 + 3 ** 2', th: '2 + 3 ** 2' }, note: { en: '** squares 3: 2 + 9.', th: '** ยกกำลังสอง 3: 2 + 9' } },
      ] },
    },
    {
      id: 'q31', phase: 'practise', program: 'q31', points: 3,
      source: { en: 'POSN camp 1 selection test 2568, question 31 (expression as printed).', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2568 ข้อ 31 (นิพจน์ตามที่พิมพ์ในข้อสอบ)' },
      prompt: {
        en: 'This line is from a real POSN exam. It has no spaces, but the rules are the same: ** first, then * and /, then +. Remember what / gives (you saw it in step 2). What will show on the screen? Pick one, then press \'Check\'.',
        th: 'บรรทัดนี้มาจากข้อสอบ สอวน. จริง ไม่มีเว้นวรรค แต่กฎเหมือนเดิม คือ ** ก่อน แล้ว * กับ / แล้วค่อย + อย่าลืมว่า / ให้ผลแบบไหน (เจอแล้วในข้อ 2) จอจะขึ้นอะไร เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Draw invisible brackets in Python\'s order, then work from the inside out: ** first, then * and /, then +.',
        th: 'ลองใส่วงเล็บในใจตามลำดับของ Python แล้วคิดจากในวงเล็บออกมา: ** ก่อน แล้ว * กับ / แล้วค่อย +',
        math: [
          { en: '1+2*2**2-6/3 = 1 + (2 * (2 ** 2)) - (6 / 3)', th: '1+2*2**2-6/3 = 1 + (2 * (2 ** 2)) - (6 / 3)' },
        ] },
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
      prompt: {
        en: 'The challenge. Do not copy the code. Work out x on paper or in your head. Then type only what shows on the screen when print(x) runs. Example: for print(2 + 3), type just 5. Then press \'Check\'.',
        th: 'โจทย์ท้าทาย ไม่ต้องลอกโค้ด ให้คิดค่า x ในกระดาษหรือในใจ แล้วพิมพ์ลงช่องเฉพาะสิ่งที่ขึ้นบนจอเมื่อ print(x) ทำงาน ตัวอย่าง ถ้าโค้ดคือ print(2 + 3) ให้พิมพ์แค่ 5 จากนั้นกด \'ตรวจคำตอบ\'',
      },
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
  intros: [
    { id: 'CC-3', kind: 'concept', title: { en: '** from the right', th: '** คิดจากทางขวา' }, panels: [
      { code: '3 ** 1 ** 2', say: { en: 'Which ** goes first?', th: 'ทำ ** ตัวไหนก่อน' } },
      { code: '3 ** 1 ** 2\n3 ** 1', say: { en: 'Start on the right: 1 ** 2 becomes 1.', th: 'เริ่มจากขวา: 1 ** 2 กลายเป็น 1' } },
      { code: '3 ** 1\n3', say: { en: 'Then 3 ** 1 becomes 3. Now try the step.', th: 'แล้ว 3 ** 1 กลายเป็น 3 ต่อไป {learner} ลองทำข้อนี้ดู' } },
    ] },
  ],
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
