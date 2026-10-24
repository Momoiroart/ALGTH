// HKICO BL1 L3: Text blocks (HKICO Blockly module 1, values and blocks; the Owner 24 Oct 11:40: all-choice,
// 15 points, the paper's stem "What is the expected output?"). Our own HKICO-style steps with 5 cards (A-E); the change step
// asks about the program after one block changes, and the fix step picks the one change that prints the goal.
// The challenge is our own stand-in in the paper's style, not a paper question: the real paper questions wait for a person to
// read the crops (lesson 5). Recorded with Blockly 13.3.0's JavaScript generator (src/blocks/run.ts); the right answers are
// in pysteps-keys/hkico-bl1-l3.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoBl1L3: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-bl1-l3',
  module: 'hkico-bl-values',
  order: 3,
  time: 20,
  language: 'blockly',
  title: { en: 'Text blocks', th: 'บล็อกข้อความ' },
  story: {
    en: 'The keeper writes messages for passing ships. Text blocks join words, count letters and cut out a piece, and Blockly counts letters from 1.',
    th: 'ผู้ดูแลเขียนข้อความส่งให้เรือที่แล่นผ่าน บล็อกข้อความต่อคำ นับตัวอักษร และตัดเอาบางส่วนออกมา และ Blockly นับตัวอักษรเริ่มจาก 1',
  },
  steps: [
    {
      id: 'predict',
      phase: 'predict',
      program: 'predict',
      points: 0,
      prompt: {
        en: 'Have a guess, this one has no points. What is the expected output? Pick 1, then press \'Check\'.',
        th: 'ลองทายดูก่อน ข้อนี้ไม่คิดคะแนน What is the expected output? {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'ab cd', th: 'ab cd' },
            note: {
              en: '\'create text with\' adds no space between the pieces.',
              th: '\'create text with\' ไม่เติมช่องว่างระหว่างแต่ละชิ้น',
            },
          },
          {
            id: 'b',
            text: { en: 'abcd', th: 'abcd' },
            note: {
              en: 'The two pieces are joined in order, with nothing between them.',
              th: 'สองชิ้นถูกต่อกันตามลำดับ โดยไม่มีอะไรคั่น',
            },
          },
          {
            id: 'c',
            text: { en: 'cdab', th: 'cdab' },
            note: { en: 'Pieces are joined from the top slot down.', th: 'ชิ้นต่าง ๆ ถูกต่อจากช่องบนลงล่าง' },
          },
          {
            id: 'd',
            text: { en: '4', th: '4' },
            note: {
              en: 'That is the length. Use \'length of\' for that.',
              th: 'นั่นคือความยาว ถ้าต้องการความยาวให้ใช้ \'length of\'',
            },
          },
          {
            id: 'e',
            text: { en: '"abcd"', th: '"abcd"' },
            note: { en: 'print shows the text without quote marks.', th: 'print แสดงข้อความโดยไม่มีเครื่องหมายคำพูด' },
          },
        ],
      },
    },
    {
      id: 'letters',
      phase: 'learn',
      program: 'letters',
      runner: 'letters',
      points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: { en: 'Number the letters R O B O T from 1.', th: 'ใส่เลขให้ตัวอักษร R O B O T โดยเริ่มจาก 1' },
      ask: {
        kind: 'choice',
        mode: 'true',
        many: true,
        count: 2,
        options: [
          {
            id: 'a',
            text: { en: 'letter # 1 is the first letter.', th: 'letter # 1 คือตัวอักษรตัวแรก' },
            note: { en: 'Blockly counts from 1: letter # 1 is R.', th: 'Blockly นับจาก 1: letter # 1 คือ R' },
          },
          {
            id: 'b',
            text: { en: 'length of ROBOT is 4.', th: 'length of ROBOT ได้ 4' },
            note: { en: 'R, O, B, O, T: 5 letters.', th: 'R, O, B, O, T: 5 ตัว' },
          },
          {
            id: 'c',
            text: { en: 'letter # 5 is T.', th: 'letter # 5 คือ T' },
            note: { en: 'The 5th letter is the last one, T.', th: 'ตัวที่ 5 คือตัวสุดท้าย T' },
          },
          {
            id: 'd',
            text: { en: 'letter # 2 is R.', th: 'letter # 2 คือ R' },
            note: { en: 'letter # 2 is O. Counting does not start at 0.', th: 'letter # 2 คือ O การนับไม่ได้เริ่มที่ 0' },
          },
        ],
      },
    },
    {
      id: 'numtext',
      phase: 'practise',
      program: 'numtext',
      points: 2,
      prompt: {
        en: 'What is the expected output? Pick 1, then press \'Check\'.',
        th: 'What is the expected output? {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Work out the + block, then join its result to the text \'4\'.',
        th: 'คิดบล็อก + ก่อน แล้วนำผลไปต่อกับข้อความ \'4\'',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '9', th: '9' },
            note: { en: '\'create text with\' joins. It does not add.', th: '\'create text with\' ต่อข้อความ ไม่ได้บวก' },
          },
          {
            id: 'b',
            text: { en: '423', th: '423' },
            note: { en: '2 + 3 is worked out first, giving 5.', th: 'คิด 2 + 3 ก่อน ได้ 5' },
          },
          {
            id: 'c',
            text: { en: '45', th: '45' },
            note: {
              en: '2 + 3 = 5, then 4 and 5 are joined as text: 45.',
              th: '2 + 3 = 5 แล้วนำ 4 กับ 5 มาต่อกันเป็นข้อความ: 45',
            },
          },
          {
            id: 'd',
            text: { en: '4 5', th: '4 5' },
            note: { en: 'No space is added between the pieces.', th: 'ไม่มีการเติมช่องว่างระหว่างชิ้น' },
          },
          {
            id: 'e',
            text: { en: 'Error', th: 'Error' },
            note: {
              en: 'A number can be joined to text: it becomes digits.',
              th: 'ตัวเลขต่อกับข้อความได้ ตัวเลขจะกลายเป็นตัวอักษร',
            },
          },
        ],
      },
    },
    {
      id: 'substring',
      phase: 'practise',
      program: 'substring',
      points: 2,
      prompt: {
        en: 'What is the expected output? Pick 1, then press \'Check\'.',
        th: 'What is the expected output? {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Number B L O C K L Y from 1. Both ends are kept.',
        th: 'ใส่เลข B L O C K L Y โดยเริ่มจาก 1 และเก็บทั้งตัวแรกและตัวสุดท้ายของช่วง',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'LO', th: 'LO' },
            note: { en: 'letter # 4 is kept too.', th: 'letter # 4 ก็ถูกเก็บด้วย' },
          },
          {
            id: 'b',
            text: { en: 'OCK', th: 'OCK' },
            note: {
              en: 'That is letters 3 to 5. Counting starts at 1, not 0.',
              th: 'นั่นคือตัวที่ 3 ถึง 5 การนับเริ่มที่ 1 ไม่ใช่ 0',
            },
          },
          {
            id: 'c',
            text: { en: 'BLO', th: 'BLO' },
            note: { en: 'That is letters 1 to 3.', th: 'นั่นคือตัวที่ 1 ถึง 3' },
          },
          {
            id: 'd',
            text: { en: 'LOC', th: 'LOC' },
            note: { en: 'Letters 2, 3 and 4: L, O, C.', th: 'ตัวที่ 2, 3 และ 4: L, O, C' },
          },
          {
            id: 'e',
            text: { en: 'LOCK', th: 'LOCK' },
            note: { en: 'That is letters 2 to 5.', th: 'นั่นคือตัวที่ 2 ถึง 5' },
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
        en: 'Change one block: the second \'to s append text\' becomes \'set s to\'. What is the expected output? Pick 1, then press \'Check\'.',
        th: 'เปลี่ยนบล็อก 1 จุด: \'to s append text\' อันที่ 2 กลายเป็น \'set s to\' What is the expected output? {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: { en: '\'set\' replaces the whole text.', th: '\'set\' แทนที่ข้อความทั้งหมด' },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '3', th: '3' },
            note: { en: 'That is the output before the change.', th: 'นั่นคือผลก่อนเปลี่ยนบล็อก' },
          },
          {
            id: 'b',
            text: { en: '1', th: '1' },
            note: { en: 's becomes \'c\', which has 1 letter.', th: 's กลายเป็น \'c\' ซึ่งมี 1 ตัวอักษร' },
          },
          {
            id: 'c',
            text: { en: 'c', th: 'c' },
            note: {
              en: 'The last block prints the length, not the text.',
              th: 'บล็อกสุดท้ายพิมพ์ความยาว ไม่ได้พิมพ์ข้อความ',
            },
          },
          {
            id: 'd',
            text: { en: '2', th: '2' },
            note: { en: '\'ab\' is thrown away by the set.', th: '\'ab\' ถูกทิ้งไปเพราะ set' },
          },
          {
            id: 'e',
            text: { en: 'abc', th: 'abc' },
            note: { en: 'The set replaces s, and the print shows a length.', th: 'set แทนที่ s และ print แสดงความยาว' },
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
        en: 'These blocks should print HI HI HI, but they print HIHIHI. Which ONE change makes them print HI HI HI? Pick 1, then press \'Check\'.',
        th: 'บล็อกชุดนี้ควรพิมพ์ HI HI HI แต่พิมพ์ HIHIHI เปลี่ยนแค่ 1 อย่าง แบบไหนทำให้พิมพ์ HI HI HI {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: { en: 'Where do the spaces come from? Blockly adds none.', th: 'ช่องว่างมาจากไหน Blockly ไม่เติมให้เอง' },
      ask: {
        kind: 'choice',
        mode: 'program',
        options: [
          {
            id: 'a',
            text: {
              en: 'Change every \'HI\' into \'HI \' (with a space after it).',
              th: 'เปลี่ยน \'HI\' ทุกอันเป็น \'HI \' (มีช่องว่างต่อท้าย)',
            },
            note: {
              en: 'This leaves a space at the end: \'HI HI HI \'.',
              th: 'แบบนี้จะมีช่องว่างเกินที่ท้าย: \'HI HI HI \'',
            },
          },
          {
            id: 'b',
            text: { en: 'Put \'length of\' around the join.', th: 'ครอบบล็อกต่อข้อความด้วย \'length of\'' },
            note: { en: 'This prints 6.', th: 'แบบนี้พิมพ์ 6' },
          },
          {
            id: 'c',
            text: {
              en: 'Add a \' \' (space) piece between each pair of HIs.',
              th: 'เพิ่มชิ้น \' \' (ช่องว่าง) ระหว่าง HI แต่ละคู่',
            },
            note: { en: 'HI, space, HI, space, HI.', th: 'HI ช่องว่าง HI ช่องว่าง HI' },
          },
          {
            id: 'd',
            text: { en: 'Use three print blocks, one for each HI.', th: 'ใช้บล็อก print 3 อัน อันละ HI' },
            note: { en: 'This prints HI on three lines.', th: 'แบบนี้พิมพ์ HI 3 บรรทัด' },
          },
          {
            id: 'e',
            text: { en: 'Change the last \'HI\' into \' HI\'.', th: 'เปลี่ยน \'HI\' อันสุดท้ายเป็น \' HI\'' },
            note: { en: 'Only one space is added: \'HIHI HI\'.', th: 'เติมช่องว่างแค่ที่เดียว: \'HIHI HI\'' },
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
        en: 'Challenge, in the HKICO style! What is the expected output? Pick 1, then press \'Check\'. Stuck? Open \'Hint 1\' below.',
        th: 'โจทย์ท้าทายแบบ HKICO! What is the expected output? {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'LA6\nL', th: 'LA6\nL' },
            note: {
              en: 'The substring keeps both ends: letters 2, 3 and 4.',
              th: 'substring เก็บทั้งตัวแรกและตัวสุดท้ายของช่วง: ตัวที่ 2, 3 และ 4',
            },
          },
          {
            id: 'b',
            text: { en: 'LAN6\nA', th: 'LAN6\nA' },
            note: {
              en: 's = LAN (letters 2 to 4), length of PLANET is 6, and letter # 3 of PLANET is A.',
              th: 's = LAN (ตัวที่ 2 ถึง 4) length of PLANET ได้ 6 และ letter # 3 ของ PLANET คือ A',
            },
          },
          {
            id: 'c',
            text: { en: 'LAN 6\nA', th: 'LAN 6\nA' },
            note: {
              en: '\'create text with\' adds no space between the pieces.',
              th: '\'create text with\' ไม่เติมช่องว่างระหว่างชิ้น',
            },
          },
          {
            id: 'd',
            text: { en: 'ANE6\nN', th: 'ANE6\nN' },
            note: { en: 'Blockly counts letters from 1, not 0.', th: 'Blockly นับตัวอักษรเริ่มจาก 1 ไม่ใช่ 0' },
          },
          {
            id: 'e',
            text: { en: 'None of the above', th: 'None of the above' },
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
      en: 'Number P L A N E T from 1. A substring keeps both ends, and length of s is a number you can use as a letter #.',
      th: 'ใส่เลข P L A N E T โดยเริ่มจาก 1 substring เก็บทั้งสองปลาย และ length of s เป็นตัวเลขที่ใช้เป็น letter # ได้',
    },
    {
      en: 'Block by block:',
      th: 'ไล่ทีละบล็อก:',
      math: [
        { en: 's = letters 2 to 4 of PLANET = LAN', th: 's = letters 2 to 4 of PLANET = LAN' },
        { en: 'join LAN and 6 (length of PLANET): LAN6', th: 'join LAN and 6 (length of PLANET): LAN6' },
        { en: 'length of s = 3, letter # 3 of PLANET = A', th: 'length of s = 3, letter # 3 of PLANET = A' },
        { en: 'It prints LAN6, then A. Answer: B', th: 'พิมพ์ LAN6 แล้ว A ตอบข้อ B' },
      ],
    },
  ],
  recap: {
    en: '\'create text with\' joins with no spaces, and a number joined to text becomes digits. \'length of\' counts letters; \'letter #\' and \'substring\' count from 1 and keep both ends.',
    th: '\'create text with\' ต่อข้อความโดยไม่เติมช่องว่าง และตัวเลขที่ต่อกับข้อความกลายเป็นตัวอักษร \'length of\' นับจำนวนตัวอักษร ส่วน \'letter #\' และ \'substring\' นับจาก 1 และเก็บทั้งสองปลาย',
  },
  notePrompt: { en: 'How do you work out a substring without mistakes?', th: 'หา substring อย่างไรไม่ให้พลาด' },
  trap: {
    line: 2,
    code: 'set s to in text w get substring from letter # 2 to letter # 4',
    habit: null,
    trap: { en: 'Counting from 0, or leaving out the last letter of the range.', th: 'นับจาก 0 หรือไม่นับตัวสุดท้ายของช่วง' },
    rule: {
      en: 'Blockly counts from 1 and keeps both ends: letters 2 to 4 of PLANET are LAN.',
      th: 'Blockly นับจาก 1 และเก็บทั้งสองปลาย: ตัวที่ 2 ถึง 4 ของ PLANET คือ LAN',
    },
  },
};
