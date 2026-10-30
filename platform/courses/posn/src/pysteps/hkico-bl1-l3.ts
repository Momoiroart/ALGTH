// HKICO BL1 L3: Text blocks (HKICO Blockly module 1, values and blocks; the Owner 24 Oct 11:40: 15
// points, the paper's stem "What is the expected output?"). Our own HKICO-style steps with 5 cards (A-E); the change step
// asks about the program after one block changes. The fix and write steps are real blocks in the block workspace (the
// Owner 25 Oct): the child's program runs on the server's cases, the first one shown with its expected screen.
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
    en: 'The keeper writes messages for passing ships. Text blocks can join words, count letters and cut out a piece of a word. Blockly counts letters from 1.',
    th: 'ผู้ดูแลเขียนข้อความส่งให้เรือที่แล่นผ่าน บล็อกข้อความต่อคำได้ นับตัวอักษรได้ และตัดคำออกมาบางส่วนได้ Blockly เริ่มนับตัวอักษรจาก 1',
  },
  steps: [
    {
      id: 'predict',
      phase: 'predict',
      program: 'predict',
      points: 0,
      prompt: {
        en: 'Have a guess. This one has no points. Read the blocks from top to bottom. What is the expected output?\nYou have the program\'s blocks and the answer cards.\nYour card should match the whole screen, line by line.\nPick 1, then press \'Check\'.\nYou\'ll learn: how \'create text with\' joins pieces.',
        th: 'ลองทายดูก่อน ข้อนี้ไม่คิดคะแนน อ่านบล็อกจากบนลงล่าง\nWhat is the expected output?\nผลลัพธ์ที่ได้คืออะไร\nบนจอมีบล็อกของโปรแกรมและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับจอทุกบรรทัด เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: บล็อก \'create text with\' ต่อข้อความอย่างไร',
      },
      task: {
        chip: { en: 'Guess · create text with', th: 'ลองทาย · create text with' },
        look: 'blocks',
        goal: { en: 'What is the expected output? Have a guess.', th: 'ผลลัพธ์ที่ได้คืออะไร ลองทายดู' },
        steps: [
          { en: 'Read the blocks from top to bottom.', th: 'อ่านบล็อกจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'You picked 1 card and pressed [Check].', th: 'เลือก 1 ข้อและกด [ตรวจคำตอบ] แล้ว' },
        why: { en: 'You\'ll see how \'create text with\' joins pieces.', th: 'จะได้เห็นว่า \'create text with\' ต่อข้อความยังไง' },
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
              en: 'The two pieces join in order, with nothing between them.',
              th: 'สองชิ้นต่อกันตามลำดับ โดยไม่มีอะไรคั่น',
            },
          },
          {
            id: 'c',
            text: { en: 'cdab', th: 'cdab' },
            note: { en: 'The block joins the pieces from the top slot down.', th: 'บล็อกจะต่อชิ้นจากช่องบนลงไปช่องล่าง' },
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
        en: '1) Press \'Next line\' until the program finishes.\n2) Tick the 2 true sentences.\nYou have the program\'s blocks and 4 sentences about it.\nYou\'re done when your 2 ticks match what the program did.\nThen press \'Check\'.\nYou\'ll learn: how Blockly counts the letters in a word.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ\n2) ติ๊ก 2 ข้อที่ถูก\nบนจอมีบล็อกของโปรแกรมและประโยค 4 ข้อ\nเสร็จเมื่อ 2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำจริง\nแล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: Blockly นับตัวอักษรในคำอย่างไร',
      },
      task: {
        chip: { en: 'Learn · letter #', th: 'เรียนรู้ · letter #' },
        look: 'next',
        goal: { en: 'Which 2 sentences about this program are true?', th: 'ประโยค 2 ข้อไหนที่ถูกกับโปรแกรมนี้' },
        steps: [
          { en: 'Press [Next line] until the end.', th: 'กด [บรรทัดถัดไป] จนจบ' },
          { en: 'Watch which letter each block prints.', th: 'ดูว่าแต่ละบล็อกพิมพ์ตัวอักษรตัวไหน' },
          { en: 'Tick 2, then press [Check].', th: 'ติ๊ก 2 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your 2 ticks match what the program did.', th: '2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำ' },
        why: { en: 'You\'ll see how Blockly counts the letters in a word.', th: 'จะได้รู้ว่า Blockly นับตัวอักษรในคำยังไง' },
      },
      hint: { en: 'Give each letter of R O B O T a number, starting from 1.', th: 'ลองเขียนเลขกำกับตัวอักษร R O B O T ทีละตัว เริ่มจาก 1' },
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
      points: 1,
      prompt: {
        en: 'Read the blocks from top to bottom. What is the expected output?\nYou have the program\'s blocks and the answer cards.\nYour card should match the whole screen, line by line.\nPick 1, then press \'Check\'.\nYou\'ll learn: what happens when a number joins text.',
        th: 'อ่านบล็อกจากบนลงล่าง\nWhat is the expected output?\nผลลัพธ์ที่ได้คืออะไร\nบนจอมีบล็อกของโปรแกรมและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับจอทุกบรรทัด เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: เมื่อเอาตัวเลขไปต่อกับข้อความจะเกิดอะไรขึ้น',
      },
      task: {
        chip: { en: 'Practise · a number in text', th: 'ฝึก · ตัวเลขในข้อความ' },
        look: 'blocks',
        goal: { en: 'What is the expected output?', th: 'ผลลัพธ์ที่ได้คืออะไร' },
        steps: [
          { en: 'Read the blocks from top to bottom.', th: 'อ่านบล็อกจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches the whole screen.', th: 'ข้อที่เลือกตรงกับจอทุกบรรทัด' },
        why: { en: 'You\'ll see what happens when a number joins text.', th: 'จะได้เห็นว่าเมื่อเอาตัวเลขไปต่อกับข้อความจะเป็นยังไง' },
      },
      hint: {
        en: 'Work out the + block first. Then join its answer to the text \'4\'.',
        th: 'คิดบล็อก + ก่อน แล้วเอาคำตอบไปต่อกับข้อความ \'4\'',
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
              en: '2 + 3 = 5. Then 4 and 5 join as text: 45.',
              th: '2 + 3 = 5 แล้วเอา 4 กับ 5 มาต่อกันเป็นข้อความ: 45',
            },
          },
          {
            id: 'd',
            text: { en: '4 5', th: '4 5' },
            note: { en: 'No block adds a space between the pieces.', th: 'ไม่มีบล็อกไหนเติมช่องว่างระหว่างชิ้น' },
          },
          {
            id: 'e',
            text: { en: 'Error', th: 'Error' },
            note: {
              en: 'You can join a number to text. The number turns into text.',
              th: 'เอาตัวเลขไปต่อกับข้อความได้ ตัวเลขจะกลายเป็นข้อความ',
            },
          },
        ],
      },
    },
    {
      id: 'substring',
      phase: 'practise',
      program: 'substring',
      points: 1,
      prompt: {
        en: 'Read the blocks from top to bottom. What is the expected output?\nYou have the program\'s blocks and the answer cards.\nYour card should match the whole screen, line by line.\nPick 1, then press \'Check\'.\nYou\'ll learn: which letters a \'substring\' block keeps.',
        th: 'อ่านบล็อกจากบนลงล่าง\nWhat is the expected output?\nผลลัพธ์ที่ได้คืออะไร\nบนจอมีบล็อกของโปรแกรมและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับจอทุกบรรทัด เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: บล็อก \'substring\' เก็บตัวอักษรตัวไหนไว้บ้าง',
      },
      task: {
        chip: { en: 'Practise · substring', th: 'ฝึก · substring' },
        look: 'blocks',
        goal: { en: 'What is the expected output?', th: 'ผลลัพธ์ที่ได้คืออะไร' },
        steps: [
          { en: 'Read the blocks from top to bottom.', th: 'อ่านบล็อกจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches the whole screen.', th: 'ข้อที่เลือกตรงกับจอทุกบรรทัด' },
        why: { en: 'You\'ll see which letters a \'substring\' block keeps.', th: 'จะได้รู้ว่าบล็อก \'substring\' เก็บตัวอักษรตัวไหนไว้บ้าง' },
      },
      hint: {
        en: 'Give each letter of B L O C K L Y a number, starting from 1. The first and the last letter you ask for are both kept.',
        th: 'ลองเขียนเลขกำกับ B L O C K L Y ทีละตัว เริ่มจาก 1 แล้วเอาทั้งตัวแรกและตัวสุดท้ายของช่วงมาด้วย',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'LO', th: 'LO' },
            note: { en: 'letter # 4 is kept too.', th: 'ต้องเอา letter # 4 มาด้วย' },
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
        en: 'Imagine one block is different (you don\'t edit the blocks): the second \'to s append text\' becomes \'set s to\'. What is the expected output?\nYou have the blocks before the change and the answer cards.\nYour card should match the whole screen after the change, line by line.\nPick 1, then press \'Check\'.\nYou\'ll learn: how \'append text\' and \'set\' differ.',
        th: 'ลองนึกว่ามีบล็อกเปลี่ยนไป 1 อัน (ไม่ต้องแก้บล็อกจริง): \'to s append text\' อันที่ 2 เปลี่ยนเป็น \'set s to\'\nWhat is the expected output?\nผลลัพธ์ที่ได้คืออะไร\nบนจอมีบล็อกแบบก่อนเปลี่ยนและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับจอหลังเปลี่ยนบล็อก ทุกบรรทัด เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: \'append text\' กับ \'set\' ต่างกันอย่างไร',
      },
      task: {
        chip: { en: 'Practise · replace a block', th: 'ฝึก · เปลี่ยนบล็อก' },
        look: 'blocks',
        goal: { en: 'Change one block in your head. What is the expected output?', th: 'ลองนึกว่าบล็อก 1 อันเปลี่ยนไป ผลลัพธ์จะเป็นอะไร' },
        steps: [
          { en: 'Find the second \'to s append text\'.', th: 'หา \'to s append text\' อันที่ 2' },
          { en: 'Imagine it is \'set s to\'.', th: 'นึกว่าบล็อกนั้นเป็น \'set s to\'' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches the changed program.', th: 'ข้อที่เลือกตรงกับโปรแกรมที่เปลี่ยนแล้ว' },
        why: { en: 'You\'ll see how \'append text\' and \'set\' are different.', th: 'จะได้รู้ว่า \'append text\' กับ \'set\' ต่างกันยังไง' },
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
            note: { en: 's becomes \'c\', and \'c\' has 1 letter.', th: 's กลายเป็น \'c\' ที่มีตัวอักษรแค่ 1 ตัว' },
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
            note: { en: 'The set throws \'ab\' away.', th: 'set ทิ้ง \'ab\' ไปแล้ว' },
          },
          {
            id: 'e',
            text: { en: 'abc', th: 'abc' },
            note: { en: 'The set replaces s, and the print shows a length.', th: 'set แทนที่ค่า s และ print แสดงความยาว' },
          },
        ],
      },
    },
    {
      id: 'fix',
      phase: 'fix',
      points: 2,
      prompt: {
        en: 'Fix the blocks. They should read a word w and print it three times, with a space between each.\nYou have a block that reads w, and a print block that joins w three times.\nYou\'re done when the example works: we enter HI, so the screen should show HI HI HI.\nPress \'Run\' first, then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to put spaces between joined words.',
        th: 'แก้บล็อกให้ถูก โปรแกรมควรรับค่าคำ w (ให้คนพิมพ์เข้ามา) แล้วพิมพ์ 3 ครั้ง มีช่องว่างคั่นระหว่างแต่ละคำ\nบนจอมีบล็อกรับค่า w และบล็อก print ที่เอา w มาต่อกัน 3 ครั้ง\nเสร็จเมื่อตัวอย่างนี้ผ่าน: ป้อน HI จอควรขึ้น HI HI HI\n{learner} กด \'รัน\' ดูก่อน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: ใส่ช่องว่างระหว่างคำที่ต่อกัน',
      },
      task: {
        chip: { en: 'Fix · spaces in text', th: 'แก้บั๊ก · ช่องว่างในข้อความ' },
        look: 'blocks',
        goal: { en: 'Print the word w three times, with spaces between.', th: 'พิมพ์คำ w 3 ครั้ง โดยมีช่องว่างคั่น' },
        steps: [
          { en: 'Press [Run] and enter HI.', th: 'กด [รัน] แล้วป้อน HI' },
          { en: 'Fix the \'create text with\' block.', th: 'แก้บล็อก \'create text with\'' },
          { en: 'Press [Run] again, then [Check].', th: 'กด [รัน] อีกครั้ง แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Enter HI: it shows HI HI HI.', th: 'ป้อน HI แล้วจอขึ้น HI HI HI' },
        why: { en: 'You\'ll put spaces between joined words.', th: 'จะได้ใส่ช่องว่างระหว่างคำที่ต่อกัน' },
      },
      hint: {
        en: 'Press \'Run\'. The screen shows HIHIHI. \'create text with\' adds no spaces. Where can a \' \' piece go?',
        th: 'กด \'รัน\' จอขึ้น HIHIHI เพราะ \'create text with\' ไม่เติมช่องว่างให้ แล้วชิ้น \' \' (ช่องว่าง) ควรไปอยู่ตรงไหน',
      },
      ask: {
        kind: 'code',
        mode: 'fix',
        starter: '{"blocks":{"languageVersion":0,"blocks":[{"type":"variables_set","fields":{"VAR":{"id":"w"}},"inputs":{"VALUE":{"block":{"type":"text_prompt_ext","fields":{"TYPE":"TEXT"},"inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"word?"}}}}}}},"next":{"block":{"type":"text_print","inputs":{"TEXT":{"block":{"type":"text_join","extraState":{"itemCount":3},"inputs":{"ADD0":{"block":{"type":"variables_get","fields":{"VAR":{"id":"w"}}}},"ADD1":{"block":{"type":"variables_get","fields":{"VAR":{"id":"w"}}}},"ADD2":{"block":{"type":"variables_get","fields":{"VAR":{"id":"w"}}}}}}}}}},"x":0,"y":0}]},"variables":[{"name":"w","id":"w"}]}',
        visibleCases: [{ id: 'case-1', input: ['HI'], expected: ['HI HI HI'] }],
        skeleton: '{"blocks":{"languageVersion":0,"blocks":[{"type":"variables_set","fields":{"VAR":{"id":"w"}},"inputs":{"VALUE":{"block":{"type":"text_prompt_ext","fields":{"TYPE":"TEXT"},"inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"word?"}}}}}}},"next":{"block":{"type":"text_print","inputs":{"TEXT":{"block":{"type":"text_join","extraState":{"itemCount":5},"inputs":{"ADD0":{"block":{"type":"variables_get","fields":{"VAR":{"id":"w"}}}},"ADD1":{"block":{"type":"blank"}},"ADD2":{"block":{"type":"variables_get","fields":{"VAR":{"id":"w"}}}},"ADD3":{"block":{"type":"blank"}},"ADD4":{"block":{"type":"variables_get","fields":{"VAR":{"id":"w"}}}}}}}}}},"x":0,"y":0}]},"variables":[{"name":"w","id":"w"}]}',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 2,
      prompt: {
        en: 'Read a word. Print its first letter, then how many letters it has.\nYou have one block that reads the word into w.\nYou\'re done when the example works: we enter PLANET, so the screen should show P, then 6.\nBuild it with blocks, press \'Run\' to try it, then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to pick a letter from a word and count its letters.',
        th: 'รับค่าคำ 1 คำ แล้วพิมพ์ตัวอักษรตัวแรก ตามด้วยจำนวนตัวอักษรของคำนั้น\nบนจอมีบล็อกรับค่าคำมาเก็บใน w ให้แล้ว 1 อัน\nเสร็จเมื่อตัวอย่างนี้ผ่าน: ป้อน PLANET จอควรขึ้น P แล้ว 6\n{learner} ต่อบล็อกเอง กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: หยิบตัวอักษรจากคำ และนับจำนวนตัวอักษร',
      },
      task: {
        chip: { en: 'Write · first letter and length', th: 'เขียนเอง · ตัวแรกกับความยาว' },
        look: 'blocks',
        goal: { en: 'Print the first letter of w, then how many letters it has.', th: 'พิมพ์ตัวอักษรตัวแรกของ w แล้วพิมพ์ว่ามีกี่ตัว' },
        steps: [
          { en: 'Build on the block that reads w.', th: 'ต่อจากบล็อกที่รับค่า w' },
          { en: 'Press [Run] and enter PLANET.', th: 'กด [รัน] แล้วป้อน PLANET' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Enter PLANET: it shows P, then 6.', th: 'ป้อน PLANET จอขึ้น P แล้ว 6' },
        why: { en: 'You\'ll pick a letter from a word and count its letters.', th: 'จะได้หยิบตัวอักษรจากคำ และนับจำนวนตัวอักษร' },
      },
      hint: {
        en: '\'letter # 1\' is the first letter, because Blockly counts from 1. \'length of\' counts the letters.',
        th: '\'letter # 1\' คือตัวอักษรตัวแรก (Blockly นับจาก 1) ส่วน \'length of\' นับจำนวนตัวอักษร',
      },
      ask: {
        kind: 'code',
        mode: 'write',
        starter: '{"blocks":{"languageVersion":0,"blocks":[{"type":"variables_set","fields":{"VAR":{"id":"w"}},"inputs":{"VALUE":{"block":{"type":"text_prompt_ext","fields":{"TYPE":"TEXT"},"inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"word?"}}}}}}},"x":0,"y":0}]},"variables":[{"name":"w","id":"w"}]}',
        visibleCases: [{ id: 'case-1', input: ['PLANET'], expected: ['P', '6'] }],
        skeleton: '{"blocks":{"languageVersion":0,"blocks":[{"type":"variables_set","fields":{"VAR":{"id":"w"}},"inputs":{"VALUE":{"block":{"type":"text_prompt_ext","fields":{"TYPE":"TEXT"},"inputs":{"TEXT":{"block":{"type":"text","fields":{"TEXT":"word?"}}}}}}},"next":{"block":{"type":"text_print","inputs":{"TEXT":{"block":{"type":"blank"}}},"next":{"block":{"type":"text_print","inputs":{"TEXT":{"block":{"type":"text_length","inputs":{"VALUE":{"block":{"type":"blank"}}}}}}}}}},"x":0,"y":0}]},"variables":[{"name":"w","id":"w"}]}',
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      program: 'challenge',
      points: 5,
      prompt: {
        en: 'Challenge, in the HKICO style! Read the blocks from top to bottom. What is the expected output?\nYou have the program\'s blocks and the answer cards.\nYour card should match the whole screen, line by line.\nPick 1, then press \'Check\'.\nStuck? Open \'Hint 1\' below.\nYou\'ll learn: to follow text blocks step by step.',
        th: 'โจทย์ท้าทายแบบ HKICO! อ่านบล็อกจากบนลงล่าง\nWhat is the expected output?\nผลลัพธ์ที่ได้คืออะไร\nบนจอมีบล็อกของโปรแกรมและตัวเลือกคำตอบ\nข้อที่เลือกต้องตรงกับจอทุกบรรทัด เรียงตามลำดับ\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'\nติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย\nสิ่งที่จะได้เรียนรู้: ไล่บล็อกข้อความทีละขั้น',
      },
      task: {
        chip: { en: 'Challenge · text blocks', th: 'ท้าทาย · บล็อกข้อความ' },
        look: 'blocks',
        goal: { en: 'HKICO style: what is the expected output?', th: 'แบบ HKICO: ผลลัพธ์ที่ได้คืออะไร' },
        steps: [
          { en: 'Number the letters of PLANET from 1.', th: 'เขียนเลขกำกับ PLANET ทีละตัว เริ่มจาก 1' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? [Hint 1] is free.', th: 'ติดอยู่ใช่ไหม เปิด [คำใบ้ 1] ได้ฟรี' },
        ],
        done: { en: 'Your card matches the whole screen.', th: 'ข้อที่เลือกตรงกับจอทุกบรรทัด' },
        why: { en: 'You\'ll follow text blocks step by step.', th: 'จะได้ไล่บล็อกข้อความทีละขั้น' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'LA6\nL', th: 'LA6\nL' },
            note: {
              en: 'The substring keeps the first and the last letter you ask for: letters 2, 3 and 4.',
              th: 'substring เอาทั้งตัวแรกและตัวสุดท้ายของช่วงมาด้วย: ตัวที่ 2, 3 และ 4',
            },
          },
          {
            id: 'b',
            text: { en: 'LAN6\nA', th: 'LAN6\nA' },
            note: {
              en: 's = LAN (letters 2 to 4). length of PLANET is 6. letter # 3 of PLANET is A.',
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
      en: 'Number the letters: P is 1, L is 2, and so on. A substring keeps the first and the last letter you ask for. \'length of s\' gives a number, so you can put it in a letter # slot.',
      th: 'ลองเขียนเลขกำกับทีละตัว: P เป็น 1, L เป็น 2 ไปเรื่อย ๆ substring (ข้อความช่วงหนึ่งที่ตัดออกมา) จะเอาทั้งตัวแรกและตัวสุดท้ายที่สั่งไว้ด้วย ส่วน length of s ได้ออกมาเป็นตัวเลข จึงเอาไปใส่ในช่อง letter # ได้',
    },
    {
      en: 'Block by block:',
      th: 'ไล่ทีละบล็อก:',
      math: [
        { en: 's = letters 2 to 4 of PLANET = LAN', th: 's = ตัวที่ 2 ถึง 4 ของ PLANET = LAN' },
        { en: 'join LAN and 6 (length of PLANET): LAN6', th: 'เอา LAN มาต่อกับ 6 (length of PLANET ได้ 6): LAN6' },
        { en: 'length of s = 3, so take letter # 3 of PLANET = A', th: 'length of s ได้ 3 จึงหยิบ letter # 3 ของ PLANET = A' },
        { en: 'It prints LAN6, then A. Answer: B', th: 'พิมพ์ LAN6 แล้ว A ตอบข้อ B' },
      ],
    },
  ],
  recap: {
    en: '\'create text with\' joins with no spaces. A number joined to text turns into text. \'length of\' counts letters. \'letter #\' and \'substring\' count from 1, and a substring keeps the first and the last letter you ask for.',
    th: '\'create text with\' ต่อข้อความโดยไม่เติมช่องว่าง ตัวเลขที่เอาไปต่อกับข้อความจะกลายเป็นข้อความ \'length of\' นับจำนวนตัวอักษร ส่วน \'letter #\' และ \'substring\' นับจาก 1 และ substring เอาทั้งตัวแรกและตัวสุดท้ายที่สั่งไว้ด้วย',
  },
  notePrompt: { en: 'How do you work out a substring without mistakes?', th: 'จะหา substring ยังไงไม่ให้พลาด' },
  trap: {
    line: 2,
    code: 'set s to in text w get substring from letter # 2 to letter # 4',
    habit: null,
    trap: { en: 'Counting from 0, or leaving out the last letter of the range.', th: 'นับจาก 0 หรือไม่นับตัวสุดท้ายของช่วง' },
    rule: {
      en: 'Blockly counts from 1 and keeps the first and the last letter: letters 2 to 4 of PLANET are LAN.',
      th: 'Blockly นับจาก 1 และเอาทั้งตัวแรกและตัวสุดท้ายของช่วงมาด้วย: ตัวที่ 2 ถึง 4 ของ PLANET คือ LAN',
    },
  },
};
