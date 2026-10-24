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

// Page 2, question 1 (2 points). Tokens exactly as printed. The paper uses a proportional font (4 / 8 / 11 / 14
// spaces measured on the page); shown with 4-space steps (if at 12, x++ at 16), and printf and return keep the
// paper's half step (2 spaces), as in Q2. No compile fixes. Must equal exams/posn-2564-q1.display.txt (test).
// Evidence: MSVC 19.51, 5,055 steps, stdout "SUM = 505\n".
// 101 rounds (y = 0 … 100), 50 steps each: the sheet holds 12, so the worked answer multiplies instead of listing
// rows (no {series}, no {sums}: {sums} lists 500 and 400, the outputs of two traps). x is the last x++ of the round
// (always 5). Its column has no faint formula: 'x++' under the example's 5 would read as 6, the "x never reset" trap.
// int i (C99) lives only inside the for; the replay keeps its box (13 after each inner loop), as SPEC 2.3 says.
const q1Table: TraceTable = {
  round: { line: 5, hl: 'y <= 100', var: 'y' },
  columns: [
    { id: 'y', var: 'y', line: 5, code: 'y', at: 'start', guide: 'y++' },
    { id: 'x', var: 'x', line: 10, code: 'x++;', guide: '' },
    { id: 'sum', var: 'sum', line: 11, code: 'sum = sum + x;', guard: true, guide: 'sum + x' },
  ],
  example: 1, startRows: 4, maxRows: 12,
};

export const posn2564q1: TraceLesson = {
  format: 'trace', id: 'posn-2564-q1', module: 'posn-nested-loops', order: 17, time: 20,
  title: c('POSN 2564 · Question 1: find the output', 'สอวน. 2564 ข้อ 1: หาผลลัพธ์ของโปรแกรม'),
  paper: theory2564, number: 1, points: 2,
  // The paper's own words (Thai original): "1. จงหาผลลัพธ์ของโปรแกรมต่อไปนี้ (2 คะแนน)".
  prompt: c('Find the output of the following program.', 'จงหาผลลัพธ์ของโปรแกรมต่อไปนี้'),
  citation: c('theory2564.pdf · page 2 · question 1', 'theory2564.pdf · หน้า 2 · ข้อ 1'),
  source: c(
    'Question from the POSN camp 1/2564 theory paper (theory2564.pdf, page 2, question 1), shown as printed. The answer and every replayed value come from this C program compiled with Microsoft C 19.51; the hints, working space and replay are our practice aids.',
    'โจทย์จากข้อสอบภาคทฤษฎี สอวน. ค่ายที่ 1/2564 (theory2564.pdf หน้า 2 ข้อ 1) แสดงตามต้นฉบับ คำตอบและทุกค่าในรีเพลย์มาจากการคอมไพล์โปรแกรม C นี้ด้วย Microsoft C 19.51 ส่วนคำใบ้ พื้นที่ทด และรีเพลย์เป็นตัวช่วยฝึกที่เราทำขึ้น',
  ),
  code: [
    '#include <stdio.h>',
    'int x,y,sum;',
    'int main(void) {',
    '    sum = 0;',
    '    for(y = 0; y <= 100 ; y++)',
    '    {',
    '        x = 0;',
    '        for(int i = 0; i <= 12;i++)',
    '            if ((i%3)==0)',
    '                x++;',
    '        sum = sum + x;',
    '    }',
    '  printf("SUM = %d\\n",sum);',
    '  return 0;',
    '}',
  ].join('\n'),
  // "SUM = 505": a word and spaces, so a text keyboard.
  spacing: 'edges-free', answerInput: 'text',
  table: q1Table,
  // The table loop (line 5) needs no entry. The inner for on line 8 is its own loop (its pass count restarts at each
  // int i = 0); the unbraced if on line 9 controls only line 10. conditionProblems() = [] against the trace.
  conditions: [
    { line: 8, hl: 'i <= 12', role: 'loop' },
    { line: 9, hl: '(i%3)==0', role: 'if', then: 10 },
  ],
  copy: {
    workingHelp: c('Optional, like the spare space on the paper. One row for each round of the loop on line 5 (one y): y as the round starts, x after the last x++ of the round, then sum after line 11. This loop has too many rounds to write them all: fill in the first few, spot the pattern, then work out the rest.',
      'ไม่บังคับ เหมือนพื้นที่ว่างในกระดาษข้อสอบ เขียนหนึ่งแถวต่อหนึ่งรอบของลูปในบรรทัด 5 (ค่าของ y หนึ่งค่า) เขียน y ตอนเริ่มรอบ แล้วเขียน x หลัง x++ ครั้งสุดท้ายของรอบ และ sum หลังบรรทัด 11 ลูปนี้มีหลายรอบเกินกว่าจะเขียนครบ ให้เขียนสองสามรอบแรก หาแบบรูป แล้วคิดส่วนที่เหลือ'),
    maxRounds: c('The sheet has room for {n} rounds: enough to see the pattern.', 'กระดาษมีที่สำหรับ {n} รอบ พอให้เห็นแบบรูป'),
  },
  // Step 58 = round 2 (y = 1), line 10, the first x++ (i = 0; step 57 found (i%3)==0 true): x 0 -> 1, since line 7
  // has just reset it. The likely slips are 6 (x carried over from round 1) and 0 (0 not counted as a multiple of 3).
  // Opens with hint 1 (the free replay stops at step 53, round 2's check; hint 1 opens up to step 103, round 3's).
  quiz: [{
    at: 58, var: 'x',
    prompt: c('Round 2 has just started (y is {y}), and line 7 has run. Now i is {i}: line 9 finds (i%3)==0 true, so line 10 runs x++. What will x be?',
      'รอบที่ 2 เพิ่งเริ่ม (y เป็น {y}) และบรรทัด 7 ทำงานไปแล้ว ตอนนี้ i เป็น {i}: บรรทัด 9 พบว่า (i%3)==0 เป็นจริง บรรทัด 10 จึงทำ x++ แล้ว x จะเป็นเท่าไร?'),
    why: c('Line 7 put 0 back in x when this round started, so x++ makes it {before} + 1. And i = {i} does pass line 9: {i}%3 is 0, so 0 counts as a multiple of 3. Line 7 makes every round count x from 0 again.',
      'บรรทัด 7 ใส่ 0 กลับเข้าไปใน x ตอนเริ่มรอบนี้ x++ จึงทำให้ได้ {before} + 1 และ i = {i} ก็ผ่านบรรทัด 9 จริง เพราะ {i}%3 ได้ 0 จึงนับว่าหารด้วย 3 ลงตัว และบรรทัด 7 ทำให้ทุกรอบเริ่มนับ x จาก 0 ใหม่'),
    notYet: c('Not yet. Look at x in the memory boxes: line 7 has just put 0 in it for this round, so the x from round 1 is gone. x++ adds 1 to what the box holds now.',
      'ยังไม่ใช่ ลองดู x ในกล่องความจำ บรรทัด 7 เพิ่งใส่ 0 ให้ x ในรอบนี้ ค่า x จากรอบที่ 1 จึงหายไปแล้ว ส่วน x++ จะบวก 1 ให้ค่าที่อยู่ในกล่องตอนนี้'),
  }],
  hints: [
    { ...c('Trace round 1 (y = 0) slowly. Line 7 sets x to 0. Then the for on line 8 tries i = 0, 1, 2 … 12, and the if on line 9 lets x++ run only when (i%3)==0. Which i pass? Check i = 0 as well: what is 0%3? Then line 11 adds x to sum.',
      '{learner}ลองไล่รอบที่ 1 (เมื่อ y = 0) ช้า ๆ:\nบรรทัด 7 ตั้ง x เป็น 0 แล้ว for ในบรรทัด 8 ลอง i = 0, 1, 2 … 12 และ if ในบรรทัด 9 ให้ x++ ทำงานเฉพาะเมื่อ (i%3)==0\nแล้ว i ค่าไหนผ่านบ้าง?\nอย่าลืมตรวจ i = 0 ด้วย: 0%3 ได้เท่าไร?\nจากนั้นบรรทัด 11 บวก x เข้า sum'),
      math: [
        c('(i%3)==0 holds when i is a multiple of 3: i ÷ 3 leaves no remainder.',
          '(i%3)==0 เป็นจริงเมื่อ i เป็นพหุคูณของ 3 คือ i ÷ 3 ลงตัวไม่มีเศษ'),
        c('0 counts too: 0%3 = 0.',
          '0 ก็นับด้วย เพราะ 0%3 = 0'),
        c('So x counts the multiples of 3 among 0, 1, 2, …, 12, and line 11 adds x to sum.',
          'ดังนั้น x นับจำนวนพหุคูณของ 3 ใน 0, 1, 2, …, 12 แล้วบรรทัด 11 บวก x เข้า sum'),
      ] },
    { ...c('Line 7 puts 0 back in x at the start of every round, so every round adds the same x to sum. No need to write every round: count them instead. y goes 0, 1, 2 … When does y <= 100 become false, so how many rounds are there? Multiply, then write the answer the way printf prints it: the word SUM in capitals, the spaces around =, then the number.',
      'บรรทัด 7 ใส่ 0 กลับเข้าไปใน x ทุกครั้งที่เริ่มรอบใหม่ ทุกรอบจึงบวก x ค่าเดียวกันเข้า sum\nไม่ต้องเขียนครบทุกรอบ\n{learner}ลองนับจำนวนรอบแทน: y เป็น 0, 1, 2 … แล้ว y <= 100 จะเป็นเท็จเมื่อไร จึงมีกี่รอบ?\nคูณกัน แล้วเขียนคำตอบตามที่ printf พิมพ์: คำว่า SUM ตัวพิมพ์ใหญ่ ช่องว่างรอบเครื่องหมาย = แล้วตามด้วยตัวเลข'),
      math: [
        c('Every round starts x at 0, and i = 0, 3, 6, 9, 12 pass the check: x = 5.',
          'ทุกรอบ x เริ่มที่ 0 แล้ว i = 0, 3, 6, 9, 12 ผ่านเงื่อนไข ได้ x = 5'),
        c('y runs {first}, 1, 2, …, {last}: {rounds} rounds, since y <= 100 lets 100 in.',
          'y มีค่า {first}, 1, 2, …, {last} รวม {rounds} รอบ เพราะ y <= 100 ยอมให้ 100 เข้าลูปด้วย'),
        c('Each round adds the same 5: sum = 5 + 5 + … + 5, one 5 per round.',
          'ทุกรอบบวก 5 เท่ากัน: sum = 5 + 5 + … + 5 รอบละหนึ่งตัว'),
        c('sum = 5 × {rounds} = {total}',
          'sum = 5 × {rounds} = {total}'),
        c('printf prints {output}.',
          'printf พิมพ์ {output}'),
      ] },
  ],
  // 5 (the multiples of 3 from 0 to 12) is a fact of the printed code, not the answer; {total} is the answer.
  worked: c(
    'The program prints {output}. y runs {first} … {last}, which is {rounds} rounds: <= lets 100 in. Each round, line 7 puts 0 back in x, then the for on line 8 tries i = 0 … 12, and line 10 runs x++ only when (i%3)==0: for i = 0, 3, 6, 9 and 12. 0 counts too, because 0%3 is 0. So x is 5 at the end of every round, and line 11 adds that same 5 to sum: 5 × {rounds} = {total}. When y becomes {exit}, y <= 100 is false, the loop ends, and printf prints the word SUM, the spaces around = and the number: {output}.',
    'โปรแกรมพิมพ์ {output} ค่า y ไล่จาก {first} ถึง {last} รวม {rounds} รอบ เพราะ <= ยอมให้ 100 ผ่านด้วย ในแต่ละรอบ บรรทัด 7 ใส่ 0 กลับเข้าไปใน x แล้ว for ในบรรทัด 8 ลอง i = 0 … 12 และบรรทัด 10 ทำ x++ เฉพาะเมื่อ (i%3)==0 คือเมื่อ i เป็น 0, 3, 6, 9 และ 12 ค่า 0 ก็นับด้วย เพราะ 0%3 ได้ 0 ตอนจบทุกรอบ x จึงเป็น 5 และบรรทัด 11 บวก 5 นี้เข้า sum ทุกรอบ: 5 × {rounds} = {total} เมื่อ y เป็น {exit} เงื่อนไข y <= 100 เป็นเท็จ ลูปจบ แล้ว printf พิมพ์คำว่า SUM ช่องว่างรอบเครื่องหมาย = และตัวเลข: {output}',
  ),
  habits: [
    c('for(y = 0; y <= 100 ; y++) runs {rounds} rounds: y = {first} … {last}. A loop that starts at 0 and uses <= runs one round more than its last number.',
      'for(y = 0; y <= 100 ; y++) วน {rounds} รอบ: y = {first} … {last} ลูปที่เริ่มจาก 0 และใช้ <= จะวนมากกว่าตัวเลขสุดท้ายหนึ่งรอบ'),
    c('(i%3)==0 is true when i divides by 3, and 0 divides by 3 too: 0%3 is 0. When you list the i that pass line 9, start with i = 0.',
      '(i%3)==0 เป็นจริงเมื่อ i หารด้วย 3 ลงตัว และ 0 ก็หารด้วย 3 ลงตัวเช่นกัน เพราะ 0%3 ได้ 0 เวลาเขียน i ที่ผ่านบรรทัด 9 ให้เริ่มจาก i = 0'),
    c('An if without { } controls only the next statement: line 9 decides only whether x++ runs. The for on line 8 has no { } either, so lines 8 to 10 are one loop, and line 11 runs once per round, after it.',
      'if ที่ไม่มี { } ควบคุมแค่คำสั่งเดียวที่อยู่ถัดไป: บรรทัด 9 ตัดสินแค่ว่า x++ จะทำงานหรือไม่ for ในบรรทัด 8 ก็ไม่มี { } เช่นกัน บรรทัด 8 ถึง 10 จึงเป็นลูปเดียวกัน และบรรทัด 11 ทำงานรอบละครั้งหลังลูปนั้นจบ'),
    c('for(int i = 0; i <= 12;i++) on line 8 makes an i that exists only inside that for loop. The replay keeps its box after the loop only so you can see its last value.',
      'for(int i = 0; i <= 12;i++) ในบรรทัด 8 สร้างตัวแปร i ที่มีอยู่เฉพาะในลูป for นั้น รีเพลย์ยังแสดงกล่อง i หลังลูปจบไว้ให้ดูค่าสุดท้ายเท่านั้น'),
    c('Look for a line that resets a value inside the outer loop (x = 0; on line 7). When every round starts from the same place, every round adds the same amount: work out one round and multiply.',
      'มองหาบรรทัดที่ตั้งค่าใหม่ในลูปนอก (x = 0; ในบรรทัด 7) ถ้าทุกรอบเริ่มจากจุดเดียวกัน ทุกรอบก็จะบวกเท่ากัน หาค่าของรอบเดียวแล้วคูณ'),
    c('Write exactly what is printed: the word SUM in capitals, the spaces around =, and the number.', 'เขียนให้ตรงกับที่พิมพ์ออกมา ทั้งคำว่า SUM ตัวพิมพ์ใหญ่ ช่องว่างรอบเครื่องหมาย = และตัวเลข'),
  ],
  recap: {
    did: c('You answered a real POSN camp 1 question by hand, like the real test, then checked the rounds against the computer’s recorded trace.',
      'ตอบข้อสอบ สอวน. ค่าย 1 ของจริงด้วยมือเหมือนสอบจริง แล้วตรวจรอบต่าง ๆ กับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('Line 7 reset x to 0 every round, and x++ ran for i = 0, 3, 6, 9 and 12, so every round added 5. y ran {first} … {last}: {rounds} rounds, not 100, so sum ended at {total}.',
      'บรรทัด 7 ตั้ง x เป็น 0 ใหม่ทุกรอบ และ x++ ทำงานเมื่อ i เป็น 0, 3, 6, 9 และ 12 ทุกรอบจึงบวก 5 ส่วน y มีค่า {first} … {last} รวม {rounds} รอบ ไม่ใช่ 100 รอบ sum จึงจบที่ {total}'),
    bigIdea: c('With a loop inside a loop, trace one round of the outer loop in full first. If a line resets the count every round, all the rounds are the same: count the rounds and multiply.',
      'เมื่อมีลูปซ้อนอยู่ในลูป ให้ไล่ลูปนอกหนึ่งรอบให้ครบก่อน ถ้ามีบรรทัดที่ตั้งค่าใหม่ทุกรอบ ทุกรอบจะเหมือนกัน นับจำนวนรอบแล้วคูณ'),
    tryAtHome: c('On paper, move x = 0; out of the loop, up to line 4 beside sum = 0;, and trace the first three rounds in a table. How much does each round add now? Ask someone at home to check each row with you.',
      'บนกระดาษ ลองย้าย x = 0; ออกไปไว้บรรทัด 4 ข้าง sum = 0; (นอกลูป) แล้วไล่สามรอบแรกลงตาราง ตอนนี้แต่ละรอบบวกเข้า sum เท่าไร? ชวนคนที่บ้านช่วยตรวจทีละแถว'),
  },
  notePrompt: c('Which i was easiest to miss, and how will you check the first value of a loop next time?',
    'i ค่าไหนที่พลาดง่ายที่สุด และครั้งหน้า{learner}จะตรวจค่าแรกของลูปอย่างไร?'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  narration: {
    // The only decl step is line 2 (int i = 0 on line 8 is an init step).
    decl: c('Line 2: int x,y,sum; makes three boxes outside main: x, y and sum. C sets all three to 0 before main starts.',
      'บรรทัด 2: int x,y,sum; สร้างกล่อง 3 กล่องไว้นอก main คือ x, y และ sum ภาษา C ตั้งค่าทั้งสามกล่องเป็น 0 ก่อน main เริ่มทำงาน'),
  },
  // A line note is added to every step of its line: lines 4 and 7 run once per round or less. No note on lines 8 and 9
  // (28 and 13 steps a round): int i's scope (SPEC 2.3) is an exam habit instead of a note repeated 2,828 times.
  // The Thai notes start with a Thai word, so a note never runs into the variable that ends the sentence before it.
  lineNotes: {
    4: c('This runs once, before the loop: nothing resets sum later.', 'ค่า 0 นี้ใส่ให้ sum ครั้งเดียวก่อนลูปเริ่ม หลังจากนั้นไม่มีบรรทัดไหนตั้ง sum ใหม่'),
    7: c('Every round starts x from 0 again.', 'ทุกรอบ x จะเริ่มนับจาก 0 ใหม่'),
  },
  // Each is the output of a misreading compiled with MSVC 19.51 (scratch variants, not shipped; stdout "SUM = N"):
  //   500 y<100 (100 rounds); 404 i from 1 (0 not counted) or i<12 (12 not counted); 400 both of those with y<100;
  //   25755 x = 0; removed (x never reset). 500 and 400 are also real sums (after rounds 100 and 80), so those two
  //   forbid the whole printed line, not the bare number.
  forbidden: ['SUM = 500', '404', 'SUM = 400', '25755'],
  starter: serializeWorksheet(emptyWorksheet(q1Table)),
  trace: () => import('../traces/posn-2564-q1.trace.json').then(module => module.default as CompiledTrace),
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
  format: 'trace', id: 'posn-2564-q2', module: 'posn-arrays-strings', order: 37, time: 20,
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
    { ...c("Trace one round slowly: x = y%4, then int i = 3 - x, then int n = str[i]-'A', then sum = sum + n. As x goes 0, 1, 2, 3, i goes 3, 2, 1, 0, so str is read from the back. A letter minus 'A' is how far that letter is from A.",
      "{learner}ลองไล่ช้า ๆ ทีละรอบ: x = y%4 แล้ว int i = 3 - x แล้ว int n = str[i]-'A' แล้ว sum = sum + n\nเมื่อ x เป็น 0, 1, 2, 3 ค่า i จะเป็น 3, 2, 1, 0 จึงอ่าน str จากท้ายมาหน้า\nส่วนตัวอักษรลบ 'A' บอกว่าตัวอักษรนั้นห่างจาก A กี่ตัว"),
      math: [
        c('x = y%4 repeats 0, 1, 2, 3, so i = 3 − x goes 3, 2, 1, 0: str is read from the back.',
          'x = y%4 วนซ้ำ 0, 1, 2, 3 ดังนั้น i = 3 − x เป็น 3, 2, 1, 0: อ่าน str จากท้ายมาหน้า'),
        c('A letter minus \'A\' is how far it is from A: \'C\' − \'A\' = 67 − 65 = 2.',
          'ตัวอักษรลบ \'A\' คือระยะห่างจาก A: \'C\' − \'A\' = 67 − 65 = 2'),
        c('y = 0 … 20, and sum adds n in every round.',
          'y = 0 … 20 และ sum บวก n ทุกรอบ'),
      ] },
    { ...c('y%4 repeats 0, 1, 2, 3, so n repeats every 4 rounds too: add up one cycle first. Then count the rounds: y goes 0, 1, 2 … When does y <= 20 become false? Any rounds left after the full cycles start a new cycle.',
      'y%4 วนซ้ำ 0, 1, 2, 3 ค่า n จึงวนซ้ำทุก 4 รอบเช่นกัน\n{learner}ลองบวก n ของหนึ่งชุดก่อน\nแล้วนับรอบ: y เป็น 0, 1, 2 … แล้ว y <= 20 จะเป็นเท็จเมื่อไร?\nรอบที่เหลือหลังครบชุดเต็มแล้วจะเริ่มชุดใหม่'),
      math: [
        c('n for i = 3, 2, 1, 0: \'C\' − \'A\' = 2, \'F\' − \'A\' = 5, \'K\' − \'A\' = 10, \'A\' − \'A\' = 0.',
          'n เมื่อ i = 3, 2, 1, 0: \'C\' − \'A\' = 2, \'F\' − \'A\' = 5, \'K\' − \'A\' = 10, \'A\' − \'A\' = 0'),
        c('One cycle of four rounds adds 2 + 5 + 10 + 0 = 17.',
          'หนึ่งชุดสี่รอบบวก 2 + 5 + 10 + 0 = 17'),
        c('y = {first} … {last} is {rounds} = (5 × 4) + 1 rounds: 5 full cycles, then one more round with i = 3.',
          'y = {first} … {last} คือ {rounds} = (5 × 4) + 1 รอบ: ครบ 5 ชุด แล้วอีกหนึ่งรอบที่ i = 3'),
        c('sum = (5 × 17) + 2 = {total}, and printf prints {output}.',
          'sum = (5 × 17) + 2 = {total} แล้ว printf พิมพ์ {output}'),
      ] },
  ],
  worked: c(
    "The program prints {output}. Each round, x = y%4 finds the place in a cycle of four, i = 3 - x turns it around, and int n = str[i]-'A' is how far the letter in str[i] is from A. Line 11 adds the n of every round into sum: {series} = {total}. y runs {first} … {last}, which is {rounds} rounds, so the last round (y = {last}) starts a new cycle and adds one more n. When y becomes {exit}, y <= 20 is false, the loop ends and printf prints {output}.",
    "โปรแกรมพิมพ์ {output} ในแต่ละรอบ x = y%4 บอกตำแหน่งในชุดละ 4 รอบ i = 3 - x กลับด้านตำแหน่งนั้น และ int n = str[i]-'A' บอกว่าตัวอักษรใน str[i] ห่างจาก A กี่ตัว บรรทัด 11 บวก n ของทุกรอบเข้า sum: {series} = {total} ส่วน y มีค่า {first} … {last} รวม {rounds} รอบ รอบสุดท้าย (y = {last}) จึงเริ่มชุดใหม่และบวก n เพิ่มอีกหนึ่งค่า เมื่อ y เป็น {exit} เงื่อนไข y <= 20 เป็นเท็จ ลูปจบ แล้ว printf พิมพ์ {output}",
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
    3: c('They sit outside main, so x and y start at 0 as well.', 'ตัวแปรเหล่านี้อยู่นอก main ดังนั้น x และ y จึงเริ่มที่ 0 ด้วย'),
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
  format: 'trace', id: 'posn-2564-q6', module: 'posn-loops', order: 9, time: 20,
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
    { ...c('Line 5 is true when x divides by 3 or by 5: || needs only one side. When it is true, line 7 adds 1 to x first, line 8 adds that new x to sum, and then the loop’s own x++ on line 4 adds 1 again. Trace x = 3 and x = 5 by hand: after each one, which x does line 5 check next?',
      'บรรทัด 5 เป็นจริงเมื่อ x หารด้วย 3 ลงตัว หรือหารด้วย 5 ลงตัว เพราะ || ต้องการให้จริงแค่ฝั่งเดียว\nเมื่อเป็นจริง บรรทัด 7 จะบวก 1 ให้ x ก่อน บรรทัด 8 จึงนำ x ค่าใหม่ไปบวกเข้า sum แล้ว x++ ของลูปเองในบรรทัด 4 ก็บวก 1 อีกครั้ง\n{learner}ลองไล่ x = 3 และ x = 5 ด้วยมือ: หลังแต่ละค่า บรรทัด 5 จะตรวจ x ค่าไหนต่อ?'),
      math: [
        c('|| needs one side only: x%3 == 0 or x%5 == 0.',
          '|| ขอแค่ฝั่งเดียว: x%3 == 0 หรือ x%5 == 0'),
        c('A pass that is true adds x + 1, and the next x checked is x + 2.',
          'การวนที่เป็นจริงจะบวก x + 1 และ x ถัดไปที่ถูกตรวจคือ x + 2'),
        c('The passes repeat every 15 numbers (3 × 5): each block of 15 holds the same five passes.',
          'การวนที่ผ่านจะซ้ำทุก 15 จำนวน (3 × 5): ทุกช่วง 15 จำนวนมีการวนที่ผ่านห้าครั้งแบบเดิม'),
      ] },
    { ...c('Each time line 5 is true for some x, line 8 adds x + 1, and the next x that line 5 checks is x + 2: the number right after it is never checked, even when it divides by 3 or 5. List the x that line 5 really checks and passes, add 1 to each, and add them up. Then write the answer the way printf prints it: the word sum, the spaces around =, then the number.',
      'ทุกครั้งที่บรรทัด 5 เป็นจริงสำหรับ x ค่าหนึ่ง บรรทัด 8 จะบวก x + 1 และ x ค่าถัดไปที่บรรทัด 5 ตรวจคือ x + 2\nตัวเลขที่อยู่ถัดจากค่านั้นจึงไม่ถูกตรวจเลย แม้จะหารด้วย 3 หรือ 5 ลงตัว\n{learner}ลองเขียน x ที่บรรทัด 5 ตรวจจริงและผ่าน บวก 1 ให้แต่ละค่า แล้วบวกทั้งหมดเข้าด้วยกัน\nจากนั้นเขียนคำตอบตามที่ printf พิมพ์: คำว่า sum ช่องว่างรอบเครื่องหมาย = แล้วตามด้วยตัวเลข'),
      math: [
        c('x that pass line 5: {first}, 5, 9, 12, 15, 18, …, {last} ({rounds} of them).',
          'x ที่ผ่านบรรทัด 5: {first}, 5, 9, 12, 15, 18, …, {last} (รวม {rounds} ค่า)'),
        c('Shortcut: x = 3, 5, 9, 12, 15 add 4 + 6 + 10 + 13 + 16 = 49, and each next block of 15 adds 5 × 15 = 75 more.',
          'ทางลัด: x = 3, 5, 9, 12, 15 บวก 4 + 6 + 10 + 13 + 16 = 49 และทุกช่วง 15 ถัดไปบวกเพิ่มอีก 5 × 15 = 75'),
        c('Six blocks (x up to 90): (6 × 49) + (75 × (0 + 1 + 2 + 3 + 4 + 5)) = 294 + 1125 = 1419',
          'หกช่วง (x ถึง 90): (6 × 49) + (75 × (0 + 1 + 2 + 3 + 4 + 5)) = 294 + 1125 = 1419'),
        c('Then x = 93, 95, 99 add 94 + 96 + 100 = 290: 1419 + 290 = 1709',
          'จากนั้น x = 93, 95, 99 บวก 94 + 96 + 100 = 290: 1419 + 290 = 1709'),
        c('Each adds x + 1: sum = {series} = {total}',
          'แต่ละค่าบวก x + 1: sum = {series} = {total}'),
        c('printf prints {output}.',
          'printf พิมพ์ {output}'),
      ] },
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

// Page 5 (bottom), question 7 (3 points). Tokens exactly as printed; the page's text layer and image agree on the
// indentation: for 2, if 5, { 5, body 8, inner if body 11, } 5, return 2. It is Q6's loop and if with ch in place of
// sum: line 9 keeps ch from 0 to 23, and line 11 prints the letter 'A'+ch and a space when the x that line 7 made
// divides by 5. No printed line numbers, so the code counts from 1. Must equal exams/posn-2564-q7.display.txt (test).
// Evidence: MSVC 19.51, 343 steps, stdout "U S T X G Q F " (seven letters, each followed by a space; no newline).
// Rows (E3 event rows): one row for each pass of the for on line 4 in which the if on line 5 is TRUE: 33 rows, the
// same x as Q6 (3, 5, 9, 12 … 99). Lines 7-9 run in every row, so no column is sparse; line 11 prints in 7 rows. The
// for's FALSE check (x = 101) is {exit} and where an extra row stops. E8: the body x++ on line 7 is an 'update' step.
// ch's values lead to the letters, so the ch column after line 9 is the guard. {series}, {total} and {sums} are not
// used: the answer is the letters, not a sum.
const q7Table: TraceTable = {
  round: { line: 4, hl: 'x<=100', var: 'x' },
  rowsWhen: [{ line: 5, hl: '((x%3)==0)||((x%5)==0)' }],
  columns: [
    { id: 'x', var: 'x', line: 5, code: 'x', at: 'start', guide: '' },
    { id: 'x7', var: 'x', line: 7, code: 'x++;', guide: 'x + 1' },
    { id: 'ch8', var: 'ch', line: 8, code: 'ch = ch+x;', guide: 'ch + x' },
    { id: 'ch', var: 'ch', line: 9, code: 'ch = ch%24;', guard: true, guide: 'ch % 24' },
  ],
  // 33 rows; spare rows so a (wrong) extra row pauses the replay as "extra".
  example: 1, startRows: 4, maxRows: 40,
};

export const posn2564q7: TraceLesson = {
  format: 'trace', id: 'posn-2564-q7', module: 'posn-loops', order: 15, time: 20,
  title: c('POSN 2564 · Question 7: find the output', 'สอวน. 2564 ข้อ 7: หาผลลัพธ์ของโปรแกรม'),
  paper: theory2564, number: 7, points: 3,
  // The paper's own words (Thai original): "7. จงหาผลลัพธ์ของโปรแกรมต่อไปนี้ (3 คะแนน)".
  prompt: c('Find the output of the following program.', 'จงหาผลลัพธ์ของโปรแกรมต่อไปนี้'),
  citation: c('theory2564.pdf · page 5 · question 7', 'theory2564.pdf · หน้า 5 · ข้อ 7'),
  source: c(
    'Question from the POSN camp 1/2564 theory paper (theory2564.pdf, page 5, question 7), shown as printed. The answer and every replayed value come from this C program compiled with Microsoft C 19.51; the hints, working space and replay are our practice aids.',
    'โจทย์จากข้อสอบภาคทฤษฎี สอวน. ค่ายที่ 1/2564 (theory2564.pdf หน้า 5 ข้อ 7) แสดงตามต้นฉบับ คำตอบและทุกค่าในรีเพลย์มาจากการคอมไพล์โปรแกรม C นี้ด้วย Microsoft C 19.51 ส่วนคำใบ้ พื้นที่ทด และรีเพลย์เป็นตัวช่วยฝึกที่เราทำขึ้น',
  ),
  code: [
    '#include <stdio.h>',
    'int x,y,ch = 0;',
    'int main(void) {',
    '  for(x=1;x<=100;x++)',
    '     if(((x%3)==0)||((x%5)==0))',
    '     {',
    '        x++;',
    '        ch = ch+x;',
    '        ch = ch%24;',
    '        if ((x%5)==0)',
    '           printf("%c ",\'A\'+ch);',
    '     }',
    '  return 0;',
    '}',
  ].join('\n'),
  // Letters with spaces, so a text keyboard. No \n is printed; the marking reads lines, and the space after the last
  // letter is at the line's edge, so it does not count.
  spacing: 'edges-free', answerInput: 'text',
  table: q7Table,
  // The row check (line 5) is an if whose then-lines are its { } block, lines 7-11; the if on line 10 runs line 11.
  // The for on line 4 holds the rows (no entry). conditionProblems() = [] against the trace.
  conditions: [
    { line: 5, hl: '((x%3)==0)||((x%5)==0)', role: 'if', then: [7, 11] },
    { line: 10, hl: '(x%5)==0', role: 'if', then: 11 },
  ],
  copy: {
    workingHelp: c('Optional, like the spare space on the paper. Write one row for each pass of the loop where line 5 is true, in order: the x that line 5 checked, then x after line 7, then ch after line 8 and after line 9.',
      'ไม่บังคับ เหมือนพื้นที่ว่างในกระดาษข้อสอบ เขียนหนึ่งแถวต่อการวนลูปหนึ่งครั้ง เฉพาะครั้งที่บรรทัด 5 เป็นจริง เรียงตามลำดับ: x ที่บรรทัด 5 ตรวจ แล้ว x หลังบรรทัด 7 จากนั้น ch หลังบรรทัด 8 และหลังบรรทัด 9'),
    diffExtra: c('Your paper has a row the computer never makes (row {round}). Look again at x<=100 on line {line}, and at which x line 5 really checks after each row.',
      'ในกระดาษมีแถวที่คอมพิวเตอร์ไม่ได้ทำ (แถวที่ {round}) ลองดู x<=100 ในบรรทัด {line} อีกครั้ง และดูว่าหลังแต่ละแถว บรรทัด 5 ตรวจ x ค่าไหนจริง ๆ'),
  },
  // Step 18 = line 8 in row 2 (x = 5 passed line 5; line 7 has just made x 6): ch 4 -> 10, so ch adds the NEW x. The
  // free replay stops at step 16 (row 2's TRUE check), hint 1 at step 29 (row 3's check), so the stop opens with hint 1
  // or a paper replay.
  quiz: [{
    at: 18, var: 'ch',
    prompt: c('Line 7 has just made x {x}. Now line 8 runs, ch = ch+x, and ch holds {before}. What will ch be?',
      'บรรทัด 7 เพิ่งทำให้ x เป็น {x} ตอนนี้บรรทัด 8 ทำงาน คือ ch = ch+x และ ch มีค่า {before} แล้ว ch จะเป็นเท่าไร?'),
    why: c('Line 8 adds the x that line 7 has just made, not the x that line 5 checked: {before} + {x}.',
      'บรรทัด 8 บวก x ค่าที่บรรทัด 7 เพิ่งทำให้ ไม่ใช่ x ค่าที่บรรทัด 5 ตรวจ: {before} + {x}'),
    notYet: c('Not yet. Look at x in the memory boxes: line 7 has already added 1 to it, and line 8 adds that new x to ch.',
      'ยังไม่ใช่ ลองดู x ในกล่องความจำ บรรทัด 7 บวก 1 ให้ x ไปแล้ว และบรรทัด 8 นำ x ค่าใหม่นั้นไปบวกเข้า ch'),
  }],
  hints: [
    { ...c('Line 5 is true when x divides by 3 or by 5. When it is true, line 7 adds 1 to x first, line 8 adds that new x to ch, line 9 keeps only the remainder after dividing by 24, and line 10 checks the new x: only when it divides by 5 does line 11 print. Then the loop’s own x++ on line 4 adds 1 again. Trace x = 3, 5 and 9 by hand: which x does line 5 check next each time, and does line 11 print?',
      'บรรทัด 5 เป็นจริงเมื่อ x หารด้วย 3 ลงตัวหรือหารด้วย 5 ลงตัว\nเมื่อเป็นจริง บรรทัด 7 บวก 1 ให้ x ก่อน บรรทัด 8 นำ x ค่าใหม่นั้นไปบวกเข้า ch บรรทัด 9 เก็บไว้แค่เศษจากการหารด้วย 24 และบรรทัด 10 ตรวจ x ค่าใหม่\nบรรทัด 11 จะพิมพ์ก็ต่อเมื่อ x ค่าใหม่หารด้วย 5 ลงตัว\nจากนั้น x++ ของลูปเองในบรรทัด 4 ก็บวก 1 อีกครั้ง\n{learner}ลองไล่ x = 3, 5 และ 9 ด้วยมือ: แต่ละครั้งบรรทัด 5 จะตรวจ x ค่าไหนต่อ และบรรทัด 11 พิมพ์หรือไม่?'),
      math: [
        c('The same passes as question 6: each x that passes adds x + 1.',
          'การวนแบบเดียวกับข้อ 6: x ทุกค่าที่ผ่านจะบวก x + 1'),
        c('ch = (ch + x) % 24 keeps ch from 0 to 23.',
          'ch = (ch + x) % 24 ทำให้ ch อยู่ระหว่าง 0 ถึง 23'),
        c('When the new x%5 == 0, line 11 prints \'A\' + ch.',
          'เมื่อ x ค่าใหม่ทำให้ x%5 == 0 บรรทัด 11 จะพิมพ์ \'A\' + ch'),
      ] },
    { ...c('This is the loop of question 6: line 5 passes the same x, and line 7 makes each one 1 bigger. Keep a running ch: add each new x, then keep the remainder after dividing by 24. Only in a row whose new x divides by 5, write the letter: \'A\' + ch, so ch = 0 gives \'A\', 1 gives \'B\', and so on. Each letter is followed by a space.',
      'ข้อนี้ใช้ลูปเดียวกับข้อ 6: บรรทัด 5 ให้ x ผ่านค่าเดิมทุกค่า และบรรทัด 7 ทำให้แต่ละค่ามากขึ้น 1\nไล่ ch ไปเรื่อย ๆ: บวก x ค่าใหม่แต่ละค่า แล้วเก็บเศษจากการหารด้วย 24\nเฉพาะแถวที่ x ค่าใหม่หารด้วย 5 ลงตัวจึงเขียนตัวอักษร คือ \'A\' + ch ดังนั้น ch = 0 ได้ \'A\' และ 1 ได้ \'B\' ไปเรื่อย ๆ\n{learner}อย่าลืมว่าหลังตัวอักษรแต่ละตัวมีช่องว่าง'),
      math: [
        // Every pass's ch, filled from the run (Relief's 11:42 P3); the lists below are pinned to the trace in
        // math-hints.test.ts.
        c('ch after each of the {rounds} passes where line 5 is true, line 9 keeping the remainder after dividing by 24: {sums}',
          'ค่าของ ch หลังการวน {rounds} ครั้งที่บรรทัด 5 เป็นจริง โดยบรรทัด 9 เก็บเศษจากการหารด้วย 24: {sums}'),
        c('The new x that divide by 5: 10, 25, 40, 55, 70, 85, 100.',
          'x ค่าใหม่ที่หารด้วย 5 ลงตัว: 10, 25, 40, 55, 70, 85, 100'),
        c('ch at those passes: 20, 18, 19, 23, 6, 16, 5.',
          'ค่าของ ch ในการวนเหล่านั้น: 20, 18, 19, 23, 6, 16, 5'),
        c('\'A\' + 20 = \'U\', \'A\' + 18 = \'S\', \'A\' + 19 = \'T\', \'A\' + 23 = \'X\', \'A\' + 6 = \'G\', \'A\' + 16 = \'Q\', \'A\' + 5 = \'F\'',
          '\'A\' + 20 = \'U\', \'A\' + 18 = \'S\', \'A\' + 19 = \'T\', \'A\' + 23 = \'X\', \'A\' + 6 = \'G\', \'A\' + 16 = \'Q\', \'A\' + 5 = \'F\''),
        c('printf prints {output}.',
          'printf พิมพ์ {output}'),
      ] },
  ],
  worked: c(
    'The program prints {output}. It is the loop of question 6: line 5 is true {rounds} times, from x = {first} up to x = {last}. Each time, line 7 moves x on by 1 and the loop’s own x++ moves it on again, so the number after each x that passes is never checked. Line 8 adds the new x to ch, and line 9 keeps the remainder after dividing by 24, so ch stays from 0 to 23. Line 10 checks the new x: only when it divides by 5 does line 11 print the letter \'A\'+ch and a space. When x becomes {exit}, x<=100 is false and the loop ends, with no new line after the last letter.',
    'โปรแกรมพิมพ์ {output} ข้อนี้ใช้ลูปเดียวกับข้อ 6: บรรทัด 5 เป็นจริง {rounds} ครั้ง ตั้งแต่ x = {first} จนถึง x = {last} ทุกครั้งบรรทัด 7 เลื่อน x ไป 1 แล้ว x++ ของลูปเองก็เลื่อนไปอีก 1 ตัวเลขที่อยู่ถัดจาก x ที่ผ่านจึงไม่ถูกตรวจเลย บรรทัด 8 นำ x ค่าใหม่ไปบวกเข้า ch และบรรทัด 9 เก็บเศษจากการหารด้วย 24 ไว้ ch จึงอยู่ระหว่าง 0 ถึง 23 เสมอ บรรทัด 10 ตรวจ x ค่าใหม่ บรรทัด 11 จะพิมพ์ตัวอักษร \'A\'+ch ตามด้วยช่องว่างก็ต่อเมื่อ x ค่าใหม่หารด้วย 5 ลงตัว เมื่อ x เป็น {exit} เงื่อนไข x<=100 เป็นเท็จ ลูปจบ และไม่ขึ้นบรรทัดใหม่หลังตัวอักษรตัวสุดท้าย',
  ),
  habits: [
    c('int x,y,ch = 0; sits outside main, so x, y and ch all start at 0: C sets variables outside functions to 0. y is never used.',
      'int x,y,ch = 0; อยู่นอก main ตัวแปร x, y และ ch จึงเริ่มที่ 0 ทั้งหมด เพราะภาษา C ตั้งค่าตัวแปรที่อยู่นอกฟังก์ชันเป็น 0 ส่วน y ไม่ได้ถูกใช้เลย'),
    c('ch%24 is the remainder after dividing by 24, from 0 to 23. Keep ch small after every row, then the next row adds to that remainder.',
      'ch%24 คือเศษจากการหารด้วย 24 มีค่าตั้งแต่ 0 ถึง 23 ทำให้ ch มีค่าน้อยหลังจบทุกแถว แล้วแถวถัดไปจึงบวกต่อจากเศษนั้น'),
    c('%c prints the character whose code is the number given: \'A\'+2 is \'C\'. So \'A\'+ch turns ch = 0 to 23 into a letter.',
      '%c พิมพ์ตัวอักขระที่มีรหัสเท่ากับตัวเลขที่ให้ไป เช่น \'A\'+2 คือ \'C\' ดังนั้น \'A\'+ch จะเปลี่ยน ch ที่มีค่า 0 ถึง 23 ให้เป็นตัวอักษร'),
    c('Line 10 checks x after line 7 has changed it, so a row prints when the NEW x divides by 5.',
      'บรรทัด 10 ตรวจ x หลังจากบรรทัด 7 เปลี่ยนค่าไปแล้ว แถวที่พิมพ์จึงเป็นแถวที่ x ค่าใหม่หารด้วย 5 ลงตัว'),
    c('Write exactly what is printed: each letter is followed by a space, and the format has no \\n.',
      'เขียนให้ตรงกับที่พิมพ์ออกมา: หลังตัวอักษรแต่ละตัวมีช่องว่าง และรูปแบบข้อความไม่มี \\n'),
  ],
  recap: {
    did: c('You answered a real POSN camp 1 question by hand, like the real test, then checked each time line 5 was true against the computer’s recorded trace.',
      'ตอบข้อสอบ สอวน. ค่าย 1 ของจริงด้วยมือเหมือนสอบจริง แล้วตรวจทุกครั้งที่บรรทัด 5 เป็นจริงกับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('Line 5 was true {rounds} times, from x = {first} up to x = {last}. ch added each new x and kept the remainder after dividing by 24, and line 11 printed a letter only in the rows whose new x divides by 5.',
      'บรรทัด 5 เป็นจริง {rounds} ครั้ง ตั้งแต่ x = {first} จนถึง x = {last} และทุกครั้ง ch บวก x ค่าใหม่แล้วเก็บเศษจากการหารด้วย 24 ไว้ บรรทัด 11 พิมพ์ตัวอักษรเฉพาะแถวที่ x ค่าใหม่หารด้วย 5 ลงตัว'),
    bigIdea: c('A remainder keeps a running total inside a range, and a check after a change looks at the changed value. Follow the order of the lines exactly.',
      'การเก็บเศษช่วยให้ผลรวมที่สะสมอยู่ในช่วงที่กำหนด และการตรวจหลังจากเปลี่ยนค่าจะดูค่าที่เปลี่ยนแล้ว ไล่โค้ดตามลำดับบรรทัดให้ตรงเป๊ะ'),
    // With %26 the first rows keep the same ch (it stays below 24 there): ask for the row where it first differs.
    tryAtHome: c('On paper, change ch%24 to ch%26 and trace the rows again until ch first comes out different. Which row is that, and which printed letter is the first to change? Ask someone at home to check each row with you.',
      'บนกระดาษ ลองเปลี่ยน ch%24 เป็น ch%26 แล้วไล่ทีละแถวจนกว่า ch จะได้ค่าต่างจากเดิมเป็นครั้งแรก นั่นคือแถวไหน และตัวอักษรที่พิมพ์ตัวไหนเปลี่ยนเป็นตัวแรก? ชวนคนที่บ้านช่วยตรวจทีละแถว'),
  },
  notePrompt: c('In which rows did line 11 print, and how did ch%24 change the letters?',
    'บรรทัด 11 พิมพ์ในแถวไหนบ้าง และ ch%24 ทำให้ตัวอักษรเปลี่ยนไปอย่างไร? {learner}ลองจดไว้'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  narration: {
    // The only decl step is line 2 (x=1 on line 4 is an init step).
    decl: c('Line 2: int x,y,ch = 0; makes three boxes outside main: x, y and ch. All three hold 0 before main starts; y is never used.',
      'บรรทัด 2: int x,y,ch = 0; สร้างกล่อง 3 กล่องไว้นอก main คือ x, y และ ch ทั้งสามกล่องมีค่า 0 ก่อน main เริ่มทำงาน ส่วน y ไม่ได้ถูกใช้เลย'),
  },
  // Line 7 has no note: E8 narration already adds "the loop's own x++ on line 4 still runs" after the body x++.
  lineNotes: {
    // Thai notes start with a word: a leading symbol would run into the line number before it.
    5: c('|| needs only one side to be true.', 'เครื่องหมาย || ต้องการให้จริงแค่ฝั่งเดียว'),
    8: c('Line 7 has just changed x, so ch adds the new x.', 'บรรทัด 7 เพิ่งเปลี่ยน x ไป ch จึงบวก x ค่าใหม่'),
    9: c('The remainder after dividing by 24: from 0 to 23.', 'เศษจากการหารด้วย 24 มีค่าตั้งแต่ 0 ถึง 23'),
    10: c('This checks the x that line 7 made.', 'บรรทัดนี้ตรวจ x ค่าที่บรรทัด 7 ทำให้'),
    11: c('A letter and a space; no new line.', 'ตัวอักษรหนึ่งตัวกับช่องว่าง ไม่ขึ้นบรรทัดใหม่'),
  },
  // Each is the output of a misreading compiled with MSVC 19.51 (scratch variants, not shipped): the body x++ ignored
  // (every multiple checked, line 10 on the old x); x+1 added but every x still visited; ch added before x++ (lines 7
  // and 8 swapped); line 10 read as checking the x that line 5 checked; a letter in every row (line 10 ignored); the if
  // read as covering only x++ (the rest runs every pass); and %26 in place of %24. || read as && prints nothing.
  forbidden: [
    'I J M C A J F A P R J G O D G U G P L S', 'D K C D N I M', 'R K G F H M U', 'K B R F D M Q W I L D D B',
    'E K U J B U R S W F P D T O M N Q X J W O I G H L S D Q I D B B F', 'O D W X G T O', 'U K X H O S T',
  ],
  starter: serializeWorksheet(emptyWorksheet(q7Table)),
  trace: () => import('../traces/posn-2564-q7.trace.json').then(module => module.default as CompiledTrace),
};

/** Q3 and Q4 declare ch with no type (line 3): shown as printed, compiled as int ch = 'A'; and said so. */
const untypedSource = (page: number, question: number): Copy => c(
  `Question from the POSN camp 1/2564 theory paper (theory2564.pdf, page ${page}, question ${question}), shown as printed. Line 3 declares ch with no type: that is pre-standard C, where int is assumed, so the program we compiled says int ch = 'A'; and nothing more changes. The answer and every replayed value come from that C program compiled with Microsoft C 19.51; the hints, working space and replay are our practice aids.`,
  `โจทย์จากข้อสอบภาคทฤษฎี สอวน. ค่ายที่ 1/2564 (theory2564.pdf หน้า ${page} ข้อ ${question}) แสดงตามต้นฉบับ บรรทัด 3 ประกาศ ch โดยไม่ระบุชนิด ซึ่งเป็นภาษา C แบบเก่าที่ถือว่าเป็น int โปรแกรมที่เราคอมไพล์จึงเขียนว่า int ch = 'A'; โดยไม่เปลี่ยนส่วนอื่น คำตอบและทุกค่าในรีเพลย์มาจากการคอมไพล์โปรแกรม C นั้นด้วย Microsoft C 19.51 ส่วนคำใบ้ พื้นที่ทด และรีเพลย์เป็นตัวช่วยฝึกที่เราทำขึ้น`,
);
const untypedNote = c('ch has no type here: old C makes it an int, so ch holds 65, the code of \'A\'.', 'ตัวแปร ch ไม่ได้ระบุชนิด ภาษา C แบบเก่าจึงถือว่าเป็น int และ ch เก็บ 65 ซึ่งคือรหัสของ \'A\'');
const untypedHabit = c('ch = \'A\'; with no type is old C: the compiler takes it as int ch = \'A\';, so ch holds the number 65.',
  'ch = \'A\'; ที่ไม่ระบุชนิดเป็นภาษา C แบบเก่า คอมไพเลอร์ถือว่าเป็น int ch = \'A\'; ch จึงเก็บตัวเลข 65');

// ---- Question 3 --------------------------------------------------------------------------------------------------
// Page 3, question 3 (5 points). Tokens exactly as printed; the proportional font is shown with 4-space steps and the
// paper's half step for return (2 spaces), as in Q1 and Q2. Line 3 declares ch with no type (pre-standard C: int is
// assumed; MSVC accepts the printed code without a warning at /W3): the clean program says int ch = 'A';, and the
// lesson says so (source, line note, habit). Must equal exams/posn-2564-q3.display.txt (test).
// Evidence: MSVC 19.51, 89 steps, stdout "B C D E \nC D E F \nD E F G \nE F G H \nF G H I \n".
// Rows (E13 bands) = the 20 rounds of the inner for (line 7), one printed letter each, grouped by y (the outer for on
// line 5) in the computer's table only. The 'out' column (E16) holds the letter line 9 prints, so a wrong or blank one
// stops the paper replay before it prints. (A row per printed line would give its first line away as the example.)
// No quiz stop: the only values a round writes are the loop counters.
const q3Table: TraceTable = {
  round: { line: 7, hl: 'x<5', var: 'x' },
  outer: { line: 5, hl: 'y<=4', var: 'y' },
  columns: [
    { id: 'y', var: 'y', line: 5, code: 'y', at: 'start', guide: '' },
    { id: 'x', var: 'x', line: 7, code: 'x', at: 'start', guide: '' },
    // No faint formula: the letters are the point of the question.
    { id: 'letter', var: '', line: 9, code: 'printf("%c ",ch+x+y);', at: 'out', guard: true, guide: '' },
  ],
  // 20 rows; spare rows so a (wrong) extra row pauses the replay as "extra".
  example: 1, startRows: 4, maxRows: 24,
};

export const posn2564q3: TraceLesson = {
  format: 'trace', id: 'posn-2564-q3', module: 'posn-nested-loops', order: 18, time: 15,
  title: c('POSN 2564 · Question 3: find the output', 'สอวน. 2564 ข้อ 3: หาผลลัพธ์ของโปรแกรม'),
  paper: theory2564, number: 3, points: 5,
  // The paper's own words (Thai original): "3. จงหาผลลัพธ์ของโปรแกรมต่อไปนี้ (5 คะแนน)".
  prompt: c('Find the output of the following program.', 'จงหาผลลัพธ์ของโปรแกรมต่อไปนี้'),
  citation: c('theory2564.pdf · page 3 · question 3', 'theory2564.pdf · หน้า 3 · ข้อ 3'),
  source: untypedSource(3, 3),
  code: [
    '#include <stdio.h>',
    'int x,y;',
    "ch = 'A';",
    'int main(void) {',
    '    for(y=0;y<=4;y++)',
    '    {',
    '        for(x=1;x<5;x++)',
    '        {',
    '            printf("%c ",ch+x+y);',
    '        }',
    '        printf("\\n");',
    '    }',
    '  return 0;',
    '}',
  ].join('\n'),
  // Letters and spaces: a text keyboard. The space after each letter ends every line, and spaces at a line's end never count.
  spacing: 'edges-free', answerInput: 'text',
  table: q3Table,
  // The table's loop is the inner for (line 7); the outer for on line 5 makes the bands.
  conditions: [{ line: 5, hl: 'y<=4', role: 'loop' }],
  copy: {
    workingHelp: c('Optional, like the spare space on the paper. One row for each round of the loop on line 7, which prints one letter: y and x as the round starts, then the letter line 9 prints (leave out the spaces and new lines).',
      'ไม่บังคับ เหมือนพื้นที่ว่างในกระดาษข้อสอบ เขียนหนึ่งแถวต่อหนึ่งรอบของลูปในบรรทัด 7 ซึ่งพิมพ์ตัวอักษรหนึ่งตัว: ค่า y และ x ตอนเริ่มรอบ แล้วตามด้วยตัวอักษรที่บรรทัด 9 พิมพ์ (ไม่ต้องเขียนช่องว่างและการขึ้นบรรทัดใหม่)'),
    workingCaption: c('Working space: one row for each round of the loop on line 7', 'พื้นที่ทด: หนึ่งแถวต่อหนึ่งรอบของลูปในบรรทัด 7'),
  },
  quiz: [],
  hints: [
    { ...c('Line 3 makes ch an int that holds 65, the code of \'A\', and %c prints ch+x+y as the letter with that code: ch+1+0 is \'B\'. The inner for runs for x = 1 to 4, so each line of output has four letters; the outer for runs for y = 0 to 4, so there are five lines.',
      'บรรทัด 3 ทำให้ ch เป็น int ที่เก็บ 65 ซึ่งคือรหัสของ \'A\' และ %c พิมพ์ ch+x+y เป็นตัวอักษร เช่น ch+1+0 คือ \'B\'\nลูป for ด้านในวนเมื่อ x = 1 ถึง 4 ผลลัพธ์แต่ละบรรทัดจึงมี 4 ตัวอักษร\nส่วนลูปด้านนอกวนเมื่อ y = 0 ถึง 4 จึงได้ 5 บรรทัด'),
      math: [
        c('ch holds 65, the code of \'A\': ch = \'A\' = 65.',
          'ch เก็บ 65 ซึ่งเป็นรหัสของ \'A\': ch = \'A\' = 65'),
        c('Capital letters’ codes are in order: \'A\' + 1 = \'B\', \'A\' + 2 = \'C\', …',
          'รหัสของตัวพิมพ์ใหญ่เรียงตามลำดับ: \'A\' + 1 = \'B\', \'A\' + 2 = \'C\', …'),
        c('%c prints the letter whose code is ch+x+y: x = 1 to 4 along a line, and y = 0 to 4, one line each.',
          '%c พิมพ์ตัวอักษรที่มีรหัส ch+x+y โดย x = 1 ถึง 4 ในแต่ละบรรทัด และ y = 0 ถึง 4 บรรทัดละค่า'),
      ] },
    { ...c('Within a line, x goes up by 1, so each letter is the one after the letter before. From one line to the next, y goes up by 1, so each line starts one letter later. printf("\\n") on line 11 ends each line.',
      'ภายในบรรทัดเดียว x เพิ่มทีละ 1 ตัวอักษรแต่ละตัวจึงเป็นตัวถัดจากตัวก่อนหน้า\nและจากบรรทัดหนึ่งไปอีกบรรทัด y เพิ่มทีละ 1 แต่ละบรรทัดจึงเริ่มช้ากว่าเดิมหนึ่งตัวอักษร\nส่วน printf("\\n") ในบรรทัด 11 ขึ้นบรรทัดใหม่ทุกครั้ง'),
      math: [
        c('The first letter of line y is \'A\' + 1 + y: y = 0 gives \'A\' + 1 + 0 = \'B\', y = 4 gives \'A\' + 1 + 4 = \'F\'.',
          'ตัวแรกของบรรทัด y คือ \'A\' + 1 + y: y = 0 ได้ \'A\' + 1 + 0 = \'B\' และ y = 4 ได้ \'A\' + 1 + 4 = \'F\''),
        c('Along a line, x goes 1, 2, 3, 4: each letter is one after the one before, followed by a space.',
          'ในหนึ่งบรรทัด x เป็น 1, 2, 3, 4 แต่ละตัวจึงถัดจากตัวก่อนหน้าหนึ่งตัว และตามด้วยช่องว่าง'),
        c('printf prints {bands} lines of {perBand} letters: {output}.',
          'printf พิมพ์ {bands} บรรทัด บรรทัดละ {perBand} ตัว: {output}'),
      ] },
  ],
  // Multi-line: the output is shown under the worked answer as printed.
  worked: c(
    'ch is an int holding 65, the code of \'A\'. Line 9 prints the letter ch+x+y for x = 1 to 4, each with a space after it, and line 11 ends the line; this happens for every y from 0 to 4, so the program prints {bands} lines, each starting one letter later than the line before.',
    'ch เป็น int ที่เก็บ 65 ซึ่งคือรหัสของ \'A\' บรรทัด 9 พิมพ์ตัวอักษร ch+x+y เมื่อ x = 1 ถึง 4 ตามด้วยช่องว่างทุกตัว แล้วบรรทัด 11 ขึ้นบรรทัดใหม่ ทำแบบนี้กับ y ทุกค่าตั้งแต่ 0 ถึง 4 โปรแกรมจึงพิมพ์ {bands} บรรทัด แต่ละบรรทัดเริ่มช้ากว่าบรรทัดก่อนหน้าหนึ่งตัวอักษร',
  ),
  habits: [
    untypedHabit,
    c('%c prints a number as the letter with that code: 66 prints B.', '%c พิมพ์ตัวเลขเป็นตัวอักษรที่มีรหัสนั้น เช่น 66 พิมพ์เป็น B'),
    c('In a grid, the outer loop makes the lines and the inner loop makes the letters of one line: count the rounds of both.',
      'ในตาราง ลูปด้านนอกสร้างบรรทัด ส่วนลูปด้านในสร้างตัวอักษรในบรรทัดเดียว นับจำนวนรอบของทั้งสองลูป'),
    c('x<5 from x = 1 gives four letters, not five.', 'x<5 ที่เริ่มจาก x = 1 ได้ 4 ตัวอักษร ไม่ใช่ 5'),
  ],
  recap: {
    did: c('You traced a nested loop that prints a grid of letters, then checked each line against the computer’s recorded trace.',
      'ไล่ลูปซ้อนที่พิมพ์ตารางตัวอักษร แล้วตรวจแต่ละบรรทัดกับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('The program printed {bands} lines of four letters, each line starting one letter later than the one before.',
      'โปรแกรมพิมพ์ {bands} บรรทัด บรรทัดละ 4 ตัวอักษร แต่ละบรรทัดเริ่มช้ากว่าบรรทัดก่อนหน้าหนึ่งตัวอักษร'),
    bigIdea: c('In a grid, the outer loop counts the lines and the inner loop counts what goes on one line; a letter is its code plus the counters.',
      'ในตาราง ลูปด้านนอกนับบรรทัด ลูปด้านในนับสิ่งที่อยู่ในบรรทัดเดียว และตัวอักษรก็คือรหัสตั้งต้นบวกกับตัวนับ'),
    tryAtHome: c('On paper, change ch+x+y to ch+x*y and write the five lines. Ask someone at home to check them with you.',
      'บนกระดาษ ลองเปลี่ยน ch+x+y เป็น ch+x*y แล้วเขียนผลลัพธ์ 5 บรรทัด ชวนคนที่บ้านช่วยตรวจด้วยกัน'),
  },
  notePrompt: c('What did the outer loop change from one line to the next?', 'ลูปด้านนอกเปลี่ยนอะไรจากบรรทัดหนึ่งไปอีกบรรทัด? {learner}ลองจดไว้'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  // Two decl steps (lines 2 and 3): one narration.decl would replace both, so the default sentence stays.
  narration: {},
  lineNotes: {
    3: untypedNote,
    11: c('A new line: the next y starts the next line of letters.', 'ขึ้นบรรทัดใหม่ y ค่าถัดไปจะเริ่มตัวอักษรบรรทัดใหม่'),
  },
  // Each is a printed line under a misreading, from MSVC 19.51 builds (scratch, not shipped): x from 0 -> "A B C D E"
  // first; x<=5 -> "B C D E F" first and "F G H I J" last; one letter early (ch+x+y-1) -> "A B C D" first. Reading y<4
  // or ch+x (y left out) gives only lines of the right output.
  forbidden: ['A B C D E', 'B C D E F', 'F G H I J', 'A B C D'],
  starter: serializeWorksheet(emptyWorksheet(q3Table)),
  trace: () => import('../traces/posn-2564-q3.trace.json').then(module => module.default as CompiledTrace),
};

// ---- Question 4 --------------------------------------------------------------------------------------------------
// Page 4, question 4 (5 points). Q3's grid with an if/else: i = 1 where x+y is even, -1 where it is odd. Indents as in
// Q3 (4-space steps; return at the half step). Line 3 as in Q3: compiled as int ch = 'A'; and said so. Must equal
// exams/posn-2564-q4.display.txt (test).
// Evidence: MSVC 19.51, 129 steps, stdout "A D C F \nD C F E \nC F E H \nF E H G \nE H G J \n".
// Rows (E13 bands) = the 20 rounds of the inner for (line 7), one printed letter each, grouped by y in the computer's
// table only, as in Q3. i is read at the end of the round (at: 'end'): line 10 or line 12 wrote it. The 'out' column
// (E16) holds the letter line 13 prints.
const q4Table: TraceTable = {
  round: { line: 7, hl: 'x<5', var: 'x' },
  outer: { line: 5, hl: 'y<=4', var: 'y' },
  columns: [
    { id: 'y', var: 'y', line: 5, code: 'y', at: 'start', guide: '' },
    { id: 'x', var: 'x', line: 7, code: 'x', at: 'start', guide: '' },
    { id: 'i', var: 'i', line: 7, code: 'i', at: 'end', guide: '' },
    { id: 'letter', var: '', line: 13, code: 'printf("%c ",ch+x+y+i);', at: 'out', guard: true, guide: '' },
  ],
  // 20 rows; spare rows so a (wrong) extra row pauses the replay as "extra".
  example: 1, startRows: 4, maxRows: 24,
};

export const posn2564q4: TraceLesson = {
  format: 'trace', id: 'posn-2564-q4', module: 'posn-nested-loops', order: 24, time: 20,
  title: c('POSN 2564 · Question 4: find the output', 'สอวน. 2564 ข้อ 4: หาผลลัพธ์ของโปรแกรม'),
  paper: theory2564, number: 4, points: 5,
  // The paper's own words (Thai original): "4. จงหาผลลัพธ์ของโปรแกรมต่อไปนี้ (5 คะแนน)".
  prompt: c('Find the output of the following program.', 'จงหาผลลัพธ์ของโปรแกรมต่อไปนี้'),
  citation: c('theory2564.pdf · page 4 · question 4', 'theory2564.pdf · หน้า 4 · ข้อ 4'),
  source: untypedSource(4, 4),
  code: [
    '#include <stdio.h>',
    'int x,y,i;',
    "ch = 'A';",
    'int main(void) {',
    '    for(y=0;y<=4;y++)',
    '    {',
    '        for(x=1;x<5;x++)',
    '        {',
    '            if ((x+y)%2 == 0)',
    '                i = 1;',
    '            else',
    '                i = -1;',
    '            printf("%c ",ch+x+y+i);',
    '        }',
    '        printf("\\n");',
    '    }',
    '  return 0;',
    '}',
  ].join('\n'),
  spacing: 'edges-free', answerInput: 'text',
  table: q4Table,
  conditions: [
    { line: 5, hl: 'y<=4', role: 'loop' },
    { line: 9, hl: '(x+y)%2 == 0', role: 'if', then: 10, else: 12 },
  ],
  copy: {
    workingHelp: c('Optional, like the spare space on the paper. One row for each round of the loop on line 7, which prints one letter: y and x as the round starts, i at the end of the round, then the letter line 13 prints (leave out the spaces and new lines).',
      'ไม่บังคับ เหมือนพื้นที่ว่างในกระดาษข้อสอบ เขียนหนึ่งแถวต่อหนึ่งรอบของลูปในบรรทัด 7 ซึ่งพิมพ์ตัวอักษรหนึ่งตัว: ค่า y และ x ตอนเริ่มรอบ ค่า i ตอนจบรอบ แล้วตามด้วยตัวอักษรที่บรรทัด 13 พิมพ์ (ไม่ต้องเขียนช่องว่างและการขึ้นบรรทัดใหม่)'),
    workingCaption: c('Working space: one row for each round of the loop on line 7', 'พื้นที่ทด: หนึ่งแถวต่อหนึ่งรอบของลูปในบรรทัด 7'),
  },
  // Step 12 = line 10 in round 2 (y = 0, x = 2): x+y is even, so i goes from -1 to 1. The free replay stops at step 10
  // (round 2's check), hint 1 at 15. (Round 3's step would ask for -1: the number pad on iOS has no minus key.)
  quiz: [{
    at: 12, var: 'i',
    prompt: c('x is {x} and y is {y}; i is still {before} from the pass before. Line 9 checks (x+y)%2 == 0. What will i be?',
      'ตอนนี้ x เป็น {x} และ y เป็น {y} ส่วน i ยังเป็น {before} จากการวนครั้งก่อน บรรทัด 9 ตรวจ (x+y)%2 == 0 แล้ว i จะเป็นเท่าไร?'),
    why: c('{x}+{y} is even, so (x+y)%2 == 0 is true and line 10 puts 1 in i. Each time x goes up by 1, x+y swaps between odd and even, so i swaps between -1 and 1 and the letters zigzag.',
      'เพราะ {x}+{y} เป็นเลขคู่ (x+y)%2 == 0 จึงเป็นจริง และบรรทัด 10 ใส่ 1 ลงใน i ทุกครั้งที่ x เพิ่มขึ้น 1 ค่า x+y จะสลับระหว่างเลขคี่กับเลขคู่ i จึงสลับระหว่าง -1 กับ 1 และตัวอักษรก็สลับขึ้นลง'),
    notYet: c('Not yet. Add x and y: is the sum even or odd?', 'ยังไม่ใช่ ลองบวก x กับ y ผลบวกเป็นเลขคู่หรือเลขคี่?'),
  }],
  hints: [
    { ...c('This is Q3’s grid with a twist: before each letter, line 9 checks whether x+y is even. Even: i = 1, and the letter is one after ch+x+y. Odd: i = -1, and it is one before. ch is an int holding 65, the code of \'A\'.',
      'ข้อนี้คือตารางของข้อ 3 ที่เพิ่มเงื่อนไข: ก่อนพิมพ์ตัวอักษรแต่ละตัว บรรทัด 9 ตรวจว่า x+y เป็นเลขคู่หรือไม่\nถ้าเป็นเลขคู่ i = 1 ตัวอักษรจะเป็นตัวถัดจาก ch+x+y\nถ้าเป็นเลขคี่ i = -1 ตัวอักษรจะเป็นตัวก่อนหน้า\nส่วน ch เป็น int ที่เก็บ 65 ซึ่งคือรหัสของ \'A\''),
      math: [
        c('(x+y)%2 == 0 means x+y is even: then i = 1; when x+y is odd, i = -1.',
          '(x+y)%2 == 0 หมายถึง x+y เป็นเลขคู่ แล้ว i = 1 และเมื่อ x+y เป็นเลขคี่ i = -1'),
        c('Even or odd: 3%2 = 1 (odd), 4%2 = 0 (even).',
          'คู่หรือคี่: 3%2 = 1 (คี่) และ 4%2 = 0 (คู่)'),
        c('printf prints the letter ch+x+y+i, with ch = \'A\': one after ch+x+y when x+y is even, one before when it is odd.',
          'printf พิมพ์ตัวอักษร ch+x+y+i โดย ch = \'A\': ถัดจาก ch+x+y หนึ่งตัวเมื่อ x+y เป็นเลขคู่ และก่อนหน้าหนึ่งตัวเมื่อเป็นเลขคี่'),
      ] },
    { ...c('Work out ch+x+y first, then add i: one letter later when x+y is even, one earlier when it is odd. On the first line (y = 0), x = 1 is odd, x = 2 even, x = 3 odd and x = 4 even.',
      '{learner}ลองหา ch+x+y ก่อน แล้วค่อยบวก i: เลื่อนไปข้างหน้าหนึ่งตัวเมื่อ x+y เป็นเลขคู่ และถอยหลังหนึ่งตัวเมื่อเป็นเลขคี่\nในบรรทัดแรก (y = 0) ค่า x = 1 เป็นเลขคี่ x = 2 เป็นเลขคู่ x = 3 เป็นเลขคี่ และ x = 4 เป็นเลขคู่'),
      math: [
        c('First line, y = 0: \'A\' + 1 + 0 − 1 = \'A\', \'A\' + 2 + 0 + 1 = \'D\', \'A\' + 3 + 0 − 1 = \'C\', \'A\' + 4 + 0 + 1 = \'F\'.',
          'บรรทัดแรก y = 0: \'A\' + 1 + 0 − 1 = \'A\', \'A\' + 2 + 0 + 1 = \'D\', \'A\' + 3 + 0 − 1 = \'C\', \'A\' + 4 + 0 + 1 = \'F\''),
        c('The letter depends only on x + y, so each line is the line above moved one place left, with one new letter at the end.',
          'ตัวอักษรขึ้นกับ x + y เท่านั้น แต่ละบรรทัดจึงเป็นบรรทัดก่อนหน้าที่เลื่อนไปทางซ้ายหนึ่งตำแหน่ง แล้วเพิ่มตัวใหม่หนึ่งตัวท้ายบรรทัด'),
        c('New last letters (x = 4): y = 1: \'A\' + 5 − 1 = \'E\'; y = 2: \'A\' + 6 + 1 = \'H\'; y = 3: \'A\' + 7 − 1 = \'G\'; y = 4: \'A\' + 8 + 1 = \'J\'.',
          'ตัวใหม่ท้ายบรรทัด (x = 4): เมื่อ y = 1 ได้ \'A\' + 5 − 1 = \'E\' เมื่อ y = 2 ได้ \'A\' + 6 + 1 = \'H\' เมื่อ y = 3 ได้ \'A\' + 7 − 1 = \'G\' และเมื่อ y = 4 ได้ \'A\' + 8 + 1 = \'J\''),
        c('printf prints {bands} lines: {output}.',
          'printf พิมพ์ {bands} บรรทัด: {output}'),
      ] },
  ],
  worked: c(
    'ch is an int holding 65, the code of \'A\'. For each x and y, line 9 makes i = 1 when x+y is even and i = -1 when it is odd, and line 13 prints the letter ch+x+y+i: one after ch+x+y, or one before. Line 15 ends each line, for every y from 0 to 4, so the program prints {bands} lines whose letters zigzag.',
    'ch เป็น int ที่เก็บ 65 ซึ่งคือรหัสของ \'A\' สำหรับ x และ y แต่ละค่า บรรทัด 9 ทำให้ i = 1 เมื่อ x+y เป็นเลขคู่ และ i = -1 เมื่อเป็นเลขคี่ แล้วบรรทัด 13 พิมพ์ตัวอักษร ch+x+y+i ซึ่งเป็นตัวถัดจาก ch+x+y หรือตัวก่อนหน้า บรรทัด 15 ขึ้นบรรทัดใหม่ ทำแบบนี้กับ y ทุกค่าตั้งแต่ 0 ถึง 4 โปรแกรมจึงพิมพ์ {bands} บรรทัดที่ตัวอักษรสลับขึ้นลง',
  ),
  habits: [
    untypedHabit,
    c('An if/else that sets the same variable on both paths sets it in every pass: i is 1 or -1 each time.', 'if/else ที่กำหนดค่าตัวแปรเดียวกันทั้งสองทางจะกำหนดค่าทุกครั้งที่วน i จึงเป็น 1 หรือ -1 ทุกครั้ง'),
    c('x+y swaps between odd and even each time x goes up by 1.', 'x+y สลับระหว่างเลขคี่กับเลขคู่ทุกครั้งที่ x เพิ่มขึ้น 1'),
    c('%c prints a number as the letter with that code: 65 prints A.', '%c พิมพ์ตัวเลขเป็นตัวอักษรที่มีรหัสนั้น เช่น 65 พิมพ์เป็น A'),
  ],
  recap: {
    did: c('You traced a nested loop with an if/else that shifts each letter, then checked each line against the computer’s recorded trace.',
      'ไล่ลูปซ้อนที่มี if/else เลื่อนตัวอักษรแต่ละตัว แล้วตรวจแต่ละบรรทัดกับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('Each letter moved one later where x+y was even and one earlier where it was odd, so every line zigzags.',
      'ตัวอักษรเลื่อนไปข้างหน้าหนึ่งตัวเมื่อ x+y เป็นเลขคู่ และถอยหลังหนึ่งตัวเมื่อเป็นเลขคี่ ทุกบรรทัดจึงสลับขึ้นลง'),
    bigIdea: c('Work out the plain letter first, then apply the if: a small shift that swaps sign each pass makes a zigzag.',
      'หาตัวอักษรตั้งต้นก่อน แล้วค่อยใช้ผลของ if: การเลื่อนเล็ก ๆ ที่สลับเครื่องหมายทุกครั้งทำให้เกิดการสลับขึ้นลง'),
    tryAtHome: c('On paper, change i = -1; to i = 0; and write the five lines. Ask someone at home to check them with you.',
      'บนกระดาษ ลองเปลี่ยน i = -1; เป็น i = 0; แล้วเขียนผลลัพธ์ 5 บรรทัด ชวนคนที่บ้านช่วยตรวจด้วยกัน'),
  },
  notePrompt: c('How did you keep track of i for each letter?', '{learner}ติดตามค่า i ของตัวอักษรแต่ละตัวอย่างไร? ลองจดไว้'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  // Two decl steps (lines 2 and 3): the default sentence stays.
  narration: {},
  lineNotes: {
    3: untypedNote,
    9: c('Even or odd: x+y decides whether this letter moves one later or one earlier.', 'คู่หรือคี่: ค่า x+y เป็นตัวกำหนดว่าตัวอักษรนี้จะเลื่อนไปข้างหน้าหรือถอยหลังหนึ่งตัว'),
  },
  // Each is a printed line under a misreading, from MSVC 19.51 builds (scratch, not shipped): the if read the other way
  // round (i = -1 when even) -> "C B E D" first, "B E D G" second, "G F I H" last; i left out -> "B C D E" first; x%2
  // instead of (x+y)%2 -> "B E D G" and "D G F I". (Some misread lines happen to equal right ones and are not listed.)
  forbidden: ['C B E D', 'B E D G', 'D G F I', 'G F I H', 'B C D E'],
  starter: serializeWorksheet(emptyWorksheet(q4Table)),
  trace: () => import('../traces/posn-2564-q4.trace.json').then(module => module.default as CompiledTrace),
};
