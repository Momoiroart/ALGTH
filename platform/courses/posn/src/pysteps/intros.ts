// The answer-type demos (Relief's clarity list 16 Oct §3, AT-1…AT-6): shown the first time a learner meets a way of
// answering (a step's `intro`), remembered in the worksheet draft. Each uses its own tiny example, never a step's values
// or answer, and every screen line is what CPython really prints for its code.
import type { PyIntro } from './types.ts';

export const pyAnswerIntros: readonly PyIntro[] = [
  {
    id: 'AT-1', kind: 'answer', title: { en: 'Pick what shows on the screen', th: 'เลือกสิ่งที่ขึ้นบนจอ' },
    panels: [
      { code: 'x = input()\nprint(x)', say: { en: 'input() waits for you to enter something. Wun enters cat and presses Enter.', th: 'input() รอให้เราป้อนข้อมูล วุ่นป้อน cat แล้วกด Enter' } },
      { code: 'x = input()\nprint(x)', screen: 'cat', say: { en: 'This is what shows on the screen.', th: 'นี่คือสิ่งที่ขึ้นบนจอ' } },
      { cards: ['cat', 'x', 'print(x)', ''], pick: 'cat', say: { en: "Pick the card that matches the screen, then press 'Check'.", th: "เลือกการ์ดที่ตรงกับจอ แล้วกด 'ตรวจคำตอบ'" } },
    ],
  },
  {
    id: 'AT-2', kind: 'answer', title: { en: 'Step through, then tick', th: 'กดทีละบรรทัด แล้วติ๊ก' },
    panels: [
      { code: 'pet = "cat"\nage = 9', boxes: { pet: "'cat'" }, say: { en: "Each press of 'Next line' runs one line, and the boxes fill up.", th: "กด 'บรรทัดถัดไป' 1 ครั้ง โปรแกรมทำงาน 1 บรรทัด แล้วกล่องจะมีค่า" } },
      { code: 'pet = "cat"\nage = 9', boxes: { pet: "'cat'", age: '9' }, say: { en: 'Quotes mean text. No quotes means a number.', th: 'มีเครื่องหมายคำพูด = ข้อความ ไม่มี = ตัวเลข' } },
      { boxes: { pet: "'cat'", age: '9' }, say: { en: "Tick only the true sentences: 'pet holds text' is true, 'age holds text' is not. Sometimes one is true, sometimes more.", th: "ติ๊กเฉพาะข้อที่ถูก เช่น 'pet เก็บข้อความ' ถูก แต่ 'age เก็บข้อความ' ไม่ถูก บางทีถูกข้อเดียว บางทีถูกหลายข้อ" } },
    ],
  },
  {
    id: 'AT-3', kind: 'answer', title: { en: 'Fill the gap with a card', th: 'เลือกการ์ดเติมช่อง ____' },
    panels: [
      { code: 'print(____("abc"))', cards: ['len', 'str', 'print'], say: { en: 'Goal: the screen shows 3. One word is missing (the gap ____). The cards are the words you can pick.', th: 'เป้าหมาย: ให้จอขึ้น 3 คำหายไป 1 คำ (ตรง ____) การ์ดคือคำที่เลือกได้' } },
      { code: 'print(str("abc"))', cards: ['len', 'str', 'print'], pick: 'str', screen: 'abc', say: { en: "Wun tries str and presses 'Check'. The screen shows abc, not 3. Try again.", th: "วุ่นลอง str แล้วกด 'ตรวจคำตอบ' จอขึ้น abc ยังไม่ได้ 3 ลองใหม่" } },
      { code: 'print(len("abc"))', cards: ['len', 'str', 'print'], pick: 'len', screen: '3', say: { en: 'Wun tries len. The screen shows 3. len counts the letters: abc has 3.', th: 'วุ่นลอง len จอขึ้น 3 ได้แล้ว len นับตัวอักษร abc มี 3 ตัว' } },
    ],
  },
  {
    id: 'AT-4', kind: 'answer', title: { en: 'Type what shows on the screen', th: 'พิมพ์สิ่งที่ขึ้นบนจอ' },
    panels: [
      { code: 'pet = "cat"\nprint(pet)\nprint("!")', say: { en: 'This is the code. Do not copy it into the answer box.', th: 'นี่คือโค้ด ไม่ต้องลอกลงช่องคำตอบ' } },
      { code: 'pet = "cat"\nprint(pet)\nprint("!")', screen: 'cat\n!', say: { en: 'This is what shows on the screen: one line for each print.', th: 'นี่คือสิ่งที่ขึ้นบนจอ print 1 ครั้ง = 1 บรรทัด' } },
      { screen: 'cat\n!', say: { en: 'So you type cat, press Enter, then type !. Only what shows on the screen.', th: 'จึงพิมพ์ลงช่องว่า cat กด Enter แล้วพิมพ์ ! พิมพ์แค่สิ่งที่ขึ้นบนจอ' } },
    ],
  },
  {
    id: 'AT-5', kind: 'answer', title: { en: 'When the input is given', th: 'เมื่อมีสิ่งที่เราป้อนให้แล้ว' },
    panels: [
      { code: 'x = input()\nprint(x + "!")', boxes: { x: "'9'" }, say: { en: 'We entered 9 for the program already: you do not enter it yourself.', th: 'โปรแกรมได้ 9 ไปแล้ว เราไม่ต้องป้อนเอง' } },
      { code: 'x = input()\nprint(x + "!")', screen: '9!', say: { en: 'Put only what shows on the screen in the answer box: 9!, and not the 9 we entered.', th: 'ใส่ลงช่องเฉพาะสิ่งที่ขึ้นบนจอ คือ 9! ไม่ใช่ 9 ที่เราป้อน' } },
    ],
  },
  {
    id: 'AT-6', kind: 'answer', title: { en: 'Pick the program', th: 'เลือกโปรแกรม' },
    panels: [
      { code: '# A\nx = 3\nprint(x + 2)\n# B\nx = 3\nprint(x * 2)', say: { en: 'Goal: the screen shows double 3. Look only at the line that is different.', th: 'เป้าหมาย: ให้จอขึ้น 3 สองเท่า ดูแค่บรรทัดที่ต่างกัน' } },
      { cards: ['A', 'B'], screen: 'A: 5\nB: 6', say: { en: 'A shows 5. B shows 6.', th: 'A ขึ้น 5 ส่วน B ขึ้น 6' } },
      { cards: ['A', 'B'], pick: 'B', screen: '6', say: { en: "Wun picks B. 'Check' runs the program you picked.", th: "วุ่นเลือก B กด 'ตรวจคำตอบ' จะรันโปรแกรมที่เลือกให้ดู" } },
    ],
  },
];
