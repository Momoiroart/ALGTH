// PY1 final: module 1's closing lesson is POSN camp 1 selection test 2569 Q29, its code and its 4 choices as printed
// (program 'challenge' in posn-py1-final.programs.json). A short guess and one true/false step come first (pysteps.test:
// every lesson opens with a predict and has a guided step), both on their own tiny examples (4 ** 3 ** 0, 2 ** 3 ** 2), never
// Q29's values; the guess is one L3 did not show. Recorded with CPython; the right answers live in pysteps-keys/posn-py1-final.json.
import type { PyStepsLesson } from './types.ts';

export const posnPy1Final: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py1-final', module: 'posn-py-values', order: 6, time: 10, language: 'python',
  title: { en: 'Module 1 final challenge', th: 'โจทย์ท้าทายท้ายบทที่ 1' },
  story: {
    en: 'Wun found a real question from the POSN camp 1 test. It mixes +, * and **, the way the exam likes to. Everything in module 1 comes together here.',
    th: 'วุ้นเจอโจทย์จริงจากข้อสอบค่าย 1 สอวน. ข้อนี้ผสม +, * และ ** แบบที่ข้อสอบชอบออก ทุกอย่างในบทที่ 1 มารวมกันที่นี่',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', points: 0,
      prompt: { en: 'Have a guess. Being wrong is OK. What does print(4 ** 3 ** 0) show? Pick 1 card, then press \'Check\'.', th: 'ลองทายดูก่อน ผิดก็ไม่เป็นไร print(4 ** 3 ** 0) จะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'' },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '1', th: '1' }, note: { en: 'That is (4 ** 3) ** 0 = 64 ** 0, working from the left. Python works a chain of ** from the right.', th: 'แบบนั้นคิดจากซ้าย: (4 ** 3) ** 0 = 64 ** 0 แต่ Python คิด ** ที่ต่อกันจากขวา' } },
        { id: 'b', text: { en: '4', th: '4' }, note: { en: 'Python works ** from the right: 4 ** (3 ** 0) = 4 ** 1 = 4.', th: 'Python คิด ** จากขวา: 4 ** (3 ** 0) = 4 ** 1 = 4' } },
      ] },
    },
    {
      id: 'learn', phase: 'learn', points: 2,
      prompt: { en: 'Which sentences are true? Tick 2, then press \'Check\'.', th: 'ข้อไหนจริงบ้าง {learner} เลือก 2 ข้อ แล้วกด \'ตรวจคำตอบ\'' },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'In 1 + 5 * 2, Python works out 5 * 2 first, so it gives 11.', th: 'ใน 1 + 5 * 2 Python คิด 5 * 2 ก่อน จึงได้ 11' }, note: { en: 'True: * comes before +, so 1 + 10 = 11.', th: 'จริง: * มาก่อน + จึงได้ 1 + 10 = 11' } },
        { id: 'b', text: { en: '2 ** 3 ** 2 means (2 ** 3) ** 2.', th: '2 ** 3 ** 2 หมายถึง (2 ** 3) ** 2' }, note: { en: 'Not true. Check which ** Python works out first when two sit in a row.', th: 'ไม่จริง ลองเช็กว่าถ้ามี ** สองตัวต่อกัน Python คิดตัวไหนก่อน' } },
        { id: 'c', text: { en: '2 ** 3 ** 2 means 2 ** (3 ** 2).', th: '2 ** 3 ** 2 หมายถึง 2 ** (3 ** 2)' }, note: { en: 'True: the right-hand ** goes first, so 3 ** 2 = 9, then 2 ** 9.', th: 'จริง: Python คิด ** ทางขวาก่อน จึงได้ 3 ** 2 = 9 แล้วค่อย 2 ** 9' } },
        { id: 'd', text: { en: 'In 3 *2 **2 the missing space joins 3 and 2 first, so it means (3 * 2) ** 2.', th: 'ใน 3 *2 **2 การไม่เว้นวรรคทำให้ 3 กับ 2 ติดกันก่อน จึงหมายถึง (3 * 2) ** 2' }, note: { en: 'Not true: spaces never change the order. ** still goes first: 3 * (2 ** 2) = 12.', th: 'ไม่จริง: การเว้นวรรคไม่เปลี่ยนลำดับการคิด ** ยังคิดก่อน: 3 * (2 ** 2) = 12' } },
      ] },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2569, question 29: the code and the 4 choices as printed.', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 29: โค้ดและตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ' },
      prompt: { en: 'Challenge from a real POSN paper! What does print(x) show? Pick 1 card, then press \'Check\'. Stuck? Open \'Hint 1\' below.', th: 'โจทย์ท้าทายจากข้อสอบ สอวน. จริง! print(x) จะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย' },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '258', th: '258' }, note: { en: 'That works ** from the left: (2 ** 2) ** 3 = 64, then 4 × 64 + 2 = 258. A chain of ** starts from the right.', th: 'แบบนั้นคิด ** จากซ้าย: (2 ** 2) ** 3 = 64 แล้ว 4 × 64 + 2 = 258 แต่ ** ที่ต่อกันเริ่มคิดจากขวา' } },
        { id: 'b', text: { en: '1026', th: '1026' }, note: { en: 'Right: 2 ** (2 ** 3) = 2 ** 8 = 256, then 4 × 256 = 1024, then 2 + 1024 = 1026.', th: 'ถูกต้อง: 2 ** (2 ** 3) = 2 ** 8 = 256 แล้ว 4 × 256 = 1024 แล้ว 2 + 1024 = 1026' } },
        { id: 'c', text: { en: '4098', th: '4098' }, note: { en: '4098 needs 2 ** 10. Work the chain of ** from the right and check the power again.', th: '4098 ต้องใช้ 2 ** 10 ลองคิด ** ที่ต่อกันจากขวา แล้วเช็กเลขชี้กำลังอีกครั้ง' } },
        { id: 'd', text: { en: '8194', th: '8194' }, note: { en: '8194 needs 2 ** 11. Work the chain of ** from the right: which power of 2 is it really?', th: '8194 ต้องใช้ 2 ** 11 ลองคิด ** ที่ต่อกันจากขวา ว่าจริง ๆ แล้วเป็น 2 ยกกำลังเท่าไร' } },
      ] },
    },
  ],
  hints: [
    { en: 'Python works ** first, a chain of ** from the right, then *, then +. Spaces do not change this order.', th: 'Python คิด ** ก่อน ถ้า ** ต่อกันให้คิดจากขวา จากนั้น * แล้วจึง + การเว้นวรรคไม่เปลี่ยนลำดับนี้',
      math: [
        { en: 'p ** q ** r = p ** (q ** r)', th: 'p ** q ** r = p ** (q ** r)' },
        { en: 'a + c * (power) = a + (c × power)', th: 'a + c * (เลขยกกำลัง) = a + (c × เลขยกกำลัง)' },
      ] },
    { en: 'The boxes first, then the work, one line each:', th: 'ดูค่าในกล่องก่อน แล้วคิดทีละบรรทัด:',
      math: [
        { en: 'a = 2', th: 'a = 2' },
        { en: 'b = 3', th: 'b = 3' },
        { en: 'c = 4', th: 'c = 4' },
        { en: '2 **a**b = 2 ** (a ** b)', th: '2 **a**b = 2 ** (a ** b)' },
        { en: 'a ** b = 2 ** 3 = 8', th: 'a ** b = 2 ** 3 = 8' },
        { en: '2 ** 8 = 256', th: '2 ** 8 = 256' },
        { en: 'c * 256 = 4 × 256 = 1024', th: 'c * 256 = 4 × 256 = 1024' },
        { en: 'x = a + 1024 = 2 + 1024 = 1026', th: 'x = a + 1024 = 2 + 1024 = 1026' },
        { en: 'print(x) shows 1026', th: 'print(x) ขึ้น 1026' },
      ] },
  ],
  recap: {
    en: 'Python works ** first, and a chain of ** from the right: 2 ** 2 ** 3 = 2 ** 8. Then * and /, then + and -. Spaces only change how code looks, never the order.',
    th: 'Python คิด ** ก่อน และ ** ที่ต่อกันคิดจากขวา: 2 ** 2 ** 3 = 2 ** 8 จากนั้น * กับ / แล้วจึง + กับ - การเว้นวรรคเปลี่ยนแค่หน้าตาของโค้ด ไม่เปลี่ยนลำดับการคิด',
  },
  notePrompt: { en: 'Which part of the question tried to trick you, and how will you spot it next time?', th: 'ส่วนไหนของโจทย์ที่พยายามหลอก และครั้งหน้าจะสังเกตอย่างไร' },
  trap: {
    line: 4, code: 'x = a + c *2 **a**b', habit: null,
    trap: { en: 'c *2 is written close together, and ** seems to go left to right like + and *.', th: 'c *2 เขียนติดกัน และดูเหมือน ** จะคิดจากซ้ายไปขวาเหมือน + กับ *' },
    rule: { en: 'Spaces never change the order. ** goes first, from the right: 2 ** a ** b = 2 ** (a ** b); then *, then +.', th: 'การเว้นวรรคไม่เปลี่ยนลำดับการคิด Python คิด ** ก่อน และคิดจากขวา: 2 ** a ** b = 2 ** (a ** b) จากนั้น * แล้วจึง +' },
  },
};
