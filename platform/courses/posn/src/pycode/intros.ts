// The coding lessons' answer-type demos (B2), after AT-1…AT-6 in pysteps/intros.ts: AT-7 write and run, AT-8 fix the bug.
// Shown the first time a learner meets the editor, Run and Check. Each has its own tiny example, never a lesson's, and
// every screen line is what CPython prints for its code and input.
import type { PyIntro } from '../pysteps/types.ts';

export const pyCodeIntros: readonly PyIntro[] = [
  {
    id: 'AT-7', kind: 'answer', title: { en: 'Write and run your program', th: 'เขียนโปรแกรมเองแล้วกดรัน' },
    panels: [
      { code: 'name = input()\nprint("Hi " + name)', say: { en: 'Write your program in the editor. Wun writes two lines.', th: 'เขียนโปรแกรมลงในช่องเขียนโค้ด วุ้นเขียน 2 บรรทัด' } },
      { code: 'name = input()\nprint("Hi " + name)', screen: 'Hi Mew', say: { en: "'Run' runs it with the example input: we enter Mew. This shows on the screen.", th: "กด 'รัน' โปรแกรมจะทำงานกับตัวอย่าง เราป้อน Mew ให้ แล้วนี่คือสิ่งที่ขึ้นบนจอ" } },
      { screen: 'Hi Mew', say: { en: "'Check' runs your program with more inputs, some of them hidden, and shows which ones are right.", th: "กด 'ตรวจคำตอบ' โปรแกรมจะทำงานกับข้อมูลอีกหลายชุด บางชุดซ่อนไว้ แล้วบอกว่าชุดไหนถูก" } },
    ],
  },
  {
    id: 'AT-8', kind: 'answer', title: { en: 'Fix the bug', th: 'แก้บั๊ก' },
    panels: [
      { code: 'x = input()\nprint(x * 2)', screen: '44', say: { en: "This program should show double the number. Run it first: we enter 4 and the screen shows 44, not 8.", th: 'โปรแกรมนี้ควรแสดงเลขสองเท่า กดรันก่อน เราป้อน 4 แต่จอขึ้น 44 ไม่ใช่ 8' } },
      { code: 'x = int(input())\nprint(x * 2)', screen: '8', say: { en: 'Wun changes one line: int() turns the text into a number. Run again: the screen shows 8.', th: 'วุ้นแก้ 1 บรรทัด: int() เปลี่ยนข้อความเป็นตัวเลข กดรันอีกครั้ง จอขึ้น 8' } },
      { screen: '8', say: { en: "Then press 'Check' to test the fix with more inputs.", th: "แล้วกด 'ตรวจคำตอบ' เพื่อลองกับข้อมูลอีกหลายชุด" } },
    ],
  },
];
