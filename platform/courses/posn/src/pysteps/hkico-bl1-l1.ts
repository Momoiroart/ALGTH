// HKICO BL1 L1: Variables: set, change and print (HKICO Blockly module 1, values and blocks; the Owner 24 Oct 11:40: 15
// points, the paper's stem "What is the expected output?"). Our own HKICO-style steps with 5 cards (A-E); the change step
// asks about the program after one block changes. The fix and write steps are real blocks in the block workspace (the
// Owner 25 Oct): the child's program runs on the server's cases, the first one shown with its expected screen.
// The challenge is our own stand-in in the paper's style, not a paper question: the real paper questions wait for a person to
// read the crops (lesson 5). Recorded with Blockly 13.3.0's JavaScript generator (src/blocks/run.ts); the right answers are
// in pysteps-keys/hkico-bl1-l1.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoBl1L1: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-bl1-l1',
  module: 'hkico-bl-values',
  order: 1,
  time: 20,
  language: 'blockly',
  title: { en: 'Variables: set, change and print', th: 'ตัวแปร: set, change และ print' },
  story: {
    en: 'Wun is training for the HKICO Blockly paper at the Beacon. The keeper\'s signal board is made of blocks. They run one at a time, from the top down.',
    th: 'วุ้นฝึกทำข้อสอบ HKICO Blockly ที่ประภาคาร กระดานสัญญาณของผู้ดูแลสร้างจากบล็อก บล็อกจะทำงานทีละอัน จากบนลงล่าง',
  },
  steps: [
    {
      id: 'predict',
      phase: 'predict',
      program: 'predict',
      points: 0,
      prompt: {
        en: 'Have a guess. This one has no points. Read the blocks from top to bottom. What is the expected output?\nYou have the program\'s blocks and the answer cards.\nYour card should match the whole screen, line by line.\nPick 1, then press \'Check\'.\nYou\'ll learn: what \'change … by\' does to a variable.',
        th: 'ลองทายดูก่อน ข้อนี้ไม่คิดคะแนน อ่านบล็อกจากบนลงล่าง\nWhat is the expected output?\nผลลัพธ์ที่ได้คืออะไร\nบนจอมีบล็อกของโปรแกรมและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับจอทุกบรรทัด เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: บล็อก \'change … by\' ทำอะไรกับตัวแปร',
      },
      task: {
        chip: { en: 'Guess · change by', th: 'ลองทาย · change by' },
        look: 'blocks',
        goal: { en: 'What is the expected output? Have a guess.', th: 'ผลลัพธ์ที่ได้คืออะไร ลองทายดู' },
        steps: [
          { en: 'Read the blocks from top to bottom.', th: 'อ่านบล็อกจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'You picked 1 card and pressed [Check].', th: 'เลือก 1 ข้อและกด [ตรวจคำตอบ] แล้ว' },
        why: { en: 'You\'ll see what \'change … by\' does to a variable.', th: 'จะได้เห็นว่า \'change … by\' ทำอะไรกับตัวแปร' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '5', th: '5' },
            note: {
              en: '\'change a by 3\' runs before the print, so a is no longer 5.',
              th: '\'change a by 3\' ทำงานก่อน print ตอนพิมพ์ a จึงไม่ใช่ 5 แล้ว',
            },
          },
          {
            id: 'b',
            text: { en: '3', th: '3' },
            note: {
              en: '\'change by\' adds to a. Only \'set\' would replace it with 3.',
              th: '\'change by\' บวกเพิ่มเข้าไปใน a ถ้าเป็น \'set\' ถึงจะเปลี่ยน a เป็น 3 เลย',
            },
          },
          {
            id: 'c',
            text: { en: '8', th: '8' },
            note: {
              en: 'a starts at 5, change by 3 adds 3: 5 + 3 = 8.',
              th: 'a เริ่มที่ 5 แล้ว change by 3 บวกเพิ่ม 3: 5 + 3 = 8',
            },
          },
          {
            id: 'd',
            text: { en: '53', th: '53' },
            note: {
              en: 'That would be joining text. \'change by\' adds numbers.',
              th: 'นั่นคือการต่อข้อความ แต่ \'change by\' บวกตัวเลข',
            },
          },
          {
            id: 'e',
            text: { en: '15', th: '15' },
            note: { en: '\'change by\' adds, it does not multiply.', th: '\'change by\' บวก ไม่ได้คูณ' },
          },
        ],
      },
    },
    {
      id: 'copy',
      phase: 'learn',
      program: 'copy',
      runner: 'copy',
      points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes.\n2) Tick the 2 true sentences.\nYou have the program\'s blocks and 4 sentences about it.\nYou\'re done when your 2 ticks match what the program did.\nThen press \'Check\'.\nYou\'ll learn: what \'set y to x\' puts into y, and when.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ\n2) ติ๊ก 2 ข้อที่ถูก\nบนจอมีบล็อกของโปรแกรมและประโยค 4 ข้อ\nเสร็จเมื่อ 2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำจริง\nแล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: \'set y to x\' ใส่ค่าอะไรลงใน y และใส่ตอนไหน',
      },
      task: {
        chip: { en: 'Learn · set y to x', th: 'เรียนรู้ · set y to x' },
        look: 'next',
        goal: { en: 'Which 2 sentences about this program are true?', th: 'ประโยค 2 ข้อไหนที่ถูกกับโปรแกรมนี้' },
        steps: [
          { en: 'Press [Next line] until the end.', th: 'กด [บรรทัดถัดไป] จนจบ' },
          { en: 'Watch x and y in the boxes.', th: 'ดูค่า x และ y ในกล่อง' },
          { en: 'Tick 2, then press [Check].', th: 'ติ๊ก 2 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your 2 ticks match what the program did.', th: '2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำ' },
        why: { en: 'You\'ll see what \'set y to x\' puts into y, and when.', th: 'จะได้รู้ว่า \'set y to x\' ใส่ค่าอะไรลงใน y และใส่ตอนไหน' },
      },
      hint: {
        en: 'When \'set y to x\' runs, y gets the value x has at that moment.',
        th: 'ตอนที่ \'set y to x\' ทำงาน y ได้ค่าที่ x มีในตอนนั้น',
      },
      ask: {
        kind: 'choice',
        mode: 'true',
        many: true,
        count: 2,
        options: [
          {
            id: 'a',
            text: { en: 'y keeps 4 after x changes.', th: 'y ยังเป็น 4 หลังจาก x เปลี่ยน' },
            note: {
              en: 'y got a copy of 4. Changing x later does not touch y.',
              th: 'y ได้ค่า 4 ไปแล้ว ถ้าเปลี่ยน x ทีหลัง y ก็ไม่เปลี่ยนตาม',
            },
          },
          {
            id: 'b',
            text: { en: '\'print y\' shows 6.', th: '\'print y\' แสดง 6' },
            note: { en: 'Only x became 6. y is still 4.', th: 'มีแค่ x ที่กลายเป็น 6 ส่วน y ยังเป็น 4' },
          },
          {
            id: 'c',
            text: { en: '\'change x by 2\' adds 2 to x.', th: '\'change x by 2\' บวก 2 เข้าไปใน x' },
            note: { en: 'x goes from 4 to 6.', th: 'x เปลี่ยนจาก 4 เป็น 6' },
          },
          {
            id: 'd',
            text: { en: '\'set y to x\' links y to x for ever.', th: '\'set y to x\' ผูก y ไว้กับ x ตลอดไป' },
            note: {
              en: 'It copies the value once, when the block runs.',
              th: 'บล็อกนี้คัดลอกค่าครั้งเดียว ตอนที่บล็อกทำงาน',
            },
          },
        ],
      },
    },
    {
      id: 'order',
      phase: 'practise',
      program: 'order',
      points: 1,
      prompt: {
        en: 'Read the blocks from top to bottom. What is the expected output?\nYou have the program\'s blocks and the answer cards.\nYour card should match the whole screen, line by line.\nPick 1, then press \'Check\'.\nYou\'ll learn: to follow one variable down the blocks.',
        th: 'อ่านบล็อกจากบนลงล่าง\nWhat is the expected output?\nผลลัพธ์ที่ได้คืออะไร\nบนจอมีบล็อกของโปรแกรมและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับจอทุกบรรทัด เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ไล่ค่าตัวแปร 1 ตัวไปตามบล็อกจากบนลงล่าง',
      },
      task: {
        chip: { en: 'Practise · one variable', th: 'ฝึก · ตัวแปร 1 ตัว' },
        look: 'blocks',
        goal: { en: 'What is the expected output?', th: 'ผลลัพธ์ที่ได้คืออะไร' },
        steps: [
          { en: 'Read the blocks from top to bottom.', th: 'อ่านบล็อกจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches the whole screen.', th: 'ข้อที่เลือกตรงกับจอทุกบรรทัด' },
        why: { en: 'You\'ll follow one variable down the blocks.', th: 'จะได้ไล่ค่าตัวแปร 1 ตัวจากบนลงล่าง' },
      },
      hint: { en: 'Work down the blocks and write n after each one.', th: 'ไล่บล็อกจากบนลงล่าง แล้วจดค่า n หลังแต่ละบล็อก' },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '10\n20', th: '10\n20' },
            note: { en: '\'change n by -4\' runs before the first print.', th: '\'change n by -4\' ทำงานก่อน print แรก' },
          },
          {
            id: 'b',
            text: { en: '14\n28', th: '14\n28' },
            note: { en: 'Changing by -4 takes 4 away. It does not add 4.', th: 'change by -4 คือลบออก 4 ไม่ใช่บวก 4' },
          },
          {
            id: 'c',
            text: { en: '6\n20', th: '6\n20' },
            note: {
              en: 'n × 2 uses n as it is now (6), not the first 10.',
              th: 'n × 2 ใช้ค่า n ในตอนนั้น (6) ไม่ใช่ 10 ตอนแรก',
            },
          },
          {
            id: 'd',
            text: { en: '6\n12', th: '6\n12' },
            note: {
              en: 'n becomes 10 - 4 = 6, so 6 shows on the screen. Then n becomes 6 × 2 = 12, and 12 shows too.',
              th: 'n กลายเป็น 10 - 4 = 6 จอจึงขึ้น 6 ก่อน แล้ว n กลายเป็น 6 × 2 = 12 จอจึงขึ้น 12 ต่อ',
            },
          },
          {
            id: 'e',
            text: { en: '12', th: '12' },
            note: {
              en: 'There are two \'print\' blocks, so the screen shows two lines.',
              th: 'มีบล็อก \'print\' 2 อัน จึงพิมพ์ 2 บรรทัด',
            },
          },
        ],
      },
    },
    {
      id: 'swap',
      phase: 'practise',
      program: 'swap',
      points: 1,
      prompt: {
        en: 'Read the blocks from top to bottom. What is the expected output?\nYou have the program\'s blocks and the answer cards.\nYour card should match the whole screen, line by line.\nPick 1, then press \'Check\'.\nYou\'ll learn: how two \'set\' blocks in a row work together.',
        th: 'อ่านบล็อกจากบนลงล่าง\nWhat is the expected output?\nผลลัพธ์ที่ได้คืออะไร\nบนจอมีบล็อกของโปรแกรมและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับจอทุกบรรทัด เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: บล็อก \'set\' 2 อันที่ต่อกันทำงานร่วมกันอย่างไร',
      },
      task: {
        chip: { en: 'Practise · two set blocks', th: 'ฝึก · set 2 อันต่อกัน' },
        look: 'blocks',
        goal: { en: 'What is the expected output?', th: 'ผลลัพธ์ที่ได้คืออะไร' },
        steps: [
          { en: 'Read the blocks from top to bottom.', th: 'อ่านบล็อกจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches the whole screen.', th: 'ข้อที่เลือกตรงกับจอทุกบรรทัด' },
        why: { en: 'You\'ll see how two \'set\' blocks in a row work together.', th: 'จะได้เห็นว่าบล็อก \'set\' 2 อันที่ต่อกันทำงานร่วมกันยังไง' },
      },
      hint: {
        en: 'After \'set a to b\', what is in a? Then what does \'set b to a\' copy?',
        th: 'หลัง \'set a to b\' ใน a มีค่าอะไร แล้ว \'set b to a\' คัดลอกค่าอะไร',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '2\n1', th: '2\n1' },
            note: {
              en: 'Swapping two values needs a third variable to hold one of them. Here a is already 2 when b copies it.',
              th: 'ถ้าจะสลับค่ากันจริง ๆ ต้องมีตัวแปรตัวที่ 3 ช่วยเก็บค่าไว้ก่อน แต่ข้อนี้ ตอนที่ b คัดลอกค่าจาก a นั้น a เป็น 2 ไปแล้ว',
            },
          },
          {
            id: 'b',
            text: { en: '2\n2', th: '2\n2' },
            note: {
              en: 'a becomes 2 (from b). Then b copies a, and a is now 2.',
              th: 'a กลายเป็น 2 (จาก b) แล้ว b คัดลอกค่า a ที่ตอนนี้เป็น 2 ไปแล้ว',
            },
          },
          {
            id: 'c',
            text: { en: '1\n2', th: '1\n2' },
            note: { en: 'The two set blocks in the middle do change a.', th: 'บล็อก set 2 อันตรงกลางเปลี่ยนค่า a จริง' },
          },
          {
            id: 'd',
            text: { en: '1\n1', th: '1\n1' },
            note: {
              en: 'a gets 2 first, so 1 is gone before b copies a.',
              th: 'a ได้ค่า 2 ก่อน ค่า 1 จึงหายไปก่อนที่ b จะคัดลอก a',
            },
          },
          {
            id: 'e',
            text: { en: 'Error', th: 'Error' },
            note: {
              en: 'You can set a variable to another variable. That works fine.',
              th: 'ใช้ set เอาค่าจากตัวแปรอื่นมาใส่ได้ตามปกติ',
            },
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
        en: 'Imagine one block is different (you don\'t edit the blocks): the second \'change total by 7\' becomes \'set total to 7\'. What is the expected output?\nYou have the blocks before the change and the answer cards.\nYour card should match the whole screen after the change, line by line.\nPick 1, then press \'Check\'.\nYou\'ll learn: how \'set\' and \'change by\' differ.',
        th: 'ลองนึกว่ามีบล็อกเปลี่ยนไป 1 อัน (ไม่ต้องแก้บล็อกจริง): \'change total by 7\' อันที่ 2 เปลี่ยนเป็น \'set total to 7\'\nWhat is the expected output?\nผลลัพธ์ที่ได้คืออะไร\nบนจอมีบล็อกแบบก่อนเปลี่ยนและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับจอหลังเปลี่ยนบล็อก ทุกบรรทัด เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: \'set\' กับ \'change by\' ต่างกันอย่างไร',
      },
      task: {
        chip: { en: 'Practise · replace a block', th: 'ฝึก · เปลี่ยนบล็อก' },
        look: 'blocks',
        goal: { en: 'Change one block in your head. What is the expected output?', th: 'ลองนึกว่าบล็อก 1 อันเปลี่ยนไป ผลลัพธ์จะเป็นอะไร' },
        steps: [
          { en: 'Find the second \'change total by 7\'.', th: 'หา \'change total by 7\' อันที่ 2' },
          { en: 'Imagine it is \'set total to 7\'.', th: 'นึกว่าบล็อกนั้นเป็น \'set total to 7\'' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches the changed program.', th: 'ข้อที่เลือกตรงกับโปรแกรมที่เปลี่ยนแล้ว' },
        why: { en: 'You\'ll see how \'set\' and \'change by\' are different.', th: 'จะได้รู้ว่า \'set\' กับ \'change by\' ต่างกันยังไง' },
      },
      hint: { en: '\'set\' throws the old value away.', th: '\'set\' ทิ้งค่าเดิมไป' },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '14', th: '14' },
            note: { en: 'That is the output before the change.', th: 'นั่นคือผลก่อนเปลี่ยนบล็อก' },
          },
          {
            id: 'b',
            text: { en: '0', th: '0' },
            note: {
              en: 'The new \'set\' gives total a number, and that number is not 0.',
              th: '\'set\' อันใหม่ให้ค่าตัวเลขกับ total และตัวเลขนั้นไม่ใช่ 0',
            },
          },
          {
            id: 'c',
            text: { en: '7', th: '7' },
            note: {
              en: 'total becomes 7, then \'set total to 7\' replaces it with 7 again.',
              th: 'total กลายเป็น 7 แล้ว \'set total to 7\' แทนที่ด้วย 7 อีกครั้ง',
            },
          },
          {
            id: 'd',
            text: { en: '21', th: '21' },
            note: {
              en: '\'set\' does not add. Only \'change by\' adds.',
              th: '\'set\' ไม่ได้บวกเพิ่ม มีแค่ \'change by\' ที่บวก',
            },
          },
          {
            id: 'e',
            text: { en: '77', th: '77' },
            note: { en: 'Numbers add up. They do not join like text.', th: 'ตัวเลขจะบวกกัน ไม่ได้เอามาต่อกันแบบข้อความ' },
          },
        ],
      },
    },
    {
      id: 'fix',
      phase: 'fix',
      points: 2,
      prompt: {
        en: 'Fix the blocks. The keeper\'s score s gets 5 bonus points: read s (a whole number) and print the new score.\nYou have 4 blocks: they read s, set bonus to 5, use a \'change … by\' block, and print s.\nYou\'re done when the example works: we enter 10, so the screen should show 15.\nPress \'Run\' first, then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to use \'change … by\' to update a score.',
        th: 'แก้บล็อกให้ถูก คะแนน s ของผู้ดูแลได้โบนัสเพิ่ม 5 คะแนน รับค่า s (ให้คนพิมพ์จำนวนเต็มเข้ามา) แล้วพิมพ์คะแนนใหม่\nบนจอมีบล็อก 4 อัน: บล็อกรับค่า s, บล็อกตั้ง bonus เป็น 5, บล็อก \'change … by\' และบล็อกพิมพ์ s\nเสร็จเมื่อตัวอย่างนี้ผ่าน: ป้อน 10 จอควรขึ้น 15\n{learner} กด \'รัน\' ดูก่อน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: ใช้ \'change … by\' เพิ่มคะแนน',
      },
      task: {
        chip: { en: 'Fix · change by', th: 'แก้บั๊ก · change by' },
        look: 'blocks',
        goal: { en: 'Add the bonus to the score s. Right now it prints 10.', th: 'บวกโบนัสเข้าคะแนน s (ตอนนี้จอขึ้น 10)' },
        steps: [
          { en: 'Press [Run] and enter 10.', th: 'กด [รัน] แล้วป้อน 10' },
          { en: 'Fix the \'change … by\' block.', th: 'แก้บล็อก \'change … by\'' },
          { en: 'Press [Run] again, then [Check].', th: 'กด [รัน] อีกครั้ง แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Enter 10 and the screen shows 15.', th: 'ป้อน 10 แล้วจอขึ้น 15' },
        why: { en: 'You\'ll use \'change … by\' to update a score.', th: 'จะได้ใช้ \'change … by\' เพิ่มคะแนน' },
      },
      hint: {
        en: 'Press \'Run\' and enter 10. The screen shows 10. Which variable does \'change … by\' add to?',
        th: 'กด \'รัน\' แล้วป้อน 10 จอขึ้น 10 บล็อก \'change … by\' บวกเพิ่มให้ตัวแปรไหนอยู่',
      },
      ask: {
        kind: 'code',
        mode: 'fix',
        starter: '{"blocks":{"languageVersion":0,"blocks":[{"type":"variables_set","fields":{"VAR":{"id":"s"}},"inputs":{"VALUE":{"block":{"type":"text_prompt_ext","fields":{"TYPE":"NUMBER"},"inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"s?"}}}}}}},"next":{"block":{"type":"variables_set","fields":{"VAR":{"id":"bonus"}},"inputs":{"VALUE":{"block":{"type":"math_number","fields":{"NUM":5}}}},"next":{"block":{"type":"math_change","fields":{"VAR":{"id":"bonus"}},"inputs":{"DELTA":{"block":{"type":"variables_get","fields":{"VAR":{"id":"s"}}}}},"next":{"block":{"type":"text_print","inputs":{"TEXT":{"block":{"type":"variables_get","fields":{"VAR":{"id":"s"}}}}}}}}}}},"x":0,"y":0}]},"variables":[{"name":"s","id":"s"},{"name":"bonus","id":"bonus"}]}',
        visibleCases: [{ id: 'case-1', input: ['10'], expected: ['15'] }],
        skeleton: '{"blocks":{"languageVersion":0,"blocks":[{"type":"variables_set","fields":{"VAR":{"id":"s"}},"inputs":{"VALUE":{"block":{"type":"text_prompt_ext","fields":{"TYPE":"NUMBER"},"inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"s?"}}}}}}},"next":{"block":{"type":"variables_set","fields":{"VAR":{"id":"bonus"}},"inputs":{"VALUE":{"block":{"type":"math_number","fields":{"NUM":5}}}},"next":{"block":{"type":"math_change","fields":{"VAR":{"id":"s"}},"inputs":{"DELTA":{"block":{"type":"blank"}}},"next":{"block":{"type":"text_print","inputs":{"TEXT":{"block":{"type":"variables_get","fields":{"VAR":{"id":"s"}}}}}}}}}}},"x":0,"y":0}]},"variables":[{"name":"s","id":"s"},{"name":"bonus","id":"bonus"}]}',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 2,
      prompt: {
        en: 'Read a number n. Print n, then change n by 5 and print n again.\nYou have one block that reads n.\nYou\'re done when the example works: we enter 8, so the screen should show 8, then 13.\nBuild it with blocks, press \'Run\' to try it, then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to print a variable before and after it changes.',
        th: 'รับค่าตัวเลข n แล้วพิมพ์ n จากนั้นเพิ่ม n อีก 5 (change n by 5) แล้วพิมพ์ n อีกครั้ง\nบนจอมีบล็อกรับค่า n ให้แล้ว 1 อัน\nเสร็จเมื่อตัวอย่างนี้ผ่าน: ป้อน 8 จอควรขึ้น 8 แล้ว 13\n{learner} ต่อบล็อกเอง กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: พิมพ์ค่าตัวแปรทั้งก่อนและหลังเปลี่ยนค่า',
      },
      task: {
        chip: { en: 'Write · print before and after', th: 'เขียนเอง · พิมพ์ก่อนและหลัง' },
        look: 'blocks',
        goal: { en: 'Print n, add 5 to it, then print n again.', th: 'พิมพ์ n เพิ่ม n อีก 5 แล้วพิมพ์ n อีกครั้ง' },
        steps: [
          { en: 'Build on the block that reads n.', th: 'ต่อจากบล็อกที่รับค่า n' },
          { en: 'Press [Run] and enter 8.', th: 'กด [รัน] แล้วป้อน 8' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Enter 8: it shows 8, then 13.', th: 'ป้อน 8 จอขึ้น 8 แล้ว 13' },
        why: { en: 'You\'ll print a variable before and after it changes.', th: 'จะได้พิมพ์ค่าตัวแปรทั้งก่อนและหลังเปลี่ยนค่า' },
      },
      hint: {
        en: '\'change n by 5\' adds 5 to n. Print n once before it and once after it.',
        th: '\'change n by 5\' บวก 5 เข้าไปใน n ให้พิมพ์ n ก่อนบล็อกนี้ 1 ครั้ง และหลังบล็อกนี้อีก 1 ครั้ง',
      },
      ask: {
        kind: 'code',
        mode: 'write',
        starter: '{"blocks":{"languageVersion":0,"blocks":[{"type":"variables_set","fields":{"VAR":{"id":"n"}},"inputs":{"VALUE":{"block":{"type":"text_prompt_ext","fields":{"TYPE":"NUMBER"},"inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"n?"}}}}}}},"x":0,"y":0}]},"variables":[{"name":"n","id":"n"}]}',
        visibleCases: [{ id: 'case-1', input: ['8'], expected: ['8', '13'] }],
        skeleton: '{"blocks":{"languageVersion":0,"blocks":[{"type":"variables_set","fields":{"VAR":{"id":"n"}},"inputs":{"VALUE":{"block":{"type":"text_prompt_ext","fields":{"TYPE":"NUMBER"},"inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"n?"}}}}}}},"next":{"block":{"type":"text_print","inputs":{"TEXT":{"block":{"type":"blank"}}},"next":{"block":{"type":"math_change","fields":{"VAR":{"id":"n"}},"inputs":{"DELTA":{"block":{"type":"blank"}}},"next":{"block":{"type":"text_print","inputs":{"TEXT":{"block":{"type":"blank"}}}}}}}}},"x":0,"y":0}]},"variables":[{"name":"n","id":"n"}]}',
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      program: 'challenge',
      points: 5,
      prompt: {
        en: 'Challenge, in the HKICO style! Read the blocks from top to bottom. What is the expected output?\nYou have the program\'s blocks and the answer cards.\nYour card should match the whole screen, line by line.\nPick 1, then press \'Check\'.\nStuck? Open \'Hint 1\' below.\nYou\'ll learn: to keep track of two variables, block by block.',
        th: 'โจทย์ท้าทายแบบ HKICO! อ่านบล็อกจากบนลงล่าง\nWhat is the expected output?\nผลลัพธ์ที่ได้คืออะไร\nบนจอมีบล็อกของโปรแกรมและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับจอทุกบรรทัด เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย\nสิ่งที่จะได้เรียนรู้: ตามดูค่าตัวแปร 2 ตัวทีละบล็อก',
      },
      task: {
        chip: { en: 'Challenge · two variables', th: 'ท้าทาย · ตัวแปร 2 ตัว' },
        look: 'blocks',
        goal: { en: 'HKICO style: what is the expected output?', th: 'แบบ HKICO: ผลลัพธ์ที่ได้คืออะไร' },
        steps: [
          { en: 'Write a and b after each block.', th: 'จดค่า a และ b หลังแต่ละบล็อก' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? [Hint 1] is free.', th: 'ติดอยู่ใช่ไหม เปิด [คำใบ้ 1] ได้ฟรี' },
        ],
        done: { en: 'Your card matches the whole screen.', th: 'ข้อที่เลือกตรงกับจอทุกบรรทัด' },
        why: { en: 'You\'ll keep track of two variables, block by block.', th: 'จะได้ตามดูค่าตัวแปร 2 ตัวทีละบล็อก' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '6\n9', th: '6\n9' },
            note: {
              en: 'That leaves out the last block: \'change b by -1\' takes 1 away.',
              th: 'แบบนั้นลืมบล็อกสุดท้าย \'change b by -1\' ลบออก 1',
            },
          },
          {
            id: 'b',
            text: { en: '3\n5', th: '3\n5' },
            note: {
              en: '\'change a by b\' does change a: it adds b\'s 3.',
              th: '\'change a by b\' เปลี่ยนค่า a จริง โดยบวกค่า 3 ของ b',
            },
          },
          {
            id: 'c',
            text: { en: '6\n11', th: '6\n11' },
            note: {
              en: 'b is not linked to a: it kept 3 when a became 6.',
              th: 'b ไม่ได้ผูกกับ a ค่า b ยังเป็น 3 ตอนที่ a กลายเป็น 6',
            },
          },
          {
            id: 'd',
            text: { en: '6\n8', th: '6\n8' },
            note: {
              en: 'a = 3 + 3 = 6; b = 6 + 3 = 9, then 9 - 1 = 8.',
              th: 'a = 3 + 3 = 6 แล้ว b = 6 + 3 = 9 จากนั้น 9 - 1 = 8',
            },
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
      en: 'Write a and b down after every block. \'set b to a\' copies the value once. It does not link b to a.',
      th: 'จดค่า a และ b หลังแต่ละบล็อก \'set b to a\' คัดลอกค่าครั้งเดียว ไม่ได้ผูก b ไว้กับ a',
    },
    {
      en: 'Block by block:',
      th: 'ไล่ทีละบล็อก:',
      math: [
        { en: 'a = 3, b = 3', th: 'a = 3, b = 3' },
        { en: 'change a by b: a = 3 + 3 = 6', th: 'change a by b: a = 3 + 3 = 6' },
        { en: 'set b to a + b: b = 6 + 3 = 9', th: 'set b to a + b: b = 6 + 3 = 9' },
        { en: 'change b by -1: b = 8', th: 'change b by -1: b = 8' },
        { en: 'It prints 6, then 8. Answer: D', th: 'พิมพ์ 6 แล้ว 8 ตอบข้อ D' },
      ],
    },
  ],
  recap: {
    en: '\'set\' replaces a value. \'change by\' adds to it, and a minus number takes away. Blocks run from the top down. \'set y to x\' copies the value x has at that moment.',
    th: '\'set\' แทนที่ค่าเดิม ส่วน \'change by\' บวกเพิ่ม (ถ้าเป็นเลขลบก็คือลบออก) บล็อกทำงานจากบนลงล่าง และ \'set y to x\' คัดลอกค่าที่ x มีในตอนนั้น',
  },
  notePrompt: {
    en: 'How do you keep track of a variable that changes many times?',
    th: 'ถ้าตัวแปรเปลี่ยนค่าหลายครั้ง เราจะตามดูค่าได้ยังไง',
  },
  trap: {
    line: 4,
    code: 'set b to a + b',
    habit: null,
    trap: {
      en: 'Using the old a (3) in a + b, or thinking b follows a.',
      th: 'ใช้ค่า a เดิม (3) ใน a + b หรือคิดว่า b เปลี่ยนตาม a',
    },
    rule: {
      en: 'Each block uses the values as they are when it runs: a + b is 6 + 3.',
      th: 'แต่ละบล็อกใช้ค่าตัวแปรตอนที่บล็อกนั้นทำงาน: a + b คือ 6 + 3',
    },
  },
};
