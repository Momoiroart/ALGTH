// POSN Python module 1, lesson 4 (B4): the child's first own program, read -> work out -> print (a new idea, so "Show me
// how" shows the whole model program). Our own task; every case and its CPython output are in
// ../../../pycode-keys/posn-pyc1-write1.json (never bundled).
import type { PyCodeLesson } from '../types.ts';

export const posnPyc1Write1: PyCodeLesson = {
  format: 'py-code', id: 'posn-pyc1-write1', module: 'posn-py-values', order: 4, time: 15, language: 'python', mode: 'write',
  title: { en: 'Write it: the garden fence', th: 'เขียนเอง: รั้วสวนของวุ่น' },
  story: {
    en: 'Wun plants a rectangle-shaped garden. Wun needs to know how much ground there is to plant, and how long the fence all the way round must be.',
    th: 'วุ่นปลูกสวนรูปสี่เหลี่ยมผืนผ้า วุ่นอยากรู้ว่ามีพื้นที่ปลูกเท่าไร และต้องใช้รั้วยาวเท่าไรจึงจะล้อมได้รอบสวน {learner} ช่วยวุ่นเขียนโปรแกรมหน่อยนะ',
  },
  prompt: {
    en: 'Write a program in 3 parts. Read: 2 whole numbers, first the length of the garden, then its width (in metres). Work out: the area and the perimeter (the fence all the way round). Print: the area on the first line, then the perimeter on the second line. In the example we enter 4 and then 3. The screen should show 12 on the first line and 14 on the second. Press \'Run\' to try it, then press \'Check\'.',
    th: 'เขียนโปรแกรม 3 ส่วน ส่วนรับค่า: รับเลขจำนวนเต็ม 2 ตัว ตัวแรกคือความยาวของสวน ตัวที่สองคือความกว้าง (หน่วยเป็นเมตร) ส่วนคำนวณ: หาพื้นที่และความยาวรอบรูป (รั้วที่ล้อมรอบสวน) ส่วนแสดงผล: พิมพ์พื้นที่ในบรรทัดแรก แล้วพิมพ์ความยาวรอบรูปในบรรทัดที่สอง ในตัวอย่าง เราป้อน 4 แล้วตามด้วย 3 จอควรขึ้น 12 ในบรรทัดแรก และ 14 ในบรรทัดที่สอง กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'',
  },
  starter: '# 1. Read the length, then the width (whole numbers)\n\n# 2. Work out the area and the perimeter\n\n# 3. Print the area, then the perimeter\n',
  visibleCases: [{ id: 'case-1', input: ['4', '3'] }],
  hints: [
    { en: 'Read each number into its own box with int(input()). Then use the two formulas, and print each answer with its own print.', th: 'รับเลขแต่ละตัวใส่กล่องของมันเองด้วย int(input()) แล้วใช้สูตร 2 สูตรนี้ จากนั้นพิมพ์คำตอบแต่ละตัวด้วย print ของมันเอง',
      math: [
        { en: 'area = length × width', th: 'พื้นที่ = ความยาว × ความกว้าง' },
        { en: 'perimeter = 2 × (length + width)', th: 'ความยาวรอบรูป = 2 × (ความยาว + ความกว้าง)' },
      ] },
    { en: 'One way, one line each:\nlength = int(input())\nwidth = int(input())\narea = length * width\nperimeter = 2 * (length + width)\nprint(area)\nprint(perimeter)', th: 'วิธีหนึ่ง เขียนทีละบรรทัด:\nlength = int(input())\nwidth = int(input())\narea = length * width\nperimeter = 2 * (length + width)\nprint(area)\nprint(perimeter)',
      math: [
        { en: 'area = 4 × 3 = 12', th: 'พื้นที่ = 4 × 3 = 12' },
        { en: 'perimeter = 2 × (4 + 3) = 2 × 7 = 14', th: 'ความยาวรอบรูป = 2 × (4 + 3) = 2 × 7 = 14' },
        { en: 'So the screen shows 12, then 14 on the next line', th: 'จอจึงขึ้น 12 แล้วบรรทัดถัดไปขึ้น 14' },
      ] },
  ],
  recap: {
    en: 'Most programs have 3 parts: read the input, work out the answer, print it. int(input()) reads a whole number. Brackets make Python add first: 2 * (length + width).',
    th: 'โปรแกรมส่วนใหญ่มี 3 ส่วน: รับค่า คำนวณ แล้วแสดงผล int(input()) รับค่าเป็นจำนวนเต็ม วงเล็บทำให้ Python บวกก่อน: 2 * (length + width)',
  },
  notePrompt: { en: 'Which of the 3 parts took you longest, and why?', th: 'ส่วนไหนใน 3 ส่วนที่ใช้เวลานานที่สุด เพราะอะไร' },
  trap: {
    line: null, code: 'perimeter = 2 * length + width', habit: null,
    trap: { en: '2 * length + width looks like the fence all the way round.', th: '2 * length + width ดูเหมือนรั้วที่ล้อมรอบสวน' },
    rule: { en: '* comes before +, so only 1 width is added. Put brackets round the sum: 2 * (length + width).', th: '* ทำก่อน + จึงบวกความกว้างแค่ด้านเดียว ใส่วงเล็บครอบผลบวก: 2 * (length + width)' },
  },
};
