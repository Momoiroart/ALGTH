// PY1 L4: True and false. Comparisons give True or False; and, or and not combine them (the same rules as p and q in
// maths). Our own programs, then fix and write code steps, and the challenge on the condition of POSN camp 1 test 2569 Q27
// (shown as printed, its if replaced by prints). Recorded with CPython; right answers in pysteps-keys/posn-py1-l4.json.
import type { PyStepsLesson } from './types.ts';

export const posnPy1L4: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py1-l4', module: 'posn-py-values', order: 4, time: 15, language: 'python',
  title: { en: 'True and false: comparisons, and, or, not', th: 'จริงและเท็จ: การเปรียบเทียบ and, or, not' },
  story: {
    en: 'Wun\'s gate opens only for the right answer. Python asks yes-or-no questions and answers True or False.',
    th: 'ประตูของวุ้นจะเปิดเมื่อตอบถูกเท่านั้น Python ถามคำถามแบบใช่หรือไม่ แล้วตอบว่า True หรือ False',
  },
  // Clarity list §3: the concept cards, each its own tiny example (never a step's values or answer).
  intros: [
    { id: 'CC-4', kind: 'concept', title: { en: '= and ==', th: '= กับ ==' }, panels: [
      { code: 'n = 4', boxes: { n: '4' }, say: { en: 'n = 4 puts 4 into box n.', th: 'n = 4 คือใส่ 4 ลงกล่อง n' } },
      { code: 'print(n == 4)', boxes: { n: '4' }, screen: 'True', say: { en: 'n == 4 ? Is n equal to 4? Yes: True.', th: 'n == 4 ? n เท่ากับ 4 ไหม ใช่ จึงได้ True' } },
      { code: 'print(n == 9)', boxes: { n: '4' }, screen: 'False', say: { en: 'n == 9 ? No: False. == asks whether two values are equal.', th: 'n == 9 ? ไม่ใช่ จึงได้ False == คือถามว่าเท่ากันไหม' } },
    ] },
    { id: 'CC-5', kind: 'concept', title: { en: 'and, or, not', th: 'and, or, not' }, panels: [
      { code: 'a = True\nb = False\nprint(a and b)', boxes: { a: 'True', b: 'False' }, screen: 'False', say: { en: 'Lamp A is on (True), lamp B is off (False). With and, the gate stays shut.', th: 'ไฟ A ติด (True) ไฟ B ดับ (False) ใช้ and ประตูยังปิดอยู่' } },
      { code: 'print(a or b)', boxes: { a: 'True', b: 'False' }, screen: 'True', say: { en: 'With or, the gate opens.', th: 'ใช้ or ประตูเปิด' } },
      { code: 'print(not b)', boxes: { a: 'True', b: 'False' }, screen: 'True', say: { en: 'not flips a lamp: B was off, now it is on.', th: 'not กลับค่าไฟ B ที่ดับอยู่กลายเป็นติด' } },
      { code: 'x % 2 == 1', say: { en: 'x % 2 == 1: work out x % 2 first, then compare with ==.', th: 'x % 2 == 1 → คิด x % 2 ก่อน แล้วค่อยเทียบ ==' } },
    ] },
  ],
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'ask', points: 0,
      prompt: {
        en: 'Guess what Python shows on the screen.\nYou have print(3 > 5) and 4 cards. Python can answer yes/no questions: True = yes, False = no.\nYou\'re done when you have picked 1 card. A wrong guess is OK: no points here.\nPress \'Check\'.\nYou\'ll learn: what a comparison like 3 > 5 gives.',
        th: 'ทายว่า Python จะขึ้นอะไรบนจอ\nในหน้านี้มีโค้ด print(3 > 5) และตัวเลือก 4 ข้อ Python ตอบคำถาม ใช่/ไม่ใช่ ได้ True แปลว่า ใช่ False แปลว่า ไม่ใช่\nเสร็จเมื่อเลือกได้ 1 ข้อ ทายผิดไม่เป็นไร ข้อนี้ไม่มีคะแนน\nกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: การเปรียบเทียบอย่าง 3 > 5 ให้ค่าอะไร',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: 'True', th: 'True' }, note: { en: 'Read the sign again: > asks whether the left number is the bigger one.', th: 'อ่านเครื่องหมายอีกครั้ง > ถามว่าเลขทางซ้ายมากกว่าไหม' } },
        { id: 'b', text: { en: '0', th: '0' }, note: { en: 'Python prints a comparison as True or False, not as a number.', th: 'ผลการเปรียบเทียบขึ้นบนจอเป็น True หรือ False ไม่ใช่ตัวเลข' } },
        { id: 'c', text: { en: 'False', th: 'False' }, note: { en: 'A comparison is a question; 3 > 5 is not true, so it is False.', th: 'การเปรียบเทียบคือคำถาม 3 > 5 ไม่จริง จึงได้ False' } },
        { id: 'd', text: { en: 'An error', th: 'เกิดข้อผิดพลาด' }, note: { en: 'Comparing two numbers is always allowed.', th: 'เปรียบเทียบตัวเลขสองค่าได้เสมอ' } },
      ] },
    },
    {
      id: 'compare', phase: 'learn', program: 'cmp', runner: 'cmp', points: 2, intro: 'CC-4',
      prompt: {
        en: 'Press \'Next line\' to the end, then tick every true sentence.\nYou have a program that fills the boxes same and big, the \'Boxes\' panel and 4 sentences. Watch what goes into same and big.\nYou\'re done when you have ticked every true sentence. There may be more than one.\nPress \'Check\'.\nYou\'ll learn: what = and == each do.',
        th: 'กด \'บรรทัดถัดไป\' จนจบ แล้วติ๊กทุกข้อที่ถูก\nในหน้านี้มีโปรแกรมที่ใส่ค่าลงกล่อง same กับ big ช่อง \'กล่อง\' และประโยค 4 ข้อ ดูว่า same กับ big ได้ค่าอะไร\nเสร็จเมื่อติ๊กครบทุกข้อที่ถูก (อาจถูกหลายข้อ)\nกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: = กับ == ทำอะไร',
      },
      hint: {
        en: 'Look at the line same = a == b. Which sign puts something into the box same, and which part does Python work out first? Then check each sentence against what is in the boxes.',
        th: 'ดูบรรทัด same = a == b ว่าเครื่องหมายไหนใส่ค่าลงกล่อง same และ Python คิดส่วนไหนก่อน แล้วเทียบแต่ละข้อกับค่าในกล่อง',
        math: [
          { en: 'a == b asks: is a equal to b? → True or False', th: 'a == b ถามว่า a เท่ากับ b ไหม → ได้ True หรือ False' },
          { en: 'a > 10 asks: is a bigger than 10? → True or False', th: 'a > 10 ถามว่า a มากกว่า 10 ไหม → ได้ True หรือ False' },
        ] },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: '== asks a question and gives True or False.', th: '== คือการถาม และได้คำตอบเป็น True หรือ False' }, note: { en: 'Yes: same holds True.', th: 'ใช่ same เก็บค่า True' } },
        { id: 'b', text: { en: '= and == do the same thing.', th: '= กับ == ทำงานเหมือนกัน' }, note: { en: 'They look alike but do different jobs. Look at the line same = a == b again.', th: 'หน้าตาคล้ายกันแต่ทำงานต่างกัน ลองดูบรรทัด same = a == b อีกครั้ง' } },
        { id: 'c', text: { en: 'A True or False can be kept in a box.', th: 'True หรือ False เก็บไว้ในกล่องได้' }, note: { en: 'Yes: same and big are boxes holding True and False.', th: 'ใช่ same และ big คือกล่องที่เก็บ True และ False' } },
        { id: 'd', text: { en: 'a > 10 is an error because a is small.', th: 'a > 10 เกิดข้อผิดพลาด เพราะ a มีค่าน้อย' }, note: { en: 'Look at box big: did the program really stop at that line?', th: 'ลองดูกล่อง big โปรแกรมหยุดที่บรรทัดนั้นจริงไหม' } },
      ] },
    },
    // Handoff fix 7: the and practice comes after the learn step that teaches and/or/not (CC-5).
    {
      id: 'logic', phase: 'learn', program: 'logic', runner: 'logic', points: 2, intro: 'CC-5',
      prompt: {
        en: 'Press \'Next line\' to the end, then tick every true sentence.\nYou have a program with boxes p and q and 3 prints, the \'Boxes\' panel and 4 sentences. In \'Boxes\', is p True or False? And q?\nYou\'re done when you have ticked every true sentence. There may be more than one.\nPress \'Check\'.\nYou\'ll learn: what and, or and not do.',
        th: 'กด \'บรรทัดถัดไป\' จนจบ แล้วติ๊กทุกข้อที่ถูก\nในหน้านี้มีโปรแกรมที่มีกล่อง p กับ q และ print 3 ครั้ง ช่อง \'กล่อง\' และประโยค 4 ข้อ ดูช่อง \'กล่อง\' ว่า p เป็น True หรือ False แล้ว q ล่ะ\nเสร็จเมื่อติ๊กครบทุกข้อที่ถูก (อาจถูกหลายข้อ)\nกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: and, or และ not ทำอะไร',
      },
      hint: {
        en: 'Find p and q in \'Boxes\' first. Then check each sentence against the three lines the screen shows from print(p and q), print(p or q) and print(not q).',
        th: 'หาค่า p กับ q ในช่อง \'กล่อง\' ก่อน แล้วเทียบแต่ละข้อกับสามบรรทัดที่ขึ้นบนจอจาก print(p and q), print(p or q) และ print(not q)',
        math: [
          { en: 'x % 2 is the remainder when x is divided by 2', th: 'x % 2 คือเศษเมื่อหาร x ด้วย 2' },
          { en: 'x % 2 == 1 asks: is that remainder 1?', th: 'x % 2 == 1 ถามว่าเศษนั้นเท่ากับ 1 ไหม' },
        ] },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'p and q is True only when both are True.', th: 'p and q เป็น True เมื่อทั้งสองเป็น True เท่านั้น' }, note: { en: 'Yes: q is False, so p and q is False.', th: 'ใช่ q เป็น False จึงได้ p and q เป็น False' } },
        { id: 'b', text: { en: 'q is True because 6 is even.', th: 'q เป็น True เพราะ 6 เป็นเลขคู่' }, note: { en: 'q asks whether x % 2 == 1, an odd number; 6 % 2 is 0.', th: 'q ถามว่า x % 2 == 1 หรือไม่ คือเลขคี่ แต่ 6 % 2 ได้ 0' } },
        { id: 'c', text: { en: 'p or q is True when at least one is True.', th: 'p or q เป็น True เมื่ออย่างน้อยหนึ่งตัวเป็น True' }, note: { en: 'Yes: p is True, so p or q is True.', th: 'ใช่ p เป็น True จึงได้ p or q เป็น True' } },
        { id: 'd', text: { en: 'not q gives the same value as q.', th: 'not q ได้ค่าเดียวกับ q' }, note: { en: 'not flips it: q is False, so not q is True.', th: 'not กลับค่า q เป็น False จึงได้ not q เป็น True' } },
      ] },
    },
    {
      id: 'and', phase: 'practise', program: 'and', points: 2,
      prompt: {
        en: 'Work out each side first, then see what and makes of them. Pick the card that shows on the screen.\nYou have print(2 < 3 and 5 < 4) and 4 cards.\nYou\'re done when you have picked 1 card.\nPress \'Check\'.\nYou\'ll learn: and gives True only when both sides are True.',
        th: 'คิดทีละฝั่งก่อน แล้วดูว่า and รวมออกมาเป็นอะไร เลือกสิ่งที่ขึ้นบนจอ\nในหน้านี้มีโค้ด print(2 < 3 and 5 < 4) และตัวเลือก 4 ข้อ\nเสร็จเมื่อเลือกได้ 1 ข้อ\nกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: and ให้ True ก็ต่อเมื่อทั้งสองฝั่งเป็น True',
      },
      hint: {
        en: 'Take the line apart at and. Is the left side True or False? The right side? Then think back to the lamp gate from the last step.',
        th: 'แยกบรรทัดออกเป็นสองฝั่งตรง and ฝั่งซ้ายเป็น True หรือ False แล้วฝั่งขวาล่ะ จากนั้นนึกถึงประตูไฟในข้อที่แล้ว',
        math: [
          { en: '2 < 3 → True or False?', th: '2 < 3 → True หรือ False' },
          { en: '5 < 4 → True or False?', th: '5 < 4 → True หรือ False' },
        ] },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: 'True', th: 'True' }, note: { en: 'Work out each side on its own first, then ask what and needs from them.', th: 'คิดทีละฝั่งก่อน แล้วถามตัวเองว่า and ต้องการอะไรจากสองฝั่งนั้น' } },
        { id: 'b', text: { en: 'False', th: 'False' }, note: { en: '2 < 3 is True, 5 < 4 is False, and True and False is False.', th: '2 < 3 เป็น True, 5 < 4 เป็น False และ True and False ได้ False' } },
        { id: 'c', text: { en: 'True False', th: 'True False' }, note: { en: 'and joins the two answers into one.', th: 'and รวมสองคำตอบให้เหลือคำตอบเดียว' } },
        { id: 'd', text: { en: 'An error', th: 'เกิดข้อผิดพลาด' }, note: { en: 'and between two comparisons is allowed.', th: 'ใช้ and ระหว่างการเปรียบเทียบสองอันได้' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: {
        en: 'Pick one card for the gap ____ so the screen shows True.\nYou have print(5 > 3 ____ 2 > 4) and 3 cards.\nYou\'re done when the screen shows True. Not True? You will see what it really shows. Try another card.\nPress \'Check\'. It runs the code with your card.\nYou\'ll learn: which word joins two comparisons the way you need.',
        th: 'เลือก 1 การ์ดมาเติมช่อง ____ ให้จอขึ้น True\nในหน้านี้มีโค้ด print(5 > 3 ____ 2 > 4) และการ์ด 3 ใบ\nเสร็จเมื่อจอขึ้น True ถ้ายังไม่ใช่ True จะได้เห็นว่าจอขึ้นอะไร แล้วลองการ์ดอื่นได้\nกด \'ตรวจคำตอบ\' ระบบจะลองโค้ดกับการ์ดที่เลือก\nสิ่งที่จะได้เรียนรู้: เลือกคำมาเชื่อมการเปรียบเทียบสองข้อให้ได้ผลที่ต้องการ',
      },
      hint: {
        en: 'Work out the comparison on each side of the gap ____ first. Then ask which card turns those two answers into True.',
        th: 'คิดการเปรียบเทียบสองฝั่งของช่อง ____ ก่อน แล้วถามตัวเองว่าการ์ดไหนทำให้สองคำตอบนั้นรวมเป็น True',
        math: [
          { en: '5 > 3 → True or False?', th: '5 > 3 → True หรือ False' },
          { en: '2 > 4 → True or False?', th: '2 > 4 → True หรือ False' },
          { en: 'The lamp gate: and wants both lamps on, or wants at least one', th: 'ประตูไฟ: and ต้องติดทั้งสองดวง or ติดแค่ดวงเดียวก็พอ' },
        ] },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'and', text: { en: 'and', th: 'and' }, note: { en: 'and needs both: 2 > 4 is False.', th: 'and ต้องจริงทั้งสองฝั่ง แต่ 2 > 4 เป็น False' } },
        { id: 'eq', text: { en: '==', th: '==' }, note: { en: 'Here == does not join the two questions; the result is False.', th: 'ตรงนี้ == ไม่ได้เชื่อมสองคำถาม ผลออกมาเป็น False' } },
        { id: 'or', text: { en: 'or', th: 'or' }, note: { en: 'or needs only one: 5 > 3 is True.', th: 'or ต้องการแค่ฝั่งเดียว: 5 > 3 เป็น True' } },
      ] },
    },
    {
      id: 'age', phase: 'practise', program: 'age', points: 3,
      prompt: {
        en: 'Work out what the screen shows, and type only that. Don\'t copy the code.\nYou have 4 lines of code with age = 12, and an empty answer box.\nYou\'re done when the box has one line for each print. Use a capital T and a capital F. Example: print(1 < 2, 3 < 1) shows True False.\nPress \'Check\'.\nYou\'ll learn: how >=, ==, != and not answer questions about a number.',
        th: 'คิดว่าจอจะขึ้นอะไร แล้วพิมพ์ลงช่องเฉพาะสิ่งนั้น ไม่ต้องลอกโค้ด\nในหน้านี้มีโค้ด 4 บรรทัดที่มี age = 12 และช่องให้พิมพ์คำตอบ\nเสร็จเมื่อในช่องมี 1 บรรทัดต่อ print 1 ครั้ง (T กับ F ตัวใหญ่) ตัวอย่าง: print(1 < 2, 3 < 1) จอขึ้น True False\nกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: >=, ==, != และ not ตอบคำถามเรื่องตัวเลขอย่างไร',
      },
      // Clarity list §2 step 6 chip row (>=, !=, not ... <) lives in the math lines until the player has a chip row.
      hint: {
        en: 'age is 12. Work out each print on its own, top to bottom. A print with a comma shows both answers on one line, with a space between them.',
        th: 'age คือ 12 คิดทีละ print จากบนลงล่าง ถ้า print มีจุลภาค จอจะขึ้นสองคำตอบในบรรทัดเดียว คั่นด้วยเว้นวรรค',
        math: [
          { en: '>= means bigger than or equal to', th: '>= มากกว่าหรือเท่ากับ' },
          { en: '!= means not equal to', th: '!= ไม่เท่ากับ' },
          { en: 'not age < 10 → compare < first, then not', th: 'not age < 10 → เทียบ < ก่อน แล้วค่อย not' },
        ] },
      ask: { kind: 'console' },
    },
    // Fix (the Owner 16 Oct lesson shape): one bug per print, the three classic ones (or for and, = for ==, not without
    // brackets). Known ideas only, so Show me how is a plan with one key line.
    {
      id: 'fix', phase: 'fix', points: 5,
      prompt: {
        en: 'Fix Wun\'s boat program. Careful: there may be more than one bug.\nYou have Wun\'s program. The boat takes children aged 10 to 14. It reads an age (a whole number) and should show 3 lines, each True or False: 1) is the age from 10 to 14? 2) is the age exactly 12? 3) is the age NOT from 10 to 14?\nYou\'re done when we enter 15 and the screen shows False, False, then True, one on each line.\nPress \'Run\' to see what it does now. When it works, press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: how to read an error and check each True/False line against its question.',
        th: 'แก้โปรแกรมเรือของวุ้น ระวังนะ บั๊ก (bug: จุดที่ผิดในโปรแกรม) อาจมีมากกว่า 1 ที่\nในหน้านี้มีโปรแกรมของวุ้น เรือรับเด็กอายุ 10 ถึง 14 ปี โปรแกรมรับอายุ (เลขจำนวนเต็ม) แล้วจอควรขึ้น 3 บรรทัด แต่ละบรรทัดเป็น True หรือ False: 1) อายุอยู่ในช่วง 10 ถึง 14 ไหม 2) อายุเท่ากับ 12 พอดีไหม 3) อายุไม่อยู่ในช่วง 10 ถึง 14 ใช่ไหม\nเสร็จเมื่อเราป้อน 15 แล้วจอขึ้น False, False แล้วตามด้วย True บรรทัดละค่า\n{learner} กด \'รัน\' ดูก่อนว่าตอนนี้เป็นอย่างไร พอแก้เสร็จแล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: อ่านข้อความแจ้งข้อผิดพลาด แล้วเทียบแต่ละบรรทัด True/False กับคำถามของบรรทัดนั้น',
      },
      hint: {
        en: 'Read the error first: which line stops? After each fix, press \'Run\' again and compare each line with the three questions.',
        th: 'อ่านข้อความแจ้งข้อผิดพลาดก่อนว่าหยุดที่บรรทัดไหน แก้แต่ละครั้งแล้วกด \'รัน\' ใหม่ แล้วเทียบแต่ละบรรทัดกับคำถามสามข้อ',
        math: [
          { en: 'From 10 to 14: the age is at least 10 and at most 14 (both must be true)', th: 'ช่วง 10 ถึง 14: อายุอย่างน้อย 10 และไม่เกิน 14 (ต้องจริงทั้งสองข้อ)' },
          { en: '= puts a value in a box; == asks whether two values are equal', th: '= ใส่ค่าลงกล่อง ส่วน == ถามว่าสองค่าเท่ากันไหม' },
          { en: 'Order: comparisons first, then not, then and, then or; brackets go first of all', th: 'ลำดับ: การเปรียบเทียบก่อน แล้ว not แล้ว and แล้ว or ส่วนวงเล็บทำก่อนทั้งหมด' },
        ] },
      ask: { kind: 'code', mode: 'fix', showHow: 'partial',
        starter: 'age = int(input())\nprint(age >= 10 or age <= 14)\nprint(age = 12)\nprint(not age >= 10 and age <= 14)\n',
        visibleCases: [{ id: 'case-1', input: ['15'], expected: ['False', 'False', 'True'] }], skeleton: 'age = int(input())\n# check: must both be true, or is one enough?\nprint(age >= 10 ___ age <= 14)\n# check: does = ask a question, or put a value in a box?\nprint(age ___ 12)\n# check: what does not turn round here: only age >= 10, or the whole range?\nprint(not ___)\n', skeletonTh: 'age = int(input())\n# ตรวจดู: ต้องจริงทั้งสองข้อ หรือจริงข้อเดียวก็พอ\nprint(age >= 10 ___ age <= 14)\n# ตรวจดู: = เป็นการถาม หรือเป็นการใส่ค่าลงกล่อง\nprint(age ___ 12)\n# ตรวจดู: not กลับค่าอะไรตรงนี้ แค่ age >= 10 หรือทั้งช่วง\nprint(not ___)\n' },
    },
    // Write: the child's own program from a blank plan; the comparisons and or are known, so Show me how is partial too.
    {
      id: 'write', phase: 'write', points: 5,
      prompt: {
        en: 'Write a program for Wun\'s two dice.\nYou have a starter with a # note for each part.\nRead: 2 whole numbers, the first dice a, then the second dice b.\nWork out and print 3 lines, each True or False: 1) is it a double (both dice the same)? 2) is the total more than 7? 3) is at least one dice a 6?\nYou\'re done when we enter 3, then 5, and the screen shows False on the first line, True on the second and False on the third.\nPress \'Run\' to try it, then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: how to turn a yes/no question into a comparison.',
        th: 'เขียนโปรแกรมเรื่องลูกเต๋า 2 ลูกของวุ้น\nในหน้านี้มีโค้ดตั้งต้นที่มีบรรทัด # บอกไว้ทุกส่วน\nส่วนรับค่า: รับเลขจำนวนเต็ม 2 ตัว ตัวแรกคือลูกเต๋าลูกแรก a ตัวที่สองคือลูกเต๋าลูกที่สอง b\nส่วนคำนวณและแสดงผล: ให้จอขึ้น 3 บรรทัด แต่ละบรรทัดเป็น True หรือ False 1) ได้แต้มเท่ากันทั้งสองลูกไหม 2) ผลรวมมากกว่า 7 ไหม 3) มีลูกใดลูกหนึ่งได้ 6 ไหม\nเสร็จเมื่อเราป้อน 3 แล้วตามด้วย 5 แล้วจอขึ้น False ในบรรทัดแรก True ในบรรทัดที่สอง และ False ในบรรทัดที่สาม\n{learner} กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: เปลี่ยนคำถาม ใช่/ไม่ใช่ ให้เป็นการเปรียบเทียบ',
      },
      hint: {
        en: 'Read each dice into its own box with int(input()). Each line is one print of one question.',
        th: 'รับลูกเต๋าแต่ละลูกใส่กล่องแยกกันด้วย int(input()) แล้วใช้ print 1 ครั้งต่อคำถาม 1 ข้อ บรรทัดละข้อ',
        math: [
          { en: 'A double: the first dice equals the second', th: 'แต้มเท่ากันทั้งสองลูก: ลูกแรกเท่ากับลูกที่สอง' },
          { en: 'Total more than 7: add first, then compare (3 + 5 = 8, and 8 > 7 is True)', th: 'ผลรวมมากกว่า 7: บวกก่อนแล้วค่อยเปรียบเทียบ (3 + 5 = 8 และ 8 > 7 เป็น True)' },
          { en: 'At least one 6: the first is 6, or the second is 6 (one is enough)', th: 'มีอย่างน้อยหนึ่งลูกได้ 6: ลูกแรกได้ 6 หรือลูกที่สองได้ 6 (ข้อเดียวก็พอ)' },
        ] },
      ask: { kind: 'code', mode: 'write', showHow: 'partial',
        starter: '# 1. Read the two dice: a, then b (whole numbers)\n\n# 2. Print: is it a double?\n\n# 3. Print: is the total more than 7?\n\n# 4. Print: is at least one dice a 6?\n',
        visibleCases: [{ id: 'case-1', input: ['3', '5'], expected: ['False', 'True', 'False'] }], skeleton: '# 1. Read: the two dice, a then b\na = int(input())\nb = ___\n# 2. Work out and 3. Print: one question per line, each True or False\n# a double?\nprint(___)\n# total more than 7?\nprint(___)\n# at least one 6?\nprint(___)\n', skeletonTh: '# 1. รับค่า: ลูกเต๋าสองลูก a แล้วตามด้วย b\na = int(input())\nb = ___\n# 2. คำนวณ และ 3. แสดงผล: บรรทัดละ 1 คำถาม แต่ละบรรทัดขึ้น True หรือ False\n# ทอยได้แต้มเท่ากันทั้งสองลูกไหม\nprint(___)\n# ผลรวมมากกว่า 7 ไหม\nprint(___)\n# มีลูกที่ได้ 6 อย่างน้อย 1 ลูกไหม\nprint(___)\n' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2569, question 27 (x = 3, y = 5 and the condition x * 2 < y + 2 as printed; the if is replaced by prints).', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 27 (x = 3, y = 5 และเงื่อนไข x * 2 < y + 2 ตามที่พิมพ์ในข้อสอบ แต่เปลี่ยน if เป็น print)' },
      prompt: {
        en: 'Work out each print, then type only what the screen shows. Don\'t copy the code.\nYou have 6 lines of code with x = 3 and y = 5. Use paper or your head.\nYou\'re done when the box has one line for each print. Example: for print(1 < 2) then print(5), you type:\nTrue\n5\nPress \'Check\'. Can\'t work it out? Open \'Hint 1\'.\nYou\'ll learn: how to work out long True/False lines with and, or and not.',
        th: 'คิดทีละ print แล้วพิมพ์ลงช่องเฉพาะสิ่งที่ขึ้นบนจอ ไม่ต้องลอกโค้ด\nในหน้านี้มีโค้ด 6 บรรทัดที่มี x = 3 และ y = 5 คิดในกระดาษหรือในใจก็ได้\nเสร็จเมื่อในช่องมี 1 บรรทัดต่อ print 1 ครั้ง ตัวอย่าง: ถ้าโค้ดคือ print(1 < 2) แล้ว print(5) ให้พิมพ์ลงช่องว่า\nTrue\n5\nกด \'ตรวจคำตอบ\' คิดไม่ออก เปิด \'คำใบ้ 1\' ได้\nสิ่งที่จะได้เรียนรู้: คิดบรรทัด True/False ยาว ๆ ที่มี and, or และ not',
      },
      ask: { kind: 'console' },
    },
  ],
  hints: [
    { en: 'Work out the sums first, then each comparison, then combine them with the logic rules. not is done before and, and and before or.', th: 'คิดการบวกและการคูณก่อน แล้วหาค่าการเปรียบเทียบแต่ละอัน แล้วรวมด้วยกฎตรรกะ โดยทำ not ก่อน and และทำ and ก่อน or',
      math: [
        { en: 'Order: + - * first, then < > ==, then not, then and, then or', th: 'ลำดับ: + - * ก่อน แล้ว < > == แล้ว not แล้ว and แล้ว or' },
        { en: 'p and q is True only when p and q are both True', th: 'p and q เป็นจริงเมื่อ p และ q จริงทั้งคู่เท่านั้น' },
        { en: 'p or q is False only when p and q are both False', th: 'p or q เป็นเท็จเมื่อ p และ q เท็จทั้งคู่เท่านั้น' },
      ] },
    { en: 'x is 3 and y is 5.', th: 'x คือ 3 และ y คือ 5',
      math: [
        { en: 'x * 2 = 3 * 2 = 6', th: 'x * 2 = 3 * 2 = 6' },
        { en: 'y + 2 = 5 + 2 = 7', th: 'y + 2 = 5 + 2 = 7' },
        { en: 'line 1 shows 6 7', th: 'บรรทัดที่ 1 ขึ้น 6 7' },
        { en: '6 < 7 = True', th: '6 < 7 = True' },
        { en: '3 > 5 = False', th: '3 > 5 = False' },
        { en: 'True and False = False', th: 'True and False = False' },
        { en: 'not (6 < 7) = not True = False', th: 'not (6 < 7) = not True = False' },
        { en: 'x - y = 3 - 5 = -2', th: 'x - y = 3 - 5 = -2' },
        { en: '-2 > 0 = False', th: '-2 > 0 = False' },
        { en: 'False or False = False', th: 'False or False = False' },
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
