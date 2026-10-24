// HKICO SC1 L4: Variables and the sprite (HKICO Scratch module 1, motion and the stage; the Owner 24 Oct 11:40 order,
// shaped like HKICO Blockly module 1: all-choice, 15 points, 5 cards A-E). The question is "What does the sprite say?":
// each 'say' block is one line of the card. Our own HKICO-style steps; the change step asks about the program after one
// block changes, and the fix step picks the one change that says the goal. The challenge is our own stand-in in the
// paper's style, not a paper question (the Scratch papers wait for the Owner, lesson 5). Recorded with Blockly 13.3.0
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
    en: 'The keeper writes numbers on cards: how far to walk, which way to point, where the lamp is. A variable holds a number like that, and the sprite blocks can use it.',
    th: 'ผู้ดูแลเขียนตัวเลขไว้บนการ์ด: เดินไกลเท่าไร หันไปทางไหน ตะเกียงอยู่ตรงไหน ตัวแปรเก็บตัวเลขแบบนั้นไว้ และบล็อกของตัวละครนำไปใช้ได้',
  },
  steps: [
    {
      id: 'predict',
      phase: 'predict',
      program: 'predict',
      points: 0,
      prompt: {
        en: 'Have a guess, this one has no points. What does the sprite say? Pick 1, then press \'Check\'.',
        th: 'ลองทายดูก่อน ข้อนี้ไม่คิดคะแนน ตัวละครพูดว่าอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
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
            note: { en: 'step is set to 15 before the sprite moves.', th: 'step ถูก set เป็น 15 ก่อนที่ตัวละครจะเดิน' },
          },
          {
            id: 'c',
            text: { en: '1515', th: '1515' },
            note: {
              en: 'The sprite walks the steps; nothing joins numbers like text.',
              th: 'ตัวละครเดินตามจำนวนก้าว ไม่มีอะไรต่อตัวเลขแบบข้อความ',
            },
          },
          {
            id: 'd',
            text: { en: '30', th: '30' },
            note: {
              en: 'step is 15, and the sprite moves 15 twice: 15 + 15 = 30.',
              th: 'step เป็น 15 และตัวละครเดิน 15 ก้าว 2 ครั้ง: 15 + 15 = 30',
            },
          },
          {
            id: 'e',
            text: { en: 'step', th: 'step' },
            note: {
              en: '\'x position\' tells a number: where the sprite is.',
              th: '\'x position\' บอกตัวเลข: ตำแหน่งของตัวละคร',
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
        en: '1) Press \'Next line\' until the program finishes, and watch x position, y position and direction. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ แล้วดู x position, y position และ direction 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: { en: 'Watch size in the table: it changes each time round.', th: 'ดู size ในตาราง: ค่าเปลี่ยนทุกรอบ' },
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
              en: '\'move size steps\' uses size as it is each time round.',
              th: '\'move size steps\' ใช้ค่า size ณ รอบนั้น',
            },
          },
          {
            id: 'b',
            text: { en: 'size is 10 every time round the repeat.', th: 'size เป็น 10 ทุกรอบของ repeat' },
            note: {
              en: '\'change size by 10\' adds 10 each time round, so size grows.',
              th: '\'change size by 10\' บวก 10 ทุกรอบ size จึงโตขึ้น',
            },
          },
          {
            id: 'c',
            text: { en: 'The sprite says 60, then 40.', th: 'ตัวละครพูด 60 แล้ว 40' },
            note: {
              en: 'x = 10 + 20 + 30 = 60, and size has grown to 40.',
              th: 'x = 10 + 20 + 30 = 60 และ size โตขึ้นเป็น 40',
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
      points: 2,
      prompt: {
        en: 'What does the sprite say? Pick 1, then press \'Check\'.',
        th: 'ตัวละครพูดว่าอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Work out n × 5 first. \'create text with\' puts the pieces side by side.',
        th: 'คิด n × 5 ก่อน \'create text with\' นำชิ้นส่วนมาต่อกัน',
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
              en: 'n × 5 = 20, so x goes from 0 to 20, and \'create text with\' puts x= in front with no space.',
              th: 'n × 5 = 20 x จึงเปลี่ยนจาก 0 เป็น 20 และ \'create text with\' นำ x= มาต่อข้างหน้าโดยไม่มีช่องว่าง',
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
      points: 2,
      prompt: {
        en: 'What does the sprite say? Pick 1, then press \'Check\'.',
        th: 'ตัวละครพูดว่าอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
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
              en: '\'set here to x position\' copies x once; it does not follow the sprite.',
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
            note: { en: 'here is set after the sprite has moved 30.', th: 'here ถูก set หลังจากตัวละครเลื่อนไป 30 แล้ว' },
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
              en: 'here keeps 30, the x position when it was set. The sprite then moves on to 50.',
              th: 'here เก็บ 30 ซึ่งเป็น x position ตอนที่ set แล้วตัวละครเลื่อนต่อไปที่ 50',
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
        en: 'Change one block: \'set s to 10\' becomes \'set s to -10\'. What does the sprite say? Pick 1, then press \'Check\'.',
        th: 'เปลี่ยนบล็อก 1 จุด: \'set s to 10\' กลายเป็น \'set s to -10\' ตัวละครพูดว่าอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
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
              en: 'Moving -10 steps walks backwards, 4 times: 4 × -10 = -40.',
              th: 'เดิน -10 ก้าวคือถอยหลัง 4 ครั้ง: 4 × -10 = -40',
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
      program: 'fix',
      points: 2,
      prompt: {
        en: 'These blocks should say 50, but they say 0. Which ONE change makes them say 50? Pick 1, then press \'Check\'.',
        th: 'บล็อกชุดนี้ควรพูดว่า 50 แต่พูดว่า 0 เปลี่ยนแค่ 1 อย่าง แบบไหนทำให้พูดว่า 50 {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'd is the direction. Which direction walks the sprite up?',
        th: 'd คือทิศทาง ทิศไหนที่ทำให้ตัวละครเดินขึ้น',
      },
      ask: {
        kind: 'choice',
        mode: 'program',
        options: [
          {
            id: 'a',
            text: {
              en: 'Change \'set d to 90\' into \'set d to 180\'.',
              th: 'เปลี่ยน \'set d to 90\' เป็น \'set d to 180\'',
            },
            note: { en: '180 points down: y goes to -50.', th: '180 คือหันลง: y ไปที่ -50' },
          },
          {
            id: 'b',
            text: {
              en: 'Change \'move 50 steps\' into \'move 100 steps\'.',
              th: 'เปลี่ยน \'move 50 steps\' เป็น \'move 100 steps\'',
            },
            note: {
              en: 'Pointing right, the sprite walks along x: y stays 0.',
              th: 'ตอนหันขวา ตัวละครเดินตามแนว x: y ยังเป็น 0',
            },
          },
          {
            id: 'c',
            text: {
              en: 'Change \'set d to 90\' into \'set d to -90\'.',
              th: 'เปลี่ยน \'set d to 90\' เป็น \'set d to -90\'',
            },
            note: {
              en: '-90 points left: the sprite walks along x, so y stays 0.',
              th: '-90 คือหันซ้าย: ตัวละครเดินตามแนว x y จึงยังเป็น 0',
            },
          },
          {
            id: 'd',
            text: {
              en: 'Move \'say y position\' above \'move 50 steps\'.',
              th: 'ย้าย \'say y position\' ไปไว้เหนือ \'move 50 steps\'',
            },
            note: { en: 'The sprite says y before it moves.', th: 'ตัวละครพูดค่า y ก่อนเดิน' },
          },
          {
            id: 'e',
            text: { en: 'Change \'set d to 90\' into \'set d to 0\'.', th: 'เปลี่ยน \'set d to 90\' เป็น \'set d to 0\'' },
            note: { en: '0 points up, so 50 steps take y to 50.', th: '0 คือหันขึ้น เดิน 50 ก้าวจึงพา y ไปที่ 50' },
          },
        ],
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      program: 'challenge',
      points: 5,
      prompt: {
        en: 'Challenge, in the HKICO style! What does the sprite say? Pick 1, then press \'Check\'. Stuck? Open \'Hint 1\' below.',
        th: 'โจทย์ท้าทายแบบ HKICO! ตัวละครพูดว่าอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '30\n20', th: '30\n20' },
            note: {
              en: 'x changes by 5, then 10, then 15: x = 30. k grows by 5 three times: k = 20.',
              th: 'x เปลี่ยนไป 5 แล้ว 10 แล้ว 15: x = 30 ส่วน k โตขึ้นทีละ 5 สามครั้ง: k = 20',
            },
          },
          {
            id: 'b',
            text: { en: '15\n20', th: '15\n20' },
            note: {
              en: '\'change x by k\' uses k as it is each time round, and k grows.',
              th: '\'change x by k\' ใช้ค่า k ณ รอบนั้น และ k โตขึ้นทุกรอบ',
            },
          },
          {
            id: 'c',
            text: { en: '30\n15', th: '30\n15' },
            note: {
              en: '\'change k by 5\' runs each time round: 3 times in all.',
              th: '\'change k by 5\' ทำงานทุกรอบ: รวม 3 ครั้ง',
            },
          },
          {
            id: 'd',
            text: { en: '45\n20', th: '45\n20' },
            note: {
              en: 'x changes by k before k grows each time round.',
              th: 'ในแต่ละรอบ x เปลี่ยนตามค่า k ก่อนที่ k จะโตขึ้น',
            },
          },
          {
            id: 'e',
            text: { en: 'None of the above', th: 'None of the above' },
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
      en: 'Write x and k down after every block, round by round. \'change x by k\' uses k as it is at that moment.',
      th: 'จด x และ k หลังแต่ละบล็อก ทีละรอบ \'change x by k\' ใช้ค่า k ณ ตอนนั้น',
    },
    {
      en: 'Round by round:',
      th: 'ไล่ทีละรอบ:',
      math: [
        { en: 'round 1: x = 0 + 5 = 5, then k = 10', th: 'รอบ 1: x = 0 + 5 = 5 แล้ว k = 10' },
        { en: 'round 2: x = 5 + 10 = 15, then k = 15', th: 'รอบ 2: x = 5 + 10 = 15 แล้ว k = 15' },
        { en: 'round 3: x = 15 + 15 = 30, then k = 20', th: 'รอบ 3: x = 15 + 15 = 30 แล้ว k = 20' },
        { en: 'It says 30, then 20. Answer: A', th: 'พูดว่า 30 แล้ว 20 ตอบข้อ A' },
      ],
    },
  ],
  recap: {
    en: 'A variable can hold a number of steps, a direction or a place. A block uses the variable\'s value as it is when the block runs; \'set here to x position\' copies the place once; \'create text with\' joins text and numbers with no spaces.',
    th: 'ตัวแปรเก็บจำนวนก้าว ทิศทาง หรือตำแหน่งได้ บล็อกใช้ค่าตัวแปร ณ ตอนที่บล็อกทำงาน \'set here to x position\' คัดลอกตำแหน่งครั้งเดียว และ \'create text with\' ต่อข้อความกับตัวเลขโดยไม่เติมช่องว่าง',
  },
  notePrompt: {
    en: 'How do you keep track of a variable and the sprite together?',
    th: 'ติดตามค่าตัวแปรและตัวละครไปพร้อมกันได้อย่างไร',
  },
  trap: {
    line: 3,
    code: '  change x by k',
    habit: null,
    trap: { en: 'Adding 5 each time, as if k never grows.', th: 'บวก 5 ทุกรอบ เหมือนว่า k ไม่เปลี่ยน' },
    rule: {
      en: '\'change x by k\' uses k as it is when the block runs: 5, then 10, then 15.',
      th: '\'change x by k\' ใช้ค่า k ณ ตอนที่บล็อกทำงาน: 5 แล้ว 10 แล้ว 15',
    },
  },
};
