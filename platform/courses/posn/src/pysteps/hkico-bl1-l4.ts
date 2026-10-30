// HKICO BL1 L4: Compare, logic and if (HKICO Blockly module 1, values and blocks; the Owner 24 Oct 11:40: 15
// points, the paper's stem "What is the expected output?"). Our own HKICO-style steps with 5 cards (A-E); the change step
// asks about the program after one block changes. The fix and write steps are real blocks in the block workspace (the
// Owner 25 Oct): the child's program runs on the server's cases, the first one shown with its expected screen.
// The challenge is real blocks, built from a paper question (named in the step's source line); our own task, wording and
// blocks, and no paper text. Recorded with Blockly 13.3.0's JavaScript generator (src/blocks/run.ts); the right answers are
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
    en: 'At dusk the keeper picks which lamp to light. Compare blocks answer true or false. \'and\' and \'or\' join those answers, and \'not\' flips one. \'if … else if … else\' checks each test from the top and runs only the first one that is true.',
    th: 'ตอนพลบค่ำ ผู้ดูแลเลือกว่าจะจุดตะเกียงดวงไหน บล็อกเปรียบเทียบจะตอบออกมาเป็น true หรือ false \'and\' กับ \'or\' เอาคำตอบพวกนี้มารวมกัน ส่วน \'not\' กลับคำตอบ แล้ว \'if … else if … else\' จะเช็กทีละเงื่อนไขจากบนลงล่าง และทำแค่ทางแรกที่เป็นจริง',
  },
  steps: [
    {
      id: 'predict',
      phase: 'predict',
      program: 'predict',
      points: 0,
      prompt: {
        en: 'Have a guess. This one has no points. Read the blocks from top to bottom. What is the expected output?\nYou have the program\'s blocks and the answer cards.\nYour card should match the whole screen, line by line.\nPick 1, then press \'Check\'.\nYou\'ll learn: what a compare block gives back.',
        th: 'ลองทายดูก่อน ข้อนี้ไม่คิดคะแนน อ่านบล็อกจากบนลงล่าง\nWhat is the expected output?\nผลลัพธ์ที่ได้คืออะไร\nบนจอมีบล็อกของโปรแกรมและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับจอทุกบรรทัด เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: บล็อกเปรียบเทียบให้ค่าอะไรกลับมา',
      },
      task: {
        chip: { en: 'Guess · compare', th: 'ลองทาย · การเปรียบเทียบ' },
        look: 'blocks',
        goal: { en: 'What is the expected output? Have a guess.', th: 'ผลลัพธ์ที่ได้คืออะไร ลองทายดู' },
        steps: [
          { en: 'Read the blocks from top to bottom.', th: 'อ่านบล็อกจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'You picked 1 card and pressed [Check].', th: 'เลือก 1 ข้อและกด [ตรวจคำตอบ] แล้ว' },
        why: { en: 'You\'ll see what a compare block gives back.', th: 'จะได้เห็นว่าบล็อกเปรียบเทียบให้ค่าอะไรกลับมา' },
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
              en: 'Blockly prints true in small letters. (Python would print True.)',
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
          { id: 'e', text: { en: 'false', th: 'false' }, note: { en: '7 > 3 is true.', th: '7 > 3 เป็นจริง' } },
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
        en: '1) Press \'Next line\' until the program finishes.\n2) Tick the 2 true sentences.\nYou have the program\'s blocks and 4 sentences about it.\nYou\'re done when your 2 ticks match what the program did.\nThen press \'Check\'.\nYou\'ll learn: which blocks an \'if … else\' runs, and which run every time.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ\n2) ติ๊ก 2 ข้อที่ถูก\nบนจอมีบล็อกของโปรแกรมและประโยค 4 ข้อ\nเสร็จเมื่อ 2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำจริง\nแล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: \'if … else\' ทำบล็อกไหน และบล็อกไหนทำงานทุกครั้ง',
      },
      task: {
        chip: { en: 'Learn · if … else', th: 'เรียนรู้ · if … else' },
        look: 'next',
        goal: { en: 'Which 2 sentences are true for this program?', th: 'ประโยค 2 ข้อไหนที่ถูกกับโปรแกรมนี้' },
        steps: [
          { en: 'Press [Next line] until the end.', th: 'กด [บรรทัดถัดไป] จนจบ' },
          { en: 'Watch which print blocks run.', th: 'ดูว่าบล็อก print อันไหนได้ทำงาน' },
          { en: 'Tick 2, then press [Check].', th: 'ติ๊ก 2 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your 2 ticks match what the program did.', th: '2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำ' },
        why: { en: 'You\'ll see which blocks an \'if … else\' runs, and which always run.', th: 'จะได้รู้ว่า \'if … else\' ทำบล็อกไหน และบล็อกไหนทำงานทุกครั้ง' },
      },
      hint: {
        en: 'Is 11 ≥ 12? Then follow \'do\' or \'else\'. The last block is outside the if.',
        th: '11 ≥ 12 จริงไหม แล้วไปตามทาง \'do\' หรือ \'else\' ส่วนบล็อกสุดท้ายอยู่นอก if',
      },
      ask: {
        kind: 'choice',
        mode: 'true',
        many: true,
        count: 2,
        options: [
          {
            id: 'a',
            text: { en: 'The screen shows kid.', th: 'จอขึ้น kid' },
            note: { en: '11 ≥ 12 is false, so the else part runs.', th: '11 ≥ 12 เป็นเท็จ จึงทำทาง else' },
          },
          {
            id: 'b',
            text: { en: 'done shows only when age < 12.', th: 'จอขึ้น done เฉพาะตอนที่ age < 12' },
            note: { en: 'done is below the if, not inside it, so it always shows.', th: 'done อยู่ต่อจาก if ไม่ได้อยู่ข้างใน จึงขึ้นทุกครั้ง' },
          },
          {
            id: 'c',
            text: { en: 'If age is set to 12, the screen shows teen.', th: 'ถ้า set age เป็น 12 จอจะขึ้น teen' },
            note: { en: '≥ counts equal too: 12 ≥ 12 is true.', th: '≥ นับกรณีเท่ากันด้วย 12 ≥ 12 จึงเป็นจริง' },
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
        en: 'Read the blocks from top to bottom. What is the expected output?\nYou have the program\'s blocks and the answer cards.\nYour card should match the whole screen, line by line.\nPick 1, then press \'Check\'.\nYou\'ll learn: how \'and\' and \'or\' join two tests.',
        th: 'อ่านบล็อกจากบนลงล่าง\nWhat is the expected output?\nผลลัพธ์ที่ได้คืออะไร\nบนจอมีบล็อกของโปรแกรมและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับจอทุกบรรทัด เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: \'and\' กับ \'or\' รวมเงื่อนไข 2 ข้ออย่างไร',
      },
      task: {
        chip: { en: 'Practise · and, or', th: 'ฝึก · and, or' },
        look: 'blocks',
        goal: { en: 'What is the expected output?', th: 'ผลลัพธ์ที่ได้คืออะไร' },
        steps: [
          { en: 'Read the blocks from top to bottom.', th: 'อ่านบล็อกจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches the whole screen.', th: 'ข้อที่เลือกตรงกับจอทุกบรรทัด' },
        why: { en: 'You\'ll see how \'and\' and \'or\' join two tests.', th: 'จะได้เห็นว่า \'and\' กับ \'or\' รวมเงื่อนไข 2 ข้อยังไง' },
      },
      hint: {
        en: 'Is 5 > 3? Is 5 < 5? Remember: and needs both to be true. or needs just one.',
        th: '5 > 3 จริงไหม 5 < 5 จริงไหม แล้วจำไว้ว่า and ต้องจริงทั้งคู่ ส่วน or จริงแค่อันเดียวก็พอ',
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
              en: '5 > 3 is true and 5 < 5 is false. So and gives false, and or gives true.',
              th: '5 > 3 จริง แต่ 5 < 5 เท็จ and จึงได้ false ส่วน or ได้ true',
            },
          },
          {
            id: 'c',
            text: { en: 'true\nfalse', th: 'true\nfalse' },
            note: { en: 'The and comes first. It needs both tests to be true.', th: 'and มาก่อน และ and ต้องจริงทั้งสองเงื่อนไข' },
          },
          {
            id: 'd',
            text: { en: 'false\nfalse', th: 'false\nfalse' },
            note: {
              en: 'or needs just one true test, and 5 > 3 is true.',
              th: 'or ขอแค่เงื่อนไขเดียวที่จริงก็พอ และ 5 > 3 ก็จริง',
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
        en: 'Read the blocks from top to bottom. What is the expected output?\nYou have the program\'s blocks and the answer cards.\nYour card should match the whole screen, line by line.\nPick 1, then press \'Check\'.\nYou\'ll learn: which part of an \'else if\' chain runs.',
        th: 'อ่านบล็อกจากบนลงล่าง\nWhat is the expected output?\nผลลัพธ์ที่ได้คืออะไร\nบนจอมีบล็อกของโปรแกรมและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับจอทุกบรรทัด เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ในชุด \'else if\' ทางไหนได้ทำงาน',
      },
      task: {
        chip: { en: 'Practise · else if', th: 'ฝึก · else if' },
        look: 'blocks',
        goal: { en: 'What is the expected output?', th: 'ผลลัพธ์ที่ได้คืออะไร' },
        steps: [
          { en: 'Read the blocks from top to bottom.', th: 'อ่านบล็อกจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches the whole screen.', th: 'ข้อที่เลือกตรงกับจอทุกบรรทัด' },
        why: { en: 'You\'ll see which part of an \'else if\' chain runs.', th: 'จะได้รู้ว่าในชุด \'else if\' ทางไหนได้ทำงาน' },
      },
      hint: {
        en: 'Check each test from the top. The first true one runs. The rest are skipped.',
        th: 'ไล่เช็กเงื่อนไขจากบนลงล่าง ทางแรกที่จริงจะทำงาน แล้วโปรแกรมจะข้ามทางที่เหลือไป',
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
              en: '75 ≥ 80 is false. 75 ≥ 70 is true, so B shows and the rest are skipped.',
              th: '75 ≥ 80 เท็จ 75 ≥ 70 จริง จึงพิมพ์ B แล้วข้ามที่เหลือ',
            },
          },
          {
            id: 'c',
            text: { en: 'B\nC', th: 'B\nC' },
            note: {
              en: 'That would need three separate if blocks. In an else if chain, only the first true part runs.',
              th: 'แบบนั้นต้องเป็น if แยกกัน 3 อัน แต่ใน else if จะทำแค่ทางแรกที่จริง',
            },
          },
          {
            id: 'd',
            text: { en: 'C', th: 'C' },
            note: { en: 'The B test is true first, so C is never checked.', th: 'ทาง B เป็นจริงก่อน จึงไม่ได้ตรวจ C' },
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
        en: 'Imagine one block is different (you don\'t edit the blocks): take out the \'not\' block, so the test is just \'x = 4\'. What is the expected output?\nYou have the blocks before the change and the answer cards.\nYour card should match the whole screen after the change, line by line.\nPick 1, then press \'Check\'.\nYou\'ll learn: what \'not\' does to a test.',
        th: 'ลองนึกว่ามีบล็อกเปลี่ยนไป 1 อัน (ไม่ต้องแก้บล็อกจริง): เอาบล็อก \'not\' ออก เงื่อนไขจึงเหลือแค่ \'x = 4\'\nWhat is the expected output?\nผลลัพธ์ที่ได้คืออะไร\nบนจอมีบล็อกแบบก่อนเปลี่ยนและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับจอหลังเปลี่ยนบล็อก ทุกบรรทัด เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: \'not\' ทำอะไรกับเงื่อนไข',
      },
      task: {
        chip: { en: 'Practise · take out a block', th: 'ฝึก · เอาบล็อกออก' },
        look: 'blocks',
        goal: { en: '1 block changes. What will it print?', th: 'ลองนึกว่าบล็อก 1 อันเปลี่ยนไป ผลลัพธ์จะเป็นอะไร' },
        steps: [
          { en: 'Find the \'not\' block.', th: 'หาบล็อก \'not\'' },
          { en: 'Imagine only \'x = 4\' is left.', th: 'นึกว่าเอาออกแล้ว เหลือแค่ \'x = 4\'' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches the changed program.', th: 'ข้อที่เลือกตรงกับโปรแกรมที่เปลี่ยนแล้ว' },
        why: { en: 'You\'ll see what \'not\' does to a test.', th: 'จะได้รู้ว่า \'not\' ทำอะไรกับเงื่อนไข' },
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
            note: { en: 'if / else runs only one of its two parts.', th: 'if / else ทำแค่ทางเดียว' },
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
            note: { en: 'x = 4 is true, so the \'do\' part prints yes.', th: 'x = 4 เป็นจริง ทาง \'do\' จึงพิมพ์ yes' },
          },
          {
            id: 'e',
            text: { en: '(nothing on the screen)', th: '(ไม่มีอะไรขึ้นบนจอ)' },
            note: { en: 'There is an else, so one part always prints.', th: 'มี else จึงต้องพิมพ์ทางใดทางหนึ่งเสมอ' },
          },
        ],
      },
    },
    {
      id: 'fix',
      phase: 'fix',
      points: 2,
      prompt: {
        en: 'Fix the blocks. They should read a whole number n, print even if n is even, and otherwise print odd.\nYou have a block that reads n, and an \'if … else\' block that prints even or odd.\nYou\'re done when the example works: we enter 6, so the screen should show even.\nPress \'Run\' first, then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to test for even and odd numbers.',
        th: 'แก้บล็อกให้ถูก โปรแกรมควรรับค่าจำนวนเต็ม n (ให้คนพิมพ์เข้ามา) ถ้า n เป็นเลขคู่ให้พิมพ์ even ถ้าไม่ใช่ให้พิมพ์ odd\nบนจอมีบล็อกรับค่า n และบล็อก \'if … else\' ที่พิมพ์ even หรือ odd\nเสร็จเมื่อตัวอย่างนี้ผ่าน: ป้อน 6 จอควรขึ้น even\n{learner} กด \'รัน\' ดูก่อน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: เช็กว่าเลขเป็นเลขคู่หรือเลขคี่',
      },
      task: {
        chip: { en: 'Fix · even or odd', th: 'แก้บั๊ก · เลขคู่หรือเลขคี่' },
        look: 'blocks',
        goal: { en: 'Print even if n is even, otherwise odd.', th: 'ถ้า n เป็นเลขคู่ให้พิมพ์ even ถ้าไม่ใช่ให้พิมพ์ odd' },
        steps: [
          { en: 'Press [Run] and enter 6.', th: 'กด [รัน] แล้วป้อน 6' },
          { en: 'Fix the test in the \'if\' block.', th: 'แก้เงื่อนไขในบล็อก \'if\'' },
          { en: 'Press [Run] again, then [Check].', th: 'กด [รัน] อีกครั้ง แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Enter 6: it shows even.', th: 'ป้อน 6 แล้วจอขึ้น even' },
        why: { en: 'You\'ll test for even and odd numbers.', th: 'จะได้เช็กว่าเลขเป็นเลขคู่หรือเลขคี่' },
      },
      hint: {
        en: 'Press \'Run\' and enter 6. The screen shows odd. When you divide an even number by 2, what is the remainder?',
        th: 'กด \'รัน\' แล้วป้อน 6 จอขึ้น odd ลองคิดว่าเลขคู่หารด้วย 2 เหลือเศษเท่าไร',
      },
      ask: {
        kind: 'code',
        mode: 'fix',
        starter: '{"blocks":{"languageVersion":0,"blocks":[{"type":"variables_set","fields":{"VAR":{"id":"n"}},"inputs":{"VALUE":{"block":{"type":"text_prompt_ext","fields":{"TYPE":"NUMBER"},"inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"n?"}}}}}}},"next":{"block":{"type":"controls_if","extraState":{"hasElse":true},"inputs":{"IF0":{"block":{"type":"logic_compare","fields":{"OP":"EQ"},"inputs":{"A":{"block":{"type":"math_modulo","inputs":{"DIVIDEND":{"block":{"type":"variables_get","fields":{"VAR":{"id":"n"}}}},"DIVISOR":{"block":{"type":"math_number","fields":{"NUM":2}}}}}},"B":{"block":{"type":"math_number","fields":{"NUM":1}}}}}},"DO0":{"block":{"type":"text_print","inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"even"}}}}}},"ELSE":{"block":{"type":"text_print","inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"odd"}}}}}}}}},"x":0,"y":0}]},"variables":[{"name":"n","id":"n"}]}',
        visibleCases: [{ id: 'case-1', input: ['6'], expected: ['even'] }],
        skeleton: '{"blocks":{"languageVersion":0,"blocks":[{"type":"variables_set","fields":{"VAR":{"id":"n"}},"inputs":{"VALUE":{"block":{"type":"text_prompt_ext","fields":{"TYPE":"NUMBER"},"inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"n?"}}}}}}},"next":{"block":{"type":"controls_if","extraState":{"hasElse":true},"inputs":{"IF0":{"block":{"type":"logic_compare","fields":{"OP":"EQ"},"inputs":{"A":{"block":{"type":"math_modulo","inputs":{"DIVIDEND":{"block":{"type":"variables_get","fields":{"VAR":{"id":"n"}}}},"DIVISOR":{"block":{"type":"math_number","fields":{"NUM":2}}}}}},"B":{"block":{"type":"blank"}}}}},"DO0":{"block":{"type":"text_print","inputs":{"TEXT":{"block":{"type":"blank"}}}}},"ELSE":{"block":{"type":"text_print","inputs":{"TEXT":{"block":{"type":"blank"}}}}}}}},"x":0,"y":0}]},"variables":[{"name":"n","id":"n"}]}',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 2,
      prompt: {
        en: 'Read an age a. Print junior if a is from 8 to 12 (8 and 12 count too). Otherwise print other.\nYou have one block that reads a.\nYou\'re done when the example works: we enter 10, so the screen should show junior.\nBuild it with blocks, press \'Run\' to try it, then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to test whether a number is inside a range.',
        th: 'รับค่าอายุ a ถ้า a อยู่ระหว่าง 8 ถึง 12 (นับ 8 และ 12 ด้วย) ให้พิมพ์ junior ถ้าไม่ใช่ให้พิมพ์ other\nบนจอมีบล็อกรับค่า a ให้แล้ว 1 อัน\nเสร็จเมื่อตัวอย่างนี้ผ่าน: ป้อน 10 จอควรขึ้น junior\n{learner} ต่อบล็อกเอง กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: เช็กว่าตัวเลขอยู่ในช่วงที่กำหนดไหม',
      },
      task: {
        chip: { en: 'Write · a range', th: 'เขียนเอง · ช่วงตัวเลข' },
        look: 'blocks',
        goal: { en: 'Print junior if a is 8 to 12, else other.', th: 'ถ้า a อยู่ใน 8-12 พิมพ์ junior ไม่ใช่พิมพ์ other' },
        steps: [
          { en: 'Build on the block that reads a.', th: 'ต่อจากบล็อกที่รับค่า a' },
          { en: 'Press [Run] and enter 10.', th: 'กด [รัน] แล้วป้อน 10' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Enter 10: it shows junior.', th: 'ป้อน 10 แล้วจอขึ้น junior' },
        why: { en: 'You\'ll test whether a number is inside a range.', th: 'จะได้เช็กว่าตัวเลขอยู่ในช่วงที่กำหนดไหม' },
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
        skeleton: '{"blocks":{"languageVersion":0,"blocks":[{"type":"variables_set","fields":{"VAR":{"id":"a"}},"inputs":{"VALUE":{"block":{"type":"text_prompt_ext","fields":{"TYPE":"NUMBER"},"inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"age?"}}}}}}},"next":{"block":{"type":"controls_if","extraState":{"hasElse":true},"inputs":{"IF0":{"block":{"type":"logic_operation","fields":{"OP":"AND"},"inputs":{"A":{"block":{"type":"logic_compare","fields":{"OP":"GTE"},"inputs":{"A":{"block":{"type":"variables_get","fields":{"VAR":{"id":"a"}}}},"B":{"block":{"type":"blank"}}}}},"B":{"block":{"type":"logic_compare","fields":{"OP":"LTE"},"inputs":{"A":{"block":{"type":"variables_get","fields":{"VAR":{"id":"a"}}}},"B":{"block":{"type":"blank"}}}}}}}},"DO0":{"block":{"type":"text_print","inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"junior"}}}}}},"ELSE":{"block":{"type":"text_print","inputs":{"TEXT":{"block":{"type":"blank"}}}}}}}},"x":0,"y":0}]},"variables":[{"name":"a","id":"a"}]}',
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      points: 5,
      source: {
        en: 'Built from HKICO Final Round 2024-2025 (Blockly), questions 14 and 15: a colour the user types decides what the program shows. Our own task and blocks.',
        th: 'สร้างจากข้อสอบ HKICO รอบชิงชนะเลิศ 2024-2025 (Blockly) ข้อ 14 และ 15: โปรแกรมจะแสดงอะไร ขึ้นกับสีที่ผู้ใช้พิมพ์ โจทย์และบล็อกเป็นของเราเอง',
      },
      prompt: {
        en: 'Module challenge, built from a real HKICO question!\nA traffic light reads a colour. Read the colour (text, in small letters). Print stop for red, wait for yellow, go for green, and error for any other colour.\nYou have one block that reads colour.\nYou\'re done when the example works: we enter red, so the screen should show stop.\nBuild it with blocks, press \'Run\' to try it, then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to pick exactly one answer from several tests.',
        th: 'โจทย์ท้าทายท้ายบท สร้างจากข้อสอบ HKICO จริง!\nสัญญาณไฟจราจรอ่านค่าสี ให้รับค่าสี (ข้อความ ตัวพิมพ์เล็ก) แล้วพิมพ์ stop เมื่อเป็น red พิมพ์ wait เมื่อเป็น yellow พิมพ์ go เมื่อเป็น green และพิมพ์ error เมื่อเป็นสีอื่น\nบนจอมีบล็อกรับค่า colour ให้แล้ว 1 อัน\nเสร็จเมื่อตัวอย่างนี้ผ่าน: ป้อน red จอควรขึ้น stop\n{learner} ต่อบล็อกเอง กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: เลือกคำตอบเดียวจากหลายเงื่อนไข',
      },
      task: {
        chip: { en: 'Challenge · traffic light', th: 'ท้าทาย · ไฟจราจร' },
        look: 'blocks',
        goal: { en: 'Print the right word for each colour.', th: 'พิมพ์คำที่ตรงกับสีไฟที่ป้อน' },
        steps: [
          { en: 'Print \'stop\' for red, \'wait\' for yellow.', th: 'พิมพ์ \'stop\' เมื่อเป็น red และ \'wait\' เมื่อเป็น yellow' },
          { en: 'Print \'go\' for green, else \'error\'.', th: 'พิมพ์ \'go\' เมื่อเป็น green ถ้าเป็นสีอื่นพิมพ์ \'error\'' },
          { en: 'Press [Run], enter red, then [Check].', th: 'กด [รัน] ป้อน red แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Enter red: it shows stop.', th: 'ป้อน red แล้วจอขึ้น stop' },
        why: { en: 'You\'ll pick exactly one answer from several tests.', th: 'จะได้เลือกคำตอบเดียวจากหลายเงื่อนไข' },
      },
      hint: {
        en: 'Use one \'if\' block. Its gear adds \'else if\' parts and an \'else\'. In each part, compare colour with \'=\' and a text block. \'else\' catches every other colour.',
        th: 'ใช้บล็อก \'if\' บล็อกเดียว กดปุ่มเฟืองเพื่อเพิ่มทาง \'else if\' และ \'else\' ในแต่ละทาง ให้เปรียบเทียบ colour กับบล็อกข้อความด้วย \'=\' ส่วน \'else\' จะรับทุกสีที่เหลือ',
      },
      ask: {
        kind: 'code',
        mode: 'write',
        starter: '{"blocks":{"languageVersion":0,"blocks":[{"type":"variables_set","fields":{"VAR":{"id":"colour"}},"inputs":{"VALUE":{"block":{"type":"text_prompt_ext","fields":{"TYPE":"TEXT"},"inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"colour?"}}}}}}},"x":0,"y":0}]},"variables":[{"name":"colour","id":"colour"}]}',
        visibleCases: [{ id: 'case-1', input: ['red'], expected: ['stop'] }],
        skeleton: '{"blocks":{"languageVersion":0,"blocks":[{"type":"variables_set","fields":{"VAR":{"id":"colour"}},"inputs":{"VALUE":{"block":{"type":"text_prompt_ext","fields":{"TYPE":"TEXT"},"inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"colour?"}}}}}}},"next":{"block":{"type":"controls_if","extraState":{"elseIfCount":2,"hasElse":true},"inputs":{"IF0":{"block":{"type":"logic_compare","fields":{"OP":"EQ"},"inputs":{"A":{"block":{"type":"variables_get","fields":{"VAR":{"id":"colour"}}}},"B":{"block":{"type":"blank"}}}}},"DO0":{"block":{"type":"text_print","inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"stop"}}}}}},"IF1":{"block":{"type":"logic_compare","fields":{"OP":"EQ"},"inputs":{"A":{"block":{"type":"variables_get","fields":{"VAR":{"id":"colour"}}}},"B":{"block":{"type":"blank"}}}}},"DO1":{"block":{"type":"text_print","inputs":{"TEXT":{"block":{"type":"blank"}}}}},"IF2":{"block":{"type":"logic_compare","fields":{"OP":"EQ"},"inputs":{"A":{"block":{"type":"variables_get","fields":{"VAR":{"id":"colour"}}}},"B":{"block":{"type":"text","fields":{"TEXT":"green"}}}}}},"DO2":{"block":{"type":"text_print","inputs":{"TEXT":{"block":{"type":"blank"}}}}},"ELSE":{"block":{"type":"text_print","inputs":{"TEXT":{"block":{"type":"blank"}}}}}}}},"x":0,"y":0}]},"variables":[{"name":"colour","id":"colour"}]}',
      },
    },
  ],
  hints: [
    {
      en: 'One \'if\' with \'else if\' parts runs only the first part whose test is true. \'else\' runs when none is true.',
      th: '\'if\' ที่มีทาง \'else if\' จะทำแค่ทางแรกที่เงื่อนไขเป็นจริง ส่วน \'else\' ทำเมื่อไม่มีทางไหนจริงเลย',
    },
    {
      en: 'Part by part:',
      th: 'ไล่ทีละทาง:',
      math: [
        { en: 'if colour = red: print stop', th: 'if colour = red: print stop' },
        { en: 'else if colour = yellow: print wait', th: 'else if colour = yellow: print wait' },
        { en: 'else if colour = green: print go', th: 'else if colour = green: print go' },
        { en: 'else: print error', th: 'else: print error' },
      ],
    },
  ],
  recap: {
    en: 'Compare blocks give true or false (in small letters). \'and\' needs both, \'or\' needs one, and \'not\' flips the answer. An \'else if\' chain runs only the first part whose test is true. \'else\' runs when none is true.',
    th: 'บล็อกเปรียบเทียบให้ true หรือ false (ตัวพิมพ์เล็ก) \'and\' ต้องจริงทั้งคู่ \'or\' จริงอันเดียวก็พอ \'not\' กลับคำตอบ ใน \'else if\' จะทำแค่ทางแรกที่เงื่อนไขจริง และ \'else\' ทำเมื่อไม่มีทางไหนจริง',
  },
  notePrompt: { en: 'How do you check an if / else if chain quickly?', th: 'จะตรวจ if / else if แบบเร็ว ๆ ได้ยังไง' },
  trap: {
    line: 8,
    code: 'else',
    habit: null,
    trap: {
      en: 'Using a separate \'if\' block for each colour. Then the last \'else\' only goes with the green test. So when we enter red, the screen shows stop, and then error too.',
      th: 'ใช้บล็อก \'if\' แยกกันทีละสี แบบนี้ \'else\' อันสุดท้ายจะจับคู่กับเงื่อนไข green อย่างเดียว พอป้อน red จอจึงขึ้น stop แล้วขึ้น error ต่ออีกบรรทัด',
    },
    rule: {
      en: 'One if / else if / else chain runs exactly one part: the first true test, or \'else\'.',
      th: 'if / else if / else ชุดเดียวทำแค่ 1 ทาง: ทางแรกที่จริง หรือ \'else\'',
    },
  },
};
