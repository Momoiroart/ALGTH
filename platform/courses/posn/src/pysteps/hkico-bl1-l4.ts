// HKICO BL1 L4: Compare, logic and if (HKICO Blockly module 1, values and blocks; the Owner 24 Oct 11:40: 15
// points, the paper's stem "What is the expected output?"). Our own HKICO-style steps with 5 cards (A-E); the change step
// asks about the program after one block changes. The fix and write steps are real blocks in the block workspace (the
// Owner 25 Oct): the child's program runs on the server's cases, the first one shown with its expected screen.
// The challenge is our own stand-in in the paper's style, not a paper question: the real paper questions wait for a person to
// read the crops (lesson 5). Recorded with Blockly 13.3.0's JavaScript generator (src/blocks/run.ts); the right answers are
// in pysteps-keys/hkico-bl1-l4.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoBl1L4: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-bl1-l4',
  module: 'hkico-bl-values',
  order: 4,
  time: 20,
  language: 'blockly',
  title: { en: 'Compare, logic and if', th: 'การเปรียบเทียบ ตรรกะ และ if' },
  story: {
    en: 'At dusk the keeper decides which lamp to light. Compare blocks give true or false, \'and\' / \'or\' / \'not\' combine them, and \'if … else if … else\' runs only the first arm whose test is true.',
    th: 'ตอนพลบค่ำผู้ดูแลเลือกว่าจะจุดตะเกียงดวงไหน บล็อกเปรียบเทียบให้ค่า true หรือ false บล็อก \'and\' / \'or\' / \'not\' นำมารวมกัน และ \'if … else if … else\' ทำแค่ทางแรกที่เงื่อนไขเป็นจริง',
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
            text: { en: '7', th: '7' },
            note: {
              en: 'A compare block gives true or false, not a number.',
              th: 'บล็อกเปรียบเทียบให้ค่า true หรือ false ไม่ใช่ตัวเลข',
            },
          },
          {
            id: 'b',
            text: { en: 'True', th: 'True' },
            note: {
              en: 'Blockly prints true in lower case (Python would print True).',
              th: 'Blockly พิมพ์ true เป็นตัวพิมพ์เล็ก (Python จะพิมพ์ True)',
            },
          },
          {
            id: 'c',
            text: { en: '1', th: '1' },
            note: { en: 'Blockly prints the word true, not 1.', th: 'Blockly พิมพ์คำว่า true ไม่ใช่ 1' },
          },
          {
            id: 'd',
            text: { en: 'true', th: 'true' },
            note: { en: '7 is more than 3, so the block is true.', th: '7 มากกว่า 3 บล็อกนี้จึงเป็น true' },
          },
          { id: 'e', text: { en: 'false', th: 'false' }, note: { en: '7 > 3 holds.', th: '7 > 3 เป็นจริง' } },
        ],
      },
    },
    {
      id: 'age',
      phase: 'learn',
      program: 'age',
      runner: 'age',
      points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Is 11 ≥ 12? Then follow \'do\' or \'else\'. The last block is outside the if.',
        th: '11 ≥ 12 หรือไม่ แล้วไปตาม \'do\' หรือ \'else\' บล็อกสุดท้ายอยู่นอก if',
      },
      ask: {
        kind: 'choice',
        mode: 'true',
        many: true,
        count: 2,
        options: [
          {
            id: 'a',
            text: { en: 'kid is printed.', th: 'มีการพิมพ์ kid' },
            note: { en: '11 ≥ 12 is false, so the else arm runs.', th: '11 ≥ 12 เป็นเท็จ จึงทำทาง else' },
          },
          {
            id: 'b',
            text: { en: 'done is printed only when age < 12.', th: 'done ถูกพิมพ์เฉพาะเมื่อ age < 12' },
            note: { en: 'done is below the if, so it is always printed.', th: 'done อยู่ใต้ if จึงถูกพิมพ์ทุกครั้ง' },
          },
          {
            id: 'c',
            text: { en: 'With age set to 12, teen is printed.', th: 'ถ้า set age เป็น 12 จะพิมพ์ teen' },
            note: { en: '≥ includes equal: 12 ≥ 12 is true.', th: '≥ รวมกรณีเท่ากันด้วย 12 ≥ 12 เป็นจริง' },
          },
          {
            id: 'd',
            text: { en: '≥ means "more than" only.', th: '≥ แปลว่า "มากกว่า" อย่างเดียว' },
            note: { en: '≥ means more than or equal to.', th: '≥ แปลว่ามากกว่าหรือเท่ากับ' },
          },
        ],
      },
    },
    {
      id: 'andor',
      phase: 'practise',
      program: 'andor',
      points: 1,
      prompt: {
        en: 'What is the expected output? Pick 1, then press \'Check\'.',
        th: 'What is the expected output? {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Is 5 > 3? Is 5 < 5? Then: and needs both, or needs one.',
        th: '5 > 3 หรือไม่ 5 < 5 หรือไม่ แล้ว and ต้องจริงทั้งคู่ or จริงแค่อันเดียวก็พอ',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'true\ntrue', th: 'true\ntrue' },
            note: { en: '5 < 5 is false, so the and is false.', th: '5 < 5 เป็นเท็จ and จึงเป็นเท็จ' },
          },
          {
            id: 'b',
            text: { en: 'false\ntrue', th: 'false\ntrue' },
            note: {
              en: '5 > 3 is true and 5 < 5 is false: and gives false, or gives true.',
              th: '5 > 3 จริง และ 5 < 5 เท็จ: and ได้ false ส่วน or ได้ true',
            },
          },
          {
            id: 'c',
            text: { en: 'true\nfalse', th: 'true\nfalse' },
            note: { en: 'The and comes first and needs both tests true.', th: 'and อยู่ก่อน และต้องจริงทั้งสองเงื่อนไข' },
          },
          {
            id: 'd',
            text: { en: 'false\nfalse', th: 'false\nfalse' },
            note: {
              en: 'or needs just one true test, and 5 > 3 is true.',
              th: 'or ต้องการเงื่อนไขจริงแค่อันเดียว และ 5 > 3 เป็นจริง',
            },
          },
          {
            id: 'e',
            text: { en: 'Error', th: 'Error' },
            note: {
              en: '\'and\' and \'or\' can join two compare blocks.',
              th: '\'and\' และ \'or\' เชื่อมบล็อกเปรียบเทียบ 2 อันได้',
            },
          },
        ],
      },
    },
    {
      id: 'elseif',
      phase: 'practise',
      program: 'elseif',
      points: 1,
      prompt: {
        en: 'What is the expected output? Pick 1, then press \'Check\'.',
        th: 'What is the expected output? {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Test the arms from the top. The first true one runs, and the rest are skipped.',
        th: 'ตรวจเงื่อนไขจากบนลงล่าง ทางแรกที่จริงจะทำงาน ที่เหลือถูกข้าม',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          { id: 'a', text: { en: 'A', th: 'A' }, note: { en: '75 ≥ 80 is false.', th: '75 ≥ 80 เป็นเท็จ' } },
          {
            id: 'b',
            text: { en: 'B', th: 'B' },
            note: {
              en: '75 ≥ 80 is false, 75 ≥ 70 is true: B is printed and the rest are skipped.',
              th: '75 ≥ 80 เท็จ 75 ≥ 70 จริง: พิมพ์ B แล้วข้ามที่เหลือ',
            },
          },
          {
            id: 'c',
            text: { en: 'B\nC', th: 'B\nC' },
            note: {
              en: 'That would be three separate if blocks. In an else if chain only the first true arm runs.',
              th: 'นั่นคือ if แยกกัน 3 อัน แต่ใน else if ทำแค่ทางแรกที่จริง',
            },
          },
          {
            id: 'd',
            text: { en: 'C', th: 'C' },
            note: { en: 'The B arm is true first, so C is never tested.', th: 'ทาง B เป็นจริงก่อน จึงไม่ได้ตรวจ C' },
          },
          {
            id: 'e',
            text: { en: 'D', th: 'D' },
            note: { en: 'else runs only when every test is false.', th: 'else ทำงานเฉพาะเมื่อทุกเงื่อนไขเป็นเท็จ' },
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
        en: 'Change one block: the \'not\' block is taken out, so the test is just \'x = 4\'. What is the expected output? Pick 1, then press \'Check\'.',
        th: 'เปลี่ยนบล็อก 1 จุด: เอาบล็อก \'not\' ออก เงื่อนไขจึงเหลือแค่ \'x = 4\' What is the expected output? {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: { en: 'x = 4 is true. What did the not do before?', th: 'x = 4 เป็นจริง แล้วก่อนหน้านี้ not ทำอะไร' },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'no', th: 'no' },
            note: { en: 'That is the output before the change.', th: 'นั่นคือผลก่อนเปลี่ยนบล็อก' },
          },
          {
            id: 'b',
            text: { en: 'yes\nno', th: 'yes\nno' },
            note: { en: 'if / else runs only one of its arms.', th: 'if / else ทำแค่ทางเดียว' },
          },
          {
            id: 'c',
            text: { en: 'true', th: 'true' },
            note: {
              en: 'The program prints the texts yes or no, not the test.',
              th: 'โปรแกรมพิมพ์ข้อความ yes หรือ no ไม่ได้พิมพ์เงื่อนไข',
            },
          },
          {
            id: 'd',
            text: { en: 'yes', th: 'yes' },
            note: { en: 'x = 4 is true, so the \'do\' arm prints yes.', th: 'x = 4 เป็นจริง ทาง \'do\' จึงพิมพ์ yes' },
          },
          {
            id: 'e',
            text: { en: '(nothing on the screen)', th: '(nothing on the screen)' },
            note: { en: 'There is an else, so one arm always prints.', th: 'มี else จึงต้องพิมพ์ทางใดทางหนึ่งเสมอ' },
          },
        ],
      },
    },
    {
      id: 'fix',
      phase: 'fix',
      points: 2,
      prompt: {
        en: 'Read a whole number n. Print even if n is even, otherwise print odd. In the example we enter 6, so the screen should show even. Press \'Run\' first, fix the blocks, then press \'Check\'.',
        th: 'รับค่าจำนวนเต็ม n ถ้า n เป็นเลขคู่ให้พิมพ์ even ถ้าไม่ใช่ให้พิมพ์ odd ในตัวอย่าง ป้อน 6 จอจึงควรขึ้น even {learner} กด \'รัน\' ดูก่อน แก้บล็อกให้ถูก แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Press \'Run\' with 6: the screen shows odd. What is the remainder of an even number ÷ 2?',
        th: 'กด \'รัน\' ด้วย 6 จอขึ้น odd เลขคู่หารด้วย 2 เหลือเศษเท่าไร',
      },
      ask: {
        kind: 'code',
        mode: 'fix',
        starter: '{"blocks":{"languageVersion":0,"blocks":[{"type":"variables_set","fields":{"VAR":{"id":"n"}},"inputs":{"VALUE":{"block":{"type":"text_prompt_ext","fields":{"TYPE":"NUMBER"},"inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"n?"}}}}}}},"next":{"block":{"type":"controls_if","extraState":{"hasElse":true},"inputs":{"IF0":{"block":{"type":"logic_compare","fields":{"OP":"EQ"},"inputs":{"A":{"block":{"type":"math_modulo","inputs":{"DIVIDEND":{"block":{"type":"variables_get","fields":{"VAR":{"id":"n"}}}},"DIVISOR":{"block":{"type":"math_number","fields":{"NUM":2}}}}}},"B":{"block":{"type":"math_number","fields":{"NUM":1}}}}}},"DO0":{"block":{"type":"text_print","inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"even"}}}}}},"ELSE":{"block":{"type":"text_print","inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"odd"}}}}}}}}},"x":0,"y":0}]},"variables":[{"name":"n","id":"n"}]}',
        visibleCases: [{ id: 'case-1', input: ['6'], expected: ['even'] }],
        skeleton: '{"blocks":{"languageVersion":0,"blocks":[{"type":"variables_set","fields":{"VAR":{"id":"n"}},"inputs":{"VALUE":{"block":{"type":"text_prompt_ext","fields":{"TYPE":"NUMBER"},"inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"n?"}}}}}}},"next":{"block":{"type":"controls_if","extraState":{"hasElse":true},"inputs":{"IF0":{"block":{"type":"logic_compare","fields":{"OP":"EQ"},"inputs":{"A":{"block":{"type":"math_modulo","inputs":{"DIVIDEND":{"block":{"type":"variables_get","fields":{"VAR":{"id":"n"}}}},"DIVISOR":{"block":{"type":"math_number","fields":{"NUM":2}}}}}},"B":{"block":{"type":"text","fields":{"TEXT":"___"}}}}}},"DO0":{"block":{"type":"text_print","inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"___"}}}}}},"ELSE":{"block":{"type":"text_print","inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"___"}}}}}}}}},"x":0,"y":0}]},"variables":[{"name":"n","id":"n"}]}',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 2,
      prompt: {
        en: 'Read an age a. Print junior if a is from 8 to 12 (8 and 12 count too), otherwise print other. In the example we enter 10, so the screen should show junior. Build it with blocks, press \'Run\' to try it, then press \'Check\'.',
        th: 'รับค่าอายุ a ถ้า a อยู่ระหว่าง 8 ถึง 12 (นับ 8 และ 12 ด้วย) ให้พิมพ์ junior ถ้าไม่ใช่ให้พิมพ์ other ในตัวอย่าง ป้อน 10 จอจึงควรขึ้น junior {learner} ต่อบล็อกเอง กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Use \'if … else\' with \'and\': a ≥ 8 and a ≤ 12.',
        th: 'ใช้ \'if … else\' กับ \'and\': a ≥ 8 and a ≤ 12',
      },
      ask: {
        kind: 'code',
        mode: 'write',
        starter: '{"blocks":{"languageVersion":0,"blocks":[{"type":"variables_set","fields":{"VAR":{"id":"a"}},"inputs":{"VALUE":{"block":{"type":"text_prompt_ext","fields":{"TYPE":"NUMBER"},"inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"age?"}}}}}}},"x":0,"y":0}]},"variables":[{"name":"a","id":"a"}]}',
        visibleCases: [{ id: 'case-1', input: ['10'], expected: ['junior'] }],
        skeleton: '{"blocks":{"languageVersion":0,"blocks":[{"type":"variables_set","fields":{"VAR":{"id":"a"}},"inputs":{"VALUE":{"block":{"type":"text_prompt_ext","fields":{"TYPE":"NUMBER"},"inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"age?"}}}}}}},"next":{"block":{"type":"controls_if","extraState":{"hasElse":true},"inputs":{"IF0":{"block":{"type":"logic_operation","fields":{"OP":"AND"},"inputs":{"A":{"block":{"type":"logic_compare","fields":{"OP":"GTE"},"inputs":{"A":{"block":{"type":"variables_get","fields":{"VAR":{"id":"a"}}}},"B":{"block":{"type":"text","fields":{"TEXT":"___"}}}}}},"B":{"block":{"type":"logic_compare","fields":{"OP":"LTE"},"inputs":{"A":{"block":{"type":"variables_get","fields":{"VAR":{"id":"a"}}}},"B":{"block":{"type":"text","fields":{"TEXT":"___"}}}}}}}}},"DO0":{"block":{"type":"text_print","inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"junior"}}}}}},"ELSE":{"block":{"type":"text_print","inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"___"}}}}}}}}},"x":0,"y":0}]},"variables":[{"name":"a","id":"a"}]}',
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
            text: { en: 'warm\nfalse', th: 'warm\nfalse' },
            note: {
              en: '\'and\' needs both tests true, and 15 > 20 is false.',
              th: '\'and\' ต้องจริงทั้งสองเงื่อนไข และ 15 > 20 เป็นเท็จ',
            },
          },
          {
            id: 'b',
            text: { en: 'cool\ntrue', th: 'cool\ntrue' },
            note: { en: 't = 15 is true, so \'not\' makes it false.', th: 't = 15 เป็นจริง \'not\' จึงทำให้เป็น false' },
          },
          {
            id: 'c',
            text: { en: 'cool\ncold\nfalse', th: 'cool\ncold\nfalse' },
            note: {
              en: '\'else\' runs only when every test above it is false.',
              th: '\'else\' ทำงานเฉพาะเมื่อทุกเงื่อนไขด้านบนเป็นเท็จ',
            },
          },
          {
            id: 'd',
            text: { en: 'cool\nfalse', th: 'cool\nfalse' },
            note: {
              en: '15 > 20 is false, so the first arm is skipped; 15 > 10 is true, so cool. Then not (15 = 15) is false.',
              th: '15 > 20 เป็นเท็จ จึงข้ามทางแรก 15 > 10 เป็นจริง จึงได้ cool จากนั้น not (15 = 15) เป็น false',
            },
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
      en: 'Test the arms from the top: \'and\' needs both, \'or\' needs one. The last block is outside the if.',
      th: 'ตรวจเงื่อนไขจากบนลงล่าง \'and\' ต้องจริงทั้งคู่ \'or\' จริงแค่อันเดียวก็พอ บล็อกสุดท้ายอยู่นอก if',
    },
    {
      en: 'Arm by arm:',
      th: 'ไล่ทีละทาง:',
      math: [
        { en: '15 > 20 and 15 < 30: false and true = false', th: '15 > 20 and 15 < 30: false and true = false' },
        {
          en: '15 > 10 or 15 < 0: true or false = true, so cool',
          th: '15 > 10 or 15 < 0: true or false = true, so cool',
        },
        { en: 'not (15 = 15) = not true = false', th: 'not (15 = 15) = not true = false' },
        { en: 'It prints cool, then false. Answer: D', th: 'พิมพ์ cool แล้ว false ตอบข้อ D' },
      ],
    },
  ],
  recap: {
    en: 'Compare blocks give true or false (lower case). \'and\' needs both, \'or\' needs one, \'not\' turns it round. An \'else if\' chain runs only the first arm whose test is true; \'else\' runs when none is.',
    th: 'บล็อกเปรียบเทียบให้ true หรือ false (ตัวพิมพ์เล็ก) \'and\' ต้องจริงทั้งคู่ \'or\' จริงอันเดียวก็พอ \'not\' กลับค่า ใน \'else if\' ทำแค่ทางแรกที่เงื่อนไขจริง และ \'else\' ทำเมื่อไม่มีทางใดจริง',
  },
  notePrompt: { en: 'How do you check an if / else if chain quickly?', th: 'ตรวจ if / else if อย่างรวดเร็วได้อย่างไร' },
  trap: {
    line: 2,
    code: 'if (t > 20) and (t < 30) do',
    habit: null,
    trap: {
      en: 'Treating \'and\' like \'or\', or running more than one arm.',
      th: 'คิดว่า \'and\' เหมือน \'or\' หรือทำมากกว่า 1 ทาง',
    },
    rule: {
      en: '\'and\' needs both tests true; only the first true arm runs.',
      th: '\'and\' ต้องจริงทั้งสองเงื่อนไข และทำแค่ทางแรกที่จริง',
    },
  },
};
