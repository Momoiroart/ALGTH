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
      points: 1,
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
      points: 1,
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
      points: 2,
      prompt: {
        en: 'The sprite should walk up 50, so it says 50, but it says 0. Press \'Run\' to watch the stage, fix the blocks, then press \'Check\'. The last line of the screen shows where the sprite stops.',
        th: 'ตัวละครควรเดินขึ้นบน 50 จึงพูดว่า 50 แต่พูดว่า 0 {learner} กด \'รัน\' ดูเวทีก่อน แก้บล็อกให้ถูก แล้วกด \'ตรวจคำตอบ\' บรรทัดสุดท้ายของจอบอกว่าตัวละครหยุดที่ไหน',
      },
      hint: { en: 'Which direction points up? Set d to that number.', th: 'direction ใดหันขึ้นบน ตั้งค่า d เป็นตัวเลขนั้น' },
      ask: {
        kind: 'code',
        mode: 'fix',
        starter: '{"blocks":{"languageVersion":0,"blocks":[{"type":"variables_set","fields":{"VAR":{"id":"d"}},"inputs":{"VALUE":{"block":{"type":"math_number","fields":{"NUM":90}}}},"next":{"block":{"type":"sprite_point","inputs":{"DIRECTION":{"block":{"type":"variables_get","fields":{"VAR":{"id":"d"}}}}},"next":{"block":{"type":"sprite_move","inputs":{"STEPS":{"block":{"type":"math_number","fields":{"NUM":50}}}},"next":{"block":{"type":"sprite_say","inputs":{"MESSAGE":{"block":{"type":"sprite_y"}}}}}}}}},"x":0,"y":0}]},"variables":[{"name":"d","id":"d"}]}',
        visibleCases: [{ id: 'case-1', input: [], expected: ['50', 'x: 0, y: 50, direction: 0'] }],
        skeleton: '{"blocks":{"languageVersion":0,"blocks":[{"type":"variables_set","fields":{"VAR":{"id":"d"}},"inputs":{"VALUE":{"block":{"type":"text","fields":{"TEXT":"___"}}}},"next":{"block":{"type":"sprite_point","inputs":{"DIRECTION":{"block":{"type":"variables_get","fields":{"VAR":{"id":"d"}}}}},"next":{"block":{"type":"sprite_move","inputs":{"STEPS":{"block":{"type":"math_number","fields":{"NUM":50}}}},"next":{"block":{"type":"sprite_say","inputs":{"MESSAGE":{"block":{"type":"text","fields":{"TEXT":"___"}}}}}}}}}},"x":0,"y":0}]},"variables":[{"name":"d","id":"d"}]}',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 2,
      prompt: {
        en: 'Set k to 15. Change x by k and change y by k × 2. Then make the sprite say its x position and then its y position. Build it with blocks, press \'Run\' to try it, then press \'Check\'. The last line of the screen shows where the sprite stops.',
        th: 'ตั้งค่า k เป็น 15 เปลี่ยน x เพิ่ม k และเปลี่ยน y เพิ่ม k × 2 จากนั้นให้ตัวละครพูด x position ตามด้วย y position {learner} ต่อบล็อกเอง กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\' บรรทัดสุดท้ายของจอบอกว่าตัวละครหยุดที่ไหน',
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
        skeleton: '{"blocks":{"languageVersion":0,"blocks":[{"type":"variables_set","fields":{"VAR":{"id":"k"}},"inputs":{"VALUE":{"block":{"type":"math_number","fields":{"NUM":15}}}},"next":{"block":{"type":"sprite_change_x","inputs":{"DX":{"block":{"type":"text","fields":{"TEXT":"___"}}}},"next":{"block":{"type":"sprite_change_y","inputs":{"DY":{"block":{"type":"math_arithmetic","fields":{"OP":"MULTIPLY"},"inputs":{"A":{"block":{"type":"variables_get","fields":{"VAR":{"id":"k"}}}},"B":{"block":{"type":"text","fields":{"TEXT":"___"}}}}}}},"next":{"block":{"type":"sprite_say","inputs":{"MESSAGE":{"block":{"type":"sprite_x"}}},"next":{"block":{"type":"sprite_say","inputs":{"MESSAGE":{"block":{"type":"sprite_y"}}}}}}}}}}},"x":0,"y":0}]},"variables":[{"name":"k","id":"k"}]}',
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
        en: 'Module challenge, built from a real HKICO question! The sprite starts at x: -40, y: -20, facing right. Move it to the flag at x: 60, y: 40 so that it ends facing up, then make it say Arrived. Build it with blocks, press \'Run\' to try it, then press \'Check\'. The last line of the screen shows where the sprite stops.',
        th: 'โจทย์ท้าทายท้ายบท สร้างจากข้อสอบ HKICO จริง! ตัวละครเริ่มที่ x: -40, y: -20 หันไปทางขวา พาไปที่ธงที่ x: 60, y: 40 ให้จบโดยหันขึ้นบน แล้วให้พูดว่า Arrived {learner} ต่อบล็อกเอง กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\' บรรทัดสุดท้ายของจอบอกว่าตัวละครหยุดที่ไหน',
      },
      hint: {
        en: 'From x -40 to 60 is 100 to the right; from y -20 to 40 is 60 up. Facing right is direction 90: which turn makes it face up (0)?',
        th: 'จาก x -40 ไป 60 คือไปทางขวา 100 จาก y -20 ไป 40 คือขึ้นบน 60 การหันไปทางขวาคือ direction 90 ต้องหมุนแบบไหนจึงหันขึ้นบน (0)',
      },
      ask: {
        kind: 'code',
        mode: 'write',
        starter: '{"blocks":{"languageVersion":0,"blocks":[{"type":"sprite_go_to","inputs":{"X":{"block":{"type":"math_number","fields":{"NUM":-40}}},"Y":{"block":{"type":"math_number","fields":{"NUM":-20}}}},"next":{"block":{"type":"sprite_point","inputs":{"DIRECTION":{"block":{"type":"math_number","fields":{"NUM":90}}}}}},"x":0,"y":0}]},"variables":[]}',
        visibleCases: [{ id: 'case-1', input: [], expected: ['Arrived', 'x: 60, y: 40, direction: 0'] }],
        skeleton: '{"blocks":{"languageVersion":0,"blocks":[{"type":"sprite_go_to","inputs":{"X":{"block":{"type":"math_number","fields":{"NUM":-40}}},"Y":{"block":{"type":"math_number","fields":{"NUM":-20}}}},"next":{"block":{"type":"sprite_point","inputs":{"DIRECTION":{"block":{"type":"math_number","fields":{"NUM":90}}}},"next":{"block":{"type":"sprite_move","inputs":{"STEPS":{"block":{"type":"text","fields":{"TEXT":"___"}}}},"next":{"block":{"type":"sprite_turn_left","inputs":{"DEGREES":{"block":{"type":"text","fields":{"TEXT":"___"}}}},"next":{"block":{"type":"sprite_move","inputs":{"STEPS":{"block":{"type":"text","fields":{"TEXT":"___"}}}},"next":{"block":{"type":"sprite_say","inputs":{"MESSAGE":{"block":{"type":"text","fields":{"TEXT":"___"}}}}}}}}}}}}}},"x":0,"y":0}]},"variables":[]}',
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
        { en: 'turn left 90: direction 90 → 0 (up)', th: 'turn left 90: direction 90 → 0 (up)' },
        { en: 'move 60: y = -20 + 60 = 40', th: 'move 60: y = -20 + 60 = 40' },
        { en: 'say Arrived', th: 'say Arrived' },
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
    line: 4,
    code: 'turn left 90 degrees',
    habit: null,
    trap: {
      en: 'Turning right 90 from facing right: the sprite then faces down (180) and walks away from the flag.',
      th: 'หมุนขวา 90 ตอนหันไปทางขวา ตัวละครจะหันลง (180) แล้วเดินห่างจากธง',
    },
    rule: { en: 'Facing right is 90; turn left 90 to face up (0).', th: 'หันขวาคือ 90 หมุนซ้าย 90 จึงหันขึ้นบน (0)' },
  },
};
