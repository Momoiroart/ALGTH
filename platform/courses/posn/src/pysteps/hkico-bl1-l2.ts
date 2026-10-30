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
    en: 'Today the keeper shares out lamp oil. Blockly\'s math blocks can divide and give decimals, find the remainder, and round numbers. When one block sits inside another, the inside block is worked out first.',
    th: 'วันนี้ผู้ดูแลแบ่งน้ำมันตะเกียง บล็อกคณิตศาสตร์ของ Blockly หารได้ละเอียดถึงทศนิยม หาเศษได้ และปัดเศษได้ ถ้าบล็อกหนึ่งซ้อนอยู่ในอีกบล็อก คอมพิวเตอร์จะคิดบล็อกข้างในก่อน',
  },
  steps: [
    {
      id: 'predict',
      phase: 'predict',
      program: 'predict',
      points: 0,
      prompt: {
        en: 'Have a guess. This one has no points. Read the blocks from top to bottom. What is the expected output?\nYou have the program\'s blocks and the answer cards.\nYour card should match the whole screen, line by line.\nPick 1, then press \'Check\'.\nYou\'ll learn: what Blockly\'s \'÷\' block gives.',
        th: 'ลองทายดูก่อน ข้อนี้ไม่คิดคะแนน อ่านบล็อกจากบนลงล่าง\nWhat is the expected output?\nผลลัพธ์ที่ได้คืออะไร\nบนจอมีบล็อกของโปรแกรมและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับจอทุกบรรทัด เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: บล็อก \'÷\' ของ Blockly ให้ค่าอะไร',
      },
      task: {
        chip: { en: 'Guess · ÷', th: 'ลองทาย · ÷' },
        look: 'blocks',
        goal: { en: 'What is the expected output? Have a guess.', th: 'ผลลัพธ์ที่ได้คืออะไร ลองทายดู' },
        steps: [
          { en: 'Read the blocks from top to bottom.', th: 'อ่านบล็อกจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'You picked 1 card and pressed [Check].', th: 'เลือก 1 ข้อและกด [ตรวจคำตอบ] แล้ว' },
        why: { en: 'You\'ll see what Blockly\'s \'÷\' block gives.', th: 'จะได้เห็นว่าบล็อก \'÷\' ของ Blockly ให้ค่าอะไร' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '3', th: '3' },
            note: { en: '÷ in Blockly keeps the decimal part.', th: '÷ ใน Blockly ไม่ทิ้งส่วนทศนิยม' },
          },
          {
            id: 'b',
            text: { en: '3.5', th: '3.5' },
            note: { en: '7 ÷ 2 = 3.5. Blockly keeps the decimal.', th: '7 ÷ 2 = 3.5 Blockly หารได้ละเอียดถึงทศนิยม' },
          },
          {
            id: 'c',
            text: { en: '4', th: '4' },
            note: {
              en: 'Nothing rounds here. Only a round block rounds.',
              th: 'ข้อนี้ไม่มีการปัดเศษ จะปัดก็ต่อเมื่อมีบล็อก round',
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
        en: '1) Press \'Next line\' until the program finishes.\n2) Tick the 2 true sentences.\nYou have the program\'s blocks and 4 sentences about it.\nYou\'re done when your 2 ticks match what the program did.\nThen press \'Check\'.\nYou\'ll learn: how a number splits into whole groups and a remainder.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ\n2) ติ๊ก 2 ข้อที่ถูก\nบนจอมีบล็อกของโปรแกรมและประโยค 4 ข้อ\nเสร็จเมื่อ 2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำจริง\nแล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: แบ่งตัวเลขเป็นกลุ่มเต็มกับเศษที่เหลือ',
      },
      task: {
        chip: { en: 'Learn · groups and a remainder', th: 'เรียนรู้ · กลุ่มเต็มกับเศษ' },
        look: 'next',
        goal: { en: 'Which 2 sentences about this program are true?', th: 'ประโยค 2 ข้อไหนที่ถูกกับโปรแกรมนี้' },
        steps: [
          { en: 'Press [Next line] until the end.', th: 'กด [บรรทัดถัดไป] จนจบ' },
          { en: 'Watch q and r in the boxes.', th: 'ดูค่า q และ r ในกล่อง' },
          { en: 'Tick 2, then press [Check].', th: 'ติ๊ก 2 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your 2 ticks match what the program did.', th: '2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำ' },
        why: { en: 'You\'ll split a number into whole groups and a remainder.', th: 'จะได้แบ่งตัวเลขเป็นกลุ่มเต็มกับเศษที่เหลือ' },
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
            note: { en: '17 ÷ 5 is 3.4. The round down block makes it 3.', th: '17 ÷ 5 ได้ 3.4 บล็อก round down (ปัดลง) ทำให้ได้ 3' },
          },
          {
            id: 'c',
            text: { en: 'remainder of 17 ÷ 5 is 2.', th: 'remainder of 17 ÷ 5 ได้ 2' },
            note: { en: '17 = 5 × 3 + 2.', th: '17 = 5 × 3 + 2' },
          },
          {
            id: 'd',
            text: { en: 'round down 3.4 gives 4.', th: 'round down 3.4 ได้ 4' },
            note: { en: 'Round down gives 3. Round up would give 4.', th: 'round down (ปัดลง) ได้ 3 ถ้าเป็น round up (ปัดขึ้น) ถึงจะได้ 4' },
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
        en: 'Read the blocks from top to bottom. What is the expected output?\nYou have the program\'s blocks and the answer cards.\nYour card should match the whole screen, line by line.\nPick 1, then press \'Check\'.\nYou\'ll learn: which block Blockly works out first when one sits inside another.',
        th: 'อ่านบล็อกจากบนลงล่าง\nWhat is the expected output?\nผลลัพธ์ที่ได้คืออะไร\nบนจอมีบล็อกของโปรแกรมและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับจอทุกบรรทัด เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: เมื่อบล็อกซ้อนกัน Blockly คิดบล็อกไหนก่อน',
      },
      task: {
        chip: { en: 'Practise · a block inside a block', th: 'ฝึก · บล็อกซ้อนบล็อก' },
        look: 'blocks',
        goal: { en: 'What is the expected output?', th: 'ผลลัพธ์ที่ได้คืออะไร' },
        steps: [
          { en: 'Read the blocks from top to bottom.', th: 'อ่านบล็อกจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches the whole screen.', th: 'ข้อที่เลือกตรงกับจอทุกบรรทัด' },
        why: { en: 'You\'ll see which block Blockly works out first.', th: 'จะได้รู้ว่า Blockly คิดบล็อกไหนก่อน' },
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
              en: '9 adds all three numbers. But the × block runs too.',
              th: '9 คือเอาทั้ง 3 จำนวนมาบวกกัน แต่บล็อก × ก็ต้องทำงานด้วย',
            },
          },
          {
            id: 'e',
            text: { en: '45', th: '45' },
            note: {
              en: 'Blocks do not join digits. The × block takes the answer of the inner block and multiplies it by 4.',
              th: 'บล็อกไม่ได้เอาตัวเลขมาต่อกัน บล็อก × เอาคำตอบของบล็อกข้างในไปคูณด้วย 4',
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
        en: 'Read the blocks from top to bottom. What is the expected output?\nYou have the program\'s blocks and the answer cards.\nYour card should match the whole screen, line by line.\nPick 1, then press \'Check\'.\nYou\'ll learn: how Blockly\'s \'round\' handles a half.',
        th: 'อ่านบล็อกจากบนลงล่าง\nWhat is the expected output?\nผลลัพธ์ที่ได้คืออะไร\nบนจอมีบล็อกของโปรแกรมและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับจอทุกบรรทัด เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: บล็อก \'round\' ของ Blockly ปัด .5 อย่างไร',
      },
      task: {
        chip: { en: 'Practise · round', th: 'ฝึก · round' },
        look: 'blocks',
        goal: { en: 'What is the expected output?', th: 'ผลลัพธ์ที่ได้คืออะไร' },
        steps: [
          { en: 'Read the blocks from top to bottom.', th: 'อ่านบล็อกจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches the whole screen.', th: 'ข้อที่เลือกตรงกับจอทุกบรรทัด' },
        why: { en: 'You\'ll see how Blockly\'s \'round\' handles a half.', th: 'จะได้รู้ว่า \'round\' ของ Blockly ปัด .5 ยังไง' },
      },
      hint: {
        en: '10 ÷ 4 is exactly half way. Which way does Blockly round a half?',
        th: '10 ÷ 4 ลงท้ายด้วย .5 พอดี (อยู่กึ่งกลางระหว่างสองจำนวน) Blockly ปัด .5 ขึ้นหรือลง',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '2', th: '2' },
            note: {
              en: 'Blockly rounds a half up. (Python would give 2 here.)',
              th: 'Blockly ปัด .5 ขึ้น (ถ้าเป็น Python จะได้ 2)',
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
            note: { en: '10 ÷ 4 = 2.5, and round takes a half up to 3.', th: '10 ÷ 4 = 2.5 แล้ว round ปัด .5 ขึ้นเป็น 3' },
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
        en: 'Imagine one block is different (you don\'t edit the blocks): \'remainder of 20 ÷ 6\' becomes \'20 ÷ 6\'. What is the expected output?\nYou have the blocks before the change and the answer cards.\nYour card should match the whole screen after the change, line by line.\nPick 1, then press \'Check\'.\nYou\'ll learn: how \'÷\' and \'remainder of\' differ.',
        th: 'ลองนึกว่ามีบล็อกเปลี่ยนไป 1 อัน (ไม่ต้องแก้บล็อกจริง): \'remainder of 20 ÷ 6\' เปลี่ยนเป็น \'20 ÷ 6\'\nWhat is the expected output?\nผลลัพธ์ที่ได้คืออะไร\nบนจอมีบล็อกแบบก่อนเปลี่ยนและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับจอหลังเปลี่ยนบล็อก ทุกบรรทัด เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: \'÷\' กับ \'remainder of\' ต่างกันอย่างไร',
      },
      task: {
        chip: { en: 'Practise · replace a block', th: 'ฝึก · เปลี่ยนบล็อก' },
        look: 'blocks',
        goal: { en: 'Change one block in your head. What is the expected output?', th: 'ลองนึกว่าบล็อก 1 อันเปลี่ยนไป ผลลัพธ์จะเป็นอะไร' },
        steps: [
          { en: 'Find \'remainder of 20 ÷ 6\'.', th: 'หา \'remainder of 20 ÷ 6\'' },
          { en: 'Imagine it is \'20 ÷ 6\'.', th: 'นึกว่าบล็อกนั้นเป็น \'20 ÷ 6\'' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches the changed program.', th: 'ข้อที่เลือกตรงกับโปรแกรมที่เปลี่ยนแล้ว' },
        why: { en: 'You\'ll see how \'÷\' and \'remainder of\' are different.', th: 'จะได้รู้ว่า \'÷\' กับ \'remainder of\' ต่างกันยังไง' },
      },
      hint: { en: 'Blockly prints every digit of a long decimal.', th: 'Blockly พิมพ์ทศนิยมยาว ๆ ออกมาทุกหลัก' },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          { id: 'a', text: { en: '3', th: '3' }, note: { en: '÷ keeps the decimal part.', th: '÷ ไม่ทิ้งส่วนทศนิยม' } },
          {
            id: 'b',
            text: { en: '3.3333333333333335', th: '3.3333333333333335' },
            note: {
              en: '20 ÷ 6 = 3.333… Blockly prints every digit the computer keeps. The last one is a 5.',
              th: '20 ÷ 6 = 3.333… Blockly พิมพ์ทุกหลักที่คอมพิวเตอร์จำไว้ หลักสุดท้ายเป็น 5',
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
        en: 'Fix the blocks. They should read three numbers and print their average.\nYou have blocks that read a, b and c, and a print block with math blocks inside it.\nYou\'re done when the example works: we enter 4, 8 and 9, so the screen should show 7.\nPress \'Run\' first, then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to work out an average with math blocks.',
        th: 'แก้บล็อกให้ถูก โปรแกรมควรรับค่าตัวเลข 3 ตัว (ให้คนพิมพ์เข้ามา) แล้วพิมพ์ค่าเฉลี่ย\nบนจอมีบล็อกรับค่า a, b และ c กับบล็อก print ที่มีบล็อกคณิตศาสตร์อยู่ข้างใน\nเสร็จเมื่อตัวอย่างนี้ผ่าน: ป้อน 4, 8 และ 9 จอควรขึ้น 7\n{learner} กด \'รัน\' ดูก่อน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: หาค่าเฉลี่ยด้วยบล็อกคณิตศาสตร์',
      },
      task: {
        chip: { en: 'Fix · an average', th: 'แก้บั๊ก · ค่าเฉลี่ย' },
        look: 'blocks',
        goal: { en: 'Print the average of a, b and c.', th: 'ให้พิมพ์ค่าเฉลี่ยของ a, b และ c' },
        steps: [
          { en: 'Press [Run] and enter 4, 8, 9.', th: 'กด [รัน] แล้วป้อน 4, 8, 9' },
          { en: 'Fix the math blocks inside \'print\'.', th: 'แก้บล็อกคณิตศาสตร์ใน \'print\'' },
          { en: 'Press [Run] again, then [Check].', th: 'กด [รัน] อีกครั้ง แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Enter 4, 8, 9: it shows 7.', th: 'ป้อน 4, 8, 9 แล้วจอขึ้น 7' },
        why: { en: 'You\'ll work out an average with math blocks.', th: 'จะได้หาค่าเฉลี่ยด้วยบล็อกคณิตศาสตร์' },
      },
      hint: {
        en: 'Press \'Run\'. The screen shows 15, because the program divides only c by 3. For an average, add everything first, then divide.',
        th: 'กด \'รัน\' จอขึ้น 15 เพราะโปรแกรมเอาแค่ c ไปหารด้วย 3 ค่าเฉลี่ยต้องบวกทั้งหมดก่อน แล้วค่อยหาร',
      },
      ask: {
        kind: 'code',
        mode: 'fix',
        starter: '{"blocks":{"languageVersion":0,"blocks":[{"type":"variables_set","fields":{"VAR":{"id":"a"}},"inputs":{"VALUE":{"block":{"type":"text_prompt_ext","fields":{"TYPE":"NUMBER"},"inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"a?"}}}}}}},"next":{"block":{"type":"variables_set","fields":{"VAR":{"id":"b"}},"inputs":{"VALUE":{"block":{"type":"text_prompt_ext","fields":{"TYPE":"NUMBER"},"inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"b?"}}}}}}},"next":{"block":{"type":"variables_set","fields":{"VAR":{"id":"c"}},"inputs":{"VALUE":{"block":{"type":"text_prompt_ext","fields":{"TYPE":"NUMBER"},"inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"c?"}}}}}}},"next":{"block":{"type":"text_print","inputs":{"TEXT":{"block":{"type":"math_arithmetic","fields":{"OP":"ADD"},"inputs":{"A":{"block":{"type":"variables_get","fields":{"VAR":{"id":"a"}}}},"B":{"block":{"type":"math_arithmetic","fields":{"OP":"ADD"},"inputs":{"A":{"block":{"type":"variables_get","fields":{"VAR":{"id":"b"}}}},"B":{"block":{"type":"math_arithmetic","fields":{"OP":"DIVIDE"},"inputs":{"A":{"block":{"type":"variables_get","fields":{"VAR":{"id":"c"}}}},"B":{"block":{"type":"math_number","fields":{"NUM":3}}}}}}}}}}}}}}}}}}},"x":0,"y":0}]},"variables":[{"name":"a","id":"a"},{"name":"b","id":"b"},{"name":"c","id":"c"}]}',
        visibleCases: [{ id: 'case-1', input: ['4', '8', '9'], expected: ['7'] }],
        skeleton: '{"blocks":{"languageVersion":0,"blocks":[{"type":"variables_set","fields":{"VAR":{"id":"a"}},"inputs":{"VALUE":{"block":{"type":"text_prompt_ext","fields":{"TYPE":"NUMBER"},"inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"a?"}}}}}}},"next":{"block":{"type":"variables_set","fields":{"VAR":{"id":"b"}},"inputs":{"VALUE":{"block":{"type":"text_prompt_ext","fields":{"TYPE":"NUMBER"},"inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"b?"}}}}}}},"next":{"block":{"type":"variables_set","fields":{"VAR":{"id":"c"}},"inputs":{"VALUE":{"block":{"type":"text_prompt_ext","fields":{"TYPE":"NUMBER"},"inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"c?"}}}}}}},"next":{"block":{"type":"text_print","inputs":{"TEXT":{"block":{"type":"math_arithmetic","fields":{"OP":"DIVIDE"},"inputs":{"A":{"block":{"type":"blank"}},"B":{"block":{"type":"math_number","fields":{"NUM":3}}}}}}}}}}}}},"x":0,"y":0}]},"variables":[{"name":"a","id":"a"},{"name":"b","id":"b"},{"name":"c","id":"c"}]}',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 2,
      prompt: {
        en: 'Read a number of minutes m (a whole number, 0 or more). Print the whole hours, then the minutes left over.\nYou have one block that reads m.\nYou\'re done when the example works: we enter 135, so the screen should show 2, then 15.\nBuild it with blocks, press \'Run\' to try it, then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to split minutes into whole hours and minutes left over.',
        th: 'รับค่าจำนวนนาที m (จำนวนเต็ม ตั้งแต่ 0 ขึ้นไป) แล้วพิมพ์จำนวนชั่วโมงเต็ม ตามด้วยนาทีที่เหลือ\nบนจอมีบล็อกรับค่า m ให้แล้ว 1 อัน\nเสร็จเมื่อตัวอย่างนี้ผ่าน: ป้อน 135 จอควรขึ้น 2 แล้ว 15\n{learner} ต่อบล็อกเอง กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: แบ่งนาทีเป็นชั่วโมงเต็มกับนาทีที่เหลือ',
      },
      task: {
        chip: { en: 'Write · hours and minutes', th: 'เขียนเอง · ชั่วโมงกับนาที' },
        look: 'blocks',
        goal: { en: 'Print the whole hours in m minutes, then the minutes left.', th: 'พิมพ์จำนวนชั่วโมงเต็มใน m นาที แล้วพิมพ์นาทีที่เหลือ' },
        steps: [
          { en: 'Build on the block that reads m.', th: 'ต่อจากบล็อกที่รับค่า m' },
          { en: 'Press [Run] and enter 135.', th: 'กด [รัน] แล้วป้อน 135' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Enter 135: it shows 2, then 15.', th: 'ป้อน 135 จอขึ้น 2 แล้ว 15' },
        why: { en: 'You\'ll split minutes into whole hours and minutes left over.', th: 'จะได้แบ่งนาทีเป็นชั่วโมงเต็มกับนาทีที่เหลือ' },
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
        skeleton: '{"blocks":{"languageVersion":0,"blocks":[{"type":"variables_set","fields":{"VAR":{"id":"m"}},"inputs":{"VALUE":{"block":{"type":"text_prompt_ext","fields":{"TYPE":"NUMBER"},"inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"m?"}}}}}}},"next":{"block":{"type":"text_print","inputs":{"TEXT":{"block":{"type":"math_round","fields":{"OP":"ROUNDDOWN"},"inputs":{"NUM":{"block":{"type":"math_arithmetic","fields":{"OP":"DIVIDE"},"inputs":{"A":{"block":{"type":"variables_get","fields":{"VAR":{"id":"m"}}}},"B":{"block":{"type":"blank"}}}}}}}}},"next":{"block":{"type":"text_print","inputs":{"TEXT":{"block":{"type":"math_modulo","inputs":{"DIVIDEND":{"block":{"type":"variables_get","fields":{"VAR":{"id":"m"}}}},"DIVISOR":{"block":{"type":"blank"}}}}}}}}}},"x":0,"y":0}]},"variables":[{"name":"m","id":"m"}]}',
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      program: 'challenge',
      points: 5,
      prompt: {
        en: 'Challenge, in the HKICO style! Read the blocks from top to bottom. What is the expected output?\nYou have the program\'s blocks and the answer cards.\nYour card should match the whole screen, line by line.\nPick 1, then press \'Check\'.\nStuck? Open \'Hint 1\' below.\nYou\'ll learn: to tell \'round\', \'round down\' and \'remainder of\' apart.',
        th: 'โจทย์ท้าทายแบบ HKICO! อ่านบล็อกจากบนลงล่าง\nWhat is the expected output?\nผลลัพธ์ที่ได้คืออะไร\nบนจอมีบล็อกของโปรแกรมและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับจอทุกบรรทัด เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย\nสิ่งที่จะได้เรียนรู้: บอกความต่างของ \'round\', \'round down\' และ \'remainder of\'',
      },
      task: {
        chip: { en: 'Challenge · rounding', th: 'ท้าทาย · การปัดเศษ' },
        look: 'blocks',
        goal: { en: 'HKICO style: what is the expected output?', th: 'แบบ HKICO: ผลลัพธ์ที่ได้คืออะไร' },
        steps: [
          { en: 'Write q and r after each block.', th: 'จดค่า q และ r หลังแต่ละบล็อก' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? [Hint 1] is free.', th: 'ติดอยู่ใช่ไหม เปิด [คำใบ้ 1] ได้ฟรี' },
        ],
        done: { en: 'Your card matches the whole screen.', th: 'ข้อที่เลือกตรงกับจอทุกบรรทัด' },
        why: { en: 'You\'ll tell \'round\', \'round down\' and \'remainder of\' apart.', th: 'จะได้แยก \'round\', \'round down\' และ \'remainder of\' ออกจากกัน' },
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
              th: 'บล็อกสุดท้ายคือ \'round\' ไม่ใช่ \'round down\' 5.75 จึงปัดเป็น 6',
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
            note: { en: 'q is already rounded down to 5 when the + block uses it.', th: 'q ปัดลงเป็น 5 ไปแล้ว ก่อนที่บล็อก + จะเอาไปใช้' },
          },
          {
            id: 'e',
            text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' },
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
    en: '\'÷\' keeps the decimal part. \'remainder of\' gives what is left. \'round\', \'round up\' and \'round down\' make a whole number, and round takes a half up. The block inside is worked out first.',
    th: '\'÷\' ไม่ทิ้งส่วนทศนิยม \'remainder of\' ให้เศษที่เหลือ ส่วน \'round\' / \'round up\' / \'round down\' ทำให้เป็นจำนวนเต็ม (round ปัด .5 ขึ้น) และบล็อกที่อยู่ข้างในจะคิดก่อนเสมอ',
  },
  notePrompt: {
    en: 'How do you check a round down and remainder answer quickly?',
    th: 'จะตรวจคำตอบของ round down กับ remainder แบบเร็ว ๆ ได้ยังไง',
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
