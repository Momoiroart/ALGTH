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
