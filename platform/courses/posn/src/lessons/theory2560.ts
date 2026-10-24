// POSN Computer Olympiad camp 1/2560 theory paper (theory2560.pdf). Cover: 9 questions, 31 points, 3 hours;
// rule 4: "answer in the box provided; other space may be used for working".
import { emptyWorksheet, serializeWorksheet } from '../trace-core.ts';
import type { CompiledTrace, Copy, Paper, TraceLesson, TraceTable } from '../types.ts';

const c = (en: string, th: string): Copy => ({ en, th });
export const theory2560: Paper = {
  id: 'theory2560', year: 2560, questions: 9, points: 31, minutes: 180,
  name: c('POSN Computer Olympiad camp 1/2560 theory paper', 'ข้อสอบภาคทฤษฎี คอมพิวเตอร์โอลิมปิก สอวน. ค่ายที่ 1/2560'),
};

// Page 2, question 1 (1 point). Tokens exactly as printed; 4-space indents (the paper uses a proportional font).
// Must equal exams/posn-2560-q1.display.txt (test).
const q1Table: TraceTable = {
  round: { line: 6, hl: 'x<=10', var: 'x' },
  columns: [
    { id: 'x', var: 'x', line: 6, code: 'x', at: 'start', guide: 'x++' },
    { id: 'y8', var: 'y', line: 8, code: 'y = x*2;', guide: 'x*2' },
    { id: 'sum', var: 'sum', line: 9, code: 'sum = sum + y;', guard: true, guide: 'sum + y' },
    { id: 'y10', var: 'y', line: 10, code: 'y = y+1;', guide: 'y + 1' },
  ],
  example: 1, startRows: 3, maxRows: 16,
};

export const posn2560q1: TraceLesson = {
  format: 'trace', id: 'posn-2560-q1', module: 'posn-loops', order: 1, time: 15,
  title: c('POSN 2560 · Question 1: find the output', 'สอวน. 2560 ข้อ 1: หาผลลัพธ์ของโปรแกรม'),
  paper: theory2560, number: 1, points: 1,
  prompt: c('Find the output of this program.', 'จงหาผลลัพธ์จากการทำงานของโปรแกรม'),
  citation: c('theory2560.pdf · page 2 · question 1', 'theory2560.pdf · หน้า 2 · ข้อ 1'),
  source: c(
    'Question from the POSN camp 1/2560 theory paper (theory2560.pdf, page 2, question 1), shown as printed. The answer and every replayed value come from this C program compiled with Microsoft C 19.51; the hints, working space and replay are our practice aids.',
    'โจทย์จากข้อสอบภาคทฤษฎี สอวน. ค่ายที่ 1/2560 (theory2560.pdf หน้า 2 ข้อ 1) แสดงตามต้นฉบับ คำตอบและทุกค่าในรีเพลย์มาจากการคอมไพล์โปรแกรม C นี้ด้วย Microsoft C 19.51 ส่วนคำใบ้ พื้นที่ทด และรีเพลย์เป็นตัวช่วยฝึกที่เราทำขึ้น',
  ),
  code: [
    '#include "stdio.h"',
    '#include "conio.h"',
    'main()',
    '{',
    '    int x,y,sum = 0;',
    '    for(x=0;x<=10;x++)',
    '    {',
    '        y = x*2;',
    '        sum = sum + y;',
    '        y = y+1;',
    '',
    '    }',
    '    printf("%d\\n",sum);',
    '    getch();',
    '}',
  ].join('\n'),
  spacing: 'edges-free', answerInput: 'numeric',
  table: q1Table,
  quiz: [{
    at: 8, var: 'y',
    prompt: c('y is {before} right now. Line 8 runs: y = x*2, and x is {x}. What will y be?', 'ตอนนี้ y เป็น {before} บรรทัด 8 ทำงาน: y = x*2 และ x เป็น {x} แล้ว y จะเป็นเท่าไร?'),
    why: c('Line 8 puts a brand-new value in y. The old {before} is gone.', 'บรรทัด 8 ใส่ค่าใหม่ลงใน y ค่าเดิม {before} หายไปแล้ว'),
    notYet: c('Not yet. Line 8 does not add to y: it works out x*2 and puts that in the box.', 'ยังไม่ใช่ บรรทัด 8 ไม่ได้บวกเพิ่มจาก y เดิม แต่คำนวณ x*2 แล้วใส่ผลลงในกล่อง'),
  }],
  hints: [
    { ...c('Play one round slowly. Inside the loop three lines run in order: y = x*2, then sum = sum + y, then y = y+1. Which y is in the box when sum adds it?',
      '{learner}ลองไล่ช้า ๆ ทีละรอบ\nในลูปมี 3 บรรทัดที่ทำงานตามลำดับ: y = x*2 แล้ว sum = sum + y แล้ว y = y+1\nตอนที่ sum บวก y นั้น ในกล่อง y มีค่าอะไร?'),
      math: [
        c('Each round, sum adds y = 2 × x; y + 1 comes after, too late to count.',
          'ทุกรอบ sum บวก y = 2 × x ส่วน y + 1 ทำทีหลังจึงไม่ถูกนับ'),
        c('So sum = 2 × (0 + 1 + 2 + … + n), where n is the x of the last round.',
          'ดังนั้น sum = 2 × (0 + 1 + 2 + … + n) โดย n คือ x ของรอบสุดท้าย'),
        c('A run from 0: 0 + 1 + … + n = n × (n + 1) ÷ 2.',
          'ผลบวกต่อเนื่องจาก 0: 0 + 1 + … + n = n × (n + 1) ÷ 2'),
      ] },
    { ...c('y = y+1 always runs after sum has used y, and the next round’s y = x*2 replaces it, so the +1 never reaches sum. Count the rounds: x goes 0, 1, 2 … When does x<=10 become false?',
      'y = y+1 ทำงานหลังจาก sum ใช้ y ไปแล้วเสมอ และรอบถัดไป y = x*2 ก็แทนที่ค่านั้น +1 จึงไม่เคยถูกบวกเข้า sum\n{learner}ลองนับรอบ: x เป็น 0, 1, 2 … แล้ว x<=10 จะเป็นเท็จเมื่อไร?'),
      math: [
        c('x runs {first}, 1, 2, …, {last}: {rounds} rounds (x<=10 fails at {exit}).',
          'x มีค่า {first}, 1, 2, …, {last} รวม {rounds} รอบ (x<=10 เป็นเท็จเมื่อถึง {exit})'),
        c('sum = {series} = 2 × (0 + 1 + … + {last})',
          'sum = {series} = 2 × (0 + 1 + … + {last})'),
        c('0 + 1 + … + {last} = {last} × ({last} + 1) ÷ 2 = 55, so sum = 2 × 55 = {total}.',
          '0 + 1 + … + {last} = {last} × ({last} + 1) ÷ 2 = 55 ดังนั้น sum = 2 × 55 = {total}'),
        c('printf prints {output}.',
          'printf พิมพ์ {output}'),
      ] },
  ],
  worked: c(
    'The program prints {output}. Each round, line 9 adds the y that line 8 has just made: {series} = {output}. Line 10 changes y after sum has used it, and the next round’s line 8 replaces it, so the +1 is never counted. When x becomes {exit}, x<=10 is false, the loop ends and printf prints {output}.',
    'โปรแกรมพิมพ์ {output} ในแต่ละรอบ บรรทัด 9 บวก y ที่บรรทัด 8 เพิ่งคำนวณ: {series} = {output} บรรทัด 10 เปลี่ยน y หลังจาก sum ใช้ไปแล้ว และรอบถัดไปบรรทัด 8 ก็แทนที่ค่านั้น +1 จึงไม่เคยถูกนับ เมื่อ x เป็น {exit} เงื่อนไข x<=10 เป็นเท็จ ลูปจบ แล้ว printf พิมพ์ {output}',
  ),
  habits: [
    c('int x,y,sum = 0; gives a value to sum only. x and y have no value until a line puts one in.', 'int x,y,sum = 0; ให้ค่าเฉพาะ sum ส่วน x กับ y ยังไม่มีค่าจนกว่าจะมีบรรทัดใส่ค่าให้'),
    c('for(x=0;x<=10;x++) runs {rounds} rounds: x = {first} … {last}. It checks x<=10 before every round and runs x++ after every round.', 'for(x=0;x<=10;x++) วน {rounds} รอบ: x = {first} … {last} ตรวจ x<=10 ก่อนทุกรอบ และทำ x++ หลังทุกรอบ'),
    c('Only printf prints. getch() just waits for a key.', 'มีแค่ printf ที่พิมพ์ออกมา getch() แค่รอให้กดปุ่ม'),
    c('Write exactly what is printed: the numbers and the spaces, nothing more.', 'เขียนให้ตรงกับที่พิมพ์ออกมา ทั้งตัวเลขและช่องว่าง ไม่เติมอะไรเพิ่ม'),
  ],
  recap: {
    did: c('You answered a real POSN camp 1 question by hand, like the real test, then checked every round against the computer’s recorded trace.', 'ตอบข้อสอบ สอวน. ค่าย 1 ของจริงด้วยมือเหมือนสอบจริง แล้วตรวจทุกรอบกับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('sum grew {sums}, one value per round. y = y+1 changed y after sum had used it, so it never counted.', 'sum เพิ่มเป็น {sums} รอบละหนึ่งค่า y = y+1 เปลี่ยน y หลังจาก sum ใช้ไปแล้ว จึงไม่เคยถูกนับ'),
    bigIdea: c('Code runs in order. Each line uses the value in its box right now; a change made later cannot reach back. To find the output, trace it line by line.', 'โค้ดทำงานตามลำดับ แต่ละบรรทัดใช้ค่าที่อยู่ในกล่องตอนนั้น การเปลี่ยนค่าทีหลังย้อนกลับไปแก้ไม่ได้ จะหาผลลัพธ์ต้องไล่โค้ดทีละบรรทัด'),
    tryAtHome: c('On paper, change x<=10 to x<=4 and trace it in a table, one row per round. Ask someone at home to check each row with you.', 'บนกระดาษ ลองเปลี่ยน x<=10 เป็น x<=4 แล้วไล่โค้ดลงตาราง รอบละหนึ่งแถว ชวนคนที่บ้านช่วยตรวจทีละแถว'),
  },
  notePrompt: c('Which line was the trap, and how will you spot it next time?', 'บรรทัดไหนคือกับดัก และครั้งหน้า{learner}จะสังเกตอย่างไร?'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  narration: {
    decl: c('Line 5: int x,y,sum = 0; makes three boxes: x, y and sum. Only sum gets a value (0). x and y have no value yet.', 'บรรทัด 5: int x,y,sum = 0; สร้างกล่อง 3 กล่อง คือ x, y และ sum มีแค่ sum ที่ได้ค่า (0) ส่วน x กับ y ยังไม่มีค่า'),
  },
  lineNotes: {
    8: c('Whatever was in y before is replaced.', 'ค่าเดิมใน y ถูกแทนที่'),
    10: c('sum has already used y, so this +1 does not reach sum.', 'ตอนนี้ sum ใช้ y ไปแล้ว +1 นี้จึงไม่ถูกบวกเข้า sum'),
  },
  forbidden: ['121'],
  starter: serializeWorksheet(emptyWorksheet(q1Table)),
  trace: () => import('../traces/posn-2560-q1.trace.json').then(module => module.default as CompiledTrace),
};

// Page 3 (top), question 2 (1 point). Tokens exactly as printed; 4-space indents (the paper uses a proportional font).
// Must equal exams/posn-2560-q2.display.txt (test). Evidence: MSVC 19.51, 84 steps, stdout "52 \n".
// Columns: the round's letter, x (it never changes: the body ignores ch1), and y after line 9. The x column also
// makes {series} (the column before the guard) the real sum "2 + 2 + … + 2", not the letters.
const q2Table: TraceTable = {
  round: { line: 7, hl: "ch1 <= 'Z'", var: 'ch1' },
  columns: [
    // ch1 is a char in the trace, so its cells take a letter (TraceColumn.input defaults to 'text').
    { id: 'ch1', var: 'ch1', line: 7, code: 'ch1', at: 'start', guide: 'ch1++' },
    { id: 'x', var: 'x', line: 7, code: 'x', at: 'start', guide: 'x' },
    { id: 'y', var: 'y', line: 9, code: 'y = y+x;', guard: true, guide: 'y + x' },
  ],
  // 26 rounds; room for a (wrong) 27th round, which pauses the replay as "extra".
  example: 1, startRows: 3, maxRows: 32,
};

export const posn2560q2: TraceLesson = {
  format: 'trace', id: 'posn-2560-q2', module: 'posn-loops', order: 2, time: 15,
  title: c('POSN 2560 · Question 2: find the output', 'สอวน. 2560 ข้อ 2: หาผลลัพธ์ของโปรแกรม'),
  paper: theory2560, number: 2, points: 1,
  prompt: c('Find the output of this program.', 'จงหาผลลัพธ์จากการทำงานของโปรแกรม'),
  citation: c('theory2560.pdf · page 3 · question 2', 'theory2560.pdf · หน้า 3 · ข้อ 2'),
  source: c(
    'Question from the POSN camp 1/2560 theory paper (theory2560.pdf, page 3, question 2), shown as printed. The answer and every replayed value come from this C program compiled with Microsoft C 19.51; the hints, working space and replay are our practice aids.',
    'โจทย์จากข้อสอบภาคทฤษฎี สอวน. ค่ายที่ 1/2560 (theory2560.pdf หน้า 3 ข้อ 2) แสดงตามต้นฉบับ คำตอบและทุกค่าในรีเพลย์มาจากการคอมไพล์โปรแกรม C นี้ด้วย Microsoft C 19.51 ส่วนคำใบ้ พื้นที่ทด และรีเพลย์เป็นตัวช่วยฝึกที่เราทำขึ้น',
  ),
  code: [
    '#include "stdio.h"',
    '#include "conio.h"',
    'main()',
    '{',
    '    int x = 2,y = 0;',
    '    char ch1;',
    "    for(ch1 = 'A';ch1 <= 'Z'; ch1++)",
    '    {',
    '        y = y+x;',
    '    }',
    '    printf("%d \\n",y);',
    '    getch();',
    '}',
  ].join('\n'),
  spacing: 'edges-free', answerInput: 'numeric',
  table: q2Table,
  // The only check is the table's own loop (line 7), which needs no entry.
  conditions: [],
  // Step 7 = line 9 in round 2 (ch1 = 'B'): y 2 -> 4. Opens with hint 1 (the free replay ends at step 6).
  quiz: [{
    at: 7, var: 'y',
    prompt: c('y is {before} right now. Line 9 runs: y = y+x, and x is {x}. What will y be?', 'ตอนนี้ y เป็น {before} บรรทัด 9 ทำงาน: y = y+x และ x เป็น {x} แล้ว y จะเป็นเท่าไร?'),
    why: c("Line 9 adds x to the y already in the box, so y grows by {x} every round. ch1 is '{ch1}' now, but line 9 never looks at it.", "บรรทัด 9 บวก x เข้ากับ y ที่อยู่ในกล่อง y จึงเพิ่มขึ้นรอบละ {x} ตอนนี้ ch1 เป็น '{ch1}' แต่บรรทัด 9 ไม่ได้ใช้ ch1 เลย"),
    notYet: c('Not yet. Line 9 does not use ch1: it takes the y in the box and adds x to it.', 'ยังไม่ใช่ บรรทัด 9 ไม่ได้ใช้ ch1 แต่เอา y ที่อยู่ในกล่องมาบวกกับ x'),
  }],
  hints: [
    { ...c('Look inside the loop: y = y+x never uses ch1, and nothing changes x. So every round does the same thing to y. The real question is: how many rounds?',
      '{learner}ลองดูในลูป: y = y+x ไม่ได้ใช้ ch1 เลย และไม่มีบรรทัดไหนเปลี่ยน x\nทุกรอบจึงทำสิ่งเดียวกันกับ y\nคำถามจริงคือ ลูปวนกี่รอบ?'),
      math: [
        c('Each round: y = y + 2. ch1 only counts the rounds.',
          'ทุกรอบ: y = y + 2 ส่วน ch1 ใช้นับรอบเท่านั้น'),
        c('Rounds = the letters from \'A\' to \'Z\' (ch1 <= \'Z\' lets \'Z\' in).',
          'จำนวนรอบ = จำนวนตัวอักษรตั้งแต่ \'A\' ถึง \'Z\' เพราะ ch1 <= \'Z\' ยอมให้ \'Z\' ด้วย'),
        c('So y = 2 × n, where n is the number of rounds.',
          'ดังนั้น y = 2 × n โดย n คือจำนวนรอบ'),
      ] },
    { ...c("ch1 starts at 'A' and ch1++ moves it to the next letter: A, B, C … When ch1 is 'Z', ch1 <= 'Z' is still true, so 'Z' gets a round too. Count the letters from A to Z: y gets x added once for each letter.",
      "ch1 เริ่มที่ 'A' และ ch1++ เลื่อนไปตัวอักษรถัดไป: A, B, C …\nตอน ch1 เป็น 'Z' เงื่อนไข ch1 <= 'Z' ยังเป็นจริง จึงยังมีรอบของ 'Z' ด้วย\n{learner}ลองนับตัวอักษรตั้งแต่ A ถึง Z ดู: y ได้บวก x หนึ่งครั้งต่อตัวอักษรหนึ่งตัว"),
      math: [
        c('\'Z\' − \'A\' = 90 − 65 = 25, so there are 25 + 1 = {rounds} letters.',
          '\'Z\' − \'A\' = 90 − 65 = 25 จึงมีตัวอักษร 25 + 1 = {rounds} ตัว'),
        c('y = 0 + (2 × {rounds}) = {total}',
          'y = 0 + (2 × {rounds}) = {total}'),
        c('printf prints {output}.',
          'printf พิมพ์ {output}'),
      ] },
  ],
  // Char values from the trace ({first} {last} {exit}) are bare letters; the templates quote them like C does.
  worked: c(
    "The program prints {output}. ch1 takes every letter from '{first}' to '{last}': {rounds} rounds. The body never uses ch1; each round, line 9 adds x to y, so y = {series} = {total}. After '{last}', ch1++ makes ch1 the next character in the ASCII table, '{exit}', so ch1 <= 'Z' is false, the loop ends and printf prints {output}.",
    "โปรแกรมพิมพ์ {output} ส่วน ch1 เป็นตัวอักษรทุกตัวตั้งแต่ '{first}' ถึง '{last}' รวม {rounds} รอบ ในลูปไม่ได้ใช้ ch1 เลย แต่ละรอบบรรทัด 9 บวก x เข้า y จึงได้ y = {series} = {total} หลังจาก '{last}' แล้ว ch1++ ทำให้ ch1 เป็นอักขระตัวถัดไปในตาราง ASCII คือ '{exit}' เงื่อนไข ch1 <= 'Z' จึงเป็นเท็จ ลูปจบ แล้ว printf พิมพ์ {output}",
  ),
  habits: [
    c("A char is stored as a number (its ASCII code), and the letters A to Z have codes in a row. So ch1++ moves 'A' to 'B', then 'C', just like counting.",
      "char เก็บเป็นตัวเลข (รหัส ASCII) และตัวอักษร A ถึง Z มีรหัสเรียงติดกัน ch1++ จึงเลื่อน 'A' เป็น 'B' แล้วเป็น 'C' เหมือนการนับเลข"),
    c("for(ch1 = 'A';ch1 <= 'Z'; ch1++) runs {rounds} rounds: ch1 = '{first}' … '{last}'. It checks ch1 <= 'Z' before every round, so 'Z' gets a round too. It stops when ch1 becomes '{exit}', the character after 'Z' in the ASCII table.",
      "for(ch1 = 'A';ch1 <= 'Z'; ch1++) วน {rounds} รอบ: ch1 = '{first}' … '{last}' ตรวจ ch1 <= 'Z' ก่อนทุกรอบ จึงยังมีรอบของ 'Z' ด้วย และหยุดเมื่อ ch1 กลายเป็น '{exit}' ซึ่งเป็นอักขระถัดจาก 'Z' ในตาราง ASCII"),
    c('The loop variable does not have to appear in the body. Here ch1 only counts the rounds; y = y+x adds the same x every time.',
      'ในลูปไม่จำเป็นต้องใช้ตัวแปรของลูปเสมอไป ข้อนี้ ch1 มีไว้นับรอบเท่านั้น ส่วน y = y+x บวก x ค่าเดิมทุกครั้ง'),
    c('Only printf prints. "%d \\n" prints the number, one space, then a new line; a space at the end of a line cannot be seen. getch() just waits for a key.',
      'มีแค่ printf ที่พิมพ์ออกมา "%d \\n" พิมพ์ตัวเลข เว้นวรรคหนึ่งช่อง แล้วขึ้นบรรทัดใหม่ ช่องว่างท้ายบรรทัดมองไม่เห็น getch() แค่รอให้กดปุ่ม'),
  ],
  recap: {
    did: c('You answered a real POSN camp 1 question by hand, like the real test, then checked every round against the computer’s recorded trace.', 'ตอบข้อสอบ สอวน. ค่าย 1 ของจริงด้วยมือเหมือนสอบจริง แล้วตรวจทุกรอบกับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c("ch1 went '{first}' … '{last}', one letter per round: {rounds} rounds. y grew by x every round, and ch1 itself never changed y.", "ch1 เป็น '{first}' … '{last}' รอบละหนึ่งตัวอักษร รวม {rounds} รอบ y เพิ่มขึ้นทีละ x ทุกรอบ และ ch1 ไม่ได้ไปเปลี่ยน y เลย"),
    bigIdea: c('To find the output of a loop, count its rounds exactly: the first value, the last value that still passes the check, and what the body adds each time. Letters count just like numbers.', 'จะหาผลลัพธ์ของลูป ต้องนับรอบให้แม่น: ดูค่าแรก ค่าสุดท้ายที่ยังผ่านเงื่อนไข และสิ่งที่ลูปบวกเพิ่มในแต่ละรอบ ตัวอักษรก็นับได้เหมือนตัวเลข'),
    tryAtHome: c("On paper, change 'Z' to 'E' and trace it in a table, one row per round. How many rounds now? Ask someone at home to check each row with you.", "บนกระดาษ ลองเปลี่ยน 'Z' เป็น 'E' แล้วไล่โค้ดลงตาราง รอบละหนึ่งแถว ตอนนี้วนกี่รอบ? ชวนคนที่บ้านช่วยตรวจทีละแถว"),
  },
  notePrompt: c('How will you count the rounds of a loop quickly and exactly next time?', 'ครั้งหน้า{learner}จะนับรอบของลูปให้เร็วและแม่นได้อย่างไร?'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  // No narration.decl: it would replace BOTH decl sentences (lines 5 and 6); lineNotes say what matters.
  narration: {},
  lineNotes: {
    5: c('x starts at 2 and y at 0.', 'x เริ่มที่ 2 และ y เริ่มที่ 0'),
    6: c('ch1 holds one character. It has no value until the for loop puts one in.', 'ch1 เก็บตัวอักษรได้หนึ่งตัว ยังไม่มีค่าจนกว่าลูป for จะใส่ค่าให้'),
    9: c('ch1 is not used on this line.', 'บรรทัดนี้ไม่ได้ใช้ ch1'),
  },
  // 50 = 25 rounds (stopping at 'Y', or reading <= as <); 54 = 27 rounds (counting the failed '[' check as a round).
  forbidden: ['50', '54'],
  starter: serializeWorksheet(emptyWorksheet(q2Table)),
  trace: () => import('../traces/posn-2560-q2.trace.json').then(module => module.default as CompiledTrace),
};

// Page 3 (bottom), question 3 (1 point). Tokens exactly as printed; 4-space indents like Q1 and Q2 (the paper uses a
// proportional font: measured ink offsets 5/5/5/8/11/5/5/4 space-widths, i.e. levels 1/1/1/2/3/1/1/1; getch() sits
// about one space-width left of the other level-1 lines, a typesetting wobble, shown at level 1). No printed line
// numbers, so the code counts from 1. Must equal exams/posn-2560-q3.display.txt (test).
// Evidence: MSVC 19.51, 197 steps, stdout "252\n". Clean-copy fixes as Q1/Q2 (conio.h/getch, int main(void)).
// Rows (E3 event rows): one row for each pass of the for on line 6 in which the if on line 8 is TRUE: 9 rows,
// x = 0, 7, …, 56, not the 61 passes. The for's FALSE check (x = 61) is {exit} and where an extra row stops.
//   - facts.series = the x column (the column before the guard): '0 + 7 + … + 56'; facts.total = 252.
//   - {sums} is never used: it lists 196 (sum after x = 49), which is also the "stopped at 49" trap answer.
//   - Line 9 runs in every row, so no column is sparse.
const q3Table: TraceTable = {
  round: { line: 6, hl: 'x<=60', var: 'x' },
  rowsWhen: [{ line: 8, hl: '(x%7)==0' }],
  columns: [
    // No faint formula: 'x+7' would give away the key idea (the rows go up in sevens).
    { id: 'x', var: 'x', line: 8, code: 'x', at: 'start', guide: '' },
    { id: 'sum', var: 'sum', line: 9, code: 'sum = sum+x;', guard: true, guide: 'sum + x' },
  ],
  // 9 rows; room for wrong extra rows (63, 70 …), which pause the replay as "extra" at the for's exit.
  example: 1, startRows: 3, maxRows: 14,
};

export const posn2560q3: TraceLesson = {
  format: 'trace', id: 'posn-2560-q3', module: 'posn-loops', order: 3, time: 15,
  title: c('POSN 2560 · Question 3: find the output', 'สอวน. 2560 ข้อ 3: หาผลลัพธ์ของโปรแกรม'),
  paper: theory2560, number: 3, points: 1,
  // The paper's own words (Thai original): "3. จงหาผลลัพธ์จากการทำงานของโปรแกรม (1 คะแนน)".
  prompt: c('Find the output of this program.', 'จงหาผลลัพธ์จากการทำงานของโปรแกรม'),
  citation: c('theory2560.pdf · page 3 · question 3', 'theory2560.pdf · หน้า 3 · ข้อ 3'),
  source: c(
    'Question from the POSN camp 1/2560 theory paper (theory2560.pdf, page 3, question 3), shown as printed. The answer and every replayed value come from this C program compiled with Microsoft C 19.51; the hints, working space and replay are our practice aids.',
    'โจทย์จากข้อสอบภาคทฤษฎี สอวน. ค่ายที่ 1/2560 (theory2560.pdf หน้า 3 ข้อ 3) แสดงตามต้นฉบับ คำตอบและทุกค่าในรีเพลย์มาจากการคอมไพล์โปรแกรม C นี้ด้วย Microsoft C 19.51 ส่วนคำใบ้ พื้นที่ทด และรีเพลย์เป็นตัวช่วยฝึกที่เราทำขึ้น',
  ),
  code: [
    '#include "stdio.h"',
    '#include "conio.h"',
    'main()',
    '{',
    '    int x,sum = 0;',
    '    for(x=0;x<=60;x++)',
    '    {',
    '        if ((x%7)==0)',
    '            sum = sum+x;',
    '    }',
    '    printf("%d\\n",sum);',
    '    getch();',
    '}',
  ].join('\n'),
  spacing: 'edges-free', answerInput: 'numeric',
  table: q3Table,
  // The row check (line 8) is an if whose then-line is 9. The for on line 6 holds the rows, so it reads as a loop
  // ("this loop runs pass n") with no entry. conditionProblems() = [] against the trace.
  conditions: [{ line: 8, hl: '(x%7)==0', role: 'if', then: 9 }],
  // Step 26 = line 9 in row 2 (x = 7): sum 0 -> 7. The free replay stops at step 25 (row 2's TRUE check on line 8),
  // hint 1 at step 47 (row 3's), so the stop opens with hint 1 or a paper replay.
  quiz: [{
    at: 26, var: 'sum',
    prompt: c('sum is {before} right now. Line 8 is true for x = {x}, so line 9 runs: sum = sum+x. What will sum be?',
      'ตอนนี้ sum เป็น {before} และ x เป็น {x} ซึ่งทำให้บรรทัด 8 เป็นจริง บรรทัด 9 จึงทำงาน: sum = sum+x แล้ว sum จะเป็นเท่าไร?'),
    why: c('Line 9 adds the x that passed line 8 to the old sum: {before} + {x}. Every x between the two rows failed line 8 and added nothing.',
      'บรรทัด 9 บวก x ที่ผ่านบรรทัด 8 เข้ากับ sum เดิม: {before} + {x} ส่วน x ทุกค่าระหว่างสองแถวนี้ไม่ผ่านบรรทัด 8 จึงไม่ได้บวกอะไรเพิ่ม'),
    notYet: c('Not yet. Line 9 adds the x in the box ({x}) to the sum in the box ({before}); the passes between the rows added nothing.',
      'ยังไม่ใช่ บรรทัด 9 บวก x ในกล่อง ({x}) เข้ากับ sum ในกล่อง ({before}) ส่วนการวนลูประหว่างสองแถวนี้ไม่ได้บวกอะไรเพิ่ม'),
  }],
  hints: [
    { ...c('Line 9 runs only when line 8 is true. x%7 is the remainder when x is divided by 7, so (x%7)==0 means x divides by 7 exactly. Try a few x by hand: 0, 5, 7, 10, 14. Which of them reach line 9?',
      'บรรทัด 9 ทำงานเฉพาะเมื่อบรรทัด 8 เป็นจริง\nx%7 คือเศษที่ได้จากการหาร x ด้วย 7 ดังนั้น (x%7)==0 หมายถึง x หารด้วย 7 ลงตัว\n{learner}ลองไล่ x บางค่าด้วยมือ: 0, 5, 7, 10, 14\nค่าไหนไปถึงบรรทัด 9 บ้าง?'),
      math: [
        c('x%7 is the remainder of x ÷ 7, so (x%7)==0 means x = 7 × k.',
          'x%7 คือเศษของ x ÷ 7 ดังนั้น (x%7)==0 หมายถึง x = 7 × k'),
        c('Adding multiples: (7 × 0) + (7 × 1) + … + (7 × n) = 7 × (0 + 1 + … + n).',
          'บวกพหุคูณ: (7 × 0) + (7 × 1) + … + (7 × n) = 7 × (0 + 1 + … + n)'),
        c('And 0 + 1 + … + n = n × (n + 1) ÷ 2.',
          'และ 0 + 1 + … + n = n × (n + 1) ÷ 2'),
      ] },
    { ...c('The x values that pass line 8 are the multiples of 7, starting at 0 (0%7 is 0). The loop only tries x up to 60, so list the multiples of 7 that are not more than 60 (7 × 9 = 63 is already too big) and add them up.',
      'x ที่ผ่านบรรทัด 8 คือพหุคูณของ 7 โดยเริ่มจาก 0 (0%7 เป็น 0)\nลูปลองค่า x ไม่เกิน 60 เท่านั้น\n{learner}ลองเขียนพหุคูณของ 7 ที่ไม่เกิน 60 (7 × 9 = 63 เกินไปแล้ว) แล้วบวกกัน'),
      math: [
        c('Multiples of 7 from 0 to 60: {series} ({rounds} of them; 7 × 9 = 63 is past 60).',
          'พหุคูณของ 7 ตั้งแต่ 0 ถึง 60: {series} (รวม {rounds} ตัว; 7 × 9 = 63 เกิน 60)'),
        c('sum = 7 × (0 + 1 + … + 8) = 7 × 36 = {total}',
          'sum = 7 × (0 + 1 + … + 8) = 7 × 36 = {total}'),
        c('printf prints {output}.',
          'printf พิมพ์ {output}'),
      ] },
  ],
  worked: c(
    'The program prints {output}. The loop tries every x while x<=60 is true, but line 9 runs only when line 8 is true: x%7 must be 0, so x is a multiple of 7. Line 9 runs {rounds} times, for x = {first}, 7, 14, …, {last}, and adds {series} = {total}. x = 0 passes the check too, but adding 0 changes nothing. The next multiple of 7 is 63, which is past 60, so the loop has already ended. printf then prints {output}.',
    'โปรแกรมพิมพ์ {output} ลูปลองทุกค่า x ขณะที่ x<=60 เป็นจริง แต่บรรทัด 9 ทำงานเฉพาะเมื่อบรรทัด 8 เป็นจริง: x%7 ต้องเป็น 0 นั่นคือ x เป็นพหุคูณของ 7 บรรทัด 9 ทำงาน {rounds} ครั้ง คือเมื่อ x = {first}, 7, 14, …, {last} และบวก {series} = {total} ส่วน x = 0 ก็ผ่านเงื่อนไขด้วย แต่บวก 0 แล้วค่าไม่เปลี่ยน พหุคูณของ 7 ตัวถัดไปคือ 63 ซึ่งเกิน 60 ลูปจึงจบไปก่อนแล้ว จากนั้น printf พิมพ์ {output}',
  ),
  habits: [
    c('int x,sum = 0; gives a value to sum only. x has no value until the for loop puts 0 in it.', 'int x,sum = 0; ให้ค่าเฉพาะ sum ส่วน x ยังไม่มีค่าจนกว่าลูป for จะใส่ 0 ให้'),
    c('An if without { } controls only the next statement: line 9 runs only when line 8 is true.', 'if ที่ไม่มี { } ควบคุมแค่คำสั่งเดียวที่อยู่ถัดไป: บรรทัด 9 ทำงานเฉพาะเมื่อบรรทัด 8 เป็นจริง'),
    c('% gives the remainder after dividing. (x%7)==0 means “x divides by 7 exactly”, so x is a multiple of 7.', 'เครื่องหมาย % ให้เศษจากการหาร (x%7)==0 หมายถึง x หารด้วย 7 ลงตัว นั่นคือ x เป็นพหุคูณของ 7'),
    c('Check both ends: 0%7 is 0, so x = {first} passes line 8 (and adds 0). The last multiple of 7 that is not more than 60 is {last}.', 'ตรวจทั้งค่าแรกและค่าสุดท้าย: 0%7 เป็น 0 ดังนั้น x = {first} ก็ผ่านบรรทัด 8 (และบวก 0) ส่วนพหุคูณของ 7 ตัวสุดท้ายที่ไม่เกิน 60 คือ {last}'),
    c('Only printf prints. getch() just waits for a key.', 'มีแค่ printf ที่พิมพ์ออกมา getch() แค่รอให้กดปุ่ม'),
  ],
  recap: {
    did: c('You answered a real POSN camp 1 question by hand, like the real test, then checked each time line 9 ran against the computer’s recorded trace.',
      'ตอบข้อสอบ สอวน. ค่าย 1 ของจริงด้วยมือเหมือนสอบจริง แล้วตรวจทุกครั้งที่บรรทัด 9 ทำงานกับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('The loop checked line 8 for every x up to 60, but line 9 ran only {rounds} times, for the multiples of 7 from {first} to {last}. sum ended at {total}.',
      'ลูปตรวจบรรทัด 8 ทุกค่า x จนถึง 60 แต่บรรทัด 9 ทำงานแค่ {rounds} ครั้ง คือเมื่อ x เป็นพหุคูณของ 7 ตั้งแต่ {first} ถึง {last} สุดท้าย sum เป็น {total}'),
    bigIdea: c('Read the condition before you trace. % gives the remainder, so (x%7)==0 picks out the multiples of 7, and a long loop shrinks to a short list to add. Then check the first and the last value that pass.',
      'อ่านเงื่อนไขให้เข้าใจก่อนไล่โค้ด เครื่องหมาย % ให้เศษจากการหาร (x%7)==0 จึงเลือกเฉพาะพหุคูณของ 7 ลูปยาว ๆ จึงเหลือแค่ไม่กี่ค่าที่ต้องบวก แล้วอย่าลืมตรวจค่าแรกและค่าสุดท้ายที่ผ่านเงื่อนไข'),
    tryAtHome: c('On paper, change 7 to 9 and list the x from 0 to 60 that now reach line 9. Ask someone at home to check the list with you.',
      'บนกระดาษ ลองเปลี่ยน 7 เป็น 9 แล้วเขียนค่า x ตั้งแต่ 0 ถึง 60 ที่ไปถึงบรรทัด 9 ชวนคนที่บ้านช่วยตรวจด้วยกัน'),
  },
  notePrompt: c('What does (x%7)==0 on line 8 ask for, and how will you find the last x that passes next time?', '(x%7)==0 ในบรรทัด 8 ต้องการอะไร และครั้งหน้า{learner}จะหาค่า x ตัวสุดท้ายที่ผ่านเงื่อนไขอย่างไร?'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  narration: {
    // The only decl step is line 5 (x=0 on line 6 is an init step).
    decl: c('Line 5: int x,sum = 0; makes two boxes: x and sum. Only sum gets a value (0). x has no value yet.', 'บรรทัด 5: int x,sum = 0; สร้างกล่อง 2 กล่อง คือ x และ sum มีแค่ sum ที่ได้ค่า (0) ส่วน x ยังไม่มีค่า'),
  },
  lineNotes: {
    // Thai notes start with a word: a leading symbol would run into the line number before it.
    8: c('% gives the remainder after dividing.', 'เครื่องหมาย % ให้เศษจากการหาร'),
    9: c('Line 9 runs only when line 8 is true.', 'บรรทัด 9 ทำงานเฉพาะเมื่อบรรทัด 8 เป็นจริง'),
  },
  // Each is the output of a misreading compiled with MSVC 19.51 (scratch variants, not shipped): 63 included
  // (x<=63) -> 315; stopping at 49 (x<=55) -> 196; the if ignored -> 1830; the check read as "not divisible"
  // ((x%7)!=0) -> 1578. Not forbidden: 21 ((x/7)==0) and 9 (counting), which are also partial sums or line numbers;
  // 63 (adding 7 each time), which the hint and worked answer name as the first multiple past 60.
  forbidden: ['315', '196', '1830', '1578'],
  starter: serializeWorksheet(emptyWorksheet(q3Table)),
  trace: () => import('../traces/posn-2560-q3.trace.json').then(module => module.default as CompiledTrace),
};

// Page 4, question 4 (4 points). Tokens exactly as printed; 4-space indents by structure like Q1-Q3 (the proportional
// font gives 5 / 7 / 11 / 14 spaces in the text layer). The paper prints lines 18-20 one level deeper than their
// braces, as deep as line 14; they are shown one level inside the braces of the if on line 16. No printed line
// numbers, so the code counts from 1. Must equal exams/posn-2560-q4.display.txt (test).
// Evidence: MSVC 19.51, 1,034 steps, stdout " H \n A \n A \n H \n". Clean-copy fixes as Q1-Q3, plus one disclosed fix,
// (void)&z; for warning C4101 (the printed code never uses z; it only takes z's address, so behaviour is unchanged),
// as Q9 does for its y.
// Rows = the 10 rounds of the outer for (line 8, y = 0 … 9). sum is written on lines 12, 14 and 18, so no "after
// line N" column holds sum at the end of the inner loop: that column is an E13 exit column, sum when line 10's
// x<=20 is false (trace: 189, 231, 476, 728, 287, 595, 910, 350, 721, 1099). Lines 18 and 19 run only when line 16
// is true (y = 0, 3, 6, 9), so those two columns are sparse (E2).
//   - {sums} = the exit column (the first guard), {total} its last value (not the answer). No {series}.
//   - ch is a guard too: its letters are the answer, so the paper replay never shows one the learner has not written.
const q4Table: TraceTable = {
  round: { line: 8, hl: 'y<10', var: 'y' },
  columns: [
    { id: 'y', var: 'y', line: 8, code: 'y', at: 'start', guide: 'y++' },
    { id: 'sum', var: 'sum', line: 10, code: 'x<=20', at: 'exit', guard: true, guide: '' },
    // No faint formulas: row 2 (y = 1) is the first row after the example, and lines 18 and 19 do not run in it.
    { id: 'sum18', var: 'sum', line: 18, code: 'sum = sum % 26;', sparse: true, guide: '' },
    { id: 'ch', var: 'ch', line: 19, code: "ch = 'A' + sum;", guard: true, sparse: true, guide: '' },
  ],
  // 10 rounds; room for a wrong 11th (y = 10), which pauses the replay as "extra" at the loop's exit.
  example: 1, startRows: 3, maxRows: 12,
};

export const posn2560q4: TraceLesson = {
  format: 'trace', id: 'posn-2560-q4', module: 'posn-nested-loops', order: 31, time: 25,
  title: c('POSN 2560 · Question 4: find the output', 'สอวน. 2560 ข้อ 4: หาผลลัพธ์ของโปรแกรม'),
  paper: theory2560, number: 4, points: 4,
  // TH = the paper's own words (page 4: "4. จงหาผลลัพธ์จากการทำงานของโปรแกรม (4 คะแนน)"); EN is our translation.
  prompt: c('Find the output of this program.', 'จงหาผลลัพธ์จากการทำงานของโปรแกรม'),
  citation: c('theory2560.pdf · page 4 · question 4', 'theory2560.pdf · หน้า 4 · ข้อ 4'),
  source: c(
    'Question from the POSN camp 1/2560 theory paper (theory2560.pdf, page 4, question 4), shown as printed. The answer and every replayed value come from this C program compiled with Microsoft C 19.51; the hints, working space and replay are our practice aids.',
    'โจทย์จากข้อสอบภาคทฤษฎี สอวน. ค่ายที่ 1/2560 (theory2560.pdf หน้า 4 ข้อ 4) แสดงตามต้นฉบับ คำตอบและทุกค่าในรีเพลย์มาจากการคอมไพล์โปรแกรม C นี้ด้วย Microsoft C 19.51 ส่วนคำใบ้ พื้นที่ทด และรีเพลย์เป็นตัวช่วยฝึกที่เราทำขึ้น',
  ),
  code: [
    '#include "stdio.h"',
    '#include "conio.h"',
    'main()',
    '{',
    '    int x,y,z;',
    '    int sum = 0;',
    '    char ch;',
    '    for(y=0;y<10;y++)',
    '    {',
    '        for(x=0;x<=20;x++)',
    '        {',
    '            sum = sum + x+y;',
    '            if ((x*y)%3 == 0)',
    '                sum = sum -1;',
    '        }',
    '        if ((y%3)==0)',
    '        {',
    '            sum = sum % 26;',
    "            ch = 'A' + sum;",
    '            printf(" %c \\n",ch);',
    '        }',
    '    }',
    '    getch();',
    '}',
  ].join('\n'),
  // Four lines " H ", " A ", " A ", " H ": spaces at the start and end of a line are forgiven (edges-free, Owner D4),
  // so the answer is one letter per line; a text keyboard.
  spacing: 'edges-free', answerInput: 'text',
  table: q4Table,
  // The table loop (line 8) needs no entry. The inner for on line 10 is its own loop (listed, as the exit column
  // needs); the unbraced if on line 13 controls only line 14; the if on line 16 controls its { } block, lines 18-20.
  // conditionProblems() = [] against the trace.
  conditions: [
    { line: 10, hl: 'x<=20', role: 'loop' },
    { line: 13, hl: '(x*y)%3 == 0', role: 'if', then: 14 },
    { line: 16, hl: '(y%3)==0', role: 'if', then: [18, 20] },
  ],
  copy: {
    workingHelp: c('Optional, like the spare space on the paper. One row for each round of the loop on line 8 (one y): y as the round starts, sum when the loop on line 10 ends, then sum after line 18 and ch after line 19. Lines 18 and 19 run only in the rounds where line 16 is true.',
      'ไม่บังคับ เหมือนพื้นที่ว่างในกระดาษข้อสอบ เขียนหนึ่งแถวต่อหนึ่งรอบของลูปในบรรทัด 8 (ค่าของ y หนึ่งค่า) เขียน y ตอนเริ่มรอบ แล้วเขียน sum ตอนที่ลูปในบรรทัด 10 จบ ตามด้วย sum หลังบรรทัด 18 และ ch หลังบรรทัด 19 บรรทัด 18 และ 19 ทำงานเฉพาะรอบที่บรรทัด 16 เป็นจริง'),
  },
  // Step 122 = round 2 (y = 1), line 14 at x = 0 (step 121 found (x*y)%3 == 0 true): sum 8 -> 7. The likely slip is
  // 8 (thinking line 14 needs y to be a multiple of 3, but x*y is 0 when x is 0). Opens with hint 1: the free replay
  // stops at step 117 (round 2's check), hint 1 opens up to step 213 (round 3's).
  quiz: [{
    at: 122, var: 'sum',
    prompt: c('Round 2 has just started (y is {y}), and line 12 has made sum {before}. Now x is {x}: line 13 finds (x*y)%3 == 0 true, so line 14 runs sum = sum -1. What will sum be?',
      'รอบที่ 2 เพิ่งเริ่ม (y เป็น {y}) และบรรทัด 12 เพิ่งทำให้ sum เป็น {before} ตอนนี้ x เป็น {x}: บรรทัด 13 พบว่า (x*y)%3 == 0 เป็นจริง บรรทัด 14 จึงทำ sum = sum -1 แล้ว sum จะเป็นเท่าไร?'),
    why: c('x*y is {x}*{y}, which is 0, and 0%3 is 0, so line 14 runs even though y is not a multiple of 3: sum = {before} - 1. In a round like this, line 14 runs for x = 0, 3, 6, … 18.',
      'x*y คือ {x}*{y} ซึ่งได้ 0 และ 0%3 ได้ 0 บรรทัด 14 จึงทำงานแม้ y จะไม่ใช่พหุคูณของ 3: sum = {before} - 1 ในรอบแบบนี้ บรรทัด 14 ทำงานเมื่อ x เป็น 0, 3, 6, … 18'),
    notYet: c('Not yet. Check line 13 with the values in the boxes: x*y is {x}*{y}, and 0%3 is 0, so line 14 does run and takes 1 off the sum in the box.',
      'ยังไม่ใช่ ลองตรวจบรรทัด 13 ด้วยค่าในกล่องตอนนี้: x*y คือ {x}*{y} และ 0%3 ได้ 0 บรรทัด 14 จึงทำงาน และลบ 1 ออกจาก sum ในกล่อง'),
  }],
  hints: [
    { ...c('Round 1 (y = 0) is the example. Trace round 2 (y = 1) next. Does sum start again from 0, or carry on from what line 18 left in it? Line 12 adds x+y in every pass of the loop on line 10, and line 14 takes 1 off only when (x*y)%3 == 0. With y = 1, which x make x*y a multiple of 3? Check x = 0 too.',
      'รอบที่ 1 (เมื่อ y = 0) เป็นตัวอย่าง\n{learner}ลองไล่รอบที่ 2 (เมื่อ y = 1) ต่อ:\nsum เริ่มใหม่จาก 0 หรือสะสมต่อจากค่าที่บรรทัด 18 ทิ้งไว้?\nบรรทัด 12 บวก x+y ทุกครั้งที่ลูปในบรรทัด 10 วน และบรรทัด 14 ลบ 1 เฉพาะเมื่อ (x*y)%3 == 0\nเมื่อ y = 1 ค่า x ไหนทำให้ x*y เป็นพหุคูณของ 3?\nอย่าลืมตรวจ x = 0 ด้วย'),
      math: [
        c('x runs 0 … 20: 21 passes, and 0 + 1 + … + 20 = 20 × 21 ÷ 2 = 210.',
          'x เป็น 0 … 20 รวม 21 รอบย่อย และ 0 + 1 + … + 20 = 20 × 21 ÷ 2 = 210'),
        c('So line 12 adds 210 + (21 × y) in a round, and line 14 takes 1 off in each pass where (x*y)%3 == 0.',
          'บรรทัด 12 จึงบวก 210 + (21 × y) ในหนึ่งรอบ และบรรทัด 14 ลบ 1 ในทุกรอบย่อยที่ (x*y)%3 == 0'),
        c('(x*y)%3 == 0 when x or y is a multiple of 3.',
          '(x*y)%3 == 0 เมื่อ x หรือ y เป็นพหุคูณของ 3'),
        c('sum % 26 is the remainder after dividing by 26. Nothing starts sum again from 0 for a new y, so it carries on into the next round; only line 18 replaces it, with that remainder.',
          'sum % 26 คือเศษจากการหารด้วย 26 ไม่มีบรรทัดไหนเริ่ม sum ใหม่จาก 0 เมื่อ y เปลี่ยน sum จึงสะสมต่อไปยังรอบถัดไป มีแค่บรรทัด 18 ที่แทนที่ sum ด้วยเศษนั้น'),
      ] },
    { ...c('Only line 6 sets sum from scratch (to 0, once), and nothing starts it again for a new y, so every round carries on from what the round before left (after line 18 that can be 0). The loop on line 10 runs 21 passes (x = 0 … 20: <= lets 20 in), so a round adds 0 + 1 + … + 20, plus y in each of the 21 passes, then takes 1 off for each pass where line 14 runs: all 21 when y is a multiple of 3, otherwise 7 (x = 0, 3, …, 18). Line 16 is true for y = 0, 3, 6 and 9. In those rounds line 18 keeps only the remainder after dividing sum by 26, the next round adds on from that remainder, and line 19 counts that many letters on from A. Write each printed letter on its own line.',
      'มีแค่บรรทัด 6 ที่ตั้งค่า sum ตั้งแต่ต้น (เป็น 0 ครั้งเดียว) และไม่มีบรรทัดไหนเริ่ม sum ใหม่เมื่อ y เปลี่ยน ทุกรอบจึงสะสมต่อจากค่าที่รอบก่อนทิ้งไว้ (หลังบรรทัด 18 ค่านั้นอาจเป็น 0 ได้)\nลูปในบรรทัด 10 วน 21 ครั้ง (x = 0 … 20 เพราะ <= ยอมให้ 20 ผ่านด้วย) หนึ่งรอบจึงบวก 0 + 1 + … + 20 และบวก y ทุกครั้งที่วน รวม 21 ครั้ง แล้วลบ 1 ทุกครั้งที่บรรทัด 14 ทำงาน: ครบทั้ง 21 ครั้งเมื่อ y เป็นพหุคูณของ 3 ไม่อย่างนั้นมี 7 ครั้ง (x = 0, 3, …, 18)\nบรรทัด 16 เป็นจริงเมื่อ y = 0, 3, 6 และ 9\nในรอบเหล่านั้นบรรทัด 18 เก็บไว้แค่เศษจากการหาร sum ด้วย 26 รอบถัดไปบวกต่อจากเศษนั้น และบรรทัด 19 นับจาก A ไปเท่านั้นตัวอักษร\n{learner}ลองเขียนตัวอักษรที่พิมพ์ออกมาบรรทัดละตัว'),
      math: [
        c('A round takes off 21 when y%3 == 0 (every x), otherwise 7 (x = 0, 3, …, 18).',
          'หนึ่งรอบลบออก 21 เมื่อ y%3 == 0 (ทุกค่าของ x) ไม่เช่นนั้นลบ 7 (เมื่อ x = 0, 3, …, 18)'),
        c('y = 0: 210 + 0 − 21 = 189, and 189 % 26 = 7, so ch = \'A\' + 7 = \'H\'.',
          'y = 0: 210 + 0 − 21 = 189 และ 189 % 26 = 7 จึงได้ ch = \'A\' + 7 = \'H\''),
        c('y = 1, 2, 3: 7 + 210 + 21 − 7 = 231, 231 + 210 + 42 − 7 = 476, 476 + 210 + 63 − 21 = 728 = 28 × 26, so 728 % 26 = 0: \'A\'.',
          'y = 1, 2, 3: 7 + 210 + 21 − 7 = 231, 231 + 210 + 42 − 7 = 476, 476 + 210 + 63 − 21 = 728 = 28 × 26 ดังนั้น 728 % 26 = 0 ได้ \'A\''),
        c('y = 4, 5, 6: 0 + 210 + 84 − 7 = 287, 287 + 210 + 105 − 7 = 595, 595 + 210 + 126 − 21 = 910 = 35 × 26: \'A\' again.',
          'y = 4, 5, 6: 0 + 210 + 84 − 7 = 287, 287 + 210 + 105 − 7 = 595, 595 + 210 + 126 − 21 = 910 = 35 × 26 ได้ \'A\' อีกครั้ง'),
        c('y = 7, 8, 9: 0 + 210 + 147 − 7 = 350, 350 + 210 + 168 − 7 = 721, 721 + 210 + 189 − 21 = 1099, and 1099 % 26 = 7: \'H\'.',
          'y = 7, 8, 9: 0 + 210 + 147 − 7 = 350, 350 + 210 + 168 − 7 = 721, 721 + 210 + 189 − 21 = 1099 และ 1099 % 26 = 7 ได้ \'H\''),
        c('Line 20 prints one letter on each line, with a space on each side: {output}.',
          'บรรทัด 20 พิมพ์บรรทัดละหนึ่งตัวอักษร มีช่องว่างหน้าและหลัง: {output}'),
      ] },
  ],
  // {sums} = sum when line 10's loop ends, before line 16 (the 3a lesson: say which line runs first, so the list is
  // never one step stale). The rounds that print are the 1st, 4th, 7th and 10th of that list: each one % 26 counts
  // letters on from 'A', which a learner can check against the four printed letters (shown under the text).
  worked: c(
    "The program prints the four lines shown below: one letter on each, with a space before it and after it. y runs {first} … {last}: {rounds} rounds. In each round the loop on line 10 runs 21 passes, x = 0 … 20. In each pass line 12 adds x+y to sum, and then line 14 takes 1 off when (x*y)%3 == 0: in every pass when y is a multiple of 3, and otherwise only when x is 0, 3, 6, … 18. Only line 6 sets sum from scratch, and nothing starts it again for a new y, so each round carries on from the sum the round before left (after line 18 that can be 0). When the loop on line 10 ends (before line 16 runs), sum is {sums}. Line 16 is true only for y = 0, 3, 6 and 9: the 1st, 4th, 7th and 10th of those sums. In those rounds line 18 replaces sum with its remainder after dividing by 26, so the next round adds on from that remainder, not from the sum in the list. Line 19 then makes ch the letter that many places after 'A', and line 20 prints it with a space on each side. When y becomes {exit}, y<10 is false and the loop ends.",
    "โปรแกรมพิมพ์ 4 บรรทัดตามที่แสดงด้านล่าง บรรทัดละหนึ่งตัวอักษร โดยมีช่องว่างทั้งหน้าและหลังตัวอักษร ส่วน y มีค่า {first} … {last} รวม {rounds} รอบ ในแต่ละรอบ ลูปในบรรทัด 10 วน 21 ครั้ง คือ x = 0 … 20 ทุกครั้งที่วน บรรทัด 12 บวก x+y เข้า sum แล้วบรรทัด 14 ลบ 1 เมื่อ (x*y)%3 == 0 ซึ่งเป็นจริงทุกครั้งเมื่อ y เป็นพหุคูณของ 3 ไม่อย่างนั้นเป็นจริงเฉพาะเมื่อ x เป็น 0, 3, 6, … 18 มีแค่บรรทัด 6 ที่ตั้งค่า sum ตั้งแต่ต้น และไม่มีบรรทัดไหนเริ่ม sum ใหม่เมื่อ y เปลี่ยน แต่ละรอบจึงสะสมต่อจาก sum ที่รอบก่อนทิ้งไว้ (หลังบรรทัด 18 ค่านั้นอาจเป็น 0 ได้) เมื่อลูปในบรรทัด 10 จบ (ก่อนบรรทัด 16 ทำงาน) sum เป็น {sums} ตามลำดับ บรรทัด 16 เป็นจริงเฉพาะเมื่อ y = 0, 3, 6 และ 9 คือค่าที่ 1, 4, 7 และ 10 ในรายการนี้ ในรอบเหล่านั้นบรรทัด 18 แทนที่ sum ด้วยเศษจากการหารด้วย 26 รอบถัดไปจึงบวกต่อจากเศษนั้น ไม่ใช่จาก sum ในรายการ จากนั้นบรรทัด 19 ทำให้ ch เป็นตัวอักษรที่อยู่ถัดจาก 'A' ไปเท่านั้นตัว และบรรทัด 20 พิมพ์ตัวอักษรนั้นโดยมีช่องว่างทั้งสองข้าง เมื่อ y เป็น {exit} เงื่อนไข y<10 เป็นเท็จ ลูปจบ",
  ),
  habits: [
    c('int x,y,z; makes three boxes with no value, and z is never used. int sum = 0; puts 0 in sum once, before the loops: no line starts sum again for a new y.',
      'int x,y,z; สร้างกล่อง 3 กล่องที่ยังไม่มีค่า และไม่ได้ใช้ z เลย ส่วน int sum = 0; ใส่ 0 ให้ sum ครั้งเดียวก่อนลูปเริ่ม ไม่มีบรรทัดไหนเริ่ม sum ใหม่เมื่อ y เปลี่ยน'),
    c('for(x=0;x<=20;x++) runs 21 passes, x = 0 … 20: <= lets 20 in. It starts again at x = 0 in every round of y.',
      'for(x=0;x<=20;x++) วน 21 ครั้ง คือ x = 0 … 20 เพราะ <= ยอมให้ 20 ผ่านด้วย และเริ่มใหม่ที่ x = 0 ทุกรอบของ y'),
    c('(x*y)%3 == 0 is true when x*y is a multiple of 3: for every x when y is a multiple of 3, and otherwise for x = 0, 3, 6, … 18. Check x = 0: 0 is a multiple of 3.',
      '(x*y)%3 == 0 เป็นจริงเมื่อ x*y เป็นพหุคูณของ 3: เป็นจริงทุกค่า x เมื่อ y เป็นพหุคูณของ 3 ไม่อย่างนั้นเป็นจริงเมื่อ x = 0, 3, 6, … 18 อย่าลืมตรวจ x = 0 เพราะ 0 ก็เป็นพหุคูณของ 3'),
    c('sum = sum % 26; changes sum itself, not only the letter: the rounds after it add on from the remainder.',
      'sum = sum % 26; เปลี่ยนค่าใน sum เอง ไม่ได้เปลี่ยนแค่ตัวอักษร รอบต่อ ๆ ไปจึงบวกต่อจากเศษนั้น'),
    c("In ASCII, the letter code computers use, capital letters are numbered in order, so a letter plus a number moves that many letters on: 'A' + 2 is 'C'.",
      "ใน ASCII ซึ่งเป็นรหัสตัวอักษรที่คอมพิวเตอร์ใช้ ตัวอักษรพิมพ์ใหญ่มีรหัสเรียงตามลำดับ ตัวอักษรบวกตัวเลขจึงเลื่อนไปเท่านั้นตัว: 'A' + 2 คือ 'C'"),
    c('Write exactly what is printed: printf(" %c \\n",ch); prints a space, the letter, a space, then a new line, so each letter is on its own line. The spaces at the start and end of a line do not count here (our practice rule). getch() just waits for a key.',
      'เขียนให้ตรงกับที่พิมพ์ออกมา: printf(" %c \\n",ch); พิมพ์ช่องว่าง ตัวอักษร ช่องว่าง แล้วขึ้นบรรทัดใหม่ ตัวอักษรแต่ละตัวจึงอยู่คนละบรรทัด ช่องว่างที่หัวและท้ายบรรทัดไม่นับในข้อนี้ (กติกาฝึกของเรา) getch() แค่รอให้กดปุ่ม'),
  ],
  recap: {
    did: c('You answered a real POSN camp 1 question by hand, like the real test, then checked every round against the computer’s recorded trace.',
      'ตอบข้อสอบ สอวน. ค่าย 1 ของจริงด้วยมือเหมือนสอบจริง แล้วตรวจทุกรอบกับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('sum carried on through all {rounds} rounds: when the loop on line 10 ended, it was {sums}. Only at y = 0, 3, 6 and 9 did line 18 cut it down to its remainder after dividing by 26, and line 19 turned that remainder into the letter that was printed.',
      'sum สะสมต่อไปตลอด {rounds} รอบ เมื่อลูปในบรรทัด 10 จบ sum เป็น {sums} ตามลำดับ มีแค่ตอน y = 0, 3, 6 และ 9 ที่บรรทัด 18 ลด sum ลงเหลือเศษจากการหารด้วย 26 และบรรทัด 19 เปลี่ยนเศษนั้นเป็นตัวอักษรที่พิมพ์ออกมา'),
    bigIdea: c('Watch for a line that changes a box for good, like sum = sum % 26: the later rounds build on the new value. And check each condition with the real values, x = 0 included: (x*y)%3 == 0 is true there whatever y is.',
      'ระวังบรรทัดที่เปลี่ยนค่าในกล่องไปเลย เช่น sum = sum % 26 รอบต่อ ๆ ไปจะต่อยอดจากค่าใหม่นั้น และตรวจเงื่อนไขด้วยค่าจริงทุกครั้ง รวมถึง x = 0 ด้วย: (x*y)%3 == 0 เป็นจริงเมื่อ x = 0 ไม่ว่า y จะเป็นเท่าไร'),
    tryAtHome: c('On paper, change y<10 to y<4 and trace it in a table, one row per round. Which letters are printed now? Ask someone at home to check each row with you.',
      'บนกระดาษ ลองเปลี่ยน y<10 เป็น y<4 แล้วไล่โค้ดลงตาราง รอบละหนึ่งแถว ตอนนี้พิมพ์ตัวอักษรอะไรบ้าง? ชวนคนที่บ้านช่วยตรวจทีละแถว'),
  },
  notePrompt: c('Which line changed sum for good, and how will you spot a line like it next time?',
    'บรรทัดไหนเปลี่ยนค่า sum ไปเลย และครั้งหน้า{learner}จะสังเกตบรรทัดแบบนี้อย่างไร?'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  // Three decl steps (lines 5, 6 and 7): one narration.decl would replace all three, so lineNotes carry the detail.
  narration: {},
  // A line note is added to every step of its line, so none on lines 10 to 14 (the inner loop: 986 steps). Line 8
  // runs twice a round; lines 16 to 20 once a round or less. Each note is true in every round, the last one included.
  // Thai notes start with a Thai word, so a note never runs into the sentence before it.
  lineNotes: {
    5: c('x and y get their values from the for loops. z is never used: no line puts a value in it, and nothing prints it.',
      'ตัวแปร x และ y ได้ค่าจากลูป for ส่วน z ไม่ได้ใช้เลย ไม่มีบรรทัดไหนใส่ค่าให้ z และไม่มีบรรทัดไหนพิมพ์ z'),
    6: c('This runs once, before both loops. No line starts sum again for a new y: it carries on from round to round.',
      'บรรทัดนี้ทำงานครั้งเดียวก่อนลูปทั้งสองเริ่ม ไม่มีบรรทัดไหนเริ่ม sum ใหม่เมื่อ y เปลี่ยน sum จึงสะสมต่อจากรอบก่อนไปเรื่อย ๆ'),
    7: c('ch holds one character. It has no value until line 19 puts one in.', 'ตัวแปร ch เก็บตัวอักษรได้หนึ่งตัว ยังไม่มีค่าจนกว่าบรรทัด 19 จะใส่ค่าให้'),
    16: c('This if is outside the loop on line 10: it is checked once a round, after that loop has ended.', 'เงื่อนไขนี้อยู่นอกลูปบรรทัด 10 จึงถูกตรวจรอบละครั้ง หลังลูปนั้นจบแล้ว'),
    // True in the last round too (y = 9, where no round follows), so it does not promise a next round.
    18: c('This changes sum itself, not only the letter: sum keeps this smaller value.', 'บรรทัดนี้เปลี่ยนค่าใน sum เอง ไม่ได้ใช้แค่ทำตัวอักษร sum จึงเหลือค่าที่เล็กลงนี้ไว้'),
    19: c("Letters are numbered in order, so 'A' + sum is the letter sum places after A.", "ตัวอักษรมีรหัสเรียงตามลำดับ 'A' + sum จึงเป็นตัวอักษรที่อยู่ถัดจาก A ไป sum ตัว"),
    20: c('The format is a space, the letter, a space, then \\n.', 'รูปแบบข้อความคือช่องว่าง ตัวอักษร ช่องว่าง แล้วตามด้วย \\n'),
  },
  // Each is the output of a misreading compiled with MSVC 19.51 (scratch variants, not shipped, all warning-free),
  // written as {output} joins the four printed lines (" / "):
  //   'O / U / Y / A' x<20 (20 passes)          'V / C / Q / L' line 13 read as (x%3) == 0 (y ignored)
  //   'H / S / D / O' sum = 0; at the start of each y (sum reset)   'B / I / F / S' x<=21 (22 passes)
  // Two of them share a line with the true output (" A " last, " H " first), so only whole outputs are forbidden,
  // never a single letter.
  forbidden: ['O / U / Y / A', 'V / C / Q / L', 'H / S / D / O', 'B / I / F / S'],
  starter: serializeWorksheet(emptyWorksheet(q4Table)),
  trace: () => import('../traces/posn-2560-q4.trace.json').then(module => module.default as CompiledTrace),
};

// Page 9, question 9 (2 points). Tokens exactly as printed (checked on a 3x zoom, including the two spaces in
// "%c  %c\n"); 4-space indents like Q1-Q3 (the proportional font measures 4/8/11: each if-body one level past its if,
// shown as 4/8/12). No printed line numbers, so the code counts from 1. Must equal exams/posn-2560-q9.display.txt.
// Evidence: MSVC 19.51, 431 steps, stdout "T  R\n" (two spaces). Clean-copy fixes as Q1-Q3, plus one disclosed fix,
// (void)&y; for warning C4101 (the printed code never uses y; it only takes y's address, so behaviour is unchanged).
// Rows (E3 event rows): one row for each pass of the for on line 9 in which line 11 or line 13 is TRUE: 26 rows
// (19 multiples of 5 and 8 multiples of 12 in 1..99; x = 60 is both, so it is ONE row with both letters). The for's
// FALSE check (x = 100) is {exit} and where an extra row stops.
// Sparse cells (E2): ch1 only where line 12 runs (7 rows have none), ch2 only where line 14 runs (18 rows have none).
const q9Table: TraceTable = {
  round: { line: 9, hl: 'x<100', var: 'x' },
  rowsWhen: [{ line: 11, hl: '(x%5) == 0' }, { line: 13, hl: '(x%12) == 0' }],
  columns: [
    // No faint formula for x: 'x+5' would give away the key idea (and is wrong at 12, 24, …). line 11 = the first row
    // check, as in the other event-row lessons (an at: 'start' column is read at the row's first TRUE check; not shown).
    { id: 'x', var: 'x', line: 11, code: 'x', at: 'start', guide: '' },
    // Both letters lead to the answer, so both guard ({sums}/{total} read the first guard, ch1).
    { id: 'ch1', var: 'ch1', line: 12, code: 'ch1 = ch1 + 1;', guard: true, sparse: true, guide: 'ch1 + 1' },
    // No guide: row 2 (x = 10) is the first row after the example, and line 14 does not run in it.
    { id: 'ch2', var: 'ch2', line: 14, code: 'ch2 = ch2 - 1;', guard: true, sparse: true, guide: '' },
  ],
  // 26 rows; room for (wrong) extra rows such as x = 100, which pause the replay as "extra" at the for's exit.
  example: 1, startRows: 3, maxRows: 30,
};

export const posn2560q9: TraceLesson = {
  format: 'trace', id: 'posn-2560-q9', module: 'posn-loops', order: 6, time: 20,
  title: c('POSN 2560 · Question 9: find the output', 'สอวน. 2560 ข้อ 9: หาผลลัพธ์ของโปรแกรม'),
  paper: theory2560, number: 9, points: 2,
  // TH = the paper's own words (page 9: "จงหาผลลัพธ์จากการทำงานของโปรแกรม (2 คะแนน)"); EN is our translation.
  prompt: c('Find the output of this program.', 'จงหาผลลัพธ์จากการทำงานของโปรแกรม'),
  citation: c('theory2560.pdf · page 9 · question 9', 'theory2560.pdf · หน้า 9 · ข้อ 9'),
  source: c(
    'Question from the POSN camp 1/2560 theory paper (theory2560.pdf, page 9, question 9), shown as printed. The answer and every replayed value come from this C program compiled with Microsoft C 19.51; the hints, working space and replay are our practice aids.',
    'โจทย์จากข้อสอบภาคทฤษฎี สอวน. ค่ายที่ 1/2560 (theory2560.pdf หน้า 9 ข้อ 9) แสดงตามต้นฉบับ คำตอบและทุกค่าในรีเพลย์มาจากการคอมไพล์โปรแกรม C นี้ด้วย Microsoft C 19.51 ส่วนคำใบ้ พื้นที่ทด และรีเพลย์เป็นตัวช่วยฝึกที่เราทำขึ้น',
  ),
  code: [
    '#include "stdio.h"',
    '#include "conio.h"',
    'main()',
    '{',
    '    char ch1,ch2;',
    '    int x,y;',
    "    ch1 = 'A';",
    "    ch2 = 'Z';",
    '    for(x = 1;x<100;x++)',
    '    {',
    '        if((x%5) == 0)',
    '            ch1 = ch1 + 1;',
    '        if((x%12) == 0)',
    '            ch2 = ch2 - 1;',
    '    }',
    '    printf("%c  %c\\n",ch1,ch2);',
    '    getch();',
    '}',
  ].join('\n'),
  // "T  R": two letters with TWO spaces between (inner spaces always count); a text keyboard (letters and a space).
  spacing: 'edges-free', answerInput: 'text',
  table: q9Table,
  // Both row checks are ifs whose then-line is the next line. The for on line 9 holds the rows (no entry): it reads
  // as a loop ("this loop runs pass n"). conditionProblems() = [] against the trace.
  conditions: [
    { line: 11, hl: '(x%5) == 0', role: 'if', then: 12 },
    { line: 13, hl: '(x%12) == 0', role: 'if', then: 14 },
  ],
  // Step 44 = line 12 in row 2 (x = 10): ch1 'B' -> 'C'. The free replay ends at step 43 (row 2's TRUE line-11 check),
  // hint 1 opens up to step 53 (row 3's TRUE line-13 check): the quiz sits between.
  quiz: [{
    at: 44, var: 'ch1',
    prompt: c("ch1 is '{before}' right now. Line 11 is true for x = {x}, so line 12 runs: ch1 = ch1 + 1. What will ch1 be?",
      "ตอนนี้ ch1 เป็น '{before}' และ x เป็น {x} ซึ่งทำให้บรรทัด 11 เป็นจริง บรรทัด 12 จึงทำงาน: ch1 = ch1 + 1 แล้ว ch1 จะเป็นตัวอักษรอะไร?"),
    why: c("A char is stored as its ASCII code, and the letters A to Z have codes in a row, so + 1 moves ch1 from '{before}' to the next letter. Line 12 runs only in passes where x is a multiple of 5.",
      "char เก็บเป็นรหัส ASCII และตัวอักษร A ถึง Z มีรหัสเรียงติดกัน + 1 จึงเลื่อน ch1 จาก '{before}' ไปเป็นตัวอักษรถัดไป บรรทัด 12 ทำงานเฉพาะเมื่อ x เป็นพหุคูณของ 5"),
    notYet: c('Not yet. ch1 holds a letter, and + 1 gives the letter right after the one in the box, not a number.',
      'ยังไม่ใช่ ch1 เก็บตัวอักษร การ + 1 จึงได้ตัวอักษรที่อยู่ถัดจากตัวในกล่อง ไม่ใช่ตัวเลข'),
  }],
  hints: [
    { ...c('Each if has no { }, so it controls only the next line: line 12 runs only when line 11 is true, and line 14 only when line 13 is true. (x%5) == 0 means x is divisible by 5 (no remainder), and (x%12) == 0 means x is divisible by 12. Try a few x by hand: 5, 10, 12, 60. Which lines run for each?',
      'if แต่ละตัวไม่มี { } จึงควบคุมแค่บรรทัดถัดไป: บรรทัด 12 ทำงานเฉพาะเมื่อบรรทัด 11 เป็นจริง และบรรทัด 14 ทำงานเฉพาะเมื่อบรรทัด 13 เป็นจริง\n(x%5) == 0 คือ x หารด้วย 5 ลงตัว (ไม่มีเศษ) และ (x%12) == 0 คือ x หารด้วย 12 ลงตัว\n{learner}ลองไล่ x บางค่าด้วยมือ: 5, 10, 12, 60\nแต่ละค่าทำให้บรรทัดไหนทำงานบ้าง?'),
      math: [
        c('ch1 moves 1 letter on for each x with x%5 == 0, and ch2 moves 1 letter back for each x with x%12 == 0.',
          'ch1 เลื่อนไปข้างหน้า 1 ตัวทุกครั้งที่ x%5 == 0 ส่วน ch2 ถอยหลัง 1 ตัวทุกครั้งที่ x%12 == 0'),
        c('How many multiples of k there are from 1 to n: n ÷ k, rounded down.',
          'จำนวนพหุคูณของ k ตั้งแต่ 1 ถึง n: n ÷ k แล้วปัดเศษทิ้ง'),
      ] },
    { ...c("There is no need to trace all 99 passes. x goes from 1 to 99 (at 100, x<100 is false). Count the multiples of 5 in that range, then the multiples of 12; 60 is in both lists, so it counts for both. ch1 moves one letter on from 'A' for each multiple of 5, and ch2 moves one letter back from 'Z' for each multiple of 12. Then write the two letters the way printf prints them: two spaces between.",
      "ไม่ต้องไล่ครบทั้ง 99 ครั้ง\nx เริ่มจาก 1 ถึง 99 (พอ x เป็น 100 เงื่อนไข x<100 เป็นเท็จ)\n{learner}ลองนับพหุคูณของ 5 ในช่วงนี้ แล้วนับพหุคูณของ 12\nค่า 60 อยู่ในทั้งสองกลุ่ม จึงนับให้ทั้งคู่\nch1 เลื่อนจาก 'A' ไปข้างหน้าหนึ่งตัวอักษรต่อพหุคูณของ 5 หนึ่งค่า และ ch2 ถอยจาก 'Z' หนึ่งตัวอักษรต่อพหุคูณของ 12 หนึ่งค่า\nจากนั้นเขียนตัวอักษรสองตัวตามที่ printf พิมพ์: เว้นสองช่องตรงกลาง"),
      math: [
        c('x runs 1 … 99, since x<100.',
          'x มีค่า 1 … 99 เพราะ x<100'),
        c('Multiples of 5: 99 ÷ 5 = 19.8 → 19, so ch1 = \'A\' + 19 = \'{total}\'.',
          'พหุคูณของ 5: 99 ÷ 5 = 19.8 → 19 ดังนั้น ch1 = \'A\' + 19 = \'{total}\''),
        c('Multiples of 12: 99 ÷ 12 = 8.25 → 8, so ch2 = \'Z\' − 8 = \'R\'.',
          'พหุคูณของ 12: 99 ÷ 12 = 8.25 → 8 ดังนั้น ch2 = \'Z\' − 8 = \'R\''),
        c('printf prints {output} (two spaces between).',
          'printf พิมพ์ {output} (เว้นสองช่องระหว่างกลาง)'),
      ] },
  ],
  // Filled from the trace: {output} "T  R", {exit} 100, {sums} = ch1 after each line-12 run (the first guard, rows
  // where line 12 did not run skipped): B, C, …, T. No {series}: there is no running sum. The worked text keeps the
  // double space (white-space: pre-wrap) and also says "two spaces" in words (as 2566m Q6 does).
  worked: c(
    "The program prints {output}: the letter in ch1, two spaces, then the letter in ch2. x starts at 1 and the loop runs while x<100 is true, so the last pass is x = 99; when x becomes {exit}, the loop ends. Each if has no { }, so it controls only the next line, and both ifs are checked in every pass. Line 12 runs only when x is a multiple of 5, and each time ch1 moves one letter on: ch1 went {sums}. Line 14 runs only when x is a multiple of 12, and each time ch2, which started at 'Z', moves one letter back. x = 60 is a multiple of both, so both lines run in that pass. After the loop, printf prints {output}.",
    "โปรแกรมพิมพ์ {output} คือตัวอักษรใน ch1 เว้นสองช่อง แล้วตามด้วยตัวอักษรใน ch2 ส่วน x เริ่มที่ 1 และลูปวนขณะที่ x<100 เป็นจริง ลูปจึงวนครั้งสุดท้ายเมื่อ x = 99 เมื่อ x เป็น {exit} ลูปก็จบ ส่วน if แต่ละตัวไม่มี { } จึงควบคุมแค่บรรทัดถัดไป และ if ทั้งสองถูกตรวจทุกครั้งที่ลูปวน บรรทัด 12 ทำงานเฉพาะเมื่อ x เป็นพหุคูณของ 5 และทุกครั้ง ch1 เลื่อนไปข้างหน้าหนึ่งตัวอักษร: ch1 เปลี่ยนเป็น {sums} ตามลำดับ บรรทัด 14 ทำงานเฉพาะเมื่อ x เป็นพหุคูณของ 12 และทุกครั้ง ch2 ซึ่งเริ่มที่ 'Z' ถอยหลังหนึ่งตัวอักษร x = 60 เป็นพหุคูณของทั้ง 5 และ 12 เมื่อ x เป็น 60 จึงทำทั้งสองบรรทัด หลังจบลูป printf พิมพ์ {output}",
  ),
  habits: [
    c('An if without { } controls only the one statement right after it: line 12 belongs to line 11, and line 14 to line 13. Both ifs are checked in every pass, one after the other.',
      'if ที่ไม่มี { } ควบคุมแค่คำสั่งเดียวที่อยู่ถัดไป: บรรทัด 12 เป็นของบรรทัด 11 และบรรทัด 14 เป็นของบรรทัด 13 ส่วน if ทั้งสองถูกตรวจทุกครั้งที่ลูปวน ทีละตัวตามลำดับ'),
    c('for(x = 1;x<100;x++) starts at 1 and stops before 100: x = 1 … 99. Check both ends before you count.',
      'for(x = 1;x<100;x++) เริ่มที่ 1 และหยุดก่อนถึง 100: x = 1 … 99 ตรวจทั้งค่าแรกและค่าสุดท้ายก่อนนับ'),
    c('Counting beats tracing: the multiples of 5 up to 99 are 5, 10, …, 95, and the multiples of 12 are 12, 24, …, {last}. 60 is in both lists, so both letters change in that pass.',
      'นับเร็วกว่าไล่ทีละครั้ง: พหุคูณของ 5 ถึง 99 คือ 5, 10, …, 95 และพหุคูณของ 12 คือ 12, 24, …, {last} ค่า 60 อยู่ในทั้งสองกลุ่ม เมื่อ x เป็น 60 ตัวอักษรจึงเปลี่ยนทั้งคู่'),
    c('A char is stored as a number (its ASCII code), and A to Z have codes in a row: ch1 + 1 is the next letter and ch2 - 1 the letter before. %c prints the letter, not the number.',
      'char เก็บเป็นตัวเลข (รหัส ASCII) และ A ถึง Z มีรหัสเรียงติดกัน ch1 + 1 คือตัวอักษรถัดไป และ ch2 - 1 คือตัวอักษรก่อนหน้า %c พิมพ์ออกมาเป็นตัวอักษร ไม่ใช่ตัวเลข'),
    c('Write exactly what is printed: printf("%c  %c\\n",ch1,ch2); puts two spaces between the letters. getch() just waits for a key.',
      'เขียนให้ตรงกับที่พิมพ์ออกมา: printf("%c  %c\\n",ch1,ch2); เว้นสองช่องระหว่างตัวอักษรทั้งสอง getch() แค่รอให้กดปุ่ม'),
  ],
  recap: {
    did: c('You answered a real POSN camp 1 question by hand, like the real test, then checked each row where line 11 or 13 was true against the computer’s recorded trace.',
      'ตอบข้อสอบ สอวน. ค่าย 1 ของจริงด้วยมือเหมือนสอบจริง แล้วตรวจทุกแถวที่บรรทัด 11 หรือ 13 เป็นจริงกับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('The loop ran 99 passes, but a letter changed in only {rounds} of them, from x = {first} to x = {last}. ch1 went {sums}, and ch2 moved back one letter in each pass where x was a multiple of 12.',
      'ลูปวน 99 ครั้ง แต่มีตัวอักษรเปลี่ยนแค่ {rounds} ครั้ง ตั้งแต่ x = {first} ถึง x = {last} โดย ch1 เปลี่ยนเป็น {sums} ตามลำดับ ส่วน ch2 ถอยหลังหนึ่งตัวอักษรทุกครั้งที่ x เป็นพหุคูณของ 12'),
    bigIdea: c('When a loop runs many passes but an if lets only a few through, count those few instead of tracing every pass. And a letter moves like a number: + 1 is the next letter, - 1 the one before.',
      'เมื่อลูปวนหลายครั้งแต่ if ให้ผ่านเพียงไม่กี่ครั้ง ให้นับเฉพาะครั้งที่ผ่านแทนการไล่ทุกครั้ง และตัวอักษรเลื่อนได้เหมือนตัวเลข + 1 คือตัวอักษรถัดไป - 1 คือตัวอักษรก่อนหน้า'),
    tryAtHome: c('On paper, change x<100 to x<=120 and work out the new output by counting multiples, without tracing every pass. Ask someone at home to check your count with you.',
      'บนกระดาษ ลองเปลี่ยน x<100 เป็น x<=120 แล้วหาผลลัพธ์ใหม่ด้วยการนับพหุคูณ โดยไม่ต้องไล่ทุกครั้ง ชวนคนที่บ้านช่วยตรวจการนับด้วยกัน'),
  },
  notePrompt: c('Which shortcut saved you from tracing 99 passes, and how will you check the first and the last x next time?',
    'ทางลัดไหนที่ช่วยให้ไม่ต้องไล่ครบ 99 ครั้ง และครั้งหน้า{learner}จะตรวจค่า x ตัวแรกกับตัวสุดท้ายอย่างไร?'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  // Two decl steps (lines 5 and 6): one narration.decl would replace both, so lineNotes carry the detail.
  narration: {},
  lineNotes: {
    5: c('ch1 and ch2 each hold one character. Lines 7 and 8 give them their starting letters.', 'ch1 และ ch2 เก็บตัวอักษรได้ตัวละหนึ่งตัว บรรทัด 7 และ 8 ใส่ตัวอักษรเริ่มต้นให้ทั้งสองกล่อง'),
    6: c('y is never used: no line puts a value in it, and nothing prints it.', 'โปรแกรมนี้ไม่ได้ใช้ y เลย ไม่มีบรรทัดไหนใส่ค่าให้ y และไม่มีบรรทัดไหนพิมพ์ y'),
    // Thai notes start with a word: a leading symbol would run into the line number before it ("บรรทัด 11 %").
    11: c('% gives the remainder after dividing: (x%5) == 0 means x is divisible by 5.', 'เครื่องหมาย % ให้เศษจากการหาร (x%5) == 0 คือ x หารด้วย 5 ลงตัว'),
    12: c('A char is stored as its ASCII code, so + 1 gives the next letter.', 'ตัวแปรชนิด char เก็บเป็นรหัส ASCII การ + 1 จึงได้ตัวอักษรถัดไป'),
    13: c('This if is checked in every pass too, even when line 11 was true.', 'เงื่อนไขในบรรทัด 13 ถูกตรวจทุกครั้งที่ลูปวนเช่นกัน แม้บรรทัด 11 จะเป็นจริงไปแล้ว'),
    14: c('Subtracting 1 gives the letter before.', 'การลบ 1 จะได้ตัวอักษรตัวก่อนหน้า'),
    16: c('The format has two spaces between the two %c, then \\n.', 'รูปแบบข้อความมีช่องว่างสองช่องระหว่าง %c ทั้งสองตัว แล้วตามด้วย \\n'),
  },
  // Each is the output of a misreading compiled with MSVC 19.51 (scratch variants, not shipped; lines() of stdout):
  //   'U  R'   x<=100 (x = 100 counted)            'U  Q'  for(x = 0;…) (0 is a multiple of both)
  //   'T  S'   else if on line 13 (60 counted once) '84  82' %d instead of %c (ASCII codes)
  //   'T R'    one space in the format              'T  Y'  lines 13-14 read as inside the first if (only x = 60)
  //   'R  T'   the letters printed in swapped order
  forbidden: ['U  R', 'U  Q', 'T  S', '84  82', 'T R', 'T  Y', 'R  T'],
  starter: serializeWorksheet(emptyWorksheet(q9Table)),
  trace: () => import('../traces/posn-2560-q9.trace.json').then(module => module.default as CompiledTrace),
};
