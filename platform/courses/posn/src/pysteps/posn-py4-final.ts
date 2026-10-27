// PY4 final: module 4's closing lesson is POSN camp 1 selection test 2569 Q45, its four programs as printed. The paper's
// choices are combinations of programs, so the child ticks the programs instead (M4 decision 1: mode program, many,
// count 3, no runs). A short guess on update-before-use (n = 1, < 4) and one true/false step come first, on their own
// tiny examples, never Q45's values. Recorded with CPython; the right answers live in pysteps-keys/posn-py4-final.json.
import type { PyStepsLesson } from './types.ts';

export const posnPy4Final: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py4-final', module: 'posn-py-patterns', order: 5, time: 10, language: 'python',
  title: { en: 'Module 4 final challenge', th: 'โจทย์ท้าทายท้ายบทที่ 4' },
  story: {
    en: 'End of counting day. Four rangers each wrote a program for the same board total, and Nana wants to know which ones really match it. Pong checks the first and the last value each program adds. Everything in module 4 comes together here: start values, sums, brackets and the ends of a loop.',
    th: 'จบวันนับสัตว์ เรนเจอร์ 4 คนต่างเขียนโปรแกรมหาผลรวมบนกระดานเดียวกัน นานาอยากรู้ว่าโปรแกรมไหนได้ผลตรงจริง ป๋องตรวจค่าแรกและค่าสุดท้ายที่แต่ละโปรแกรมบวก ทุกอย่างในบทที่ 4 มารวมกันที่นี่: ค่าเริ่มต้น ผลบวก วงเล็บ และขอบของลูป (loop: ส่วนที่ทำซ้ำ)',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: { en: 'Guess what shows on the screen. Being wrong is OK.\nRead the program, and follow n and total round by round.\nPick 1 card, then press \'Check\'.\nYou\'ll learn: to check which values a while loop really adds.', th: 'ลองทายว่าจอจะขึ้นอะไร ผิดก็ไม่เป็นไร\nอ่านโปรแกรมแล้วไล่ค่า n และ total ทีละรอบ\n{learner} เลือก 1 การ์ด แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ตรวจว่าลูป while บวกค่าไหนบ้างจริง ๆ' },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '4', th: '4' }, note: { en: '4 is n after the loop. print shows total.', th: '4 คือค่า n หลังลูป แต่ print แสดงค่า total' } },
        { id: 'b', text: { en: '6', th: '6' }, note: { en: '1 + 2 + 3 is the order "add, then go up". Here 1 is never added.', th: '1 + 2 + 3 คือลำดับ "บวกก่อน แล้วค่อยเพิ่ม" แต่โปรแกรมนี้ไม่เคยบวก 1' } },
        { id: 'c', text: { en: '9', th: '9' }, note: { en: 'n goes up before it is added: 2 + 3 + 4 = 9. Then 4 < 4 is False.', th: 'n เพิ่มก่อนบวก: 2 + 3 + 4 = 9 แล้ว 4 < 4 เป็น False' } },
        { id: 'd', text: { en: '14', th: '14' }, note: { en: '2 + 3 + 4 + 5 needs a round that starts with n = 4, but 4 < 4 is False.', th: '2 + 3 + 4 + 5 ต้องมีรอบที่เริ่มด้วย n = 4 แต่ 4 < 4 เป็น False' } },
      ] },
    },
    {
      id: 'learn', phase: 'learn', points: 2,
      prompt: { en: 'Read the 4 sentences about start values, sums and the ends of a loop.\nTick the 2 that are true, then press \'Check\'.\nYou\'ll learn: to check the loop rules from this module.', th: 'อ่านประโยค 4 ข้อเรื่องค่าเริ่มต้น ผลบวก และขอบของลูป\n{learner} ติ๊กข้อที่จริง 2 ข้อ แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ทบทวนกฎของลูปในบทนี้' },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'while n <= 6 and while n < 7 add the same values when n starts at 3 and goes up by 1.', th: 'while n <= 6 กับ while n < 7 บวกค่าชุดเดียวกัน เมื่อ n เริ่มที่ 3 และเพิ่มทีละ 1' }, note: { en: 'Both let in 3, 4, 5, 6.', th: 'ทั้งสองแบบให้ 3, 4, 5, 6 ผ่าน' } },
        { id: 'b', text: { en: 'Moving the line where n goes up above the adding line changes which values are added.', th: 'ย้ายบรรทัดเพิ่มค่าขึ้นไปไว้ก่อนบรรทัดบวก ทำให้ค่าที่บวกเปลี่ยนไป' }, note: { en: 'If n goes up first, every value shifts up by one.', th: 'ถ้าเพิ่มค่าก่อน ทุกค่าจะเลื่อนขึ้น 1' } },
        { id: 'c', text: { en: 'A sum can start at 1 instead of 0 without changing the total.', th: 'ผลบวกเริ่มที่ 1 แทน 0 ได้โดยผลรวมไม่เปลี่ยน' }, note: { en: 'Starting at 1 adds an extra 1 to the total.', th: 'เริ่มที่ 1 ทำให้ผลรวมเกินมา 1' } },
        { id: 'd', text: { en: 'while n < 6 still runs the round with n = 6.', th: 'while n < 6 ยังทำรอบที่ n = 6' }, note: { en: '6 < 6 is False, so the loop stops before n = 6 is used.', th: '6 < 6 เป็น False ลูปจึงหยุดก่อนใช้ n = 6' } },
      ] },
    },
    {
      id: 'challenge', phase: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2569, question 45: the four programs as printed; the paper\'s answer choices are the combinations of programs.', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 45: โปรแกรมทั้งสี่ตามที่พิมพ์ในข้อสอบ ตัวเลือกในข้อสอบเป็นชุดของโปรแกรม' },
      prompt: {
        en: 'Find the programs that show the sum of (2n + 1) for n = 3 to 10, that is 7 + 9 + … + 21.\nThis challenge comes from a real POSN paper.\nTick all 3 programs that do, then press \'Check\'. Stuck? Open \'Hint 1\' below.\nYou\'ll learn: to check programs against one sum from a real exam.',
        th: 'หาโปรแกรมที่แสดงผลบวกของ (2n + 1) ตั้งแต่ n = 3 ถึง 10 คือ 7 + 9 + … + 21\nโจทย์ท้าทายนี้มาจากข้อสอบ สอวน. จริง\n{learner} ติ๊กโปรแกรมที่ถูกให้ครบ 3 โปรแกรม แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย\nสิ่งที่จะได้เรียนรู้: ตรวจโปรแกรมกับผลบวกเดียวกันจากข้อสอบจริง',
      },
      // Decision 1: no run is shown after Check for a pick-several step, so the nudge must not promise one.
      nudge: { en: 'Check each program\'s first and last value used, then tick again.', th: 'ตรวจค่าแรกและค่าสุดท้ายที่แต่ละโปรแกรมใช้จริง แล้วติ๊กใหม่อีกครั้ง' },
      ask: { kind: 'choice', mode: 'program', many: true, count: 3, options: [
        { id: 'a', text: { en: 'Program A', th: 'โปรแกรม A' }, code: 'n = 3\ntotal = 0\nwhile n <= 10:\n     total = total + (2*n + 1)\n     n = n + 1\nprint(total)', note: { en: 'n runs 3 to 10 (<= 10), and 2n + 1 is added before n goes up: 7 to 21.', th: 'n วิ่งจาก 3 ถึง 10 (<= 10) และบวก 2n + 1 ก่อน n จะเพิ่ม: 7 ถึง 21' } },
        { id: 'b', text: { en: 'Program B', th: 'โปรแกรม B' }, code: 'n = 2\ntotal = 0\nwhile n < 10:\n    n = n + 1\n    total = total + (2*n + 1)\nprint(total)', note: { en: 'n goes up first, from 2, so the values used are 3 to 10: the last round starts with n = 9.', th: 'n เพิ่มก่อนโดยเริ่มจาก 2 ค่าที่ใช้จึงเป็น 3 ถึง 10 รอบสุดท้ายเริ่มด้วย n = 9' } },
        { id: 'c', text: { en: 'Program C', th: 'โปรแกรม C' }, code: 'n = 3\ntotal = 0\nwhile n < 10:\n    total = total + (2*n + 1)\n    n = n + 1\nprint(total)', note: { en: 'n < 10 stops before 10, so 21 is never added.', th: 'n < 10 หยุดก่อน 10 จึงไม่เคยบวก 21' } },
        { id: 'd', text: { en: 'Program D', th: 'โปรแกรม D' }, code: 'n = 4\ntotal = 0\nwhile n <= 11:\n    total = total + (2*(n-1) + 1)\n    n = n + 1\nprint(total)', note: { en: 'n runs 4 to 11, but adds 2(n − 1) + 1: with n − 1 = 3 to 10, the values are 7 to 21.', th: 'n วิ่งจาก 4 ถึง 11 แต่บวก 2(n − 1) + 1 เมื่อ n − 1 = 3 ถึง 10 ค่าที่บวกจึงเป็น 7 ถึง 21' } },
      ] },
    },
  ],
  hints: [
    { en: 'For each program, write the first and the last value of 2n + 1 that it adds.', th: 'ในแต่ละโปรแกรม เขียนค่าแรกและค่าสุดท้ายของ 2n + 1 ที่โปรแกรมบวก',
      math: [
        { en: '(2n + 1) for n = 3 to 10 = 7 + 9 + … + 21', th: '(2n + 1) ตั้งแต่ n = 3 ถึง 10 = 7 + 9 + … + 21' },
        { en: 'update first → the n used is one more than the n checked', th: 'เพิ่มค่าก่อน → n ที่ใช้มากกว่า n ที่ตรวจอยู่ 1' },
      ] },
    { en: 'Each program, one at a time:', th: 'คิดทีละโปรแกรม:',
      math: [
        { en: 'A: n = 3 … 10 → 7 … 21 ✓', th: 'A: n = 3 … 10 → 7 … 21 ✓' },
        { en: 'B: n becomes 3 … 10 before it is used → 7 … 21 ✓', th: 'B: n กลายเป็น 3 … 10 ก่อนนำไปใช้ → 7 … 21 ✓' },
        { en: 'C: n = 3 … 9 → 7 … 19, 21 is missing ✗', th: 'C: n = 3 … 9 → 7 … 19 ขาด 21 ✗' },
        { en: 'D: n − 1 = 3 … 10 → 7 … 21 ✓', th: 'D: n − 1 = 3 … 10 → 7 … 21 ✓' },
        { en: 'A, B and D print the same sum, C does not. Answer: A, B and D (the paper\'s choice ข)', th: 'A, B และ D ให้ผลบวกเท่ากัน ส่วน C ไม่เท่า คำตอบ: A, B และ D (ข้อ ข ในข้อสอบ)' },
      ] },
  ],
  recap: {
    en: 'Two programs match when they use the same values. For each loop, check where it starts, whether the value goes up before or after it is used, and whether the sign is < or <=. The total on the screen only confirms it.',
    th: 'สองโปรแกรมจะเท่ากันเมื่อใช้ค่าชุดเดียวกัน ในแต่ละลูปให้ตรวจว่าเริ่มที่ไหน เพิ่มค่าก่อนหรือหลังใช้ และใช้ < หรือ <= ผลรวมที่ขึ้นบนจอเป็นแค่ตัวยืนยัน',
  },
  notePrompt: { en: 'Which part of the question tried to trick you, and how will you spot it next time?', th: 'ส่วนไหนของโจทย์ที่พยายามหลอก และครั้งหน้าจะสังเกตอย่างไร' },
  trap: {
    line: 3, code: 'while n < 10:', habit: null,
    trap: { en: 'C starts at the right place and looks like A, so it is ticked; < 10 drops n = 10.', th: 'C เริ่มถูกที่และดูเหมือน A จึงเผลอติ๊ก C ไปด้วย แต่ < 10 ตัด n = 10 ทิ้ง' },
    rule: { en: 'Check the last value used: < 10 stops at 9, so 21 is never added. A uses <= 10.', th: 'ตรวจค่าสุดท้ายที่ใช้: < 10 หยุดที่ 9 จึงไม่เคยบวก 21 ส่วน A ใช้ <= 10' },
  },
};
