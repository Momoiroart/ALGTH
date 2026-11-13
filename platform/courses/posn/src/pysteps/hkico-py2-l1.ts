// HKICO PY2 L1: Lists: positions, slices and methods (HKICO Python module 2, lists, tuples, dicts and sets; the Owner-approved
// module 2 plan). Our own HKICO-style steps with 5 cards (A-E), fix and write code steps, and the challenge on
// HKICO Python sample question paper 0.1, question 10 with its code and 5 choices as printed.
// Recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/hkico-py2-l1.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoPy2L1: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-py2-l1',
  module: 'hkico-py-collections',
  order: 1,
  time: 20,
  language: 'python',
  title: { en: 'Lists: positions, slices and methods', th: 'ลิสต์: ตำแหน่ง การตัด และเมธอด' },
  story: {
    en: 'Pong loads crates at the supply tent. The crates stand in a row, and every crate has a place number that starts at 0.',
    th: 'ป๋องขนลังที่เต็นท์เสบียง ลังวางเรียงเป็นแถว และลังแต่ละใบมีเลขตำแหน่งที่เริ่มจาก 0',
  },
  steps: [
    {
      id: 'predict',
      phase: 'predict',
      program: 'predict',
      points: 0,
      prompt: {
        en: 'Read the code and guess what it prints. This one has no points.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if your guess was right.\nYou\'ll learn: how much you already know about list positions, slices and methods.',
        th: 'อ่านโค้ด แล้วลองทายว่าจอจะพิมพ์อะไร ข้อนี้ไม่คิดคะแนน\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าทายถูกไหม\nสิ่งที่จะได้เรียนรู้: ตัวเองรู้เรื่องตำแหน่ง การตัด และเมธอดของลิสต์มากแค่ไหนแล้ว',
      },
      task: {
        chip: { en: 'Guess · list positions', th: 'ลองทาย · ตำแหน่งในลิสต์' },
        look: 'blocks',
        goal: { en: 'What does this code print? Have a guess.', th: 'โค้ดนี้พิมพ์อะไร ลองทายดู' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'You picked 1 card and pressed [Check].', th: 'เลือก 1 ข้อและกด [ตรวจคำตอบ] แล้ว' },
        why: { en: 'You\'ll find out what you already know about lists.', th: 'จะได้รู้ว่าตอนนี้รู้เรื่องลิสต์แค่ไหนแล้ว' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '10 40 4', th: '10 40 4' },
            note: { en: 'Positions start at 0, so c[1] is the second item, not the first.', th: 'ตำแหน่งเริ่มจาก 0 ดังนั้น c[1] คือตัวที่สอง ไม่ใช่ตัวแรก' },
          },
          {
            id: 'b',
            text: { en: '20 30 4', th: '20 30 4' },
            note: { en: '-1 is the last position, not the one before it. Re-check c[-1].', th: '-1 คือตำแหน่งสุดท้าย ไม่ใช่ตำแหน่งก่อนสุดท้าย ลองตรวจ c[-1] อีกที' },
          },
          {
            id: 'c',
            text: { en: '20 40 4', th: '20 40 4' },
            note: {
              en: 'c[1] is the second item (positions start at 0), c[-1] is the last, and len counts all 4 items.',
              th: 'c[1] คือตัวที่สอง (ตำแหน่งเริ่มจาก 0) c[-1] คือตัวสุดท้าย และ len นับสมาชิกทั้ง 4 ตัว',
            },
          },
          {
            id: 'd',
            text: { en: '20 40 3', th: '20 40 3' },
            note: { en: 'That is the last position, not the count. len counts every item.', th: 'นั่นคือตำแหน่งสุดท้าย ไม่ใช่จำนวนสมาชิก len นับสมาชิกทุกตัว' },
          },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'Negative positions are allowed: -1 counts from the end.', th: 'ใช้ตำแหน่งติดลบได้ -1 นับจากท้ายลิสต์ (list: รายการของหลายค่าที่เรียงกัน)' } },
        ],
      },
    },
    {
      id: 'methods',
      phase: 'learn',
      program: 'methods',
      runner: 'methods',
      points: 2,
      prompt: {
        en: 'Press \'Next line\' until the program finishes. Then tick the 2 true sentences.\nYou have: the program, its boxes, and 4 sentences.\nDone when: 2 sentences are ticked.\nCheck: press \'Check\' to see if both are right.\nYou\'ll learn: to follow code with list positions, slices and methods one line at a time.',
        th: 'กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ แล้วติ๊ก 2 ข้อที่ถูก\nสิ่งที่มีให้: โปรแกรม กล่องเก็บค่า และประโยค 4 ข้อ\nเสร็จเมื่อ: ติ๊กครบ 2 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกทั้ง 2 ข้อไหม\nสิ่งที่จะได้เรียนรู้: การไล่ดูโค้ดเรื่องตำแหน่ง การตัด และเมธอดของลิสต์ทีละบรรทัด',
      },
      task: {
        chip: { en: 'Learn · list methods', th: 'เรียนรู้ · เมธอดของลิสต์' },
        look: 'next',
        goal: { en: 'Which 2 sentences are true for this program?', th: 'ประโยค 2 ข้อไหนที่ถูกกับโปรแกรมนี้' },
        steps: [
          { en: 'Press [Next line] until the end.', th: 'กด [บรรทัดถัดไป] จนจบ' },
          { en: 'Watch c and x in the boxes.', th: 'ดูค่า c และ x ในกล่อง' },
          { en: 'Tick 2, then press [Check].', th: 'ติ๊ก 2 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your 2 ticks match what the program did.', th: '2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำ' },
        why: { en: 'You\'ll follow append, insert, pop and remove one line at a time.', th: 'จะได้ไล่ดู append, insert, pop และ remove ทีละบรรทัด' },
      },
      hint: {
        en: 'Write the list down again after every line.',
        th: 'เขียนลิสต์ใหม่ทุกครั้งหลังแต่ละบรรทัด',
        math: [{ en: 'insert(i, x): x goes to position i', th: 'insert(i, x): x ไปอยู่ที่ตำแหน่ง i' }],
      },
      ask: {
        kind: 'choice',
        mode: 'true',
        many: true,
        count: 2,
        options: [
          {
            id: 'a',
            text: { en: 'append(\'box\') puts \'box\' at the front of the list.', th: 'append(\'box\') ใส่ \'box\' ไว้หน้าสุดของลิสต์' },
            note: {
              en: 'append adds at the end: after it the list is [\'rope\', \'net\', \'oar\', \'box\'].',
              th: 'append เพิ่มต่อท้าย หลังบรรทัดนี้ลิสต์คือ [\'rope\', \'net\', \'oar\', \'box\']',
            },
          },
          {
            id: 'b',
            text: {
              en: 'insert(1, \'map\') puts \'map\' at position 1 and moves the items after it one place right.',
              th: 'insert(1, \'map\') ใส่ \'map\' ที่ตำแหน่ง 1 และเลื่อนสมาชิกที่อยู่หลังไปทางขวา 1 ช่อง',
            },
            note: {
              en: 'Before: [\'rope\', \'net\', \'oar\', \'box\']; after: [\'rope\', \'map\', \'net\', \'oar\', \'box\'].',
              th: 'ก่อน: [\'rope\', \'net\', \'oar\', \'box\'] หลัง: [\'rope\', \'map\', \'net\', \'oar\', \'box\']',
            },
          },
          {
            id: 'c',
            text: { en: 'x is \'box\': pop() removes the last item and gives it back.', th: 'x คือ \'box\' เพราะ pop() เอาตัวสุดท้ายออกและส่งค่านั้นกลับมา' },
            note: { en: 'pop() with no position takes the last item, \'box\', and x keeps it.', th: 'pop() ที่ไม่ระบุตำแหน่งจะเอาตัวสุดท้าย คือ \'box\' ออก และ x เก็บค่านั้นไว้' },
          },
          {
            id: 'd',
            text: { en: 'The last line prints a list of 4 items.', th: 'บรรทัดสุดท้ายพิมพ์ลิสต์ที่มีสมาชิก 4 ตัว' },
            note: {
              en: 'After append, insert, pop and remove the list has 3 items: [\'rope\', \'map\', \'oar\'].',
              th: 'หลัง append, insert, pop และ remove ลิสต์เหลือสมาชิก 3 ตัว: [\'rope\', \'map\', \'oar\']',
            },
          },
        ],
      },
    },
    {
      id: 'slices',
      phase: 'practise',
      program: 'slices',
      points: 2,
      prompt: {
        en: 'Work out what the code prints.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses list positions, slices and methods.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้ตำแหน่ง การตัด และเมธอดของลิสต์',
      },
      task: {
        chip: { en: 'Practise · list slices', th: 'ฝึก · ตัดลิสต์' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'Number the items from 0.', th: 'ใส่เลขตำแหน่งเริ่มจาก 0' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll see which items cutting and skipping pick from a list.', th: 'จะได้เห็นว่าการตัด และการกระโดดข้าม หยิบตัวไหนจากลิสต์' },
      },
      hint: {
        en: 'Number the items from 0. [a:b] stops before b; [::k] takes every k-th item from the start.',
        th: 'ใส่เลขตำแหน่งเริ่มจาก 0 การตัด [a:b] หยุดก่อน b ส่วน [::k] เอาทุกตัวที่ k นับจากต้นลิสต์',
        math: [{ en: 'c[a:b] takes positions a, a+1, ..., b-1', th: 'c[a:b] เอาตำแหน่ง a, a+1, ..., b-1' }],
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '[6, 9, 12, 15] [3, 9, 15]', th: '[6, 9, 12, 15] [3, 9, 15]' },
            note: { en: 'That would take position 4 too, as c[1:5] does. A slice stops before its end.', th: 'แบบนั้นเอาตำแหน่ง 4 ด้วย เหมือน c[1:5] แต่การตัดหยุดก่อนตำแหน่งปลาย' },
          },
          {
            id: 'b',
            text: { en: '[6, 9, 12] [6, 12]', th: '[6, 9, 12] [6, 12]' },
            note: { en: 'That is c[1::2]. With no start, [::2] starts at position 0.', th: 'นั่นคือ c[1::2] ถ้าไม่ระบุจุดเริ่ม [::2] เริ่มที่ตำแหน่ง 0' },
          },
          {
            id: 'c',
            text: { en: '[3, 6, 9, 12] [3, 9, 15]', th: '[3, 6, 9, 12] [3, 9, 15]' },
            note: { en: 'That is c[0:4]. [1:4] starts at position 1, the second item.', th: 'นั่นคือ c[0:4] แต่ [1:4] เริ่มที่ตำแหน่ง 1 คือตัวที่สอง' },
          },
          {
            id: 'd',
            text: { en: '[6, 9, 12] [3, 9, 15]', th: '[6, 9, 12] [3, 9, 15]' },
            note: {
              en: '[1:4] takes positions 1, 2 and 3; [::2] takes every second item from position 0: 3, 9, 15.',
              th: '[1:4] เอาตำแหน่ง 1, 2 และ 3 ส่วน [::2] เอาทุกตัวที่ 2 เริ่มจากตำแหน่ง 0 ได้ 3, 9, 15',
            },
          },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
        ],
      },
    },
    {
      id: 'remove-pop',
      phase: 'practise',
      program: 'remove-pop',
      points: 2,
      prompt: {
        en: 'Work out what the code prints. Careful: one method looks for a value, the other uses a position.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses list positions, slices and methods.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา ระวัง เมธอดหนึ่งหาตามค่า อีกเมธอดใช้ตำแหน่ง\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้ตำแหน่ง การตัด และเมธอดของลิสต์',
      },
      task: {
        chip: { en: 'Practise · remove and pop', th: 'ฝึก · remove และ pop' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'One looks for a value, one a position.', th: 'อันหนึ่งหาค่า อีกอันใช้ตำแหน่ง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll see how remove() and pop() differ.', th: 'จะได้เห็นว่า remove() กับ pop() ต่างกันยังไง' },
      },
      hint: {
        en: 'remove(x) looks for the value x; pop(i) uses the position i and gives that item back.',
        th: 'remove(x) หาค่า x ส่วน pop(i) ใช้ตำแหน่ง i และส่งสมาชิกตัวนั้นกลับมา',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '[1, 5] 2', th: '[1, 5] 2' },
            note: {
              en: 'That is pop() with no position, which takes the last item. pop(0) takes the item at position 0.',
              th: 'นั่นคือ pop() ที่ไม่ระบุตำแหน่ง แบบนั้นจะเอาตัวสุดท้าย แต่ pop(0) เอาตัวที่ตำแหน่ง 0',
            },
          },
          {
            id: 'b',
            text: { en: '[5, 2] 1', th: '[5, 2] 1' },
            note: {
              en: 'remove(5) takes away the first 5: [1, 5, 2]. pop(0) then takes the 1, so c is [5, 2] and y is 1.',
              th: 'remove(5) เอา 5 ตัวแรกออก ได้ [1, 5, 2] แล้ว pop(0) เอา 1 ออก c จึงเป็น [5, 2] และ y เป็น 1',
            },
          },
          {
            id: 'c',
            text: { en: '[2] 1', th: '[2] 1' },
            note: { en: 'remove(5) takes away only the first 5, not every 5.', th: 'remove(5) เอาออกแค่ 5 ตัวแรก ไม่ได้เอา 5 ออกทุกตัว' },
          },
          {
            id: 'd',
            text: { en: '[1, 2] 5', th: '[1, 2] 5' },
            note: { en: 'remove takes away the first match from the left, not the last one.', th: 'remove เอาตัวที่ตรงตัวแรกจากทางซ้ายออก ไม่ใช่ตัวสุดท้าย' },
          },
          {
            id: 'e',
            text: { en: 'Error', th: 'Error' },
            note: { en: 'remove(5) looks for the value 5, not position 5, so there is no error.', th: 'remove(5) หาค่า 5 ไม่ใช่ตำแหน่ง 5 จึงไม่มีข้อผิดพลาด' },
          },
        ],
      },
    },
    {
      id: 'fix',
      phase: 'fix',
      points: 5,
      prompt: {
        en: 'Fix the program. It should do this: The supply tent keeps a list of crates. Read one line of crate names separated by spaces. Add the crate rope at the end, then print the list, how many crates there are now, and the first crate.\nYou have: a program that tries to do this but has more than one bug.\nDone when: you enter box net oar and the screen shows [\'box\', \'net\', \'oar\', \'rope\'] 4 box.\nCheck: press \'Run\' first to see what goes wrong. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to find and fix bugs in code that uses list positions, slices and methods.',
        th: '{learner} ช่วยแก้โปรแกรมให้ทำงานแบบนี้: เต็นท์เสบียงมีลิสต์ชื่อลัง รับข้อความ 1 บรรทัดที่มีชื่อลังคั่นด้วยช่องว่าง เพิ่มลัง rope ต่อท้าย แล้วพิมพ์ลิสต์ จำนวนลังตอนนี้ และลังแรก\nสิ่งที่มีให้: โปรแกรมที่พยายามทำงานนี้ แต่มีบั๊ก (จุดที่เขียนผิด) มากกว่า 1 ที่\nเสร็จเมื่อ: ป้อน box net oar แล้วจอขึ้น [\'box\', \'net\', \'oar\', \'rope\'] 4 box\nตรวจ: กด \'รัน\' ดูก่อนว่าผิดตรงไหน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การหาและแก้บั๊กในโค้ดที่ใช้ตำแหน่ง การตัด และเมธอดของลิสต์',
      },
      task: {
        chip: { en: 'Fix · the crate list', th: 'แก้บั๊ก · ลิสต์ลัง' },
        look: 'blocks',
        goal: { en: 'Add rope; print the list, size, first crate.', th: 'เพิ่ม rope แล้วพิมพ์ลิสต์ ความยาว และลังแรก' },
        steps: [
          { en: 'Press [Run] and enter \'box net oar\'.', th: 'กด [รัน] แล้วป้อน \'box net oar\'' },
          { en: 'Find and fix every bug.', th: 'หาและแก้บั๊กให้ครบทุกจุด' },
          { en: 'Press [Run] again, then [Check].', th: 'กด [รัน] อีกครั้ง แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'The list ends with rope, then 4 box.', th: 'ลิสต์มี rope ต่อท้าย ตามด้วย 4 box' },
        why: { en: 'You\'ll find and fix bugs in code with list methods.', th: 'จะได้หาและแก้บั๊กในโค้ดที่ใช้เมธอดของลิสต์' },
      },
      hint: {
        en: 'Press \'Run\' with box net oar and read the error. append changes the list itself and gives back None. Positions start at 0.',
        th: 'กด \'รัน\' ด้วย box net oar แล้วอ่านข้อผิดพลาด append เปลี่ยนลิสต์โดยตรงและส่งค่า None กลับมา และตำแหน่งเริ่มจาก 0',
      },
      ask: {
        kind: 'code',
        mode: 'fix',
        starter: 'c = input().split()\nc = c.append(\'rope\')\nprint(c, len(c), c[1])\n',
        visibleCases: [{ id: 'case-1', input: ['box net oar'], expected: ['[\'box\', \'net\', \'oar\', \'rope\'] 4 box'] }],
        skeleton: 'c = input().split()\n# append changes c itself: no "c =" in front\nc.___(\'rope\')\n# the first crate sits at position ___\nprint(c, len(c), c[___])\n',
        skeletonTh: 'c = input().split()\n# append เปลี่ยน c โดยตรง: ไม่ต้องมี "c =" ข้างหน้า\nc.___(\'rope\')\n# ลังแรกอยู่ที่ตำแหน่ง ___\nprint(c, len(c), c[___])\n',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 5,
      prompt: {
        en: 'Write a program. Read one line of words separated by spaces (input().split() gives a list of the words). Print the first word, the last word, and a list of the words in between.\nYou have: an editor with lines that start with #. They list the steps (these are notes, not code that runs).\nDone when: you enter Dock Beacon Meadow Lantern and the screen shows Dock Lantern [\'Beacon\', \'Meadow\'].\nCheck: press \'Run\' to try the example. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to write a program that uses list positions, slices and methods.',
        th: '{learner} ช่วยเขียนโปรแกรม รับข้อความ 1 บรรทัดที่มีคำคั่นด้วยช่องว่าง (input().split() ให้ลิสต์ของคำ) แล้วพิมพ์คำแรก คำสุดท้าย และลิสต์ของคำที่อยู่ระหว่างกลาง\nสิ่งที่มีให้: ช่องเขียนโค้ดที่มีบรรทัดขึ้นต้นด้วย # บอกขั้นตอนไว้ให้ (บรรทัดพวกนี้เป็นโน้ต ไม่ทำงาน)\nเสร็จเมื่อ: ป้อน Dock Beacon Meadow Lantern แล้วจอขึ้น Dock Lantern [\'Beacon\', \'Meadow\']\nตรวจ: กด \'รัน\' ลองกับตัวอย่างก่อน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การเขียนโปรแกรมที่ใช้ตำแหน่ง การตัด และเมธอดของลิสต์',
      },
      task: {
        chip: { en: 'Write · first, last, middle', th: 'เขียนเอง · คำแรก คำท้าย ตรงกลาง' },
        look: 'blocks',
        goal: { en: 'Print the first, the last and middle words.', th: 'พิมพ์คำแรก คำสุดท้าย และคำตรงกลาง' },
        steps: [
          { en: 'Follow the # notes in the editor.', th: 'ทำตามโน้ต # ในช่องเขียนโค้ด' },
          { en: 'Press [Run] and enter \'Dock Beacon Meadow Lantern\'.', th: 'กด [รัน] แล้วป้อน \'Dock Beacon Meadow Lantern\'' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'It shows \'Dock Lantern\' and a list of 2.', th: 'จอขึ้น \'Dock Lantern\' และลิสต์ของคำกลาง 2 คำ' },
        why: { en: 'You\'ll pick parts of a list with positions and a slice.', th: 'จะได้เลือกส่วนของลิสต์ด้วยตำแหน่งและการตัด' },
      },
      hint: {
        en: 'w[0] is the first word and w[-1] the last. A slice stops before its end position: which end leaves out the last word?',
        th: 'w[0] คือคำแรก และ w[-1] คือคำสุดท้าย การตัดหยุดก่อนตำแหน่งปลาย ปลายแบบไหนที่ไม่เอาคำสุดท้าย',
        math: [{ en: 'w[a:b] takes positions a, a+1, ..., b-1', th: 'w[a:b] เอาตำแหน่ง a, a+1, ..., b-1' }],
      },
      ask: {
        kind: 'code',
        mode: 'write',
        starter: '# 1. Read the words into a list\n\n# 2. Print the first word, the last word and the words in between\n',
        visibleCases: [{ id: 'case-1', input: ['Dock Beacon Meadow Lantern'], expected: ['Dock Lantern [\'Beacon\', \'Meadow\']'] }],
        skeleton: '# 1. Read the words into a list\nw = input().___()\n# 2. First word, last word, the words in between\nprint(w[___], w[___], w[___])\n',
        skeletonTh: '# 1. รับคำทั้งหมดเป็นลิสต์\nw = input().___()\n# 2. คำแรก คำสุดท้าย และคำที่อยู่ระหว่างกลาง\nprint(w[___], w[___], w[___])\n',
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      program: 'challenge',
      points: 5,
      source: {
        en: 'HKICO Python sample question paper 0.1, question 10: the code and the 5 choices as printed.',
        th: 'ข้อสอบตัวอย่าง HKICO Python ชุด 0.1 ข้อ 10: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'Solve this challenge from a real HKICO paper. Look closely at what append is given.\nJack executed the code with the python interpreter: What is the output?\nYou have: the code, 5 answers to pick from, and \'Hint 1\' below if you get stuck.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to solve a real exam question on list positions, slices and methods.',
        th: 'ลองแก้โจทย์ท้าทายจากข้อสอบ HKICO จริงข้อนี้ ดูให้ดีว่า append ได้รับค่าอะไรบ้าง\nJack executed the code with the python interpreter: What is the output?\nแจ็กรันโค้ดนี้ด้วย Python ผลลัพธ์คืออะไร\nสิ่งที่มีให้: โค้ด คำตอบให้เลือก 5 ข้อ และ \'คำใบ้ 1\' ด้านล่างถ้าติด\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การแก้ข้อสอบจริงเรื่องตำแหน่ง การตัด และเมธอดของลิสต์',
      },
      task: {
        chip: { en: 'Challenge · a real HKICO question', th: 'ท้าทาย · ข้อสอบ HKICO จริง' },
        look: 'blocks',
        goal: { en: 'Real HKICO question: what does it print?', th: 'ข้อสอบ HKICO จริง: โค้ดพิมพ์อะไรออกมา' },
        steps: [
          { en: 'Look closely at what append is given.', th: 'ดูให้ดีว่า append ได้รับค่าอะไรบ้าง' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? [Hint 1] is free.', th: 'ติดอยู่ใช่ไหม เปิด [คำใบ้ 1] ได้ฟรี' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll solve a real exam question on list methods.', th: 'จะได้แก้ข้อสอบจริงเรื่องเมธอดของลิสต์' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '[‘Jon’, ‘Kelly’, ‘Jessa’, ‘Scott’]', th: '[‘Jon’, ‘Kelly’, ‘Jessa’, ‘Scott’]' },
            note: {
              en: 'That is what append("Scott") with one value gives. Here append is given two values.',
              th: 'นั่นคือผลของ append("Scott") ที่มีค่าเดียว แต่ข้อนี้ append ได้รับ 2 ค่า',
            },
          },
          {
            id: 'b',
            text: { en: '[‘Jon’, ‘Kelly’, ‘Scott’, ‘Jessa’]', th: '[‘Jon’, ‘Kelly’, ‘Scott’, ‘Jessa’]' },
            note: {
              en: 'That is insert(2, "Scott"). insert takes a position and a value; append does not.',
              th: 'นั่นคือผลของ insert(2, "Scott") เพราะ insert รับตำแหน่งและค่า แต่ append ไม่ได้รับแบบนั้น',
            },
          },
          {
            id: 'c',
            text: { en: '[‘Jon’, ‘Scott’, ‘Kelly’, ‘Jessa’]', th: '[‘Jon’, ‘Scott’, ‘Kelly’, ‘Jessa’]' },
            note: { en: 'That is insert(1, "Scott"). append never puts a value at a position.', th: 'นั่นคือผลของ insert(1, "Scott") แต่ append ไม่เคยใส่ค่าตามตำแหน่ง' },
          },
          {
            id: 'd',
            text: { en: '[‘Scott’ ,‘Jon’, ‘Kelly’, ‘Jessa’]', th: '[‘Scott’ ,‘Jon’, ‘Kelly’, ‘Jessa’]' },
            note: { en: 'That is insert(0, "Scott"). append adds at the end, and only one value.', th: 'นั่นคือผลของ insert(0, "Scott") แต่ append เพิ่มต่อท้าย และรับแค่ค่าเดียว' },
          },
          {
            id: 'e',
            text: { en: 'The program executed with errors', th: 'The program executed with errors (โปรแกรมทำงานแล้วเกิดข้อผิดพลาด)' },
            note: {
              en: 'append takes exactly one value. With two, Python stops at line 2 with TypeError, so print never runs.',
              th: 'append รับค่าได้แค่ 1 ค่า พอให้ 2 ค่า Python จะหยุดที่บรรทัด 2 พร้อม TypeError บรรทัด print จึงไม่ได้ทำงาน',
            },
          },
        ],
      },
    },
  ],
  hints: [
    {
      en: 'Count the values given to append. Which list method takes a position and a value?',
      th: 'นับจำนวนค่าที่ส่งให้ append เมธอดไหนของลิสต์ที่รับตำแหน่งและค่า',
      math: [{ en: 'append(x): one value; insert(i, x): a position and a value', th: 'append(x): ค่าเดียว; insert(i, x): ตำแหน่งและค่า' }],
    },
    {
      en: 'Line by line:',
      th: 'ทีละบรรทัด:',
      math: [
        { en: 'sampleList.append(2, "Scott") gives append 2 values', th: 'sampleList.append(2, "Scott") ส่งค่าให้ append 2 ค่า' },
        { en: 'append takes exactly 1 value, so Python stops with TypeError', th: 'append รับได้แค่ 1 ค่า Python จึงหยุดพร้อม TypeError' },
        { en: 'print never runs. Answer: E', th: 'print ไม่ได้ทำงาน ตอบข้อ E' },
      ],
    },
  ],
  recap: {
    en: 'A list keeps its items in order. Positions start at 0, and -1 is the last item. A slice [a:b] stops before b. append(x) adds one item at the end, insert(i, x) puts x at position i, pop() takes the last item and gives it back, and remove(x) takes away the first item equal to x.',
    th: 'ลิสต์เก็บสมาชิกตามลำดับ ตำแหน่งเริ่มจาก 0 และ -1 คือตัวสุดท้าย การตัด [a:b] หยุดก่อน b ส่วน append(x) เพิ่มสมาชิก 1 ตัวต่อท้าย insert(i, x) ใส่ x ที่ตำแหน่ง i pop() เอาตัวสุดท้ายออกและส่งค่ากลับมา และ remove(x) เอาตัวแรกที่เท่ากับ x ออก',
  },
  notePrompt: { en: 'Which list method takes a position, and which takes a value?', th: 'เมธอดไหนของลิสต์ที่รับตำแหน่ง และเมธอดไหนที่รับค่า' },
  trap: {
    line: 2,
    code: 'sampleList.append(2, "Scott")',
    habit: null,
    trap: { en: 'Reading append(2, "Scott") as insert(2, "Scott").', th: 'อ่าน append(2, "Scott") เป็น insert(2, "Scott")' },
    rule: {
      en: 'append takes one value and adds it at the end; to put a value at a position, use insert(position, value).',
      th: 'append รับค่าเดียวและเพิ่มต่อท้าย ถ้าจะใส่ค่าตามตำแหน่ง ให้ใช้ insert(ตำแหน่ง, ค่า)',
    },
  },
};
