// PY1 L5 (workshop "pocket calculator"): square roots with ** and a running sum. Practice on the expression of POSN camp 1
// test 2568 Q32, the challenge on the four programs of POSN camp 1 test 2569 Q48, shown as printed (our own order) and
// cited; the right program is the one whose real CPython run approximates pi. Right answers in pysteps-keys/posn-py1-l5.json.
import type { PyStepsLesson } from './types.ts';

export const posnPy1L5: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py1-l5', module: 'posn-py-values', order: 5, time: 20, language: 'python',
  title: { en: 'Workshop: the pocket calculator', th: 'เวิร์กช็อป: เครื่องคิดเลขพกพา' },
  story: {
    en: 'Wun builds a pocket calculator that can estimate pi. Every rule from this module is needed to get it right.',
    th: 'วุ่นสร้างเครื่องคิดเลขพกพาที่ประมาณค่าพายได้ ต้องใช้ทุกกฎในบทนี้ถึงจะทำได้ถูก',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'half', points: 0,
      prompt: { en: 'Wun wants the square root of 9. What does this print?', th: 'วุ่นอยากได้รากที่สองของ 9 โปรแกรมนี้พิมพ์อะไร' },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '3.0', th: '3.0' }, note: { en: 'That would need brackets: 9 ** (1/2).', th: 'แบบนั้นต้องมีวงเล็บ: 9 ** (1/2)' } },
        { id: 'b', text: { en: '4.5', th: '4.5' }, note: { en: '** comes before /: 9 ** 1 = 9, then 9 / 2 = 4.5.', th: '** มาก่อน /: 9 ** 1 = 9 แล้ว 9 / 2 = 4.5' } },
        { id: 'c', text: { en: '3', th: '3' }, note: { en: 'A result with / is a float, and there are no brackets here anyway.', th: 'ผลที่มี / เป็นทศนิยม และข้อนี้ไม่มีวงเล็บด้วย' } },
        { id: 'd', text: { en: 'An error', th: 'เกิดข้อผิดพลาด' }, note: { en: 'It runs; it just does not do what Wun wanted.', th: 'โปรแกรมทำงานได้ แค่ไม่ได้ทำสิ่งที่วุ่นต้องการ' } },
      ] },
    },
    {
      id: 'sum', phase: 'learn', program: 'sum', runner: 'sum', points: 2,
      prompt: { en: 'A calculator adds many terms with a loop. Step through it and tick every true sentence.', th: 'เครื่องคิดเลขบวกหลายพจน์ด้วยลูป กดดูทีละบรรทัดแล้วเลือกทุกข้อที่ถูก' },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'Each turn adds 1/k to what s already holds.', th: 'แต่ละรอบเอา 1/k ไปบวกกับค่าที่ s มีอยู่แล้ว' }, note: { en: 'Yes: s = s + 1/k keeps the running total.', th: 'ใช่ s = s + 1/k เก็บผลรวมสะสมไว้' } },
        { id: 'b', text: { en: 's = 1/k would add up the same.', th: 's = 1/k ก็บวกสะสมได้เหมือนกัน' }, note: { en: 's = 1/k replaces s, so only the last term would stay.', th: 's = 1/k แทนที่ค่าเดิม จึงเหลือแค่พจน์สุดท้าย' } },
        { id: 'c', text: { en: 'The loop runs while k <= n, here 3 times.', th: 'ลูปทำงานขณะที่ k <= n ในที่นี้ 3 รอบ' }, note: { en: 'Yes: k is 1, 2, 3, then 4 stops it.', th: 'ใช่ k เป็น 1, 2, 3 แล้วพอเป็น 4 ลูปก็หยุด' } },
        { id: 'd', text: { en: '1/k is a whole number.', th: '1/k เป็นจำนวนเต็ม' }, note: { en: '/ always gives a float: 1/2 is 0.5.', th: '/ ให้ทศนิยมเสมอ: 1/2 ได้ 0.5' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: { en: 'Pick the power for the gap so it prints the square root of 9. Check shows what your pick really prints.', th: 'เลือกเลขชี้กำลังเติมช่องว่างให้พิมพ์รากที่สองของ 9 แล้วกดตรวจคำตอบเพื่อดูว่าที่เลือกพิมพ์อะไรจริง ๆ' },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'plain', text: { en: '1/2', th: '1/2' }, note: { en: 'Without brackets it is (9 ** 1) / 2.', th: 'ถ้าไม่มีวงเล็บจะเป็น (9 ** 1) / 2' } },
        { id: 'two', text: { en: '2', th: '2' }, note: { en: '** 2 squares; the root is ** (1/2).', th: '** 2 คือยกกำลังสอง ส่วนรากคือ ** (1/2)' } },
        { id: 'paren', text: { en: '(1/2)', th: '(1/2)' }, note: { en: 'The brackets make the power one half: the square root.', th: 'วงเล็บทำให้เลขชี้กำลังเป็นครึ่งหนึ่ง คือรากที่สอง' } },
        { id: 'floor', text: { en: '(1//2)', th: '(1//2)' }, note: { en: '1//2 is 0, and 9 ** 0 is 1.', th: '1//2 ได้ 0 และ 9 ** 0 ได้ 1' } },
      ] },
    },
    {
      id: 'q32', phase: 'practise', program: 'q32', points: 3,
      source: { en: 'POSN camp 1 selection test 2568, question 32 (expression as printed).', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2568 ข้อ 32 (นิพจน์ตามที่พิมพ์ในข้อสอบ)' },
      prompt: { en: 'Which x makes the program print True? Check runs it with your x.', th: 'x ค่าใดทำให้โปรแกรมพิมพ์ True กดตรวจคำตอบเพื่อรันด้วย x ที่เลือก' },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'odd', text: { en: '3 (odd, positive)', th: '3 (คี่ บวก)' }, note: { en: 'Both sides are True, and True != True is False.', th: 'ทั้งสองฝั่งเป็น True และ True != True ได้ False' } },
        { id: 'zero', text: { en: '0', th: '0' }, note: { en: 'Both sides are False, and False != False is False.', th: 'ทั้งสองฝั่งเป็น False และ False != False ได้ False' } },
        { id: 'negeven', text: { en: '-4 (even, negative)', th: '-4 (คู่ ลบ)' }, note: { en: '-4 % 2 is 0, so both sides are False.', th: '-4 % 2 ได้ 0 ทั้งสองฝั่งจึงเป็น False' } },
        { id: 'even', text: { en: '4 (even, positive)', th: '4 (คู่ บวก)' }, note: { en: 'x % 2 > 0 is False and x > 0 is True, so they differ: True.', th: 'x % 2 > 0 เป็น False และ x > 0 เป็น True จึงไม่เท่ากัน: True' } },
      ] },
    },
    {
      id: 'roots', phase: 'practise', program: 'roots', points: 3,
      prompt: { en: 'Type every line this program prints, exactly.', th: 'พิมพ์ทุกบรรทัดที่โปรแกรมนี้พิมพ์ออกมา ให้ตรงทุกตัว' },
      ask: { kind: 'console' },
    },
    {
      id: 'challenge', phase: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2569, question 48 (the four programs as printed, in our own order).', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 48 (โปรแกรมทั้งสี่ตามที่พิมพ์ในข้อสอบ เรียงลำดับใหม่)' },
      prompt: { en: 'The challenge. Pi can be estimated from pi = square root of (6 × (1/1² + 1/2² + … + 1/n²)). Which program prints that estimate? Check runs your pick with n = 1000.', th: 'โจทย์ท้าทาย ประมาณค่าพายได้จาก pi = รากที่สองของ (6 × (1/1² + 1/2² + … + 1/n²)) โปรแกรมใดพิมพ์ค่าประมาณนั้น กดตรวจคำตอบเพื่อรันโปรแกรมที่เลือกด้วย n = 1000' },
      ask: { kind: 'choice', mode: 'program', options: [
        { id: 'p1', code: "n=int(input(\"Enter n: \")) \ns =0 \nk =1 \nwhile k <= n: \n     s = s + 1/k**2 \n     k = k+1 \npi  = 6*s**(1/2) \nprint(pi) ", note: { en: "6*s**(1/2) takes the root of s only, then multiplies by 6.", th: "6*s**(1/2) ถอดรากเฉพาะ s แล้วค่อยคูณ 6" } },
        { id: 'p2', code: "n=int(input(\"Enter n: \")) \ns =0 \nk =1 \nwhile k <= n: \n     s = s + 1/k**2 \n     k = k+1 \npi  = (6*s)**1/2 \nprint(pi) ", note: { en: "(6*s)**1/2 is ((6*s)**1) / 2: ** comes before /, so it halves instead of taking the root.", th: "(6*s)**1/2 คือ ((6*s)**1) / 2 เพราะ ** มาก่อน / จึงกลายเป็นหารสองแทนการถอดราก" } },
        { id: 'p3', code: "n=int(input(\"Enter n: \")) \ns =0 \nk =1 \nwhile k <= n: \n     s = s + 1/k**2 \n     k = k+1 \npi  = (6*s)**(1/2) \nprint(pi) ", note: { en: "It adds every term and takes the square root of 6*s with **(1/2).", th: "บวกทุกพจน์ แล้วถอดรากที่สองของ 6*s ด้วย **(1/2)" } },
        { id: 'p4', code: "n=int(input(\"Enter n: \")) \ns =0 \nk =1 \nwhile k <= n: \n     s = 1/k**2 \n     k = k+1 \npi  = (6*s)**1/2 \nprint(pi) ", note: { en: "s = 1/k**2 replaces s each time, so only the last term is kept.", th: "s = 1/k**2 แทนที่ s ทุกรอบ จึงเหลือแค่พจน์สุดท้าย" } },
      ] },
    },
  ],
  hints: [
    { en: 'Check two things in each program: does s keep adding, and does the last line really take a square root?', th: 'ตรวจสองเรื่องในแต่ละโปรแกรม: s บวกสะสมจริงไหม และบรรทัดสุดท้ายถอดรากที่สองจริงไหม',
      math: [
        { en: 'square root of y = y ** (1/2)', th: 'รากที่สองของ y = y ** (1/2)' },
        { en: '** comes before /, so y ** 1/2 = (y ** 1) / 2 = y / 2', th: '** มาก่อน / ดังนั้น y ** 1/2 = (y ** 1) / 2 = y / 2' },
        { en: 'a running total needs s = s + term, not s = term', th: 'ผลรวมสะสมต้องเป็น s = s + พจน์ ไม่ใช่ s = พจน์' },
      ] },
    { en: 'The right program adds every 1/k**2 and takes the root of the whole 6*s.', th: 'โปรแกรมที่ถูกบวก 1/k**2 ทุกพจน์ แล้วถอดรากของ 6*s ทั้งหมด',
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
