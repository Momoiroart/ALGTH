// "POSN Theory Practice (AY2022)" (theory2565.pdf, 6 pages): the POSN camp 1 theory practice paper for academic year
// 2565, printed in English, with no cover page. 11 questions (1-9 "find the output", 10-11 puzzles); the printed
// points add up to 30 (2+3+3.5+3+5+5+2.5+3+1+1+1); no time limit is printed.
// Owner decision (29 Sep 2026): treated as the official 2565 paper, so it uses the official ids:
//   paper unit posn-2565 = e1300000-0000-4000-8000-000000002565 (retired in P2: the lessons sit in topic modules)
//   lessons posn-2565-qN = f1300000-0000-4000-8000-0000256500QQ
// The paper is English: the English prompt is the paper's own instruction ("From Problem 1 to 9, find the output of
// the following programs.", for one program) and the Thai prompt is our labelled translation.
// The code is set in a monospace font (Courier New): tokens, blank lines and the indents (Q1 and Q2: columns 2 / 5 /
// 9 / 13; Q3: 4 / 7 / 8 / 12 / 16 with return at 2) are copied exactly as printed. No printed line numbers, so the code
// counts from 1.
import { emptyWorksheet, serializeWorksheet } from '../trace-core.ts';
import type { CompiledTrace, Copy, Paper, TraceLesson, TraceTable } from '../types.ts';

const c = (en: string, th: string): Copy => ({ en, th });
export const theory2565: Paper = {
  // minutes: not printed on the paper (0 = unknown; not shown in the player).
  id: 'theory2565', year: 2565, questions: 11, points: 30, minutes: 0,
  name: c('POSN Computer Olympiad camp 1/2565 theory paper', 'ข้อสอบภาคทฤษฎี คอมพิวเตอร์โอลิมปิก สอวน. ค่ายที่ 1/2565'),
};
const source = (page: number, question: number): Copy => c(
  `Question ${question} from the POSN camp 1 theory paper, 2565 (theory2565.pdf, page ${page}). The paper is headed “POSN Theory Practice (AY2022)” and is printed in English: the English prompt follows its own instruction, and the Thai prompt is our translation. The code is shown as printed. The answer and every replayed value come from this C program compiled with Microsoft C 19.51; the hints, working space and replay are our practice aids.`,
  `โจทย์ข้อ ${question} จากข้อสอบภาคทฤษฎี ค่าย 1 สอวน. ปี 2565 (theory2565.pdf หน้า ${page}) ข้อสอบฉบับนี้พิมพ์เป็นภาษาอังกฤษ โจทย์ภาษาไทยจึงเป็นคำแปลของเรา และโค้ดแสดงตามต้นฉบับ คำตอบและทุกค่าในรีเพลย์มาจากการคอมไพล์โปรแกรม C นี้ด้วย Microsoft C 19.51 ส่วนคำใบ้ พื้นที่ทด และรีเพลย์เป็นตัวช่วยฝึกที่เราทำขึ้น`,
);
const prompt = c('Find the output of the following program.', 'จงหาผลลัพธ์ของโปรแกรมต่อไปนี้ (แปลจากโจทย์ฉบับภาษาอังกฤษ)');
const predict = c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?');

// ---- Question 1 --------------------------------------------------------------------------------------------------
// Page 1, question 1 (2 points). Must equal exams/posn-2565-q1.display.txt (test). No compile fixes (standard C).
// Evidence: MSVC 19.51, 1,244 steps, stdout "sum2 = 24\nsum3 = 45\n".
// Rows = the 21 rounds of the outer for (line 5, x = 2 … 22); the inner for (line 8) is x passes per round, so the
// table keeps the end-of-round sum3 (15 to 112 steps a round: the replay's "Finish this loop" skips the passes).
// sum3 by round (trace): 5, 19, 9, 11, 55, … 505, 45. Line 7 starts sum1 again from sum2 every round, so only the last
// round (x = 22, 22%3 != 0) sets the printed sum3.
const q1Table: TraceTable = {
  round: { line: 5, hl: 'x<=22', var: 'x' },
  columns: [
    { id: 'x', var: 'x', line: 5, code: 'x', at: 'start', guide: 'x++' },
    // sum2 as the round starts: 3, 4, … (line 15 adds 1 at the end of every round).
    { id: 'sum2', var: 'sum2', line: 5, code: 'sum2', at: 'start', guide: 'sum2++' },
    { id: 'sum3', var: 'sum3', line: 14, code: 'sum3 = sum1;', guard: true, guide: 'sum1' },
  ],
  // 21 rounds; spare rows so a (wrong) extra round pauses the replay as "extra".
  example: 1, startRows: 4, maxRows: 24,
};

export const posn2565q1: TraceLesson = {
  format: 'trace', id: 'posn-2565-q1', module: 'posn-nested-loops', order: 25, time: 20,
  title: c('POSN 2565 · Question 1: find the output', 'สอวน. 2565 ข้อ 1: หาผลลัพธ์ของโปรแกรม'),
  paper: theory2565, number: 1, points: 2,
  prompt,
  citation: c('theory2565.pdf · page 1 · question 1', 'theory2565.pdf · หน้า 1 · ข้อ 1'),
  source: source(1, 1),
  code: [
    '#include <stdio.h>',
    '',
    'int main(void) {',
    '  int x,y,sum1,sum2 = 3,sum3;',
    '  for(x=2;x<=22;x++)',
    '  {',
    '     sum1 = sum2;',
    '     for(y = 1; y < x+1; y++)',
    '     {',
    '         if ((x%3)==0)',
    '             sum1 = sum1+sum2;',
    '         sum1++;',
    '     }',
    '     sum3 = sum1;',
    '     sum2++;',
    '  }',
    '  printf("sum2 = %d\\n",sum2);',
    '  printf("sum3 = %d\\n",sum3);',
    '  return 0;',
    '}',
  ].join('\n'),
  // Two lines of words and numbers, so a text keyboard.
  spacing: 'edges-free', answerInput: 'text',
  table: q1Table,
  // The table loop (line 5) needs no entry. Checked against the trace: a true line-10 check is always followed by
  // line 11, a false one by line 12; line 8's count restarts at each y = 1.
  conditions: [
    { line: 8, hl: 'y < x+1', role: 'loop' },
    { line: 10, hl: '(x%3)==0', role: 'if', then: 11 },
  ],
  copy: {
    workingHelp: c('Optional, like the spare space on the paper. One row for each round of the loop on line 5 (one x). Write x and sum2 as the round starts, then sum3 after line 14. The loop on line 8 runs many passes in each round: there is no need to write them, only where sum1 ends up.',
      'ไม่บังคับ เหมือนพื้นที่ว่างในกระดาษข้อสอบ เขียนหนึ่งแถวต่อหนึ่งรอบของลูปในบรรทัด 5 (ค่าของ x หนึ่งค่า) เขียน x และ sum2 ตอนเริ่มรอบ แล้วเขียน sum3 หลังบรรทัด 14 ในแต่ละรอบ ลูปในบรรทัด 8 วนหลายครั้ง ไม่ต้องเขียนทุกครั้ง ขอแค่รู้ว่า sum1 จบที่ค่าไหน'),
    // Rendered as plain text (a table caption, not Prose), so no code token in it.
    workingCaption: c('Working space: one row for each round of the loop on line 5', 'พื้นที่ทด: หนึ่งแถวต่อหนึ่งรอบของลูปในบรรทัด 5'),
  },
  // Step 22 = line 11 in round 2 (x = 3), first pass (y = 1): line 7 made sum1 = sum2 = 4 when the round started;
  // sum1 4 -> 8. The likely slips are 9 (sum1 carried on from round 1's 5) and 5 (+1 read for line 11). Opens with
  // hint 1 (the free replay stops at step 17, the start of round 2; hint 1 opens up to step 39, the start of round 3).
  quiz: [{
    at: 22, var: 'sum1',
    prompt: c('Round 2: x is {x} and sum2 is {sum2}. When this round started, line 7 put sum2 in sum1, so sum1 is {before}. Line 10 is true ({x}%3 is 0), so line 11 runs: sum1 = sum1+sum2. What will sum1 be?',
      'รอบที่ 2: x เป็น {x} และ sum2 เป็น {sum2} ตอนเริ่มรอบนี้ บรรทัด 7 ใส่ sum2 ลงใน sum1 ตอนนี้ sum1 จึงเป็น {before} บรรทัด 10 เป็นจริง ({x}%3 เป็น 0) บรรทัด 11 จึงทำงาน: sum1 = sum1+sum2 แล้ว sum1 จะเป็นเท่าไร?'),
    why: c('Line 11 adds sum2 to the sum1 in the box: {before} + {sum2}. sum1 does not carry on from round 1: line 7 starts it again from sum2 at the start of every round.',
      'บรรทัด 11 บวก sum2 เข้ากับ sum1 ที่อยู่ในกล่อง: {before} + {sum2} ค่า sum1 ไม่ได้ต่อจากรอบที่ 1 เพราะบรรทัด 7 เริ่ม sum1 ใหม่จาก sum2 ทุกครั้งที่เริ่มรอบ'),
    notYet: c('Not yet. sum1 does not carry on from round 1: look at the memory boxes, line 7 made it equal to sum2 when this round started. Line 11 then adds sum2 to it, not 1.',
      'ยังไม่ใช่ ค่า sum1 ไม่ได้ต่อจากรอบที่ 1 ลองดูกล่องความจำ บรรทัด 7 ทำให้ sum1 เท่ากับ sum2 ตอนเริ่มรอบนี้ จากนั้นบรรทัด 11 บวก sum2 เข้าไป ไม่ใช่บวก 1'),
  }],
  hints: [
    { ...c('Start with the example round (x = 2). Line 7 puts sum2 in sum1, then the for on line 8 runs while y < x+1: y goes 1, 2, … up to x. The if on line 10 has no { }, so it controls only line 11, and line 12 adds 1 in every pass. Then line 14 copies sum1 into sum3 and line 15 adds 1 to sum2. When the next round starts, what does line 7 do to the sum1 of the round before?',
      '{learner}ลองเริ่มจากรอบตัวอย่าง (x = 2):\nบรรทัด 7 ใส่ sum2 ลงใน sum1 แล้ว for ในบรรทัด 8 วนขณะที่ y < x+1 เป็นจริง ค่า y จึงเป็น 1, 2, … ไปจนถึง x\nส่วน if ในบรรทัด 10 ไม่มี { } จึงควบคุมแค่บรรทัด 11 และบรรทัด 12 บวก 1 ทุกครั้งที่วน\nจากนั้นบรรทัด 14 คัดลอก sum1 ไปใส่ sum3 และบรรทัด 15 บวก 1 ให้ sum2\nเมื่อเริ่มรอบถัดไป บรรทัด 7 ทำอะไรกับ sum1 ของรอบก่อน?'),
      math: [
        c('In one round: sum1 = sum2, then x passes of the inner for (y = 1 … x).',
          'ในหนึ่งรอบ: sum1 = sum2 แล้ว for ข้างในวน x รอบ (y = 1 … x)'),
        c('Every pass adds 1 (line 12), and adds sum2 too when x%3 == 0 (line 11).',
          'ทุกรอบย่อยบวก 1 (บรรทัด 12) และบวก sum2 ด้วยเมื่อ x%3 == 0 (บรรทัด 11)'),
        c('So a round ends with sum1 = sum2 + x when x%3 ≠ 0, and with sum1 = sum2 + (x × (sum2 + 1)) when x%3 == 0.',
          'หนึ่งรอบจึงจบด้วย sum1 = sum2 + x เมื่อ x%3 ≠ 0 และ sum1 = sum2 + (x × (sum2 + 1)) เมื่อ x%3 == 0'),
        c('Line 14 copies sum1 into sum3, then line 15 adds 1 to sum2.',
          'บรรทัด 14 คัดลอก sum1 ไปไว้ใน sum3 แล้วบรรทัด 15 บวก 1 เข้า sum2'),
      ] },
    { ...c('Line 7 starts sum1 again from sum2 in every round, and line 14 replaces sum3, so the sum3 that is printed comes from the last round only. sum2 goes up by 1 in every round: how many rounds does x<=22 give, starting at x = 2? In the last round, is x%3 zero, so does line 11 run at all? Then write both lines the way printf prints them: the word sum2, the spaces around = and the number, then sum3 the same way on the next line.',
      'บรรทัด 7 เริ่ม sum1 ใหม่จาก sum2 ทุกรอบ และบรรทัด 14 แทนที่ค่า sum3 เดิม sum3 ที่พิมพ์ออกมาจึงมาจากรอบสุดท้ายรอบเดียว\nส่วน sum2 เพิ่มขึ้น 1 ทุกรอบ\n{learner}ลองนับว่า x<=22 ทำให้มีกี่รอบเมื่อเริ่มที่ x = 2 และในรอบสุดท้าย x%3 เป็น 0 หรือไม่ บรรทัด 11 ได้ทำงานบ้างไหม?\nแล้วเขียนคำตอบตามที่ printf พิมพ์ทั้งสองบรรทัด: คำว่า sum2 ช่องว่างรอบเครื่องหมาย = และตัวเลข แล้วขึ้นบรรทัดใหม่เขียน sum3 แบบเดียวกัน'),
      math: [
        c('x runs {first} … {last}: {rounds} rounds, and sum2 goes up once in each: 3 + {rounds} = 24.',
          'x เป็น {first} … {last} รวม {rounds} รอบ และ sum2 เพิ่มขึ้นรอบละหนึ่ง: 3 + {rounds} = 24'),
        c('The last round, x = {last}: sum2 starts it at 3 + 20 = 23, one ++ short.',
          'รอบสุดท้าย x = {last}: ตอนเริ่มรอบ sum2 มีค่า 3 + 20 = 23 ยังขาด ++ อีกหนึ่งครั้ง'),
        c('{last}%3 = 1, not 0, so line 11 never runs: sum1 = 23 + {last} = {total}.',
          '{last}%3 = 1 ไม่ใช่ 0 บรรทัด 11 จึงไม่ทำงาน: sum1 = 23 + {last} = {total}'),
        c('Line 14 copies it: sum3 = {total}; then line 15 adds the last 1 to sum2.',
          'บรรทัด 14 คัดลอกค่านี้: sum3 = {total} แล้วบรรทัด 15 จึงบวก 1 ครั้งสุดท้ายเข้า sum2'),
        c('printf prints two lines: {output}.',
          'printf พิมพ์สองบรรทัด: {output}'),
      ] },
  ],
  // No {series}: the column before the guard is sum2, which does not add up to sum3. {sums} = sum3 after each round;
  // it lists 505 and 23, which is why the forbidden entries are whole printed lines, not bare numbers.
  worked: c(
    'The program prints {output}. x runs from {first} to {last}: {rounds} rounds. In each round, line 7 starts sum1 again from sum2, and the for on line 8 runs x passes (y = 1 … x). Line 12 adds 1 in every pass; line 11 adds sum2 in every pass too, but only when x%3 is 0, because the if on line 10 has no { } and controls line 11 only. Line 14 then copies sum1 into sum3, and line 15 adds 1 to sum2. After each round sum3 is {sums}: it goes up and back down, because every round starts again from sum2. So only the last round decides sum3: x = {last}, {last}%3 is not 0, line 11 never runs, and line 12 adds 1 in each of the {last} passes. Line 14 runs before line 15, so in that round sum2 has not had its last ++ yet: it is one less than the sum2 that is printed, and sum3 = that sum2 + {last} = {total}. sum2 started at 3 and went up once in each of the {rounds} rounds. When x becomes {exit}, x<=22 is false, the loop ends, and printf prints two lines: {output}.',
    'โปรแกรมพิมพ์ {output} ออกมา x มีค่าตั้งแต่ {first} ถึง {last} รวม {rounds} รอบ ในแต่ละรอบ บรรทัด 7 เริ่ม sum1 ใหม่จาก sum2 และ for ในบรรทัด 8 วน x ครั้ง (y = 1 … x) บรรทัด 12 บวก 1 ทุกครั้งที่วน ส่วนบรรทัด 11 บวก sum2 ทุกครั้งที่วนด้วย แต่เฉพาะเมื่อ x%3 เป็น 0 เพราะ if ในบรรทัด 10 ไม่มี { } จึงควบคุมแค่บรรทัด 11 จากนั้นบรรทัด 14 คัดลอก sum1 ไปใส่ sum3 และบรรทัด 15 บวก 1 ให้ sum2 เมื่อจบแต่ละรอบ sum3 เป็น {sums} ค่าขึ้นแล้วกลับลง เพราะทุกรอบเริ่มใหม่จาก sum2 รอบสุดท้ายจึงเป็นตัวตัดสิน sum3: x = {last} ซึ่ง {last}%3 ไม่เป็น 0 บรรทัด 11 จึงไม่ทำงานเลย และบรรทัด 12 บวก 1 ครบ {last} ครั้ง บรรทัด 14 ทำงานก่อนบรรทัด 15 ในรอบนั้น sum2 จึงยังไม่ได้บวก 1 ครั้งสุดท้าย มีค่าน้อยกว่า sum2 ที่พิมพ์ออกมาอยู่ 1 ดังนั้น sum3 = sum2 ในตอนนั้น + {last} = {total} ส่วน sum2 เริ่มที่ 3 และเพิ่มขึ้นรอบละ 1 ครบ {rounds} รอบ เมื่อ x เป็น {exit} เงื่อนไข x<=22 เป็นเท็จ ลูปจบ แล้ว printf พิมพ์สองบรรทัด: {output}',
  ),
  habits: [
    c('int x,y,sum1,sum2 = 3,sum3; gives a value to sum2 only: sum2 starts at 3, and x, y, sum1 and sum3 have no value until a line puts one in.',
      'int x,y,sum1,sum2 = 3,sum3; ให้ค่าเฉพาะ sum2 คือ 3 ส่วน x, y, sum1 และ sum3 ยังไม่มีค่าจนกว่าจะมีบรรทัดใส่ค่าให้'),
    c('for(x=2;x<=22;x++) runs {rounds} rounds: x = {first} … {last}. Count from the real start value, not from 0 or 1.',
      'for(x=2;x<=22;x++) วน {rounds} รอบ: x = {first} … {last} นับจากค่าเริ่มต้นจริง ไม่ใช่จาก 0 หรือ 1'),
    c('An if without { } controls only the next statement: line 11 depends on line 10, but line 12 runs in every pass.',
      'if ที่ไม่มี { } ควบคุมแค่คำสั่งเดียวที่อยู่ถัดไป: บรรทัด 11 ขึ้นกับบรรทัด 10 แต่บรรทัด 12 ทำงานทุกครั้งที่วน'),
    c('When a line sets a box again at the start of every round (sum1 = sum2;), the rounds before cannot change it. Look for such a line before you trace every round: here only the last round decides sum3.',
      'ถ้ามีบรรทัดที่ใส่ค่าใหม่ให้กล่องทุกครั้งที่เริ่มรอบ (sum1 = sum2;) รอบก่อน ๆ จะเปลี่ยนค่านั้นไม่ได้ ให้มองหาบรรทัดแบบนี้ก่อนไล่ทุกรอบ ข้อนี้มีแค่รอบสุดท้ายที่ตัดสิน sum3'),
    c('Write exactly what is printed: two lines, each with the word (sum2, then sum3), the spaces around = and the number.',
      'เขียนให้ตรงกับที่พิมพ์ออกมา: สองบรรทัด แต่ละบรรทัดมีคำ (sum2 แล้วตามด้วย sum3) ช่องว่างรอบเครื่องหมาย = และตัวเลข'),
  ],
  recap: {
    did: c('You answered a question from the POSN camp 1 paper by hand, like the real test, then checked every round of the outer loop against the computer’s recorded trace.',
      'ตอบโจทย์จากข้อสอบ สอวน. ค่าย 1 ด้วยมือเหมือนสอบจริง แล้วตรวจทุกรอบของลูปนอกกับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('sum3 went {sums}: it started again from sum2 every round, so it did not keep growing. sum2 went up by 1 in each of the {rounds} rounds, and the last round (x = {last}) set sum3 to {total}.',
      'sum3 เปลี่ยนเป็น {sums} เพราะเริ่มใหม่จาก sum2 ทุกรอบ จึงไม่ได้เพิ่มขึ้นเรื่อย ๆ ส่วน sum2 เพิ่มขึ้นรอบละ 1 ครบ {rounds} รอบ และรอบสุดท้าย (x = {last}) ทำให้ sum3 เป็น {total}'),
    bigIdea: c('Before tracing every round, look for a line that starts a box again in each round (like sum1 = sum2;). Then only the last round decides the answer: trace that round carefully, and count how often the other boxes change.',
      'ก่อนไล่ทุกรอบ ให้มองหาบรรทัดที่เริ่มค่าในกล่องใหม่ทุกรอบ (เช่น sum1 = sum2;) ถ้ามี รอบสุดท้ายรอบเดียวจะเป็นตัวตัดสินคำตอบ จึงไล่รอบนั้นให้ละเอียด แล้วนับว่ากล่องอื่นเปลี่ยนไปกี่ครั้ง'),
    tryAtHome: c('On paper, change x<=22 to x<=21 and trace only the last round (x = 21): 21%3 is 0, so line 11 runs in every pass. What does sum3 end at? Ask someone at home to check it with you.',
      'บนกระดาษ ลองเปลี่ยน x<=22 เป็น x<=21 แล้วไล่เฉพาะรอบสุดท้าย (x = 21): 21%3 เป็น 0 บรรทัด 11 จึงทำงานทุกครั้งที่วน sum3 จบที่เท่าไร? ชวนคนที่บ้านช่วยตรวจด้วยกัน'),
  },
  notePrompt: c('Which line made the earlier rounds not matter for sum3, and how will you spot a line like it next time?',
    'บรรทัดไหนทำให้รอบก่อน ๆ ไม่มีผลต่อ sum3 และครั้งหน้า{learner}จะสังเกตบรรทัดแบบนี้อย่างไร?'),
  predict,
  narration: {
    // The only decl step is line 4 (x=2 and y = 1 are init steps).
    decl: c('Line 4: int x,y,sum1,sum2 = 3,sum3; makes five boxes. Only sum2 gets a value (3); the others have no value until a line puts one in.',
      'บรรทัด 4: int x,y,sum1,sum2 = 3,sum3; สร้างกล่อง 5 กล่อง มีแค่ sum2 ที่ได้ค่า (3) ส่วนกล่องอื่นยังไม่มีค่าจนกว่าจะมีบรรทัดใส่ค่าให้'),
  },
  // No note on lines 8, 10, 11 or 12: a line note is added to EVERY step of its line (line 8 has 546 steps), so the
  // inner-loop ideas live in the hints, habits and worked answer. Lines 7 and 14 run once a round.
  lineNotes: {
    7: c('Every round starts sum1 again from sum2 here.', 'ทุกรอบเริ่ม sum1 ใหม่จาก sum2 ที่บรรทัดนี้'),
    14: c('sum3 keeps only the value from the latest round.', 'กล่อง sum3 เก็บแค่ค่าของรอบล่าสุด'),
  },
  // Each is the output of a misreading compiled with MSVC 19.51 (scratch variants, not shipped); all are warning-free:
  //   y < x (one pass fewer) -> sum3 = 44; y <= x+1 (one pass more) -> sum3 = 46; sum1 = sum2; moved before the loop
  //   (never reset) -> sum3 = 1599; { } making the if cover sum1++ too -> sum3 = 23; x<22 (one round fewer) -> sum2 = 23
  //   and sum3 = 505. 23 and 505 are real row values (sum2 at the start of the last round; sum3 after x = 21), so each
  //   entry is the whole printed line, never the bare number.
  forbidden: ['sum3 = 44', 'sum3 = 46', 'sum3 = 1599', 'sum3 = 23', 'sum2 = 23', 'sum3 = 505'],
  starter: serializeWorksheet(emptyWorksheet(q1Table)),
  trace: () => import('../traces/posn-2565-q1.trace.json').then(module => module.default as CompiledTrace),
};

// ---- Question 2 --------------------------------------------------------------------------------------------------
// Page 1, question 2 (3 points). Must equal exams/posn-2565-q2.display.txt (test). No compile fixes (standard C).
// Evidence: MSVC 19.51, 2,674 steps, stdout "sum2 = 24\nsum3 = 67\nChar = X\n".
// Rows = the 21 rounds of the outer for (line 6, x = 2 … 22); the inner for (line 9) counts y down from x*2 to 1, so a
// round is 27 to 227 steps (x = 22 is the longest: "Finish this loop" skips its 44 passes).
// sum3 by round (trace): 7, 28, 13, 16, 91, … 946, 67; ch1 at the end of each round: D, E, F … X (the last write in a
// round is the pass with y = 1).
// Columns in the order their lines run (line 15 before line 17), so the default "one line of the loop" wording holds.
const q2Table: TraceTable = {
  round: { line: 6, hl: 'x<=22', var: 'x' },
  columns: [
    { id: 'x', var: 'x', line: 6, code: 'x', at: 'start', guide: 'x++' },
    { id: 'sum2', var: 'sum2', line: 6, code: 'sum2', at: 'start', guide: 'sum2++' },
    // ch1 after line 15's last run in the round (E4 letter input). No faint formula: any formula here would give away
    // that the last pass is y = 1, the point of the question.
    { id: 'ch1', var: 'ch1', line: 15, code: 'ch1 = ch+((x+y)%25);', guide: '' },
    { id: 'sum3', var: 'sum3', line: 17, code: 'sum3 = sum1;', guard: true, guide: 'sum1' },
  ],
  // 21 rounds; spare rows so a (wrong) extra round pauses the replay as "extra".
  example: 1, startRows: 4, maxRows: 24,
};

export const posn2565q2: TraceLesson = {
  format: 'trace', id: 'posn-2565-q2', module: 'posn-nested-loops', order: 33, time: 25,
  title: c('POSN 2565 · Question 2: find the output', 'สอวน. 2565 ข้อ 2: หาผลลัพธ์ของโปรแกรม'),
  paper: theory2565, number: 2, points: 3,
  prompt,
  citation: c('theory2565.pdf · page 1 · question 2', 'theory2565.pdf · หน้า 1 · ข้อ 2'),
  source: source(1, 2),
  code: [
    '#include <stdio.h>',
    '',
    'int main(void) {',
    '  int x,y,sum1,sum2 = 3,sum3;',
    "  char ch = 'A',ch1;",
    '  for(x=2;x<=22;x++)',
    '  {',
    '     sum1 = sum2;',
    '     for(y = (x*2); y > 0; y--)',
    '     {',
    '         if ((x%3)==0)',
    '             sum1 = sum1+sum2;',
    '         else',
    '             sum1++;',
    '         ch1 = ch+((x+y)%25);',
    '     }',
    '     sum3 = sum1;',
    '     sum2++;',
    '  }',
    '  printf("sum2 = %d\\n",sum2);',
    '  printf("sum3 = %d\\n",sum3);',
    '  printf("Char = %c\\n",ch1);',
    '  return 0;',
    '}',
  ].join('\n'),
  // Three lines of words, numbers and a letter, so a text keyboard.
  spacing: 'edges-free', answerInput: 'text',
  table: q2Table,
  // The table loop (line 6) needs no entry. Checked against the trace: a true line-11 check is always followed by
  // line 12, a false one by line 14 (the else on line 13 has no step); line 9's count restarts at each y = (x*2).
  conditions: [
    { line: 9, hl: 'y > 0', role: 'loop' },
    { line: 11, hl: '(x%3)==0', role: 'if', then: 12, else: 14 },
  ],
  copy: {
    workingHelp: c('Optional, like the spare space on the paper. One row for each round of the loop on line 6 (one x). Write x and sum2 as the round starts, then the letter ch1 holds when the loop on line 9 ends, then sum3 after line 17. There is no need to write every pass of the loop on line 9.',
      'ไม่บังคับ เหมือนพื้นที่ว่างในกระดาษข้อสอบ เขียนหนึ่งแถวต่อหนึ่งรอบของลูปในบรรทัด 6 (ค่าของ x หนึ่งค่า) เขียน x และ sum2 ตอนเริ่มรอบ แล้วเขียนตัวอักษรที่ ch1 เก็บไว้ตอนลูปในบรรทัด 9 จบ และ sum3 หลังบรรทัด 17 ไม่ต้องเขียนทุกครั้งที่ลูปในบรรทัด 9 วน'),
    // Rendered as plain text (a table caption, not Prose), so no code token in it.
    workingCaption: c('Working space: one row for each round of the loop on line 6', 'พื้นที่ทด: หนึ่งแถวต่อหนึ่งรอบของลูปในบรรทัด 6'),
    // The quiz answer is a letter: quoted, so "Yes: 'E'." never reads as a word.
    quizRight: c("Yes: '{value}'.", "ใช่แล้ว: '{value}'"),
  },
  // Step 61 = line 15 in round 2 (x = 3), the last pass of the inner loop (y = 1, the only line-15 step with y = 1 in
  // that round): ch1 'F' -> 'E'. The likely slip is 'J', the letter of the first pass (y = 6). Opens with hint 1 (the
  // free replay stops at step 30, the start of round 2; hint 1 opens up to step 67, the start of round 3).
  quiz: [{
    at: 61, var: 'ch1',
    prompt: c("Round 2: x is {x}, and the loop on line 9 has counted y down to {y}. ch1 is '{before}' right now. Line 15 runs: ch1 = ch+((x+y)%25), and ch is '{ch}'. What will ch1 be?",
      "รอบที่ 2: x เป็น {x} และลูปในบรรทัด 9 นับ y ลงมาถึง {y} แล้ว ตอนนี้ ch1 เป็น '{before}' บรรทัด 15 ทำงาน: ch1 = ch+((x+y)%25) และ ch เป็น '{ch}' แล้ว ch1 จะเป็นตัวอักษรอะไร?"),
    why: c("(x+y)%25 is ({x}+{y})%25 here, so ch1 is '{ch}' moved that many letters on. y counts down, so this pass (y = {y}) is the last one of the round: its letter is the one ch1 keeps.",
      "ตอนนี้ (x+y)%25 คือ ({x}+{y})%25 ดังนั้น ch1 จึงเป็น '{ch}' ที่เลื่อนไปเท่านั้นตัว y นับถอยหลัง การวนครั้งนี้ (y = {y}) จึงเป็นครั้งสุดท้ายของรอบ ตัวอักษรของครั้งนี้คือค่าที่ ch1 เก็บไว้"),
    notYet: c("Not yet. Use x and y as they are in the memory boxes now, not the first y of the round: work out (x+y)%25, then count that many letters on from '{ch}'.",
      "ยังไม่ใช่ ใช้ค่า x และ y ที่อยู่ในกล่องความจำตอนนี้ ไม่ใช่ y ค่าแรกของรอบ คิด (x+y)%25 แล้วนับจาก '{ch}' ไปเท่านั้นตัว"),
  }],
  hints: [
    { ...c('Start with the example round (x = 2). Line 8 puts sum2 in sum1. The for on line 9 starts y at x*2 and counts it down while y > 0. In each pass the if/else on lines 11 to 14 runs exactly one of its two lines, and line 15 runs every time, writing a new letter into ch1. What is y on the last pass, and which pass writes the letter that ch1 keeps?',
      '{learner}ลองเริ่มจากรอบตัวอย่าง (x = 2): บรรทัด 8 ใส่ sum2 ลงใน sum1 แล้ว for ในบรรทัด 9 เริ่ม y ที่ x*2 และนับลงทีละ 1 ขณะที่ y > 0\nในการวนแต่ละครั้ง if/else ในบรรทัด 11 ถึง 14 ทำแค่บรรทัดเดียวจากสองบรรทัด ส่วนบรรทัด 15 ทำงานทุกครั้งและเขียนตัวอักษรใหม่ลงใน ch1\nการวนครั้งสุดท้ายมี y เป็นเท่าไร และตัวอักษรที่ ch1 เก็บไว้มาจากการวนครั้งไหน?'),
      math: [
        c('In one round: sum1 = sum2, then y = 2 × x, (2 × x) − 1, …, 1: 2 × x passes.',
          'ในหนึ่งรอบ: sum1 = sum2 แล้ว y = 2 × x, (2 × x) − 1, …, 1 รวม 2 × x รอบย่อย'),
        c('Each pass adds sum2 when x%3 == 0, and 1 otherwise.',
          'ทุกรอบย่อยบวก sum2 เมื่อ x%3 == 0 และบวก 1 ในกรณีอื่น'),
        c('So a round ends with sum1 = sum2 + (2 × x) when x%3 ≠ 0, and with sum1 = sum2 + (2 × x × sum2) when x%3 == 0.',
          'หนึ่งรอบจึงจบด้วย sum1 = sum2 + (2 × x) เมื่อ x%3 ≠ 0 และ sum1 = sum2 + (2 × x × sum2) เมื่อ x%3 == 0'),
        c('Every pass sets ch1 = ch + (x+y)%25, with ch = \'A\', and the last pass has y = 1.',
          'ทุกรอบย่อยตั้ง ch1 = ch + (x+y)%25 โดย ch = \'A\' และรอบย่อยสุดท้ายมี y = 1'),
      ] },
    { ...c('Line 8 starts sum1 again from sum2 in every round, and lines 15 and 17 replace ch1 and sum3, so the printed sum3 and letter come from the last round only. In the last round, is x%3 zero? If not, the else runs in every pass: how many passes does y = x*2 … 1 give? sum2 goes up by 1 in every round: how many rounds are there from x = 2? Then write the three lines the way printf prints them: sum2, sum3 and Char with a capital C, each with the spaces around = and its value.',
      'บรรทัด 8 เริ่ม sum1 ใหม่จาก sum2 ทุกรอบ และบรรทัด 15 กับ 17 แทนที่ค่า ch1 และ sum3 เดิม sum3 และตัวอักษรที่พิมพ์ออกมาจึงมาจากรอบสุดท้ายรอบเดียว\n{learner}ลองดูว่าในรอบสุดท้าย x%3 เป็น 0 หรือไม่\nถ้าไม่เป็น else จะทำงานทุกครั้งที่วน แล้ว y ตั้งแต่ x*2 ลงมาถึง 1 วนกี่ครั้ง?\nส่วน sum2 เพิ่มขึ้น 1 ทุกรอบ ตั้งแต่ x = 2 มีกี่รอบ?\nแล้วเขียนคำตอบตามที่ printf พิมพ์ทั้งสามบรรทัด: sum2 แล้ว sum3 และ Char ที่ขึ้นต้นด้วย C ตัวใหญ่ แต่ละบรรทัดมีช่องว่างรอบเครื่องหมาย = แล้วตามด้วยค่า'),
      math: [
        c('x runs {first} … {last}: {rounds} rounds, so sum2 ends at 3 + {rounds} = 24.',
          'x เป็น {first} … {last} รวม {rounds} รอบ sum2 จึงจบที่ 3 + {rounds} = 24'),
        c('The last round, x = {last}: sum2 starts it at 3 + 20 = 23, and {last}%3 = 1, so all 2 × {last} = 44 passes add 1.',
          'รอบสุดท้าย x = {last}: ตอนเริ่มรอบ sum2 มีค่า 3 + 20 = 23 และ {last}%3 = 1 ทั้ง 2 × {last} = 44 รอบย่อยจึงบวกทีละ 1'),
        c('So sum1 = 23 + 44 = {total}, and line 17 copies it: sum3 = {total}.',
          'ดังนั้น sum1 = 23 + 44 = {total} แล้วบรรทัด 17 คัดลอกค่านี้: sum3 = {total}'),
        c('The last pass has y = 1: ch1 = \'A\' + ({last} + 1)%25 = \'A\' + 23 = \'X\'.',
          'รอบย่อยสุดท้ายมี y = 1: ch1 = \'A\' + ({last} + 1)%25 = \'A\' + 23 = \'X\''),
        c('printf prints three lines: {output}.',
          'printf พิมพ์สามบรรทัด: {output}'),
      ] },
  ],
  // No {series}: the column before the guard is ch1 (letters). {sums} = sum3 after each round; it lists 946, which is
  // why that trap is forbidden as a whole printed line. The letter of the last round is stated only by {output}.
  worked: c(
    "The program prints {output}. x runs from {first} to {last}: {rounds} rounds. In each round, line 8 starts sum1 again from sum2, and the for on line 9 counts y down from x*2 to 1: x*2 passes. In each pass the if/else runs one line: line 12 adds sum2 when x%3 is 0, otherwise line 14 adds 1. Line 15 runs in every pass and writes a new letter into ch1: 'A' moved on by (x+y)%25. After the inner loop, line 17 copies sum1 into sum3 and line 18 adds 1 to sum2. After each round sum3 is {sums}: every round starts again from sum2 and writes ch1 again, so the last round decides both: x = {last}, {last}%3 is not 0, so the else runs in all {last}*2 passes. Line 17 runs before line 18, so in that round sum2 has not had its last ++ yet: it is one less than the sum2 that is printed, and sum3 = that sum2 + {last}*2 = {total}. y counts down, so the last pass has y = 1, and the letter ch1 keeps is 'A' moved on by ({last}+1)%25. sum2 started at 3 and went up once in each of the {rounds} rounds. When x becomes {exit}, x<=22 is false, the loop ends, and printf prints three lines: {output}.",
    "โปรแกรมพิมพ์ {output} ออกมา x มีค่าตั้งแต่ {first} ถึง {last} รวม {rounds} รอบ ในแต่ละรอบ บรรทัด 8 เริ่ม sum1 ใหม่จาก sum2 และ for ในบรรทัด 9 นับ y ถอยหลังจาก x*2 ลงมาถึง 1 รวม x*2 ครั้ง ในการวนแต่ละครั้ง if/else ทำแค่หนึ่งบรรทัด: บรรทัด 12 บวก sum2 เมื่อ x%3 เป็น 0 ไม่อย่างนั้นบรรทัด 14 บวก 1 ส่วนบรรทัด 15 ทำงานทุกครั้งและเขียนตัวอักษรใหม่ลงใน ch1 คือ 'A' ที่เลื่อนไป (x+y)%25 ตัว เมื่อลูปในจบ บรรทัด 17 คัดลอก sum1 ไปใส่ sum3 และบรรทัด 18 บวก 1 ให้ sum2 เมื่อจบแต่ละรอบ sum3 เป็น {sums} ทุกรอบเริ่มใหม่จาก sum2 และเขียน ch1 ใหม่ รอบสุดท้ายจึงเป็นตัวตัดสินทั้งสองค่า: x = {last} ซึ่ง {last}%3 ไม่เป็น 0 ส่วน else จึงทำงานครบทั้ง {last}*2 ครั้ง บรรทัด 17 ทำงานก่อนบรรทัด 18 ในรอบนั้น sum2 จึงยังไม่ได้บวก 1 ครั้งสุดท้าย มีค่าน้อยกว่า sum2 ที่พิมพ์ออกมาอยู่ 1 ดังนั้น sum3 = sum2 ในตอนนั้น + {last}*2 = {total} ส่วน y นับถอยหลัง การวนครั้งสุดท้ายจึงมี y = 1 ตัวอักษรที่ ch1 เก็บไว้คือ 'A' ที่เลื่อนไป ({last}+1)%25 ตัว ส่วน sum2 เริ่มที่ 3 และเพิ่มขึ้นรอบละ 1 ครบ {rounds} รอบ เมื่อ x เป็น {exit} เงื่อนไข x<=22 เป็นเท็จ ลูปจบ แล้ว printf พิมพ์สามบรรทัด: {output}",
  ),
  habits: [
    c("char ch = 'A',ch1; gives a value to ch only: ch holds the letter A and never changes. ch1 gets its first letter on line 15.",
      "char ch = 'A',ch1; ให้ค่าเฉพาะ ch คือตัวอักษร A และ ch ไม่เปลี่ยนเลย ส่วน ch1 ได้ตัวอักษรแรกที่บรรทัด 15"),
    c('for(y = (x*2); y > 0; y--) counts down: y starts at x*2, and the last pass has y = 1, because y > 0 is false at 0. A box written in every pass ends with the value of the last pass.',
      'for(y = (x*2); y > 0; y--) นับถอยหลัง: y เริ่มที่ x*2 และการวนครั้งสุดท้ายมี y = 1 เพราะ y > 0 เป็นเท็จเมื่อ y เป็น 0 กล่องที่ถูกเขียนทุกครั้งที่วนจะเหลือค่าของการวนครั้งสุดท้าย'),
    c('An if with an else runs exactly one of its two lines in every pass; line 15, after the else, runs every time.',
      'if ที่มี else ทำแค่บรรทัดเดียวจากสองบรรทัดในการวนแต่ละครั้ง ส่วนบรรทัด 15 ที่อยู่หลัง else ทำงานทุกครั้ง'),
    c("In ASCII, the letter code computers use, capital letters are numbered in order, so a letter plus a number moves that many letters on: 'A' + 2 is 'C'. (x+y)%25 is never more than 24, so ch1 is always a letter from A to Y.",
      "ใน ASCII ซึ่งเป็นรหัสตัวอักษรที่คอมพิวเตอร์ใช้ ตัวอักษรพิมพ์ใหญ่มีรหัสเรียงตามลำดับ ตัวอักษรบวกตัวเลขจึงเลื่อนไปเท่านั้นตัว: 'A' + 2 คือ 'C' และ (x+y)%25 ไม่เกิน 24 ค่าของ ch1 จึงเป็นตัวอักษรตั้งแต่ A ถึง Y เสมอ"),
    c('Write exactly what is printed: three lines, sum2, sum3 and Char with a capital C, each with the spaces around = and its value.',
      'เขียนให้ตรงกับที่พิมพ์ออกมา: สามบรรทัด คือ sum2 แล้ว sum3 และ Char ที่ขึ้นต้นด้วย C ตัวใหญ่ แต่ละบรรทัดมีช่องว่างรอบเครื่องหมาย = แล้วตามด้วยค่า'),
  ],
  recap: {
    did: c('You answered a question from the POSN camp 1 paper by hand, like the real test, then checked every round of the outer loop against the computer’s recorded trace.',
      'ตอบโจทย์จากข้อสอบ สอวน. ค่าย 1 ด้วยมือเหมือนสอบจริง แล้วตรวจทุกรอบของลูปนอกกับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('sum3 went {sums}, starting again from sum2 every round, and ch1 ended every round on the letter of its last pass, y = 1. The last round (x = {last}) set both, and sum2 went up once in each of the {rounds} rounds.',
      'sum3 เปลี่ยนเป็น {sums} โดยเริ่มใหม่จาก sum2 ทุกรอบ และทุกรอบ ch1 จบที่ตัวอักษรของการวนครั้งสุดท้าย คือ y = 1 รอบสุดท้าย (x = {last}) เป็นตัวกำหนดทั้งสองค่า ส่วน sum2 เพิ่มขึ้นรอบละ 1 ครบ {rounds} รอบ'),
    bigIdea: c('A box written in every pass keeps only the last pass’s value, so find which pass is last: a loop that counts down ends at its smallest value. And a box started again every round (sum1 = sum2;) makes only the last round count.',
      'กล่องที่ถูกเขียนทุกครั้งที่วนจะเหลือแค่ค่าของการวนครั้งสุดท้าย จึงต้องหาให้ได้ว่าครั้งไหนคือครั้งสุดท้าย ลูปที่นับถอยหลังจะจบที่ค่าน้อยที่สุด และกล่องที่เริ่มใหม่ทุกรอบ (sum1 = sum2;) ทำให้มีแค่รอบสุดท้ายที่มีผล'),
    tryAtHome: c('On paper, trace round 1 (x = 2) again with y counting up: for(y = 1; y <= x*2; y++). Which letter does ch1 keep now? Ask someone at home to check it with you.',
      'บนกระดาษ ลองไล่รอบที่ 1 (เมื่อ x = 2) ใหม่ โดยให้ y นับขึ้น: for(y = 1; y <= x*2; y++) ตอนนี้ ch1 เก็บตัวอักษรอะไรไว้? ชวนคนที่บ้านช่วยตรวจด้วยกัน'),
  },
  notePrompt: c('Which pass of the inner loop decided ch1, and how will you find the last pass of a loop next time?',
    'การวนครั้งไหนของลูปในที่ตัดสินค่า ch1 และครั้งหน้า{learner}จะหาการวนครั้งสุดท้ายของลูปอย่างไร?'),
  predict,
  // Two decl steps (line 4 ints, line 5 chars): one narration.decl would replace both, so lineNotes carry the detail.
  narration: {},
  // No note on lines 9, 11, 12, 14 or 15: a line note is added to EVERY step of its line (line 9 has 1,050 steps).
  lineNotes: {
    // Thai notes start with a word: a leading symbol would run into the line number before it.
    4: c('Only sum2 gets a value here (3); the other boxes have none yet.', 'บรรทัดนี้ให้ค่าเฉพาะ sum2 (3) กล่องอื่นยังไม่มีค่า'),
    5: c('ch holds the letter A and never changes; ch1 has no value yet.', 'กล่อง ch เก็บตัวอักษร A และไม่เปลี่ยนเลย ส่วน ch1 ยังไม่มีค่า'),
    8: c('Every round starts sum1 again from sum2 here.', 'ทุกรอบเริ่ม sum1 ใหม่จาก sum2 ที่บรรทัดนี้'),
    17: c('sum3 keeps only the value from the latest round.', 'กล่อง sum3 เก็บแค่ค่าของรอบล่าสุด'),
    22: c('%c prints ch1 as a letter.', 'รูปแบบ %c พิมพ์ ch1 เป็นตัวอักษร'),
  },
  // Each is the output of a misreading compiled with MSVC 19.51 (scratch variants, not shipped); all are warning-free:
  //   y >= 0 (one pass more, the last with y = 0) -> sum3 = 68 and Char = W; y counting up 1 … x*2 -> Char = Q;
  //   y = x (half the passes) -> sum3 = 45; x<22 (one round fewer) -> sum3 = 946 and Char = W.
  //   The y = x misreading still prints Char = X and sum2 = 24, so only its sum3 line is forbidden; 946 is a real row
  //   value (sum3 after x = 21), and W and Q are real ch1 values, so each entry is the whole printed line.
  forbidden: ['Char = W', 'Char = Q', 'sum3 = 68', 'sum3 = 45', 'sum3 = 946'],
  starter: serializeWorksheet(emptyWorksheet(q2Table)),
  trace: () => import('../traces/posn-2565-q2.trace.json').then(module => module.default as CompiledTrace),
};

// ---- Question 9 --------------------------------------------------------------------------------------------------
// Page 5, question 9 (1 point). Must equal exams/posn-2565-q9.display.txt (test). No compile fixes (standard C).
// Evidence: MSVC 19.51, 6,472 steps (the largest trace so far, inside the 8000-step budget), stdout "Sum = 1050\n".
// E3 event rows + E13 bands: a row for each pass of the y loop (line 5) where line 6 is true, grouped by the x loop
// (line 4). 21 rows: x = 0, 3, … 18, each with y = 82, 41, 0. Line 5's false checks only end a band; the x <= 20 false
// check (x = 21) is {exit}. {bands} is 21 (every x pass, most with no row), so the text never uses it or {perBand}.
// Both loops hold the rows, so the replay shows no "Finish this loop" (E7); Next row jumps from row to row.
// No {series}: the column before the guard is y, whose values add up to 861, not the printed sum. {sums} = sum after
// each row: 82, 123, 123, 208, … 1050 (none is a trap output).
const q9Table: TraceTable = {
  round: { line: 5, hl: 'y > -1', var: 'y' },
  rowsWhen: [{ line: 6, hl: '(x%3 == 0)&&(y%41)==0' }],
  outer: { line: 4, hl: 'x <= 20', var: 'x' },
  columns: [
    // No faint formulas for x and y: 'x+3' or 'y-41' would give away the key idea of the question.
    { id: 'x', var: 'x', line: 6, code: 'x', at: 'start', guide: '' },
    { id: 'y', var: 'y', line: 6, code: 'y', at: 'start', guide: '' },
    { id: 'sum', var: 'sum', line: 7, code: 'sum = sum + x + y;', guard: true, guide: 'sum + x + y' },
  ],
  // 21 rows; spare rows so a (wrong) extra row pauses the replay as "extra" at the x loop's exit.
  example: 1, startRows: 4, maxRows: 24,
};

export const posn2565q9: TraceLesson = {
  format: 'trace', id: 'posn-2565-q9', module: 'posn-nested-loops', order: 19, time: 15,
  title: c('POSN 2565 · Question 9: find the output', 'สอวน. 2565 ข้อ 9: หาผลลัพธ์ของโปรแกรม'),
  paper: theory2565, number: 9, points: 1,
  prompt,
  citation: c('theory2565.pdf · page 5 · question 9', 'theory2565.pdf · หน้า 5 · ข้อ 9'),
  source: source(5, 9),
  code: [
    '#include <stdio.h>',
    'int x,y,sum = 0;',
    'int main(void) {',
    '  for(x = 0; x <= 20; x++)',
    '     for(y=100; y > -1; y--)',
    '         if ((x%3 == 0)&&(y%41)==0)',
    '             sum = sum + x + y;',
    '  printf("Sum = %d\\n",sum);',
    '  return 0;',
    '}',
  ].join('\n'),
  // "Sum = 1050": a word and spaces, so a text keyboard.
  spacing: 'edges-free', answerInput: 'text',
  table: q9Table,
  // The rows' loop (line 5) reads as a loop with no entry. The outer for (line 4) is a 'loop', as table.outer requires;
  // the row check (line 6) is an if whose then-line is 7. conditionProblems() = [] against the trace.
  conditions: [
    { line: 4, hl: 'x <= 20', role: 'loop' },
    { line: 6, hl: '(x%3 == 0)&&(y%41)==0', role: 'if', then: 7 },
  ],
  copy: {
    // Two loops: say what a row is in plain words (rowCopy's "each pass of the loop" could mean either loop).
    workingHelp: c('Optional, like the spare space on the paper. Write one row for each time line 6 is true, in order: x and y at that moment, then the sum line 7 makes. There is no need to write the passes where line 6 is false.',
      'ไม่บังคับ เหมือนพื้นที่ว่างในกระดาษข้อสอบ เขียนหนึ่งแถวทุกครั้งที่บรรทัด 6 เป็นจริง เรียงตามลำดับ: x และ y ในตอนนั้น แล้วตามด้วย sum ที่บรรทัด 7 คำนวณได้ ไม่ต้องเขียนครั้งที่บรรทัด 6 เป็นเท็จ'),
    workingCaption: c('Working space: one row for each time line 6 is true', 'พื้นที่ทด: เขียนหนึ่งแถวทุกครั้งที่บรรทัด 6 เป็นจริง'),
  },
  // Step 184 = line 7 in row 2 (x = 0, y = 41): sum 82 -> 123. Opens with hint 1 (the free replay stops at step 183,
  // row 2's TRUE check on line 6; hint 1 opens up to step 307, row 3's).
  quiz: [{
    at: 184, var: 'sum',
    prompt: c('Row 2: line 6 is true for x = {x} and y = {y}, so line 7 runs: sum = sum + x + y. sum is {before} right now. What will sum be?',
      'แถวที่ 2: บรรทัด 6 เป็นจริงเมื่อ x = {x} และ y = {y} บรรทัด 7 จึงทำงาน: sum = sum + x + y ตอนนี้ sum เป็น {before} แล้ว sum จะเป็นเท่าไร?'),
    why: c('Line 7 adds x and y to the sum already in the box: {before} + {x} + {y}. The passes between the two rows failed line 6 and added nothing.',
      'บรรทัด 7 บวก x และ y เข้ากับ sum ที่อยู่ในกล่อง: {before} + {x} + {y} ส่วนการวนลูประหว่างสองแถวนี้ไม่ผ่านบรรทัด 6 จึงไม่ได้บวกอะไรเพิ่ม'),
    notYet: c('Not yet. Line 7 adds both x ({x}) and y ({y}) to the sum in the box ({before}); the passes between the rows added nothing.',
      'ยังไม่ใช่ บรรทัด 7 บวกทั้ง x ({x}) และ y ({y}) เข้ากับ sum ในกล่อง ({before}) ส่วนการวนลูประหว่างสองแถวนี้ไม่ได้บวกอะไรเพิ่ม'),
  }],
  hints: [
    { ...c('Line 7 runs only when line 6 is true, and && needs both parts to be true. Take them one at a time. x%3 == 0: which x from 0 to 20 divide by 3? Check x = 0 too: what is 0%3? (y%41)==0: y counts down from 100 while y > -1 is true, so what is the last y, and which y divide by 41?',
      'บรรทัด 7 ทำงานเฉพาะเมื่อบรรทัด 6 เป็นจริง และ && ต้องจริงทั้งสองฝั่ง\n{learner}ลองดูทีละฝั่ง: x%3 == 0 คือ x ตั้งแต่ 0 ถึง 20 ค่าไหนหารด้วย 3 ลงตัว?\nอย่าลืมตรวจ x = 0 ด้วย: 0%3 ได้เท่าไร?\nส่วน (y%41)==0 นั้น y นับถอยหลังจาก 100 ขณะที่ y > -1 เป็นจริง แล้ว y ค่าสุดท้ายคือเท่าไร และ y ค่าไหนหารด้วย 41 ลงตัว?'),
      math: [
        c('&& is true only when both parts are true: x%3 == 0 and (y%41)==0.',
          '&& เป็นจริงเมื่อทั้งสองส่วนเป็นจริงเท่านั้น: x%3 == 0 และ (y%41)==0'),
        c('x%3 == 0: x is a multiple of 3, and 0 counts: 0%3 = 0.',
          'x%3 == 0: x เป็นพหุคูณของ 3 และ 0 ก็นับ เพราะ 0%3 = 0'),
        c('(y%41)==0: y is a multiple of 41; y counts down 100, 99, …, 0, since y > -1 lets 0 in.',
          '(y%41)==0: y เป็นพหุคูณของ 41 โดย y นับลง 100, 99, …, 0 เพราะ y > -1 ยอมให้ 0 เข้าลูปด้วย'),
        c('Each time both hold, line 7 adds x + y to sum.',
          'ทุกครั้งที่จริงทั้งคู่ บรรทัด 7 บวก x + y เข้า sum'),
      ] },
    { ...c('Line 7 runs once for every pair of an x that passes x%3 == 0 and a y that passes (y%41)==0, and each run adds x + y. y > -1 lets y = 0 in, and 0%41 is 0, so y = 0 counts. Add the two parts separately: how many x pass, and what do the y that pass add up to for one x? Then each x is added once for every y that passes. Write the answer the way printf prints it: the word Sum with a capital S, the spaces around =, then the number.',
      'บรรทัด 7 ทำงานหนึ่งครั้งต่อทุกคู่ของ x ที่ผ่าน x%3 == 0 กับ y ที่ผ่าน (y%41)==0 และแต่ละครั้งบวก x + y\nเงื่อนไข y > -1 ยอมให้ y = 0 ผ่าน และ 0%41 ได้ 0 ดังนั้น y = 0 ก็นับด้วย\n{learner}ลองแยกบวกสองส่วน: x ที่ผ่านมีกี่ค่า และ y ที่ผ่านรวมกันได้เท่าไรต่อ x หนึ่งค่า?\nจากนั้น x แต่ละค่าถูกบวกหนึ่งครั้งต่อ y ที่ผ่านแต่ละค่า\nแล้วเขียนคำตอบตามที่ printf พิมพ์: คำว่า Sum ที่ขึ้นต้นด้วย S ตัวใหญ่ ช่องว่างรอบเครื่องหมาย = แล้วตามด้วยตัวเลข'),
      math: [
        c('x passes for {first}, 3, 6, …, {last}: 7 values.',
          'x ที่ผ่านคือ {first}, 3, 6, …, {last} รวม 7 ค่า'),
        c('y passes for 82, 41 and 0: 3 values, so line 7 runs 7 × 3 = {rounds} times.',
          'y ที่ผ่านคือ 82, 41 และ 0 รวม 3 ค่า บรรทัด 7 จึงทำงาน 7 × 3 = {rounds} ครั้ง'),
        c('The y parts, for each x: 82 + 41 + 0 = 123; for all 7 values of x: 7 × 123 = 861.',
          'ส่วนของ y ต่อ x หนึ่งค่า: 82 + 41 + 0 = 123 และสำหรับค่าของ x ทั้ง 7 ค่า: 7 × 123 = 861'),
        c('The x parts: each x is added 3 times: 3 × (0 + 3 + 6 + 9 + 12 + 15 + 18) = 3 × 63 = 189.',
          'ส่วนของ x: แต่ละ x ถูกบวก 3 ครั้ง: 3 × (0 + 3 + 6 + 9 + 12 + 15 + 18) = 3 × 63 = 189'),
        c('sum = 861 + 189 = {total}, and printf prints {output}.',
          'sum = 861 + 189 = {total} แล้ว printf พิมพ์ {output}'),
      ] },
  ],
  // 123 = 82 + 41 + 0, 861 = 7 × 123, 63 = 0 + 3 + … + 18 and 189 = 3 × 63 are facts of the printed code, not the
  // answer; {total} is the answer, and 861 + 189 adds up to it.
  worked: c(
    'The program prints {output}. The outer for on line 4 runs x = 0 … 20, and for each x the inner for on line 5 counts y down from 100 while y > -1 is true, so the last y is 0, not 1. Line 7 runs only when line 6 is true, and && needs both parts. x%3 == 0 holds for x = {first}, 3, 6, …, {last}: 7 values, and x = 0 counts, because 0%3 is 0. (y%41)==0 holds for y = 82, 41 and 0: 0%41 is 0 too. So line 7 runs {rounds} times, three for each of those 7 x values, and each time adds x + y. The y parts add 82 + 41 + 0 = 123 for each x: 7 × 123 = 861. The x parts add each x three times: 3 × (0 + 3 + 6 + 9 + 12 + 15 + 18) = 3 × 63 = 189. So sum = 861 + 189 = {total}. When x becomes {exit}, x <= 20 is false, the outer loop ends, and printf prints {output}.',
    'โปรแกรมพิมพ์ {output} ออกมา for ชั้นนอกในบรรทัด 4 วน x = 0 … 20 และสำหรับ x แต่ละค่า for ชั้นในในบรรทัด 5 นับ y ถอยหลังจาก 100 ขณะที่ y > -1 เป็นจริง y ค่าสุดท้ายจึงเป็น 0 ไม่ใช่ 1 บรรทัด 7 ทำงานเฉพาะเมื่อบรรทัด 6 เป็นจริง และ && ต้องจริงทั้งสองฝั่ง x%3 == 0 เป็นจริงเมื่อ x = {first}, 3, 6, …, {last} รวม 7 ค่า และ x = 0 ก็นับด้วย เพราะ 0%3 ได้ 0 ส่วน (y%41)==0 เป็นจริงเมื่อ y = 82, 41 และ 0 เพราะ 0%41 ก็ได้ 0 บรรทัด 7 จึงทำงาน {rounds} ครั้ง คือ x ที่ผ่านแต่ละค่าได้ 3 ครั้ง และแต่ละครั้งบวก x + y ส่วนของ y รวมได้ 82 + 41 + 0 = 123 ต่อ x หนึ่งค่า: 7 × 123 = 861 ส่วนของ x บวก x แต่ละค่าสามครั้ง: 3 × (0 + 3 + 6 + 9 + 12 + 15 + 18) = 3 × 63 = 189 ดังนั้น sum = 861 + 189 = {total} เมื่อ x เป็น {exit} เงื่อนไข x <= 20 เป็นเท็จ ลูปนอกจบ แล้ว printf พิมพ์ {output}',
  ),
  habits: [
    c('int x,y,sum = 0; sits outside main, so x, y and sum all start at 0: C sets variables outside functions to 0.',
      'int x,y,sum = 0; อยู่นอก main ตัวแปร x, y และ sum จึงเริ่มที่ 0 ทั้งหมด เพราะภาษา C ตั้งค่าตัวแปรที่อยู่นอกฟังก์ชันเป็น 0'),
    c('A for or an if without { } controls only the next statement: the for on line 5 is the whole body of the for on line 4, line 6 is the whole body of line 5, and printf on line 8 runs once, after both loops.',
      'for หรือ if ที่ไม่มี { } ควบคุมแค่คำสั่งเดียวที่อยู่ถัดไป: for ในบรรทัด 5 คือทั้งหมดในลูปของบรรทัด 4 บรรทัด 6 คือทั้งหมดในลูปของบรรทัด 5 และ printf ในบรรทัด 8 ทำงานครั้งเดียวหลังลูปทั้งสองจบ'),
    c('Check both ends of a loop that counts down: for(y=100; y > -1; y--) runs y = 100 … 0, because y > -1 is still true at 0.',
      'ตรวจทั้งสองปลายของลูปที่นับถอยหลัง: for(y=100; y > -1; y--) วน y = 100 … 0 เพราะ y > -1 ยังเป็นจริงเมื่อ y เป็น 0'),
    c('Check the value 0 as well: 0%3 and 0%41 are both 0, so x = 0 and y = 0 pass their checks.',
      'อย่าลืมตรวจค่า 0 ด้วย: 0%3 และ 0%41 เป็น 0 ทั้งคู่ x = 0 และ y = 0 จึงผ่านเงื่อนไขของตัวเอง'),
    c('&& is true only when both sides are true. List what passes each side on its own, then every pair of one x and one y reaches line 7.',
      '&& เป็นจริงเมื่อทั้งสองฝั่งเป็นจริงเท่านั้น เขียนค่าที่ผ่านแต่ละฝั่งแยกกันก่อน แล้วทุกคู่ของ x หนึ่งค่ากับ y หนึ่งค่าจะไปถึงบรรทัด 7'),
    c('Write exactly what is printed: the word Sum with a capital S, the spaces around =, then the number.',
      'เขียนให้ตรงกับที่พิมพ์ออกมา: คำว่า Sum ที่ขึ้นต้นด้วย S ตัวใหญ่ ช่องว่างรอบเครื่องหมาย = แล้วตามด้วยตัวเลข'),
  ],
  recap: {
    did: c('You answered a question from the POSN camp 1 paper by hand, like the real test, then checked each time line 7 ran against the computer’s recorded trace.',
      'ตอบโจทย์จากข้อสอบ สอวน. ค่าย 1 ด้วยมือเหมือนสอบจริง แล้วตรวจทุกครั้งที่บรรทัด 7 ทำงานกับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('Line 6 was checked for every x and every y, but line 7 ran only {rounds} times: for x = {first}, 3, …, {last}, each with y = 82, 41 and 0. sum went {sums}.',
      'บรรทัด 6 ถูกตรวจทุกค่า x และทุกค่า y แต่บรรทัด 7 ทำงานแค่ {rounds} ครั้ง คือเมื่อ x = {first}, 3, …, {last} แต่ละค่าคู่กับ y = 82, 41 และ 0 ส่วน sum เปลี่ยนเป็น {sums}'),
    bigIdea: c('With two loops and an && check, list what passes each side on its own, then pair them up instead of tracing every pass. And check the ends: x = 0 passes x%3 == 0, and y > -1 lets y = 0 in.',
      'เมื่อมีลูปสองชั้นและเงื่อนไข && ให้เขียนค่าที่ผ่านแต่ละฝั่งแยกกัน แล้วจับคู่ แทนการไล่ทุกรอบ และตรวจปลายทั้งสองด้าน: x = 0 ผ่าน x%3 == 0 และ y > -1 ยอมให้ y = 0 ผ่าน'),
    tryAtHome: c('On paper, change y > -1 to y > 0 and work out the new sum without tracing every pass: which pairs are gone? Ask someone at home to check it with you.',
      'บนกระดาษ ลองเปลี่ยน y > -1 เป็น y > 0 แล้วหาค่า sum ใหม่โดยไม่ต้องไล่ทุกรอบ คู่ไหนหายไปบ้าง? ชวนคนที่บ้านช่วยตรวจด้วยกัน'),
  },
  notePrompt: c('Which value was easiest to miss, x = 0 or y = 0, and how will you check the ends of a loop next time?',
    'ค่าไหนพลาดง่ายที่สุด x = 0 หรือ y = 0 และครั้งหน้า{learner}จะตรวจปลายของลูปอย่างไร?'),
  predict,
  narration: {
    // The only decl step is line 2 (x = 0 and y=100 are init steps).
    decl: c('Line 2: int x,y,sum = 0; makes three boxes outside main: x, y and sum. C sets all three to 0 before main starts.',
      'บรรทัด 2: int x,y,sum = 0; สร้างกล่อง 3 กล่องไว้นอก main คือ x, y และ sum ภาษา C ตั้งค่าทั้งสามกล่องเป็น 0 ก่อน main เริ่มทำงาน'),
  },
  // No note on lines 4-7: a line note is added to EVERY step of its line (line 5 has 4,284 steps, line 6 2,121).
  lineNotes: {
    8: c('This runs once, after both loops have ended.', 'บรรทัดนี้ทำงานครั้งเดียว หลังจากลูปทั้งสองจบแล้ว'),
  },
  // Each is the output of a misreading compiled with MSVC 19.51 (scratch variants, not shipped; stdout "Sum = N"), all
  // warning-free: y > 0 (y = 0 missed) -> 987; x from 1 (x = 0 missed) -> 927; both -> 864; || for && -> 43876. None is
  // a real row value, so the bare numbers are forbidden.
  forbidden: ['987', '927', '864', '43876'],
  starter: serializeWorksheet(emptyWorksheet(q9Table)),
  trace: () => import('../traces/posn-2565-q9.trace.json').then(module => module.default as CompiledTrace),
};

// ---- Question 3 --------------------------------------------------------------------------------------------------
// Page 2, question 3 (3.5 points). Indents measured on the page image (Courier New): 4 / 4 / 7 / 8 / 12 / 16 / 12 / 16 /
// 12 / 16 / 8 spaces for lines 7-17, a blank line 18, then 4 / 4 / 2; "%c  %c" has two spaces and "Char = %c   %c"
// three (character columns on the 200 dpi render). Must equal exams/posn-2565-q3.display.txt (test). No compile fixes.
// Evidence: MSVC 19.51, 3,863 steps, stdout "B  U\nB  V\nB  W\nB  X\nB  Y\nB  Z\nChar = B   Z\n".
// 25 x 30 = 750 inner passes, and line 16 prints in six of them (x+y = 50). Rows (E3 + E13): table.round is the inner for
// (line 9) with the outer for as the bands (x = 20 … 25 each make one row), and a row is a pass where line 15 is true.
// ch3 and ch4 are read at the end of the row (at: 'end'), which is when line 16 has printed them: a wrong or blank one
// stops the paper replay before the line that wrote it (line 14 just before, or line 12 at the end of the x before).
const q3Table: TraceTable = {
  round: { line: 9, hl: 'y > 0', var: 'y' },
  outer: { line: 7, hl: 'x <= 25', var: 'x' },
  rowsWhen: [{ line: 15, hl: '(x+y)%50 == 0' }],
  columns: [
    { id: 'x', var: 'x', line: 7, code: 'x', at: 'start', guide: '' },
    { id: 'y', var: 'y', line: 9, code: 'y', at: 'start', guide: '' },
    { id: 'ch3', var: 'ch3', line: 9, code: 'ch3', at: 'end', guard: true, guide: '' },
    { id: 'ch4', var: 'ch4', line: 9, code: 'ch4', at: 'end', guard: true, guide: '' },
  ],
  // 6 rows; spare rows so a (wrong) extra row pauses the replay as "extra".
  // Known and deferred to a table redesign (Relief's 22:29 and 23:52 P3s): the example row is the first line the
  // program prints (B  U), and the free replay plays x = 20's later passes, where line 14 makes ch4 V, W, X, Y and Z
  // on the way down to y = 25: the letters rows 2 to 6 print.
  example: 1, startRows: 3, maxRows: 10,
};

export const posn2565q3: TraceLesson = {
  format: 'trace', id: 'posn-2565-q3', module: 'posn-nested-loops', order: 34, time: 25,
  title: c('POSN 2565 · Question 3: find the output', 'สอวน. 2565 ข้อ 3: หาผลลัพธ์ของโปรแกรม'),
  paper: theory2565, number: 3, points: 3.5,
  prompt,
  citation: c('theory2565.pdf · page 2 · question 3', 'theory2565.pdf · หน้า 2 · ข้อ 3'),
  source: source(2, 3),
  code: [
    '#include <stdio.h>',
    "char ch1 = 'A';",
    "char ch2 = 'Z';",
    'char ch3,ch4;',
    'int y;',
    'int main(void) {',
    '    for(int x = 1; x <= 25; x++)',
    '    {',
    '       for(y = 30; y > 0; y--)',
    '        {',
    '            if(x>y)',
    '                ch3 = ch1+(y%25);',
    '            else',
    '                ch4 = ch2-(y%25);',
    '            if((x+y)%50 == 0)',
    '                printf("%c  %c\\n",ch3,ch4);',
    '        }',
    '',
    '    }',
    '    printf("Char = %c   %c\\n",ch3,ch4);',
    '  return 0;',
    '}',
  ].join('\n'),
  // Letters, spaces and a word: a text keyboard. The spaces between the letters count.
  spacing: 'edges-free', answerInput: 'text',
  table: q3Table,
  conditions: [
    { line: 7, hl: 'x <= 25', role: 'loop' },
    { line: 11, hl: 'x>y', role: 'if', then: 12, else: 14 },
    { line: 15, hl: '(x+y)%50 == 0', role: 'if', then: 16 },
  ],
  // The column headers say when the row is read: when line 16 prints.
  copy: { roundEnd: c('when line 16 prints', 'ตอนบรรทัด 16 พิมพ์') },
  // Step 3081 = line 12 in the last pass of x = 20 (y = 1): ch3 'C' -> 'B', as at the end of every pass of x. That 'B'
  // is the ch3 row 2 prints, so the free replay stops just before it (trace-core opens), and hint 1 at 3236, before the
  // same step for row 3.
  quiz: [{
    at: 3081, var: 'ch3',
    prompt: c("x is {x} and the loop on line 9 has counted y down to {y}, so x>y and line 12 runs: ch3 = ch1+(y%25). ch3 is '{before}' right now. What will ch3 be?",
      "ตอนนี้ x เป็น {x} และลูปบรรทัด 9 นับ y ลงมาจนเป็น {y} แล้ว x>y จึงเป็นจริง บรรทัด 12 ทำงาน: ch3 = ch1+(y%25) ตอนนี้ ch3 เป็น '{before}' แล้ว ch3 จะเป็นอะไร?"),
    why: c("ch1 is 'A' and y%25 is {y}, so ch3 = 'A'+1. Every pass of x ends with y = 1, and from x = 2 on x is bigger than 1, so every pass of x leaves ch3 at this letter: it is the first letter of every line that line 16 prints.",
      "ch1 คือ 'A' และ y%25 เป็น {y} ค่าของ ch3 จึงเป็น 'A'+1 การวนของ x ทุกครั้งจบที่ y = 1 และตั้งแต่ x = 2 เป็นต้นไป x มากกว่า 1 เสมอ การวนของ x ทุกครั้งจึงทิ้ง ch3 ไว้ที่ตัวอักษรนี้ ซึ่งเป็นตัวแรกของทุกบรรทัดที่บรรทัด 16 พิมพ์"),
    notYet: c("Not yet. ch1 is 'A', and y%25 is {y}.", "ยังไม่ใช่ ch1 คือ 'A' และ y%25 เป็น {y}"),
  }],
  hints: [
    { ...c('Line 16 prints only when (x+y)%50 is 0. x goes up to 25 and y starts at 30, so x+y must be exactly 50: x = 20 with y = 30, x = 21 with y = 29 … x = 25 with y = 25. Those six passes are the rows. In each of them x is not bigger than y, so line 14 has just set ch4 = ch2-(y%25).',
      'บรรทัด 16 พิมพ์เฉพาะเมื่อ (x+y)%50 เป็น 0\nค่า x ขึ้นไปถึง 25 และ y เริ่มที่ 30 ผลบวก x+y จึงต้องเป็น 50 พอดี คือ x = 20 กับ y = 30, x = 21 กับ y = 29 … จนถึง x = 25 กับ y = 25\nการวน 6 ครั้งนี้คือแถวในตาราง และในแต่ละครั้ง x ไม่มากกว่า y บรรทัด 14 จึงเพิ่งกำหนด ch4 = ch2-(y%25)'),
      math: [
        c('x goes up to 25 and y starts at 30, so (x+y)%50 == 0 means x + y = 50.',
          'x มีค่าไม่เกิน 25 และ y เริ่มที่ 30 ดังนั้น (x+y)%50 == 0 หมายถึง x + y = 50'),
        c('y%25 is the remainder after dividing by 25: 30%25 = 5, 26%25 = 1, 25%25 = 0.',
          'y%25 คือเศษจากการหารด้วย 25: 30%25 = 5, 26%25 = 1, 25%25 = 0'),
        c('ch3 changes only when x>y (line 12), ch4 only when x>y is false (line 14).',
          'ch3 เปลี่ยนเฉพาะเมื่อ x>y (บรรทัด 12) ส่วน ch4 เปลี่ยนเฉพาะเมื่อ x>y เป็นเท็จ (บรรทัด 14)'),
      ] },
    { ...c('ch3 changes only on line 12, when x>y. That happens at the end of every pass of x, down to y = 1, so when a line is printed, ch3 still holds what the end of the x before left there: work out that letter once. After both loops, line 20 prints ch3 and ch4 once more.',
      'ch3 เปลี่ยนเฉพาะในบรรทัด 12 เมื่อ x>y ซึ่งเกิดขึ้นตอนท้ายของการวนของ x ทุกครั้งจนถึง y = 1\nตอนที่พิมพ์แต่ละบรรทัด ch3 จึงยังเป็นค่าที่ตอนท้ายของ x ก่อนหน้าทิ้งไว้\n{learner}ลองหาตัวอักษรนั้นเพียงครั้งเดียว\nและหลังจากจบทั้งสองลูป บรรทัด 20 จะพิมพ์ ch3 และ ch4 อีกครั้ง'),
      math: [
        c('Line 16 prints when x + y = 50: x = {first} with y = 30, up to x = {last} with y = 25.',
          'บรรทัด 16 พิมพ์เมื่อ x + y = 50: x = {first} กับ y = 30 ไปจนถึง x = {last} กับ y = 25'),
        c('There x>y is false, so line 14 has just set ch4 = \'Z\' − y%25: \'Z\' − 5 = \'U\', \'Z\' − 4 = \'V\', …, \'Z\' − 0 = \'Z\'.',
          'ตรงนั้น x>y เป็นเท็จ บรรทัด 14 จึงเพิ่งตั้ง ch4 = \'Z\' − y%25: \'Z\' − 5 = \'U\', \'Z\' − 4 = \'V\', …, \'Z\' − 0 = \'Z\''),
        c('ch3 was last set at the end of the x before, at y = 1: ch3 = \'A\' + 1%25 = \'B\'.',
          'ch3 ถูกตั้งค่าครั้งล่าสุดตอนท้ายของ x ก่อนหน้า ที่ y = 1: ch3 = \'A\' + 1%25 = \'B\''),
        c('After both loops, x = 25 ended with y = 1, so ch3 = \'B\', and ch4 kept the \'Z\' it got at y = 25.',
          'เมื่อลูปทั้งสองจบ x = 25 จบที่ y = 1 จึงได้ ch3 = \'B\' และ ch4 ยังเป็น \'Z\' ที่ได้ตอน y = 25'),
        c('printf prints: {output}.',
          'printf พิมพ์: {output}'),
      ] },
  ],
  // U … Z and 'B' are pinned to the trace in lessons.test.ts; {first} and {last} are the rows' x.
  worked: c(
    'Line 16 prints only when x+y is 50: x = {first} with y = 30, up to x = {last} with y = 25. In those passes x is not bigger than y, so line 14 has just set ch4 = ch2-(y%25); y%25 is 5, 4 … 0, so ch4 goes U, V, W, X, Y, Z. ch3 changes only when x>y: every pass of x ends with y = 1, where line 12 sets ch3 = ch1+1, \'B\', so every line that line 16 prints starts with B. After the loops, line 20 prints ch3 and ch4 once more: the last pass left them at \'B\' and \'Z\'.',
    'บรรทัด 16 พิมพ์เฉพาะเมื่อ x+y เป็น 50 คือ x = {first} กับ y = 30 ไปจนถึง x = {last} กับ y = 25 ในการวนเหล่านั้น x ไม่มากกว่า y บรรทัด 14 จึงเพิ่งกำหนด ch4 = ch2-(y%25) โดย y%25 เป็น 5, 4 … 0 ค่าของ ch4 จึงเป็น U, V, W, X, Y, Z ตามลำดับ ส่วน ch3 เปลี่ยนเฉพาะเมื่อ x>y การวนของ x ทุกครั้งจบที่ y = 1 ซึ่งบรรทัด 12 กำหนด ch3 = ch1+1 คือ \'B\' ทุกบรรทัดที่บรรทัด 16 พิมพ์จึงขึ้นต้นด้วย B หลังจบลูป บรรทัด 20 พิมพ์ ch3 และ ch4 อีกครั้ง โดยการวนครั้งสุดท้ายทิ้งค่าไว้เป็น \'B\' และ \'Z\'',
  ),
  habits: [
    c('Globals start before main: char ch3,ch4; hold char 0 (no letter) until a line sets them.', 'ตัวแปรนอก main มีค่าก่อน main ทำงาน: char ch3,ch4; เป็นอักขระ 0 (ไม่มีตัวอักษร) จนกว่าจะมีบรรทัดที่กำหนดค่าให้'),
    c('Find first when a printf inside two loops runs: here only when x+y is 50, so six passes print.', 'หาให้ได้ก่อนว่า printf ที่อยู่ในลูปสองชั้นทำงานเมื่อไร ข้อนี้ทำงานเฉพาะเมื่อ x+y เป็น 50 จึงพิมพ์ 6 ครั้ง'),
    c('A variable set on only one path keeps its old value on the other: ch3 keeps the letter from the end of the pass before.', 'ตัวแปรที่ถูกกำหนดค่าเพียงทางเดียวจะเก็บค่าเดิมไว้ในอีกทาง ch3 จึงยังเป็นตัวอักษรจากตอนจบของการวนครั้งก่อน'),
    c('The spaces inside a printed line count: "%c  %c" prints two spaces between the letters, and "Char = %c   %c" prints three.', 'ช่องว่างภายในบรรทัดนับด้วย: "%c  %c" พิมพ์ช่องว่าง 2 ช่องระหว่างตัวอักษร และ "Char = %c   %c" พิมพ์ 3 ช่อง'),
  ],
  recap: {
    did: c('You traced a nested loop of 750 passes by finding the few that print, then checked each against the computer’s recorded trace.',
      'ไล่ลูปซ้อนที่วน 750 ครั้งโดยหาเฉพาะครั้งที่พิมพ์ แล้วตรวจแต่ละครั้งกับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('Only the six passes where x+y is 50 printed; ch3 stayed at the letter the end of each pass of x left, and ch4 counted up.',
      'มีเพียง 6 ครั้งที่ x+y เป็น 50 ที่พิมพ์ออกมา ch3 คงเป็นตัวอักษรที่ตอนท้ายของการวน x แต่ละครั้งทิ้งไว้ ส่วน ch4 เพิ่มขึ้นทีละตัว'),
    bigIdea: c('In a long nested loop, find when the printf runs, then work out what each variable holds at exactly those moments.',
      'ในลูปซ้อนที่ยาวมาก ให้หาก่อนว่า printf ทำงานเมื่อไร แล้วค่อยหาว่าตัวแปรแต่ละตัวมีค่าเท่าไรในตอนนั้นพอดี'),
    tryAtHome: c('On paper, change %50 to %45 and find the lines it prints. Ask someone at home to check them with you.',
      'บนกระดาษ ลองเปลี่ยน %50 เป็น %45 แล้วหาบรรทัดที่พิมพ์ออกมา ชวนคนที่บ้านช่วยตรวจด้วยกัน'),
  },
  notePrompt: c('Which variable was easy to get wrong when a line was printed, and why?', 'ตัวแปรไหนที่พลาดง่ายตอนที่พิมพ์แต่ละบรรทัด และเพราะอะไร? {learner}ลองจดไว้'),
  predict,
  // Four decl steps (lines 2-5): one narration.decl would replace all four, so the default sentence stays.
  narration: {},
  lineNotes: {
    // Thai notes start with a word: a leading symbol or code would run into the line or the sentence before it.
    12: c('ch3 changes only when x>y: at the end of every pass of x.', 'ตัวแปร ch3 เปลี่ยนเฉพาะเมื่อ x>y คือตอนท้ายของการวน x แต่ละครั้ง'),
    16: c('This line runs only when x+y is 50.', 'บรรทัดนี้ทำงานเฉพาะเมื่อ x+y เป็น 50'),
  },
  // Each is a printed line under a misreading, from MSVC 19.51 builds (scratch, not shipped): x>y read as x>=y -> "A  Y"
  // last and "Char = B   Y"; y counting up (y++ from 1) -> "T  U" first and "Char = Y   U"; y%25 left out -> ch4 below
  // 'A', "Char = B   A" last.
  forbidden: ['A  Y', 'Char = B   Y', 'T  U', 'Char = Y   U', 'Char = B   A'],
  starter: serializeWorksheet(emptyWorksheet(q3Table)),
  trace: () => import('../traces/posn-2565-q3.trace.json').then(module => module.default as CompiledTrace),
};
