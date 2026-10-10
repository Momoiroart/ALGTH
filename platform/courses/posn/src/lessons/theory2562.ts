// POSN Computer Olympiad camp 1/2562 theory paper (theory2562.pdf). Cover: 8 questions, 30 points, 3 hours
// (09.00-12.00); rule 4: "answer in the box provided; other space may be used for working". Official paper:
//   lessons posn-2562-qN = f1300000-0000-4000-8000-0000256200QQ (its paper unit posn-2562, e1300000-…-000000002562,
//   was retired in P2: the lessons sit in topic modules, modules.ts).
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
  format: 'trace', id: 'posn-2562-q2', module: 'posn-loops', order: 4, time: 15,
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
      'บรรทัด 11 ก็ทำงานด้วย และบวก x อีกครั้งเข้ากับ sum ที่บรรทัด 10 เพิ่งคำนวณ: {before} + {x} ดังนั้น x ทุกค่าที่ผ่านบรรทัด 8 จึงถูกบวกสองครั้ง'),
    notYet: c('Not yet. Line 11 is not a copy to skip: the computer runs it, using the sum that line 10 has just made.',
      'ยังไม่ใช่ บรรทัด 11 ไม่ใช่บรรทัดซ้ำที่ข้ามได้ คอมพิวเตอร์ทำบรรทัดนี้ด้วย โดยใช้ sum ที่บรรทัด 10 เพิ่งคำนวณ'),
  }],
  hints: [
    { ...c('Lines 10 and 11 run only when line 8 is true, and (x%7)==0 means x is divisible by 7 (no remainder). Which x from 0 to 60 pass? Then look closely at lines 10 and 11: how many times is each of those x added?',
      'บรรทัด 10 และ 11 ทำงานเฉพาะเมื่อบรรทัด 8 เป็นจริง และ (x%7)==0 คือ x หารด้วย 7 ลงตัว (ไม่มีเศษ)\n{learner}ลองดูว่า x ตั้งแต่ 0 ถึง 60 ค่าไหนผ่านบ้าง\nแล้วดูบรรทัด 10 กับ 11 ให้ดี: x แต่ละค่าที่ผ่านถูกบวกกี่ครั้ง?'),
      math: [
        c('(x%7)==0: x = 7 × k, a multiple of 7.',
          '(x%7)==0: x = 7 × k คือพหุคูณของ 7'),
        c('Lines 10 and 11 both run, so each such x is added twice: 2 × x.',
          'บรรทัด 10 และ 11 ทำงานทั้งคู่ x แต่ละค่าจึงถูกบวกสองครั้ง: 2 × x'),
        c('So sum = 2 × S, where S is the multiples of 7 up to 60, added up.',
          'ดังนั้น sum = 2 × S โดย S คือผลบวกของพหุคูณของ 7 ที่ไม่เกิน 60'),
      ] },
    { ...c('The x that pass line 8 are the multiples of 7 from 0 to 56 (0%7 is 0, and 63 is past 60). Lines 10 and 11 are the same line written twice, and both run, so each of these x is added two times. Add the multiples up, then double the total.',
      'x ที่ผ่านบรรทัด 8 คือพหุคูณของ 7 ตั้งแต่ 0 ถึง 56 (0%7 เป็น 0 และ 63 เกิน 60 แล้ว)\nบรรทัด 10 กับ 11 เป็นบรรทัดเดียวกันที่เขียนซ้ำสองครั้ง และทำงานทั้งคู่ x แต่ละค่าจึงถูกบวกสองครั้ง\n{learner}ลองบวกพหุคูณเหล่านี้ แล้วคูณผลรวมด้วย 2'),
      math: [
        c('x that pass line 8 are 7 × k for k = 0 … 8: 0, 7, 14, …, 56 ({rounds} values).',
          'x ที่ผ่านบรรทัด 8 คือ 7 × k โดย k = 0 … 8: 0, 7, 14, …, 56 (รวม {rounds} ค่า)'),
        c('0 + 1 + … + 8 = 8 × 9 ÷ 2 = 36.',
          '0 + 1 + … + 8 = 8 × 9 ÷ 2 = 36'),
        c('Each is added twice: sum = 2 × 7 × 36 = 14 × 36 = {total}.',
          'แต่ละค่าถูกบวกสองครั้ง: sum = 2 × 7 × 36 = 14 × 36 = {total}'),
        c('printf prints {output}.',
          'printf พิมพ์ {output}'),
      ] },
  ],
  // No {series} (see the table note). {sums} = sum after line 11 in each row; {total} would equal {output}.
  worked: c(
    'The program prints {output}. The loop tries every x while x<=60 is true, but lines 10 and 11 run only when line 8 is true: x%7 must be 0, so x is a multiple of 7. That happens {rounds} times, for the multiples of 7 from {first} to {last}. Lines 10 and 11 are the same line, and both run, so each of these x is added twice: after each row, sum is {sums}. x = 0 passes the check too, but adding 0 changes nothing. When x<=60 becomes false, the loop ends and printf prints {output}.',
    'โปรแกรมพิมพ์ {output} ลูปลองทุกค่า x ขณะที่ x<=60 เป็นจริง แต่บรรทัด 10 และ 11 ทำงานเฉพาะเมื่อบรรทัด 8 เป็นจริง: x%7 ต้องเป็น 0 นั่นคือ x เป็นพหุคูณของ 7 ซึ่งเกิดขึ้น {rounds} ครั้ง คือพหุคูณของ 7 ตั้งแต่ {first} ถึง {last} บรรทัด 10 และ 11 เป็นบรรทัดเดียวกันและทำงานทั้งคู่ x แต่ละค่าจึงถูกบวกสองครั้ง หลังจบแต่ละแถว sum เป็น {sums} ส่วน x = 0 ก็ผ่านเงื่อนไขด้วย แต่บวก 0 แล้วค่าไม่เปลี่ยน เมื่อ x<=60 เป็นเท็จ ลูปจบ แล้ว printf พิมพ์ {output}',
  ),
  habits: [
    c('int x,sum = 0; gives a value to sum only. x has no value until line 6 puts 0 in it.', 'int x,sum = 0; ให้ค่าเฉพาะ sum ส่วน x ยังไม่มีค่าจนกว่าบรรทัด 6 จะใส่ 0 ให้'),
    c('(x%7)==0 is true when x divided by 7 leaves no remainder. Check the first value too: 0%7 is 0, so x = 0 passes.', '(x%7)==0 เป็นจริงเมื่อ x หารด้วย 7 แล้วไม่มีเศษ ตรวจค่าแรกด้วย: 0%7 เป็น 0 ค่า x = 0 จึงผ่าน'),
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

// ---- Question 3 --------------------------------------------------------------------------------------------------
// Page 4, question 3 (6 points). Tokens exactly as printed, indents the paper's own (text layer 5 / 8 / 12 spaces, as in
// Q2 and Q8). The paper gives the output (a triangle of letters, B to V) and prints a box over the end of lines 6, 7 and
// 8, the value and its semicolon; it asks for the three values. No printed line numbers, so the code counts from 1.
// lesson.code holds one right answer, ch = 'B', m = 0 and j = 1 (E21, lesson.boxes): must equal
// exams/posn-2562-q3.display.txt (test). The player draws the output under the prompt from the run.
// Evidence: MSVC 19.51, 121 steps, stdout " B\n C D\n E F G\n H I J K\n L M N O P\n Q R S T U V\n". Clean-copy fixes as
// Q2 (conio.h/getch, int main(void)).
// Marking (the Owner, 3 Oct: "j − m = 1 only"): ch is the first letter line 13 prints (B, 'B' or 66), and j − m is the
// step between two letters it prints one after the other (1), both read from the run (box.ts boxesRule). Many pairs are
// right (m = 5, j = 6 too). A pair that is right only because a char wraps around at 256 (j − m = 257 prints the same
// letters with MSVC; scratch builds of 1, 257 and -255 print the triangle, -1 does not) is not yet, with a note.
// Replay (the Owner, 3 Oct: "Hide the box values"): ch, m and j show as boxes until the answer is right or shown.
// Rows (E13 bands) = the 21 passes of the inner for (line 11), one printed letter each, grouped by y (the outer for on
// line 9) in the computer's table only. The letter column (E16 'out') holds the letter line 13 prints; ch carries on
// from row to row, since nothing resets it.
// No quiz stop: a pass writes only the loop counters and ch, which the replay hides.
const q3Table: TraceTable = {
  round: { line: 11, hl: 'x<=y', var: 'x' },
  outer: { line: 9, hl: 'y<=5', var: 'y' },
  columns: [
    { id: 'y', var: 'y', line: 9, code: 'y', at: 'start', guide: '' },
    { id: 'x', var: 'x', line: 11, code: 'x', at: 'start', guide: '' },
    // No faint formula: the question gives the letters.
    { id: 'letter', var: '', line: 13, code: 'printf(" %c",ch);', at: 'out', guide: '' },
  ],
  // 21 rows; spare rows so a (wrong) extra row pauses the replay as "extra".
  example: 1, startRows: 4, maxRows: 24,
};

export const posn2562q3: TraceLesson = {
  format: 'trace', id: 'posn-2562-q3', module: 'posn-nested-loops', order: 21, time: 20,
  title: c('POSN 2562 · Question 3: three boxes for a triangle of letters', 'สอวน. 2562 ข้อ 3: เติมค่า 3 กรอบให้พิมพ์สามเหลี่ยมตัวอักษร'),
  paper: theory2562, number: 3, points: 6,
  // TH is the paper's own words (p.4: "3. พิจารณาปัญหาต่อไปนี้ (6 คะแนน) ถ้าหากต้องการเขียนโปรแกรมให้โปรแกรมทำงานแล้วได้ผลลัพธ์
  // พิมพ์ออกมาดังลักษณะต่อไปนี้ … จงเขียนค่า 3 ค่าที่ต้องเติมลงในโปรแกรม เพื่อให้แสดงผลลัพธ์ดังที่ต้องการ"); EN is our translation.
  prompt: c('Consider the following problem. We want the program to run and print the output shown below. Write the 3 values that must be filled into the program so that it shows the output we want.',
    'พิจารณาปัญหาต่อไปนี้ ถ้าหากต้องการเขียนโปรแกรมให้โปรแกรมทำงานแล้วได้ผลลัพธ์พิมพ์ออกมาดังลักษณะต่อไปนี้ จงเขียนค่า 3 ค่าที่ต้องเติมลงในโปรแกรม เพื่อให้แสดงผลลัพธ์ดังที่ต้องการ'),
  citation: c('theory2562.pdf · page 4 · question 3', 'theory2562.pdf · หน้า 4 · ข้อ 3'),
  source: c(
    'Question from the POSN camp 1/2562 theory paper (theory2562.pdf, page 4, question 3), shown as printed, with its three boxes. The output it asks for and every replayed value come from this C program, with one right set of values in the boxes, compiled with Microsoft C 19.51; the hints, working space and replay are our practice aids.',
    'โจทย์จากข้อสอบภาคทฤษฎี สอวน. ค่ายที่ 1/2562 (theory2562.pdf หน้า 4 ข้อ 3) แสดงตามต้นฉบับพร้อมกรอบสี่เหลี่ยมทั้งสามกรอบ ผลลัพธ์ที่โจทย์ต้องการและทุกค่าในรีเพลย์มาจากการคอมไพล์โปรแกรม C นี้ โดยเติมค่าที่ถูกต้องชุดหนึ่งลงในกรอบ ด้วย Microsoft C 19.51 ส่วนคำใบ้ พื้นที่ทด และรีเพลย์เป็นตัวช่วยฝึกที่เราทำขึ้น',
  ),
  code: [
    '#include "stdio.h"',
    '#include "conio.h"',
    'main()',
    '{',
    '     int x,y,m,j;',
    "     char ch = 'B';",
    '     m = 0;',
    '     j = 1;',
    '     for(y=0;y<=5;y++)',
    '     {',
    '        for(x=0;x<=y;x++)',
    '        {',
    '            printf(" %c",ch);',
    '            ch = ch+(j-m);',
    '        }',
    '        printf("\\n");',
    '     }',
    '     getch();',
    '}',
  ].join('\n'),
  spacing: 'edges-free', answerInput: 'text',
  answer: { kind: 'boxes', line: 13, first: 'ch', step: ['j', 'm'] },
  boxes: [{ line: 6, text: "'B';", var: 'ch' }, { line: 7, text: '0;', var: 'm' }, { line: 8, text: '1;', var: 'j' }],
  table: q3Table,
  // The table's loop (line 11) needs no entry; the outer for on line 9 is its own loop (its FALSE check is the exit).
  conditions: [{ line: 9, hl: 'y<=5', role: 'loop' }],
  copy: {
    // Always on screen, so it gives no reasoning that hint 1 gives (Relief's 09:05 P3).
    workingHelp: c('Optional, like the spare space on the paper. One row for each letter line 13 prints, in order: y and x as that pass starts, then the letter.',
      'ไม่บังคับ เหมือนพื้นที่ว่างในกระดาษข้อสอบ เขียนหนึ่งแถวต่อตัวอักษรหนึ่งตัวที่บรรทัด 13 พิมพ์ เรียงตามลำดับ: y และ x ตอนเริ่มรอบนั้น แล้วตามด้วยตัวอักษร'),
  },
  quiz: [],
  hints: [
    { ...c('Line 13 prints ch first, and only after that does line 14 change it: ch = ch+(j-m). So the first letter on the screen is the value ch starts with, and each pass adds j − m to ch. Look at the output: what is its first letter, and how far is each letter from the one before it?',
      'บรรทัด 13 พิมพ์ ch ก่อน หลังจากนั้นบรรทัด 14 จึงเปลี่ยนค่า: ch = ch+(j-m)\nตัวอักษรตัวแรกบนหน้าจอจึงเป็นค่าเริ่มต้นของ ch และทุกรอบจะบวก j - m เข้าไปใน ch\n{learner}ลองดูผลลัพธ์: ตัวอักษรตัวแรกคืออะไร และแต่ละตัวห่างจากตัวก่อนหน้ากี่ตัว?'),
      math: [
        c('Line 13 prints ch before line 14 changes it, so the first letter printed is ch’s first value.',
          'บรรทัด 13 พิมพ์ ch ก่อนที่บรรทัด 14 จะเปลี่ยนค่า ตัวแรกที่พิมพ์ออกมาจึงเป็นค่าแรกของ ch'),
        c('Each pass, line 14 adds j − m: next letter = this letter + (j − m).',
          'ทุกรอบบรรทัด 14 บวก j − m: ตัวถัดไป = ตัวนี้ + (j − m)'),
        c('A char holds its letter’s code, so two letters are as far apart as their codes: \'E\' − \'A\' = 69 − 65 = 4.',
          'char เก็บรหัสของตัวอักษร ระยะห่างของสองตัวจึงเท่ากับผลต่างของรหัส: \'E\' − \'A\' = 69 − 65 = 4'),
      ] },
    { ...c('Read the output row by row: nothing puts ch back between rows, so the letters run on through the alphabet. In C a char holds its letter’s code, so the step from one letter to the next is the difference of their codes. ch must start at the first letter, and j − m must be that step. Only the difference counts, so pick any m and make j fit.',
      '{learner}ลองอ่านผลลัพธ์ทีละแถว: ไม่มีบรรทัดไหนตั้งค่า ch ใหม่ระหว่างแถว ตัวอักษรจึงเรียงต่อกันไปตามลำดับ\nในภาษา C ตัวแปรชนิด char เก็บรหัสของตัวอักษร ระยะจากตัวอักษรหนึ่งไปยังตัวถัดไปจึงเท่ากับผลต่างของรหัสทั้งสอง\nch ต้องเริ่มที่ตัวอักษรตัวแรก และ j - m ต้องเท่ากับระยะนั้น\nนับแค่ผลต่าง จึงเลือก m เป็นค่าใดก็ได้ แล้วเลือก j ให้เข้ากัน'),
      math: [
        c('The output starts with \'{letter}\', so ch = {box1} (or its code, {code}).',
          'ผลลัพธ์เริ่มด้วย \'{letter}\' ดังนั้น ch = {box1} (หรือรหัสของตัวนี้ {code})'),
        c('Each letter is one after the one before: \'C\' − \'{letter}\' = 67 − {code} = {step}.',
          'แต่ละตัวอยู่ถัดจากตัวก่อนหน้าหนึ่งตัว: \'C\' − \'{letter}\' = 67 − {code} = {step}'),
        c('Nothing puts ch back between rows, so the {rounds} letters run on from \'{letter}\' to \'V\': \'V\' − \'{letter}\' = 86 − {code} = 20 steps of {step}.',
          'ขึ้นแถวใหม่ ch ก็ไม่ถูกตั้งค่าใหม่ ตัวอักษรทั้ง {rounds} ตัวจึงเรียงต่อกันจาก \'{letter}\' ถึง \'V\': \'V\' − \'{letter}\' = 86 − {code} = 20 ก้าว ก้าวละ {step}'),
        c('So j − m = {step}: m = {box2} and j = {box3} works, since {box3} − {box2} = {step}, and so does any pair with that difference.',
          'ดังนั้น j − m = {step}: m = {box2} และ j = {box3} ใช้ได้ เพราะ {box3} − {box2} = {step} และคู่อื่นที่ผลต่างเท่ากันก็ใช้ได้'),
      ] },
  ],
  // {letter}, {code} and {step} come from the run (box.ts boxesRule); {box1} … {box3} are the run's own box values.
  worked: c(
    'Line 13 prints ch, and only after that does line 14 change it, so the first letter on the screen, {letter}, is the value ch starts with: char ch = {box1};. A char holds its letter’s code ({letter} is {code}), so {code} works too. Line 14 adds j − m to ch in every pass, and nothing puts ch back between rows, so the letters run on through the alphabet, each one {step} more than the one before. So j − m must be {step}: m = {box2} and j = {box3} works, and so does any other pair with the same difference. The loops print one letter per pass, y + 1 of them in row y: {rounds} letters in all.',
    'บรรทัด 13 พิมพ์ ch ก่อน หลังจากนั้นบรรทัด 14 จึงเปลี่ยนค่า ตัวอักษรตัวแรกบนหน้าจอ ({letter}) จึงเป็นค่าเริ่มต้นของ ch: char ch = {box1}; ตัวแปรชนิด char เก็บรหัสของตัวอักษร ({letter} คือ {code}) จะเติม {code} ก็ได้เช่นกัน บรรทัด 14 บวก j - m เข้าไปใน ch ทุกรอบ และไม่มีบรรทัดไหนตั้งค่า ch ใหม่ระหว่างแถว ตัวอักษรจึงเรียงต่อกันไป แต่ละตัวมากกว่าตัวก่อนหน้า {step} ดังนั้น j - m ต้องเป็น {step}: m = {box2} และ j = {box3} ใช้ได้ คู่อื่นที่ผลต่างเท่ากันก็ใช้ได้เช่นกัน ลูปพิมพ์รอบละหนึ่งตัวอักษร แถว y วน y + 1 รอบ รวมทั้งหมด {rounds} ตัว',
  ),
  habits: [
    c('printf(" %c",ch); prints a space, then the letter ch holds. Line 13 prints before line 14 changes ch, so the first letter printed is the value ch starts with.',
      'printf(" %c",ch); พิมพ์ช่องว่างหนึ่งช่องแล้วตามด้วยตัวอักษรที่ ch เก็บไว้ บรรทัด 13 พิมพ์ก่อนที่บรรทัด 14 จะเปลี่ยน ch ตัวอักษรตัวแรกที่พิมพ์จึงเป็นค่าเริ่มต้นของ ch'),
    c('A char is a number, its letter’s code: ch = ch+(j-m) moves ch along the alphabet by j − m letters.',
      'ตัวแปรชนิด char ก็คือตัวเลข คือรหัสของตัวอักษร: ch = ch+(j-m) เลื่อน ch ไปตามลำดับตัวอักษรทีละ j - m ตัว'),
    c('for(x=0;x<=y;x++) runs y + 1 passes, so row y prints y + 1 letters: 1, 2, 3, 4, 5 and 6, {rounds} in all.',
      'for(x=0;x<=y;x++) วน y + 1 รอบ แถว y จึงพิมพ์ y + 1 ตัว: 1, 2, 3, 4, 5 และ 6 ตัว รวม {rounds} ตัว'),
    c('Nothing resets ch between rows, so each row carries on from the letter where the row before stopped.',
      'ไม่มีบรรทัดไหนตั้งค่า ch ใหม่ระหว่างแถว แต่ละแถวจึงต่อจากตัวอักษรที่แถวก่อนหน้าหยุดไว้'),
    c('When the code uses only a difference (j − m), many pairs of values are right: find the difference first, then choose the pair.',
      'เมื่อโค้ดใช้แค่ผลต่าง (j - m) ค่าที่ถูกจึงมีได้หลายคู่ หาผลต่างให้ได้ก่อน แล้วค่อยเลือกคู่ของค่า'),
    c('Only printf prints. getch() just waits for a key.', 'มีแค่ printf ที่พิมพ์ออกมา getch() แค่รอให้กดปุ่ม'),
  ],
  recap: {
    did: c('You found the three values for the boxes of a real POSN camp 1 question by hand, like the real test, then checked them against the computer’s recorded run.',
      'หาค่าทั้งสามสำหรับกรอบสี่เหลี่ยมในข้อสอบ สอวน. ค่าย 1 ของจริงด้วยมือเหมือนสอบจริง แล้วตรวจกับการทำงานที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('ch started at {letter} and moved on by j − m = {step} after each of the {rounds} letters it printed: 1 letter in the first row, then 2, 3, … 6. Nothing put ch back between rows, so the alphabet ran on.',
      'ch เริ่มที่ {letter} และเลื่อนไป j - m = {step} ทุกครั้งหลังพิมพ์ตัวอักษร รวม {rounds} ตัว: แถวแรก 1 ตัว แล้ว 2, 3, … 6 ตัว ไม่มีบรรทัดไหนตั้งค่า ch ใหม่ระหว่างแถว ตัวอักษรจึงเรียงต่อกันไป'),
    bigIdea: c('To fill in boxes from an output, read the output backwards: the first value printed gives the start, and the gap between two values printed one after the other gives the step. When the code uses only a difference, many answers are right.',
      'เมื่อต้องเติมค่าในกรอบจากผลลัพธ์ ให้อ่านผลลัพธ์ย้อนกลับ: ค่าแรกที่พิมพ์บอกค่าเริ่มต้น และระยะห่างระหว่างสองค่าที่พิมพ์ติดกันบอกค่าที่เพิ่มในแต่ละรอบ ถ้าโค้ดใช้แค่ผลต่าง คำตอบที่ถูกก็มีได้หลายแบบ'),
    tryAtHome: c('On paper, choose values for the boxes so the program prints every second letter (B, D, F …). Which pairs for m and j work? Ask someone at home to check them with you.',
      'บนกระดาษ ลองเลือกค่าในกรอบให้โปรแกรมพิมพ์ตัวอักษรเว้นตัว (B, D, F …) ค่าของ m กับ j คู่ไหนใช้ได้บ้าง? ชวนคนที่บ้านช่วยตรวจด้วยกัน'),
  },
  notePrompt: c('Which part of the output told you each value, and how will you read an output backwards next time?',
    'ส่วนไหนของผลลัพธ์บอกค่าแต่ละค่า และครั้งหน้า{learner}จะอ่านผลลัพธ์ย้อนกลับอย่างไร?'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  // Two decl steps (lines 5 and 6), so no single decl sentence: each reads as "makes new boxes".
  narration: {},
  lineNotes: {},
  // Each is a whole answer (one box per line, in the order of lesson.boxes), the boxes of a misreading compiled with
  // MSVC 19.51 (scratch variants, not shipped, warning-free): 'A' 0 1 prints A to U (line 14 read as running before
  // line 13); 'B' 1 0 counts down, B A @ ? … (the difference the other way round); 'B' 0 257 prints the paper's letters
  // only because ch wraps around at 256 (not yet, with the note: the Owner, 3 Oct).
  forbidden: ["'A'\n0\n1", "'B'\n1\n0", "'B'\n0\n257"],
  starter: serializeWorksheet(emptyWorksheet(q3Table)),
  trace: () => import('../traces/posn-2562-q3.trace.json').then(module => module.default as CompiledTrace),
};

// ---- Question 8 --------------------------------------------------------------------------------------------------
// Page 9, question 8 (2 points). Tokens exactly as printed. The paper uses a proportional font; the indentation is the
// paper's own, like Q2 (text layer 5 / 8 / 12 / 15 spaces, and the page image agrees: 28 / 44 / 66 / 83 px at about
// 5.6 px per space). No printed line numbers, so the code counts from 1. Must equal exams/posn-2562-q8.display.txt.
// Evidence: MSVC 19.51, 1,421 steps, stdout " 72" (no newline). Clean-copy fixes as Q2 (conio.h/getch, int main(void)).
// Rows = the 17 rounds of the outer for (line 7, y = 0, 3, … 48). A is written only by A++ inside the inner loop, and
// not in every round, so its column is an E13 exit column: A when the inner for's check (line 8, x>0) is false. Every
// round runs the inner loop to its end, so the column is never sparse. A by round (trace): 8, 8, 16, 16, … 64, 72.
// No {series}: the column before the guard is y. {sums} = A after each round.
const q8Table: TraceTable = {
  round: { line: 7, hl: 'y<=50', var: 'y' },
  columns: [
    { id: 'y', var: 'y', line: 7, code: 'y', at: 'start', guide: 'y + 3' },
    // No faint formula: 'A + 8' would be wrong in round 2 (y = 3 adds nothing), which is the question's key idea.
    { id: 'A', var: 'A', line: 8, code: 'x>0', at: 'exit', guard: true, guide: '' },
  ],
  // 17 rounds; room for a wrong 18th (y = 51), which pauses the replay as "extra" at the loop's exit.
  example: 1, startRows: 4, maxRows: 20,
};

export const posn2562q8: TraceLesson = {
  format: 'trace', id: 'posn-2562-q8', module: 'posn-nested-loops', order: 22, time: 20,
  title: c('POSN 2562 · Question 8: find the output', 'สอวน. 2562 ข้อ 8: หาผลลัพธ์ของโปรแกรม'),
  paper: theory2562, number: 8, points: 2,
  // TH is the paper's own words (p.9: "8. จงเขียนผลลัพธ์จากการทำโปรแกรมต่อไปนี้ (2 คะแนน)"); EN is our translation.
  prompt: c('Write the output of the following program.', 'จงเขียนผลลัพธ์จากการทำโปรแกรมต่อไปนี้'),
  citation: c('theory2562.pdf · page 9 · question 8', 'theory2562.pdf · หน้า 9 · ข้อ 8'),
  source: c(
    'Question from the POSN camp 1/2562 theory paper (theory2562.pdf, page 9, question 8), shown as printed. The answer and every replayed value come from this C program compiled with Microsoft C 19.51; the hints, working space and replay are our practice aids.',
    'โจทย์จากข้อสอบภาคทฤษฎี สอวน. ค่ายที่ 1/2562 (theory2562.pdf หน้า 9 ข้อ 8) แสดงตามต้นฉบับ คำตอบและทุกค่าในรีเพลย์มาจากการคอมไพล์โปรแกรม C นี้ด้วย Microsoft C 19.51 ส่วนคำใบ้ พื้นที่ทด และรีเพลย์เป็นตัวช่วยฝึกที่เราทำขึ้น',
  ),
  code: [
    '#include "stdio.h"',
    '#include "conio.h"',
    'main()',
    '{',
    '     int x,y,A;',
    '     A = 0;',
    '     for(y=0; y<=50; y=y+3)',
    '        for(x=50; x>0; x=x-2)',
    '        {',
    '            if((x%6) == (y%6))',
    '               A++;',
    '        }',
    '     printf(" %d",A);',
    '     getch();',
    '}',
  ].join('\n'),
  // " 72": the leading space is forgiven (edges-free, Owner D4), so a number keyboard is enough.
  spacing: 'edges-free', answerInput: 'numeric',
  table: q8Table,
  // The table loop (line 7) needs no entry. The inner for on line 8 is its own loop (its pass count restarts at each
  // x=50), and the unbraced if on line 10 controls only line 11. conditionProblems() = [] against the trace.
  conditions: [
    { line: 8, hl: 'x>0', role: 'loop' },
    { line: 10, hl: '(x%6) == (y%6)', role: 'if', then: 11 },
  ],
  copy: {
    workingHelp: c('Optional, like the spare space on the paper. One row for each round of the loop on line 7 (one y): y as the round starts, then A when the loop on line 8 ends (x>0 is false).',
      'ไม่บังคับ เหมือนพื้นที่ว่างในกระดาษข้อสอบ เขียนหนึ่งแถวต่อหนึ่งรอบของลูปในบรรทัด 7 (ค่าของ y หนึ่งค่า) เขียน y ตอนเริ่มรอบ แล้วเขียน A ตอนที่ลูปในบรรทัด 8 จบ (x>0 เป็นเท็จ)'),
  },
  // SPEC 3.4 put the quiz at step 176 (round 3, y = 6, the first A++: 8 -> 9), which only hint 2 or the paper replay
  // open: the free replay ends at step 90 (round 2's check) and hint 1 at step 169 (round 3's), and every quiz must
  // sit inside hint 1 (lessons.test). Two examples would move hint 1 past 176, but the second example (y = 3, A still
  // 8) would give away the key idea for free. So the sheet keeps SPEC's one example, and the quiz moves to the end of
  // round 2, which hint 1 opens: step 168, line 7's y=y+3 (y 3 -> 6), just after round 2 has added nothing to A.
  // It catches the y=y+1 misreading (the 217 trap), and its "why" points at the key idea: y%6 takes turns, 0 and 3.
  quiz: [{
    at: 168, var: 'y',
    prompt: c('The inner loop of round 2 (y = {y}) has ended: line 10 was false in every pass, so A is still {A}. Now line 7 runs y=y+3. What will y be?',
      'ลูปด้านในของรอบที่ 2 (เมื่อ y เป็น {y}) จบแล้ว: บรรทัด 10 เป็นเท็จทุกครั้ง A จึงยังเป็น {A} ตอนนี้บรรทัด 7 ทำ y=y+3 แล้ว y จะเป็นเท่าไร?'),
    why: c('y=y+3 adds 3 to y: {before} + 3. So y goes 0, 3, 6, 9 …, and y%6 takes turns: 0, 3, 0, 3 … Compare that with x%6 on line 10: x is always even.',
      'y=y+3 บวก 3 เข้าไปใน y: {before} + 3 ดังนั้น y จึงเป็น 0, 3, 6, 9 … และ y%6 สลับกันเป็น 0, 3, 0, 3 … ลองเทียบกับ x%6 ในบรรทัด 10: x เป็นเลขคู่เสมอ'),
    notYet: c('Not yet. Line 7 adds 3 to y, not 1: y=y+3.', 'ยังไม่ใช่ บรรทัด 7 เพิ่ม y ทีละ 3 ไม่ใช่ทีละ 1: y=y+3'),
  }],
  hints: [
    { ...c('Trace round 1 (y = 0) slowly. The for on line 8 starts x at 50 and takes 2 off each pass while x>0 is true. Line 11 runs A++ only when (x%6) == (y%6). With y = 0, which x pass that check? Does x = 0 ever reach line 10? Then look at round 2, where y is 3: what is y%6, and can x%6 ever be the same?',
      '{learner}ลองไล่รอบที่ 1 (เมื่อ y = 0) ช้า ๆ:\nfor ในบรรทัด 8 เริ่ม x ที่ 50 และลดลงทีละ 2 ขณะที่ x>0 เป็นจริง\nบรรทัด 11 ทำ A++ เฉพาะเมื่อ (x%6) == (y%6)\nเมื่อ y = 0 ค่า x ไหนผ่านเงื่อนไขนี้บ้าง?\nx = 0 ได้ไปถึงบรรทัด 10 หรือไม่?\nจากนั้นดูรอบที่ 2 ซึ่ง y เป็น 3: y%6 ได้เท่าไร และ x%6 มีโอกาสได้ค่าเดียวกันไหม?'),
      math: [
        c('x goes 50, 48, …, 2: always even, and x>0 stops it before 0.',
          'x เป็น 50, 48, …, 2 เป็นเลขคู่เสมอ และ x>0 หยุดลูปก่อนถึง 0'),
        c('For an even x, x%6 is 0, 2 or 4, never 3.',
          'เมื่อ x เป็นเลขคู่ x%6 จะเป็น 0, 2 หรือ 4 ไม่มีทางเป็น 3'),
        c('y goes 0, 3, 6, …: y%6 takes turns, 0 then 3.',
          'y เป็น 0, 3, 6, …: y%6 สลับกันเป็น 0 กับ 3'),
        c('A++ adds 1 each time x%6 equals y%6, and nothing resets A.',
          'A++ บวก 1 ทุกครั้งที่ x%6 เท่ากับ y%6 และไม่มีอะไรตั้งค่า A ใหม่'),
      ] },
    { ...c('y goes 0, 3, 6, … up to 48; at 51, y<=50 is false. Count those rounds. y%6 takes turns, 0 then 3. x is always even, so x%6 is 0, 2 or 4, never 3: every round where y%6 is 3 adds nothing. Every round where y%6 is 0 adds 1 for each multiple of 6 that x takes on its way down from 50 (x = 0 never reaches line 10). Nothing resets A, so add up what the rounds give.',
      'y เป็น 0, 3, 6, … ไปจนถึง 48 พอเป็น 51 เงื่อนไข y<=50 ก็เป็นเท็จ\n{learner}ลองนับว่ามีกี่รอบ\ny%6 สลับกันเป็น 0 กับ 3\nส่วน x เป็นเลขคู่เสมอ x%6 จึงเป็น 0, 2 หรือ 4 ไม่เคยเป็น 3\nรอบที่ y%6 เป็น 3 จึงไม่ได้บวกอะไรเลย\nส่วนรอบที่ y%6 เป็น 0 จะบวก 1 ทุกครั้งที่ x เป็นพหุคูณของ 6 ระหว่างที่ลดลงจาก 50 (ส่วน x = 0 ไม่ได้ไปถึงบรรทัด 10)\nและไม่มีบรรทัดไหนตั้ง A ใหม่ จึงนำค่าที่แต่ละรอบบวกเพิ่มมารวมกันได้เลย'),
      math: [
        c('y = {first}, 3, 6, …, {last}: {rounds} rounds (y<=50 fails at {exit}).',
          'y = {first}, 3, 6, …, {last} รวม {rounds} รอบ (y<=50 เป็นเท็จเมื่อถึง {exit})'),
        c('Rounds with y%6 = 3 add nothing: no even x has x%6 = 3.',
          'รอบที่ y%6 = 3 ไม่เพิ่มอะไรเลย เพราะไม่มี x เลขคู่ตัวไหนที่ x%6 = 3'),
        c('Rounds with y%6 = 0 add 1 for each multiple of 6 from 48 down to 6: 48 ÷ 6 = 8.',
          'รอบที่ y%6 = 0 เพิ่มทีละ 1 สำหรับพหุคูณของ 6 แต่ละตัวจาก 48 ลงมาถึง 6: 48 ÷ 6 = 8'),
        c('y%6 is 0 for y = 0, 6, 12, …, 48: (48 ÷ 6) + 1 = 9 rounds.',
          'y%6 เป็น 0 เมื่อ y = 0, 6, 12, …, 48 รวม (48 ÷ 6) + 1 = 9 รอบ'),
        c('Nothing resets A, so A = 9 × 8 = {total}; printf prints a space, then {output}.',
          'ไม่มีอะไรตั้งค่า A ใหม่ ดังนั้น A = 9 × 8 = {total} แล้ว printf พิมพ์ช่องว่างตามด้วย {output}'),
      ] },
  ],
  // {sums} = A after each round (read at line 8's false check, the last step before y=y+3). 9 (rounds where y%6 is 0)
  // and 8 (multiples of 6 from 6 to 48) are facts of the printed code, not the answer; {total} is the answer.
  worked: c(
    'The program prints {output}. y runs {first}, 3, 6, …, {last}: {rounds} rounds; when y becomes {exit}, y<=50 is false. In every round the for on line 8 starts again at x = 50 and runs x = 50, 48, …, 2: at x = 0, x>0 is false, so 0 never reaches line 10. Line 11 runs A++ only when x%6 equals y%6. x is always even, so x%6 is 0, 2 or 4, never 3. y%6 takes turns, 0 then 3: a round where y%6 is 3 adds nothing, and a round where y%6 is 0 adds 1 for each multiple of 6 from 48 down to 6, which is 8. Nothing resets A, so it keeps counting: after each round A is {sums}. That is 9 rounds where y%6 is 0, each adding 8: 9 × 8 = {total}. printf then prints a space and the number, with no new line: {output}.',
    'โปรแกรมพิมพ์ {output} ออกมา ส่วน y มีค่า {first}, 3, 6, …, {last} รวม {rounds} รอบ เมื่อ y เป็น {exit} เงื่อนไข y<=50 เป็นเท็จ ในทุกรอบ for ในบรรทัด 8 เริ่ม x ใหม่ที่ 50 และวน x = 50, 48, …, 2 พอ x เป็น 0 เงื่อนไข x>0 เป็นเท็จ 0 จึงไม่ได้ไปถึงบรรทัด 10 บรรทัด 11 ทำ A++ เฉพาะเมื่อ x%6 เท่ากับ y%6 ส่วน x เป็นเลขคู่เสมอ x%6 จึงเป็น 0, 2 หรือ 4 ไม่เคยเป็น 3 ส่วน y%6 สลับกันเป็น 0 กับ 3: รอบที่ y%6 เป็น 3 ไม่ได้บวกอะไรเลย และรอบที่ y%6 เป็น 0 บวก 1 ทุกครั้งที่ x เป็นพหุคูณของ 6 ตั้งแต่ 48 ลงมาถึง 6 ซึ่งมี 8 ค่า ไม่มีบรรทัดไหนตั้ง A ใหม่ A จึงนับต่อไปเรื่อย ๆ หลังจบแต่ละรอบ A เป็น {sums} รวมเป็น 9 รอบที่ y%6 เป็น 0 รอบละ 8: 9 × 8 = {total} จากนั้น printf พิมพ์ช่องว่างหนึ่งช่องแล้วตามด้วยตัวเลข โดยไม่ขึ้นบรรทัดใหม่: {output}',
  ),
  habits: [
    c('int x,y,A; makes three boxes with no value. Line 6 puts 0 in A once, before both loops: nothing resets A, so it keeps counting through every round.',
      'int x,y,A; สร้างกล่อง 3 กล่องที่ยังไม่มีค่า บรรทัด 6 ใส่ 0 ให้ A ครั้งเดียวก่อนลูปทั้งสองเริ่ม ไม่มีบรรทัดไหนตั้ง A ใหม่ A จึงนับสะสมไปทุกรอบ'),
    c('for(y=0; y<=50; y=y+3) runs {rounds} rounds: y = {first}, 3, 6, … {last}. It goes up by 3, not by 1.',
      'for(y=0; y<=50; y=y+3) วน {rounds} รอบ: y = {first}, 3, 6, … {last} เพิ่มทีละ 3 ไม่ใช่ทีละ 1'),
    c('for(x=50; x>0; x=x-2) counts down in twos: 50, 48, …, 2. At x = 0, x>0 is false, so 0 never reaches line 10. This loop starts again at x = 50 in every round of y.',
      'for(x=50; x>0; x=x-2) นับถอยหลังทีละ 2: 50, 48, …, 2 พอ x เป็น 0 เงื่อนไข x>0 เป็นเท็จ 0 จึงไม่ได้ไปถึงบรรทัด 10 และลูปนี้เริ่มใหม่ที่ x = 50 ทุกรอบของ y'),
    c('(x%6) == (y%6) compares two remainders. List what each side can be before you trace: x is always even, so x%6 is 0, 2 or 4; y goes up in threes, so y%6 is 0 or 3.',
      '(x%6) == (y%6) เปรียบเทียบเศษสองค่า ก่อนไล่โค้ดให้เขียนก่อนว่าแต่ละข้างเป็นค่าอะไรได้บ้าง: x เป็นเลขคู่เสมอ x%6 จึงเป็น 0, 2 หรือ 4 ส่วน y เพิ่มทีละ 3 ค่าของ y%6 จึงเป็น 0 หรือ 3'),
    c('printf(" %d",A); prints a space, then the number, and no new line. The space at the start of the line does not count here (our practice rule). Only printf prints; getch() just waits for a key.',
      'printf(" %d",A); พิมพ์ช่องว่างหนึ่งช่องแล้วตามด้วยตัวเลข และไม่ขึ้นบรรทัดใหม่ ช่องว่างที่หัวบรรทัดไม่นับในข้อนี้ (กติกาฝึกของเรา) มีแค่ printf ที่พิมพ์ออกมา getch() แค่รอให้กดปุ่ม'),
  ],
  recap: {
    did: c('You answered a real POSN camp 1 question by hand, like the real test, then checked every round against the computer’s recorded trace.',
      'ตอบข้อสอบ สอวน. ค่าย 1 ของจริงด้วยมือเหมือนสอบจริง แล้วตรวจทุกรอบกับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('y ran {first}, 3, 6, …, {last}: {rounds} rounds, and the inner loop ran in full every time. The rounds took turns: when y%6 was 0, A went up by 8; when y%6 was 3, A stayed the same. After each round A was {sums}.',
      'y มีค่า {first}, 3, 6, …, {last} รวม {rounds} รอบ และลูปด้านในวนครบทุกรอบ รอบต่าง ๆ สลับกัน: เมื่อ y%6 เป็น 0 ค่าของ A เพิ่มขึ้น 8 เมื่อ y%6 เป็น 3 ค่าของ A เท่าเดิม หลังจบแต่ละรอบ A เป็น {sums}'),
    bigIdea: c('With a loop inside a loop, work out what one round of the outer loop does before you trace them all. Here y%6 has only two values and x%6 can never be 3, so every other round adds nothing: count the rounds that do add, then multiply.',
      'เมื่อมีลูปซ้อนอยู่ในลูป ให้หาก่อนว่าลูปนอกหนึ่งรอบทำอะไร แล้วค่อยไล่ทั้งหมด ข้อนี้ y%6 มีแค่สองค่า และ x%6 ไม่มีทางเป็น 3 รอบเว้นรอบจึงไม่ได้บวกอะไรเลย นับรอบที่บวกจริงแล้วคูณ'),
    tryAtHome: c('On paper, change y=y+3 to y=y+2 and write y%6 for the first few rounds. Which rounds add to A now, and how much? Ask someone at home to check your list with you.',
      'บนกระดาษ ลองเปลี่ยน y=y+3 เป็น y=y+2 แล้วเขียน y%6 ของสองสามรอบแรก ตอนนี้รอบไหนบวกเข้า A บ้าง และบวกเท่าไร? ชวนคนที่บ้านช่วยตรวจด้วยกัน'),
  },
  notePrompt: c('Why did every other round add nothing to A, and how will you spot a check that can never be true next time?',
    'ทำไมรอบเว้นรอบจึงไม่ได้บวกอะไรเข้า A เลย และครั้งหน้า{learner}จะสังเกตเงื่อนไขที่ไม่มีทางเป็นจริงได้อย่างไร?'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  narration: {
    // The only decl step is line 5 (A = 0, y=0 and x=50 are init steps).
    decl: c('Line 5: int x,y,A; makes three boxes: x, y and A. None of them has a value yet: line 6 puts 0 in A, and the two for loops give x and y theirs.',
      'บรรทัด 5: int x,y,A; สร้างกล่อง 3 กล่อง คือ x, y และ A ยังไม่มีกล่องไหนมีค่า บรรทัด 6 จะใส่ 0 ให้ A ส่วน x และ y ได้ค่าจากลูป for ทั้งสอง'),
  },
  // A line note is added to every step of its line, so none on lines 8, 10 or 11 (the inner loop: 1,381 steps).
  // None on line 7 either: it would give away the quiz (y=y+3). Lines 6 and 13 run once.
  // The Thai notes start with a Thai word, so a note never runs into the sentence before it.
  lineNotes: {
    6: c('This runs once, before both loops: nothing puts 0 back in A, so A keeps counting through every round.', 'บรรทัดนี้ทำงานครั้งเดียวก่อนลูปทั้งสองเริ่ม หลังจากนั้นไม่มีบรรทัดไหนตั้ง A กลับเป็น 0 ค่าของ A จึงนับสะสมไปทุกรอบ'),
    13: c('The format is a space, then the number, with no \\n.', 'รูปแบบข้อความคือช่องว่างหนึ่งช่องแล้วตามด้วยตัวเลข และไม่มี \\n'),
  },
  // Each is the output of a misreading compiled with MSVC 19.51 (scratch variants, not shipped, all warning-free):
  //   81 x>=0 (x = 0 counted: 9 a round); 136 every round adds 8 (x=x-1, or (x%6) == 0 with y%6 ignored);
  //   217 y=y+1 (51 rounds). None of them is a value the trace records (A is 8 … 72, y 0 … 51, x 0 … 50).
  forbidden: ['81', '136', '217'],
  starter: serializeWorksheet(emptyWorksheet(q8Table)),
  trace: () => import('../traces/posn-2562-q8.trace.json').then(module => module.default as CompiledTrace),
};
