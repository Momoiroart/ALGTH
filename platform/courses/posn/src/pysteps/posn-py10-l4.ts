// PY10 L4: simulate it (module 10, think like an algorithm; my 24 Oct PY-R START). A guess on our own tiny program
// (recorded with CPython), then POSN camp 1 selection test 2569 Q58 and 2568 Q55, the questions and their 4 choices as
// printed (no code). The right answers live in pysteps-keys/posn-py10-l4.json.
import type { PyStepsLesson } from './types.ts';

export const posnPy10L4: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py10-l4', module: 'posn-py-reasoning', order: 1004, time: 15, language: 'python',
  title: { en: 'Simulate it', th: 'จำลองทีละรอบ' },
  story: {
    en: 'Mali helps at the library desk, where people queue to return books. Some questions cannot be solved with one sum: you play them out one round at a time and write down what changes. A Python list is a good way to keep track.',
    th: 'มะลิช่วยงานที่โต๊ะห้องสมุด ซึ่งมีคนเข้าคิวคืนหนังสือ โจทย์บางข้อแก้ด้วยการคำนวณครั้งเดียวไม่ได้ ต้องจำลองทีละรอบ แล้วจดว่าอะไรเปลี่ยนไป list ของ Python ช่วยติดตามได้ดี',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: {
        en: 'Have a guess. Being wrong is OK. pop(0) takes out the first item, and append adds an item at the end. What shows on the screen? Pick 1, then press \'Check\'.',
        th: 'ลองทายดูก่อน ผิดก็ไม่เป็นไร pop(0) เอาตัวแรกออก และ append เพิ่มตัวไว้ท้ายสุด จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '[2, 3, 1]', th: '[2, 3, 1]' }, note: { en: 'pop(0) takes the 1 from the front, and append puts it at the back.', th: 'pop(0) เอา 1 ออกจากหน้าสุด และ append ใส่ไว้ท้ายสุด' } },
        { id: 'b', text: { en: '[3, 1, 2]', th: '[3, 1, 2]' }, note: { en: 'Only one item moves, once. Follow the item at the front.', th: 'ย้ายแค่ตัวเดียว ครั้งเดียว ตามดูตัวที่อยู่หน้าสุด' } },
        { id: 'c', text: { en: '[1, 2, 3]', th: '[1, 2, 3]' }, note: { en: 'The item goes back in, but at the other end of the list.', th: 'ตัวนั้นกลับเข้ามา แต่ไปอยู่อีกฝั่งของรายการ' } },
        { id: 'd', text: { en: '[2, 3]', th: '[2, 3]' }, note: { en: 'pop(0) gives back the item it takes out, and append puts that item back in.', th: 'pop(0) คืนค่าตัวที่เอาออก และ append ใส่ตัวนั้นกลับเข้าไป' } },
      ] },
    },
    {
      id: 'learn', phase: 'learn', points: 2,
      prompt: { en: 'Which sentences are true? Tick 2, then press \'Check\'.', th: 'ข้อไหนจริงบ้าง {learner} เลือก 2 ข้อ แล้วกด \'ตรวจคำตอบ\'' },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'q.pop(0) takes out the first item of q.', th: 'q.pop(0) เอาตัวแรกของ q ออก' }, note: { en: 'Place 0 is the front of the list, so whoever came in earliest leaves earliest, just as in a queue.', th: 'ตำแหน่ง 0 คือหน้าสุด ใครมาก่อนได้ออกก่อน เหมือนคิว' } },
        { id: 'b', text: { en: 'q.append(x) puts x at the front of q.', th: 'q.append(x) ใส่ x ไว้หน้าสุดของ q' }, note: { en: 'append always adds at the end.', th: 'append เพิ่มไว้ท้ายสุดเสมอ' } },
        { id: 'c', text: { en: 'When you simulate, write down the whole state after each round.', th: 'เวลาจำลอง ให้จดสถานะทั้งหมดหลังแต่ละรอบ' }, note: { en: 'A small table of rounds stops you from losing your place.', th: 'ตารางเล็ก ๆ ของแต่ละรอบช่วยไม่ให้หลงลำดับ' } },
        { id: 'd', text: { en: 'In a queue, someone who arrives can stop the person being served.', th: 'ในคิว คนที่มาถึงใหม่หยุดคนที่กำลังได้รับบริการได้' }, note: { en: 'The person being served finishes first. The others wait.', th: 'คนที่กำลังได้รับบริการทำจนเสร็จก่อน คนอื่นรอ' } },
      ] },
    },
    {
      id: 'practise', phase: 'practise', points: 2,
      source: { en: 'POSN camp 1 selection test 2569, question 58: the question and its 4 choices as printed (it has no code).', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 58: โจทย์และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ (ข้อนี้ไม่มีโค้ด)' },
      prompt: {
        en: 'A question from a real POSN paper. 5 cards are in a pile, numbered 1, 2, 3, 4, 5 from top to bottom. One round of the dealer\'s rule: take the top card and slide it under the pile, then take the top card and throw it out of the game. The dealer repeats this until one card is left. Which number is the last card? Pick 1, then press \'Check\'.',
        th: 'โจทย์จากข้อสอบ สอวน. จริง มีไพ่ 5 ใบ วางซ้อนกันเป็นกอง โดยเรียงลำดับจากบนลงล่าง คือหมายเลข 1, 2, 3, 4, 5 และเจ้ามือมีกติกาการจัดการไพ่ 1 รอบ ดังนี้ หยิบไพ่ใบบนสุด นำไปสอดไว้ใต้สุดของกอง จากนั้น หยิบไพ่ใบบนสุดทิ้งออกไปจากการเล่น เจ้ามือทำตามกติกานี้ซ้ำไปเรื่อย ๆ จนกระทั่งเหลือไพ่ในกองเพียงใบเดียว ใบสุดท้ายที่เหลือคือหมายเลขใด {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '1', th: '1' }, note: { en: 'Card 1 goes under the pile first, but it reaches the top again later.', th: 'ไพ่ 1 ถูกสอดไว้ใต้กองก่อน แต่จะขึ้นมาอยู่บนสุดอีกครั้งในภายหลัง' } },
        { id: 'b', text: { en: '2', th: '2' }, note: { en: 'Look at round 1: once card 1 is under the pile, card 2 is on top, and the top card is thrown out.', th: 'ดูรอบแรก: เมื่อไพ่ 1 ไปอยู่ใต้กอง ไพ่ 2 จะอยู่บนสุด และไพ่ใบบนสุดถูกทิ้ง' } },
        { id: 'c', text: { en: '3', th: '3' }, note: { en: 'The cards thrown out are 2, 4, 1 and 5, in that order, and 3 is never thrown.', th: 'ไพ่ที่ถูกทิ้งตามลำดับคือ 2, 4, 1 และ 5 ส่วนไพ่ 3 ไม่ถูกทิ้งเลย' } },
        { id: 'd', text: { en: '5', th: '5' }, note: { en: 'Card 5 lasts a long time, but keep going until only one card is left.', th: 'ไพ่ 5 อยู่ได้นาน แต่ต้องทำต่อจนเหลือไพ่ใบเดียว' } },
      ] },
    },
    {
      id: 'challenge', phase: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2568, question 55: the question and its 4 choices as printed (it has no code).', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2568 ข้อ 55: โจทย์และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ (ข้อนี้ไม่มีโค้ด)' },
      prompt: {
        en: 'Challenge from a real POSN paper! A library opens at 9:00. People queue to return books, and the person with the fewest books to return is served first. The librarian returns one book a minute. When one person is done, the librarian serves whoever is waiting with the fewest books at that moment. One morning 5 people come: A at 9:00 with 4 books, B at 9:02 with 6, C at 9:03 with 3, D at 9:05 with 4, and E at 9:12 with 1. A arrives as the library opens, so A is served first. In what order are they served? Pick 1, then press \'Check\'. Stuck? Open \'Hint 1\' below.',
        th: 'โจทย์ท้าทายจากข้อสอบ สอวน. จริง! ที่ห้องสมุดแห่งหนึ่ง เริ่มเปิดให้บริการเวลา 09.00 น. ในแต่ละวันจะมีผู้ใช้บริการเข้าคิวเพื่อคืนหนังสือกับบรรณารักษ์ ผู้ใช้บริการที่มีหนังสือจะคืนจำนวนน้อยที่สุดจะได้รับการบริการก่อน และบรรณารักษ์คืนหนังสือได้หนึ่งเล่มต่อนาที หลังจากคืนหนังสือของผู้ใช้บริการคนหนึ่งเสร็จแล้ว บรรณารักษ์จะให้บริการคนถัดไปที่รออยู่ในคิวซึ่งมีจำนวนหนังสือน้อยที่สุดในขณะนั้น เช้าวันหนึ่งมีผู้ใช้บริการ 5 คน: A มาถึง 9:00 น. มี 4 เล่ม, B 9:02 น. มี 6 เล่ม, C 9:03 น. มี 3 เล่ม, D 9:05 น. มี 4 เล่ม และ E 9:12 น. มี 1 เล่ม A มาถึงทันทีที่ห้องสมุดเปิด จึงได้รับบริการเป็นลำดับแรก ลำดับการให้บริการเป็นไปตามข้อใด {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: 'A, B, C, D, E', th: 'A, B, C, D, E' }, note: { en: 'That is the order they arrive in. The librarian picks the fewest books among those waiting.', th: 'นั่นคือลำดับที่มาถึง บรรณารักษ์เลือกคนที่มีหนังสือน้อยที่สุดในบรรดาคนที่รออยู่' } },
        { id: 'b', text: { en: 'A, C, B, D, E', th: 'A, C, B, D, E' }, note: { en: 'When C is done, look again at everyone waiting at that moment, not only B.', th: 'เมื่อ C เสร็จ ให้ดูทุกคนที่รออยู่ในขณะนั้นใหม่ ไม่ใช่แค่ B' } },
        { id: 'c', text: { en: 'A, C, D, B, E', th: 'A, C, D, B, E' }, note: { en: 'A 9:00–9:04, then C to 9:07, D to 9:11, B to 9:17, and E, who came at 9:12, to 9:18.', th: 'A 9:00–9:04 แล้ว C ถึง 9:07, D ถึง 9:11, B ถึง 9:17 และ E ที่มาถึง 9:12 ถึง 9:18' } },
        { id: 'd', text: { en: 'A, E, C, D, B', th: 'A, E, C, D, B' }, note: { en: 'E has the fewest books, but only people already in the queue can be served. When does E arrive?', th: 'E มีหนังสือน้อยที่สุด แต่บริการได้เฉพาะคนที่อยู่ในคิวแล้ว E มาถึงเมื่อไร' } },
      ] },
    },
  ],
  hints: [
    { en: 'Keep a clock. Each time someone finishes, list who has arrived by then and pick the fewest books.', th: 'จดเวลาไว้ ทุกครั้งที่มีคนเสร็จ ให้ดูว่ามีใครมาถึงแล้วบ้าง แล้วเลือกคนที่มีหนังสือน้อยที่สุด',
      math: [{ en: 'A finishes at 9:04. Waiting then: B (6 books), C (3 books)', th: 'A เสร็จเวลา 9:04 ตอนนั้นรออยู่: B (6 เล่ม), C (3 เล่ม)' }] },
    { en: 'Step by step:', th: 'ทีละขั้น:',
      math: [
        { en: 'A 9:00–9:04 · C 9:04–9:07 · D 9:07–9:11 (B has 6, D has 4) · B 9:11–9:17 · E 9:17–9:18', th: 'A 9:00–9:04 · C 9:04–9:07 · D 9:07–9:11 (B มี 6, D มี 4) · B 9:11–9:17 · E 9:17–9:18' },
        { en: 'The order is A, C, D, B, E. Answer: C (ค)', th: 'ลำดับคือ A, C, D, B, E (ข้อ ค)' },
      ] },
  ],
  recap: {
    en: 'To simulate, play the rules out one round at a time and write down the whole state after each round: the pile of cards, or the clock and who is waiting. In a queue, only people who have already arrived can be picked, and the person being served always finishes first.',
    th: 'การจำลองคือทำตามกฎทีละรอบ และจดสถานะทั้งหมดหลังแต่ละรอบ เช่น กองไพ่ หรือเวลากับคนที่รออยู่ ในคิว เลือกได้เฉพาะคนที่มาถึงแล้ว และคนที่กำลังได้รับบริการต้องทำจนเสร็จก่อนเสมอ',
  },
  notePrompt: { en: 'What did you write down after each round so that you did not lose your place?', th: 'จดอะไรไว้หลังแต่ละรอบ เพื่อไม่ให้หลงลำดับ' },
  trap: {
    line: null, code: 'A, B, C, D, E', habit: null,
    trap: { en: 'Serving people in the order they arrive, or picking someone who has not arrived yet.', th: 'ให้บริการตามลำดับที่มาถึง หรือเลือกคนที่ยังมาไม่ถึง' },
    rule: { en: 'Each time someone finishes, look only at the people already waiting, and pick the fewest books.', th: 'ทุกครั้งที่มีคนเสร็จ ให้ดูเฉพาะคนที่รออยู่แล้ว และเลือกคนที่มีหนังสือน้อยที่สุด' },
  },
};
