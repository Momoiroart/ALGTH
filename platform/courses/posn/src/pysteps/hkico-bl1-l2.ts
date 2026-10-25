// HKICO BL1 L2: Math blocks (HKICO Blockly module 1, values and blocks; the Owner 24 Oct 11:40: 15
// points, the paper's stem "What is the expected output?"). Our own HKICO-style steps with 5 cards (A-E); the change step
// asks about the program after one block changes. The fix and write steps are real blocks in the block workspace (the
// Owner 25 Oct): the child's program runs on the server's cases, the first one shown with its expected screen.
// The challenge is our own stand-in in the paper's style, not a paper question: the real paper questions wait for a person to
// read the crops (lesson 5). Recorded with Blockly 13.3.0's JavaScript generator (src/blocks/run.ts); the right answers are
// in pysteps-keys/hkico-bl1-l2.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoBl1L2: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-bl1-l2',
  module: 'hkico-bl-values',
  order: 2,
  time: 20,
  language: 'blockly',
  title: { en: 'Math blocks', th: 'บล็อกคณิตศาสตร์' },
  story: {
    en: 'Today the keeper shares out lamp oil. Blockly\'s math blocks divide exactly, keep the remainder and round, and the way blocks sit inside each other decides what is worked out first.',
    th: 'วันนี้ผู้ดูแลแบ่งน้ำมันตะเกียง บล็อกคณิตศาสตร์ของ Blockly หารได้ละเอียด เก็บเศษ และปัดเศษได้ และการวางบล็อกซ้อนกันเป็นตัวกำหนดว่าคิดส่วนไหนก่อน',
  },
  steps: [
    {
      id: 'predict',
      phase: 'predict',
      program: 'predict',
      points: 0,
      prompt: {
        en: 'Have a guess, this one has no points. What is the expected output? Pick 1, then press \'Check\'.',
        th: 'ลองทายดูก่อน ข้อนี้ไม่คิดคะแนน What is the expected output? {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '3', th: '3' },
            note: { en: '÷ in Blockly keeps the decimal part.', th: '÷ ใน Blockly เก็บส่วนทศนิยมไว้' },
          },
          {
            id: 'b',
            text: { en: '3.5', th: '3.5' },
            note: { en: '7 ÷ 2 = 3.5: Blockly divides exactly.', th: '7 ÷ 2 = 3.5: Blockly หารได้ละเอียด' },
          },
          {
            id: 'c',
            text: { en: '4', th: '4' },
            note: {
              en: 'Nothing rounds here. Only a round block rounds.',
              th: 'ไม่มีการปัดเศษ จะปัดก็ต่อเมื่อมีบล็อก round',
            },
          },
          {
            id: 'd',
            text: { en: '1', th: '1' },
            note: {
              en: 'That is the remainder. Use \'remainder of\' for that.',
              th: 'นั่นคือเศษ ถ้าต้องการเศษให้ใช้ \'remainder of\'',
            },
          },
          {
            id: 'e',
            text: { en: '3 r 1', th: '3 r 1' },
            note: { en: 'Blockly never prints a remainder this way.', th: 'Blockly ไม่พิมพ์เศษในรูปแบบนี้' },
          },
        ],
      },
    },
    {
      id: 'groups',
      phase: 'learn',
      program: 'groups',
      runner: 'groups',
      points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Write 17 as 5 × something + something smaller than 5.',
        th: 'เขียน 17 ให้อยู่ในรูป 5 × บางจำนวน + จำนวนที่น้อยกว่า 5',
      },
      ask: {
        kind: 'choice',
        mode: 'true',
        many: true,
        count: 2,
        options: [
          {
            id: 'a',
            text: { en: 'q × b + r gives back a.', th: 'q × b + r ได้ค่า a กลับมา' },
            note: { en: '3 × 5 + 2 = 17.', th: '3 × 5 + 2 = 17' },
          },
          {
            id: 'b',
            text: { en: 'a ÷ b on its own would print 3.', th: 'ถ้าใช้ a ÷ b อย่างเดียวจะพิมพ์ 3' },
            note: { en: '17 ÷ 5 is 3.4. Round down makes it 3.', th: '17 ÷ 5 ได้ 3.4 ต้องปัดลงจึงได้ 3' },
          },
          {
            id: 'c',
            text: { en: 'remainder of 17 ÷ 5 is 2.', th: 'remainder of 17 ÷ 5 ได้ 2' },
            note: { en: '17 = 5 × 3 + 2.', th: '17 = 5 × 3 + 2' },
          },
          {
            id: 'd',
            text: { en: 'round down 3.4 gives 4.', th: 'round down 3.4 ได้ 4' },
            note: { en: 'Round down gives 3. Round up would give 4.', th: 'round down ได้ 3 ถ้า round up จึงได้ 4' },
          },
        ],
      },
    },
    {
      id: 'nest',
      phase: 'practise',
      program: 'nest',
      points: 1,
      prompt: {
        en: 'What is the expected output? Pick 1, then press \'Check\'.',
        th: 'What is the expected output? {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: { en: 'Work out the inner block first.', th: 'คิดบล็อกที่อยู่ข้างในก่อน' },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '14', th: '14' },
            note: {
              en: 'The + block sits inside the × block, so 2 + 3 is worked out first.',
              th: 'บล็อก + อยู่ข้างในบล็อก × จึงคิด 2 + 3 ก่อน',
            },
          },
          {
            id: 'b',
            text: { en: '24', th: '24' },
            note: {
              en: 'Check the numbers: (2 + 3) × 4 uses 2, 3 and 4.',
              th: 'ตรวจตัวเลขอีกครั้ง (2 + 3) × 4 ใช้ 2, 3 และ 4',
            },
          },
          {
            id: 'c',
            text: { en: '20', th: '20' },
            note: { en: '2 + 3 = 5 inside, then 5 × 4 = 20.', th: 'ข้างในได้ 2 + 3 = 5 แล้ว 5 × 4 = 20' },
          },
          {
            id: 'd',
            text: { en: '9', th: '9' },
            note: {
              en: 'The × block is used too: 9 adds all three numbers.',
              th: 'ต้องใช้บล็อก × ด้วย 9 คือการบวกทั้ง 3 จำนวน',
            },
          },
          {
            id: 'e',
            text: { en: '45', th: '45' },
            note: {
              en: 'Blocks do not join digits: the × block multiplies the inner block’s result by 4.',
              th: 'บล็อกไม่ได้เอาตัวเลขมาต่อกัน บล็อก × เอาผลของบล็อกข้างในไปคูณด้วย 4',
            },
          },
        ],
      },
    },
    {
      id: 'round',
      phase: 'practise',
      program: 'round',
      points: 1,
      prompt: {
        en: 'What is the expected output? Pick 1, then press \'Check\'.',
        th: 'What is the expected output? {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: '10 ÷ 4 is exactly half way. Which way does Blockly round a half?',
        th: '10 ÷ 4 อยู่กึ่งกลางพอดี Blockly ปัดครึ่งไปทางไหน',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '2', th: '2' },
            note: {
              en: 'Blockly rounds a half up (Python would give 2 here).',
              th: 'Blockly ปัดครึ่งขึ้น (ถ้าเป็น Python จะได้ 2)',
            },
          },
          {
            id: 'b',
            text: { en: '2.5', th: '2.5' },
            note: { en: 'The round block takes the decimal away.', th: 'บล็อก round ตัดทศนิยมออก' },
          },
          {
            id: 'c',
            text: { en: '3.0', th: '3.0' },
            note: { en: 'Blockly prints whole numbers with no .0.', th: 'Blockly พิมพ์จำนวนเต็มโดยไม่มี .0' },
          },
          {
            id: 'd',
            text: { en: 'Error', th: 'Error' },
            note: { en: 'round works on any number.', th: 'round ใช้กับตัวเลขใดก็ได้' },
          },
          {
            id: 'e',
            text: { en: '3', th: '3' },
            note: { en: '10 ÷ 4 = 2.5, and round takes a half up to 3.', th: '10 ÷ 4 = 2.5 และ round ปัดครึ่งขึ้นเป็น 3' },
          },
        ],
      },
    },
    {
      id: 'change',
      phase: 'practise',
      program: 'change',
      points: 2,
      prompt: {
        en: 'Change one block: \'remainder of 20 ÷ 6\' becomes \'20 ÷ 6\'. What is the expected output? Pick 1, then press \'Check\'.',
        th: 'เปลี่ยนบล็อก 1 จุด: \'remainder of 20 ÷ 6\' กลายเป็น \'20 ÷ 6\' What is the expected output? {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: { en: 'Blockly prints every digit of a long decimal.', th: 'Blockly พิมพ์ทศนิยมยาว ๆ ออกมาทุกหลัก' },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          { id: 'a', text: { en: '3', th: '3' }, note: { en: '÷ keeps the decimal part.', th: '÷ เก็บส่วนทศนิยมไว้' } },
          {
            id: 'b',
            text: { en: '3.3333333333333335', th: '3.3333333333333335' },
            note: {
              en: '20 ÷ 6 = 3.333… and Blockly prints all the digits the computer keeps (the last one is a 5).',
              th: '20 ÷ 6 = 3.333… และ Blockly พิมพ์ทุกหลักที่คอมพิวเตอร์เก็บไว้ (หลักสุดท้ายเป็น 5)',
            },
          },
          {
            id: 'c',
            text: { en: '2', th: '2' },
            note: { en: 'That is the output before the change.', th: 'นั่นคือผลก่อนเปลี่ยนบล็อก' },
          },
          {
            id: 'd',
            text: { en: '3.33', th: '3.33' },
            note: { en: 'Nothing rounds to 2 places here.', th: 'ไม่มีบล็อกใดปัดเป็นทศนิยม 2 ตำแหน่ง' },
          },
          {
            id: 'e',
            text: { en: '3 r 2', th: '3 r 2' },
            note: { en: 'Blockly never prints a remainder this way.', th: 'Blockly ไม่พิมพ์เศษในรูปแบบนี้' },
          },
        ],
      },
    },
    {
      id: 'fix',
      phase: 'fix',
      points: 2,
      prompt: {
        en: 'Read three numbers and print their average. In the example we enter 4, 8 and 9, so the screen should show 7. Press \'Run\' first, fix the blocks, then press \'Check\'.',
        th: 'รับค่าตัวเลข 3 ตัว แล้วพิมพ์ค่าเฉลี่ย ในตัวอย่าง ป้อน 4, 8 และ 9 จอจึงควรขึ้น 7 {learner} กด \'รัน\' ดูก่อน แก้บล็อกให้ถูก แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Press \'Run\': the screen shows 15, because only c was divided by 3. An average adds everything first, then divides.',
        th: 'กด \'รัน\' จอขึ้น 15 เพราะมีแค่ c ที่ถูกหารด้วย 3 ค่าเฉลี่ยต้องบวกทั้งหมดก่อน แล้วจึงหาร',
      },
      ask: {
        kind: 'code',
        mode: 'fix',
        starter: '{"blocks":{"languageVersion":0,"blocks":[{"type":"variables_set","fields":{"VAR":{"id":"a"}},"inputs":{"VALUE":{"block":{"type":"text_prompt_ext","fields":{"TYPE":"NUMBER"},"inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"a?"}}}}}}},"next":{"block":{"type":"variables_set","fields":{"VAR":{"id":"b"}},"inputs":{"VALUE":{"block":{"type":"text_prompt_ext","fields":{"TYPE":"NUMBER"},"inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"b?"}}}}}}},"next":{"block":{"type":"variables_set","fields":{"VAR":{"id":"c"}},"inputs":{"VALUE":{"block":{"type":"text_prompt_ext","fields":{"TYPE":"NUMBER"},"inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"c?"}}}}}}},"next":{"block":{"type":"text_print","inputs":{"TEXT":{"block":{"type":"math_arithmetic","fields":{"OP":"ADD"},"inputs":{"A":{"block":{"type":"variables_get","fields":{"VAR":{"id":"a"}}}},"B":{"block":{"type":"math_arithmetic","fields":{"OP":"ADD"},"inputs":{"A":{"block":{"type":"variables_get","fields":{"VAR":{"id":"b"}}}},"B":{"block":{"type":"math_arithmetic","fields":{"OP":"DIVIDE"},"inputs":{"A":{"block":{"type":"variables_get","fields":{"VAR":{"id":"c"}}}},"B":{"block":{"type":"math_number","fields":{"NUM":3}}}}}}}}}}}}}}}}}}},"x":0,"y":0}]},"variables":[{"name":"a","id":"a"},{"name":"b","id":"b"},{"name":"c","id":"c"}]}',
        visibleCases: [{ id: 'case-1', input: ['4', '8', '9'], expected: ['7'] }],
        skeleton: '{"blocks":{"languageVersion":0,"blocks":[{"type":"variables_set","fields":{"VAR":{"id":"a"}},"inputs":{"VALUE":{"block":{"type":"text_prompt_ext","fields":{"TYPE":"NUMBER"},"inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"a?"}}}}}}},"next":{"block":{"type":"variables_set","fields":{"VAR":{"id":"b"}},"inputs":{"VALUE":{"block":{"type":"text_prompt_ext","fields":{"TYPE":"NUMBER"},"inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"b?"}}}}}}},"next":{"block":{"type":"variables_set","fields":{"VAR":{"id":"c"}},"inputs":{"VALUE":{"block":{"type":"text_prompt_ext","fields":{"TYPE":"NUMBER"},"inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"c?"}}}}}}},"next":{"block":{"type":"text_print","inputs":{"TEXT":{"block":{"type":"math_arithmetic","fields":{"OP":"DIVIDE"},"inputs":{"A":{"block":{"type":"text","fields":{"TEXT":"___"}}},"B":{"block":{"type":"math_number","fields":{"NUM":3}}}}}}}}}}}}},"x":0,"y":0}]},"variables":[{"name":"a","id":"a"},{"name":"b","id":"b"},{"name":"c","id":"c"}]}',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 2,
      prompt: {
        en: 'Read a number of minutes m (a whole number, 0 or more). Print the whole hours, then the minutes left over. In the example we enter 135, so the screen should show 2, then 15. Build it with blocks, press \'Run\' to try it, then press \'Check\'.',
        th: 'รับค่าจำนวนนาที m (จำนวนเต็ม ตั้งแต่ 0 ขึ้นไป) พิมพ์จำนวนชั่วโมงเต็ม แล้วพิมพ์นาทีที่เหลือ ในตัวอย่าง ป้อน 135 จอจึงควรขึ้น 2 แล้ว 15 {learner} ต่อบล็อกเอง กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Whole hours: \'round down\' of m ÷ 60. Minutes left over: \'remainder of\' m ÷ 60.',
        th: 'ชั่วโมงเต็ม: \'round down\' ของ m ÷ 60 นาทีที่เหลือ: \'remainder of\' m ÷ 60',
      },
      ask: {
        kind: 'code',
        mode: 'write',
        starter: '{"blocks":{"languageVersion":0,"blocks":[{"type":"variables_set","fields":{"VAR":{"id":"m"}},"inputs":{"VALUE":{"block":{"type":"text_prompt_ext","fields":{"TYPE":"NUMBER"},"inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"m?"}}}}}}},"x":0,"y":0}]},"variables":[{"name":"m","id":"m"}]}',
        visibleCases: [{ id: 'case-1', input: ['135'], expected: ['2', '15'] }],
        skeleton: '{"blocks":{"languageVersion":0,"blocks":[{"type":"variables_set","fields":{"VAR":{"id":"m"}},"inputs":{"VALUE":{"block":{"type":"text_prompt_ext","fields":{"TYPE":"NUMBER"},"inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"m?"}}}}}}},"next":{"block":{"type":"text_print","inputs":{"TEXT":{"block":{"type":"math_round","fields":{"OP":"ROUNDDOWN"},"inputs":{"NUM":{"block":{"type":"math_arithmetic","fields":{"OP":"DIVIDE"},"inputs":{"A":{"block":{"type":"variables_get","fields":{"VAR":{"id":"m"}}}},"B":{"block":{"type":"text","fields":{"TEXT":"___"}}}}}}}}}},"next":{"block":{"type":"text_print","inputs":{"TEXT":{"block":{"type":"math_modulo","inputs":{"DIVIDEND":{"block":{"type":"variables_get","fields":{"VAR":{"id":"m"}}}},"DIVISOR":{"block":{"type":"text","fields":{"TEXT":"___"}}}}}}}}}}},"x":0,"y":0}]},"variables":[{"name":"m","id":"m"}]}',
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      program: 'challenge',
      points: 5,
      prompt: {
        en: 'Challenge, in the HKICO style! What is the expected output? Pick 1, then press \'Check\'. Stuck? Open \'Hint 1\' below.',
        th: 'โจทย์ท้าทายแบบ HKICO! What is the expected output? {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '8\n5', th: '8\n5' },
            note: {
              en: 'The last block is \'round\', not \'round down\': 5.75 rounds to 6.',
              th: 'บล็อกสุดท้ายคือ \'round\' ไม่ใช่ \'round down\' 5.75 ปัดเป็น 6',
            },
          },
          {
            id: 'b',
            text: { en: '9\n6', th: '9\n6' },
            note: {
              en: 'q uses \'round down\', so q is 5, not 6: 5 + 3 = 8.',
              th: 'q ใช้ \'round down\' q จึงเป็น 5 ไม่ใช่ 6: 5 + 3 = 8',
            },
          },
          {
            id: 'c',
            text: { en: '8\n6', th: '8\n6' },
            note: {
              en: '23 ÷ 4 = 5.75: q = 5, r = 3, q + r = 8, and round 5.75 = 6.',
              th: '23 ÷ 4 = 5.75: q = 5, r = 3, q + r = 8 และ round 5.75 = 6',
            },
          },
          {
            id: 'd',
            text: { en: '8.75\n6', th: '8.75\n6' },
            note: { en: 'q is rounded down to 5 before the + block uses it.', th: 'q ถูกปัดลงเป็น 5 ก่อนที่บล็อก + จะใช้' },
          },
          {
            id: 'e',
            text: { en: 'None of the above', th: 'None of the above' },
            note: {
              en: 'One of the cards does match. Write the variables down after every block.',
              th: 'มีตัวเลือกหนึ่งที่ตรง ลองจดค่าตัวแปรหลังแต่ละบล็อก',
            },
          },
        ],
      },
    },
  ],
  hints: [
    {
      en: '23 ÷ 4 is 5.75. Round down, remainder of and round each do something different with it.',
      th: '23 ÷ 4 ได้ 5.75 แล้ว round down, remainder of และ round ทำกับค่านี้ต่างกัน',
    },
    {
      en: 'Block by block:',
      th: 'ไล่ทีละบล็อก:',
      math: [
        { en: 'q = round down 5.75 = 5', th: 'q = round down 5.75 = 5' },
        { en: 'r = remainder of 23 ÷ 4 = 3 (23 = 4 × 5 + 3)', th: 'r = remainder of 23 ÷ 4 = 3 (23 = 4 × 5 + 3)' },
        { en: 'q + r = 8', th: 'q + r = 8' },
        { en: 'round 5.75 = 6', th: 'round 5.75 = 6' },
        { en: 'It prints 8, then 6. Answer: C', th: 'พิมพ์ 8 แล้ว 6 ตอบข้อ C' },
      ],
    },
  ],
  recap: {
    en: '\'÷\' keeps the decimal part, \'remainder of\' gives what is left, and \'round\' / \'round up\' / \'round down\' make a whole number (round takes a half up). The block inside is worked out first.',
    th: '\'÷\' เก็บส่วนทศนิยม \'remainder of\' ให้เศษที่เหลือ และ \'round\' / \'round up\' / \'round down\' ทำให้เป็นจำนวนเต็ม (round ปัดครึ่งขึ้น) บล็อกที่อยู่ข้างในคิดก่อน',
  },
  notePrompt: {
    en: 'How do you check a round down and remainder answer quickly?',
    th: 'ตรวจคำตอบของ round down และ remainder อย่างรวดเร็วได้อย่างไร',
  },
  trap: {
    line: 2,
    code: 'set q to round down (n ÷ 4)',
    habit: null,
    trap: {
      en: 'Mixing up \'round down\' and \'round\' for 5.75.',
      th: 'สับสนระหว่าง \'round down\' กับ \'round\' ของ 5.75',
    },
    rule: { en: 'round down 5.75 is 5; round 5.75 is 6.', th: 'round down 5.75 ได้ 5 ส่วน round 5.75 ได้ 6' },
  },
};
