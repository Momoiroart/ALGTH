// HKICO PY5 L3: Class attributes and instance attributes (HKICO Python module 5, classes and objects; the Owner-approved
// module 5 plan). Our own HKICO-style steps with 5 cards (A-E), fix and write code steps, and the challenge on
// HKICO Heat Round 2021-2022 (Python), question 15 with its code and 5 choices as printed.
// Recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/hkico-py5-l3.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoPy5L3: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-py5-l3',
  module: 'hkico-py-classes',
  order: 3,
  time: 20,
  language: 'python',
  title: { en: 'Class attributes and instance attributes', th: 'แอตทริบิวต์ของคลาสและของออบเจกต์' },
  story: {
    en: 'The sand-boat yard has one big board on the wall that every boat shares: how many boats were built. Each boat also has its own logbook. Pong learns which writing goes on the shared board and which goes in a logbook.',
    th: 'อู่เรือทรายมีกระดานใหญ่บนผนัง 1 แผ่นที่เรือทุกลำใช้ร่วมกัน บอกว่าสร้างเรือไปกี่ลำแล้ว และเรือแต่ละลำยังมีสมุดบันทึกของตัวเอง ป๋องเรียนรู้ว่าอะไรเขียนบนกระดานรวม และอะไรเขียนในสมุดบันทึก',
  },
  steps: [
    {
      id: 'predict',
      phase: 'predict',
      program: 'predict',
      points: 0,
      prompt: {
        en: 'Read the code and guess what it prints. This one has no points.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if your guess was right.\nYou\'ll learn: how much you already know about class attributes and instance attributes.',
        th: 'อ่านโค้ด แล้วลองทายว่าจอจะพิมพ์อะไร ข้อนี้ไม่คิดคะแนน\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าทายถูกไหม\nสิ่งที่จะได้เรียนรู้: ตัวเองรู้เรื่องแอตทริบิวต์ของคลาสและของออบเจกต์มากแค่ไหนแล้ว',
      },
      task: {
        chip: { en: 'Guess · class attributes', th: 'ลองทาย · แอตทริบิวต์ของคลาส' },
        look: 'blocks',
        goal: { en: 'What does this code print? Have a guess.', th: 'โค้ดนี้พิมพ์อะไร ลองทายดู' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'You picked 1 card and pressed [Check].', th: 'เลือก 1 ข้อและกด [ตรวจคำตอบ] แล้ว' },
        why: { en: 'You\'ll find out what you already know about class attributes.', th: 'จะได้รู้ว่าตอนนี้รู้เรื่องแอตทริบิวต์ของคลาสแค่ไหนแล้ว' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '0', th: '0' },
            note: {
              en: 'That would happen with self.built += 1, which gives each boat its own built and leaves Boat.built at 0. Here the code says Boat.built += 1, so it changes the one number all boats share.',
              th: 'แบบนั้นจะเกิดถ้าเขียน self.built += 1 เพราะเรือแต่ละลำจะได้ built ของตัวเอง และ Boat.built ยังเป็น 0 แต่ข้อนี้เขียน Boat.built += 1 จึงเปลี่ยนตัวเลขที่เรือทุกลำใช้ร่วมกัน',
            },
          },
          {
            id: 'b',
            text: { en: '1', th: '1' },
            note: {
              en: 'That counts one boat only. Count how many times Boat(...) is called.',
              th: 'นั่นนับเรือแค่ลำเดียว ลองนับว่าโค้ดเรียก Boat(...) กี่ครั้ง',
            },
          },
          {
            id: 'c',
            text: { en: 'None', th: 'None' },
            note: { en: 'Boat.built is the number written in the class body, 0 at the start.', th: 'Boat.built คือตัวเลขที่เขียนไว้ในตัวคลาส เริ่มต้นเป็น 0' },
          },
          {
            id: 'd',
            text: { en: '2', th: '2' },
            note: {
              en: 'built = 0 is one shared class attribute; each Boat(...) runs Boat.built += 1, so after two boats it is 2.',
              th: 'built = 0 เป็นแอตทริบิวต์ (attribute: ค่าที่เก็บไว้กับคลาสหรือออบเจกต์) ของคลาสที่ใช้ร่วมกัน Boat(...) แต่ละครั้งทำ Boat.built += 1 พอสร้าง 2 ลำจึงเป็น 2',
            },
          },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'Python can run this program without an error.', th: 'Python รันโปรแกรมนี้ได้โดยไม่มีข้อผิดพลาด' } },
        ],
      },
    },
    {
      id: 'shared-board',
      phase: 'learn',
      program: 'shared-board',
      runner: 'shared-board',
      points: 2,
      prompt: {
        en: 'Press \'Next line\' until the program finishes. Then tick the 2 true sentences.\nYou have: the program, its boxes, and 4 sentences.\nDone when: 2 sentences are ticked.\nCheck: press \'Check\' to see if both are right.\nYou\'ll learn: to follow code with class attributes and instance attributes one line at a time.',
        th: 'กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ แล้วติ๊ก 2 ข้อที่ถูก\nสิ่งที่มีให้: โปรแกรม กล่องเก็บค่า และประโยค 4 ข้อ\nเสร็จเมื่อ: ติ๊กครบ 2 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกทั้ง 2 ข้อไหม\nสิ่งที่จะได้เรียนรู้: การไล่ดูโค้ดเรื่องแอตทริบิวต์ของคลาสและของออบเจกต์ทีละบรรทัด',
      },
      task: {
        chip: { en: 'Learn · shared or own', th: 'เรียนรู้ · ของกลางหรือของตัวเอง' },
        look: 'next',
        goal: { en: 'Which 2 sentences are true for this program?', th: 'ประโยค 2 ข้อไหนที่ถูกกับโปรแกรมนี้' },
        steps: [
          { en: 'Press [Next line] until the end.', th: 'กด [บรรทัดถัดไป] จนจบ' },
          { en: 'Watch Lamp, x and y in the boxes.', th: 'ดูค่า Lamp, x และ y ในกล่อง' },
          { en: 'Tick 2, then press [Check].', th: 'ติ๊ก 2 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your 2 ticks match what the program did.', th: '2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำ' },
        why: { en: 'You\'ll see when an object uses the class\'s value.', th: 'จะได้เห็นว่าเมื่อไรออบเจกต์ใช้ค่าของคลาส' },
      },
      hint: {
        en: 'For each lamp, ask: does it have its own colour, or does it read the class one?',
        th: 'ถามหลอดไฟแต่ละดวงว่า มี colour ของตัวเองไหม หรืออ่านค่าจากคลาส',
        math: [{ en: 'obj.x looks on the object first, then on the class', th: 'obj.x ดูที่ออบเจกต์ก่อน แล้วจึงดูที่คลาส' }],
      },
      ask: {
        kind: 'choice',
        mode: 'true',
        many: true,
        count: 2,
        options: [
          {
            id: 'a',
            text: { en: 'x has no colour of its own, so x.colour reads Lamp.colour.', th: 'x ไม่มี colour ของตัวเอง x.colour จึงอ่านค่า Lamp.colour' },
            note: { en: 'Nothing ever writes x.colour, so Python looks it up on the class.', th: 'ไม่มีบรรทัดไหนเขียน x.colour Python จึงไปหาที่คลาส' },
          },
          {
            id: 'b',
            text: { en: 'y.colour = \'blue\' changes the colour of every lamp.', th: 'y.colour = \'blue\' เปลี่ยนสีของหลอดไฟทุกดวง' },
            note: { en: 'It writes an own colour on y only; the class still says red at that point.', th: 'บรรทัดนี้เขียน colour ของ y เองเท่านั้น ตอนนั้นคลาสยังเป็น red' },
          },
          {
            id: 'c',
            text: { en: 'Lamp.colour = \'green\' changes y.colour too.', th: 'Lamp.colour = \'green\' ทำให้ y.colour เปลี่ยนด้วย' },
            note: { en: 'Look back: y got a colour of its own earlier. Which does y.colour read first, its own or the class one?', th: 'ย้อนดู y เคยได้ colour ของตัวเองแล้ว y.colour อ่านค่าของตัวเองหรือของคลาสก่อน' },
          },
          {
            id: 'd',
            text: { en: 'The program prints green blue.', th: 'โปรแกรมพิมพ์ green blue' },
            note: { en: 'x reads the class colour, now green; y keeps its own blue.', th: 'x อ่านสีของคลาสที่ตอนนี้เป็น green ส่วน y ใช้สี blue ของตัวเอง' },
          },
        ],
      },
    },
    {
      id: 'own-count',
      phase: 'practise',
      program: 'own-count',
      points: 2,
      prompt: {
        en: 'Work out what the code prints. Careful: self.count += 1 is not the same as Tally.count += 1.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses class attributes and instance attributes.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา ระวัง self.count += 1 ไม่เหมือนกับ Tally.count += 1\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้แอตทริบิวต์ของคลาสและของออบเจกต์',
      },
      task: {
        chip: { en: 'Practise · whose count?', th: 'ฝึก · count ของใคร' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'Watch out: self.count is not Tally.count.', th: 'ระวัง self.count ไม่ใช่ Tally.count' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll see where self.count += 1 keeps its value.', th: 'จะได้เห็นว่า self.count += 1 เก็บค่าไว้ที่ไหน' },
      },
      hint: {
        en: 'self.count += 1 means self.count = self.count + 1. Where is the new value written: on t or on the class?',
        th: 'self.count += 1 หมายถึง self.count = self.count + 1 ค่าใหม่ไปอยู่ที่ไหน ที่ t หรือที่คลาส',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '2 2', th: '2 2' },
            note: {
              en: 'That is what Tally.count += 1 would do. Check where self.count += 1 writes the new value.',
              th: 'นั่นคือสิ่งที่ Tally.count += 1 จะทำ ลองดูว่า self.count += 1 เขียนค่าใหม่ไว้ที่ไหน',
            },
          },
          {
            id: 'b',
            text: { en: '2 0', th: '2 0' },
            note: {
              en: 'The first hit reads the class 0 and writes t.count = 1 on t; the second makes t.count 2. Tally.count was never written, so it stays 0.',
              th: 'hit ครั้งแรกอ่าน 0 จากคลาสแล้วเขียน t.count = 1 ไว้ที่ t ครั้งที่สองทำให้ t.count เป็น 2 ส่วน Tally.count ไม่มีบรรทัดไหนเขียนทับ จึงยังเป็น 0',
            },
          },
          {
            id: 'c',
            text: { en: '0 0', th: '0 0' },
            note: { en: 'self.count += 1 does write a value: an own count on t.', th: 'self.count += 1 เขียนค่าจริง คือ count ของ t เอง' },
          },
          {
            id: 'd',
            text: { en: '1 0', th: '1 0' },
            note: { en: 'That counts only one hit. Check how many times hit runs.', th: 'นั่นนับ hit แค่ครั้งเดียว ลองดูว่า hit ทำงานกี่ครั้ง' },
          },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'Python can run this program without an error.', th: 'Python รันโปรแกรมนี้ได้โดยไม่มีข้อผิดพลาด' } },
        ],
      },
    },
    {
      id: 'shared-list',
      phase: 'practise',
      program: 'shared-list',
      points: 2,
      prompt: {
        en: 'Work out what the code prints.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses class attributes and instance attributes.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้แอตทริบิวต์ของคลาสและของออบเจกต์',
      },
      task: {
        chip: { en: 'Practise · a shared list', th: 'ฝึก · ลิสต์ที่ใช้ร่วมกัน' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'Find where items is made.', th: 'หาว่า items ถูกสร้างไว้ที่ไหน' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll see what happens when objects share one list.', th: 'จะได้เห็นว่าเกิดอะไรขึ้นเมื่อออบเจกต์ใช้ลิสต์เดียวกัน' },
      },
      hint: {
        en: 'Where does the list items live: in the class body or in __init__? How many lists are there?',
        th: 'ลิสต์ items อยู่ที่ไหน ในตัวคลาสหรือใน __init__ แล้วมีลิสต์อยู่กี่ลิสต์',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '[\'pen\']', th: '[\'pen\']' },
            note: {
              en: 'items = [] in the class body is one list shared by every Bag. p.items.append changes that list, so q.items shows it too.',
              th: 'items = [] ในตัวคลาสเป็นลิสต์เดียวที่ Bag ทุกใบใช้ร่วมกัน p.items.append แก้ลิสต์นั้น q.items จึงเห็นด้วย',
            },
          },
          {
            id: 'b',
            text: { en: '[]', th: '[]' },
            note: {
              en: 'That needs self.items = [] in __init__, which gives each bag its own list. Here the list is in the class body.',
              th: 'แบบนั้นต้องมี self.items = [] ใน __init__ บรรทัดนี้ให้กระเป๋าแต่ละใบมีลิสต์ของตัวเอง แต่ข้อนี้ลิสต์อยู่ในตัวคลาส',
            },
          },
          {
            id: 'c',
            text: { en: '[\'pen\', \'pen\']', th: '[\'pen\', \'pen\']' },
            note: { en: 'That adds \'pen\' twice. Count how many times append runs.', th: 'แบบนั้นเพิ่ม \'pen\' 2 ครั้ง ลองนับว่า append ทำงานกี่ครั้ง' },
          },
          { id: 'd', text: { en: 'None', th: 'None' }, note: { en: 'q.items is a list, so it is not None. Check which list q.items is.', th: 'q.items เป็นลิสต์ จึงไม่ใช่ None ลองดูว่า q.items คือลิสต์ไหน' } },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'Python can run this program without an error.', th: 'Python รันโปรแกรมนี้ได้โดยไม่มีข้อผิดพลาด' } },
        ],
      },
    },
    {
      id: 'fix',
      phase: 'fix',
      points: 5,
      prompt: {
        en: 'Fix the program. It should do this: The yard\'s ticket office gives every Ticket the next number: 1, 2, 3, ... Read n, then n names, one per line. Print each name with its ticket number, then Total: and how many tickets were made.\nYou have: a program that tries to do this but has more than one bug.\nDone when: you enter 2, Kite and Swan, and the screen shows Kite 1, Swan 2 and Total: 2 on three lines.\nCheck: press \'Run\' first to see what goes wrong. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to find and fix bugs in code that uses class attributes and instance attributes.',
        th: '{learner} ช่วยแก้โปรแกรมให้ทำงานแบบนี้: ห้องขายตั๋วของอู่เรือทรายให้ Ticket ทุกใบได้เลขถัดไป: 1, 2, 3, ... รับ n แล้วรับชื่ออีก n ชื่อ บรรทัดละชื่อ พิมพ์ชื่อแต่ละชื่อพร้อมเลขตั๋ว แล้วพิมพ์ Total: ตามด้วยจำนวนตั๋วที่ออกทั้งหมด\nสิ่งที่มีให้: โปรแกรมที่พยายามทำงานนี้ แต่มีบั๊ก (จุดที่เขียนผิด) มากกว่า 1 ที่\nเสร็จเมื่อ: ป้อน 2, Kite และ Swan แล้วจอขึ้น Kite 1, Swan 2 และ Total: 2 รวม 3 บรรทัด\nตรวจ: กด \'รัน\' ดูก่อนว่าผิดตรงไหน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การหาและแก้บั๊กในโค้ดที่ใช้แอตทริบิวต์ของคลาสและของออบเจกต์',
      },
      task: {
        chip: { en: 'Fix · ticket numbers', th: 'แก้บั๊ก · เลขตั๋ว' },
        look: 'blocks',
        goal: { en: 'Number tickets 1, 2, 3; print the total.', th: 'ให้ตั๋วได้เลข 1, 2, 3 แล้วพิมพ์ยอดรวม' },
        steps: [
          { en: 'Press [Run], enter 2, Kite, then Swan.', th: 'กด [รัน] ป้อน 2, Kite แล้ว Swan' },
          { en: 'Find and fix every bug.', th: 'หาและแก้บั๊กให้ครบทุกจุด' },
          { en: 'Press [Run] again, then [Check].', th: 'กด [รัน] อีกครั้ง แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Lines show \'Kite 1\', \'Swan 2\', \'Total: 2\'.', th: 'จอขึ้น \'Kite 1\', \'Swan 2\', \'Total: 2\' คนละบรรทัด' },
        why: { en: 'You\'ll use a class attribute to count every ticket.', th: 'จะได้ใช้แอตทริบิวต์ของคลาสนับตั๋วทุกใบ' },
      },
      hint: {
        en: 'Press \'Run\' with the example. Is the counter written on the class or on each ticket? And which lines run once for every name?',
        th: 'กด \'รัน\' ด้วยตัวอย่าง ตัวนับเก็บไว้ที่คลาสหรือที่ตั๋วแต่ละใบ แล้วบรรทัดไหนบ้างที่ทำงานทุกครั้งที่มีชื่อ',
      },
      ask: {
        kind: 'code',
        mode: 'fix',
        showHow: 'partial',
        starter: 'class Ticket:\n    issued = 0\n    def __init__(self, name):\n        self.name = name\n        self.issued += 1\n        self.number = Ticket.issued\n\nn = int(input())\nfor i in range(n):\n    t = Ticket(input())\nprint(t.name, t.number)\nprint(\'Total:\', Ticket.issued)\n',
        visibleCases: [{ id: 'case-1', input: ['2', 'Kite', 'Swan'], expected: ['Kite 1', 'Swan 2', 'Total: 2'] }],
        skeleton: 'class Ticket:\n    issued = 0\n    def __init__(self, name):\n        self.name = name\n        # add 1 to the counter that every ticket shares\n        ___ += 1\n        self.number = Ticket.issued\n\nn = int(input())\nfor i in range(n):\n    t = Ticket(input())\n    # print each ticket inside the loop\n    print(___)\nprint(\'Total:\', Ticket.issued)\n',
        skeletonTh: 'class Ticket:\n    issued = 0\n    def __init__(self, name):\n        self.name = name\n        # บวก 1 ให้ตัวนับที่ตั๋วทุกใบใช้ร่วมกัน\n        ___ += 1\n        self.number = Ticket.issued\n\nn = int(input())\nfor i in range(n):\n    t = Ticket(input())\n    # พิมพ์ตั๋วแต่ละใบในลูป\n    print(___)\nprint(\'Total:\', Ticket.issued)\n',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 5,
      prompt: {
        en: 'Write a class Vote: every Vote made adds 1 to the class attribute count, and Vote(\'Y\') also adds 1 to the class attribute yes. Read votes, one per line, until 0 (each vote is Y or N); make a Vote for each, then print the yes votes and all the votes on one line.\nYou have: an editor with lines that start with #. They list the steps (these are notes, not code that runs).\nDone when: you enter Y, N, Y and 0, and the screen shows 2 3.\nCheck: press \'Run\' to try the example. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to write a program that uses class attributes and instance attributes.',
        th: '{learner} ช่วยเขียนคลาส Vote: ทุกครั้งที่สร้าง Vote ให้บวก 1 ที่แอตทริบิวต์ของคลาส count และ Vote(\'Y\') ให้บวก 1 ที่แอตทริบิวต์ของคลาส yes ด้วย รับคะแนนโหวตบรรทัดละตัวจนกว่าจะเจอ 0 (แต่ละตัวเป็น Y หรือ N) สร้าง Vote ให้ทุกตัว แล้วพิมพ์จำนวนโหวต yes และจำนวนโหวตทั้งหมดในบรรทัดเดียว\nสิ่งที่มีให้: ช่องเขียนโค้ดที่มีบรรทัดขึ้นต้นด้วย # บอกขั้นตอนไว้ให้ (บรรทัดพวกนี้เป็นโน้ต ไม่ทำงาน)\nเสร็จเมื่อ: ป้อน Y, N, Y และ 0 แล้วจอขึ้น 2 3\nตรวจ: กด \'รัน\' ลองกับตัวอย่างก่อน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การเขียนโปรแกรมที่ใช้แอตทริบิวต์ของคลาสและของออบเจกต์',
      },
      task: {
        chip: { en: 'Write · counting votes', th: 'เขียนเอง · นับโหวต' },
        look: 'blocks',
        goal: { en: 'Write Vote; count yes and all votes.', th: 'เขียน Vote นับโหวต yes และโหวตทั้งหมด' },
        steps: [
          { en: 'Follow the # notes in the editor.', th: 'ทำตามโน้ต # ในช่องเขียนโค้ด' },
          { en: 'Press [Run] and enter Y, N, Y, 0.', th: 'กด [รัน] แล้วป้อน Y, N, Y, 0' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'It shows \'2 3\'.', th: 'จอขึ้น \'2 3\'' },
        why: { en: 'You\'ll keep counts in class attributes.', th: 'จะได้เก็บตัวนับไว้ในแอตทริบิวต์ของคลาส' },
      },
      hint: {
        en: 'Both counters are shared, so write them in the class body and change them through the class name inside __init__, never through self.',
        th: 'ตัวนับทั้งสองใช้ร่วมกัน จึงเขียนไว้ในตัวคลาส และใน __init__ ให้แก้ผ่านชื่อคลาส ห้ามแก้ผ่าน self',
      },
      ask: {
        kind: 'code',
        mode: 'write',
        showHow: 'partial',
        starter: '# 1. class Vote: class attributes count and yes; __init__(self, choice) updates them\n\n# 2. Read votes until 0, make a Vote for each, then print yes and count\n',
        visibleCases: [{ id: 'case-1', input: ['Y', 'N', 'Y', '0'], expected: ['2 3'] }],
        skeleton: 'class Vote:\n    count = 0\n    yes = 0\n    def __init__(self, choice):\n        # change the shared counters through the class name\n        ___ += 1\n        if choice == \'Y\':\n            ___ += 1\n\nv = input()\nwhile v != \'0\':\n    Vote(v)\n    v = input()\nprint(___, ___)\n',
        skeletonTh: 'class Vote:\n    count = 0\n    yes = 0\n    def __init__(self, choice):\n        # แก้ตัวนับที่ใช้ร่วมกันผ่านชื่อคลาส\n        ___ += 1\n        if choice == \'Y\':\n            ___ += 1\n\nv = input()\nwhile v != \'0\':\n    Vote(v)\n    v = input()\nprint(___, ___)\n',
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      program: 'challenge',
      points: 5,
      source: {
        en: 'HKICO Heat Round 2021-2022 (Python), question 15: the code and the 5 choices as printed.',
        th: 'HKICO รอบแรก 2021-2022 (Python) ข้อ 15: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'Solve this challenge from a real HKICO paper. Look closely at which methods are called.\nWhat is the expected output?\nYou have: the code, 5 answers to pick from, and \'Hint 1\' below if you get stuck.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to solve a real exam question on class attributes and instance attributes.',
        th: 'ลองแก้โจทย์ท้าทายจากข้อสอบ HKICO จริงข้อนี้ ดูให้ดีว่าโค้ดเรียกเมธอดไหนบ้าง\nWhat is the expected output?\nผลลัพธ์ที่ได้คืออะไร\nสิ่งที่มีให้: โค้ด คำตอบให้เลือก 5 ข้อ และ \'คำใบ้ 1\' ด้านล่างถ้าติด\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การแก้ข้อสอบจริงเรื่องแอตทริบิวต์ของคลาสและของออบเจกต์',
      },
      task: {
        chip: { en: 'Challenge · a real HKICO question', th: 'ท้าทาย · ข้อสอบ HKICO จริง' },
        look: 'blocks',
        goal: { en: 'Real HKICO question: what does it print?', th: 'ข้อสอบ HKICO จริง: โค้ดพิมพ์อะไรออกมา' },
        steps: [
          { en: 'Find which methods the code really calls.', th: 'หาว่าโค้ดเรียกเมธอดไหนจริง ๆ บ้าง' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? [Hint 1] is free.', th: 'ติดอยู่ใช่ไหม เปิด [คำใบ้ 1] ได้ฟรี' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll solve a real exam question on class attributes.', th: 'จะได้แก้ข้อสอบจริงเรื่องแอตทริบิวต์ของคลาส' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          { id: 'a', text: { en: '1000', th: '1000' }, note: { en: 'dis prints self.ans, not self.fir.', th: 'dis พิมพ์ self.ans ไม่ใช่ self.fir' } },
          { id: 'b', text: { en: '2000', th: '2000' }, note: { en: 'dis prints self.ans, not self.sen.', th: 'dis พิมพ์ self.ans ไม่ใช่ self.sen' } },
          {
            id: 'c',
            text: { en: '3000', th: '3000' },
            note: {
              en: 'That needs obj.cal() to run before obj.dis(). Check which methods are really called.',
              th: 'แบบนั้นต้องเรียก obj.cal() ก่อน obj.dis() ลองดูว่าโค้ดเรียกเมธอดไหนจริง ๆ',
            },
          },
          {
            id: 'd',
            text: { en: '0', th: '0' },
            note: {
              en: '__init__ gives obj its own fir and sen, but only cal would give it its own ans, and cal is never called. So self.ans reads the class attribute ans = 0.',
              th: '__init__ ให้ obj มี fir และ sen ของตัวเอง แต่มีแค่ cal ที่จะให้ ans ของตัวเอง แต่ไม่มีบรรทัดไหนเรียก cal เลย self.ans จึงอ่านแอตทริบิวต์ของคลาส ans = 0',
            },
          },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
        ],
      },
    },
  ],
  hints: [
    {
      en: 'obj.dis() prints self.ans. Has any line given this object an ans of its own before that? If not, where does Python look next?',
      th: 'obj.dis() พิมพ์ self.ans มีบรรทัดไหนให้ ans ของตัวเองกับออบเจกต์นี้ก่อนหน้านั้นไหม ถ้าไม่มี Python ไปหาต่อที่ไหน',
      math: [{ en: 'obj.attr reads the object\'s own attribute first, then the class attribute', th: 'obj.attr อ่านแอตทริบิวต์ของออบเจกต์เองก่อน แล้วจึงอ่านแอตทริบิวต์ของคลาส' }],
    },
    {
      en: 'Step by step:',
      th: 'ทีละขั้น:',
      math: [
        { en: 'obj=Add(1000,2000): obj gets its own fir = 1000 and sen = 2000', th: 'obj=Add(1000,2000): obj ได้ fir = 1000 และ sen = 2000 ของตัวเอง' },
        { en: 'cal is never called, so obj has no ans of its own', th: 'ไม่มีบรรทัดไหนเรียก cal obj จึงไม่มี ans ของตัวเอง' },
        { en: 'obj.dis() prints self.ans → the class attribute ans = 0. Answer: D', th: 'obj.dis() พิมพ์ self.ans → แอตทริบิวต์ของคลาส ans = 0 ตอบข้อ D' },
      ],
    },
  ],
  recap: {
    en: 'A name written in the class body belongs to the class, and every object shares it. obj.x looks in the object first, then in the class. obj.x = v gives that one object its own x, which covers the class x. Class.x = v changes the shared value. To count with a shared counter, write Class.count += 1, because self.count += 1 gives one object its own count instead. A list in the class body is one list that everyone shares.',
    th: 'ชื่อที่เขียนไว้ในตัวคลาสเป็นของคลาส ทุกออบเจกต์ใช้ร่วมกัน obj.x จะหาในออบเจกต์ก่อน ถ้าไม่เจอค่อยไปดูที่คลาส obj.x = v ทำให้ออบเจกต์ตัวนั้นมี x เป็นของตัวเอง และ x นี้จะทับ x ของคลาสไว้ ส่วน Class.x = v เปลี่ยนค่าที่ทุกตัวใช้ร่วมกัน ถ้าจะนับรวมให้เขียน Class.count += 1 เพราะ self.count += 1 จะสร้าง count แยกให้ออบเจกต์ตัวนั้นตัวเดียว ลิสต์ในตัวคลาสมีลิสต์เดียวที่ทุกตัวใช้ร่วมกัน',
  },
  notePrompt: {
    en: 'Why does self.count += 1 not change the shared counter, while Tally.count += 1 does?',
    th: 'ทำไม self.count += 1 ไม่แก้ตัวนับที่ใช้ร่วมกัน แต่ Tally.count += 1 แก้',
  },
  trap: {
    line: 14,
    code: 'obj.dis()',
    habit: null,
    trap: { en: 'Thinking cal runs by itself and answering 3000.', th: 'คิดว่า cal ทำงานเองแล้วตอบ 3000' },
    rule: {
      en: 'A method runs only when it is called. An attribute the object never got is read from the class.',
      th: 'เมธอดทำงานก็ต่อเมื่อเราเรียก แอตทริบิวต์ที่ออบเจกต์ไม่เคยได้รับ Python จะไปอ่านจากคลาส',
    },
  },
};
