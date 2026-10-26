// HKICO PY4 L4: lambda, map, filter and sorted (HKICO Python module 4, functions; the Owner-approved
// module 4 plan). Our own HKICO-style steps with 5 cards (A-E), fix and write code steps, and the challenge on
// HKICO Final Round 2019-2020 mock paper (Python), question 1 with its code and 5 choices as printed.
// Recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/hkico-py4-l4.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoPy4L4: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-py4-l4',
  module: 'hkico-py-functions',
  order: 4,
  time: 20,
  language: 'python',
  title: { en: 'lambda, map, filter and sorted', th: 'lambda, map, filter และ sorted' },
  story: {
    en: 'The workshop conveyor belt. A lambda is a tiny tool with no name; map uses it on every part on the belt, filter keeps the parts it says yes to, and sorted lines the parts up by the tool\'s measure.',
    th: 'สายพานของโรงช่าง lambda คือเครื่องมือจิ๋วที่ไม่มีชื่อ map ใช้เครื่องมือนั้นกับชิ้นงานทุกชิ้นบนสายพาน filter เก็บชิ้นที่เครื่องมือตอบว่าใช่ และ sorted เรียงชิ้นงานตามค่าที่เครื่องมือวัดได้',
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
            text: { en: '15', th: '15' },
            note: { en: 'f is a function: f(5) puts 5 into n and gives back 5 + 10 = 15.', th: 'f เป็นฟังก์ชัน (function: ชุดคำสั่งที่เรียกใช้ได้) f(5) ใส่ 5 ลงใน n และคืนค่า 5 + 10 = 15' },
          },
          { id: 'b', text: { en: '10', th: '10' }, note: { en: 'f(5) sends 5 into n. Check what the expression n + 10 works out to.', th: 'f(5) ส่ง 5 เข้าไปใน n ลองคำนวณนิพจน์ n + 10 อีกครั้ง' } },
          {
            id: 'c',
            text: { en: 'None', th: 'None' },
            note: { en: 'A lambda gives back its expression without writing return.', th: 'lambda คืนค่านิพจน์ของตัวเองโดยไม่ต้องเขียน return' },
          },
          { id: 'd', text: { en: '50', th: '50' }, note: { en: 'That is lambda n: n * 10. Here it is n + 10.', th: 'นั่นคือ lambda n: n * 10 แต่ข้อนี้เป็น n + 10' } },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'Python can run this program without an error.', th: 'Python รันโปรแกรมนี้ได้โดยไม่มีข้อผิดพลาด' } },
        ],
      },
    },
    {
      id: 'belt',
      phase: 'learn',
      program: 'belt',
      runner: 'belt',
      points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: { en: 'Do filter first: test each number with n > 4. Then map doubles what is left.', th: 'ทำ filter ก่อน: ทดสอบทีละตัวด้วย n > 4 แล้ว map คูณ 2 ให้ตัวที่เหลือ' },
      ask: {
        kind: 'choice',
        mode: 'true',
        many: true,
        count: 2,
        options: [
          {
            id: 'a',
            text: { en: 'filter keeps the items where the lambda gives True, so big is [8, 6].', th: 'filter เก็บสมาชิกที่ lambda ให้ True ดังนั้น big คือ [8, 6]' },
            note: { en: '8 > 4 and 6 > 4 are True; 3 and 1 are dropped. The order stays.', th: '8 > 4 และ 6 > 4 เป็น True ส่วน 3 และ 1 ไม่ผ่าน จึงหลุดออกไป ลำดับยังเหมือนเดิม' },
          },
          {
            id: 'b',
            text: { en: 'map doubles every item of big.', th: 'map คูณ 2 ให้สมาชิกทุกตัวของ big' },
            note: { en: 'map uses n * 2 on 8 and 6, so twice is [16, 12].', th: 'map ใช้ n * 2 กับ 8 และ 6 ดังนั้น twice คือ [16, 12]' },
          },
          {
            id: 'c',
            text: { en: 'filter sorts the kept items, so big is [6, 8].', th: 'filter เรียงสมาชิกที่เก็บไว้ ดังนั้น big คือ [6, 8]' },
            note: { en: 'filter only decides which items to keep: it does not sort them.', th: 'filter แค่ตัดสินว่าจะเก็บตัวไหนไว้ ไม่ได้เรียงลำดับ' },
          },
          {
            id: 'd',
            text: { en: 'nums is now [8, 6].', th: 'ตอนนี้ nums เป็น [8, 6]' },
            note: { en: 'filter builds a new sequence; nums is unchanged.', th: 'filter สร้างลำดับใหม่ nums ไม่เปลี่ยน' },
          },
        ],
      },
    },
    {
      id: 'by-length',
      phase: 'practise',
      program: 'by-length',
      points: 2,
      prompt: {
        en: 'What is the output of the following code? Pick 1, then press \'Check\'.',
        th: 'What is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'key=len means: compare the words by len(word). What gets printed, the words or their lengths?',
        th: 'key=len หมายถึงเปรียบเทียบคำด้วย len(คำ) แล้วสิ่งที่พิมพ์คือตัวคำหรือความยาว',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '[\'banana\', \'fig\', \'kiwi\']', th: '[\'banana\', \'fig\', \'kiwi\']' },
            note: { en: 'That is sorted(words), alphabetical order. key=len orders by length.', th: 'นั่นคือ sorted(words) ที่เรียงตามตัวอักษร แต่ key=len เรียงตามความยาว' },
          },
          {
            id: 'b',
            text: { en: '[\'banana\', \'kiwi\', \'fig\']', th: '[\'banana\', \'kiwi\', \'fig\']' },
            note: { en: 'That is the longest first (reverse=True). sorted goes from small to large.', th: 'นั่นคือเรียงจากยาวสุดก่อน (reverse=True) แต่ sorted เรียงจากน้อยไปมาก' },
          },
          {
            id: 'c',
            text: { en: '[3, 4, 6]', th: '[3, 4, 6]' },
            note: { en: 'The key only decides the order; the list still holds the words.', th: 'key แค่กำหนดลำดับ ลิสต์ยังเก็บตัวคำอยู่' },
          },
          {
            id: 'd',
            text: { en: '[\'fig\', \'kiwi\', \'banana\']', th: '[\'fig\', \'kiwi\', \'banana\']' },
            note: {
              en: 'The lengths are 4, 3 and 6, so by length the order is fig (3), kiwi (4), banana (6), and the words are printed.',
              th: 'ความยาวคือ 4, 3 และ 6 เรียงตามความยาวจึงได้ fig (3), kiwi (4), banana (6) และพิมพ์ตัวคำ',
            },
          },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'Python can run this program without an error.', th: 'Python รันโปรแกรมนี้ได้โดยไม่มีข้อผิดพลาด' } },
        ],
      },
    },
    {
      id: 'sort-pairs',
      phase: 'practise',
      program: 'sort-pairs',
      points: 2,
      prompt: {
        en: 'What is the output of the following code? Pick 1, then press \'Check\'.',
        th: 'What is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'The lambda gives p[1], the number of each pair. Which pair has the smallest number, and what is p[0] of it?',
        th: 'lambda ให้ p[1] คือตัวเลขของแต่ละคู่ คู่ไหนมีตัวเลขน้อยที่สุด และ p[0] ของคู่นั้นคืออะไร',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'Wun', th: 'Wun' },
            note: { en: 'sort changes the list order before pairs[0] is read, so Wun is no longer first.', th: 'sort เปลี่ยนลำดับของลิสต์ก่อนอ่าน pairs[0] Wun จึงไม่ได้อยู่ตัวแรกแล้ว' },
          },
          {
            id: 'b',
            text: { en: 'Kai', th: 'Kai' },
            note: { en: 'That is sorting by name (key=lambda p: p[0]). Here the key is the number p[1].', th: 'นั่นคือเรียงตามชื่อ (key=lambda p: p[0]) แต่ข้อนี้ key คือตัวเลข p[1]' },
          },
          {
            id: 'c',
            text: { en: 'Tao', th: 'Tao' },
            note: {
              en: 'By p[1] the order is 1, 2, 3: Tao, Kai, Wun. pairs[0][0] is the name of the first pair, Tao.',
              th: 'เรียงตาม p[1] ได้ 1, 2, 3: Tao, Kai, Wun และ pairs[0][0] คือชื่อของคู่แรก Tao',
            },
          },
          {
            id: 'd',
            text: { en: '(\'Tao\', 1)', th: '(\'Tao\', 1)' },
            note: { en: 'That is print(pairs[0]). The second [0] takes the name out of the pair.', th: 'นั่นคือ print(pairs[0]) แต่ [0] ตัวที่สองดึงชื่อออกมาจากคู่' },
          },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'Python can run this program without an error.', th: 'Python รันโปรแกรมนี้ได้โดยไม่มีข้อผิดพลาด' } },
        ],
      },
    },
    {
      id: 'fix',
      phase: 'fix',
      points: 5,
      prompt: {
        en: 'Read whole numbers on one line, separated by spaces. Print, as a list, the squares of the even ones, in the order they came.\nIn the example we enter 1 2 3 4, so the screen should show [4, 16].\nPress \'Run\' first, fix the bugs, then press \'Check\'. Careful: there is more than one bug.',
        th: 'รับจำนวนเต็มในบรรทัดเดียว คั่นด้วยช่องว่าง แล้วพิมพ์ลิสต์ของเลขยกกำลังสองของตัวที่เป็นเลขคู่ ตามลำดับที่ป้อน\nในตัวอย่าง ป้อน 1 2 3 4 จอจึงควรขึ้น [4, 16]\n{learner} กด \'รัน\' ดูก่อน แก้บั๊กให้ถูก แล้วกด \'ตรวจคำตอบ\' ระวังนะ บั๊กมีมากกว่า 1 ที่',
      },
      hint: {
        en: 'Press \'Run\' with 1 2 3 4. Which numbers does the filter keep: is an even number\'s remainder after dividing by 2 one or zero? And does the map square or double?',
        th: 'กด \'รัน\' ด้วย 1 2 3 4 แล้วดูว่า filter เก็บตัวไหน เลขคู่หารด้วย 2 แล้วเหลือเศษ 1 หรือ 0 และ map ยกกำลังสองหรือคูณ 2',
      },
      ask: {
        kind: 'code',
        mode: 'fix',
        showHow: 'partial',
        starter: 'nums = list(map(int, input().split()))\nevens = list(filter(lambda n: n % 2 == 1, nums))\nprint(list(map(lambda n: n + n, evens)))\n',
        visibleCases: [{ id: 'case-1', input: ['1 2 3 4'], expected: ['[4, 16]'] }],
        skeleton: 'nums = list(map(int, input().split()))\n# keep the even numbers (remainder after dividing by 2)\nevens = list(filter(lambda n: n % 2 == ___, nums))\n# square each kept number\nprint(list(map(lambda n: ___, evens)))\n',
        skeletonTh: 'nums = list(map(int, input().split()))\n# เก็บเลขคู่ (ดูเศษจากการหารด้วย 2)\nevens = list(filter(lambda n: n % 2 == ___, nums))\n# ยกกำลังสองให้แต่ละตัวที่เก็บไว้\nprint(list(map(lambda n: ___, evens)))\n',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 5,
      prompt: {
        en: 'Write a program. Read whole numbers (0 or more each) on one line, separated by spaces, and print them as a list sorted by their last digit, smallest last digit first.\nIn the example we enter 25 31 47, so the screen should show [31, 25, 47].\nPress \'Run\' to try it, then press \'Check\'.',
        th: '{learner} ช่วยเขียนโปรแกรม รับจำนวนเต็ม (ตั้งแต่ 0 ขึ้นไป) ในบรรทัดเดียว คั่นด้วยช่องว่าง แล้วพิมพ์เป็นลิสต์ที่เรียงตามหลักหน่วย จากหลักหน่วยน้อยไปมาก\nในตัวอย่าง ป้อน 25 31 47 จอควรขึ้น [31, 25, 47]\nกด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'sorted can take key= with a lambda that gives the value to compare. Which operator gives the last digit of a number?',
        th: 'sorted รับ key= ที่เป็น lambda ได้ lambda นี้ให้ค่าที่ใช้เปรียบเทียบ ตัวดำเนินการไหนให้หลักหน่วยของตัวเลข',
        math: [{ en: 'last digit of n = n % 10', th: 'หลักหน่วยของ n = n % 10' }],
      },
      ask: {
        kind: 'code',
        mode: 'write',
        showHow: 'partial',
        starter: '# 1. Read the numbers into a list\n\n# 2. Print the list sorted by the last digit\n',
        visibleCases: [{ id: 'case-1', input: ['25 31 47'], expected: ['[31, 25, 47]'] }],
        skeleton: 'nums = [int(t) for t in input().split()]\n# the key gives the value each number is compared by\nprint(sorted(nums, key=lambda n: ___))\n',
        skeletonTh: 'nums = [int(t) for t in input().split()]\n# key ให้ค่าที่ใช้เปรียบเทียบตัวเลขแต่ละตัว\nprint(sorted(nums, key=lambda n: ___))\n',
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      program: 'challenge',
      points: 5,
      source: {
        en: 'HKICO Final Round 2019-2020 mock paper (Python), question 1: the code and the 5 choices as printed.',
        th: 'ข้อสอบจำลอง HKICO รอบชิงชนะเลิศ 2019-2020 (Python) ข้อ 1: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'Challenge from a real HKICO paper! Work from the inside out: what does the lambda give for each x, and what does set keep? sum(set(map(lambda x: x % 3 == 0, range(30)))) evaluates to? Pick 1, then press \'Check\'. Stuck? Open \'Hint 1\' below.',
        th: 'โจทย์ท้าทายจากข้อสอบ HKICO จริง! ไล่จากข้างในออกมา lambda ให้อะไรสำหรับ x แต่ละตัว และ set เก็บอะไรไว้\nsum(set(map(lambda x: x % 3 == 0, range(30)))) evaluates to?\nsum(set(map(lambda x: x % 3 == 0, range(30)))) มีค่าเท่าไร\n{learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '1', th: '1' },
            note: {
              en: 'The lambda gives True or False, never a number. set keeps one of each: {False, True}. sum adds False (0) and True (1): 1.',
              th: 'lambda ให้ True หรือ False ไม่ใช่ตัวเลข set เก็บแบบละ 1 ตัว: {False, True} แล้ว sum บวก False (0) กับ True (1) ได้ 1',
            },
          },
          {
            id: 'b',
            text: { en: '10', th: '10' },
            note: {
              en: 'That is how many x in range(30) pass x % 3 == 0 (0, 3, ..., 27). But set throws away the repeats first.',
              th: 'นั่นคือจำนวน x ใน range(30) ที่ผ่าน x % 3 == 0 (0, 3, ..., 27) แต่ set ตัดตัวซ้ำทิ้งก่อน',
            },
          },
          {
            id: 'c',
            text: { en: '11', th: '11' },
            note: { en: 'range(30) stops at 29. Check what values set receives here.', th: 'range(30) หยุดที่ 29 ลองเช็กว่า set ได้รับค่าอะไรบ้างในข้อนี้' },
          },
          {
            id: 'd',
            text: { en: '30', th: '30' },
            note: { en: 'map produces 30 results, but check what set does to repeating values.', th: 'map ให้ผลลัพธ์ 30 ค่า แต่ลองดูว่า set ทำอะไรกับค่าที่ซ้ำกัน' },
          },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
        ],
      },
    },
  ],
  hints: [
    {
      en: 'The lambda answers a yes/no question for each x. How many different answers are there, and what are True and False worth in a sum?',
      th: 'lambda ตอบคำถามใช่หรือไม่สำหรับ x แต่ละตัว มีคำตอบต่างกันกี่แบบ และ True กับ False มีค่าเท่าไรเมื่อนำมาบวก',
      math: [{ en: 'True counts as 1 and False as 0 in a sum', th: 'ในการบวก True มีค่าเป็น 1 และ False มีค่าเป็น 0' }],
    },
    {
      en: 'From the inside out:',
      th: 'ไล่จากข้างในออกมา:',
      math: [
        { en: 'map(lambda x: x % 3 == 0, range(30)) → True, False, False, True, ...', th: 'map(lambda x: x % 3 == 0, range(30)) → True, False, False, True, ...' },
        { en: 'set(...) → {False, True}', th: 'set(...) → {False, True}' },
        { en: 'sum → 0 + 1 = 1. Answer: A', th: 'sum → 0 + 1 = 1 ตอบข้อ A' },
      ],
    },
  ],
  recap: {
    en: 'lambda x: ... is a nameless one-line function that returns its expression. map uses a function on every item, filter keeps the items it says True to; both keep the order and need list() to show the items. sorted(items, key=f) orders by f(item) but keeps the items themselves. True counts as 1 and False as 0 in a sum.',
    th: 'lambda x: ... คือฟังก์ชันบรรทัดเดียวที่ไม่มีชื่อและคืนค่านิพจน์ของตัวเอง map ใช้ฟังก์ชันกับสมาชิกทุกตัว filter เก็บตัวที่ได้ True ทั้งสองคงลำดับเดิมและต้องใช้ list() เพื่อแสดงสมาชิก sorted(items, key=f) เรียงตาม f(สมาชิก) แต่ยังเก็บตัวสมาชิกเดิม ในการบวก True มีค่า 1 และ False มีค่า 0',
  },
  notePrompt: { en: 'What does key= change in sorted, and what does it leave alone?', th: 'key= ใน sorted เปลี่ยนอะไร และไม่เปลี่ยนอะไร' },
  trap: {
    line: 1,
    code: 'set(map(lambda x: x % 3 == 0, range(30)))',
    habit: null,
    trap: { en: 'Counting the multiples of 3 and forgetting that set removes repeats.', th: 'นับพหุคูณของ 3 แล้วลืมว่า set ตัดตัวซ้ำออก' },
    rule: {
      en: 'A lambda with == gives True or False; set keeps one of each; in a sum True is 1 and False is 0.',
      th: 'lambda ที่มี == ให้ True หรือ False set เก็บแบบละ 1 ตัว และในการบวก True คือ 1 ส่วน False คือ 0',
    },
  },
};
