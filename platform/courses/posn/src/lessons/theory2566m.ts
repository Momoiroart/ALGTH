// "POSN1 Theory Practice (midtest AY2023)" (theory2566m-unofficial.pdf, 8 pages): an UNOFFICIAL English translation
// of the POSN Bangkok-centre camp 1 midterm, academic year 2566. Not an official POSN paper. 8 questions; the printed
// points add up to 30 (5+4+3+3+5+4+2+4); no time limit is printed.
// Ids use the unofficial range so they can never collide with an official 2566 paper:
//   paper unit posn-2566m = e1300000-0000-4000-8000-000000025661 (official would be …-000000002566; retired in P2)
//   lessons posn-2566m-qN = f1300000-0000-4000-8000-0000256610QQ (official would be …-0000256600QQ)
// The paper is English: the English prompt is the paper's own words and the Thai prompt is our labelled translation.
// Two questions use the Thai original (2566 posncom66.pdf) too: Q4's Thai prompt quotes it, and Q3 follows it entirely
// (words, code and data), since this translation's data for Q3 differ from the original's.
import { emptyWorksheet, serializeWorksheet } from '../trace-core.ts';
import type { CompiledTrace, Copy, Paper, TraceLesson, TraceTable } from '../types.ts';

const c = (en: string, th: string): Copy => ({ en, th });
export const theory2566m: Paper = {
  // minutes: not printed on the paper (0 = unknown; not shown in the player).
  id: 'theory2566m', year: 2566, questions: 8, points: 30, minutes: 0,
  name: c('unofficial English translation of the POSN Bangkok-centre camp 1 midterm (AY2023)', 'ข้อสอบกลางค่าย 1 ศูนย์ สอวน. กรุงเทพฯ ปีการศึกษา 2566 ฉบับแปลภาษาอังกฤษที่ไม่เป็นทางการ'),
};
const source = (page: number, question: number): Copy => c(
  `Question ${question} from an unofficial English translation of the POSN Bangkok-centre camp 1 midterm, academic year 2023 (theory2566m-unofficial.pdf, page ${page}). It is not an official POSN paper, and the Thai prompt is our translation. The code is shown as printed. The answer and every replayed value come from this C program compiled with Microsoft C 19.51; the hints, working space and replay are our practice aids.`,
  `โจทย์ข้อ ${question} จากข้อสอบกลางค่าย 1 ศูนย์ สอวน. กรุงเทพฯ ปีการศึกษา 2566 ฉบับแปลภาษาอังกฤษที่ไม่เป็นทางการ (theory2566m-unofficial.pdf หน้า ${page}) ฉบับนี้ไม่ใช่ข้อสอบทางการของ สอวน. โจทย์ภาษาไทยเป็นคำแปลของเรา และโค้ดแสดงตามต้นฉบับ คำตอบและทุกค่าในรีเพลย์มาจากการคอมไพล์โปรแกรม C นี้ด้วย Microsoft C 19.51 ส่วนคำใบ้ พื้นที่ทด และรีเพลย์เป็นตัวช่วยฝึกที่เราทำขึ้น`,
);

// ---- Question 7 --------------------------------------------------------------------------------------------------
// Page 8, question 7 (2 points). The paper is set in a monospaced font, so the indentation is copied exactly as
// printed (measured on the page image): 4 / 4 / 9 / 13 / 4 / 2 / 2 spaces. Must equal exams/posn-2566m-q7.display.txt.
// Evidence: MSVC 19.51, 311 steps, stdout "SUM = 315 " (no newline).
// Rows = each TRUE check of the if on line 6 (x = 0, 15, 30, …, 90), not the 100 rounds of the for on line 4, so the
// lesson rewords "Round n" as "Row n" (lesson.copy). rounds.exit is the last FALSE if-check (x = 99): the text never
// uses {exit}.
const q7Table: TraceTable = {
  round: { line: 6, hl: '((x%3)==0)&&((x%5)==0)', var: 'x' },
  columns: [
    // No faint formula: any formula here ('x+15') would give away the key idea of the question.
    { id: 'x', var: 'x', line: 6, code: 'x', at: 'start', guide: '' },
    { id: 'sum', var: 'sum', line: 7, code: 'sum = sum + x;', guard: true, guide: 'sum + x' },
  ],
  example: 1, startRows: 3, maxRows: 12,
};

export const posn2566mq7: TraceLesson = {
  format: 'trace', id: 'posn-2566m-q7', module: 'posn-loops', order: 8, time: 15,
  title: c('POSN 2566 midterm (unofficial translation) · Question 7: find the output', 'สอวน. 2566 สอบกลางค่าย (ฉบับแปลไม่เป็นทางการ) ข้อ 7: หาผลลัพธ์ของโปรแกรม'),
  paper: theory2566m, number: 7, points: 2,
  // The English paper is itself a translation (page 1: "an English translation from the POSN BKK center").
  prompt: c('Find the output of the program.', 'จงหาผลลัพธ์ของโปรแกรม (แปลจากโจทย์ฉบับภาษาอังกฤษ)'),
  citation: c('theory2566m-unofficial.pdf · page 8 · question 7', 'theory2566m-unofficial.pdf · หน้า 8 · ข้อ 7'),
  source: source(8, 7),
  code: [
    '#include <stdio.h>',
    'int sum = 0;',
    'int main(void) {',
    '    for(int x=0; x<100; x++)',
    '    {',
    '         if(((x%3)==0)&&((x%5)==0))',
    '             sum = sum + x;',
    '    }',
    '  printf("SUM = %d ",sum);',
    '  return 0;',
    '}',
  ].join('\n'),
  // "SUM = 315 ": words and spaces, so a text keyboard; the end space never counts.
  spacing: 'edges-free', answerInput: 'text',
  table: q7Table,
  // The for on line 4 is another loop; the if on line 6 is the table's rows (its TRUE checks), then-line 7.
  conditions: [
    { line: 4, hl: 'x<100', role: 'loop' },
    { line: 6, hl: '((x%3)==0)&&((x%5)==0)', role: 'if', then: 7 },
  ],
  copy: {
    round: c('Row {n}', 'แถวที่ {n}'),
    roundStart: c('when line 6 is true', 'เมื่อบรรทัด 6 เป็นจริง'),
    workingHelp: c('Optional, like the spare space on the paper. Write one row for each time line 6 is true, in order: the x that passed the check, then the sum line 7 makes.',
      'ไม่บังคับ เหมือนพื้นที่ว่างในกระดาษข้อสอบ เขียนหนึ่งแถวทุกครั้งที่บรรทัด 6 เป็นจริง เรียงตามลำดับ: x ที่ผ่านเงื่อนไข แล้วตามด้วย sum ที่บรรทัด 7 คำนวณได้'),
    workingCaption: c('Working space: one row for each time line 6 is true', 'พื้นที่ทด: เขียนหนึ่งแถวทุกครั้งที่บรรทัด 6 เป็นจริง'),
    watchExample: c('Watch row 1 (free)', 'ดูแถวที่ 1 (ฟรี)'),
    addRound: c('Add a row', 'เพิ่มแถว'),
    removeRound: c('Remove the last row', 'ลบแถวสุดท้าย'),
    maxRounds: c('The sheet has room for {n} rows.', 'กระดาษมีที่สำหรับ {n} แถว'),
    diffWrong: c('Row {round}, column “{column}”: your paper says {mine}. The replay stops just before line {line}.', 'แถวที่ {round} คอลัมน์ “{column}”: ในกระดาษเขียนว่า {mine} รีเพลย์จะหยุดก่อนบรรทัด {line}'),
    diffEmpty: c('Row {round}, column “{column}” is empty on your paper. The replay stops just before line {line}.', 'แถวที่ {round} คอลัมน์ “{column}” ยังว่างอยู่ในกระดาษ รีเพลย์จะหยุดก่อนบรรทัด {line}'),
    diffMissing: c('Your paper has {rows} rows. The replay stops after your last row, just before line {line}. What happens next?', 'ในกระดาษมี {rows} แถว รีเพลย์จะหยุดหลังแถวสุดท้ายในกระดาษ ก่อนบรรทัด {line} ต่อจากนั้นจะเกิดอะไรขึ้น?'),
    // An extra row pauses at rounds.exit, the false if-check at x = 99 ({line} = 6). The likely extra row is x = 105,
    // from misreading the loop bound, so the text points at x<100 on line 4.
    diffExtra: c('Your paper has an extra row, row {round}, which the computer never makes. The replay stops before line {line}: look again at x<100 on line 4.',
      'ในกระดาษมีแถวที่คอมพิวเตอร์ไม่ได้ทำ (แถวที่ {round}) รีเพลย์จะหยุดก่อนบรรทัด {line} ลองดู x<100 ในบรรทัด 4 อีกครั้ง'),
    diffBlank: c('Your working space is empty after the example. Fill it in row by row and hand in again: the replay then stops where your paper and the computer first differ.',
      'พื้นที่ทดยังว่างหลังแถวตัวอย่าง ลองเขียนทีละแถวแล้วส่งอีกครั้ง รีเพลย์จะหยุดตรงจุดแรกที่กระดาษต่างจากคอมพิวเตอร์'),
    watchRound: c('Watch up to the end of row {round}', 'ดูรีเพลย์ถึงจบแถวที่ {round}'),
    nextRound: c('Next row', 'แถวถัดไป'),
    sliderText: c('Step {n}, line {line}, row {round}', 'ขั้นที่ {n} บรรทัด {line} แถวที่ {round}'),
    roundNow: c('Row {round} · {var} = {value}', 'แถวที่ {round} · {var} = {value}'),
    pausedExample: c('The free replay covers the example row. Hint 1 opens more.', 'รีเพลย์ฟรีแสดงเฉพาะแถวตัวอย่าง คำใบ้ที่ 1 จะเปิดเพิ่ม'),
    paperVsComputer: c('Your paper vs the computer: {same} of {rows} rows match.', 'กระดาษเทียบกับคอมพิวเตอร์: ตรงกัน {same} จาก {rows} แถว'),
    // The row wording for the texts added since (as copy.ts rowCopy), though no paper reaches the cut and early ones
    // today (Relief's 10:04 P3).
    roundEnd: c('at the end of the row', 'ตอนจบแถว'),
    paperVsComputerPart: c('Your paper vs the computer’s first {rows} rows: {same} of {rows} match. The computer made {total} rows in all.',
      'กระดาษเทียบกับ {rows} แถวแรกของคอมพิวเตอร์: ตรงกัน {same} จาก {rows} แถว คอมพิวเตอร์ทำทั้งหมด {total} แถว'),
    watchRoundCut: c('Watch until just before row {round} ends', 'ดูรีเพลย์จนเกือบจบแถวที่ {round}'),
    pausedExampleCut: c('The free replay stops just before the example row ends. Hint 1 opens more.', 'รีเพลย์ฟรีหยุดก่อนจบแถวตัวอย่างเล็กน้อย คำใบ้ที่ 1 จะเปิดเพิ่ม'),
    diffMissingInside: c('Your paper has {rows} rows. The replay stops just before your last row ends, before line {line}, which gives the next row its value. What happens next?',
      'ในกระดาษมี {rows} แถว รีเพลย์จะหยุดก่อนจบแถวสุดท้ายในกระดาษเล็กน้อย ก่อนบรรทัด {line} ซึ่งให้ค่ากับแถวถัดไป ต่อจากนั้นจะเกิดอะไรขึ้น?'),
    diffWrongEarly: c('Row {round}, column “{column}”: your paper says {mine}. The replay stops before row {round} starts, just before line {line}, which gives this column its value.',
      'แถวที่ {round} คอลัมน์ “{column}”: ในกระดาษเขียนว่า {mine} รีเพลย์จะหยุดก่อนเริ่มแถวที่ {round} ก่อนบรรทัด {line} ซึ่งให้ค่ากับคอลัมน์นี้'),
    diffEmptyEarly: c('Row {round}, column “{column}” is empty on your paper. The replay stops before row {round} starts, just before line {line}, which gives this column its value.',
      'แถวที่ {round} คอลัมน์ “{column}” ยังว่างอยู่ในกระดาษ รีเพลย์จะหยุดก่อนเริ่มแถวที่ {round} ก่อนบรรทัด {line} ซึ่งให้ค่ากับคอลัมน์นี้'),
  },
  // Step 50 = line 7 in row 2 (x = 15): sum 0 -> 15. Opens with hint 1 (the free replay stops at step 49).
  quiz: [{
    at: 50, var: 'sum',
    prompt: c('sum is {before} right now. Line 6 is true for x = {x}, so line 7 runs: sum = sum + x. What will sum be?',
      'ตอนนี้ sum เป็น {before} และ x เป็น {x} ซึ่งทำให้บรรทัด 6 เป็นจริง บรรทัด 7 จึงทำงาน: sum = sum + x แล้ว sum จะเป็นเท่าไร?'),
    why: c('Line 7 adds the x that passed line 6 to the old sum: {before} + {x}. Every x that failed line 6 added nothing.',
      'บรรทัด 7 บวก x ที่ผ่านบรรทัด 6 เข้ากับ sum เดิม: {before} + {x} ส่วน x ที่ไม่ผ่านบรรทัด 6 ไม่ได้บวกอะไรเพิ่ม'),
    notYet: c('Not yet. Line 7 adds x itself, not 1, and only the x values that pass line 6 have been added so far.',
      'ยังไม่ใช่ บรรทัด 7 บวกค่า x เข้าไป ไม่ใช่บวก 1 และที่ผ่านมาบวกเฉพาะ x ที่ผ่านบรรทัด 6 เท่านั้น'),
  }],
  hints: [
    { ...c('Line 7 runs only when line 6 is true, and && needs both parts: (x%3)==0 means x is divisible by 3 (no remainder), and (x%5)==0 means x is divisible by 5. Try a few x by hand: 3, 5, 10, 15. Which of them reach line 7?',
      'บรรทัด 7 ทำงานเฉพาะเมื่อบรรทัด 6 เป็นจริง และ && ต้องจริงทั้งสองฝั่ง: (x%3)==0 คือ x หารด้วย 3 ลงตัว (ไม่มีเศษ) และ (x%5)==0 คือ x หารด้วย 5 ลงตัว\n{learner}ลองไล่ x บางค่าด้วยมือ: 3, 5, 10, 15\nค่าไหนไปถึงบรรทัด 7 บ้าง?'),
      math: [
        c('&& needs both: x%3 == 0 and x%5 == 0.',
          '&& ต้องจริงทั้งสองฝั่ง: x%3 == 0 และ x%5 == 0'),
        c('Divisible by 3 and by 5 means divisible by 3 × 5 = 15.',
          'หารด้วย 3 และ 5 ลงตัว คือหารด้วย 3 × 5 = 15 ลงตัว'),
        c('Multiples of 15 add up as 15 × (0 + 1 + … + n).',
          'ผลบวกพหุคูณของ 15 คือ 15 × (0 + 1 + … + n)'),
      ] },
    { ...c('A number divisible by both 3 and 5 is a multiple of 15. List the multiples of 15 that are smaller than 100, starting at 0 (0%3 and 0%5 are both 0), and add them up. Then write the answer the way printf prints it: the word SUM, the spaces around =, then the number.',
      'จำนวนที่หารด้วย 3 ลงตัวและหารด้วย 5 ลงตัว คือพหุคูณของ 15\n{learner}ลองเขียนพหุคูณของ 15 ที่น้อยกว่า 100 โดยเริ่มจาก 0 (0%3 และ 0%5 เป็น 0 ทั้งคู่) แล้วบวกกัน\nจากนั้นเขียนคำตอบตามที่ printf พิมพ์: คำว่า SUM ช่องว่างรอบเครื่องหมาย = แล้วตามด้วยตัวเลข'),
      math: [
        c('Multiples of 15 below 100: {series} ({rounds} of them; 15 × 7 = 105 is too big).',
          'พหุคูณของ 15 ที่น้อยกว่า 100: {series} (รวม {rounds} ตัว; 15 × 7 = 105 มากเกินไป)'),
        c('sum = 15 × (0 + 1 + … + 6) = 15 × 21 = {total}',
          'sum = 15 × (0 + 1 + … + 6) = 15 × 21 = {total}'),
        c('printf prints {output} and one more space.',
          'printf พิมพ์ {output} แล้วเว้นอีกหนึ่งช่อง'),
      ] },
  ],
  worked: c(
    'The program prints {output}. The loop tries every x while x<100 is true, but line 7 runs only when line 6 is true: x%3 and x%5 must both be 0, so x is a multiple of 15. Line 7 runs {rounds} times and adds {series} = {total}. x = 0 passes the check too, but adding 0 changes nothing. When x<100 becomes false, the loop ends. printf then prints the word SUM, the spaces around =, the value of sum and one more space: {output}.',
    'โปรแกรมพิมพ์ {output} ลูปลองทุกค่า x ขณะที่ x<100 เป็นจริง แต่บรรทัด 7 ทำงานเฉพาะเมื่อบรรทัด 6 เป็นจริง: x%3 และ x%5 ต้องเป็น 0 ทั้งคู่ นั่นคือ x เป็นพหุคูณของ 15 บรรทัด 7 ทำงาน {rounds} ครั้ง และบวก {series} = {total} ส่วน x = 0 ก็ผ่านเงื่อนไขด้วย แต่บวก 0 แล้วค่าไม่เปลี่ยน เมื่อ x<100 เป็นเท็จ ลูปจบ แล้ว printf พิมพ์คำว่า SUM ช่องว่างรอบเครื่องหมาย = ค่าของ sum และช่องว่างอีกหนึ่งช่อง: {output}',
  ),
  habits: [
    c('int sum = 0; sits outside main, so sum already holds 0 when main starts.', 'int sum = 0; อยู่นอก main ตัวแปร sum จึงมีค่า 0 ตั้งแต่ก่อน main เริ่มทำงาน'),
    c('An if without { } controls only the next statement: line 7 runs only when line 6 is true.', 'if ที่ไม่มี { } ควบคุมแค่คำสั่งเดียวที่อยู่ถัดไป: บรรทัด 7 ทำงานเฉพาะเมื่อบรรทัด 6 เป็นจริง'),
    c('&& is true only when both sides are true. Divisible by 3 and by 5 means divisible by 15.', '&& เป็นจริงเมื่อทั้งสองฝั่งเป็นจริงเท่านั้น หารด้วย 3 ลงตัวและหารด้วย 5 ลงตัว ก็คือหารด้วย 15 ลงตัว'),
    c('Check the first value too: 0%3 and 0%5 are both 0, so x = 0 passes line 6.', 'ตรวจค่าแรกด้วย: 0%3 และ 0%5 เป็น 0 ทั้งคู่ x = 0 จึงผ่านบรรทัด 6'),
    c('Write exactly what is printed: the word SUM, the spaces around = and the number. The space after the number ends the line, so it doesn’t count here.',
      'เขียนให้ตรงกับที่พิมพ์ออกมา ทั้งคำว่า SUM ช่องว่างรอบเครื่องหมาย = และตัวเลข ช่องว่างหลังตัวเลขอยู่ท้ายบรรทัด จึงไม่นับในแบบฝึกนี้'),
  ],
  recap: {
    did: c('You answered a camp 1 midterm question by hand, like the real test, then checked each time line 7 ran against the computer’s recorded trace.',
      'ตอบโจทย์ข้อสอบกลางค่าย 1 สอวน. ด้วยมือเหมือนสอบจริง แล้วตรวจทุกครั้งที่บรรทัด 7 ทำงานกับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('The loop checked line 6 for every x, but line 7 ran only {rounds} times, for the multiples of 15 from {first} to {last}. sum grew {sums}.',
      'ลูปตรวจบรรทัด 6 ทุกค่า x แต่บรรทัด 7 ทำงานแค่ {rounds} ครั้ง คือเมื่อ x เป็นพหุคูณของ 15 ตั้งแต่ {first} ถึง {last} ค่าของ sum เพิ่มเป็น {sums}'),
    bigIdea: c('Read the condition before you trace. && needs both parts, and “divisible by 3 and by 5” is the same as “divisible by 15”, so a hundred rounds shrink to a short list to add.',
      'อ่านเงื่อนไขให้เข้าใจก่อนไล่โค้ด && ต้องจริงทั้งสองฝั่ง และ “หารด้วย 3 ลงตัวและหารด้วย 5 ลงตัว” ก็คือ “หารด้วย 15 ลงตัว” ร้อยรอบจึงเหลือแค่ไม่กี่ค่าที่ต้องบวก'),
    tryAtHome: c('On paper, change && to || and list the x from 0 to 20 that now reach line 7. Ask someone at home to check the list with you.',
      'บนกระดาษ ลองเปลี่ยน && เป็น || แล้วเขียนค่า x ตั้งแต่ 0 ถึง 20 ที่ไปถึงบรรทัด 7 ชวนคนที่บ้านช่วยตรวจด้วยกัน'),
  },
  notePrompt: c('What does && on line 6 ask for, and how will you spot a shortcut like this next time?', '&& ในบรรทัด 6 ต้องการอะไร และครั้งหน้า{learner}จะสังเกตทางลัดแบบนี้อย่างไร?'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  narration: {
    // The only decl step is line 2 (int x=0 on line 4 is recorded as an init step).
    decl: c('Line 2: int sum = 0; makes the box sum outside main and puts 0 in it before main starts.', 'บรรทัด 2: int sum = 0; สร้างกล่อง sum ไว้นอก main และใส่ค่า 0 ก่อน main เริ่มทำงาน'),
  },
  lineNotes: {
    // Thai notes start with a word: a leading symbol would run into the line number before it ("บรรทัด 7 &&").
    6: c('&&: both parts must be true.', 'เครื่องหมาย && หมายถึงต้องจริงทั้งสองฝั่ง'),
    7: c('Line 7 runs only when line 6 is true.', 'บรรทัด 7 ทำงานเฉพาะเมื่อบรรทัด 6 เป็นจริง'),
    9: c('The format ends with a space and has no \\n, so no new line follows.', 'รูปแบบข้อความลงท้ายด้วยช่องว่าง และไม่มี \\n จึงไม่ขึ้นบรรทัดใหม่'),
  },
  // Each is the output of a misreading compiled with MSVC 19.51 (scratch variants, not shipped): || instead of && ->
  // 2318; only (x%3)==0 -> 1683; only (x%5)==0 -> 950; the if ignored -> 4950; x<106 (105 included) -> 420.
  forbidden: ['2318', '1683', '950', '4950', '420'],
  starter: serializeWorksheet(emptyWorksheet(q7Table)),
  trace: () => import('../traces/posn-2566m-q7.trace.json').then(module => module.default as CompiledTrace),
};

// ---- Question 6 --------------------------------------------------------------------------------------------------
// Page 7, question 6 (4 points). Monospaced font: every space is kept exactly as printed (pixel-checked, all 19 lines),
// including the misleading indentation of lines 13-15 (the point of the question) and the two spaces in "%d  %d ".
// Must equal exams/posn-2566m-q6.display.txt. Evidence: MSVC 19.51, 41 steps, stdout "13  80 " (no newline).
// m = x; (line 7) is not a column: it does not run in round 3, and line 13 replaces m before anything uses it.
const q6Table: TraceTable = {
  round: { line: 5, hl: 'x<5', var: 'x' },
  columns: [
    { id: 'x', var: 'x', line: 5, code: 'x', at: 'start', guide: 'x++' },
    { id: 'm13', var: 'm', line: 13, code: 'm = A + B - 1;', guide: 'A + B - 1' },
    { id: 'A14', var: 'A', line: 14, code: 'A = A+2;', guide: 'A + 2' },
    { id: 'B15', var: 'B', line: 15, code: 'B = A + m;', guard: true, guide: 'A + m' },
  ],
  example: 1, startRows: 3, maxRows: 10,
};

export const posn2566mq6: TraceLesson = {
  format: 'trace', id: 'posn-2566m-q6', module: 'posn-loops', order: 12, time: 20,
  title: c('POSN 2566 midterm (unofficial translation) · Question 6: find the output', 'สอวน. 2566 สอบกลางค่าย (ฉบับแปลไม่เป็นทางการ) ข้อ 6: หาผลลัพธ์ของโปรแกรม'),
  paper: theory2566m, number: 6, points: 4,
  prompt: c('Find the output of this program.', 'จงหาผลลัพธ์ของโปรแกรมนี้ (แปลจากโจทย์ฉบับภาษาอังกฤษ)'),
  citation: c('theory2566m-unofficial.pdf · page 7 · question 6', 'theory2566m-unofficial.pdf · หน้า 7 · ข้อ 6'),
  source: source(7, 6),
  code: [
    '#include <stdio.h>',
    'int A = 3, B = 5;',
    'int main(void) {',
    '  int m = 0;',
    '  for(int x=0; x<5; x++){',
    '     if(((A+B)%3)!=0)',
    '        m = x;',
    '     else if (m <= A)',
    '             m = B - 1;',
    '          else',
    '             if (m > B)',
    '                m = A+1;',
    '      m = A + B - 1;',
    '      A = A+2;',
    '      B = A + m;',
    '  }',
    '  printf("%d  %d ",A,B);',
    '  return 0;',
    '}',
  ].join('\n'),
  // "13  80 ": the end space never counts; the two spaces in the middle do. Text keyboard (a number pad has no space).
  spacing: 'edges-free', answerInput: 'text',
  table: q6Table,
  // The table loop (line 5) needs no entry. Checked against the trace: line 6 false -> line 8 runs next;
  // line 8 false -> line 11; line 11 false -> line 13.
  conditions: [
    { line: 6, hl: '((A+B)%3)!=0', role: 'if', then: 7, else: 8 },
    { line: 8, hl: 'm <= A', role: 'else-if', then: 9, else: 11 },
    { line: 11, hl: 'm > B', role: 'if', then: 12 },
  ],
  // Step 15 = line 15 in round 2 (x = 1): line 14 has just made A 7; B = 7 + 16. Opens with hint 1.
  quiz: [{
    at: 15, var: 'B',
    prompt: c('B is {before} right now. Line 14 has just run, and m is {m}. Line 15 runs: B = A + m. What will B be?', 'ตอนนี้ B เป็น {before} บรรทัด 14 เพิ่งทำงานไป และ m เป็น {m} บรรทัด 15 ทำงาน: B = A + m แล้ว B จะเป็นเท่าไร?'),
    why: c('Line 15 uses A as it is right now. Line 14 has already made A {A}, so B = {A} + {m}.', 'บรรทัด 15 ใช้ค่า A ที่อยู่ในกล่องตอนนี้ บรรทัด 14 ทำให้ A เป็น {A} ไปแล้ว ดังนั้น B = {A} + {m}'),
    notYet: c('Not yet. Look at A in the memory boxes: line 14 has already added 2 to it. Line 15 uses that new A.', 'ยังไม่ใช่ ลองดู A ในกล่องความจำ บรรทัด 14 บวก 2 ให้ A ไปแล้ว บรรทัด 15 ใช้ A ค่าใหม่นี้'),
  }],
  hints: [
    { ...c('An if or else without { } controls only the one statement right after it, whatever the indenting suggests. So which lines belong to the if / else if / else chain on lines 6 to 12, and which lines run in every round?',
      'if หรือ else ที่ไม่มี { } ควบคุมแค่คำสั่งเดียวที่อยู่ถัดไป ไม่ว่าจะย่อหน้าไว้อย่างไร\n{learner}ลองดูว่าบรรทัดไหนอยู่ในชุด if / else if / else ของบรรทัด 6 ถึง 12 และบรรทัดไหนทำงานทุกรอบ?'),
      math: [
        c('Each round: m = A + B − 1, then A = A + 2, then B = A + m (with the new A).',
          'ทุกรอบ: m = A + B − 1 แล้ว A = A + 2 แล้ว B = A + m (ใช้ A ค่าใหม่)'),
        c('The if/else chain only sets m, and line 13 replaces m right after.',
          'if/else ทั้งชุดตั้งค่าได้แค่ m และบรรทัด 13 แทนที่ m ทันที'),
        c('Watch how B changes from round to round: when the change grows by the same step each time, a formula skips the rows.',
          'ดูว่า B เปลี่ยนไปเท่าไรในแต่ละรอบ ถ้าค่าที่เปลี่ยนเพิ่มขึ้นทีละเท่ากันทุกรอบ ก็ใช้สูตรข้ามแถวได้'),
      ] },
    { ...c('Lines 13, 14 and 15 run in every round. Line 13 replaces m before anything uses the chain’s m, so the chain cannot change A or B. Then watch the order: line 14 changes A first, and line 15 adds that new A to m. Count the rounds: when does x<5 become false?',
      'บรรทัด 13, 14 และ 15 ทำงานทุกรอบ\nบรรทัด 13 แทนที่ m ก่อนที่จะมีบรรทัดไหนใช้ค่า m ที่ชุด if ทำไว้ ชุด if จึงเปลี่ยน A หรือ B ไม่ได้\nจากนั้นดูลำดับให้ดี: บรรทัด 14 เปลี่ยน A ก่อน แล้วบรรทัด 15 จึงนำ A ค่าใหม่ไปบวกกับ m\n{learner}ลองนับรอบ: x<5 จะเป็นเท็จเมื่อไร?'),
      math: [
        c('Start: A = 3, B = 5.',
          'เริ่มต้น: A = 3 และ B = 5'),
        c('x = 0: m = 3 + 5 − 1 = 7, A = 5, B = 5 + 7 = 12',
          'x = 0: m = 3 + 5 − 1 = 7, A = 5, B = 5 + 7 = 12'),
        c('x = 1: m = 5 + 12 − 1 = 16, A = 7, B = 7 + 16 = 23',
          'x = 1: m = 5 + 12 − 1 = 16, A = 7, B = 7 + 16 = 23'),
        c('x = 2: m = 7 + 23 − 1 = 29, A = 9, B = 9 + 29 = 38',
          'x = 2: m = 7 + 23 − 1 = 29, A = 9, B = 9 + 29 = 38'),
        c('x = 3: m = 9 + 38 − 1 = 46, A = 11, B = 11 + 46 = 57',
          'x = 3: m = 9 + 38 − 1 = 46, A = 11, B = 11 + 46 = 57'),
        c('x = 4: m = 11 + 57 − 1 = 67, A = 13, B = 13 + 67 = 80',
          'x = 4: m = 11 + 57 − 1 = 67, A = 13, B = 13 + 67 = 80'),
        c('Shortcut: B goes 5, 12, 23, 38, 57, 80, and its changes 7, 11, 15, 19, 23 grow by 4 each round.',
          'ทางลัด: B เป็น 5, 12, 23, 38, 57, 80 และค่าที่เปลี่ยน 7, 11, 15, 19, 23 เพิ่มขึ้นรอบละ 4'),
        c('So after n rounds B = 5 + (7 × n) + (2 × n × (n − 1)), and n = 5 gives 5 + 35 + 40 = 80; A = 3 + (2 × 5) = 13',
          'หลัง n รอบ B = 5 + (7 × n) + (2 × n × (n − 1)) เมื่อ n = 5 ได้ 5 + 35 + 40 = 80 และ A = 3 + (2 × 5) = 13'),
        c('printf prints {output}.',
          'printf พิมพ์ {output}'),
      ] },
  ],
  // No {series}: this program has no running sum. {sums} = B after each round (the guard column).
  worked: c(
    'The program prints {output}: A, two spaces, B, then one more space. Lines 13, 14 and 15 run in every round, because an if or else without { } controls only the one statement after it. Line 13 replaces m, so whatever the if/else chain did never reaches A or B. Line 14 adds 2 to A first; line 15 then adds that new A to m. After each round B is {sums}. When x becomes {exit}, x<5 is false, the loop ends and printf prints {output}.',
    'โปรแกรมพิมพ์ {output} คือ A เว้นสองช่อง แล้วตามด้วย B และเว้นอีกหนึ่งช่อง บรรทัด 13, 14 และ 15 ทำงานทุกรอบ เพราะ if หรือ else ที่ไม่มี { } ควบคุมแค่คำสั่งเดียวที่อยู่ถัดไป บรรทัด 13 แทนที่ m สิ่งที่ชุด if/else ทำไว้จึงไม่ส่งผลถึง A หรือ B เลย บรรทัด 14 บวก 2 ให้ A ก่อน แล้วบรรทัด 15 จึงนำ A ค่าใหม่ไปบวกกับ m เมื่อจบแต่ละรอบ B เป็น {sums} เมื่อ x เป็น {exit} เงื่อนไข x<5 เป็นเท็จ ลูปจบ แล้ว printf พิมพ์ {output}',
  ),
  habits: [
    c('An if or else without { } controls only the one statement right after it. Indenting (the spaces before a line of code) changes nothing: the computer ignores it.', 'if หรือ else ที่ไม่มี { } ควบคุมแค่คำสั่งเดียวที่อยู่ถัดไป การย่อหน้า (ช่องว่างหน้าบรรทัดของโค้ด) ไม่ได้เปลี่ยนอะไร คอมพิวเตอร์ไม่สนใจ'),
    c('When a line puts a new value in a box, the old value is gone. Before you work hard on a value, check that a later line really uses it.', 'เมื่อบรรทัดหนึ่งใส่ค่าใหม่ลงในกล่อง ค่าเดิมจะหายไป ก่อนเสียเวลาคิดค่าใด ให้ตรวจก่อนว่ามีบรรทัดที่ทำงานทีหลังใช้ค่านั้นจริงหรือไม่'),
    c('for(int x=0; x<5; x++) runs {rounds} rounds: x = {first} … {last}. It checks x<5 before every round and runs x++ after every round.', 'for(int x=0; x<5; x++) วน {rounds} รอบ: x = {first} … {last} ตรวจ x<5 ก่อนทุกรอบ และทำ x++ หลังทุกรอบ'),
    c('Write exactly what is printed: printf("%d  %d ",A,B); puts two spaces between A and B.', 'เขียนให้ตรงกับที่พิมพ์ออกมา: printf("%d  %d ",A,B); เว้นสองช่องระหว่าง A กับ B'),
  ],
  recap: {
    did: c('You answered a camp 1 midterm question by hand, like the real test, then checked every round against the computer’s recorded trace.', 'ตอบโจทย์ข้อสอบกลางค่าย 1 สอวน. ด้วยมือเหมือนสอบจริง แล้วตรวจทุกรอบกับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('B went {sums}. The if/else chain changed m in some rounds, but line 13 replaced m every time before it was used, so the chain never changed the output.', 'B เปลี่ยนเป็น {sums} ชุด if/else เปลี่ยน m ในบางรอบ แต่บรรทัด 13 แทนที่ m ทุกครั้งก่อนจะถูกใช้ ชุดนั้นจึงไม่เคยเปลี่ยนผลลัพธ์'),
    bigIdea: c('Braces, not indenting, decide which lines an if controls. And a value only matters when a later line uses it before it is replaced.', 'วงเล็บปีกกา ไม่ใช่การย่อหน้า ที่บอกว่า if ควบคุมบรรทัดไหน และค่าหนึ่งจะมีผลก็ต่อเมื่อมีบรรทัดที่ทำงานทีหลังใช้ค่านั้น ก่อนที่ค่านั้นจะถูกแทนที่'),
    tryAtHome: c('On paper, swap lines 14 and 15 so that B = A + m runs before A = A+2, then trace it in a table, one row per round. Does the output change? Ask someone at home to check each row with you.', 'บนกระดาษ ลองสลับบรรทัด 14 กับ 15 ให้ B = A + m ทำงานก่อน A = A+2 แล้วไล่โค้ดลงตาราง รอบละหนึ่งแถว ผลลัพธ์เปลี่ยนไหม? ชวนคนที่บ้านช่วยตรวจทีละแถว'),
  },
  notePrompt: c('Which lines did the if/else chain really control, and how will you check that next time?', 'ชุด if/else ควบคุมบรรทัดไหนบ้างจริง ๆ และครั้งหน้า{learner}จะตรวจเรื่องนี้อย่างไร?'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  // Two decl steps (line 2 globals, line 4 m): one narration.decl would replace both, so lineNotes carry the detail.
  narration: {},
  lineNotes: {
    2: c('A and B are made outside main, before main starts. Every line uses these same two boxes.', 'A กับ B ถูกสร้างไว้นอก main ก่อนที่ main จะเริ่ม ทุกบรรทัดใช้กล่องสองกล่องนี้ร่วมกัน'),
    4: c('m starts at 0.', 'm เริ่มที่ 0'),
    // Thai starts with a word: a leading % would run into the line number before it ("บรรทัด 8 %").
    6: c('% gives the remainder after dividing.', 'เครื่องหมาย % ให้เศษจากการหาร'),
    7: c('Line 13 will replace this m before anything uses it.', 'บรรทัด 13 จะแทนที่ m ค่านี้ก่อนที่จะมีบรรทัดไหนใช้'),
    13: c('This runs in every round, whatever the if/else chain did, and replaces m.', 'บรรทัดนี้ทำงานทุกรอบ ไม่ว่าชุด if/else จะทำอะไร และแทนที่ค่า m เดิม'),
    15: c('Line 14 changed A just before this, so B uses the new A.', 'บรรทัด 14 เพิ่งเปลี่ยน A ก่อนหน้านี้ B จึงใช้ A ค่าใหม่'),
  },
  // Each is the output (edges trimmed) of a misreading compiled with MSVC 19.51 (scratch variants, not shipped):
  //   '13  70' B uses the OLD A (lines 14/15 swapped); '13 80' one space between the numbers; '15  107' six rounds
  //   (x<=5); '11  57' four rounds (x<4); '13  17' line 13 skipped; '3  5' lines 13-15 read as inside the last else.
  forbidden: ['13  70', '13 80', '15  107', '11  57', '13  17', '3  5'],
  starter: serializeWorksheet(emptyWorksheet(q6Table)),
  trace: () => import('../traces/posn-2566m-q6.trace.json').then(module => module.default as CompiledTrace),
};

// ---- Question 5 --------------------------------------------------------------------------------------------------
// Page 6, question 5 (5 points). Monospaced font: indents 2 / 5 / 9 and the blank line 6 copied exactly as printed; the
// paper numbers its lines 1-18 itself. Must equal exams/posn-2566m-q5.display.txt. No compile fixes.
// Evidence: MSVC 19.51, 151 steps, stdout five lines "  A  F  K  P  U  Z" … "  E  J  O  T  Y  D".
// E13 bands: rows = the 30 rounds of the inner for (line 10), grouped by the outer for (line 8, y = 1 … 5). Its false
// checks only end a band; the outer y<=5 false check (y = 6) is {exit}. The sheet holds 12 rounds (Owner, 29 Sep: "spot
// the pattern", like 2564 Q1), so the recap compares those 12. ch_print is a char: letter input for the cells and quiz.
// Both loops hold the rows, so the replay shows no "Finish this loop" (E7).
// Facts: {bands} 5, {perBand} 6, {rounds} 30, {first} 1 and {last} 5 (the y column), {exit} 6.
const q5Table: TraceTable = {
  round: { line: 10, hl: 'x <=6', var: 'x' },
  outer: { line: 8, hl: 'y<=5', var: 'y' },
  columns: [
    { id: 'y', var: 'y', line: 10, code: 'y', at: 'start', guide: '' },
    { id: 'x', var: 'x', line: 10, code: 'x', at: 'start', guide: 'x++' },
    // No faint formula: 'ch_print + 5' leads to the no-%26 trap, and line 12 itself does not fit in the box.
    { id: 'ch_print', var: 'ch_print', line: 12, code: 'ch_print = ch+((int)(y+(x-1)*5 - 1)%26);', guard: true, guide: '' },
  ],
  example: 1, startRows: 4, maxRows: 12,
};

export const posn2566mq5: TraceLesson = {
  format: 'trace', id: 'posn-2566m-q5', module: 'posn-nested-loops', order: 27, time: 25,
  title: c('POSN 2566 midterm (unofficial translation) · Question 5: find the output', 'สอวน. 2566 สอบกลางค่าย (ฉบับแปลไม่เป็นทางการ) ข้อ 5: หาผลลัพธ์ของโปรแกรม'),
  paper: theory2566m, number: 5, points: 5,
  // The paper's own words: "5. Find the output of the following program (5 points)".
  prompt: c('Find the output of the following program.', 'จงหาผลลัพธ์ของโปรแกรมต่อไปนี้ (แปลจากโจทย์ฉบับภาษาอังกฤษ)'),
  citation: c('theory2566m-unofficial.pdf · page 6 · question 5', 'theory2566m-unofficial.pdf · หน้า 6 · ข้อ 5'),
  source: source(6, 5),
  code: [
    '#include <stdio.h>',
    'int ch_count;',
    "char ch = 'A';",
    'char ch_print;',
    'int main(void) {',
    '',
    '  ch_count = 5;',
    '  for(int y=1;y<=5;y++)',
    '  {',
    '     for(int x = 1; x <=6 ;x++)',
    '     {',
    '         ch_print = ch+((int)(y+(x-1)*5 - 1)%26);',
    '         printf("  %c",ch_print);',
    '     }',
    '     printf("\\n");',
    '  }',
    '  return 0;',
    '}',
  ].join('\n'),
  // Five lines of letters with two spaces before each: a text keyboard. The spaces at the start of a line never
  // count (edges-free, Owner 29 Sep); the two between the letters do.
  spacing: 'edges-free', answerInput: 'text',
  table: q5Table,
  // The table loop (line 10) needs no entry; the outer for (line 8) is a 'loop', as table.outer requires.
  conditions: [{ line: 8, hl: 'y<=5', role: 'loop' }],
  copy: {
    workingHelp: c('Optional, like the spare space on the paper. One row for each round of the loop on line 10 (one letter): y and x as the round starts, then the letter line 12 puts in ch_print. This program prints too many letters to write them all: fill in the first few rounds, spot the pattern, then work out the rest.',
      'ไม่บังคับ เหมือนพื้นที่ว่างในกระดาษข้อสอบ เขียนหนึ่งแถวต่อหนึ่งรอบของลูปในบรรทัด 10 (ตัวอักษรหนึ่งตัว): y และ x ตอนเริ่มรอบ แล้วตามด้วยตัวอักษรที่บรรทัด 12 ใส่ลงใน ch_print โปรแกรมนี้พิมพ์ตัวอักษรเยอะเกินกว่าจะเขียนครบ ให้เขียนสองสามรอบแรก หาแบบรูป แล้วคิดส่วนที่เหลือ'),
    // Rendered as plain text (a table caption, not Prose), so no code token in it.
    workingCaption: c('Working space: one row for each round of the loop on line 10', 'พื้นที่ทด: หนึ่งแถวต่อหนึ่งรอบของลูปในบรรทัด 10'),
    maxRounds: c('The sheet has room for {n} rounds: enough to see the pattern.', 'กระดาษมีที่สำหรับ {n} รอบ พอให้เห็นแบบรูป'),
    // Inner spaces count: the answer box says where the spaces go. Plain text (not Prose), so no code token in it.
    answerHelp: c('Write exactly what it prints, one line for each printed line. Two spaces go before every letter: the spaces between the letters count, the ones at the start of a line don’t.',
      'เขียนให้ตรงกับที่พิมพ์ออกมา หนึ่งบรรทัดต่อหนึ่งบรรทัดที่พิมพ์ ตัวอักษรทุกตัวมีช่องว่างสองช่องนำหน้า ช่องว่างระหว่างตัวอักษรนับด้วย ส่วนช่องว่างที่ต้นบรรทัดไม่นับ'),
    // "The loop" alone could be read as the outer for: these are the rounds of the inner one.
    paperVsComputerPart: c('Your paper vs the computer’s first {rows} rounds: {same} of {rows} match. The loop on line 10 ran {total} rounds in all.',
      'กระดาษเทียบกับ {rows} รอบแรกของคอมพิวเตอร์: ตรงกัน {same} จาก {rows} รอบ ลูปในบรรทัด 10 วนทั้งหมด {total} รอบ'),
    // The quiz answer is a letter: quoted, so "Yes: 'F'." never reads as a word.
    quizRight: c("Yes: '{value}'.", "ใช่แล้ว: '{value}'"),
  },
  // Step 12 = line 12 in round 2 (y = 1, x = 2): ch_print 'A' -> 'F'. The likely slips are 'B' (+1 per x, the rows and
  // columns swapped) and 'G' (the - 1 missed). Opens with hint 1 (the free replay stops at step 11, the start of
  // round 2; hint 1 opens up to step 15, the start of round 3).
  quiz: [{
    at: 12, var: 'ch_print',
    prompt: c("Round 2: y is {y} and x is {x}. ch_print is '{before}' right now. Line 12 runs: ch_print = ch+((int)(y+(x-1)*5 - 1)%26), and ch is '{ch}'. What will ch_print be?",
      "รอบที่ 2: y เป็น {y} และ x เป็น {x} ตอนนี้ ch_print เป็น '{before}' แล้วบรรทัด 12 ทำงาน: ch_print = ch+((int)(y+(x-1)*5 - 1)%26) และ ch เป็น '{ch}' แล้ว ch_print จะเป็นตัวอักษรอะไร?"),
    why: c("Here y+(x-1)*5 - 1 is {y}+({x}-1)*5 - 1. That is less than 26, so %26 leaves it as it is, and ch_print is '{ch}' moved that many letters on. Each next x moves 5 letters further.",
      "ตอนนี้ y+(x-1)*5 - 1 คือ {y}+({x}-1)*5 - 1 ซึ่งน้อยกว่า 26 การ %26 จึงไม่เปลี่ยนค่า ดังนั้น ch_print จึงเป็น '{ch}' ที่เลื่อนไปเท่านั้นตัว และ x ค่าถัดไปแต่ละค่าจะเลื่อนไปอีก 5 ตัว"),
    notYet: c("Not yet. Use y and x as they are in the memory boxes now: work out y+(x-1)*5 - 1 first (the * before the -), then count that many letters on from '{ch}'.",
      "ยังไม่ใช่ ใช้ค่า y และ x ที่อยู่ในกล่องความจำตอนนี้ คิด y+(x-1)*5 - 1 ก่อน (คูณก่อนลบ) แล้วนับจาก '{ch}' ไปเท่านั้นตัว"),
  }],
  hints: [
    { ...c("Start with the example round (y = 1, x = 1). Line 12 works out y+(x-1)*5 - 1 (the * before the -), keeps the remainder after dividing by 26 (%26), and moves that many letters on from ch, which holds 'A'. The (int) changes nothing here, and ch_count is never used. Line 13 then prints two spaces and the letter. For each y, the for on line 10 runs x = 1 … 6. How much does the next x add to the number, and when does line 15 start a new line?",
      "{learner}ลองเริ่มจากรอบตัวอย่าง (y = 1, x = 1):\nบรรทัด 12 คิด y+(x-1)*5 - 1 (คูณก่อนลบ) แล้วเอาเศษจากการหารด้วย 26 (%26) และเลื่อนจาก ch ซึ่งเก็บ 'A' ไปเท่านั้นตัว\nส่วน (int) ไม่ได้เปลี่ยนอะไร และไม่มีบรรทัดไหนใช้ ch_count เลย\nจากนั้นบรรทัด 13 พิมพ์ช่องว่างสองช่องแล้วตามด้วยตัวอักษร\nสำหรับ y แต่ละค่า for ในบรรทัด 10 วน x = 1 … 6\nแล้ว x ค่าถัดไปทำให้ตัวเลขเพิ่มขึ้นเท่าไร และบรรทัด 15 ขึ้นบรรทัดใหม่เมื่อไร?"),
      math: [
        c('Line 12: the number is y + ((x − 1) × 5) − 1, and the letter is ch + that number%26, with ch = \'A\'.',
          'บรรทัด 12: ตัวเลขคือ y + ((x − 1) × 5) − 1 แล้วตัวอักษรคือ ch + (ตัวเลขนั้น%26) โดย ch = \'A\''),
        c('%26 keeps the remainder after dividing by 26: 25%26 = 25, 26%26 = 0, 27%26 = 1.',
          '%26 เก็บเศษจากการหารด้วย 26: 25%26 = 25, 26%26 = 0, 27%26 = 1'),
        c('So from 26 on the letters start again at \'A\': \'A\' + 0 = \'A\', \'A\' + 1 = \'B\'.',
          'ดังนั้นตั้งแต่ 26 ขึ้นไปตัวอักษรจะวนกลับไปเริ่มที่ \'A\': \'A\' + 0 = \'A\', \'A\' + 1 = \'B\''),
        c('Along a line x goes 1 … 6, and each next x adds 5 to the number.',
          'ในหนึ่งบรรทัด x เป็น 1 … 6 และ x ที่เพิ่มขึ้นหนึ่งทำให้ตัวเลขเพิ่มขึ้น 5'),
      ] },
    { ...c("Too many rounds to write them all: fill in the first few, then spot the pattern. Along a line, x goes up by 1, so the number goes up by 5. Each new y adds 1, so each line starts one letter later than the line before. In the last column x = 6: once the number reaches 26, %26 takes 26 away, so the letter starts again from 'A'. Line 15 is outside the { } of the inner loop, so the output has one line for each y. Write every line the way printf prints it: two spaces before every letter.",
      "รอบเยอะเกินกว่าจะเขียนครบ ให้เขียนสองสามรอบแรก แล้วหาแบบรูป\nในบรรทัดเดียวกัน x เพิ่มทีละ 1 ตัวเลขจึงเพิ่มทีละ 5\nส่วน y ที่เพิ่มขึ้น 1 ทำให้แต่ละบรรทัดเริ่มช้ากว่าบรรทัดก่อนหนึ่งตัวอักษร\nในคอลัมน์สุดท้าย x = 6: เมื่อตัวเลขถึง 26 แล้ว %26 จะหัก 26 ออก ตัวอักษรจึงเริ่มใหม่จาก 'A'\nบรรทัด 15 อยู่นอก { } ของลูปใน ผลลัพธ์จึงมีหนึ่งบรรทัดต่อ y หนึ่งค่า\nแล้วเขียนทุกบรรทัดตามที่ printf พิมพ์: ช่องว่างสองช่องหน้าตัวอักษรทุกตัว"),
      math: [
        c('y = 1: the numbers are 0, 5, 10, 15, 20, 25, so \'A\' + 0 = \'A\', \'A\' + 5 = \'F\', \'A\' + 10 = \'K\', \'A\' + 15 = \'P\', \'A\' + 20 = \'U\', \'A\' + 25 = \'Z\'.',
          'y = 1: ตัวเลขคือ 0, 5, 10, 15, 20, 25 จึงได้ \'A\' + 0 = \'A\', \'A\' + 5 = \'F\', \'A\' + 10 = \'K\', \'A\' + 15 = \'P\', \'A\' + 20 = \'U\', \'A\' + 25 = \'Z\''),
        c('Each next y adds 1 to every number, so the line of y starts at \'A\' + (y − 1): \'A\', \'B\', \'C\', \'D\', \'E\'.',
          'y ที่เพิ่มขึ้นหนึ่งทำให้ทุกตัวเลขเพิ่มขึ้น 1 บรรทัดของ y จึงเริ่มที่ \'A\' + (y − 1): \'A\', \'B\', \'C\', \'D\', \'E\''),
        c('The last column (x = 6) has the number y + 24: y = 2 gives 26%26 = 0, so \'A\'; y = 3 gives 27%26 = 1, so \'B\'; and so on.',
          'คอลัมน์สุดท้าย (x = 6) มีตัวเลข y + 24: y = 2 ได้ 26%26 = 0 จึงเป็น \'A\' และ y = 3 ได้ 27%26 = 1 จึงเป็น \'B\' ไปเรื่อย ๆ'),
        c('printf prints two spaces before every letter, one line for each y: {output}.',
          'printf พิมพ์ช่องว่างสองช่องก่อนทุกตัวอักษร บรรทัดละหนึ่งค่าของ y: {output}'),
      ] },
  ],
  // No {series} (the column before the guard is x) and no {output} (its " / " joins would hide the double spaces): the
  // five lines are shown under the text as printed. Round 12 (y = 2, x = 6) is where %26 first wraps; the worked
  // arithmetic for it is checkable against the end of the second printed line.
  worked: c(
    "The outer for on line 8 runs y = {first} … {last}, and for each y the inner for on line 10 runs x = 1 … 6: {bands} × {perBand} = {rounds} rounds, one letter each. Line 12 works out y+(x-1)*5 - 1, keeps the remainder after dividing by 26 (%26), and moves that many letters on from ch, which holds 'A'. The (int) changes nothing here, and ch_count is never used. Along a line x goes up by 1, so the number goes up by 5 and the letter moves 5 on. Each new y adds 1, so each line starts one letter later than the line before: the letters run down the columns. In the last column x = 6, so the number is y + 24, which is 26 or more from y = 2 on, and %26 takes 26 away. Round 12 (y = 2, x = 6) gives 2+(6-1)*5 - 1 = 26, and 26%26 = 0, so it prints ch itself. Line 13 prints two spaces before every letter, and line 15, after the inner loop, ends the line. When y becomes {exit}, y<=5 is false, the loop ends, and the program has printed {bands} lines, one for each y:",
    "for ชั้นนอกในบรรทัด 8 วน y = {first} … {last} และสำหรับ y แต่ละค่า for ชั้นในในบรรทัด 10 วน x = 1 … 6: {bands} × {perBand} = {rounds} รอบ รอบละหนึ่งตัวอักษร บรรทัด 12 คิด y+(x-1)*5 - 1 เอาเศษจากการหารด้วย 26 (%26) แล้วเลื่อนจาก ch ซึ่งเก็บ 'A' ไปเท่านั้นตัว ส่วน (int) ไม่ได้เปลี่ยนอะไร และไม่มีบรรทัดไหนใช้ ch_count ในบรรทัดเดียวกัน x เพิ่มทีละ 1 ตัวเลขจึงเพิ่มทีละ 5 และตัวอักษรเลื่อนไปทีละ 5 ตัว y ที่เพิ่มขึ้น 1 ทำให้แต่ละบรรทัดเริ่มช้ากว่าบรรทัดก่อนหนึ่งตัวอักษร ตัวอักษรจึงเรียงลงตามคอลัมน์ ในคอลัมน์สุดท้าย x = 6 ตัวเลขจึงเป็น y + 24 ซึ่งถึง 26 ขึ้นไปตั้งแต่ y = 2 และ %26 หัก 26 ออก รอบที่ 12 (เมื่อ y = 2, x = 6) ได้ 2+(6-1)*5 - 1 = 26 และ 26%26 = 0 จึงพิมพ์ตัวอักษรใน ch เอง บรรทัด 13 พิมพ์ช่องว่างสองช่องหน้าตัวอักษรทุกตัว และบรรทัด 15 ซึ่งอยู่หลังลูปใน ขึ้นบรรทัดใหม่ เมื่อ y เป็น {exit} เงื่อนไข y<=5 เป็นเท็จ ลูปจบ และโปรแกรมพิมพ์ครบ {bands} บรรทัด บรรทัดละหนึ่งค่า y:",
  ),
  habits: [
    c('for(int y=1;y<=5;y++) runs {bands} passes, and for(int x = 1; x <=6 ;x++) runs {perBand} rounds inside each pass: {bands} × {perBand} = {rounds} rounds, one letter each. The inner x changes fastest.',
      'for(int y=1;y<=5;y++) วน {bands} ครั้ง และ for(int x = 1; x <=6 ;x++) วน {perBand} รอบในแต่ละครั้ง: {bands} × {perBand} = {rounds} รอบ รอบละหนึ่งตัวอักษร x ของลูปในเปลี่ยนเร็วที่สุด'),
    c('int y and int x in the for lines make a y and an x that exist only inside their for loops. The replay keeps their boxes after the loops only so you can see the last values.',
      'int y และ int x ในบรรทัด for สร้างตัวแปร y และ x ที่มีอยู่เฉพาะในลูป for ของตัวเอง รีเพลย์ยังแสดงกล่องทั้งสองหลังลูปจบไว้ให้ดูค่าสุดท้ายเท่านั้น'),
    c("In ASCII, the letter code computers use, capital letters are numbered in order, so a letter plus a number moves that many letters on: 'A' + 2 is 'C'.",
      "ใน ASCII ซึ่งเป็นรหัสตัวอักษรที่คอมพิวเตอร์ใช้ ตัวอักษรพิมพ์ใหญ่มีรหัสเรียงตามลำดับ ตัวอักษรบวกตัวเลขจึงเลื่อนไปเท่านั้นตัว: 'A' + 2 คือ 'C'"),
    c("% gives the remainder after dividing. A number %26 is always 0 to 25, so the letter never goes past 'Z': it starts again from 'A'.",
      "เครื่องหมาย % ให้เศษจากการหาร ตัวเลขใด ๆ %26 ได้ 0 ถึง 25 เสมอ ตัวอักษรจึงไม่เลย 'Z' แต่เริ่มใหม่จาก 'A'"),
    c('Find the braces before you trace: line 15 comes after the } of the inner loop, so it runs once for each y and ends one printed line.',
      'หาวงเล็บปีกกาก่อนไล่โค้ด: บรรทัด 15 อยู่หลัง } ของลูปใน จึงทำงานครั้งเดียวต่อ y หนึ่งค่า และจบบรรทัดที่พิมพ์ไปหนึ่งบรรทัด'),
    c('Write exactly what is printed: printf("  %c",ch_print); puts two spaces before every letter. The spaces at the start of a line don’t count in this practice, but the two spaces between the letters do.',
      'เขียนให้ตรงกับที่พิมพ์ออกมา: printf("  %c",ch_print); เว้นสองช่องหน้าตัวอักษรทุกตัว ช่องว่างที่ต้นบรรทัดไม่นับในแบบฝึกนี้ แต่ช่องว่างสองช่องระหว่างตัวอักษรนับด้วย'),
  ],
  recap: {
    did: c('You answered a camp 1 midterm question by hand, like the real test, then checked the first rounds against the computer’s recorded trace.',
      'ตอบโจทย์ข้อสอบกลางค่าย 1 สอวน. ด้วยมือเหมือนสอบจริง แล้วตรวจรอบแรก ๆ กับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('The inner loop ran {perBand} rounds for each of the {bands} values of y: {rounds} letters in all. Along a line each letter was 5 on from the one before, each line started one letter after the line before, and from y = 2 on, %26 took the last letter of the line past Z, back to the start of the alphabet.',
      'ลูปในวน {perBand} รอบสำหรับ y แต่ละค่า ทั้งหมด {bands} ค่า รวม {rounds} ตัวอักษร ในบรรทัดเดียวกันตัวอักษรแต่ละตัวห่างจากตัวก่อนหน้า 5 ตัว แต่ละบรรทัดเริ่มถัดจากบรรทัดก่อนหนึ่งตัวอักษร และตั้งแต่ y = 2 เป็นต้นไป %26 ทำให้ตัวอักษรสุดท้ายของบรรทัดเลย Z แล้ววนกลับไปต้นตัวอักษร'),
    bigIdea: c('With a loop inside a loop, the inner variable changes fastest. Work out one line in full, then see how the next line shifts. And % keeps a number in range, so the letters wrap from Z back to A.',
      'เมื่อมีลูปซ้อนอยู่ในลูป ตัวแปรของลูปในเปลี่ยนเร็วที่สุด คิดหนึ่งบรรทัดให้ครบก่อน แล้วดูว่าบรรทัดถัดไปเลื่อนไปอย่างไร และเครื่องหมาย % ทำให้ตัวเลขอยู่ในช่วง ตัวอักษรจึงวนจาก Z กลับไป A'),
    tryAtHome: c('On paper, change the 5 in y+(x-1)*5 - 1 to 4 and write the first two lines. Which letters come out now? Ask someone at home to check them with you.',
      'บนกระดาษ ลองเปลี่ยนเลข 5 ใน y+(x-1)*5 - 1 เป็น 4 แล้วเขียนสองบรรทัดแรก ตอนนี้ได้ตัวอักษรอะไรบ้าง? ชวนคนที่บ้านช่วยตรวจด้วยกัน'),
  },
  notePrompt: c('Which part of line 12 was easiest to get wrong, and how will you check it next time?', 'ส่วนไหนของบรรทัด 12 ที่พลาดง่ายที่สุด และครั้งหน้า{learner}จะตรวจอย่างไร?'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  // Three decl steps (lines 2, 3 and 4): one narration.decl would replace all three, so lineNotes carry the detail.
  narration: {},
  // No note on lines 10, 12 or 13: a line note is added to EVERY step of its line, and those run in every round of the
  // inner loop. Lines 2-4 and 7 run once; line 15 once for each y.
  lineNotes: {
    2: c('ch_count is made outside main, so C sets it to 0 before main starts.', 'กล่อง ch_count ถูกสร้างไว้นอก main ภาษา C จึงตั้งค่าเป็น 0 ก่อน main เริ่มทำงาน'),
    3: c('ch holds the letter A and never changes.', 'กล่อง ch เก็บตัวอักษร A และไม่เปลี่ยนเลย'),
    // The trace records ch_print as the char 0 here: its box shows no letter until line 12.
    4: c('C sets ch_print to 0 before main starts. 0 is not a letter: line 12 puts the first letter in.', 'ภาษา C ตั้งค่า ch_print เป็น 0 ก่อน main เริ่มทำงาน ค่า 0 ไม่ใช่ตัวอักษร บรรทัด 12 จึงเป็นบรรทัดที่ใส่ตัวอักษรตัวแรก'),
    7: c('ch_count is never used again: this line changes nothing that is printed.', 'ไม่มีบรรทัดไหนใช้ ch_count อีก บรรทัดนี้จึงไม่ได้เปลี่ยนสิ่งที่พิมพ์ออกมาเลย'),
    15: c('This is after the inner loop, so it runs once for each y and starts a new line.', 'บรรทัดนี้อยู่หลังลูปใน จึงทำงานครั้งเดียวต่อ y หนึ่งค่า และขึ้นบรรทัดใหม่'),
  },
  // Each is a printed line (edges trimmed) of a misreading compiled with MSVC 19.51 (scratch variants, not shipped):
  //   no %26 -> line 2 'B  G  L  Q  V  [' (its line 1 equals the true line 1, so only line 2 is forbidden); the two for
  //   lines swapped -> six lines of five letters, the first 'A  B  C  D  E'.
  //   Not forbidden: ((y+x-1)*5 - 1) prints the true line 5 first, and dropping the - 1 prints the true lines 2-5 first:
  //   the first line of each is a real line.
  forbidden: ['B  G  L  Q  V  [', 'A  B  C  D  E'],
  starter: serializeWorksheet(emptyWorksheet(q5Table)),
  trace: () => import('../traces/posn-2566m-q5.trace.json').then(module => module.default as CompiledTrace),
};

// ---- Question 4 --------------------------------------------------------------------------------------------------
// Page 5, question 4 (3 points for 4.1-4.3 together). The paper is set in a monospaced font, so the indentation is
// copied exactly as printed (measured on the page image): 4 / 7 / 11 / 4 / 4 / 4 / 8 / 11 / 4 / 2 spaces. Must equal
// exams/posn-2566m-q4.display.txt (test). The answers are sets (E16): A = the letters line 6 prints, B = line 11's.
// Evidence: MSVC 19.51, 146 steps, stdout "H K N Q T W Z \nG L Q V " (no new line at the end).
// The Thai original (2566 posncom66.pdf, page 5) has the same code with other indents; the Thai prompt quotes its words,
// and its third part reads (A ∩ B) ∪ B where this paper has (B ∩ A) ∪ B: the same set.
// Rows (E15 + E3): the two for loops take turns (line 4, then line 9), one row for each pass where the if is true:
// line 5 for x = 6, 9 … 24 (7 rows), then line 10 for x = 5, 10, 15, 20 (4 rows). x is the checked x; the 'out'
// columns hold the letter each row prints, so the paper replay never prints a letter the paper lacks. No quiz stop:
// the only value a row writes is the loop's own x++.
const q4Table: TraceTable = {
  round: { line: 4, hl: 'x<25', var: 'x' },
  then: [{ line: 9, hl: 'x<25', var: 'x' }],
  rowsWhen: [{ line: 5, hl: '(x%3)==0' }, { line: 10, hl: '(x%5)==0' }],
  columns: [
    { id: 'x', var: 'x', line: 5, code: 'x', at: 'start', guide: '' },
    { id: 'a', var: '', line: 6, code: 'printf("%c ",\'B\'+x);', at: 'out', loops: [0], guide: "'B'+x" },
    // No faint formula: row 2 is the first loop's, where this column stays blank.
    { id: 'b', var: '', line: 11, code: 'printf("%c ",\'B\'+x);', at: 'out', loops: [1], guide: '' },
  ],
  // 11 rows; spare rows so a (wrong) extra row pauses the replay as "extra".
  example: 1, startRows: 3, maxRows: 16,
};

export const posn2566mq4: TraceLesson = {
  format: 'trace', id: 'posn-2566m-q4', module: 'posn-loops', order: 11, time: 20,
  title: c('POSN 2566 midterm (unofficial translation) · Question 4: sets of printed letters', 'สอวน. 2566 สอบกลางค่าย (ฉบับแปลไม่เป็นทางการ) ข้อ 4: เซตของตัวอักษรที่พิมพ์'),
  paper: theory2566m, number: 4, points: 3,
  // EN = this paper's own words; TH = the Thai original's words (not our translation).
  prompt: c('If set A represents characters printed from line 6, and set B represents characters printed from line 11. Find:',
    'ถ้าหาก A คือเซตของสมาชิกของผลลัพธ์ที่พิมพ์ในบรรทัดที่ 6 และ B คือเซตของผลลัพธ์ของสมาชิกที่พิมพ์ในบรรทัดที่ 11 จงหาค่าของ'),
  citation: c('theory2566m-unofficial.pdf · page 5 · question 4', 'theory2566m-unofficial.pdf · หน้า 5 · ข้อ 4'),
  source: c(
    'Question 4 from an unofficial English translation of the POSN Bangkok-centre camp 1 midterm, academic year 2023 (theory2566m-unofficial.pdf, page 5). It is not an official POSN paper. The Thai prompt is the Thai original’s own words (2566 posncom66.pdf, page 5), whose third part reads (A ∩ B) ∪ B, the same set. The code is shown as printed. The answer and every replayed value come from this C program compiled with Microsoft C 19.51; the hints, working space and replay are our practice aids.',
    'โจทย์ข้อ 4 จากข้อสอบกลางค่าย 1 ศูนย์ สอวน. กรุงเทพฯ ปีการศึกษา 2566 ฉบับแปลภาษาอังกฤษที่ไม่เป็นทางการ (theory2566m-unofficial.pdf หน้า 5) ฉบับนี้ไม่ใช่ข้อสอบทางการของ สอวน. โจทย์ภาษาไทยใช้ถ้อยคำของต้นฉบับภาษาไทย (2566 posncom66.pdf หน้า 5) ซึ่งเขียนส่วนที่สามเป็น (A ∩ B) ∪ B ได้เซตเดียวกัน โค้ดแสดงตามต้นฉบับ คำตอบและทุกค่าในรีเพลย์มาจากการคอมไพล์โปรแกรม C นี้ด้วย Microsoft C 19.51 ส่วนคำใบ้ พื้นที่ทด และรีเพลย์เป็นตัวช่วยฝึกที่เราทำขึ้น',
  ),
  code: [
    '#include <stdio.h>',
    'char ch = \'A\';',
    'int main(void) {',
    '    for(int x = 4; x<25; x++){',
    '       if((x%3)==0)',
    '           printf("%c ",\'B\'+x);',
    '    }',
    '    printf("\\n");',
    '    for(int x = 3; x<25; x++){',
    '        if((x%5)==0)',
    '           printf("%c ",\'B\'+x);',
    '    }',
    '  return 0;',
    '}',
  ].join('\n'),
  spacing: 'edges-free', answerInput: 'text',
  // The paper's parts, as printed (4.2 uses an en dash).
  answer: {
    kind: 'sets',
    sets: [{ name: 'A', line: 6 }, { name: 'B', line: 11 }],
    parts: [{ label: '4.1', expr: 'A ∩ B' }, { label: '4.2', expr: 'B – A' }, { label: '4.3', expr: '(B ∩ A) ∪ B' }],
  },
  table: q4Table,
  // The loops hold the rows (table.round and table.then); each row check is an if whose then-line prints.
  conditions: [
    { line: 5, hl: '(x%3)==0', role: 'if', then: 6 },
    { line: 10, hl: '(x%5)==0', role: 'if', then: 11 },
  ],
  quiz: [],
  hints: [
    { ...c('Line 6 runs only when line 5 is true, that is when x divides by 3, and it prints the character \'B\'+x: \'B\'+1 is \'C\', so \'B\'+6 is \'H\'. Line 11 does the same for the x that line 10 lets through, when x divides by 5. List the letters each line prints: those are the sets A and B, each letter written once.',
      'บรรทัด 6 ทำงานเฉพาะเมื่อบรรทัด 5 เป็นจริง คือเมื่อ x หารด้วย 3 ลงตัว และพิมพ์ตัวอักษร \'B\'+x โดย \'B\'+1 คือ \'C\' ดังนั้น \'B\'+6 คือ \'H\'\nบรรทัด 11 ทำแบบเดียวกันกับ x ที่บรรทัด 10 ปล่อยผ่าน คือเมื่อ x หารด้วย 5 ลงตัว\n{learner}ลองเขียนตัวอักษรที่แต่ละบรรทัดพิมพ์ นั่นคือเซต A และ B โดยเขียนแต่ละตัวครั้งเดียว'),
      math: [
        c('Line 6 prints \'B\' + x when x%3 == 0, for x = 4 … 24.',
          'บรรทัด 6 พิมพ์ \'B\' + x เมื่อ x%3 == 0 สำหรับ x = 4 … 24'),
        c('\'B\' + x is the letter x places after B: \'B\' + 1 = \'C\'.',
          '\'B\' + x คือตัวอักษรที่ถัดจาก B ไป x ตัว: \'B\' + 1 = \'C\''),
        c('A ∩ B: in both sets. B – A: in B but not in A. X ∪ Y: in either one.',
          'A ∩ B: อยู่ในทั้งสองเซต ส่วน B – A: อยู่ใน B แต่ไม่อยู่ใน A และ X ∪ Y: อยู่ในเซตใดเซตหนึ่ง'),
      ] },
    { ...c('The first loop starts at x = 4 and the second at x = 3, and both stop before 25, so the last x is 24. A ∩ B keeps the letters that are in both sets, B – A keeps the letters of B that are not in A, and (B ∩ A) ∪ B joins B ∩ A to B: look at what B ∩ A can add to B.',
      'ลูปแรกเริ่มที่ x = 4 ลูปที่สองเริ่มที่ x = 3 และทั้งสองลูปหยุดก่อน 25 ค่าสุดท้ายของ x จึงเป็น 24\nส่วน A ∩ B เก็บตัวอักษรที่อยู่ในทั้งสองเซต B – A เก็บตัวอักษรของ B ที่ไม่อยู่ใน A และ (B ∩ A) ∪ B รวม B ∩ A เข้ากับ B\nลองดูว่า B ∩ A เพิ่มอะไรให้ B ได้บ้าง'),
      math: [
        c('Line 6: x = 6, 9, …, 24 → A = {setA}',
          'บรรทัด 6: x = 6, 9, …, 24 จึงได้ A = {setA}'),
        c('Line 11: x = 5, 10, 15, 20 → B = {setB}',
          'บรรทัด 11: x = 5, 10, 15, 20 จึงได้ B = {setB}'),
        // Each part's label is prose: a list item that starts "4.1" reads as "3. 4.1" (Relief's 11:42 P3).
        c('Part 4.1: A ∩ B = {part1}',
          'ข้อ 4.1: A ∩ B = {part1}'),
        c('Part 4.2: B – A = {part2}',
          'ข้อ 4.2: B – A = {part2}'),
        c('Part 4.3: (B ∩ A) ∪ B = B = {part3}',
          'ข้อ 4.3: (B ∩ A) ∪ B = B = {part3}'),
      ] },
  ],
  // The x lists are pinned to the trace in lessons.test.ts.
  worked: c(
    'Line 6 prints \'B\'+x for x = 6, 9, 12, 15, 18, 21 and 24, and line 11 for x = 5, 10, 15 and 20, so A = {setA} and B = {setB}. Only x = 15 is in both lists, so 4.1: A ∩ B = {part1}, and 4.2: B – A = {part2}. 4.3: B ∩ A is already inside B, so (B ∩ A) ∪ B = B = {part3}. The char ch on line 2 is never used.',
    'บรรทัด 6 พิมพ์ \'B\'+x เมื่อ x = 6, 9, 12, 15, 18, 21 และ 24 ส่วนบรรทัด 11 พิมพ์เมื่อ x = 5, 10, 15 และ 20 ดังนั้น A = {setA} และ B = {setB} มีแค่ x = 15 ที่อยู่ในทั้งสองรายการ ข้อ 4.1: A ∩ B = {part1} และข้อ 4.2: B – A = {part2} ข้อ 4.3: B ∩ A อยู่ใน B อยู่แล้ว (B ∩ A) ∪ B จึงเท่ากับ B = {part3} ส่วนตัวแปร ch ในบรรทัด 2 ไม่ได้ถูกใช้เลย',
  ),
  habits: [
    c('char ch = \'A\'; on line 2 makes a variable the program never uses: on a paper, an unused line can be a distractor.',
      'char ch = \'A\'; ในบรรทัด 2 สร้างตัวแปรที่โปรแกรมไม่ได้ใช้เลย ในข้อสอบ บรรทัดที่ไม่ได้ใช้อาจเป็นตัวหลอก'),
    c('\'B\'+x adds x to the code of \'B\': \'B\'+1 is \'C\' and \'B\'+6 is \'H\'. %c prints that character.',
      '\'B\'+x คือการบวก x เข้ากับรหัสของ \'B\' เช่น \'B\'+1 คือ \'C\' และ \'B\'+6 คือ \'H\' แล้ว %c ก็พิมพ์ตัวอักขระนั้น'),
    c('Each for on lines 4 and 9 makes its own x, for that loop alone: the second loop starts a new x at 3.',
      'ลูป for ในบรรทัด 4 และ 9 ต่างก็สร้าง x ของตัวเองไว้ใช้เฉพาะในลูปนั้น ลูปที่สองจึงเริ่ม x ตัวใหม่ที่ 3'),
    c('A set keeps each element once and has no order: {Q, G} and {G, Q} are the same set.',
      'เซตเก็บสมาชิกแต่ละตัวครั้งเดียวและไม่มีลำดับ {Q, G} กับ {G, Q} จึงเป็นเซตเดียวกัน'),
    c('B – A keeps what is in B but not in A. (B ∩ A) ∪ B is always B, because B ∩ A is part of B.',
      'B – A เก็บสมาชิกที่อยู่ใน B แต่ไม่อยู่ใน A ส่วน (B ∩ A) ∪ B เท่ากับ B เสมอ เพราะ B ∩ A เป็นส่วนหนึ่งของ B'),
  ],
  recap: {
    did: c('You answered a camp 1 midterm question about sets by hand, then checked every printed letter against the computer’s recorded trace.',
      'ตอบโจทย์ข้อสอบกลางค่าย 1 เรื่องเซตด้วยมือ แล้วตรวจตัวอักษรทุกตัวที่พิมพ์กับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('Line 6 printed A = {setA}, and line 11 printed B = {setB}. Only the letter for x = 15 is in both.',
      'บรรทัด 6 พิมพ์ A = {setA} และบรรทัด 11 พิมพ์ B = {setB} มีแค่ตัวอักษรของ x = 15 ที่อยู่ในทั้งสองเซต'),
    bigIdea: c('Turn printed output into sets: each letter once, in any order. Then ∩, – and ∪ work on the letters, not on the lines.',
      'เปลี่ยนสิ่งที่พิมพ์ออกมาให้เป็นเซต: ตัวอักษรแต่ละตัวครั้งเดียว เรียงลำดับอย่างไรก็ได้ จากนั้น ∩ – และ ∪ จึงทำงานกับตัวอักษร ไม่ใช่กับบรรทัด'),
    tryAtHome: c('On paper, change (x%5) on line 10 to (x%4) and find A ∩ B again. Ask someone at home to check your sets with you.',
      'บนกระดาษ ลองเปลี่ยน (x%5) ในบรรทัด 10 เป็น (x%4) แล้วหา A ∩ B ใหม่ ชวนคนที่บ้านช่วยตรวจเซตด้วยกัน'),
  },
  // Shown before any try, so it never states a part's set (Relief's 22:29 P3: it said (B ∩ A) ∪ B is B).
  notePrompt: c('Which part could you answer from the sets you already had, without listing letters again, and why?',
    'ข้อย่อยไหนที่{learner}ตอบได้จากเซตที่หามาแล้ว โดยไม่ต้องไล่ตัวอักษรใหม่ และเพราะอะไร? ลองจดไว้'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  narration: {
    // The only decl step is line 2 (each for's int x is an init step).
    decl: c('Line 2: char ch = \'A\'; makes a box ch that holds \'A\' before main starts. The program never uses it.',
      'บรรทัด 2: char ch = \'A\'; สร้างกล่อง ch ที่มีค่า \'A\' ก่อน main เริ่มทำงาน โปรแกรมไม่ได้ใช้กล่องนี้เลย'),
  },
  lineNotes: {
    // Thai notes start with a word: a leading symbol would run into the line number before it.
    6: c('A letter and a space: this letter belongs to set A.', 'ตัวอักษรหนึ่งตัวกับช่องว่าง ตัวอักษรนี้อยู่ในเซต A'),
    8: c('A new line between the two sets of letters.', 'ขึ้นบรรทัดใหม่ระหว่างตัวอักษรสองชุด'),
    11: c('A letter and a space: this letter belongs to set B.', 'ตัวอักษรหนึ่งตัวกับช่องว่าง ตัวอักษรนี้อยู่ในเซต B'),
  },
  // Each is a part's set under a misreading compiled with MSVC 19.51 (scratch variants, not shipped): 'B'+x read as
  // 'A'+x -> {P}, {F, K, U}, {F, K, P, U}; x<=25 -> {G, L, V, [}, {G, L, Q, V, [}; line 10 read as (x%3)==0 -> {E},
  // {E, H, K, N, Q, T, W, Z} (its A ∩ B is A itself, a true fact the worked answer states, so it is not listed). Both
  // loops from 4 changes no part.
  forbidden: ['{P}', '{F, K, U}', '{F, K, P, U}', '{G, L, V, [}', '{G, L, Q, V, [}', '{E}', '{E, H, K, N, Q, T, W, Z}'],
  starter: serializeWorksheet(emptyWorksheet(q4Table)),
  trace: () => import('../traces/posn-2566m-q4.trace.json').then(module => module.default as CompiledTrace),
};

// ---- Question 1 --------------------------------------------------------------------------------------------------
// Page 2, question 1 (5 points). The paper is set in a monospaced font: indents 4 / 4 / 7 / 11 / 11 / 19 / 15 / 7 / 7 /
// 4 / 4 / 7 / 11 / 11 / 19 / 15 / 7 / 7 / 4 / 2 spaces for lines 3-22, as its text layer types them. The paper draws
// Section A round lines 3-12 and Section B round lines 13-21. The Thai original (2566 posncom66.pdf, page 2) has the
// same code and names the matrices by line instead: what line 9 prints is A, what line 18 prints is B; the Thai prompt
// quotes it. Must equal exams/posn-2566m-q1.display.txt (test). The compiled copy adds (void)&x; (void)&y; (x and y are
// never used: warning C4101), which changes nothing. The answer is the product of the two printed grids (E20).
// Evidence: MSVC 19.51, 206 steps, stdout "1 2 3 4 \n2 3 4 5 \n3 4 5 6 \n4 5 6 7 \n0 1 2 3 \n1 2 3 4 \n2 3 4 5 \n3 4 5 0 \n".
// Rows (E15): the passes of section A's inner for (line 5), then section B's (line 14), one printed number each:
// 16 + 16. Each section's 'out' column (E16) holds the number its line prints, so a wrong or blank one stops the paper
// replay before it prints. No quiz: inside hint 1 the only new step is m = a+b.
const q1Table: TraceTable = {
  round: { line: 5, hl: 'b<5', var: 'b' },
  then: [{ line: 14, hl: 'b<5', var: 'b' }],
  columns: [
    { id: 'a', var: 'a', line: 4, code: 'a', at: 'start', guide: '' },
    { id: 'b', var: 'b', line: 5, code: 'b', at: 'start', guide: '' },
    { id: 'mA', var: '', line: 9, code: 'printf("%d ",m);', at: 'out', loops: [0], guide: '' },
    { id: 'mB', var: '', line: 18, code: 'printf("%d ",m);', at: 'out', loops: [1], guide: '' },
  ],
  // 32 rows; spare rows so a (wrong) extra row pauses the replay as "extra".
  example: 1, startRows: 4, maxRows: 40,
};

export const posn2566mq1: TraceLesson = {
  format: 'trace', id: 'posn-2566m-q1', module: 'posn-nested-loops', order: 35, time: 30,
  title: c('POSN 2566 midterm (unofficial translation) · Question 1: the product of the printed matrices', 'สอวน. 2566 สอบกลางค่าย (ฉบับแปลไม่เป็นทางการ) ข้อ 1: ผลคูณของเมทริกซ์ที่พิมพ์ออกมา'),
  paper: theory2566m, number: 1, points: 5,
  // EN = this paper's own words (its grammar kept), with our note on where its sections are, since the player draws no
  // boxes round the code; TH = the Thai original's words (not our translation), which name the lines instead.
  prompt: c('Let code from Section A and B represents matrices A and B respectively. Find the matrix product AB. (The paper marks Section A as lines 3–12 and Section B as lines 13–21.)',
    'ถ้าหากผลลัพธ์การพิมพ์ของบรรทัดที่ 9 คือ เมทริกซ์ A และผลลัพธ์จากการพิมพ์ของบรรทัดที่ 18 คือ เมทริกซ์ B จงเขียนค่าของการคูณกันของเมทริกซ์ A × B'),
  citation: c('theory2566m-unofficial.pdf · page 2 · question 1', 'theory2566m-unofficial.pdf · หน้า 2 · ข้อ 1'),
  source: c(
    'Question 1 from an unofficial English translation of the POSN Bangkok-centre camp 1 midterm, academic year 2023 (theory2566m-unofficial.pdf, page 2). It is not an official POSN paper. The Thai prompt is the Thai original’s own words (2566 posncom66.pdf, page 2), which has the same code. The code is shown as printed; the compiled copy adds (void)&x; (void)&y; because x and y are never used, which changes nothing. The answer and every replayed value come from this C program compiled with Microsoft C 19.51; the hints, working space and replay are our practice aids.',
    'โจทย์ข้อ 1 จากข้อสอบกลางค่าย 1 ศูนย์ สอวน. กรุงเทพฯ ปีการศึกษา 2566 ฉบับแปลภาษาอังกฤษที่ไม่เป็นทางการ (theory2566m-unofficial.pdf หน้า 2) ฉบับนี้ไม่ใช่ข้อสอบทางการของ สอวน. โจทย์ภาษาไทยใช้ถ้อยคำของต้นฉบับภาษาไทย (2566 posncom66.pdf หน้า 2) ซึ่งมีโค้ดเหมือนกัน โค้ดแสดงตามต้นฉบับ ส่วนโปรแกรมที่คอมไพล์เพิ่ม (void)&x; (void)&y; เพราะ x และ y ไม่ได้ถูกใช้เลย ซึ่งไม่ทำให้ผลเปลี่ยน คำตอบและทุกค่าในรีเพลย์มาจากการคอมไพล์โปรแกรม C นี้ด้วย Microsoft C 19.51 ส่วนคำใบ้ พื้นที่ทด และรีเพลย์เป็นตัวช่วยฝึกที่เราทำขึ้น',
  ),
  code: [
    '#include <stdio.h>',
    'int main(void) {',
    '    int a,b,x,y,m;',
    '    for(a=0; a<4; a++){',
    '       for(b=1; b<5; b++){',
    '           m = a+b;',
    '           if (m > 9)',
    '                   m = 0;',
    '               printf("%d ",m);',
    '       }',
    '       printf("\\n");',
    '    }',
    '    for(a=-1; a<3; a++){',
    '       for(b=1; b<5; b++){',
    '           m = a+b;',
    '           if (m > 5)',
    '                   m = 0;',
    '               printf("%d ",m);',
    '       }',
    '       printf("\\n");',
    '    }',
    '  return 0;',
    '}',
  ].join('\n'),
  // Every cell of A and B is at least 0, so AB is too: a number pad.
  spacing: 'edges-free', answerInput: 'numeric',
  answer: { kind: 'product', left: { line: 9, name: 'A' }, right: { line: 18, name: 'B' }, name: c('AB', 'A × B') },
  table: q1Table,
  // The table's loops are the inner fors (lines 5 and 14); the outer fors on lines 4 and 13 are loops of their own.
  conditions: [
    { line: 4, hl: 'a<4', role: 'loop' }, { line: 13, hl: 'a<3', role: 'loop' },
    { line: 7, hl: 'm > 9', role: 'if', then: 8 }, { line: 16, hl: 'm > 5', role: 'if', then: 17 },
  ],
  copy: {
    // The default E15 rule for a column of one loop is kept (Relief's 00:23 P3).
    workingHelp: c('Optional, like the spare space on the paper. One row for each pass of the inner loops: section A’s (line 5), then section B’s (line 14). Write a and b as the pass starts, then the number its printf prints. A column marked for one loop is filled only in that loop’s rows; leave it blank in the others.',
      'ไม่บังคับ เหมือนพื้นที่ว่างในกระดาษข้อสอบ เขียนหนึ่งแถวต่อการวนหนึ่งครั้งของลูปใน: ของส่วน A (บรรทัด 5) แล้วต่อด้วยของส่วน B (บรรทัด 14) เขียนค่า a และ b ตอนเริ่มการวน แล้วตามด้วยตัวเลขที่ printf พิมพ์ คอลัมน์ที่ระบุลูปไว้ให้เขียนเฉพาะในแถวของลูปนั้น ส่วนแถวอื่นเว้นว่างไว้'),
    workingCaption: c('Working space: one row for each number lines 9 and 18 print', 'พื้นที่ทด: หนึ่งแถวต่อตัวเลขหนึ่งตัวที่บรรทัด 9 และ 18 พิมพ์'),
  },
  quiz: [],
  hints: [
    { ...c('Section A (lines 3–12) runs a = 0 to 3 and, for each a, b = 1 to 4, printing m = a+b; line 7 is never true, since a+b is at most 7. Section B (lines 13–21) runs a = -1 to 2 the same way, and line 16 makes m 0 when a+b is more than 5. Each printf("\\n") ends one row, so A and B are 4 rows of 4 numbers.',
      'ส่วน A (บรรทัด 3–12) วน a = 0 ถึง 3 และสำหรับ a แต่ละค่า วน b = 1 ถึง 4 แล้วพิมพ์ m = a+b โดยบรรทัด 7 ไม่เคยเป็นจริง เพราะ a+b มากที่สุดคือ 7\nส่วน B (บรรทัด 13–21) วน a = -1 ถึง 2 แบบเดียวกัน และบรรทัด 16 ทำให้ m เป็น 0 เมื่อ a+b มากกว่า 5\nคำสั่ง printf("\\n") แต่ละครั้งจบหนึ่งแถว A และ B จึงมี 4 แถว แถวละ 4 ตัวเลข'),
      math: [
        c('Section A: a = 0 … 3 make the rows and b = 1 … 4 the columns, each cell m = a+b (line 7 is never true: a+b ≤ 7).',
          'ส่วน A: a = 0 … 3 เป็นแถว และ b = 1 … 4 เป็นหลัก แต่ละช่องคือ m = a+b (บรรทัด 7 ไม่เคยเป็นจริง เพราะ a+b ≤ 7)'),
        c('Section B: a = −1 … 2 and b = 1 … 4 the same way, but line 16 makes m 0 when a+b > 5.',
          'ส่วน B: a = −1 … 2 และ b = 1 … 4 แบบเดียวกัน แต่บรรทัด 16 ทำให้ m เป็น 0 เมื่อ a+b > 5'),
        c('Each cell of AB is one row of A times one column of B, number by number, with the four products added.',
          'แต่ละช่องของ A × B คือแถวหนึ่งของ A คูณกับหลักหนึ่งของ B ทีละตัว แล้วบวกผลคูณทั้งสี่'),
      ] },
    { ...c('Each cell of AB takes one row of A and one column of B: multiply them number by number and add the four products. Row 1, column 1 uses A’s first row and B’s first column. Work through AB row by row, and write each cell down before the next.',
      '{learner}ลองหาสมาชิกแต่ละตัวของ A × B จากแถวหนึ่งของ A กับหลักหนึ่งของ B โดยคูณทีละคู่แล้วบวกผลคูณทั้งสี่\nสมาชิกแถวที่ 1 หลักที่ 1 ใช้แถวแรกของ A กับหลักแรกของ B\nทำทีละแถว และจดแต่ละช่องไว้ก่อนทำช่องถัดไป'),
      math: [
        c('A, row by row: 1 2 3 4 / 2 3 4 5 / 3 4 5 6 / 4 5 6 7.',
          'A ทีละแถว: 1 2 3 4 / 2 3 4 5 / 3 4 5 6 / 4 5 6 7'),
        c('B, row by row: 0 1 2 3 / 1 2 3 4 / 2 3 4 5 / 3 4 5 0. Its last cell is 0, since 2 + 4 = 6 > 5.',
          'B ทีละแถว: 0 1 2 3 / 1 2 3 4 / 2 3 4 5 / 3 4 5 0 ช่องสุดท้ายเป็น 0 เพราะ 2 + 4 = 6 > 5'),
        c('Row 1 of AB: (1 × 0) + (2 × 1) + (3 × 2) + (4 × 3) = 20, (1 × 1) + (2 × 2) + (3 × 3) + (4 × 4) = 30, (1 × 2) + (2 × 3) + (3 × 4) + (4 × 5) = 40, (1 × 3) + (2 × 4) + (3 × 5) + (4 × 0) = 26.',
          'แถวที่ 1 ของ A × B: (1 × 0) + (2 × 1) + (3 × 2) + (4 × 3) = 20, (1 × 1) + (2 × 2) + (3 × 3) + (4 × 4) = 30, (1 × 2) + (2 × 3) + (3 × 4) + (4 × 5) = 40, (1 × 3) + (2 × 4) + (3 × 5) + (4 × 0) = 26'),
        c('Each next row of A is the row before + 1 in every cell, so each next row of AB adds B’s column sums: 0 + 1 + 2 + 3 = 6, 1 + 2 + 3 + 4 = 10, 2 + 3 + 4 + 5 = 14, 3 + 4 + 5 + 0 = 12.',
          'แถวถัดไปของ A คือแถวก่อนหน้าบวก 1 ทุกช่อง แถวถัดไปของ A × B จึงบวกผลรวมแต่ละหลักของ B: 0 + 1 + 2 + 3 = 6, 1 + 2 + 3 + 4 = 10, 2 + 3 + 4 + 5 = 14, 3 + 4 + 5 + 0 = 12'),
        c('Row 2: 20 + 6 = 26, 30 + 10 = 40, 40 + 14 = 54, 26 + 12 = 38; rows 3 and 4 add the same again.',
          'แถวที่ 2: 20 + 6 = 26, 30 + 10 = 40, 40 + 14 = 54, 26 + 12 = 38 และแถวที่ 3 กับ 4 บวกแบบเดียวกันอีก'),
        c('AB, row by row: {row1} / {row2} / {row3} / {row4}.',
          'A × B ทีละแถว: {row1} / {row2} / {row3} / {row4}'),
      ] },
  ],
  // The rows and cells typed here are pinned to the trace in lessons.test.ts; {row1} … {row4} are E20's product rows.
  worked: c(
    'Section A prints A: a = 0 to 3 make its rows and b = 1 to 4 its columns, each cell m = a+b (line 7 is never true: a+b is at most 7). Section B prints B the same way from a = -1, and line 16 makes its last cell 0, since 2+4 is more than 5. Each cell of AB is one row of A times one column of B, number by number, added up: row 1, column 1 is 1×0 + 2×1 + 3×2 + 4×3 = 20, and row 1, column 4 is 1×3 + 2×4 + 3×5 + 4×0 = 26. The four rows of AB are {row1}; {row2}; {row3}; and {row4}.',
    'ส่วน A พิมพ์เมทริกซ์ A: a = 0 ถึง 3 เป็นแถว และ b = 1 ถึง 4 เป็นหลัก สมาชิกแต่ละตัวคือ m = a+b (บรรทัด 7 ไม่เคยเป็นจริง เพราะ a+b มากที่สุดคือ 7) ส่วน B พิมพ์เมทริกซ์ B แบบเดียวกันโดยเริ่มที่ a = -1 และบรรทัด 16 ทำให้สมาชิกตัวสุดท้ายเป็น 0 เพราะ 2+4 มากกว่า 5 สมาชิกแต่ละตัวของ A × B คือแถวหนึ่งของ A คูณกับหลักหนึ่งของ B ทีละคู่แล้วบวกกัน: แถวที่ 1 หลักที่ 1 คือ 1×0 + 2×1 + 3×2 + 4×3 = 20 และแถวที่ 1 หลักที่ 4 คือ 1×3 + 2×4 + 3×5 + 4×0 = 26 แถวทั้งสี่ของ A × B คือ {row1}; {row2}; {row3}; และ {row4}',
  ),
  habits: [
    c('A matrix printed by nested loops: the outer loop makes the rows, the inner loop the columns, and printf("\\n") ends each row.',
      'เมทริกซ์ที่พิมพ์ด้วยลูปซ้อน: ลูปนอกสร้างแถว ลูปในสร้างหลัก และ printf("\\n") จบแต่ละแถว'),
    c('Check an if against the values it can meet: a+b is at most 7 in section A, so m > 9 is never true there.',
      'ตรวจเงื่อนไข if กับค่าที่เป็นไปได้จริง: ในส่วน A ค่า a+b มากที่สุดคือ 7 เงื่อนไข m > 9 จึงไม่เคยเป็นจริง'),
    c('AB multiplies rows of A by columns of B. BA is another matrix: keep the order the question asks for.',
      'A × B คือการคูณแถวของ A กับหลักของ B ส่วน B × A เป็นคนละเมทริกซ์ ให้คูณตามลำดับที่โจทย์ถาม'),
    c('A 4 × 4 product has 16 cells: work cell by cell and write each down before the next.', 'ผลคูณขนาด 4 × 4 มี 16 ช่อง ให้หาทีละช่องและจดไว้ก่อนทำช่องถัดไป'),
  ],
  recap: {
    did: c('You traced two nested loops that each print one 4 × 4 matrix, then multiplied the two, checking every printed number against the computer’s recorded trace.',
      'ไล่ลูปซ้อนสองชุดที่แต่ละชุดพิมพ์เมทริกซ์ขนาด 4 × 4 แล้วคูณเมทริกซ์ทั้งสอง โดยตรวจตัวเลขทุกตัวที่พิมพ์กับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('Only one number was changed on the way: line 16 made B’s last cell 0. AB came out with the rows {row1}; {row2}; {row3}; and {row4}.',
      'มีตัวเลขถูกเปลี่ยนเพียงตัวเดียวระหว่างทาง คือบรรทัด 16 ทำให้สมาชิกตัวสุดท้ายของ B เป็น 0 ผลคูณ A × B จึงมีแถวเป็น {row1}; {row2}; {row3}; และ {row4}'),
    bigIdea: c('Trace the matrices first, then multiply with care: one row of the left matrix times one column of the right one, number by number.',
      'ไล่หาเมทริกซ์ให้ได้ก่อน แล้วคูณอย่างระวัง: แถวของเมทริกซ์ซ้ายคูณกับหลักของเมทริกซ์ขวาทีละคู่'),
    tryAtHome: c('On paper, work out BA as well and compare it with AB. Ask someone at home to check it with you.', 'บนกระดาษ ลองหา B × A ด้วยแล้วเทียบกับ A × B ชวนคนที่บ้านช่วยตรวจด้วยกัน'),
  },
  notePrompt: c('Which cells of AB were easiest to get wrong, and how did you check them?', '{learner}คิดว่าสมาชิกช่องไหนของ A × B พลาดง่ายที่สุด และตรวจอย่างไร? ลองจดไว้'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  narration: {
    // The only decl step is line 3.
    decl: c('Line 3: int a,b,x,y,m; makes five boxes inside main, all still empty; x and y are never used.', 'บรรทัด 3: int a,b,x,y,m; สร้างกล่อง 5 กล่องใน main ยังไม่มีค่าทั้งหมด ส่วน x และ y ไม่ได้ถูกใช้เลย'),
  },
  lineNotes: {
    // Thai notes start with a word: a leading symbol or code would run into the line or the sentence before it.
    17: c('Only a = 2 with b = 4 gets here (2+4 is more than 5), so B’s last number is 0.', 'มีเพียง a = 2 กับ b = 4 ที่มาถึงบรรทัดนี้ (2+4 มากกว่า 5) ตัวเลขตัวสุดท้ายของ B จึงเป็น 0'),
  },
  // Each is a row of a wrong product, from MSVC 19.51 builds (scratch, not shipped): BA, the product the other way round
  // (here AB's columns: A and B are both symmetric); AB with line 16 read as m >= 5, which makes all three cells of B
  // that reach 5 or more 0, not just the 6; and AB without line 16, B's last cell left at 6, the likeliest slip
  // (Relief's 00:23 P3).
  // Starting section B at a = 0 leaves B 3 rows, so there is no product to forbid.
  forbidden: ['20 26 32 38', '30 40 50 60', '40 54 68 82', '26 38 50 62', '20 30 20 11', '26 40 29 18', '32 50 38 25', '38 60 47 32',
    '20 30 40 50', '26 40 54 68', '32 50 68 86', '38 60 82 104'],
  starter: serializeWorksheet(emptyWorksheet(q1Table)),
  trace: () => import('../traces/posn-2566m-q1.trace.json').then(module => module.default as CompiledTrace),
};

// ---- Question 2 --------------------------------------------------------------------------------------------------
// Page 3, question 2 (4 points for 2.1 and 2.2 together). The paper is set in a monospaced font: indents 4 / 7 / 10 /
// 10 / 14 / 10 / 7 / 7 / 4 / 2 spaces for lines 4-13, as its text layer types them. The Thai original (2566
// posncom66.pdf, page 3) has the same code; the Thai prompt quotes its words. Must equal
// exams/posn-2566m-q2.display.txt (test). The answers are about the printed grid (E19): 2.1 its determinant, 2.2 the
// sum of its members.
// Evidence: MSVC 19.51, 68 steps, stdout " 0 0 0\n 6 0 0\n 4 5 6\n".
// Rows (E13 bands) = the 9 passes of the inner for (line 5), one printed number each, grouped by y. The 'out' column
// (E16) holds the number line 9 prints, so a wrong or blank one stops the paper replay before it prints.
const q2Table: TraceTable = {
  round: { line: 5, hl: 'x<5', var: 'x' },
  outer: { line: 4, hl: 'y>0', var: 'y' },
  columns: [
    { id: 'y', var: 'y', line: 4, code: 'y', at: 'start', guide: '' },
    { id: 'x', var: 'x', line: 5, code: 'x', at: 'start', guide: '' },
    { id: 'm', var: '', line: 9, code: 'printf(" %d",m);', at: 'out', guard: true, guide: '' },
  ],
  // 9 rows; spare rows so a (wrong) extra row pauses the replay as "extra".
  example: 1, startRows: 4, maxRows: 12,
};

export const posn2566mq2: TraceLesson = {
  format: 'trace', id: 'posn-2566m-q2', module: 'posn-nested-loops', order: 26, time: 20,
  title: c('POSN 2566 midterm (unofficial translation) · Question 2: the printed matrix', 'สอวน. 2566 สอบกลางค่าย (ฉบับแปลไม่เป็นทางการ) ข้อ 2: เมทริกซ์ที่พิมพ์ออกมา'),
  paper: theory2566m, number: 2, points: 4,
  // EN = this paper's own words; TH = the Thai original's words (not our translation), in its spelling (ดีเทอร์มิแนนท์),
  // without the "(Determinant)" printed after it: a Thai page would show that word as code.
  prompt: c('The program outputs a representation of a matrix. 2.1 Find the determinant of this matrix. 2.2 Find the sum of all members in this matrix.',
    'ถ้าหากโปรแกรมต่อไปนี้พิมพ์ผลลัพธ์ออกมาในรูปของเมทริกซ์ ค่าดีเทอร์มิแนนท์ของเมทริกซ์นี้มีค่าเท่ากับ … ผลรวมของสมาชิกทั้งหมดมีค่าเท่ากับ …'),
  citation: c('theory2566m-unofficial.pdf · page 3 · question 2', 'theory2566m-unofficial.pdf · หน้า 3 · ข้อ 2'),
  source: c(
    'Question 2 from an unofficial English translation of the POSN Bangkok-centre camp 1 midterm, academic year 2023 (theory2566m-unofficial.pdf, page 3). It is not an official POSN paper. The Thai prompt is the Thai original’s own words (2566 posncom66.pdf, page 3), which has the same code. The code is shown as printed. The answer and every replayed value come from this C program compiled with Microsoft C 19.51; the hints, working space and replay are our practice aids.',
    'โจทย์ข้อ 2 จากข้อสอบกลางค่าย 1 ศูนย์ สอวน. กรุงเทพฯ ปีการศึกษา 2566 ฉบับแปลภาษาอังกฤษที่ไม่เป็นทางการ (theory2566m-unofficial.pdf หน้า 3) ฉบับนี้ไม่ใช่ข้อสอบทางการของ สอวน. โจทย์ภาษาไทยใช้ถ้อยคำของต้นฉบับภาษาไทย (2566 posncom66.pdf หน้า 3) ซึ่งมีโค้ดเหมือนกัน โค้ดแสดงตามต้นฉบับ คำตอบและทุกค่าในรีเพลย์มาจากการคอมไพล์โปรแกรม C นี้ด้วย Microsoft C 19.51 ส่วนคำใบ้ พื้นที่ทด และรีเพลย์เป็นตัวช่วยฝึกที่เราทำขึ้น',
  ),
  code: [
    '#include <stdio.h>',
    'int x,y,m;',
    'int main(void) {',
    '    for(y=6; y>0;y=y-2){',
    '       for(x=2; x<5;x++){',
    '          m = x+y;',
    '          if((x+y)>6)',
    '              m = m - (x+y);',
    '          printf(" %d",m);',
    '       }',
    '       printf("\\n");',
    '    }',
    '  return 0;',
    '}',
  ].join('\n'),
  spacing: 'edges-free', answerInput: 'text',
  // The paper's parts, as printed.
  answer: { kind: 'grid', parts: [{ label: '2.1', ask: { of: 'det' } }, { label: '2.2', ask: { of: 'sum' } }] },
  table: q2Table,
  // The table's loop is the inner for (line 5); the outer for on line 4 makes the bands.
  conditions: [{ line: 4, hl: 'y>0', role: 'loop' }, { line: 7, hl: '(x+y)>6', role: 'if', then: 8 }],
  copy: {
    workingHelp: c('Optional, like the spare space on the paper. One row for each pass of the loop on line 5, which prints one number: y and x as the pass starts, then the number line 9 prints.',
      'ไม่บังคับ เหมือนพื้นที่ว่างในกระดาษข้อสอบ เขียนหนึ่งแถวต่อการวนหนึ่งครั้งของลูปในบรรทัด 5 ซึ่งพิมพ์ตัวเลขหนึ่งตัว: ค่า y และ x ตอนเริ่มการวน แล้วตามด้วยตัวเลขที่บรรทัด 9 พิมพ์'),
    workingCaption: c('Working space: one row for each pass of the loop on line 5', 'พื้นที่ทด: หนึ่งแถวต่อการวนหนึ่งครั้งของลูปในบรรทัด 5'),
  },
  // Step 13 = line 8 in round 2 (y = 6, x = 3): m = 9 - 9. The free replay stops at step 10 (round 2's check), hint 1 at 16.
  quiz: [{
    at: 13, var: 'm',
    prompt: c('Line 6 made m {before}, and x+y is more than 6, so line 8 runs: m = m - (x+y). What will m be?',
      'บรรทัด 6 ทำให้ m เป็น {before} และ x+y มากกว่า 6 บรรทัด 8 จึงทำงาน: m = m - (x+y) แล้ว m จะเป็นเท่าไร?'),
    why: c('m was just set to x+y, so m - (x+y) is 0: every pass where x+y is more than 6 prints 0.', 'ค่า m เพิ่งถูกกำหนดเป็น x+y ดังนั้น m - (x+y) จึงเป็น 0 ทุกครั้งที่ x+y มากกว่า 6 จะพิมพ์ 0'),
    notYet: c('Not yet. m holds x+y right now: take x+y away from it.', 'ยังไม่ใช่ ตอนนี้ m เก็บค่า x+y อยู่ ลองลบ x+y ออกจากค่านั้น'),
  }],
  hints: [
    { ...c('y takes 6, 4 and 2 (y=y-2 until y>0 is false), and for each y, x takes 2, 3 and 4: three rows of three numbers. Line 6 makes m = x+y, and line 8 takes x+y away again only when x+y is more than 6.',
      'ค่า y เป็น 6, 4 และ 2 (เพราะ y=y-2 จนกว่า y>0 จะเป็นเท็จ) และสำหรับ y แต่ละค่า x เป็น 2, 3 และ 4 จึงได้ 3 แถว แถวละ 3 ตัวเลข\nบรรทัด 6 ทำให้ m = x+y และบรรทัด 8 จะลบ x+y ออกอีกครั้งเฉพาะเมื่อ x+y มากกว่า 6'),
      math: [
        c('Rows: y = 6, 4, 2; columns: x = 2, 3, 4.',
          'แถว: y = 6, 4, 2 และหลัก: x = 2, 3, 4'),
        c('m = x+y, but when x+y > 6, line 8 takes x+y away again.',
          'm = x+y แต่เมื่อ x+y > 6 บรรทัด 8 จะลบ x+y ออกอีกครั้ง'),
        c('A determinant expands along the first row: each number times the 2 × 2 determinant left when its row and column are crossed out, with signs + − +.',
          'ดีเทอร์มิแนนต์กระจายตามแถวแรกได้: แต่ละตัวคูณกับดีเทอร์มิแนนต์ 2 × 2 ที่เหลือเมื่อตัดแถวและหลักของตัวนั้นออก โดยใช้เครื่องหมาย + − + สลับกัน'),
        c('2 × 2: the determinant of rows (p, q) and (r, s) is (p × s) − (q × r).',
          '2 × 2: ดีเทอร์มิแนนต์ของแถว (p, q) และ (r, s) คือ (p × s) − (q × r)'),
        c('The sum adds all nine numbers of the grid.',
          'ผลบวกคือการบวกตัวเลขทั้งเก้าตัวในตาราง'),
      ] },
    { ...c('Write the grid row by row as it is printed. Look at the first row before you expand the determinant; for the sum, add all nine numbers.',
      '{learner}ลองเขียนตารางทีละแถวตามที่พิมพ์ออกมา\nดูแถวแรกให้ดีก่อนกระจายหาดีเทอร์มิแนนต์\nส่วนผลรวมให้บวกตัวเลขทั้ง 9 ตัว'),
      math: [
        c('y = 6: x+y = 8, 9, 10, each > 6, so line 8 makes m = 8 − 8 = 0, 9 − 9 = 0 and 10 − 10 = 0.',
          'y = 6: x+y = 8, 9, 10 มากกว่า 6 ทุกตัว บรรทัด 8 จึงทำให้ m = 8 − 8 = 0, 9 − 9 = 0 และ 10 − 10 = 0'),
        c('y = 4: x = 2 gives 6, not > 6, so m = 6; x = 3 and 4 give 7 − 7 = 0 and 8 − 8 = 0.',
          'y = 4: x = 2 ได้ 6 ซึ่งไม่มากกว่า 6 จึงได้ m = 6 ส่วน x = 3 และ 4 ได้ 7 − 7 = 0 และ 8 − 8 = 0'),
        c('y = 2: x+y = 4, 5, 6, none > 6, so m = 4, 5, 6.',
          'y = 2: x+y = 4, 5, 6 ไม่มีตัวไหนมากกว่า 6 จึงได้ m = 4, 5, 6'),
        c('The grid, row by row: {output}.',
          'ตารางทีละแถว: {output}'),
        c('Part 2.1: along the first row, det = (0 × ((0 × 6) − (0 × 5))) − (0 × ((6 × 6) − (0 × 4))) + (0 × ((6 × 5) − (0 × 4))) = {part1}.',
          'ข้อ 2.1: กระจายตามแถวแรก ดีเทอร์มิแนนต์ = (0 × ((0 × 6) − (0 × 5))) − (0 × ((6 × 6) − (0 × 4))) + (0 × ((6 × 5) − (0 × 4))) = {part1}'),
        c('Part 2.2: sum = 0 + 0 + 0 + 6 + 0 + 0 + 4 + 5 + 6 = {part2}.',
          'ข้อ 2.2: ผลบวก = 0 + 0 + 0 + 6 + 0 + 0 + 4 + 5 + 6 = {part2}'),
      ] },
  ],
  // The rows are pinned to the trace in lessons.test.ts; {part1} and {part2} are E19's values from the printed grid.
  worked: c(
    'y = 6, 4 and 2 make the rows and x = 2, 3 and 4 the columns. m starts as x+y, and line 8 takes x+y away again when x+y is more than 6, leaving 0: the first row is 0 0 0, the second keeps only the 6 of x = 2, y = 4, and the third is 4 5 6. 2.1: a matrix with a row of zeros has determinant {part1}. 2.2: the members add up to 6 + 4 + 5 + 6 = {part2}.',
    'ค่า y = 6, 4 และ 2 เป็นแถว และ x = 2, 3 และ 4 เป็นหลัก m เริ่มที่ x+y และบรรทัด 8 ลบ x+y ออกเมื่อ x+y มากกว่า 6 เหลือ 0 แถวแรกจึงเป็น 0 0 0 แถวที่สองเหลือเพียง 6 ของ x = 2, y = 4 และแถวที่สามเป็น 4 5 6 ข้อ 2.1: เมทริกซ์ที่มีแถวเป็นศูนย์ทั้งแถวมีดีเทอร์มิแนนต์เท่ากับ {part1} ข้อ 2.2: สมาชิกรวมกันได้ 6 + 4 + 5 + 6 = {part2}',
  ),
  habits: [
    c('y=y-2 in a for counts down by 2: y = 6, 4, 2, and y>0 stops it at 0.', 'y=y-2 ในลูป for นับลดทีละ 2: y = 6, 4, 2 และ y>0 หยุดลูปเมื่อ y เป็น 0'),
    c('m = m - (x+y) right after m = x+y leaves 0.', 'm = m - (x+y) ที่ทำต่อจาก m = x+y ทันทีจะได้ 0'),
    c('A matrix with a row (or a column) of zeros has determinant 0: look for one before expanding.', 'เมทริกซ์ที่มีแถว (หรือหลัก) เป็นศูนย์ทั้งหมดมีดีเทอร์มิแนนต์เป็น 0 ให้มองหาก่อนเริ่มกระจาย'),
    c('printf(" %d",m) puts the numbers of a row on one line, and printf("\\n") ends the row.', 'printf(" %d",m) พิมพ์ตัวเลขของแถวเดียวกันต่อกันในบรรทัดเดียว และ printf("\\n") จบแถว'),
  ],
  recap: {
    did: c('You traced a nested loop that prints a 3x3 matrix, then answered two questions about it, checking every number against the computer’s recorded trace.',
      'ไล่ลูปซ้อนที่พิมพ์เมทริกซ์ขนาด 3 × 3 แล้วตอบคำถามสองข้อเกี่ยวกับเมทริกซ์นั้น โดยตรวจตัวเลขทุกตัวกับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('Line 8 made every number with x+y over 6 a 0, so the first row is all zeros: the determinant is {part1}, and the members add up to {part2}.',
      'บรรทัด 8 ทำให้ตัวเลขทุกตัวที่ x+y มากกว่า 6 เป็น 0 แถวแรกจึงเป็นศูนย์ทั้งแถว ดีเทอร์มิแนนต์จึงเป็น {part1} และสมาชิกรวมกันได้ {part2}'),
    bigIdea: c('Trace the printed matrix first, then use what you know about matrices: a row of zeros settles the determinant at once.',
      'ไล่หาเมทริกซ์ที่พิมพ์ออกมาก่อน แล้วใช้ความรู้เรื่องเมทริกซ์: แถวที่เป็นศูนย์ทั้งแถวบอกค่าดีเทอร์มิแนนต์ได้ทันที'),
    tryAtHome: c('On paper, change > 6 on line 7 to > 8 and find the new determinant. Ask someone at home to check it with you.',
      'บนกระดาษ ลองเปลี่ยน > 6 ในบรรทัด 7 เป็น > 8 แล้วหาดีเทอร์มิแนนต์ใหม่ ชวนคนที่บ้านช่วยตรวจด้วยกัน'),
  },
  notePrompt: c('What did you look for before working out the determinant?', 'ก่อนหาดีเทอร์มิแนนต์ {learner}มองหาอะไรก่อน? ลองจดไว้'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  narration: {
    // The only decl step is line 2.
    decl: c('Line 2: int x,y,m; makes three boxes outside main, so all three start at 0.', 'บรรทัด 2: int x,y,m; สร้างกล่อง 3 กล่องนอก main ทั้งสามจึงเริ่มที่ 0'),
  },
  lineNotes: {
    // Thai notes start with a word: a leading symbol or code would run into the line or the sentence before it.
    8: c('m was x+y, so this leaves m at 0.', 'ค่า m เท่ากับ x+y อยู่แล้ว บรรทัดนี้จึงทำให้ m เป็น 0'),
  },
  // Each is the sum under a misreading, from MSVC 19.51 builds (scratch, not shipped): line 8 never run (every m kept
  // as x+y) -> 63; y>=0 (a fourth row, 2 3 4) -> 30. Their determinants are 0 or none, and >= 6 for > 6 gives the sum
  // 9: a single digit the page shows anyway (line 9), so it is checked by the marking test only.
  forbidden: ['63', '30'],
  starter: serializeWorksheet(emptyWorksheet(q2Table)),
  trace: () => import('../traces/posn-2566m-q2.trace.json').then(module => module.default as CompiledTrace),
};

// ---- Question 3 --------------------------------------------------------------------------------------------------
// Page 4, question 3 (3 points). Built from the Thai original (2566 posncom66.pdf, page 4; Owner, 2 Oct: use all
// papers): this translation gives the line's x-intercept (5) where the original gives its y-intercept (-5), so the two
// have different answers. The code is the original's, which prints a box on line 6 (E17, lesson.blank) where the
// English paper prints y = f(x); // f(x) of graph. Monospace font: indents 4 / 4 / 8 / 8 / 4 / 2 spaces for lines 4-9,
// measured on the page image (the same in both papers). Printed line numbers 1-11. The box holds the line from the
// graph, written in C as 3*x - 5; the answer is the sum of the y that line 7 prints (E17 'printed-sum'). Must equal
// exams/posn-2566m-q3.display.txt (test).
// Evidence: MSVC 19.51, 31 steps, stdout " y = 4\n y = 7\n y = 10\n y = 13\n y = 16\n y = 19\n y = 22\n".
// Rows = the 7 passes of the for (x = 3 … 9); y is the guard, so the replay never shows a y the paper lacks. Row 1 (the
// example) lets the learner test the box: 3*3 - 5 = 4.
const q3Table: TraceTable = {
  round: { line: 4, hl: 'x<10', var: 'x' },
  columns: [
    { id: 'x', var: 'x', line: 4, code: 'x', at: 'start', guide: 'x++' },
    // No faint formula: the line from the graph is the point of the question.
    { id: 'y', var: 'y', line: 6, code: 'y = 3*x - 5;', guard: true, guide: '' },
  ],
  example: 1, startRows: 4, maxRows: 10,
};

export const posn2566mq3: TraceLesson = {
  format: 'trace', id: 'posn-2566m-q3', module: 'posn-loops', order: 7, time: 15,
  title: c('POSN 2566 midterm (unofficial translation) · Question 3: the line in the box', 'สอวน. 2566 สอบกลางค่าย (ฉบับแปลไม่เป็นทางการ) ข้อ 3: เส้นตรงในกรอบสี่เหลี่ยม'),
  paper: theory2566m, number: 3, points: 3,
  // TH = the Thai original's words (2566 posncom66.pdf, page 4); EN = our translation of them (this paper's own words
  // give the x-intercept instead).
  prompt: c('A scientist doing an atomic physics experiment found new particles, by watching the experiment’s graph plotted on the x and y axes, with x across and y up. The graph crosses the y axis at -5 and has slope 3. Write the graph as y equal to a function of x, and put it into line 6 of the program. When the program runs, what is the sum of all the y printed on line 7?',
    'นักวิทยาศาสตร์คนหนึ่งทำการทดลองทางฟิสิกส์อะตอมแล้วพบว่ามีอนุภาคเกิดใหม่ โดยสังเกตจากกราฟของการทดลองโดยพล็อตบนแกน x และ y โดยแกน x เป็นแกนนอน และแกน y เป็นแกนตั้ง กราฟที่ได้มีจุดตัดแกน y ที่ -5 และมีความชันเท่ากับ 3 หากเขียนกราฟนี้ให้อยู่ในรูปของ y เท่ากับฟังก์ชันของ x แล้วนำไปแทนในโปรแกรมบรรทัดที่ 6 เมื่อรันโปรแกรม ผลรวมของ y ทั้งหมดในบรรทัดที่ 7 มีค่าเท่ากับ …'),
  citation: c('theory2566m-unofficial.pdf · page 4 · question 3 · built from the Thai original, 2566 posncom66.pdf · page 4',
    'theory2566m-unofficial.pdf · หน้า 4 · ข้อ 3 · สร้างจากต้นฉบับภาษาไทย 2566 posncom66.pdf · หน้า 4'),
  source: c(
    'Question 3 from an unofficial English translation of the POSN Bangkok-centre camp 1 midterm, academic year 2023 (theory2566m-unofficial.pdf, page 4). It is not an official POSN paper. That translation gives the line’s x-intercept where the Thai original (2566 posncom66.pdf, page 4) gives its y-intercept, so the two have different answers: this lesson follows the Thai original, its words (the English prompt is our translation) and its code, which prints a box on line 6. The answer and every replayed value come from this C program, with the Thai original’s line in the box, compiled with Microsoft C 19.51; the hints, working space and replay are our practice aids.',
    'โจทย์ข้อ 3 จากข้อสอบกลางค่าย 1 ศูนย์ สอวน. กรุงเทพฯ ปีการศึกษา 2566 ฉบับแปลภาษาอังกฤษที่ไม่เป็นทางการ (theory2566m-unofficial.pdf หน้า 4) ฉบับนี้ไม่ใช่ข้อสอบทางการของ สอวน. ฉบับแปลให้จุดตัดแกน x ของเส้นตรง แต่ต้นฉบับภาษาไทย (2566 posncom66.pdf หน้า 4) ให้จุดตัดแกน y คำตอบของสองฉบับจึงต่างกัน บทเรียนนี้ใช้ต้นฉบับภาษาไทยทั้งถ้อยคำโจทย์และโค้ด ซึ่งพิมพ์กรอบสี่เหลี่ยมไว้ในบรรทัด 6 คำตอบและทุกค่าในรีเพลย์มาจากการคอมไพล์โปรแกรม C นี้ โดยใส่เส้นตรงจากต้นฉบับภาษาไทยลงในกรอบ ด้วย Microsoft C 19.51 ส่วนคำใบ้ พื้นที่ทด และรีเพลย์เป็นตัวช่วยฝึกที่เราทำขึ้น',
  ),
  code: [
    '#include <stdio.h>',
    'int y,x;',
    'int main(void) {',
    '    for(x=3;x<10;x++)',
    '    {',
    '        y = 3*x - 5;',
    '        printf(" y = %d\\n",y);',
    '    }',
    '  return 0;',
    '}',
  ].join('\n'),
  spacing: 'edges-free', answerInput: 'numeric',
  answer: { kind: 'printed-sum', line: 7 },
  blank: { line: 6, text: '3*x - 5' },
  table: q3Table,
  // The only check is the table's own loop (line 4), which needs no entry.
  conditions: [],
  copy: {
    instruction: c('Practise this written question by hand, like the real test. Work out what goes in the box on line 6 from the graph, trace the program in the working space (or on your own paper), then write the sum the question asks for in the answer box.',
      'ฝึกทำข้อสอบข้อเขียนข้อนี้ด้วยมือเหมือนสอบจริง หาสิ่งที่ต้องใส่ในกรอบสี่เหลี่ยมบรรทัด 6 จากกราฟ ไล่โค้ดในพื้นที่ทด (หรือบนกระดาษของตัวเอง) แล้วเขียนผลรวมที่โจทย์ถามลงในช่องคำตอบ'),
  },
  // Step 7 = line 6 in round 2 (x = 4): y = 7. The free replay stops at step 6 (round 2's check), hint 1 at 10.
  quiz: [{
    at: 7, var: 'y',
    prompt: c('x is {x}. Line 6 runs: y = □, the line from the graph. What will y be?', 'ตอนนี้ x เป็น {x} บรรทัด 6 ทำงาน: y = □ ซึ่งคือเส้นตรงจากกราฟ แล้ว y จะเป็นเท่าไร?'),
    // The box's text stays hidden here too (Relief's 22:29 P3: this said it at hint 1).
    why: c('The line goes up 3 for each 1 across, and each pass adds 1 to x, so y is 3 more than in the pass before.',
      'เส้นตรงนี้สูงขึ้น 3 ทุกครั้งที่ไปทางขวา 1 และการวนแต่ละครั้ง x เพิ่ม 1 ค่า y จึงมากกว่าการวนครั้งก่อน 3'),
    notYet: c('Not yet. The line is at -5 when x is 0, and goes up 3 for each 1 that x goes up.', 'ยังไม่ใช่ เส้นตรงนี้อยู่ที่ -5 เมื่อ x เป็น 0 และสูงขึ้น 3 ทุกครั้งที่ x เพิ่ม 1'),
  }],
  hints: [
    { ...c('The box on line 6 is the graph written as y in terms of x. A straight line that crosses the y axis at c and has slope m is y = m*x + c, so put the slope and the crossing point from the question into it. Check it on the example row: when x is 3, y must be 4.',
      'กรอบในบรรทัด 6 คือกราฟที่เขียนในรูป y เท่ากับฟังก์ชันของ x\nเส้นตรงที่ตัดแกน y ที่ c และมีความชัน m คือ y = m*x + c\n{learner}ลองแทนความชันและจุดตัดจากโจทย์ลงไป\nแล้วตรวจกับแถวตัวอย่าง: เมื่อ x เป็น 3 ค่าของ y ต้องเป็น 4'),
      math: [
        c('A straight line with slope m that crosses the y axis at c: y = (m × x) + c.',
          'เส้นตรงที่มีความชัน m และตัดแกน y ที่ c: y = (m × x) + c'),
        c('Along such a line, y goes up by m each time x goes up by 1.',
          'บนเส้นตรงนี้ เมื่อ x เพิ่มขึ้น 1 ค่าของ y จะเพิ่มขึ้น m'),
        c('Sum of a run that goes up evenly = (how many) × (first + last) ÷ 2.',
          'ผลบวกของลำดับที่เพิ่มขึ้นเท่ากัน = (จำนวนพจน์) × (พจน์แรก + พจน์สุดท้าย) ÷ 2'),
      ] },
    { ...c('The for on line 4 runs for x = 3 to 9 (x<10 stops at 10), and line 7 prints y in each pass. Each pass adds 1 to x, so y goes up by 3 each time. Add all the y line 7 prints: the first and the last make a pair with the same total as the second and the second to last …',
      'ลูป for ในบรรทัด 4 วนเมื่อ x = 3 ถึง 9 (เพราะ x<10 หยุดที่ 10) และบรรทัด 7 พิมพ์ y ทุกครั้งที่วน\nการวนแต่ละครั้ง x เพิ่ม 1 ค่าของ y จึงเพิ่มครั้งละ 3\n{learner}ลองบวก y ทุกค่าที่บรรทัด 7 พิมพ์ โดยจับคู่ค่าแรกกับค่าสุดท้าย ซึ่งรวมได้เท่ากับค่าที่สองกับค่ารองสุดท้าย …'),
      math: [
        // The box's line goes here, not in hint 1: the code, the column, the replay and the quiz hide it until hint 2
        // (Relief's 11:42 P3).
        c('Slope 3 and crossing point −5 give y = (3 × x) − 5, so the box holds 3*x - 5.',
          'ความชัน 3 และจุดตัดแกน y ที่ −5 ให้ y = (3 × x) − 5 ค่าในกรอบจึงเป็น 3*x - 5'),
        c('x runs {first} … {last}: {rounds} values.',
          'x มีค่า {first} … {last} รวม {rounds} ค่า'),
        c('The first y is (3 × 3) − 5 = 4, and the last is (3 × 9) − 5 = 22.',
          'ค่าแรกของ y คือ (3 × 3) − 5 = 4 และค่าสุดท้ายคือ (3 × 9) − 5 = 22'),
        c('Sum = {rounds} × (4 + 22) ÷ 2 = 7 × 13 = {numberSum}',
          'ผลรวม = {rounds} × (4 + 22) ÷ 2 = 7 × 13 = {numberSum}'),
      ] },
  ],
  // "when x is 3, y is 4" is pinned to the trace in lessons.test.ts; {numbers} and {numberSum} come from what line 7 prints.
  worked: c(
    'The graph crosses the y axis at -5 and has slope 3, so the box holds {box} (the example row agrees: when x is 3, y is 4). x runs from {first} to {last}, so line 7 prints y {rounds} times, going up by 3: {numbers} = {numberSum}.',
    'กราฟตัดแกน y ที่ -5 และมีความชัน 3 ในกรอบจึงเป็น {box} (ตรงกับแถวตัวอย่าง: เมื่อ x เป็น 3 ค่าของ y เป็น 4) x มีค่าตั้งแต่ {first} ถึง {last} บรรทัด 7 จึงพิมพ์ y {rounds} ครั้ง เพิ่มขึ้นครั้งละ 3: {numbers} = {numberSum}',
  ),
  habits: [
    c('int y,x; sits outside main, so y and x start at 0; the for then puts 3 in x.', 'int y,x; อยู่นอก main ตัวแปร y และ x จึงเริ่มที่ 0 แล้วลูป for ใส่ 3 ให้ x'),
    c('A straight line with slope m that crosses the y axis at c is y = m*x + c. In C the * is needed: 3x is not C.', 'เส้นตรงที่มีความชัน m และตัดแกน y ที่ c คือ y = m*x + c ในภาษา C ต้องเขียน * ด้วย เพราะ 3x ไม่ใช่โค้ดภาษา C'),
    c('Check a formula on a value you know: the example row says y is 4 when x is 3.', 'ตรวจสูตรกับค่าที่รู้อยู่แล้ว: แถวตัวอย่างบอกว่าเมื่อ x เป็น 3 ค่าของ y เป็น 4'),
    c('x<10 stops at 10, so the last x is 9: count the passes before adding.', 'x<10 หยุดที่ 10 ค่า x ตัวสุดท้ายจึงเป็น 9 นับจำนวนรอบก่อนเริ่มบวก'),
    c('To add numbers that go up by the same step, pair the first with the last.', 'ถ้าจะบวกตัวเลขที่เพิ่มขึ้นทีละเท่า ๆ กัน ให้จับคู่ตัวแรกกับตัวสุดท้าย'),
  ],
  recap: {
    did: c('You turned a graph into C, traced the loop by hand, then checked each printed y against the computer’s recorded trace.',
      'เปลี่ยนกราฟให้เป็นโค้ดภาษา C ไล่ลูปด้วยมือ แล้วตรวจ y ทุกค่าที่พิมพ์กับการไล่โค้ดที่คอมพิวเตอร์บันทึกไว้'),
    changed: c('The box holds {box}, line 7 printed {numbers}, and they add up to {numberSum}.', 'ในกรอบคือ {box} บรรทัด 7 พิมพ์ {numbers} และรวมกันได้ {numberSum}'),
    bigIdea: c('A missing piece can be an expression: build it from the words of the question, test it on a value you know, then trace as usual.',
      'ส่วนที่หายไปอาจเป็นนิพจน์: สร้างจากถ้อยคำในโจทย์ ทดสอบกับค่าที่รู้ แล้วไล่โค้ดตามปกติ'),
    // Not slope 2 through 1: that line adds up to 91 too (Relief's 22:29 P3). This one adds up to 77.
    tryAtHome: c('On paper, put the line with slope 2 that crosses the y axis at -1 into the box, and add the y it prints. Ask someone at home to check it with you.',
      'บนกระดาษ ลองใส่เส้นตรงที่มีความชัน 2 และตัดแกน y ที่ -1 ลงในกรอบ แล้วบวก y ที่พิมพ์ออกมา ชวนคนที่บ้านช่วยตรวจด้วยกัน'),
  },
  notePrompt: c('How did you check what goes in the box before you traced the loop?', 'ก่อนไล่ลูป {learner}ตรวจสิ่งที่อยู่ในกรอบอย่างไร? ลองจดไว้'),
  predict: c('Before you start: will your first hand-in be exactly right?', 'ก่อนเริ่ม: {learner}คิดว่าส่งคำตอบครั้งแรกจะถูกเป๊ะไหม?'),
  narration: {
    // The only decl step is line 2.
    decl: c('Line 2: int y,x; makes two variables outside main, so both start at 0.', 'บรรทัด 2: int y,x; สร้างกล่อง 2 กล่องนอก main ทั้งสองจึงเริ่มที่ 0'),
  },
  lineNotes: {
    // Thai notes start with a word: a leading symbol or code would run into the line or the sentence before it.
    6: c('The box holds the line from the graph, written in C.', 'ในกรอบคือเส้นตรงจากกราฟ เขียนเป็นโค้ดภาษา C'),
    7: c('Each pass prints one y on its own line: these are the numbers to add.', 'การวนแต่ละครั้งพิมพ์ y หนึ่งค่าในบรรทัดของตัวเอง ตัวเลขเหล่านี้คือสิ่งที่ต้องบวก'),
  },
  // Each is the sum under a misreading, from MSVC 19.51 builds (scratch, not shipped): this translation's line,
  // 3*(x - 5) -> 21; the y-intercept's sign flipped, 3*x + 5 -> 161; slope and intercept swapped, -5*x + 3 -> -189; the
  // intercept left out, 3*x -> 126; x<=10 -> 116; x from 0 -> 85.
  forbidden: ['21', '161', '-189', '126', '116', '85'],
  starter: serializeWorksheet(emptyWorksheet(q3Table)),
  trace: () => import('../traces/posn-2566m-q3.trace.json').then(module => module.default as CompiledTrace),
};
