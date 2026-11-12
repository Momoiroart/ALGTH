// HKICO PY3 L4: Loops with else (HKICO Python module 3, loops; the Owner-approved
// module 3 plan). Our own HKICO-style steps with 5 cards (A-E), fix and write code steps, and the challenge on
// HKICO Final Round 2024-2025 (Python), question 10 with its code and 5 choices as printed.
// Recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/hkico-py3-l4.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoPy3L4: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-py3-l4',
  module: 'hkico-py-loops',
  order: 4,
  time: 20,
  language: 'python',
  title: { en: 'Loops with else', th: 'ลูปที่มี else' },
  story: {
    en: 'At dawn Pong writes the report. If the watch ended early because a caravan came, the report says so; if the whole night passed, the else line says: no caravan seen.',
    th: 'ตอนเช้าป๋องเขียนรายงาน ถ้าเลิกเฝ้าก่อนเพราะมีกองคาราวานมา รายงานก็บอกแบบนั้น ถ้าผ่านไปทั้งคืน บรรทัด else จะบอกว่า ไม่พบกองคาราวาน',
  },
  steps: [
    {
      id: 'predict',
      phase: 'predict',
      program: 'predict',
      points: 0,
      prompt: {
        en: 'Read the code and guess what it prints. This one has no points.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if your guess was right.\nYou\'ll learn: how much you already know about loops with else.',
        th: 'อ่านโค้ด แล้วลองทายว่าจอจะพิมพ์อะไร ข้อนี้ไม่คิดคะแนน\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าทายถูกไหม\nสิ่งที่จะได้เรียนรู้: ตัวเองรู้เรื่องลูปที่มี else มากแค่ไหนแล้ว',
      },
      task: {
        chip: { en: 'Guess · for with else', th: 'ลองทาย · for ที่มี else' },
        look: 'blocks',
        goal: { en: 'What does this code print? Have a guess.', th: 'โค้ดนี้พิมพ์อะไร ลองทายดู' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'You picked 1 card and pressed [Check].', th: 'เลือก 1 ข้อและกด [ตรวจคำตอบ] แล้ว' },
        why: { en: 'You\'ll find out what you already know about a loop\'s else.', th: 'จะได้รู้ว่าตอนนี้รู้เรื่อง else ของลูปแค่ไหนแล้ว' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '0\n1\n2\ndone', th: '0\n1\n2\ndone' },
            note: {
              en: 'The loop prints 0, 1, 2; it ends without break, so the else block runs once: done.',
              th: 'ลูป (loop: ส่วนที่ทำซ้ำเป็นรอบ ๆ) พิมพ์ 0, 1, 2 และจบโดยไม่มี break บล็อก else จึงทำงาน 1 ครั้ง: done',
            },
          },
          {
            id: 'b',
            text: { en: '0\n1\n2', th: '0\n1\n2' },
            note: { en: 'Look at the else block: when does a loop\'s else run?', th: 'ลองดูบล็อก else ดี ๆ else ของลูปทำงานเมื่อไหร่' },
          },
          {
            id: 'c',
            text: { en: '0\ndone\n1\ndone\n2\ndone', th: '0\ndone\n1\ndone\n2\ndone' },
            note: {
              en: 'That is print(\'done\') inside the loop. Check how often a loop\'s else runs.',
              th: 'นั่นคือ print(\'done\') ที่อยู่ในลูป ลองเช็กว่า else ของลูปทำงานกี่ครั้ง',
            },
          },
          { id: 'd', text: { en: 'done', th: 'done' }, note: { en: 'The loop body runs before the else. Check what the loop itself prints.', th: 'ส่วนในลูปทำงานก่อน else ลองเช็กว่าตัวลูปเองพิมพ์อะไรออกมา' } },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'else after a for loop is allowed in Python.', th: 'Python ยอมให้มี else ต่อจากลูป for' } },
        ],
      },
    },
    {
      id: 'break-skips-else',
      phase: 'learn',
      program: 'break-skips-else',
      runner: 'break-skips-else',
      points: 2,
      prompt: {
        en: 'Press \'Next line\' until the program finishes. Then tick the 2 true sentences.\nYou have: the program, its boxes, and 4 sentences.\nDone when: 2 sentences are ticked.\nCheck: press \'Check\' to see if both are right.\nYou\'ll learn: to follow loops that have an else, one line at a time.',
        th: 'กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ แล้วติ๊ก 2 ข้อที่ถูก\nสิ่งที่มีให้: โปรแกรม กล่องเก็บค่า และประโยค 4 ข้อ\nเสร็จเมื่อ: ติ๊กครบ 2 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกทั้ง 2 ข้อไหม\nสิ่งที่จะได้เรียนรู้: การไล่ดูโค้ดเรื่องลูปที่มี else ทีละบรรทัด',
      },
      task: {
        chip: { en: 'Learn · break skips else', th: 'เรียนรู้ · break ข้าม else' },
        look: 'next',
        goal: { en: 'Which 2 sentences are true for this program?', th: 'ประโยค 2 ข้อไหนที่ถูกกับโปรแกรมนี้' },
        steps: [
          { en: 'Press [Next line] until the end.', th: 'กด [บรรทัดถัดไป] จนจบ' },
          { en: 'Watch n in its box.', th: 'ดูค่า n ในกล่อง' },
          { en: 'Tick 2, then press [Check].', th: 'ติ๊ก 2 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your 2 ticks match what the program did.', th: '2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำ' },
        why: { en: 'You\'ll see when a loop\'s else runs and when it doesn\'t.', th: 'จะได้เห็นว่า else ของลูปทำงานเมื่อไร และเมื่อไรไม่ทำ' },
      },
      hint: { en: 'Check each n. If break runs, the loop and its else are both done.', th: 'ตรวจ n ทีละตัว ถ้า break ทำงาน ทั้งลูปและ else ของลูปก็จบด้วยกัน' },
      ask: {
        kind: 'choice',
        mode: 'true',
        many: true,
        count: 2,
        options: [
          {
            id: 'a',
            text: { en: 'The else block runs because the loop reached its end.', th: 'บล็อก else ทำงานเพราะลูปทำงานจนจบ' },
            note: { en: 'Check each n: does the loop really reach its end, or does something end it early?', th: 'ลองตรวจ n ทีละตัว ลูปทำงานจนจบจริงไหม หรือมีอะไรมาจบลูปก่อน' },
          },
          { id: 'b', text: { en: 'The loop checks 10.', th: 'ลูปได้ตรวจ 10' }, note: { en: 'Check each n in order: does anything end the loop before 10?', th: 'ลองตรวจ n ทีละตัวตามลำดับ มีอะไรมาจบลูปก่อนถึง 10 ไหม' } },
          {
            id: 'c',
            text: { en: 'break at 9 skips the else block.', th: 'break ที่ 9 ทำให้ข้ามบล็อก else' },
            note: { en: 'A loop that ends by break never runs its else.', th: 'ลูปที่จบด้วย break จะไม่ทำ else ของตัวเองเลย' },
          },
          { id: 'd', text: { en: 'Only one line is printed.', th: 'พิมพ์ออกมาแค่บรรทัดเดียว' }, note: { en: 'Only odd 9 is printed.', th: 'พิมพ์แค่ odd 9' } },
        ],
      },
    },
    {
      id: 'while-else',
      phase: 'practise',
      program: 'while-else',
      points: 2,
      prompt: {
        en: 'Work out what the code prints.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses loops with else.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้ลูปที่มี else',
      },
      task: {
        chip: { en: 'Practise · while with else', th: 'ฝึก · while ที่มี else' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll see when a while loop\'s else runs.', th: 'จะได้เห็นว่า else ของลูป while ทำงานเมื่อไร' },
      },
      hint: {
        en: 'A while loop with no break always ends by its condition becoming False. Then its else runs.',
        th: 'ลูป while ที่ไม่มี break จะจบเพราะเงื่อนไขเป็น False เสมอ แล้ว else ของลูปจึงทำงาน',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          { id: 'a', text: { en: 'end', th: 'end' }, note: { en: 'Check how this loop ends: by break, or by its condition becoming False?', th: 'ลองเช็กว่าลูปนี้จบแบบไหน จบด้วย break หรือเพราะเงื่อนไขเป็น False' } },
          {
            id: 'b',
            text: { en: 'else 1\nend', th: 'else 1\nend' },
            note: { en: 'The loop goes on until i > 0 is False. Check which i that happens at.', th: 'ลูปทำต่อจนกว่า i > 0 จะเป็น False ลองเช็กว่าเกิดขึ้นตอน i เป็นเท่าไร' },
          },
          {
            id: 'c',
            text: { en: 'else 0\nend', th: 'else 0\nend' },
            note: {
              en: 'i goes 2, 1, 0; then i > 0 is False, the else prints else 0, and the last line prints end.',
              th: 'i เป็น 2, 1, 0 แล้ว i > 0 เป็น False บล็อก else พิมพ์ else 0 และบรรทัดสุดท้ายพิมพ์ end',
            },
          },
          {
            id: 'd',
            text: { en: 'else 0', th: 'else 0' },
            note: { en: 'Look at the last line too, after the loop and its else.', th: 'อย่าลืมดูบรรทัดสุดท้ายที่อยู่หลังลูปและ else ของลูปด้วย' },
          },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'Python can run this program without an error.', th: 'Python รันโปรแกรมนี้ได้โดยไม่มีข้อผิดพลาด' } },
        ],
      },
    },
    {
      id: 'search',
      phase: 'practise',
      program: 'search',
      points: 2,
      prompt: {
        en: 'Work out what the code prints. break when found, else when not found.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses loops with else.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา เจอแล้ว break ไม่เจอค่อยเข้า else\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้ลูปที่มี else',
      },
      task: {
        chip: { en: 'Practise · search with else', th: 'ฝึก · ค้นหาด้วย else' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'break when found, else when not.', th: 'เจอแล้ว break ไม่เจอค่อยเข้า else' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll use else to say a search found nothing.', th: 'จะได้ใช้ else บอกว่าค้นหาแล้วไม่เจอ' },
      },
      hint: { en: 'Try d = 2, 3, ... in order. What happens to the else when break runs?', th: 'ลอง d = 2, 3, ... ตามลำดับ ถ้า break ทำงาน else จะเป็นอย่างไร' },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'found 3\nnone', th: 'found 3\nnone' },
            note: {
              en: 'That is the loop without break, which runs to the end and then its else. Check what break does to the else.',
              th: 'นั่นคือลูปที่ไม่มี break ลูปแบบนั้นทำงานจนจบแล้วจึงทำ else ลองเช็กว่า break ทำอะไรกับ else',
            },
          },
          {
            id: 'b',
            text: { en: 'found 3', th: 'found 3' },
            note: {
              en: '9 % 2 is 1, 9 % 3 is 0: found 3 is printed, and break ends the loop and skips the else.',
              th: '9 % 2 ได้ 1 และ 9 % 3 ได้ 0 จึงพิมพ์ found 3 แล้ว break จบลูปและข้าม else',
            },
          },
          {
            id: 'c',
            text: { en: 'none', th: 'none' },
            note: { en: 'Try d = 2, 3, ... in order: does one of them divide 9?', th: 'ลอง d = 2, 3, ... ตามลำดับ มีตัวไหนหาร 9 ลงตัวไหม' },
          },
          { id: 'd', text: { en: 'found 9', th: 'found 9' }, note: { en: 'range(2, 9) stops before 9, so d is never 9.', th: 'range(2, 9) หยุดก่อน 9 ดังนั้น d จึงไม่มีวันเป็น 9' } },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'Python can run this program without an error.', th: 'Python รันโปรแกรมนี้ได้โดยไม่มีข้อผิดพลาด' } },
        ],
      },
    },
    {
      id: 'fix',
      phase: 'fix',
      points: 5,
      prompt: {
        en: 'Fix the program. It should do this: Pong checks caravan numbers. Read a whole number n (3 or more). If a number from 2 to n - 1 divides n, print divisible by and the first such number; if none does, print prime.\nYou have: a program that tries to do this but has more than one bug.\nDone when: you enter 7 and the screen shows prime.\nCheck: press \'Run\' first to see what goes wrong. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to find and fix bugs in code that uses loops with else.',
        th: '{learner} ช่วยแก้โปรแกรมให้ทำงานแบบนี้: ป๋องตรวจหมายเลขกองคาราวาน รับจำนวนเต็ม n (3 ขึ้นไป) ถ้ามีตัวเลขตั้งแต่ 2 ถึง n - 1 ที่หาร n ลงตัว ให้พิมพ์ divisible by ตามด้วยตัวเลขตัวแรกที่หารลงตัว ถ้าไม่มีเลย ให้พิมพ์ prime\nสิ่งที่มีให้: โปรแกรมที่พยายามทำงานนี้ แต่มีบั๊ก (จุดที่เขียนผิด) มากกว่า 1 ที่\nเสร็จเมื่อ: ป้อน 7 แล้วจอขึ้น prime\nตรวจ: กด \'รัน\' ดูก่อนว่าผิดตรงไหน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การหาและแก้บั๊กในโค้ดที่ใช้ลูปที่มี else',
      },
      task: {
        chip: { en: 'Fix · prime check', th: 'แก้บั๊ก · ตรวจจำนวนเฉพาะ' },
        look: 'blocks',
        goal: { en: 'Print the first divisor of n, or prime.', th: 'พิมพ์ตัวหารตัวแรกของ n หรือ prime' },
        steps: [
          { en: 'Press [Run] and enter 7.', th: 'กด [รัน] แล้วป้อน 7' },
          { en: 'Find and fix every bug.', th: 'หาและแก้บั๊กให้ครบทุกจุด' },
          { en: 'Press [Run] again, then [Check].', th: 'กด [รัน] อีกครั้ง แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'It shows prime.', th: 'จอขึ้น prime' },
        why: { en: 'You\'ll fix a loop that uses else for not found.', th: 'จะได้แก้ลูปที่ใช้ else ตอนหาไม่เจอ' },
      },
      hint: {
        en: 'Press \'Run\' with 7: prime comes out again and again. Where must else stand to run once, after the loop? What stops the loop at the first divisor?',
        th: 'กด \'รัน\' ด้วย 7 จะเห็น prime ออกมาซ้ำหลายครั้ง else ต้องอยู่ตรงไหนจึงจะทำงานครั้งเดียวหลังลูป และอะไรที่หยุดลูปตรงตัวหารตัวแรก',
      },
      ask: {
        kind: 'code',
        mode: 'fix',
        showHow: 'partial',
        starter: 'n = int(input())\nfor d in range(2, n):\n    if n % d == 0:\n        print(\'divisible by\', d)\n    else:\n        print(\'prime\')\n',
        visibleCases: [{ id: 'case-1', input: ['7'], expected: ['prime'] }],
        skeleton: 'n = int(input())\nfor d in range(2, n):\n    if n % d == 0:\n        print(\'divisible by\', d)\n        # stop at the first divisor\n        ___\n# this else lines up with for: it runs only when the loop ends without break\nelse:\n    print(___)\n',
        skeletonTh: 'n = int(input())\nfor d in range(2, n):\n    if n % d == 0:\n        print(\'divisible by\', d)\n        # หยุดที่ตัวหารตัวแรก\n        ___\n# else นี้ตรงกับ for: ทำงานเฉพาะตอนที่ลูปจบโดยไม่มี break\nelse:\n    print(___)\n',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 5,
      prompt: {
        en: 'Write a program. Read a word. Find the first vowel (a, e, i, o or u): print its position and the letter, like 1 o for the word tower, and stop looking. If the word has no vowel, print no vowel (use the loop\'s else).\nYou have: an editor with lines that start with #. They list the steps (these are notes, not code that runs).\nDone when: you enter rhythm and the screen shows no vowel.\nCheck: press \'Run\' to try the example. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to write a program that uses loops with else.',
        th: '{learner} ช่วยเขียนโปรแกรม รับคำ 1 คำ หาสระตัวแรก (a, e, i, o หรือ u) แล้วพิมพ์ตำแหน่งและตัวอักษรนั้น เช่น 1 o สำหรับคำว่า tower แล้วเลิกหา ถ้าคำนั้นไม่มีสระเลย ให้พิมพ์ no vowel (ใช้ else ของลูป)\nสิ่งที่มีให้: ช่องเขียนโค้ดที่มีบรรทัดขึ้นต้นด้วย # บอกขั้นตอนไว้ให้ (บรรทัดพวกนี้เป็นโน้ต ไม่ทำงาน)\nเสร็จเมื่อ: ป้อน rhythm แล้วจอขึ้น no vowel\nตรวจ: กด \'รัน\' ลองกับตัวอย่างก่อน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การเขียนโปรแกรมที่ใช้ลูปที่มี else',
      },
      task: {
        chip: { en: 'Write · the first vowel', th: 'เขียนเอง · สระตัวแรก' },
        look: 'blocks',
        goal: { en: 'Print the first vowel and its place.', th: 'พิมพ์สระตัวแรกและตำแหน่งของมัน' },
        steps: [
          { en: 'Follow the # notes in the editor.', th: 'ทำตามโน้ต # ในช่องเขียนโค้ด' },
          { en: 'Press [Run] and enter rhythm.', th: 'กด [รัน] แล้วป้อน rhythm' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'It shows \'no vowel\'.', th: 'จอขึ้น \'no vowel\'' },
        why: { en: 'You\'ll use the loop\'s else when nothing is found.', th: 'จะได้ใช้ else ของลูปตอนหาไม่เจอ' },
      },
      hint: {
        en: 'Loop over the positions with range(len(w)); w[i] in \'aeiou\' tests for a vowel. break when found; the loop\'s else prints no vowel.',
        th: 'วนตามตำแหน่งด้วย range(len(w)) และใช้ w[i] in \'aeiou\' ตรวจว่าเป็นสระ เจอแล้ว break ส่วน else ของลูปพิมพ์ no vowel',
      },
      ask: {
        kind: 'code',
        mode: 'write',
        showHow: 'partial',
        starter: '# 1. Read the word\n\n# 2. Look at each position: stop at the first vowel and print it\n\n# 3. The loop\'s else: no vowel\n',
        visibleCases: [{ id: 'case-1', input: ['rhythm'], expected: ['no vowel'] }],
        skeleton: 'w = input()\nfor i in range(len(w)):\n    if w[i] in \'aeiou\':\n        print(i, w[i])\n        # found: stop looking\n        ___\n# lined up with for: runs only if no break happened\nelse:\n    print(___)\n',
        skeletonTh: 'w = input()\nfor i in range(len(w)):\n    if w[i] in \'aeiou\':\n        print(i, w[i])\n        # เจอแล้ว: เลิกหา\n        ___\n# ตรงกับ for: ทำงานเฉพาะเมื่อไม่มี break\nelse:\n    print(___)\n',
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      program: 'challenge',
      points: 5,
      source: {
        en: 'HKICO Final Round 2024-2025 (Python), question 10: the code and the 5 choices as printed.',
        th: 'HKICO รอบชิงชนะเลิศ 2024-2025 (Python) ข้อ 10: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'Solve this challenge from a real HKICO paper. end=", " prints a comma and a space instead of a new line.\nWhich of the following will be printed after the execution of the following script?\nYou have: the code, 5 answers to pick from, and \'Hint 1\' below if you get stuck.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to solve a real exam question on loops with else.',
        th: 'ลองแก้โจทย์ท้าทายจากข้อสอบ HKICO จริงข้อนี้ end=", " พิมพ์จุลภาคกับช่องว่างแทนการขึ้นบรรทัดใหม่\nWhich of the following will be printed after the execution of the following script?\nรันสคริปต์นี้แล้ว จอจะพิมพ์ข้อใดออกมา\nสิ่งที่มีให้: โค้ด คำตอบให้เลือก 5 ข้อ และ \'คำใบ้ 1\' ด้านล่างถ้าติด\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การแก้ข้อสอบจริงเรื่องลูปที่มี else',
      },
      task: {
        chip: { en: 'Challenge · a real HKICO question', th: 'ท้าทาย · ข้อสอบ HKICO จริง' },
        look: 'blocks',
        goal: { en: 'Real HKICO question: what does it print?', th: 'ข้อสอบ HKICO จริง: โค้ดพิมพ์อะไรออกมา' },
        steps: [
          { en: 'end=", " keeps it on one line.', th: 'end=", " ทำให้พิมพ์ต่อในบรรทัดเดียว' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? [Hint 1] is free.', th: 'ติดอยู่ใช่ไหม เปิด [คำใบ้ 1] ได้ฟรี' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll solve a real exam question on loops with else.', th: 'จะได้แก้ข้อสอบจริงเรื่องลูปที่มี else' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '0, 1, 2, 3,', th: '0, 1, 2, 3,' },
            note: { en: 'Follow i round by round: in the round that meets break, is i printed first?', th: 'ไล่ i ทีละรอบ ในรอบที่เจอ break ได้พิมพ์ i ก่อนหรือเปล่า' },
          },
          {
            id: 'b',
            text: { en: '0, 1, 2,', th: '0, 1, 2,' },
            note: {
              en: 'Each round prints i, then adds 1. When i becomes 3, break ends the loop, and break skips the while\'s else, so no 0 is printed. (Python also prints a space after the last comma.)',
              th: 'แต่ละรอบพิมพ์ i แล้วบวก 1 พอ i เป็น 3 คำสั่ง break จบลูป และ break ข้าม else ของ while จึงไม่พิมพ์ 0 (Python พิมพ์ช่องว่างต่อท้ายจุลภาคตัวสุดท้ายด้วย)',
            },
          },
          {
            id: 'c',
            text: { en: '1, 2, 3,', th: '1, 2, 3,' },
            note: { en: 'print comes before i += 1: check which i the first round prints.', th: 'print อยู่ก่อน i += 1 ลองเช็กว่ารอบแรกพิมพ์ i ค่าไหน' },
          },
          { id: 'd', text: { en: '3, 2, 1,', th: '3, 2, 1,' }, note: { en: 'i counts up from 0; nothing here counts down.', th: 'i นับขึ้นจาก 0 ไม่มีอะไรในข้อนี้นับถอยหลัง' } },
          {
            id: 'e',
            text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' },
            note: {
              en: 'One of the cards above matches; the paper only leaves out the space Python prints after the last comma.',
              th: 'ข้อข้างบนข้อหนึ่งตรงแล้ว ข้อสอบแค่ไม่ได้แสดงช่องว่างที่ Python พิมพ์ต่อท้ายจุลภาคตัวสุดท้าย',
            },
          },
        ],
      },
    },
  ],
  hints: [
    {
      en: 'Follow i round by round. break ends the loop; a while loop\'s else runs only when the condition becomes False, never after break.',
      th: 'ไล่ i ทีละรอบ break จบลูป ส่วน else ของ while ทำงานเฉพาะตอนที่เงื่อนไขเป็น False ไม่ทำงานหลัง break',
      math: [{ en: 'print(i, end=", ") → i, then ", " (no new line)', th: 'print(i, end=", ") → i ตามด้วย ", " (ไม่ขึ้นบรรทัดใหม่)' }],
    },
    {
      en: 'Round by round:',
      th: 'ทีละรอบ:',
      math: [
        { en: 'i = 0, 1, 2: each is printed, then i grows', th: 'i = 0, 1, 2: พิมพ์แต่ละตัว แล้ว i เพิ่มขึ้น' },
        { en: 'after 2 is printed, i becomes 3 → break', th: 'หลังพิมพ์ 2 แล้ว i เป็น 3 → break' },
        { en: 'break skips the else, so 0 is not printed: 0, 1, 2,. Answer: B', th: 'break ข้าม else จึงไม่พิมพ์ 0 ได้ 0, 1, 2, ตอบข้อ B' },
      ],
    },
  ],
  recap: {
    en: 'A for or while loop can have an else, lined up with the loop. It runs once, after the loop ends normally: the items run out or the condition becomes False. A break skips it. Search pattern: break when found, and let the else say not found.',
    th: 'ลูป for หรือ while มี else ได้ โดยวางตรงกับลูป else ทำงาน 1 ครั้งหลังลูปจบตามปกติ คือสมาชิกหมดหรือเงื่อนไขเป็น False ถ้าลูปจบด้วย break จะข้าม else รูปแบบการค้นหา: เจอแล้ว break และให้ else บอกว่าไม่เจอ',
  },
  notePrompt: { en: 'When does a loop\'s else run, and when is it skipped?', th: 'else ของลูปทำงานเมื่อไหร่ และ Python ข้าม else เมื่อไหร่' },
  trap: {
    line: 7,
    code: 'else:',
    habit: null,
    trap: { en: 'Thinking a loop\'s else always runs after the loop, so 0 is printed too.', th: 'คิดว่า else ของลูปทำงานหลังลูปเสมอ จึงพิมพ์ 0 ด้วย' },
    rule: { en: 'A loop\'s else runs only when the loop ends normally; break skips it.', th: 'else ของลูปทำงานเฉพาะเมื่อลูปจบตามปกติ ถ้าจบด้วย break จะข้าม else' },
  },
};
