// PY1 L5 (workshop "pocket calculator"): square roots with ** and a running sum. Practice on the expression of POSN camp 1
// test 2568 Q32, a fix step on 2569 Q48's pi = (6*s)**1/2 line without the loop, a write step (root and half), and the
// challenge on the four programs of POSN camp 1 test 2569 Q48, shown as printed (our own order) and cited; the right
// program is the one whose real CPython run approximates pi. Right answers and code cases in pysteps-keys/posn-py1-l5.json.
import type { PyStepsLesson } from './types.ts';

export const posnPy1L5: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py1-l5', module: 'posn-py-values', order: 5, time: 20, language: 'python',
  title: { en: 'Workshop: the pocket calculator', th: 'เวิร์กช็อป: เครื่องคิดเลขพกพา' },
  story: {
    en: 'Wun builds a pocket calculator that can estimate pi. Every rule from this module is needed to get it right.',
    th: 'วุ่นสร้างเครื่องคิดเลขพกพาที่ประมาณค่าพายได้ ต้องใช้ทุกกฎในบทนี้ถึงจะทำได้ถูก',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'half', points: 0,
      prompt: { en: 'Read the code the way the computer does, not the way Wun hoped. What will the screen show? Pick one. (3 and 3.0 are not the same answer.) Then press \'Check\'.', th: 'อ่านโค้ดแบบที่คอมพิวเตอร์อ่าน ไม่ใช่แบบที่วุ่นหวังไว้ จอจะขึ้นอะไร เลือก 1 ข้อ (3 กับ 3.0 ไม่ใช่คำตอบเดียวกันนะ) แล้วกด \'ตรวจคำตอบ\'' },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '3.0', th: '3.0' }, note: { en: 'That would need brackets: 9 ** (1/2).', th: 'แบบนั้นต้องมีวงเล็บ: 9 ** (1/2)' } },
        { id: 'b', text: { en: '4.5', th: '4.5' }, note: { en: '** comes before /: 9 ** 1 = 9, then 9 / 2 = 4.5.', th: '** มาก่อน /: 9 ** 1 = 9 แล้ว 9 / 2 = 4.5' } },
        { id: 'c', text: { en: '3', th: '3' }, note: { en: 'A result with / is a float, and there are no brackets here anyway.', th: 'ผลที่มี / เป็นทศนิยม และข้อนี้ไม่มีวงเล็บด้วย' } },
        { id: 'd', text: { en: 'An error', th: 'เกิดข้อผิดพลาด' }, note: { en: 'It runs; it just does not do what Wun wanted.', th: 'โปรแกรมทำงานได้ แค่ไม่ได้ทำสิ่งที่วุ่นต้องการ' } },
      ] },
    },
    {
      id: 'sum', phase: 'learn', program: 'sum', runner: 'sum', points: 2, intro: 'CC-6',
      prompt: { en: 'The while loop is new. Press \'Next line\' again and again until the program ends. Watch how box s and box k change. Then tick every true sentence (there may be more than one) and press \'Check\'.', th: 'ลูป while เป็นของใหม่ กด \'บรรทัดถัดไป\' ไปเรื่อย ๆ จนโปรแกรมจบ ดูว่ากล่อง s กับกล่อง k เปลี่ยนเป็นเท่าไร แล้วติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) เสร็จแล้วกด \'ตรวจคำตอบ\'' },
      hint: { en: 'Read s = s + 1/k as: take what box s holds now, add 1/k, and put the result back in s. Before every turn the loop asks k <= n; the turn runs only while the answer is True.', th: 'อ่าน s = s + 1/k ว่า เอาค่าที่อยู่ในกล่อง s ตอนนี้ มาบวก 1/k แล้วใส่ผลกลับลงกล่อง s ก่อนทำแต่ละรอบ ลูปจะถามว่า k <= n ถ้าได้ True จึงทำรอบนั้น',
        math: [
          { en: 'a turn runs while k <= n is True; when it is False the loop stops', th: 'ทำรอบต่อเมื่อ k <= n เป็น True พอเป็น False ลูปก็หยุด' },
          { en: 'k = k + 1 makes k one bigger each turn', th: 'k = k + 1 ทำให้ k เพิ่มขึ้นทีละ 1 ทุกรอบ' },
        ] },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'Each turn adds 1/k to what s already holds.', th: 'แต่ละรอบเอา 1/k ไปบวกกับค่าที่ s มีอยู่แล้ว' }, note: { en: 'Yes: s = s + 1/k keeps the running total.', th: 'ใช่ s = s + 1/k เก็บผลรวมสะสมไว้' } },
        { id: 'b', text: { en: 's = 1/k would add up the same.', th: 's = 1/k ก็บวกสะสมได้เหมือนกัน' }, note: { en: 's = 1/k replaces s, so only the last term would stay.', th: 's = 1/k แทนที่ค่าเดิม จึงเหลือแค่พจน์สุดท้าย' } },
        { id: 'c', text: { en: 'The loop runs while k <= n, here 3 times.', th: 'ลูปทำงานขณะที่ k <= n ในที่นี้ 3 รอบ' }, note: { en: 'Yes: k is 1, 2, 3, then 4 stops it.', th: 'ใช่ k เป็น 1, 2, 3 แล้วพอเป็น 4 ลูปก็หยุด' } },
        { id: 'd', text: { en: '1/k is a whole number.', th: '1/k เป็นจำนวนเต็ม' }, note: { en: '/ always gives a float: 1/2 is 0.5.', th: '/ ให้ทศนิยมเสมอ: 1/2 ได้ 0.5' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: { en: 'The code has a gap ____. Pick the card that makes the screen show the square root of 9. Press \'Check\' to see what your card really shows.', th: 'ในโค้ดมีช่อง ____ เลือกการ์ดที่เติมแล้วจอขึ้นรากที่สองของ 9 กด \'ตรวจคำตอบ\' แล้วดูว่าการ์ดที่เลือกทำให้จอขึ้นอะไร' },
      hint: { en: 'A square root is a power of one half. Python does ** before /, so put each card in the gap and ask what the power really is.', th: 'รากที่สองคือการยกกำลังครึ่งหนึ่ง Python ทำ ** ก่อน / ลองเอาแต่ละการ์ดใส่ช่อง ____ แล้วถามว่าเลขชี้กำลังจริง ๆ คือเท่าไร',
        math: [
          { en: 'the square root of 25 is 5, because 5 × 5 = 25', th: 'รากที่สองของ 25 คือ 5 เพราะ 5 × 5 = 25' },
          { en: '** before /: 2 ** 4/2 = (2 ** 4) / 2 = 16 / 2 = 8.0', th: '** ก่อน /: 2 ** 4/2 = (2 ** 4) / 2 = 16 / 2 = 8.0' },
        ] },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'plain', text: { en: '1/2', th: '1/2' }, note: { en: 'Python does ** before /, so here the power is not one half.', th: 'Python ทำ ** ก่อน / แบบนี้เลขชี้กำลังจึงไม่ใช่ครึ่งหนึ่ง' } },
        { id: 'two', text: { en: '2', th: '2' }, note: { en: 'That squares the number. A square root goes the other way: which power undoes a square?', th: 'แบบนั้นคือยกกำลังสอง แต่รากที่สองทำกลับกัน ลองคิดว่ายกกำลังเท่าไรถึงย้อนการยกกำลังสองได้' } },
        { id: 'paren', text: { en: '(1/2)', th: '(1/2)' }, note: { en: 'The brackets make the power one half: the square root.', th: 'วงเล็บทำให้เลขชี้กำลังเป็นครึ่งหนึ่ง คือรากที่สอง' } },
        { id: 'floor', text: { en: '(1//2)', th: '(1//2)' }, note: { en: '// rounds the power down to 0, and any number to the power 0 is 1.', th: '// ปัดเลขชี้กำลังลงเหลือ 0 และเลขใดยกกำลัง 0 ก็ได้ 1' } },
      ] },
    },
    {
      id: 'q32', phase: 'practise', program: 'q32', points: 3,
      source: { en: 'POSN camp 1 selection test 2568, question 32 (expression as printed).', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2568 ข้อ 32 (นิพจน์ตามที่พิมพ์ในข้อสอบ)' },
      prompt: { en: 'Pick the x that makes the screen show True. != means \'not equal\', for example True != False gives True. First work out each bracket on its own: True or False? \'Check\' runs the program with your x.', th: 'เลือกค่า x ที่ทำให้จอขึ้น True เครื่องหมาย != แปลว่า ไม่เท่ากัน เช่น True != False ได้ True ให้คิดทีละวงเล็บก่อนว่าได้ True หรือ False กด \'ตรวจคำตอบ\' แล้วโปรแกรมจะรันด้วย x ที่เลือก' },
      hint: { en: 'For the x you pick, work out the left bracket (is x % 2 bigger than 0?) and the right bracket (is x bigger than 0?). != gives True only when the two brackets differ.', th: 'แทน x ที่เลือก แล้วคิดวงเล็บซ้าย (x % 2 มากกว่า 0 ไหม) กับวงเล็บขวา (x มากกว่า 0 ไหม) != ได้ True ก็ต่อเมื่อสองวงเล็บไม่เหมือนกัน',
        math: [
          { en: 'x % 2 is what is left after dividing x by 2: 7 % 2 = 1, 6 % 2 = 0', th: 'x % 2 คือเศษจากการหาร x ด้วย 2: 7 % 2 = 1, 6 % 2 = 0' },
          { en: 'True != False → True, False != False → False', th: 'True != False → True, False != False → False' },
        ] },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'odd', text: { en: '3 (odd, positive)', th: '3 (คี่ บวก)' }, note: { en: 'Both sides are True, and True != True is False.', th: 'ทั้งสองฝั่งเป็น True และ True != True ได้ False' } },
        { id: 'zero', text: { en: '0', th: '0' }, note: { en: 'Both sides are False, and False != False is False.', th: 'ทั้งสองฝั่งเป็น False และ False != False ได้ False' } },
        { id: 'negeven', text: { en: '-4 (even, negative)', th: '-4 (คู่ ลบ)' }, note: { en: '-4 % 2 is 0, so both sides are False.', th: '-4 % 2 ได้ 0 ทั้งสองฝั่งจึงเป็น False' } },
        { id: 'even', text: { en: '4 (even, positive)', th: '4 (คู่ บวก)' }, note: { en: 'x % 2 > 0 is False and x > 0 is True, so they differ: True.', th: 'x % 2 > 0 เป็น False และ x > 0 เป็น True จึงไม่เท่ากัน: True' } },
      ] },
    },
    {
      id: 'roots', phase: 'practise', program: 'roots', points: 3,
      prompt: { en: 'Do not copy the code. Type what the screen shows: one print = one answer line. This program has 3 print lines, so type 3 lines, exactly. Example: for print(2 + 3) you type 5, not print(2 + 3).', th: 'ไม่ต้องลอกโค้ด ให้พิมพ์ลงช่องเฉพาะสิ่งที่ขึ้นบนจอ print 1 ครั้ง = คำตอบ 1 บรรทัด โปรแกรมนี้มี print 3 บรรทัด จึงพิมพ์ 3 บรรทัด ให้ตรงทุกตัว ตัวอย่าง: ถ้าโค้ดคือ print(2 + 3) ให้พิมพ์ 5 ไม่ใช่ print(2 + 3)' },
      hint: { en: 'Work out each print on its own. Brackets first, then **, then * and /, then +. A power of (1/2) is a square root, and anything with / gives a decimal.', th: 'คิดทีละ print วงเล็บก่อน แล้ว ** แล้ว * กับ / แล้วค่อย + การยกกำลัง (1/2) คือรากที่สอง และอะไรที่มี / จะได้ทศนิยม',
        math: [
          { en: '25 ** (1/2) = 5.0', th: '25 ** (1/2) = 5.0' },
          { en: '25 ** 1/2 = (25 ** 1) / 2 = 12.5', th: '25 ** 1/2 = (25 ** 1) / 2 = 12.5' },
          { en: '1 + 2 * 3 = 1 + 6 = 7: * before +', th: '1 + 2 * 3 = 1 + 6 = 7: * ก่อน +' },
        ] },
      ask: { kind: 'console' },
    },
    {
      id: 'fix', phase: 'fix', points: 4,
      source: { en: 'POSN camp 1 selection test 2569, question 48 (the line pi = (6*s)**1/2 as printed, without the loop).', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 48 (บรรทัด pi = (6*s)**1/2 ตามที่พิมพ์ในข้อสอบ ไม่มีลูป)' },
      prompt: { en: 'Wun\'s calculator reads 1 whole number s and should show the square root of 6 × s. In the example we enter 6: 6 × 6 = 36, so the screen should show 6.0. Press \'Run\' to see what it shows now, fix the bug, then press \'Check\'.', th: 'เครื่องคิดเลขของวุ่นรับเลขจำนวนเต็ม 1 ตัวคือ s แล้วควรแสดงรากที่สองของ 6 × s ในตัวอย่าง เราป้อน 6: 6 × 6 = 36 จอจึงควรขึ้น 6.0 {learner} กด \'รัน\' ดูก่อนว่าตอนนี้จอขึ้นอะไร แก้บั๊ก แล้วกด \'ตรวจคำตอบ\'' },
      hint: { en: 'On line 2, which does the computer do first: ** or /? A square root is a power of one half, so the whole 1/2 must be the power.', th: 'ในบรรทัดที่ 2 คอมพิวเตอร์ทำอะไรก่อน ** หรือ / รากที่สองคือการยกกำลังครึ่งหนึ่ง ดังนั้น 1/2 ทั้งก้อนต้องเป็นเลขชี้กำลัง',
        math: [
          { en: 'square root of y = y to the power ½ (one half)', th: 'รากที่สองของ y = y ยกกำลัง ½ (ครึ่งหนึ่ง)' },
          { en: '** before /: (6*s)**1/2 = ((6*s) ** 1) / 2, which is half of 6*s', th: '** ก่อน /: (6*s)**1/2 = ((6*s) ** 1) / 2 คือครึ่งหนึ่งของ 6*s' },
        ] },
      ask: { kind: 'code', mode: 'fix', showHow: 'partial', starter: 's = int(input())\npi = (6*s)**1/2\nprint(pi)\n', visibleCases: [{ id: 'case-1', input: ['6'], expected: ['6.0'] }], skeleton: 's = int(input())\n# check: which is done first, ** or / ?\npi = ___\nprint(pi)\n', skeletonTh: 's = int(input())\n# ตรวจดู: ** กับ / ทำอันไหนก่อน\npi = ___\nprint(pi)\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: { en: 'Write a program in 3 parts. Read: 1 whole number n. Work out: the square root of n and half of n. Print: the square root on the first line, then half of n on the second line. In the example we enter 16. The screen should show 4.0 on the first line and 8.0 on the second. Press \'Run\' to try it, then press \'Check\'.', th: 'เขียนโปรแกรม 3 ส่วน ส่วนรับค่า: รับเลขจำนวนเต็ม 1 ตัวคือ n ส่วนคำนวณ: หารากที่สองของ n และครึ่งหนึ่งของ n ส่วนแสดงผล: บรรทัดแรกแสดงรากที่สอง บรรทัดที่สองแสดงครึ่งหนึ่งของ n ในตัวอย่าง เราป้อน 16 จอควรขึ้น 4.0 ในบรรทัดแรก และ 8.0 ในบรรทัดที่สอง {learner} กด \'รัน\' ลองดู แล้วกด \'ตรวจคำตอบ\'' },
      hint: { en: 'The two lines look alike but are not: a root is a power of one half with brackets, half is a plain / 2.', th: 'สองบรรทัดนี้ดูคล้ายกันแต่ไม่เหมือนกัน รากที่สองคือยกกำลังครึ่งหนึ่งแบบมีวงเล็บ ส่วนครึ่งหนึ่งคือ / 2 ธรรมดา',
        math: [
          { en: 'square root of 36 = 36 to the power ½ = 6.0, because 6 × 6 = 36', th: 'รากที่สองของ 36 = 36 ยกกำลัง ½ = 6.0 เพราะ 6 × 6 = 36' },
          { en: 'half of 36 = 36 ÷ 2 = 18.0', th: 'ครึ่งหนึ่งของ 36 = 36 ÷ 2 = 18.0' },
          { en: '36 ** 1/2 = (36 ** 1) / 2 = 18.0: that is half, not the root', th: '36 ** 1/2 = (36 ** 1) / 2 = 18.0: นั่นคือครึ่งหนึ่ง ไม่ใช่รากที่สอง' },
        ] },
      ask: { kind: 'code', mode: 'write', showHow: 'partial', starter: 'n = int(input())\n# print the square root of n\n# print half of n\n', visibleCases: [{ id: 'case-1', input: ['16'], expected: ['4.0', '8.0'] }], skeleton: '# 1. Read: n\nn = int(input())\n# 2. Work out: square root of n = n to the power ½, half of n = n ÷ 2\nroot = ___\nhalf = ___\n# 3. Print: the root, then half\nprint(root)\nprint(half)\n', skeletonTh: '# 1. รับค่า: n\nn = int(input())\n# 2. คำนวณ: รากที่สองของ n = n ยกกำลัง ½, ครึ่งหนึ่งของ n = n ÷ 2\nroot = ___\nhalf = ___\n# 3. แสดงผล: รากที่สอง แล้วตามด้วยครึ่งหนึ่ง\nprint(root)\nprint(half)\n' },
    },
    {
      id: 'challenge', phase: 'challenge', points: 5, intro: 'AT-6',
      source: { en: 'POSN camp 1 selection test 2569, question 48 (the four programs as printed, in our own order).', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 48 (โปรแกรมทั้งสี่ตามที่พิมพ์ในข้อสอบ เรียงลำดับใหม่)' },
      prompt: { en: 'Four programs try to estimate pi; only one is right. The formula: pi ≈ square root of (6 × s), where s = 1/1² + 1/2² + … + 1/n². All four start the same, so compare only two lines: the line in the loop that changes s, and the line pi = …. Does s keep adding up? Does the pi line really take a square root? Pick one and press \'Check\'. It runs your pick as if we entered 1000.', th: 'มีสี่โปรแกรมที่พยายามหาค่าพาย ถูกอยู่โปรแกรมเดียว สูตรคือ pi ≈ รากที่สองของ (6 × s) เมื่อ s = 1/1² + 1/2² + … + 1/n² ทุกโปรแกรมเริ่มเหมือนกัน ให้เทียบแค่สองบรรทัด คือบรรทัดในลูปที่เปลี่ยนค่า s และบรรทัด pi = … ถามตัวเองว่า s บวกสะสมจริงไหม และบรรทัด pi ถอดรากที่สองจริงไหม เลือก 1 โปรแกรม แล้วกด \'ตรวจคำตอบ\' ระบบจะรันให้ดูเหมือนเราป้อน 1000' },
      ask: { kind: 'choice', mode: 'program', options: [
        { id: 'p1', text: { en: 'Program A', th: 'โปรแกรม ก' }, code: "n=int(input(\"Enter n: \")) \ns =0 \nk =1 \nwhile k <= n: \n     s = s + 1/k**2 \n     k = k+1 \npi  = 6*s**(1/2) \nprint(pi) ", note: { en: "6*s**(1/2) takes the root of s only, then multiplies by 6.", th: "6*s**(1/2) ถอดรากเฉพาะ s แล้วค่อยคูณ 6" } },
        { id: 'p2', text: { en: 'Program B', th: 'โปรแกรม ข' }, code: "n=int(input(\"Enter n: \")) \ns =0 \nk =1 \nwhile k <= n: \n     s = s + 1/k**2 \n     k = k+1 \npi  = (6*s)**1/2 \nprint(pi) ", note: { en: "(6*s)**1/2 is ((6*s)**1) / 2: ** comes before /, so it halves instead of taking the root.", th: "(6*s)**1/2 คือ ((6*s)**1) / 2 เพราะ ** มาก่อน / จึงกลายเป็นหารสองแทนการถอดราก" } },
        { id: 'p3', text: { en: 'Program C', th: 'โปรแกรม ค' }, code: "n=int(input(\"Enter n: \")) \ns =0 \nk =1 \nwhile k <= n: \n     s = s + 1/k**2 \n     k = k+1 \npi  = (6*s)**(1/2) \nprint(pi) ", note: { en: "It adds every term and takes the square root of 6*s with **(1/2).", th: "บวกทุกพจน์ แล้วถอดรากที่สองของ 6*s ด้วย **(1/2)" } },
        { id: 'p4', text: { en: 'Program D', th: 'โปรแกรม ง' }, code: "n=int(input(\"Enter n: \")) \ns =0 \nk =1 \nwhile k <= n: \n     s = 1/k**2 \n     k = k+1 \npi  = (6*s)**1/2 \nprint(pi) ", note: { en: "s = 1/k**2 replaces s each time, so only the last term is kept.", th: "s = 1/k**2 แทนที่ s ทุกรอบ จึงเหลือแค่พจน์สุดท้าย" } },
      ] },
    },
  ],
  intros: [
    { id: 'CC-6', kind: 'concept', title: { en: 'while and a running total', th: 'while กับผลรวมสะสม' }, panels: [
      { code: 'n = 2\nk = 1\nwhile k <= n:\n    print(k)\n    k = k + 1',
        say: { en: 'while means: keep running the indented lines as long as the question is still True.', th: 'while แปลว่า ทำบรรทัดที่ย่อหน้าไปเรื่อย ๆ ตราบที่ยังเป็น True' } },
      { code: 'n = 2\nk = 1\nwhile k <= n:\n    print(k)\n    k = k + 1', boxes: { n: '2', k: '3' }, screen: '1\n2',
        say: { en: 'Now k is 3. Is 3 <= 2? False, so the loop stops. The screen shows 1, then 2.', th: 'ตอนนี้ k เป็น 3 แล้ว 3 <= 2 ไหม ได้ False ลูปจึงหยุด จอขึ้น 1 แล้ว 2' } },
      { code: 'total = 0\ntotal = total + 2\ntotal = total + 2\ntotal = total + 2', boxes: { total: '6' },
        say: { en: 'total = total + 2 keeps what was there and adds more: 0 → 2 → 4 → 6. total = 2 would throw the old value away.', th: 'total = total + 2 เก็บของเดิมแล้วบวกเพิ่ม 0 → 2 → 4 → 6 ส่วน total = 2 ทิ้งของเดิมไปเลย' } },
    ] },
  ],
  hints: [
    { en: 'Check two things in each program: does s keep adding, and does the last line really take a square root?', th: 'ตรวจสองเรื่องในแต่ละโปรแกรม: s บวกสะสมจริงไหม และบรรทัดสุดท้ายถอดรากที่สองจริงไหม',
      math: [
        { en: 'square root of y = y ** (1/2)', th: 'รากที่สองของ y = y ** (1/2)' },
        { en: '** comes before /, so y ** 1/2 = (y ** 1) / 2 = y / 2', th: '** มาก่อน / ดังนั้น y ** 1/2 = (y ** 1) / 2 = y / 2' },
        { en: 'a running total needs s = s + term, not s = term', th: 'ผลรวมสะสมต้องเป็น s = s + พจน์ ไม่ใช่ s = พจน์' },
      ] },
    { en: 'The right program adds every 1/k**2 and takes the root of the whole 6*s.', th: 'โปรแกรมที่ถูกบวก 1/k**2 ทุกพจน์ แล้วถอดรากของ 6*s ทั้งหมด',
      math: [
        { en: 's = 1/1² + 1/2² + … + 1/1000² ≈ 1.6439', th: 's = 1/1² + 1/2² + … + 1/1000² ≈ 1.6439' },
        { en: '(6*s)**(1/2) ≈ (9.8636)**(1/2) ≈ 3.1406, close to pi', th: '(6*s)**(1/2) ≈ (9.8636)**(1/2) ≈ 3.1406 ใกล้ค่าพาย' },
        { en: '(6*s)**1/2 = 3s ≈ 4.93 and 6*s**(1/2) ≈ 7.69: neither takes the root of 6*s', th: '(6*s)**1/2 = 3s ≈ 4.93 และ 6*s**(1/2) ≈ 7.69: ทั้งสองไม่ได้ถอดรากของ 6*s' },
      ] },
  ],
  recap: {
    en: 'A square root is ** (1/2), with the brackets, because ** comes before /. A running total needs s = s + term.',
    th: 'รากที่สองคือ ** (1/2) ต้องมีวงเล็บ เพราะ ** มาก่อน / และผลรวมสะสมต้องเป็น s = s + พจน์',
  },
  notePrompt: { en: 'Which mistake in the wrong programs could you make yourself?', th: 'ความผิดพลาดในโปรแกรมที่ผิด ข้อไหนที่เราเองก็อาจพลาดได้' },
  trap: {
    line: 7, code: 'pi  = (6*s)**1/2', habit: null,
    trap: { en: '**1/2 looks like a power of one half.', th: '**1/2 ดูเหมือนยกกำลังครึ่งหนึ่ง' },
    rule: { en: '** comes before /: write ** (1/2) with brackets for a square root.', th: '** มาก่อน /: ถ้าจะถอดรากที่สองต้องเขียน ** (1/2) มีวงเล็บ' },
  },
};
