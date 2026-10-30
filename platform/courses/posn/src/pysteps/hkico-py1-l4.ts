// HKICO PY1 L4: Text: join, repeat and input (HKICO Python module 1, operators and strings; the Owner-approved plan of
// 19 Oct). Our own HKICO-style steps with 5 cards (A-E), fix and write code steps, and the challenge on
// HKICO Python Preliminary Round 2021-2022 sample paper (0.2), question 3 with its code and 5 choices as printed.
// Recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/hkico-py1-l4.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoPy1L4: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-py1-l4',
  module: 'hkico-py-operators',
  order: 4,
  time: 20,
  language: 'python',
  title: { en: 'Text: join, repeat and input', th: 'ข้อความ: ต่อ ทำซ้ำ และ input' },
  story: {
    en: 'The keeper paints signal words on the Beacon wall. Wun learns that + joins words, * repeats them, and input() always hands over text, even when it looks like a number.',
    th: 'ผู้ดูแลทาสีคำสัญญาณบนผนังประภาคาร วุ้นเรียนรู้ว่า + ต่อคำ * ทำซ้ำคำ และ input() ให้ข้อความออกมาเสมอ แม้จะดูเหมือนตัวเลข',
  },
  steps: [
    {
      id: 'predict',
      phase: 'predict',
      program: 'predict',
      points: 0,
      prompt: {
        en: 'Read the code and guess what it prints. This one has no points.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if your guess was right.\nYou\'ll learn: how much you already know about joining text, repeating it and input.',
        th: 'อ่านโค้ด แล้วลองทายว่าจอจะพิมพ์อะไร ข้อนี้ไม่คิดคะแนน\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: {learner} เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าทายถูกไหม\nสิ่งที่จะได้เรียนรู้: {learner} รู้เรื่องการต่อข้อความ การทำซ้ำ และ input มากแค่ไหนแล้ว',
      },
      task: {
        chip: { en: 'Guess · + and * on text', th: 'ลองทาย · + และ * กับข้อความ' },
        look: 'blocks',
        goal: { en: 'What does this code print? Have a guess.', th: 'โค้ดนี้พิมพ์อะไร ลองทายดู' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'You picked 1 card and pressed [Check].', th: 'เลือก 1 ข้อและกด [ตรวจคำตอบ] แล้ว' },
        why: { en: 'You\'ll find out what you already know about joining and repeating text.', th: 'จะได้รู้ว่าตอนนี้รู้เรื่องการต่อและทำซ้ำข้อความแค่ไหนแล้ว' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '45 444', th: '45 444' },
            note: { en: 'a and b are text, so + joins them and * 3 repeats "4" three times.', th: 'a กับ b เป็นข้อความ + จึงต่อกัน และ * 3 ทำซ้ำ "4" สามครั้ง' },
          },
          {
            id: 'b',
            text: { en: '9 12', th: '9 12' },
            note: { en: 'The quotes make "4" and "5" text, not numbers.', th: 'เครื่องหมายคำพูดทำให้ "4" กับ "5" เป็นข้อความ ไม่ใช่ตัวเลข' },
          },
          { id: 'c', text: { en: '45 12', th: '45 12' }, note: { en: 'That multiplies "4" as if it were a number. * with text repeats it instead.', th: 'แบบนั้นคูณ "4" เหมือนเป็นตัวเลข แต่ * กับข้อความคือการทำซ้ำ' } },
          { id: 'd', text: { en: '9 444', th: '9 444' }, note: { en: 'That adds "4" and "5" like numbers. + with two texts joins them instead.', th: 'แบบนั้นบวก "4" กับ "5" เหมือนเป็นตัวเลข แต่ + กับข้อความสองข้อความคือการต่อกัน' } },
          {
            id: 'e',
            text: { en: 'Error', th: 'Error' },
            note: { en: 'Text + text and text * whole number both work.', th: 'ข้อความ + ข้อความ และข้อความ * จำนวนเต็ม ทำได้ทั้งคู่' },
          },
        ],
      },
    },
    {
      id: 'repeat',
      phase: 'learn',
      program: 'repeat',
      runner: 'repeat',
      points: 2,
      prompt: {
        en: 'Press \'Next line\' until the program finishes. Then tick the 2 true sentences.\nYou have: the program, its boxes, and 4 sentences.\nDone when: 2 sentences are ticked.\nCheck: press \'Check\' to see if both are right.\nYou\'ll learn: to follow joining text, repeating text and input(), one line at a time.',
        th: 'กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ แล้วติ๊ก 2 ข้อที่ถูก\nสิ่งที่มีให้: โปรแกรม กล่องเก็บค่า และประโยค 4 ข้อ\nเสร็จเมื่อ: ติ๊กครบ 2 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกทั้ง 2 ข้อไหม\nสิ่งที่จะได้เรียนรู้: การไล่ดูโค้ดเรื่องการต่อข้อความ การทำซ้ำ และ input ทีละบรรทัด',
      },
      task: {
        chip: { en: 'Learn · repeating text', th: 'เรียนรู้ · ทำซ้ำข้อความ' },
        look: 'next',
        goal: { en: 'Which 2 sentences about this program are true?', th: 'ประโยค 2 ข้อไหนที่ถูกกับโปรแกรมนี้' },
        steps: [
          { en: 'Press [Next line] until the end.', th: 'กด [บรรทัดถัดไป] จนจบ' },
          { en: 'Watch word and line in the boxes.', th: 'ดูค่า word และ line ในกล่อง' },
          { en: 'Tick 2, then press [Check].', th: 'ติ๊ก 2 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your 2 ticks match what the program did.', th: '2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำ' },
        why: { en: 'You\'ll follow joining and repeating text one line at a time.', th: 'จะได้ไล่ดูการต่อและทำซ้ำข้อความทีละบรรทัด' },
      },
      hint: { en: '* comes before +, just as with numbers.', th: '* ทำก่อน + เหมือนกับตัวเลข' },
      ask: {
        kind: 'choice',
        mode: 'true',
        many: true,
        count: 2,
        options: [
          {
            id: 'a',
            text: { en: 'len(line) counts the words, so it is 1.', th: 'len(line) นับจำนวนคำ จึงได้ 1' },
            note: { en: 'len counts characters: 6 letters and the !, 7.', th: 'len นับจำนวนอักขระ: ตัวอักษร 6 ตัวกับ ! รวมเป็น 7' },
          },
          { id: 'b', text: { en: '* repeats the text.', th: '* ทำซ้ำข้อความ' }, note: { en: '"py" * 3 is pypypy.', th: '"py" * 3 ได้ pypypy' } },
          {
            id: 'c',
            text: { en: 'word * 3 + "!" repeats the ! three times too.', th: 'word * 3 + "!" ทำซ้ำ ! สามครั้งด้วย' },
            note: { en: '* is done first, on word only; the ! is added once.', th: '* ทำก่อนกับ word เท่านั้น ส่วน ! ต่อท้ายแค่ครั้งเดียว' },
          },
          {
            id: 'd',
            text: { en: 'upper() gives the text in capitals.', th: 'upper() ให้ข้อความที่เป็นตัวพิมพ์ใหญ่' },
            note: { en: 'PYPYPY! (the ! stays as it is).', th: 'PYPYPY! (เครื่องหมาย ! คงเดิม)' },
          },
        ],
      },
    },
    {
      id: 'twice',
      phase: 'practise',
      program: 'twice',
      points: 2,
      prompt: {
        en: 'Work out what the code prints.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses joining text, repeating it and input.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: {learner} เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้การต่อข้อความ การทำซ้ำ และ input',
      },
      task: {
        chip: { en: 'Practise · text times a number', th: 'ฝึก · ข้อความคูณตัวเลข' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll see how * repeats text, whichever side the number is on.', th: 'จะได้เห็นว่า * ทำซ้ำข้อความยังไง ไม่ว่าตัวเลขอยู่ข้างไหน' },
      },
      hint: {
        en: 'Work left to right: "ab" * 2 first, then * 2 again. The number may come before the text.',
        th: 'คิดจากซ้ายไปขวา: "ab" * 2 ก่อน แล้ว * 2 อีกครั้ง ตัวเลขจะอยู่หน้าข้อความก็ได้',
        math: [{ en: '("ab" * 2) * 2 = "ab" * 4', th: '("ab" * 2) * 2 = "ab" * 4' }],
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          { id: 'a', text: { en: 'ababc ababc', th: 'ababc ababc' }, note: { en: 'That stops after the first * 2. Look again: there is a second * 2 to do.', th: 'แบบนั้นหยุดหลัง * 2 ครั้งแรก ลองดูอีกที ยังมี * 2 ครั้งที่สองต้องทำ' } },
          {
            id: 'b',
            text: { en: 'ababababc abcabc', th: 'ababababc abcabc' },
            note: { en: 'That is 2 * ("ab" + "c"). * comes before +.', th: 'นั่นคือผลของ 2 * ("ab" + "c") แต่ * ทำก่อน +' },
          },
          {
            id: 'c',
            text: { en: 'ababababc ababc', th: 'ababababc ababc' },
            note: { en: '"ab" * 2 * 2 is "ab" four times, then c. 2 * "ab" is abab, then c.', th: '"ab" * 2 * 2 คือ "ab" สี่ครั้ง แล้วต่อ c ส่วน 2 * "ab" ได้ abab แล้วต่อ c' },
          },
          {
            id: 'd',
            text: { en: 'Error', th: 'Error' },
            note: { en: 'Text times a whole number works, and so does a whole number times text.', th: 'ข้อความคูณจำนวนเต็มทำได้ และจำนวนเต็มคูณข้อความก็ทำได้' },
          },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
        ],
      },
    },
    {
      id: 'str',
      phase: 'practise',
      program: 'str',
      points: 2,
      prompt: {
        en: 'Work out what the code prints.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses joining text, repeating it and input.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: {learner} เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้การต่อข้อความ การทำซ้ำ และ input',
      },
      task: {
        chip: { en: 'Practise · str()', th: 'ฝึก · str()' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll see how str() turns a number into text.', th: 'จะได้เห็นว่า str() เปลี่ยนตัวเลขเป็นข้อความยังไง' },
      },
      hint: { en: 'str() turns the number 6 into the text "6". "3" * 2 repeats the text.', th: 'str() เปลี่ยนเลข 6 เป็นข้อความ "6" และ "3" * 2 ทำซ้ำข้อความ' },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'n=6 n=33', th: 'n=6 n=33' },
            note: { en: 'n * 2 is the number 6, made into text by str(). "3" * 2 is the text 33.', th: 'n * 2 คือเลข 6 ที่ str() เปลี่ยนเป็นข้อความ ส่วน "3" * 2 คือข้อความ 33' },
          },
          { id: 'b', text: { en: 'n=6 n=6', th: 'n=6 n=6' }, note: { en: 'That multiplies "3" as if it were a number. Look at the quotes: "3" is text.', th: 'แบบนั้นคูณ "3" เหมือนเป็นตัวเลข ลองดูเครื่องหมายคำพูด "3" เป็นข้อความ' } },
          {
            id: 'c',
            text: { en: 'n=33 n=33', th: 'n=33 n=33' },
            note: { en: 'That repeats n like text. n has no quotes, so it is a number, and str() comes after the *.', th: 'แบบนั้นทำซ้ำ n เหมือนเป็นข้อความ แต่ n ไม่มีเครื่องหมายคำพูด จึงเป็นตัวเลข และ str() ทำหลัง *' },
          },
          { id: 'd', text: { en: 'n=6 n=3n=3', th: 'n=6 n=3n=3' }, note: { en: '* is done before +, so only "3" is repeated.', th: '* ทำก่อน + จึงทำซ้ำแค่ "3"' } },
          {
            id: 'e',
            text: { en: 'Error', th: 'Error' },
            note: {
              en: 'str() makes the number text, so the + works. Without str() it would stop with a TypeError.',
              th: 'str() เปลี่ยนตัวเลขเป็นข้อความ + จึงทำได้ ถ้าไม่มี str() จะหยุดพร้อม TypeError',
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
        en: 'Fix the program. It should do this: Read a word w, then a whole number k (0 or more). Print w repeated k times, then the length of that repeated text.\nYou have: a program that tries to do this but has more than one bug.\nDone when: you enter ha and 3, and the screen shows hahaha 6.\nCheck: press \'Run\' first to see what goes wrong. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to find and fix bugs in code that uses joining text, repeating it and input.',
        th: '{learner} ช่วยแก้โปรแกรมให้ทำงานแบบนี้: รับคำ w แล้วตามด้วยจำนวนเต็ม k (ตั้งแต่ 0 ขึ้นไป) พิมพ์ w ซ้ำ k ครั้ง แล้วตามด้วยความยาวของข้อความที่ซ้ำนั้น\nสิ่งที่มีให้: โปรแกรมที่พยายามทำงานนี้ แต่มีบั๊ก (จุดที่เขียนผิด) มากกว่า 1 ที่\nเสร็จเมื่อ: ป้อน ha และ 3 แล้วจอขึ้น hahaha 6\nตรวจ: กด \'รัน\' ดูก่อนว่าผิดตรงไหน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การหาและแก้บั๊กในโค้ดที่ใช้การต่อข้อความ การทำซ้ำ และ input',
      },
      task: {
        chip: { en: 'Fix · repeat a word', th: 'แก้บั๊ก · ทำซ้ำคำ' },
        look: 'blocks',
        goal: { en: 'Print w k times, then that text\'s length.', th: 'พิมพ์ w ซ้ำ k ครั้ง แล้วพิมพ์ความยาวของข้อความนั้น' },
        steps: [
          { en: 'Press [Run] and enter ha and 3.', th: 'กด [รัน] แล้วป้อน ha และ 3' },
          { en: 'Find and fix every bug.', th: 'หาและแก้บั๊กให้ครบทุกจุด' },
          { en: 'Press [Run] again, then [Check].', th: 'กด [รัน] อีกครั้ง แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Enter ha and 3: it shows hahaha 6.', th: 'ป้อน ha และ 3 จอขึ้น hahaha 6' },
        why: { en: 'You\'ll fix what input() gives and whose length is printed.', th: 'จะได้แก้ค่าที่ input() ให้มา และเลือกความยาวให้ถูกตัว' },
      },
      hint: {
        en: 'Press \'Run\': it stops with a TypeError on line 3. What does input() hand over? And whose length should be printed?',
        th: 'กด \'รัน\' โปรแกรมหยุดพร้อม TypeError ที่บรรทัด 3 input() ให้ค่าอะไรออกมา และต้องพิมพ์ความยาวของอะไร',
        math: [{ en: 'text * text → TypeError; text * int → repeat', th: 'ข้อความ * ข้อความ → TypeError; ข้อความ * จำนวนเต็ม → ทำซ้ำ' }],
      },
      ask: {
        kind: 'code',
        mode: 'fix',
        showHow: 'partial',
        starter: 'w = input()\nk = input()\ns = w * k\nprint(s, len(w))\n',
        visibleCases: [{ id: 'case-1', input: ['ha', '3'], expected: ['hahaha 6'] }],
        skeleton: 'w = input()\n# check: is k a number or text?\nk = ___\ns = w * k\n# check: the length of which text?\nprint(s, len(___))\n',
        skeletonTh: 'w = input()\n# ตรวจดู: k เป็นตัวเลขหรือข้อความ\nk = ___\ns = w * k\n# ตรวจดู: ความยาวของข้อความไหน\nprint(s, len(___))\n',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 5,
      prompt: {
        en: 'Write a program. Read a first name, then a last name. Print the last name in capitals, a comma and a space, then the first name with only its first letter in capitals.\nYou have: an editor with lines that start with #. They list the steps (these are notes, not code that runs).\nDone when: you enter ada and lovelace, and the screen shows LOVELACE, Ada.\nCheck: press \'Run\' to try the example. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to write a program that uses joining text, repeating it and input.',
        th: '{learner} ช่วยเขียนโปรแกรม รับชื่อ แล้วตามด้วยนามสกุล พิมพ์นามสกุลเป็นตัวพิมพ์ใหญ่ทั้งหมด ตามด้วยจุลภาคและช่องว่าง แล้วตามด้วยชื่อที่มีแค่ตัวอักษรแรกเป็นตัวพิมพ์ใหญ่\nสิ่งที่มีให้: ช่องเขียนโค้ดที่มีบรรทัดขึ้นต้นด้วย # บอกขั้นตอนไว้ให้ (บรรทัดพวกนี้เป็นโน้ต ไม่ทำงาน)\nเสร็จเมื่อ: ป้อน ada และ lovelace แล้วจอขึ้น LOVELACE, Ada\nตรวจ: กด \'รัน\' ลองกับตัวอย่างก่อน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การเขียนโปรแกรมที่ใช้การต่อข้อความ การทำซ้ำ และ input',
      },
      task: {
        chip: { en: 'Write · tidy a name', th: 'เขียนเอง · จัดรูปแบบชื่อ' },
        look: 'blocks',
        goal: { en: 'Print the last name in capitals, then the first name.', th: 'พิมพ์นามสกุลเป็นตัวพิมพ์ใหญ่ แล้วตามด้วยชื่อ' },
        steps: [
          { en: 'Follow the # notes in the editor.', th: 'ทำตามโน้ต # ในช่องเขียนโค้ด' },
          { en: 'Press [Run] and enter ada, then lovelace.', th: 'กด [รัน] แล้วป้อน ada ตามด้วย lovelace' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'The screen shows LOVELACE, Ada.', th: 'จอขึ้น LOVELACE, Ada' },
        why: { en: 'You\'ll use upper() and capitalize() to tidy a name.', th: 'จะได้ใช้ upper() และ capitalize() จัดรูปแบบชื่อ' },
      },
      hint: {
        en: 'upper() makes every letter a capital. capitalize() makes the first letter a capital and the rest small.',
        th: 'upper() ทำให้ทุกตัวเป็นตัวพิมพ์ใหญ่ ส่วน capitalize() ทำให้ตัวแรกเป็นตัวพิมพ์ใหญ่ และตัวที่เหลือเป็นตัวพิมพ์เล็ก',
      },
      ask: {
        kind: 'code',
        mode: 'write',
        starter: '# 1. Read the first name, then the last name\n\n# 2. Join: LAST NAME in capitals + ", " + First name\n\n# 3. Print it\n',
        visibleCases: [{ id: 'case-1', input: ['ada', 'lovelace'], expected: ['LOVELACE, Ada'] }],
        skeleton: '# 1. Read the first name, then the last name\nfirst = input()\nlast = input()\n# 2-3. Join and print\nprint(last.___() + ", " + first.___())\n',
        skeletonTh: '# 1. รับชื่อ แล้วตามด้วยนามสกุล\nfirst = input()\nlast = input()\n# 2-3. ต่อข้อความแล้วพิมพ์\nprint(last.___() + ", " + first.___())\n',
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      program: 'challenge',
      points: 5,
      source: {
        en: 'HKICO Python Preliminary Round 2021-2022 sample paper (0.2), question 3: the code and the 5 choices as printed.',
        th: 'ข้อสอบตัวอย่าง HKICO Python รอบคัดเลือก 2021-2022 (ชุด 0.2) ข้อ 3: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'Solve this challenge from a real HKICO paper. A name is repeated, and repeated again.\nWhat is the output of the following code?\nYou have: the code, 5 answers to pick from, and \'Hint 1\' below if you get stuck.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to solve a real exam question on joining text, repeating it and input.',
        th: 'ลองแก้โจทย์ท้าทายจากข้อสอบ HKICO จริงข้อนี้ โค้ดทำชื่อซ้ำ แล้วทำซ้ำอีกครั้ง\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด คำตอบให้เลือก 5 ข้อ และ \'คำใบ้ 1\' ด้านล่างถ้าติด\nเสร็จเมื่อ: {learner} เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การแก้ข้อสอบจริงเรื่องการต่อข้อความ การทำซ้ำ และ input',
      },
      task: {
        chip: { en: 'Challenge · a real HKICO question', th: 'ท้าทาย · ข้อสอบ HKICO จริง' },
        look: 'blocks',
        goal: { en: 'A real HKICO question: what does the code print?', th: 'ข้อสอบ HKICO จริง: โค้ดพิมพ์อะไรออกมา' },
        steps: [
          { en: 'Work out the repeats from left to right.', th: 'คิดการทำซ้ำจากซ้ายไปขวา' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? [Hint 1] is free.', th: 'ติดอยู่ใช่ไหม เปิด [คำใบ้ 1] ได้ฟรี' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll solve a real exam question on repeating text.', th: 'จะได้แก้ข้อสอบจริงเรื่องการทำซ้ำข้อความ' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'James', th: 'James' },
            note: { en: '* repeats the text, so the name appears more than once.', th: '* ทำซ้ำข้อความ ชื่อจึงปรากฏมากกว่า 1 ครั้ง' },
          },
          {
            id: 'b',
            text: { en: 'JamesJamesJamesJamesJamesJames', th: 'JamesJamesJamesJamesJamesJames' },
            note: { en: '"James" * 2 is two names; * 3 repeats those, so 2 × 3 = 6 names.', th: '"James" * 2 ได้ 2 ชื่อ แล้ว * 3 ทำซ้ำอีก จึงได้ 2 × 3 = 6 ชื่อ' },
          },
          {
            id: 'c',
            text: { en: 'JamesJamesJamesJamesJames', th: 'JamesJamesJamesJamesJames' },
            note: { en: 'That adds the repeats, 2 + 3. Repeating a repeat does not add: think again.', th: 'แบบนั้นนำจำนวนการทำซ้ำมาบวกกัน (2 + 3) แต่การทำซ้ำของการทำซ้ำไม่ใช่การบวก ลองคิดอีกที' },
          },
          {
            id: 'd',
            text: { en: 'Error: invalid syntax', th: 'Error: invalid syntax' },
            note: { en: 'Two * in a row with text works, and the extra spaces do not matter.', th: 'ใช้ * สองครั้งต่อกันกับข้อความได้ และช่องว่างที่เกินมาไม่มีผล' },
          },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
        ],
      },
    },
  ],
  hints: [
    {
      en: 'Work left to right. Each * multiplies how many times the name appears.',
      th: 'คิดจากซ้ายไปขวา * แต่ละครั้งคูณจำนวนครั้งที่ชื่อปรากฏ',
      math: [{ en: '("James" * 2) * 3 = "James" * (2 × 3)', th: '("James" * 2) * 3 = "James" * (2 × 3)' }],
    },
    {
      en: 'Step by step:',
      th: 'ทีละขั้น:',
      math: [
        { en: '"James" * 2 = JamesJames', th: '"James" * 2 = JamesJames' },
        { en: 'JamesJames * 3 = 6 names', th: 'JamesJames * 3 = 6 ชื่อ' },
        { en: 'JamesJamesJamesJamesJamesJames. Answer: B', th: 'JamesJamesJamesJamesJamesJames ตอบข้อ B' },
      ],
    },
  ],
  recap: {
    en: '+ joins texts and * repeats a text, worked left to right, with * before +. input() always gives text: entering 4 and 5 and adding them gives 45, not 9; int() and str() change the type, and text + number stops with a TypeError. len() counts characters; upper(), lower() and capitalize() give new text.',
    th: '+ ต่อข้อความ และ * ทำซ้ำข้อความ คิดจากซ้ายไปขวา โดย * ทำก่อน + input() ให้ข้อความเสมอ ถ้าป้อน 4 กับ 5 แล้วบวกกันจะได้ 45 ไม่ใช่ 9 int() และ str() เปลี่ยนชนิดข้อมูล และข้อความ + ตัวเลขจะหยุดพร้อม TypeError len() นับจำนวนอักขระ ส่วน upper(), lower() และ capitalize() ให้ข้อความใหม่',
  },
  notePrompt: { en: 'When is + adding, and when is it joining?', th: '+ เป็นการบวกเมื่อไร และเป็นการต่อข้อความเมื่อไร' },
  trap: {
    line: 1,
    code: 'var = "James" * 2  * 3',
    habit: null,
    trap: { en: 'Adding the repeats (2 + 3 = 5 names) instead of multiplying.', th: 'นำจำนวนการทำซ้ำมาบวกกัน (2 + 3 = 5 ชื่อ) แทนที่จะคูณ' },
    rule: { en: 'Repeating a repeat multiplies: "James" * 2 * 3 is "James" * 6.', th: 'การทำซ้ำของการทำซ้ำคือการคูณ: "James" * 2 * 3 คือ "James" * 6' },
  },
};
