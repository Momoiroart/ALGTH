// HKICO SC1 L4: Variables and the sprite (HKICO Scratch module 1, motion and the stage; the Owner 24 Oct 11:40 order,
// shaped like HKICO Blockly module 1: 15 points, 5 cards A-E). The question is "What does the sprite say?": each 'say'
// block is one line of the card. Our own HKICO-style steps; the change step asks about the program after one block
// changes. The fix and write steps are real blocks in the block workspace (the Owner 25 Oct), checked on the server's case:
// what the sprite says, then where it stops. The challenge is real blocks, built from a paper question (named in the
// step's source line); our own task, wording and blocks, and no paper text. Recorded with Blockly 13.3.0
// and our sprite stage (src/blocks/sprite.ts); the right answers are in pysteps-keys/hkico-sc1-l4.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoSc1L4: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-sc1-l4',
  module: 'hkico-sc-motion',
  order: 4,
  time: 20,
  language: 'scratch',
  title: { en: 'Variables and the sprite', th: 'ตัวแปรกับตัวละคร' },
  story: {
    en: 'Nana writes numbers on cards for Pong: how far to walk, which way to point, where the lantern is. A variable (a named box for a value) holds a number like that, and the sprite blocks can use it.',
    th: 'นานาเขียนตัวเลขไว้บนการ์ดให้ป๋อง เช่น เดินไกลเท่าไร หันไปทางไหน ตะเกียงอยู่ตรงไหน ตัวแปร (กล่องที่มีชื่อ เอาไว้เก็บค่า) เก็บตัวเลขแบบนี้ไว้ได้ แล้วบล็อกของตัวละครก็หยิบไปใช้ได้',
  },
  steps: [
    {
      id: 'predict',
      phase: 'predict',
      program: 'predict',
      points: 0,
      prompt: {
        en: 'Have a guess. This one has no points. Read the blocks from top to bottom. What does the sprite say?\nYou have the program\'s blocks and the answer cards.\nYour card should match everything the sprite says, line by line.\nPick 1, then press \'Check\'.\nYou\'ll learn: how sprite blocks use a variable\'s value.',
        th: 'ลองทายดูก่อน ข้อนี้ไม่คิดคะแนน อ่านบล็อกจากบนลงล่าง แล้วทายว่าตัวละครพูดว่าอะไร\nบนจอมีบล็อกของโปรแกรมและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับทุกอย่างที่ตัวละครพูด เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: บล็อกของตัวละครใช้ค่าในตัวแปรอย่างไร',
      },
      task: {
        chip: { en: 'Guess · variables', th: 'ลองทาย · ตัวแปร' },
        look: 'blocks',
        goal: { en: 'What does the sprite say? Have a guess.', th: 'ตัวละครพูดว่าอะไร ลองทายดู' },
        steps: [
          { en: 'Read the blocks from top to bottom.', th: 'อ่านบล็อกจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'You picked 1 card and pressed [Check].', th: 'เลือก 1 ข้อและกด [ตรวจคำตอบ] แล้ว' },
        why: { en: 'You\'ll see how sprite blocks use a variable\'s value.', th: 'จะได้เห็นว่าบล็อกของตัวละครใช้ค่าในตัวแปรยังไง' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '15', th: '15' },
            note: { en: 'There are two \'move step steps\' blocks.', th: 'มีบล็อก \'move step steps\' 2 อัน' },
          },
          {
            id: 'b',
            text: { en: '0', th: '0' },
            note: { en: 'step is set to 15 before the sprite moves.', th: 'โปรแกรม set step เป็น 15 ก่อนที่ตัวละครจะเดิน' },
          },
          {
            id: 'c',
            text: { en: '1515', th: '1515' },
            note: {
              en: 'The sprite walks the steps. No block here joins numbers like text.',
              th: 'ตัวละครเดินตามจำนวนก้าว ไม่มีบล็อกไหนเอาตัวเลขมาต่อกันแบบข้อความ',
            },
          },
          {
            id: 'd',
            text: { en: '30', th: '30' },
            note: {
              en: 'step is 15, and the sprite moves 15 twice, so 15 + 15 = 30.',
              th: 'step เป็น 15 และตัวละครเดิน 15 ก้าว 2 ครั้ง: 15 + 15 = 30',
            },
          },
          {
            id: 'e',
            text: { en: 'step', th: 'step' },
            note: {
              en: '\'x position\' gives a number: where the sprite is.',
              th: '\'x position\' ให้ค่าเป็นตัวเลข คือตำแหน่งของตัวละคร',
            },
          },
        ],
      },
    },
    {
      id: 'grow',
      phase: 'learn',
      program: 'grow',
      runner: 'grow',
      points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch size, x position, y position and direction.\n2) Tick the 2 true sentences.\nYou have the program\'s blocks and 4 sentences about it.\nYou\'re done when your 2 ticks match what the program did.\nThen press \'Check\'.\nYou\'ll learn: how a variable changes inside a repeat.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ แล้วดู size, x position, y position และ direction\n2) ติ๊ก 2 ข้อที่ถูก\nบนจอมีบล็อกของโปรแกรมและประโยค 4 ข้อ\nเสร็จเมื่อ 2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำจริง\nแล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ค่าตัวแปรเปลี่ยนอย่างไรเมื่ออยู่ใน repeat',
      },
      task: {
        chip: { en: 'Learn · a growing variable', th: 'เรียนรู้ · ตัวแปรที่เพิ่มขึ้น' },
        look: 'next',
        goal: { en: 'Which 2 sentences are true for this program?', th: 'ประโยค 2 ข้อไหนที่ถูกกับโปรแกรมนี้' },
        steps: [
          { en: 'Press [Next line] until the end.', th: 'กด [บรรทัดถัดไป] จนจบ' },
          { en: 'Watch size and x position change.', th: 'ดู size กับ x position เปลี่ยนไป' },
          { en: 'Tick 2, then press [Check].', th: 'ติ๊ก 2 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your 2 ticks match what the program did.', th: '2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำ' },
        why: { en: 'You\'ll see how a variable changes inside a repeat.', th: 'จะได้เห็นว่าค่าตัวแปรเปลี่ยนยังไงเมื่ออยู่ใน repeat' },
      },
      hint: { en: 'Watch size in the table. It changes each time round.', th: 'ดู size ในตาราง ค่าจะเปลี่ยนทุกรอบ' },
      ask: {
        kind: 'choice',
        mode: 'true',
        many: true,
        count: 2,
        options: [
          {
            id: 'a',
            text: { en: 'The sprite moves 10, then 20, then 30 steps.', th: 'ตัวละครเดิน 10 แล้ว 20 แล้ว 30 ก้าว' },
            note: {
              en: '\'move size steps\' uses whatever size is in that round.',
              th: '\'move size steps\' ใช้ค่า size ของรอบนั้น',
            },
          },
          {
            id: 'b',
            text: { en: 'size is 10 every time round the repeat.', th: 'size เป็น 10 ทุกรอบของ repeat' },
            note: {
              en: '\'change size by 10\' adds 10 each time round, so size grows.',
              th: '\'change size by 10\' บวก 10 ทุกรอบ size จึงเพิ่มขึ้นเรื่อย ๆ',
            },
          },
          {
            id: 'c',
            text: { en: 'The sprite says 60, then 40.', th: 'ตัวละครพูด 60 แล้ว 40' },
            note: {
              en: 'x = 10 + 20 + 30 = 60, and size has grown to 40.',
              th: 'x = 10 + 20 + 30 = 60 และ size เพิ่มขึ้นเป็น 40',
            },
          },
          {
            id: 'd',
            text: { en: '\'change size by 10\' moves the sprite.', th: '\'change size by 10\' ทำให้ตัวละครเดิน' },
            note: {
              en: 'It changes the variable only. \'move\' is what moves the sprite.',
              th: 'บล็อกนี้เปลี่ยนแค่ตัวแปร \'move\' เท่านั้นที่ทำให้ตัวละครเดิน',
            },
          },
        ],
      },
    },
    {
      id: 'join',
      phase: 'practise',
      program: 'join',
      points: 1,
      prompt: {
        en: 'Read the blocks from top to bottom. What does the sprite say?\nYou have the program\'s blocks and the answer cards.\nYour card should match everything the sprite says, line by line.\nPick 1, then press \'Check\'.\nYou\'ll learn: how \'create text with\' joins text and numbers.',
        th: 'อ่านบล็อกจากบนลงล่าง แล้วตอบว่าตัวละครพูดว่าอะไร\nบนจอมีบล็อกของโปรแกรมและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับทุกอย่างที่ตัวละครพูด เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: \'create text with\' ต่อข้อความกับตัวเลขอย่างไร',
      },
      task: {
        chip: { en: 'Practise · \'create text with\'', th: 'ฝึก · \'create text with\'' },
        look: 'blocks',
        goal: { en: 'What does the sprite say?', th: 'ตัวละครพูดว่าอะไร' },
        steps: [
          { en: 'Read the blocks from top to bottom.', th: 'อ่านบล็อกจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches every line it says.', th: 'ข้อที่เลือกตรงกับทุกบรรทัดที่พูด' },
        why: { en: 'You\'ll see how \'create text with\' joins text and numbers.', th: 'จะได้เห็นว่า \'create text with\' ต่อข้อความกับตัวเลขยังไง' },
      },
      hint: {
        en: 'Work out n × 5 first. \'create text with\' puts the pieces side by side.',
        th: 'คิด n × 5 ก่อน แล้ว \'create text with\' จะเอาแต่ละชิ้นมาต่อกัน',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'x= 20', th: 'x= 20' },
            note: {
              en: '\'create text with\' adds no space between the pieces.',
              th: '\'create text with\' ไม่เติมช่องว่างระหว่างชิ้น',
            },
          },
          {
            id: 'b',
            text: { en: 'x=9', th: 'x=9' },
            note: { en: 'The block is n × 5, not n + 5.', th: 'บล็อกนี้คือ n × 5 ไม่ใช่ n + 5' },
          },
          {
            id: 'c',
            text: { en: 'x=20', th: 'x=20' },
            note: {
              en: 'n × 5 = 20, so x goes from 0 to 20. Then \'create text with\' puts x= in front, with no space.',
              th: 'n × 5 = 20 x จึงเปลี่ยนจาก 0 เป็น 20 แล้ว \'create text with\' เอา x= มาต่อข้างหน้าโดยไม่มีช่องว่าง',
            },
          },
          {
            id: 'd',
            text: { en: 'x=x position', th: 'x=x position' },
            note: {
              en: 'The \'x position\' block gives a number, not its own name.',
              th: 'บล็อก \'x position\' ให้ค่าเป็นตัวเลข ไม่ใช่ชื่อของตัวเอง',
            },
          },
          {
            id: 'e',
            text: { en: '20', th: '20' },
            note: { en: '\'create text with\' joins x= and the number.', th: '\'create text with\' ต่อ x= กับตัวเลข' },
          },
        ],
      },
    },
    {
      id: 'remember',
      phase: 'practise',
      program: 'remember',
      points: 1,
      prompt: {
        en: 'Read the blocks from top to bottom. What does the sprite say?\nYou have the program\'s blocks and the answer cards.\nYour card should match everything the sprite says, line by line.\nPick 1, then press \'Check\'.\nYou\'ll learn: how a variable and \'x position\' work together.',
        th: 'อ่านบล็อกจากบนลงล่าง แล้วตอบว่าตัวละครพูดว่าอะไร\nบนจอมีบล็อกของโปรแกรมและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับทุกอย่างที่ตัวละครพูด เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ตัวแปรกับ \'x position\' ทำงานด้วยกันอย่างไร',
      },
      task: {
        chip: { en: 'Practise · x position in a variable', th: 'ฝึก · เก็บ x position ในตัวแปร' },
        look: 'blocks',
        goal: { en: 'What does the sprite say?', th: 'ตัวละครพูดว่าอะไร' },
        steps: [
          { en: 'Read the blocks from top to bottom.', th: 'อ่านบล็อกจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches every line it says.', th: 'ข้อที่เลือกตรงกับทุกบรรทัดที่พูด' },
        why: { en: 'You\'ll see how a variable and \'x position\' work together.', th: 'จะได้เห็นว่าตัวแปรกับ \'x position\' ทำงานด้วยกันยังไง' },
      },
      hint: {
        en: '\'set here to x position\' copies x once. Does here follow the sprite after that?',
        th: '\'set here to x position\' คัดลอกค่า x ครั้งเดียว หลังจากนั้น here เปลี่ยนตามตัวละครไหม',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '50\n50', th: '50\n50' },
            note: {
              en: '\'set here to x position\' copies x once. It does not follow the sprite.',
              th: '\'set here to x position\' คัดลอกค่า x ครั้งเดียว ไม่ได้เปลี่ยนตามตัวละคร',
            },
          },
          {
            id: 'b',
            text: { en: '30\n30', th: '30\n30' },
            note: { en: '\'change x by 20\' runs before the last say.', th: '\'change x by 20\' ทำงานก่อน say อันสุดท้าย' },
          },
          {
            id: 'c',
            text: { en: '0\n50', th: '0\n50' },
            note: { en: 'here is set after the sprite has moved 30.', th: 'โปรแกรม set here หลังจากตัวละครเลื่อนไป 30 แล้ว' },
          },
          {
            id: 'd',
            text: { en: '20\n50', th: '20\n50' },
            note: {
              en: 'here holds the x position, not the last change.',
              th: 'here เก็บค่า x position ไม่ใช่ค่าที่เปลี่ยนครั้งล่าสุด',
            },
          },
          {
            id: 'e',
            text: { en: '30\n50', th: '30\n50' },
            note: {
              en: 'here keeps 30, the x position at the moment it was set. Then the sprite moves on to 50.',
              th: 'here เก็บ 30 ไว้ เพราะตอนที่ set นั้น x position เป็น 30 แล้วตัวละครก็เลื่อนต่อไปที่ 50',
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
        en: 'Imagine one block is different (you don\'t edit the blocks): \'set s to 10\' becomes \'set s to -10\'. What does the sprite say?\nYou have the blocks before the change and the answer cards.\nYour card should match everything the sprite says after the change, line by line.\nPick 1, then press \'Check\'.\nYou\'ll learn: how a variable\'s value changes what the sprite does.',
        th: 'ลองนึกว่ามีบล็อกเปลี่ยนไป 1 อัน (ไม่ต้องแก้บล็อกจริง): \'set s to 10\' เปลี่ยนเป็น \'set s to -10\' แล้วตอบว่าตัวละครพูดว่าอะไร\nบนจอมีบล็อกแบบก่อนเปลี่ยนและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับทุกอย่างที่ตัวละครพูดหลังเปลี่ยนบล็อก เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ค่าในตัวแปรเปลี่ยนสิ่งที่ตัวละครทำอย่างไร',
      },
      task: {
        chip: { en: 'Practise · replace a block', th: 'ฝึก · เปลี่ยนบล็อก' },
        look: 'blocks',
        goal: { en: '1 block changes. What will the sprite say?', th: 'ลองนึกว่าบล็อก 1 อันเปลี่ยนไป ตัวละครจะพูดว่าอะไร' },
        steps: [
          { en: 'Find \'set s to 10\'.', th: 'หา \'set s to 10\'' },
          { en: 'Imagine it is \'set s to -10\'.', th: 'นึกว่าบล็อกนั้นเป็น \'set s to -10\'' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches the changed program.', th: 'ข้อที่เลือกตรงกับโปรแกรมที่เปลี่ยนแล้ว' },
        why: { en: 'You\'ll see how a variable\'s value changes what the sprite does.', th: 'จะได้เห็นว่าค่าในตัวแปรเปลี่ยนสิ่งที่ตัวละครทำยังไง' },
      },
      hint: { en: 'A minus number of steps walks backwards.', th: 'จำนวนก้าวที่ติดลบคือเดินถอยหลัง' },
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
              en: 'A minus number of steps still moves the sprite, backwards.',
              th: 'จำนวนก้าวที่ติดลบยังทำให้ตัวละครเดิน แต่เป็นการถอยหลัง',
            },
          },
          {
            id: 'c',
            text: { en: '-10', th: '-10' },
            note: { en: 'The repeat moves the sprite 4 times.', th: 'repeat ทำให้ตัวละครเดิน 4 ครั้ง' },
          },
          {
            id: 'd',
            text: { en: '-40', th: '-40' },
            note: {
              en: 'Moving -10 steps walks backwards, and it happens 4 times: 4 × -10 = -40.',
              th: 'เดิน -10 ก้าวคือถอยหลัง และถอย 4 ครั้ง: 4 × -10 = -40',
            },
          },
          {
            id: 'e',
            text: { en: '-6', th: '-6' },
            note: {
              en: 'The repeat moves by s 4 times. It does not add 4 to s.',
              th: 'repeat เดินตามค่า s 4 ครั้ง ไม่ได้บวก 4 เข้า s',
            },
          },
        ],
      },
    },
    {
      id: 'fix',
      phase: 'fix',
      points: 2,
      prompt: {
        en: 'Fix the blocks. The sprite should walk up 50, so it says 50. But it says 0.\nYou have 4 blocks: set d, point in direction d, move 50, then say y position.\nYou\'re done when the sprite says 50. The screen\'s last line shows where it stops, in the form \'x: …, y: …, direction: …\', and \'Check\' compares that line too.\nPress \'Run\' to watch the stage, then press \'Check\'.\nYou\'ll learn: how a variable can hold a direction.',
        th: 'แก้บล็อกให้ถูก ตัวละครควรเดินขึ้นบน 50 จึงควรพูดว่า 50 แต่ตอนนี้พูดว่า 0\nบนจอมีบล็อก 4 อัน: ตั้งค่า d หันไปตามทิศ d เดิน 50 แล้วพูด y position\nเสร็จเมื่อตัวละครพูดว่า 50 บรรทัดสุดท้ายของจอบอกว่าตัวละครหยุดที่ไหน ในรูป \'x: …, y: …, direction: …\' และ \'ตรวจคำตอบ\' จะเทียบบรรทัดนี้ด้วย\n{learner} กด \'รัน\' ดูเวทีก่อน แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ตัวแปรเก็บค่าทิศได้',
      },
      task: {
        chip: { en: 'Fix · a direction in a variable', th: 'แก้บั๊ก · ทิศทางในตัวแปร' },
        look: 'say',
        goal: { en: 'Make the sprite say 50. Right now it says 0.', th: 'ทำให้ตัวละครพูดว่า 50 (ตอนนี้พูดว่า 0)' },
        steps: [
          { en: 'Press [Run] and watch the stage.', th: 'กด [รัน] แล้วดูเวที' },
          { en: 'Fix the number that d is set to.', th: 'แก้ตัวเลขที่ตั้งให้ d' },
          { en: 'Press [Run] again, then [Check].', th: 'กด [รัน] อีกครั้ง แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'The sprite says 50.', th: 'ตัวละครพูดว่า 50' },
        why: { en: 'You\'ll see that a variable can hold a direction.', th: 'จะได้รู้ว่าตัวแปรเก็บค่าทิศได้' },
      },
      hint: { en: 'Which direction points up? Set d to that number.', th: 'direction เท่าไรคือหันขึ้นบน ตั้งค่า d เป็นเลขนั้น' },
      ask: {
        kind: 'code',
        mode: 'fix',
        starter: '{"blocks":{"languageVersion":0,"blocks":[{"type":"variables_set","fields":{"VAR":{"id":"d"}},"inputs":{"VALUE":{"block":{"type":"math_number","fields":{"NUM":90}}}},"next":{"block":{"type":"sprite_point","inputs":{"DIRECTION":{"block":{"type":"variables_get","fields":{"VAR":{"id":"d"}}}}},"next":{"block":{"type":"sprite_move","inputs":{"STEPS":{"block":{"type":"math_number","fields":{"NUM":50}}}},"next":{"block":{"type":"sprite_say","inputs":{"MESSAGE":{"block":{"type":"sprite_y"}}}}}}}}},"x":0,"y":0}]},"variables":[{"name":"d","id":"d"}]}',
        visibleCases: [{ id: 'case-1', input: [], expected: ['50', 'x: 0, y: 50, direction: 0'] }],
        skeleton: '{"blocks":{"languageVersion":0,"blocks":[{"type":"variables_set","fields":{"VAR":{"id":"d"}},"inputs":{"VALUE":{"block":{"type":"blank"}}},"next":{"block":{"type":"sprite_point","inputs":{"DIRECTION":{"block":{"type":"variables_get","fields":{"VAR":{"id":"d"}}}}},"next":{"block":{"type":"sprite_move","inputs":{"STEPS":{"block":{"type":"math_number","fields":{"NUM":50}}}},"next":{"block":{"type":"sprite_say","inputs":{"MESSAGE":{"block":{"type":"blank"}}}}}}}}},"x":0,"y":0}]},"variables":[{"name":"d","id":"d"}]}',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 2,
      prompt: {
        en: 'Set k to 15. Change x by k and change y by k × 2. Then make the sprite say its x position, and then its y position.\nYou have the \'set k to 15\' block already in place.\nYou\'re done when the sprite says 15, then 30. The screen\'s last line shows where it stops, in the form \'x: …, y: …, direction: …\', and \'Check\' compares that line too.\nBuild it with blocks, press \'Run\' to try it, then press \'Check\'.\nYou\'ll learn: to move by an amount kept in a variable.',
        th: 'ตั้งค่า k เป็น 15 เปลี่ยน x เพิ่ม k และเปลี่ยน y เพิ่ม k × 2 จากนั้นให้ตัวละครพูด x position ตามด้วย y position\nบนจอมีบล็อก \'set k to 15\' ให้แล้ว\nเสร็จเมื่อตัวละครพูดว่า 15 แล้ว 30 บรรทัดสุดท้ายของจอบอกว่าตัวละครหยุดที่ไหน ในรูป \'x: …, y: …, direction: …\' และ \'ตรวจคำตอบ\' จะเทียบบรรทัดนี้ด้วย\n{learner} ต่อบล็อกเอง กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: เลื่อนตัวละครตามค่าที่เก็บไว้ในตัวแปร',
      },
      task: {
        chip: { en: 'Write · move by a variable', th: 'เขียนเอง · เลื่อนตามตัวแปร' },
        look: 'blocks',
        goal: { en: 'Change x by k and y by k × 2.', th: 'เปลี่ยน x เพิ่ม k และเปลี่ยน y เพิ่ม k × 2' },
        steps: [
          { en: 'Build on the \'set k to 15\' block.', th: 'ต่อจากบล็อก \'set k to 15\'' },
          { en: 'Then say x position, then y position.', th: 'แล้วพูด x position ตามด้วย y position' },
          { en: 'Press [Run], then [Check].', th: 'กด [รัน] แล้ว [ตรวจคำตอบ]' },
        ],
        done: { en: 'The sprite says 15, then 30.', th: 'ตัวละครพูดว่า 15 แล้ว 30' },
        why: { en: 'You\'ll move the sprite by an amount kept in a variable.', th: 'จะได้เลื่อนตัวละครตามค่าที่เก็บไว้ในตัวแปร' },
      },
      hint: {
        en: 'Drop the variable k into \'change x by\', and a \'×\' block (k × 2) into \'change y by\'.',
        th: 'วางตัวแปร k ลงใน \'change x by\' และวางบล็อก \'×\' (k × 2) ลงใน \'change y by\'',
      },
      ask: {
        kind: 'code',
        mode: 'write',
        starter: '{"blocks":{"languageVersion":0,"blocks":[{"type":"variables_set","fields":{"VAR":{"id":"k"}},"inputs":{"VALUE":{"block":{"type":"math_number","fields":{"NUM":15}}}},"x":0,"y":0}]},"variables":[{"name":"k","id":"k"}]}',
        visibleCases: [{ id: 'case-1', input: [], expected: ['15', '30', 'x: 15, y: 30, direction: 90'] }],
        skeleton: '{"blocks":{"languageVersion":0,"blocks":[{"type":"variables_set","fields":{"VAR":{"id":"k"}},"inputs":{"VALUE":{"block":{"type":"math_number","fields":{"NUM":15}}}},"next":{"block":{"type":"sprite_change_x","inputs":{"DX":{"block":{"type":"blank"}}},"next":{"block":{"type":"sprite_change_y","inputs":{"DY":{"block":{"type":"math_arithmetic","fields":{"OP":"MULTIPLY"},"inputs":{"A":{"block":{"type":"variables_get","fields":{"VAR":{"id":"k"}}}},"B":{"block":{"type":"blank"}}}}}},"next":{"block":{"type":"sprite_say","inputs":{"MESSAGE":{"block":{"type":"sprite_x"}}},"next":{"block":{"type":"sprite_say","inputs":{"MESSAGE":{"block":{"type":"sprite_y"}}}}}}}}}}},"x":0,"y":0}]},"variables":[{"name":"k","id":"k"}]}',
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      points: 5,
      source: {
        en: 'Built from HKICO Final Round 2024-2025 (Blockly), questions 7 and 10: move the object to its destination. Our own task and blocks.',
        th: 'สร้างจากข้อสอบ HKICO รอบชิงชนะเลิศ 2024-2025 (Blockly) ข้อ 7 และ 10: พาวัตถุไปยังจุดหมาย โจทย์และบล็อกเป็นของเราเอง',
      },
      prompt: {
        en: 'Module challenge, built from a real HKICO question!\nThe sprite starts at x: -40, y: -20, facing right. Move it to the flag at x: 60, y: 40 so that it ends facing up. Then make it say Arrived.\nYou have the start blocks: go to x: -40 y: -20, then point in direction 90.\nYou\'re done when the sprite says Arrived at the flag, facing up. The screen\'s last line shows where it stops, in the form \'x: …, y: …, direction: …\', and \'Check\' compares that line too.\nBuild it with blocks, press \'Run\' to try it, then press \'Check\'.\nYou\'ll learn: to plan moves and turns that reach a place.',
        th: 'โจทย์ท้าทายท้ายบท สร้างจากข้อสอบ HKICO จริง!\nตัวละครเริ่มที่ x: -40, y: -20 หันไปทางขวา พาไปที่ธงที่ x: 60, y: 40 ให้จบโดยหันขึ้นบน แล้วให้พูดว่า Arrived\nบนจอมีบล็อกเริ่มต้นให้แล้ว: go to x: -40 y: -20 และ point in direction 90\nเสร็จเมื่อตัวละครไปถึงธง หันขึ้นบน และพูดว่า Arrived บรรทัดสุดท้ายของจอบอกว่าตัวละครหยุดที่ไหน ในรูป \'x: …, y: …, direction: …\' และ \'ตรวจคำตอบ\' จะเทียบบรรทัดนี้ด้วย\n{learner} ต่อบล็อกเอง กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: วางแผนการเดินและการหมุนให้ถึงจุดหมาย',
      },
      task: {
        chip: { en: 'Challenge · reach the flag', th: 'ท้าทาย · ไปให้ถึงธง' },
        look: 'blocks',
        goal: { en: 'Walk the sprite to the flag at (60, 40).', th: 'พาตัวละครไปที่ธง (60, 40)' },
        steps: [
          { en: 'Build on the two start blocks.', th: 'ต่อจากบล็อกเริ่มต้น 2 อัน' },
          { en: 'Then make it say Arrived.', th: 'แล้วให้ตัวละครพูดว่า Arrived' },
          { en: 'Press [Run], then [Check].', th: 'กด [รัน] แล้ว [ตรวจคำตอบ]' },
        ],
        done: { en: 'It says Arrived at the flag, facing up.', th: 'พูดว่า Arrived ที่ธง และหันขึ้นบน' },
        why: { en: 'You\'ll plan moves and turns that reach a place.', th: 'จะได้วางแผนการเดินและการหมุนให้ถึงจุดหมาย' },
      },
      hint: {
        en: 'From x -40 to 60 is 100 to the right. From y -20 to 40 is 60 up. Facing right is direction 90. Which turn makes it face up (0)?',
        th: 'จาก x -40 ไป 60 คือไปทางขวา 100 จาก y -20 ไป 40 คือขึ้นบน 60 ตอนหันขวา direction เป็น 90 ต้องหมุนแบบไหนจึงจะหันขึ้นบน (0)',
      },
      ask: {
        kind: 'code',
        mode: 'write',
        starter: '{"blocks":{"languageVersion":0,"blocks":[{"type":"sprite_go_to","inputs":{"X":{"block":{"type":"math_number","fields":{"NUM":-40}}},"Y":{"block":{"type":"math_number","fields":{"NUM":-20}}}},"next":{"block":{"type":"sprite_point","inputs":{"DIRECTION":{"block":{"type":"math_number","fields":{"NUM":90}}}}}},"x":0,"y":0}]},"variables":[]}',
        visibleCases: [{ id: 'case-1', input: [], expected: ['Arrived', 'x: 60, y: 40, direction: 0'] }],
        skeleton: '{"blocks":{"languageVersion":0,"blocks":[{"type":"sprite_go_to","inputs":{"X":{"block":{"type":"math_number","fields":{"NUM":-40}}},"Y":{"block":{"type":"math_number","fields":{"NUM":-20}}}},"next":{"block":{"type":"sprite_point","inputs":{"DIRECTION":{"block":{"type":"math_number","fields":{"NUM":90}}}},"next":{"block":{"type":"sprite_move","inputs":{"STEPS":{"block":{"type":"blank"}}},"next":{"block":{"type":"sprite_turn_left","inputs":{"DEGREES":{"block":{"type":"blank"}}},"next":{"block":{"type":"sprite_move","inputs":{"STEPS":{"block":{"type":"blank"}}},"next":{"block":{"type":"sprite_say","inputs":{"MESSAGE":{"block":{"type":"blank"}}}}}}}}}}}}},"x":0,"y":0}]},"variables":[]}',
      },
    },
  ],
  hints: [
    {
      en: 'Work out how far right and how far up the flag is, then which way the sprite faces after each turn.',
      th: 'หาว่าธงอยู่ไปทางขวาและขึ้นบนเท่าไร แล้วดูว่าตัวละครหันไปทางไหนหลังหมุนแต่ละครั้ง',
    },
    {
      en: 'Block by block:',
      th: 'ไล่ทีละบล็อก:',
      math: [
        { en: 'move 100: x = -40 + 100 = 60', th: 'move 100: x = -40 + 100 = 60' },
        { en: 'turn left 90: direction 90 → 0 (up)', th: 'turn left 90: direction 90 → 0 (หันขึ้น)' },
        { en: 'move 60: y = -20 + 60 = 40', th: 'move 60: y = -20 + 60 = 40' },
        { en: 'say Arrived', th: 'say Arrived' },
      ],
    },
  ],
  recap: {
    en: 'A variable can hold a number of steps, a direction or a place.\nA block uses the variable\'s value at the moment the block runs.\n\'set here to x position\' copies the place once. \'create text with\' joins text and numbers with no spaces.',
    th: 'ตัวแปรเก็บจำนวนก้าว ทิศทาง หรือตำแหน่งได้\nบล็อกจะใช้ค่าของตัวแปรในตอนที่บล็อกนั้นทำงาน\n\'set here to x position\' คัดลอกตำแหน่งครั้งเดียว และ \'create text with\' ต่อข้อความกับตัวเลขโดยไม่เติมช่องว่าง',
  },
  notePrompt: {
    en: 'How do you keep track of a variable and the sprite together?',
    th: 'จะคอยดูค่าตัวแปรกับตัวละครไปพร้อมกันได้ยังไง',
  },
  trap: {
    line: 4,
    code: 'turn left 90 degrees',
    habit: null,
    trap: {
      en: 'Turning right 90 while facing right. Then the sprite faces down (180) and walks away from the flag.',
      th: 'หมุนขวา 90 ตอนที่หันขวาอยู่ ตัวละครจะหันลง (180) แล้วเดินออกห่างจากธง',
    },
    rule: { en: 'Facing right is 90. Turn left 90 to face up (0).', th: 'หันขวาคือ 90 ต้องหมุนซ้าย 90 จึงจะหันขึ้นบน (0)' },
  },
};
