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
    en: 'Every crate gets a label: the label is the key and the number of crates is the value. One label, one value.',
    th: 'ลังทุกใบมีป้าย ป้ายคือคีย์ (key: ชื่อที่ใช้หาค่า) และจำนวนลังคือค่า ป้ายหนึ่งมีค่าเดียว',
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
        en: '1) Press \'Next line\' until the program finishes. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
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
        en: 'What is the output of the following code? Pick 1, then press \'Check\'.',
        th: 'What is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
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
        en: 'One key is typed twice. What is the output of the following code? Pick 1, then press \'Check\'.',
        th: 'มีคีย์หนึ่งพิมพ์ซ้ำ 2 ครั้ง\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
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
        en: 'Crate tally: read one line of crate names. Print a dictionary from each different name to how many times it appears, with the names in A-Z order.\nIn the example we enter oar net oar, so the screen should show {\'net\': 1, \'oar\': 2}.\nPress \'Run\' first, fix the bugs, then press \'Check\'. Careful: there is more than one bug.',
        th: 'นับลังสินค้า: รับข้อความ 1 บรรทัดที่มีชื่อลัง แล้วพิมพ์ดิกชันนารีที่จับคู่ชื่อแต่ละชื่อกับจำนวนครั้งที่ชื่อนั้นปรากฏ โดยเรียงชื่อตาม A-Z\nในตัวอย่าง ป้อน oar net oar จอจึงควรขึ้น {\'net\': 1, \'oar\': 2}\n{learner} กด \'รัน\' ดูก่อน แก้บั๊กให้ถูก แล้วกด \'ตรวจคำตอบ\' ระวังนะ บั๊กมีมากกว่า 1 ที่',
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
        en: 'Write a program. Read two lines: a line of crate names, then one name to look up. Make a dictionary of counts, then print how many crates have that name (0 if none: use get) and the different names in A-Z order.\nIn the example we enter oar net oar and then oar, so the screen should show 2 [\'net\', \'oar\'].\nPress \'Run\' to try it, then press \'Check\'.',
        th: '{learner} ช่วยเขียนโปรแกรม รับข้อความ 2 บรรทัด: บรรทัดแรกเป็นชื่อลังหลายชื่อ บรรทัดที่สองเป็นชื่อที่ต้องการค้นหา สร้างดิกชันนารีของจำนวน แล้วพิมพ์จำนวนลังที่มีชื่อนั้น (ถ้าไม่มีให้เป็น 0 โดยใช้ get) และชื่อที่ไม่ซ้ำกันเรียงตาม A-Z\nในตัวอย่าง ป้อน oar net oar แล้วป้อน oar จอควรขึ้น 2 [\'net\', \'oar\']\nกด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'',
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
        en: 'Challenge from a real HKICO paper! sorted() is given a whole dictionary. Which of the following will be printed after the execution of the following script? Pick 1, then press \'Check\'. Stuck? Open \'Hint 1\' below.',
        th: 'โจทย์ท้าทายจากข้อสอบ HKICO จริง! sorted() ได้รับดิกชันนารีทั้งก้อน\nWhich of the following will be printed after the execution of the following script?\nรันสคริปต์นี้แล้ว จอจะพิมพ์ข้อใดออกมา\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย',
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
