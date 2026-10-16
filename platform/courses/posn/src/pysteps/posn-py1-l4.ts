// PY1 L4 (stepping stone, no paper question): True and false. Comparisons give True or False; and, or and not combine
// them (the same rules as p and q in maths). Our own programs, recorded with CPython; right answers in
// pysteps-keys/posn-py1-l4.json.
import type { PyStepsLesson } from './types.ts';

export const posnPy1L4: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py1-l4', module: 'posn-py-values', order: 4, time: 15, language: 'python',
  title: { en: 'True and false: comparisons, and, or, not', th: 'จริงและเท็จ: การเปรียบเทียบ and, or, not' },
  story: {
    en: 'Wun\'s gate opens only for the right answer. Python asks yes-or-no questions and answers True or False.',
    th: 'ประตูของวุ่นจะเปิดเมื่อตอบถูกเท่านั้น Python ถามคำถามแบบใช่หรือไม่ แล้วตอบว่า True หรือ False',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'ask', points: 0,
      prompt: { en: 'What does this print?', th: 'โปรแกรมนี้พิมพ์อะไร' },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: 'True', th: 'True' }, note: { en: '3 is not bigger than 5.', th: '3 ไม่ได้มากกว่า 5' } },
        { id: 'b', text: { en: '0', th: '0' }, note: { en: 'Python prints a comparison as True or False, not as a number.', th: 'Python พิมพ์ผลการเปรียบเทียบเป็น True หรือ False ไม่ใช่ตัวเลข' } },
        { id: 'c', text: { en: 'False', th: 'False' }, note: { en: 'A comparison is a question; 3 > 5 is not true, so it is False.', th: 'การเปรียบเทียบคือคำถาม 3 > 5 ไม่จริง จึงได้ False' } },
        { id: 'd', text: { en: 'An error', th: 'เกิดข้อผิดพลาด' }, note: { en: 'Comparing two numbers is always allowed.', th: 'เปรียบเทียบตัวเลขสองค่าได้เสมอ' } },
      ] },
    },
    {
      id: 'compare', phase: 'learn', program: 'cmp', runner: 'cmp', points: 2,
      prompt: { en: 'Step through and watch same and big. Tick every true sentence.', th: 'กดดูทีละบรรทัด สังเกต same และ big แล้วเลือกทุกข้อที่ถูก' },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: '== asks a question and gives True or False.', th: '== คือการถาม และได้คำตอบเป็น True หรือ False' }, note: { en: 'Yes: same holds True.', th: 'ใช่ same เก็บค่า True' } },
        { id: 'b', text: { en: '= and == do the same thing.', th: '= กับ == ทำงานเหมือนกัน' }, note: { en: '= puts a value in a box; == only asks whether two values are equal.', th: '= คือการใส่ค่าลงกล่อง ส่วน == แค่ถามว่าสองค่าเท่ากันหรือไม่' } },
        { id: 'c', text: { en: 'A True or False can be kept in a box.', th: 'True หรือ False เก็บไว้ในกล่องได้' }, note: { en: 'Yes: same and big are boxes holding True and False.', th: 'ใช่ same และ big คือกล่องที่เก็บ True และ False' } },
        { id: 'd', text: { en: 'a > 10 is an error because a is small.', th: 'a > 10 เกิดข้อผิดพลาด เพราะ a มีค่าน้อย' }, note: { en: 'It is just a question with the answer False.', th: 'เป็นแค่คำถามที่คำตอบคือ False' } },
      ] },
    },
    {
      id: 'and', phase: 'practise', program: 'and', points: 2,
      prompt: { en: 'What does this print?', th: 'โปรแกรมนี้พิมพ์อะไร' },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: 'True', th: 'True' }, note: { en: 'and needs both sides true; 5 < 4 is not.', th: 'and ต้องจริงทั้งสองฝั่ง แต่ 5 < 4 ไม่จริง' } },
        { id: 'b', text: { en: 'False', th: 'False' }, note: { en: '2 < 3 is True, 5 < 4 is False, and True and False is False.', th: '2 < 3 เป็น True, 5 < 4 เป็น False และ True and False ได้ False' } },
        { id: 'c', text: { en: 'True False', th: 'True False' }, note: { en: 'and joins the two answers into one.', th: 'and รวมสองคำตอบให้เหลือคำตอบเดียว' } },
        { id: 'd', text: { en: 'An error', th: 'เกิดข้อผิดพลาด' }, note: { en: 'and between two comparisons is allowed.', th: 'ใช้ and ระหว่างการเปรียบเทียบสองอันได้' } },
      ] },
    },
    {
      id: 'logic', phase: 'learn', program: 'logic', runner: 'logic', points: 2,
      prompt: { en: 'Step through and watch p and q. Tick every true sentence.', th: 'กดดูทีละบรรทัด สังเกต p และ q แล้วเลือกทุกข้อที่ถูก' },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'p and q is True only when both are True.', th: 'p and q เป็น True เมื่อทั้งสองเป็น True เท่านั้น' }, note: { en: 'Yes: q is False, so p and q is False.', th: 'ใช่ q เป็น False จึงได้ p and q เป็น False' } },
        { id: 'b', text: { en: 'q is True because 6 is even.', th: 'q เป็น True เพราะ 6 เป็นเลขคู่' }, note: { en: 'q asks whether x % 2 == 1, an odd number; 6 % 2 is 0.', th: 'q ถามว่า x % 2 == 1 หรือไม่ คือเลขคี่ แต่ 6 % 2 ได้ 0' } },
        { id: 'c', text: { en: 'p or q is True when at least one is True.', th: 'p or q เป็น True เมื่ออย่างน้อยหนึ่งตัวเป็น True' }, note: { en: 'Yes: p is True, so p or q is True.', th: 'ใช่ p เป็น True จึงได้ p or q เป็น True' } },
        { id: 'd', text: { en: 'not q gives the same value as q.', th: 'not q ได้ค่าเดียวกับ q' }, note: { en: 'not flips it: q is False, so not q is True.', th: 'not กลับค่า q เป็น False จึงได้ not q เป็น True' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: { en: 'Pick the word for the gap so the program prints True. Check shows what your pick really prints.', th: 'เลือกคำเติมช่องว่างให้โปรแกรมพิมพ์ True แล้วกดตรวจคำตอบเพื่อดูว่าคำที่เลือกพิมพ์อะไรจริง ๆ' },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'and', text: { en: 'and', th: 'and' }, note: { en: 'and needs both: 2 > 4 is False.', th: 'and ต้องจริงทั้งสองฝั่ง แต่ 2 > 4 เป็น False' } },
        { id: 'eq', text: { en: '==', th: '==' }, note: { en: 'Between comparisons, == chains them: 5 > 3 and 3 == 2 and 2 > 4, which is False.', th: '== ระหว่างการเปรียบเทียบจะต่อกันเป็น 5 > 3 and 3 == 2 and 2 > 4 ซึ่งเป็น False' } },
        { id: 'or', text: { en: 'or', th: 'or' }, note: { en: 'or needs only one: 5 > 3 is True.', th: 'or ต้องการแค่ฝั่งเดียว: 5 > 3 เป็น True' } },
      ] },
    },
    {
      id: 'age', phase: 'practise', program: 'age', points: 3,
      prompt: { en: 'Type every line this program prints, exactly.', th: 'พิมพ์ทุกบรรทัดที่โปรแกรมนี้พิมพ์ออกมา ให้ตรงทุกตัว' },
      ask: { kind: 'console' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      prompt: { en: 'The challenge. We type 8, then 5. Type every line it prints.', th: 'โจทย์ท้าทาย เราพิมพ์ 8 แล้วพิมพ์ 5 พิมพ์ทุกบรรทัดที่โปรแกรมพิมพ์ออกมา' },
      ask: { kind: 'console' },
    },
  ],
  hints: [
    { en: 'Work out each comparison first, then combine them with the logic rules. not is done before and, and and before or.', th: 'หาค่าการเปรียบเทียบแต่ละอันก่อน แล้วรวมด้วยกฎตรรกะ โดยทำ not ก่อน and และทำ and ก่อน or',
      math: [
        { en: 'p and q is True only when p and q are both True', th: 'p and q เป็นจริงเมื่อ p และ q จริงทั้งคู่เท่านั้น' },
        { en: 'p or q is False only when p and q are both False', th: 'p or q เป็นเท็จเมื่อ p และ q เท็จทั้งคู่เท่านั้น' },
        { en: 'not p flips p; n % 2 == 0 means n is even', th: 'not p คือกลับค่า p และ n % 2 == 0 แปลว่า n เป็นเลขคู่' },
      ] },
    { en: 'a is 8 and b is 5.', th: 'a คือ 8 และ b คือ 5',
      math: [
        { en: '8 > 5 = True', th: '8 > 5 = True' },
        { en: '8 % 2 == 0 is True, 5 % 2 == 0 is False, so True and False = False', th: '8 % 2 == 0 เป็น True, 5 % 2 == 0 เป็น False ดังนั้น True and False = False' },
        { en: 'not (8 == 5) = not False = True, so True or (8 < 0) = True', th: 'not (8 == 5) = not False = True ดังนั้น True or (8 < 0) = True' },
      ] },
  ],
  recap: {
    en: 'A comparison is a question with the answer True or False. and needs both, or needs one, not flips; not comes first, then and, then or.',
    th: 'การเปรียบเทียบคือคำถามที่ตอบ True หรือ False ส่วน and ต้องจริงทั้งคู่ or ต้องจริงอย่างน้อยหนึ่ง และ not กลับค่า โดยทำ not ก่อน แล้ว and แล้ว or',
  },
  notePrompt: { en: 'How would you explain and and or to a friend?', th: 'จะอธิบาย and กับ or ให้เพื่อนฟังอย่างไร' },
  trap: {
    line: 3, code: 'same = a == b', habit: null,
    trap: { en: '= and == look alike, so it seems they both put a value in a box.', th: '= กับ == หน้าตาคล้ายกัน เลยคิดว่าทั้งคู่ใส่ค่าลงกล่อง' },
    rule: { en: '= puts a value in a box; == only asks a question and gives True or False.', th: '= ใส่ค่าลงกล่อง ส่วน == แค่ถามคำถามและได้ True หรือ False' },
  },
};
