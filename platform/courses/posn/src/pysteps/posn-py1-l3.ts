// PY1 L3: order of operations and **. Practice on the bracket line of POSN camp 1 test 2569 Q47 (without its loop), a fix
// on the same missing brackets, a write with ** and *, and the challenge on the expression of 2568 Q31 (as printed, in a
// program of our own); our own prompts and options (each option is a real CPython run of a natural misreading). Right
// answers, code cases and model programs in pysteps-keys/posn-py1-l3.json. (2569 Q29 moved to the module final.)
import type { PyStepsLesson } from './types.ts';

export const posnPy1L3: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py1-l3', module: 'posn-py-values', order: 3, time: 20, language: 'python',
  title: { en: 'Order of operations and **', th: 'ลำดับการคำนวณและ **' },
  story: {
    en: 'Wun\'s calculator does the jobs in a fixed order. Find the order, and long expressions become easy.',
    th: 'เครื่องคิดเลขของวุ้นทำงานตามลำดับที่แน่นอน ถ้ารู้ลำดับนี้ นิพจน์ (expression: สูตรคำนวณในโค้ด) ยาว ๆ ก็ง่ายขึ้น',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'order', points: 0,
      prompt: {
        en: 'Guess what will show on the screen.\nYou have one line of code, print(2 + 3 * 4), and 4 cards.\nYou\'re done when you have picked 1 card. This step has no points, so a wrong guess costs nothing.\nPress \'Check\'.\nYou\'ll learn: which sign Python works out first.',
        th: 'ทายดูว่าจอจะขึ้นอะไร\nในหน้านี้มีโค้ด 1 บรรทัดคือ print(2 + 3 * 4) และตัวเลือก 4 ข้อ\nเสร็จเมื่อเลือกได้ 1 ข้อ ข้อนี้ไม่มีคะแนน ทายผิดก็ไม่เสียอะไร\nกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: Python คิดเครื่องหมายไหนก่อน',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '20', th: '20' }, note: { en: 'That adds first. Python multiplies before it adds.', th: 'แบบนั้นคือบวกก่อน แต่ Python คูณก่อนบวก' } },
        { id: 'b', text: { en: '24', th: '24' }, note: { en: 'That multiplies the 2 as well. Check which numbers sit right next to the *.', th: 'แบบนั้นเอา 2 ไปคูณด้วย ลองดูว่าเลขไหนอยู่ติดกับ * จริง ๆ' } },
        { id: 'c', text: { en: '14', th: '14' }, note: { en: '* comes before +: 3 * 4 = 12, then 2 + 12 = 14.', th: '* มาก่อน +: 3 * 4 = 12 แล้ว 2 + 12 = 14' } },
        { id: 'd', text: { en: 'An error', th: 'เกิดข้อผิดพลาด' }, note: { en: 'Mixing + and * in one expression is allowed.', th: 'ใช้ + กับ * ในนิพจน์เดียวกันได้' } },
      ] },
    },
    {
      id: 'order', phase: 'learn', program: 'steps', runner: 'steps', points: 2,
      prompt: {
        en: 'Press \'Next line\' until the program ends, then tick every true sentence.\nYou have a program that works out c = 2 * 3 ** 2 + 10 / 2 one step per line, in the order Python always uses. You also have the \'Boxes\' panel and 4 sentences. Watch how the Boxes change.\nYou\'re done when you have ticked every true sentence. There may be more than one.\nPress \'Check\'.\nYou\'ll learn: the order Python uses for **, *, / and +.',
        th: 'กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ แล้วติ๊กทุกข้อที่ถูก\nในหน้านี้มีโปรแกรมที่แยกคิด c = 2 * 3 ** 2 + 10 / 2 บรรทัดละขั้น ตามลำดับที่ Python ใช้เสมอ มีช่อง \'กล่อง\' และประโยค 4 ข้อ ดูว่ากล่องเปลี่ยนอย่างไร\nเสร็จเมื่อติ๊กครบทุกข้อที่ถูก (อาจถูกหลายข้อ)\nกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ลำดับที่ Python คิด **, *, / และ +',
      },
      hint: {
        en: 'Line 1 starting with # is only a note. After it, each line is one job, and the lines run from top to bottom. So line 2 shows the job Python does first. Match each line with its sign in c = 2 * 3 ** 2 + 10 / 2, and look at how the number in box c is written.',
        th: 'บรรทัด 1 ที่ขึ้นต้นด้วย # เป็นแค่บันทึก หลังจากนั้นโปรแกรมทำบรรทัดละงาน เรียงจากบนลงล่าง บรรทัด 2 จึงบอกว่า Python ทำงานไหนก่อน ลองจับคู่แต่ละบรรทัดกับเครื่องหมายใน c = 2 * 3 ** 2 + 10 / 2 แล้วดูว่าเลขในกล่อง c เขียนแบบไหน',
        math: [
          { en: 'line 1 (#) is a note; line 2 → the job Python does first', th: 'บรรทัด 1 (#) เป็นบันทึก บรรทัด 2 → งานที่ Python ทำก่อน' },
          { en: '6 / 3 = 2.0 but 6 // 3 = 2', th: '6 / 3 = 2.0 แต่ 6 // 3 = 2' },
        ] },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: '** is done before * and /.', th: '** ทำก่อน * และ /' }, note: { en: 'Yes: the power is worked out first.', th: 'ใช่ Python คิดยกกำลังก่อน' } },
        { id: 'b', text: { en: '+ is done before *.', th: '+ ทำก่อน *' }, note: { en: 'It is the other way round: * and / before + and -.', th: 'กลับกัน: * และ / ทำก่อน + และ -' } },
        { id: 'c', text: { en: 'One / anywhere makes the result a float.', th: 'มี / แม้แค่ตัวเดียว ผลลัพธ์ก็เป็นทศนิยม' }, note: { en: 'Yes: 10 / 2 is 5.0, so c is 23.0.', th: 'ใช่ 10 / 2 ได้ 5.0 จึงได้ c เป็น 23.0' } },
        { id: 'd', text: { en: 'Python works out 2 * 3 before anything else.', th: 'Python คิด 2 * 3 ก่อนงานอื่น' }, note: { en: 'Look at line 2 again: it is the first job, and it is not 2 * 3.', th: 'ลองดูบรรทัด 2 อีกครั้ง นั่นคืองานแรก และไม่ใช่ 2 * 3' } },
      ] },
    },
    {
      id: 'power', phase: 'practise', program: 'power', points: 2,
      intro: 'CC-3',
      prompt: {
        en: 'Work out what will show on the screen, then pick that card.\nYou have print(2 ** 3 ** 2) and 4 cards. New rule: when two ** sit side by side, Python starts on the right.\nExample: 3 ** 1 ** 2. First 1 ** 2 = 1. Then 3 ** 1 = 3.\nYou\'re done when you have picked 1 card.\nPress \'Check\'.\nYou\'ll learn: how Python works out two ** in a row.',
        th: 'คิดว่าจอจะขึ้นอะไร แล้วเลือกข้อนั้น\nในหน้านี้มีโค้ด print(2 ** 3 ** 2) และตัวเลือก 4 ข้อ กฎใหม่: ถ้ามี ** สองตัวติดกัน Python เริ่มคิดจากทางขวา\nตัวอย่าง: 3 ** 1 ** 2 คิด 1 ** 2 = 1 ก่อน แล้วจึงคิด 3 ** 1 = 3\nเสร็จเมื่อเลือกได้ 1 ข้อ\nกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: Python คิด ** สองตัวติดกันอย่างไร',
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
        en: 'Pick the card for the gap in print(____) so the screen shows 20.\nYou have print(____) and 3 cards. Each card is a sum.\nYou\'re done when the screen shows 20. You will see what your card really shows, and you can try again.\nPress \'Check\'. It runs the code with your card.\nYou\'ll learn: how the order of the signs changes the answer.',
        th: 'เลือกการ์ดไปใส่ในช่อง print(____) ให้จอขึ้น 20\nในหน้านี้มีโค้ด print(____) และการ์ด 3 ใบ แต่ละใบเป็นการคำนวณ\nเสร็จเมื่อจอขึ้น 20 จะได้เห็นว่าการ์ดที่เลือกทำให้จอขึ้นอะไร ถ้ายังไม่ใช่ก็ลองใหม่ได้\nกด \'ตรวจคำตอบ\' ระบบจะลองโค้ดกับการ์ดที่เลือก\nสิ่งที่จะได้เรียนรู้: ลำดับการคิดเครื่องหมายทำให้คำตอบเปลี่ยนอย่างไร',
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
        { id: 'pow', text: { en: '2 + 3 ** 2', th: '2 + 3 ** 2' }, note: { en: '** squares 3: 2 + 9.', th: '** ทำให้ 3 ยกกำลังสอง: 2 + 9' } },
      ] },
    },
    {
      id: 'brackets', phase: 'practise', points: 3, intro: 'AT-6',
      source: { en: 'POSN camp 1 selection test 2569, question 47 (its bracket lines as printed, without the loop; the numbers 5 and 3 are ours).', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 47 (บรรทัดที่มีวงเล็บตามที่พิมพ์ในข้อสอบ ไม่มีส่วนที่ทำซ้ำ ส่วนเลข 5 กับ 3 เราตั้งเอง)' },
      prompt: {
        en: 'Pick the program that reaches the goal.\nYou have 4 programs (A to D). Each one sets ans and i, then changes ans. Look at every line, not only the one that changes ans.\nGoal: ans starts at 5 and i is 3. ans must become ans × (2 × i + 1), so the screen shows 5 × 7 = 35. Only one program does that.\nYou\'re done when you have picked 1 program.\nPress \'Check\'.\nYou\'ll learn: how to write a sum so Python works it out in the order you mean.',
        th: 'เลือกโปรแกรมที่ทำได้ตามเป้าหมาย\nในหน้านี้มี 4 โปรแกรม (ก ถึง ง) แต่ละโปรแกรมตั้งค่า ans กับ i แล้วเปลี่ยนค่า ans ดูให้ครบทุกบรรทัด\nเป้าหมาย: ans เริ่มที่ 5 และ i เป็น 3 แล้ว ans ต้องกลายเป็น ans × (2 × i + 1) จอจึงขึ้น 5 × 7 = 35 มีโปรแกรมเดียวที่ทำได้\nเสร็จเมื่อเลือกได้ 1 โปรแกรม\nกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: เขียนการคำนวณให้ Python คิดตามลำดับที่เราต้องการ',
      },
      hint: {
        en: 'Without brackets, * goes before +. So only brackets keep 2*i+1 together as one number.',
        th: 'ถ้าไม่มีวงเล็บ * จะทำก่อน + มีแค่วงเล็บที่ทำให้ 2*i+1 เป็นเลขก้อนเดียว',
        math: [
          { en: 'p * q*r+1 = (p * q * r) + 1', th: 'p * q*r+1 = (p * q * r) + 1' },
          { en: 'p * (q*r+1) multiplies p by the whole q*r+1', th: 'p * (q*r+1) คือ p คูณกับ q*r+1 ทั้งก้อน' },
        ] },
      ask: { kind: 'choice', mode: 'program', options: [
        { id: 'p1', text: { en: 'Program A', th: 'โปรแกรม ก' }, code: 'ans = 5\ni = 3\nans = ans * 2*i+1\nprint(ans)', note: { en: 'No brackets: 5 * 2 * 3 = 30 first, then + 1 gives 31.', th: 'ไม่มีวงเล็บ: คิด 5 * 2 * 3 = 30 ก่อน แล้ว + 1 ได้ 31' } },
        { id: 'p2', text: { en: 'Program B', th: 'โปรแกรม ข' }, code: 'ans = 5\ni = 3\nans = ans * (2*i+1)\nprint(ans)', note: { en: 'The brackets go first: 2*3+1 = 7, then 5 * 7 = 35.', th: 'วงเล็บทำก่อน: 2*3+1 = 7 แล้ว 5 * 7 = 35' } },
        { id: 'p3', text: { en: 'Program C', th: 'โปรแกรม ค' }, code: 'ans = 5\ni = 3\nans = 2*i+1\nprint(ans)', note: { en: 'ans = 2*i+1 throws the 5 away, so ans is just 7.', th: 'ans = 2*i+1 ทิ้งเลข 5 ไป ans จึงเป็นแค่ 7' } },
        { id: 'p4', text: { en: 'Program D', th: 'โปรแกรม ง' }, code: 'ans = 0\ni = 3\nans = ans * (2*i+1)\nprint(ans)', note: { en: 'Check the first line: what does ans start at? 0 times any number is 0.', th: 'ลองดูบรรทัดแรก ans เริ่มที่เท่าไร 0 คูณเลขอะไรก็ได้ 0' } },
      ] },
    },
    {
      id: 'fix', phase: 'fix', points: 5,
      source: { en: 'POSN camp 1 selection test 2569, question 47 (the line ans = ans * 2*i+1 as printed, without the loop; the numbers are read with input()).', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 47 (บรรทัด ans = ans * 2*i+1 ตามที่พิมพ์ในข้อสอบ ไม่มีส่วนที่ทำซ้ำ และรับเลขด้วย input())' },
      prompt: {
        en: 'Fix the bug in Wun\'s program.\nYou have Wun\'s program. It reads 2 whole numbers: first ans, then i. It should show ans × (2 × i + 1).\nYou\'re done when we enter 5, then 3, and the screen shows 35 (2 × 3 + 1 = 7 and 5 × 7 = 35).\nPress \'Run\' to see what it shows now. When it works, press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: how to make Python work out a sum in the order you mean.',
        th: 'แก้บั๊ก (bug: จุดที่ผิดในโปรแกรม) ในโปรแกรมของวุ้น\nในหน้านี้มีโปรแกรมของวุ้น รับเลขจำนวนเต็ม 2 ตัว ตัวแรกคือ ans ตัวที่สองคือ i แล้วควรแสดง ans × (2 × i + 1)\nเสร็จเมื่อเราป้อน 5 แล้วตามด้วย 3 แล้วจอขึ้น 35 (2 × 3 + 1 = 7 และ 5 × 7 = 35)\n{learner} กด \'รัน\' ดูก่อนว่าตอนนี้จอขึ้นอะไร พอแก้เสร็จแล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: ทำให้ Python คิดการคำนวณตามลำดับที่เราต้องการ',
      },
      hint: {
        en: 'On line 3, which does Python do first: * or +? The whole 2 × i + 1 must be worked out before ans multiplies it.',
        th: 'ในบรรทัดที่ 3 Python ทำอะไรก่อน * หรือ + ต้องคิด 2 × i + 1 ให้เสร็จทั้งก้อนก่อน แล้ว ans จึงคูณ',
        math: [
          { en: '* before +: 5 * 2*3+1 = (5 * 2 * 3) + 1 = 31', th: '* ก่อน +: 5 * 2*3+1 = (5 * 2 * 3) + 1 = 31' },
          { en: 'ans × (2 × i + 1) = 5 × (2 × 3 + 1) = 5 × 7 = 35', th: 'ans × (2 × i + 1) = 5 × (2 × 3 + 1) = 5 × 7 = 35' },
        ] },
      ask: { kind: 'code', mode: 'fix', showHow: 'partial', starter: 'ans = int(input())\ni = int(input())\nans = ans * 2*i+1\nprint(ans)\n', visibleCases: [{ id: 'case-1', input: ['5', '3'], expected: ['35'] }], skeleton: 'ans = int(input())\ni = int(input())\n# check: what does Python work out first in ans * 2*i+1 ?\nans = ___\nprint(ans)\n', skeletonTh: 'ans = int(input())\ni = int(input())\n# ตรวจดู: ใน ans * 2*i+1 Python คำนวณส่วนไหนก่อน\nans = ___\nprint(ans)\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: {
        en: 'Write a program for a cube.\nYou have a starter that already reads s, with a # note for each print.\nRead: 1 whole number s, the side of a cube.\nWork out: the volume (s × s × s) and the area of all 6 faces (each face is s × s). Use ** for the powers.\nPrint: the volume on the first line, then the area on the second line.\nYou\'re done when we enter 3 and the screen shows 27 on the first line and 54 on the second.\nPress \'Run\' to try it, then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: how to use ** for powers in your own program.',
        th: 'เขียนโปรแกรมเรื่องลูกบาศก์\nในหน้านี้มีโค้ดตั้งต้นที่รับค่า s ไว้แล้ว และมีบรรทัด # บอกว่าต้อง print อะไร\nส่วนรับค่า: รับเลขจำนวนเต็ม 1 ตัวคือ s ความยาวด้านของลูกบาศก์\nส่วนคำนวณ: หาปริมาตร (s × s × s) และพื้นที่ผิวทั้ง 6 หน้า (แต่ละหน้าคือ s × s) ใช้ ** สำหรับการยกกำลัง\nส่วนแสดงผล: บรรทัดแรกแสดงปริมาตร บรรทัดที่สองแสดงพื้นที่ผิว\nเสร็จเมื่อเราป้อน 3 แล้วจอขึ้น 27 ในบรรทัดแรก และ 54 ในบรรทัดที่สอง\n{learner} กด \'รัน\' ลองดู แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: ใช้ ** ยกกำลังในโปรแกรมที่เขียนเอง',
      },
      hint: {
        en: 'A power counts how many times a number is multiplied by itself. In Python ** is the power sign, and it is done before *, so 6 times s squared needs no brackets.',
        th: 'การยกกำลังบอกว่าเลขคูณตัวเองกี่ครั้ง ใน Python เครื่องหมายยกกำลังคือ ** และทำก่อน * ดังนั้น 6 คูณ s ยกกำลังสอง จึงไม่ต้องใส่วงเล็บ',
        math: [
          { en: 'volume = s × s × s = s³', th: 'ปริมาตร = s × s × s = s³' },
          { en: 'area of 6 faces = 6 × s²', th: 'พื้นที่ผิว 6 หน้า = 6 × s²' },
          { en: 'for s = 3: 3³ = 27 and 6 × 3² = 6 × 9 = 54', th: 'เมื่อ s = 3: 3³ = 27 และ 6 × 3² = 6 × 9 = 54' },
        ] },
      ask: { kind: 'code', mode: 'write', showHow: 'partial', starter: 's = int(input())\n# print the volume of the cube\n# print the area of its 6 faces\n', visibleCases: [{ id: 'case-1', input: ['3'], expected: ['27', '54'] }], skeleton: '# 1. Read: the side s\ns = int(input())\n# 2. Work out: volume = s³, area of the 6 faces = 6 × s²\nvolume = ___\narea = ___\n# 3. Print: the volume, then the area\nprint(volume)\nprint(area)\n', skeletonTh: '# 1. รับค่า: ความยาวด้าน s\ns = int(input())\n# 2. คำนวณ: ปริมาตร = s³, พื้นที่ผิวทั้ง 6 หน้า = 6 × s²\nvolume = ___\narea = ___\n# 3. แสดงผล: ปริมาตร แล้วตามด้วยพื้นที่ผิว\nprint(volume)\nprint(area)\n' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2568, question 31 (the expression 2*3**3+10/2 as printed; the program around it and its last line are ours).', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2568 ข้อ 31 (นิพจน์ 2*3**3+10/2 ตามที่พิมพ์ในข้อสอบ ส่วนโปรแกรมรอบนิพจน์และบรรทัดสุดท้ายเราเขียนเอง)' },
      prompt: {
        en: 'Work out x, then the last line, and type only what shows on the screen. Don\'t copy the code.\nYou have 3 lines of code. Line 1 is from a real POSN exam. Use paper or your head.\nYou\'re done when the box has 2 lines, one under the other. Example: for print(2 + 3), type just 5.\nPress \'Check\'.\nYou\'ll learn: how to use Python\'s order on a long sum, with / and two ** in a row.',
        th: 'คิดค่า x แล้วคิดบรรทัดสุดท้าย จากนั้นพิมพ์ลงช่องเฉพาะสิ่งที่ขึ้นบนจอ ไม่ต้องลอกโค้ด\nในหน้านี้มีโค้ด 3 บรรทัด บรรทัดที่ 1 มาจากข้อสอบ สอวน. จริง คิดในกระดาษหรือในใจก็ได้\nเสร็จเมื่อในช่องมี 2 บรรทัด เรียงลงมาทีละบรรทัด ตัวอย่าง: ถ้าโค้ดคือ print(2 + 3) ให้พิมพ์แค่ 5\nกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ใช้ลำดับการคิดของ Python กับการคำนวณยาว ๆ ที่มี / และ ** สองตัวติดกัน',
      },
      ask: { kind: 'console' },
    },
  ],
  hints: [
    { en: 'Find the order first: brackets, then **, then * and /, then + and -. Two ** in a row go right to left, and one / makes the result a float.', th: 'หาลำดับก่อน: วงเล็บ แล้ว ** แล้ว * และ / แล้ว + และ - ถ้ามี ** ติดกันให้คิดจากขวาไปซ้าย และมี / ตัวเดียวผลก็เป็นทศนิยม',
      math: [
        { en: 'p * q ** r = p * (q ** r)', th: 'p * q ** r = p * (q ** r)' },
        { en: 'x ** y ** z = x ** (y ** z)', th: 'x ** y ** z = x ** (y ** z)' },
        { en: 'For example 6 / 3 = 2.0 and 4 + 2.0 = 6.0', th: 'เช่น 6 / 3 = 2.0 และ 4 + 2.0 = 6.0' },
      ] },
    { en: 'Line 1 in Python\'s order, then the last line from the right.', th: 'บรรทัดที่ 1 คิดตามลำดับของ Python แล้วบรรทัดสุดท้ายคิดจากทางขวา',
      math: [
        { en: '3 ** 3 = 27', th: '3 ** 3 = 27' },
        { en: '2 * 27 = 54', th: '2 * 27 = 54' },
        { en: '10 / 2 = 5.0', th: '10 / 2 = 5.0' },
        { en: 'x = 54 + 5.0 = 59.0, so the first line shows 59.0', th: 'x = 54 + 5.0 = 59.0 บรรทัดแรกจึงขึ้น 59.0' },
        { en: '1 ** 3 = 1', th: '1 ** 3 = 1' },
        { en: '2 ** 1 = 2', th: '2 ** 1 = 2' },
        { en: 'x - 2 = 59.0 - 2 = 57.0, so the second line shows 57.0', th: 'x - 2 = 59.0 - 2 = 57.0 บรรทัดที่สองจึงขึ้น 57.0' },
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
    en: 'Brackets, then **, then * / // %, then + -. Two ** in a row go right to left, and one / makes the result a float. To multiply by a whole sum, put brackets round it: ans * (2*i+1).',
    th: 'วงเล็บ แล้ว ** แล้ว * / // % แล้ว + - ถ้ามี ** ติดกันให้คิดจากขวาไปซ้าย และมี / ตัวเดียวผลก็เป็นทศนิยม ถ้าจะคูณกับผลบวกทั้งก้อน ต้องใส่วงเล็บครอบ: ans * (2*i+1)',
  },
  notePrompt: { en: 'Which rule of order will you check first next time?', th: 'ครั้งหน้าจะเช็กกฎลำดับข้อไหนก่อน' },
  trap: {
    line: 1, code: 'x = 2*3**3+10/2', habit: null,
    trap: { en: 'With no spaces, 2*3 looks like it goes first, and 10/2 looks like the whole number 5.', th: 'พอไม่มีเว้นวรรค 2*3 ดูเหมือนทำก่อน และ 10/2 ดูเหมือนได้จำนวนเต็ม 5' },
    rule: { en: '** goes before *: 2*3**3 = 2 * 27. And / always gives a float: 10/2 = 5.0.', th: '** ทำก่อน *: 2*3**3 = 2 * 27 และ / ให้ทศนิยมเสมอ: 10/2 = 5.0' },
  },
};
