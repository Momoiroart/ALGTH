// "POSN1 Theory Practice (midtest AY2023)" (theory2566m-unofficial.pdf, 8 pages): an UNOFFICIAL English translation
// of the POSN Bangkok-centre camp 1 midterm, academic year 2566. Not an official POSN paper. 8 questions; the printed
// points add up to 30 (5+4+3+3+5+4+2+4); no time limit is printed.
// Ids use the unofficial range so they can never collide with an official 2566 paper:
//   module posn-2566m = e1300000-0000-4000-8000-000000025661 (official would be …-000000002566)
//   lessons posn-2566m-qN = f1300000-0000-4000-8000-0000256610QQ (official would be …-0000256600QQ)
// The paper is English: the English prompt is the paper's own words and the Thai prompt is our labelled translation.
import { emptyWorksheet, serializeWorksheet } from '../trace-core.ts';
import type { CompiledTrace, Copy, Paper, TraceLesson, TraceTable } from '../types.ts';

const c = (en: string, th: string): Copy => ({ en, th });
export const theory2566m: Paper = {
  // minutes: not printed on the paper (0 = unknown; not shown in the player).
  id: 'theory2566m', year: 2566, questions: 8, points: 30, minutes: 0,
  name: c('unofficial English translation of the POSN Bangkok-centre camp 1 midterm (AY2023)', 'ข้อสอบกลางค่าย 1 ศูนย์ สอวน. กรุงเทพฯ ปีการศึกษา 2566 ฉบับแปลภาษาอังกฤษที่ไม่เป็นทางการ'),
};
const source = (page: number, question: number): Copy => c(
  `Question ${question} from an unofficial English translation of the POSN Bangkok-centre camp 1 midterm, academic year 2023 (theory2566m-unofficial.pdf, page ${page}). It is not an official POSN paper, and the Thai prompt is our translation. The code is shown as printed. The answer and every replayed value come from this C program compiled with Microsoft C 19.51; the hints, working space and replay are our practice aids.`,
  `โจทย์ข้อ ${question} จากข้อสอบกลางค่าย 1 ศูนย์ สอวน. กรุงเทพฯ ปีการศึกษา 2566 ฉบับแปลภาษาอังกฤษที่ไม่เป็นทางการ (theory2566m-unofficial.pdf หน้า ${page}) ฉบับนี้ไม่ใช่ข้อสอบทางการของ สอวน. โจทย์ภาษาไทยเป็นคำแปลของเรา และโค้ดแสดงตามต้นฉบับ คำตอบและทุกค่าในรีเพลย์มาจากการคอมไพล์โปรแกรม C นี้ด้วย Microsoft C 19.51 ส่วนคำใบ้ พื้นที่ทด และรีเพลย์เป็นตัวช่วยฝึกที่เราทำขึ้น`,
);

// ---- Question 7 --------------------------------------------------------------------------------------------------
// Page 8, question 7 (2 points). The paper is set in a monospaced font, so the indentation is copied exactly as
// printed (measured on the page image): 4 / 4 / 9 / 13 / 4 / 2 / 2 spaces. Must equal exams/posn-2566m-q7.display.txt.
// Evidence: MSVC 19.51, 311 steps, stdout "SUM = 315 " (no newline).
// Rows = each TRUE check of the if on line 6 (x = 0, 15, 30, …, 90), not the 100 rounds of the for on line 4, so the
// lesson rewords "Round n" as "Row n" (lesson.copy). rounds.exit is the last FALSE if-check (x = 99): the text never
// uses {exit}.
const q7Table: TraceTable = {
  round: { line: 6, hl: '((x%3)==0)&&((x%5)==0)', var: 'x' },
  columns: [
    // No faint formula: any formula here ('x+15') would give away the key idea of the question.
    { id: 'x', var: 'x', line: 6, code: 'x', at: 'start', guide: '' },
    { id: 'sum', var: 'sum', line: 7, code: 'sum = sum + x;', guard: true, guide: 'sum + x' },
  ],
  example: 1, startRows: 3, maxRows: 12,
};

export const posn2566mq7: TraceLesson = {
  format: 'trace', id: 'posn-2566m-q7', module: 'posn-2566m', order: 13, time: 15,
  title: c('POSN 2566 midterm (unofficial translation) · Question 7: find the output', 'สอวน. 2566 สอบกลางค่าย (ฉบับแปลไม่เป็นทางการ) ข้อ 7: หาผลลัพธ์ของโปรแกรม'),
  paper: theory2566m, number: 7, points: 2,
  // The English paper is itself a translation (page 1: "an English translation from the POSN BKK center").
  prompt: c('Find the output of the program.', 'จงหาผลลัพธ์ของโปรแกรม (แปลจากโจทย์ฉบับภาษาอังกฤษ)'),
  citation: c('theory2566m-unofficial.pdf · page 8 · question 7', 'theory2566m-unofficial.pdf · หน้า 8 · ข้อ 7'),
  source: source(8, 7),
  code: [
    '#include <stdio.h>',
    'int sum = 0;',
    'int main(void) {',
    '    for(int x=0; x<100; x++)',
    '    {',
    '         if(((x%3)==0)&&((x%5)==0))',
    '             sum = sum + x;',
    '    }',
    '  printf("SUM = %d ",sum);',
    '  return 0;',
    '}',
  ].join('\n'),
  // "SUM = 315 ": words and spaces, so a text keyboard; the end space never counts.
  spacing: 'edges-free', answerInput: 'text',
  table: q7Table,
  // The for on line 4 is another loop; the if on line 6 is the table's rows (its TRUE checks), then-line 7.
  conditions: [
    { line: 4, hl: 'x<100', role: 'loop' },
    { line: 6, hl: '((x%3)==0)&&((x%5)==0)', role: 'if', then: 7 },
  ],
  copy: {
    round: c('Row {n}', 'แถวที่ {n}'),
    roundStart: c('when line 6 is true', 'เมื่อบรรทัด 6 เป็นจริง'),
    workingHelp: c('Optional, like the spare space on the paper. Write one row for each time line 6 is true, in order: the x that passed the check, then the sum line 7 makes.',
      'ไม่บังคับ เหมือนพื้นที่ว่างในกระดาษข้อสอบ เขียนหนึ่งแถวทุกครั้งที่บรรทัด 6 เป็นจริง เรียงตามลำดับ: x ที่ผ่านเงื่อนไข แล้วตามด้วย sum ที่บรรทัด 7 คำนวณได้'),
    workingCaption: c('Working space: one row for each time line 6 is true', 'พื้นที่ทด: เขียนหนึ่งแถวทุกครั้งที่บรรทัด 6 เป็นจริง'),
    watchExample: c('Watch row 1 (free)', 'ดูแถวที่ 1 (ฟรี)'),
    addRound: c('Add a row', 'เพิ่มแถว'),
    removeRound: c('Remove the last row', 'ลบแถวสุดท้าย'),
    maxRounds: c('The sheet has room for {n} rows.', 'กระดาษมีที่สำหรับ {n} แถว'),
    diffWrong: c('Row {round}, column “{column}”: your paper says {mine}. The replay stops just before line {line}.', 'แถวที่ {round} คอลัมน์ “{column}”: ในกระดาษเขียนว่า {mine} รีเพลย์จะหยุดก่อนบรรทัด {line}'),
    diffEmpty: c('Row {round}, column “{column}” is empty on your paper. The replay stops just before line {line}.', 'แถวที่ {round} คอลัมน์ “{column}” ยังว่างอยู่ในกระดาษ รีเพลย์จะหยุดก่อนบรรทัด {line}'),
    diffMissing: c('Your paper has {rows} rows. The replay stops after your last row, just before line {line}. What happens next?', 'ในกระดาษมี {rows} แถว รีเพลย์จะหยุดหลังแถวสุดท้ายในกระดาษ ก่อนบรรทัด {line} ต่อจากนั้นจะเกิดอะไรขึ้น?'),
    // An extra row pauses at rounds.exit, the false if-check at x = 99 ({line} = 6). The likely extra row is x = 105,
    // from misreading the loop bound, so the text points at x<100 on line 4.
    diffExtra: c('Your paper has a row the computer never makes (row {round}). The replay stops before line {line}: look again at x<100 on line 4.',
      'ในกระดาษมีแถวที่คอมพิวเตอร์ไม่ได้ทำ (แถวที่ {round}) รีเพลย์จะหยุดก่อนบรรทัด {line} ลองดู x<100 ในบรรทัด 4 อีกครั้ง'),
    diffBlank: c('Your working space is empty after the example. Fill it in row by row and hand in again: the replay then stops where your paper and the computer first differ.',
      'พื้นที่ทดยังว่างหลังแถวตัวอย่าง ลองเขียนทีละแถวแล้วส่งอีกครั้ง รีเพลย์จะหยุดตรงจุดแรกที่กระดาษต่างจากคอมพิวเตอร์'),
    watchRound: c('Watch up to the end of row {round}', 'ดูรีเพลย์ถึงจบแถวที่ {round}'),
    nextRound: c('Next row', 'แถวถัดไป'),
    sliderText: c('Step {n}, line {line}, row {round}', 'ขั้นที่ {n} บรรทัด {line} แถวที่ {round}'),
    roundNow: c('Row {round} · {var} = {value}', 'แถวที่ {round} · {var} = {value}'),
    pausedExample: c('The free replay covers the example row. Hint 1 opens more.', 'รีเพลย์ฟรีแสดงเฉพาะแถวตัวอย่าง คำใบ้ที่ 1 จะเปิดเพิ่ม'),
    paperVsComputer: c('Your paper vs the computer: {same} of {rows} rows match.', 'กระดาษเทียบกับคอมพิวเตอร์: ตรงกัน {same} จาก {rows} แถว'),
  },
  // Step 50 = line 7 in row 2 (x = 15): sum 0 -> 15. Opens with hint 1 (the free replay stops at step 49).
  quiz: [{
    at: 50, var: 'sum',
    prompt: c('sum is {before} right now. Line 6 is true for x = {x}, so line 7 runs: sum = sum + x. What will sum be?',
      'ตอนนี้ sum เป็น {before} และ x เป็น {x} ซึ่งทำให้บรรทัด 6 เป็นจริง บรรทัด 7 จึงทำงาน: sum = sum + x แล้ว sum จะเป็นเท่าไร?'),
    why: c('Line 7 adds the x that passed line 6 to the old sum: {before} + {x}. Every x that failed line 6 added nothing.',
      'บรรทัด 7 บวก x ที่ผ่านบรรทัด 6 เข้ากับ sum เดิม: {before} + {x} ส่วน x ที่ไม่ผ่านบรรทัด 6 ไม่ได้บวกอะไรเพิ่ม'),
    notYet: c('Not yet. Line 7 adds x itself, not 1, and only the x values that pass line 6 have been added so far.',
      'ยังไม่ใช่ บรรทัด 7 บวกค่า x เข้าไป ไม่ใช่บวก 1 และที่ผ่านมาบวกเฉพาะ x ที่ผ่านบรรทัด 6 เท่านั้น'),
  }],
  hints: [
    c('Line 7 runs only when line 6 is true, and && needs both parts: (x%3)==0 means x is divisible by 3 (no remainder), and (x%5)==0 means x is divisible by 5. Try a few x by hand: 3, 5, 10, 15. Which of them reach line 7?',
      'บรรทัด 7 ทำงานเฉพาะเมื่อบรรทัด 6 เป็นจริง และ && ต้องจริงทั้งสองฝั่ง: (x%3)==0 คือ x หารด้วย 3 ลงตัว (ไม่มีเศษ) และ (x%5)==0 คือ x หารด้วย 5 ลงตัว {learner}ลองไล่ x บางค่าด้วยมือ: 3, 5, 10, 15 ค่าไหนไปถึงบรรทัด 7 บ้าง?'),
    c('A number divisible by both 3 and 5 is a multiple of 15. List the multiples of 15 that are smaller than 100, starting at 0 (0%3 and 0%5 are both 0), and add them up. Then write the answer the way printf prints it: the word SUM, the spaces around =, then the number.',
      'จำนวนที่หารด้วย 3 ลงตัวและหารด้วย 5 ลงตัว คือพหุคูณของ 15 {learner}ลองเขียนพหุคูณของ 15 ที่น้อยกว่า 100 โดยเริ่มจาก 0 (0%3 และ 0%5 เป็น 0 ทั้งคู่) แล้วบวกกัน จากนั้นเขียนคำตอบตามที่ printf พิมพ์: คำว่า SUM ช่องว่างรอบเครื่องหมาย = แล้วตามด้วยตัวเลข'),
  ],
  worked: c(
    'The program prints {output}. The loop tries every x while x<100 is true, but line 7 runs only when line 6 is true: x%3 and x%5 must both be 0, so x is a multiple of 15. Line 7 runs {rounds} times and adds {series} = {total}. x = 0 passes the check too, but adding 0 changes nothing. When x<100 becomes false, the loop ends. printf then prints the word SUM, the spaces around =, the value of sum and one more space: {output}.',
    'โปรแกรมพิมพ์ {output} ลูปลองทุกค่า x ขณะที่ x<100 เป็นจริง แต่บรรทัด 7 ทำงานเฉพาะเมื่อบรรทัด 6 เป็นจริง: x%3 และ x%5 ต้องเป็น 0 ทั้งคู่ นั่นคือ x เป็นพหุคูณของ 15 บรรทัด 7 ทำงาน {rounds} ครั้ง และบวก {series} = {total} x = 0 ก็ผ่านเงื่อนไขด้วย แต่บวก 0 แล้วค่าไม่เปลี่ยน เมื่อ x<100 เป็นเท็จ ลูปจบ แล้ว printf พิมพ์คำว่า SUM ช่องว่างรอบเครื่องหมาย = ค่าของ sum และช่องว่างอีกหนึ่งช่อง: {output}',
  ),
  habits: [
    c('int sum = 0; sits outside main, so sum already holds 0 when main starts.', 'int sum = 0; อยู่นอก main sum จึงมีค่า 0 ตั้งแต่ก่อน main เริ่มทำงาน'),
    c('An if without { } controls only the next statement: line 7 runs only when line 6 is true.', 'if ที่ไม่มี { } ควบคุมแค่คำสั่งเดียวที่อยู่ถัดไป: บรรทัด 7 ทำงานเฉพาะเมื่อบรรทัด 6 เป็นจริง'),
    c('&& is true only when both sides are true. Divisible by 3 and by 5 means divisible by 15.', '&& เป็นจริงเมื่อทั้งสองฝั่งเป็นจริงเท่านั้น หารด้วย 3 ลงตัวและหารด้วย 5 ลงตัว ก็คือหารด้วย 15 ลงตัว'),
    c('Check the first value too: 0%3 and 0%5 are both 0, so x = 0 passes line 6.', 'ตรวจค่าแรกด้วย: 0%3 และ 0%5 เป็น 0 ทั้งคู่ x = 0 จึงผ่านบรรทัด 6'),
    c('Write exactly what is printed: the word SUM, the spaces around = and the number. The space after the number ends the line, so it doesn’t count here.',
      'เขียนให้ตรงกับที่พิมพ์ออกมา ทั้งคำว่า SUM ช่องว่างรอบเครื่องหมาย = และตัวเลข ช่องว่างหลังตัวเลขอยู่ท้ายบรรทัด จึงไม่นับในแบบฝึกนี้'),
  ],
  recap: {
    did: c('You answered a camp 1 midterm question by hand, like the real test, then checked each time line 7 ran against the computer’s recorded trace.',
      'ตอบโจทย์ข้อสอบกลางค่าย 1 สอวน. ด้วยมือเหมือนสอบจริง แล้วตรวจทุกครั้งที่บรรทัด 7 ทำงานกับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('The loop checked line 6 for every x, but line 7 ran only {rounds} times, for the multiples of 15 from {first} to {last}. sum grew {sums}.',
      'ลูปตรวจบรรทัด 6 ทุกค่า x แต่บรรทัด 7 ทำงานแค่ {rounds} ครั้ง คือเมื่อ x เป็นพหุคูณของ 15 ตั้งแต่ {first} ถึง {last} sum เพิ่มเป็น {sums}'),
    bigIdea: c('Read the condition before you trace. && needs both parts, and “divisible by 3 and by 5” is the same as “divisible by 15”, so a hundred rounds shrink to a short list to add.',
      'อ่านเงื่อนไขให้เข้าใจก่อนไล่โค้ด && ต้องจริงทั้งสองฝั่ง และ “หารด้วย 3 ลงตัวและหารด้วย 5 ลงตัว” ก็คือ “หารด้วย 15 ลงตัว” ร้อยรอบจึงเหลือแค่ไม่กี่ค่าที่ต้องบวก'),
    tryAtHome: c('On paper, change && to || and list the x from 0 to 20 that now reach line 7. Ask someone at home to check the list with you.',
      'บนกระดาษ ลองเปลี่ยน && เป็น || แล้วเขียนค่า x ตั้งแต่ 0 ถึง 20 ที่ไปถึงบรรทัด 7 ชวนคนที่บ้านช่วยตรวจด้วยกัน'),
  },
  notePrompt: c('What does && on line 6 ask for, and how will you spot a shortcut like this next time?', '&& ในบรรทัด 6 ต้องการอะไร และครั้งหน้า{learner}จะสังเกตทางลัดแบบนี้อย่างไร?'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  narration: {
    // The only decl step is line 2 (int x=0 on line 4 is recorded as an init step).
    decl: c('Line 2: int sum = 0; makes the box sum outside main and puts 0 in it before main starts.', 'บรรทัด 2: int sum = 0; สร้างกล่อง sum ไว้นอก main และใส่ค่า 0 ก่อน main เริ่มทำงาน'),
  },
  lineNotes: {
    // Thai notes start with a word: a leading symbol would run into the line number before it ("บรรทัด 7 &&").
    6: c('&&: both parts must be true.', 'เครื่องหมาย && หมายถึงต้องจริงทั้งสองฝั่ง'),
    7: c('Line 7 runs only when line 6 is true.', 'บรรทัด 7 ทำงานเฉพาะเมื่อบรรทัด 6 เป็นจริง'),
    9: c('The format ends with a space and has no \\n, so no new line follows.', 'รูปแบบข้อความลงท้ายด้วยช่องว่าง และไม่มี \\n จึงไม่ขึ้นบรรทัดใหม่'),
  },
  // Each is the output of a misreading compiled with MSVC 19.51 (scratch variants, not shipped): || instead of && ->
  // 2318; only (x%3)==0 -> 1683; only (x%5)==0 -> 950; the if ignored -> 4950; x<106 (105 included) -> 420.
  forbidden: ['2318', '1683', '950', '4950', '420'],
  starter: serializeWorksheet(emptyWorksheet(q7Table)),
  trace: () => import('../traces/posn-2566m-q7.trace.json').then(module => module.default as CompiledTrace),
};

// ---- Question 6 --------------------------------------------------------------------------------------------------
// Page 7, question 6 (4 points). Monospaced font: every space is kept exactly as printed (pixel-checked, all 19 lines),
// including the misleading indentation of lines 13-15 (the point of the question) and the two spaces in "%d  %d ".
// Must equal exams/posn-2566m-q6.display.txt. Evidence: MSVC 19.51, 41 steps, stdout "13  80 " (no newline).
// m = x; (line 7) is not a column: it does not run in round 3, and line 13 replaces m before anything uses it.
const q6Table: TraceTable = {
  round: { line: 5, hl: 'x<5', var: 'x' },
  columns: [
    { id: 'x', var: 'x', line: 5, code: 'x', at: 'start', guide: 'x++' },
    { id: 'm13', var: 'm', line: 13, code: 'm = A + B - 1;', guide: 'A + B - 1' },
    { id: 'A14', var: 'A', line: 14, code: 'A = A+2;', guide: 'A + 2' },
    { id: 'B15', var: 'B', line: 15, code: 'B = A + m;', guard: true, guide: 'A + m' },
  ],
  example: 1, startRows: 3, maxRows: 10,
};

export const posn2566mq6: TraceLesson = {
  format: 'trace', id: 'posn-2566m-q6', module: 'posn-2566m', order: 14, time: 20,
  title: c('POSN 2566 midterm (unofficial translation) · Question 6: find the output', 'สอวน. 2566 สอบกลางค่าย (ฉบับแปลไม่เป็นทางการ) ข้อ 6: หาผลลัพธ์ของโปรแกรม'),
  paper: theory2566m, number: 6, points: 4,
  prompt: c('Find the output of this program.', 'จงหาผลลัพธ์ของโปรแกรมนี้ (แปลจากโจทย์ฉบับภาษาอังกฤษ)'),
  citation: c('theory2566m-unofficial.pdf · page 7 · question 6', 'theory2566m-unofficial.pdf · หน้า 7 · ข้อ 6'),
  source: source(7, 6),
  code: [
    '#include <stdio.h>',
    'int A = 3, B = 5;',
    'int main(void) {',
    '  int m = 0;',
    '  for(int x=0; x<5; x++){',
    '     if(((A+B)%3)!=0)',
    '        m = x;',
    '     else if (m <= A)',
    '             m = B - 1;',
    '          else',
    '             if (m > B)',
    '                m = A+1;',
    '      m = A + B - 1;',
    '      A = A+2;',
    '      B = A + m;',
    '  }',
    '  printf("%d  %d ",A,B);',
    '  return 0;',
    '}',
  ].join('\n'),
  // "13  80 ": the end space never counts; the two spaces in the middle do. Text keyboard (a number pad has no space).
  spacing: 'edges-free', answerInput: 'text',
  table: q6Table,
  // The table loop (line 5) needs no entry. Checked against the trace: line 6 false -> line 8 runs next;
  // line 8 false -> line 11; line 11 false -> line 13.
  conditions: [
    { line: 6, hl: '((A+B)%3)!=0', role: 'if', then: 7, else: 8 },
    { line: 8, hl: 'm <= A', role: 'else-if', then: 9, else: 11 },
    { line: 11, hl: 'm > B', role: 'if', then: 12 },
  ],
  // Step 15 = line 15 in round 2 (x = 1): line 14 has just made A 7; B = 7 + 16. Opens with hint 1.
  quiz: [{
    at: 15, var: 'B',
    prompt: c('B is {before} right now. Line 14 has just run, and m is {m}. Line 15 runs: B = A + m. What will B be?', 'ตอนนี้ B เป็น {before} บรรทัด 14 เพิ่งทำงานไป และ m เป็น {m} บรรทัด 15 ทำงาน: B = A + m แล้ว B จะเป็นเท่าไร?'),
    why: c('Line 15 uses A as it is right now. Line 14 has already made A {A}, so B = {A} + {m}.', 'บรรทัด 15 ใช้ค่า A ที่อยู่ในกล่องตอนนี้ บรรทัด 14 ทำให้ A เป็น {A} ไปแล้ว ดังนั้น B = {A} + {m}'),
    notYet: c('Not yet. Look at A in the memory boxes: line 14 has already added 2 to it. Line 15 uses that new A.', 'ยังไม่ใช่ ลองดู A ในกล่องความจำ บรรทัด 14 บวก 2 ให้ A ไปแล้ว บรรทัด 15 ใช้ A ค่าใหม่นี้'),
  }],
  hints: [
    c('An if or else without { } controls only the one statement right after it, whatever the indenting suggests. So which lines belong to the if / else if / else chain on lines 6 to 12, and which lines run in every round?',
      'if หรือ else ที่ไม่มี { } ควบคุมแค่คำสั่งเดียวที่อยู่ถัดไป ไม่ว่าจะย่อหน้าไว้อย่างไร {learner}ลองดูว่าบรรทัดไหนอยู่ในชุด if / else if / else ของบรรทัด 6 ถึง 12 และบรรทัดไหนทำงานทุกรอบ?'),
    c('Lines 13, 14 and 15 run in every round. Line 13 replaces m before anything uses the chain’s m, so the chain cannot change A or B. Then watch the order: line 14 changes A first, and line 15 adds that new A to m. Count the rounds: when does x<5 become false?',
      'บรรทัด 13, 14 และ 15 ทำงานทุกรอบ บรรทัด 13 แทนที่ m ก่อนที่จะมีบรรทัดไหนใช้ค่า m ที่ชุด if ทำไว้ ชุด if จึงเปลี่ยน A หรือ B ไม่ได้ จากนั้นดูลำดับให้ดี: บรรทัด 14 เปลี่ยน A ก่อน แล้วบรรทัด 15 จึงนำ A ค่าใหม่ไปบวกกับ m {learner}ลองนับรอบ: x<5 จะเป็นเท็จเมื่อไร?'),
  ],
  // No {series}: this program has no running sum. {sums} = B after each round (the guard column).
  worked: c(
    'The program prints {output}: A, two spaces, B, then one more space. Lines 13, 14 and 15 run in every round, because an if or else without { } controls only the one statement after it. Line 13 replaces m, so whatever the if/else chain did never reaches A or B. Line 14 adds 2 to A first; line 15 then adds that new A to m. After each round B is {sums}. When x becomes {exit}, x<5 is false, the loop ends and printf prints {output}.',
    'โปรแกรมพิมพ์ {output} คือ A เว้นสองช่อง แล้วตามด้วย B และเว้นอีกหนึ่งช่อง บรรทัด 13, 14 และ 15 ทำงานทุกรอบ เพราะ if หรือ else ที่ไม่มี { } ควบคุมแค่คำสั่งเดียวที่อยู่ถัดไป บรรทัด 13 แทนที่ m สิ่งที่ชุด if/else ทำไว้จึงไม่ส่งผลถึง A หรือ B เลย บรรทัด 14 บวก 2 ให้ A ก่อน แล้วบรรทัด 15 จึงนำ A ค่าใหม่ไปบวกกับ m เมื่อจบแต่ละรอบ B เป็น {sums} เมื่อ x เป็น {exit} เงื่อนไข x<5 เป็นเท็จ ลูปจบ แล้ว printf พิมพ์ {output}',
  ),
  habits: [
    c('An if or else without { } controls only the one statement right after it. Indenting (the spaces before a line of code) changes nothing: the computer ignores it.', 'if หรือ else ที่ไม่มี { } ควบคุมแค่คำสั่งเดียวที่อยู่ถัดไป การย่อหน้า (ช่องว่างหน้าบรรทัดของโค้ด) ไม่ได้เปลี่ยนอะไร คอมพิวเตอร์ไม่สนใจ'),
    c('When a line puts a new value in a box, the old value is gone. Before you work hard on a value, check that a later line really uses it.', 'เมื่อบรรทัดหนึ่งใส่ค่าใหม่ลงในกล่อง ค่าเดิมจะหายไป ก่อนเสียเวลาคิดค่าใด ให้ตรวจก่อนว่ามีบรรทัดที่ทำงานทีหลังใช้ค่านั้นจริงหรือไม่'),
    c('for(int x=0; x<5; x++) runs {rounds} rounds: x = {first} … {last}. It checks x<5 before every round and runs x++ after every round.', 'for(int x=0; x<5; x++) วน {rounds} รอบ: x = {first} … {last} ตรวจ x<5 ก่อนทุกรอบ และทำ x++ หลังทุกรอบ'),
    c('Write exactly what is printed: printf("%d  %d ",A,B); puts two spaces between A and B.', 'เขียนให้ตรงกับที่พิมพ์ออกมา: printf("%d  %d ",A,B); เว้นสองช่องระหว่าง A กับ B'),
  ],
  recap: {
    did: c('You answered a camp 1 midterm question by hand, like the real test, then checked every round against the computer’s recorded trace.', 'ตอบโจทย์ข้อสอบกลางค่าย 1 สอวน. ด้วยมือเหมือนสอบจริง แล้วตรวจทุกรอบกับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('B went {sums}. The if/else chain changed m in some rounds, but line 13 replaced m every time before it was used, so the chain never changed the output.', 'B เปลี่ยนเป็น {sums} ชุด if/else เปลี่ยน m ในบางรอบ แต่บรรทัด 13 แทนที่ m ทุกครั้งก่อนจะถูกใช้ ชุดนั้นจึงไม่เคยเปลี่ยนผลลัพธ์'),
    bigIdea: c('Braces, not indenting, decide which lines an if controls. And a value only matters if a later line uses it before it is replaced.', 'วงเล็บปีกกา ไม่ใช่การย่อหน้า ที่บอกว่า if ควบคุมบรรทัดไหน และค่าหนึ่งจะมีผลก็ต่อเมื่อมีบรรทัดที่ทำงานทีหลังใช้ค่านั้น ก่อนที่ค่านั้นจะถูกแทนที่'),
    tryAtHome: c('On paper, swap lines 14 and 15 so that B = A + m runs before A = A+2, then trace it in a table, one row per round. Does the output change? Ask someone at home to check each row with you.', 'บนกระดาษ ลองสลับบรรทัด 14 กับ 15 ให้ B = A + m ทำงานก่อน A = A+2 แล้วไล่โค้ดลงตาราง รอบละหนึ่งแถว ผลลัพธ์เปลี่ยนไหม? ชวนคนที่บ้านช่วยตรวจทีละแถว'),
  },
  notePrompt: c('Which lines did the if/else chain really control, and how will you check that next time?', 'ชุด if/else ควบคุมบรรทัดไหนบ้างจริง ๆ และครั้งหน้า{learner}จะตรวจเรื่องนี้อย่างไร?'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  // Two decl steps (line 2 globals, line 4 m): one narration.decl would replace both, so lineNotes carry the detail.
  narration: {},
  lineNotes: {
    2: c('A and B are made outside main, before main starts. Every line uses these same two boxes.', 'A กับ B ถูกสร้างไว้นอก main ก่อนที่ main จะเริ่ม ทุกบรรทัดใช้กล่องสองกล่องนี้ร่วมกัน'),
    4: c('m starts at 0.', 'm เริ่มที่ 0'),
    // Thai starts with a word: a leading % would run into the line number before it ("บรรทัด 8 %").
    6: c('% gives the remainder after dividing.', 'เครื่องหมาย % ให้เศษจากการหาร'),
    7: c('Line 13 will replace this m before anything uses it.', 'บรรทัด 13 จะแทนที่ m ค่านี้ก่อนที่จะมีบรรทัดไหนใช้'),
    13: c('This runs in every round, whatever the if/else chain did, and replaces m.', 'บรรทัดนี้ทำงานทุกรอบ ไม่ว่าชุด if/else จะทำอะไร และแทนที่ค่า m เดิม'),
    15: c('Line 14 changed A just before this, so B uses the new A.', 'บรรทัด 14 เพิ่งเปลี่ยน A ก่อนหน้านี้ B จึงใช้ A ค่าใหม่'),
  },
  // Each is the output (edges trimmed) of a misreading compiled with MSVC 19.51 (scratch variants, not shipped):
  //   '13  70' B uses the OLD A (lines 14/15 swapped); '13 80' one space between the numbers; '15  107' six rounds
  //   (x<=5); '11  57' four rounds (x<4); '13  17' line 13 skipped; '3  5' lines 13-15 read as inside the last else.
  forbidden: ['13  70', '13 80', '15  107', '11  57', '13  17', '3  5'],
  starter: serializeWorksheet(emptyWorksheet(q6Table)),
  trace: () => import('../traces/posn-2566m-q6.trace.json').then(module => module.default as CompiledTrace),
};
