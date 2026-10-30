// PY10 L1: rules and conditions (module 10, think like an algorithm; my 24 Oct PY-R START). A guess on our own tiny
// program (recorded with CPython), then POSN camp 1 selection test 2568 Q47 and 2569 Q56, the questions and their 4
// choices as printed (no code). The right answers live in pysteps-keys/posn-py10-l1.json.
import type { PyStepsLesson } from './types.ts';

export const posnPy10L1: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py10-l1', module: 'posn-py-reasoning', order: 1001, time: 15, language: 'python',
  title: { en: 'Rules and conditions', th: 'กฎและเงื่อนไข' },
  story: {
    en: 'Nana helps at the fun fair gate. Every ride has rules, and each rule joins two checks with and. Many POSN questions are rules like these, with no code at all: check each rule, one part at a time.',
    th: 'นานาช่วยงานที่ประตูสวนสนุก เครื่องเล่นทุกอันมีกฎ และแต่ละกฎเชื่อมการตรวจ 2 อย่างด้วย and โจทย์ สอวน. หลายข้อเป็นกฎแบบนี้โดยไม่มีโค้ดเลย ให้ตรวจทีละกฎ ทีละส่วน',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: {
        en: 'Have a guess. Being wrong is OK. A child is 12 and 140 cm tall. What shows on the screen? Pick 1, then press \'Check\'.',
        th: 'ลองทายดูก่อน ผิดก็ไม่เป็นไร เด็กคนหนึ่งอายุ 12 ปี สูง 140 ซม. จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: 'ride', th: 'ride' }, note: { en: 'Check the second part: is 140 greater than 140?', th: 'ตรวจส่วนที่สอง: 140 มากกว่า 140 หรือไม่' } },
        { id: 'b', text: { en: 'wait', th: 'wait' }, note: { en: '140 > 140 is False, so the whole and is False and the else runs.', th: '140 > 140 เป็น False ทั้งก้อนของ and จึงเป็น False และ else ทำงาน' } },
        { id: 'c', text: { en: 'ride wait', th: 'ride wait' }, note: { en: 'if and else never both run: only one of them does.', th: 'if กับ else ไม่มีทางทำงานทั้งคู่ ทำงานแค่อันเดียว' } },
        { id: 'd', text: { en: 'Nothing shows', th: 'จอไม่ขึ้นอะไร' }, note: { en: 'When the if part is False, the else part runs and prints.', th: 'ถ้าส่วน if เป็น False ส่วน else จะทำงานและพิมพ์' } },
      ] },
    },
    {
      id: 'learn', phase: 'learn', points: 2,
      prompt: { en: 'Which sentences are true? Tick 2, then press \'Check\'.', th: 'ข้อไหนจริงบ้าง {learner} เลือก 2 ข้อ แล้วกด \'ตรวจคำตอบ\'' },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'A rule joined with and holds only when both parts are True.', th: 'กฎที่เชื่อมด้วย and เป็นจริงก็ต่อเมื่อทั้ง 2 ส่วนเป็น True' }, note: { en: 'One False part makes the whole and False.', th: 'มีส่วนที่เป็น False แค่ส่วนเดียว ทั้งก้อนของ and ก็เป็น False' } },
        { id: 'b', text: { en: 'X <= 15 is False when X is 15.', th: 'X <= 15 เป็น False เมื่อ X เป็น 15' }, note: { en: '<= means less than or equal to, so 15 <= 15 is True.', th: '<= แปลว่าน้อยกว่าหรือเท่ากับ 15 <= 15 จึงเป็น True' } },
        { id: 'c', text: { en: 'A rule joined with or needs both parts to be True.', th: 'กฎที่เชื่อมด้วย or ต้องให้ทั้ง 2 ส่วนเป็น True' }, note: { en: 'or needs only one True part.', th: 'or ต้องการแค่ส่วนเดียวที่เป็น True' } },
        { id: 'd', text: { en: 'Z != 0 is False when Z is 0.', th: 'Z != 0 เป็น False เมื่อ Z เป็น 0' }, note: { en: '!= means not equal, and 0 is equal to 0.', th: '!= แปลว่าไม่เท่ากับ แต่ 0 เท่ากับ 0' } },
      ] },
    },
    {
      id: 'practise', phase: 'practise', points: 2,
      source: { en: 'POSN camp 1 selection test 2568, question 47: the question and its 4 choices as printed (it has no code).', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2568 ข้อ 47: โจทย์และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ (ข้อนี้ไม่มีโค้ด)' },
      prompt: {
        en: 'A question from a real POSN paper. The rules: if X > 10 and Y < 5, the result is A. If X <= 15 and Z == 0, the result is B. If Y >= 5 and Z != 0, the result is C. If X > 10 and Y > 5 and Z == 0, the result is D. What is the result when X is 15, Y is 5 and Z is 0? Pick 1, then press \'Check\'.',
        th: 'โจทย์จากข้อสอบ สอวน. จริง กำหนดเงื่อนไขดังนี้ ถ้า X > 10 และ Y < 5 ผลลัพธ์คือ A ถ้า X <= 15 และ Z == 0 ผลลัพธ์คือ B ถ้า Y >= 5 และ Z != 0 ผลลัพธ์คือ C ถ้า X > 10 และ Y > 5 และ Z == 0 ผลลัพธ์คือ D ข้อใดคือผลลัพธ์ ถ้ากำหนดค่า X เป็น 15, Y เป็น 5 และ Z เป็น 0 {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: 'A', th: 'A' }, note: { en: 'Check Y < 5 with Y = 5: 5 is not less than 5.', th: 'ตรวจ Y < 5 เมื่อ Y = 5: 5 ไม่น้อยกว่า 5' } },
        { id: 'b', text: { en: 'B', th: 'B' }, note: { en: '15 <= 15 is True and 0 == 0 is True, so both parts hold.', th: '15 <= 15 เป็น True และ 0 == 0 เป็น True ทั้ง 2 ส่วนจึงเป็นจริง' } },
        { id: 'c', text: { en: 'C', th: 'C' }, note: { en: 'Check Z != 0 with Z = 0: 0 is equal to 0.', th: 'ตรวจ Z != 0 เมื่อ Z = 0: 0 เท่ากับ 0' } },
        { id: 'd', text: { en: 'D', th: 'D' }, note: { en: 'Check Y > 5 with Y = 5: 5 is not greater than 5.', th: 'ตรวจ Y > 5 เมื่อ Y = 5: 5 ไม่มากกว่า 5' } },
      ] },
    },
    {
      id: 'challenge', phase: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2569, question 56: the question and its 4 choices as printed (it has no code).', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 56: โจทย์และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ (ข้อนี้ไม่มีโค้ด)' },
      prompt: {
        en: 'Challenge from a real POSN paper! A shop has these offers. Items priced over 500 baht are 20% off. Items priced from 300 to 500 baht (300 and 500 included) are 10% off. Items under 300 baht have no discount. A customer buys items priced 120, 350, 600, 500 and 250, in that order. How much do they pay in total, in baht? Pick 1, then press \'Check\'. Stuck? Open \'Hint 1\' below.',
        th: 'โจทย์ท้าทายจากข้อสอบ สอวน. จริง! ร้านค้าแห่งหนึ่งจัดโปรโมชั่นดังนี้ สินค้าที่ราคามากกว่า 500 บาท จะลดราคา 20% สินค้าที่ราคาอยู่ระหว่าง 300 ถึง 500 บาท (รวม 300 และ 500) จะลดราคา 10% สินค้าที่ราคาน้อยกว่า 300 บาท ไม่ลดราคา ถ้าลูกค้าซื้อสินค้าด้วยราคา 120, 350, 600, 500, 250 ตามลำดับ ต้องจ่ายเงินทั้งหมดกี่บาท {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '1555', th: '1555' }, note: { en: 'Check the 500 baht item: 500 is in the 10% band, not the 20% band.', th: 'ตรวจสินค้า 500 บาท: 500 อยู่ในช่วงลด 10% ไม่ใช่ช่วงลด 20%' } },
        { id: 'b', text: { en: '1575', th: '1575' }, note: { en: 'Go through the 5 prices one at a time, and find the band of each.', th: 'ไล่ราคาทั้ง 5 ทีละตัว แล้วหาว่าแต่ละราคาอยู่ช่วงไหน' } },
        { id: 'c', text: { en: '1595', th: '1595' }, note: { en: 'The 120 and 250 baht items are under 300, so they keep their full price.', th: 'สินค้า 120 และ 250 บาทราคาน้อยกว่า 300 จึงจ่ายเต็มราคา' } },
        { id: 'd', text: { en: '1615', th: '1615' }, note: { en: 'Each price takes the discount of its own band, and the 5 prices are added up.', th: 'แต่ละราคาได้ส่วนลดตามช่วงของตัวเอง แล้วนำทั้ง 5 ราคามารวมกัน' } },
      ] },
    },
  ],
  hints: [
    { en: 'Take the prices one at a time. Which band is each price in?', th: 'คิดทีละราคา แต่ละราคาอยู่ในช่วงไหน',
      math: [{ en: '120 and 250: under 300 · 350 and 500: from 300 to 500 · 600: over 500', th: '120 และ 250: น้อยกว่า 300 · 350 และ 500: ระหว่าง 300 ถึง 500 · 600: มากกว่า 500' }] },
    { en: 'Price by price:', th: 'คิดทีละราคา:',
      math: [
        { en: '120 + (350 − 35) + (600 − 120) + (500 − 50) + 250', th: '120 + (350 − 35) + (600 − 120) + (500 − 50) + 250' },
        { en: '120 + 315 + 480 + 450 + 250 = 1615. Answer: D (ง)', th: '120 + 315 + 480 + 450 + 250 = 1615 (ข้อ ง)' },
      ] },
  ],
  recap: {
    en: 'A rule joined with and holds only when every part is True. Check each part on its own, and watch the edges: 5 < 5 is False, but 15 <= 15 is True. A price list is the same: find the band of each value first, then work it out.',
    th: 'กฎที่เชื่อมด้วย and เป็นจริงก็ต่อเมื่อทุกส่วนเป็น True ตรวจทีละส่วน และระวังค่าที่ขอบ: 5 < 5 เป็น False แต่ 15 <= 15 เป็น True ตารางราคาก็เหมือนกัน หาช่วงของแต่ละค่าก่อน แล้วค่อยคำนวณ',
  },
  notePrompt: { en: 'Which edge (like 500 or 5) almost tricked you, and how will you check it next time?', th: 'ค่าที่ขอบตัวไหน (เช่น 500 หรือ 5) ที่เกือบหลอกได้ และครั้งหน้าจะตรวจอย่างไร' },
  trap: {
    line: null, code: '300 <= price <= 500', habit: null,
    trap: { en: 'Putting a price that sits on an edge, like 500, in the wrong band.', th: 'จัดราคาที่อยู่ตรงขอบ เช่น 500 ไว้ผิดช่วง' },
    rule: { en: 'Read each band\'s edges: "300 to 500, both included" holds 500, and "over 500" does not.', th: 'อ่านขอบของแต่ละช่วง: "300 ถึง 500 รวม 300 และ 500" มี 500 อยู่ด้วย ส่วน "มากกว่า 500" ไม่มี' },
  },
};
