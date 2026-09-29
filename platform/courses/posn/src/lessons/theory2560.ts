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
  format: 'trace', id: 'posn-2560-q1', module: 'posn-2560', order: 1, time: 15,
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
    prompt: c('y is {before} right now. Line 8 runs: y = x*2, and x is {x}. What will y be?', 'ตอนนี้ y เป็น {before} บรรทัด 8 ทำงาน: y = x*2 และ x เป็น {x} y จะเป็นเท่าไร?'),
    why: c('Line 8 puts a brand-new value in y. The old {before} is gone.', 'บรรทัด 8 ใส่ค่าใหม่ลงใน y ค่าเดิม {before} หายไปแล้ว'),
    notYet: c('Not yet. Line 8 does not add to y: it works out x*2 and puts that in the box.', 'ยังไม่ใช่ บรรทัด 8 ไม่ได้บวกเพิ่มจาก y เดิม แต่คำนวณ x*2 แล้วใส่ผลลงในกล่อง'),
  }],
  hints: [
    c('Play one round slowly. Inside the loop three lines run in order: y = x*2, then sum = sum + y, then y = y+1. Which y is in the box when sum adds it?',
      '{learner}ลองไล่ช้า ๆ ทีละรอบ ในลูปมี 3 บรรทัดที่ทำงานตามลำดับ: y = x*2 แล้ว sum = sum + y แล้ว y = y+1 ตอนที่ sum บวก y นั้น ในกล่อง y มีค่าอะไร?'),
    c('y = y+1 always runs after sum has used y, and the next round’s y = x*2 replaces it, so the +1 never reaches sum. Count the rounds: x goes 0, 1, 2 … When does x<=10 become false?',
      'y = y+1 ทำงานหลังจาก sum ใช้ y ไปแล้วเสมอ และรอบถัดไป y = x*2 ก็แทนที่ค่านั้น +1 จึงไม่เคยถูกบวกเข้า sum {learner}ลองนับรอบ: x เป็น 0, 1, 2 … แล้ว x<=10 จะเป็นเท็จเมื่อไร?'),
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
    10: c('sum has already used y, so this +1 does not reach sum.', 'sum ใช้ y ไปแล้ว +1 นี้จึงไม่ถูกบวกเข้า sum'),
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
  format: 'trace', id: 'posn-2560-q2', module: 'posn-2560', order: 2, time: 15,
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
    prompt: c('y is {before} right now. Line 9 runs: y = y+x, and x is {x}. What will y be?', 'ตอนนี้ y เป็น {before} บรรทัด 9 ทำงาน: y = y+x และ x เป็น {x} y จะเป็นเท่าไร?'),
    why: c("Line 9 adds x to the y already in the box, so y grows by {x} every round. ch1 is '{ch1}' now, but line 9 never looks at it.", "บรรทัด 9 บวก x เข้ากับ y ที่อยู่ในกล่อง y จึงเพิ่มขึ้นรอบละ {x} ตอนนี้ ch1 เป็น '{ch1}' แต่บรรทัด 9 ไม่ได้ใช้ ch1 เลย"),
    notYet: c('Not yet. Line 9 does not use ch1: it takes the y in the box and adds x to it.', 'ยังไม่ใช่ บรรทัด 9 ไม่ได้ใช้ ch1 แต่เอา y ที่อยู่ในกล่องมาบวกกับ x'),
  }],
  hints: [
    c('Look inside the loop: y = y+x never uses ch1, and nothing changes x. So every round does the same thing to y. The real question is: how many rounds?',
      '{learner}ลองดูในลูป: y = y+x ไม่ได้ใช้ ch1 เลย และไม่มีบรรทัดไหนเปลี่ยน x ทุกรอบจึงทำสิ่งเดียวกันกับ y คำถามจริงคือ ลูปวนกี่รอบ?'),
    c("ch1 starts at 'A' and ch1++ moves it to the next letter: A, B, C … When ch1 is 'Z', ch1 <= 'Z' is still true, so 'Z' gets a round too. Count the letters from A to Z: y gets x added once for each letter.",
      "ch1 เริ่มที่ 'A' และ ch1++ เลื่อนไปตัวอักษรถัดไป: A, B, C … ตอน ch1 เป็น 'Z' เงื่อนไข ch1 <= 'Z' ยังเป็นจริง จึงยังมีรอบของ 'Z' ด้วย {learner}ลองนับตัวอักษรตั้งแต่ A ถึง Z ดู: y ได้บวก x หนึ่งครั้งต่อตัวอักษรหนึ่งตัว"),
  ],
  // Char values from the trace ({first} {last} {exit}) are bare letters; the templates quote them like C does.
  worked: c(
    "The program prints {output}. ch1 takes every letter from '{first}' to '{last}': {rounds} rounds. The body never uses ch1; each round, line 9 adds x to y, so y = {series} = {total}. After '{last}', ch1++ makes ch1 the next character in the ASCII table, '{exit}', so ch1 <= 'Z' is false, the loop ends and printf prints {output}.",
    "โปรแกรมพิมพ์ {output} ch1 เป็นตัวอักษรทุกตัวตั้งแต่ '{first}' ถึง '{last}' รวม {rounds} รอบ ในลูปไม่ได้ใช้ ch1 เลย แต่ละรอบบรรทัด 9 บวก x เข้า y จึงได้ y = {series} = {total} หลังจาก '{last}' แล้ว ch1++ ทำให้ ch1 เป็นอักขระตัวถัดไปในตาราง ASCII คือ '{exit}' เงื่อนไข ch1 <= 'Z' จึงเป็นเท็จ ลูปจบ แล้ว printf พิมพ์ {output}",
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
