// POSN Computer Olympiad camp 1/2562 theory paper (theory2562.pdf). Cover: 8 questions, 30 points, 3 hours
// (09.00-12.00); rule 4: "answer in the box provided; other space may be used for working". Official paper:
//   module posn-2562 = e1300000-0000-4000-8000-000000002562; lessons posn-2562-qN = f1300000-0000-4000-8000-0000256200QQ.
import { emptyWorksheet, serializeWorksheet } from '../trace-core.ts';
import type { CompiledTrace, Copy, Paper, TraceLesson, TraceTable } from '../types.ts';

const c = (en: string, th: string): Copy => ({ en, th });
export const theory2562: Paper = {
  id: 'theory2562', year: 2562, questions: 8, points: 30, minutes: 180,
  name: c('POSN Computer Olympiad camp 1/2562 theory paper', 'ข้อสอบภาคทฤษฎี คอมพิวเตอร์โอลิมปิก สอวน. ค่ายที่ 1/2562'),
};

// ---- Question 2 --------------------------------------------------------------------------------------------------
// Page 3, question 2 (4 points). Tokens exactly as printed. The paper uses a proportional font; the indentation is the
// paper's own (text layer 5 / 8 / 11 spaces, and the page image agrees: 24 / 39 / 54 px at about 4.9 px per space).
// No printed line numbers, so the code counts from 1. Must equal exams/posn-2562-q2.display.txt (test).
// Evidence: MSVC 19.51, 206 steps, stdout "504\n". Clean-copy fixes as 2560 Q1-Q3 (conio.h/getch, int main(void)).
// Rows (E3 event rows): one row for each pass of the for on line 6 in which the if on line 8 is TRUE: 9 rows
// (x = 0, 7, …, 56), not the 61 passes. The for's FALSE check (x = 61) is {exit} and where an extra row stops.
// Lines 10 and 11 have the same text, so the two sum columns are told apart by their line (ids sum10 / sum11).
// No {series}: the column before the guard is sum after line 10, not a list of addends (the x values add up to 252,
// a forbidden trap, so "x + x + …" cannot be written either).
const q2Table: TraceTable = {
  round: { line: 6, hl: 'x<=60', var: 'x' },
  rowsWhen: [{ line: 8, hl: '(x%7)==0' }],
  columns: [
    // No faint formula: 'x + 7' would give away which x pass line 8.
    { id: 'x', var: 'x', line: 8, code: 'x', at: 'start', guide: '' },
    { id: 'sum10', var: 'sum', line: 10, code: 'sum = sum+x;', guide: 'sum + x' },
    { id: 'sum11', var: 'sum', line: 11, code: 'sum = sum+x;', guard: true, guide: 'sum + x' },
  ],
  // 9 rows; room for a wrong 10th (x = 63), which pauses the replay as "extra" at the for's exit.
  example: 1, startRows: 3, maxRows: 12,
};

export const posn2562q2: TraceLesson = {
  format: 'trace', id: 'posn-2562-q2', module: 'posn-2562', order: 5, time: 15,
  title: c('POSN 2562 · Question 2: find the output', 'สอวน. 2562 ข้อ 2: หาผลลัพธ์ของโปรแกรม'),
  paper: theory2562, number: 2, points: 4,
  // TH is the paper's own words (p.3: "จงเขียนผลลัพธ์จากการทำงานของโปรแกรมต่อไปนี้ (4 คะแนน)"); EN is our translation.
  prompt: c('Write the output of the following program.', 'จงเขียนผลลัพธ์จากการทำงานของโปรแกรมต่อไปนี้'),
  citation: c('theory2562.pdf · page 3 · question 2', 'theory2562.pdf · หน้า 3 · ข้อ 2'),
  source: c(
    'Question from the POSN camp 1/2562 theory paper (theory2562.pdf, page 3, question 2), shown as printed. The answer and every replayed value come from this C program compiled with Microsoft C 19.51; the hints, working space and replay are our practice aids.',
    'โจทย์จากข้อสอบภาคทฤษฎี สอวน. ค่ายที่ 1/2562 (theory2562.pdf หน้า 3 ข้อ 2) แสดงตามต้นฉบับ คำตอบและทุกค่าในรีเพลย์มาจากการคอมไพล์โปรแกรม C นี้ด้วย Microsoft C 19.51 ส่วนคำใบ้ พื้นที่ทด และรีเพลย์เป็นตัวช่วยฝึกที่เราทำขึ้น',
  ),
  code: [
    '#include "stdio.h"',
    '#include "conio.h"',
    'main()',
    '{',
    '     int x,sum = 0;',
    '     for(x=0;x<=60;x++)',
    '     {',
    '        if ((x%7)==0)',
    '        {',
    '           sum = sum+x;',
    '           sum = sum+x;',
    '        }',
    '     }',
    '     printf("%d\\n",sum);',
    '     getch();',
    '}',
  ].join('\n'),
  spacing: 'edges-free', answerInput: 'numeric',
  table: q2Table,
  // The row check (line 8) is an if whose then-lines are 10-11 (its { } block). The for on line 6 holds the rows (no
  // entry). Checked against the trace (conditionProblems = []): true -> line 10 next; false -> line 6 (x++) next.
  conditions: [{ line: 8, hl: '(x%7)==0', role: 'if', then: [10, 11] }],
  // rowCopy (E3) words the table in rows; this names the three columns, because lines 10 and 11 look the same.
  copy: {
    workingHelp: c('Optional, like the spare space on the paper. Write one row for each time line 8 is true, in order: the x that passed the check, then the sum line 10 makes, then the sum line 11 makes.',
      'ไม่บังคับ เหมือนพื้นที่ว่างในกระดาษข้อสอบ เขียนหนึ่งแถวทุกครั้งที่บรรทัด 8 เป็นจริง เรียงตามลำดับ: x ที่ผ่านเงื่อนไข แล้วตามด้วย sum ที่บรรทัด 10 คำนวณได้ และ sum ที่บรรทัด 11 คำนวณได้'),
  },
  // Step 28 = line 11 in row 2 (x = 7): line 10 has just made sum 7; line 11 makes it 14. The trap (the repeated line)
  // is exactly this step. The free replay ends at step 26 (row 2's TRUE check); hint 1 opens up to step 49.
  quiz: [{
    at: 28, var: 'sum',
    prompt: c('Line 10 has just made sum {before}, and x is {x}. Line 11 is the same line again: sum = sum+x. What will sum be?',
      'บรรทัด 10 เพิ่งทำให้ sum เป็น {before} และ x เป็น {x} บรรทัด 11 เป็นบรรทัดเดิมซ้ำอีกครั้ง: sum = sum+x แล้ว sum จะเป็นเท่าไร?'),
    why: c('Line 11 runs too. It adds x again to the sum that line 10 has just made: {before} + {x}. So every x that passes line 8 is added twice.',
      'บรรทัด 11 ก็ทำงานด้วย และบวก x อีกครั้งเข้ากับ sum ที่บรรทัด 10 เพิ่งคำนวณ: {before} + {x} x ทุกค่าที่ผ่านบรรทัด 8 จึงถูกบวกสองครั้ง'),
    notYet: c('Not yet. Line 11 is not a copy to skip: the computer runs it, using the sum that line 10 has just made.',
      'ยังไม่ใช่ บรรทัด 11 ไม่ใช่บรรทัดซ้ำที่ข้ามได้ คอมพิวเตอร์ทำบรรทัดนี้ด้วย โดยใช้ sum ที่บรรทัด 10 เพิ่งคำนวณ'),
  }],
  hints: [
    c('Lines 10 and 11 run only when line 8 is true, and (x%7)==0 means x is divisible by 7 (no remainder). Which x from 0 to 60 pass? Then look closely at lines 10 and 11: how many times is each of those x added?',
      'บรรทัด 10 และ 11 ทำงานเฉพาะเมื่อบรรทัด 8 เป็นจริง และ (x%7)==0 คือ x หารด้วย 7 ลงตัว (ไม่มีเศษ) {learner}ลองดูว่า x ตั้งแต่ 0 ถึง 60 ค่าไหนผ่านบ้าง แล้วดูบรรทัด 10 กับ 11 ให้ดี: x แต่ละค่าที่ผ่านถูกบวกกี่ครั้ง?'),
    c('The x that pass line 8 are the multiples of 7 from 0 to 56 (0%7 is 0, and 63 is past 60). Lines 10 and 11 are the same line written twice, and both run, so each of these x is added two times. Add the multiples up, then double the total.',
      'x ที่ผ่านบรรทัด 8 คือพหุคูณของ 7 ตั้งแต่ 0 ถึง 56 (0%7 เป็น 0 และ 63 เกิน 60 แล้ว) บรรทัด 10 กับ 11 เป็นบรรทัดเดียวกันที่เขียนซ้ำสองครั้ง และทำงานทั้งคู่ x แต่ละค่าจึงถูกบวกสองครั้ง {learner}ลองบวกพหุคูณเหล่านี้ แล้วคูณผลรวมด้วย 2'),
  ],
  // No {series} (see the table note). {sums} = sum after line 11 in each row; {total} would equal {output}.
  worked: c(
    'The program prints {output}. The loop tries every x while x<=60 is true, but lines 10 and 11 run only when line 8 is true: x%7 must be 0, so x is a multiple of 7. That happens {rounds} times, for the multiples of 7 from {first} to {last}. Lines 10 and 11 are the same line, and both run, so each of these x is added twice: after each row, sum is {sums}. x = 0 passes the check too, but adding 0 changes nothing. When x<=60 becomes false, the loop ends and printf prints {output}.',
    'โปรแกรมพิมพ์ {output} ลูปลองทุกค่า x ขณะที่ x<=60 เป็นจริง แต่บรรทัด 10 และ 11 ทำงานเฉพาะเมื่อบรรทัด 8 เป็นจริง: x%7 ต้องเป็น 0 นั่นคือ x เป็นพหุคูณของ 7 ซึ่งเกิดขึ้น {rounds} ครั้ง คือพหุคูณของ 7 ตั้งแต่ {first} ถึง {last} บรรทัด 10 และ 11 เป็นบรรทัดเดียวกันและทำงานทั้งคู่ x แต่ละค่าจึงถูกบวกสองครั้ง หลังจบแต่ละแถว sum เป็น {sums} ส่วน x = 0 ก็ผ่านเงื่อนไขด้วย แต่บวก 0 แล้วค่าไม่เปลี่ยน เมื่อ x<=60 เป็นเท็จ ลูปจบ แล้ว printf พิมพ์ {output}',
  ),
  habits: [
    c('int x,sum = 0; gives a value to sum only. x has no value until line 6 puts 0 in it.', 'int x,sum = 0; ให้ค่าเฉพาะ sum ส่วน x ยังไม่มีค่าจนกว่าบรรทัด 6 จะใส่ 0 ให้'),
    c('(x%7)==0 is true when x divided by 7 leaves no remainder. Check the first value too: 0%7 is 0, so x = 0 passes.', '(x%7)==0 เป็นจริงเมื่อ x หารด้วย 7 แล้วไม่มีเศษ ตรวจค่าแรกด้วย: 0%7 เป็น 0 x = 0 จึงผ่าน'),
    c('The braces { } after the if hold both line 10 and line 11, so both run every time line 8 is true.', 'วงเล็บปีกกา { } หลัง if ครอบทั้งบรรทัด 10 และบรรทัด 11 ทั้งสองบรรทัดจึงทำงานทุกครั้งที่บรรทัด 8 เป็นจริง'),
    c('Two lines that look the same are not a misprint: the computer runs every line, so count each one.', 'สองบรรทัดที่หน้าตาเหมือนกันไม่ใช่การพิมพ์ผิด คอมพิวเตอร์ทำทุกบรรทัด จึงต้องนับทุกบรรทัด'),
    c('x<=60 lets x reach 60, but the last multiple of 7 up to 60 is {last}.', 'x<=60 ทำให้ x ไปได้ถึง 60 แต่พหุคูณของ 7 ตัวสุดท้ายที่ไม่เกิน 60 คือ {last}'),
    c('Only printf prints. getch() just waits for a key.', 'มีแค่ printf ที่พิมพ์ออกมา getch() แค่รอให้กดปุ่ม'),
  ],
  recap: {
    did: c('You answered a real POSN camp 1 question by hand, like the real test, then checked each time line 8 was true against the computer’s recorded trace.',
      'ตอบข้อสอบ สอวน. ค่าย 1 ของจริงด้วยมือเหมือนสอบจริง แล้วตรวจทุกครั้งที่บรรทัด 8 เป็นจริงกับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('The loop checked line 8 for every x from 0 to 60, but lines 10 and 11 ran only {rounds} times, for the multiples of 7 from {first} to {last}. Each time, x was added to sum twice, so sum went {sums}.',
      'ลูปตรวจบรรทัด 8 ทุกค่า x ตั้งแต่ 0 ถึง 60 แต่บรรทัด 10 และ 11 ทำงานแค่ {rounds} ครั้ง คือเมื่อ x เป็นพหุคูณของ 7 ตั้งแต่ {first} ถึง {last} แต่ละครั้ง x ถูกบวกเข้า sum สองครั้ง sum จึงเป็น {sums} ตามลำดับ'),
    bigIdea: c('Every line runs, even one that repeats the line before it. First find which x pass the check, then count how many times each one is added.',
      'ทุกบรรทัดทำงาน แม้แต่บรรทัดที่ซ้ำกับบรรทัดก่อนหน้า หา x ที่ผ่านเงื่อนไขให้ได้ก่อน แล้วนับว่าแต่ละค่าถูกบวกกี่ครั้ง'),
    tryAtHome: c('On paper, change the 7 on line 8 to 5 and trace it in a table, one row for each time line 8 is true. Ask someone at home to check each row with you.',
      'บนกระดาษ ลองเปลี่ยน 7 ในบรรทัด 8 เป็น 5 แล้วไล่โค้ดลงตาราง เขียนหนึ่งแถวทุกครั้งที่บรรทัด 8 เป็นจริง ชวนคนที่บ้านช่วยตรวจทีละแถว'),
  },
  notePrompt: c('Lines 10 and 11 look the same. What does the second one do, and how will you spot a line like this next time?', 'บรรทัด 10 กับ 11 หน้าตาเหมือนกัน บรรทัดที่สองทำอะไร และครั้งหน้า{learner}จะสังเกตบรรทัดแบบนี้อย่างไร?'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  narration: {
    // The only decl step is line 5 (x=0 on line 6 is recorded as an init step).
    decl: c('Line 5: int x,sum = 0; makes two boxes, x and sum. Only sum gets a value (0). x has no value yet.', 'บรรทัด 5: int x,sum = 0; สร้างกล่อง 2 กล่อง คือ x และ sum มีแค่ sum ที่ได้ค่า (0) ส่วน x ยังไม่มีค่า'),
  },
  lineNotes: {
    // Thai notes start with a word: a leading symbol would run into the line number before it ("บรรทัด 8 %").
    8: c('% gives the remainder after dividing: (x%7)==0 means x is a multiple of 7.', 'เครื่องหมาย % ให้เศษจากการหาร (x%7)==0 จึงหมายถึง x เป็นพหุคูณของ 7'),
    11: c('Same code as line 10, and it runs too: x is added again.', 'โค้ดเหมือนบรรทัด 10 และบรรทัดนี้ก็ทำงานด้วย: บวก x อีกครั้ง'),
  },
  // Each is the output of a misreading compiled with MSVC 19.51 (scratch variants, not shipped, all warning-free):
  //   252 line 11 skipped (each x added once); 630 x reaches 63; 315 both (once, up to 63); 2082 the if holds only
  //   line 10 (braces ignored); 3660 the if ignored; 3156 != instead of ==.
  // Not forbidden although compiled: 42 ((x/7)==0) and 392 (56 left out) are real sums after rows 3 and 8 ({sums});
  // 504 again for x<60 or for starting at x = 1 (same output, not a trap).
  forbidden: ['252', '630', '315', '2082', '3660', '3156'],
  starter: serializeWorksheet(emptyWorksheet(q2Table)),
  trace: () => import('../traces/posn-2562-q2.trace.json').then(module => module.default as CompiledTrace),
};
