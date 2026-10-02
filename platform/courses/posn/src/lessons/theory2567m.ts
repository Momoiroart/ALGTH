// theory2567m.pdf (9 pages): a Thai camp 1 theory paper from 2567 with NO cover page, no header and no named setter;
// every program is a code-editor (Xcode) screenshot with its own line numbers (lines above the code are cropped off,
// so the code starts at printed line 8). 10 questions; the printed points add up to 20 (1+1+2+2+2+3+2+2+3+2); no time
// limit is printed. Nothing on the page makes it an official POSN paper, so it is labelled an unofficial practice
// paper, and its ids use the unofficial range so they can never collide with an official 2567 paper:
//   paper unit posn-2567m = e1300000-0000-4000-8000-000000025671 (official would be …-000000002567; retired in P2)
//   lessons posn-2567m-qN = f1300000-0000-4000-8000-0000256710QQ (official would be …-0000256700QQ)
// The paper is Thai: the Thai prompt is the paper's own words; the English prompt is our translation.
// E5: each lesson sets firstLine 8 (= exams/<id>.first-line), and every line number in it is the PRINTED one.
import { emptyWorksheet, serializeWorksheet } from '../trace-core.ts';
import type { CompiledTrace, Copy, Paper, TraceLesson, TraceTable } from '../types.ts';

const c = (en: string, th: string): Copy => ({ en, th });
export const theory2567m: Paper = {
  // minutes: not printed on the paper (0 = unknown; not shown in the player).
  id: 'theory2567m', year: 2567, questions: 10, points: 20, minutes: 0,
  name: c('unofficial POSN camp 1 practice theory paper, 2567', 'ข้อสอบฝึกภาคทฤษฎี ค่าย 1 สอวน. ปี 2567 ฉบับไม่เป็นทางการ'),
};
const source = (page: number, question: number): Copy => c(
  `Question ${question} from an unofficial POSN camp 1 practice theory paper, 2567 (theory2567m.pdf, page ${page}). The paper has no cover page and does not say who set it, so it is not treated as an official POSN paper. The code is a screenshot from a code editor, shown as printed with its own line numbers (they start at 8). The answer and every replayed value come from this C program compiled with Microsoft C 19.51; the hints, working space and replay are our practice aids.`,
  `โจทย์ข้อ ${question} จากข้อสอบฝึกภาคทฤษฎี ค่าย 1 สอวน. ปี 2567 ฉบับไม่เป็นทางการ (theory2567m.pdf หน้า ${page}) ข้อสอบนี้ไม่มีหน้าปกและไม่ได้ระบุผู้ออกข้อสอบ จึงไม่นับเป็นข้อสอบทางการของ สอวน. โค้ดเป็นภาพหน้าจอจากโปรแกรมเขียนโค้ด แสดงตามต้นฉบับพร้อมเลขบรรทัดเดิม (เริ่มที่ 8) คำตอบและทุกค่าในรีเพลย์มาจากการคอมไพล์โปรแกรม C นี้ด้วย Microsoft C 19.51 ส่วนคำใบ้ พื้นที่ทด และรีเพลย์เป็นตัวช่วยฝึกที่เราทำขึ้น`,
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
      'ตอนนี้ sum เป็น {before} บรรทัด 14 ทำงาน: sum = sum+x และ x เป็น {x} sum จะเป็นเท่าไร?'),
    why: c('Line 14 adds x to the sum already in the box: {before} + {x}. Round 1 added -1 and round 2 added 0, and that -1 stays in sum until the loop ends.',
      'บรรทัด 14 บวก x เข้ากับ sum ที่อยู่ในกล่อง: {before} + {x} รอบที่ 1 บวก -1 และรอบที่ 2 บวก 0 ค่า -1 นั้นจึงค้างอยู่ใน sum ไปจนลูปจบ'),
    notYet: c('Not yet. Line 14 adds x to the sum in the box, and that sum is below 0 right now.',
      'ยังไม่ใช่ บรรทัด 14 บวก x เข้ากับ sum ที่อยู่ในกล่อง และตอนนี้ sum ยังน้อยกว่า 0'),
  }],
  hints: [
    c('Start with the for line. x begins at -1, not at 0 or 1, and x<=100 lets 100 itself in. So line 14 adds every number from -1 up to 100, one by one, into sum. What do the first two rounds (x = -1 and x = 0) do to sum?',
      '{learner}ลองเริ่มที่บรรทัด for: x เริ่มที่ -1 ไม่ใช่ 0 หรือ 1 และ x<=100 ยอมให้ 100 ผ่านด้วย บรรทัด 14 จึงบวกจำนวนเต็มทุกตัวตั้งแต่ -1 ถึง 100 เข้า sum สองรอบแรก (x = -1 และ x = 0) ทำให้ sum เปลี่ยนไปอย่างไร?'),
    c('No need to write every round. Pair the numbers from both ends: -1 with 100, 0 with 99, 1 with 98 … Every pair adds up to the same number. How many numbers are there from -1 to 100, so how many pairs? Then write the answer the way printf prints it: the word Sum with a capital S, the spaces around =, then the number.',
      'ไม่ต้องเขียนครบทุกรอบ {learner}ลองจับคู่ตัวเลขจากหัวกับท้าย: -1 คู่กับ 100, 0 คู่กับ 99, 1 คู่กับ 98 … ทุกคู่บวกกันได้เท่ากัน ตั้งแต่ -1 ถึง 100 มีตัวเลขกี่ตัว จึงได้กี่คู่? แล้วเขียนคำตอบตามที่ printf พิมพ์: คำว่า Sum ที่ขึ้นต้นด้วย S ตัวใหญ่ ช่องว่างรอบเครื่องหมาย = แล้วตามด้วยตัวเลข'),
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
  format: 'trace', id: 'posn-2567m-q7', module: 'posn-nested-loops', order: 17, time: 20,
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
      'ไม่บังคับ เหมือนพื้นที่ว่างในกระดาษข้อสอบ เขียนหนึ่งแถวต่อหนึ่งรอบของลูปในบรรทัด 12 (x หนึ่งค่า) เขียน x และ m ตอนเริ่มรอบ แล้วเขียน m ที่บรรทัด 16 ทิ้งไว้ในรอบนั้น และ sum ตอนจบรอบ (ในแต่ละรอบ บรรทัด 17 ทำงาน 9 ครั้ง)'),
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
    c('The for on line 12 has no { }, so it controls one statement: the whole for on line 13 with its block (lines 14 to 18). So for every x, y goes 2, 3, …, 10: 9 passes, and line 17 runs in every pass. Line 16 runs only when (x+y)%7 is 0, that is when x+y is 7 or 14. In round 1 (x = 0), which pass is that?',
      'for ในบรรทัด 12 ไม่มี { } จึงควบคุมคำสั่งเดียว คือ for ทั้งชุดในบรรทัด 13 รวมบล็อกในบรรทัด 14 ถึง 18 ดังนั้นสำหรับ x แต่ละค่า y จะเป็น 2, 3, …, 10 รวม 9 ครั้ง และบรรทัด 17 ทำงานทุกครั้ง ส่วนบรรทัด 16 ทำงานเฉพาะเมื่อ (x+y)%7 เป็น 0 คือเมื่อ x+y เป็น 7 หรือ 14 {learner}ลองดูว่าในรอบที่ 1 (x = 0) บรรทัด 16 ทำงานในครั้งที่เท่าไร?'),
    c('Only line 10 (once, before main) and line 16 put a value in m. In between, m keeps its value, from one pass to the next and from one round to the next. So in each round, the passes before line 16 first runs add the old m (from the round before) + x, and from the first pass where line 16 runs, each pass adds x + x. Add up each round, then write the answer the way printf prints it: the word sum, the spaces around =, then the number.',
      'มีแค่บรรทัด 10 (ครั้งเดียวก่อน main เริ่ม) และบรรทัด 16 ที่ใส่ค่าลงใน m ระหว่างนั้น m เก็บค่าเดิมไว้ ทั้งจากครั้งหนึ่งไปอีกครั้ง และจากรอบหนึ่งไปอีกรอบ ดังนั้นในแต่ละรอบ ครั้งที่อยู่ก่อนบรรทัด 16 ทำงานครั้งแรกจะบวก m ค่าเดิม (จากรอบก่อน) + x และตั้งแต่ครั้งแรกที่บรรทัด 16 ทำงานเป็นต้นไป แต่ละครั้งจะบวก x + x {learner}ลองรวมทีละรอบ แล้วเขียนคำตอบตามที่ printf พิมพ์: คำว่า sum ช่องว่างรอบเครื่องหมาย = แล้วตามด้วยตัวเลข'),
  ],
  // No {series}: the column before the guard is m (0..9), which does not add up to sum. {sums} = sum after each round.
  worked: c(
    'The program prints {output}. The for on line 12 has no { }, so it controls the whole for on line 13: for each x from {first} to {last}, y goes from 2 to 10 (9 passes) and line 17 adds m + x in every pass. m changes only on line 16, when x+y is 7 or 14, and keeps its value in between, even from one round to the next. So each round starts with the m of the round before (5 in round 1, from line 10). After each round sum is {sums}. When x becomes {exit}, x < 10 is false, the loop ends, and printf prints the word sum, the spaces around =, the number, one more space and a new line: {output}.',
    'โปรแกรมพิมพ์ {output} ออกมา ส่วน for ในบรรทัด 12 ไม่มี { } จึงควบคุม for ทั้งชุดในบรรทัด 13: สำหรับ x แต่ละค่าตั้งแต่ {first} ถึง {last} y จะเป็น 2 ถึง 10 (9 ครั้ง) และบรรทัด 17 บวก m + x ทุกครั้ง m เปลี่ยนเฉพาะที่บรรทัด 16 เมื่อ x+y เป็น 7 หรือ 14 และเก็บค่าเดิมไว้ระหว่างนั้น แม้ข้ามจากรอบหนึ่งไปอีกรอบ แต่ละรอบจึงเริ่มด้วย m ของรอบก่อน (รอบที่ 1 เป็น 5 จากบรรทัด 10) เมื่อจบแต่ละรอบ sum เป็น {sums} เมื่อ x เป็น {exit} เงื่อนไข x < 10 เป็นเท็จ ลูปจบ แล้ว printf พิมพ์คำว่า sum ช่องว่างรอบเครื่องหมาย = ตัวเลข ช่องว่างอีกหนึ่งช่อง และขึ้นบรรทัดใหม่: {output}',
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
      'บนกระดาษ ลองเปลี่ยนเลข 7 ในบรรทัด 15 เป็น 5 แล้วไล่รอบที่ 1 (x = 0) ใหม่: ตอนนี้บรรทัด 16 ทำงานในครั้งไหนบ้าง และ sum ตอนจบรอบเป็นเท่าไร? ชวนคนที่บ้านช่วยตรวจด้วยกัน'),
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
    10: c('m starts at 5. This line runs once, before main starts: nothing puts 5 back in m later.', 'm เริ่มที่ 5 บรรทัดนี้ทำงานครั้งเดียวก่อน main เริ่ม หลังจากนั้นไม่มีบรรทัดไหนใส่ 5 กลับเข้าไปใน m'),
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
