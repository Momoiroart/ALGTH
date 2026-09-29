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
  format: 'trace', id: 'posn-2564-q2', module: 'posn-2564', order: 8, time: 20,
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

// Page 5 (top), question 6 (3 points). Tokens exactly as printed (digits that the page sets in a smaller font are the
// same tokens; || has no spaces). The paper uses a proportional font; the indentation is measured on the page image
// with this paper's space width (about 4.8 px: Q2's 4-space step is 19 px): for 2, if 5, { 5, body 8, } 5, printf 2,
// return 2. No printed line numbers, so the code counts from 1. Must equal exams/posn-2564-q6.display.txt (test).
// Evidence: MSVC 19.51, 271 steps, stdout "sum = 1709" (no newline). No compile fixes: the printed code is standard C.
// Rows (E3 event rows): one row for each pass of the for on line 4 in which the if on line 5 is TRUE: 33 rows,
// x = 3, 5, 9, 12 … 99, out of 67 passes. Lines 7 and 8 run in every row, so no column is sparse. The for's FALSE
// check (x = 101) is {exit} and where an extra row stops.
// E8: the body x++ on line 7 is an 'update' step; its narration adds that the loop's own x++ on line 4 still runs.
//   - facts.series = the x++ column (the column before the guard): '4 + 6 + 10 + … + 100' (33 terms).
//   - facts.total = 1709; facts.first = 3, facts.last = 99 (the x that line 5 checked in the first and last row).
//   - {sums} is not used: it is a 33-number list. No forbidden number is a partial sum (checked).
// Column 1 has no faint formula: any formula for the next checked x would give away the key idea (the skip).
const q6Table: TraceTable = {
  round: { line: 4, hl: 'x<=100', var: 'x' },
  rowsWhen: [{ line: 5, hl: '((x%3)==0)||((x%5)==0)' }],
  columns: [
    { id: 'x', var: 'x', line: 5, code: 'x', at: 'start', guide: '' },
    { id: 'x7', var: 'x', line: 7, code: 'x++;', guide: 'x + 1' },
    { id: 'sum', var: 'sum', line: 8, code: 'sum = sum+x;', guard: true, guide: 'sum + x' },
  ],
  // 33 rows; spare rows so a (wrong) extra row pauses the replay as "extra".
  example: 1, startRows: 4, maxRows: 40,
};

export const posn2564q6: TraceLesson = {
  format: 'trace', id: 'posn-2564-q6', module: 'posn-2564', order: 9, time: 20,
  title: c('POSN 2564 · Question 6: find the output', 'สอวน. 2564 ข้อ 6: หาผลลัพธ์ของโปรแกรม'),
  paper: theory2564, number: 6, points: 3,
  // The paper's own words (Thai original): "6. จงหาผลลัพธ์ของโปรแกรมต่อไปนี้ (3 คะแนน)".
  prompt: c('Find the output of the following program.', 'จงหาผลลัพธ์ของโปรแกรมต่อไปนี้'),
  citation: c('theory2564.pdf · page 5 · question 6', 'theory2564.pdf · หน้า 5 · ข้อ 6'),
  source: c(
    'Question from the POSN camp 1/2564 theory paper (theory2564.pdf, page 5, question 6), shown as printed. The answer and every replayed value come from this C program compiled with Microsoft C 19.51; the hints, working space and replay are our practice aids.',
    'โจทย์จากข้อสอบภาคทฤษฎี สอวน. ค่ายที่ 1/2564 (theory2564.pdf หน้า 5 ข้อ 6) แสดงตามต้นฉบับ คำตอบและทุกค่าในรีเพลย์มาจากการคอมไพล์โปรแกรม C นี้ด้วย Microsoft C 19.51 ส่วนคำใบ้ พื้นที่ทด และรีเพลย์เป็นตัวช่วยฝึกที่เราทำขึ้น',
  ),
  code: [
    '#include <stdio.h>',
    'int x,y,sum = 0;',
    'int main(void) {',
    '  for(x=1;x<=100;x++)',
    '     if(((x%3)==0)||((x%5)==0))',
    '     {',
    '        x++;',
    '        sum = sum+x;',
    '     }',
    '  printf("sum = %d",sum);',
    '  return 0;',
    '}',
  ].join('\n'),
  // "sum = 1709": a word and spaces, so a text keyboard. No \n is printed; the marking reads lines, so that is fine.
  spacing: 'edges-free', answerInput: 'text',
  table: q6Table,
  // The row check (line 5) is an if whose then-lines are its { } block, lines 7-8. The for on line 4 holds the rows
  // (no entry). conditionProblems() = [] against the trace.
  conditions: [{ line: 5, hl: '((x%3)==0)||((x%5)==0)', role: 'if', then: [7, 8] }],
  // rowCopy (E3) words the table in rows ("when line 5 is true"); these two add what the columns are and where an
  // extra row most likely comes from (forgetting the skip gives more rows).
  copy: {
    workingHelp: c('Optional, like the spare space on the paper. Write one row for each pass of the loop where line 5 is true, in order: the x that line 5 checked, then x after line 7, then sum after line 8.',
      'ไม่บังคับ เหมือนพื้นที่ว่างในกระดาษข้อสอบ เขียนหนึ่งแถวต่อการวนลูปหนึ่งครั้ง เฉพาะครั้งที่บรรทัด 5 เป็นจริง เรียงตามลำดับ: x ที่บรรทัด 5 ตรวจ แล้ว x หลังบรรทัด 7 และ sum หลังบรรทัด 8'),
    diffExtra: c('Your paper has a row the computer never makes (row {round}). Look again at x<=100 on line {line}, and at which x line 5 really checks after each row.',
      'ในกระดาษมีแถวที่คอมพิวเตอร์ไม่ได้ทำ (แถวที่ {round}) ลองดู x<=100 ในบรรทัด {line} อีกครั้ง และดูว่าหลังแต่ละแถว บรรทัด 5 ตรวจ x ค่าไหนจริง ๆ'),
  },
  // Step 17 = line 4, the loop's own x++ right after row 2 (x = 5 passed line 5; line 7 made x 6; line 8 made sum 10):
  // x 6 -> 7, so 6 is never checked. The free replay stops at step 14 (row 2's TRUE check), hint 1 at step 25 (row 3's
  // check), so the stop opens with hint 1 or a paper replay.
  quiz: [{
    at: 17, var: 'x',
    prompt: c('Line 7 has just made x {x}, and line 8 has added it: sum is {sum}. Now the loop’s own x++ on line 4 runs. What will x be?',
      'บรรทัด 7 เพิ่งทำให้ x เป็น {x} และบรรทัด 8 บวกค่านี้เข้าไปแล้ว: sum เป็น {sum} ตอนนี้ x++ ของลูปเองในบรรทัด 4 ทำงาน แล้ว x จะเป็นเท่าไร?'),
    why: c('The loop’s x++ runs at the end of every pass, even after line 7 has added 1: {x} + 1. So line 5 never checks {x} itself: the number right after an x that passes line 5 is skipped.',
      'x++ ของลูปทำงานตอนจบการวนทุกครั้ง แม้บรรทัด 7 จะบวก 1 ไปแล้ว: {x} + 1 บรรทัด 5 จึงไม่เคยตรวจ {x} เลย ตัวเลขที่อยู่ถัดจาก x ที่ผ่านบรรทัด 5 จะถูกข้ามไป'),
    notYet: c('Not yet. Look at x in the memory boxes: line 7 has already changed it. The loop’s x++ adds 1 more to that value.',
      'ยังไม่ใช่ ลองดู x ในกล่องความจำ บรรทัด 7 เปลี่ยนค่า x ไปแล้ว และ x++ ของลูปจะบวก 1 เพิ่มจากค่านั้นอีกครั้ง'),
  }],
  hints: [
    c('Line 5 is true when x divides by 3 or by 5: || needs only one side. When it is true, line 7 adds 1 to x first, line 8 adds that new x to sum, and then the loop’s own x++ on line 4 adds 1 again. Trace x = 3 and x = 5 by hand: after each one, which x does line 5 check next?',
      'บรรทัด 5 เป็นจริงเมื่อ x หารด้วย 3 ลงตัว หรือหารด้วย 5 ลงตัว เพราะ || ต้องการให้จริงแค่ฝั่งเดียว เมื่อเป็นจริง บรรทัด 7 จะบวก 1 ให้ x ก่อน บรรทัด 8 จึงนำ x ค่าใหม่ไปบวกเข้า sum แล้ว x++ ของลูปเองในบรรทัด 4 ก็บวก 1 อีกครั้ง {learner}ลองไล่ x = 3 และ x = 5 ด้วยมือ: หลังแต่ละค่า บรรทัด 5 จะตรวจ x ค่าไหนต่อ?'),
    c('Each time line 5 is true for some x, line 8 adds x + 1, and the next x that line 5 checks is x + 2: the number right after it is never checked, even when it divides by 3 or 5. List the x that line 5 really checks and passes, add 1 to each, and add them up. Then write the answer the way printf prints it: the word sum, the spaces around =, then the number.',
      'ทุกครั้งที่บรรทัด 5 เป็นจริงสำหรับ x ค่าหนึ่ง บรรทัด 8 จะบวก x + 1 และ x ค่าถัดไปที่บรรทัด 5 ตรวจคือ x + 2 ตัวเลขที่อยู่ถัดจากค่านั้นจึงไม่ถูกตรวจเลย แม้จะหารด้วย 3 หรือ 5 ลงตัว {learner}ลองเขียน x ที่บรรทัด 5 ตรวจจริงและผ่าน บวก 1 ให้แต่ละค่า แล้วบวกทั้งหมดเข้าด้วยกัน จากนั้นเขียนคำตอบตามที่ printf พิมพ์: คำว่า sum ช่องว่างรอบเครื่องหมาย = แล้วตามด้วยตัวเลข'),
  ],
  worked: c(
    'The program prints {output}. Line 5 is true when x divides by 3 or by 5. Each time it is true, line 7 adds 1 to x, line 8 adds that new x to sum, and then the loop’s own x++ on line 4 adds 1 more, so the number right after each x that passes is never checked: after x = 5 the next check is 7, not 6. Line 5 is true {rounds} times, from x = {first} up to x = {last}, and line 8 adds {series} = {total}. When x becomes {exit}, x<=100 is false, the loop ends, and printf prints {output}, with no new line after it.',
    'โปรแกรมพิมพ์ {output} บรรทัด 5 เป็นจริงเมื่อ x หารด้วย 3 ลงตัวหรือหารด้วย 5 ลงตัว ทุกครั้งที่เป็นจริง บรรทัด 7 บวก 1 ให้ x บรรทัด 8 นำ x ค่าใหม่นั้นไปบวกเข้า sum แล้ว x++ ของลูปเองในบรรทัด 4 ก็บวก 1 อีกครั้ง ตัวเลขที่อยู่ถัดจาก x ที่ผ่านจึงไม่ถูกตรวจเลย: หลัง x = 5 บรรทัด 5 ตรวจ 7 ไม่ใช่ 6 บรรทัด 5 เป็นจริง {rounds} ครั้ง ตั้งแต่ x = {first} จนถึง x = {last} และบรรทัด 8 บวก {series} = {total} เมื่อ x เป็น {exit} เงื่อนไข x<=100 เป็นเท็จ ลูปจบ แล้ว printf พิมพ์ {output} โดยไม่ขึ้นบรรทัดใหม่',
  ),
  habits: [
    c('int x,y,sum = 0; sits outside main, so x, y and sum all start at 0: C sets variables outside functions to 0. y is never used.',
      'int x,y,sum = 0; อยู่นอก main ตัวแปร x, y และ sum จึงเริ่มที่ 0 ทั้งหมด เพราะภาษา C ตั้งค่าตัวแปรที่อยู่นอกฟังก์ชันเป็น 0 ส่วน y ไม่ได้ถูกใช้เลย'),
    c('A for without { } controls only the one statement after it. Here that statement is the whole if on line 5, with its { } block on lines 6 to 9.',
      'for ที่ไม่มี { } ควบคุมแค่คำสั่งเดียวที่อยู่ถัดไป ในข้อนี้คำสั่งนั้นคือ if ทั้งชุดในบรรทัด 5 รวมบล็อก { } ในบรรทัด 6 ถึง 9'),
    c('|| is true when at least one side is true: x divides by 3, or by 5, or by both (like 15).',
      'เครื่องหมาย || เป็นจริงเมื่อมีอย่างน้อยหนึ่งฝั่งเป็นจริง: x หารด้วย 3 ลงตัว หรือหารด้วย 5 ลงตัว หรือลงตัวทั้งคู่ (เช่น 15)'),
    c('When the body changes the loop variable, the loop no longer visits every number. Here x goes up by 2 in every pass where line 5 is true (line 7, then the loop’s x++), and line 8 adds x after line 7 has changed it.',
      'เมื่อในลูปมีคำสั่งที่เปลี่ยนตัวแปรของลูปเอง ลูปจะไม่ได้ไล่ครบทุกตัวเลขอีกต่อไป ในข้อนี้ ทุกครั้งที่บรรทัด 5 เป็นจริง x จะเพิ่มขึ้น 2 (บรรทัด 7 แล้วตามด้วย x++ ของลูป) และบรรทัด 8 บวก x หลังจากบรรทัด 7 เปลี่ยนค่าไปแล้ว'),
    c('Write exactly what is printed: the word sum, the spaces around =, then the number. The format has no \\n, so nothing comes after the number.',
      'เขียนให้ตรงกับที่พิมพ์ออกมา ทั้งคำว่า sum ช่องว่างรอบเครื่องหมาย = และตัวเลข รูปแบบข้อความไม่มี \\n จึงไม่มีอะไรต่อท้ายตัวเลข'),
  ],
  recap: {
    did: c('You answered a real POSN camp 1 question by hand, like the real test, then checked each time line 5 was true against the computer’s recorded trace.',
      'ตอบข้อสอบ สอวน. ค่าย 1 ของจริงด้วยมือเหมือนสอบจริง แล้วตรวจทุกครั้งที่บรรทัด 5 เป็นจริงกับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('Line 5 was true {rounds} times, from x = {first} up to x = {last}. Each time, line 7 moved x on by 1 before line 8 added it, and the loop’s x++ moved it on again, so the number after it was never checked. sum ended at {total}.',
      'บรรทัด 5 เป็นจริง {rounds} ครั้ง ตั้งแต่ x = {first} จนถึง x = {last} ทุกครั้งบรรทัด 7 เลื่อน x ไป 1 ก่อนที่บรรทัด 8 จะบวกเข้า sum แล้ว x++ ของลูปก็เลื่อนไปอีก 1 ตัวเลขที่อยู่ถัดไปจึงไม่เคยถูกตรวจ สุดท้าย sum เป็น {total}'),
    bigIdea: c('When the loop body changes the loop variable, the loop skips numbers. Trace a few passes slowly to find the pattern before you add anything up.',
      'เมื่อในลูปมีคำสั่งที่เปลี่ยนตัวแปรของลูปเอง ลูปจะข้ามตัวเลขบางตัวไป ไล่โค้ดช้า ๆ สักสองสามรอบให้เห็นแบบรูปก่อน แล้วจึงเริ่มบวก'),
    tryAtHome: c('On paper, delete the x++ on line 7 and list the x from 1 to 20 that now reach line 8. Which numbers come back? Ask someone at home to check the list with you.',
      'บนกระดาษ ลองลบ x++ ในบรรทัด 7 แล้วเขียนค่า x ตั้งแต่ 1 ถึง 20 ที่ไปถึงบรรทัด 8 ตัวเลขไหนกลับมาบ้าง? ชวนคนที่บ้านช่วยตรวจด้วยกัน'),
  },
  notePrompt: c('Which numbers did line 5 never check, and how will you spot a loop variable that changes inside the loop next time?',
    'ตัวเลขไหนที่บรรทัด 5 ไม่เคยตรวจ และครั้งหน้า{learner}จะสังเกตตัวแปรของลูปที่ถูกเปลี่ยนในลูปอย่างไร?'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  narration: {
    // The only decl step is line 2 (x=1 on line 4 is an init step).
    decl: c('Line 2: int x,y,sum = 0; makes three boxes outside main: x, y and sum. All three hold 0 before main starts; y is never used.',
      'บรรทัด 2: int x,y,sum = 0; สร้างกล่อง 3 กล่องไว้นอก main คือ x, y และ sum ทั้งสามกล่องมีค่า 0 ก่อน main เริ่มทำงาน ส่วน y ไม่ได้ถูกใช้เลย'),
  },
  // Line 7 has no note: E8 narration already adds "the loop's own x++ on line 4 still runs" after the body x++.
  lineNotes: {
    // Thai notes start with a word: a leading symbol would run into the line number before it.
    5: c('|| needs only one side to be true.', 'เครื่องหมาย || ต้องการให้จริงแค่ฝั่งเดียว'),
    8: c('Line 7 has just changed x, so sum adds the new x.', 'บรรทัด 7 เพิ่งเปลี่ยน x ไป sum จึงบวก x ค่าใหม่'),
    10: c('The format has no \\n, so no new line follows.', 'รูปแบบข้อความไม่มี \\n จึงไม่ขึ้นบรรทัดใหม่'),
  },
  // Each is the output of a misreading compiled with MSVC 19.51 (scratch variants, not shipped; stdout "sum = N"):
  //   2418 the body x++ ignored (plain sum of the multiples of 3 or 5 up to 100); 2465 every multiple plus 1, no skip
  //   (x+1 added but the loop still visits every x; also the body x++ read as replacing the loop's x++); 1676 sum
  //   before x++ (adds the multiple itself, skip kept); 321 || read as &&; 1716 only (x%3)==0; 1070 only (x%5)==0;
  //   3374 the { } ignored (the if controls only x++, sum = sum+x runs every pass).
  // Not a trap: x<100 instead of x<=100 also prints 1709 (100 is never checked: 99 passes, line 7 makes 100, the
  // loop's x++ makes 101). 1709 alone is the right number, so it cannot be forbidden.
  forbidden: ['2418', '2465', '1676', '321', '1716', '1070', '3374'],
  starter: serializeWorksheet(emptyWorksheet(q6Table)),
  trace: () => import('../traces/posn-2564-q6.trace.json').then(module => module.default as CompiledTrace),
};
