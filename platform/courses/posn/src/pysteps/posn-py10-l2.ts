// PY10 L2: logic puzzles (module 10, think like an algorithm; my 24 Oct PY-R START). A guess on our own tiny program
// (recorded with CPython), our own line-up puzzle in the POSN paper's style (labelled as ours), then POSN camp 1 selection
// test 2568 Q50, the question and its 4 choices as printed (the names in English letters in English). The right answers
// live in pysteps-keys/posn-py10-l2.json.
import type { PyStepsLesson } from './types.ts';

export const posnPy10L2: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py10-l2', module: 'posn-py-reasoning', order: 1002, time: 15, language: 'python',
  title: { en: 'Logic puzzles', th: 'ปริศนาตรรกะ' },
  story: {
    en: 'The class photo needs a line-up, and everyone has a rule: who stands next to whom, and who goes first. Nana does not try every order. She takes each choice and tests it against the rules, one rule at a time.',
    th: 'ถ่ายรูปหมู่ต้องเข้าแถว และทุกคนมีกฎ ใครยืนติดใคร ใครอยู่ก่อน นานาไม่ลองทุกลำดับ แต่หยิบตัวเลือกทีละข้อ แล้วตรวจกับกฎทีละข้อ',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: {
        en: 'Have a guess. Being wrong is OK. index gives a name\'s place in the list. What shows on the screen? Pick 1, then press \'Check\'.',
        th: 'ลองทายดูก่อน ผิดก็ไม่เป็นไร index ให้ตำแหน่งของชื่อในรายการ จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: 'next to', th: 'next to' }, note: { en: 'Count the places: Pong stands between Nana and Kai.', th: 'นับตำแหน่ง: ป๋อง (Pong) ยืนอยู่ระหว่างนานา (Nana) กับไก่ (Kai)' } },
        { id: 'b', text: { en: 'apart', th: 'apart' }, note: { en: 'Nana is at place 1 and Kai at place 3, 2 places apart, so abs(a - b) == 1 is False.', th: 'Nana อยู่ตำแหน่ง 1 และ Kai อยู่ตำแหน่ง 3 ห่างกัน 2 ตำแหน่ง abs(a - b) == 1 จึงเป็น False' } },
        { id: 'c', text: { en: '2', th: '2' }, note: { en: 'The program prints one of two words, not a number.', th: 'โปรแกรมพิมพ์คำใดคำหนึ่งใน 2 คำ ไม่ได้พิมพ์ตัวเลข' } },
        { id: 'd', text: { en: 'An error', th: 'เกิดข้อผิดพลาด' }, note: { en: 'Both names are in the list, so index finds them.', th: 'ทั้ง 2 ชื่ออยู่ในรายการ index จึงหาเจอ' } },
      ] },
    },
    {
      id: 'learn', phase: 'learn', points: 2,
      prompt: { en: 'Which sentences are true? Tick 2, then press \'Check\'.', th: 'ข้อไหนจริงบ้าง {learner} เลือก 2 ข้อ แล้วกด \'ตรวจคำตอบ\'' },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: '"X is next to Y" means X stands right in front of Y or right behind Y.', th: '"X อยู่ติดกับ Y" แปลว่า X ยืนอยู่หน้า Y หรือหลัง Y ทันที' }, note: { en: 'Next to works both ways: in front or behind, with no one between.', th: 'ติดกันได้ทั้ง 2 ทาง หน้าหรือหลัง โดยไม่มีใครคั่น' } },
        { id: 'b', text: { en: '"X is before Y" means X stands right in front of Y.', th: '"X อยู่ก่อน Y" แปลว่า X ยืนอยู่หน้า Y ทันที' }, note: { en: 'Before means anywhere earlier in the line. Others may stand between them.', th: 'อยู่ก่อนแปลว่าอยู่ที่ไหนก็ได้ที่อยู่ก่อนในแถว อาจมีคนอื่นยืนคั่นได้' } },
        { id: 'c', text: { en: 'To test a choice, check it against every rule. One broken rule rules it out.', th: 'จะตรวจตัวเลือกหนึ่ง ต้องตรวจกับกฎทุกข้อ ผิดกฎข้อเดียวก็ตัดทิ้งได้' }, note: { en: 'A possible order keeps all the rules at once.', th: 'ลำดับที่เป็นไปได้ต้องตรงกับกฎทุกข้อพร้อมกัน' } },
        { id: 'd', text: { en: 'If a choice keeps the first rule, it is the answer.', th: 'ถ้าตัวเลือกไหนตรงกับกฎข้อแรก ตัวเลือกนั้นคือคำตอบ' }, note: { en: 'Several choices can keep one rule. Check the others too.', th: 'หลายตัวเลือกอาจตรงกับกฎข้อเดียว ต้องตรวจข้ออื่นด้วย' } },
      ] },
    },
    {
      id: 'practise', phase: 'practise', points: 2,
      source: { en: 'Our own question in the style of the POSN camp 1 selection test (logic). It is not from a paper.', th: 'โจทย์ของเราเองตามแนวข้อสอบคัดเลือกค่าย 1 สอวน. (ตรรกะ) ไม่ได้มาจากข้อสอบ' },
      prompt: {
        en: 'Nana, Pong, Mali and Kai sit in a row of 4 seats. Kai does not sit at either end. Mali sits next to Nana. Pong sits before Mali. Which order is possible? Pick 1, then press \'Check\'.',
        th: 'นานา ป๋อง มะลิ และไก่ นั่งเรียงกันบนเก้าอี้ 4 ตัว ไก่ไม่นั่งริมสุดทั้ง 2 ข้าง มะลินั่งติดกับนานา ป๋องนั่งก่อนมะลิ ลำดับใดเป็นไปได้ {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: 'Kai – Pong – Mali – Nana', th: 'ไก่ – ป๋อง – มะลิ – นานา' }, note: { en: 'Look at the ends of the row: Kai may not sit there.', th: 'ดูที่ริมแถว: ไก่นั่งตรงนั้นไม่ได้' } },
        { id: 'b', text: { en: 'Mali – Nana – Kai – Pong', th: 'มะลิ – นานา – ไก่ – ป๋อง' }, note: { en: 'Check who comes first, Pong or Mali.', th: 'ตรวจว่าใครมาก่อน ป๋องหรือมะลิ' } },
        { id: 'c', text: { en: 'Pong – Kai – Mali – Nana', th: 'ป๋อง – ไก่ – มะลิ – นานา' }, note: { en: 'Kai is not at an end, Mali sits next to Nana, and Pong comes before Mali: all 3 rules hold.', th: 'ไก่ไม่ได้นั่งริม มะลินั่งติดนานา และป๋องมาก่อนมะลิ: ตรงกับกฎทั้ง 3 ข้อ' } },
        { id: 'd', text: { en: 'Pong – Mali – Kai – Nana', th: 'ป๋อง – มะลิ – ไก่ – นานา' }, note: { en: 'Check Mali and Nana: is anyone sitting between them?', th: 'ตรวจมะลิกับนานา: มีใครนั่งคั่นอยู่หรือไม่' } },
      ] },
    },
    {
      id: 'challenge', phase: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2568, question 50: the question and its 4 choices as printed, with the names in English letters (it has no code).', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2568 ข้อ 50: โจทย์และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ (ข้อนี้ไม่มีโค้ด)' },
      prompt: {
        en: 'Challenge from a real POSN paper! 5 children stand in a line: Ta, Toon, Tern, Tin and Toey. Ta is not at the front or the back. Tern is next to Tin. Toey is not next to Toon. Toon is before Toey. Which order is possible? Pick 1, then press \'Check\'. Stuck? Open \'Hint 1\' below.',
        th: 'โจทย์ท้าทายจากข้อสอบ สอวน. จริง! มีเด็ก 5 คนยืนเรียงกันในแถว ได้แก่ ต้า ตูน เติ้ล ติณห์ และเตย โดยมีเงื่อนไขว่า ต้าไม่อยู่หน้าสุดและหลังสุด เติ้ลอยู่ถัดจากติณห์ เตยไม่อยู่ติดกับตูน ตูนอยู่ก่อนเตย ข้อใดคือลำดับที่เป็นไปได้ {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: 'Toon – Toey – Ta – Tern – Tin', th: 'ตูน – เตย – ต้า – เติ้ล – ติณห์' }, note: { en: 'Look at Toon and Toey: who stands between them?', th: 'ดูตูนกับเตย: มีใครยืนคั่นอยู่ไหม' } },
        { id: 'b', text: { en: 'Ta – Tin – Tern – Toon – Toey', th: 'ต้า – ติณห์ – เติ้ล – ตูน – เตย' }, note: { en: 'Check the front of the line first.', th: 'ตรวจคนที่อยู่หน้าสุดก่อน' } },
        { id: 'c', text: { en: 'Tin – Tern – Toey – Ta – Toon', th: 'ติณห์ – เติ้ล – เตย – ต้า – ตูน' }, note: { en: 'Check the last rule: who comes first, Toon or Toey?', th: 'ตรวจกฎข้อสุดท้าย: ใครมาก่อน ตูนหรือเตย' } },
        { id: 'd', text: { en: 'Toon – Ta – Tin – Tern – Toey', th: 'ตูน – ต้า – ติณห์ – เติ้ล – เตย' }, note: { en: 'Ta is in the middle, Tern and Tin stand together, and Toey is far from Toon but after them.', th: 'ต้าอยู่ตรงกลาง เติ้ลกับติณห์ยืนติดกัน และเตยอยู่ห่างจากตูนแต่อยู่หลังตูน' } },
      ] },
    },
  ],
  hints: [
    { en: 'Test each order against the 4 rules, one rule at a time. Cross an order out as soon as one rule fails.', th: 'ตรวจแต่ละลำดับกับกฎทั้ง 4 ข้อทีละข้อ ตัดลำดับนั้นทิ้งทันทีที่ผิดกฎข้อใดข้อหนึ่ง',
      math: [{ en: '1. Ta not first or last · 2. Tern next to Tin · 3. Toey not next to Toon · 4. Toon before Toey', th: '1. ต้าไม่อยู่หน้าสุดหรือหลังสุด · 2. เติ้ลติดกับติณห์ · 3. เตยไม่ติดกับตูน · 4. ตูนอยู่ก่อนเตย' }] },
    { en: 'Choice by choice:', th: 'ตรวจทีละข้อ:',
      math: [
        { en: 'A: Toey is next to Toon (rule 3) · B: Ta is first (rule 1) · C: Toey comes before Toon (rule 4)', th: 'ก: เตยติดกับตูน (กฎข้อ 3) · ข: ต้าอยู่หน้าสุด (กฎข้อ 1) · ค: เตยมาก่อนตูน (กฎข้อ 4)' },
        { en: 'D keeps all 4 rules. Answer: D (ง)', th: 'ข้อ ง ตรงกับกฎทั้ง 4 ข้อ (ข้อ ง)' },
      ] },
  ],
  recap: {
    en: 'A line-up puzzle is a list of rules. Do not build the line from nothing: take each choice and test it against every rule, and cross it out at the first broken rule. Read the words with care: "next to" means no one between, and "before" means anywhere earlier.',
    th: 'ปริศนาการเข้าแถวคือรายการกฎ ไม่ต้องสร้างแถวเองจากศูนย์ ให้หยิบแต่ละตัวเลือกมาตรวจกับกฎทุกข้อ และตัดทิ้งเมื่อเจอกฎข้อแรกที่ผิด อ่านคำให้ดี: "ติดกัน" แปลว่าไม่มีใครคั่น ส่วน "อยู่ก่อน" แปลว่าอยู่ที่ไหนก็ได้ที่มาก่อน',
  },
  notePrompt: { en: 'Which rule did you check first, and why does the order you check them in matter?', th: 'ตรวจกฎข้อไหนก่อน และทำไมลำดับการตรวจจึงสำคัญ' },
  trap: {
    line: null, code: 'Toon – Toey', habit: null,
    trap: { en: 'Reading "Toon is before Toey" as "Toon is right next to Toey".', th: 'อ่าน "ตูนอยู่ก่อนเตย" เป็น "ตูนอยู่ติดกับเตย"' },
    rule: { en: 'Before means anywhere earlier; next to means no one between. Check each rule on its own.', th: 'อยู่ก่อนแปลว่าอยู่ที่ไหนก็ได้ที่มาก่อน ติดกันแปลว่าไม่มีใครคั่น ตรวจกฎทีละข้อ' },
  },
};
