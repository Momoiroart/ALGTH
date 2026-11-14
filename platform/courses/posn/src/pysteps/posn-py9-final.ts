// PY9 final: module 9's closing lesson is POSN camp 1 Bangkok end-of-camp test 2567 task 5, the card check digit (its rule
// and its second sample input; the Python, the wording and the 4 choices are ours). A short guess and one true/false step
// come first, on their own tiny examples (digit_sum(18), the sum 62), never the task's card. Recorded with CPython; the
// right answers live in pysteps-keys/posn-py9-final.json.
import type { PyStepsLesson } from './types.ts';

export const posnPy9Final: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py9-final', module: 'posn-py-functions', order: 5, time: 10, language: 'python',
  title: { en: 'Module 9 final challenge', th: 'โจทย์ท้าทายท้ายบทที่ 9' },
  story: {
    en: 'Evening. A customer pays with a card, and Nana wants to check that its number is not mistyped. Everything in module 9 comes together: a def that hands back a value, a def that calls another def, and a running total.',
    th: 'ตอนเย็น ลูกค้าจ่ายเงินด้วยบัตร นานาอยากตรวจว่าเลขบัตรไม่ได้พิมพ์ผิด ทุกอย่างในบทที่ 9 มารวมกันที่นี่ def ที่ส่งค่ากลับ def ที่เรียก def อีกตัว และผลรวมสะสม',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: { en: 'Have a guess. Being wrong is OK. digit_sum adds the tens digit and the ones digit of a number. What shows on the screen? Pick 1 card, then press \'Check\'.', th: 'ลองทายดูก่อน ผิดก็ไม่เป็นไร digit_sum บวกเลขหลักสิบกับเลขหลักหน่วยของตัวเลข จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'' },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '8 7', th: '8 7' }, note: { en: '18 // 10 is 1 and 18 % 10 is 8, and the def adds them.', th: '18 // 10 คือ 1 และ 18 % 10 คือ 8 แล้ว def บวกสองค่านี้' } },
        { id: 'b', text: { en: '9 7', th: '9 7' }, note: { en: '1 + 8 is 9, and 7 has no tens digit, so 0 + 7 is 7.', th: '1 + 8 เป็น 9 และ 7 ไม่มีหลักสิบ 0 + 7 จึงเป็น 7' } },
        { id: 'c', text: { en: '18 7', th: '18 7' }, note: { en: 'The def splits 18 into its two digits before it adds.', th: 'def แยก 18 เป็นเลข 2 หลักก่อนบวก' } },
        { id: 'd', text: { en: '9 0', th: '9 0' }, note: { en: '7 % 10 is the ones digit of 7, which is not 0.', th: '7 % 10 คือเลขหลักหน่วยของ 7 ซึ่งไม่ใช่ 0' } },
      ] },
    },
    {
      id: 'learn', phase: 'learn', points: 2,
      prompt: { en: 'A card number\'s last digit is a check digit, worked out from the other digits. Which sentences are true? Tick 2, then press \'Check\'.', th: 'เลขตัวสุดท้ายของเลขบัตรเป็นเลขตรวจสอบ ซึ่งคิดจากเลขตัวอื่น ข้อไหนจริงบ้าง {learner} เลือก 2 ข้อ แล้วกด \'ตรวจคำตอบ\'' },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'If the sum is 62, then (10 - 62 % 10) % 10 is 8.', th: 'ถ้าผลรวมเป็น 62 แล้ว (10 - 62 % 10) % 10 เป็น 8' }, note: { en: '62 % 10 is 2, 10 - 2 is 8, and 8 % 10 is 8.', th: '62 % 10 คือ 2, 10 - 2 คือ 8 และ 8 % 10 คือ 8' } },
        { id: 'b', text: { en: 'The check digit is added into the sum too.', th: 'เลขตรวจสอบก็ถูกบวกเข้าไปในผลรวมด้วย' }, note: { en: 'The last digit is taken off first. The sum uses only the other digits.', th: 'ตัดเลขตัวสุดท้ายออกก่อน ผลรวมใช้แค่เลขตัวอื่น' } },
        { id: 'c', text: { en: 'Every digit is doubled.', th: 'เลขทุกตัวถูกคูณ 2' }, note: { en: 'Only every second digit, counting from the right, is doubled.', th: 'คูณ 2 แค่ตัวเว้นตัว โดยนับจากทางขวา' } },
        { id: 'd', text: { en: 'A doubled 9 is 18, and 1 + 8 is 9, so it counts as 9.', th: '9 คูณ 2 ได้ 18 และ 1 + 8 เป็น 9 จึงนับเป็น 9' }, note: { en: 'A two-digit number counts as the sum of its digits.', th: 'ตัวเลข 2 หลักนับเป็นผลบวกของเลขแต่ละหลัก' } },
      ] },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 Bangkok end-of-camp test 2567, task 5: the task\'s rule and its second sample input; the Python, the wording here and the 4 choices are ours.', th: 'ข้อสอบปลายค่าย 1 สอวน. ศูนย์กรุงเทพฯ 2567 ข้อ 5: กฎของโจทย์และข้อมูลตัวอย่างชุดที่ 2 ส่วนโค้ด Python คำอธิบายในข้อนี้ และตัวเลือกทั้ง 4 ข้อเป็นของเรา' },
      prompt: { en: 'Challenge from a real POSN task! total takes the first 15 digits from right to left, doubles every second one (starting with the first), and adds them, using digit_sum for each doubled digit. We enter the card 5647373649364392. What shows on the screen? Pick 1 card, then press \'Check\'. Stuck? Open \'Hint 1\' below.', th: 'โจทย์ท้าทายจากโจทย์ สอวน. จริง! total เอาเลข 15 ตัวแรกมาไล่จากขวาไปซ้าย คูณ 2 ตัวเว้นตัว (เริ่มจากตัวแรก) แล้วบวกกัน โดยใช้ digit_sum กับเลขที่คูณ 2 แล้วทุกตัว เราป้อนบัตร 5647373649364392 จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย' },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '114 6', th: '114 6' }, note: { en: 'Line 9 uses digit_sum, so a doubled 9 counts as 1 + 8, not 18.', th: 'บรรทัด 9 ใช้ digit_sum เลข 9 ที่คูณ 2 จึงนับเป็น 1 + 8 ไม่ใช่ 18' } },
        { id: 'b', text: { en: '69 1', th: '69 1' }, note: { en: 'i starts at 0, and 0 % 2 == 0, so the first digit from the right is doubled.', th: 'i เริ่มที่ 0 และ 0 % 2 == 0 เลขตัวแรกจากทางขวาจึงถูกคูณ 2' } },
        { id: 'c', text: { en: '96 4', th: '96 4' }, note: { en: 'The doubled digits give 52 and the others 44, so s is 96, and (10 - 6) % 10 is 4.', th: 'เลขที่คูณ 2 รวมได้ 52 ส่วนเลขที่เหลือรวมได้ 44 s จึงเป็น 96 และ (10 - 6) % 10 เป็น 4' } },
        { id: 'd', text: { en: '96 6', th: '96 6' }, note: { en: 'The check digit is 10 take away s % 10, then % 10 again.', th: 'เลขตรวจสอบคือ 10 ลบด้วย s % 10 แล้ว % 10 อีกครั้ง' } },
      ] },
    },
  ],
  hints: [
    { en: 'Write the first 15 digits from right to left. card[14] is the 15th digit, so it comes first.', th: 'เขียนเลข 15 ตัวแรกจากขวาไปซ้าย card[14] คือเลขตัวที่ 15 จึงมาก่อน',
      math: [{ en: '9 3 4 6 3 9 4 6 3 7 3 7 4 6 5', th: '9 3 4 6 3 9 4 6 3 7 3 7 4 6 5' }] },
    { en: 'Places 0, 2, 4 and so on are doubled, then go through digit_sum:', th: 'ช่อง 0, 2, 4 และต่อไปถูกคูณ 2 แล้วผ่าน digit_sum:',
      math: [
        { en: 'Doubled: 9 + 8 + 6 + 8 + 6 + 6 + 8 + 1 = 52', th: 'คูณ 2: 9 + 8 + 6 + 8 + 6 + 6 + 8 + 1 = 52' },
        { en: 'Not doubled: 3 + 6 + 9 + 6 + 7 + 7 + 6 = 44', th: 'ไม่คูณ 2: 3 + 6 + 9 + 6 + 7 + 7 + 6 = 44' },
        { en: 's = 96, (10 - 96 % 10) % 10 = 4. Answer: C (ค)', th: 's = 96, (10 - 96 % 10) % 10 = 4 (ข้อ ค)' },
      ] },
  ],
  recap: {
    en: 'Split a big task into small defs: digit_sum does one small job, and total calls it each time it needs it. Read the rule slowly: which digits are doubled, what happens to a two-digit result, and which digit is left out. The card in the task ends in 2, not 4, so it is not a valid card.',
    th: 'แบ่งงานใหญ่เป็น def เล็ก ๆ digit_sum ทำงานเล็กงานเดียว และ total เรียกใช้มันทุกครั้งที่ต้องการ อ่านกฎช้า ๆ ว่าเลขไหนถูกคูณ 2 ผลที่เป็นเลข 2 หลักต้องทำอย่างไร และเลขตัวไหนถูกตัดออก บัตรในโจทย์ลงท้ายด้วย 2 ไม่ใช่ 4 จึงไม่ใช่บัตรที่ถูกต้อง',
  },
  notePrompt: { en: 'Which part of the rule tried to trick you, and how will you spot it next time?', th: 'ส่วนไหนของกฎที่พยายามหลอก และครั้งหน้าจะสังเกตอย่างไร' },
  trap: {
    line: 9, code: '            d = digit_sum(d * 2)', habit: null,
    trap: { en: 'Adding a doubled digit like 18 as 18.', th: 'บวกเลขที่คูณ 2 แล้ว เช่น 18 เข้าไปเป็น 18' },
    rule: { en: 'After doubling, a two-digit number counts as the sum of its digits.', th: 'หลังคูณ 2 ตัวเลข 2 หลักนับเป็นผลบวกของเลขแต่ละหลัก' },
  },
};
