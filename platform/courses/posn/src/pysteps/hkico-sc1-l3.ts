// HKICO SC1 L3: Repeat (HKICO Scratch module 1, motion and the stage; the Owner 24 Oct 11:40 order,
// shaped like HKICO Blockly module 1: 15 points, 5 cards A-E). The question is "What does the sprite say?": each 'say'
// block is one line of the card. Our own HKICO-style steps; the change step asks about the program after one block
// changes. The fix and write steps are real blocks in the block workspace (the Owner 25 Oct), checked on the server's case:
// what the sprite says, then where it stops. The challenge is our own stand-in in the
// paper's style, not a paper question (the Scratch papers wait for the Owner, lesson 5). Recorded with Blockly 13.3.0
// and our sprite stage (src/blocks/sprite.ts); the right answers are in pysteps-keys/hkico-sc1-l3.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoSc1L3: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-sc1-l3',
  module: 'hkico-sc-motion',
  order: 3,
  time: 20,
  language: 'scratch',
  title: { en: 'Repeat', th: 'การทำซ้ำด้วย repeat' },
  story: {
    en: 'The keeper\'s sprite walks the same path round the lamp every night. \'repeat\' runs the blocks inside it again and again, so the program stays short.',
    th: 'ตัวละครของผู้ดูแลเดินเส้นทางเดิมรอบตะเกียงทุกคืน \'repeat\' ทำบล็อกข้างในซ้ำหลายรอบ โปรแกรมจึงสั้นลง',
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
            text: { en: '10', th: '10' },
            note: {
              en: 'The block inside \'repeat 3 times\' runs each time round.',
              th: 'บล็อกข้างใน \'repeat 3 times\' ทำงานทุกรอบ',
            },
          },
          {
            id: 'b',
            text: { en: '30', th: '30' },
            note: {
              en: 'change x by 10 runs 3 times: 10 + 10 + 10 = 30.',
              th: 'change x by 10 ทำงาน 3 ครั้ง: 10 + 10 + 10 = 30',
            },
          },
          {
            id: 'c',
            text: { en: '13', th: '13' },
            note: { en: '\'repeat\' runs the block again. It does not add 3.', th: '\'repeat\' ทำบล็อกซ้ำ ไม่ได้บวก 3' },
          },
          {
            id: 'd',
            text: { en: '3', th: '3' },
            note: {
              en: 'The sprite says its x position, not how many times the loop ran.',
              th: 'ตัวละครพูดค่า x position ไม่ใช่จำนวนรอบของลูป',
            },
          },
          {
            id: 'e',
            text: { en: '10\n20\n30', th: '10\n20\n30' },
            note: {
              en: '\'say\' is below the repeat, so it runs once, after the loop.',
              th: '\'say\' อยู่ใต้ repeat จึงทำงานครั้งเดียว หลังลูปจบ',
            },
          },
        ],
      },
    },
    {
      id: 'inside',
      phase: 'learn',
      program: 'inside',
      runner: 'inside',
      points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes, and watch x position, y position and direction. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ แล้วดู x position, y position และ direction 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Which blocks sit inside the repeat, and which come after it?',
        th: 'บล็อกไหนอยู่ข้างใน repeat และบล็อกไหนอยู่หลัง repeat',
      },
      ask: {
        kind: 'choice',
        mode: 'true',
        many: true,
        count: 2,
        options: [
          {
            id: 'a',
            text: { en: '\'say y position\' runs twice.', th: '\'say y position\' ทำงาน 2 ครั้ง' },
            note: {
              en: 'It is inside the repeat, so it runs each time round.',
              th: 'บล็อกนี้อยู่ข้างใน repeat จึงทำงานทุกรอบ',
            },
          },
          {
            id: 'b',
            text: { en: '\'change x by 5\' runs twice too.', th: '\'change x by 5\' ก็ทำงาน 2 ครั้งด้วย' },
            note: {
              en: 'It sits below the repeat, so it runs once, after the loop.',
              th: 'บล็อกนี้อยู่ใต้ repeat จึงทำงานครั้งเดียว หลังลูปจบ',
            },
          },
          {
            id: 'c',
            text: { en: 'The sprite says 20, then 40, then 5.', th: 'ตัวละครพูด 20 แล้ว 40 แล้ว 5' },
            note: { en: 'Two says inside the loop, then one after it.', th: 'พูด 2 ครั้งในลูป แล้วอีก 1 ครั้งหลังลูป' },
          },
          {
            id: 'd',
            text: { en: 'The repeat puts y back to 0 each time round.', th: 'repeat ทำให้ y กลับเป็น 0 ทุกรอบ' },
            note: {
              en: 'y keeps its value: the second time round it goes on from 20.',
              th: 'y เก็บค่าไว้: รอบที่สองเลื่อนต่อจาก 20',
            },
          },
        ],
      },
    },
    {
      id: 'square',
      phase: 'practise',
      program: 'square',
      points: 1,
      prompt: {
        en: 'What does the sprite say? Pick 1, then press \'Check\'.',
        th: 'ตัวละครพูดว่าอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Draw it: each time round the sprite walks one side and turns right.',
        th: 'ลองวาดดู: แต่ละรอบตัวละครเดิน 1 ด้านแล้วหมุนขวา',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '0\n-50\n0', th: '0\n-50\n0' },
            note: { en: 'The repeat runs 4 times, so there is a fourth side.', th: 'repeat ทำงาน 4 รอบ จึงมีด้านที่ 4' },
          },
          {
            id: 'b',
            text: { en: '200\n0\n90', th: '200\n0\n90' },
            note: {
              en: 'The sprite turns after each side, so it does not walk in a straight line.',
              th: 'ตัวละครหมุนหลังเดินแต่ละด้าน จึงไม่ได้เดินเป็นเส้นตรง',
            },
          },
          {
            id: 'c',
            text: { en: '0\n0\n90', th: '0\n0\n90' },
            note: {
              en: 'Four sides and four right turns: the sprite is back at (0, 0), pointing right again.',
              th: 'เดิน 4 ด้านและหมุนขวา 4 ครั้ง ตัวละครกลับมาที่ (0, 0) และหันขวาอีกครั้ง',
            },
          },
          {
            id: 'd',
            text: { en: '0\n0\n450', th: '0\n0\n450' },
            note: {
              en: 'Scratch keeps a direction from -179 to 180, so it never says 450.',
              th: 'Scratch เก็บทิศทางไว้ในช่วง -179 ถึง 180 จึงไม่มีวันพูด 450',
            },
          },
          {
            id: 'e',
            text: { en: '0\n0\n0', th: '0\n0\n0' },
            note: { en: 'Four turns of 90 degrees go all the way round.', th: 'หมุน 90 องศา 4 ครั้งคือหมุนครบรอบ' },
          },
        ],
      },
    },
    {
      id: 'nested',
      phase: 'practise',
      program: 'nested',
      points: 1,
      prompt: {
        en: 'What does the sprite say? Pick 1, then press \'Check\'.',
        th: 'ตัวละครพูดว่าอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'How many times does the inner repeat run? And each time, how many times does change x run?',
        th: 'repeat ข้างในทำงานกี่รอบ แล้วแต่ละรอบ change x ทำงานกี่ครั้ง',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '5', th: '5' },
            note: {
              en: 'The inner repeat runs 3 times each time the outer one runs: that is not 2 + 3.',
              th: 'repeat ข้างในทำ 3 ครั้งทุกรอบของ repeat ข้างนอก ไม่ใช่ 2 + 3',
            },
          },
          {
            id: 'b',
            text: { en: '6', th: '6' },
            note: {
              en: 'The outer repeat runs the inner one 2 times, and each runs change x 3 times: 2 × 3 = 6.',
              th: 'repeat ข้างนอกทำ repeat ข้างใน 2 รอบ และแต่ละรอบ change x ทำงาน 3 ครั้ง: 2 × 3 = 6',
            },
          },
          {
            id: 'c',
            text: { en: '3', th: '3' },
            note: { en: 'The outer repeat runs the inner repeat twice.', th: 'repeat ข้างนอกทำ repeat ข้างใน 2 รอบ' },
          },
          {
            id: 'd',
            text: { en: '2', th: '2' },
            note: { en: 'The inner repeat runs change x 3 times each time.', th: 'repeat ข้างในทำ change x 3 ครั้งทุกรอบ' },
          },
          {
            id: 'e',
            text: { en: '8', th: '8' },
            note: {
              en: 'The two repeats multiply the count; they do not make 2 × 2 × 2.',
              th: 'repeat 2 ชั้นคูณจำนวนครั้งกัน ไม่ใช่ 2 × 2 × 2',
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
        en: 'Change one block: \'repeat 4 times\' becomes \'repeat 6 times\'. What does the sprite say? Pick 1, then press \'Check\'.',
        th: 'เปลี่ยนบล็อก 1 จุด: \'repeat 4 times\' กลายเป็น \'repeat 6 times\' ตัวละครพูดว่าอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: { en: 'How many times does change y run now?', th: 'ตอนนี้ change y ทำงานกี่ครั้ง' },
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
            text: { en: '46', th: '46' },
            note: {
              en: 'The repeat runs the block 6 times. It does not add 6 to y.',
              th: 'repeat ทำบล็อก 6 ครั้ง ไม่ได้บวก 6 เข้า y',
            },
          },
          {
            id: 'c',
            text: { en: '16', th: '16' },
            note: { en: 'The number of times multiplies the 10.', th: 'จำนวนรอบคูณกับ 10' },
          },
          {
            id: 'd',
            text: { en: '60', th: '60' },
            note: {
              en: 'change y by 10 now runs 6 times: 6 × 10 = 60.',
              th: 'ตอนนี้ change y by 10 ทำงาน 6 ครั้ง: 6 × 10 = 60',
            },
          },
          {
            id: 'e',
            text: { en: '10', th: '10' },
            note: {
              en: 'The block inside runs every time round, not just once.',
              th: 'บล็อกข้างในทำงานทุกรอบ ไม่ใช่แค่ครั้งเดียว',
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
        en: 'The sprite should walk a whole square and come back, so it says 0, but it says -20. Press \'Run\' to watch the stage, fix the blocks, then press \'Check\'. The last line of the screen shows where the sprite stops.',
        th: 'ตัวละครควรเดินครบสี่เหลี่ยมจัตุรัสแล้วกลับมาที่เดิม จึงพูดว่า 0 แต่พูดว่า -20 {learner} กด \'รัน\' ดูเวทีก่อน แก้บล็อกให้ถูก แล้วกด \'ตรวจคำตอบ\' บรรทัดสุดท้ายของจอบอกว่าตัวละครหยุดที่ไหน',
      },
      hint: {
        en: 'A square has 4 sides. How many times must the loop run?',
        th: 'สี่เหลี่ยมจัตุรัสมี 4 ด้าน ลูปต้องทำงานกี่รอบ',
      },
      ask: {
        kind: 'code',
        mode: 'fix',
        starter: '{"blocks":{"languageVersion":0,"blocks":[{"type":"controls_repeat_ext","inputs":{"TIMES":{"block":{"type":"math_number","fields":{"NUM":3}}},"DO":{"block":{"type":"sprite_move","inputs":{"STEPS":{"block":{"type":"math_number","fields":{"NUM":20}}}},"next":{"block":{"type":"sprite_turn_right","inputs":{"DEGREES":{"block":{"type":"math_number","fields":{"NUM":90}}}}}}}}},"next":{"block":{"type":"sprite_say","inputs":{"MESSAGE":{"block":{"type":"sprite_y"}}}}},"x":0,"y":0}]},"variables":[]}',
        visibleCases: [{ id: 'case-1', input: [], expected: ['0', 'x: 0, y: 0, direction: 90'] }],
        skeleton: '{"blocks":{"languageVersion":0,"blocks":[{"type":"controls_repeat_ext","inputs":{"TIMES":{"block":{"type":"text","fields":{"TEXT":"___"}}},"DO":{"block":{"type":"sprite_move","inputs":{"STEPS":{"block":{"type":"math_number","fields":{"NUM":20}}}},"next":{"block":{"type":"sprite_turn_right","inputs":{"DEGREES":{"block":{"type":"math_number","fields":{"NUM":90}}}}}}}}},"next":{"block":{"type":"sprite_say","inputs":{"MESSAGE":{"block":{"type":"text","fields":{"TEXT":"___"}}}}}},"x":0,"y":0}]},"variables":[]}',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 2,
      prompt: {
        en: 'Make a staircase: repeat 3 times, move 20 and change y by 10. Then make the sprite say its x position and then its y position. Build it with blocks, press \'Run\' to try it, then press \'Check\'. The last line of the screen shows where the sprite stops.',
        th: 'สร้างบันได: ทำซ้ำ 3 รอบ เดิน 20 แล้วเปลี่ยน y เพิ่ม 10 จากนั้นให้ตัวละครพูด x position ตามด้วย y position {learner} ต่อบล็อกเอง กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\' บรรทัดสุดท้ายของจอบอกว่าตัวละครหยุดที่ไหน',
      },
      hint: {
        en: 'Put \'move 20\' and \'change y by 10\' inside \'repeat 3\'. The \'say\' blocks go after the loop.',
        th: 'ใส่ \'move 20\' และ \'change y by 10\' ไว้ใน \'repeat 3\' บล็อก \'say\' อยู่หลังลูป',
      },
      ask: {
        kind: 'code',
        mode: 'write',
        starter: '{"blocks":{"languageVersion":0,"blocks":[{"type":"sprite_move","inputs":{"STEPS":{"block":{"type":"math_number","fields":{"NUM":20}}}},"x":0,"y":0}]},"variables":[]}',
        visibleCases: [{ id: 'case-1', input: [], expected: ['60', '30', 'x: 60, y: 30, direction: 90'] }],
        skeleton: '{"blocks":{"languageVersion":0,"blocks":[{"type":"controls_repeat_ext","inputs":{"TIMES":{"block":{"type":"math_number","fields":{"NUM":3}}},"DO":{"block":{"type":"sprite_move","inputs":{"STEPS":{"block":{"type":"text","fields":{"TEXT":"___"}}}},"next":{"block":{"type":"sprite_change_y","inputs":{"DY":{"block":{"type":"text","fields":{"TEXT":"___"}}}}}}}}},"next":{"block":{"type":"sprite_say","inputs":{"MESSAGE":{"block":{"type":"sprite_x"}}},"next":{"block":{"type":"sprite_say","inputs":{"MESSAGE":{"block":{"type":"sprite_y"}}}}}}},"x":0,"y":0}]},"variables":[]}',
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
            text: { en: '90\n15', th: '90\n15' },
            note: {
              en: '\'turn right 180 degrees\' turns the sprite round, so the last move goes left.',
              th: '\'turn right 180 degrees\' หมุนตัวละครกลับหลัง การเดินครั้งสุดท้ายจึงไปทางซ้าย',
            },
          },
          {
            id: 'b',
            text: { en: '-50\n5', th: '-50\n5' },
            note: {
              en: 'Both blocks inside the repeat run 3 times, not once.',
              th: 'บล็อกทั้งสองข้างใน repeat ทำงาน 3 ครั้ง ไม่ใช่ครั้งเดียว',
            },
          },
          {
            id: 'c',
            text: { en: '30\n5', th: '30\n5' },
            note: {
              en: '\'change y by 5\' is inside the repeat, so it runs each time round.',
              th: '\'change y by 5\' อยู่ข้างใน repeat จึงทำงานทุกรอบ',
            },
          },
          {
            id: 'd',
            text: { en: '30\n15', th: '30\n15' },
            note: {
              en: '3 × 40 = 120 to the right: x = 60 and y = 3 × 5 = 15. Then the sprite turns round and walks 30 left: x = 30.',
              th: '3 × 40 = 120 ไปทางขวา: x = 60 และ y = 3 × 5 = 15 แล้วตัวละครหมุนกลับและเดินซ้าย 30: x = 30',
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
      en: 'Count how many times each block runs: the blocks inside \'repeat 3 times\' run 3 times, the blocks below it once.',
      th: 'นับว่าแต่ละบล็อกทำงานกี่ครั้ง: บล็อกข้างใน \'repeat 3 times\' ทำงาน 3 ครั้ง ส่วนบล็อกที่อยู่ใต้ทำงานครั้งเดียว',
    },
    {
      en: 'Block by block:',
      th: 'ไล่ทีละบล็อก:',
      math: [
        { en: 'go to: x = -60, y = 0', th: 'go to: x = -60, y = 0' },
        {
          en: 'repeat 3 times: x = -60 + 3 × 40 = 60, y = 3 × 5 = 15',
          th: 'repeat 3 times: x = -60 + 3 × 40 = 60, y = 3 × 5 = 15',
        },
        { en: 'turn right 180: the sprite points left (-90)', th: 'turn right 180: ตัวละครหันซ้าย (-90)' },
        { en: 'move 30: x = 60 - 30 = 30', th: 'move 30: x = 60 - 30 = 30' },
        { en: 'It says 30, then 15. Answer: D', th: 'พูดว่า 30 แล้ว 15 ตอบข้อ D' },
      ],
    },
  ],
  recap: {
    en: '\'repeat\' runs the blocks inside it that many times, then goes on to the blocks below it. A repeat inside a repeat multiplies: 2 × 3 = 6 times. Four times (move, turn right 90) walks a square and ends where it started.',
    th: '\'repeat\' ทำบล็อกข้างในตามจำนวนรอบ แล้วจึงไปทำบล็อกที่อยู่ใต้ repeat ที่ซ้อนอยู่ใน repeat คูณจำนวนครั้งกัน: 2 × 3 = 6 ครั้ง ทำ (move, turn right 90) 4 รอบคือเดินเป็นสี่เหลี่ยมและจบที่จุดเริ่มต้น',
  },
  notePrompt: {
    en: 'How do you count what a repeat does without drawing every step?',
    th: 'นับผลของ repeat โดยไม่ต้องวาดทุกก้าวได้อย่างไร',
  },
  trap: {
    line: 4,
    code: '  change y by 5',
    habit: null,
    trap: { en: 'Running \'change y by 5\' only once.', th: 'คิดว่า \'change y by 5\' ทำงานครั้งเดียว' },
    rule: {
      en: 'Every block inside the repeat runs each time round: y changes by 5 three times.',
      th: 'ทุกบล็อกข้างใน repeat ทำงานทุกรอบ: y เปลี่ยนไป 5 สามครั้ง',
    },
  },
};
