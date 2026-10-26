// PY1 L5 (workshop "pocket calculator"): square roots with ** and a running sum. Practice on the expression of POSN camp 1
// test 2568 Q32, a fix step on 2569 Q48's pi = (6*s)**1/2 line without the loop, a write step (root and half), and the
// challenge on the four programs of POSN camp 1 test 2569 Q48, shown as printed (our own order) and cited; the right
// program is the one whose real CPython run approximates pi. Right answers and code cases in pysteps-keys/posn-py1-l5.json.
import type { PyStepsLesson } from './types.ts';

export const posnPy1L5: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py1-l5', module: 'posn-py-values', order: 5, time: 20, language: 'python',
  title: { en: 'Workshop: the pocket calculator', th: 'เวิร์กช็อป: เครื่องคิดเลขพกพา' },
  story: {
    en: 'Wun builds a pocket calculator that can estimate pi. Wun needs every rule from this module to get it right.',
    th: 'วุ้นสร้างเครื่องคิดเลขพกพาที่ประมาณค่าพายได้ ต้องใช้ทุกกฎในบทนี้ถึงจะทำได้ถูก',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'half', points: 0,
      prompt: { en: 'Guess what the screen will show. Read the code the way the computer does, not the way Wun hoped.\nYou have print(9 ** 1/2) and 4 cards. 3 and 3.0 are not the same answer.\nYou\'re done when you have picked 1 card.\nPress \'Check\'.\nYou\'ll learn: which comes first, ** or /.', th: 'ทายดูว่าจอจะขึ้นอะไร อ่านโค้ดแบบที่คอมพิวเตอร์อ่าน ไม่ใช่แบบที่วุ้นหวังไว้\nในหน้านี้มีโค้ด print(9 ** 1/2) และตัวเลือก 4 ข้อ 3 กับ 3.0 ไม่ใช่คำตอบเดียวกันนะ\nเสร็จเมื่อเลือกได้ 1 ข้อ\nกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ** กับ / อันไหนทำก่อน' },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '3.0', th: '3.0' }, note: { en: 'That would need brackets: 9 ** (1/2).', th: 'แบบนั้นต้องมีวงเล็บ: 9 ** (1/2)' } },
        { id: 'b', text: { en: '4.5', th: '4.5' }, note: { en: '** comes before /: 9 ** 1 = 9, then 9 / 2 = 4.5.', th: '** มาก่อน /: 9 ** 1 = 9 แล้ว 9 / 2 = 4.5' } },
        { id: 'c', text: { en: '3', th: '3' }, note: { en: 'A result with / is a float, and there are no brackets here anyway.', th: 'ผลที่มี / เป็นทศนิยม และข้อนี้ไม่มีวงเล็บด้วย' } },
        { id: 'd', text: { en: 'An error', th: 'เกิดข้อผิดพลาด' }, note: { en: 'It runs; it just does not do what Wun wanted.', th: 'โปรแกรมทำงานได้ แค่ไม่ได้ทำสิ่งที่วุ้นต้องการ' } },
      ] },
    },
    {
      id: 'sum', phase: 'learn', program: 'sum', runner: 'sum', points: 2, intro: 'CC-6',
      prompt: { en: 'Press \'Next line\' again and again until the program ends, then tick every true sentence.\nYou have a program with a while loop (that\'s new), the \'Boxes\' panel and 4 sentences. Watch how box s and box k change.\nYou\'re done when you have ticked every true sentence. There may be more than one.\nPress \'Check\'.\nYou\'ll learn: how a while loop adds up a sum, one turn at a time.', th: 'กด \'บรรทัดถัดไป\' ไปเรื่อย ๆ จนโปรแกรมจบ แล้วติ๊กทุกข้อที่ถูก\nในหน้านี้มีโปรแกรมที่มีลูป (loop: ส่วนที่ทำซ้ำ) while เป็นของใหม่ มีช่อง \'กล่อง\' และประโยค 4 ข้อ ดูว่ากล่อง s กับกล่อง k เปลี่ยนเป็นเท่าไร\nเสร็จเมื่อติ๊กครบทุกข้อที่ถูก (อาจถูกหลายข้อ)\nกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ลูป while บวกผลรวมทีละครั้งอย่างไร' },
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
      prompt: { en: 'Pick the card for the gap ____ so the screen shows the square root of 9.\nYou have print(9 ** ____) and 4 cards.\nYou\'re done when the screen shows the square root of 9. You will see what your card really shows.\nPress \'Check\'. It runs the code with your card.\nYou\'ll learn: how to write a square root with **.', th: 'เลือกการ์ดมาเติมช่อง ____ ให้จอขึ้นรากที่สองของ 9\nในหน้านี้มีโค้ด print(9 ** ____) และการ์ด 4 ใบ\nเสร็จเมื่อจอขึ้นรากที่สองของ 9 จะได้เห็นว่าการ์ดที่เลือกทำให้จอขึ้นอะไร\nกด \'ตรวจคำตอบ\' ระบบจะลองโค้ดกับการ์ดที่เลือก\nสิ่งที่จะได้เรียนรู้: เขียนรากที่สองด้วย **' },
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
      source: { en: 'POSN camp 1 selection test 2568, question 32 (expression as printed).', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2568 ข้อ 32 (นิพจน์ (expression: สูตรคำนวณในโค้ด) ตามที่พิมพ์ในข้อสอบ)' },
      prompt: { en: 'Pick the x that makes the screen show True.\nYou have x = ____, the line print((x % 2 > 0) != (x > 0)) and 4 cards. != means \'not equal\', for example True != False gives True.\nYou\'re done when the screen shows True. First work out each bracket on its own: True or False?\nPress \'Check\'. It runs the program with your x.\nYou\'ll learn: how != compares two True/False answers.', th: 'เลือกค่า x ที่ทำให้จอขึ้น True\nในหน้านี้มีโค้ด x = ____ บรรทัด print((x % 2 > 0) != (x > 0)) และการ์ด 4 ใบ เครื่องหมาย != แปลว่า ไม่เท่ากัน เช่น True != False ได้ True\nเสร็จเมื่อจอขึ้น True ให้คิดทีละวงเล็บก่อนว่าได้ True หรือ False\nกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมกับ x ที่เลือก\nสิ่งที่จะได้เรียนรู้: != เปรียบเทียบคำตอบ True/False สองค่าอย่างไร' },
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
      prompt: { en: 'Work out each print, and type only what the screen shows. Don\'t copy the code.\nYou have a program with 3 print lines, and an empty answer box.\nYou\'re done when you have typed exactly 3 lines, one for each print. Example: for print(2 + 3) you type 5, not print(2 + 3).\nPress \'Check\'.\nYou\'ll learn: how brackets change a power, and when Python gives a decimal.', th: 'คิดทีละ print แล้วพิมพ์ลงช่องเฉพาะสิ่งที่ขึ้นบนจอ ไม่ต้องลอกโค้ด\nในหน้านี้มีโปรแกรมที่มี print 3 บรรทัด และช่องให้พิมพ์คำตอบ\nเสร็จเมื่อพิมพ์ครบ 3 บรรทัด บรรทัดละ 1 print ให้ตรงทุกตัว ตัวอย่าง: ถ้าโค้ดคือ print(2 + 3) ให้พิมพ์ 5 ไม่ใช่ print(2 + 3)\nกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: วงเล็บเปลี่ยนการยกกำลังอย่างไร และเมื่อไร Python ให้ค่าเป็นทศนิยม' },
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
      prompt: { en: 'Fix the bug in Wun\'s calculator.\nYou have Wun\'s program. It reads 1 whole number s and should show the square root of 6 × s.\nYou\'re done when we enter 6 and the screen shows 6.0 (6 × 6 = 36).\nPress \'Run\' to see what it shows now. When it works, press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: how to check which sign Python works out first in your own code.', th: 'แก้บั๊ก (bug: จุดที่ผิดในโปรแกรม) ในเครื่องคิดเลขของวุ้น\nในหน้านี้มีโปรแกรมของวุ้น รับเลขจำนวนเต็ม 1 ตัวคือ s แล้วควรแสดงรากที่สองของ 6 × s\nเสร็จเมื่อเราป้อน 6 แล้วจอขึ้น 6.0 (6 × 6 = 36)\n{learner} กด \'รัน\' ดูก่อนว่าตอนนี้จอขึ้นอะไร พอแก้เสร็จแล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: ตรวจว่า Python คิดเครื่องหมายไหนก่อนในโค้ดของเราเอง' },
      hint: { en: 'On line 2, which does the computer do first: ** or /? A square root is a power of one half, so the whole 1/2 must be the power.', th: 'ในบรรทัดที่ 2 คอมพิวเตอร์ทำอะไรก่อน ** หรือ / รากที่สองคือการยกกำลังครึ่งหนึ่ง ดังนั้น 1/2 ทั้งก้อนต้องเป็นเลขชี้กำลัง',
        math: [
          { en: 'square root of y = y to the power ½ (one half)', th: 'รากที่สองของ y = y ยกกำลัง ½ (ครึ่งหนึ่ง)' },
          { en: '** before /: (6*s)**1/2 = ((6*s) ** 1) / 2, which is half of 6*s', th: '** ก่อน /: (6*s)**1/2 = ((6*s) ** 1) / 2 คือครึ่งหนึ่งของ 6*s' },
        ] },
      ask: { kind: 'code', mode: 'fix', showHow: 'partial', starter: 's = int(input())\npi = (6*s)**1/2\nprint(pi)\n', visibleCases: [{ id: 'case-1', input: ['6'], expected: ['6.0'] }], skeleton: 's = int(input())\n# check: which is done first, ** or / ?\npi = ___\nprint(pi)\n', skeletonTh: 's = int(input())\n# ตรวจดู: ** กับ / ทำอันไหนก่อน\npi = ___\nprint(pi)\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: { en: 'Write a program that works out a square root and a half.\nYou have a starter that already reads n, with a # note for each print.\nRead: 1 whole number n.\nWork out: the square root of n and half of n.\nPrint: the square root on the first line, then half of n on the second line.\nYou\'re done when we enter 16 and the screen shows 4.0 on the first line and 8.0 on the second.\nPress \'Run\' to try it, then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to tell a power of one half from a plain / 2.', th: 'เขียนโปรแกรมหารากที่สองและครึ่งหนึ่งของตัวเลข\nในหน้านี้มีโค้ดตั้งต้นที่รับค่า n ไว้แล้ว และมีบรรทัด # บอกว่าต้อง print อะไร\nส่วนรับค่า: รับเลขจำนวนเต็ม 1 ตัวคือ n\nส่วนคำนวณ: หารากที่สองของ n และครึ่งหนึ่งของ n\nส่วนแสดงผล: บรรทัดแรกแสดงรากที่สอง บรรทัดที่สองแสดงครึ่งหนึ่งของ n\nเสร็จเมื่อเราป้อน 16 แล้วจอขึ้น 4.0 ในบรรทัดแรก และ 8.0 ในบรรทัดที่สอง\n{learner} กด \'รัน\' ลองดู แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: แยกการยกกำลังครึ่งหนึ่ง ออกจากการหารด้วย 2 ธรรมดา' },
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
      prompt: { en: 'Pick the one program that works out pi the right way.\nYou have 4 programs (A to D). They all start the same way. The formula is: pi ≈ the square root of (6 × s), and s = 1/1² + 1/2² + … + 1/n².\nYou\'re done when you have picked 1 program. Look at just two lines: the line in the loop that changes s, and the line pi = …. Does s keep adding up? Does the pi line really take the square root?\nPress \'Check\'. It runs the program you picked as if we entered 1000.\nYou\'ll learn: how to spot a wrong sum or a wrong root in a loop.', th: 'เลือกโปรแกรมเดียวที่หาค่าพายได้ถูกต้อง\nในหน้านี้มี 4 โปรแกรม (ก ถึง ง) ทุกโปรแกรมเริ่มเหมือนกัน สูตรคือ pi ≈ รากที่สองของ (6 × s) โดย s = 1/1² + 1/2² + … + 1/n²\nเสร็จเมื่อเลือกได้ 1 โปรแกรม ดูแค่ 2 บรรทัดก็พอ คือบรรทัดในลูปที่เปลี่ยนค่า s กับบรรทัด pi = … ถามตัวเองว่า s บวกเพิ่มไปเรื่อย ๆ จริงไหม และบรรทัด pi ถอดรากที่สองจริงไหม\nกด \'ตรวจคำตอบ\' ระบบจะรันโปรแกรมที่เลือกให้ดู เหมือนเราป้อน 1000\nสิ่งที่จะได้เรียนรู้: หาจุดที่บวกผิดหรือถอดรากผิดในลูป' },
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
        say: { en: 'while means: keep running the indented lines again and again, as long as the question is still True.', th: 'while แปลว่า ถ้าคำถามยังเป็น True ก็ทำบรรทัดที่ย่อหน้าซ้ำไปเรื่อย ๆ' } },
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
    { en: 'The right program adds every 1/k**2 and takes the root of the whole 6*s.', th: 'โปรแกรมที่ถูกต้องจะบวก 1/k**2 ทุกพจน์ แล้วถอดรากของ 6*s ทั้งหมด',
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
