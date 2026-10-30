// PY7 final: module 7's closing lesson is POSN camp 1 selection test 2568 Q46, the word code worked without code (the
// question and its 4 choices as printed; it has no program, so the trap card has no line). A short guess and one
// true/false step come first, on their own tiny example (BED), never Q46's words. Recorded with CPython; the right answers
// live in pysteps-keys/posn-py7-final.json.
import type { PyStepsLesson } from './types.ts';

export const posnPy7Final: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py7-final', module: 'posn-py-strings', order: 5, time: 10, language: 'python',
  title: { en: 'Module 7 final challenge', th: 'โจทย์ท้าทายท้ายบทที่ 7' },
  story: {
    en: 'Evening. Nana finds one of Pong\'s secret words and the word it stands for, and tries to crack the rule. Everything in module 7 comes together: letters, their places on the wheel, and a rule that can treat letters differently.',
    th: 'ตอนเย็น นานาเจอคำลับของป๋องกับคำจริงของมัน แล้วลองไขหากฎ ทุกอย่างในบทที่ 7 มารวมกันที่นี่ ตัวอักษร ช่องของตัวอักษรบนวงล้อ และกฎที่เลื่อนตัวอักษรแต่ละแบบไม่เท่ากัน',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: { en: 'Have a guess. Being wrong is OK. E moves 2 places and every other letter moves 1. What shows on the screen? Pick 1 card, then press \'Check\'.', th: 'ลองทายดูก่อน ผิดก็ไม่เป็นไร E เลื่อนไป 2 ช่อง ส่วนตัวอักษรอื่นเลื่อนไป 1 ช่อง จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'' },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: 'CFE', th: 'CFE' }, note: { en: 'Look at the middle letter: E moves 2 places, not 1.', th: 'ดูตัวอักษรตรงกลาง: E เลื่อนไป 2 ช่อง ไม่ใช่ 1 ช่อง' } },
        { id: 'b', text: { en: 'CGE', th: 'CGE' }, note: { en: 'B and D move 1 place, and E moves 2: B to C, E to G, D to E.', th: 'B และ D เลื่อนไป 1 ช่อง ส่วน E เลื่อนไป 2 ช่อง: B เป็น C, E เป็น G, D เป็น E' } },
        { id: 'c', text: { en: 'DGF', th: 'DGF' }, note: { en: 'Only E gets n + 2. The other letters take the else and get n + 1.', th: 'มีแค่ E ที่ได้ n + 2 ตัวอักษรอื่นเข้า else และได้ n + 1' } },
        { id: 'd', text: { en: 'BED', th: 'BED' }, note: { en: 'Every letter moves, so the new word cannot be the same as the old one.', th: 'ตัวอักษรทุกตัวเลื่อน คำใหม่จึงไม่มีทางเหมือนคำเดิม' } },
      ] },
    },
    {
      id: 'learn', phase: 'learn', points: 2,
      prompt: { en: 'Which sentences are true? Tick 2, then press \'Check\'.', th: 'ข้อไหนจริงบ้าง {learner} เลือก 2 ข้อ แล้วกด \'ตรวจคำตอบ\'' },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: '+3 adds 3 to a letter\'s number: A becomes D.', th: '+3 บวก 3 กับเลขของตัวอักษร: A กลายเป็น D' }, note: { en: 'A is 0 and D is 3 on the wheel.', th: 'บนวงล้อ A คือ 0 และ D คือ 3' } },
        { id: 'b', text: { en: 'One letter pair is always enough to find a code\'s rule.', th: 'ตัวอักษรคู่เดียวพอเสมอที่จะหากฎของรหัส' }, note: { en: 'A rule can move some letters more than others, as in the guess. Check every pair.', th: 'กฎอาจเลื่อนตัวอักษรบางตัวมากกว่าตัวอื่น เหมือนในข้อทาย ต้องตรวจทุกคู่' } },
        { id: 'c', text: { en: 'Y moved 3 places goes round the wheel to B.', th: 'Y เลื่อนไป 3 ช่องจะวนรอบวงล้อไปเป็น B' }, note: { en: 'Y, Z, then round to A and B.', th: 'Y, Z แล้ววนไป A และ B' } },
        { id: 'd', text: { en: 'A code turns every letter into the same letter.', th: 'รหัสเปลี่ยนตัวอักษรทุกตัวให้เป็นตัวอักษรเดียวกัน' }, note: { en: 'A code moves each letter along the wheel, so different letters stay different.', th: 'รหัสเลื่อนตัวอักษรแต่ละตัวไปตามวงล้อ ตัวอักษรที่ต่างกันจึงยังต่างกันอยู่' } },
      ] },
    },
    {
      id: 'challenge', phase: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2568, question 46: the question and its 4 choices as printed (it has no code).', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2568 ข้อ 46: โจทย์และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ (ข้อนี้ไม่มีโค้ด)' },
      prompt: { en: 'Challenge from a real POSN paper! If APPLE is coded as DRRNH, what is LEMON coded as with the same rule? Pick 1 card, then press \'Check\'. Stuck? Open \'Hint 1\' below.', th: 'โจทย์ท้าทายจากข้อสอบ สอวน. จริง! ถ้า APPLE เขียนเป็นรหัสได้ DRRNH แล้ว LEMON จะเขียนเป็นรหัสด้วยกฎเดียวกันได้อะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย' },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: 'NHORP', th: 'NHORP' }, note: { en: 'L moves 2, E moves 3, M moves 2, O moves 3 and N moves 2.', th: 'L เลื่อน 2, E เลื่อน 3, M เลื่อน 2, O เลื่อน 3 และ N เลื่อน 2' } },
        { id: 'b', text: { en: 'NHPRP', th: 'NHPRP' }, note: { en: 'Check the M: in APPLE, the letters that are not vowels move 2 places.', th: 'ตรวจ M: ใน APPLE ตัวอักษรที่ไม่ใช่สระเลื่อนไป 2 ช่อง' } },
        { id: 'c', text: { en: 'NHOQM', th: 'NHOQM' }, note: { en: 'Look at the last two letters: every letter moves forward along the wheel.', th: 'ดูตัวอักษรสองตัวสุดท้าย: ตัวอักษรทุกตัวเลื่อนไปข้างหน้าตามวงล้อ' } },
        { id: 'd', text: { en: 'NHNPQ', th: 'NHNPQ' }, note: { en: 'Compare each pair in APPLE and DRRNH: A and E, the vowels, move more than the other letters.', th: 'เทียบทีละคู่ใน APPLE กับ DRRNH: A และ E ซึ่งเป็นสระ เลื่อนมากกว่าตัวอักษรอื่น' } },
      ] },
    },
  ],
  hints: [
    { en: 'Compare APPLE and DRRNH letter by letter. How many places does each letter move?', th: 'เทียบ APPLE กับ DRRNH ทีละตัว ตัวอักษรแต่ละตัวเลื่อนไปกี่ช่อง',
      math: [{ en: 'A → D, P → R, P → R, L → N, E → H', th: 'A → D, P → R, P → R, L → N, E → H' }] },
    { en: 'The vowels (A, E) move 3 places and the other letters move 2. Letter by letter:', th: 'สระ (A, E) เลื่อนไป 3 ช่อง ตัวอักษรอื่นเลื่อนไป 2 ช่อง คิดทีละตัว:',
      math: [
        { en: 'L + 2 → N, E + 3 → H, M + 2 → O', th: 'L + 2 → N, E + 3 → H, M + 2 → O' },
        { en: 'O + 3 → R, N + 2 → P. Answer: A (ก)', th: 'O + 3 → R, N + 2 → P (ข้อ ก)' },
      ] },
  ],
  recap: {
    en: 'To crack a letter code, write the move for every letter pair, not just the first. A rule can move some letters (here the vowels) more than others. Then use the same rule, letter by letter, on the new word.',
    th: 'ถ้าจะไขรหัสตัวอักษร ให้เขียนระยะเลื่อนของตัวอักษรทุกคู่ ไม่ใช่แค่คู่แรก กฎอาจเลื่อนตัวอักษรบางตัว (ในข้อนี้คือสระ) มากกว่าตัวอื่น แล้วใช้กฎเดียวกันกับคำใหม่ทีละตัว',
  },
  notePrompt: { en: 'Which part of the question tried to trick you, and how will you spot it next time?', th: 'ส่วนไหนของโจทย์ที่พยายามหลอก และครั้งหน้าจะสังเกตอย่างไร' },
  trap: {
    line: null, code: 'APPLE → DRRNH', habit: null,
    trap: { en: 'Taking one shift from the first pair and using it for every letter.', th: 'เอาระยะเลื่อนจากคู่แรกไปใช้กับตัวอักษรทุกตัว' },
    rule: { en: 'Check every pair: here the vowels move 3 and the other letters 2.', th: 'ตรวจทุกคู่: ในข้อนี้สระเลื่อน 3 ช่อง ส่วนตัวอักษรอื่นเลื่อน 2 ช่อง' },
  },
};
