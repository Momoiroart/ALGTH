// PY10 final: module 10's closing lesson is POSN camp 1 selection test 2568 Q60, the shortest road worked without code
// (the question as printed; the paper asks for a number to write in, so the 4 choices are ours, and with no program the
// trap card has no line). A short guess and one true/false step come first, on their own tiny example, never Q60's roads.
// Recorded with CPython; the right answers live in pysteps-keys/posn-py10-final.json.
import type { PyStepsLesson } from './types.ts';

export const posnPy10Final: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py10-final', module: 'posn-py-reasoning', order: 1005, time: 10, language: 'python',
  title: { en: 'Module 10 final challenge', th: 'โจทย์ท้าทายท้ายบทที่ 10' },
  story: {
    en: 'Evening. Pong plans a bike ride between towns and wants the shortest way. Everything in module 10 comes together: read the rules with care, follow the steps, and keep track of the best so far as you go.',
    th: 'ตอนเย็น ป๋องวางแผนปั่นจักรยานระหว่างเมือง และอยากได้ทางที่สั้นที่สุด ทุกอย่างในบทที่ 10 มารวมกันที่นี่ อ่านกฎให้ดี ทำตามขั้นตอน และจดค่าที่ดีที่สุดจนถึงตอนนั้นไว้ตลอดทาง',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: { en: 'Have a guess. Being wrong is OK. via_b adds the road A to B and the road B to C, and min picks the smaller number. What shows on the screen? Pick 1, then press \'Check\'.', th: 'ลองทายดูก่อน ผิดก็ไม่เป็นไร via_b บวกถนน A ไป B กับถนน B ไป C และ min เลือกตัวเลขที่น้อยกว่า จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'' },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '7', th: '7' }, note: { en: 'via_b is 4 + 3 = 7, and min(7, 9) is 7: the way through B is shorter than the direct road.', th: 'via_b คือ 4 + 3 = 7 และ min(7, 9) คือ 7: ทางผ่าน B สั้นกว่าถนนตรง' } },
        { id: 'b', text: { en: '9', th: '9' }, note: { en: '9 is the direct road from A to C. min compares it with the way through B.', th: '9 คือถนนตรงจาก A ไป C และ min เทียบมันกับทางที่ผ่าน B' } },
        { id: 'c', text: { en: '16', th: '16' }, note: { en: 'min does not add: it picks the smaller of the two numbers.', th: 'min ไม่ได้บวก แต่เลือกตัวที่น้อยกว่าในสองตัว' } },
        { id: 'd', text: { en: '4', th: '4' }, note: { en: 'via_b adds both roads through B, AB and BC.', th: 'via_b บวกถนนทั้ง 2 เส้นที่ผ่าน B คือ AB และ BC' } },
      ] },
    },
    {
      id: 'learn', phase: 'learn', points: 2,
      prompt: { en: 'Which sentences are true? Tick 2, then press \'Check\'.', th: 'ข้อไหนจริงบ้าง {learner} เลือก 2 ข้อ แล้วกด \'ตรวจคำตอบ\'' },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'The shortest route can use more roads than another route.', th: 'เส้นทางที่สั้นที่สุดอาจใช้ถนนมากกว่าเส้นทางอื่น' }, note: { en: 'Short roads added up can beat one long road.', th: 'ถนนสั้น ๆ หลายเส้นรวมกันอาจสั้นกว่าถนนยาวเส้นเดียว' } },
        { id: 'b', text: { en: 'The direct road between two towns is always the shortest way.', th: 'ถนนตรงระหว่าง 2 เมืองเป็นทางที่สั้นที่สุดเสมอ' }, note: { en: 'In the guess, the way through B is shorter than the direct road.', th: 'ในข้อทาย ทางที่ผ่าน B สั้นกว่าถนนตรง' } },
        { id: 'c', text: { en: 'Keep the shortest distance found so far to each town, and change it when a new route is shorter.', th: 'จดระยะที่สั้นที่สุดที่หาได้จนถึงตอนนี้ของแต่ละเมือง และเปลี่ยนเมื่อเจอเส้นทางใหม่ที่สั้นกว่า' }, note: { en: 'That is how the shortest way to every town is found, one town at a time.', th: 'นี่คือวิธีหาทางที่สั้นที่สุดไปทุกเมือง ทีละเมือง' } },
        { id: 'd', text: { en: 'A route\'s length is the length of its longest road.', th: 'ความยาวของเส้นทางคือความยาวของถนนเส้นที่ยาวที่สุด' }, note: { en: 'A route\'s length is all its roads added up.', th: 'ความยาวของเส้นทางคือถนนทุกเส้นรวมกัน' } },
      ] },
    },
    {
      id: 'challenge', phase: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2568, question 60: the question as printed. The paper asks for a number to write in; the 4 choices are ours.', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2568 ข้อ 60: โจทย์ตามที่พิมพ์ในข้อสอบ ข้อสอบให้เขียนตัวเลขตอบ ตัวเลือกทั้ง 4 ข้อเป็นของเราเอง' },
      prompt: { en: 'Challenge from a real POSN paper! Towns A, B, C, D and E are joined by some roads (distances in kilometres): A to B 10, A to C 18, B to C 7, B to D 20, C to D 10, C to E 30, D to E 8. How many kilometres is the shortest way from A to E? Pick 1, then press \'Check\'. Stuck? Open \'Hint 1\' below.', th: 'โจทย์ท้าทายจากข้อสอบ สอวน. จริง! จังหวัด A, B, C, D และ E มีถนนเชื่อมกันบางคู่ดังนี้ (ตัวเลขเป็นระยะทางเป็นกิโลเมตร) A ไป B 10, A ไป C 18, B ไป C 7, B ไป D 20, C ไป D 10, C ไป E 30, D ไป E 8 ถ้าต้องการเดินทางจากจังหวัด A ไปจังหวัด E โดยใช้เส้นทางที่สั้นที่สุด จะมีระยะทางกี่กิโลเมตร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย' },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '38', th: '38' }, note: { en: 'That is A → B → D → E. Is the road B to D the shortest way from B to D?', th: 'นั่นคือ A → B → D → E ถนน B ไป D เป็นทางที่สั้นที่สุดจาก B ไป D หรือไม่' } },
        { id: 'b', text: { en: '35', th: '35' }, note: { en: 'A → B → C → D → E is 10 + 7 + 10 + 8 = 35: four short roads beat the routes with fewer roads.', th: 'A → B → C → D → E คือ 10 + 7 + 10 + 8 = 35: ถนนสั้น 4 เส้นสั้นกว่าเส้นทางที่ใช้ถนนน้อยกว่า' } },
        { id: 'c', text: { en: '36', th: '36' }, note: { en: 'That is A → C → D → E. Is the direct road really the shortest way from A to C?', th: 'นั่นคือ A → C → D → E ถนนตรงเป็นทางที่สั้นที่สุดจาก A ไป C จริงหรือไม่' } },
        { id: 'd', text: { en: '47', th: '47' }, note: { en: 'That is A → B → C → E. The road C to E is long. Is there another way from C to E?', th: 'นั่นคือ A → B → C → E ถนน C ไป E ยาวมาก มีทางอื่นจาก C ไป E ไหม' } },
      ] },
    },
  ],
  hints: [
    { en: 'Start at A with 0. Keep the shortest distance to each town so far, and change it when you find a shorter way.', th: 'เริ่มที่ A ด้วยระยะ 0 จดระยะที่สั้นที่สุดจนถึงตอนนี้ของแต่ละเมือง และเปลี่ยนเมื่อเจอทางที่สั้นกว่า',
      math: [{ en: 'A 0 · B 10 · C: min(18, 10 + 7) = 17', th: 'A 0 · B 10 · C: min(18, 10 + 7) = 17' }] },
    { en: 'Carry on to D and E:', th: 'ทำต่อไปที่ D และ E:',
      math: [
        { en: 'D: min(10 + 20, 17 + 10) = 27', th: 'D: min(10 + 20, 17 + 10) = 27' },
        { en: 'E: min(17 + 30, 27 + 8) = 35. Answer: B (ข)', th: 'E: min(17 + 30, 27 + 8) = 35 (ข้อ ข)' },
      ] },
  ],
  recap: {
    en: 'The shortest way is not always the one with the fewest roads. Start from where you are, keep the shortest distance found so far to each town, and change it whenever a new way is shorter. Add up every road on a route.',
    th: 'ทางที่สั้นที่สุดไม่จำเป็นต้องใช้ถนนน้อยที่สุด เริ่มจากจุดที่อยู่ จดระยะที่สั้นที่สุดที่หาได้จนถึงตอนนี้ของแต่ละเมือง และเปลี่ยนทุกครั้งที่เจอทางใหม่ที่สั้นกว่า บวกถนนทุกเส้นในเส้นทาง',
  },
  notePrompt: { en: 'Which route looked shortest at first, and what showed you it was not?', th: 'เส้นทางไหนดูสั้นที่สุดในตอนแรก และอะไรทำให้รู้ว่าไม่ใช่' },
  trap: {
    line: null, code: 'A → C', habit: null,
    trap: { en: 'Taking the direct road from A to C because it is only one road.', th: 'เลือกถนนตรงจาก A ไป C เพราะเป็นถนนเส้นเดียว' },
    rule: { en: 'Add up every road on each route: a route with more roads can be shorter.', th: 'บวกถนนทุกเส้นของแต่ละเส้นทาง เส้นทางที่มีถนนมากกว่าอาจสั้นกว่า' },
  },
};
