// HKICO PY2 L3: Tuples and sets (HKICO Python module 2, lists, tuples, dicts and sets; the Owner-approved
// module 2 plan). Our own HKICO-style steps with 5 cards (A-E), fix and write code steps, and the challenge on
// HKICO Final Round 2023-2024 (Python), question 2 with its code and 5 choices as printed.
// Recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/hkico-py2-l3.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoPy2L3: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-py2-l3',
  module: 'hkico-py-collections',
  order: 3,
  time: 20,
  language: 'python',
  title: { en: 'Tuples and sets', th: 'ทูเพิลและเซต' },
  story: {
    en: 'Some crates are sealed: a tuple cannot be changed once it is packed. The tally board is a set: it lists each kind of crate once.',
    th: 'ลังบางใบปิดผนึกไว้แล้ว เหมือนทูเพิล (tuple: ชุดค่าที่แก้ไม่ได้) ที่แพ็กแล้วเปลี่ยนไม่ได้ ส่วนกระดานนับของเป็นเซต (set: กลุ่มของที่ไม่ซ้ำกัน) กระดานนี้เขียนสินค้าแต่ละชนิดไว้แค่ครั้งเดียว',
  },
  steps: [
    {
      id: 'predict',
      phase: 'predict',
      program: 'predict',
      points: 0,
      prompt: {
        en: 'Have a guess, this one has no points. What is the output of the following code? Pick 1, then press \'Check\'.',
        th: 'ลองทายดูก่อน ข้อนี้ไม่คิดคะแนน\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '(2, 2, 2) (2, 2, 2)', th: '(2, 2, 2) (2, 2, 2)' },
            note: { en: '(2) is just the number 2 in brackets; only the comma makes a tuple.', th: '(2) เป็นแค่เลข 2 ในวงเล็บ ต้องมีเครื่องหมายจุลภาคจึงเป็นทูเพิล' },
          },
          { id: 'b', text: { en: '6 6', th: '6 6' }, note: { en: 'That treats (2,) like the number 2. Look at the comma: what kind of value is (2,)?', th: 'แบบนั้นคือคิดว่า (2,) เป็นเลข 2 ลองดูเครื่องหมายจุลภาค (2,) เป็นค่าชนิดไหน' } },
          {
            id: 'c',
            text: { en: '6 (6,)', th: '6 (6,)' },
            note: { en: '* on a tuple repeats its items; it does not multiply them.', th: '* กับทูเพิลคือการทำซ้ำสมาชิก ไม่ใช่การคูณสมาชิก' },
          },
          {
            id: 'd',
            text: { en: '6 (2, 2, 2)', th: '6 (2, 2, 2)' },
            note: {
              en: '(2) is the number 2, so t * 3 is 6. (2,) is a tuple with one item, so u * 3 repeats it 3 times.',
              th: '(2) คือเลข 2 ดังนั้น t * 3 ได้ 6 ส่วน (2,) เป็นทูเพิลที่มีสมาชิก 1 ตัว u * 3 จึงทำซ้ำ 3 ครั้ง',
            },
          },
          {
            id: 'e',
            text: { en: 'Error', th: 'Error' },
            note: { en: 'Both a number and a tuple can be used with * and a whole number.', th: 'ทั้งตัวเลขและทูเพิลใช้กับ * และจำนวนเต็มได้' },
          },
        ],
      },
    },
    {
      id: 'tally',
      phase: 'learn',
      program: 'tally',
      runner: 'tally',
      points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: { en: 'Write the set down after each line. Does a set ever hold the same item twice? On another run a set can print its items in a different order: only the items count.', th: 'เขียนเซตใหม่หลังแต่ละบรรทัด เซตเก็บสมาชิกซ้ำกันได้ไหม ถ้ารันใหม่ เซตอาจพิมพ์สมาชิกเรียงต่างไปจากเดิม ให้ดูแค่ว่ามีสมาชิกอะไรบ้าง' },
      ask: {
        kind: 'choice',
        mode: 'true',
        many: true,
        count: 2,
        options: [
          {
            id: 'a',
            text: { en: 'set(\'noon\') holds 4 items, one for each letter typed.', th: 'set(\'noon\') มีสมาชิก 4 ตัว ตามตัวอักษรที่พิมพ์' },
            note: { en: 'A set keeps no repeats: set(\'noon\') holds only \'n\' and \'o\'.', th: 'เซตไม่เก็บตัวซ้ำ set(\'noon\') จึงมีแค่ \'n\' และ \'o\'' },
          },
          {
            id: 'b',
            text: { en: 'add(\'on\') adds the text \'on\' as one item.', th: 'add(\'on\') เพิ่มข้อความ \'on\' เป็นสมาชิก 1 ตัว' },
            note: { en: 'add puts in one item, so s holds \'n\', \'o\' and \'on\'.', th: 'add ใส่สมาชิก 1 ตัว s จึงมี \'n\', \'o\' และ \'on\'' },
          },
          {
            id: 'c',
            text: { en: 'update([\'n\', \'x\']) makes the set 2 items bigger.', th: 'update([\'n\', \'x\']) ทำให้เซตมีสมาชิกเพิ่มขึ้น 2 ตัว' },
            note: { en: '\'n\' is already in the set, so only \'x\' is new: 3 items become 4.', th: '\'n\' อยู่ในเซตแล้ว จึงมีแค่ \'x\' ที่เป็นตัวใหม่ จาก 3 ตัวเป็น 4 ตัว' },
          },
          {
            id: 'd',
            text: { en: '\'x\' in s asks whether \'x\' is an item of s.', th: '\'x\' in s ถามว่า \'x\' เป็นสมาชิกของ s หรือไม่' },
            note: { en: 'update added \'x\', so \'x\' in s prints True.', th: 'update เพิ่ม \'x\' แล้ว \'x\' in s จึงพิมพ์ True' },
          },
        ],
      },
    },
    {
      id: 'compare',
      phase: 'practise',
      program: 'compare',
      points: 2,
      prompt: {
        en: 'What is the output of the following code? Pick 1, then press \'Check\'.',
        th: 'What is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Tuples compare like words in a dictionary: first items first, and only on a tie the next items.',
        th: 'ทูเพิลเปรียบเทียบกันแบบเรียงคำในพจนานุกรม ดูตัวแรกก่อน ถ้าเท่ากันจึงดูตัวถัดไป',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'True False True', th: 'True False True' },
            note: {
              en: 'Item by item from the left: 2 < 3 decides the first and 3 > 2 the third. A tuple and a list are never equal under ==.',
              th: 'เทียบทีละตัวจากซ้าย 2 < 3 ตัดสินข้อแรก และ 3 > 2 ตัดสินข้อที่สาม ส่วนทูเพิลกับลิสต์ไม่มีวันเท่ากันเมื่อใช้ ==',
            },
          },
          {
            id: 'b',
            text: { en: 'True True True', th: 'True True True' },
            note: { en: '(2,) is a tuple and [2] is a list. Re-check what == says when the kinds differ.', th: '(2,) เป็นทูเพิล และ [2] เป็นลิสต์ ลองตรวจอีกทีว่า == ตอบอะไรเมื่อชนิดต่างกัน' },
          },
          {
            id: 'c',
            text: { en: 'True False False', th: 'True False False' },
            note: {
              en: 'That compares the sums. Tuples compare item by item from the left: re-check the third comparison.',
              th: 'นั่นคือการเทียบผลบวก แต่ทูเพิลเทียบทีละตัวจากซ้าย ลองตรวจการเปรียบเทียบที่สามอีกที',
            },
          },
          {
            id: 'd',
            text: { en: 'Error', th: 'Error' },
            note: {
              en: '== between a tuple and a list is allowed; only an order test such as < between them is not.',
              th: 'ใช้ == ระหว่างทูเพิลกับลิสต์ได้ มีแค่การเทียบมากน้อย เช่น < ระหว่างทั้งสองที่ใช้ไม่ได้',
            },
          },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
        ],
      },
    },
    {
      id: 'sealed',
      phase: 'practise',
      program: 'sealed',
      points: 2,
      prompt: {
        en: 'The crate is sealed. What is the output of the following code? Pick 1, then press \'Check\'.',
        th: 'ลังนี้ปิดผนึกไว้แล้ว\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: { en: 'Can a tuple be changed after it is made?', th: 'ทูเพิลเปลี่ยนได้ไหมหลังจากสร้างแล้ว' },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '(9, 6, 7)', th: '(9, 6, 7)' },
            note: { en: 'A list would allow that. Is t a list or a tuple? Re-check what a tuple allows.', th: 'ถ้าเป็นลิสต์จะทำแบบนั้นได้ แต่ t เป็นลิสต์หรือทูเพิล ลองตรวจอีกทีว่าทูเพิลทำอะไรได้บ้าง' },
          },
          {
            id: 'b',
            text: { en: '(5, 6, 7)', th: '(5, 6, 7)' },
            note: {
              en: 'Python never skips a line it cannot do. Think about what happens at t[0] = 9.',
              th: 'Python ไม่ข้ามบรรทัดที่ทำไม่ได้ ลองคิดว่าเกิดอะไรขึ้นที่ t[0] = 9',
            },
          },
          {
            id: 'c',
            text: { en: 'Error', th: 'Error' },
            note: { en: 'A tuple cannot be changed: t[0] = 9 stops with TypeError, before print.', th: 'ทูเพิลเปลี่ยนไม่ได้ t[0] = 9 จึงหยุดพร้อม TypeError ก่อนถึง print' },
          },
          {
            id: 'd',
            text: { en: '[9, 6, 7]', th: '[9, 6, 7]' },
            note: { en: 'A tuple stays a tuple; it never turns into a list by itself.', th: 'ทูเพิลยังคงเป็นทูเพิล ไม่กลายเป็นลิสต์เอง' },
          },
          {
            id: 'e',
            text: { en: '(9, 5, 6, 7)', th: '(9, 5, 6, 7)' },
            note: {
              en: 't[0] = 9 would replace, not add in front. Re-check whether a tuple lets you do that.',
              th: 't[0] = 9 เป็นการแทนที่ ไม่ใช่การเพิ่มข้างหน้า ลองตรวจอีกทีว่าทูเพิลยอมให้ทำแบบนั้นไหม',
            },
          },
        ],
      },
    },
    {
      id: 'fix',
      phase: 'fix',
      points: 5,
      prompt: {
        en: 'The Dock counts kinds of crates. Read one line of crate names. Print how many different names there are, and whether oar is one of them (True or False).\nIn the example we enter oar net oar, so the screen should show 2 True.\nPress \'Run\' first, fix the bugs, then press \'Check\'. Careful: there is more than one bug.',
        th: 'ท่าเรือนับชนิดของลัง รับข้อความ 1 บรรทัดที่มีชื่อลัง แล้วพิมพ์จำนวนชื่อที่ไม่ซ้ำกัน และ oar เป็นหนึ่งในชื่อเหล่านั้นหรือไม่ (True หรือ False)\nในตัวอย่าง ป้อน oar net oar จอจึงควรขึ้น 2 True\n{learner} กด \'รัน\' ดูก่อน แก้บั๊กให้ถูก แล้วกด \'ตรวจคำตอบ\' ระวังนะ บั๊กมีมากกว่า 1 ที่',
      },
      hint: {
        en: 'Press \'Run\' with oar net oar and read the error: line 2 tries to put the whole list into a set as one item. Which count leaves out the repeats?',
        th: 'กด \'รัน\' ด้วย oar net oar แล้วอ่านข้อผิดพลาด บรรทัด 2 พยายามใส่ทั้งลิสต์ลงในเซตเป็นสมาชิกตัวเดียว ต้องนับจากอะไรจึงไม่นับตัวซ้ำ',
      },
      ask: {
        kind: 'code',
        mode: 'fix',
        showHow: 'partial',
        starter: 'w = input().split()\ns = {w}\nprint(len(w), \'oar\' in s)\n',
        visibleCases: [{ id: 'case-1', input: ['oar net oar'], expected: ['2 True'] }],
        skeleton: 'w = input().split()\n# a set of the words: each different word once\ns = ___(w)\n# count the set, not the list\nprint(len(___), \'oar\' in s)\n',
        skeletonTh: 'w = input().split()\n# เซตของคำ: แต่ละคำที่ไม่ซ้ำมีครั้งเดียว\ns = ___(w)\n# นับเซต ไม่ใช่ลิสต์\nprint(len(___), \'oar\' in s)\n',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 5,
      prompt: {
        en: 'Write a program. Read one line of crate names. Print the different names as a list in A-Z order, then how many names were repeats (the number of names typed minus the number of different names).\nIn the example we enter net oar net box, so the screen should show [\'box\', \'net\', \'oar\'] 1.\nPress \'Run\' to try it, then press \'Check\'.',
        th: '{learner} ช่วยเขียนโปรแกรม รับข้อความ 1 บรรทัดที่มีชื่อลัง แล้วพิมพ์ชื่อที่ไม่ซ้ำกันเป็นลิสต์เรียงตาม A-Z และจำนวนชื่อที่ซ้ำ (จำนวนชื่อที่ป้อนลบจำนวนชื่อที่ไม่ซ้ำ)\nในตัวอย่าง ป้อน net oar net box จอควรขึ้น [\'box\', \'net\', \'oar\'] 1\nกด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'set() drops the repeats, and sorted() turns the set into a list in order.',
        th: 'set() ตัดตัวซ้ำทิ้ง และ sorted() เปลี่ยนเซตเป็นลิสต์ที่เรียงแล้ว',
        math: [{ en: 'repeats = names typed − different names', th: 'จำนวนที่ซ้ำ = จำนวนชื่อที่ป้อน − จำนวนชื่อที่ไม่ซ้ำ' }],
      },
      ask: {
        kind: 'code',
        mode: 'write',
        starter: '# 1. Read the names\n\n# 2. The different names, in A-Z order\n\n# 3. Print that list and how many names were repeats\n',
        visibleCases: [{ id: 'case-1', input: ['net oar net box'], expected: ['[\'box\', \'net\', \'oar\'] 1'] }],
        skeleton: '# 1. Read the names\nw = input().split()\n# 2. Different names, in A-Z order\ns = sorted(___(w))\n# 3. The list, and how many were repeats\nprint(s, len(w) - ___)\n',
        skeletonTh: '# 1. รับชื่อทั้งหมด\nw = input().split()\n# 2. ชื่อที่ไม่ซ้ำ เรียงตาม A-Z\ns = sorted(___(w))\n# 3. ลิสต์นั้น และจำนวนชื่อที่ซ้ำ\nprint(s, len(w) - ___)\n',
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      program: 'challenge',
      points: 5,
      source: {
        en: 'HKICO Final Round 2023-2024 (Python), question 2: the code and the 5 choices as printed. The paper asks for a possible output: a set prints its items in an order Python chooses.',
        th: 'HKICO รอบชิงชนะเลิศ 2023-2024 (Python) ข้อ 2: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ ข้อสอบถามผลลัพธ์ที่เป็นไปได้ เซตพิมพ์สมาชิกตามลำดับที่ Python เลือก',
      },
      prompt: {
        en: 'Challenge from a real HKICO paper! A set can print its items in any order. Which of the following is the possible output of the program below? Pick 1, then press \'Check\'. Stuck? Open \'Hint 1\' below.',
        th: 'โจทย์ท้าทายจากข้อสอบ HKICO จริง! เซตพิมพ์สมาชิกออกมาในลำดับใดก็ได้\nWhich of the following is the possible output of the program below?\nข้อใดเป็นผลลัพธ์ที่โปรแกรมนี้พิมพ์ออกมาได้\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '{‘a’, ‘c’, ‘c’, ‘p’, ‘q’, ‘s’, ‘a’, ‘n’}', th: '{‘a’, ‘c’, ‘c’, ‘p’, ‘q’, ‘s’, ‘a’, ‘n’}' },
            note: {
              en: 'add puts in what it is given as one item; it does not split text into letters. A set also never shows the same item twice.',
              th: 'add ใส่สิ่งที่ได้รับเป็นสมาชิกตัวเดียว ไม่แยกข้อความเป็นตัวอักษร และเซตไม่แสดงสมาชิกซ้ำกัน',
            },
          },
          {
            id: 'b',
            text: { en: '{‘abc’, ‘p’, ‘q’, ‘san’}', th: '{‘abc’, ‘p’, ‘q’, ‘san’}' },
            note: {
              en: 'set(text) makes one item for each letter, not one item for the whole text. Re-check the first line.',
              th: 'set(ข้อความ) สร้างสมาชิก 1 ตัวต่อ 1 ตัวอักษร ไม่ใช่สมาชิกตัวเดียวทั้งข้อความ ลองตรวจบรรทัดแรกอีกที',
            },
          },
          {
            id: 'c',
            text: { en: '{‘a’, ‘b’, ‘c’, ‘p’, ‘q’, ‘san’}', th: '{‘a’, ‘b’, ‘c’, ‘p’, ‘q’, ‘san’}' },
            note: {
              en: 'set(\'abc\') gives \'a\', \'b\', \'c\'; add puts in \'san\'; update puts in \'p\' and \'q\'. Six items, in an order Python chooses.',
              th: 'set(\'abc\') ได้ \'a\', \'b\', \'c\' แล้ว add ใส่ \'san\' และ update ใส่ \'p\' กับ \'q\' รวม 6 ตัว เรียงตามลำดับที่ Python เลือก',
            },
          },
          {
            id: 'd',
            text: { en: '{‘a’, ‘b’, ‘c’, [‘p’, ‘q’], ‘san}', th: '{‘a’, ‘b’, ‘c’, [‘p’, ‘q’], ‘san}' },
            note: {
              en: 'update puts in each item it is given, one by one; a list can never be an item of a set. (This card is also missing a quote, as printed.)',
              th: 'update ใส่สมาชิกแต่ละตัวที่ได้รับทีละตัว และลิสต์เป็นสมาชิกของเซตไม่ได้ (ข้อนี้ในข้อสอบยังขาดเครื่องหมายคำพูดด้วย)',
            },
          },
          {
            id: 'e',
            text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' },
            note: {
              en: 'One of the cards above is a possible output: a set prints its items in an order Python chooses, which can change from run to run.',
              th: 'ข้อข้างบนข้อหนึ่งเป็นผลลัพธ์ที่เป็นไปได้ เซตพิมพ์สมาชิกตามลำดับที่ Python เลือก และลำดับนี้อาจเปลี่ยนไปในแต่ละครั้งที่รัน',
            },
          },
        ],
      },
    },
  ],
  hints: [
    {
      en: 'set(text) makes one item per letter. add puts in one item; update puts in each item of what it is given.',
      th: 'set(ข้อความ) สร้างสมาชิก 1 ตัวต่อ 1 ตัวอักษร add ใส่สมาชิก 1 ตัว ส่วน update ใส่สมาชิกทุกตัวของสิ่งที่ได้รับ',
      math: [{ en: 'a set holds each item once, in no fixed order', th: 'เซตเก็บสมาชิกแต่ละตัวครั้งเดียว และไม่มีลำดับตายตัว' }],
    },
    {
      en: 'Line by line:',
      th: 'ทีละบรรทัด:',
      math: [
        { en: 'set(\'abc\') holds \'a\', \'b\', \'c\'', th: 'set(\'abc\') มี \'a\', \'b\', \'c\'' },
        { en: 'add(\'san\') adds \'san\' as one item', th: 'add(\'san\') เพิ่ม \'san\' เป็นสมาชิก 1 ตัว' },
        { en: 'update adds \'p\' and \'q\': 6 items in all', th: 'update เพิ่ม \'p\' และ \'q\' รวมเป็น 6 ตัว' },
        { en: 'only card C has those 6 items. Answer: C', th: 'มีแค่ข้อ C ที่มีสมาชิก 6 ตัวนี้ ตอบข้อ C' },
      ],
    },
  ],
  recap: {
    en: 'A tuple is like a list that can never change. If you try to put a new value in one place, you get a TypeError. The comma is what makes a tuple, so (2,) is a tuple but (2) is just 2. Tuples are compared one item at a time from the left. A set keeps each item only once, in no fixed order. set(text) splits the text into letters, add(x) adds one item, and update adds every item you give it.',
    th: 'ทูเพิลเหมือนลิสต์ที่แก้ไม่ได้เลย ถ้าลองใส่ค่าใหม่ลงตำแหน่งไหนจะเจอ TypeError สิ่งที่ทำให้เป็นทูเพิลคือเครื่องหมายจุลภาค (2,) จึงเป็นทูเพิล แต่ (2) เป็นแค่เลข 2 ทูเพิลเทียบกันทีละตัวจากซ้าย ส่วนเซตเก็บสมาชิกแต่ละตัวแค่ครั้งเดียว และไม่มีลำดับที่แน่นอน set(ข้อความ) แยกข้อความออกเป็นตัวอักษร add(x) เพิ่มสมาชิก 1 ตัว และ update เพิ่มสมาชิกทุกตัวที่ใส่ให้',
  },
  notePrompt: { en: 'What is the difference between add and update on a set?', th: 'add กับ update ของเซตต่างกันอย่างไร' },
  trap: {
    line: 2,
    code: 'z.add(\'san\')',
    habit: null,
    trap: { en: 'Splitting \'san\' into letters, as set(\'abc\') did.', th: 'แยก \'san\' เป็นตัวอักษร เหมือนที่ set(\'abc\') ทำ' },
    rule: {
      en: 'set(text) splits text into letters, but add(text) adds the whole text as one item.',
      th: 'set(ข้อความ) แยกข้อความเป็นตัวอักษร แต่ add(ข้อความ) เพิ่มข้อความทั้งหมดเป็นสมาชิก 1 ตัว',
    },
  },
};
