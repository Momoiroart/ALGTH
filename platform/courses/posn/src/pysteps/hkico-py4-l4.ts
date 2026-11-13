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
    en: 'Pong works at the workshop conveyor belt. A lambda is a tiny tool with no name; map uses it on every part on the belt, filter keeps the parts it says yes to, and sorted lines the parts up by the tool\'s measure.',
    th: 'ป๋องทำงานที่สายพานของโรงช่าง lambda คือเครื่องมือจิ๋วที่ไม่มีชื่อ map ใช้เครื่องมือนั้นกับชิ้นงานทุกชิ้นบนสายพาน filter เก็บชิ้นที่เครื่องมือตอบว่าใช่ และ sorted เรียงชิ้นงานตามค่าที่เครื่องมือวัดได้',
  },
  steps: [
    {
      id: 'predict',
      phase: 'predict',
      program: 'predict',
      points: 0,
      prompt: {
        en: 'Read the code and guess what it prints. This one has no points.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if your guess was right.\nYou\'ll learn: how much you already know about lambda, map, filter and sorted.',
        th: 'อ่านโค้ด แล้วลองทายว่าจอจะพิมพ์อะไร ข้อนี้ไม่คิดคะแนน\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าทายถูกไหม\nสิ่งที่จะได้เรียนรู้: ตัวเองรู้เรื่อง lambda, map, filter และ sorted มากแค่ไหนแล้ว',
      },
      task: {
        chip: { en: 'Guess · lambda', th: 'ลองทาย · lambda' },
        look: 'blocks',
        goal: { en: 'What does this code print? Have a guess.', th: 'โค้ดนี้พิมพ์อะไร ลองทายดู' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'You picked 1 card and pressed [Check].', th: 'เลือก 1 ข้อและกด [ตรวจคำตอบ] แล้ว' },
        why: { en: 'You\'ll find out what you already know about lambda.', th: 'จะได้รู้ว่าตอนนี้รู้เรื่อง lambda แค่ไหนแล้ว' },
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
        en: 'Press \'Next line\' until the program finishes. Then tick the 2 true sentences.\nYou have: the program, its boxes, and 4 sentences.\nDone when: 2 sentences are ticked.\nCheck: press \'Check\' to see if both are right.\nYou\'ll learn: to follow code with lambda, map, filter and sorted one line at a time.',
        th: 'กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ แล้วติ๊ก 2 ข้อที่ถูก\nสิ่งที่มีให้: โปรแกรม กล่องเก็บค่า และประโยค 4 ข้อ\nเสร็จเมื่อ: ติ๊กครบ 2 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกทั้ง 2 ข้อไหม\nสิ่งที่จะได้เรียนรู้: การไล่ดูโค้ดเรื่อง lambda, map, filter และ sorted ทีละบรรทัด',
      },
      task: {
        chip: { en: 'Learn · filter and map', th: 'เรียนรู้ · filter และ map' },
        look: 'next',
        goal: { en: 'Which 2 sentences are true for this program?', th: 'ประโยค 2 ข้อไหนที่ถูกกับโปรแกรมนี้' },
        steps: [
          { en: 'Press [Next line] until the end.', th: 'กด [บรรทัดถัดไป] จนจบ' },
          { en: 'Watch nums, big and twice in the boxes.', th: 'ดูค่า nums, big และ twice ในกล่อง' },
          { en: 'Tick 2, then press [Check].', th: 'ติ๊ก 2 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your 2 ticks match what the program did.', th: '2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำ' },
        why: { en: 'You\'ll see what filter keeps and what map changes.', th: 'จะได้เห็นว่า filter เก็บอะไร และ map เปลี่ยนอะไร' },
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
        en: 'Work out what the code prints.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses lambda, map, filter and sorted.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้ lambda, map, filter และ sorted',
      },
      task: {
        chip: { en: 'Practise · sorted by length', th: 'ฝึก · เรียงตามความยาว' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll see how key=len changes the order.', th: 'จะได้เห็นว่า key=len เปลี่ยนลำดับยังไง' },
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
        en: 'Work out what the code prints.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses lambda, map, filter and sorted.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้ lambda, map, filter และ sorted',
      },
      task: {
        chip: { en: 'Practise · sorting pairs', th: 'ฝึก · เรียงคู่' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'Sort the pairs by their numbers.', th: 'เรียงคู่ตามตัวเลขของแต่ละคู่' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll sort pairs with a lambda key.', th: 'จะได้เรียงคู่ด้วย key ที่เป็น lambda' },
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
        en: 'Fix the program. It should do this: Read whole numbers on one line, separated by spaces. Print, as a list, the squares of the even ones, in the order they came.\nYou have: a program that tries to do this but has more than one bug.\nDone when: you enter 1 2 3 4 and the screen shows [4, 16].\nCheck: press \'Run\' first to see what goes wrong. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to find and fix bugs in code that uses lambda, map, filter and sorted.',
        th: '{learner} ช่วยแก้โปรแกรมให้ทำงานแบบนี้: รับจำนวนเต็มในบรรทัดเดียว คั่นด้วยช่องว่าง แล้วพิมพ์ลิสต์ของเลขยกกำลังสองของตัวที่เป็นเลขคู่ ตามลำดับที่ป้อน\nสิ่งที่มีให้: โปรแกรมที่พยายามทำงานนี้ แต่มีบั๊ก (จุดที่เขียนผิด) มากกว่า 1 ที่\nเสร็จเมื่อ: ป้อน 1 2 3 4 แล้วจอขึ้น [4, 16]\nตรวจ: กด \'รัน\' ดูก่อนว่าผิดตรงไหน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การหาและแก้บั๊กในโค้ดที่ใช้ lambda, map, filter และ sorted',
      },
      task: {
        chip: { en: 'Fix · even squares', th: 'แก้บั๊ก · กำลังสองของเลขคู่' },
        look: 'blocks',
        goal: { en: 'Print the squares of the even numbers.', th: 'พิมพ์กำลังสองของเลขคู่เป็นลิสต์' },
        steps: [
          { en: 'Press [Run] and enter \'1 2 3 4\'.', th: 'กด [รัน] แล้วป้อน \'1 2 3 4\'' },
          { en: 'Find and fix every bug.', th: 'หาและแก้บั๊กให้ครบทุกจุด' },
          { en: 'Press [Run] again, then [Check].', th: 'กด [รัน] อีกครั้ง แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'It shows a list of 4, 16.', th: 'จอขึ้น ลิสต์ของ 4, 16' },
        why: { en: 'You\'ll fix code that uses filter and map.', th: 'จะได้แก้โค้ดที่ใช้ filter และ map' },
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
        en: 'Write a program. Read whole numbers (0 or more each) on one line, separated by spaces, and print them as a list sorted by their last digit, smallest last digit first.\nYou have: an editor with lines that start with #. They list the steps (these are notes, not code that runs).\nDone when: you enter 25 31 47 and the screen shows [31, 25, 47].\nCheck: press \'Run\' to try the example. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to write a program that uses lambda, map, filter and sorted.',
        th: '{learner} ช่วยเขียนโปรแกรม รับจำนวนเต็ม (ตั้งแต่ 0 ขึ้นไป) ในบรรทัดเดียว คั่นด้วยช่องว่าง แล้วพิมพ์เป็นลิสต์ที่เรียงตามหลักหน่วย จากหลักหน่วยน้อยไปมาก\nสิ่งที่มีให้: ช่องเขียนโค้ดที่มีบรรทัดขึ้นต้นด้วย # บอกขั้นตอนไว้ให้ (บรรทัดพวกนี้เป็นโน้ต ไม่ทำงาน)\nเสร็จเมื่อ: ป้อน 25 31 47 แล้วจอขึ้น [31, 25, 47]\nตรวจ: กด \'รัน\' ลองกับตัวอย่างก่อน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การเขียนโปรแกรมที่ใช้ lambda, map, filter และ sorted',
      },
      task: {
        chip: { en: 'Write · sort by last digit', th: 'เขียนเอง · เรียงตามหลักท้าย' },
        look: 'blocks',
        goal: { en: 'Sort the numbers by their last digit.', th: 'เรียงตัวเลขตามหลักหน่วย' },
        steps: [
          { en: 'Follow the # notes in the editor.', th: 'ทำตามโน้ต # ในช่องเขียนโค้ด' },
          { en: 'Press [Run] and enter \'25 31 47\'.', th: 'กด [รัน] แล้วป้อน \'25 31 47\'' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'It shows a list of 31, 25, 47.', th: 'จอขึ้น ลิสต์ของ 31, 25, 47' },
        why: { en: 'You\'ll use sorted() with a key you write.', th: 'จะได้ใช้ sorted() กับ key ที่เขียนเอง' },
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
        en: 'Solve this challenge from a real HKICO paper. Work from the inside out: what does the lambda give for each x, and what does set keep?\nsum(set(map(lambda x: x % 3 == 0, range(30)))) evaluates to?\nYou have: the code, 5 answers to pick from, and \'Hint 1\' below if you get stuck.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to solve a real exam question on lambda, map, filter and sorted.',
        th: 'ลองแก้โจทย์ท้าทายจากข้อสอบ HKICO จริงข้อนี้ ไล่จากข้างในออกมา lambda ให้อะไรสำหรับ x แต่ละตัว และ set เก็บอะไรไว้\nsum(set(map(lambda x: x % 3 == 0, range(30)))) evaluates to?\nsum(set(map(lambda x: x % 3 == 0, range(30)))) มีค่าเท่าไร\nสิ่งที่มีให้: โค้ด คำตอบให้เลือก 5 ข้อ และ \'คำใบ้ 1\' ด้านล่างถ้าติด\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การแก้ข้อสอบจริงเรื่อง lambda, map, filter และ sorted',
      },
      task: {
        chip: { en: 'Challenge · a real HKICO question', th: 'ท้าทาย · ข้อสอบ HKICO จริง' },
        look: 'blocks',
        goal: { en: 'Real HKICO question: what is its value?', th: 'ข้อสอบ HKICO จริง: โค้ดนี้มีค่าเท่าไร' },
        steps: [
          { en: 'Work from the inside out.', th: 'คิดจากข้างในออกมาข้างนอก' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? [Hint 1] is free.', th: 'ติดอยู่ใช่ไหม เปิด [คำใบ้ 1] ได้ฟรี' },
        ],
        done: { en: 'Your card matches the value it gives.', th: 'ข้อที่เลือกตรงกับค่าที่ได้' },
        why: { en: 'You\'ll solve a real exam question on map and set.', th: 'จะได้แก้ข้อสอบจริงเรื่อง map และ set' },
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
