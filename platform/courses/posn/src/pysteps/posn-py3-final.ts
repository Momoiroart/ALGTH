// PY3 final: module 3's closing lesson is POSN camp 1 selection test 2569 Q36, its code (spacing as printed) and its 4
// choices as printed (program 'challenge' in posn-py3-final.programs.json). A short guess and one true/false step come
// first, on their own tiny example (k = 1, steps of 3, the <= edge), never Q36's values. Recorded with CPython; the right
// answers live in pysteps-keys/posn-py3-final.json.
import type { PyStepsLesson } from './types.ts';

export const posnPy3Final: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py3-final', module: 'posn-py-loops', order: 7, time: 10, language: 'python',
  title: { en: 'Module 3 final challenge', th: 'โจทย์ท้าทายท้ายบทที่ 3' },
  story: {
    en: 'The last crossing before sunset. Captain Tao moves the rover 6 marks up the river each round until the marker passes 20. Pong pops up at every check, and Nana\'s log of the herd changes every round by one of two rules, and is trimmed back if it ever passes 20. Everything in module 3 comes together here.',
    th: 'การข้ามแม่น้ำรอบสุดท้ายก่อนตะวันตกดิน กัปตันเต่าขับรถสำรวจขึ้นไปตามแม่น้ำรอบละ 6 หลัก จนหลักบอกระยะเกิน 20 ป๋องโผล่ขึ้นมาทุกครั้งที่ตรวจเงื่อนไข และจำนวนฝูงในบันทึกของนานาเปลี่ยนทุกรอบตามกฎข้อใดข้อหนึ่งในสองข้อ ถ้าเกิน 20 เมื่อไรก็หักออก ทุกอย่างในบทที่ 3 มารวมกันที่นี่',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'ask', points: 0,
      prompt: { en: 'Guess what shows on the screen. Being wrong is OK.\nRead the program, and follow k round by round.\nPick 1 card, then press \'Check\'.\nYou\'ll learn: to check the while question in every round.', th: 'ลองทายว่าจอจะขึ้นอะไร ผิดก็ไม่เป็นไร\nอ่านโปรแกรมแล้วไล่ค่า k ทีละรอบ\n{learner} เลือก 1 การ์ด แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ตรวจคำถามของ while ทุกรอบ' },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '7', th: '7' }, note: { en: 'That is what while k < 7 would give. <= lets the round with k = 7 run too.', th: 'นั่นคือผลของ while k < 7 แต่ <= ให้รอบที่ k = 7 ทำงานด้วย' } },
        { id: 'b', text: { en: '10', th: '10' }, note: { en: 'k goes 1 → 4 → 7. 7 <= 7 is still True, so one more round makes k 10. Then 10 <= 7 is False and the loop stops.', th: 'k เป็น 1 → 4 → 7 และ 7 <= 7 ยังเป็น True จึงทำอีกรอบ k กลายเป็น 10 แล้ว 10 <= 7 เป็น False ลูป (loop: ส่วนที่ทำซ้ำ) จึงหยุด' } },
        { id: 'c', text: { en: '4', th: '4' }, note: { en: '4 is the value after the first round. The loop keeps going while the check is True.', th: '4 คือค่าหลังรอบแรก ถ้าเงื่อนไขยังเป็น True ลูปก็ทำต่อไป' } },
        { id: 'd', text: { en: '13', th: '13' }, note: { en: 'That needs one round too many. Check k <= 7 after each round to find where the loop stops.', th: 'แบบนี้ทำเกินไป 1 รอบ ลองตรวจ k <= 7 หลังแต่ละรอบ เพื่อหาว่าลูปหยุดตรงไหน' } },
      ] },
    },
    {
      id: 'learn', phase: 'learn', points: 2,
      prompt: { en: 'Read the 4 sentences about while loops and if/else.\nTick the 2 that are true, then press \'Check\'.\nYou\'ll learn: to check the loop rules from this module.', th: 'อ่านประโยค 4 ข้อเรื่องลูป while และ if/else\n{learner} ติ๊กข้อที่จริง 2 ข้อ แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ทบทวนกฎของลูปในบทนี้' },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'The while condition is checked before every round, even the first.', th: 'Python ตรวจเงื่อนไขของ while ก่อนทุกรอบ รวมถึงรอบแรกด้วย' }, note: { en: 'True: with x = 5, while x < 3 never runs its body (the part that repeats), and only the line after it prints.', th: 'จริง: ถ้า x = 5 แล้ว while x < 3 จะไม่ทำส่วนในลูปเลย มีแค่บรรทัดหลังลูปที่ทำให้มีอะไรขึ้นบนจอ' } },
        { id: 'b', text: { en: 'A line after an if/else, at the same indent as the if, runs in every round of the while.', th: 'บรรทัดที่อยู่ต่อจาก if/else และย่อหน้าเท่ากับ if ทำงานทุกรอบของ while' }, note: { en: 'True: it is outside both roads, but still inside the loop.', th: 'จริง: บรรทัดนั้นอยู่นอกทั้งสองทาง แต่ยังอยู่ในลูป' } },
        { id: 'c', text: { en: 'while x <= 20 stops as soon as x is 20.', th: 'while x <= 20 หยุดทันทีเมื่อ x เป็น 20' }, note: { en: 'Not true: 20 <= 20 is True, so the round with x = 20 runs.', th: 'ไม่จริง: 20 <= 20 เป็น True รอบที่ x = 20 จึงยังทำงาน' } },
        { id: 'd', text: { en: 'Once the else part runs, the if below it is skipped.', th: 'เมื่อส่วน else ทำงานแล้ว Python จะข้าม if ที่อยู่ข้างล่าง' }, note: { en: 'Not true: Python checks a separate if below every time.', th: 'ไม่จริง: Python ตรวจ if ที่แยกอยู่ข้างล่างทุกครั้ง' } },
      ] },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2569, question 36: the code (spacing as printed) and the 4 choices as printed.', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 36: โค้ด (เว้นวรรคตามที่พิมพ์) และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ' },
      prompt: { en: 'Work out what shows on the screen.\nThis challenge comes from a real POSN paper. Two ifs sit inside the loop.\nPick 1 card, then press \'Check\'. Stuck? Open \'Hint 1\' below.\nYou\'ll learn: to test every if in every round.', th: 'ลองคิดว่าจอจะขึ้นอะไร\nโจทย์ท้าทายนี้มาจากข้อสอบ สอวน. จริง ในลูปมี if สองตัว\n{learner} เลือก 1 การ์ด แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย\nสิ่งที่จะได้เรียนรู้: ตรวจ if ทุกตัวในทุกรอบ' },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '16', th: '16' }, note: { en: 'Right: x is 2, 8, 14, 20. None of them is a multiple of 3, so every round doubles y: 2, 4, 8, 16. y never passes 20, so y - 5 never runs. The round with x = 20 still runs, because 20 <= 20.', th: 'ถูกต้อง: x เป็น 2, 8, 14, 20 ไม่มีตัวไหนหารด้วย 3 ลงตัว ทุกรอบจึงคูณ y ด้วย 2: 2, 4, 8, 16 และ y ไม่เคยเกิน 20 จึงไม่เคยลบ 5 รอบที่ x = 20 ยังทำงาน เพราะ 20 <= 20' } },
        { id: 'b', text: { en: '18', th: '18' }, note: { en: 'Check x % 3 for every x the loop meets: does the y + x road ever run?', th: 'ลองตรวจ x % 3 ของ x ทุกค่าที่ลูปเจอ: มีรอบไหนที่ได้ทำ y + x บ้างไหม' } },
        { id: 'c', text: { en: '20', th: '20' }, note: { en: '20 is the last x that passes the check, not y. print(y) shows y. (x even ends at 26.)', th: '20 คือค่า x ตัวสุดท้ายที่ผ่านเงื่อนไข ไม่ใช่ y และ print(y) แสดงค่า y (ตอนจบ x เป็น 26 ด้วยซ้ำ)' } },
        { id: 'd', text: { en: '22', th: '22' }, note: { en: 'Write y after every round and check y > 20 each time: does y - 5 ever get a turn?', th: 'ลองเขียนค่า y หลังทุกรอบ แล้วตรวจ y > 20 ทุกครั้ง: y - 5 เคยได้ทำงานไหม' } },
      ] },
    },
  ],
  hints: [
    { en: 'List the x values first, then check each one with x % 3.', th: 'เขียนค่า x ทุกรอบก่อน แล้วตรวจแต่ละค่าด้วย x % 3',
      math: [
        { en: 'x starts at 2 and goes up by 6 while x <= 20: 2, 8, 14, 20 (20 <= 20 is True)', th: 'x เริ่มที่ 2 แล้วเพิ่มทีละ 6 ไปเรื่อย ๆ ระหว่างที่ x <= 20 ยังจริง: 2, 8, 14, 20 (20 <= 20 เป็นจริง)' },
        { en: 'x % 3 == 0 is True only when 3 goes into x exactly', th: 'x % 3 == 0 เป็นจริงเมื่อ 3 หาร x ลงตัวเท่านั้น' },
      ] },
    { en: 'x = 2, y = 1. One round at a time:', th: 'x = 2, y = 1 คิดทีละรอบ:',
      math: [
        { en: 'x = 2: 2 % 3 = 2 → y = 1 × 2 = 2; 2 > 20 no; x = 8', th: 'x = 2: 2 % 3 = 2 → y = 1 × 2 = 2; 2 > 20 ไม่ใช่; x = 8' },
        { en: 'x = 8: 8 % 3 = 2 → y = 2 × 2 = 4; 4 > 20 no; x = 14', th: 'x = 8: 8 % 3 = 2 → y = 2 × 2 = 4; 4 > 20 ไม่ใช่; x = 14' },
        { en: 'x = 14: 14 % 3 = 2 → y = 4 × 2 = 8; 8 > 20 no; x = 20', th: 'x = 14: 14 % 3 = 2 → y = 4 × 2 = 8; 8 > 20 ไม่ใช่; x = 20' },
        { en: 'x = 20: 20 <= 20 True; 20 % 3 = 2 → y = 8 × 2 = 16; 16 > 20 no; x = 26', th: 'x = 20: 20 <= 20 เป็นจริง; 20 % 3 = 2 → y = 8 × 2 = 16; 16 > 20 ไม่ใช่; x = 26' },
        { en: '26 <= 20 False → the loop ends, print(y) shows 16 (ก)', th: '26 <= 20 เป็นเท็จ → ลูปจบ print(y) แสดง 16 (ก)' },
      ] },
  ],
  recap: {
    en: 'A while loop checks its condition before every round, and <= lets the edge value in too. Write x and y for every round in a table, and test each if in each round, even when it never turns out True.',
    th: 'while ตรวจเงื่อนไขก่อนทุกรอบ และ <= ให้ค่าที่ขอบผ่านเข้ามาด้วย เขียน x และ y ของทุกรอบลงตาราง และตรวจ if ทุกตัวในทุกรอบ แม้สุดท้ายจะไม่เคยเป็นจริงเลยก็ตาม',
  },
  notePrompt: { en: 'Which part of the question tried to trick you, and how will you spot it next time?', th: 'ส่วนไหนของโจทย์ที่พยายามหลอก และครั้งหน้าจะสังเกตอย่างไร' },
  trap: {
    line: 3, code: 'while x <= 20:', habit: null,
    trap: { en: 'The loop stops when x reaches 20, so y stays at 8.', th: 'หยุดลูปตอน x ถึง 20 เลยได้ y เป็น 8' },
    rule: { en: '<= includes 20: 20 <= 20 is True, so the round with x = 20 runs and doubles 8 to 16.', th: '<= รวม 20 ด้วย: 20 <= 20 เป็นจริง รอบที่ x = 20 จึงทำงานและคูณ 8 เป็น 16' },
  },
};
