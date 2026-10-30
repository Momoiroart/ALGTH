// HKICO SC1 L2: Direction, move and turn (HKICO Scratch module 1, motion and the stage; the Owner 24 Oct 11:40 order,
// shaped like HKICO Blockly module 1: 15 points, 5 cards A-E). The question is "What does the sprite say?": each 'say'
// block is one line of the card. Our own HKICO-style steps; the change step asks about the program after one block
// changes. The fix and write steps are real blocks in the block workspace (the Owner 25 Oct), checked on the server's case:
// what the sprite says, then where it stops. The challenge is our own stand-in in the
// paper's style, not a paper question (the Scratch papers wait for the Owner, lesson 5). Recorded with Blockly 13.3.0
// and our sprite stage (src/blocks/sprite.ts); the right answers are in pysteps-keys/hkico-sc1-l2.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoSc1L2: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-sc1-l2',
  module: 'hkico-sc-motion',
  order: 2,
  time: 20,
  language: 'scratch',
  title: { en: 'Direction, move and turn', th: 'ทิศทาง การเดิน และการหมุน' },
  story: {
    en: 'The keeper\'s sprite starts in the middle, pointing right. \'move\' walks it the way it points. Each turn changes where it points.',
    th: 'ตัวละครของผู้ดูแลเริ่มที่กลางเวที หันไปทางขวา \'move\' พาตัวละครเดินไปทางที่หันอยู่ และทุกครั้งที่หมุน ทิศที่หันก็จะเปลี่ยน',
  },
  steps: [
    {
      id: 'predict',
      phase: 'predict',
      program: 'predict',
      points: 0,
      prompt: {
        en: 'Have a guess. This one has no points. Read the blocks from top to bottom. What does the sprite say?\nYou have the program\'s blocks and the answer cards.\nYour card should match everything the sprite says, line by line.\nPick 1, then press \'Check\'.\nYou\'ll learn: what \'turn right\' does to the direction.',
        th: 'ลองทายดูก่อน ข้อนี้ไม่คิดคะแนน อ่านบล็อกจากบนลงล่าง แล้วทายว่าตัวละครพูดว่าอะไร\nบนจอมีบล็อกของโปรแกรมและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับทุกอย่างที่ตัวละครพูด เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: \'turn right\' ทำให้ทิศของตัวละครเปลี่ยนอย่างไร',
      },
      task: {
        chip: { en: 'Guess · turn right', th: 'ลองทาย · turn right' },
        look: 'blocks',
        goal: { en: 'What does the sprite say? Have a guess.', th: 'ตัวละครพูดว่าอะไร ลองทายดู' },
        steps: [
          { en: 'Read the blocks from top to bottom.', th: 'อ่านบล็อกจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'You picked 1 card and pressed [Check].', th: 'เลือก 1 ข้อและกด [ตรวจคำตอบ] แล้ว' },
        why: { en: 'You\'ll see what \'turn right\' does to the direction.', th: 'จะได้เห็นว่า \'turn right\' ทำให้ทิศของตัวละครเปลี่ยนยังไง' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '90', th: '90' },
            note: { en: '\'turn right 90 degrees\' runs before the say.', th: '\'turn right 90 degrees\' ทำงานก่อน say' },
          },
          {
            id: 'b',
            text: { en: '0', th: '0' },
            note: {
              en: 'Turning right adds to the direction. Turning left takes away.',
              th: 'หมุนขวาบวกเพิ่มให้ทิศทาง ส่วนหมุนซ้ายลบออก',
            },
          },
          {
            id: 'c',
            text: { en: '180', th: '180' },
            note: {
              en: 'The sprite starts at 90 (right). Turning right 90 more gives 180 (down).',
              th: 'ตัวละครเริ่มที่ 90 (ขวา) หมุนขวาอีก 90 ได้ 180 (ลง)',
            },
          },
          {
            id: 'd',
            text: { en: '-90', th: '-90' },
            note: {
              en: '-90 means pointing left. If the sprite points right and turns right again, it does not end up pointing left.',
              th: '-90 คือหันไปทางซ้าย ถ้าตัวละครหันขวาอยู่แล้วหมุนไปทางขวาอีก จะไม่ได้หันซ้ายนะ',
            },
          },
          {
            id: 'e',
            text: { en: '270', th: '270' },
            note: {
              en: 'Scratch keeps a direction between -179 and 180, so it never says 270.',
              th: 'Scratch เก็บทิศทางไว้แค่ช่วง -179 ถึง 180 จึงไม่มีทางพูดว่า 270',
            },
          },
        ],
      },
    },
    {
      id: 'walk',
      phase: 'learn',
      program: 'walk',
      runner: 'walk',
      points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch x position, y position and direction.\n2) Tick the 2 true sentences.\nYou have the program\'s blocks and 4 sentences about it.\nYou\'re done when your 2 ticks match what the program did.\nThen press \'Check\'.\nYou\'ll learn: which way \'move\' walks the sprite.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ แล้วดู x position, y position และ direction\n2) ติ๊ก 2 ข้อที่ถูก\nบนจอมีบล็อกของโปรแกรมและประโยค 4 ข้อ\nเสร็จเมื่อ 2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำจริง\nแล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: \'move\' พาตัวละครเดินไปทางไหน',
      },
      task: {
        chip: { en: 'Learn · move', th: 'เรียนรู้ · move' },
        look: 'next',
        goal: { en: 'Which 2 sentences about this program are true?', th: 'ประโยค 2 ข้อไหนที่ถูกกับโปรแกรมนี้' },
        steps: [
          { en: 'Press [Next line] until the end.', th: 'กด [บรรทัดถัดไป] จนจบ' },
          { en: 'Watch direction, then x and y.', th: 'ดู direction แล้วดู x กับ y' },
          { en: 'Tick 2, then press [Check].', th: 'ติ๊ก 2 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your 2 ticks match what the program did.', th: '2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำ' },
        why: { en: 'You\'ll see which way \'move\' walks the sprite.', th: 'จะได้รู้ว่า \'move\' พาตัวละครเดินไปทางไหน' },
      },
      hint: {
        en: 'Look at direction in the table. \'move\' goes the way the sprite points.',
        th: 'ดู direction ในตาราง \'move\' จะเดินไปทางที่ตัวละครหันอยู่',
      },
      ask: {
        kind: 'choice',
        mode: 'true',
        many: true,
        count: 2,
        options: [
          {
            id: 'a',
            text: {
              en: '\'point in direction 0\' points the sprite up.',
              th: '\'point in direction 0\' ทำให้ตัวละครหันขึ้น',
            },
            note: {
              en: '0 is up, 90 is right, 180 is down and -90 is left.',
              th: '0 คือขึ้น 90 คือขวา 180 คือลง และ -90 คือซ้าย',
            },
          },
          {
            id: 'b',
            text: {
              en: '\'move 50 steps\' changes y position, because the sprite points up.',
              th: '\'move 50 steps\' เปลี่ยน y position เพราะตัวละครหันขึ้น',
            },
            note: { en: 'It points up, so it walks up. y goes from 0 to 50.', th: 'หันขึ้นก็เดินขึ้น y จึงเปลี่ยนจาก 0 เป็น 50' },
          },
          {
            id: 'c',
            text: {
              en: 'After \'turn right 90 degrees\' the direction is 0 again.',
              th: 'หลัง \'turn right 90 degrees\' ทิศทางกลับเป็น 0',
            },
            note: { en: '0 + 90 = 90, so the sprite now points right.', th: '0 + 90 = 90 ตอนนี้ตัวละครจึงหันขวา' },
          },
          {
            id: 'd',
            text: { en: 'The sprite says 50, then 30.', th: 'ตัวละครพูด 50 แล้ว 30' },
            note: { en: 'x is 30 and y is 50. The sprite says x first.', th: 'x เป็น 30 และ y เป็น 50 แต่ตัวละครพูด x ก่อน' },
          },
        ],
      },
    },
    {
      id: 'wrap',
      phase: 'practise',
      program: 'wrap',
      points: 1,
      prompt: {
        en: 'Read the blocks from top to bottom. What does the sprite say?\nYou have the program\'s blocks and the answer cards.\nYour card should match everything the sprite says, line by line.\nPick 1, then press \'Check\'.\nYou\'ll learn: to follow the direction through a \'turn right\' block.',
        th: 'อ่านบล็อกจากบนลงล่าง แล้วตอบว่าตัวละครพูดว่าอะไร\nบนจอมีบล็อกของโปรแกรมและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับทุกอย่างที่ตัวละครพูด เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ไล่ค่าทิศของตัวละครหลังบล็อก \'turn right\'',
      },
      task: {
        chip: { en: 'Practise · turn right', th: 'ฝึก · turn right' },
        look: 'blocks',
        goal: { en: 'What does the sprite say?', th: 'ตัวละครพูดว่าอะไร' },
        steps: [
          { en: 'Read the blocks from top to bottom.', th: 'อ่านบล็อกจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches every line it says.', th: 'ข้อที่เลือกตรงกับทุกบรรทัดที่พูด' },
        why: { en: 'You\'ll follow the direction through a \'turn right\' block.', th: 'จะได้ไล่ทิศของตัวละครหลังบล็อก \'turn right\'' },
      },
      hint: {
        en: 'Scratch keeps a direction between -179 and 180. What happens when it goes past 180?',
        th: 'Scratch เก็บทิศทางไว้แค่ช่วง -179 ถึง 180 ถ้าเกิน 180 จะเป็นยังไง',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '-150', th: '-150' },
            note: {
              en: '150 + 60 = 210, and Scratch shows 210 as 210 - 360 = -150.',
              th: '150 + 60 = 210 และ Scratch แสดง 210 เป็น 210 - 360 = -150',
            },
          },
          {
            id: 'b',
            text: { en: '210', th: '210' },
            note: {
              en: 'Scratch never shows a direction above 180. It takes 360 away.',
              th: 'Scratch ไม่แสดงทิศทางที่เกิน 180 แต่จะเอา 360 ลบออก',
            },
          },
          {
            id: 'c',
            text: { en: '90', th: '90' },
            note: {
              en: 'Turning right adds to the direction. It does not take away.',
              th: 'หมุนขวาบวกเพิ่มให้ทิศทาง ไม่ได้ลบออก',
            },
          },
          {
            id: 'd',
            text: { en: '60', th: '60' },
            note: {
              en: '\'turn right\' turns from where the sprite points. It does not point at 60.',
              th: '\'turn right\' หมุนต่อจากทิศที่หันอยู่ ไม่ได้หันไปที่ 60',
            },
          },
          {
            id: 'e',
            text: { en: '150', th: '150' },
            note: { en: 'The turn runs before the say.', th: 'การหมุนทำงานก่อน say' },
          },
        ],
      },
    },
    {
      id: 'corner',
      phase: 'practise',
      program: 'corner',
      points: 1,
      prompt: {
        en: 'Read the blocks from top to bottom. What does the sprite say?\nYou have the program\'s blocks and the answer cards.\nYour card should match everything the sprite says, line by line.\nPick 1, then press \'Check\'.\nYou\'ll learn: to track x, y and direction through turns.',
        th: 'อ่านบล็อกจากบนลงล่าง แล้วตอบว่าตัวละครพูดว่าอะไร\nบนจอมีบล็อกของโปรแกรมและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับทุกอย่างที่ตัวละครพูด เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ตามดู x, y และ direction ตอนตัวละครหมุน',
      },
      task: {
        chip: { en: 'Practise · turn left', th: 'ฝึก · turn left' },
        look: 'blocks',
        goal: { en: 'What does the sprite say?', th: 'ตัวละครพูดว่าอะไร' },
        steps: [
          { en: 'Read the blocks from top to bottom.', th: 'อ่านบล็อกจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches every line it says.', th: 'ข้อที่เลือกตรงกับทุกบรรทัดที่พูด' },
        why: { en: 'You\'ll track x, y and direction through turns.', th: 'จะได้ตามดู x, y และ direction ตอนตัวละครหมุน' },
      },
      hint: {
        en: 'Write x, y and direction down after every block. If the sprite points right and turns left, it points up.',
        th: 'จด x, y และ direction หลังแต่ละบล็อก ถ้าหันขวาอยู่แล้วหมุนซ้าย ตัวละครจะหันขึ้น',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '40\n-40\n-90', th: '40\n-40\n-90' },
            note: { en: 'Pointing right, a \'turn left\' makes it point up, not down.', th: 'ถ้าหันขวาอยู่แล้ว \'turn left\' ตัวละครจะหันขึ้น ไม่ใช่ลง' },
          },
          {
            id: 'b',
            text: { en: '40\n40\n180', th: '40\n40\n180' },
            note: {
              en: 'Pointing right, two left turns make the sprite point left, not down.',
              th: 'ถ้าหันขวาอยู่แล้วหมุนซ้าย 2 ครั้ง ตัวละครจะหันซ้าย ไม่ใช่ลง',
            },
          },
          {
            id: 'c',
            text: { en: '0\n40\n-90', th: '0\n40\n-90' },
            note: {
              en: 'The first \'move 40 steps\' runs while the sprite points right, so x changes.',
              th: '\'move 40 steps\' อันแรกทำงานตอนตัวละครหันขวา x จึงเปลี่ยน',
            },
          },
          {
            id: 'd',
            text: { en: '40\n40\n0', th: '40\n40\n0' },
            note: {
              en: 'There are two left turns. The second one turns the sprite again.',
              th: 'หมุนซ้าย 2 ครั้ง ครั้งที่สองทำให้ตัวละครหมุนอีกรอบ',
            },
          },
          {
            id: 'e',
            text: { en: '40\n40\n-90', th: '40\n40\n-90' },
            note: {
              en: 'Move right to (40, 0). Turn left to point up. Move to (40, 40). Turn left again to point left (-90).',
              th: 'เดินขวาไป (40, 0) หมุนซ้ายให้หันขึ้น เดินไป (40, 40) แล้วหมุนซ้ายอีกครั้งให้หันซ้าย (-90)',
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
        en: 'Imagine one block is different (you don\'t edit the blocks): \'point in direction 90\' becomes \'point in direction -90\'. What does the sprite say?\nYou have the blocks before the change and the answer cards.\nYour card should match everything the sprite says after the change, line by line.\nPick 1, then press \'Check\'.\nYou\'ll learn: how the direction decides where \'move\' goes.',
        th: 'ลองนึกว่ามีบล็อกเปลี่ยนไป 1 อัน (ไม่ต้องแก้บล็อกจริง): \'point in direction 90\' เปลี่ยนเป็น \'point in direction -90\' แล้วตอบว่าตัวละครพูดว่าอะไร\nบนจอมีบล็อกแบบก่อนเปลี่ยนและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับทุกอย่างที่ตัวละครพูดหลังเปลี่ยนบล็อก เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ทิศที่หันอยู่กำหนดว่า \'move\' จะพาไปทางไหน',
      },
      task: {
        chip: { en: 'Practise · replace a block', th: 'ฝึก · เปลี่ยนบล็อก' },
        look: 'blocks',
        goal: { en: 'Change one block in your head. What does the sprite say?', th: 'ลองนึกว่าบล็อก 1 อันเปลี่ยนไป ตัวละครจะพูดว่าอะไร' },
        steps: [
          { en: 'Find \'point in direction 90\'.', th: 'หา \'point in direction 90\'' },
          { en: 'Imagine it is \'point in direction -90\'.', th: 'นึกว่าบล็อกนั้นเป็น \'point in direction -90\'' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches the changed program.', th: 'ข้อที่เลือกตรงกับโปรแกรมที่เปลี่ยนแล้ว' },
        why: { en: 'You\'ll see how the direction decides where \'move\' goes.', th: 'จะได้เห็นว่าทิศที่หันอยู่กำหนดว่า \'move\' พาไปทางไหน' },
      },
      hint: { en: '-90 means pointing left.', th: '-90 คือหันไปทางซ้าย' },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '100', th: '100' },
            note: { en: 'That is what it says before the change.', th: 'นั่นคือสิ่งที่พูดก่อนเปลี่ยนบล็อก' },
          },
          {
            id: 'b',
            text: { en: '0', th: '0' },
            note: {
              en: 'When it points left, the sprite walks along x, so x does change.',
              th: 'ตอนหันซ้าย ตัวละครเดินตามแนว x ค่า x จึงเปลี่ยน',
            },
          },
          {
            id: 'c',
            text: { en: '-100', th: '-100' },
            note: {
              en: '-90 points left, so \'move 100 steps\' takes x to -100.',
              th: '-90 คือหันซ้าย \'move 100 steps\' จึงพา x ไปที่ -100',
            },
          },
          {
            id: 'd',
            text: { en: '-90', th: '-90' },
            note: {
              en: '\'x position\' tells where the sprite is, not where it points.',
              th: '\'x position\' บอกตำแหน่งของตัวละคร ไม่ใช่ทิศที่หัน',
            },
          },
          {
            id: 'e',
            text: { en: '-10', th: '-10' },
            note: { en: '\'move 100 steps\' walks 100 steps, not 10.', th: '\'move 100 steps\' เดิน 100 ก้าว ไม่ใช่ 10' },
          },
        ],
      },
    },
    {
      id: 'fix',
      phase: 'fix',
      points: 2,
      prompt: {
        en: 'Fix the blocks. The sprite should walk down 50 and come back up, so it says 0. But it says -50.\nYou have 5 blocks: point down, move 50, turn, move 50, then say y position.\nYou\'re done when the sprite says 0. The screen\'s last line shows where it stops, in the form \'x: …, y: …, direction: …\', and \'Check\' compares that line too.\nPress \'Run\' to watch the stage, then press \'Check\'.\nYou\'ll learn: which turn makes the sprite face the way you want.',
        th: 'แก้บล็อกให้ถูก ตัวละครควรเดินลง 50 แล้วเดินกลับขึ้นมา จึงควรพูดว่า 0 แต่ตอนนี้พูดว่า -50\nบนจอมีบล็อก 5 อัน: หันลง เดิน 50 หมุน เดิน 50 แล้วพูด y position\nเสร็จเมื่อตัวละครพูดว่า 0 บรรทัดสุดท้ายของจอบอกว่าตัวละครหยุดที่ไหน ในรูป \'x: …, y: …, direction: …\' และ \'ตรวจคำตอบ\' จะเทียบบรรทัดนี้ด้วย\n{learner} กด \'รัน\' ดูเวทีก่อน แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: หมุนแบบไหนตัวละครจึงหันไปทางที่ต้องการ',
      },
      task: {
        chip: { en: 'Fix · turn right', th: 'แก้บั๊ก · turn right' },
        look: 'say',
        goal: { en: 'Make the sprite say 0. Right now it says -50.', th: 'ทำให้ตัวละครพูดว่า 0 (ตอนนี้พูดว่า -50)' },
        steps: [
          { en: 'Press [Run] and watch the stage.', th: 'กด [รัน] แล้วดูเวที' },
          { en: 'Fix the number in the turn block.', th: 'แก้ตัวเลขในบล็อกที่หมุน' },
          { en: 'Press [Run] again, then [Check].', th: 'กด [รัน] อีกครั้ง แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'The sprite says 0.', th: 'ตัวละครพูดว่า 0' },
        why: { en: 'You\'ll see which turn makes the sprite face the way you want.', th: 'จะได้รู้ว่าหมุนแบบไหนตัวละครจึงหันไปทางที่ต้องการ' },
      },
      hint: {
        en: 'After walking down (direction 180), which turn makes it face up (direction 0)?',
        th: 'หลังเดินลง (direction 180) ต้องหมุนเท่าไรจึงจะหันขึ้นบน (direction 0)',
      },
      ask: {
        kind: 'code',
        mode: 'fix',
        starter: '{"blocks":{"languageVersion":0,"blocks":[{"type":"sprite_point","inputs":{"DIRECTION":{"block":{"type":"math_number","fields":{"NUM":180}}}},"next":{"block":{"type":"sprite_move","inputs":{"STEPS":{"block":{"type":"math_number","fields":{"NUM":50}}}},"next":{"block":{"type":"sprite_turn_right","inputs":{"DEGREES":{"block":{"type":"math_number","fields":{"NUM":90}}}},"next":{"block":{"type":"sprite_move","inputs":{"STEPS":{"block":{"type":"math_number","fields":{"NUM":50}}}},"next":{"block":{"type":"sprite_say","inputs":{"MESSAGE":{"block":{"type":"sprite_y"}}}}}}}}}}},"x":0,"y":0}]},"variables":[]}',
        visibleCases: [{ id: 'case-1', input: [], expected: ['0', 'x: 0, y: 0, direction: 0'] }],
        skeleton: '{"blocks":{"languageVersion":0,"blocks":[{"type":"sprite_point","inputs":{"DIRECTION":{"block":{"type":"math_number","fields":{"NUM":180}}}},"next":{"block":{"type":"sprite_move","inputs":{"STEPS":{"block":{"type":"math_number","fields":{"NUM":50}}}},"next":{"block":{"type":"sprite_turn_right","inputs":{"DEGREES":{"block":{"type":"blank"}}},"next":{"block":{"type":"sprite_move","inputs":{"STEPS":{"block":{"type":"math_number","fields":{"NUM":50}}}},"next":{"block":{"type":"sprite_say","inputs":{"MESSAGE":{"block":{"type":"sprite_y"}}}}}}}}}}},"x":0,"y":0}]},"variables":[]}',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 2,
      prompt: {
        en: 'Point the sprite up, move 60, turn right 90 degrees and move 40. Then make it say its x position, and then its y position.\nYou have one \'point in direction 0\' block to start from.\nYou\'re done when the sprite says 40, then 60. The screen\'s last line shows where it stops, in the form \'x: …, y: …, direction: …\', and \'Check\' compares that line too.\nBuild it with blocks, press \'Run\' to try it, then press \'Check\'.\nYou\'ll learn: to steer the sprite with directions and turns.',
        th: 'ให้ตัวละครหันขึ้นบน เดิน 60 หมุนขวา 90 องศา แล้วเดิน 40 จากนั้นพูด x position ตามด้วย y position\nบนจอมีบล็อก \'point in direction 0\' ให้เริ่ม 1 อัน\nเสร็จเมื่อตัวละครพูดว่า 40 แล้ว 60 บรรทัดสุดท้ายของจอบอกว่าตัวละครหยุดที่ไหน ในรูป \'x: …, y: …, direction: …\' และ \'ตรวจคำตอบ\' จะเทียบบรรทัดนี้ด้วย\n{learner} ต่อบล็อกเอง กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: บังคับตัวละครด้วยทิศและการหมุน',
      },
      task: {
        chip: { en: 'Write · move and turn', th: 'เขียนเอง · move และ turn' },
        look: 'blocks',
        goal: { en: 'Walk the sprite up 60, then turn right and walk 40.', th: 'ให้ตัวละครเดินขึ้น 60 แล้วหมุนขวาและเดิน 40' },
        steps: [
          { en: 'Build on the \'point in direction 0\' block.', th: 'ต่อจากบล็อก \'point in direction 0\'' },
          { en: 'Then say x position, then y position.', th: 'แล้วพูด x position ตามด้วย y position' },
          { en: 'Press [Run], then [Check].', th: 'กด [รัน] แล้ว [ตรวจคำตอบ]' },
        ],
        done: { en: 'The sprite says 40, then 60.', th: 'ตัวละครพูดว่า 40 แล้ว 60' },
        why: { en: 'You\'ll steer the sprite with directions and turns.', th: 'จะได้บังคับตัวละครด้วยทิศและการหมุน' },
      },
      hint: {
        en: '\'point in direction 0\' faces up. After \'turn right 90\' it faces right, so the next move changes x.',
        th: '\'point in direction 0\' หันขึ้นบน หลัง \'turn right 90\' จะหันไปทางขวา การเดินครั้งถัดไปจึงเปลี่ยน x',
      },
      ask: {
        kind: 'code',
        mode: 'write',
        starter: '{"blocks":{"languageVersion":0,"blocks":[{"type":"sprite_point","inputs":{"DIRECTION":{"block":{"type":"math_number","fields":{"NUM":0}}}},"x":0,"y":0}]},"variables":[]}',
        visibleCases: [{ id: 'case-1', input: [], expected: ['40', '60', 'x: 40, y: 60, direction: 90'] }],
        skeleton: '{"blocks":{"languageVersion":0,"blocks":[{"type":"sprite_point","inputs":{"DIRECTION":{"block":{"type":"math_number","fields":{"NUM":0}}}},"next":{"block":{"type":"sprite_move","inputs":{"STEPS":{"block":{"type":"blank"}}},"next":{"block":{"type":"sprite_turn_right","inputs":{"DEGREES":{"block":{"type":"math_number","fields":{"NUM":90}}}},"next":{"block":{"type":"sprite_move","inputs":{"STEPS":{"block":{"type":"blank"}}},"next":{"block":{"type":"sprite_say","inputs":{"MESSAGE":{"block":{"type":"sprite_x"}}},"next":{"block":{"type":"sprite_say","inputs":{"MESSAGE":{"block":{"type":"sprite_y"}}}}}}}}}}}}},"x":0,"y":0}]},"variables":[]}',
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      program: 'challenge',
      points: 5,
      prompt: {
        en: 'Challenge, in the HKICO style! Read the blocks from top to bottom. What does the sprite say?\nYou have the program\'s blocks and the answer cards.\nYour card should match everything the sprite says, line by line.\nPick 1, then press \'Check\'.\nStuck? Open \'Hint 1\' below.\nYou\'ll learn: to track place and direction through several turns.',
        th: 'โจทย์ท้าทายแบบ HKICO! อ่านบล็อกจากบนลงล่าง แล้วตอบว่าตัวละครพูดว่าอะไร\nบนจอมีบล็อกของโปรแกรมและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับทุกอย่างที่ตัวละครพูด เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย\nสิ่งที่จะได้เรียนรู้: ตามดูตำแหน่งและทิศตอนตัวละครหมุนหลายครั้ง',
      },
      task: {
        chip: { en: 'Challenge · many turns', th: 'ท้าทาย · หมุนหลายครั้ง' },
        look: 'blocks',
        goal: { en: 'HKICO style: what does the sprite say?', th: 'แบบ HKICO: ตัวละครพูดว่าอะไร' },
        steps: [
          { en: 'Write x, y and direction after each block.', th: 'จด x, y และ direction หลังแต่ละบล็อก' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? [Hint 1] is free.', th: 'ติดอยู่ใช่ไหม เปิด [คำใบ้ 1] ได้ฟรี' },
        ],
        done: { en: 'Your card matches every line it says.', th: 'ข้อที่เลือกตรงกับทุกบรรทัดที่พูด' },
        why: { en: 'You\'ll track place and direction through several turns.', th: 'จะได้ตามดูตำแหน่งและทิศตอนตัวละครหมุนหลายครั้ง' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '-180\n-70', th: '-180\n-70' },
            note: {
              en: 'Scratch keeps a direction between -179 and 180, so it never says -180.',
              th: 'Scratch เก็บทิศทางไว้แค่ช่วง -179 ถึง 180 จึงไม่มีทางพูดว่า -180',
            },
          },
          {
            id: 'b',
            text: { en: '-90\n-70', th: '-90\n-70' },
            note: {
              en: 'The last \'turn left 90 degrees\' runs before the say.',
              th: '\'turn left 90 degrees\' อันสุดท้ายทำงานก่อน say',
            },
          },
          {
            id: 'c',
            text: { en: '180\n-70', th: '180\n-70' },
            note: {
              en: 'The sprite points 90, then 0, then -90, then -180. Scratch shows -180 as 180. While the sprite walks up, x stays 0. Then it walks 70 steps left, so x is -70.',
              th: 'ตัวละครหันไปที่ 90 แล้ว 0 แล้ว -90 แล้ว -180 แต่ Scratch จะแสดง -180 เป็น 180 ตอนเดินขึ้น x ยังเป็น 0 อยู่ จากนั้นเดินไปทางซ้าย 70 ก้าว x จึงเป็น -70',
            },
          },
          {
            id: 'd',
            text: { en: '180\n70', th: '180\n70' },
            note: {
              en: 'Pointing -90 means pointing left, so the 70 steps take x below 0.',
              th: 'หัน -90 คือหันซ้าย เดิน 70 ก้าวจึงพา x ไปต่ำกว่า 0',
            },
          },
          {
            id: 'e',
            text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' },
            note: {
              en: 'One of the cards does match. Write x, y and direction down after every block.',
              th: 'มีตัวเลือกหนึ่งที่ตรง ลองจด x, y และ direction หลังแต่ละบล็อก',
            },
          },
        ],
      },
    },
  ],
  hints: [
    {
      en: 'Write the direction down after every turn: 0 is up, 90 right, 180 down and -90 left. Scratch keeps it between -179 and 180.',
      th: 'จดทิศทางทุกครั้งที่หมุน: 0 คือขึ้น 90 ขวา 180 ลง และ -90 ซ้าย Scratch เก็บไว้แค่ช่วง -179 ถึง 180',
    },
    {
      en: 'Block by block:',
      th: 'ไล่ทีละบล็อก:',
      math: [
        {
          en: 'turn left: 90 - 90 = 0 (up); move 30: y = 30, x stays 0',
          th: 'turn left: 90 - 90 = 0 (ขึ้น) แล้ว move 30: y = 30, x ยังเป็น 0',
        },
        { en: 'turn left: -90 (left); move 70: x = -70', th: 'turn left: -90 (ซ้าย) แล้ว move 70: x = -70' },
        { en: 'turn left: -180, shown as 180', th: 'turn left: -180 แสดงเป็น 180' },
        { en: 'It says 180, then -70. Answer: C', th: 'พูดว่า 180 แล้ว -70 ตอบข้อ C' },
      ],
    },
  ],
  recap: {
    en: 'Direction 90 is right, 0 is up, 180 is down and -90 is left.\n\'move\' walks the way the sprite points. \'turn right\' adds degrees and \'turn left\' takes them away.\nScratch keeps a direction between -179 and 180, so 210 becomes -150 and -180 becomes 180.',
    th: 'direction 90 คือขวา 0 คือขึ้น 180 คือลง และ -90 คือซ้าย\n\'move\' เดินไปทางที่ตัวละครหัน \'turn right\' บวกองศา ส่วน \'turn left\' ลบองศา\nScratch เก็บทิศทางไว้แค่ช่วง -179 ถึง 180 ดังนั้น 210 จะกลายเป็น -150 และ -180 จะกลายเป็น 180',
  },
  notePrompt: { en: 'How do you keep track of the direction after many turns?', th: 'หมุนหลายครั้งแล้ว จะตามดูทิศทางได้ยังไง' },
  trap: {
    line: 5,
    code: 'turn left 90 degrees',
    habit: null,
    trap: { en: 'Saying -180 for the direction.', th: 'ตอบทิศทางเป็น -180' },
    rule: {
      en: 'Scratch keeps a direction between -179 and 180. -180 points the same way, so Scratch shows it as 180.',
      th: 'Scratch เก็บทิศทางไว้แค่ช่วง -179 ถึง 180 -180 หันไปทางเดียวกันกับ 180 Scratch จึงแสดงเป็น 180',
    },
  },
};
