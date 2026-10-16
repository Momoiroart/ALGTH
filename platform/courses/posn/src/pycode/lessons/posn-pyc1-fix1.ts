// POSN Python module 1, lesson 3 (B4): fix the bug. Two bugs in reading and working out values, one hidden behind the
// other: input() gives text (so / stops with an error), then / gives a decimal where whole packs need //. Our own
// program; every case and its CPython output are in ../../../pycode-keys/posn-pyc1-fix1.json (never bundled).
import type { PyCodeLesson } from '../types.ts';

export const posnPyc1Fix1: PyCodeLesson = {
  format: 'py-code', id: 'posn-pyc1-fix1', module: 'posn-py-values', order: 3, time: 15, language: 'python', mode: 'fix',
  title: { en: 'Fix it: the lantern packs', th: 'แก้บั๊ก: แพ็กโคมของวุ่น' },
  story: {
    en: 'Wun packs lanterns for the festival. A pack must be full. Wun\'s program should count the full packs and the lanterns left over, but it has a bug.',
    th: 'วุ่นกำลังแพ็กโคมไปงานเทศกาล แพ็กหนึ่งต้องใส่ให้เต็ม โปรแกรมของวุ่นควรนับจำนวนแพ็กที่เต็มและโคมที่เหลือ แต่โปรแกรมมีบั๊ก {learner} ช่วยวุ่นแก้หน่อยนะ',
  },
  prompt: {
    en: 'The program reads 2 whole numbers: first the number of lanterns, then how many lanterns fit in 1 pack. It should show 2 lines: the number of full packs, then the number of lanterns left over. In the example we enter 17 and then 5. The screen should show 3 on the first line and 2 on the second. Press \'Run\' to see what it does now, fix it, then press \'Check\'. Careful: there may be more than one bug.',
    th: 'โปรแกรมรับเลขจำนวนเต็ม 2 ตัว ตัวแรกคือจำนวนโคม ตัวที่สองคือจำนวนโคมที่ใส่ได้ใน 1 แพ็ก จอควรขึ้น 2 บรรทัด: จำนวนแพ็กที่เต็ม แล้วตามด้วยจำนวนโคมที่เหลือ ในตัวอย่าง เราป้อน 17 แล้วตามด้วย 5 จอควรขึ้น 3 ในบรรทัดแรก และ 2 ในบรรทัดที่สอง กด \'รัน\' ดูก่อนว่าตอนนี้เป็นอย่างไร แก้ให้ถูก แล้วกด \'ตรวจคำตอบ\' ระวังนะ บั๊กอาจมีมากกว่า 1 ที่',
  },
  starter: 'lanterns = input()\nsize = int(input())\npacks = lanterns / size\nleft = lanterns - packs * size\nprint(packs)\nprint(left)',
  visibleCases: [{ id: 'case-1', input: ['17', '5'] }],
  hints: [
    { en: 'Read the error first: which line stops, and what kind of value is in each box? Then think about what / gives and what // gives.', th: 'อ่านข้อความแจ้งข้อผิดพลาดก่อน ว่าหยุดที่บรรทัดไหน และกล่องแต่ละกล่องเก็บค่าแบบไหน แล้วคิดว่า / ให้ผลแบบไหน และ // ให้ผลแบบไหน',
      math: [
        { en: 'input() always gives text; int() turns the text into a whole number', th: 'input() ให้ค่าเป็นข้อความเสมอ int() เปลี่ยนข้อความเป็นจำนวนเต็ม' },
        { en: '/ always gives a decimal; // counts the whole packs', th: '/ ให้ทศนิยมเสมอ ส่วน // นับแพ็กที่เต็ม' },
        { en: 'lanterns = size × packs + left', th: 'จำนวนโคม = จำนวนต่อแพ็ก × จำนวนแพ็ก + โคมที่เหลือ' },
      ] },
    { en: 'Two lines change: line 1 becomes lanterns = int(input()), and line 3 becomes packs = lanterns // size.', th: 'แก้ 2 บรรทัด: บรรทัดที่ 1 เป็น lanterns = int(input()) และบรรทัดที่ 3 เป็น packs = lanterns // size',
      math: [
        { en: '17 / 5 = 3.4 (a decimal, not a number of packs)', th: '17 / 5 = 3.4 (เป็นทศนิยม ไม่ใช่จำนวนแพ็ก)' },
        { en: '17 // 5 = 3 full packs', th: '17 // 5 = 3 แพ็กที่เต็ม' },
        { en: 'left = 17 − 5 × 3 = 17 − 15 = 2', th: 'โคมที่เหลือ = 17 − 5 × 3 = 17 − 15 = 2' },
        { en: 'So the screen shows 3, then 2 on the next line', th: 'จอจึงขึ้น 3 แล้วบรรทัดถัดไปขึ้น 2' },
      ] },
  ],
  recap: {
    en: 'A number that comes from input() is text until int() turns it into a number. / always gives a decimal; // gives the whole part. One fix can uncover the next bug, so run again after every fix.',
    th: 'ตัวเลขที่ได้จาก input() ยังเป็นข้อความ จนกว่า int() จะเปลี่ยนเป็นตัวเลข / ให้ทศนิยมเสมอ ส่วน // ให้ส่วนที่เป็นจำนวนเต็ม แก้บั๊กหนึ่งแล้วอาจเจอบั๊กถัดไป จึงควรกดรันใหม่ทุกครั้งที่แก้',
  },
  notePrompt: { en: 'How did you find the second bug?', th: 'หาบั๊กตัวที่สองเจอได้อย่างไร' },
  trap: {
    line: 3, code: 'packs = lanterns / size', habit: null,
    trap: { en: 'Sharing into packs sounds like dividing with /, so / seems to count the packs.', th: 'แบ่งใส่แพ็กฟังดูเหมือนการหารด้วย / เลยคิดว่า / นับจำนวนแพ็กได้' },
    rule: { en: '/ always gives a decimal: 17 / 5 is 3.4. Whole packs need //: 17 // 5 is 3.', th: '/ ให้ทศนิยมเสมอ: 17 / 5 ได้ 3.4 ถ้าต้องการแพ็กที่เต็มให้ใช้ //: 17 // 5 ได้ 3' },
  },
};
