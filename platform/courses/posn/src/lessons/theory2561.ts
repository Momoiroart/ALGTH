// POSN Computer Olympiad camp 1/2561 theory paper (theory2561.pdf, 7 pages): no cover page; 7 questions, one a page,
// whose printed marks add up to 30 (3+4+6+4+6+4+3); no time limit is printed. Official ids:
//   lessons posn-2561-qN = f1300000-0000-4000-8000-0000256100QQ
// The paper is Thai: the Thai prompt is the paper's own words; the English prompt is our translation. The code is
// Turbo C style ("stdio.h", conio.h, main(), getch()), set in a proportional font: tokens exactly as printed, 4-space
// indents by structure, as in the 2560 paper.
import { emptyWorksheet, serializeWorksheet } from '../trace-core.ts';
import type { CompiledTrace, Copy, Paper, TraceLesson, TraceTable } from '../types.ts';

const c = (en: string, th: string): Copy => ({ en, th });
export const theory2561: Paper = {
  // minutes: not printed on the paper (0 = unknown; not shown in the player).
  id: 'theory2561', year: 2561, questions: 7, points: 30, minutes: 0,
  name: c('POSN Computer Olympiad camp 1/2561 theory paper', 'ข้อสอบภาคทฤษฎี คอมพิวเตอร์โอลิมปิก สอวน. ค่ายที่ 1/2561'),
};

// ---- Question 5 --------------------------------------------------------------------------------------------------
// Page 5, question 5 (6 points). Tokens exactly as printed (the paper's text layer), 4-space indents by structure. The
// paper prints the equality checks on lines 10 and 12 as "= =", which does not compile: E18, declared in
// exams/posn-2561-q5.misprint; the code is shown as printed and a note under it says the program reads ==. trace-build
// checks that those are the only compile errors and that fixing them gives a copy that compiles. Compile fixes in the
// clean program as in 2560 (conio.h/getch, main, return 0). Must equal exams/posn-2561-q5.display.txt (test).
// Evidence: MSVC 19.51, 78 steps, stdout " 4\n 6\n4  2  6\n 8\n".
// Rows (E13 bands) = the 10 passes of the inner for (line 7), grouped by x. The 'out' column (E16) holds what line 11
// prints in the pass (z), sparse: it prints in three passes. Line 13's one line ("4  2  6") is left to the answer box.
const q5Table: TraceTable = {
  round: { line: 7, hl: 'y < 4', var: 'y' },
  outer: { line: 6, hl: 'x<=5', var: 'x' },
  columns: [
    { id: 'x', var: 'x', line: 6, code: 'x', at: 'start', guide: '' },
    { id: 'y', var: 'y', line: 7, code: 'y', at: 'start', guide: '' },
    { id: 'z', var: 'z', line: 9, code: 'z = x+y;', guard: true, guide: 'x+y' },
    { id: 'p11', var: '', line: 11, code: 'printf(" %d\\n",z);', at: 'out', sparse: true, guard: true, guide: '' },
  ],
  // 10 rows; spare rows so a (wrong) extra row pauses the replay as "extra".
  example: 1, startRows: 4, maxRows: 14,
};

export const posn2561q5: TraceLesson = {
  format: 'trace', id: 'posn-2561-q5', module: 'posn-nested-loops', order: 20, time: 20,
  title: c('POSN 2561 · Question 5: find the output', 'สอวน. 2561 ข้อ 5: หาผลลัพธ์ของโปรแกรม'),
  paper: theory2561, number: 5, points: 6,
  // The paper's own words (Thai original): "5. จงหาผลลัพธ์จากการทำโปรแกรมต่อไปนี้ (6 คะแนน)".
  prompt: c('Find the output of running the following program.', 'จงหาผลลัพธ์จากการทำโปรแกรมต่อไปนี้'),
  citation: c('theory2561.pdf · page 5 · question 5', 'theory2561.pdf · หน้า 5 · ข้อ 5'),
  source: c(
    'Question from the POSN camp 1/2561 theory paper (theory2561.pdf, page 5, question 5), shown as printed. The paper prints the checks on lines 10 and 12 with “= =”, a misprint that is not C: the program we compiled reads them as ==, and nothing else changes. The answer and every replayed value come from that C program compiled with Microsoft C 19.51; the hints, working space and replay are our practice aids.',
    'โจทย์จากข้อสอบภาคทฤษฎี สอวน. ค่ายที่ 1/2561 (theory2561.pdf หน้า 5 ข้อ 5) แสดงตามต้นฉบับ ข้อสอบพิมพ์เงื่อนไขในบรรทัด 10 และ 12 เป็น “= =” ซึ่งพิมพ์ผิดและไม่ใช่ภาษา C โปรแกรมที่เราคอมไพล์จึงอ่านเป็น == โดยไม่เปลี่ยนส่วนอื่น คำตอบและทุกค่าในรีเพลย์มาจากการคอมไพล์โปรแกรม C นั้นด้วย Microsoft C 19.51 ส่วนคำใบ้ พื้นที่ทด และรีเพลย์เป็นตัวช่วยฝึกที่เราทำขึ้น',
  ),
  code: [
    '#include "stdio.h"',
    '#include "conio.h"',
    'main()',
    '{',
    '    int x,y,z;',
    '    for(x=1; x<=5; x++)',
    '        for(y=2; y < 4; y++)',
    '        {',
    '            z = x+y;',
    '            if((z+x)%4 = = 1)',
    '                printf(" %d\\n",z);',
    '            if((x+y*z)%4 = = 0)',
    '                printf("%d  %d  %d\\n",x,y,x+y);',
    '        }',
    '    getch();',
    '}',
  ].join('\n'),
  // Numbers and spaces: a text keyboard (the spaces inside "4  2  6" count).
  spacing: 'edges-free', answerInput: 'text',
  table: q5Table,
  // The table's loop is the inner for (line 7); the outer for on line 6 makes the bands. The ifs are listed with their
  // printed text, misprint included.
  conditions: [
    { line: 6, hl: 'x<=5', role: 'loop' },
    { line: 10, hl: '(z+x)%4 = = 1', role: 'if', then: 11 },
    { line: 12, hl: '(x+y*z)%4 = = 0', role: 'if', then: 13 },
  ],
  copy: {
    workingHelp: c('Optional, like the spare space on the paper. One row for each pass of the loop on line 7: x and y as the pass starts, the z line 9 makes, then what line 11 prints. Line 11 prints only in some passes: leave its box blank or write a dash in the others.',
      'ไม่บังคับ เหมือนพื้นที่ว่างในกระดาษข้อสอบ เขียนหนึ่งแถวต่อการวนหนึ่งครั้งของลูปในบรรทัด 7: ค่า x และ y ตอนเริ่มการวน ค่า z ที่บรรทัด 9 คำนวณ แล้วตามด้วยสิ่งที่บรรทัด 11 พิมพ์ บรรทัด 11 พิมพ์เฉพาะบางครั้ง ครั้งอื่นให้เว้นว่างหรือใส่ขีด'),
    workingCaption: c('Working space: one row for each pass of the loop on line 7', 'พื้นที่ทด: หนึ่งแถวต่อการวนหนึ่งครั้งของลูปในบรรทัด 7'),
  },
  // Step 10 = line 9 in round 2 (x = 1, y = 3): z = 1 + 3. The free replay stops at step 9 (round 2's check), hint 1 at 19.
  quiz: [{
    at: 10, var: 'z',
    prompt: c('x is {x} and y is {y}. Line 9 runs: z = x+y. What will z be?', 'ตอนนี้ x เป็น {x} และ y เป็น {y} บรรทัด 9 ทำงาน: z = x+y แล้ว z จะเป็นเท่าไร?'),
    why: c('z = {x} + {y}. Next, line 10 checks (z+x)%4 against 1, reading the printed “= =” as ==.', 'z = {x} + {y} จากนั้นบรรทัด 10 ตรวจว่า (z+x)%4 เท่ากับ 1 หรือไม่ โดยอ่าน “= =” ที่พิมพ์ไว้เป็น =='),
    notYet: c('Not yet. Add x ({x}) and y ({y}).', 'ยังไม่ใช่ ลองบวก x ({x}) กับ y ({y})'),
  }],
  hints: [
    { ...c('Lines 10 and 12 are printed with “= =”: read them as ==. The outer for runs x = 1 to 5, and for each x the inner for runs y = 2 and 3: ten passes. In each pass, z = x+y, then line 10 checks (z+x)%4 against 1 and line 12 checks (x+y*z)%4 against 0.',
      'บรรทัด 10 และ 12 พิมพ์เป็น “= =” ให้อ่านเป็น ==\nลูป for ด้านนอกวนเมื่อ x = 1 ถึง 5 และสำหรับ x แต่ละค่า ลูปด้านในวนเมื่อ y = 2 และ 3 รวม 10 ครั้ง\nในแต่ละครั้ง z = x+y แล้วบรรทัด 10 ตรวจว่า (z+x)%4 เท่ากับ 1 หรือไม่ และบรรทัด 12 ตรวจว่า (x+y*z)%4 เท่ากับ 0 หรือไม่'),
      math: [
        c('Read = = as ==: line 10 checks (z+x)%4 == 1, line 12 checks (x+y*z)%4 == 0.',
          'อ่าน = = เป็น ==: บรรทัด 10 ตรวจ (z+x)%4 == 1 และบรรทัด 12 ตรวจ (x+y*z)%4 == 0'),
        c('%4 is the remainder after dividing by 4: 9%4 = 1 and 12%4 = 0.',
          '%4 คือเศษจากการหารด้วย 4: 9%4 = 1 และ 12%4 = 0'),
        c('In x+y*z the * comes first: 1+2*3 = 1 + 6 = 7.',
          'ใน x+y*z เครื่องหมาย * ทำก่อน: 1+2*3 = 1 + 6 = 7'),
        c('Each pass sets z = x+y; x runs 1 to 5 and y runs 2 and 3: 5 × 2 = 10 passes.',
          'ทุกรอบตั้ง z = x+y โดย x เป็น 1 ถึง 5 และ y เป็น 2 กับ 3: 5 × 2 = 10 รอบ'),
      ] },
    { ...c('In x+y*z the * comes first: x plus y times z. Check both ifs in every pass, in order. Line 11 prints a space and z; line 13 prints x, y and x+y with two spaces between them.',
      'ใน x+y*z ต้องคูณก่อน คือ x บวกกับ y คูณ z\n{learner}ลองตรวจ if ทั้งสองตัวในทุกการวนตามลำดับ\nบรรทัด 11 พิมพ์ช่องว่างตามด้วย z ส่วนบรรทัด 13 พิมพ์ x, y และ x+y โดยมีช่องว่าง 2 ช่องคั่น'),
      math: [
        c('x = 1, y = 3: z = 4 and (4 + 1)%4 = 1, so line 11 prints a space and 4.',
          'x = 1, y = 3: z = 4 และ (4 + 1)%4 = 1 บรรทัด 11 จึงพิมพ์ช่องว่างกับ 4'),
        c('x = 3, y = 3: z = 6 and (6 + 3)%4 = 1, so line 11 prints 6.',
          'x = 3, y = 3: z = 6 และ (6 + 3)%4 = 1 บรรทัด 11 จึงพิมพ์ 6'),
        c('x = 4, y = 2: z = 6 and (4 + (2 × 6))%4 = 16%4 = 0, so line 13 prints 4, 2 and 6, two spaces apart.',
          'x = 4, y = 2: z = 6 และ (4 + (2 × 6))%4 = 16%4 = 0 บรรทัด 13 จึงพิมพ์ 4, 2 และ 6 เว้นสองช่อง'),
        c('x = 5, y = 3: z = 8 and (8 + 5)%4 = 1, so line 11 prints 8.',
          'x = 5, y = 3: z = 8 และ (8 + 5)%4 = 1 บรรทัด 11 จึงพิมพ์ 8'),
        c('The other six passes fail both checks, so the screen shows, in pass order: {output}.',
          'อีกหกรอบไม่ผ่านทั้งสองเงื่อนไข หน้าจอจึงแสดงตามลำดับรอบ: {output}'),
      ] },
  ],
  // "x = 1, 3 and 5 with y = 3" and "(4+2*6)%4 = 16%4 = 0" are pinned to the trace in lessons.test.ts.
  worked: c(
    'Read “= =” as ==. In the {rounds} passes (x = 1 … 5, y = 2 and 3), z = x+y. Line 10 is true when (z+x)%4 is 1: for x = 1, 3 and 5 with y = 3, so line 11 prints z three times. Line 12 is true only for x = 4 and y = 2, where z is 6: (4+2*6)%4 = 16%4 = 0, so line 13 prints 4, 2 and 6, two spaces apart. Everything is printed in pass order.',
    'ให้อ่าน “= =” เป็น == ในการวน {rounds} ครั้ง (x = 1 … 5, y = 2 และ 3) z = x+y บรรทัด 10 เป็นจริงเมื่อ (z+x)%4 เป็น 1 คือเมื่อ x = 1, 3 และ 5 กับ y = 3 บรรทัด 11 จึงพิมพ์ z 3 ครั้ง ส่วนบรรทัด 12 เป็นจริงเฉพาะเมื่อ x = 4 และ y = 2 ซึ่ง z เป็น 6: (4+2*6)%4 = 16%4 = 0 บรรทัด 13 จึงพิมพ์ 4, 2 และ 6 โดยมีช่องว่าง 2 ช่องคั่น ทั้งหมดพิมพ์ตามลำดับของการวน',
  ),
  habits: [
    c('On a paper, = = with a space is a misprint: C has only ==. Read it as == and go on.', 'ในข้อสอบ = = ที่มีช่องว่างคั่นคือการพิมพ์ผิด ภาษา C มีแต่ == ให้อ่านเป็น == แล้วทำต่อ'),
    c('In x+y*z the * comes first: x plus (y times z).', 'ใน x+y*z ต้องคูณก่อน: x บวกกับ (y คูณ z)'),
    c('Check every if in every pass, in order: two ifs in a row can both be true in the same pass.', 'ตรวจ if ทุกตัวในทุกการวนตามลำดับ if สองตัวที่อยู่ติดกันอาจเป็นจริงในการวนครั้งเดียวกันก็ได้'),
    c('A for with no { } repeats only the next statement: here that is the whole inner for.', 'for ที่ไม่มี { } ทำซ้ำแค่คำสั่งเดียวที่อยู่ถัดไป ข้อนี้คือลูป for ด้านในทั้งหมด'),
    c('Spaces inside a printed line count: "%d  %d  %d" puts two spaces between the numbers.', 'ช่องว่างภายในบรรทัดที่พิมพ์นับด้วย: "%d  %d  %d" มีช่องว่าง 2 ช่องระหว่างตัวเลข'),
  ],
  recap: {
    did: c('You traced a nested loop with two ifs, read past a misprint, then checked each pass against the computer’s recorded trace.',
      'ไล่ลูปซ้อนที่มี if สองตัว อ่านผ่านจุดที่พิมพ์ผิด แล้วตรวจแต่ละการวนกับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('Line 11 printed three times and line 13 once, all in pass order; reading “= =” as == changed nothing else.',
      'บรรทัด 11 พิมพ์ 3 ครั้ง และบรรทัด 13 พิมพ์ 1 ครั้ง ทั้งหมดตามลำดับของการวน และการอ่าน “= =” เป็น == ไม่ได้เปลี่ยนอย่างอื่นเลย'),
    bigIdea: c('A printf inside an if runs only when its check is true: list the passes, test every if in order, and write down only what prints.',
      'printf ที่อยู่ใน if ทำงานเฉพาะเมื่อเงื่อนไขเป็นจริง: เขียนรายการการวนทั้งหมด ตรวจ if ทุกตัวตามลำดับ แล้วจดเฉพาะสิ่งที่พิมพ์ออกมา'),
    tryAtHome: c('On paper, change the 0 at the end of line 12 to 1 and find the new output. Ask someone at home to check it with you.',
      'บนกระดาษ ลองเปลี่ยนเลข 0 ท้ายบรรทัด 12 เป็น 1 แล้วหาผลลัพธ์ใหม่ ชวนคนที่บ้านช่วยตรวจด้วยกัน'),
  },
  notePrompt: c('Which if was easy to misjudge, and why?', 'if ตัวไหนที่ตัดสินผิดได้ง่าย และเพราะอะไร? {learner}ลองจดไว้'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  narration: {
    // The only decl step is line 5.
    decl: c('Line 5: int x,y,z; makes three boxes, x, y and z. None has a value until the loops and line 9 put one in.',
      'บรรทัด 5: int x,y,z; สร้างกล่อง 3 กล่อง คือ x, y และ z ยังไม่มีค่าจนกว่าลูปและบรรทัด 9 จะใส่ค่าให้'),
  },
  lineNotes: {
    // Thai notes start with a word: a leading symbol or code would run into the line or the sentence before it.
    10: c('The paper prints “= =”: the program reads ==.', 'ข้อสอบพิมพ์เป็น “= =” โปรแกรมอ่านเป็น =='),
    12: c('The paper prints “= =”: the program reads ==.', 'ข้อสอบพิมพ์เป็น “= =” โปรแกรมอ่านเป็น =='),
  },
  // Each is a printed line under a misreading, from MSVC 19.51 builds (scratch, not shipped): (x+y)*z read for x+y*z ->
  // "1  3  4", "2  2  4" and "5  3  8" among others; one space in line 13's format -> "4 2 6"; y<=4 -> "4  4  8".
  forbidden: ['1  3  4', '2  2  4', '5  3  8', '4 2 6', '4  4  8'],
  starter: serializeWorksheet(emptyWorksheet(q5Table)),
  trace: () => import('../traces/posn-2561-q5.trace.json').then(module => module.default as CompiledTrace),
};
