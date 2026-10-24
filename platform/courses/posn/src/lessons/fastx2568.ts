// fastxpson (the Owner 11 Oct: "Teach them in Python"; 12 Oct: their own Python section, the child types the output):
// the POSN computer camp 1 selection test of 31 August 2568 (exams/FastXPson/pdfs/posn1-68.pdf, 18 pages, 13.00-16.00).
// Its code is Python. Every answer and replayed value comes from CPython running the code exactly as printed
// (scripts/py-trace.py); the paper's four choices are kept for the recap.
import { emptyWorksheet, serializeWorksheet } from '../trace-core.ts';
import type { CompiledTrace, Copy, Paper, TraceLesson, TraceTable } from '../types.ts';

const c = (en: string, th: string): Copy => ({ en, th });
export const fastx2568: Paper = {
  id: 'posn1-68', year: 2568, questions: 60, points: 65, minutes: 180,
  name: c('POSN computer camp 1 selection test, 31 August 2568', 'ข้อสอบวิชาคอมพิวเตอร์ คัดเลือกเข้าค่าย 1 สอวน. (31 สิงหาคม 2568)'),
};

// Page 8, question 33 (1 point, part 2). 4-space indents as printed. Must equal exams/posn-py2568-q33.display.txt (test).
// Evidence: CPython 3.14.6, 15 steps, prints "6". Three rounds: line 6 runs only in the first (x is 4, not a multiple of
// 3); in rounds 2 and 3 x is 3 and then 6, and continue jumps back to line 2 before line 6.
const q33Table: TraceTable = {
  round: { line: 2, hl: 'x < 5', var: 'x' },
  columns: [
    { id: 'x', var: 'x', line: 2, code: 'x', at: 'start', guide: '' },
    { id: 'x3', var: 'x', line: 3, code: 'x = x + 3', guard: true, guide: 'x + 3' },
    // Only the rounds where x % 3 == 0 is false reach line 6: the others leave this cell blank.
    { id: 'x6', var: 'x', line: 6, code: 'x = x - 4', sparse: true, guide: 'x - 4' },
  ],
  // Three rounds, two for the child: too few for Jump ahead to have a far round (TraceTable.short).
  example: 1, startRows: 3, maxRows: 8, short: true,
};

export const posn168q33: TraceLesson = {
  format: 'trace', id: 'posn-py2568-q33', module: 'posn-py-loops', order: 405, time: 15, language: 'python',
  title: c('POSN camp 1 test 2568 · Question 33: what does it print?', 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2568 ข้อ 33: โปรแกรมพิมพ์อะไร'),
  paper: fastx2568, number: 33, points: 1,
  prompt: c('What does this program print?', 'โปรแกรมนี้พิมพ์คำตอบอะไร'),
  citation: c('posn1-68.pdf · page 8 · question 33', 'posn1-68.pdf · หน้า 8 · ข้อ 33'),
  source: c(
    'Question from the POSN computer camp 1 selection test of 31 August 2568 (posn1-68.pdf, page 8, question 33), shown as printed (on the paper it is multiple choice). The answer and every replayed value come from this Python program run with CPython 3.14; the hints, working space and replay are our practice aids.',
    'โจทย์จากข้อสอบวิชาคอมพิวเตอร์เพื่อคัดเลือกเข้าค่าย 1 สอวน. วันที่ 31 สิงหาคม 2568 (posn1-68.pdf หน้า 8 ข้อ 33) แสดงตามต้นฉบับ (ในข้อสอบเป็นแบบเลือกตอบ) คำตอบและทุกค่าในรีเพลย์มาจากการรันโปรแกรม Python นี้ด้วย CPython 3.14 ส่วนคำใบ้ พื้นที่ทด และรีเพลย์เป็นตัวช่วยฝึกที่เราทำขึ้น',
  ),
  code: [
    'x = 1',
    'while x < 5:',
    '    x = x + 3',
    '    if x % 3 == 0:',
    '        continue',
    '    x = x - 4',
    'print(x)',
  ].join('\n'),
  spacing: 'edges-free', answerInput: 'numeric',
  table: q33Table,
  conditions: [{ line: 4, hl: 'x % 3 == 0', role: 'if', then: 5 }],
  // Step 6 = round 2, line 3: x is 0 after round 1's line 6. The new x is a multiple of 3, so line 6 will be skipped.
  quiz: [{
    at: 6, var: 'x',
    prompt: c('Round 2 starts with x = {before}. Line 3 runs: x = x + 3. What will x be?', 'รอบที่ 2 เริ่มด้วย x = {before} บรรทัด 3 ทำงาน: x = x + 3 แล้ว x จะเป็นเท่าไร?'),
    why: c('{before} + 3 = 3, and 3 % 3 is 0: this time line 4 is true, so continue skips line 6.', '{before} + 3 = 3 และ 3 % 3 เป็น 0 รอบนี้บรรทัด 4 จึงเป็นจริง continue จะข้ามบรรทัด 6'),
    notYet: c('Not yet. Line 3 adds 3 to the x in the box right now, which is {before}.', 'ยังไม่ใช่ บรรทัด 3 บวก 3 เข้ากับ x ที่อยู่ในกล่องตอนนี้ ซึ่งคือ {before}'),
  }],
  hints: [
    { ...c('Trace one round slowly: line 3 adds 3 to x. Then line 4 asks whether x is a multiple of 3. If it is, continue jumps straight back to line 2, and x = x - 4 does not run in that round.',
      '{learner}ลองไล่ช้า ๆ ทีละรอบ: บรรทัด 3 บวก 3 ให้ x แล้วบรรทัด 4 ถามว่า x เป็นพหุคูณของ 3 ไหม\nถ้าใช่ continue จะกระโดดกลับไปบรรทัด 2 ทันที และ x = x - 4 จะไม่ทำงานในรอบนั้น'),
      math: [
        c('x % 3 is the remainder after dividing x by 3; x % 3 == 0 means 3 goes into x exactly (x is a multiple of 3).',
          'x % 3 คือเศษจากการหาร x ด้วย 3 ดังนั้น x % 3 == 0 แปลว่า 3 หาร x ลงตัว (x เป็นพหุคูณของ 3)'),
        c('A round that reaches x = x - 4 does + 3 − 4: x ends 1 lower than it started.',
          'รอบที่ไปถึง x = x - 4 ทำ + 3 − 4: x จบรอบน้อยกว่าตอนเริ่ม 1'),
        c('A round where x % 3 == 0 does only + 3, then continue.',
          'รอบที่ x % 3 == 0 ทำแค่ + 3 แล้ว continue'),
      ] },
    { ...c('Write down x after line 3 in every round, then check it against line 4 before you decide whether x = x - 4 runs. The loop stops when x < 5 is false at line 2.',
      '{learner}เขียนค่า x หลังบรรทัด 3 ของทุกรอบ แล้วตรวจกับบรรทัด 4 ก่อนตัดสินว่า x = x - 4 ทำงานไหม\nลูปหยุดเมื่อ x < 5 ที่บรรทัด 2 เป็นเท็จ'),
      math: [
        c('Round 1: x = 1 + 3 = 4; 4 % 3 = 1, not 0, so line 6 runs: x = 4 − 4 = 0.',
          'รอบที่ 1: x = 1 + 3 = 4; 4 % 3 = 1 ไม่ใช่ 0 บรรทัด 6 จึงทำงาน: x = 4 − 4 = 0'),
        c('Round 2: x = 0 + 3 = 3; 3 % 3 = 0, so continue (line 6 is skipped).',
          'รอบที่ 2: x = 0 + 3 = 3; 3 % 3 = 0 จึง continue (ข้ามบรรทัด 6)'),
        c('Round 3: x = 3 + 3 = {exit}; {exit} % 3 = 0, continue again.',
          'รอบที่ 3: x = 3 + 3 = {exit}; {exit} % 3 = 0 จึง continue อีกครั้ง'),
        c('Line 2: {exit} < 5 is false, the loop ends after {rounds} rounds, and print(x) prints {output}.',
          'บรรทัด 2: {exit} < 5 เป็นเท็จ ลูปจบหลัง {rounds} รอบ แล้ว print(x) พิมพ์ {output}'),
      ] },
  ],
  worked: c(
    'The program prints {output}. In round 1, line 3 makes x 4; 4 % 3 is 1, so line 6 runs and x goes back to 0. In round 2, x becomes 3; 3 % 3 is 0, so continue jumps back to line 2 and line 6 is skipped. In round 3, x becomes {exit} and continue runs again. Now x < 5 is false, the loop ends after {rounds} rounds and print(x) prints {output}.',
    'โปรแกรมพิมพ์ {output} ในรอบที่ 1 บรรทัด 3 ทำให้ x เป็น 4 และ 4 % 3 เป็น 1 บรรทัด 6 จึงทำงานและ x กลับเป็น 0 ต่อมาในรอบที่ 2 ค่าของ x เป็น 3 และ 3 % 3 เป็น 0 ดังนั้น continue จึงกระโดดกลับไปบรรทัด 2 และข้ามบรรทัด 6 ในรอบที่ 3 ค่าของ x เป็น {exit} และ continue ทำงานอีกครั้ง ตอนนี้ x < 5 เป็นเท็จ ลูปจบหลัง {rounds} รอบ แล้ว print(x) พิมพ์ {output}',
  ),
  habits: [
    c('In Python a loop or an if owns the indented lines under it: lines 3 to 6 belong to the while, and line 5 belongs to the if.',
      'ใน Python ลูปหรือ if เป็นเจ้าของบรรทัดที่ย่อหน้าเข้าไปข้างใต้: บรรทัด 3 ถึง 6 เป็นของ while และบรรทัด 5 เป็นของ if'),
    c('continue skips the rest of the round and goes straight back to the while check. It does not end the loop: break would.',
      'continue ข้ามส่วนที่เหลือของรอบ แล้วกลับไปเช็กเงื่อนไขของ while ทันที ไม่ได้จบลูป (break ถึงจะจบลูป)'),
    c('print(x) is not indented, so it runs once, after the loop: it prints only the last x.',
      'print(x) ไม่ได้ย่อหน้า จึงทำงานครั้งเดียวหลังลูปจบ และพิมพ์แค่ค่า x สุดท้าย'),
    c('Write only what is printed: the number, nothing more.', 'เขียนเฉพาะสิ่งที่พิมพ์ออกมา คือตัวเลข ไม่เติมอะไรเพิ่ม'),
  ],
  recap: {
    did: c('You answered a real POSN camp 1 selection question by hand, like the real test, then checked every round against the computer’s recorded trace. On the paper, that answer is choice ค.', 'ตอบข้อสอบคัดเลือกค่าย 1 สอวน. ของจริงด้วยมือเหมือนสอบจริง แล้วตรวจทุกรอบกับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้ ในข้อสอบ คำตอบนี้คือตัวเลือก ค'),
    changed: c('Line 6 ran only in the first round. After that, x was a multiple of 3 every time, so continue skipped line 6 until x was too big for the loop.', 'บรรทัด 6 ทำงานแค่รอบแรก หลังจากนั้น x เป็นพหุคูณของ 3 ทุกครั้ง continue จึงข้ามบรรทัด 6 จนกระทั่ง x มากเกินกว่าที่ลูปจะทำต่อ'),
    bigIdea: c('continue does not stop a loop: it skips what is left of this round. To know which lines ran, check the if in every round before you write the next line down.', 'continue ไม่ได้หยุดลูป แต่ข้ามสิ่งที่เหลือในรอบนี้ จะรู้ว่าบรรทัดไหนทำงานต้องเช็ก if ในทุกรอบก่อนเขียนบรรทัดถัดไป'),
    tryAtHome: c('On paper, start with x = 2 instead of x = 1 and trace it in a table. Does line 6 ever run? Ask someone at home to check each row with you.', 'บนกระดาษ ลองเริ่มด้วย x = 2 แทน x = 1 แล้วไล่โค้ดลงตาราง บรรทัด 6 ได้ทำงานบ้างไหม? ชวนคนที่บ้านช่วยตรวจทีละแถว'),
  },
  notePrompt: c('Which line was the trap, and how will you spot it next time?', 'บรรทัดไหนคือกับดัก และครั้งหน้า{learner}จะสังเกตอย่างไร?'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  narration: {
    decl: c('Line 1: x = 1 makes a box called x and puts 1 in it.', 'บรรทัด 1: x = 1 สร้างกล่องชื่อ x แล้วใส่ 1 ลงไป'),
  },
  lineNotes: {
    5: c('Line 6 does not run in this round.', 'รอบนี้บรรทัด 6 จะไม่ทำงาน'),
  },
  // The paper's wrong choices (4, 5, 7) are also code line numbers here, so none can be a forbidden word.
  forbidden: [],
  starter: serializeWorksheet(emptyWorksheet(q33Table)),
  trace: () => import('../traces/posn-py2568-q33.trace.json').then(module => module.default as CompiledTrace),
};
