// PY1 L2: numbers. / always gives a decimal, // rounds down, % follows //, and int() cuts toward zero; the trap card
// compares Python with C. Fix (text input, / vs //) and write (seconds into days, hours, minutes, seconds) come from the
// old coding lessons; the challenge joins the first line of POSN camp 1 test 2569 Q48 to the loop body of 2569 Q34,
// written out twice, both as printed. Recorded with CPython; right answers in pysteps-keys/posn-py1-l2.json.
import type { PyStepsLesson } from './types.ts';

export const posnPy1L2: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py1-l2', module: 'posn-py-values', order: 2, time: 25, language: 'python',
  title: { en: 'Numbers: /, //, % and int()', th: 'ตัวเลข: /, //, % และ int()' },
  story: {
    en: 'Wun shares 7 lanterns between 2 friends. Python has three ways to divide; let us see what each one gives.',
    th: 'วุ้นแบ่งโคม 7 ดวงให้เพื่อน 2 คน Python หารได้สามแบบ มาดูกันว่าแต่ละแบบได้อะไร',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'div', points: 0,
      prompt: { en: 'Guess what the screen will show.\nYou have one line of code, print(7 / 2), and 4 cards.\nYou\'re done when you have picked 1 card. Being wrong is OK.\nPress \'Check\'.\nYou\'ll learn: what / gives in Python.', th: 'ทายดูว่าจอจะขึ้นอะไร\nในหน้านี้มีโค้ด 1 บรรทัดคือ print(7 / 2) และตัวเลือก 4 ข้อ\nเสร็จเมื่อเลือกได้ 1 ข้อ ผิดก็ไม่เป็นไร\nกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: เครื่องหมาย / ใน Python ให้ค่าแบบไหน' },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '3', th: '3' }, note: { en: 'That is C\'s whole-number division. In Python, / keeps the decimal part.', th: 'แบบนั้นคือการหารแบบจำนวนเต็มของภาษา C ใน Python เครื่องหมาย / เก็บส่วนทศนิยมไว้' } },
        { id: 'b', text: { en: '3.5', th: '3.5' }, note: { en: 'In Python, / always gives a decimal number (a float).', th: 'ใน Python เครื่องหมาย / ให้ผลเป็นทศนิยม (float) เสมอ' } },
        { id: 'c', text: { en: '4', th: '4' }, note: { en: '/ does not round the result up. Think about what kind of number / gives.', th: '/ ไม่ได้ปัดผลขึ้น ลองคิดว่า / ให้ตัวเลขแบบไหน' } },
        { id: 'd', text: { en: '3.0', th: '3.0' }, note: { en: 'It is a float, yes. But does 7 share into 2 equal parts with nothing left?', th: 'เป็นทศนิยมก็จริง แต่ 7 แบ่งเป็น 2 ส่วนเท่า ๆ กันได้ลงตัวไหม' } },
      ] },
    },
    {
      id: 'three', phase: 'learn', program: 'numbers', runner: 'numbers', points: 2, intro: 'CC-1',
      prompt: { en: 'Press \'Next line\' until the program ends, then tick every true sentence.\nYou have a program that divides 7 by 2 in three ways, the \'Boxes\' panel and 4 sentences. Watch the boxes q, f and r fill up.\nYou\'re done when you have ticked every true sentence. There may be more than one.\nPress \'Check\'.\nYou\'ll learn: what /, // and % each give.', th: 'กด \'บรรทัดถัดไป\' ไปเรื่อย ๆ จนโปรแกรมทำงานจบ แล้วติ๊กทุกข้อที่ถูก\nในหน้านี้มีโปรแกรมที่หาร 7 ด้วย 2 สามแบบ ช่อง \'กล่อง\' และประโยค 4 ข้อ ดูกล่อง q, f และ r ว่าได้เลขอะไร\nเสร็จเมื่อติ๊กครบทุกข้อที่ถูก (อาจถูกหลายข้อ)\nกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: /, // และ % ให้ค่าอะไร' },
      hint: { en: 'Each box keeps what its own line worked out. Read the boxes at the end, then test each sentence against them. Think of sharing sweets.', th: 'กล่องแต่ละกล่องเก็บผลที่บรรทัดนั้นคิดได้ ดูกล่องตอนโปรแกรมจบ แล้วเทียบทีละข้อ นึกถึงการแบ่งลูกอม',
        math: [
          { en: '/ shares exactly; // counts whole shares; % counts what is left (the remainder)', th: '/ แบ่งเท่า ๆ แบบละเอียด // นับส่วนที่ได้เต็ม ๆ % นับส่วนที่เหลือ (เศษ)' },
          { en: 'a = b × (a // b) + a % b', th: 'a = b × (a // b) + a % b' },
        ] },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: '/ always gives a decimal (a float).', th: '/ ให้ผลเป็นทศนิยม (float) เสมอ' }, note: { en: 'Yes: q holds 3.5.', th: 'ใช่ q เก็บค่า 3.5' } },
        { id: 'b', text: { en: '// gives the whole-number part, rounded down.', th: '// ให้ส่วนที่เป็นจำนวนเต็ม โดยปัดลง' }, note: { en: 'Yes: f holds 3.', th: 'ใช่ f เก็บค่า 3' } },
        { id: 'c', text: { en: '% gives the percent of a.', th: '% คือเปอร์เซ็นต์ของ a' }, note: { en: '% is not percent: it is what is left after the whole shares. Look at box r.', th: '% ไม่ใช่เปอร์เซ็นต์ แต่คือเศษที่เหลือหลังแบ่งเต็ม ๆ แล้ว ลองดูกล่อง r' } },
        { id: 'd', text: { en: 'In Python, 7 / 2 is 3.', th: 'ใน Python 7 / 2 ได้ 3' }, note: { en: 'That is how C divides. Look at box q: what did Python\'s / put there?', th: 'แบบนั้นคือการหารของภาษา C ลองดูกล่อง q ว่า / ของ Python ใส่ค่าอะไรไว้' } },
      ] },
    },
    {
      id: 'even', phase: 'practise', program: 'even', points: 2,
      prompt: { en: 'Work out what the screen will show, then pick that card.\nYou have one line of code, print(8 / 4), and 4 cards. This one divides evenly, with nothing left over. Think back to the boxes in the last step.\nYou\'re done when you have picked 1 card.\nPress \'Check\'.\nYou\'ll learn: what / gives when a number divides evenly.', th: 'คิดว่าจอจะขึ้นอะไร แล้วเลือกข้อนั้น\nในหน้านี้มีโค้ด 1 บรรทัดคือ print(8 / 4) และตัวเลือก 4 ข้อ ข้อนี้หารลงตัว ไม่มีเศษ นึกถึงกล่องในข้อที่แล้ว\nเสร็จเมื่อเลือกได้ 1 ข้อ\nกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: / ให้ค่าแบบไหนเมื่อหารลงตัว' },
      hint: { en: 'Look back at box q in step 2: what kind of number did / put there? Ask whether dividing evenly changes that kind of number.', th: 'ย้อนดูกล่อง q ในข้อ 2 ว่า / ให้ตัวเลขแบบไหน แล้วถามตัวเองว่าหารลงตัวแล้ว ชนิดของตัวเลขเปลี่ยนไปไหม',
        math: [{ en: '8 = 4 × 2 + 0 (nothing left over)', th: '8 = 4 × 2 + 0 (ไม่มีเศษ)' }] },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '2', th: '2' }, note: { en: 'Even when it divides exactly, / gives a float.', th: 'แม้หารลงตัว / ก็ยังให้ผลเป็นทศนิยม' } },
        { id: 'b', text: { en: '2.00', th: '2.00' }, note: { en: 'Python prints a float with as few digits as it needs.', th: 'Python แสดงทศนิยมเท่าที่จำเป็นเท่านั้น' } },
        { id: 'c', text: { en: '2.0', th: '2.0' }, note: { en: '/ gives a float, and a whole float prints with .0.', th: '/ ให้ทศนิยม และทศนิยมที่เป็นจำนวนเต็มจะขึ้น .0 ต่อท้าย' } },
        { id: 'd', text: { en: '4', th: '4' }, note: { en: 'Read the division again: which number is shared, and into how many parts?', th: 'อ่านการหารอีกครั้ง แบ่งเลขไหน และแบ่งเป็นกี่ส่วน' } },
      ] },
    },
    {
      id: 'negative', phase: 'learn', program: 'neg', runner: 'neg', points: 2, intro: 'CC-2',
      prompt: { en: 'Press \'Next line\' until the program ends, then tick every true sentence.\nYou have a program where a is a minus number, and 4 sentences. Each print adds 1 line on the screen, in order.\nYou\'re done when you have ticked every true sentence. There may be more than one.\nPress \'Check\'.\nYou\'ll learn: how //, % and int( ) work with minus numbers.', th: 'กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ แล้วติ๊กทุกข้อที่ถูก\nในหน้านี้มีโปรแกรมที่ a เป็นเลขติดลบ และประโยค 4 ข้อ print 1 ครั้ง = จอขึ้น 1 บรรทัด เรียงตามลำดับ\nเสร็จเมื่อติ๊กครบทุกข้อที่ถูก (อาจถูกหลายข้อ)\nกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: //, % และ int( ) ทำงานกับเลขติดลบอย่างไร' },
      hint: { en: 'Match each screen line to its print: the first print gives the first line, and so on. Then check each sentence against its line. Picture the number line from the card.', th: 'จับคู่บรรทัดบนจอกับ print ทีละตัว print ตัวแรกได้บรรทัดแรก ตัวต่อไปได้บรรทัดถัดไป แล้วเทียบแต่ละข้อกับบรรทัดที่ตรงกัน นึกถึงเส้นจำนวนในการ์ด',
        math: [
          { en: 'a = b × (a // b) + a % b still holds, with 0 ≤ a % b < b when b is positive', th: 'a = b × (a // b) + a % b ยังจริงเสมอ โดย 0 ≤ a % b < b เมื่อ b เป็นบวก' },
          { en: '// rounds down: jump left on the number line; int() drops the decimal part (moves toward 0)', th: '// ปัดลง = กระโดดไปทางซ้ายบนเส้นจำนวน ส่วน int() ตัดทศนิยมทิ้ง (ขยับเข้าหา 0)' },
        ] },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: '// rounds down, so -7 // 2 is -4.', th: '// ปัดลง ดังนั้น -7 // 2 ได้ -4' }, note: { en: 'Yes: -3.5 rounded down is -4.', th: 'ใช่ -3.5 ปัดลงได้ -4' } },
        { id: 'b', text: { en: '-7 % 2 is -1 in Python.', th: 'ใน Python -7 % 2 ได้ -1' }, note: { en: 'In Python, % takes the sign of the number you divide by. Look at the screen line for %.', th: 'ใน Python เศษจาก % มีเครื่องหมายเดียวกับตัวหาร ลองดูบรรทัดบนจอของ %' } },
        { id: 'c', text: { en: 'int() drops the decimal part (moves toward 0), so int(-3.5) is -3.', th: 'int() ตัดทศนิยมทิ้ง (ขยับเข้าหา 0) ดังนั้น int(-3.5) ได้ -3' }, note: { en: 'Yes: int() drops the decimal part.', th: 'ใช่ int() ตัดส่วนทศนิยมทิ้ง' } },
        { id: 'd', text: { en: '// and int(a / b) always agree.', th: '// กับ int(a / b) ได้ผลเท่ากันเสมอ' }, note: { en: 'Not for minus numbers. Compare the screen lines for // and int().', th: 'ไม่เสมอไปสำหรับจำนวนลบ ลองเทียบบรรทัดบนจอของ // กับ int()' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: { en: 'Pick a sign for the gap ____ so the screen shows 3.\nYou have print(17 ____ 5) and 4 sign cards.\nYou\'re done when the screen shows 3. If it is not right, you will see what your sign really shows. Then try another.\nPress \'Check\'. It runs the code with your sign.\nYou\'ll learn: to tell /, //, % and * apart.', th: 'เลือกเครื่องหมายมาเติมช่อง ____ ให้จอขึ้นเลข 3\nในหน้านี้มีโค้ด print(17 ____ 5) และการ์ดเครื่องหมาย 4 ใบ\nเสร็จเมื่อจอขึ้น 3 ถ้ายังไม่ใช่ จะเห็นว่าเครื่องหมายนั้นทำให้จอขึ้นอะไร แล้วลองอันอื่นนะ\nกด \'ตรวจคำตอบ\' ระบบจะลองโค้ดกับเครื่องหมายที่เลือก\nสิ่งที่จะได้เรียนรู้: แยก /, //, % และ * ออกจากกัน' },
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
      prompt: { en: 'Pretend you are the computer: work out what the screen shows, and type only that. Don\'t copy the code.\nYou have 4 lines of code and an empty answer box. x is 17.\nYou\'re done when the box has 1 line for each screen line (press Enter for a new line). Example: if the screen shows hi and then 5, type hi, press Enter, type 5.\nPress \'Check\'.\nYou\'ll learn: how to use /, // and % together, also with a minus number.', th: 'ลองทำตัวเป็นคอมพิวเตอร์ คิดว่าจอจะขึ้นอะไร แล้วพิมพ์ลงช่องเฉพาะสิ่งนั้น ไม่ต้องลอกโค้ดนะ\nในหน้านี้มีโค้ด 4 บรรทัดและช่องให้พิมพ์คำตอบ x คือ 17\nเสร็จเมื่อจอขึ้นกี่บรรทัด ในช่องก็มีกี่บรรทัด (กด Enter เพื่อขึ้นบรรทัดใหม่) ตัวอย่าง: ถ้าจอขึ้น hi แล้วขึ้น 5 ให้พิมพ์ hi กด Enter แล้วพิมพ์ 5\nกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ใช้ /, // และ % ร่วมกัน รวมทั้งกับเลขติดลบ' },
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
      // From the old coding lesson posn-pyc1-fix1 (its starter and cases); no new idea, so Show me how is a plan.
      id: 'fix', phase: 'fix', points: 5,
      prompt: { en: 'Fix Wun\'s lantern program. Careful: there may be more than one bug.\nYou have Wun\'s program. Every pack must be full. It reads 2 whole numbers: first the number of lanterns, then how many fit in 1 pack. It should show 2 lines: the number of full packs, then the lanterns left over.\nYou\'re done when we enter 17, then 5, and the screen shows 3 on the first line and 2 on the second.\nPress \'Run\' to see what it does now. When it works, press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: how to read an error and pick the right division sign.', th: 'แก้โปรแกรมแพ็กโคมของวุ้น ระวังนะ บั๊ก (bug: จุดที่ผิดในโปรแกรม) อาจมีมากกว่า 1 ที่\nในหน้านี้มีโปรแกรมของวุ้น แพ็กหนึ่งต้องใส่ให้เต็ม โปรแกรมรับเลขจำนวนเต็ม 2 ตัว ตัวแรกคือจำนวนโคม ตัวที่สองคือจำนวนโคมที่ใส่ได้ใน 1 แพ็ก จอควรขึ้น 2 บรรทัด: จำนวนแพ็กที่เต็ม แล้วตามด้วยจำนวนโคมที่เหลือ\nเสร็จเมื่อเราป้อน 17 แล้วตามด้วย 5 แล้วจอขึ้น 3 ในบรรทัดแรก และ 2 ในบรรทัดที่สอง\n{learner} กด \'รัน\' ดูก่อนว่าตอนนี้เป็นอย่างไร พอแก้เสร็จแล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: อ่านข้อความแจ้งข้อผิดพลาด แล้วเลือกเครื่องหมายหารให้ถูก' },
      hint: { en: 'Read the error first: which line stops, and what kind of value is in each box? After that fix, run again: think about what / gives and what // gives.', th: 'อ่านข้อความแจ้งข้อผิดพลาดก่อน ว่าหยุดที่บรรทัดไหน และกล่องแต่ละกล่องเก็บค่าแบบไหน แก้แล้วกดรันอีกครั้ง แล้วคิดว่า / ให้ผลแบบไหน และ // ให้ผลแบบไหน',
        math: [
          { en: 'input() always gives text; int() turns the text into a whole number', th: 'input() ให้ค่าเป็นข้อความเสมอ int() เปลี่ยนข้อความเป็นจำนวนเต็ม' },
          { en: '17 / 5 = 3.4 (a decimal, not a number of packs); 17 // 5 = 3 full packs', th: '17 / 5 = 3.4 (เป็นทศนิยม ไม่ใช่จำนวนแพ็ก) ส่วน 17 // 5 = 3 แพ็กที่เต็ม' },
          { en: 'lanterns = size × packs + left, so left = 17 − 5 × 3 = 2', th: 'จำนวนโคม = จำนวนต่อแพ็ก × จำนวนแพ็ก + โคมที่เหลือ ดังนั้นโคมที่เหลือ = 17 − 5 × 3 = 2' },
        ] },
      ask: { kind: 'code', mode: 'fix', showHow: 'partial', starter: 'lanterns = input()\nsize = int(input())\npacks = lanterns / size\nleft = lanterns - packs * size\nprint(packs)\nprint(left)\n', visibleCases: [{ id: 'case-1', input: ['17', '5'], expected: ['3', '2'] }], skeleton: '# check: input() gives text; can text be divided by a number?\nlanterns = ___\nsize = int(input())\n# check: does / give whole packs, or a decimal?\npacks = lanterns ___ size\nleft = lanterns - packs * size\nprint(packs)\nprint(left)\n', skeletonTh: '# ตรวจดู: input() ให้ค่าเป็นข้อความ ข้อความหารด้วยตัวเลขได้ไหม\nlanterns = ___\nsize = int(input())\n# ตรวจดู: / ให้จำนวนแพ็กเต็ม ๆ หรือให้ทศนิยม\npacks = lanterns ___ size\nleft = lanterns - packs * size\nprint(packs)\nprint(left)\n' },
    },
    {
      // From the old coding lesson posn-pyc1-challenge (its task, partial Show me how and trap idea).
      id: 'write', phase: 'write', points: 5,
      prompt: { en: 'Write a program for the festival clock. It only counts the seconds since the festival began.\nYou have a starter with one # note.\nRead: 1 whole number n, the seconds (0 ≤ n ≤ 1,000,000,000).\nWork out: how many days, hours, minutes and seconds n is.\nPrint: the 4 whole numbers on 1 line, with 1 space between them. Hours go from 0 to 23. Minutes and seconds go from 0 to 59.\nYou\'re done when we enter 90061 and the screen shows 1 1 1 1 (1 day, 1 hour, 1 minute and 1 second).\nPress \'Run\' to try it, then press \'Check\'. It also tries your program with other inputs you can\'t see, including the smallest and the biggest n.\nYou\'ll learn: how to split a big number into units with // and %.', th: 'เขียนโปรแกรมให้นาฬิกาของงานเทศกาล นาฬิกานี้นับแค่จำนวนวินาทีตั้งแต่งานเริ่ม\nในหน้านี้มีโค้ดตั้งต้นที่มีบรรทัด # บอกไว้ 1 บรรทัด\nส่วนรับค่า: รับเลขจำนวนเต็ม 1 ตัวคือ n เป็นจำนวนวินาที (0 ≤ n ≤ 1,000,000,000)\nส่วนคำนวณ: หาว่า n วินาทีเท่ากับกี่วัน กี่ชั่วโมง กี่นาที กี่วินาที\nส่วนแสดงผล: แสดงเลขจำนวนเต็ม 4 ตัวในบรรทัดเดียว เว้นวรรค 1 ช่องระหว่างเลข ชั่วโมงอยู่ระหว่าง 0 ถึง 23 นาทีกับวินาทีอยู่ระหว่าง 0 ถึง 59\nเสร็จเมื่อเราป้อน 90061 แล้วจอขึ้น 1 1 1 1 (1 วัน 1 ชั่วโมง 1 นาที 1 วินาที)\n{learner} กด \'รัน\' ลองดู แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย รวมทั้ง n ที่น้อยที่สุดและมากที่สุด\nสิ่งที่จะได้เรียนรู้: แยกเลขก้อนใหญ่ออกเป็นหน่วยต่าง ๆ ด้วย // และ %' },
      hint: { en: 'Take the biggest unit out first: the whole days with //, then keep what is left with %. Do the same for hours, then minutes. What is left at the end is the seconds.', th: 'แยกหน่วยที่ใหญ่ที่สุดออกก่อน: หาจำนวนวันเต็มด้วย // แล้วเก็บส่วนที่เหลือด้วย % ทำแบบเดียวกันกับชั่วโมง แล้วก็นาที ส่วนที่เหลือสุดท้ายคือวินาที',
        math: [
          { en: '1 day = 24 × 60 × 60 = 86400 seconds', th: '1 วัน = 24 × 60 × 60 = 86400 วินาที' },
          { en: '1 hour = 60 × 60 = 3600 seconds', th: '1 ชั่วโมง = 60 × 60 = 3600 วินาที' },
          { en: '1 minute = 60 seconds', th: '1 นาที = 60 วินาที' },
          { en: 'whole units = n // size; left over = n % size', th: 'จำนวนหน่วยเต็ม = n // ขนาดของหน่วย ส่วนที่เหลือ = n % ขนาดของหน่วย' },
          { en: 'print(a, b) puts 1 space between a and b', th: 'print(a, b) เว้นวรรค 1 ช่องระหว่าง a กับ b' },
        ] },
      ask: { kind: 'code', mode: 'write', showHow: 'partial', starter: '# Read n, then print: days hours minutes seconds\n', visibleCases: [{ id: 'case-1', input: ['90061'], expected: ['1 1 1 1'] }], skeleton: '# 1. Read: the seconds n\nn = int(input())\n# 2. Work out: take the biggest unit out with //, keep the rest with %\ndays = n // ___\nn = n % ___\nhours = ___\nn = ___\nminutes = ___\nseconds = ___\n# 3. Print: the 4 numbers on 1 line, 1 space between them\nprint(days, hours, minutes, seconds)\n', skeletonTh: '# 1. รับค่า: จำนวนวินาที n\nn = int(input())\n# 2. คำนวณ: ใช้ // แยกหน่วยที่ใหญ่ที่สุดออกมาก่อน แล้วใช้ % เก็บเศษที่เหลือ\ndays = n // ___\nn = n % ___\nhours = ___\nn = ___\nminutes = ___\nseconds = ___\n# 3. แสดงผล: ตัวเลข 4 ตัวใน 1 บรรทัด คั่นด้วยช่องว่าง 1 ช่อง\nprint(days, hours, minutes, seconds)\n' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2569: the first line of question 48 and the loop body of question 34, as printed (the body written out twice instead of the loop; the print line is ours).', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569: บรรทัดแรกของข้อ 48 และคำสั่งในลูป (loop: ส่วนที่ทำซ้ำ) ของข้อ 34 ตามที่พิมพ์ในข้อสอบ (เขียนคำสั่งในลูปซ้ำ 2 รอบแทนลูป ส่วนบรรทัด print เราเขียนเอง)' },
      prompt: { en: 'Work out what the last line, print(count, n), shows, then pick that card.\nYou have a program from a real POSN paper, and 4 cards. When the program asks, we enter 23 for you (see \'What we enter\'). input("Enter n: ") shows its message first, then waits for the number.\nYou\'re done when you have picked 1 card.\nPress \'Check\'. Stuck? Open \'Hint 1\' below.\nYou\'ll learn: how // and % change a number step by step.', th: 'คิดว่าบรรทัดสุดท้าย print(count, n) จะขึ้นอะไร แล้วเลือกข้อนั้น\nในหน้านี้มีโจทย์ท้าทายจากข้อสอบ สอวน. จริง! และตัวเลือก 4 ข้อ ตอนโปรแกรมถาม เราป้อน 23 ให้แล้ว (ดูที่ \'สิ่งที่เราป้อน\') input("Enter n: ") จะขึ้นข้อความก่อน แล้วรอรับตัวเลข\nเสร็จเมื่อเลือกได้ 1 ข้อ\n{learner} กด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย\nสิ่งที่จะได้เรียนรู้: // กับ % เปลี่ยนตัวเลขทีละขั้นอย่างไร' },
      // Each wrong card is a real CPython run of a misreading: / instead of //, count = instead of count = count +,
      // or stopping after the first round.
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '2.5 5.75', th: '2.5 5.75' }, note: { en: 'That is what / would give. // rounds down, so n stays a whole number.', th: 'แบบนั้นคือผลของ / แต่ // ปัดลง n จึงยังเป็นจำนวนเต็ม' } },
        { id: 'b', text: { en: '1 5', th: '1 5' }, note: { en: 'count = count + ... adds to what count already holds; it does not start again.', th: 'count = count + ... บวกเพิ่มจากค่าที่ count มีอยู่แล้ว ไม่ได้เริ่มใหม่' } },
        { id: 'c', text: { en: '2 5', th: '2 5' }, note: { en: '23 and 11 are both odd, so count gets 1 twice, and n is halved twice: 23 → 11 → 5.', th: '23 กับ 11 เป็นเลขคี่ทั้งคู่ count จึงได้ 1 สองครั้ง และ n ลดลงครึ่งหนึ่งสองครั้ง: 23 → 11 → 5' } },
        { id: 'd', text: { en: '1 11', th: '1 11' }, note: { en: 'The two lines run twice: read on past the first n = n // 2.', th: 'สองบรรทัดนั้นทำงาน 2 รอบ อ่านต่อหลัง n = n // 2 บรรทัดแรกด้วย' } },
      ] },
    },
  ],
  hints: [
    { en: 'Follow count and n line by line. % 2 tells odd from even, and // 2 halves a number, rounding down.', th: 'ไล่ค่า count กับ n ทีละบรรทัด % 2 บอกว่าเป็นเลขคี่หรือเลขคู่ ส่วน // 2 หารครึ่งแล้วปัดลง',
      math: [
        { en: 'n % 2 = 1 when n is odd, 0 when n is even', th: 'n % 2 = 1 เมื่อ n เป็นเลขคี่ และ 0 เมื่อ n เป็นเลขคู่' },
        { en: 'n = 2 × (n // 2) + n % 2', th: 'n = 2 × (n // 2) + n % 2' },
        { en: 'print(a, b) shows a, then 1 space, then b', th: 'print(a, b) ขึ้น a เว้นวรรค 1 ช่อง แล้วขึ้น b' },
      ] },
    { en: 'n starts at 23. One line each:', th: 'n เริ่มที่ 23 ทีละบรรทัด:',
      math: [
        { en: 'count = 0', th: 'count = 0' },
        { en: 'count = 0 + (23 % 2) = 0 + 1 = 1', th: 'count = 0 + (23 % 2) = 0 + 1 = 1' },
        { en: 'n = 23 // 2 = 11, because 23 = 2 × 11 + 1', th: 'n = 23 // 2 = 11 เพราะ 23 = 2 × 11 + 1' },
        { en: 'count = 1 + (11 % 2) = 1 + 1 = 2', th: 'count = 1 + (11 % 2) = 1 + 1 = 2' },
        { en: 'n = 11 // 2 = 5, because 11 = 2 × 5 + 1', th: 'n = 11 // 2 = 5 เพราะ 11 = 2 × 5 + 1' },
        { en: 'print(count, n) shows 2 5', th: 'print(count, n) ขึ้น 2 5' },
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
    en: '/ always gives a float. // rounds down and % is what is left: a = b × (a // b) + a % b. int() drops the decimal part (moves toward 0). To split a big number into units, take the biggest unit out with // and keep the rest with %.',
    th: '/ ให้ทศนิยมเสมอ // ปัดลง และ % คือเศษที่เหลือ: a = b × (a // b) + a % b ส่วน int() ตัดทศนิยมทิ้ง (ขยับเข้าหา 0) ถ้าจะแยกเลขก้อนใหญ่ออกเป็นหน่วย ให้แยกหน่วยที่ใหญ่ที่สุดด้วย // แล้วเก็บส่วนที่เหลือด้วย %',
  },
  notePrompt: { en: 'Which division surprised you, and why?', th: 'การหารแบบไหนที่ทำให้แปลกใจ เพราะอะไร' },
  trap: {
    line: 2, code: 'print(a // 2)', habit: null,
    trap: { en: 'In C, -7 / 2 is -3, so it seems -7 // 2 is -3 in Python too.', th: 'ในภาษา C -7 / 2 ได้ -3 เลยคิดว่าใน Python -7 // 2 ก็ได้ -3' },
    rule: { en: 'Python\'s // rounds down: -7 // 2 is -4, and int() is the one that drops the decimal part (moves toward 0).', th: '// ของ Python ปัดลง: -7 // 2 ได้ -4 ส่วนที่ตัดทศนิยมทิ้ง (ขยับเข้าหา 0) คือ int()' },
  },
};
