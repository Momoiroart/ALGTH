// HKICO SC1 L1: x and y on the stage (HKICO Scratch module 1, motion and the stage; the Owner 24 Oct 11:40 order,
// shaped like HKICO Blockly module 1: 15 points, 5 cards A-E). The question is "What does the sprite say?": each 'say'
// block is one line of the card. Our own HKICO-style steps; the change step asks about the program after one block
// changes. The fix and write steps are real blocks in the block workspace (the Owner 25 Oct), checked on the server's case:
// what the sprite says, then where it stops. The challenge is our own stand-in in the
// paper's style, not a paper question (the Scratch papers wait for the Owner, lesson 5). Recorded with Blockly 13.3.0
// and our sprite stage (src/blocks/sprite.ts); the right answers are in pysteps-keys/hkico-sc1-l1.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoSc1L1: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-sc1-l1',
  module: 'hkico-sc-motion',
  order: 1,
  time: 20,
  language: 'scratch',
  title: { en: 'x and y on the stage', th: 'x และ y บนเวที' },
  story: {
    en: 'Pong sets out from camp across the desert toward the oasis, training for the HKICO Scratch paper on the way, while Nana waits at camp. On Pong\'s stage, a sprite (a character on the stage) follows the blocks from the top down. (0, 0) is the middle of the stage. x goes right and y goes up.',
    th: 'ป๋องออกเดินทางจากแคมป์ข้ามทะเลทรายไปยังโอเอซิส และฝึกทำข้อสอบ HKICO Scratch ไประหว่างทาง ส่วนนานารออยู่ที่แคมป์ บนเวทีของป๋อง ตัวละคร (sprite) จะทำตามบล็อกจากบนลงล่าง (0, 0) คือกลางเวที x ไปทางขวา และ y ขึ้นไปด้านบน',
  },
  steps: [
    {
      id: 'predict',
      phase: 'predict',
      program: 'predict',
      points: 0,
      prompt: {
        en: 'Have a guess. This one has no points. Read the blocks from top to bottom. What does the sprite say?\nYou have the program\'s blocks and the answer cards.\nYour card should match everything the sprite says, line by line.\nPick 1, then press \'Check\'.\nYou\'ll learn: what \'change x by\' does to the sprite\'s place.',
        th: 'ลองทายดูก่อน ข้อนี้ไม่คิดคะแนน อ่านบล็อกจากบนลงล่าง แล้วทายว่าตัวละครพูดว่าอะไร\nบนจอมีบล็อกของโปรแกรมและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับทุกอย่างที่ตัวละครพูด เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: \'change x by\' ทำอะไรกับตำแหน่งของตัวละคร',
      },
      task: {
        chip: { en: 'Guess · change x by', th: 'ลองทาย · change x by' },
        look: 'blocks',
        goal: { en: 'What does the sprite say? Have a guess.', th: 'ตัวละครพูดว่าอะไร ลองทายดู' },
        steps: [
          { en: 'Read the blocks from top to bottom.', th: 'อ่านบล็อกจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'You picked 1 card and pressed [Check].', th: 'เลือก 1 ข้อและกด [ตรวจคำตอบ] แล้ว' },
        why: { en: 'You\'ll see what \'change x by\' does to where the sprite is.', th: 'จะได้เห็นว่า \'change x by\' ทำอะไรกับตำแหน่งตัวละคร' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '50', th: '50' },
            note: {
              en: '\'change x by 30\' runs before the say, so x is no longer 50.',
              th: '\'change x by 30\' ทำงานก่อน say ตอนพูด x จึงไม่ใช่ 50 แล้ว',
            },
          },
          {
            id: 'b',
            text: { en: '30', th: '30' },
            note: {
              en: '\'change x by\' moves x on from where it is. Only \'go to\' would put x at 30.',
              th: '\'change x by\' เลื่อน x ต่อจากที่อยู่เดิม ถ้าเป็น \'go to\' จึงจะวาง x ที่ 30',
            },
          },
          {
            id: 'c',
            text: { en: '80', th: '80' },
            note: {
              en: 'x starts at 50 and change x by 30 adds 30: 50 + 30 = 80.',
              th: 'x เริ่มที่ 50 แล้ว change x by 30 บวกเพิ่ม 30: 50 + 30 = 80',
            },
          },
          {
            id: 'd',
            text: { en: '20', th: '20' },
            note: { en: '20 is where y is. \'x position\' tells you x.', th: '20 คือตำแหน่ง y ส่วน \'x position\' บอกค่า x' },
          },
          {
            id: 'e',
            text: { en: '100', th: '100' },
            note: {
              en: 'Only x changes. y\'s 20 is not added to x.',
              th: 'มีแค่ x ที่เปลี่ยน โปรแกรมไม่ได้เอา 20 ของ y มาบวกเข้า x',
            },
          },
        ],
      },
    },
    {
      id: 'place',
      phase: 'learn',
      program: 'place',
      runner: 'place',
      points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch x position, y position and direction.\n2) Tick the 2 true sentences.\nYou have the program\'s blocks and 4 sentences about it.\nYou\'re done when your 2 ticks match what the program did.\nThen press \'Check\'.\nYou\'ll learn: where minus x and minus y put the sprite.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ แล้วดู x position, y position และ direction\n2) ติ๊ก 2 ข้อที่ถูก\nบนจอมีบล็อกของโปรแกรมและประโยค 4 ข้อ\nเสร็จเมื่อ 2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำจริง\nแล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: x กับ y ที่ติดลบพาตัวละครไปอยู่ตรงไหน',
      },
      task: {
        chip: { en: 'Learn · minus x and y', th: 'เรียนรู้ · x และ y ติดลบ' },
        look: 'next',
        goal: { en: 'Which 2 sentences are true for this program?', th: 'ประโยค 2 ข้อไหนที่ถูกกับโปรแกรมนี้' },
        steps: [
          { en: 'Press [Next line] until the end.', th: 'กด [บรรทัดถัดไป] จนจบ' },
          { en: 'Watch x position and y position.', th: 'ดู x position และ y position' },
          { en: 'Tick 2, then press [Check].', th: 'ติ๊ก 2 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your 2 ticks match what the program did.', th: '2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำ' },
        why: { en: 'You\'ll see where a minus x and a minus y put the sprite.', th: 'จะได้รู้ว่า x และ y ติดลบพาตัวละครไปอยู่ตรงไหน' },
      },
      hint: {
        en: 'A minus x is left of the middle, and a minus y is below it.',
        th: 'x ติดลบอยู่ทางซ้ายของกลางเวที และ y ติดลบอยู่ด้านล่าง',
      },
      ask: {
        kind: 'choice',
        mode: 'true',
        many: true,
        count: 2,
        options: [
          {
            id: 'a',
            text: { en: 'After \'change y by -80\', y position is -30.', th: 'หลัง \'change y by -80\' y position เป็น -30' },
            note: { en: '50 - 80 = -30.', th: '50 - 80 = -30' },
          },
          {
            id: 'b',
            text: {
              en: '\'go to x: -100 y: 50\' puts the sprite right of the middle.',
              th: '\'go to x: -100 y: 50\' วางตัวละครไว้ทางขวาของกลางเวที',
            },
            note: {
              en: 'A minus x is left of the middle: 100 steps to the left.',
              th: 'x ติดลบอยู่ทางซ้ายของกลางเวที ข้อนี้อยู่ห่างไปทางซ้าย 100 ก้าว',
            },
          },
          {
            id: 'c',
            text: {
              en: '\'change x by 40\' leaves y position as it is.',
              th: '\'change x by 40\' ไม่ทำให้ y position เปลี่ยน',
            },
            note: { en: 'It moves the sprite along x only.', th: 'บล็อกนี้เลื่อนตัวละครตามแนว x เท่านั้น' },
          },
          {
            id: 'd',
            text: { en: 'The sprite says -100 first.', th: 'ตัวละครพูด -100 เป็นอย่างแรก' },
            note: { en: 'x has changed by 40 before the first \'say\'.', th: 'x เปลี่ยนไป 40 แล้วก่อนถึง \'say\' อันแรก' },
          },
        ],
      },
    },
    {
      id: 'both',
      phase: 'practise',
      program: 'both',
      points: 1,
      prompt: {
        en: 'Read the blocks from top to bottom. What does the sprite say?\nYou have the program\'s blocks and the answer cards.\nYour card should match everything the sprite says, line by line.\nPick 1, then press \'Check\'.\nYou\'ll learn: how \'go to\' and \'change x by\' differ.',
        th: 'อ่านบล็อกจากบนลงล่าง แล้วตอบว่าตัวละครพูดว่าอะไร\nบนจอมีบล็อกของโปรแกรมและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับทุกอย่างที่ตัวละครพูด เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: \'go to\' กับ \'change x by\' ต่างกันอย่างไร',
      },
      task: {
        chip: { en: 'Practise · go to', th: 'ฝึก · go to' },
        look: 'blocks',
        goal: { en: 'What does the sprite say?', th: 'ตัวละครพูดว่าอะไร' },
        steps: [
          { en: 'Read the blocks from top to bottom.', th: 'อ่านบล็อกจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches every line it says.', th: 'ข้อที่เลือกตรงกับทุกบรรทัดที่พูด' },
        why: { en: 'You\'ll see how \'go to\' and \'change x by\' are different.', th: 'จะได้รู้ว่า \'go to\' กับ \'change x by\' ต่างกันยังไง' },
      },
      hint: {
        en: '\'go to\' puts the sprite at a place. What happens to the 50 from before?',
        th: '\'go to\' วางตัวละครไว้ที่ตำแหน่งหนึ่ง แล้วค่า 50 ก่อนหน้าจะเป็นยังไงต่อ',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '55\n10', th: '55\n10' },
            note: {
              en: '\'go to\' puts the sprite at (10, 10) and forgets the 50 from before.',
              th: '\'go to\' วางตัวละครไว้ที่ (10, 10) และไม่สนค่า 50 ก่อนหน้า',
            },
          },
          {
            id: 'b',
            text: { en: '15\n10', th: '15\n10' },
            note: {
              en: '\'go to\' puts the sprite at (10, 10), then x changes by 5: x = 15, y = 10.',
              th: '\'go to\' วางตัวละครไว้ที่ (10, 10) แล้ว x เปลี่ยนไป 5: x = 15, y = 10',
            },
          },
          {
            id: 'c',
            text: { en: '5\n10', th: '5\n10' },
            note: {
              en: '\'change x by 5\' moves on from the 10 that \'go to\' gave x.',
              th: '\'change x by 5\' เลื่อนต่อจาก 10 ที่ \'go to\' ให้ x ไว้',
            },
          },
          {
            id: 'd',
            text: { en: '15\n15', th: '15\n15' },
            note: {
              en: 'Only x changes by 5. y stays where go to put it.',
              th: 'มีแค่ x ที่เปลี่ยนไป 5 ส่วน y อยู่ที่เดิมตามที่ go to วางไว้',
            },
          },
          {
            id: 'e',
            text: { en: '65\n10', th: '65\n10' },
            note: { en: '\'go to\' replaces x, so the 50 is gone.', th: '\'go to\' แทนที่ค่า x ค่า 50 จึงหายไป' },
          },
        ],
      },
    },
    {
      id: 'down',
      phase: 'practise',
      program: 'down',
      points: 1,
      prompt: {
        en: 'Read the blocks from top to bottom. What does the sprite say?\nYou have the program\'s blocks and the answer cards.\nYour card should match everything the sprite says, line by line.\nPick 1, then press \'Check\'.\nYou\'ll learn: to follow y through several changes.',
        th: 'อ่านบล็อกจากบนลงล่าง แล้วตอบว่าตัวละครพูดว่าอะไร\nบนจอมีบล็อกของโปรแกรมและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับทุกอย่างที่ตัวละครพูด เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ไล่ค่า y ตามการเปลี่ยนหลายครั้ง',
      },
      task: {
        chip: { en: 'Practise · change y by', th: 'ฝึก · change y by' },
        look: 'blocks',
        goal: { en: 'What does the sprite say?', th: 'ตัวละครพูดว่าอะไร' },
        steps: [
          { en: 'Read the blocks from top to bottom.', th: 'อ่านบล็อกจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches every line it says.', th: 'ข้อที่เลือกตรงกับทุกบรรทัดที่พูด' },
        why: { en: 'You\'ll follow y through more than one change.', th: 'จะได้ไล่ค่า y ที่เปลี่ยนหลายครั้ง' },
      },
      hint: {
        en: 'Write y down after each change. A minus number takes away.',
        th: 'จดค่า y หลังแต่ละ change เลขติดลบคือลบออก',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '30\n-50\n0', th: '30\n-50\n0' },
            note: {
              en: '\'change y by -50\' moves on from the 30 already there.',
              th: '\'change y by -50\' เลื่อนต่อจาก 30 ที่มีอยู่แล้ว',
            },
          },
          {
            id: 'b',
            text: { en: '30\n20\n0', th: '30\n20\n0' },
            note: { en: 'Taking 50 away from 30 goes below 0.', th: 'เอา 30 ลบ 50 จะต่ำกว่า 0' },
          },
          {
            id: 'c',
            text: { en: '30\n-20\n30', th: '30\n-20\n30' },
            note: { en: 'Only y changed. x stayed where it started.', th: 'มีแค่ y ที่เปลี่ยน x ยังอยู่ที่จุดเริ่มต้น' },
          },
          {
            id: 'd',
            text: { en: '30\n-20\n0', th: '30\n-20\n0' },
            note: {
              en: 'y = 0 + 30 = 30, then 30 - 50 = -20. x never changes, so it stays 0.',
              th: 'y = 0 + 30 = 30 แล้ว 30 - 50 = -20 ส่วน x ไม่เปลี่ยนเลย จึงยังเป็น 0',
            },
          },
          {
            id: 'e',
            text: { en: '30\n-20', th: '30\n-20' },
            note: {
              en: 'There are three \'say\' blocks, so the sprite says three lines.',
              th: 'มีบล็อก \'say\' 3 อัน ตัวละครจึงพูด 3 บรรทัด',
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
        en: 'Imagine one block is different (you don\'t edit the blocks): the second \'change x by 20\' becomes \'go to x: 20 y: 0\'. What does the sprite say?\nYou have the blocks before the change and the answer cards.\nYour card should match everything the sprite says after the change, line by line.\nPick 1, then press \'Check\'.\nYou\'ll learn: what \'go to\' does in place of a \'change\' block.',
        th: 'ลองนึกว่ามีบล็อกเปลี่ยนไป 1 อัน (ไม่ต้องแก้บล็อกจริง): \'change x by 20\' อันที่ 2 เปลี่ยนเป็น \'go to x: 20 y: 0\' แล้วตอบว่าตัวละครพูดว่าอะไร\nบนจอมีบล็อกแบบก่อนเปลี่ยนและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับทุกอย่างที่ตัวละครพูดหลังเปลี่ยนบล็อก เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: \'go to\' ทำอะไรเมื่อใช้แทนบล็อก change',
      },
      task: {
        chip: { en: 'Practise · replace a block', th: 'ฝึก · เปลี่ยนบล็อก' },
        look: 'blocks',
        goal: { en: '1 block changes. What will the sprite say?', th: 'ลองนึกว่าบล็อก 1 อันเปลี่ยนไป ตัวละครจะพูดว่าอะไร' },
        steps: [
          { en: 'Find the second \'change x by 20\'.', th: 'หา \'change x by 20\' อันที่ 2' },
          { en: 'Imagine it is \'go to x: 20 y: 0\'.', th: 'นึกว่าบล็อกนั้นเป็น \'go to x: 20 y: 0\'' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches the changed program.', th: 'ข้อที่เลือกตรงกับโปรแกรมที่เปลี่ยนแล้ว' },
        why: { en: 'You\'ll see what \'go to\' does in place of a change block.', th: 'จะได้เห็นว่า \'go to\' ทำอะไรเมื่อใช้แทน change' },
      },
      hint: {
        en: '\'go to\' does not add. It puts the sprite at that place.',
        th: '\'go to\' ไม่ได้บวกเพิ่ม แต่วางตัวละครไว้ที่ตำแหน่งนั้น',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '40', th: '40' },
            note: { en: 'That is what it says before the change.', th: 'นั่นคือสิ่งที่พูดก่อนเปลี่ยนบล็อก' },
          },
          {
            id: 'b',
            text: { en: '0', th: '0' },
            note: {
              en: '\'go to x: 20\' puts x at a number, and that number is not 0.',
              th: '\'go to x: 20\' วาง x ไว้ที่ตัวเลขหนึ่ง และตัวเลขนั้นไม่ใช่ 0',
            },
          },
          {
            id: 'c',
            text: { en: '60', th: '60' },
            note: {
              en: '\'go to\' does not move on from where the sprite is.',
              th: '\'go to\' ไม่ได้เลื่อนต่อจากตำแหน่งเดิมของตัวละคร',
            },
          },
          {
            id: 'd',
            text: { en: '20', th: '20' },
            note: {
              en: 'x becomes 20, then \'go to x: 20 y: 0\' puts it at 20 again.',
              th: 'x กลายเป็น 20 แล้ว \'go to x: 20 y: 0\' วางไว้ที่ 20 อีกครั้ง',
            },
          },
          {
            id: 'e',
            text: { en: '2020', th: '2020' },
            note: { en: 'Numbers add up. They do not join like text.', th: 'ตัวเลขจะบวกกัน ไม่ได้ต่อกันแบบข้อความ' },
          },
        ],
      },
    },
    {
      id: 'fix',
      phase: 'fix',
      points: 2,
      prompt: {
        en: 'Fix the blocks. They should make the sprite say 50, but it says 70.\nYou have 3 blocks: go to a place, change x, then say x position.\nYou\'re done when the sprite says 50. The screen\'s last line shows where it stops, in the form \'x: …, y: …, direction: …\', and \'Check\' compares that line too.\nPress \'Run\' to watch the stage, then press \'Check\'.\nYou\'ll learn: how \'change x by\' moves the sprite from where it is.',
        th: 'แก้บล็อกให้ถูก บล็อกชุดนี้ควรทำให้ตัวละครพูดว่า 50 แต่ตอนนี้พูดว่า 70\nบนจอมีบล็อก 3 อัน: ไปที่ตำแหน่งหนึ่ง เปลี่ยนค่า x แล้วพูด x position\nเสร็จเมื่อตัวละครพูดว่า 50 บรรทัดสุดท้ายของจอบอกว่าตัวละครหยุดที่ไหน ในรูป \'x: …, y: …, direction: …\' และ \'ตรวจคำตอบ\' จะเทียบบรรทัดนี้ด้วย\n{learner} กด \'รัน\' ดูเวทีก่อน แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: \'change x by\' พาตัวละครเลื่อนจากจุดที่อยู่ตอนนี้',
      },
      task: {
        chip: { en: 'Fix · change x by', th: 'แก้บั๊ก · change x by' },
        look: 'say',
        goal: { en: 'Make the sprite say 50. Now it says 70.', th: 'ทำให้ตัวละครพูดว่า 50 (ตอนนี้พูดว่า 70)' },
        steps: [
          { en: 'Press [Run] and watch the stage.', th: 'กด [รัน] แล้วดูเวที' },
          { en: 'Fix the number that moves x.', th: 'แก้ตัวเลขในบล็อกที่เลื่อน x' },
          { en: 'Press [Run] again, then [Check].', th: 'กด [รัน] อีกครั้ง แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'The sprite says 50.', th: 'ตัวละครพูดว่า 50' },
        why: { en: '\'change x by\' moves the sprite on from where it is now.', th: '\'change x by\' เลื่อนตัวละครต่อจากจุดที่อยู่ตอนนี้' },
      },
      hint: {
        en: 'The sprite starts at x = 100. How much must x change to reach 50? Going left is a minus number.',
        th: 'ตัวละครเริ่มที่ x = 100 ต้องเปลี่ยน x เท่าไรจึงจะถึง 50 ไปทางซ้ายคือเลขลบ',
      },
      ask: {
        kind: 'code',
        mode: 'fix',
        starter: '{"blocks":{"languageVersion":0,"blocks":[{"type":"sprite_go_to","inputs":{"X":{"block":{"type":"math_number","fields":{"NUM":100}}},"Y":{"block":{"type":"math_number","fields":{"NUM":0}}}},"next":{"block":{"type":"sprite_change_x","inputs":{"DX":{"block":{"type":"math_number","fields":{"NUM":-30}}}},"next":{"block":{"type":"sprite_say","inputs":{"MESSAGE":{"block":{"type":"sprite_x"}}}}}}},"x":0,"y":0}]},"variables":[]}',
        visibleCases: [{ id: 'case-1', input: [], expected: ['50', 'x: 50, y: 0, direction: 90'] }],
        skeleton: '{"blocks":{"languageVersion":0,"blocks":[{"type":"sprite_go_to","inputs":{"X":{"block":{"type":"math_number","fields":{"NUM":100}}},"Y":{"block":{"type":"math_number","fields":{"NUM":0}}}},"next":{"block":{"type":"sprite_change_x","inputs":{"DX":{"block":{"type":"blank"}}},"next":{"block":{"type":"sprite_say","inputs":{"MESSAGE":{"block":{"type":"sprite_x"}}}}}}},"x":0,"y":0}]},"variables":[]}',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 2,
      prompt: {
        en: 'Move the sprite 30 to the right and 40 up. Then make it say its x position, and then its y position.\nYou have one \'change x by 10\' block to start from.\nYou\'re done when the sprite says 30, then 40. The screen\'s last line shows where it stops, in the form \'x: …, y: …, direction: …\', and \'Check\' compares that line too.\nBuild it with blocks, press \'Run\' to try it, then press \'Check\'.\nYou\'ll learn: to move the sprite right and up by a set amount.',
        th: 'ให้ตัวละครเลื่อนไปทางขวา 30 และขึ้นไปด้านบน 40 แล้วพูด x position ตามด้วย y position\nบนจอมีบล็อก \'change x by 10\' ให้เริ่ม 1 อัน\nเสร็จเมื่อตัวละครพูดว่า 30 แล้ว 40 บรรทัดสุดท้ายของจอบอกว่าตัวละครหยุดที่ไหน ในรูป \'x: …, y: …, direction: …\' และ \'ตรวจคำตอบ\' จะเทียบบรรทัดนี้ด้วย\n{learner} ต่อบล็อกเอง กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: เลื่อนตัวละครไปทางขวาและขึ้นบนตามระยะที่กำหนด',
      },
      task: {
        chip: { en: 'Write · change y by', th: 'เขียนเอง · change y by' },
        look: 'blocks',
        goal: { en: 'Move the sprite 30 right and 40 up.', th: 'เลื่อนตัวละครไปทางขวา 30 และขึ้น 40' },
        steps: [
          { en: 'Build on the \'change x by 10\' block.', th: 'ต่อจากบล็อก \'change x by 10\'' },
          { en: 'Then say x position, then y position.', th: 'แล้วพูด x position ตามด้วย y position' },
          { en: 'Press [Run], then [Check].', th: 'กด [รัน] แล้ว [ตรวจคำตอบ]' },
        ],
        done: { en: 'The sprite says 30, then 40.', th: 'ตัวละครพูดว่า 30 แล้ว 40' },
        why: { en: 'You\'ll move the sprite right and up by a set amount.', th: 'จะได้เลื่อนตัวละครไปขวาและขึ้นตามระยะที่กำหนด' },
      },
      hint: {
        en: '\'change x by 30\' goes right and \'change y by 40\' goes up. Then use two \'say\' blocks: x position first, then y position.',
        th: '\'change x by 30\' ไปทางขวา และ \'change y by 40\' ขึ้นไปด้านบน แล้วใช้บล็อก \'say\' 2 บล็อก: x position ก่อน แล้วค่อย y position',
      },
      ask: {
        kind: 'code',
        mode: 'write',
        starter: '{"blocks":{"languageVersion":0,"blocks":[{"type":"sprite_change_x","inputs":{"DX":{"block":{"type":"math_number","fields":{"NUM":10}}}},"x":0,"y":0}]},"variables":[]}',
        visibleCases: [{ id: 'case-1', input: [], expected: ['30', '40', 'x: 30, y: 40, direction: 90'] }],
        skeleton: '{"blocks":{"languageVersion":0,"blocks":[{"type":"sprite_change_x","inputs":{"DX":{"block":{"type":"blank"}}},"next":{"block":{"type":"sprite_change_y","inputs":{"DY":{"block":{"type":"blank"}}},"next":{"block":{"type":"sprite_say","inputs":{"MESSAGE":{"block":{"type":"sprite_x"}}},"next":{"block":{"type":"sprite_say","inputs":{"MESSAGE":{"block":{"type":"sprite_y"}}}}}}}}},"x":0,"y":0}]},"variables":[]}',
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      program: 'challenge',
      points: 5,
      prompt: {
        en: 'Challenge, in the HKICO style! Read the blocks from top to bottom. What does the sprite say?\nYou have the program\'s blocks and the answer cards.\nYour card should match everything the sprite says, line by line.\nPick 1, then press \'Check\'.\nStuck? Open \'Hint 1\' below.\nYou\'ll learn: to keep track of x and y, block by block.',
        th: 'โจทย์ท้าทายแบบ HKICO! อ่านบล็อกจากบนลงล่าง แล้วตอบว่าตัวละครพูดว่าอะไร\nบนจอมีบล็อกของโปรแกรมและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับทุกอย่างที่ตัวละครพูด เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย\nสิ่งที่จะได้เรียนรู้: ตามดูค่า x และ y ทีละบล็อก',
      },
      task: {
        chip: { en: 'Challenge · x and y', th: 'ท้าทาย · x และ y' },
        look: 'blocks',
        goal: { en: 'HKICO style: what does the sprite say?', th: 'แบบ HKICO: ตัวละครพูดว่าอะไร' },
        steps: [
          { en: 'Write down x and y after each block.', th: 'จดค่า x และ y หลังแต่ละบล็อก' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? [Hint 1] is free.', th: 'ติดอยู่ใช่ไหม เปิด [คำใบ้ 1] ได้ฟรี' },
        ],
        done: { en: 'Your card matches every line it says.', th: 'ข้อที่เลือกตรงกับทุกบรรทัดที่พูด' },
        why: { en: 'You\'ll keep track of x and y, block by block.', th: 'จะได้ตามดูค่า x และ y ทีละบล็อก' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '-15\n-40', th: '-15\n-40' },
            note: {
              en: '\'change x by -10\' is the last move. It takes 10 away.',
              th: '\'change x by -10\' เป็นการเลื่อนครั้งสุดท้าย ต้องลบออกอีก 10',
            },
          },
          {
            id: 'b',
            text: { en: '-25\n-40', th: '-25\n-40' },
            note: {
              en: 'x = -40 + 25 - 10 = -25 and y = 60 - 100 = -40.',
              th: 'x = -40 + 25 - 10 = -25 และ y = 60 - 100 = -40',
            },
          },
          {
            id: 'c',
            text: { en: '-25\n160', th: '-25\n160' },
            note: {
              en: '\'change y by -100\' takes 100 away. It does not add.',
              th: '\'change y by -100\' ลบออก 100 ไม่ได้บวกเพิ่ม',
            },
          },
          {
            id: 'd',
            text: { en: '-40\n-25', th: '-40\n-25' },
            note: {
              en: 'The first \'say\' block tells x, the second tells y.',
              th: 'บล็อก \'say\' อันแรกบอก x อันที่สองบอก y',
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
      en: 'Write x and y down after every block. \'change x by\' only moves x, and \'change y by\' only moves y.',
      th: 'จดค่า x และ y หลังแต่ละบล็อก \'change x by\' เลื่อนแค่ x และ \'change y by\' เลื่อนแค่ y',
    },
    {
      en: 'Block by block:',
      th: 'ไล่ทีละบล็อก:',
      math: [
        { en: 'go to: x = -40, y = 60', th: 'go to: x = -40, y = 60' },
        { en: 'change x by 25: x = -15', th: 'change x by 25: x = -15' },
        { en: 'change y by -100: y = -40', th: 'change y by -100: y = -40' },
        { en: 'change x by -10: x = -25', th: 'change x by -10: x = -25' },
        { en: 'It says -25, then -40. Answer: B', th: 'พูดว่า -25 แล้ว -40 ตอบข้อ B' },
      ],
    },
  ],
  recap: {
    en: '(0, 0) is the middle of the stage. x goes right, y goes up, and a minus number means left or down.\n\'go to\' puts the sprite at a place. \'change x by\' and \'change y by\' move it on from where it is.\nEach \'say\' is one line of what the sprite says.',
    th: '(0, 0) คือกลางเวที x ไปทางขวา y ขึ้นด้านบน และเลขติดลบคือทางซ้ายหรือด้านล่าง\n\'go to\' วางตัวละครไว้ที่ตำแหน่งหนึ่ง ส่วน \'change x by\' และ \'change y by\' เลื่อนต่อจากที่อยู่เดิม\n\'say\' แต่ละอันคือคำพูด 1 บรรทัด',
  },
  notePrompt: { en: 'How do you keep track of where the sprite is?', th: 'จะคอยดูว่าตัวละครอยู่ตรงไหนได้ยังไง' },
  trap: {
    line: 3,
    code: 'change y by -100',
    habit: null,
    trap: { en: 'Adding 100 to y, or mixing up which say tells x.', th: 'บวก 100 เข้า y หรือสับสนว่า say อันไหนบอก x' },
    rule: {
      en: 'A minus number takes away: 60 - 100 = -40. The says run in order: x first, then y.',
      th: 'เลขติดลบคือลบออก: 60 - 100 = -40 และ say ทำงานตามลำดับ: x ก่อน แล้ว y',
    },
  },
};
