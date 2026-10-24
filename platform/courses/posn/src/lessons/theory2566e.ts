// The POSN Bangkok centre's camp 1 end-of-camp theory paper, academic year 2566: pages 9-15 of "2566 posncom66.pdf",
// the centre's 2566 bundle of phone photos (no text layer) that also holds the mid-camp paper (the Thai original of
// theory2566m) and the practical paper. Camp 1: the papers' folder and the mid-camp paper's English translation
// ("POSN1") say so; the bundle's cover prints no camp number. The paper has no title, so its name here is ours.
// 9 questions; the marks printed beside them add up to 30 (2+2+5+5+4+4+2+3+3); no time limit is printed. No answer
// key: every answer is the compiled program's output.
// Ids use the end-of-camp range so they can never collide with an official 2566 paper:
//   lessons posn-2566e-qN = f1300000-0000-4000-8000-0000256620QQ (official would be …-0000256600QQ)
import { emptyWorksheet, serializeWorksheet } from '../trace-core.ts';
import type { CompiledTrace, Copy, Paper, TraceLesson, TraceTable } from '../types.ts';

const c = (en: string, th: string): Copy => ({ en, th });
export const endcamp2566: Paper = {
  // minutes: not printed on the paper (0 = unknown; not shown in the player).
  id: 'endcamp2566', year: 2566, questions: 9, points: 30, minutes: 0,
  name: c('POSN Bangkok-centre camp 1 end-of-camp theory paper (AY2023)', 'ข้อสอบภาคทฤษฎีปลายค่าย 1 ศูนย์ สอวน. กรุงเทพฯ ปีการศึกษา 2566'),
};

// ---- Question 6 --------------------------------------------------------------------------------------------------
// Page 12, question 6 (4 points). Tokens exactly as printed. The paper is set in a monospaced font, so the indentation
// is measured on the page photo (about 10.6 px a character, the same left edge at lines 1 and 21, so the photo is not
// skewed): 4 / 8 / 5 / 8 / 5 / 5 / 5 / 8 / 5 / 5 / 5 / 5 / 5 / 9 / 5 / blank / 2 / 0 spaces for lines 4-21. The for on
// line 4 really sits one space left of the others. Must equal exams/posn-2566e-q6.display.txt (test).
// Evidence: MSVC 19.51, 112 steps, stdout "SUM = 209 SUM = 55\n".
// Rows (E15 sequential loops): the four for loops take turns, one row per pass: 6 (x = -1 … 4), 5 (y = 10 … 18),
// 10 (y = 20 … 2) and 11 (k = 0 … 10), 32 in all. Lines 8, 9, 12, 13 and 15 run between the loops and belong to no
// row. sum is written on a different line in each loop (5, 7, 11, 17), so its column holds sum at the end of the row
// (at: 'end'), and it is the guard. x, y and k each belong to their own loops. {series} is the k column (the column
// before the guard), so the worked answer's "{series} = {total}" is the last loop's sum, the second number printed.
const q6Table: TraceTable = {
  round: { line: 4, hl: 'x < 5', var: 'x' },
  then: [{ line: 6, hl: 'y < 20', var: 'y' }, { line: 10, hl: 'y > 1', var: 'y' }, { line: 16, hl: 'k < 11', var: 'k' }],
  columns: [
    { id: 'x', var: 'x', line: 4, code: 'x', at: 'start', loops: [0], guide: 'x + 1' },
    // No faint formula for y and k: the row it sits in (row 2) is the first loop's, where they stay blank.
    { id: 'y', var: 'y', line: 6, code: 'y', at: 'start', loops: [1, 2], guide: '' },
    { id: 'k', var: 'k', line: 16, code: 'k', at: 'start', loops: [3], guide: '' },
    { id: 'sum', var: 'sum', line: 4, code: 'sum', at: 'end', guard: true, guide: 'sum + x' },
  ],
  // 32 rows; spare rows so a (wrong) extra row pauses the replay as "extra".
  example: 1, startRows: 4, maxRows: 40,
};

export const posn2566eq6: TraceLesson = {
  format: 'trace', id: 'posn-2566e-q6', module: 'posn-loops', order: 10, time: 20,
  title: c('POSN 2566 end-of-camp paper · Question 6: find the output', 'สอวน. 2566 สอบปลายค่าย ข้อ 6: หาผลลัพธ์ของโปรแกรม'),
  paper: endcamp2566, number: 6, points: 4,
  // The paper's own words (Thai original): "6. หาผลลัพธ์จากการทำโปรแกรมต่อไปนี้ (4 คะแนน)".
  prompt: c('Find the output of the following program.', 'หาผลลัพธ์จากการทำโปรแกรมต่อไปนี้'),
  citation: c('2566 posncom66.pdf · page 12 · question 6', '2566 posncom66.pdf · หน้า 12 · ข้อ 6'),
  source: c(
    'Question 6 from the POSN Bangkok-centre camp 1 end-of-camp theory paper, academic year 2023 (2566 posncom66.pdf, page 12, a photo of the printed paper; the paper has no title, so its name here is ours), shown as printed. The answer and every replayed value come from this C program compiled with Microsoft C 19.51; the hints, working space and replay are our practice aids.',
    'โจทย์ข้อ 6 จากข้อสอบภาคทฤษฎีปลายค่าย 1 ศูนย์ สอวน. กรุงเทพฯ ปีการศึกษา 2566 (2566 posncom66.pdf หน้า 12 เป็นภาพถ่ายของข้อสอบ ข้อสอบไม่มีชื่อ ชื่อที่ใช้ที่นี่เราตั้งเอง) แสดงตามต้นฉบับ คำตอบและทุกค่าในรีเพลย์มาจากการคอมไพล์โปรแกรม C นี้ด้วย Microsoft C 19.51 ส่วนคำใบ้ พื้นที่ทด และรีเพลย์เป็นตัวช่วยฝึกที่เราทำขึ้น',
  ),
  code: [
    '#include <stdio.h>',
    'int x,y,i,j,k,sum = 0;',
    'int main(void) {',
    '    for(x = -1; x < 5; x++)',
    '        sum = sum + x;',
    '     for(y = 10; y < 20; y = y + 2)',
    '        sum = sum + y;',
    '     i = y;',
    '     j = sum;',
    '     for(y = 20; y > 1; y = y - 2)',
    '        sum = sum + y;',
    '     sum = sum + i;',
    '     i = y;',
    '     printf("SUM = %d ",sum);',
    '     sum = 0;',
    '     for(k = 0; k < 11; k++)',
    '         sum = sum + k;',
    '     printf("SUM = %d\\n",sum);',
    '',
    '  return 0;',
    '}',
  ].join('\n'),
  // "SUM = 209 SUM = 55": words and spaces, so a text keyboard. Line 14 prints no new line, so both totals are on one
  // printed line; the space after 209 is inside it, and only the final new line ends it.
  spacing: 'edges-free', answerInput: 'text',
  table: q6Table,
  // The four loops hold the rows (table.round and table.then), so they need no entry; the program has no if.
  conditions: [],
  copy: {
    workingHelp: c('Optional, like the spare space on the paper. The four loops run one after another: write one row for each pass of each loop, in the order they run, with sum as it is at the end of that pass. x, y and k are filled only in their own loops’ rows. Lines 8, 9, 12, 13 and 15 run between the loops, so they have no rows: keep track of them beside the table.',
      'ไม่บังคับ เหมือนพื้นที่ว่างในกระดาษข้อสอบ ลูปทั้งสี่ทำงานต่อกันทีละลูป ให้เขียนหนึ่งแถวต่อการวนหนึ่งครั้งของแต่ละลูป เรียงตามลำดับที่ทำงาน พร้อมค่า sum ตอนจบการวนครั้งนั้น ช่อง x, y และ k ให้เขียนเฉพาะในแถวของลูปตัวเอง ส่วนบรรทัด 8, 9, 12, 13 และ 15 ทำงานระหว่างลูป จึงไม่มีแถว ให้จดไว้ข้างตาราง'),
  },
  // Step 6 = line 5 in row 2 (x = 0): sum -1 -> -1. A quiz stop sits inside hint 1's replay (rows 1-2, lessons.test),
  // so it checks the first loop's start at -1; the trap after the loops (line 12 adds i = 20, the y that ended the
  // loop on line 6) is taught by hint 2, the line notes on lines 8 and 12, the worked answer and the habits.
  quiz: [{
    at: 6, var: 'sum',
    prompt: c('x is {x} now, and sum holds {before} after the first pass. Line 5 runs again: sum = sum + x. What will sum be?',
      'ตอนนี้ x เป็น {x} และ sum มีค่า {before} หลังการวนครั้งแรก บรรทัด 5 ทำงานอีกครั้ง คือ sum = sum + x แล้ว sum จะเป็นเท่าไร?'),
    why: c('The loop starts at x = -1, so the first pass already took sum below 0, and adding x = {x} changes nothing: {before} + {x}.',
      'ลูปเริ่มที่ x = -1 การวนครั้งแรกจึงทำให้ sum ติดลบไปแล้ว และการบวก x = {x} ไม่ได้เปลี่ยนอะไร: {before} + {x}'),
    notYet: c('Not yet. Look at sum in the memory boxes: the first pass added x = -1 to 0.',
      'ยังไม่ใช่ ลองดู sum ในกล่องความจำ การวนครั้งแรกบวก x = -1 เข้ากับ 0'),
  }],
  hints: [
    { ...c('The four loops run one after another; none is inside another. For each loop, list the values its variable takes until its check is false, and add each one to sum. Between the loops, lines 8 and 9, then 12 and 13, then 15 each run once, in order: work out what i and sum hold after each of them.',
      'ลูปทั้งสี่ทำงานต่อกันทีละลูป ไม่มีลูปไหนอยู่ข้างในอีกลูป\n{learner}ลองเขียนค่าของตัวแปรในแต่ละลูปไปจนกว่าเงื่อนไขจะเป็นเท็จ แล้วบวกแต่ละค่าเข้า sum\nระหว่างลูป บรรทัด 8 และ 9 จากนั้นบรรทัด 12 และ 13 แล้วบรรทัด 15 ทำงานอย่างละครั้งตามลำดับ\nลองหาว่าหลังแต่ละบรรทัด i และ sum มีค่าเท่าไร'),
      math: [
        c('Each loop does sum = sum + v, where v is each value its variable takes.',
          'แต่ละลูปทำ sum = sum + v โดย v คือแต่ละค่าที่ตัวแปรของลูปนั้นมี'),
        c('A run that goes up or down by the same step adds up to (how many) × (first + last) ÷ 2.',
          'ลำดับที่เพิ่มขึ้นหรือลดลงทีละเท่ากัน รวมกันได้ (จำนวนพจน์) × (พจน์แรก + พจน์สุดท้าย) ÷ 2'),
        c('A for variable leaves its loop holding the value that made its check false.',
          'ตัวแปรของ for ออกจากลูปด้วยค่าที่ทำให้เงื่อนไขเป็นเท็จ'),
      ] },
    { ...c('A for loop’s variable leaves the loop holding the value that made its check false. After the loop on line 6, y is 20, and line 8 puts that 20 in i; line 12 adds it after the loop on line 10. Line 14 prints the word SUM, the spaces around =, the number and one more space, with no new line; line 15 then sets sum back to 0 for the last loop. j is never printed.',
      'ตัวแปรของลูป for จะออกจากลูปพร้อมค่าที่ทำให้เงื่อนไขเป็นเท็จ\nหลังลูปบรรทัด 6 จบ y เป็น 20 และบรรทัด 8 ใส่ 20 นั้นลงใน i แล้วบรรทัด 12 นำไปบวกหลังลูปบรรทัด 10 จบ\nบรรทัด 14 พิมพ์คำว่า SUM ช่องว่างรอบเครื่องหมาย = ตัวเลข และช่องว่างอีกหนึ่งช่อง โดยไม่ขึ้นบรรทัดใหม่\nจากนั้นบรรทัด 15 ตั้ง sum กลับเป็น 0 ก่อนลูปสุดท้าย\nส่วน j ไม่ถูกพิมพ์เลย'),
      math: [
        c('Loop on line 4: −1 + 0 + 1 + 2 + 3 + 4 = 9',
          'ลูปบรรทัด 4: −1 + 0 + 1 + 2 + 3 + 4 = 9'),
        c('Loop on line 6: 10 + 12 + 14 + 16 + 18 = 70, so sum = 9 + 70 = 79; y ends at 20, so i = 20.',
          'ลูปบรรทัด 6: 10 + 12 + 14 + 16 + 18 = 70 ดังนั้น sum = 9 + 70 = 79 และ y จบที่ 20 จึงได้ i = 20'),
        c('Loop on line 10: 20 + 18 + … + 2 = 10 × (20 + 2) ÷ 2 = 110, so sum = 79 + 110 = 189.',
          'ลูปบรรทัด 10: 20 + 18 + … + 2 = 10 × (20 + 2) ÷ 2 = 110 ดังนั้น sum = 79 + 110 = 189'),
        c('Line 12: sum = 189 + 20 = 209, which line 14 prints.',
          'บรรทัด 12: sum = 189 + 20 = 209 ซึ่งบรรทัด 14 พิมพ์ออกมา'),
        c('Loop on line 16, from sum = 0: 0 + 1 + … + 10 = 11 × 10 ÷ 2 = {total}, which line 18 prints.',
          'ลูปบรรทัด 16 เริ่มจาก sum = 0: 0 + 1 + … + 10 = 11 × 10 ÷ 2 = {total} ซึ่งบรรทัด 18 พิมพ์ออกมา'),
        c('The output: {output}',
          'ผลลัพธ์: {output}'),
      ] },
  ],
  // The numbers here (9, 70, 79, 110, 189, 20, 209) are pinned to the trace in lessons.test.ts.
  worked: c(
    'The program prints {output}. The four loops run one after another. The loop on line 4 adds -1 + 0 + 1 + 2 + 3 + 4 = 9 to sum. The loop on line 6 adds 10 + 12 + 14 + 16 + 18 = 70, so sum is 79, and it stops when y is 20: line 8 puts that 20 in i, and line 9 puts 79 in j, which is never printed. The loop on line 10 adds 20 + 18 + … + 2 = 110, so sum is 189, and y leaves it at 0. Line 12 adds i: 189 + 20 = 209, and line 13 then puts y, now 0, in i, which nothing uses. Line 14 prints the word SUM, the spaces around =, 209 and one more space, with no new line. Line 15 sets sum to 0, the loop on line 16 adds {series} = {total}, and line 18 prints SUM = {total} and a new line, on the same printed line as the first total.',
    'โปรแกรมพิมพ์ {output} ลูปทั้งสี่ทำงานต่อกันทีละลูป ลูปบรรทัด 4 บวก -1 + 0 + 1 + 2 + 3 + 4 = 9 เข้า sum ลูปบรรทัด 6 บวก 10 + 12 + 14 + 16 + 18 = 70 ค่าของ sum จึงเป็น 79 และลูปหยุดเมื่อ y เป็น 20 บรรทัด 8 ใส่ 20 นั้นลงใน i และบรรทัด 9 ใส่ 79 ลงใน j ซึ่งไม่ถูกพิมพ์เลย ลูปบรรทัด 10 บวก 20 + 18 + … + 2 = 110 ค่าของ sum จึงเป็น 189 และ y ออกจากลูปด้วยค่า 0 บรรทัด 12 บวก i: 189 + 20 = 209 จากนั้นบรรทัด 13 ใส่ค่า y ซึ่งตอนนี้เป็น 0 ลงใน i แต่ไม่มีบรรทัดไหนใช้ต่อ บรรทัด 14 พิมพ์คำว่า SUM ช่องว่างรอบเครื่องหมาย = ตัวเลข 209 และช่องว่างอีกหนึ่งช่อง โดยไม่ขึ้นบรรทัดใหม่ บรรทัด 15 ตั้ง sum เป็น 0 ลูปบรรทัด 16 บวก {series} = {total} แล้วบรรทัด 18 พิมพ์ SUM = {total} และขึ้นบรรทัดใหม่ ต่อท้ายในบรรทัดเดียวกับผลรวมแรก',
  ),
  habits: [
    c('int x,y,i,j,k,sum = 0; sits outside main, so all six variables start at 0: C sets variables outside functions to 0.',
      'int x,y,i,j,k,sum = 0; อยู่นอก main ตัวแปรทั้งหกตัวจึงเริ่มที่ 0 เพราะภาษา C ตั้งค่าตัวแปรที่อยู่นอกฟังก์ชันเป็น 0'),
    c('A for without { } repeats only the one statement after it, whatever the indentation: the loop on line 4 repeats only line 5.',
      'for ที่ไม่มี { } วนซ้ำแค่คำสั่งเดียวที่อยู่ถัดไป ไม่ว่าจะย่อหน้าอย่างไร: ลูปบรรทัด 4 วนซ้ำแค่บรรทัด 5'),
    c('When a for loop ends, its variable holds the value that made the check false: y is 20 after the loop on line 6, and 0 after the loop on line 10.',
      'เมื่อลูป for จบ ตัวแปรของลูปจะมีค่าที่ทำให้เงื่อนไขเป็นเท็จ: y เป็น 20 หลังลูปบรรทัด 6 และเป็น 0 หลังลูปบรรทัด 10'),
    c('A step of 2 adds every other number: 10 + 12 + 14 + 16 + 18, five values below 20. Count the passes before you add.',
      'การเพิ่มทีละ 2 จะบวกเลขเว้นเลข: 10 + 12 + 14 + 16 + 18 มีห้าค่าที่น้อยกว่า 20 นับจำนวนครั้งที่วนก่อนบวก'),
    c('Write exactly what is printed: line 14 ends with a space and no \\n, so both totals share one line.',
      'เขียนให้ตรงกับที่พิมพ์ออกมา: บรรทัด 14 จบด้วยช่องว่างและไม่มี \\n ผลรวมทั้งสองจึงอยู่ในบรรทัดเดียวกัน'),
  ],
  recap: {
    did: c('You answered a real POSN camp 1 end-of-camp question by hand, like the real test, then checked each pass of the four loops against the computer’s recorded trace.',
      'ตอบข้อสอบปลายค่าย สอวน. ค่าย 1 ของจริงด้วยมือเหมือนสอบจริง แล้วตรวจการวนทุกครั้งของลูปทั้งสี่กับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('The four loops made {rounds} rows between them. i kept the y that ended the loop on line 6, so line 12 added it after the third loop, and line 15 set sum back to 0 before the last loop added {series} = {total}.',
      'ลูปทั้งสี่รวมกันได้ {rounds} แถว i เก็บค่า y ตอนที่ลูปบรรทัด 6 จบไว้ บรรทัด 12 จึงนำไปบวกหลังลูปที่สาม และบรรทัด 15 ตั้ง sum กลับเป็น 0 ก่อนที่ลูปสุดท้ายจะบวก {series} = {total}'),
    bigIdea: c('A loop’s variable keeps the value that ended the loop, and a value copied into another variable stays there until that variable is set again. Follow every line between the loops, in order.',
      'ตัวแปรของลูปเก็บค่าที่ทำให้ลูปจบไว้ และค่าที่คัดลอกไปใส่อีกตัวแปรจะอยู่ในตัวแปรนั้นจนกว่าจะถูกตั้งค่าใหม่ ไล่ทุกบรรทัดที่อยู่ระหว่างลูปตามลำดับ'),
    tryAtHome: c('On paper, change y < 20 on line 6 to y < 21 and trace it again. Which line uses the new i? Ask someone at home to check each loop’s sum with you.',
      'บนกระดาษ ลองเปลี่ยน y < 20 ในบรรทัด 6 เป็น y < 21 แล้วไล่ใหม่ บรรทัดไหนใช้ค่า i ใหม่บ้าง? ชวนคนที่บ้านช่วยตรวจผลรวมของแต่ละลูป'),
  },
  notePrompt: c('Which value did i hold when line 12 ran, and why was it not 18?',
    'ตอนบรรทัด 12 ทำงาน i มีค่าเท่าไร และทำไมจึงไม่ใช่ 18? {learner}ลองจดไว้'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  narration: {
    // The only decl step is line 2 (each for's first value is an init step).
    decl: c('Line 2: int x,y,i,j,k,sum = 0; makes six boxes outside main: x, y, i, j, k and sum. All six hold 0 before main starts.',
      'บรรทัด 2: int x,y,i,j,k,sum = 0; สร้างกล่อง 6 กล่องไว้นอก main คือ x, y, i, j, k และ sum ทั้งหกกล่องมีค่า 0 ก่อน main เริ่มทำงาน'),
  },
  lineNotes: {
    // Thai notes start with a word: a leading symbol would run into the line number before it.
    8: c('The loop on line 6 has ended: y is the value that made y < 20 false.', 'ลูปบรรทัด 6 จบแล้ว y คือค่าที่ทำให้ y < 20 เป็นเท็จ'),
    9: c('j is never printed.', 'ตัวแปร j ไม่ถูกพิมพ์เลย'),
    12: c('i still holds the value line 8 gave it.', 'ตัวแปร i ยังเก็บค่าที่บรรทัด 8 ให้ไว้'),
    14: c('No new line: the next printf goes on the same line.', 'ไม่ขึ้นบรรทัดใหม่: printf ถัดไปพิมพ์ต่อในบรรทัดเดียวกัน'),
    15: c('sum starts again from 0 for the last loop.', 'ตัวแปร sum เริ่มนับใหม่จาก 0 สำหรับลูปสุดท้าย'),
  },
  // Each is the output of a misreading compiled with MSVC 19.51 (scratch variants, not shipped): i = 18, the y of the
  // loop on line 6's last pass; j added on line 12 instead of i; k <= 11; the for on line 4 read as running lines 5-7
  // (indentation); -1 read as 1; sum = 0 on line 15 missed; lines 12 and 13 swapped; x <= 5; y <= 20.
  forbidden: [
    'SUM = 207 SUM = 55', 'SUM = 268 SUM = 55', 'SUM = 209 SUM = 66', 'SUM = 559 SUM = 55', 'SUM = 210 SUM = 55',
    'SUM = 209 SUM = 264', 'SUM = 189 SUM = 55', 'SUM = 214 SUM = 55', 'SUM = 231 SUM = 55',
  ],
  starter: serializeWorksheet(emptyWorksheet(q6Table)),
  trace: () => import('../traces/posn-2566e-q6.trace.json').then(module => module.default as CompiledTrace),
};
