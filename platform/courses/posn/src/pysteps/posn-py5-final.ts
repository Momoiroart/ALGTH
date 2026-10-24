// PY5 final: module 5's closing lesson is POSN camp 1 selection test 2568 Q40, its code (spacing as printed) and its 4
// choices as printed (program 'challenge' in posn-py5-final.programs.json). A short guess and one true/false step come
// first, on their own tiny examples (a limit that shrinks per row, smaller numbers), never Q40's values. Recorded with
// CPython; the right answers live in pysteps-keys/posn-py5-final.json.
import type { PyStepsLesson } from './types.ts';

export const posnPy5Final: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py5-final', module: 'posn-py-nested', order: 6, time: 10, language: 'python',
  title: { en: 'Module 5 final challenge', th: 'โจทย์ท้าทายท้ายบทที่ 5' },
  story: {
    en: 'Dawn. Nana counts the stars Pong drew on the log: each row has fewer than the one before. Everything in module 5 comes together: rows, a limit that changes per row, and a row that prints nothing.',
    th: 'รุ่งเช้า นานานับดาวที่ป๋องวาดไว้ในบันทึก แต่ละแถวมีดาวน้อยกว่าแถวก่อนหน้า ทุกอย่างในบทที่ 5 มารวมกันที่นี่ แถว ขีดจำกัดที่เปลี่ยนไปในแต่ละแถว และแถวที่ไม่พิมพ์อะไรเลย',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: { en: 'Have a guess. Being wrong is OK. How many stars show on the screen? Pick 1 card, then press \'Check\'.', th: 'ลองทายดูก่อน ผิดก็ไม่เป็นไร จอจะขึ้นดาวกี่ดวง {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'' },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '3', th: '3' }, note: { en: '3 is the number of rows. Each row prints j stars.', th: '3 คือจำนวนแถว แต่ละแถวพิมพ์ดาว j ดวง' } },
        { id: 'b', text: { en: '5', th: '5' }, note: { en: '3 + 2 leaves out row 2: 2 < 3 is True, so row 2 prints 1 star.', th: '3 + 2 ไม่ได้นับแถว 2 แต่ 2 < 3 เป็น True แถว 2 จึงพิมพ์ดาว 1 ดวง' } },
        { id: 'c', text: { en: '6', th: '6' }, note: { en: 'j = 3 − i: row 0 prints 3, row 1 prints 2, row 2 prints 1. 3 + 2 + 1 = 6.', th: 'j = 3 − i: แถว 0 พิมพ์ 3 ดวง แถว 1 พิมพ์ 2 ดวง แถว 2 พิมพ์ 1 ดวง 3 + 2 + 1 = 6' } },
        { id: 'd', text: { en: '9', th: '9' }, note: { en: '3 rows × 3 stars would need the same limit in every row. Here the limit drops by 1 each row.', th: '3 แถว × 3 ดวง ต้องใช้ขีดจำกัดเท่ากันทุกแถว แต่ในโปรแกรมนี้ขีดจำกัดลดลงแถวละ 1' } },
      ] },
    },
    {
      id: 'learn', phase: 'learn', points: 2,
      prompt: { en: 'Which sentences are true? Tick 2, then press \'Check\'.', th: 'ข้อไหนจริงบ้าง {learner} เลือก 2 ข้อ แล้วกด \'ตรวจคำตอบ\'' },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'With j = k - i and k = 4, row 0 gets the limit 4 and row 3 gets 1.', th: 'เมื่อ j = k - i และ k = 4 แถว 0 ได้ขีดจำกัด 4 และแถว 3 ได้ 1' }, note: { en: '4 − 0 = 4 and 4 − 3 = 1.', th: '4 − 0 = 4 และ 4 − 3 = 1' } },
        { id: 'b', text: { en: 'The outer loop still counts a round when its row prints no star.', th: 'ลูปนอกยังนับเป็น 1 รอบ แม้แถวนั้นไม่พิมพ์ดาวเลย' }, note: { en: 'Row 2 has j = 0, so the inner loop is skipped, but the round still happens.', th: 'แถว 2 มี j = 0 ลูปในจึงถูกข้าม แต่รอบนั้นยังเกิดขึ้น' } },
        { id: 'c', text: { en: 'while j > 0 with j = 3 prints 4 stars, because j goes down to 0.', th: 'while j > 0 เมื่อ j = 3 พิมพ์ดาว 4 ดวง เพราะ j ลดลงไปถึง 0' }, note: { en: '0 > 0 is False, so the loop stops before j = 0 prints: 3, 2, 1.', th: '0 > 0 เป็น False ลูปจึงหยุดก่อนที่ j = 0 จะพิมพ์: 3, 2, 1' } },
        { id: 'd', text: { en: 'With j = k - i, the limit grows by 1 each row.', th: 'เมื่อ j = k - i ขีดจำกัดเพิ่มขึ้นแถวละ 1' }, note: { en: 'i goes up, so k − i goes down: 3, 2, 1.', th: 'i เพิ่มขึ้น k − i จึงลดลง: 3, 2, 1' } },
      ] },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2568, question 40: the code (spacing as printed) and the 4 choices as printed.', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2568 ข้อ 40: โค้ด (เว้นวรรคตามที่พิมพ์) และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ' },
      prompt: { en: 'Challenge from a real POSN paper! Each row prints k − i stars. How many stars show on the screen? Pick 1 card, then press \'Check\'. Stuck? Open \'Hint 1\' below.', th: 'โจทย์ท้าทายจากข้อสอบ สอวน. จริง! แต่ละแถวพิมพ์ดาว k − i ดวง จอจะขึ้นดาวกี่ดวง {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย' },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '6', th: '6' }, note: { en: '6 is the number of rows, i = 0 to 5. Each row prints k − i stars.', th: '6 คือจำนวนแถว i = 0 ถึง 5 แต่ละแถวพิมพ์ดาว k − i ดวง' } },
        { id: 'b', text: { en: '10', th: '10' }, note: { en: '4 + 3 + 2 + 1 = 10 leaves out row 0, which prints 5.', th: '4 + 3 + 2 + 1 = 10 ไม่ได้นับแถว 0 ซึ่งพิมพ์ 5 ดวง' } },
        { id: 'c', text: { en: '15', th: '15' }, note: { en: '5 + 4 + 3 + 2 + 1 + 0 = 15: row 5 has j = 0 and prints nothing.', th: '5 + 4 + 3 + 2 + 1 + 0 = 15 แถว 5 มี j = 0 จึงไม่พิมพ์อะไร' } },
        { id: 'd', text: { en: '21', th: '21' }, note: { en: '6 + 5 + 4 + 3 + 2 + 1 = 21 gives every row one star too many. j = k − i, not k − i + 1.', th: '6 + 5 + 4 + 3 + 2 + 1 = 21 ทำให้ทุกแถวมีดาวเกินมา 1 ดวง แต่ j = k − i ไม่ใช่ k − i + 1' } },
      ] },
    },
  ],
  hints: [
    { en: 'Write how many stars each row prints: row i prints k − i, and the inner loop stops when j reaches 0.', th: 'เขียนว่าแต่ละแถวพิมพ์ดาวกี่ดวง แถว i พิมพ์ k − i ดวง และลูปในหยุดเมื่อ j ลดลงถึง 0',
      math: [{ en: 'row i: j = 5 − i stars, i = 0 … 5', th: 'แถว i: ดาว j = 5 − i ดวง, i = 0 … 5' }] },
    { en: 'Row by row:', th: 'คิดทีละแถว:',
      math: [
        { en: 'row 0: 5, row 1: 4, row 2: 3, row 3: 2, row 4: 1, row 5: 0', th: 'แถว 0: 5, แถว 1: 4, แถว 2: 3, แถว 3: 2, แถว 4: 1, แถว 5: 0' },
        { en: '5 + 4 + 3 + 2 + 1 + 0 = 15. Answer: C (ค)', th: '5 + 4 + 3 + 2 + 1 + 0 = 15 (ข้อ ค)' },
      ] },
  ],
  recap: {
    en: 'When the inner limit depends on the row, write the limit for each row first, then add the rows up. Check the first row and the last row: a row whose limit is 0 prints nothing. The printed stars only confirm it.',
    th: 'เมื่อขีดจำกัดของลูปในขึ้นกับแถว ให้เขียนขีดจำกัดของแต่ละแถวก่อน แล้วค่อยบวกทุกแถว ตรวจแถวแรกและแถวสุดท้าย แถวที่ขีดจำกัดเป็น 0 ไม่พิมพ์อะไร ดาวที่พิมพ์ออกมาเป็นแค่การยืนยัน',
  },
  notePrompt: { en: 'Which part of the question tried to trick you, and how will you spot it next time?', th: 'ส่วนไหนของโจทย์ที่พยายามหลอก และครั้งหน้าจะสังเกตอย่างไร' },
  trap: {
    line: 6, code: '    j = k - i', habit: null,
    trap: { en: 'Counting rows instead of stars, or giving every row one star too many.', th: 'นับจำนวนแถวแทนจำนวนดาว หรือให้ทุกแถวมีดาวเกินมา 1 ดวง' },
    rule: { en: 'Write each row\'s limit first, then add them up. A row with limit 0 prints nothing but still counts as a round.', th: 'เขียนขีดจำกัดของแต่ละแถวก่อน แล้วค่อยบวกกัน แถวที่ขีดจำกัดเป็น 0 ไม่พิมพ์อะไร แต่ยังนับเป็น 1 รอบ' },
  },
};
