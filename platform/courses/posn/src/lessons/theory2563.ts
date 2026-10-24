// POSN Computer Olympiad camp 1/2563 theory paper (theory2563.pdf). Cover: 7 questions (42 points); no time limit
// is printed. The code is set in a monospace font, so tokens, line numbers and indentation are copied exactly as
// printed (measured on the page images): Q2 indents at columns 2 / 5 / 9, Q3 at columns 2 / 5 / 8 / 11.
import { emptyWorksheet, serializeWorksheet } from '../trace-core.ts';
import type { CompiledTrace, Copy, Paper, TraceLesson, TraceTable } from '../types.ts';

const c = (en: string, th: string): Copy => ({ en, th });
export const theory2563: Paper = {
  // minutes: not printed on the paper (0 = unknown; not shown in the player).
  id: 'theory2563', year: 2563, questions: 7, points: 42, minutes: 0,
  name: c('POSN Computer Olympiad camp 1/2563 theory paper', 'ข้อสอบภาคทฤษฎี คอมพิวเตอร์โอลิมปิก สอวน. ค่ายที่ 1/2563'),
};

// ---- Question 2 --------------------------------------------------------------------------------------------------
// Page 2, question 2 (6 points). Must equal exams/posn-2563-q2.display.txt (test).
// Evidence: MSVC 19.51, 190 steps, 6 printed rows. The twin records line 9's ch1++ (the argument is worked out,
// so ch1 moves on) before printf prints the old letter, which is the real C order.
const q2Table: TraceTable = {
  round: { line: 6, hl: 'y<=5', var: 'y' },
  columns: [
    { id: 'y', var: 'y', line: 6, code: 'y', at: 'start', guide: 'y++' },
    // The row's first letter: what line 11 made in the round before (A in round 1, from line 5).
    { id: 'ch1', var: 'ch1', line: 6, code: 'ch1', at: 'start', guide: '' },
    // x after the inner loop: the last write on line 8 is the final x++ (the value that made x<=5 false). No faint
    // formula: 'x++' would read as "the row above + 1", but x is the same in every round (the trap of the question).
    { id: 'x8', var: 'x', line: 8, code: 'x++', guide: '' },
    { id: 'ch111', var: 'ch1', line: 11, code: "ch1 = 'B'+x+y;", guard: true, guide: "'B'+x+y" },
  ],
  example: 1, startRows: 3, maxRows: 10,
};

export const posn2563q2: TraceLesson = {
  format: 'trace', id: 'posn-2563-q2', module: 'posn-nested-loops', order: 23, time: 20,
  title: c('POSN 2563 · Question 2: find the output', 'สอวน. 2563 ข้อ 2: หาผลลัพธ์ของโปรแกรม'),
  paper: theory2563, number: 2, points: 6,
  prompt: c('Write the output of the following program.', 'จงเขียนผลลัพธ์จากการทำงานของโปรแกรมต่อไปนี้'),
  citation: c('theory2563.pdf · page 2 · question 2', 'theory2563.pdf · หน้า 2 · ข้อ 2'),
  source: c(
    'Question from the POSN camp 1/2563 theory paper (theory2563.pdf, page 2, question 2), shown as printed. The answer and every replayed value come from this C program compiled with Microsoft C 19.51; the hints, working space and replay are our practice aids.',
    'โจทย์จากข้อสอบภาคทฤษฎี สอวน. ค่ายที่ 1/2563 (theory2563.pdf หน้า 2 ข้อ 2) แสดงตามต้นฉบับ คำตอบและทุกค่าในรีเพลย์มาจากการคอมไพล์โปรแกรม C นี้ด้วย Microsoft C 19.51 ส่วนคำใบ้ พื้นที่ทด และรีเพลย์เป็นตัวช่วยฝึกที่เราทำขึ้น',
  ),
  code: [
    '#include <stdio.h>',
    'int main(void)',
    '{',
    '  int x,y,m;',
    "  char ch1 = 'A';",
    '  for(y=0;y<=5;y++)',
    '  {',
    '     for(x=0;x<=5;x++)',
    '         printf("%c ",ch1++);',
    '     printf("\\n");',
    "     ch1 = 'B'+x+y;",
    '     m = (x+y)%23;',
    '  }',
    '  return 0;',
    '}',
  ].join('\n'),
  // Every row ends with a space (printf("%c ",…)); the end space never counts.
  spacing: 'edges-free', answerInput: 'text',
  table: q2Table,
  // Line 6 is the table's own loop (no entry); line 8 is the inner loop.
  conditions: [{ line: 8, hl: 'x<=5', role: 'loop' }],
  // Step 62 = line 11 in round 2 (y = 1). Before: ch1 = N, x = 6, y = 1; after: ch1 = I. Opens with hint 1 (the free
  // replay ends at step 34). ch1 is a char, so the quiz takes a letter; letters are quoted like C does ('N').
  quiz: [{
    at: 62, var: 'ch1',
    prompt: c("ch1 is '{before}' right now. Line 11 runs: ch1 = 'B'+x+y, and x is {x}, y is {y}. What will ch1 be?",
      "ตอนนี้ ch1 เป็น '{before}' บรรทัด 11 ทำงาน: ch1 = 'B'+x+y โดย x เป็น {x} และ y เป็น {y} แล้ว ch1 จะเป็นตัวอักษรอะไร?"),
    why: c("Line 11 does not carry on from '{before}'. It starts again at 'B' and moves x+y = {x}+{y} letters on.",
      "บรรทัด 11 ไม่ได้นับต่อจาก '{before}' แต่เริ่มใหม่ที่ 'B' แล้วเลื่อนไป x+y = {x}+{y} ตัว"),
    notYet: c("Not yet. Line 11 does not carry on from the letter in ch1: it starts again at 'B' and moves x+y letters on. Look at x in the memory boxes: the loop on line 8 has already ended.",
      "ยังไม่ใช่ บรรทัด 11 ไม่ได้นับต่อจากตัวอักษรใน ch1 แต่เริ่มใหม่ที่ 'B' แล้วเลื่อนไป x+y ตัว ลองดู x ในกล่องความจำ ลูปบรรทัด 8 จบไปแล้ว"),
  }],
  // The quiz answer is a letter: quoted, so "Yes: 'I'." never reads as the word I.
  copy: { quizRight: c("Yes: '{value}'.", "ใช่แล้ว: '{value}'") },
  hints: [
    { ...c('Play round 1 slowly. printf("%c ",ch1++) prints the letter ch1 had before the ++, then a space, and ch1 moves one letter on. When the inner loop (line 8) ends, which letter does the next row start with? Line 11 decides that, not ch1++.',
      '{learner}ลองไล่รอบแรกช้า ๆ\nprintf("%c ",ch1++) พิมพ์ตัวอักษรที่ ch1 มีอยู่ก่อน ++ ตามด้วยช่องว่าง แล้ว ch1 ก็เลื่อนไปหนึ่งตัว\nเมื่อลูปด้านใน (บรรทัด 8) จบ แถวถัดไปจะเริ่มที่ตัวอักษรอะไร?\nบรรทัด 11 เป็นตัวกำหนด ไม่ใช่ ch1++'),
      math: [
        c('printf("%c ",ch1++) gets the letter ch1 had before the ++, and ch1 = ch1 + 1 moves ch1 one letter on.',
          'printf("%c ",ch1++) ได้ตัวอักษรที่ ch1 มีอยู่ก่อน ++ และ ch1 = ch1 + 1 เลื่อน ch1 ไปหนึ่งตัว'),
        c('Letter codes are in order: \'A\' + 1 = \'B\' and \'B\' + 1 = \'C\'.',
          'รหัสของตัวอักษรเรียงตามลำดับ: \'A\' + 1 = \'B\' และ \'B\' + 1 = \'C\''),
        c('After the inner for, line 11 sets ch1 = \'B\'+x+y: the next row starts there, not where ch1++ stopped.',
          'เมื่อ for ข้างในจบ บรรทัด 11 ตั้ง ch1 = \'B\'+x+y แถวถัดไปจึงเริ่มที่ตัวนั้น ไม่ใช่ตัวที่ ch1++ ไปถึง'),
      ] },
    { ...c("When does for(x=0;x<=5;x++) stop? Only when x<=5 is false, so x is not 5 when line 11 runs. Work out 'B'+x+y with that x: in ASCII, the letter code computers use, capital letters are numbered in order, so 'B'+1 is 'C'. Then count the rounds: y goes 0, 1, 2 … When does y<=5 become false?",
      "for(x=0;x<=5;x++) หยุดเมื่อไร?\nหยุดเมื่อ x<=5 เป็นเท็จเท่านั้น ตอนบรรทัด 11 ทำงาน x จึงไม่ใช่ 5\n{learner}ลองคำนวณ 'B'+x+y ด้วยค่า x นั้น\nใน ASCII ซึ่งเป็นรหัสตัวอักษรที่คอมพิวเตอร์ใช้ ตัวอักษรพิมพ์ใหญ่มีรหัสเรียงตามลำดับ 'B'+1 จึงเป็น 'C'\nแล้วนับรอบ: y เป็น 0, 1, 2 … แล้ว y<=5 จะเป็นเท็จเมื่อไร?"),
      math: [
        c('Row 1 (y = 0) prints six letters from \'A\': ch1++ moves on one letter each time.',
          'แถวแรก (y = 0) พิมพ์หกตัวเริ่มจาก \'A\': ch1++ เลื่อนไปทีละหนึ่งตัว'),
        c('The inner for stops only when x<=5 is false, at x = 6, so line 11 gives ch1 = \'B\' + 6 + y.',
          'for ข้างในหยุดเมื่อ x<=5 เป็นเท็จเท่านั้น คือที่ x = 6 บรรทัด 11 จึงได้ ch1 = \'B\' + 6 + y'),
        c('y = 0: \'B\' + 6 + 0 = \'H\' starts row 2; y = 1 gives \'I\' for row 3, and so on up to y = 4: \'L\' for row 6.',
          'y = 0: \'B\' + 6 + 0 = \'H\' เป็นตัวแรกของแถวที่ 2 แล้ว y = 1 ได้ \'I\' สำหรับแถวที่ 3 ไปเรื่อย ๆ จนถึง y = 4: \'L\' สำหรับแถวที่ 6'),
        c('y = 5 makes ch1 = \'B\' + 6 + 5 = \'M\', but the loop ends there, so no row starts with it.',
          'y = 5 ทำให้ ch1 = \'B\' + 6 + 5 = \'M\' แต่ลูปจบพอดี จึงไม่มีแถวไหนเริ่มด้วยตัวนี้'),
        c('printf prints {rounds} rows: {output}.',
          'printf พิมพ์ {rounds} แถว: {output}'),
      ] },
  ],
  // The rows themselves are shown under the worked answer, as printed. {sums} = ch1 after line 11, one per round.
  // Rows start A, H, I, J, K, L (trace): only from the third row on does each start one letter after the row above.
  worked: c(
    "The program prints the {rounds} rows shown below. Inside each row, printf(\"%c \",ch1++) prints the letter in ch1 and a space, and ch1++ moves ch1 one letter on. The inner loop (line 8) stops only when x<=5 is false, so when line 11 runs x is already past 5. Line 11, ch1 = 'B'+x+y, puts {sums} in ch1, one per round, and each new row starts from the letter line 11 made in the round before. So from the third row on, each row starts just one letter after the row above, and neighbouring rows share most of their letters. m = (x+y)%23 is worked out every round but never printed. When y becomes {exit}, y<=5 is false and the program ends after {rounds} rows.",
    "โปรแกรมพิมพ์ {rounds} แถวตามด้านล่าง ในแต่ละแถว printf(\"%c \",ch1++) พิมพ์ตัวอักษรใน ch1 ตามด้วยช่องว่าง และ ch1++ เลื่อน ch1 ไปหนึ่งตัว ลูปด้านใน (บรรทัด 8) หยุดเมื่อ x<=5 เป็นเท็จเท่านั้น ตอนบรรทัด 11 ทำงาน x จึงเกิน 5 ไปแล้ว บรรทัด 11 ซึ่งคือ ch1 = 'B'+x+y ใส่ {sums} ลงใน ch1 รอบละหนึ่งตัว และแถวใหม่แต่ละแถวเริ่มจากตัวอักษรที่บรรทัด 11 ทำไว้ในรอบก่อน ตั้งแต่แถวที่ 3 เป็นต้นไป แต่ละแถวจึงเริ่มที่ตัวอักษรถัดจากตัวแรกของแถวบนแค่ตัวเดียว แถวที่ติดกันจึงมีตัวอักษรซ้ำกันเกือบทั้งแถว m = (x+y)%23 ถูกคำนวณทุกรอบแต่ไม่เคยถูกพิมพ์ เมื่อ y เป็น {exit} เงื่อนไข y<=5 เป็นเท็จ โปรแกรมจบหลังพิมพ์ {rounds} แถว",
  ),
  habits: [
    c("int x,y,m; makes three boxes with no value yet. char ch1 = 'A'; makes a box that starts with the letter A.",
      "int x,y,m; สร้างกล่อง 3 กล่องที่ยังไม่มีค่า ส่วน char ch1 = 'A'; สร้างกล่องที่เริ่มด้วยตัวอักษร A"),
    c('A for loop leaves its variable at the first value that makes the check false: after for(x=0;x<=5;x++), x is past 5.',
      'ลูป for ทิ้งค่าตัวแปรไว้ที่ค่าแรกที่ทำให้เงื่อนไขเป็นเท็จ: หลัง for(x=0;x<=5;x++) ค่า x เกิน 5 ไปแล้ว'),
    c("In ASCII, the letter code computers use, capital letters are numbered in order, so 'B'+x+y moves x+y letters on from B. ch1++ hands printf the old letter, then moves ch1 one letter on.",
      "ใน ASCII ซึ่งเป็นรหัสตัวอักษรที่คอมพิวเตอร์ใช้ ตัวอักษรพิมพ์ใหญ่มีรหัสเรียงตามลำดับ 'B'+x+y จึงคือเลื่อนจาก B ไป x+y ตัว ส่วน ch1++ ส่งตัวอักษรเดิมให้ printf แล้วจึงเลื่อน ch1 ไปหนึ่งตัว"),
    c('for(y=0;y<=5;y++) runs {rounds} rounds: y = {first} … {last}. Each round prints one row, then printf("\\n") starts a new line.',
      'for(y=0;y<=5;y++) วน {rounds} รอบ: y = {first} … {last} แต่ละรอบพิมพ์หนึ่งแถว แล้ว printf("\\n") ขึ้นบรรทัดใหม่'),
    c('Write exactly what is printed: the letters, the spaces between them and the line breaks. printf("%c ",ch1++) puts a space after every letter, so each row ends with a space; spaces at the end of a line don’t count here. m is never printed.',
      'เขียนให้ตรงกับที่พิมพ์ออกมา ทั้งตัวอักษร ช่องว่างระหว่างตัวอักษร และการขึ้นบรรทัดใหม่ printf("%c ",ch1++) เว้นวรรคหลังตัวอักษรทุกตัว ทุกแถวจึงจบด้วยช่องว่าง ช่องว่างท้ายบรรทัดไม่นับในแบบฝึกนี้ ส่วน m ไม่เคยถูกพิมพ์'),
  ],
  recap: {
    did: c('By hand, like the real test, you answered a POSN camp 1 question with a loop inside a loop, then checked every row against the computer’s recorded trace.',
      'ตอบข้อสอบ สอวน. ค่าย 1 ของจริงที่มีลูปซ้อนลูป โดยทำด้วยมือเหมือนสอบจริง แล้วตรวจทุกแถวกับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c("Line 11 put {sums} in ch1, one per round. x was already past 5 there, and ch1 started again from 'B', so each row began where line 11 said, not where ch1++ had got to.",
      "บรรทัด 11 ใส่ {sums} ลงใน ch1 รอบละหนึ่งตัว ตอนนั้น x เกิน 5 ไปแล้ว และ ch1 เริ่มนับใหม่จาก 'B' แต่ละแถวจึงเริ่มตามที่บรรทัด 11 กำหนด ไม่ได้ต่อจากที่ ch1++ ไปถึง"),
    bigIdea: c('A loop variable keeps its last value after the loop: the value that made the check false. A later line can replace a box completely, so trace which line wrote the value you are using.',
      'ตัวแปรของลูปยังเก็บค่าสุดท้ายไว้หลังลูปจบ คือค่าที่ทำให้เงื่อนไขเป็นเท็จ และบรรทัดที่ทำงานทีหลังแทนที่ค่าในกล่องได้ทั้งหมด จึงต้องไล่ดูว่าบรรทัดไหนใส่ค่าที่กำลังใช้อยู่'),
    tryAtHome: c('On paper, change x<=5 to x<=2 and trace it in a table, one row per round of y. Ask someone at home to check each row with you.',
      'บนกระดาษ ลองเปลี่ยน x<=5 เป็น x<=2 แล้วไล่โค้ดลงตาราง หนึ่งแถวต่อหนึ่งรอบของ y ชวนคนที่บ้านช่วยตรวจทีละแถว'),
  },
  notePrompt: c('Which line was the trap, and how will you spot it next time?', 'บรรทัดไหนคือกับดัก และครั้งหน้า{learner}จะสังเกตอย่างไร?'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  // Two declaration lines (4 and 5): one narration.decl would replace both, so lineNotes carry the detail.
  narration: {},
  lineNotes: {
    4: c('x, y and m have no value yet.', 'x, y และ m ยังไม่มีค่า'),
    5: c('ch1 starts as the letter A.', 'ch1 เริ่มต้นเป็นตัวอักษร A'),
    9: c('printf gets the letter ch1 had before the ++.', 'คำสั่ง printf ได้ตัวอักษรที่ ch1 มีอยู่ก่อน ++'),
    11: c("It starts again from 'B': the letter ch1 had is replaced.", "เริ่มนับใหม่จาก 'B' ตัวอักษรเดิมใน ch1 ถูกแทนที่"),
    12: c('m is never printed, so it does not change the output.', 'ตัวแปร m ไม่เคยถูกพิมพ์ จึงไม่มีผลต่อผลลัพธ์'),
  },
  // Wrong rows (each absent from the true output and from every lesson text):
  //   'G H I J K L' row 2 if x were 5 after the inner loop ('B'+5+0), or if ch1 carried on from ch1++;
  //   'M N O P Q R' / 'S T U V W X' rows 3 / 4 if line 11 were ignored; 'B C D E F G' row 1 read as ++ch1.
  forbidden: ['G H I J K L', 'M N O P Q R', 'S T U V W X', 'B C D E F G'],
  starter: serializeWorksheet(emptyWorksheet(q2Table)),
  trace: () => import('../traces/posn-2563-q2.trace.json').then(module => module.default as CompiledTrace),
};

// ---- Question 3 --------------------------------------------------------------------------------------------------
// Page 3, question 3 (6 points), including the blank line after #include and the spaces in "for(z = 0;z <= x; z++)".
// Must equal exams/posn-2563-q3.display.txt (test). Evidence: MSVC 19.51, 646 steps, 6 printed rows whose leading
// spaces (1, 3, 6, 10, 15, 21) are part of the answer, so spaces at the start of a line count (spacing 'exact').
// Same four columns as posn-2563-q2, which comes first and teaches them; this question adds the space counting.
const q3Table: TraceTable = {
  round: { line: 7, hl: 'y<=5', var: 'y' },
  columns: [
    { id: 'y', var: 'y', line: 7, code: 'y', at: 'start', guide: 'y++' },
    // The row's first letter: what line 17 made in the round before (A in round 1, from line 6).
    { id: 'ch1', var: 'ch1', line: 7, code: 'ch1', at: 'start', guide: '' },
    // x after the loop on line 9: the last write on line 9 is the final x++ (the value that made x<=5 false). No faint
    // formula, as in posn-2563-q2: x is the same in every round.
    { id: 'x9', var: 'x', line: 9, code: 'x++', guide: '' },
    { id: 'ch117', var: 'ch1', line: 17, code: "ch1 = 'B'+x+y;", guard: true, guide: "'B'+x+y" },
  ],
  example: 1, startRows: 3, maxRows: 10,
};

export const posn2563q3: TraceLesson = {
  format: 'trace', id: 'posn-2563-q3', module: 'posn-nested-loops', order: 32, time: 25,
  title: c('POSN 2563 · Question 3: find the output', 'สอวน. 2563 ข้อ 3: หาผลลัพธ์ของโปรแกรม'),
  paper: theory2563, number: 3, points: 6,
  prompt: c('Write the output of the following program.', 'จงเขียนผลลัพธ์จากการทำงานของโปรแกรมต่อไปนี้'),
  citation: c('theory2563.pdf · page 3 · question 3', 'theory2563.pdf · หน้า 3 · ข้อ 3'),
  source: c(
    'Question from the POSN camp 1/2563 theory paper (theory2563.pdf, page 3, question 3), shown as printed. The answer and every replayed value come from this C program compiled with Microsoft C 19.51; the hints, working space and replay are our practice aids.',
    'โจทย์จากข้อสอบภาคทฤษฎี สอวน. ค่ายที่ 1/2563 (theory2563.pdf หน้า 3 ข้อ 3) แสดงตามต้นฉบับ คำตอบและทุกค่าในรีเพลย์มาจากการคอมไพล์โปรแกรม C นี้ด้วย Microsoft C 19.51 ส่วนคำใบ้ พื้นที่ทด และรีเพลย์เป็นตัวช่วยฝึกที่เราทำขึ้น',
  ),
  code: [
    '#include <stdio.h>',
    '',
    'int main(void)',
    '{',
    '  int x,y,z,m;',
    "  char ch1 = 'A';",
    '  for(y=0;y<=5;y++)',
    '  {',
    '     for(x=0;x<=5;x++)',
    '     {',
    '        for(z = 0;z <= x; z++)',
    '           printf(" ");',
    '        if(x>=y)',
    '           printf("%c",ch1++);',
    '     }',
    '     printf("\\n");',
    "     ch1 = 'B'+x+y;",
    '     m = (x+y)%23;',
    '  }',
    '  return 0;',
    '}',
  ].join('\n'),
  // Leading spaces ARE the answer here (the rows form a staircase), so they count. The output has no end spaces.
  spacing: 'exact', answerInput: 'text',
  table: q3Table,
  // Line 7 is the table's own loop (no entry).
  conditions: [
    { line: 9, hl: 'x<=5', role: 'loop' },
    { line: 11, hl: 'z <= x', role: 'loop' },
    { line: 13, hl: 'x>=y', role: 'if', then: 14 },
  ],
  // Step 222 = line 17 in round 2 (y = 1). Before: ch1 = M (where ch1++ stopped), x = 6, y = 1; after: ch1 = I.
  // Opens with hint 1 (the free replay ends at step 115).
  quiz: [{
    at: 222, var: 'ch1',
    prompt: c("ch1 is '{before}' right now: ch1++ moved it on after every letter it printed. Line 17 runs: ch1 = 'B'+x+y, and x is {x}, y is {y}. What will ch1 be?",
      "ตอนนี้ ch1 เป็น '{before}' เพราะ ch1++ เลื่อนไปทีละตัวหลังพิมพ์ตัวอักษรแต่ละตัว บรรทัด 17 ทำงาน: ch1 = 'B'+x+y โดย x เป็น {x} และ y เป็น {y} แล้ว ch1 จะเป็นตัวอักษรอะไร?"),
    why: c("Line 17 does not carry on from '{before}'. It starts again at 'B' and moves x+y = {x}+{y} letters on.",
      "บรรทัด 17 ไม่ได้นับต่อจาก '{before}' แต่เริ่มใหม่ที่ 'B' แล้วเลื่อนไป x+y = {x}+{y} ตัว"),
    notYet: c("Not yet. Line 17 does not carry on from the letter in ch1: it starts again at 'B' and moves x+y letters on. Look at x in the memory boxes: the loop on line 9 has already ended.",
      "ยังไม่ใช่ บรรทัด 17 ไม่ได้นับต่อจากตัวอักษรใน ch1 แต่เริ่มใหม่ที่ 'B' แล้วเลื่อนไป x+y ตัว ลองดู x ในกล่องความจำ ลูปบรรทัด 9 จบไปแล้ว"),
  }],
  copy: { quizRight: c("Yes: '{value}'.", "ใช่แล้ว: '{value}'") },
  hints: [
    { ...c('Play round 1 slowly and count every space. For each x, the loop on line 11 prints x+1 spaces first (z goes 0 … x). Only then does line 13 check x>=y: when it is true, printf("%c",ch1++) prints the letter with no space after it, and ch1 moves one letter on.',
      '{learner}ลองไล่รอบแรกช้า ๆ แล้วนับช่องว่างทุกช่อง\nสำหรับ x แต่ละค่า ลูปบรรทัด 11 พิมพ์ช่องว่าง x+1 ช่องก่อน (z เป็น 0 … x)\nจากนั้นบรรทัด 13 จึงตรวจ x>=y\nถ้าเป็นจริง printf("%c",ch1++) จะพิมพ์ตัวอักษรโดยไม่มีช่องว่างตามหลัง แล้ว ch1 ก็เลื่อนไปหนึ่งตัว'),
      math: [
        c('For each x, the loop on line 11 prints x + 1 spaces (z = 0 … x).',
          'สำหรับ x แต่ละค่า ลูปบรรทัด 11 พิมพ์ช่องว่าง x + 1 ช่อง (z = 0 … x)'),
        c('Then line 14 prints the letter in ch1 only when x>=y, with no space after it, and ch1++ moves ch1 on.',
          'จากนั้นบรรทัด 14 พิมพ์ตัวอักษรใน ch1 เฉพาะเมื่อ x>=y โดยไม่มีช่องว่างตามหลัง และ ch1++ เลื่อน ch1 ไปหนึ่งตัว'),
        c('So the row of y skips x = 0 … y − 1, and its first letter comes after 1 + 2 + … + (y + 1) = (y + 1) × (y + 2) ÷ 2 spaces.',
          'แถวของ y จึงข้าม x = 0 … y − 1 และตัวแรกตามหลังช่องว่าง 1 + 2 + … + (y + 1) = (y + 1) × (y + 2) ÷ 2 ช่อง'),
        c('Line 17 then sets ch1 = \'B\'+x+y, with the x that the loop on line 9 ended at.',
          'จากนั้นบรรทัด 17 ตั้ง ch1 = \'B\'+x+y ด้วยค่า x ที่ลูปบรรทัด 9 จบไว้'),
      ] },
    { ...c("From round 2 on, x>=y is false for the first values of x: no letter there, but the spaces for those x are still printed, so they pile up at the start of the row. When the loop on line 9 ends, x is past 5, and line 17 starts the next row at 'B'+x+y, not where ch1++ stopped. Then count the rounds: y goes 0, 1, 2 … When does y<=5 become false?",
      "ตั้งแต่รอบที่ 2 เป็นต้นไป x>=y เป็นเท็จสำหรับค่า x แรก ๆ จึงไม่มีตัวอักษร แต่ช่องว่างของ x เหล่านั้นยังถูกพิมพ์ ช่องว่างจึงสะสมอยู่ที่หัวแถว\nเมื่อลูปบรรทัด 9 จบ x เกิน 5 ไปแล้ว บรรทัด 17 จึงให้แถวถัดไปเริ่มที่ 'B'+x+y ไม่ได้ต่อจากที่ ch1++ ไปถึง\n{learner}ลองนับรอบ: y เป็น 0, 1, 2 … แล้ว y<=5 จะเป็นเท็จเมื่อไร?"),
      math: [
        c('Row 1 (y = 0): x = 0 … 5 print 1, 2, 3, 4, 5, 6 spaces, each followed by the next letter, \'A\' to \'F\'.',
          'แถวแรก (y = 0): x = 0 … 5 พิมพ์ช่องว่าง 1, 2, 3, 4, 5, 6 ช่อง แต่ละครั้งตามด้วยตัวอักษรถัดไป \'A\' ถึง \'F\''),
        c('The loop on line 9 ends at x = 6, so the next row starts at \'B\' + 6 + y: \'B\' + 6 + 0 = \'H\', then \'I\', \'J\', \'K\', \'L\'.',
          'ลูปบรรทัด 9 จบที่ x = 6 แถวถัดไปจึงเริ่มที่ \'B\' + 6 + y: \'B\' + 6 + 0 = \'H\' แล้ว \'I\', \'J\', \'K\', \'L\''),
        c('The row of y starts after (y + 1) × (y + 2) ÷ 2 spaces: 1, 3, 6, 10, 15 and 21 for y = 0 … 5.',
          'แถวของ y เริ่มหลังช่องว่าง (y + 1) × (y + 2) ÷ 2 ช่อง: 1, 3, 6, 10, 15 และ 21 สำหรับ y = 0 … 5'),
        c('Each later letter, for x, comes after x + 1 more spaces, so every row ends with the letter of x = 5 after 6 spaces.',
          'ตัวอักษรถัดไปของ x แต่ละค่าตามหลังช่องว่างอีก x + 1 ช่อง ทุกแถวจึงจบด้วยตัวอักษรของ x = 5 หลังช่องว่าง 6 ช่อง'),
        // As the worked answer shows them, a · for each space, leading ones too: in the body font, the rows without
        // their leading spaces read like the known wrong answers (Relief's 12:12 P2).
        c('Each row as printed, a · for every space, leading ones too: {screen}',
          'แต่ละแถวตามที่พิมพ์ ใช้ · แทนช่องว่างทุกช่อง รวมช่องว่างหน้าแถวด้วย: {screen}'),
      ] },
  ],
  // The rows are shown under the worked answer with each space as · (a sentence would collapse the spaces).
  worked: c(
    "Each round of y prints one row, {rounds} rows in all (shown below, each space as ·). In a row, for every x from 0 to 5 the loop on line 11 first prints x+1 spaces; then, only when x>=y is true, line 14 prints the letter in ch1 (no space after it) and ch1++ moves ch1 one letter on. When x>=y is false the letter is skipped, but its spaces are still printed, so each row starts further right than the row above. The loop on line 9 stops only when x<=5 is false, so when line 17 runs x is already past 5, and ch1 = 'B'+x+y puts {sums} in ch1, one per round: each new row starts from the letter line 17 made in the round before, not where ch1++ stopped. m = (x+y)%23 is worked out every round but never printed. When y becomes {exit}, y<=5 is false and the program ends.",
    "แต่ละรอบของ y พิมพ์หนึ่งแถว รวม {rounds} แถว (ด้านล่าง แสดงช่องว่างแต่ละช่องเป็น ·) ในแต่ละแถว สำหรับ x ทุกค่าตั้งแต่ 0 ถึง 5 ลูปบรรทัด 11 พิมพ์ช่องว่าง x+1 ช่องก่อน จากนั้นเฉพาะเมื่อ x>=y เป็นจริง บรรทัด 14 จึงพิมพ์ตัวอักษรใน ch1 (ไม่มีช่องว่างตามหลัง) และ ch1++ เลื่อน ch1 ไปหนึ่งตัว เมื่อ x>=y เป็นเท็จ ตัวอักษรถูกข้าม แต่ช่องว่างของ x นั้นยังถูกพิมพ์ แต่ละแถวจึงเริ่มเยื้องไปทางขวามากกว่าแถวบน ลูปบรรทัด 9 หยุดเมื่อ x<=5 เป็นเท็จเท่านั้น ตอนบรรทัด 17 ทำงาน x จึงเกิน 5 ไปแล้ว และ ch1 = 'B'+x+y ใส่ {sums} ลงใน ch1 รอบละหนึ่งตัว แถวใหม่แต่ละแถวจึงเริ่มจากตัวอักษรที่บรรทัด 17 ทำไว้ในรอบก่อน ไม่ได้ต่อจากที่ ch1++ ไปถึง m = (x+y)%23 ถูกคำนวณทุกรอบแต่ไม่เคยถูกพิมพ์ เมื่อ y เป็น {exit} เงื่อนไข y<=5 เป็นเท็จ โปรแกรมจบ",
  ),
  habits: [
    c("int x,y,z,m; makes four boxes with no value yet. char ch1 = 'A'; makes a box that starts with the letter A.",
      "int x,y,z,m; สร้างกล่อง 4 กล่องที่ยังไม่มีค่า ส่วน char ch1 = 'A'; สร้างกล่องที่เริ่มด้วยตัวอักษร A"),
    c('for(z = 0;z <= x; z++) runs x+1 times, because z counts 0 … x. A for with no { } repeats only the one statement under it: here printf(" "). The if(x>=y) below it is not part of that loop.',
      'for(z = 0;z <= x; z++) วน x+1 ครั้ง เพราะ z นับ 0 … x ลูป for ที่ไม่มี { } วนซ้ำแค่คำสั่งเดียวที่อยู่ถัดไป ในที่นี้คือ printf(" ") ส่วน if(x>=y) ในบรรทัดต่อมาไม่ได้อยู่ในลูปนั้น'),
    c('A for loop leaves its variable at the first value that makes the check false: after for(x=0;x<=5;x++), x is past 5.',
      'ลูป for ทิ้งค่าตัวแปรไว้ที่ค่าแรกที่ทำให้เงื่อนไขเป็นเท็จ: หลัง for(x=0;x<=5;x++) ค่า x เกิน 5 ไปแล้ว'),
    c("In ASCII, the letter code computers use, capital letters are numbered in order, so ch1 = 'B'+x+y is the letter x+y places after B. ch1++ hands printf the old letter, then moves ch1 one letter on.",
      "ใน ASCII ซึ่งเป็นรหัสตัวอักษรที่คอมพิวเตอร์ใช้ ตัวอักษรพิมพ์ใหญ่มีรหัสเรียงตามลำดับ ch1 = 'B'+x+y จึงได้ตัวอักษรที่อยู่ถัดจาก B ไป x+y ตัว ส่วน ch1++ ส่งตัวอักษรเดิมให้ printf แล้วจึงเลื่อน ch1 ไปหนึ่งตัว"),
    c('for(y=0;y<=5;y++) runs {rounds} rounds: y = {first} … {last}. Each round prints one row, then printf("\\n") starts a new line.',
      'for(y=0;y<=5;y++) วน {rounds} รอบ: y = {first} … {last} แต่ละรอบพิมพ์หนึ่งแถว แล้ว printf("\\n") ขึ้นบรรทัดใหม่'),
    c('Spaces at the start of a row count in this question: write every one. On scrap paper, mark each space with a dot so you can count them. printf("%c",ch1++) prints the letter alone, with no space after it; spaces at the end of a row don’t count. m is never printed.',
      'ข้อนี้นับช่องว่างที่หัวแถวด้วย ต้องเขียนให้ครบทุกช่อง เวลาทดในกระดาษ ใช้จุดแทนช่องว่างแต่ละช่องจะนับได้ง่าย printf("%c",ch1++) พิมพ์แค่ตัวอักษรโดยไม่มีช่องว่างตามหลัง ช่องว่างท้ายแถวไม่นับ ส่วน m ไม่เคยถูกพิมพ์'),
  ],
  recap: {
    did: c('By hand, like the real test, you answered a POSN camp 1 question with three loops inside each other, counting every space, then checked every row against the computer’s recorded trace.',
      'ตอบข้อสอบ สอวน. ค่าย 1 ของจริงที่มีลูปซ้อนกัน 3 ชั้น โดยทำด้วยมือเหมือนสอบจริงและนับช่องว่างทุกช่อง แล้วตรวจทุกแถวกับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c("The spaces for every x were printed even when x>=y was false, so the rows stepped to the right like a staircase. Line 17 put {sums} in ch1, one per round, so each row began where line 17 said, not where ch1++ had got to.",
      "ช่องว่างของ x ทุกค่าถูกพิมพ์เสมอ แม้ x>=y จะเป็นเท็จ แถวจึงเยื้องไปทางขวาเป็นขั้นบันได บรรทัด 17 ใส่ {sums} ลงใน ch1 รอบละหนึ่งตัว แต่ละแถวจึงเริ่มตามที่บรรทัด 17 กำหนด ไม่ได้ต่อจากที่ ch1++ ไปถึง"),
    bigIdea: c('An if without { } controls only the one statement under it; everything else in the loop still runs. Trace every pass, including the passes that seem to print nothing: a space is output too.',
      'if ที่ไม่มี { } ควบคุมแค่คำสั่งเดียวที่อยู่ถัดไป คำสั่งอื่นในลูปยังทำงานตามปกติ ต้องไล่ทุกครั้งที่ลูปวน รวมถึงครั้งที่ดูเหมือนไม่ได้พิมพ์อะไร เพราะช่องว่างก็เป็นผลลัพธ์เหมือนกัน'),
    tryAtHome: c('On paper, change both 5s in the loops on lines 7 and 9 to 2 and trace it in a table, one row per round of y, writing each space as a dot. Ask someone at home to check the dots with you.',
      'บนกระดาษ ลองเปลี่ยนเลข 5 ในลูปบรรทัด 7 และบรรทัด 9 เป็น 2 แล้วไล่โค้ดลงตาราง หนึ่งแถวต่อหนึ่งรอบของ y เขียนช่องว่างแต่ละช่องเป็นจุด ชวนคนที่บ้านช่วยตรวจจุดทีละแถว'),
  },
  notePrompt: c('Which line was the trap, and how will you spot it next time?', 'บรรทัดไหนคือกับดัก และครั้งหน้า{learner}จะสังเกตอย่างไร?'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  // Two declaration lines (5 and 6): one narration.decl would replace both, so lineNotes carry the detail.
  narration: {},
  lineNotes: {
    5: c('x, y, z and m have no value yet.', 'x, y, z และ m ยังไม่มีค่า'),
    6: c('ch1 starts as the letter A.', 'ch1 เริ่มต้นเป็นตัวอักษร A'),
    12: c('That is one space: it is printed on every pass of the loop on line 11, even when no letter follows.', 'นั่นคือช่องว่าง 1 ช่อง พิมพ์ทุกครั้งที่ลูปบรรทัด 11 วน แม้จะไม่มีตัวอักษรตามมา'),
    14: c('printf gets the letter ch1 had before the ++, and prints no space after it.', 'คำสั่ง printf ได้ตัวอักษรที่ ch1 มีอยู่ก่อน ++ และไม่พิมพ์ช่องว่างตามหลัง'),
    17: c("It starts again from 'B': the letter ch1 had is replaced.", "เริ่มนับใหม่จาก 'B' ตัวอักษรเดิมใน ch1 ถูกแทนที่"),
    18: c('m is never printed, so it does not change the output.', 'ตัวแปร m ไม่เคยถูกพิมพ์ จึงไม่มีผลต่อผลลัพธ์'),
  },
  // Whole wrong rows, each printed by a misreading compiled with MSVC 19.51 (scratch variants, not shipped): x taken
  // as 5 after the x loop, line 17 ignored, z < x (x spaces), ++ch1, a space after every letter ("%c "), x>y.
  // Answers that differ only in their leading spaces cannot be listed here; the exact spacing check catches them.
  forbidden: ['G   H    I     J      K', 'H    I     J      K', 'L    M     N      O', 'A B  C   D    E     F', 'B  C   D    E     F      G', 'A   B    C     D      E       F', 'A   B    C     D      E'],
  starter: serializeWorksheet(emptyWorksheet(q3Table)),
  trace: () => import('../traces/posn-2563-q3.trace.json').then(module => module.default as CompiledTrace),
};
