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
    en: 'The keeper\'s sprite walks the same path round the lamp every night. \'repeat\' runs the blocks inside it again and again. That keeps the program short.',
    th: 'ตัวละครของผู้ดูแลเดินเส้นทางเดิมรอบตะเกียงทุกคืน \'repeat\' จะทำบล็อกข้างในซ้ำหลายรอบ โปรแกรมจึงสั้นลง',
  },
  steps: [
    {
      id: 'predict',
      phase: 'predict',
      program: 'predict',
      points: 0,
      prompt: {
        en: 'Have a guess. This one has no points. Read the blocks from top to bottom. What does the sprite say?\nYou have the program\'s blocks and the answer cards.\nYour card should match everything the sprite says, line by line.\nPick 1, then press \'Check\'.\nYou\'ll learn: how many times a block inside \'repeat\' runs.',
        th: 'ลองทายดูก่อน ข้อนี้ไม่คิดคะแนน อ่านบล็อกจากบนลงล่าง แล้วทายว่าตัวละครพูดว่าอะไร\nบนจอมีบล็อกของโปรแกรมและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับทุกอย่างที่ตัวละครพูด เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: บล็อกที่อยู่ใน \'repeat\' ทำงานกี่ครั้ง',
      },
      task: {
        chip: { en: 'Guess · repeat', th: 'ลองทาย · repeat' },
        look: 'blocks',
        goal: { en: 'What does the sprite say? Have a guess.', th: 'ตัวละครพูดว่าอะไร ลองทายดู' },
        steps: [
          { en: 'Read the blocks from top to bottom.', th: 'อ่านบล็อกจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'You picked 1 card and pressed [Check].', th: 'เลือก 1 ข้อและกด [ตรวจคำตอบ] แล้ว' },
        why: { en: 'You\'ll see how many times a block inside \'repeat\' runs.', th: 'จะได้เห็นว่าบล็อกใน \'repeat\' ทำงานกี่ครั้ง' },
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
              en: 'change x by 10 runs 3 times, so 10 + 10 + 10 = 30.',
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
              en: 'The sprite says its x position, not how many times the loop (the repeat) ran.',
              th: 'ตัวละครพูดค่า x position ไม่ใช่จำนวนรอบของลูป (ส่วนที่วนทำซ้ำ)',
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
        en: '1) Press \'Next line\' until the program finishes. Watch x position, y position and direction.\n2) Tick the 2 true sentences.\nYou have the program\'s blocks and 4 sentences about it.\nYou\'re done when your 2 ticks match what the program did.\nThen press \'Check\'.\nYou\'ll learn: which blocks are inside a repeat and which come after it.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ แล้วดู x position, y position และ direction\n2) ติ๊ก 2 ข้อที่ถูก\nบนจอมีบล็อกของโปรแกรมและประโยค 4 ข้อ\nเสร็จเมื่อ 2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำจริง\nแล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: บล็อกไหนอยู่ใน repeat และบล็อกไหนอยู่หลัง repeat',
      },
      task: {
        chip: { en: 'Learn · inside a repeat', th: 'เรียนรู้ · ข้างใน repeat' },
        look: 'next',
        goal: { en: 'Which 2 sentences about this program are true?', th: 'ประโยค 2 ข้อไหนที่ถูกกับโปรแกรมนี้' },
        steps: [
          { en: 'Press [Next line] until the end.', th: 'กด [บรรทัดถัดไป] จนจบ' },
          { en: 'Watch which blocks run each time round.', th: 'ดูว่าบล็อกไหนทำงานทุกรอบ' },
          { en: 'Tick 2, then press [Check].', th: 'ติ๊ก 2 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your 2 ticks match what the program did.', th: '2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำ' },
        why: { en: 'You\'ll see which blocks are inside a repeat and which come after.', th: 'จะได้รู้ว่าบล็อกไหนอยู่ใน repeat และบล็อกไหนอยู่หลัง' },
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
            note: { en: 'It speaks twice inside the loop, then once after it.', th: 'พูด 2 ครั้งในลูป แล้วอีก 1 ครั้งหลังลูป' },
          },
          {
            id: 'd',
            text: { en: 'The repeat puts y back to 0 each time round.', th: 'repeat ทำให้ y กลับเป็น 0 ทุกรอบ' },
            note: {
              en: 'y keeps its value. The second time round, it goes on from 20.',
              th: 'y ยังเก็บค่าเดิมไว้ รอบที่สองจึงเลื่อนต่อจาก 20',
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
        en: 'Read the blocks from top to bottom. What does the sprite say?\nYou have the program\'s blocks and the answer cards.\nYour card should match everything the sprite says, line by line.\nPick 1, then press \'Check\'.\nYou\'ll learn: what a repeat with a turn inside draws.',
        th: 'อ่านบล็อกจากบนลงล่าง แล้วตอบว่าตัวละครพูดว่าอะไร\nบนจอมีบล็อกของโปรแกรมและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับทุกอย่างที่ตัวละครพูด เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: repeat ที่มีการหมุนอยู่ข้างในวาดรูปอะไร',
      },
      task: {
        chip: { en: 'Practise · repeat and turn', th: 'ฝึก · repeat กับการหมุน' },
        look: 'blocks',
        goal: { en: 'What does the sprite say?', th: 'ตัวละครพูดว่าอะไร' },
        steps: [
          { en: 'Read the blocks from top to bottom.', th: 'อ่านบล็อกจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches every line it says.', th: 'ข้อที่เลือกตรงกับทุกบรรทัดที่พูด' },
        why: { en: 'You\'ll see what a repeat with a turn inside draws.', th: 'จะได้เห็นว่า repeat ที่มีการหมุนข้างในวาดรูปอะไร' },
      },
      hint: {
        en: 'Draw it. Each time round, the sprite walks one side and turns right.',
        th: 'ลองวาดดู แต่ละรอบตัวละครจะเดิน 1 ด้านแล้วหมุนขวา',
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
              en: 'Four sides and four right turns bring the sprite back to (0, 0), pointing right again.',
              th: 'เดิน 4 ด้านและหมุนขวา 4 ครั้ง ตัวละครกลับมาที่ (0, 0) และหันขวาอีกครั้ง',
            },
          },
          {
            id: 'd',
            text: { en: '0\n0\n450', th: '0\n0\n450' },
            note: {
              en: 'Scratch keeps a direction between -179 and 180, so it never says 450.',
              th: 'Scratch เก็บทิศทางไว้แค่ช่วง -179 ถึง 180 จึงไม่มีทางพูดว่า 450',
            },
          },
          {
            id: 'e',
            text: { en: '0\n0\n0', th: '0\n0\n0' },
            note: { en: 'Four turns of 90 degrees go all the way round, back to where it started.', th: 'หมุน 90 องศา 4 ครั้งคือหมุนครบรอบ กลับมาหันทางเดิม' },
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
        en: 'Read the blocks from top to bottom. What does the sprite say?\nYou have the program\'s blocks and the answer cards.\nYour card should match everything the sprite says, line by line.\nPick 1, then press \'Check\'.\nYou\'ll learn: to count the runs of a repeat inside a repeat.',
        th: 'อ่านบล็อกจากบนลงล่าง แล้วตอบว่าตัวละครพูดว่าอะไร\nบนจอมีบล็อกของโปรแกรมและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับทุกอย่างที่ตัวละครพูด เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: นับจำนวนครั้งของ repeat ที่ซ้อนอยู่ใน repeat',
      },
      task: {
        chip: { en: 'Practise · repeat in a repeat', th: 'ฝึก · repeat ซ้อน repeat' },
        look: 'blocks',
        goal: { en: 'What does the sprite say?', th: 'ตัวละครพูดว่าอะไร' },
        steps: [
          { en: 'Read the blocks from top to bottom.', th: 'อ่านบล็อกจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches every line it says.', th: 'ข้อที่เลือกตรงกับทุกบรรทัดที่พูด' },
        why: { en: 'You\'ll count the runs of a repeat inside a repeat.', th: 'จะได้นับรอบของ repeat ที่ซ้อนอยู่ใน repeat' },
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
              en: 'Each time the outer repeat runs, the inner one runs 3 times. So it is not 2 + 3.',
              th: 'ทุกครั้งที่ repeat ข้างนอกวน 1 รอบ repeat ข้างในจะวน 3 ครั้ง จึงไม่ใช่ 2 + 3',
            },
          },
          {
            id: 'b',
            text: { en: '6', th: '6' },
            note: {
              en: 'The outer repeat runs the inner one 2 times. Each time, change x runs 3 times. 2 × 3 = 6.',
              th: 'repeat ข้างนอกสั่ง repeat ข้างในให้ทำ 2 รอบ และแต่ละรอบ change x ทำงาน 3 ครั้ง: 2 × 3 = 6',
            },
          },
          {
            id: 'c',
            text: { en: '3', th: '3' },
            note: { en: 'The outer repeat runs the inner repeat twice.', th: 'repeat ข้างนอกสั่ง repeat ข้างในให้ทำ 2 รอบ' },
          },
          {
            id: 'd',
            text: { en: '2', th: '2' },
            note: { en: 'Each time, the inner repeat runs change x 3 times.', th: 'ทุกรอบ repeat ข้างในจะทำ change x 3 ครั้ง' },
          },
          {
            id: 'e',
            text: { en: '8', th: '8' },
            note: {
              en: 'There are only two repeats, so you multiply only two numbers: how many times the outer one runs and how many times the inner one runs. 2 × 2 × 2 would need three repeats.',
              th: 'มี repeat แค่ 2 ชั้น จึงคูณกันแค่ 2 จำนวน คือจำนวนรอบของ repeat ข้างนอกกับ repeat ข้างใน ถ้าจะได้ 2 × 2 × 2 ต้องมี repeat 3 ชั้น',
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
        en: 'Imagine one block is different (you don\'t edit the blocks): \'repeat 4 times\' becomes \'repeat 6 times\'. What does the sprite say?\nYou have the blocks before the change and the answer cards.\nYour card should match everything the sprite says after the change, line by line.\nPick 1, then press \'Check\'.\nYou\'ll learn: how the number in \'repeat\' changes the result.',
        th: 'ลองนึกว่ามีบล็อกเปลี่ยนไป 1 อัน (ไม่ต้องแก้บล็อกจริง): \'repeat 4 times\' เปลี่ยนเป็น \'repeat 6 times\' แล้วตอบว่าตัวละครพูดว่าอะไร\nบนจอมีบล็อกแบบก่อนเปลี่ยนและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับทุกอย่างที่ตัวละครพูดหลังเปลี่ยนบล็อก เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ตัวเลขใน \'repeat\' เปลี่ยนผลลัพธ์อย่างไร',
      },
      task: {
        chip: { en: 'Practise · replace a block', th: 'ฝึก · เปลี่ยนบล็อก' },
        look: 'blocks',
        goal: { en: 'Change one block in your head. What does the sprite say?', th: 'ลองนึกว่าบล็อก 1 อันเปลี่ยนไป ตัวละครจะพูดว่าอะไร' },
        steps: [
          { en: 'Find \'repeat 4 times\'.', th: 'หา \'repeat 4 times\'' },
          { en: 'Imagine it is \'repeat 6 times\'.', th: 'นึกว่าบล็อกนั้นเป็น \'repeat 6 times\'' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches the changed program.', th: 'ข้อที่เลือกตรงกับโปรแกรมที่เปลี่ยนแล้ว' },
        why: { en: 'You\'ll see how the number in \'repeat\' changes the result.', th: 'จะได้เห็นว่าตัวเลขใน \'repeat\' เปลี่ยนผลลัพธ์ยังไง' },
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
            note: { en: 'Multiply the 10 by how many times it runs.', th: 'ต้องเอาจำนวนรอบไปคูณกับ 10' },
          },
          {
            id: 'd',
            text: { en: '60', th: '60' },
            note: {
              en: 'change y by 10 now runs 6 times, so 6 × 10 = 60.',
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
        en: 'Fix the blocks. The sprite should walk a whole square and come back, so it says 0. But it says -20.\nYou have a repeat with move 20 and turn right 90 inside it, then say y position.\nYou\'re done when the sprite says 0. The screen\'s last line shows where it stops, in the form \'x: …, y: …, direction: …\', and \'Check\' compares that line too.\nPress \'Run\' to watch the stage, then press \'Check\'.\nYou\'ll learn: how many times a repeat must run to finish a shape.',
        th: 'แก้บล็อกให้ถูก ตัวละครควรเดินครบสี่เหลี่ยมจัตุรัสแล้วกลับมาที่เดิม จึงควรพูดว่า 0 แต่ตอนนี้พูดว่า -20\nบนจอมีบล็อก repeat ที่มีเดิน 20 กับหมุนขวา 90 อยู่ข้างใน แล้วตามด้วยพูด y position\nเสร็จเมื่อตัวละครพูดว่า 0 บรรทัดสุดท้ายของจอบอกว่าตัวละครหยุดที่ไหน ในรูป \'x: …, y: …, direction: …\' และ \'ตรวจคำตอบ\' จะเทียบบรรทัดนี้ด้วย\n{learner} กด \'รัน\' ดูเวทีก่อน แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: repeat ต้องทำงานกี่ครั้งจึงจะได้รูปครบ',
      },
      task: {
        chip: { en: 'Fix · repeat', th: 'แก้บั๊ก · repeat' },
        look: 'say',
        goal: { en: 'Make the sprite say 0. Right now it says -20.', th: 'ทำให้ตัวละครพูดว่า 0 (ตอนนี้พูดว่า -20)' },
        steps: [
          { en: 'Press [Run] and watch the stage.', th: 'กด [รัน] แล้วดูเวที' },
          { en: 'Fix how many times the loop runs.', th: 'แก้จำนวนรอบของ repeat' },
          { en: 'Press [Run] again, then [Check].', th: 'กด [รัน] อีกครั้ง แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'The sprite says 0.', th: 'ตัวละครพูดว่า 0' },
        why: { en: 'You\'ll see how many times a repeat must run to finish a shape.', th: 'จะได้รู้ว่า repeat ต้องวนกี่รอบจึงจะได้รูปครบ' },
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
        skeleton: '{"blocks":{"languageVersion":0,"blocks":[{"type":"controls_repeat_ext","inputs":{"TIMES":{"block":{"type":"blank"}},"DO":{"block":{"type":"sprite_move","inputs":{"STEPS":{"block":{"type":"math_number","fields":{"NUM":20}}}},"next":{"block":{"type":"sprite_turn_right","inputs":{"DEGREES":{"block":{"type":"math_number","fields":{"NUM":90}}}}}}}}},"next":{"block":{"type":"sprite_say","inputs":{"MESSAGE":{"block":{"type":"blank"}}}}},"x":0,"y":0}]},"variables":[]}',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 2,
      prompt: {
        en: 'Make a staircase: repeat 3 times, move 20 and change y by 10. Then make the sprite say its x position, and then its y position.\nYou have one \'move 20\' block to start from.\nYou\'re done when the sprite says 60, then 30. The screen\'s last line shows where it stops, in the form \'x: …, y: …, direction: …\', and \'Check\' compares that line too.\nBuild it with blocks, press \'Run\' to try it, then press \'Check\'.\nYou\'ll learn: to build a pattern with repeat.',
        th: 'สร้างบันได: ทำซ้ำ 3 รอบ เดิน 20 แล้วเปลี่ยน y เพิ่ม 10 จากนั้นให้ตัวละครพูด x position ตามด้วย y position\nบนจอมีบล็อก \'move 20\' ให้เริ่ม 1 อัน\nเสร็จเมื่อตัวละครพูดว่า 60 แล้ว 30 บรรทัดสุดท้ายของจอบอกว่าตัวละครหยุดที่ไหน ในรูป \'x: …, y: …, direction: …\' และ \'ตรวจคำตอบ\' จะเทียบบรรทัดนี้ด้วย\n{learner} ต่อบล็อกเอง กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: สร้างรูปแบบซ้ำด้วยบล็อก repeat',
      },
      task: {
        chip: { en: 'Write · repeat', th: 'เขียนเอง · repeat' },
        look: 'blocks',
        goal: { en: 'Build a 3-step staircase: each step is 20 right, 10 up.', th: 'สร้างบันได 3 ขั้น แต่ละขั้นไปขวา 20 ขึ้น 10' },
        steps: [
          { en: 'Use \'repeat\' with \'move 20\'.', th: 'ใช้ \'repeat\' กับ \'move 20\'' },
          { en: 'Then say x position, then y position.', th: 'แล้วพูด x position ตามด้วย y position' },
          { en: 'Press [Run], then [Check].', th: 'กด [รัน] แล้ว [ตรวจคำตอบ]' },
        ],
        done: { en: 'The sprite says 60, then 30.', th: 'ตัวละครพูดว่า 60 แล้ว 30' },
        why: { en: 'You\'ll build a pattern with repeat.', th: 'จะได้สร้างรูปแบบซ้ำด้วยบล็อก repeat' },
      },
      hint: {
        en: 'Put \'move 20\' and \'change y by 10\' inside \'repeat 3\'. The \'say\' blocks go after the loop.',
        th: 'ใส่ \'move 20\' และ \'change y by 10\' ไว้ใน \'repeat 3\' ส่วนบล็อก \'say\' วางไว้หลังลูป',
      },
      ask: {
        kind: 'code',
        mode: 'write',
        starter: '{"blocks":{"languageVersion":0,"blocks":[{"type":"sprite_move","inputs":{"STEPS":{"block":{"type":"math_number","fields":{"NUM":20}}}},"x":0,"y":0}]},"variables":[]}',
        visibleCases: [{ id: 'case-1', input: [], expected: ['60', '30', 'x: 60, y: 30, direction: 90'] }],
        skeleton: '{"blocks":{"languageVersion":0,"blocks":[{"type":"controls_repeat_ext","inputs":{"TIMES":{"block":{"type":"math_number","fields":{"NUM":3}}},"DO":{"block":{"type":"sprite_move","inputs":{"STEPS":{"block":{"type":"blank"}}},"next":{"block":{"type":"sprite_change_y","inputs":{"DY":{"block":{"type":"blank"}}}}}}}},"next":{"block":{"type":"sprite_say","inputs":{"MESSAGE":{"block":{"type":"sprite_x"}}},"next":{"block":{"type":"sprite_say","inputs":{"MESSAGE":{"block":{"type":"sprite_y"}}}}}}},"x":0,"y":0}]},"variables":[]}',
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      program: 'challenge',
      points: 5,
      prompt: {
        en: 'Challenge, in the HKICO style! Read the blocks from top to bottom. What does the sprite say?\nYou have the program\'s blocks and the answer cards.\nYour card should match everything the sprite says, line by line.\nPick 1, then press \'Check\'.\nStuck? Open \'Hint 1\' below.\nYou\'ll learn: to count what a repeat does, block by block.',
        th: 'โจทย์ท้าทายแบบ HKICO! อ่านบล็อกจากบนลงล่าง แล้วตอบว่าตัวละครพูดว่าอะไร\nบนจอมีบล็อกของโปรแกรมและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับทุกอย่างที่ตัวละครพูด เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย\nสิ่งที่จะได้เรียนรู้: นับสิ่งที่ repeat ทำทีละบล็อก',
      },
      task: {
        chip: { en: 'Challenge · repeat', th: 'ท้าทาย · repeat' },
        look: 'blocks',
        goal: { en: 'HKICO style: what does the sprite say?', th: 'แบบ HKICO: ตัวละครพูดว่าอะไร' },
        steps: [
          { en: 'Count how many times each block runs.', th: 'นับว่าแต่ละบล็อกทำงานกี่ครั้ง' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? [Hint 1] is free.', th: 'ติดอยู่ใช่ไหม เปิด [คำใบ้ 1] ได้ฟรี' },
        ],
        done: { en: 'Your card matches every line it says.', th: 'ข้อที่เลือกตรงกับทุกบรรทัดที่พูด' },
        why: { en: 'You\'ll count what a repeat does, block by block.', th: 'จะได้นับสิ่งที่ repeat ทำทีละบล็อก' },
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
              en: 'It walks 3 × 40 = 120 to the right, so x = 60, and y = 3 × 5 = 15. Then the sprite turns round and walks 30 left, so x = 30.',
              th: 'เดินไปทางขวา 3 × 40 = 120 x จึงเป็น 60 และ y = 3 × 5 = 15 แล้วตัวละครหมุนกลับหลังและเดินไปทางซ้าย 30 x จึงเป็น 30',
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
      en: 'Count how many times each block runs. The blocks inside \'repeat 3 times\' run 3 times. The blocks below it run once.',
      th: 'นับว่าแต่ละบล็อกทำงานกี่ครั้ง บล็อกข้างใน \'repeat 3 times\' ทำงาน 3 ครั้ง ส่วนบล็อกที่อยู่ใต้ repeat ทำงานครั้งเดียว',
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
    en: '\'repeat\' runs the blocks inside it that many times, then goes on to the blocks below it.\nFor a repeat inside a repeat, multiply: 2 × 3 = 6 times.\nDoing (move, turn right 90) four times walks a square and ends where it started.',
    th: '\'repeat\' ทำบล็อกข้างในตามจำนวนรอบ แล้วจึงไปทำบล็อกที่อยู่ใต้ repeat\nถ้ามี repeat ซ้อนอยู่ใน repeat ให้เอาจำนวนรอบมาคูณกัน: 2 × 3 = 6 ครั้ง\nทำ (move, turn right 90) 4 รอบคือเดินเป็นสี่เหลี่ยมและจบที่จุดเริ่มต้น',
  },
  notePrompt: {
    en: 'How do you count what a repeat does without drawing every step?',
    th: 'จะนับว่า repeat ทำอะไรไปบ้าง โดยไม่ต้องวาดทุกก้าวได้ยังไง',
  },
  trap: {
    line: 4,
    code: '  change y by 5',
    habit: null,
    trap: { en: 'Running \'change y by 5\' only once.', th: 'คิดว่า \'change y by 5\' ทำงานครั้งเดียว' },
    rule: {
      en: 'Every block inside the repeat runs each time round, so y changes by 5 three times.',
      th: 'ทุกบล็อกข้างใน repeat ทำงานทุกรอบ y จึงเปลี่ยนไปทีละ 5 รวม 3 ครั้ง',
    },
  },
};
