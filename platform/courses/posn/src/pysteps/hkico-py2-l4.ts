// HKICO PY2 L4: Dictionaries (HKICO Python module 2, lists, tuples, dicts and sets; the Owner-approved
// module 2 plan). Our own HKICO-style steps with 5 cards (A-E), fix and write code steps, and the challenge on
// HKICO Final Round 2024-2025 (Python), question 20 with its code and 5 choices as printed.
// Recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/hkico-py2-l4.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoPy2L4: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-py2-l4',
  module: 'hkico-py-collections',
  order: 4,
  time: 20,
  language: 'python',
  title: { en: 'Dictionaries', th: 'ดิกชันนารี' },
  story: {
    en: 'Pong gives every crate a label: the label is the key and the number of crates is the value. One label, one value.',
    th: 'ป๋องติดป้ายให้ลังทุกใบ ป้ายคือคีย์ (key: ชื่อที่ใช้หาค่า) และจำนวนลังคือค่า ป้ายหนึ่งมีค่าเดียว',
  },
  steps: [
    {
      id: 'predict',
      phase: 'predict',
      program: 'predict',
      points: 0,
      prompt: {
        en: 'Read the code and guess what it prints. This one has no points.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if your guess was right.\nYou\'ll learn: how much you already know about dictionaries.',
        th: 'อ่านโค้ด แล้วลองทายว่าจอจะพิมพ์อะไร ข้อนี้ไม่คิดคะแนน\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าทายถูกไหม\nสิ่งที่จะได้เรียนรู้: ตัวเองรู้เรื่องดิกชันนารีมากแค่ไหนแล้ว',
      },
      task: {
        chip: { en: 'Guess · dictionaries', th: 'ลองทาย · ดิกชันนารี' },
        look: 'blocks',
        goal: { en: 'What does this code print? Have a guess.', th: 'โค้ดนี้พิมพ์อะไร ลองทายดู' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'You picked 1 card and pressed [Check].', th: 'เลือก 1 ข้อและกด [ตรวจคำตอบ] แล้ว' },
        why: { en: 'You\'ll find out what you already know about dictionaries.', th: 'จะได้รู้ว่าตอนนี้รู้เรื่องดิกชันนารีแค่ไหนแล้ว' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '{\'a\': 5, \'b\': 2, \'c\': 3} 3', th: '{\'a\': 5, \'b\': 2, \'c\': 3} 3' },
            note: {
              en: 'd[\'a\'] = 5 replaces the value of the key \'a\'; d[\'c\'] = 3 adds a new key. 3 keys.',
              th: 'd[\'a\'] = 5 แทนที่ค่าของคีย์ \'a\' ส่วน d[\'c\'] = 3 เพิ่มคีย์ใหม่ รวม 3 คีย์',
            },
          },
          {
            id: 'b',
            text: { en: '{\'a\': 1, \'b\': 2, \'a\': 5, \'c\': 3} 4', th: '{\'a\': 1, \'b\': 2, \'a\': 5, \'c\': 3} 4' },
            note: { en: 'Can a dictionary hold the same key twice? Re-check what d[\'a\'] = 5 does to a key that is already there.', th: 'ดิกชันนารี (dictionary: ชุดของคู่คีย์กับค่า) มีคีย์เดียวกัน 2 ครั้งได้ไหม ลองตรวจอีกทีว่า d[\'a\'] = 5 ทำอะไรกับคีย์ที่มีอยู่แล้ว' },
          },
          {
            id: 'c',
            text: { en: '{\'a\': 1, \'b\': 2, \'c\': 3} 3', th: '{\'a\': 1, \'b\': 2, \'c\': 3} 3' },
            note: { en: 'That skips a line. Re-check what d[\'a\'] = 5 does.', th: 'แบบนั้นข้ามไปหนึ่งบรรทัด ลองตรวจอีกทีว่า d[\'a\'] = 5 ทำอะไร' },
          },
          {
            id: 'd',
            text: { en: '{\'c\': 3, \'a\': 5, \'b\': 2} 3', th: '{\'c\': 3, \'a\': 5, \'b\': 2} 3' },
            note: { en: 'A dictionary keeps its keys in the order they were first added. Re-check which key came in first.', th: 'ดิกชันนารีเก็บคีย์ตามลำดับที่เพิ่มครั้งแรก ลองตรวจอีกทีว่าคีย์ไหนมาก่อน' },
          },
          {
            id: 'e',
            text: { en: 'Error', th: 'Error' },
            note: {
              en: 'Giving a value to a new key adds it. Reading a missing key, such as d["z"], is what stops with KeyError.',
              th: 'การให้ค่ากับคีย์ใหม่คือการเพิ่มคีย์ ส่วนการอ่านคีย์ที่ไม่มีอยู่ เช่น d["z"] จึงจะหยุดพร้อม KeyError',
            },
          },
        ],
      },
    },
    {
      id: 'lookup',
      phase: 'learn',
      program: 'lookup',
      runner: 'lookup',
      points: 2,
      prompt: {
        en: 'Press \'Next line\' until the program finishes. Then tick the 2 true sentences.\nYou have: the program, its boxes, and 4 sentences.\nDone when: 2 sentences are ticked.\nCheck: press \'Check\' to see if both are right.\nYou\'ll learn: to follow code with dictionaries one line at a time.',
        th: 'กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ แล้วติ๊ก 2 ข้อที่ถูก\nสิ่งที่มีให้: โปรแกรม กล่องเก็บค่า และประโยค 4 ข้อ\nเสร็จเมื่อ: ติ๊กครบ 2 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกทั้ง 2 ข้อไหม\nสิ่งที่จะได้เรียนรู้: การไล่ดูโค้ดเรื่องดิกชันนารีทีละบรรทัด',
      },
      task: {
        chip: { en: 'Learn · looking up keys', th: 'เรียนรู้ · ค้นหาคีย์' },
        look: 'next',
        goal: { en: 'Which 2 sentences are true for this program?', th: 'ประโยค 2 ข้อไหนที่ถูกกับโปรแกรมนี้' },
        steps: [
          { en: 'Press [Next line] until the end.', th: 'กด [บรรทัดถัดไป] จนจบ' },
          { en: 'Watch d in its box.', th: 'ดูค่า d ในกล่อง' },
          { en: 'Tick 2, then press [Check].', th: 'ติ๊ก 2 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your 2 ticks match what the program did.', th: '2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำ' },
        why: { en: 'You\'ll follow in, get() and sorted() on a dictionary.', th: 'จะได้ไล่ดู in, get() และ sorted() กับดิกชันนารี' },
      },
      hint: {
        en: 'A dictionary is looked up by its keys. For each line, ask: is it about the keys or the values?',
        th: 'ดิกชันนารีค้นหาด้วยคีย์ ในแต่ละบรรทัดให้ถามว่า บรรทัดนี้ใช้คีย์หรือค่า',
      },
      ask: {
        kind: 'choice',
        mode: 'true',
        many: true,
        count: 2,
        options: [
          {
            id: 'a',
            text: { en: 'in looks at the keys, so 5 in d is False.', th: 'in ดูที่คีย์ ดังนั้น 5 in d จึงเป็น False' },
            note: { en: '5 is a value, not a key.', th: '5 เป็นค่า ไม่ใช่คีย์' },
          },
          {
            id: 'b',
            text: {
              en: 'get(\'oar\', 0) gives 0 because \'oar\' is not a key; d[\'oar\'] would stop with KeyError.',
              th: 'get(\'oar\', 0) ได้ 0 เพราะ \'oar\' ไม่ใช่คีย์ ถ้าใช้ d[\'oar\'] จะหยุดพร้อม KeyError',
            },
            note: { en: 'get gives the default instead of an error when the key is missing.', th: 'get ให้ค่าที่กำหนดไว้แทนข้อผิดพลาด เมื่อไม่มีคีย์นั้น' },
          },
          {
            id: 'c',
            text: { en: 'sorted(d) sorts the values.', th: 'sorted(d) เรียงค่า' },
            note: {
              en: 'sorted(d) gives the keys in order: [\'net\', \'rope\']. The values need sorted(d.values()).',
              th: 'sorted(d) ให้คีย์ที่เรียงแล้ว: [\'net\', \'rope\'] ถ้าจะเรียงค่าต้องใช้ sorted(d.values())',
            },
          },
          {
            id: 'd',
            text: { en: 'get(\'oar\', 0) adds \'oar\' to the dictionary.', th: 'get(\'oar\', 0) เพิ่ม \'oar\' ลงในดิกชันนารี' },
            note: { en: 'get only reads: d still has 2 keys.', th: 'get แค่อ่าน d จึงยังมี 2 คีย์' },
          },
        ],
      },
    },
    {
      id: 'comprehension',
      phase: 'practise',
      program: 'comprehension',
      points: 2,
      prompt: {
        en: 'Work out what the code prints.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses dictionaries.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้ดิกชันนารี',
      },
      task: {
        chip: { en: 'Practise · building a dictionary', th: 'ฝึก · สร้างดิกชันนารี' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'Try each i: 0, 1, 2, 3, 4.', th: 'ลองทีละค่า i: 0, 1, 2, 3, 4' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll see how a for loop builds a dictionary.', th: 'จะได้เห็นว่าลูป for สร้างดิกชันนารียังไง' },
      },
      hint: {
        en: 'Write the key: value pair for each i that range(5) gives.',
        th: 'เขียนคู่ คีย์: ค่า ของ i แต่ละตัวที่ range(5) ให้',
        math: [{ en: 'i % 3 is the remainder of i ÷ 3', th: 'i % 3 คือเศษของ i ÷ 3' }],
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '{0: 0, 1: 1, 2: 2, 3: 0, 4: 1, 5: 2}', th: '{0: 0, 1: 1, 2: 2, 3: 0, 4: 1, 5: 2}' },
            note: { en: 'Re-check where range(5) stops: does it include 5?', th: 'ลองตรวจอีกทีว่า range(5) หยุดตรงไหน รวม 5 ด้วยไหม' },
          },
          {
            id: 'b',
            text: { en: '{0: 0, 1: 1, 2: 2, 3: 0, 4: 1}', th: '{0: 0, 1: 1, 2: 2, 3: 0, 4: 1}' },
            note: { en: 'Each i from 0 to 4 becomes a key, with i % 3 as its value.', th: 'i แต่ละตัวตั้งแต่ 0 ถึง 4 เป็นคีย์ และมี i % 3 เป็นค่า' },
          },
          {
            id: 'c',
            text: { en: '{0: 0, 1: 1, 2: 2}', th: '{0: 0, 1: 1, 2: 2}' },
            note: {
              en: 'That is {i % 3: i % 3 ...}. Values may repeat; only keys must differ. Look at the code again: which part is the key?',
              th: 'นั่นคือ {i % 3: i % 3 ...} ค่าซ้ำกันได้ มีแค่คีย์ที่ต้องไม่ซ้ำ ลองดูโค้ดอีกทีว่าส่วนไหนเป็นคีย์',
            },
          },
          {
            id: 'd',
            text: { en: '{0: 3, 1: 4, 2: 2}', th: '{0: 3, 1: 4, 2: 2}' },
            note: {
              en: 'That is {i % 3: i ...}, with key and value swapped: a repeated key keeps only its last value.',
              th: 'นั่นคือ {i % 3: i ...} ที่สลับคีย์กับค่า คีย์ที่ซ้ำจะเก็บแค่ค่าสุดท้าย',
            },
          },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
        ],
      },
    },
    {
      id: 'twice',
      phase: 'practise',
      program: 'twice',
      points: 2,
      prompt: {
        en: 'Work out what the code prints. One key is typed twice.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses dictionaries.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา มีคีย์หนึ่งพิมพ์ซ้ำ 2 ครั้ง\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้ดิกชันนารี',
      },
      task: {
        chip: { en: 'Practise · a key typed twice', th: 'ฝึก · คีย์ที่พิมพ์ซ้ำ' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'One key is typed twice.', th: 'มีคีย์หนึ่งพิมพ์ซ้ำ 2 ครั้ง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll see which value a repeated key keeps.', th: 'จะได้เห็นว่าคีย์ที่ซ้ำเก็บค่าไหนไว้' },
      },
      hint: { en: 'A key appears only once in a dictionary. Which value does \'x\' end up with?', th: 'ในดิกชันนารีคีย์มีได้ครั้งเดียว สุดท้าย \'x\' มีค่าเท่าไร' },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '3 1 6', th: '3 1 6' },
            note: { en: 'That counts \'x\' twice and keeps its first value. Can a key appear twice? Re-check which value stays.', th: 'แบบนั้นนับ \'x\' 2 ครั้งและใช้ค่าแรก คีย์ซ้ำได้ไหม ลองตรวจอีกทีว่าดิกชันนารีเก็บค่าไหนไว้' },
          },
          { id: 'b', text: { en: '2 1 3', th: '2 1 3' }, note: { en: 'That keeps the first \'x\'. Re-check which of the two \'x\' values the dictionary keeps.', th: 'แบบนั้นเก็บ \'x\' ตัวแรกไว้ ลองตรวจอีกทีว่าดิกชันนารีเก็บค่าของ \'x\' ตัวไหน' } },
          {
            id: 'c',
            text: { en: '2 3 5', th: '2 3 5' },
            note: {
              en: 'The second \'x\' replaces the first, so d is {\'x\': 3, \'y\': 2}: 2 keys, d[\'x\'] is 3, and the values add up to 5.',
              th: '\'x\' ตัวที่สองแทนที่ตัวแรก d จึงเป็น {\'x\': 3, \'y\': 2} มี 2 คีย์ d[\'x\'] เป็น 3 และค่ารวมกันได้ 5',
            },
          },
          { id: 'd', text: { en: '3 3 6', th: '3 3 6' }, note: { en: 'That counts \'x\' twice. Re-check how many different keys d has.', th: 'แบบนั้นนับ \'x\' 2 ครั้ง ลองตรวจอีกทีว่า d มีคีย์ที่ไม่ซ้ำกันกี่ตัว' } },
          {
            id: 'e',
            text: { en: 'Error', th: 'Error' },
            note: { en: 'Typing a key twice is allowed in a dictionary. Re-check which value stays.', th: 'พิมพ์คีย์ซ้ำในดิกชันนารีได้ ลองตรวจอีกทีว่าดิกชันนารีเก็บค่าไหนไว้' },
          },
        ],
      },
    },
    {
      id: 'fix',
      phase: 'fix',
      points: 5,
      prompt: {
        en: 'Fix the program. It should do this: read one line of crate names. Print a dictionary from each different name to how many times it appears, with the names in A-Z order.\nYou have: a program that tries to do this but has more than one bug.\nDone when: you enter oar net oar and the screen shows {\'net\': 1, \'oar\': 2}.\nCheck: press \'Run\' first to see what goes wrong. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to find and fix bugs in code that uses dictionaries.',
        th: '{learner} ช่วยแก้โปรแกรมให้ทำงานแบบนี้: รับข้อความ 1 บรรทัดที่มีชื่อลัง แล้วพิมพ์ดิกชันนารีที่จับคู่ชื่อแต่ละชื่อกับจำนวนครั้งที่ชื่อนั้นปรากฏ โดยเรียงชื่อตาม A-Z\nสิ่งที่มีให้: โปรแกรมที่พยายามทำงานนี้ แต่มีบั๊ก (จุดที่เขียนผิด) มากกว่า 1 ที่\nเสร็จเมื่อ: ป้อน oar net oar แล้วจอขึ้น {\'net\': 1, \'oar\': 2}\nตรวจ: กด \'รัน\' ดูก่อนว่าผิดตรงไหน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การหาและแก้บั๊กในโค้ดที่ใช้ดิกชันนารี',
      },
      task: {
        chip: { en: 'Fix · count the crates', th: 'แก้บั๊ก · นับลัง' },
        look: 'blocks',
        goal: { en: 'Print each name with its count, A-Z.', th: 'พิมพ์แต่ละชื่อกับจำนวนครั้ง เรียง A-Z' },
        steps: [
          { en: 'Press [Run] and enter \'oar net oar\'.', th: 'กด [รัน] แล้วป้อน \'oar net oar\'' },
          { en: 'Find and fix every bug.', th: 'หาและแก้บั๊กให้ครบทุกจุด' },
          { en: 'Press [Run] again, then [Check].', th: 'กด [รัน] อีกครั้ง แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'It shows net: 1 and oar: 2.', th: 'จอขึ้น net: 1 และ oar: 2' },
        why: { en: 'You\'ll fix code that counts with a dictionary.', th: 'จะได้แก้โค้ดที่ใช้ดิกชันนารีนับของ' },
      },
      hint: {
        en: 'Press \'Run\' with oar net oar: the screen shows {2: \'oar\', 1: \'net\'}. Which side of the : is the key? And in which order are the names taken?',
        th: 'กด \'รัน\' ด้วย oar net oar จอขึ้น {2: \'oar\', 1: \'net\'} ฝั่งไหนของ : คือคีย์ และโค้ดหยิบชื่อมาตามลำดับไหน',
      },
      ask: {
        kind: 'code',
        mode: 'fix',
        starter: 'w = input().split()\nd = {w.count(k): k for k in w}\nprint(d)\n',
        visibleCases: [{ id: 'case-1', input: ['oar net oar'], expected: ['{\'net\': 1, \'oar\': 2}'] }],
        skeleton: 'w = input().split()\n# key: value -> name: how many times it appears; names in A-Z order\nd = {___: w.count(k) for k in ___(w)}\nprint(d)\n',
        skeletonTh: 'w = input().split()\n# คีย์: ค่า -> ชื่อ: จำนวนครั้งที่ปรากฏ; เรียงชื่อตาม A-Z\nd = {___: w.count(k) for k in ___(w)}\nprint(d)\n',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 5,
      prompt: {
        en: 'Write a program. Read two lines: a line of crate names, then one name to look up. Make a dictionary of counts, then print how many crates have that name (0 if none: use get) and the different names in A-Z order.\nYou have: an editor with lines that start with #. They list the steps (these are notes, not code that runs).\nDone when: you enter oar net oar and then oar, and the screen shows 2 [\'net\', \'oar\'].\nCheck: press \'Run\' to try the example. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to write a program that uses dictionaries.',
        th: '{learner} ช่วยเขียนโปรแกรม รับข้อความ 2 บรรทัด: บรรทัดแรกเป็นชื่อลังหลายชื่อ บรรทัดที่สองเป็นชื่อที่ต้องการค้นหา สร้างดิกชันนารีของจำนวน แล้วพิมพ์จำนวนลังที่มีชื่อนั้น (ถ้าไม่มีให้เป็น 0 โดยใช้ get) และชื่อที่ไม่ซ้ำกันเรียงตาม A-Z\nสิ่งที่มีให้: ช่องเขียนโค้ดที่มีบรรทัดขึ้นต้นด้วย # บอกขั้นตอนไว้ให้ (บรรทัดพวกนี้เป็นโน้ต ไม่ทำงาน)\nเสร็จเมื่อ: ป้อน oar net oar แล้วป้อน oar ครบแล้ว จอขึ้น 2 [\'net\', \'oar\']\nตรวจ: กด \'รัน\' ลองกับตัวอย่างก่อน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การเขียนโปรแกรมที่ใช้ดิกชันนารี',
      },
      task: {
        chip: { en: 'Write · look up a count', th: 'เขียนเอง · ค้นหาจำนวน' },
        look: 'blocks',
        goal: { en: 'Count the names, then look one up.', th: 'นับชื่อ แล้วค้นหาชื่อหนึ่ง' },
        steps: [
          { en: 'Follow the # notes in the editor.', th: 'ทำตามโน้ต # ในช่องเขียนโค้ด' },
          { en: 'Press [Run], enter \'oar net oar\' then \'oar\'.', th: 'กด [รัน] ป้อน \'oar net oar\' แล้วป้อน \'oar\'' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'It shows 2, then the list net, oar.', th: 'จอขึ้น 2 แล้วลิสต์ net, oar' },
        why: { en: 'You\'ll count with a dictionary and use get() safely.', th: 'จะได้นับด้วยดิกชันนารี และใช้ get() อย่างปลอดภัย' },
      },
      hint: {
        en: 'get(key, 0) gives 0 instead of an error when the key is missing. sorted() on a dictionary uses its keys.',
        th: 'get(คีย์, 0) ให้ 0 แทนข้อผิดพลาดเมื่อไม่มีคีย์นั้น และ sorted() กับดิกชันนารีจะใช้คีย์',
      },
      ask: {
        kind: 'code',
        mode: 'write',
        showHow: 'partial',
        starter: '# 1. Read the names and the name to look up\n\n# 2. A dictionary of counts\n\n# 3. Print the count (0 if missing) and the names in A-Z order\n',
        visibleCases: [{ id: 'case-1', input: ['oar net oar', 'oar'], expected: ['2 [\'net\', \'oar\']'] }],
        skeleton: '# 1. Read the names and the name to look up\nw = input().split()\nq = input()\n# 2. A dictionary of counts\nd = {k: w.count(k) for k in w}\n# 3. The count (0 if missing) and the names in A-Z order\nprint(d.___(q, ___), sorted(___))\n',
        skeletonTh: '# 1. รับชื่อทั้งหมด และชื่อที่ต้องการค้นหา\nw = input().split()\nq = input()\n# 2. ดิกชันนารีของจำนวน\nd = {k: w.count(k) for k in w}\n# 3. จำนวน (0 ถ้าไม่มี) และชื่อเรียงตาม A-Z\nprint(d.___(q, ___), sorted(___))\n',
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      program: 'challenge',
      points: 5,
      source: {
        en: 'HKICO Final Round 2024-2025 (Python), question 20: the code and the 5 choices as printed.',
        th: 'HKICO รอบชิงชนะเลิศ 2024-2025 (Python) ข้อ 20: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'Solve this challenge from a real HKICO paper. sorted() is given a whole dictionary.\nWhich of the following will be printed after the execution of the following script?\nYou have: the code, 5 answers to pick from, and \'Hint 1\' below if you get stuck.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to solve a real exam question on dictionaries.',
        th: 'ลองแก้โจทย์ท้าทายจากข้อสอบ HKICO จริงข้อนี้ sorted() ได้รับดิกชันนารีทั้งก้อน\nWhich of the following will be printed after the execution of the following script?\nรันสคริปต์นี้แล้ว จอจะพิมพ์ข้อใดออกมา\nสิ่งที่มีให้: โค้ด คำตอบให้เลือก 5 ข้อ และ \'คำใบ้ 1\' ด้านล่างถ้าติด\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การแก้ข้อสอบจริงเรื่องดิกชันนารี',
      },
      task: {
        chip: { en: 'Challenge · a real HKICO question', th: 'ท้าทาย · ข้อสอบ HKICO จริง' },
        look: 'blocks',
        goal: { en: 'Real HKICO question: what does it print?', th: 'ข้อสอบ HKICO จริง: โค้ดพิมพ์อะไรออกมา' },
        steps: [
          { en: 'sorted() is given a whole dictionary.', th: 'sorted() ได้รับดิกชันนารีทั้งก้อน' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? [Hint 1] is free.', th: 'ติดอยู่ใช่ไหม เปิด [คำใบ้ 1] ได้ฟรี' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll solve a real exam question on dictionaries.', th: 'จะได้แก้ข้อสอบจริงเรื่องดิกชันนารี' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '[‘A’,’B’,’C’]', th: '[‘A’,’B’,’C’]' },
            note: {
              en: 'sorted() on a dictionary sorts its keys: \'A\', \'B\', \'C\'. (The paper prints curly quotes and no spaces; Python prints [\'A\', \'B\', \'C\'].)',
              th: 'sorted() กับดิกชันนารีจะเรียงคีย์ ได้ \'A\', \'B\', \'C\' (ข้อสอบพิมพ์เครื่องหมายคำพูดแบบโค้งและไม่มีช่องว่าง ส่วน Python พิมพ์ [\'A\', \'B\', \'C\'])',
            },
          },
          {
            id: 'b',
            text: { en: '[‘C’,’B’,’A’]', th: '[‘C’,’B’,’A’]' },
            note: {
              en: 'That is sorted(a, reverse=True). sorted() goes from small to large unless reverse=True is given.',
              th: 'นั่นคือ sorted(a, reverse=True) ถ้าไม่ใส่ reverse=True sorted() จะเรียงจากน้อยไปมาก',
            },
          },
          {
            id: 'c',
            text: { en: '[9,7,5]', th: '[9,7,5]' },
            note: { en: 'That is the values from large to small. Re-check what sorted() takes from a dictionary.', th: 'นั่นคือค่าเรียงจากมากไปน้อย ลองตรวจอีกทีว่า sorted() หยิบอะไรจากดิกชันนารี' },
          },
          {
            id: 'd',
            text: { en: '[5,7,9]', th: '[5,7,9]' },
            note: {
              en: 'That is sorted(a.values()). Here sorted() gets the dictionary itself: re-check what it takes from it.',
              th: 'นั่นคือ sorted(a.values()) แต่ตรงนี้ sorted() ได้ดิกชันนารีทั้งก้อน ลองตรวจอีกทีว่า sorted() หยิบอะไรออกมา',
            },
          },
          {
            id: 'e',
            text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' },
            note: { en: 'One of the cards above matches; Python just prints it with straight quotes and spaces.', th: 'ข้อข้างบนข้อหนึ่งตรงแล้ว แค่ Python พิมพ์เครื่องหมายคำพูดแบบตรงและมีช่องว่าง' },
          },
        ],
      },
    },
  ],
  hints: [
    {
      en: 'Going through a dictionary, or giving it to sorted(), uses its keys.',
      th: 'การวนดูดิกชันนารี หรือการส่งดิกชันนารีให้ sorted() จะใช้คีย์',
      math: [{ en: 'sorted(dictionary) → a list of its keys, small to large', th: 'sorted(ดิกชันนารี) → ลิสต์ของคีย์ เรียงจากน้อยไปมาก' }],
    },
    {
      en: 'Step by step:',
      th: 'ทีละขั้น:',
      math: [
        { en: 'the keys of a are \'B\', \'A\', \'C\'', th: 'คีย์ของ a คือ \'B\', \'A\', \'C\'' },
        { en: 'sorted gives [\'A\', \'B\', \'C\']', th: 'sorted ได้ [\'A\', \'B\', \'C\']' },
        { en: 'Answer: A', th: 'ตอบข้อ A' },
      ],
    },
  ],
  recap: {
    en: 'A dictionary maps keys to values. d[key] = v adds a new key or replaces the value, and a key appears only once. in, len, sorted() and for use the keys; use .values() for the values. d[key] stops with KeyError for a missing key, while get(key, default) gives the default.',
    th: 'ดิกชันนารีจับคู่คีย์กับค่า d[คีย์] = v เพิ่มคีย์ใหม่หรือแทนที่ค่า และคีย์มีได้ครั้งเดียว in, len, sorted() และ for ใช้คีย์ ถ้าต้องการค่าให้ใช้ .values() ส่วน d[คีย์] หยุดพร้อม KeyError ถ้าไม่มีคีย์นั้น แต่ get(คีย์, ค่าเริ่มต้น) ให้ค่าเริ่มต้นแทน',
  },
  notePrompt: { en: 'When do you use get instead of d[key]?', th: 'เมื่อไหร่ควรใช้ get แทน d[คีย์]' },
  trap: {
    line: 2,
    code: 'print(sorted(a))',
    habit: null,
    trap: { en: 'Sorting the values (5, 7, 9) instead of the keys.', th: 'เรียงค่า (5, 7, 9) แทนที่จะเรียงคีย์' },
    rule: {
      en: 'A dictionary given to sorted(), for, in or list() gives its keys. Use .values() for the values.',
      th: 'ดิกชันนารีที่ส่งให้ sorted(), for, in หรือ list() จะให้คีย์ ถ้าต้องการค่าให้ใช้ .values()',
    },
  },
};
