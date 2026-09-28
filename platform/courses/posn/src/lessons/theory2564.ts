// POSN Computer Olympiad camp 1/2564 theory paper (theory2564.pdf). Cover: 12 questions, "25 points", 3 hours;
// page 2: 12 questions worth 50 points, counted as 25. The per-question marks printed on the paper add up to 50.
// Rule 4: "answer in the box provided; other space may be used for working".
import { emptyWorksheet, serializeWorksheet } from '../trace-core.ts';
import type { CompiledTrace, Copy, Paper, TraceLesson, TraceTable } from '../types.ts';

const c = (en: string, th: string): Copy => ({ en, th });
export const theory2564: Paper = {
  // points: 50 = the sum of the per-question marks printed on the paper (the cover's 25 is that total halved).
  id: 'theory2564', year: 2564, questions: 12, points: 50, minutes: 180,
  name: c('POSN Computer Olympiad camp 1/2564 theory paper', 'ข้อสอบภาคทฤษฎี คอมพิวเตอร์โอลิมปิก สอวน. ค่ายที่ 1/2564'),
};

// Page 3, question 2 (2 points). Tokens exactly as printed. The loop body uses 4-space steps; printf and return
// are printed half a step in (2 spaces), as on the page. Must equal exams/posn-2564-q2.display.txt (test).
// Evidence: MSVC 19.51, 132 steps, stdout "SUM = 87\n". The twin records str[0..3] (read from the program's
// memory) at the line-2 declaration, so the replay shows the array as four read-only boxes.
// Four columns, not five: at 390 px a fifth column would shrink the boxes below the 44 px touch size. x = y%4 is
// the step inside i = 3 - x (the replay and the memory boxes still show x), so the i column's faint formula is
// 3 - y%4: it must not point at x, which is not on the sheet.
const q2Table: TraceTable = {
  round: { line: 6, hl: 'y <= 20', var: 'y' },
  columns: [
    { id: 'y', var: 'y', line: 6, code: 'y', at: 'start', guide: 'y++' },
    { id: 'i', var: 'i', line: 9, code: 'int i = 3 - x;', guide: '3 - y%4' },
    { id: 'n', var: 'n', line: 10, code: "int n = str[i]-'A';", guide: "str[i]-'A'" },
    { id: 'sum', var: 'sum', line: 11, code: 'sum = sum + n;', guard: true, guide: 'sum + n' },
  ],
  // 21 rounds; spare rows so a (wrong) extra round pauses the replay as "extra".
  example: 1, startRows: 4, maxRows: 24,
};

export const posn2564q2: TraceLesson = {
  format: 'trace', id: 'posn-2564-q2', module: 'posn-2564', order: 3, time: 20,
  title: c('POSN 2564 · Question 2: find the output', 'สอวน. 2564 ข้อ 2: หาผลลัพธ์ของโปรแกรม'),
  paper: theory2564, number: 2, points: 2,
  prompt: c('Find the output of the following program.', 'จงหาผลลัพธ์ของโปรแกรมต่อไปนี้'),
  citation: c('theory2564.pdf · page 3 · question 2', 'theory2564.pdf · หน้า 3 · ข้อ 2'),
  source: c(
    'Question from the POSN camp 1/2564 theory paper (theory2564.pdf, page 3, question 2), shown as printed. The answer and every replayed value come from this C program compiled with Microsoft C 19.51; the hints, working space and replay are our practice aids.',
    'โจทย์จากข้อสอบภาคทฤษฎี สอวน. ค่ายที่ 1/2564 (theory2564.pdf หน้า 3 ข้อ 2) แสดงตามต้นฉบับ คำตอบและทุกค่าในรีเพลย์มาจากการคอมไพล์โปรแกรม C นี้ด้วย Microsoft C 19.51 ส่วนคำใบ้ พื้นที่ทด และรีเพลย์เป็นตัวช่วยฝึกที่เราทำขึ้น',
  ),
  code: [
    '#include <stdio.h>',
    "char str[] = {'A','K','F','C'};",
    'int x,y,sum = 0;',
    'int main(void) {',
    '    x = 0;',
    '    for(y = 0 ; y <= 20; y++)',
    '    {',
    '        x = y%4;',
    '        int i = 3 - x;',
    "        int n = str[i]-'A';",
    '        sum = sum + n;',
    '    }',
    '  printf("SUM = %d\\n",sum);',
    '  return 0;',
    '}',
  ].join('\n'),
  // The answer has a word and spaces ("SUM = …"), so a text keyboard, not a number pad.
  spacing: 'edges-free', answerInput: 'text',
  table: q2Table,
  // The only check is the table's own loop (line 6), which needs no entry.
  conditions: [],
  // Step 13 = round 2, line 10: i is 2, so str[2] = 'F' and the trace writes n = 5. Opens with hint 1.
  quiz: [{
    at: 13, var: 'n',
    prompt: c("Line 10 runs: int n = str[i]-'A', and i is {i}. Find str[{i}] in the memory boxes. What will n be?", "บรรทัด 10 ทำงาน: int n = str[i]-'A' และ i เป็น {i} ลองหา str[{i}] ในกล่องความจำ n จะเป็นเท่าไร?"),
    why: c("str[{i}] holds 'F', and 'F'-'A' counts how far F is from A, in letters: B, C, D, E, F.", "str[{i}] เก็บ 'F' และ 'F'-'A' คือ F ห่างจาก A กี่ตัว: B, C, D, E, F"),
    notYet: c("Not yet. Line 10 does not use i itself: it takes the letter in str[{i}] and counts how far that letter is from 'A'.", "ยังไม่ใช่ บรรทัด 10 ไม่ได้ใช้ค่า i ตรง ๆ แต่หยิบตัวอักษรใน str[{i}] แล้วนับว่าตัวอักษรนั้นห่างจาก 'A' กี่ตัว"),
  }],
  hints: [
    c("Trace one round slowly: x = y%4, then int i = 3 - x, then int n = str[i]-'A', then sum = sum + n. As x goes 0, 1, 2, 3, i goes 3, 2, 1, 0, so str is read from the back. A letter minus 'A' is how far that letter is from A.",
      "{learner}ลองไล่ช้า ๆ ทีละรอบ: x = y%4 แล้ว int i = 3 - x แล้ว int n = str[i]-'A' แล้ว sum = sum + n เมื่อ x เป็น 0, 1, 2, 3 ค่า i จะเป็น 3, 2, 1, 0 จึงอ่าน str จากท้ายมาหน้า ส่วนตัวอักษรลบ 'A' บอกว่าตัวอักษรนั้นห่างจาก A กี่ตัว"),
    c('y%4 repeats 0, 1, 2, 3, so n repeats every 4 rounds too: add up one cycle first. Then count the rounds: y goes 0, 1, 2 … When does y <= 20 become false? Any rounds left after the full cycles start a new cycle.',
      'y%4 วนซ้ำ 0, 1, 2, 3 ค่า n จึงวนซ้ำทุก 4 รอบเช่นกัน {learner}ลองบวก n ของหนึ่งชุดก่อน แล้วนับรอบ: y เป็น 0, 1, 2 … แล้ว y <= 20 จะเป็นเท็จเมื่อไร? รอบที่เหลือหลังครบชุดเต็มแล้วจะเริ่มชุดใหม่'),
  ],
  worked: c(
    "The program prints {output}. Each round, x = y%4 finds the place in a cycle of four, i = 3 - x turns it around, and int n = str[i]-'A' is how far the letter in str[i] is from A. Line 11 adds the n of every round into sum: {series} = {total}. y runs {first} … {last}, which is {rounds} rounds, so the last round (y = {last}) starts a new cycle and adds one more n. When y becomes {exit}, y <= 20 is false, the loop ends and printf prints {output}.",
    "โปรแกรมพิมพ์ {output} ในแต่ละรอบ x = y%4 บอกตำแหน่งในชุดละ 4 รอบ i = 3 - x กลับด้านตำแหน่งนั้น และ int n = str[i]-'A' บอกว่าตัวอักษรใน str[i] ห่างจาก A กี่ตัว บรรทัด 11 บวก n ของทุกรอบเข้า sum: {series} = {total} y มีค่า {first} … {last} รวม {rounds} รอบ รอบสุดท้าย (y = {last}) จึงเริ่มชุดใหม่และบวก n เพิ่มอีกหนึ่งค่า เมื่อ y เป็น {exit} เงื่อนไข y <= 20 เป็นเท็จ ลูปจบ แล้ว printf พิมพ์ {output}",
  ),
  habits: [
    c('int x,y,sum = 0; sits outside main, so x, y and sum all start at 0: C sets variables outside functions to 0. int i and int n are inside the loop, so a fresh i and n are made every round.',
      'int x,y,sum = 0; อยู่นอก main ตัวแปร x, y และ sum จึงเริ่มที่ 0 ทั้งหมด เพราะภาษา C ตั้งค่าตัวแปรที่อยู่นอกฟังก์ชันเป็น 0 ส่วน int i กับ int n อยู่ในลูป จึงถูกสร้างใหม่ทุกรอบ'),
    c('for(y = 0 ; y <= 20; y++) runs {rounds} rounds: y = {first} … {last}. <= lets 20 itself in.',
      'for(y = 0 ; y <= 20; y++) วน {rounds} รอบ: y = {first} … {last} เพราะ <= ยอมให้ 20 ผ่านด้วย'),
    c("In ASCII, the letter code computers use, capital letters are numbered in order (A, B, C, …), so 'K'-'A' is simply how far K is from A. The codes themselves are not needed.",
      "ใน ASCII ซึ่งเป็นรหัสตัวอักษรที่คอมพิวเตอร์ใช้ ตัวอักษรพิมพ์ใหญ่มีรหัสเรียงตามลำดับ (A, B, C, …) 'K'-'A' จึงบอกว่า K ห่างจาก A กี่ตัว ไม่ต้องรู้รหัสจริง"),
    c('Write exactly what is printed: the word SUM, the spaces around =, and the number.', 'เขียนให้ตรงกับที่พิมพ์ออกมา ทั้งคำว่า SUM ช่องว่างรอบเครื่องหมาย = และตัวเลข'),
  ],
  recap: {
    did: c('You answered a real POSN camp 1 question by hand, like the real test, then checked every round against the computer’s recorded trace.', 'ตอบข้อสอบ สอวน. ค่าย 1 ของจริงด้วยมือเหมือนสอบจริง แล้วตรวจทุกรอบกับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('i = 3 - x read str from the back, so n went round the same cycle of four. y <= 20 gave {rounds} rounds, so after the last full cycle one more round added one more n.',
      'i = 3 - x ทำให้อ่าน str จากท้ายมาหน้า n จึงวนซ้ำเป็นชุดละ 4 รอบ y <= 20 ทำให้มี {rounds} รอบ หลังจากครบชุดสุดท้ายจึงมีอีกหนึ่งรอบที่บวก n เพิ่ม'),
    bigIdea: c('When a loop uses y%4, the values repeat every 4 rounds. Work out one cycle, count the full cycles, then trace the rounds left over one by one.',
      'เมื่อลูปใช้ y%4 ค่าต่าง ๆ จะวนซ้ำทุก 4 รอบ หาผลของหนึ่งชุดก่อน นับว่ามีกี่ชุดเต็ม แล้วไล่รอบที่เหลือทีละรอบ'),
    tryAtHome: c('On paper, change y <= 20 to y <= 22 and trace it in a table, one row per round. How many rounds are left over after the full cycles now? Ask someone at home to check each row with you.',
      'บนกระดาษ ลองเปลี่ยน y <= 20 เป็น y <= 22 แล้วไล่โค้ดลงตาราง รอบละหนึ่งแถว ตอนนี้เหลือกี่รอบหลังจากครบชุดแล้ว? ชวนคนที่บ้านช่วยตรวจทีละแถว'),
  },
  notePrompt: c('Which round was easiest to miss, and how will you count rounds next time?', 'รอบไหนที่พลาดง่ายที่สุด และครั้งหน้า{learner}จะนับรอบอย่างไร?'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  // No narration.decl: lines 2 and 3 are both declarations and one override would replace both sentences.
  narration: {},
  lineNotes: {
    2: c('str[0] is A, str[1] is K, str[2] is F and str[3] is C. The program only reads them.', 'str[0] เป็น A, str[1] เป็น K, str[2] เป็น F และ str[3] เป็น C โปรแกรมแค่อ่านค่าเหล่านี้'),
    3: c('They sit outside main, so x and y start at 0 as well.', 'ตัวแปรเหล่านี้อยู่นอก main x และ y จึงเริ่มที่ 0 ด้วย'),
    9: c('When x goes up, i goes down, so str is read from the back.', 'เมื่อ x เพิ่มขึ้น i จะลดลง จึงอ่าน str จากท้ายมาหน้า'),
    10: c("A letter minus 'A' is how far that letter is from A.", "ตัวอักษรลบ 'A' บอกว่าตัวอักษรนั้นห่างจาก A กี่ตัว"),
  },
  // 85: 20 rounds (y < 20), or str read forwards (str[x]); 108: letters counted from A = 1.
  // {sums} is never used in the text: it lists 85, a real partial sum.
  forbidden: ['85', '108'],
  starter: serializeWorksheet(emptyWorksheet(q2Table)),
  trace: () => import('../traces/posn-2564-q2.trace.json').then(module => module.default as CompiledTrace),
};
