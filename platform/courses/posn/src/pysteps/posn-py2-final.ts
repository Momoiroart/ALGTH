// PY2 final: module 2's closing lesson is POSN camp 1 selection test 2569 Q43, its code (spacing as printed) and its 4
// choices as printed (program 'challenge' in posn-py2-final.programs.json). A short guess and one true/false step come first,
// on their own tiny example (k = 5, two separate ifs), never Q43's values. Recorded with CPython; the right answers live in
// pysteps-keys/posn-py2-final.json.
import type { PyStepsLesson } from './types.ts';

export const posnPy2Final: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py2-final', module: 'posn-py-decisions', order: 5, time: 10, language: 'python',
  title: { en: 'Module 2 final challenge', th: 'โจทย์ท้าทายท้ายบทที่ 2' },
  story: {
    en: 'Four separate signposts in a row. Each one is checked on its own, and only one lights up. Everything in module 2 comes together here.',
    th: 'ป้ายสี่ป้ายเรียงกัน แต่ละป้ายตรวจแยกกัน และมีไฟติดเพียงป้ายเดียว ทุกอย่างในบทที่ 2 มารวมกันที่นี่',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'ask', points: 0,
      prompt: { en: 'Guess what shows on the screen.\nYou have a program with two separate ifs, not a chain, and 4 cards.\nYou\'re done when you have picked 1 card. Being wrong is OK.\nPress \'Check\'.\nYou\'ll learn: how two separate ifs run.', th: 'ลองทายดูว่าจอจะขึ้นอะไร\nในหน้านี้มีโค้ดที่มี if สองตัวแยกกัน ไม่ใช่ชุดป้าย if / elif และตัวเลือก 4 ข้อ\nเสร็จเมื่อ{learner}เลือกได้ 1 ข้อ ผิดก็ไม่เป็นไร\nกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: if สองตัวที่แยกกันทำงานอย่างไร' },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: 'X\nY', th: 'X\nY' }, note: { en: 'Two separate ifs: each one is checked. 5 > 1 and 5 > 3 are both True.', th: 'if สองตัวแยกกัน จึงตรวจทั้งคู่ 5 > 1 และ 5 > 3 เป็น True ทั้งคู่' } },
        { id: 'b', text: { en: 'X', th: 'X' }, note: { en: 'X alone is what elif would do. These are two separate ifs, so Python checks the second one too.', th: 'ขึ้น X อย่างเดียวคือสิ่งที่ elif จะทำ แต่นี่คือ if สองตัวแยกกัน Python จึงตรวจตัวที่สองด้วย' } },
        { id: 'c', text: { en: 'Y', th: 'Y' }, note: { en: 'Check the first if too: is its question True or False?', th: 'ตรวจ if ตัวแรกด้วย คำถามของ if ตัวนี้เป็น True หรือ False' } },
        { id: 'd', text: { en: 'Nothing is printed', th: 'ไม่มีอะไรขึ้นบนจอ' }, note: { en: 'Work out each question with k = 5, one if at a time.', th: 'ลองคิดทีละคำถามด้วย k = 5 ทีละ if' } },
      ] },
    },
    {
      id: 'learn', phase: 'learn', points: 2,
      prompt: { en: 'Read the 4 sentences about separate ifs, elif, != and and, then tick the true ones.\nYou have 4 sentences. 2 of them are true.\nYou\'re done when you have ticked 2 sentences.\nPress \'Check\'.\nYou\'ll learn: the rules for separate ifs, elif, != and and.', th: 'อ่านประโยค 4 ข้อเรื่อง if ที่แยกกัน, elif, != และ and แล้วติ๊กข้อที่จริง\nในหน้านี้มีประโยค 4 ข้อ จริงอยู่ 2 ข้อ\nเสร็จเมื่อ{learner}เลือกได้ 2 ข้อ\nกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: กฎของ if ที่แยกกัน, elif, != และ and' },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'Python checks every separate if, even after one of them has printed.', th: 'Python ตรวจ if ที่แยกกันทุกตัว ถึงจะมีตัวหนึ่งทำให้จอขึ้นไปแล้วก็ตาม' }, note: { en: 'True: each if is a sign of its own.', th: 'จริง: if แต่ละตัวเป็นป้ายแยกกัน' } },
        { id: 'b', text: { en: 'With elif, Python stops at the first true branch.', th: 'ถ้าใช้ elif Python จะหยุดที่ทางแรกที่เป็นจริง' }, note: { en: 'True: the rest of the chain is skipped.', th: 'จริง: Python ข้ามป้ายที่เหลือในชุดไป' } },
        { id: 'c', text: { en: '!= means "is equal to".', th: '!= แปลว่า เท่ากับ' }, note: { en: 'Not true: != means "not equal".', th: 'ไม่จริง: != แปลว่า ไม่เท่ากับ' } },
        { id: 'd', text: { en: 'and is True when any part is True.', th: 'and เป็น True เมื่อมีส่วนใดส่วนหนึ่งเป็น True' }, note: { en: 'Not true: with and, every part must be True. Any part is enough only with or.', th: 'ไม่จริง: and ต้องจริงทุกส่วน ส่วนเดียวก็พอเฉพาะ or' } },
      ] },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2569, question 43: the code (spacing as printed) and the 4 choices as printed.', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 43: โค้ด (เว้นวรรคตามที่พิมพ์) และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ' },
      prompt: { en: 'Work out what the program shows, then pick that card.\nYou have a program from a real POSN paper, and 4 cards. It has 4 separate ifs. Check each one on its own, from the top, with the values of A, B and C.\nYou\'re done when you have picked 1 card.\nPress \'Check\'. Stuck? Open \'Hint 1\' below.\nYou\'ll learn: how to work out separate ifs that use and, != and >=.', th: 'คิดว่าโปรแกรมจะขึ้นอะไรบนจอ แล้วเลือกข้อนั้น\nในหน้านี้มีโจทย์ท้าทายจากข้อสอบ สอวน. จริง! และตัวเลือก 4 ข้อ โปรแกรมนี้มี if 4 ตัวแยกกัน ตรวจทีละตัวจากบนลงล่าง ด้วยค่า A, B และ C\nเสร็จเมื่อเลือกได้ 1 ข้อ\n{learner} กด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย\nสิ่งที่จะได้เรียนรู้: คิด if แต่ละตัวที่ใช้ and, != และ >=' },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: 'P', th: 'P' }, note: { en: 'A >= 20 is True (25), but B < 10 is False (B is 12). With and, one False part makes it all False.', th: 'A >= 20 จริง (25) แต่ B < 10 ไม่จริง (B คือ 12) ใช้ and ถ้ามีส่วนหนึ่งเป็น False ทั้งหมดจะเป็น False' } },
        { id: 'b', text: { en: 'Q', th: 'Q' }, note: { en: 'A < 30 is True, but C != 1 asks "is C not 1?". C is 1, so it is False.', th: 'A < 30 จริง แต่ C != 1 ถามว่า C ไม่ใช่ 1 ใช่ไหม C คือ 1 จึงเป็น False' } },
        { id: 'c', text: { en: 'R', th: 'R' }, note: { en: 'B >= 10 is True, but C != 1 is False again (C is 1).', th: 'B >= 10 จริง แต่ C != 1 ไม่จริงอีกเช่นกัน (C คือ 1)' } },
        { id: 'd', text: { en: 'S', th: 'S' }, note: { en: 'Right: 25 >= 10, 12 >= 10 and 1 == 1 are all True. Each if is checked on its own, and only this one passes.', th: 'ถูกต้อง: 25 >= 10, 12 >= 10 และ 1 == 1 จริงทั้งหมด แต่ละ if ตรวจแยกกัน และมีข้อนี้ข้อเดียวที่ผ่าน' } },
      ] },
    },
  ],
  hints: [
    { en: 'Check each if on its own. and needs every part True; != means "not equal".', th: 'ตรวจ if ทีละตัวแยกกัน and ต้องจริงทุกส่วน ส่วน != แปลว่า ไม่เท่ากับ',
      math: [
        { en: 'p and q and r is True only when every part is True', th: 'p and q and r เป็นจริงเมื่อทุกส่วนเป็นจริงเท่านั้น' },
        { en: 'C != 1 is True only when C is not 1', th: 'C != 1 เป็นจริงเมื่อ C ไม่ใช่ 1 เท่านั้น' },
      ] },
    { en: 'A = 25, B = 12, C = 1. Each if, one at a time:', th: 'A = 25, B = 12, C = 1 คิดทีละ if:',
      math: [
        { en: '25 >= 20 True, 12 < 10 False → False: no P', th: '25 >= 20 จริง, 12 < 10 ไม่จริง → False: ไม่ขึ้น P' },
        { en: '25 < 30 True, 1 != 1 False → False: no Q', th: '25 < 30 จริง, 1 != 1 ไม่จริง → False: ไม่ขึ้น Q' },
        { en: '12 >= 10 True, 1 != 1 False → False: no R', th: '12 >= 10 จริง, 1 != 1 ไม่จริง → False: ไม่ขึ้น R' },
        { en: '25 >= 10, 12 >= 10, 1 == 1 all True → prints S', th: '25 >= 10, 12 >= 10, 1 == 1 จริงทั้งหมด → ขึ้น S' },
      ] },
  ],
  recap: {
    en: 'Python checks every separate if; elif stops at the first true one. and needs every part True, or needs one, and != means "not equal". Extra spaces inside a line, like A =   25, never change what the code does; the indent at the start of a line does.',
    th: 'Python ตรวจ if ที่แยกกันทุกตัว ส่วน elif หยุดที่ตัวแรกที่เป็นจริง and ต้องจริงทุกส่วน or จริงส่วนเดียวก็พอ และ != แปลว่า ไม่เท่ากับ ช่องว่างเกินภายในบรรทัด เช่น A =   25 ไม่เปลี่ยนการทำงานของโค้ด แต่การย่อหน้าต้นบรรทัดเปลี่ยนได้',
  },
  notePrompt: { en: 'Which part of the question tried to trick you, and how will you spot it next time?', th: 'ส่วนไหนของโจทย์ที่พยายามหลอก และครั้งหน้าจะสังเกตอย่างไร' },
  trap: {
    line: 7, code: 'if   A<30 and  C!=1:', habit: null,
    trap: { en: 'C != 1 is read like "C is 1", so the Q sign seems to light up.', th: 'อ่าน C != 1 เป็น C คือ 1 เลยดูเหมือนป้าย Q จะติด' },
    rule: { en: '!= means "not equal": with C = 1, C != 1 is False, and one False part makes the whole and False.', th: '!= แปลว่า ไม่เท่ากับ: เมื่อ C = 1 แล้ว C != 1 เป็น False และถ้ามีส่วนหนึ่งเป็น False ทั้ง and จะเป็น False' },
  },
};
