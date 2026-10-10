// theory2567m.pdf (9 pages): a Thai camp 1 theory paper from 2567 with NO cover page, no header and no named setter;
// every program is a code-editor (Xcode) screenshot with its own line numbers (lines above the code are cropped off,
// so the code starts at printed line 8; Q5's at 7). 10 questions; the printed points add up to 20 (1+1+2+2+2+3+2+2+3+2); no time
// limit is printed. Nothing on the page makes it an official POSN paper, so it is labelled an unofficial practice
// paper, and its ids use the unofficial range so they can never collide with an official 2567 paper:
//   paper unit posn-2567m = e1300000-0000-4000-8000-000000025671 (official would be …-000000002567; retired in P2)
//   lessons posn-2567m-qN = f1300000-0000-4000-8000-0000256710QQ (official would be …-0000256700QQ)
// The paper is Thai: the Thai prompt is the paper's own words; the English prompt is our translation.
// E5: each lesson sets firstLine 8 (Q5: 7; = exams/<id>.first-line), and every line number in it is the PRINTED one.
import { emptyWorksheet, serializeWorksheet } from '../trace-core.ts';
import type { CompiledTrace, Copy, Paper, TraceLesson, TraceTable } from '../types.ts';

const c = (en: string, th: string): Copy => ({ en, th });
export const theory2567m: Paper = {
  // minutes: not printed on the paper (0 = unknown; not shown in the player).
  id: 'theory2567m', year: 2567, questions: 10, points: 20, minutes: 0,
  name: c('unofficial POSN camp 1 practice theory paper, 2567', 'ข้อสอบฝึกภาคทฤษฎี ค่าย 1 สอวน. ปี 2567 ฉบับไม่เป็นทางการ'),
};
const source = (page: number, question: number, first = 8): Copy => c(
  `Question ${question} from an unofficial POSN camp 1 practice theory paper, 2567 (theory2567m.pdf, page ${page}). The paper has no cover page and does not say who set it, so it is not treated as an official POSN paper. The code is a screenshot from a code editor, shown as printed with its own line numbers (they start at ${first}). The answer and every replayed value come from this C program compiled with Microsoft C 19.51; the hints, working space and replay are our practice aids.`,
  `โจทย์ข้อ ${question} จากข้อสอบฝึกภาคทฤษฎี ค่าย 1 สอวน. ปี 2567 ฉบับไม่เป็นทางการ (theory2567m.pdf หน้า ${page}) ข้อสอบนี้ไม่มีหน้าปกและไม่ได้ระบุผู้ออกข้อสอบ จึงไม่นับเป็นข้อสอบทางการของ สอวน. โค้ดเป็นภาพหน้าจอจากโปรแกรมเขียนโค้ด แสดงตามต้นฉบับพร้อมเลขบรรทัดเดิม (เริ่มที่ ${first}) คำตอบและทุกค่าในรีเพลย์มาจากการคอมไพล์โปรแกรม C นี้ด้วย Microsoft C 19.51 ส่วนคำใบ้ พื้นที่ทด และรีเพลย์เป็นตัวช่วยฝึกที่เราทำขึ้น`,
);
/** E17: a question with a box in the code. It is shown before the answer, so it never names the box's value. */
const boxSource = (page: number, question: number, first = 8): Copy => c(
  `Question ${question} from an unofficial POSN camp 1 practice theory paper, 2567 (theory2567m.pdf, page ${page}). The paper has no cover page and does not say who set it, so it is not treated as an official POSN paper. The code is a screenshot from a code editor, shown as printed with its own line numbers (they start at ${first}) and its box. We compiled the program with each value near the answer in the box (Microsoft C 19.51): only one gives the result the question states, and every replayed value comes from that run. The hints, working space and replay are our practice aids.`,
  `โจทย์ข้อ ${question} จากข้อสอบฝึกภาคทฤษฎี ค่าย 1 สอวน. ปี 2567 ฉบับไม่เป็นทางการ (theory2567m.pdf หน้า ${page}) ข้อสอบนี้ไม่มีหน้าปกและไม่ได้ระบุผู้ออกข้อสอบ จึงไม่นับเป็นข้อสอบทางการของ สอวน. โค้ดเป็นภาพหน้าจอจากโปรแกรมเขียนโค้ด แสดงตามต้นฉบับพร้อมเลขบรรทัดเดิม (เริ่มที่ ${first}) และกรอบสี่เหลี่ยม เราคอมไพล์โปรแกรมโดยใส่ค่าต่าง ๆ ที่อยู่ใกล้คำตอบลงในกรอบด้วย Microsoft C 19.51 มีเพียงค่าเดียวที่ให้ผลตามที่โจทย์บอก และทุกค่าในรีเพลย์มาจากการรันครั้งนั้น ส่วนคำใบ้ พื้นที่ทด และรีเพลย์เป็นตัวช่วยฝึกที่เราทำขึ้น`,
);

// ---- Question 1 --------------------------------------------------------------------------------------------------
// Page 1 (top), question 1 (1 point). Monospaced font: indents measured on the page image, 4 / 4 / 8 / 4 / 4 spaces
// (every line's width matches its character count, so there are no hidden spaces). Printed line numbers 8-17; line 9
// is empty. Must equal exams/posn-2567m-q1.display.txt (test). No compile fixes (the paper is standard C).
// Evidence: MSVC 19.51, 310 steps, stdout "Sum = 5049\n".
// 102 rounds (x = -1 … 100): the sheet holds 16, so the worked answer finds the total by pairing the ends, not by rows.
// Two example rounds (x = -1 and x = 0), so the learner's rows start at x = 1 and never need a minus sign: the numeric
// keypad on iOS has no minus key. The quiz (round 3, sum -1 -> 0) is where the carried -1 shows.
const q1Table: TraceTable = {
  round: { line: 13, hl: 'x<=100', var: 'x' },
  columns: [
    { id: 'x', var: 'x', line: 13, code: 'x', at: 'start', guide: 'x++' },
    { id: 'sum', var: 'sum', line: 14, code: 'sum = sum+x;', guard: true, guide: 'sum + x' },
  ],
  example: 2, startRows: 5, maxRows: 16,
};

export const posn2567mq1: TraceLesson = {
  format: 'trace', id: 'posn-2567m-q1', module: 'posn-loops', order: 5, time: 15,
  title: c('POSN 2567 practice paper (unofficial) · Question 1: find the output', 'สอวน. 2567 ข้อสอบฝึก (ไม่เป็นทางการ) ข้อ 1: หาผลลัพธ์ของโปรแกรม'),
  paper: theory2567m, number: 1, points: 1,
  // TH = the paper's own words ("จงเขียนผลลัพธ์จากการรันโปรแกรมต่อไปนี้ (1 คะแนน)"); EN = our translation.
  prompt: c('Write the output of running the following program.', 'จงเขียนผลลัพธ์จากการรันโปรแกรมต่อไปนี้'),
  citation: c('theory2567m.pdf · page 1 · question 1', 'theory2567m.pdf · หน้า 1 · ข้อ 1'),
  source: source(1, 1),
  firstLine: 8,
  code: [
    '#include <stdio.h>',
    '',
    'int main(void)',
    '{',
    '    int x,sum = 0;',
    '    for(x = -1;x<=100;x++)',
    '        sum = sum+x;',
    '    printf("Sum = %d\\n",sum);',
    '    return 0;',
    '}',
  ].join('\n'),
  // "Sum = 5049": a word and spaces, so a text keyboard.
  spacing: 'edges-free', answerInput: 'text',
  table: q1Table,
  // The only check is the table's own loop (line 13), which needs no entry.
  conditions: [],
  copy: {
    workingHelp: c('Optional, like the spare space on the paper. Each column is one line of the loop, in the order the lines run. This loop has too many rounds to write them all: fill in the first few, spot the pattern, then work out the rest.',
      'ไม่บังคับ เหมือนพื้นที่ว่างในกระดาษข้อสอบ แต่ละคอลัมน์คือหนึ่งบรรทัดในลูป เรียงตามลำดับที่ทำงาน ลูปนี้มีหลายรอบเกินกว่าจะเขียนครบ ให้เขียนสองสามรอบแรก หาแบบรูป แล้วคิดส่วนที่เหลือ'),
    maxRounds: c('The sheet has room for {n} rounds: enough to see the pattern.', 'กระดาษมีที่สำหรับ {n} รอบ พอให้เห็นแบบรูป'),
    // Two example rounds (x = -1 and x = 0): the free replay plays both, to the start of round 3.
    watchExample: c('Watch rounds 1 and 2 (free)', 'ดูรอบที่ 1 และ 2 (ฟรี)'),
    pausedExample: c('The free replay covers the two example rounds. Hint 1 opens more.', 'รีเพลย์ฟรีแสดงเฉพาะสองรอบตัวอย่าง คำใบ้ที่ 1 จะเปิดเพิ่ม'),
    diffBlank: c('Your working space is empty after the two example rounds. Fill it in round by round and hand in again: the replay then stops where your paper and the computer first differ.',
      'พื้นที่ทดยังว่างหลังสองรอบตัวอย่าง ลองเขียนทีละรอบแล้วส่งอีกครั้ง รีเพลย์จะหยุดตรงจุดแรกที่กระดาษต่างจากคอมพิวเตอร์'),
  },
  // Step 9 = line 14 in round 3 (x = 1): sum -1 -> 0. Opens with hint 1 (the free replay stops at step 8, the start
  // of round 3; hint 1 opens up to step 11, the start of round 4).
  quiz: [{
    at: 9, var: 'sum',
    prompt: c('sum is {before} right now. Line 14 runs: sum = sum+x, and x is {x}. What will sum be?',
      'ตอนนี้ sum เป็น {before} บรรทัด 14 ทำงาน: sum = sum+x และ x เป็น {x} แล้ว sum จะเป็นเท่าไร?'),
    why: c('Line 14 adds x to the sum already in the box: {before} + {x}. Round 1 added -1 and round 2 added 0, and that -1 stays in sum until the loop ends.',
      'บรรทัด 14 บวก x เข้ากับ sum ที่อยู่ในกล่อง: {before} + {x} รอบที่ 1 บวก -1 และรอบที่ 2 บวก 0 ค่า -1 นั้นจึงค้างอยู่ใน sum ไปจนลูปจบ'),
    notYet: c('Not yet. Line 14 adds x to the sum in the box, and that sum is below 0 right now.',
      'ยังไม่ใช่ บรรทัด 14 บวก x เข้ากับ sum ที่อยู่ในกล่อง และตอนนี้ sum ยังน้อยกว่า 0'),
  }],
  hints: [
    { ...c('Start with the for line. x begins at -1, not at 0 or 1, and x<=100 lets 100 itself in. So line 14 adds every number from -1 up to 100, one by one, into sum. What do the first two rounds (x = -1 and x = 0) do to sum?',
      '{learner}ลองเริ่มที่บรรทัด for: x เริ่มที่ -1 ไม่ใช่ 0 หรือ 1 และ x<=100 ยอมให้ 100 ผ่านด้วย\nบรรทัด 14 จึงบวกจำนวนเต็มทุกตัวตั้งแต่ -1 ถึง 100 เข้า sum\nสองรอบแรก (x = -1 และ x = 0) ทำให้ sum เปลี่ยนไปอย่างไร?'),
      math: [
        c('x runs from −1 to 100, so line 14 adds every whole number in that range.',
          'x มีค่าตั้งแต่ −1 ถึง 100 บรรทัด 14 จึงบวกจำนวนเต็มทุกตัวในช่วงนี้'),
        c('Pair from both ends: first + last = second + second to last = …',
          'จับคู่จากสองปลาย: ตัวแรก + ตัวสุดท้าย = ตัวที่สอง + ตัวรองสุดท้าย = …'),
        c('A run’s sum = (how many numbers) × (first + last) ÷ 2.',
          'ผลบวกต่อเนื่อง = (จำนวนพจน์) × (ตัวแรก + ตัวสุดท้าย) ÷ 2'),
      ] },
    { ...c('No need to write every round. Pair the numbers from both ends: -1 with 100, 0 with 99, 1 with 98 … Every pair adds up to the same number. How many numbers are there from -1 to 100, so how many pairs? Then write the answer the way printf prints it: the word Sum with a capital S, the spaces around =, then the number.',
      'ไม่ต้องเขียนครบทุกรอบ\n{learner}ลองจับคู่ตัวเลขจากหัวกับท้าย: -1 คู่กับ 100, 0 คู่กับ 99, 1 คู่กับ 98 …\nทุกคู่บวกกันได้เท่ากัน\nตั้งแต่ -1 ถึง 100 มีตัวเลขกี่ตัว จึงได้กี่คู่?\nแล้วเขียนคำตอบตามที่ printf พิมพ์: คำว่า Sum ที่ขึ้นต้นด้วย S ตัวใหญ่ ช่องว่างรอบเครื่องหมาย = แล้วตามด้วยตัวเลข'),
      math: [
        c('Numbers from {first} to {last}: 100 − (−1) + 1 = {rounds}.',
          'จำนวนพจน์จาก {first} ถึง {last}: 100 − (−1) + 1 = {rounds}'),
        c('Pairs: {first} + {last} = 99, 0 + 99 = 99, …, and {rounds} ÷ 2 = 51 pairs.',
          'จับคู่: {first} + {last} = 99, 0 + 99 = 99, … และ {rounds} ÷ 2 = 51 คู่'),
        c('sum = 51 × 99 = {total}',
          'sum = 51 × 99 = {total}'),
        c('printf prints {output}.',
          'printf พิมพ์ {output}'),
      ] },
  ],
  // No {series} (it would list all 102 numbers) and no {sums} (it lists 4949, a real partial sum that is also a trap).
  // 99 = first + last and 51 = rounds / 2 are facts of the printed code, not the answer; {total} is the answer.
  worked: c(
    'The program prints {output}. x starts at {first}, and x<=100 lets {last} in too, so line 14 runs {rounds} times and adds every number from {first} to {last}, one by one, into sum. Pair them from both ends: {first} + {last} = 99, 0 + 99 = 99, 1 + 98 = 99 … {rounds} numbers make 51 pairs, and every pair adds 99, so sum = 51 × 99 = {total}. When x becomes {exit}, x<=100 is false, the loop ends, and printf prints the word Sum, the spaces around = and the number: {output}.',
    'โปรแกรมพิมพ์ {output} ออกมา ค่า x เริ่มที่ {first} และ x<=100 ยอมให้ {last} ผ่านด้วย บรรทัด 14 จึงทำงาน {rounds} ครั้ง และบวกจำนวนเต็มทุกตัวตั้งแต่ {first} ถึง {last} เข้า sum ลองจับคู่จากหัวกับท้าย: {first} + {last} = 99, 0 + 99 = 99, 1 + 98 = 99 … ตัวเลข {rounds} ตัวจับได้ 51 คู่ แต่ละคู่รวมได้ 99 จึงได้ sum = 51 × 99 = {total} เมื่อ x เป็น {exit} เงื่อนไข x<=100 เป็นเท็จ ลูปจบ แล้ว printf พิมพ์คำว่า Sum ช่องว่างรอบเครื่องหมาย = และตัวเลข: {output}',
  ),
  habits: [
    c('int x,sum = 0; gives a value to sum only. x has no value until the for loop puts -1 in it.',
      'int x,sum = 0; ให้ค่าเฉพาะ sum ส่วน x ยังไม่มีค่าจนกว่าลูป for จะใส่ -1 ให้'),
    c('for(x = -1;x<=100;x++) runs {rounds} rounds: x = {first} … {last}. Check both ends: the start can be below 0, and <= lets the last value in.',
      'for(x = -1;x<=100;x++) วน {rounds} รอบ: x = {first} … {last} ตรวจทั้งสองปลาย: ค่าเริ่มต้นอาจน้อยกว่า 0 และ <= ยอมให้ค่าสุดท้ายผ่านด้วย'),
    c('A for without { } repeats only the next statement: line 14 is the whole loop, and printf on line 15 runs once, after the loop ends.',
      'for ที่ไม่มี { } ทำซ้ำแค่คำสั่งเดียวที่อยู่ถัดไป: บรรทัด 14 คือทั้งหมดในลูป ส่วน printf ในบรรทัด 15 ทำงานครั้งเดียวหลังลูปจบ'),
    c('Too many rounds to trace one by one? Trace the first few to see the pattern, then add the numbers from both ends in pairs.',
      'ถ้ารอบเยอะเกินกว่าจะไล่ทีละรอบ ให้ไล่สองสามรอบแรกเพื่อดูแบบรูป แล้วจับคู่ตัวเลขจากหัวกับท้ายมาบวกกัน'),
    c('Write exactly what is printed: Sum with a capital S, the spaces around =, then the number.',
      'เขียนให้ตรงกับที่พิมพ์ออกมา: Sum ขึ้นต้นด้วย S ตัวใหญ่ ช่องว่างรอบเครื่องหมาย = แล้วตามด้วยตัวเลข'),
  ],
  recap: {
    did: c('You answered a camp 1 practice question by hand, like the real test, then checked the rounds against the computer’s recorded trace.',
      'ตอบโจทย์ข้อสอบฝึก สอวน. ค่าย 1 ด้วยมือเหมือนสอบจริง แล้วตรวจรอบต่าง ๆ กับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('x ran from {first} to {last}: {rounds} rounds, not 100. Round 1 added -1, round 2 added 0, and every later round added its x, so sum ended at {total}.',
      'x มีค่าตั้งแต่ {first} ถึง {last} รวม {rounds} รอบ ไม่ใช่ 100 รอบ รอบที่ 1 บวก -1 รอบที่ 2 บวก 0 และรอบต่อ ๆ ไปบวก x ของรอบนั้น sum จึงจบที่ {total}'),
    bigIdea: c('Check both ends of a loop before adding anything: where it starts (here below 0) and whether <= lets the last value in. When there are too many rounds to write, find the pattern and pair the numbers from both ends.',
      'ตรวจทั้งสองปลายของลูปก่อนเริ่มบวก: เริ่มที่ค่าไหน (ข้อนี้น้อยกว่า 0) และ <= ยอมให้ค่าสุดท้ายผ่านหรือไม่ ถ้ารอบเยอะเกินกว่าจะเขียนครบ ให้หาแบบรูป แล้วจับคู่ตัวเลขจากหัวกับท้าย'),
    tryAtHome: c('On paper, change x = -1 to x = -3 and x<=100 to x<=5, then trace it in a table, one row per round. What does sum end at? Ask someone at home to check each row with you.',
      'บนกระดาษ ลองเปลี่ยน x = -1 เป็น x = -3 และ x<=100 เป็น x<=5 แล้วไล่โค้ดลงตาราง รอบละหนึ่งแถว sum จบที่เท่าไร? ชวนคนที่บ้านช่วยตรวจทีละแถว'),
  },
  notePrompt: c('Which number at the start or the end of the loop was easy to miss, and how will you check it next time?',
    'ตัวเลขไหนที่หัวหรือท้ายลูปพลาดง่าย และครั้งหน้า{learner}จะตรวจอย่างไร?'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  narration: {
    // The only decl step is line 12.
    decl: c('Line 12: int x,sum = 0; makes two boxes, x and sum. Only sum gets a value (0); x has no value until the for loop puts one in.',
      'บรรทัด 12: int x,sum = 0; สร้างกล่อง 2 กล่อง คือ x และ sum มีแค่ sum ที่ได้ค่า (0) ส่วน x ยังไม่มีค่าจนกว่าลูป for จะใส่ค่าให้'),
  },
  lineNotes: {
    15: c('The for has no { }, so only line 14 repeats: printf runs once, after the loop.', 'ลูป for ไม่มี { } จึงทำซ้ำแค่บรรทัด 14 ส่วน printf ทำงานครั้งเดียวหลังลูปจบ'),
  },
  // Each is the output of a misreading compiled with MSVC 19.51 (scratch variants, not shipped):
  // start at 0 or at 1 (the -1 dropped) -> 5050; x<100 (100 left out) -> 4949; start at 0 or 1 and x<100 -> 4950;
  // the failed x = 101 check counted as a round (x<=101) -> 5150.
  // Not forbidden although compiled: printing x instead of sum -> 101 and adding 1 per round -> 102, because they are
  // {exit} and {rounds}, which the worked answer and habits state. Lower-case "sum = 5049" and a bare "5049" are marked
  // wrong by the exact-line check.
  forbidden: ['5050', '4949', '4950', '5150'],
  starter: serializeWorksheet(emptyWorksheet(q1Table)),
  trace: () => import('../traces/posn-2567m-q1.trace.json').then(module => module.default as CompiledTrace),
};

// ---- Question 7 --------------------------------------------------------------------------------------------------
// Page 6, question 7 (2 points). Monospace font: indents 4 / 8 / 12 / 16 spaces, pixel-checked on all 14 lines;
// "for (" on line 12 but "for(" on line 13, and the space before \n in the format, are on the paper. Printed line
// numbers 8-21. Must equal exams/posn-2567m-q7.display.txt (test). No compile fixes (the paper is standard C).
// Evidence: MSVC 19.51, 417 steps, stdout "sum = 807 \n".
// Rows = the 10 rounds of the OUTER for (line 12, x = 0..9). The inner for (line 13) is 9 passes per round; the table
// keeps the end-of-round values (deriveRounds keeps the LAST write of a column's line in the round), so 90 inner passes
// fold into 10 rows. Line 16 runs in every round (x+y takes 9 consecutive values, so it always meets a multiple of 7;
// twice in rounds 5 and 6), so no cell is ever empty.
const q7Table: TraceTable = {
  round: { line: 12, hl: 'x < 10', var: 'x' },
  columns: [
    { id: 'x', var: 'x', line: 12, code: 'x', at: 'start', guide: 'x++' },
    // m as the round starts: what line 16 left in the round before (5 in round 1, from line 10). The point of the
    // question, so no faint formula.
    { id: 'm', var: 'm', line: 12, code: 'm', at: 'start', guide: '' },
    // m after line 16's last run in the round (always the round's x). It is the next row's "m" cell: the carry, made visible.
    { id: 'm16', var: 'm', line: 16, code: 'm = x;', guide: 'x' },
    // sum after the round's 9th run of line 17. No faint formula: the round adds 9 passes, not one expression.
    { id: 'sum17', var: 'sum', line: 17, code: 'sum = sum + m + x;', guard: true, guide: '' },
  ],
  example: 1, startRows: 3, maxRows: 12,
};

export const posn2567mq7: TraceLesson = {
  format: 'trace', id: 'posn-2567m-q7', module: 'posn-nested-loops', order: 29, time: 20,
  title: c('POSN 2567 practice paper (unofficial) · Question 7: find the output', 'สอวน. 2567 ข้อสอบฝึก (ไม่เป็นทางการ) ข้อ 7: หาผลลัพธ์ของโปรแกรม'),
  paper: theory2567m, number: 7, points: 2,
  // TH = the paper's words ("ถ้าหากรันโปรแกรมต่อไปนี้ (2 คะแนน)" … "ผลการรันโปรแกรม คือ", then the answer line "sum ……").
  prompt: c('If the following program is run, what is its output?', 'ถ้าหากรันโปรแกรมต่อไปนี้ ผลการรันโปรแกรม คือ …'),
  citation: c('theory2567m.pdf · page 6 · question 7', 'theory2567m.pdf · หน้า 6 · ข้อ 7'),
  source: source(6, 7),
  firstLine: 8,
  code: [
    '#include <stdio.h>',
    'int x,y,sum = 0;',
    'int m = 5;',
    'int main(void) {',
    '    for (x = 0; x < 10; x++)',
    '        for(y = 2; y <= 10; y++)',
    '        {',
    '            if (((x+y)%7)==0)',
    '                m = x;',
    '            sum = sum + m + x;',
    '        }',
    '    printf("sum = %d \\n",sum);',
    '    return 0;',
    '}',
  ].join('\n'),
  // "sum = 807 ": a word and spaces, so a text keyboard; the end space never counts.
  spacing: 'edges-free', answerInput: 'text',
  table: q7Table,
  // The table loop (line 12) needs no entry. Checked against the trace: a true line-15 check is always followed by
  // line 16, a false one by line 17; line 13's count restarts at each y = 2.
  conditions: [
    { line: 13, hl: 'y <= 10', role: 'loop' },
    { line: 15, hl: '((x+y)%7)==0', role: 'if', then: 16 },
  ],
  copy: {
    workingHelp: c('Optional, like the spare space on the paper. One row for each round of the loop on line 12 (one x). Write x and m as the round starts, then the m that line 16 leaves in the round, then sum when the round ends: line 17 runs 9 times in every round.',
      'ไม่บังคับ เหมือนพื้นที่ว่างในกระดาษข้อสอบ เขียนหนึ่งแถวต่อหนึ่งรอบของลูปในบรรทัด 12 (ค่าของ x หนึ่งค่า) เขียน x และ m ตอนเริ่มรอบ แล้วเขียน m ที่บรรทัด 16 ทิ้งไว้ในรอบนั้น และ sum ตอนจบรอบ (ในแต่ละรอบ บรรทัด 17 ทำงาน 9 ครั้ง)'),
    // Rendered as plain text (a table caption, not Prose), so no code token in it.
    workingCaption: c('Working space: one row for each round of the loop on line 12', 'พื้นที่ทด: หนึ่งแถวต่อหนึ่งรอบของลูปในบรรทัด 12'),
  },
  // Step 48 = line 17 in round 2 (x = 1), first pass (y = 2): line 15 is false, m is still 0 from round 1.
  // sum 25 -> 26. The likely slip is 31 (m read as 5 again). Opens with hint 1 (the free replay stops at step 44).
  quiz: [{
    at: 48, var: 'sum',
    prompt: c('Round 2 has just started: x is {x} and y is {y}. sum is {before} right now. Line 15 is false, so line 16 does not run. Line 17 runs: sum = sum + m + x. What will sum be?',
      'รอบที่ 2 เพิ่งเริ่ม: x เป็น {x} และ y เป็น {y} ตอนนี้ sum เป็น {before} บรรทัด 15 เป็นเท็จ บรรทัด 16 จึงไม่ทำงาน บรรทัด 17 ทำงาน: sum = sum + m + x แล้ว sum จะเป็นเท่าไร?'),
    why: c('m still holds {m}: line 16 made it {m} in round 1 (when x was 0 and y was 7), and nothing has put 5 back since. int m = 5; ran only once, before main. So sum = {before} + {m} + {x}.',
      'm ยังเป็น {m} อยู่: บรรทัด 16 ทำให้ m เป็น {m} ตั้งแต่รอบที่ 1 (ตอน x เป็น 0 และ y เป็น 7) และหลังจากนั้นไม่มีบรรทัดไหนใส่ 5 กลับเข้าไป int m = 5; ทำงานครั้งเดียวก่อน main เริ่ม ดังนั้น sum = {before} + {m} + {x}'),
    notYet: c('Not yet. Look at m in the memory boxes: it is not 5 any more. m changes only on line 16, and line 16 has not run in this round yet.',
      'ยังไม่ใช่ ลองดู m ในกล่องความจำ m ไม่ได้เป็น 5 แล้ว m เปลี่ยนเฉพาะที่บรรทัด 16 และในรอบนี้บรรทัด 16 ยังไม่ได้ทำงาน'),
  }],
  hints: [
    { ...c('The for on line 12 has no { }, so it controls one statement: the whole for on line 13 with its block (lines 14 to 18). So for every x, y goes 2, 3, …, 10: 9 passes, and line 17 runs in every pass. Line 16 runs only when (x+y)%7 is 0, that is when x+y is 7 or 14. In round 1 (x = 0), which pass is that?',
      'for ในบรรทัด 12 ไม่มี { } จึงควบคุมคำสั่งเดียว คือ for ทั้งชุดในบรรทัด 13 รวมบล็อกในบรรทัด 14 ถึง 18\nดังนั้นสำหรับ x แต่ละค่า y จะเป็น 2, 3, …, 10 รวม 9 ครั้ง และบรรทัด 17 ทำงานทุกครั้ง\nส่วนบรรทัด 16 ทำงานเฉพาะเมื่อ (x+y)%7 เป็น 0 คือเมื่อ x+y เป็น 7 หรือ 14\n{learner}ลองดูว่าในรอบที่ 1 (เมื่อ x = 0) บรรทัด 16 ทำงานในครั้งที่เท่าไร?'),
      math: [
        c('m changes only on line 16, to x, when (x+y)%7 == 0: x + y is 7 or 14. In between, and from one round to the next, m keeps its value.',
          'm เปลี่ยนเฉพาะที่บรรทัด 16 เป็นค่า x เมื่อ (x+y)%7 == 0 คือ x + y เป็น 7 หรือ 14 ระหว่างนั้นและข้ามรอบ m ยังคงค่าเดิม'),
        c('y = 2 … 10 gives 10 − 2 + 1 = 9 passes per round, and each pass adds m + x.',
          'y = 2 … 10 ได้ 10 − 2 + 1 = 9 รอบย่อยต่อรอบ และทุกรอบย่อยบวก m + x'),
        c('So a round adds (old m + x) in the passes before line 16 first runs, and (x + x) from that pass on.',
          'หนึ่งรอบจึงบวก (m เดิม + x) ในรอบย่อยก่อนที่บรรทัด 16 จะทำงานครั้งแรก และบวก (x + x) ตั้งแต่รอบย่อยนั้น'),
      ] },
    { ...c('Only line 10 (once, before main) and line 16 put a value in m. In between, m keeps its value, from one pass to the next and from one round to the next. So in each round, the passes before line 16 first runs add the old m (from the round before) + x, and from the first pass where line 16 runs, each pass adds x + x. Add up each round, then write the answer the way printf prints it: the word sum, the spaces around =, then the number.',
      'มีแค่บรรทัด 10 (ครั้งเดียวก่อน main เริ่ม) และบรรทัด 16 ที่ใส่ค่าลงใน m\nระหว่างนั้น m เก็บค่าเดิมไว้ ทั้งจากครั้งหนึ่งไปอีกครั้ง และจากรอบหนึ่งไปอีกรอบ\nดังนั้นในแต่ละรอบ ครั้งที่อยู่ก่อนบรรทัด 16 ทำงานครั้งแรกจะบวก m ค่าเดิม (จากรอบก่อน) + x และตั้งแต่ครั้งแรกที่บรรทัด 16 ทำงานเป็นต้นไป แต่ละครั้งจะบวก x + x\n{learner}ลองรวมทีละรอบ แล้วเขียนคำตอบตามที่ printf พิมพ์: คำว่า sum ช่องว่างรอบเครื่องหมาย = แล้วตามด้วยตัวเลข'),
      math: [
        c('x = 0: x + y = 7 at y = 7, so the 5 passes before it add 5 + 0, and the rest add 0 + 0: 5 × 5 = 25.',
          'x = 0: x + y = 7 ที่ y = 7 จึงมี 5 รอบย่อยก่อนหน้านั้นที่บวก 5 + 0 ส่วนรอบย่อยที่เหลือบวก 0 + 0: 5 × 5 = 25'),
        c('x = 1 to 4: (4 × 1) + (5 × 2) = 14, (3 × 3) + (6 × 4) = 33, (2 × 5) + (7 × 6) = 52, (1 × 7) + (8 × 8) = 71.',
          'x = 1 ถึง 4: (4 × 1) + (5 × 2) = 14, (3 × 3) + (6 × 4) = 33, (2 × 5) + (7 × 6) = 52, (1 × 7) + (8 × 8) = 71'),
        c('x = 5: x + y = 7 at y = 2, so every pass adds 5 + 5: 9 × 10 = 90.',
          'x = 5: x + y = 7 ที่ y = 2 ทุกรอบย่อยจึงบวก 5 + 5: 9 × 10 = 90'),
        c('x = 6 to 9 (x + y = 14 now): (6 × 11) + (3 × 12) = 102, (5 × 13) + (4 × 14) = 121, (4 × 15) + (5 × 16) = 140, (3 × 17) + (6 × 18) = 159.',
          'x = 6 ถึง 9 (ตอนนี้ x + y = 14): (6 × 11) + (3 × 12) = 102, (5 × 13) + (4 × 14) = 121, (4 × 15) + (5 × 16) = 140, (3 × 17) + (6 × 18) = 159'),
        c('sum = 25 + 14 + 33 + 52 + 71 + 90 + 102 + 121 + 140 + 159 = {total}, and printf prints {output}.',
          'sum = 25 + 14 + 33 + 52 + 71 + 90 + 102 + 121 + 140 + 159 = {total} แล้ว printf พิมพ์ {output}'),
      ] },
  ],
  // No {series}: the column before the guard is m (0..9), which does not add up to sum. {sums} = sum after each round.
  worked: c(
    'The program prints {output}. The for on line 12 has no { }, so it controls the whole for on line 13: for each x from {first} to {last}, y goes from 2 to 10 (9 passes) and line 17 adds m + x in every pass. m changes only on line 16, when x+y is 7 or 14, and keeps its value in between, even from one round to the next. So each round starts with the m of the round before (5 in round 1, from line 10). After each round sum is {sums}. When x becomes {exit}, x < 10 is false, the loop ends, and printf prints the word sum, the spaces around =, the number, one more space and a new line: {output}.',
    'โปรแกรมพิมพ์ {output} ออกมา ส่วน for ในบรรทัด 12 ไม่มี { } จึงควบคุม for ทั้งชุดในบรรทัด 13: สำหรับ x แต่ละค่าตั้งแต่ {first} ถึง {last} ค่าของ y จะเป็น 2 ถึง 10 (9 ครั้ง) และบรรทัด 17 บวก m + x ทุกครั้ง m เปลี่ยนเฉพาะที่บรรทัด 16 เมื่อ x+y เป็น 7 หรือ 14 และเก็บค่าเดิมไว้ระหว่างนั้น แม้ข้ามจากรอบหนึ่งไปอีกรอบ แต่ละรอบจึงเริ่มด้วย m ของรอบก่อน (รอบที่ 1 เป็น 5 จากบรรทัด 10) เมื่อจบแต่ละรอบ sum เป็น {sums} เมื่อ x เป็น {exit} เงื่อนไข x < 10 เป็นเท็จ ลูปจบ แล้ว printf พิมพ์คำว่า sum ช่องว่างรอบเครื่องหมาย = ตัวเลข ช่องว่างอีกหนึ่งช่อง และขึ้นบรรทัดใหม่: {output}',
  ),
  habits: [
    c('Variables made outside main get their start values once, before main runs: x, y and sum start at 0 and m at 5. Nothing in the loops puts 5 back in m.',
      'ตัวแปรที่สร้างไว้นอก main ได้ค่าเริ่มต้นครั้งเดียวก่อน main ทำงาน: x, y และ sum เริ่มที่ 0 ส่วน m เริ่มที่ 5 และไม่มีบรรทัดไหนในลูปใส่ 5 กลับเข้าไปใน m'),
    c('A for without { } controls exactly one statement. On line 12 that statement is the whole for on line 13 with its block, so the inner loop starts again from y = 2 for every x.',
      'for ที่ไม่มี { } ควบคุมคำสั่งเดียวเท่านั้น for ในบรรทัด 12 ควบคุม for ทั้งชุดในบรรทัด 13 รวมบล็อก { } ในบรรทัด 14 ถึง 18 ลูปในจึงเริ่มใหม่จาก y = 2 สำหรับ x ทุกค่า'),
    c('A box keeps its value until a line writes a new one. When a value is written only inside an if, check what it holds on the passes where the if is false.',
      'กล่องเก็บค่าไว้จนกว่าจะมีบรรทัดใส่ค่าใหม่ลงไป ถ้าค่าหนึ่งถูกใส่เฉพาะใน if ให้ตรวจว่าในครั้งที่ if เป็นเท็จ กล่องนั้นเก็บค่าอะไรอยู่'),
    c('Nested loops multiply: {rounds} rounds of x × 9 passes of y = 90 runs of line 17. Split each round at the first pass where line 16 runs, and add the two parts.',
      'ลูปซ้อนกันทำให้จำนวนครั้งคูณกัน: x วน {rounds} รอบ × y วน 9 ครั้ง = บรรทัด 17 ทำงาน 90 ครั้ง แบ่งแต่ละรอบตรงครั้งแรกที่บรรทัด 16 ทำงาน แล้วบวกสองส่วนเข้าด้วยกัน'),
    c('Write exactly what is printed: the word sum, the spaces around = and the number. The space after the number ends the line, so it doesn’t count here.',
      'เขียนให้ตรงกับที่พิมพ์ออกมา ทั้งคำว่า sum ช่องว่างรอบเครื่องหมาย = และตัวเลข ช่องว่างหลังตัวเลขอยู่ท้ายบรรทัด จึงไม่นับในแบบฝึกนี้'),
  ],
  recap: {
    did: c('You answered a camp 1 practice question by hand, like the real test, then checked every round of the outer loop against the computer’s recorded trace.',
      'ตอบโจทย์ข้อสอบฝึก สอวน. ค่าย 1 ด้วยมือเหมือนสอบจริง แล้วตรวจทุกรอบของลูปนอกกับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('Each round ran line 17 nine times. m carried over: each round started with the m that line 16 left in the round before (5 in round 1), then line 16 made it x. sum grew {sums}.',
      'แต่ละรอบบรรทัด 17 ทำงาน 9 ครั้ง m ส่งต่อข้ามรอบ: แต่ละรอบเริ่มด้วย m ที่บรรทัด 16 ทิ้งไว้ในรอบก่อน (รอบที่ 1 เป็น 5) แล้วบรรทัด 16 จึงเปลี่ยน m เป็น x ส่วน sum เพิ่มเป็น {sums}'),
    bigIdea: c('A variable remembers. int m = 5; happens once; after that, m holds whatever line 16 wrote last, across passes and across rounds. To trace a nested loop, carry every box’s value on from the pass before.',
      'ตัวแปรจำค่าไว้เสมอ int m = 5; ทำงานครั้งเดียว หลังจากนั้น m เก็บค่าล่าสุดที่บรรทัด 16 ใส่ไว้ ทั้งจากครั้งหนึ่งไปอีกครั้ง และจากรอบหนึ่งไปอีกรอบ เวลาไล่ลูปซ้อน ให้ใช้ค่าในกล่องต่อจากครั้งก่อนเสมอ'),
    tryAtHome: c('On paper, change the 7 on line 15 to 5 and trace round 1 (x = 0) again: in which passes does line 16 run now, and what is sum at the end of the round? Ask someone at home to check it with you.',
      'บนกระดาษ ลองเปลี่ยนเลข 7 ในบรรทัด 15 เป็น 5 แล้วไล่รอบที่ 1 (เมื่อ x = 0) ใหม่: ตอนนี้บรรทัด 16 ทำงานในครั้งไหนบ้าง และ sum ตอนจบรอบเป็นเท่าไร? ชวนคนที่บ้านช่วยตรวจด้วยกัน'),
  },
  notePrompt: c('Why does m not go back to 5 when round 2 starts, and how will you spot a value that carries over next time?',
    'ทำไม m ไม่กลับเป็น 5 ตอนเริ่มรอบที่ 2 และครั้งหน้า{learner}จะสังเกตค่าที่ส่งต่อข้ามรอบแบบนี้อย่างไร?'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  // Two decl steps (line 9 x, y, sum; line 10 m): one narration.decl would replace both, so lineNotes carry the detail.
  narration: {},
  // No note on line 13 or 17: a line note is added to EVERY step of its line (line 13 has 200 steps, line 17 has 90),
  // so the nested-loop idea lives in the hints, habits and worked answer instead.
  lineNotes: {
    9: c('x, y and sum are made outside main, so each starts at 0.', 'ตัวแปร x, y และ sum ถูกสร้างไว้นอก main จึงเริ่มที่ 0 ทุกตัว'),
    10: c('m starts at 5. This line runs once, before main starts, and never again.', 'm เริ่มที่ 5 บรรทัดนี้ทำงานครั้งเดียวก่อน main เริ่ม และไม่ทำงานอีก'),
    15: c('This check is true only when x+y is a multiple of 7.', 'เงื่อนไขนี้เป็นจริงเฉพาะเมื่อ x+y หารด้วย 7 ลงตัว'),
    16: c('m keeps this value until line 16 runs again, even into the next round.', 'ค่า m นี้อยู่ต่อไปจนกว่าบรรทัด 16 จะทำงานอีกครั้ง แม้ข้ามไปรอบถัดไป'),
    19: c('The format ends with a space and \\n: the space is at the end of the line, so it doesn’t count here.', 'รูปแบบข้อความลงท้ายด้วยช่องว่างและ \\n ช่องว่างนั้นอยู่ท้ายบรรทัด จึงไม่นับในแบบฝึกนี้'),
  },
  // Each is the output of a misreading compiled with MSVC 19.51 (scratch variants, not shipped): m = x every pass (the
  // if ignored) -> 810; m back to 5 at the start of every round -> 825; the if controls lines 16 AND 17 -> 108; line 16
  // never runs (m stays 5) -> 855; y < 10 (8 passes) -> 717; x <= 10 (11 rounds) -> 985; y from 0 -> 958; the outer for
  // owns nothing (inner loop once, x = 10) -> 170; line 17 without + x -> 402; m starting at 0 -> 782.
  // None of them is in {sums} (25 … 807), so the worked answer never shows one.
  forbidden: ['810', '825', '108', '855', '717', '985', '958', '170', '402', '782'],
  starter: serializeWorksheet(emptyWorksheet(q7Table)),
  trace: () => import('../traces/posn-2567m-q7.trace.json').then(module => module.default as CompiledTrace),
};

// ---- Question 6 --------------------------------------------------------------------------------------------------
// Page 5, question 6 (3 points). Monospace font: indents 4 / 4 / 8 / 8 / 8 / 12 / 8 / 12 / 4 / 4 / 4 / 4 / 8 / 8 / 8 /
// 12 / 8 / 12 / 4 / 4 spaces for lines 14-33, measured on the page image; the format "%c  " has two spaces. Printed line
// numbers 8-34; line 12 is empty. Must equal exams/posn-2567m-q6.display.txt (test). The answer is a set (E16):
// A = the letters line 16 prints, B = line 26's; the paper asks for A ∩ B.
// Evidence: MSVC 19.51, 226 steps, stdout "A  D  E  E  F  I  G  J  K  K  L  O  M  P  Q  Q  \nZ  W  V  V  U  R  T  Q  P  P  O
// L  N  K  J  J  " (no new line at the end).
// Rows (E15): the two for loops take turns (line 14, then line 24), one row per pass: 16 + 16 = 32. The 'out' columns
// hold the letter each pass prints (ch1 or ch2 BEFORE that pass changes it), so the paper replay never prints a letter
// the paper lacks. Two example rows (x = 4, 5), so the quiz can sit in row 3 (x = 6), the first pass where both ifs
// are true.
const q6Table: TraceTable = {
  round: { line: 14, hl: 'x < 20', var: 'x' },
  then: [{ line: 24, hl: 'x < 20', var: 'x' }],
  columns: [
    { id: 'x', var: 'x', line: 14, code: 'x', at: 'start', guide: 'x++' },
    // No faint formula: the letter is the point of the question.
    { id: 'a', var: '', line: 16, code: 'printf("%c  ",ch1);', at: 'out', loops: [0], guide: '' },
    { id: 'b', var: '', line: 26, code: 'printf("%c  ",ch2);', at: 'out', loops: [1], guide: '' },
  ],
  // 32 rows; spare rows so a (wrong) extra row pauses the replay as "extra".
  example: 2, startRows: 4, maxRows: 40,
};

export const posn2567mq6: TraceLesson = {
  format: 'trace', id: 'posn-2567m-q6', module: 'posn-loops', order: 14, time: 20,
  title: c('POSN 2567 practice paper (unofficial) · Question 6: letters in both sets', 'สอวน. 2567 ข้อสอบฝึก (ไม่เป็นทางการ) ข้อ 6: ตัวอักษรที่อยู่ในทั้งสองเซต'),
  paper: theory2567m, number: 6, points: 3,
  // TH = the paper's words ("ถ้าหากทดลองรันโปรแกรมต่อไปนี้ (3 คะแนน)" … "มีค่าเท่ากับ ……"); EN = our translation.
  prompt: c('Suppose the following program is run. If set A is the characters printed on line 16 and set B the characters printed on line 26, what is A ∩ B?',
    'ถ้าหากทดลองรันโปรแกรมต่อไปนี้ ถ้าหากเซต A คือ ผลลัพธ์การพิมพ์ตัวอักษรในบรรทัดที่ 16 และเซต B คือ ผลลัพธ์การพิมพ์ตัวอักษรในบรรทัดที่ 26 อยากทราบว่าค่าของ A ∩ B มีค่าเท่ากับ …'),
  citation: c('theory2567m.pdf · page 5 · question 6', 'theory2567m.pdf · หน้า 5 · ข้อ 6'),
  source: source(5, 6),
  firstLine: 8,
  code: [
    '#include <stdio.h>',
    'char ch1 = \'A\';',
    'char ch2 = \'Z\';',
    'int x,y;',
    '',
    'int main(void) {',
    '    for(x = 4; x < 20; x++)',
    '    {',
    '        printf("%c  ",ch1);',
    '        ch1 = ch1+1;',
    '        if ((x%2)==0)',
    '            ch1 = ch1+2;',
    '        if ((x%3)==0)',
    '            ch1 = ch1 - 3;',
    '    }',
    '    printf("\\n");',
    '    for(x = 4; x < 20; x++)',
    '    {',
    '        printf("%c  ",ch2);',
    '        ch2 = ch2-1;',
    '        if ((x%2)==0)',
    '            ch2 = ch2-2;',
    '        if ((x%3)==0)',
    '            ch2 = ch2 + 3;',
    '    }',
    '    return 0;',
    '}',
  ].join('\n'),
  spacing: 'edges-free', answerInput: 'text',
  answer: { kind: 'sets', sets: [{ name: 'A', line: 16 }, { name: 'B', line: 26 }], parts: [{ label: '', expr: 'A ∩ B' }] },
  table: q6Table,
  // The loops hold the rows (table.round and table.then). Checked against the trace: each true if runs its line next.
  conditions: [
    { line: 18, hl: '(x%2)==0', role: 'if', then: 19 },
    { line: 20, hl: '(x%3)==0', role: 'if', then: 21 },
    { line: 28, hl: '(x%2)==0', role: 'if', then: 29 },
    { line: 30, hl: '(x%3)==0', role: 'if', then: 31 },
  ],
  // Two example rows (x = 4, 5): the free replay plays both (Relief's 22:29 P3: the texts said "row 1"), up to just
  // before row 2's line 17 makes row 3's letter (pausedExampleCut, Relief's 01:40 P3).
  copy: {
    watchExample: c('Watch rows 1 and 2 (free)', 'ดูแถวที่ 1 และ 2 (ฟรี)'),
    pausedExampleCut: c('The free replay stops just before the two example rows end: the next step gives row 3 its letter. Hint 1 opens more.',
      'รีเพลย์ฟรีหยุดก่อนจบสองแถวตัวอย่างเล็กน้อย เพราะขั้นถัดไปให้ตัวอักษรกับแถวที่ 3 คำใบ้ที่ 1 จะเปิดเพิ่ม'),
    pausedExample: c('The free replay covers the two example rows. Hint 1 opens more.', 'รีเพลย์ฟรีแสดงเฉพาะสองแถวตัวอย่าง คำใบ้ที่ 1 จะเปิดเพิ่ม'),
    diffBlank: c('Your working space is empty after the two example rows. Fill it in row by row and hand in again: the replay then stops where your paper and the computer first differ.',
      'พื้นที่ทดยังว่างหลังสองแถวตัวอย่าง ลองเขียนทีละแถวแล้วส่งอีกครั้ง รีเพลย์จะหยุดตรงจุดแรกที่กระดาษต่างจากคอมพิวเตอร์'),
  },
  // Step 21 = line 19 in row 3 (x = 6): line 17 has made ch1 'F', and line 19 adds 2: 'H'. The free replay stops at
  // step 13, where line 17 of row 2 makes row 3's letter; hint 1 at 23, before line 21 makes row 4's (Relief's 23:52
  // P2 2: the quiz used to sit on that step, so it gave row 4's letter away inside hint 1).
  quiz: [{
    at: 21, var: 'ch1',
    prompt: c('x is {x}, so (x%2)==0 is true and line 19 runs: ch1 = ch1+2. Line 17 has just made ch1 \'{before}\'. What will ch1 be?',
      'x เป็น {x} ค่า (x%2)==0 จึงเป็นจริง บรรทัด 19 ทำงาน คือ ch1 = ch1+2 บรรทัด 17 เพิ่งทำให้ ch1 เป็น \'{before}\' แล้ว ch1 จะเป็นอะไร?'),
    why: c('Two letters after \'{before}\': line 17 adds 1 in every pass, and line 19 adds 2 more when x is even.',
      'นับต่อจาก \'{before}\' ไปสองตัว เพราะบรรทัด 17 บวก 1 ทุกครั้งที่วน และบรรทัด 19 บวกเพิ่มอีก 2 เมื่อ x เป็นเลขคู่'),
    notYet: c('Not yet. Count on two letters from \'{before}\'.', 'ยังไม่ใช่ ลองนับต่อไปอีกสองตัวอักษรจาก \'{before}\''),
  }],
  hints: [
    { ...c('Line 16 prints ch1 first, then lines 17 to 21 change it for the next pass: +1 every time, +2 more when x is even, and -3 when x divides by 3. The second loop does the opposite to ch2: -1, then -2 more when x is even, and +3 when x divides by 3. Each loop runs for x = 4 to 19, so each line prints 16 letters.',
      'บรรทัด 16 พิมพ์ ch1 ก่อน แล้วบรรทัด 17 ถึง 21 จึงเปลี่ยนค่าไว้สำหรับการวนครั้งถัดไป: +1 ทุกครั้ง +2 เพิ่มเมื่อ x เป็นเลขคู่ และ -3 เมื่อ x หารด้วย 3 ลงตัว\nลูปที่สองทำกลับกันกับ ch2 คือ -1 แล้ว -2 เพิ่มเมื่อ x เป็นเลขคู่ และ +3 เมื่อ x หารด้วย 3 ลงตัว\nแต่ละลูปวนเมื่อ x เป็น 4 ถึง 19 แต่ละบรรทัดจึงพิมพ์ 16 ตัวอักษร'),
      math: [
        c('After each print, ch1 changes by + 1, then + 2 more when x%2 == 0, then − 3 when x%3 == 0.',
          'หลังพิมพ์แต่ละครั้ง ch1 เปลี่ยน + 1 แล้ว + 2 อีกเมื่อ x%2 == 0 แล้ว − 3 เมื่อ x%3 == 0'),
        c('ch2 does the opposite: − 1, − 2 and + 3.',
          'ch2 ทำตรงข้าม: − 1, − 2 และ + 3'),
        c('When x%6 == 0: + 1 + 2 − 3 = 0, so the next letter is the same.',
          'เมื่อ x%6 == 0: + 1 + 2 − 3 = 0 ตัวอักษรถัดไปจึงเป็นตัวเดิม'),
        c('x%2 and x%3 both repeat every 6 passes, so the changes repeat every 6 passes: one cycle of changes jumps 6 passes at once.',
          'x%2 และ x%3 ซ้ำทุก 6 รอบ ค่าที่เปลี่ยนจึงซ้ำทุก 6 รอบ: ใช้ผลรวมหนึ่งรอบวงกระโดดข้ามได้ทีละ 6 รอบ'),
      ] },
    { ...c('When x divides by 6, both ifs are true and the changes cancel out (+1 +2 -3, or -1 -2 +3), so the next pass prints the same letter again. A set keeps each letter once: list the letters line 16 prints and those line 26 prints, then keep the letters that are in both lists.',
      'เมื่อ x หารด้วย 6 ลงตัว if ทั้งสองเป็นจริงและการเปลี่ยนค่าหักล้างกันพอดี (+1 +2 -3 หรือ -1 -2 +3) การวนครั้งถัดไปจึงพิมพ์ตัวอักษรเดิมซ้ำ\nเซตเก็บตัวอักษรแต่ละตัวครั้งเดียว\n{learner}ลองเขียนตัวอักษรที่บรรทัด 16 พิมพ์และที่บรรทัด 26 พิมพ์ แล้วเก็บเฉพาะตัวที่อยู่ในทั้งสองรายการ'),
      math: [
        c('ch1 starts at \'A\' when x = 4 and moves +3 → \'D\', +1 → \'E\', +0 → \'E\', …; ch2 starts at \'Z\' and moves −3 → \'W\', −1 → \'V\', −0 → \'V\', …',
          'ch1 เริ่มที่ \'A\' เมื่อ x = 4 แล้วเลื่อน +3 → \'D\', +1 → \'E\', +0 → \'E\', … ส่วน ch2 เริ่มที่ \'Z\' แล้วเลื่อน −3 → \'W\', −1 → \'V\', −0 → \'V\', …'),
        // Every pass, filled from the run (Relief's 11:42 P3): line 16's 16 letters, then line 26's.
        c('All 16 passes of each loop, as lines 16 and 26 print them: {output}',
          'ครบทั้ง 16 รอบของแต่ละลูป ตามที่บรรทัด 16 และ 26 พิมพ์: {output}'),
        c('Each letter once: A = {setA} and B = {setB}',
          'เก็บตัวอักษรละครั้ง: A = {setA} และ B = {setB}'),
        c('Shortcut: every 6 passes ch1 moves + 3 + 1 + 0 + 1 + 3 − 2 = + 6, so it is \'G\' at x = 10 and \'M\' at x = 16; ch2 moves − 6: \'Z\', \'T\', \'N\'.',
          'ทางลัด: ทุก 6 รอบ ch1 เลื่อน + 3 + 1 + 0 + 1 + 3 − 2 = + 6 จึงเป็น \'G\' เมื่อ x = 10 และ \'M\' เมื่อ x = 16 ส่วน ch2 เลื่อน − 6: \'Z\', \'T\', \'N\''),
        c('A ∩ B = {part1}',
          'A ∩ B = {part1}'),
      ] },
  ],
  worked: c(
    'Line 16 prints ch1 before lines 17 to 21 change it, so A is every letter ch1 holds at the start of a pass: A = {setA}. Line 26 does the same with ch2, which moves down the alphabet: B = {setB}. The letters in both: A ∩ B = {part1}. When x divides by 6 both ifs are true and the changes cancel out, so the next pass prints the same letter again; a set keeps it once.',
    'บรรทัด 16 พิมพ์ ch1 ก่อนที่บรรทัด 17 ถึง 21 จะเปลี่ยนค่า A จึงเป็นตัวอักษรทุกตัวที่ ch1 มีตอนเริ่มการวนแต่ละครั้ง: A = {setA} บรรทัด 26 ทำแบบเดียวกันกับ ch2 ซึ่งถอยหลังตามตัวอักษร: B = {setB} ตัวอักษรที่อยู่ในทั้งสองเซตคือ A ∩ B = {part1} เมื่อ x หารด้วย 6 ลงตัว if ทั้งสองเป็นจริงและการเปลี่ยนค่าหักล้างกัน การวนครั้งถัดไปจึงพิมพ์ตัวอักษรเดิมซ้ำ ซึ่งเซตนับเพียงครั้งเดียว',
  ),
  habits: [
    c('char ch1 = \'A\'; and char ch2 = \'Z\'; sit outside main, so they start at \'A\' and \'Z\'; int x,y; start at 0, and y is never used.',
      'char ch1 = \'A\'; และ char ch2 = \'Z\'; อยู่นอก main จึงเริ่มที่ \'A\' และ \'Z\' ส่วน int x,y; เริ่มที่ 0 และ y ไม่ได้ถูกใช้เลย'),
    c('A char is a number: ch1 = ch1+2 moves two letters on, and ch2 = ch2-1 moves one letter back.',
      'ตัวแปร char ก็คือตัวเลข: ch1 = ch1+2 เลื่อนไปข้างหน้าสองตัวอักษร ส่วน ch2 = ch2-1 ถอยหลังหนึ่งตัวอักษร'),
    c('The printf comes first in each pass: the letter printed is the one from before that pass’s changes.',
      'คำสั่ง printf อยู่ก่อนในการวนแต่ละครั้ง ตัวอักษรที่พิมพ์จึงเป็นค่าก่อนที่การวนครั้งนั้นจะเปลี่ยน'),
    c('Two ifs in a row are both checked: when x divides by 6, both changes happen in the same pass.',
      'if สองตัวที่เขียนต่อกันถูกตรวจทั้งคู่ เมื่อ x หารด้วย 6 ลงตัว การเปลี่ยนค่าทั้งสองแบบจึงเกิดในการวนครั้งเดียวกัน'),
    c('A set keeps each letter once, in any order, and ∩ keeps only the letters that are in both sets.',
      'เซตเก็บตัวอักษรแต่ละตัวครั้งเดียว เรียงอย่างไรก็ได้ และ ∩ เก็บเฉพาะตัวที่อยู่ในทั้งสองเซต'),
  ],
  recap: {
    did: c('You answered a camp 1 practice question about sets by hand, then checked every printed letter against the computer’s recorded trace.',
      'ตอบโจทย์ข้อสอบฝึก สอวน. ค่าย 1 เรื่องเซตด้วยมือ แล้วตรวจตัวอักษรทุกตัวที่พิมพ์กับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('Line 16 printed A = {setA} and line 26 printed B = {setB}, so A ∩ B = {part1}. A letter printed twice counted once.',
      'บรรทัด 16 พิมพ์ A = {setA} และบรรทัด 26 พิมพ์ B = {setB} ดังนั้น A ∩ B = {part1} ตัวอักษรที่พิมพ์สองครั้งนับเพียงครั้งเดียว'),
    bigIdea: c('Follow a char like a number, pass by pass, and print it before the changes when printf comes first. Then a set is just the letters, each once.',
      'ไล่ตัวแปร char เหมือนตัวเลขทีละครั้ง และเมื่อ printf มาก่อน ตัวที่พิมพ์คือค่าก่อนเปลี่ยน จากนั้นเซตก็คือตัวอักษรทั้งหมดโดยนับแต่ละตัวครั้งเดียว'),
    tryAtHome: c('On paper, change ch1 = ch1 - 3 on line 21 to ch1 = ch1 - 2 and trace the first six passes. Which letter stops repeating? Ask someone at home to check it with you.',
      'บนกระดาษ ลองเปลี่ยน ch1 = ch1 - 3 ในบรรทัด 21 เป็น ch1 = ch1 - 2 แล้วไล่การวนหกครั้งแรก ตัวอักษรตัวไหนเลิกซ้ำ? ชวนคนที่บ้านช่วยตรวจด้วยกัน'),
  },
  notePrompt: c('Why is the same letter printed twice in a row when x divides by 6?', 'ทำไมตัวอักษรเดิมจึงพิมพ์ซ้ำสองครั้งติดกันเมื่อ x หารด้วย 6 ลงตัว? {learner}ลองจดไว้'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  // Three decl steps (lines 9, 10 and 11): one narration.decl would replace all three, so the default sentence stays.
  narration: {},
  lineNotes: {
    // Thai notes start with a word: a leading symbol would run into the line number before it.
    16: c('The letter is printed before this pass changes ch1.', 'ตัวอักษรถูกพิมพ์ก่อนที่การวนครั้งนี้จะเปลี่ยน ch1'),
    23: c('A new line between the two sets of letters.', 'ขึ้นบรรทัดใหม่ระหว่างตัวอักษรสองชุด'),
    26: c('The letter is printed before this pass changes ch2.', 'ตัวอักษรถูกพิมพ์ก่อนที่การวนครั้งนี้จะเปลี่ยน ch2'),
  },
  // Each is A ∩ B under a misreading compiled with MSVC 19.51 (scratch variants, not shipped): the letter printed after
  // the changes (also x <= 20) -> {I, J, K, L, O, P, Q, R}; the second if read as else if -> {A, D, E, H, I, J, M, N, Q,
  // R, S, V, W, Z}; the ifs ignored -> {K, L, M, N, O, P}; ch2's changes read with ch1's signs -> {L, O, Q}.
  forbidden: ['{I, J, K, L, O, P, Q, R}', '{A, D, E, H, I, J, M, N, Q, R, S, V, W, Z}', '{K, L, M, N, O, P}', '{L, O, Q}'],
  starter: serializeWorksheet(emptyWorksheet(q6Table)),
  trace: () => import('../traces/posn-2567m-q6.trace.json').then(module => module.default as CompiledTrace),
};

// ---- Question 3 --------------------------------------------------------------------------------------------------
// Page 2, question 3 (2 points). Monospace font: indents 4 / 4 / 8 / 8 / 12 / 4 / 4 / 4 spaces for lines 12-19, measured
// on the page image; "for (" with a space and "y =1" are on the paper. Printed line numbers 8-20. The paper prints a
// box on line 12 where this program has 48 (E17, lesson.blank): the answer is the box's value, the one bound that
// makes the program print Sum = 999 (47 prints Sum = 953 and 49 prints Sum = 1045; scratch builds, not shipped). Must
// equal exams/posn-2567m-q3.display.txt (test). No compile fixes (the paper is standard C).
// Evidence: MSVC 19.51, 215 steps, stdout "Sum = 999\n".
// Rows (E3): one row for each pass where line 15 is true (m = 1, 6 … 46: 10 rows), the passes where x changes. sum is
// read at the end of the row (at: 'end'), so a wrong or blank one stops the paper replay before line 14 adds that
// pass's x. The answer is not in the table: after the last row one more pass makes sum 999, and the box is the m
// whose check must be false next. The paper replay stops before that last pass's check (box.ts boxStop), so it shows
// neither sum 999 nor the check that ends the loop.
const q3Table: TraceTable = {
  round: { line: 12, hl: 'm < 48', var: 'm' },
  rowsWhen: [{ line: 15, hl: '(m%5)==1' }],
  columns: [
    // No faint formulas: the blocks of five passes are the point of the question.
    { id: 'm', var: 'm', line: 12, code: 'm', at: 'start', guide: '' },
    { id: 'sum', var: 'sum', line: 12, code: 'sum', at: 'end', guard: true, guide: '' },
    { id: 'x', var: 'x', line: 16, code: 'x = m;', guide: '' },
  ],
  // 10 rows; spare rows so a (wrong) extra row pauses the replay as "extra".
  example: 1, startRows: 4, maxRows: 14,
};

export const posn2567mq3: TraceLesson = {
  format: 'trace', id: 'posn-2567m-q3', module: 'posn-loops', order: 16, time: 20,
  title: c('POSN 2567 practice paper (unofficial) · Question 3: the value in the box', 'สอวน. 2567 ข้อสอบฝึก (ไม่เป็นทางการ) ข้อ 3: ค่าในกรอบสี่เหลี่ยม'),
  paper: theory2567m, number: 3, points: 2,
  // TH = the paper's words ("จากโปรแกรมต่อไปนี้ (2 คะแนน)" … "ค่าในกรอบสี่เหลี่ยมควรมีค่าเป็นเท่าใด ผลการรันโปรแกรมจึงเป็น
  // Sum = 999"); EN = our translation.
  prompt: c('From the following program: what value should be in the box, so that running the program gives Sum = 999?',
    'จากโปรแกรมต่อไปนี้ ค่าในกรอบสี่เหลี่ยมควรมีค่าเป็นเท่าใด ผลการรันโปรแกรมจึงเป็น Sum = 999'),
  citation: c('theory2567m.pdf · page 2 · question 3', 'theory2567m.pdf · หน้า 2 · ข้อ 3'),
  source: boxSource(2, 3),
  firstLine: 8,
  code: [
    '#include <stdio.h>',
    'int x = 2,y =1,m;',
    'int sum = 0;',
    'int main(void) {',
    '    for (m = -2; m < 48; m++)',
    '    {',
    '        sum = sum + x;',
    '        if ((m%5)==1)',
    '            x = m;',
    '    }',
    '    printf("Sum = %d\\n",sum);',
    '    return 0;',
    '}',
  ].join('\n'),
  // One whole number: a number keyboard.
  spacing: 'edges-free', answerInput: 'numeric',
  answer: { kind: 'blank' },
  blank: { line: 12, text: '48' },
  table: q3Table,
  // The loop on line 12 holds the rows' checks; the if on line 15 makes the rows.
  conditions: [{ line: 15, hl: '(m%5)==1', role: 'if', then: 16 }],
  copy: {
    workingHelp: c('Optional, like the spare space on the paper. Write one row for each pass of the loop where line 15 is true, in order. The passes between the rows still add x to sum, so count them in. Each column is one line of the loop: write the value that line leaves.',
      'ไม่บังคับ เหมือนพื้นที่ว่างในกระดาษข้อสอบ เขียนหนึ่งแถวต่อการวนลูปหนึ่งครั้ง เฉพาะครั้งที่บรรทัด 15 เป็นจริง เรียงตามลำดับ การวนที่อยู่ระหว่างแถวก็ยังบวก x เข้า sum ด้วย อย่าลืมนับ แต่ละคอลัมน์คือหนึ่งบรรทัดในลูป ให้เขียนค่าที่บรรทัดนั้นใส่ไว้ในกล่อง'),
  },
  // Step 42 = line 14 when m = 7: line 16 made x 6 in the pass before (row 2), so sum 13 -> 19. The free replay stops at
  // step 37 and hint 1 at 58, just before line 14 adds the sum that rows 2 and 3 hold (trace-core opens).
  quiz: [{
    at: 42, var: 'sum',
    prompt: c('sum is {before} and x is {x}: line 16 changed x in the pass before. Line 14 runs: sum = sum + x. What will sum be?',
      'ตอนนี้ sum เป็น {before} และ x เป็น {x} เพราะบรรทัด 16 เปลี่ยน x ไปในการวนครั้งก่อน บรรทัด 14 ทำงาน: sum = sum + x แล้ว sum จะเป็นเท่าไร?'),
    why: c('Line 14 adds x as it is now: {before} + {x}. Line 16 changed x in the pass before, so each pass now adds {x}, until (m%5)==1 is true again.',
      'บรรทัด 14 บวก x ค่าที่มีอยู่ตอนนี้: {before} + {x} บรรทัด 16 เปลี่ยน x ไปในการวนครั้งก่อน การวนแต่ละครั้งจากนี้จึงบวก {x} จนกว่า (m%5)==1 จะเป็นจริงอีกครั้ง'),
    notYet: c('Not yet. Line 14 adds x as it is now ({x}) to sum ({before}).', 'ยังไม่ใช่ บรรทัด 14 บวก x ค่าที่มีอยู่ตอนนี้ ({x}) เข้ากับ sum ({before})'),
  }],
  hints: [
    { ...c('Line 14 runs before the if on line 15, so in the pass where (m%5)==1 is true, sum still adds the old x; the new x (that pass’s m) counts from the next pass on. x starts at 2, and in C m%5 is -2 for m = -2 and -1 for m = -1, never 1: the first four passes (m = -2 to 1) add 2 each. After that x changes only at m = 6, 11, 16 …, and the passes in between all add the same x.',
      'บรรทัด 14 ทำงานก่อน if ในบรรทัด 15 ในการวนที่ (m%5)==1 เป็นจริง sum จึงยังบวก x ค่าเดิม\nส่วน x ค่าใหม่ (คือ m ของการวนครั้งนั้น) จะถูกบวกตั้งแต่การวนครั้งถัดไป\nx เริ่มที่ 2 และในภาษา C ค่าของ m%5 เป็น -2 เมื่อ m = -2 และเป็น -1 เมื่อ m = -1 ไม่เคยเป็น 1\nการวนสี่ครั้งแรก (m = -2 ถึง 1) จึงบวกครั้งละ 2\nหลังจากนั้น x เปลี่ยนเฉพาะเมื่อ m = 6, 11, 16 … และการวนที่อยู่ระหว่างนั้นบวก x ค่าเดียวกันทั้งหมด'),
      math: [
        c('Each pass adds x before the if can change it: sum = sum + x.',
          'ทุกรอบบวก x ก่อนที่ if จะเปลี่ยนค่า: sum = sum + x'),
        c('(m%5)==1 at m = 1, 6, 11, …: x = m from the next pass on.',
          '(m%5)==1 เมื่อ m = 1, 6, 11, …: x = m ตั้งแต่รอบถัดไป'),
        c('x changes every five passes, and each new x is 5 more than the last: the blocks form a series that steps by 5.',
          'x เปลี่ยนทุกห้ารอบ และ x ค่าใหม่มากกว่าค่าก่อน 5 เสมอ ผลรวมของแต่ละช่วงจึงเป็นอนุกรมที่เพิ่มทีละ 5'),
        c('In C, m%5 for a negative m is 0 or below (−2%5 = −2, −5%5 = 0), never 1.',
          'ในภาษา C ถ้า m ติดลบ m%5 จะเป็น 0 หรือติดลบ (−2%5 = −2, −5%5 = 0) ไม่เคยเป็น 1'),
      ] },
    { ...c('The program prints Sum = 999, so the loop must stop right after the pass that makes sum 999. Keep adding rows while sum is below 999, then go on one pass at a time. When you find that pass, think: m < □ must be true for its m, and false for the very next m.',
      'โปรแกรมพิมพ์ Sum = 999 ลูปจึงต้องหยุดทันทีหลังการวนครั้งที่ทำให้ sum เป็น 999\n{learner}ลองเพิ่มแถวไปเรื่อย ๆ ตราบที่ sum ยังน้อยกว่า 999 แล้วไล่ต่อทีละครั้ง\nเมื่อเจอการวนครั้งนั้นแล้ว ลองคิดว่า m < □ ต้องเป็นจริงสำหรับ m ของครั้งนั้น และต้องเป็นเท็จสำหรับ m ถัดไปทันที'),
      math: [
        c('m = −2 … 1 add 2 each: 4 × 2 = 8.',
          'm = −2 … 1 บวกครั้งละ 2: 4 × 2 = 8'),
        c('Then each block of five passes adds the x set before it: 8 + (5 × 1) = 13, 13 + (5 × 6) = 43, …',
          'จากนั้นทุกช่วงห้ารอบบวก x ที่ตั้งไว้ก่อนช่วงนั้น: 8 + (5 × 1) = 13, 13 + (5 × 6) = 43, …'),
        c('Shortcut: x = 1, 6, 11, …, 41 go up by 5, so the nine blocks add 5 × 9 × (1 + 41) / 2 = 945: sum = 8 + 945 = 953',
          'ทางลัด: x = 1, 6, 11, …, 41 เพิ่มทีละ 5 เก้าช่วงจึงบวกรวม 5 × 9 × (1 + 41) / 2 = 945: sum = 8 + 945 = 953'),
        c('At the rows m = {first} … {last}: sum = {sums}',
          'ที่แถว m = {first} … {last}: sum = {sums}'),
        c('The pass m = 47 adds {last}: {total} + {last} = 999.',
          'รอบ m = 47 บวก {last}: {total} + {last} = 999'),
        c('m < □ is true for 47 and false for {exit}, so □ = {box}.',
          'm < □ เป็นจริงเมื่อ m = 47 และเป็นเท็จเมื่อ m = {exit} ดังนั้น □ = {box}'),
      ] },
  ],
  // 8 and 47 are pinned to the trace in lessons.test.ts; {sums} are the rows' sums, {total} the last row's.
  worked: c(
    'Line 14 adds x before line 15 can change it. The first four passes (m = -2 to 1) add 2 each: sum is 8 when x becomes 1. After that x changes every fifth pass (m = 6, 11, 16 …), and the five passes of each block add the same x, so at the rows (m = {first} … {last}) sum is {sums}. One more pass, m = 47, adds the x the last row set ({last}): {total} + {last} = 999. To print Sum = 999 the loop must stop right there: m < □ must be true for m = 47 and false for m = {exit}, so □ = {box}.',
    'บรรทัด 14 บวก x ก่อนที่บรรทัด 15 จะเปลี่ยน x ได้ การวนสี่ครั้งแรก (m = -2 ถึง 1) บวกครั้งละ 2 ค่าของ sum จึงเป็น 8 ตอนที่ x เปลี่ยนเป็น 1 หลังจากนั้น x เปลี่ยนทุก ๆ ห้าครั้งของการวน (เมื่อ m = 6, 11, 16 …) และการวนห้าครั้งในแต่ละช่วงบวก x ค่าเดียวกัน ในแถวต่าง ๆ (m = {first} … {last}) ค่าของ sum จึงเป็น {sums} การวนอีกหนึ่งครั้งคือ m = 47 บวก x ที่แถวสุดท้ายเปลี่ยนไว้ ({last}): {total} + {last} = 999 จะพิมพ์ Sum = 999 ได้ ลูปต้องหยุดตรงนั้นพอดี m < □ จึงต้องเป็นจริงเมื่อ m = 47 และเป็นเท็จเมื่อ m = {exit} ดังนั้น □ = {box}',
  ),
  habits: [
    c('int x = 2,y =1,m; and int sum = 0; sit outside main: x starts at 2, sum at 0, and m gets its first value from the for. y is never used.',
      'int x = 2,y =1,m; และ int sum = 0; อยู่นอก main: x เริ่มที่ 2 ส่วน sum เริ่มที่ 0 และ m ได้ค่าแรกจากลูป for ส่วน y ไม่ได้ถูกใช้เลย'),
    c('The order of the lines matters: line 14 adds x before line 16 changes it, so the new x counts from the next pass.',
      'ลำดับของบรรทัดสำคัญ: บรรทัด 14 บวก x ก่อนที่บรรทัด 16 จะเปลี่ยนค่า x ค่าใหม่จึงเริ่มนับตั้งแต่การวนครั้งถัดไป'),
    c('In C, % keeps the sign of the number on its left: -2%5 is -2, never 1.', 'ในภาษา C ผลของ % มีเครื่องหมายตามตัวเลขทางซ้าย: -2%5 ได้ -2 ไม่ใช่ 1'),
    c('A for loop ends at its first false check. To find a missing bound, trace until the result matches, then take the m whose check must be false.',
      'ลูป for จบที่การตรวจเงื่อนไขครั้งแรกที่เป็นเท็จ ถ้าต้องหาขอบเขตที่หายไป ให้ไล่โค้ดจนผลลัพธ์ตรง แล้วเลือก m ที่การตรวจเงื่อนไขต้องเป็นเท็จ'),
    c('With m < □, the box is one more than the last m that runs.', 'เมื่อใช้ m < □ ค่าในกรอบจะมากกว่า m ตัวสุดท้ายที่ลูปทำงานอยู่ 1'),
  ],
  recap: {
    did: c('You found the value in the box by hand, like the real test, then checked your rows against the computer’s recorded trace.',
      'หาค่าในกรอบสี่เหลี่ยมด้วยมือเหมือนสอบจริง แล้วตรวจแถวต่าง ๆ กับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('sum reached 999 in the pass m = 47, so the loop had to end at m = {exit}: □ = {box}.', 'sum ถึง 999 ในการวนครั้งที่ m = 47 ลูปจึงต้องจบที่ m = {exit} ดังนั้น □ = {box}'),
    bigIdea: c('A missing bound is found from the result: trace until the output matches, then choose the bound that makes the very next check false.',
      'ขอบเขตที่หายไปหาได้จากผลลัพธ์: ไล่โค้ดจนผลลัพธ์ตรง แล้วเลือกขอบเขตที่ทำให้การตรวจเงื่อนไขครั้งถัดไปเป็นเท็จ'),
    tryAtHome: c('On paper, put 23 in the box and trace it. What does the program print? Ask someone at home to check it with you.',
      'บนกระดาษ ลองใส่ 23 ในกรอบสี่เหลี่ยมแล้วไล่โค้ด โปรแกรมพิมพ์อะไรออกมา? ชวนคนที่บ้านช่วยตรวจด้วยกัน'),
  },
  notePrompt: c('How did you know where the loop had to stop?', '{learner}รู้ได้อย่างไรว่าลูปต้องหยุดตรงไหน? ลองจดไว้'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  // Two decl steps (lines 9 and 10): one narration.decl would replace both, so the default sentence stays.
  narration: {},
  lineNotes: {
    // Thai notes start with a word: a leading symbol or code would run into the line or the sentence before it.
    14: c('sum adds x as it is now, before line 15 can change x.', 'ตัวแปร sum บวก x ค่าที่มีอยู่ตอนนี้ ก่อนที่บรรทัด 15 จะเปลี่ยน x ได้'),
    16: c('x becomes m: from the next pass on, line 14 adds this new x.', 'ค่า x กลายเป็น m ตั้งแต่การวนครั้งถัดไป บรรทัด 14 จะบวก x ค่าใหม่นี้'),
  },
  // Each is the box under a misreading, checked with MSVC 19.51 builds (scratch, not shipped): one pass too many (the
  // check read as letting m = 48 run too) -> 49, which prints Sum = 1045; the number of passes (m = -2 … 47) taken as
  // the bound -> 50, which prints Sum = 1091. Not forbidden: 47, the last m that runs, which the worked answer states.
  // Reading line 16 before line 14, or (m%5) as 0 or as the remainder of -m, never gives Sum = 999 at all.
  forbidden: ['49', '50'],
  starter: serializeWorksheet(emptyWorksheet(q3Table)),
  trace: () => import('../traces/posn-2567m-q3.trace.json').then(module => module.default as CompiledTrace),
};

// ---- Question 4 --------------------------------------------------------------------------------------------------
// Page 3, question 4 (2 points). Monospace font: indents 4 / 4 / 4 / 8 / 8 / 8 / 8 / 4 / 4 / 4 spaces for lines 11-20,
// measured on the page image; line 9 is empty, and the box on line 12 has a space on each side ("x< □ ;"). Printed
// line numbers 8-21. The paper prints a box where this program has 17 (E17, lesson.blank): the answer is the box's
// value, the one bound that makes line 19 print Ans = 2584 (16 prints Ans = 1597 and 18 prints Ans = 4181; scratch
// builds, not shipped). Must equal exams/posn-2567m-q4.display.txt (test). No compile fixes (the paper is standard C).
// Evidence: MSVC 19.51, 106 steps, stdout "1 2 3 5 8 13 21 34 55 89 144 233 377 610 987 1597 2584 Ans = 2584\n".
// Rows = the 17 passes of the for (x = 0 … 16). The box is the number of passes; the paper replay stops before the last
// pass's check (box.ts boxStop), so it never shows fib reach 2584 nor the check that ends the loop. Row 1 is the
// question's own example (1 in the box prints Ans = 1).
const q4Table: TraceTable = {
  round: { line: 12, hl: 'x< 17', var: 'x' },
  columns: [
    { id: 'x', var: 'x', line: 12, code: 'x', at: 'start', guide: 'x++' },
    { id: 'fib', var: 'fib', line: 14, code: 'fib = mx+my;', guard: true, guide: 'mx+my' },
    { id: 'mx', var: 'mx', line: 15, code: 'mx = my;', guide: 'my' },
    { id: 'my', var: 'my', line: 16, code: 'my = fib;', guide: 'fib' },
  ],
  // 17 rows; spare rows so a (wrong) extra row pauses the replay as "extra".
  example: 1, startRows: 4, maxRows: 20,
};

export const posn2567mq4: TraceLesson = {
  format: 'trace', id: 'posn-2567m-q4', module: 'posn-loops', order: 13, time: 20,
  title: c('POSN 2567 practice paper (unofficial) · Question 4: the loop bound in the box', 'สอวน. 2567 ข้อสอบฝึก (ไม่เป็นทางการ) ข้อ 4: ขอบเขตของลูปในกรอบสี่เหลี่ยม'),
  paper: theory2567m, number: 4, points: 2,
  // TH = the paper's words ("ถ้าค่าในกรอบสี่เหลี่ยมในบรรทัดที่ 12 เป็น 1 …"); EN = our translation.
  prompt: c('From the following program: if the box on line 12 holds 1, the answer printed on line 19 is Ans = 1. What should the box hold so that the answer printed on line 19 is Ans = 2584?',
    'จากโปรแกรมต่อไปนี้ ถ้าค่าในกรอบสี่เหลี่ยมในบรรทัดที่ 12 เป็น 1 คำตอบที่ได้ในบรรทัดที่ 19 จะเป็น Ans = 1 อยากทราบว่าค่าในกรอบสี่เหลี่ยมควรเป็นเท่าใด คำตอบที่ได้ในบรรทัดที่ 19 จึงจะเป็น Ans = 2584'),
  citation: c('theory2567m.pdf · page 3 · question 4', 'theory2567m.pdf · หน้า 3 · ข้อ 4'),
  source: boxSource(3, 4),
  firstLine: 8,
  code: [
    '#include <stdio.h>',
    '',
    'int main(void) {',
    '    int mx = 0,my = 1,x,fib = 0;',
    '    for(x=0; x< 17 ; x++)',
    '    {',
    '        fib = mx+my;',
    '        mx = my;',
    '        my = fib;',
    '        printf("%d ",fib);',
    '    }',
    '    printf("Ans = %d\\n",fib);',
    '    return 0;',
    '}',
  ].join('\n'),
  spacing: 'edges-free', answerInput: 'numeric',
  answer: { kind: 'blank' },
  blank: { line: 12, text: '17' },
  table: q4Table,
  // The only check is the table's own loop (line 12), which needs no entry.
  conditions: [],
  // Step 9 = line 14 in round 2 (x = 1): fib = 1 + 1. The free replay stops at step 8 (round 2's check), hint 1 at 14.
  quiz: [{
    at: 9, var: 'fib',
    prompt: c('mx is {mx} and my is {my}. Line 14 runs: fib = mx+my. What will fib be?', 'ตอนนี้ mx เป็น {mx} และ my เป็น {my} บรรทัด 14 ทำงาน: fib = mx+my แล้ว fib จะเป็นเท่าไร?'),
    why: c('fib adds the two numbers before it. Then lines 15 and 16 move them along: mx takes the old my, and my takes the new fib, ready for the next pass.',
      'fib คือผลบวกของสองค่าก่อนหน้า จากนั้นบรรทัด 15 และ 16 เลื่อนค่าต่อไป: mx รับค่า my เดิม และ my รับค่า fib ใหม่ เตรียมไว้สำหรับการวนครั้งถัดไป'),
    notYet: c('Not yet. Add mx ({mx}) and my ({my}).', 'ยังไม่ใช่ ลองบวก mx ({mx}) กับ my ({my})'),
  }],
  hints: [
    { ...c('Use the example the question gives: with 1 in the box the loop runs once (x = 0), and line 19 prints Ans = 1. Each pass makes fib the sum of mx and my, then moves them along, so fib goes 1, 2, 3, 5, 8 … Write one row per pass until fib is 2584.',
      '{learner}ลองใช้ตัวอย่างที่โจทย์ให้มา: ถ้าในกรอบเป็น 1 ลูปจะวนครั้งเดียว (x = 0) และบรรทัด 19 พิมพ์ Ans = 1\nการวนแต่ละครั้งทำให้ fib เป็นผลบวกของ mx กับ my แล้วเลื่อนค่าต่อไป fib จึงเป็น 1, 2, 3, 5, 8 …\nเขียนหนึ่งแถวต่อการวนหนึ่งครั้งจนกว่า fib จะเป็น 2584'),
      math: [
        c('Each pass: fib = mx + my, then mx = my and my = fib.',
          'ทุกรอบ: fib = mx + my แล้ว mx = my และ my = fib'),
        c('So fib goes 1, 2, 3, 5, 8, …: each number is the sum of the two before it.',
          'fib จึงเป็น 1, 2, 3, 5, 8, …: แต่ละตัวคือผลบวกของสองตัวก่อนหน้า'),
        c('x starts at 0, so x < □ runs exactly □ passes.',
          'x เริ่มที่ 0 เงื่อนไข x < □ จึงวนพอดี □ รอบ'),
      ] },
    { ...c('Count the rows it takes to reach 2584: each row is one pass. x starts at 0, so after n passes x has been 0, 1 … up to n - 1, and then the check x< □ must be false. So the box is the number of passes, not the last x.',
      'นับจำนวนแถวที่ต้องใช้จนถึง 2584\nแต่ละแถวคือการวนหนึ่งครั้ง\nx เริ่มที่ 0 หลังการวน n ครั้ง x จึงผ่านค่า 0, 1 … ไปจนถึง n - 1 แล้วการตรวจ x< □ ต้องเป็นเท็จ\nค่าในกรอบจึงเป็นจำนวนครั้งของการวน ไม่ใช่ x ตัวสุดท้าย'),
      math: [
        c('fib after each pass: {sums}',
          'fib หลังแต่ละรอบ: {sums}'),
        c('x = 0 … {last} runs {rounds} passes, and x = {exit} must stop the loop.',
          'x = 0 … {last} วนครบ {rounds} รอบ และ x = {exit} ต้องทำให้ลูปหยุด'),
        c('fib is {total} after pass {rounds}, so □ = {box}.',
          'fib เป็น {total} หลังรอบที่ {rounds} ดังนั้น □ = {box}'),
      ] },
  ],
  // {sums} = fib after each pass; {total} = the last one, {rounds} = the passes, {last} = the last x, {exit} = the x
  // whose check is false.
  worked: c(
    'Each pass makes fib the sum of the two numbers before it (mx+my), and lines 15 and 16 move them along, so the passes give fib = {sums}. fib is {total} after the pass x = {last}, pass {rounds}. With □ = {box}, x< □ is true for x = 0 … {last} and false for x = {exit}: the loop runs exactly {rounds} times, and line 19 prints Ans = {total}. The question’s example agrees: with 1 in the box the loop runs once.',
    'การวนแต่ละครั้งทำให้ fib เป็นผลบวกของสองค่าก่อนหน้า (mx+my) แล้วบรรทัด 15 และ 16 เลื่อนค่าต่อไป การวนแต่ละครั้งจึงได้ fib = {sums} ค่า fib เป็น {total} หลังการวนเมื่อ x = {last} ซึ่งเป็นการวนครั้งที่ {rounds} เมื่อ □ = {box} เงื่อนไข x< □ เป็นจริงเมื่อ x = 0 … {last} และเป็นเท็จเมื่อ x = {exit} ลูปจึงวนพอดี {rounds} ครั้ง และบรรทัด 19 พิมพ์ Ans = {total} ตัวอย่างในโจทย์ก็ตรงกัน: ถ้าในกรอบเป็น 1 ลูปจะวนครั้งเดียว',
  ),
  habits: [
    c('int mx = 0,my = 1,x,fib = 0; gives mx, my and fib their values; x gets its first value from the for.', 'int mx = 0,my = 1,x,fib = 0; ให้ค่าแก่ mx, my และ fib ส่วน x ได้ค่าแรกจากลูป for'),
    c('mx = my; runs before my = fib;, so mx takes the old my: swap the two lines and the numbers come out wrong.',
      'mx = my; ทำงานก่อน my = fib; mx จึงได้ค่า my เดิม ถ้าสลับสองบรรทัดนี้ ตัวเลขจะผิดทันที'),
    c('A for from x = 0 with x< n runs n times: the bound counts the passes, one more than the last x.',
      'ลูป for ที่เริ่ม x = 0 และใช้ x< n วน n ครั้ง: ขอบเขตคือจำนวนครั้งของการวน ซึ่งมากกว่า x ตัวสุดท้าย 1'),
    c('Test your counting on the example the question gives: 1 in the box prints Ans = 1.', 'ทดสอบวิธีนับกับตัวอย่างที่โจทย์ให้มา: ใส่ 1 ในกรอบแล้วได้ Ans = 1'),
    c('printf("%d ",fib); prints every fib on one line; the question asks only about line 19’s Ans.', 'printf("%d ",fib); พิมพ์ fib ทุกค่าต่อกันในบรรทัดเดียว แต่โจทย์ถามเฉพาะ Ans ของบรรทัด 19'),
  ],
  recap: {
    did: c('You found the loop bound in the box by hand, then checked each row against the computer’s recorded trace.',
      'หาขอบเขตของลูปในกรอบสี่เหลี่ยมด้วยมือ แล้วตรวจแต่ละแถวกับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('fib reached {total} after {rounds} passes (x = 0 … {last}), so the box is {box}.', 'fib ถึง {total} หลังการวน {rounds} ครั้ง (x = 0 … {last}) ค่าในกรอบจึงเป็น {box}'),
    bigIdea: c('A for loop from 0 with x< n runs n times: count the passes you need, and that count is the bound.',
      'ลูป for ที่เริ่มจาก 0 และใช้ x< n วน n ครั้ง: นับจำนวนครั้งที่ต้องการ ตัวเลขนั้นคือขอบเขต'),
    tryAtHome: c('On paper, find the value in the box that makes line 19 print Ans = 89. Ask someone at home to check it with you.',
      'บนกระดาษ ลองหาค่าในกรอบที่ทำให้บรรทัด 19 พิมพ์ Ans = 89 ชวนคนที่บ้านช่วยตรวจด้วยกัน'),
  },
  notePrompt: c('How did the question’s example (1 in the box prints Ans = 1) help you count?', 'ตัวอย่างในโจทย์ (ใส่ 1 ในกรอบแล้วได้ Ans = 1) ช่วยให้{learner}นับได้อย่างไร? ลองจดไว้'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  narration: {
    // The only decl step is line 11.
    decl: c('Line 11: int mx = 0,my = 1,x,fib = 0; makes four variables: mx = 0, my = 1, fib = 0, and x, which has no value until the for puts 0 in it.',
      'บรรทัด 11: int mx = 0,my = 1,x,fib = 0; สร้างกล่อง 4 กล่อง คือ mx = 0, my = 1, fib = 0 และ x ซึ่งยังไม่มีค่าจนกว่าลูป for จะใส่ 0 ให้'),
  },
  lineNotes: {
    15: c('mx takes the old my, before line 16 changes my.', 'ตัวแปร mx รับค่า my เดิม ก่อนที่บรรทัด 16 จะเปลี่ยน my'),
    17: c('Each pass prints its fib and a space, all on one line.', 'การวนแต่ละครั้งพิมพ์ fib ของครั้งนั้นตามด้วยช่องว่าง ต่อกันในบรรทัดเดียว'),
  },
  // The box under a misreading, checked with MSVC 19.51 builds (scratch, not shipped): 2584 is F(18) in the usual
  // 1, 1, 2, 3 … numbering -> 18, which prints Ans = 4181. Not forbidden: 16, the last x, which the worked answer states
  // ({last}). Swapping lines 15 and 16 makes fib double (1, 2, 4, 8 …) and never reach 2584.
  forbidden: ['18'],
  starter: serializeWorksheet(emptyWorksheet(q4Table)),
  trace: () => import('../traces/posn-2567m-q4.trace.json').then(module => module.default as CompiledTrace),
};

// ---- Question 8 --------------------------------------------------------------------------------------------------
// Page 7, question 8 (2 points). Monospace font: indents 4 / 8 / 8 / 12 / 16 / 12 / 8 / 4 / 4 spaces for lines 11-19,
// measured on the page image. Printed line numbers 7-20 (the editor's empty line 21 after the last brace is left out),
// so firstLine is 7. The paper prints a box on line 12 where this program has 12 (E17, lesson.blank): the answer is the
// box's value, the one bound that makes the program print sum = 168 (11 prints sum = 153 and 13 prints sum = 183;
// scratch builds, not shipped). Must equal exams/posn-2567m-q8.display.txt (test). No compile fixes (the paper is
// standard C).
// Evidence: MSVC 19.51, 310 steps, stdout "sum = 168 \n".
// The box is the inner loop's bound, so every inner loop ends with a check that would give it away, and how many rows
// each x gets depends on it (from x = 1 on, so do the sums). Rows (E13 bands) = the passes of the inner for (line 12),
// grouped by x: 66 of them. The free, hint and paper replays all stop at hint 2's reach, where row 4 (x = 0, y = 5)
// opens (box.ts boxStop; trace-core cuts every gate there): the same step for every bound from 5 up, so where a replay
// stops never tells the box (Relief's 01:03 P2).
const q8Table: TraceTable = {
  round: { line: 12, hl: 'y <= 12', var: 'y' },
  outer: { line: 11, hl: 'x < 6', var: 'x' },
  columns: [
    { id: 'x', var: 'x', line: 11, code: 'x', at: 'start', guide: '' },
    { id: 'y', var: 'y', line: 12, code: 'y', at: 'start', guide: '' },
    // m changes only in the passes where line 14 is true.
    { id: 'm', var: 'm', line: 15, code: 'm = x;', sparse: true, guide: '' },
    { id: 'sum', var: 'sum', line: 16, code: 'sum = sum + m;', guard: true, guide: 'sum + m' },
  ],
  // 66 rows; room for many more, so the sheet's size never hints at the box.
  example: 1, startRows: 4, maxRows: 90,
};

export const posn2567mq8: TraceLesson = {
  format: 'trace', id: 'posn-2567m-q8', module: 'posn-nested-loops', order: 36, time: 25,
  title: c('POSN 2567 practice paper (unofficial) · Question 8: the inner loop’s bound in the box', 'สอวน. 2567 ข้อสอบฝึก (ไม่เป็นทางการ) ข้อ 8: ขอบเขตของลูปในในกรอบสี่เหลี่ยม'),
  paper: theory2567m, number: 8, points: 2,
  // TH = the paper's words ("จากโปรแกรมต่อไปนี้ (2 คะแนน)" … "ค่าในกรอบสี่เหลี่ยมบรรทัดที่ 12 ควรมีค่าเป็นเท่าใด ผลลัพธ์การรันจึงเป็น
  // sum = 168"); EN = our translation.
  prompt: c('From the following program: what value should be in the box on line 12, so that running the program gives sum = 168?',
    'จากโปรแกรมต่อไปนี้ ค่าในกรอบสี่เหลี่ยมบรรทัดที่ 12 ควรมีค่าเป็นเท่าใด ผลลัพธ์การรันจึงเป็น sum = 168'),
  citation: c('theory2567m.pdf · page 7 · question 8', 'theory2567m.pdf · หน้า 7 · ข้อ 8'),
  source: boxSource(7, 8, 7),
  firstLine: 7,
  code: [
    '#include <stdio.h>',
    'int x,y,sum = 0;',
    'int m = 5;',
    'int main(void) {',
    '    for (x = 0; x < 6; x++)',
    '        for(y = 2; y <= 12; y++)',
    '        {',
    '            if (((x+y)%4)==0)',
    '                m = x;',
    '            sum = sum + m;',
    '        }',
    '    printf("sum = %d \\n",sum);',
    '    return 0;',
    '}',
  ].join('\n'),
  // One whole number: a number keyboard.
  spacing: 'edges-free', answerInput: 'numeric',
  answer: { kind: 'blank' },
  blank: { line: 12, text: '12' },
  table: q8Table,
  // The table's loop is the inner for (line 12); the outer for on line 11 makes the bands.
  conditions: [{ line: 11, hl: 'x < 6', role: 'loop' }, { line: 14, hl: '((x+y)%4)==0', role: 'if', then: 15 }],
  copy: {
    workingHelp: c('Optional, like the spare space on the paper. One row for each pass of the loop on line 12, which adds m to sum: x and y as the pass starts, then m when line 15 runs, then sum. How many rows each x gets depends on the box, so try a value for it first.',
      'ไม่บังคับ เหมือนพื้นที่ว่างในกระดาษข้อสอบ เขียนหนึ่งแถวต่อการวนหนึ่งครั้งของลูปในบรรทัด 12 ซึ่งบวก m เข้า sum: ค่า x และ y ตอนเริ่มการวน แล้ว m ถ้าบรรทัด 15 ทำงาน แล้วตามด้วย sum จำนวนแถวของ x แต่ละค่าขึ้นกับค่าในกรอบ จึงควรลองเดาค่าในกรอบก่อน'),
    workingCaption: c('Working space: one row for each pass of the loop on line 12', 'พื้นที่ทด: หนึ่งแถวต่อการวนหนึ่งครั้งของลูปในบรรทัด 12'),
  },
  // Step 11 = line 16 in row 2 (x = 0, y = 3): line 14 is false, m is still 5, so sum 5 -> 10. The free replay stops at
  // step 9 (row 2's check), hint 1 at 13 (row 3's); the box's stop is hint 2's reach, where row 4 (y = 5) opens, the
  // same for every bound from 5 up (box.ts boxStop, Relief's 01:03 P2).
  quiz: [{
    at: 11, var: 'sum',
    prompt: c('x is {x} and y is {y}: (x+y)%4 is not 0, so line 15 does not run. m is {m} and sum is {before}. Line 16 runs: sum = sum + m. What will sum be?',
      'ตอนนี้ x เป็น {x} และ y เป็น {y} ค่า (x+y)%4 ไม่เป็น 0 บรรทัด 15 จึงไม่ทำงาน m เป็น {m} และ sum เป็น {before} บรรทัด 16 ทำงาน: sum = sum + m แล้ว sum จะเป็นเท่าไร?'),
    why: c('m still holds 5 from line 9, since line 15 has not run yet, so sum = {before} + {m}.', 'm ยังเป็น 5 จากบรรทัด 9 เพราะบรรทัด 15 ยังไม่ได้ทำงาน ดังนั้น sum = {before} + {m}'),
    notYet: c('Not yet. Add m ({m}) to sum ({before}).', 'ยังไม่ใช่ ลองบวก m ({m}) เข้ากับ sum ({before})'),
  }],
  hints: [
    { ...c('The for on line 11 has no { }, so it controls the whole for on line 12 with its block: for each x = 0 to 5, y runs from 2 up to the box, and line 16 adds m in every pass. m changes only on line 15, when x+y divides by 4, and keeps its value from pass to pass and from one x to the next.',
      'for ในบรรทัด 11 ไม่มี { } จึงควบคุม for ทั้งชุดในบรรทัด 12 รวมบล็อก: สำหรับ x แต่ละค่าตั้งแต่ 0 ถึง 5 ค่าของ y จะวนตั้งแต่ 2 ไปจนถึงค่าในกรอบ และบรรทัด 16 บวก m ทุกครั้ง\nส่วน m เปลี่ยนเฉพาะที่บรรทัด 15 เมื่อ x+y หารด้วย 4 ลงตัว และเก็บค่าเดิมไว้ทั้งจากครั้งหนึ่งไปอีกครั้ง และจาก x ค่าหนึ่งไปอีกค่า'),
      math: [
        c('m changes only on line 15, to x, when (x+y)%4 == 0, and keeps its value from pass to pass and from one x to the next.',
          'm เปลี่ยนเฉพาะที่บรรทัด 15 เป็นค่า x เมื่อ (x+y)%4 == 0 และคงค่าไว้ข้ามรอบย่อยและข้ามค่า x'),
        c('For each x, y runs 2 … □: □ − 1 passes, and each pass adds m to sum (line 16).',
          'สำหรับ x แต่ละค่า y วิ่ง 2 … □ รวม □ − 1 รอบย่อย และทุกรอบย่อยบวก m เข้า sum (บรรทัด 16)'),
        c('Raising □ by 1 gives every x one more pass at the end, which adds the m that x finished with.',
          'ถ้าค่าในกรอบเพิ่มขึ้น 1 แต่ละค่าของ x จะได้รอบย่อยเพิ่มอีกหนึ่งรอบตอนท้าย ซึ่งบวก m ค่าที่ x นั้นมีอยู่ตอนจบ'),
      ] },
    { ...c('Try a value for the box and work out the sum it gives, x by x. Then see what raising the box by 1 adds: every x gets one more pass at the end, which adds the m that x finished with. Keep going until the sum is 168.',
      '{learner}ลองเดาค่าในกรอบแล้วหาผลรวมที่ได้ทีละค่าของ x\nจากนั้นดูว่าถ้าเพิ่มค่าในกรอบอีก 1 ผลรวมจะเพิ่มขึ้นเท่าไร: x ทุกค่าได้การวนเพิ่มอีกหนึ่งครั้งตอนท้าย ซึ่งบวก m ค่าสุดท้ายของ x นั้น\nไล่ไปจนผลรวมเป็น 168'),
      math: [
        c('Try □ = {box}: y = 2 … {box} for each x.',
          'ลอง □ = {box}: y = 2 … {box} สำหรับ x แต่ละค่า'),
        c('x = 0: 5 + 5 = 10 (line 15 makes m 0 at y = 4); x = 1: 0, then 1 in the other ten passes: 0 + (10 × 1) = 10.',
          'x = 0: 5 + 5 = 10 (บรรทัด 15 ทำให้ m เป็น 0 ที่ y = 4) และ x = 1: 0 แล้ว 1 ในอีกสิบรอบย่อย: 0 + (10 × 1) = 10'),
        c('x = 2: m = 2 from y = 2, in every pass: 2 × ({box} − 1) = 22.',
          'x = 2: m = 2 ตั้งแต่ y = 2 ทุกรอบย่อย: 2 × ({box} − 1) = 22'),
        c('x = 3: (3 × 2) + (8 × 3) = 30; x = 4: (2 × 3) + (9 × 4) = 42; x = 5: (1 × 4) + (10 × 5) = 54.',
          'x = 3: (3 × 2) + (8 × 3) = 30; x = 4: (2 × 3) + (9 × 4) = 42; x = 5: (1 × 4) + (10 × 5) = 54'),
        c('sum = 10 + 10 + 22 + 30 + 42 + 54 = {total}.',
          'sum = 10 + 10 + 22 + 30 + 42 + 54 = {total}'),
        c('One pass more or less adds or takes off each x’s last m, 0 + 1 + 2 + 3 + 4 + 5 = 15, so only □ = {box} gives {output}.',
          'รอบย่อยที่เพิ่มหรือลดหนึ่งรอบจะบวกหรือลบ m ตัวสุดท้ายของแต่ละ x: 0 + 1 + 2 + 3 + 4 + 5 = 15 จึงมีแค่ □ = {box} ที่ให้ {output}'),
      ] },
  ],
  // The sums for each x and the 15 are pinned to the trace in lessons.test.ts; {box} is the box's value.
  worked: c(
    'Work out each x’s passes, carrying m on from the x before. With the box at {box}, y runs 2 to {box}: x = 0 adds 5 and 5, then line 15 makes m 0 at y = 4, so 10; x = 1 adds 0, then 1 ten times: 10; x = 2 adds 2 eleven times: 22; x = 3 adds 2 three times, then 3 eight times: 30; x = 4 adds 3 twice, then 4 nine times: 42; x = 5 adds 4, then 5 ten times: 54. That is 10 + 10 + 22 + 30 + 42 + 54 = 168. Raising the box by 1 gives every x one more pass, which adds the last m of each x, 0 + 1 + 2 + 3 + 4 + 5 = 15, and lowering it by 1 takes that off, so only □ = {box} gives sum = 168.',
    'ไล่การวนของ x ทีละค่า โดยใช้ m ต่อจาก x ค่าก่อน เมื่อค่าในกรอบเป็น {box} ค่าของ y จะวนตั้งแต่ 2 ถึง {box}: x = 0 บวก 5 และ 5 แล้วบรรทัด 15 ทำให้ m เป็น 0 ที่ y = 4 จึงได้ 10; x = 1 บวก 0 แล้วบวก 1 อีกสิบครั้ง ได้ 10; x = 2 บวก 2 สิบเอ็ดครั้ง ได้ 22; x = 3 บวก 2 สามครั้ง แล้วบวก 3 แปดครั้ง ได้ 30; x = 4 บวก 3 สองครั้ง แล้วบวก 4 เก้าครั้ง ได้ 42; x = 5 บวก 4 แล้วบวก 5 อีกสิบครั้ง ได้ 54 รวม 10 + 10 + 22 + 30 + 42 + 54 = 168 ถ้าเพิ่มค่าในกรอบอีก 1 ทุกค่าของ x จะได้การวนเพิ่มอีกหนึ่งครั้ง ซึ่งบวก m ค่าสุดท้ายของ x ทุกค่า คือ 0 + 1 + 2 + 3 + 4 + 5 = 15 และถ้าลดค่าในกรอบลง 1 ก็จะหายไป 15 จึงมีเพียง □ = {box} ที่ทำให้ได้ sum = 168',
  ),
  habits: [
    c('A for without { } controls exactly one statement: on line 11 that is the whole for on line 12 with its block.',
      'for ที่ไม่มี { } ควบคุมคำสั่งเดียวเท่านั้น for ในบรรทัด 11 ควบคุม for ทั้งชุดในบรรทัด 12 รวมบล็อกในบรรทัด 13 ถึง 17'),
    c('m keeps its value until line 15 runs again, even into the next x; int m = 5; runs only once, before main.',
      'm เก็บค่าไว้จนกว่าบรรทัด 15 จะทำงานอีกครั้ง แม้ข้ามไป x ค่าถัดไป ส่วน int m = 5; ทำงานครั้งเดียวก่อน main เริ่ม'),
    c('To find a missing bound, work out the result for one bound, then how much one step of the bound changes it.',
      'ถ้าต้องหาขอบเขตที่หายไป ให้หาผลลัพธ์ของขอบเขตค่าหนึ่งก่อน แล้วดูว่าขอบเขตที่เพิ่มขึ้นหนึ่งค่าทำให้ผลลัพธ์เปลี่ยนไปเท่าไร'),
    c('With y <= □, the box is the last y that runs, not the number of passes.', 'เมื่อใช้ y <= □ ค่าในกรอบคือ y ตัวสุดท้ายที่วน ไม่ใช่จำนวนครั้งของการวน'),
  ],
  recap: {
    did: c('You found the inner loop’s bound in the box by hand, then checked the first passes against the computer’s recorded trace.',
      'หาขอบเขตของลูปในในกรอบสี่เหลี่ยมด้วยมือ แล้วตรวจการวนช่วงแรกกับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('With □ = {box}, the six values of x added 10, 10, 22, 30, 42 and 54: sum = 168. Raising the box by 1 would add 15 more.',
      'เมื่อ □ = {box} ค่าของ x ทั้งหกค่าบวก 10, 10, 22, 30, 42 และ 54 ได้ sum = 168 และการเพิ่มค่าในกรอบอีก 1 จะบวกเพิ่มอีก 15'),
    bigIdea: c('A missing bound is found from the result: work out the sum for one bound, then how much raising it by 1 adds.',
      'ขอบเขตที่หายไปหาได้จากผลลัพธ์: หาผลรวมของขอบเขตค่าหนึ่ง แล้วดูว่าการเพิ่มขอบเขตอีก 1 บวกเพิ่มเท่าไร'),
    tryAtHome: c('On paper, find the value in the box that makes the program print sum = 138. Ask someone at home to check it with you.',
      'บนกระดาษ ลองหาค่าในกรอบที่ทำให้โปรแกรมพิมพ์ sum = 138 ชวนคนที่บ้านช่วยตรวจด้วยกัน'),
  },
  // Raising the box by 1 gives every x one more pass, not one more pass in all (Relief's 08:28 P3).
  notePrompt: c('How did you find how much raising the box by 1 adds to the sum?', '{learner}หาได้อย่างไรว่าการเพิ่มค่าในกรอบอีก 1 ทำให้ผลรวมเพิ่มขึ้นเท่าไร? ลองจดไว้'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  // Two decl steps (lines 8 and 9): one narration.decl would replace both, so the default sentence stays.
  narration: {},
  lineNotes: {
    // Thai notes start with a word: a leading symbol or code would run into the line or the sentence before it.
    9: c('m starts at 5, once, before main runs; this line never runs again, and only line 15 changes m.', 'ค่า m เริ่มที่ 5 ครั้งเดียวก่อน main ทำงาน บรรทัดนี้ไม่ทำงานอีก และมีเพียงบรรทัด 15 ที่เปลี่ยนค่า m'),
    15: c('m keeps this value until line 15 runs again, even into the next x.', 'ค่า m นี้อยู่ต่อไปจนกว่าบรรทัด 15 จะทำงานอีกครั้ง แม้ข้ามไป x ค่าถัดไป'),
  },
  // Each is the box under a misreading, checked with MSVC 19.51 builds (scratch, not shipped): y <= □ read as y < □
  // (then 12 prints sum = 153, so the bound would have to be one more) -> 13; the number of passes of y (2 … 12) taken
  // as the bound -> 11, which prints sum = 153.
  forbidden: ['11', '13'],
  starter: serializeWorksheet(emptyWorksheet(q8Table)),
  trace: () => import('../traces/posn-2567m-q8.trace.json').then(module => module.default as CompiledTrace),
};

// ---- Question 9 --------------------------------------------------------------------------------------------------
// Page 8, question 9 (3 points). Monospace font: indents 4 / 4 / 8 / 8 / 12 / 12 / 16 / 12 / 8 / 8 / 4 / 4 spaces for
// lines 11-22, measured on the page image; the format "  %d" has two spaces. Printed line numbers 8-23. The answer is
// about the printed grid (E19): its determinant. A variant of theory2566m Q2 (posn-2566m-q2), where m starts one more.
// Must equal exams/posn-2567m-q9.display.txt (test). No compile fixes (the paper is standard C).
// Evidence: MSVC 19.51, 68 steps, stdout "  1  1  1\n  7  1  1\n  5  6  7\n".
// Rows (E13 bands) = the 9 passes of the inner for (line 13), one printed number each, grouped by y. The 'out' column
// (E16) holds the number line 18 prints, so a wrong or blank one stops the paper replay before it prints.
const q9Table: TraceTable = {
  round: { line: 13, hl: 'x < 5', var: 'x' },
  outer: { line: 11, hl: 'y > 0', var: 'y' },
  columns: [
    { id: 'y', var: 'y', line: 11, code: 'y', at: 'start', guide: '' },
    { id: 'x', var: 'x', line: 13, code: 'x', at: 'start', guide: '' },
    { id: 'm', var: '', line: 18, code: 'printf("  %d",m);', at: 'out', guard: true, guide: '' },
  ],
  // 9 rows; spare rows so a (wrong) extra row pauses the replay as "extra".
  example: 1, startRows: 4, maxRows: 12,
};

export const posn2567mq9: TraceLesson = {
  format: 'trace', id: 'posn-2567m-q9', module: 'posn-nested-loops', order: 30, time: 20,
  title: c('POSN 2567 practice paper (unofficial) · Question 9: the determinant of the printed matrix', 'สอวน. 2567 ข้อสอบฝึก (ไม่เป็นทางการ) ข้อ 9: ดีเทอร์มิแนนต์ของเมทริกซ์ที่พิมพ์ออกมา'),
  paper: theory2567m, number: 9, points: 3,
  // TH = the paper's words ("เมื่อรันโปรแกรมต่อไปนี้ (3 คะแนน)" … "อยากทราบว่าค่าดีเทอร์มิแนนต์ของเมทริกซ์นี้มีค่าเท่ากับเท่าไร");
  // EN = our translation.
  prompt: c('When the following program is run, take the numbers it prints as a matrix: what is the determinant of this matrix?',
    'เมื่อรันโปรแกรมต่อไปนี้ หากผลลัพธ์จากการพิมพ์ตัวเลขของโปรแกรมนี้เป็นเมทริกซ์ อยากทราบว่าค่าดีเทอร์มิแนนต์ของเมทริกซ์นี้มีค่าเท่ากับเท่าไร'),
  citation: c('theory2567m.pdf · page 8 · question 9', 'theory2567m.pdf · หน้า 8 · ข้อ 9'),
  source: source(8, 9),
  firstLine: 8,
  code: [
    '#include <stdio.h>',
    'int x,y,m;',
    'int main(void) {',
    '    for(y=6; y > 0; y = y-2)',
    '    {',
    '        for(x = 2; x < 5; x++)',
    '        {',
    '            m = x+y+1;',
    '            if((x+y) > 6)',
    '                m = m - (x+y);',
    '            printf("  %d",m);',
    '        }',
    '        printf("\\n");',
    '    }',
    '    return 0;',
    '}',
  ].join('\n'),
  spacing: 'edges-free', answerInput: 'text',
  // One part with no number on the paper ("ตอบ ……").
  answer: { kind: 'grid', parts: [{ label: '', ask: { of: 'det' } }] },
  table: q9Table,
  // The table's loop is the inner for (line 13); the outer for on line 11 makes the bands.
  conditions: [{ line: 11, hl: 'y > 0', role: 'loop' }, { line: 16, hl: '(x+y) > 6', role: 'if', then: 17 }],
  copy: {
    workingHelp: c('Optional, like the spare space on the paper. One row for each pass of the loop on line 13, which prints one number: y and x as the pass starts, then the number line 18 prints.',
      'ไม่บังคับ เหมือนพื้นที่ว่างในกระดาษข้อสอบ เขียนหนึ่งแถวต่อการวนหนึ่งครั้งของลูปในบรรทัด 13 ซึ่งพิมพ์ตัวเลขหนึ่งตัว: ค่า y และ x ตอนเริ่มการวน แล้วตามด้วยตัวเลขที่บรรทัด 18 พิมพ์'),
    workingCaption: c('Working space: one row for each pass of the loop on line 13', 'พื้นที่ทด: หนึ่งแถวต่อการวนหนึ่งครั้งของลูปในบรรทัด 13'),
  },
  // Step 13 = line 17 in round 2 (y = 6, x = 3): m = 10 - 9. The free replay stops at step 10 (round 2's check), hint 1 at 16.
  quiz: [{
    at: 13, var: 'm',
    prompt: c('Line 15 made m {before}, and x+y is more than 6, so line 17 runs: m = m - (x+y). What will m be?',
      'บรรทัด 15 ทำให้ m เป็น {before} และ x+y มากกว่า 6 บรรทัด 17 จึงทำงาน: m = m - (x+y) แล้ว m จะเป็นเท่าไร?'),
    why: c('m was just set to x+y+1, so m - (x+y) leaves 1: every pass where x+y is more than 6 prints 1.', 'ค่า m เพิ่งถูกกำหนดเป็น x+y+1 ดังนั้น m - (x+y) จึงเหลือ 1 ทุกครั้งที่ x+y มากกว่า 6 จะพิมพ์ 1'),
    notYet: c('Not yet. m holds x+y+1 right now: take x+y away from it.', 'ยังไม่ใช่ ตอนนี้ m เก็บค่า x+y+1 อยู่ ลองลบ x+y ออกจากค่านั้น'),
  }],
  hints: [
    { ...c('y takes 6, 4 and 2 (y = y-2 until y > 0 is false), and for each y, x takes 2, 3 and 4: three rows of three numbers. Line 15 makes m = x+y+1, and line 17 takes x+y away again only when x+y is more than 6.',
      'ค่า y เป็น 6, 4 และ 2 (เพราะ y = y-2 จนกว่า y > 0 จะเป็นเท็จ) และสำหรับ y แต่ละค่า x เป็น 2, 3 และ 4 จึงได้ 3 แถว แถวละ 3 ตัวเลข\nบรรทัด 15 ทำให้ m = x+y+1 และบรรทัด 17 จะลบ x+y ออกอีกครั้งเฉพาะเมื่อ x+y มากกว่า 6'),
      math: [
        c('Rows: y = 6, 4, 2; columns: x = 2, 3, 4.',
          'แถว: y = 6, 4, 2 และหลัก: x = 2, 3, 4'),
        c('m = x+y+1, and when x+y > 6, line 17 takes x+y away: m = x + y + 1 − (x + y) = 1.',
          'm = x+y+1 และเมื่อ x+y > 6 บรรทัด 17 จะลบ x+y ออก: m = x + y + 1 − (x + y) = 1'),
        c('A determinant expands along the first row: each number times the 2 × 2 determinant left when its row and column are crossed out, with signs + − +.',
          'ดีเทอร์มิแนนต์กระจายตามแถวแรกได้: แต่ละตัวคูณกับดีเทอร์มิแนนต์ 2 × 2 ที่เหลือเมื่อตัดแถวและหลักของตัวนั้นออก โดยใช้เครื่องหมาย + − + สลับกัน'),
        c('2 × 2: the determinant of rows (p, q) and (r, s) is (p × s) − (q × r), and it can be below 0.',
          '2 × 2: ดีเทอร์มิแนนต์ของแถว (p, q) และ (r, s) คือ (p × s) − (q × r) และอาจน้อยกว่า 0 ได้'),
      ] },
    { ...c('Write the grid row by row as it is printed, then expand the determinant along the first row. A determinant can be below 0: keep the signs of the three terms (+, -, +) as you go.',
      '{learner}ลองเขียนตารางทีละแถวตามที่พิมพ์ออกมา แล้วกระจายหาดีเทอร์มิแนนต์ตามแถวแรก\nดีเทอร์มิแนนต์อาจน้อยกว่า 0 ได้\nระวังเครื่องหมายของทั้งสามพจน์ (+, -, +) ไปตลอด'),
      math: [
        c('y = 6: x+y = 8, 9, 10, all > 6, so m = 9 − 8 = 1, 10 − 9 = 1 and 11 − 10 = 1.',
          'y = 6: x+y = 8, 9, 10 มากกว่า 6 ทุกตัว จึงได้ m = 9 − 8 = 1, 10 − 9 = 1 และ 11 − 10 = 1'),
        c('y = 4: x = 2 gives x+y = 6, not > 6, so m = 7; x = 3 and 4 give 8 − 7 = 1 and 9 − 8 = 1.',
          'y = 4: x = 2 ได้ x+y = 6 ซึ่งไม่มากกว่า 6 จึงได้ m = 7 ส่วน x = 3 และ 4 ได้ 8 − 7 = 1 และ 9 − 8 = 1'),
        c('y = 2: x+y = 4, 5, 6, none > 6, so m = 5, 6, 7.',
          'y = 2: x+y = 4, 5, 6 ไม่มีตัวไหนมากกว่า 6 จึงได้ m = 5, 6, 7'),
        c('The grid, row by row: {output}.',
          'ตารางทีละแถว: {output}'),
        c('Along the first row: det = (1 × ((1 × 7) − (1 × 6))) − (1 × ((7 × 7) − (1 × 5))) + (1 × ((7 × 6) − (1 × 5))) = 1 − 44 + 37 = {part1}.',
          'ขยายตามแถวแรก: ดีเทอร์มิแนนต์ = (1 × ((1 × 7) − (1 × 6))) − (1 × ((7 × 7) − (1 × 5))) + (1 × ((7 × 6) − (1 × 5))) = 1 − 44 + 37 = {part1}'),
      ] },
  ],
  // The rows and the expansion are pinned to the trace in lessons.test.ts; {part1} is E19's value from the printed grid.
  worked: c(
    'y = 6, 4 and 2 make the rows and x = 2, 3 and 4 the columns. m starts as x+y+1, and line 17 takes x+y away again when x+y is more than 6, leaving 1. So the rows are 1 1 1, then 7 1 1 (only x = 2, y = 4 keeps its 7: 2+4 is not more than 6), then 5 6 7 (with y = 2, x+y is never more than 6). Expanding along the first row: 1×(1×7 - 1×6) - 1×(7×7 - 1×5) + 1×(7×6 - 1×5) = 1 - 44 + 37 = {part1}.',
    'ค่า y = 6, 4 และ 2 เป็นแถว และ x = 2, 3 และ 4 เป็นหลัก m เริ่มที่ x+y+1 และบรรทัด 17 ลบ x+y ออกเมื่อ x+y มากกว่า 6 เหลือ 1 แถวจึงเป็น 1 1 1 แล้ว 7 1 1 (มีเพียง x = 2, y = 4 ที่ยังเป็น 7 เพราะ 2+4 ไม่มากกว่า 6) แล้ว 5 6 7 (เมื่อ y = 2 ค่า x+y ไม่เคยมากกว่า 6) กระจายตามแถวแรก: 1×(1×7 - 1×6) - 1×(7×7 - 1×5) + 1×(7×6 - 1×5) = 1 - 44 + 37 = {part1}',
  ),
  habits: [
    c('m = x+y+1 and then m = m - (x+y) leave 1: work out what two lines do together.', 'm = x+y+1 ตามด้วย m = m - (x+y) จะเหลือ 1 ลองคิดว่าสองบรรทัดนี้ทำอะไรเมื่อทำงานต่อกัน'),
    c('y = y-2 in a for counts down by 2: y = 6, 4, 2, and y > 0 stops it at 0.', 'y = y-2 ในลูป for นับลดทีละ 2: y = 6, 4, 2 และ y > 0 หยุดลูปเมื่อ y เป็น 0'),
    c('Expand a 3x3 determinant along the first row: the three terms take the signs +, -, +, and each uses a 2x2 determinant, ad - bc.',
      'กระจายดีเทอร์มิแนนต์ขนาด 3 × 3 ตามแถวแรก: สามพจน์มีเครื่องหมาย +, -, + และแต่ละพจน์ใช้ดีเทอร์มิแนนต์ขนาด 2 × 2 คือ ad - bc'),
    c('A determinant can be below 0: write the minus sign as part of the answer.', 'ดีเทอร์มิแนนต์อาจน้อยกว่า 0 ได้ ถ้าเป็นเช่นนั้นให้เขียนเครื่องหมายลบเป็นส่วนหนึ่งของคำตอบ'),
  ],
  recap: {
    did: c('You traced a nested loop that prints a 3x3 matrix, then found its determinant, checking every number against the computer’s recorded trace.',
      'ไล่ลูปซ้อนที่พิมพ์เมทริกซ์ขนาด 3 × 3 แล้วหาดีเทอร์มิแนนต์ของเมทริกซ์นั้น โดยตรวจตัวเลขทุกตัวกับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('Line 17 made every number with x+y over 6 a 1, and the determinant came out at {part1}: below 0, so the minus sign is part of the answer.',
      'บรรทัด 17 ทำให้ตัวเลขทุกตัวที่ x+y มากกว่า 6 เป็น 1 และดีเทอร์มิแนนต์ได้ {part1} ซึ่งน้อยกว่า 0 เครื่องหมายลบจึงเป็นส่วนหนึ่งของคำตอบ'),
    bigIdea: c('Trace the printed matrix first, then expand the determinant one sign at a time.', 'ไล่หาเมทริกซ์ที่พิมพ์ออกมาก่อน แล้วกระจายหาดีเทอร์มิแนนต์อย่างระวังทีละเครื่องหมาย'),
    tryAtHome: c('On paper, change m = x+y+1 on line 15 to m = x+y and find the new determinant. Ask someone at home to check it with you.',
      'บนกระดาษ ลองเปลี่ยน m = x+y+1 ในบรรทัด 15 เป็น m = x+y แล้วหาดีเทอร์มิแนนต์ใหม่ ชวนคนที่บ้านช่วยตรวจด้วยกัน'),
  },
  notePrompt: c('Which sign in the expansion was easiest to get wrong?', 'ตอนกระจายหาดีเทอร์มิแนนต์ เครื่องหมายไหนพลาดง่ายที่สุด? {learner}ลองจดไว้'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  narration: {
    // The only decl step is line 9.
    decl: c('Line 9: int x,y,m; makes three boxes outside main, so all three start at 0.', 'บรรทัด 9: int x,y,m; สร้างกล่อง 3 กล่องนอก main ทั้งสามจึงเริ่มที่ 0'),
  },
  lineNotes: {
    // Thai notes start with a word: a leading symbol or code would run into the line or the sentence before it.
    17: c('m was x+y+1, so this leaves m at 1.', 'ค่า m เท่ากับ x+y+1 อยู่แล้ว บรรทัดนี้จึงทำให้ m เป็น 1'),
  },
  // No forbidden values. The misreadings, compiled with MSVC 19.51 (scratch, not shipped), give the determinants 0 (line
  // 17 never run; >= for >; m = x+y without the +1) and 8 (m = (x+y) - m), and the sign dropped gives 6: one digit
  // each, which the page shows anyway (line numbers, code), so lessons.test.ts checks them as wrong marks instead.
  forbidden: [],
  starter: serializeWorksheet(emptyWorksheet(q9Table)),
  trace: () => import('../traces/posn-2567m-q9.trace.json').then(module => module.default as CompiledTrace),
};

// ---- Question 5 --------------------------------------------------------------------------------------------------
// Page 4, question 5 (2 points). Monospace font: indents 4 / 4 / 8 / 8 / 12 / 12 / 8 / 8 / 8 / 4 / 4 spaces for lines
// 11-20 and 22, measured on the page image; line 21 is empty, and the format "%c  " has two spaces. Printed line numbers
// 7-23 (the editor's empty line 24 after the last brace is left out), so firstLine is 7. The answers are about the
// printed grid of letters (E19): the letter in its centre and how many Ds it has. Must equal
// exams/posn-2567m-q5.display.txt (test). No compile fixes (the paper is standard C).
// Evidence: MSVC 19.51, 134 steps, stdout "A  B  D  G  K  \nB  C  E  H  L  \nC  D  F  I  M  \nD  E  G  J  N  \nE  F  H  K  O  \n".
// Rows (E13 bands) = the 25 passes of the inner for (line 13), one printed letter each, grouped by x. The 'out' column
// (E16) holds the letter line 15 prints, so a wrong or blank one stops the paper replay before it prints.
const q5Table: TraceTable = {
  round: { line: 13, hl: 'y <= 5', var: 'y' },
  outer: { line: 11, hl: 'x <= 5', var: 'x' },
  columns: [
    { id: 'x', var: 'x', line: 11, code: 'x', at: 'start', guide: '' },
    { id: 'y', var: 'y', line: 13, code: 'y', at: 'start', guide: '' },
    { id: 'letter', var: '', line: 15, code: 'printf("%c  ",dis);', at: 'out', guard: true, guide: '' },
  ],
  // 25 rows; spare rows so a (wrong) extra row pauses the replay as "extra".
  example: 1, startRows: 4, maxRows: 28,
};

export const posn2567mq5: TraceLesson = {
  format: 'trace', id: 'posn-2567m-q5', module: 'posn-nested-loops', order: 28, time: 20,
  title: c('POSN 2567 practice paper (unofficial) · Question 5: the square of letters', 'สอวน. 2567 ข้อสอบฝึก (ไม่เป็นทางการ) ข้อ 5: กลุ่มตัวอักษรสี่เหลี่ยม'),
  paper: theory2567m, number: 5, points: 2,
  // TH = the paper's words ("ถ้าหากให้โปรแกรมต่อไปนี้ทำงาน (2 คะแนน)" … "กลุ่มตัวอักษรนี้มีตัว D อยู่กี่ตัว ……"); EN = our translation.
  prompt: c('Suppose the following program is run. It prints its letters as a square group of letters. Which letter is in the centre of the group? How many Ds does the group have?',
    'ถ้าหากให้โปรแกรมต่อไปนี้ทำงาน โปรแกรมจะพิมพ์ตัวอักษรออกเป็นกลุ่มตัวอักษรสี่เหลี่ยม อยากทราบว่าตัวอักษรตัวที่อยู่ตรงกลางของกลุ่มตัวอักษร คือ … กลุ่มตัวอักษรนี้มีตัว D อยู่กี่ตัว …'),
  citation: c('theory2567m.pdf · page 4 · question 5', 'theory2567m.pdf · หน้า 4 · ข้อ 5'),
  source: source(4, 5, 7),
  firstLine: 7,
  code: [
    '#include <stdio.h>',
    'char dis = \'A\';',
    'int x,y;',
    'int main(void) {',
    '    for(x = 1; x <= 5; x++)',
    '    {',
    '        for(y = 1; y <= 5; y++)',
    '        {',
    '            printf("%c  ",dis);',
    '            dis = dis+y;',
    '        }',
    '        dis = \'A\'+x;',
    '        printf("\\n");',
    '    }',
    '',
    '    return 0;',
    '}',
  ].join('\n'),
  spacing: 'edges-free', answerInput: 'text',
  // Two blanks with no numbers on the paper.
  answer: { kind: 'grid', parts: [{ label: '', ask: { of: 'centre', what: 'letter' } }, { label: '', ask: { of: 'count', text: 'D' } }] },
  table: q5Table,
  // The table's loop is the inner for (line 13); the outer for on line 11 makes the bands.
  conditions: [{ line: 11, hl: 'x <= 5', role: 'loop' }],
  copy: {
    workingHelp: c('Optional, like the spare space on the paper. One row for each pass of the loop on line 13, which prints one letter: x and y as the pass starts, then the letter line 15 prints.',
      'ไม่บังคับ เหมือนพื้นที่ว่างในกระดาษข้อสอบ เขียนหนึ่งแถวต่อการวนหนึ่งครั้งของลูปในบรรทัด 13 ซึ่งพิมพ์ตัวอักษรหนึ่งตัว: ค่า x และ y ตอนเริ่มการวน แล้วตามด้วยตัวอักษรที่บรรทัด 15 พิมพ์'),
    workingCaption: c('Working space: one row for each pass of the loop on line 13', 'พื้นที่ทด: หนึ่งแถวต่อการวนหนึ่งครั้งของลูปในบรรทัด 13'),
  },
  // Step 7 = line 16 in round 1 (x = 1, y = 1): dis = 'A' + 1, the letter round 2 prints. The free replay stops at
  // step 7, before that write, and hint 1 at 11, before line 16 makes round 3's letter (Relief's 23:52 P2 1: the quiz
  // used to sit on step 11, so it gave that letter away inside hint 1).
  quiz: [{
    at: 7, var: 'dis',
    prompt: c('dis is \'{before}\' and y is {y}. Line 16 runs: dis = dis+y. What will dis be?', 'ตอนนี้ dis เป็น \'{before}\' และ y เป็น {y} บรรทัด 16 ทำงาน: dis = dis+y แล้ว dis จะเป็นตัวอักษรอะไร?'),
    why: c('A char is a number, so adding {y} moves dis on by {y} in the alphabet. Each pass adds a bigger y, so along a row the letters move on 1, 2, 3 and 4 places.',
      'ตัวแปร char ก็คือตัวเลข การบวก {y} จึงทำให้ dis เลื่อนไปตามลำดับตัวอักษร {y} ตำแหน่ง การวนแต่ละครั้งบวก y ที่มากขึ้น ตัวอักษรในแถวจึงเลื่อนไป 1, 2, 3 และ 4 ตำแหน่ง'),
    notYet: c('Not yet. Count on {y} from \'{before}\' in the alphabet.', 'ยังไม่ใช่ ลองนับต่อไปตามลำดับตัวอักษร {y} ตำแหน่งจาก \'{before}\''),
  }],
  hints: [
    { ...c('Line 15 prints dis before line 16 adds y to it, so along a row the letters move on 1, 2, 3 and 4 places; the last addition (y = 5) comes after the row’s last print. Then line 18 puts \'A\'+x in dis, so the next row starts one letter after the row before.',
      'บรรทัด 15 พิมพ์ dis ก่อนที่บรรทัด 16 จะบวก y เข้าไป ตัวอักษรในแถวจึงเลื่อนไป 1, 2, 3 และ 4 ตำแหน่ง\nส่วนการบวกครั้งสุดท้าย (y = 5) เกิดหลังจากพิมพ์ตัวสุดท้ายของแถวแล้ว\nจากนั้นบรรทัด 18 ใส่ \'A\'+x ลงใน dis แถวถัดไปจึงเริ่มถัดจากแถวก่อนหนึ่งตัวอักษร'),
      math: [
        c('Line 15 prints dis before line 16 adds y, so the next letter is the one printed + y.',
          'บรรทัด 15 พิมพ์ dis ก่อนที่บรรทัด 16 จะบวก y ตัวถัดไปจึงเป็นตัวที่พิมพ์ + y'),
        c('Along a row the steps are 1, 2, and so on: the k-th letter is the first + (1 + 2 + … + (k − 1)).',
          'ในหนึ่งแถว ระยะเพิ่มทีละ 1, 2 ไปเรื่อย ๆ: ตัวที่ k คือตัวแรก + (1 + 2 + … + (k − 1))'),
        c('1 + 2 + … + n = n × (n + 1) ÷ 2.',
          '1 + 2 + … + n = n × (n + 1) ÷ 2'),
        c('Line 18 starts each new row at \'A\' + x, where x is the number of the row just printed.',
          'บรรทัด 18 ให้แถวใหม่เริ่มที่ \'A\' + x โดย x คือลำดับของแถวที่เพิ่งพิมพ์จบ'),
        c('The centre of a 5 × 5 group is the middle letter of the middle row.',
          'ตรงกลางของกลุ่มขนาด 5 × 5 คือตัวกลางของแถวกลาง'),
      ] },
    { ...c('Write the group row by row: 5 rows of 5 letters. The centre is the middle letter of the middle row; then count the Ds in all 25 letters.',
      '{learner}ลองเขียนกลุ่มตัวอักษรทีละแถว: 5 แถว แถวละ 5 ตัว\nตัวที่อยู่ตรงกลางคือตัวกลางของแถวกลาง แล้วนับตัว D ในตัวอักษรทั้ง 25 ตัว'),
      math: [
        c('Row 1 starts at \'A\': \'A\' + 1 = \'B\', \'B\' + 2 = \'D\', \'D\' + 3 = \'G\', \'G\' + 4 = \'K\'.',
          'แถวที่ 1 เริ่มที่ \'A\': \'A\' + 1 = \'B\', \'B\' + 2 = \'D\', \'D\' + 3 = \'G\', \'G\' + 4 = \'K\''),
        c('Rows 2 to 5 start at \'A\' + 1 … \'A\' + 4, that is \'B\', \'C\', \'D\', \'E\', and step the same way.',
          'แถวที่ 2 ถึง 5 เริ่มที่ \'A\' + 1 … \'A\' + 4 คือ \'B\', \'C\', \'D\', \'E\' แล้วเพิ่มระยะแบบเดียวกัน'),
        c('The group, row by row: {output}.',
          'กลุ่มตัวอักษรทีละแถว: {output}'),
        c('The middle row (x = 3) starts at \'C\', and its middle letter is \'C\' + 1 + 2 = \'F\'.',
          'แถวกลาง (x = 3) เริ่มที่ \'C\' และตัวกลางของแถวคือ \'C\' + 1 + 2 = \'F\''),
        c('D is row 1’s third letter (\'A\' + 1 + 2 = \'D\'), row 3’s second (\'C\' + 1 = \'D\') and row 4’s first.',
          'D เป็นตัวที่สามของแถวที่ 1 (เพราะ \'A\' + 1 + 2 = \'D\') ตัวที่สองของแถวที่ 3 (เพราะ \'C\' + 1 = \'D\') และตัวแรกของแถวที่ 4'),
        c('So the centre is {part1}, and there are {part2} Ds.',
          'ตัวที่อยู่ตรงกลางจึงเป็น {part1} และมีตัว D ทั้งหมด {part2} ตัว'),
      ] },
  ],
  // The rows' first letters, the middle row and the Ds' places are pinned to the trace in lessons.test.ts; {part1} and
  // {part2} are E19's values from the printed grid. The printed rows are shown under this text as printed, so only the
  // middle row is named, as printed (two spaces between letters: a Thai code chip is exactly a printed line).
  worked: c(
    'Row 1 starts with dis = \'A\' (line 8), and each later row with the \'A\'+x that line 18 wrote after the row before: B, C, D and E. Line 15 prints dis before line 16 adds y, so along a row the letters move on 1, 2, 3 and 4 places. The middle row is C  D  F  I  M, so the letter in the centre is {part1}. D is the third letter of row 1, the second of row 3 and the first of row 4: {part2} Ds.',
    'แถวที่ 1 เริ่มด้วย dis = \'A\' (บรรทัด 8) และแถวต่อ ๆ ไปเริ่มด้วย \'A\'+x ที่บรรทัด 18 ใส่ไว้หลังจบแถวก่อน คือ B, C, D และ E บรรทัด 15 พิมพ์ dis ก่อนที่บรรทัด 16 จะบวก y ตัวอักษรในแถวจึงเลื่อนไป 1, 2, 3 และ 4 ตำแหน่ง แถวกลางคือ C  D  F  I  M ตัวที่อยู่ตรงกลางจึงเป็น {part1} ส่วนตัว D เป็นตัวที่สามของแถวที่ 1 ตัวที่สองของแถวที่ 3 และตัวแรกของแถวที่ 4 รวม {part2} ตัว',
  ),
  habits: [
    c('char dis = \'A\'; and int x,y; sit outside main: dis starts at \'A\', and x and y at 0.', 'char dis = \'A\'; และ int x,y; อยู่นอก main: dis เริ่มที่ \'A\' ส่วน x และ y เริ่มที่ 0'),
    c('A char is a number: dis = dis+y moves y letters on.', 'ตัวแปร char ก็คือตัวเลข: dis = dis+y เลื่อนไปข้างหน้า y ตัวอักษร'),
    c('A line after the inner loop (line 18) runs once per row: here it sets the letter the next row starts with.', 'บรรทัดที่อยู่หลังลูปใน (บรรทัด 18) ทำงานครั้งเดียวต่อหนึ่งแถว ข้อนี้ใช้กำหนดตัวอักษรที่แถวถัดไปเริ่มต้น'),
    c('printf("%c  ",dis) prints a letter and two spaces on the same line; printf("\\n") ends the row.', 'printf("%c  ",dis) พิมพ์ตัวอักษรหนึ่งตัวตามด้วยช่องว่างสองช่องในบรรทัดเดียวกัน ส่วน printf("\\n") จบแถว'),
    c('The centre of a group of 5 rows of 5 letters is row 3, letter 3.', 'ตัวที่อยู่ตรงกลางของกลุ่ม 5 แถว แถวละ 5 ตัว คือแถวที่ 3 ตัวที่ 3'),
  ],
  recap: {
    did: c('You traced a nested loop that prints a square group of letters, then answered two questions about it, checking every letter against the computer’s recorded trace.',
      'ไล่ลูปซ้อนที่พิมพ์ตัวอักษรเป็นกลุ่มสี่เหลี่ยม แล้วตอบคำถามสองข้อเกี่ยวกับกลุ่มตัวอักษรนั้น โดยตรวจตัวอักษรทุกตัวกับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('Each row started one letter after the row before, and its letters moved on 1, 2, 3 and 4 places: the centre is {part1}, and there are {part2} Ds.',
      'แต่ละแถวเริ่มถัดจากแถวก่อนหนึ่งตัวอักษร และตัวอักษรในแถวเลื่อนไป 1, 2, 3 และ 4 ตำแหน่ง ตัวที่อยู่ตรงกลางจึงเป็น {part1} และมีตัว D อยู่ {part2} ตัว'),
    bigIdea: c('A line between two loops (here line 18) can set a value again for every row: trace it as carefully as the inner loop.',
      'บรรทัดที่อยู่ระหว่างลูปสองชั้น (ข้อนี้คือบรรทัด 18) อาจตั้งค่าใหม่ให้ทุกแถว ให้ไล่บรรทัดนั้นอย่างระวังเหมือนกับลูปใน'),
    tryAtHome: c('On paper, change dis = \'A\'+x on line 18 to dis = \'A\'+2*x and write the group again. Which letter is in the centre now? Ask someone at home to check it with you.',
      'บนกระดาษ ลองเปลี่ยน dis = \'A\'+x ในบรรทัด 18 เป็น dis = \'A\'+2*x แล้วเขียนกลุ่มตัวอักษรใหม่ ตอนนี้ตัวที่อยู่ตรงกลางคือตัวอะไร? ชวนคนที่บ้านช่วยตรวจด้วยกัน'),
  },
  notePrompt: c('How did you find the letter each row starts with?', '{learner}หาได้อย่างไรว่าแต่ละแถวเริ่มด้วยตัวอักษรอะไร? ลองจดไว้'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  // Two decl steps (lines 8 and 9): one narration.decl would replace both, so lineNotes carry the detail.
  narration: {},
  lineNotes: {
    // Thai notes start with a word: a leading symbol or code would run into the line or the sentence before it.
    8: c('dis is made outside main: it gets \'A\' once, before main runs.', 'ตัวแปร dis ถูกสร้างไว้นอก main จึงได้ค่า \'A\' ครั้งเดียวก่อน main ทำงาน'),
    18: c('Once per row, after the inner loop: the next row starts at \'A\'+x.', 'ทำงานครั้งเดียวต่อหนึ่งแถว หลังลูปในจบ แถวถัดไปจึงเริ่มที่ \'A\'+x'),
  },
  // No forbidden values: both answers are one letter or one digit, which the page shows anyway (code, line numbers,
  // the example row), so lessons.test.ts checks wrong ones as wrong marks instead.
  forbidden: [],
  starter: serializeWorksheet(emptyWorksheet(q5Table)),
  trace: () => import('../traces/posn-2567m-q5.trace.json').then(module => module.default as CompiledTrace),
};
