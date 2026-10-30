// PY10 L3: follow the steps (module 10, think like an algorithm; my 24 Oct PY-R START). A guess on our own tiny program,
// then POSN camp 1 selection test 2568 Q53 and Q54: the steps as printed in words, written here in Python (the input the
// question gives is set in the code), and their 4 choices as printed. Recorded with CPython; the right answers live in
// pysteps-keys/posn-py10-l3.json.
import type { PyStepsLesson } from './types.ts';

export const posnPy10L3: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py10-l3', module: 'posn-py-reasoning', order: 1003, time: 15, language: 'python',
  title: { en: 'Follow the steps', th: 'ทำตามขั้นตอน' },
  story: {
    en: 'Pong finds a recipe written as numbered steps: repeat this, add that, print the result. POSN papers write algorithms the same way, in words. Here each one is written in Python, so you can follow it line by line.',
    th: 'ป๋องเจอสูตรที่เขียนเป็นขั้นตอนมีเลขกำกับ: ทำซ้ำอันนี้ บวกอันนั้น แล้วพิมพ์ผลลัพธ์ ข้อสอบ สอวน. ก็เขียนขั้นตอนวิธีแบบนี้ด้วยคำพูด ที่นี่เขียนแต่ละข้อเป็น Python ให้ไล่ตามได้ทีละบรรทัด',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: {
        en: 'Have a guess. Being wrong is OK. The loop adds up the marks, then the last line divides. What shows on the screen? Pick 1, then press \'Check\'.',
        th: 'ลองทายดูก่อน ผิดก็ไม่เป็นไร ลูปบวกคะแนนทั้งหมด แล้วบรรทัดสุดท้ายหาร จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '6', th: '6' }, note: { en: 'In Python, / always gives a number with a decimal point.', th: 'ใน Python เครื่องหมาย / ให้ตัวเลขที่มีจุดทศนิยมเสมอ' } },
        { id: 'b', text: { en: '6.0', th: '6.0' }, note: { en: 'The total is 18 and there are 3 marks. / always gives a decimal point.', th: 'ผลรวมคือ 18 และมีคะแนน 3 ตัว เครื่องหมาย / ให้จุดทศนิยมเสมอ' } },
        { id: 'c', text: { en: '18', th: '18' }, note: { en: 'total is the sum, and the last line divides it by how many marks there are.', th: 'total คือผลรวม และบรรทัดสุดท้ายหารมันด้วยจำนวนคะแนน' } },
        { id: 'd', text: { en: '3', th: '3' }, note: { en: 'len(marks) is how many marks there are. The program prints the total divided by it.', th: 'len(marks) คือจำนวนคะแนน โปรแกรมพิมพ์ผลรวมที่หารด้วยค่านี้' } },
      ] },
    },
    {
      id: 'learn', phase: 'learn', points: 2,
      prompt: { en: 'Which sentences are true? Tick 2, then press \'Check\'.', th: 'ข้อไหนจริงบ้าง {learner} เลือก 2 ข้อ แล้วกด \'ตรวจคำตอบ\'' },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: '"Repeat with i from 1 to N" runs the steps N times.', th: '"ทำซ้ำโดยให้ i เริ่มตั้งแต่ 1 ถึง N" ทำขั้นตอนนั้น N รอบ' }, note: { en: 'i takes the values 1, 2, …, N: that is N rounds. range(N) also gives N rounds.', th: 'i มีค่า 1, 2, …, N คือ N รอบ range(N) ก็ให้ N รอบเช่นกัน' } },
        { id: 'b', text: { en: 'In the printed steps, "the value at place 1" is data[1] in Python.', th: 'ในขั้นตอนที่พิมพ์ "ค่าข้อมูล ณ ตำแหน่งที่ 1" คือ data[1] ใน Python' }, note: { en: 'The steps count places from 1, but Python counts from 0, so place 1 is data[0].', th: 'ขั้นตอนนับตำแหน่งจาก 1 แต่ Python นับจาก 0 ตำแหน่งที่ 1 จึงเป็น data[0]' } },
        { id: 'c', text: { en: 'The step "let C be C + 1" adds 1 to C.', th: 'ขั้นตอน "ให้ C มีค่าเท่ากับ C + 1" เพิ่มค่า C ขึ้น 1' }, note: { en: 'It is C = C + 1 in Python.', th: 'ใน Python คือ C = C + 1' } },
        { id: 'd', text: { en: 'Steps written in words can never be turned into a program.', th: 'ขั้นตอนที่เขียนด้วยคำพูดไม่มีทางเขียนเป็นโปรแกรมได้' }, note: { en: 'Each step becomes a line or two of code, as in this lesson.', th: 'แต่ละขั้นตอนกลายเป็นโค้ด 1-2 บรรทัด เหมือนในบทนี้' } },
      ] },
    },
    {
      id: 'practise', phase: 'practise', program: 'practise', points: 2,
      source: { en: 'POSN camp 1 selection test 2568, question 53: the steps as printed in words, written here in Python, and the 4 choices as printed.', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2568 ข้อ 53: ขั้นตอนตามที่พิมพ์เป็นคำพูด เขียนเป็น Python ที่นี่ และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ' },
      prompt: {
        en: 'A question from a real POSN paper. The first loop adds the data into S, M is the mean, and the second loop counts the values above M in C. What shows on the screen? Pick 1, then press \'Check\'.',
        th: 'โจทย์จากข้อสอบ สอวน. จริง ลูปแรกบวกข้อมูลเก็บไว้ใน S, M คือค่าเฉลี่ย และลูปที่สองนับค่าที่มากกว่า M เก็บไว้ใน C จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '1', th: '1' }, note: { en: 'C counts every value above M, not only the biggest one.', th: 'C นับทุกค่าที่มากกว่า M ไม่ใช่แค่ค่าที่มากที่สุด' } },
        { id: 'b', text: { en: '2', th: '2' }, note: { en: 'Work out M first: S / N with all 5 values. Then check each value against it.', th: 'หา M ก่อน: S / N จากค่าทั้ง 5 ตัว แล้วเทียบแต่ละค่ากับ M' } },
        { id: 'c', text: { en: '3', th: '3' }, note: { en: 'S is 40, so M is 8.0, and 10, 9 and 11 are above it.', th: 'S คือ 40, M จึงเป็น 8.0 และ 10, 9 กับ 11 มากกว่า M' } },
        { id: 'd', text: { en: '4', th: '4' }, note: { en: '> means strictly greater. Recheck M, the total divided by 5.', th: '> แปลว่ามากกว่าเท่านั้น ตรวจ M ใหม่ ซึ่งคือผลรวมหารด้วย 5' } },
      ] },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2568, question 54: the steps as printed in words, written here in Python (the input the question gives is set in the code), and the 4 choices as printed.', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2568 ข้อ 54: ขั้นตอนตามที่พิมพ์เป็นคำพูด เขียนเป็น Python ที่นี่ (ข้อมูลเข้าที่โจทย์กำหนดใส่ไว้ในโค้ด) และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ' },
      prompt: {
        en: 'Challenge from a real POSN paper! Each round changes every digit: an odd digit d becomes 9 − d, and an even digit d becomes 1 + d. The string is 1234567890 and n = 99. What does the string look like after the 99 rounds? Pick 1, then press \'Check\'. Stuck? Open \'Hint 1\' below.',
        th: 'โจทย์ท้าทายจากข้อสอบ สอวน. จริง! แต่ละรอบแทนค่าเลขโดดทุกตัว: เลขคี่ d แทนด้วย 9 − d และเลขคู่ d แทนด้วย 1 + d ป้อนสตริง 1234567890 และ n = 99 หลังทำงานครบ 99 รอบ สตริงผลลัพธ์ตรงกับข้อใด {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '0725436189', th: '0725436189' }, note: { en: 'Every digit is back where it started after 4 rounds, so 99 rounds act like 3.', th: 'เลขโดดทุกตัวกลับมาเป็นค่าเดิมหลัง 4 รอบ 99 รอบจึงเหมือน 3 รอบ' } },
        { id: 'b', text: { en: '1234567890', th: '1234567890' }, note: { en: 'A digit only comes back to itself after a whole number of turns of its cycle. Does 99 fit?', th: 'เลขโดดกลับมาเป็นค่าเดิมก็ต่อเมื่อวนครบรอบพอดี 99 รอบลงตัวไหม' } },
        { id: 'c', text: { en: '8365472901', th: '8365472901' }, note: { en: 'That is the string after the first round. Follow each digit further.', th: 'นั่นคือสตริงหลังรอบแรก ไล่เลขโดดแต่ละตัวต่อไปอีก' } },
        { id: 'd', text: { en: '9674523018', th: '9674523018' }, note: { en: 'That is the string after 2 rounds. 99 rounds go further round the cycle.', th: 'นั่นคือสตริงหลัง 2 รอบ 99 รอบวนไปไกลกว่านั้น' } },
      ] },
    },
  ],
  hints: [
    { en: 'Follow one digit for a few rounds. It comes back to where it started.', th: 'ไล่เลขโดดตัวเดียวสัก 2-3 รอบ มันจะวนกลับมาที่ค่าเดิม',
      math: [{ en: '1 → 8 → 9 → 0 → 1 · 2 → 3 → 6 → 7 → 2 · 4 → 5 → 4', th: '1 → 8 → 9 → 0 → 1 · 2 → 3 → 6 → 7 → 2 · 4 → 5 → 4' }] },
    { en: 'Every digit is back after 4 rounds, so only the rounds left over count:', th: 'เลขโดดทุกตัวกลับมาที่เดิมหลัง 4 รอบ จึงนับแค่รอบที่เหลือ:',
      math: [
        { en: '99 = 4 × 24 + 3, so 99 rounds act like 3 rounds', th: '99 = 4 × 24 + 3 ดังนั้น 99 รอบเหมือน 3 รอบ' },
        { en: '1234567890 → 8365472901 → 9674523018 → 0725436189. Answer: A (ก)', th: '1234567890 → 8365472901 → 9674523018 → 0725436189 (ข้อ ก)' },
      ] },
  ],
  recap: {
    en: 'Steps in words turn into code one step at a time: "repeat for i from 1 to N" is a loop, and "let C be C + 1" is C = C + 1. When a question asks for many rounds, do not work them all out: find when the values come back, then count only the rounds left over.',
    th: 'ขั้นตอนที่เป็นคำพูดแปลงเป็นโค้ดได้ทีละขั้น: "ทำซ้ำโดยให้ i ตั้งแต่ 1 ถึง N" คือลูป และ "ให้ C มีค่าเท่ากับ C + 1" คือ C = C + 1 ถ้าโจทย์ให้ทำหลายรอบมาก ไม่ต้องทำทุกรอบ ให้หาว่าค่าวนกลับมาเมื่อไร แล้วนับแค่รอบที่เหลือ',
  },
  notePrompt: { en: 'How did you find out that you did not need to work out all 99 rounds?', th: 'รู้ได้อย่างไรว่าไม่ต้องทำครบทั้ง 99 รอบ' },
  trap: {
    line: 3, code: 'for r in range(n):', habit: null,
    trap: { en: 'Working out 99 rounds by hand, or stopping after one or two.', th: 'ทำ 99 รอบด้วยมือ หรือหยุดหลังทำไป 1-2 รอบ' },
    rule: { en: 'Find the cycle: every digit is back after 4 rounds, so 99 rounds act like 99 % 4 = 3.', th: 'หาการวนซ้ำ: เลขโดดทุกตัวกลับมาที่เดิมหลัง 4 รอบ 99 รอบจึงเหมือน 99 % 4 = 3 รอบ' },
  },
};
