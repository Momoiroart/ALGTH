// POSN Python module 1, lesson 5 (B4): the module's challenge, written like a camp 1 selection-test programming task
// (input and output spelled out, limits, hidden tests). Our own task, no paper's wording. It practises known ideas
// (int(input()), // and %, print with spaces), so "Show me how" gives a plan and the key lines only (showHow 'partial').
// Every case and its CPython output are in ../../../pycode-keys/posn-pyc1-challenge.json (never bundled).
import type { PyCodeLesson } from '../types.ts';

export const posnPyc1Challenge: PyCodeLesson = {
  format: 'py-code', id: 'posn-pyc1-challenge', module: 'posn-py-values', order: 5, time: 20, language: 'python', mode: 'write',
  showHow: 'partial',
  title: { en: 'Challenge: the festival clock', th: 'โจทย์ท้าทาย: นาฬิกางานเทศกาล' },
  story: {
    en: 'The lantern festival clock counts only seconds since the festival began. Wun wants it shown as days, hours, minutes and seconds.',
    th: 'นาฬิกาของงานเทศกาลโคมนับแค่จำนวนวินาทีตั้งแต่งานเริ่ม วุ่นอยากให้แสดงเป็นวัน ชั่วโมง นาที และวินาที {learner} ลองเขียนโปรแกรมให้วุ่นดูนะ',
  },
  prompt: {
    en: 'Input: 1 line, a whole number n, the seconds since the festival began (0 ≤ n ≤ 1,000,000,000). Output: 1 line with 4 whole numbers: days, hours, minutes and seconds, with 1 space between them. Hours are 0 to 23, minutes and seconds are 0 to 59. In the example we enter 90061: that is 1 day, 1 hour, 1 minute and 1 second. Press \'Run\' to try it, then press \'Check\'. The hidden tests try the smallest and the biggest n too.',
    th: 'ข้อมูลเข้า: 1 บรรทัด เป็นจำนวนเต็ม n คือจำนวนวินาทีตั้งแต่งานเริ่ม (0 ≤ n ≤ 1,000,000,000) ข้อมูลออก: 1 บรรทัด มีจำนวนเต็ม 4 ตัว คือ วัน ชั่วโมง นาที และวินาที คั่นด้วยช่องว่าง 1 ช่อง ชั่วโมงมีค่า 0 ถึง 23 นาทีและวินาทีมีค่า 0 ถึง 59 ในตัวอย่าง เราป้อน 90061 ซึ่งคือ 1 วัน 1 ชั่วโมง 1 นาที และ 1 วินาที กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\' ชุดที่ซ่อนไว้ลองทั้ง n ที่น้อยที่สุดและมากที่สุดด้วย',
  },
  starter: '# Read n, then print: days hours minutes seconds\n',
  visibleCases: [{ id: 'case-1', input: ['90061'] }],
  hints: [
    { en: 'Take the biggest unit out first: the whole days with //, then keep what is left with %. Do the same for hours, then minutes. What is left at the end is the seconds.', th: 'แยกหน่วยที่ใหญ่ที่สุดออกก่อน: หาจำนวนวันเต็มด้วย // แล้วเก็บส่วนที่เหลือด้วย % ทำแบบเดียวกันกับชั่วโมง แล้วก็นาที ส่วนที่เหลือสุดท้ายคือวินาที',
      math: [
        { en: '1 day = 24 × 60 × 60 = 86400 seconds; 1 hour = 60 × 60 = 3600 seconds; 1 minute = 60 seconds', th: '1 วัน = 24 × 60 × 60 = 86400 วินาที 1 ชั่วโมง = 60 × 60 = 3600 วินาที 1 นาที = 60 วินาที' },
        { en: 'whole units = n // size; left over = n % size', th: 'จำนวนหน่วยเต็ม = n // ขนาดของหน่วย ส่วนที่เหลือ = n % ขนาดของหน่วย' },
        { en: 'print(a, b) puts 1 space between a and b', th: 'print(a, b) เว้นวรรค 1 ช่องระหว่าง a กับ b' },
      ] },
    { en: 'One way, one line each:\nn = int(input())\ndays = n // 86400\nhours = n % 86400 // 3600\nminutes = n % 3600 // 60\nseconds = n % 60\nprint(days, hours, minutes, seconds)', th: 'วิธีหนึ่ง เขียนทีละบรรทัด:\nn = int(input())\ndays = n // 86400\nhours = n % 86400 // 3600\nminutes = n % 3600 // 60\nseconds = n % 60\nprint(days, hours, minutes, seconds)',
      math: [
        { en: '90061 // 86400 = 1 day, and 90061 % 86400 = 3661 seconds left', th: '90061 // 86400 = 1 วัน และ 90061 % 86400 = เหลือ 3661 วินาที' },
        { en: '3661 // 3600 = 1 hour, and 3661 % 3600 = 61 seconds left', th: '3661 // 3600 = 1 ชั่วโมง และ 3661 % 3600 = เหลือ 61 วินาที' },
        { en: '61 // 60 = 1 minute, and 61 % 60 = 1 second', th: '61 // 60 = 1 นาที และ 61 % 60 = 1 วินาที' },
        { en: 'So the screen shows the numbers 1, 1, 1 and 1 on 1 line, with a space between each', th: 'จอจึงขึ้นเลข 1, 1, 1 และ 1 ในบรรทัดเดียว เว้นวรรคระหว่างแต่ละตัว' },
      ] },
  ],
  recap: {
    en: 'To split a big number into units, take the biggest unit out with // and keep the rest with %, then repeat with the next unit. Check the edges: n = 0, exactly 1 day, and the biggest n.',
    th: 'การแยกเลขก้อนใหญ่ออกเป็นหน่วย ให้แยกหน่วยที่ใหญ่ที่สุดด้วย // แล้วเก็บส่วนที่เหลือด้วย % แล้วทำซ้ำกับหน่วยถัดไป อย่าลืมลองค่าที่ขอบ: n = 0, 1 วันพอดี และ n ที่มากที่สุด',
  },
  notePrompt: { en: 'Which test did you try by hand before pressing \'Check\'?', th: 'ก่อนกด \'ตรวจคำตอบ\' ได้ลองคิดชุดไหนด้วยมือบ้าง' },
  trap: {
    line: null, code: 'hours = n // 3600', habit: null,
    trap: { en: 'Working out the hours from the full n, before the whole days are taken out, looks right.', th: 'หาจำนวนชั่วโมงจาก n ทั้งก้อน ก่อนแยกวันเต็มออก ดูเหมือนจะถูก' },
    rule: { en: 'On the full n, n // 3600 also counts the hours inside the whole days. Take the remainder first (n = n % 86400), or write hours = n % 86400 // 3600.', th: 'ถ้าใช้ n ทั้งก้อน n // 3600 จะนับชั่วโมงที่อยู่ในวันเต็มไปด้วย ให้เก็บเศษก่อน (n = n % 86400) หรือเขียน hours = n % 86400 // 3600' },
  },
};
