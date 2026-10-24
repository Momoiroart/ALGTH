// PY6 final: module 6's closing lesson is POSN camp 1 selection test 2569 Q44, its code (spacing as printed) and its 4
// choices as printed (program 'challenge' in posn-py6-final.programs.json). A short guess and one true/false step come
// first, on their own tiny examples (a 3-cell list, two equal cells), never Q44's values. Recorded with CPython; the
// right answers live in pysteps-keys/posn-py6-final.json.
import type { PyStepsLesson } from './types.ts';

export const posnPy6Final: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py6-final', module: 'posn-py-lists', order: 7, time: 10, language: 'python',
  title: { en: 'Module 6 final challenge', th: 'โจทย์ท้าทายท้ายบทที่ 6' },
  story: {
    en: 'Evening. Nana reads Pong\'s list of jump heights and counts, for every jump, the later jumps that went higher. Everything in module 6 comes together: cells, indexes, and two loops over one list.',
    th: 'ตอนเย็น นานาอ่านลิสต์ความสูงของการกระโดดของป๋อง แล้วนับว่าการกระโดดแต่ละครั้ง มีครั้งหลัง ๆ กี่ครั้งที่กระโดดได้สูงกว่า ทุกอย่างในบทที่ 6 มารวมกันที่นี่ ช่อง เลขตำแหน่ง และลูปสองชั้นบนลิสต์เดียว',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: { en: 'Have a guess. Being wrong is OK. j is always a later cell than i. What shows on the screen? Pick 1 card, then press \'Check\'.', th: 'ลองทายดูก่อน ผิดก็ไม่เป็นไร j เป็นช่องที่อยู่หลัง i เสมอ จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'' },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '0', th: '0' }, note: { en: 'Look at the last two cells: the later one is bigger.', th: 'ดูสองช่องสุดท้าย: ช่องที่อยู่หลังมีค่ามากกว่า' } },
        { id: 'b', text: { en: '1', th: '1' }, note: { en: 'The pairs are (3, 1), (3, 2) and (1, 2). Only in (1, 2) is the later cell bigger.', th: 'คู่ทั้งหมดคือ (3, 1), (3, 2) และ (1, 2) มีแค่คู่ (1, 2) ที่ช่องหลังมีค่ามากกว่า' } },
        { id: 'c', text: { en: '2', th: '2' }, note: { en: '3 is the biggest cell, so no later cell beats it.', th: '3 เป็นช่องที่มีค่ามากที่สุด จึงไม่มีช่องหลังไหนชนะมันได้' } },
        { id: 'd', text: { en: '3', th: '3' }, note: { en: '3 is the number of pairs. count grows only when the later cell is bigger.', th: '3 คือจำนวนคู่ count เพิ่มขึ้นเฉพาะเมื่อช่องหลังมีค่ามากกว่า' } },
      ] },
    },
    {
      id: 'learn', phase: 'learn', points: 2,
      prompt: { en: 'Which sentences are true? Tick 2, then press \'Check\'.', th: 'ข้อไหนจริงบ้าง {learner} เลือก 2 ข้อ แล้วกด \'ตรวจคำตอบ\'' },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'With j = n - 1 and while j >= i, j visits every cell from the last one down to cell i.', th: 'เมื่อ j = n - 1 และ while j >= i ค่า j จะไล่ทุกช่องตั้งแต่ช่องสุดท้ายลงมาจนถึงช่อง i' }, note: { en: 'j starts at the last index and goes down by 1 until j >= i is False.', th: 'j เริ่มที่เลขตำแหน่งสุดท้าย แล้วลดลงทีละ 1 จนกว่า j >= i จะเป็น False' } },
        { id: 'b', text: { en: 'Two equal cells, like 3 and 3, add 1 to count when the test is data[j] > data[i].', th: 'สองช่องที่มีค่าเท่ากัน เช่น 3 กับ 3 ทำให้ count เพิ่ม 1 เมื่อเงื่อนไขคือ data[j] > data[i]' }, note: { en: '> needs a strictly bigger value: 3 > 3 is False.', th: '> ต้องมากกว่าจริง ๆ: 3 > 3 เป็น False' } },
        { id: 'c', text: { en: 'When j = i, a cell is compared with itself and never adds to count.', th: 'เมื่อ j = i ช่องหนึ่งจะถูกเทียบกับตัวเอง และไม่ทำให้ count เพิ่มเลย' }, note: { en: 'data[i] > data[i] is always False.', th: 'data[i] > data[i] เป็น False เสมอ' } },
        { id: 'd', text: { en: 'The extra spaces in if   data[j] > data [i] : change the result.', th: 'ช่องว่างที่เกินมาใน if   data[j] > data [i] : ทำให้ผลลัพธ์เปลี่ยน' }, note: { en: 'Spaces inside a line do not matter to Python. Only the spaces at the start of a line (the indent) do.', th: 'ช่องว่างกลางบรรทัดไม่มีผลกับ Python มีแค่ช่องว่างต้นบรรทัด (การย่อหน้า) ที่มีผล' } },
      ] },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2569, question 44: the code (spacing as printed) and the 4 choices as printed.', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 44: โค้ด (เว้นวรรคตามที่พิมพ์) และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ' },
      prompt: { en: 'Challenge from a real POSN paper! For every cell i, count the cells from the end down to i that are bigger than data[i]. What shows on the screen? Pick 1 card, then press \'Check\'. Stuck? Open \'Hint 1\' below.', th: 'โจทย์ท้าทายจากข้อสอบ สอวน. จริง! สำหรับทุกช่อง i ให้นับช่องตั้งแต่ท้ายลิสต์ลงมาจนถึง i ที่มีค่ามากกว่า data[i] จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย' },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '15', th: '15' }, note: { en: 'Count again for i = 1: every later cell is bigger than 1.', th: 'ลองนับใหม่ที่ i = 1: ทุกช่องที่อยู่หลังมีค่ามากกว่า 1' } },
        { id: 'b', text: { en: '16', th: '16' }, note: { en: '3 + 6 + 3 + 1 + 1 + 1 + 1 + 0 = 16.', th: '3 + 6 + 3 + 1 + 1 + 1 + 1 + 0 = 16' } },
        { id: 'c', text: { en: '17', th: '17' }, note: { en: 'Equal cells do not count: 4 > 4 is False, so the two 4s add nothing.', th: 'ช่องที่เท่ากันไม่นับ: 4 > 4 เป็น False เลข 4 สองตัวจึงไม่ทำให้นับเพิ่ม' } },
        { id: 'd', text: { en: '18', th: '18' }, note: { en: 'Count only the cells that are bigger than data[i]. A smaller cell adds nothing.', th: 'นับเฉพาะช่องที่มีค่ามากกว่า data[i] ช่องที่น้อยกว่าไม่ทำให้นับเพิ่ม' } },
      ] },
    },
  ],
  hints: [
    { en: 'Take the cells one by one. For each data[i], count the cells from i to the end that are bigger than it.', th: 'ไล่ทีละช่อง สำหรับ data[i] แต่ละตัว ให้นับช่องตั้งแต่ i ไปจนท้ายลิสต์ที่มีค่ามากกว่ามัน',
      math: [{ en: 'data = [5, 1, 4, 8, 6, 4, 2, 9]', th: 'data = [5, 1, 4, 8, 6, 4, 2, 9]' }] },
    { en: 'Cell by cell (the bigger cells in brackets):', th: 'คิดทีละช่อง (ช่องที่มากกว่าอยู่ในวงเล็บ):',
      math: [
        { en: 'i = 0, 5: 3 (8, 6, 9); i = 1, 1: 6 (all the later cells); i = 2, 4: 3 (8, 6, 9)', th: 'i = 0, 5: 3 (8, 6, 9); i = 1, 1: 6 (ทุกช่องที่อยู่หลัง); i = 2, 4: 3 (8, 6, 9)' },
        { en: 'i = 3 to 6: 1 each (9); i = 7, 9: 0', th: 'i = 3 ถึง 6: ช่องละ 1 (9); i = 7, 9: 0' },
        { en: '3 + 6 + 3 + 1 + 1 + 1 + 1 + 0 = 16. Answer: B (ข)', th: '3 + 6 + 3 + 1 + 1 + 1 + 1 + 0 = 16 (ข้อ ข)' },
      ] },
  ],
  recap: {
    en: 'Two loops over one list compare cells in pairs. Check where j starts and stops: when j can equal i, a cell meets itself, and > never counts it. > also skips equal cells. Write the count for each i, then add them up.',
    th: 'ลูปสองชั้นบนลิสต์เดียวใช้เทียบช่องเป็นคู่ ๆ ตรวจว่า j เริ่มและหยุดที่ไหน ถ้า j เท่ากับ i ได้ ช่องจะเจอตัวเอง และ > ไม่นับคู่นั้นเลย > ยังข้ามช่องที่มีค่าเท่ากันด้วย เขียนจำนวนของแต่ละ i แล้วค่อยบวกกัน',
  },
  notePrompt: { en: 'Which part of the question tried to trick you, and how will you spot it next time?', th: 'ส่วนไหนของโจทย์ที่พยายามหลอก และครั้งหน้าจะสังเกตอย่างไร' },
  trap: {
    line: 8, code: '           if   data[j] > data [i] :', habit: null,
    trap: { en: 'Counting equal cells, or counting a cell against itself when j = i.', th: 'นับช่องที่มีค่าเท่ากัน หรือนับช่องที่เทียบกับตัวเองเมื่อ j = i' },
    rule: { en: '> needs a strictly bigger value. Write the count for each i, then add them up.', th: '> ต้องมากกว่าจริง ๆ เขียนจำนวนของแต่ละ i แล้วค่อยบวกกัน' },
  },
};
