// HKICO PY2 L2: List traps: same list, sort and sorted (HKICO Python module 2, lists, tuples, dicts and sets; the Owner-approved
// module 2 plan). Our own HKICO-style steps with 5 cards (A-E), fix and write code steps, and the challenge on
// HKICO Final Round 2023-2024 (Python), question 8 with its code and 5 choices as printed.
// Recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/hkico-py2-l2.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoPy2L2: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-py2-l2',
  module: 'hkico-py-collections',
  order: 2,
  time: 20,
  language: 'python',
  title: { en: 'List traps: same list, sort and sorted', th: 'กับดักของลิสต์: ลิสต์เดียวกัน sort และ sorted' },
  story: {
    en: 'At the supply tent, Pong watches two helpers share one supply list. When one of them changes it, the other sees the change too: it is the same list with two names.',
    th: 'ที่เต็นท์เสบียง ป๋องดูผู้ช่วย 2 คนใช้ลิสต์เสบียง (list: รายการของหลายค่า) ร่วมกัน พอคนหนึ่งแก้ลิสต์ อีกคนก็เห็นการเปลี่ยนแปลงด้วย เพราะเป็นลิสต์เดียวกันที่มี 2 ชื่อ',
  },
  steps: [
    {
      id: 'predict',
      phase: 'predict',
      program: 'predict',
      points: 0,
      prompt: {
        en: 'Read the code and guess what it prints. This one has no points.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if your guess was right.\nYou\'ll learn: how much you already know about shared lists, sort and sorted.',
        th: 'อ่านโค้ด แล้วลองทายว่าจอจะพิมพ์อะไร ข้อนี้ไม่คิดคะแนน\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าทายถูกไหม\nสิ่งที่จะได้เรียนรู้: ตัวเองรู้เรื่องลิสต์ที่ใช้ร่วมกัน sort และ sorted มากแค่ไหนแล้ว',
      },
      task: {
        chip: { en: 'Guess · sort and sorted', th: 'ลองทาย · sort และ sorted' },
        look: 'blocks',
        goal: { en: 'What does this code print? Have a guess.', th: 'โค้ดนี้พิมพ์อะไร ลองทายดู' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'You picked 1 card and pressed [Check].', th: 'เลือก 1 ข้อและกด [ตรวจคำตอบ] แล้ว' },
        why: { en: 'You\'ll find out what you already know about sorted().', th: 'จะได้รู้ว่าตอนนี้รู้เรื่อง sorted() แค่ไหนแล้ว' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '[1, 2, 3] [1, 2, 3]', th: '[1, 2, 3] [1, 2, 3]' },
            note: { en: 'sorted(a) makes a new list. Does it change a too? Re-check the first list.', th: 'sorted(a) สร้างลิสต์ใหม่ แล้ว a เปลี่ยนตามไหม ลองตรวจลิสต์แรกอีกที' },
          },
          {
            id: 'b',
            text: { en: '[3, 1, 2] [1, 2, 3]', th: '[3, 1, 2] [1, 2, 3]' },
            note: { en: 'sorted(a) gives a new sorted list and leaves a as it was.', th: 'sorted(a) ให้ลิสต์ใหม่ที่เรียงแล้ว และ a ยังเหมือนเดิม' },
          },
          {
            id: 'c',
            text: { en: '[3, 1, 2] None', th: '[3, 1, 2] None' },
            note: { en: 'None is what a.sort() gives back. sorted() gives back the new list.', th: 'None คือค่าที่ a.sort() ส่งกลับมา แต่ sorted() ส่งลิสต์ใหม่กลับมา' },
          },
          {
            id: 'd',
            text: { en: '[3, 1, 2] [3, 2, 1]', th: '[3, 1, 2] [3, 2, 1]' },
            note: {
              en: 'That is sorted(a, reverse=True). Without reverse, sorted goes from small to large.',
              th: 'นั่นคือ sorted(a, reverse=True) ถ้าไม่มี reverse sorted จะเรียงจากน้อยไปมาก',
            },
          },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'sorted() can sort this list of whole numbers.', th: 'sorted() เรียงลิสต์ของจำนวนเต็มนี้ได้' } },
        ],
      },
    },
    {
      id: 'names',
      phase: 'learn',
      program: 'names',
      runner: 'names',
      points: 2,
      prompt: {
        en: 'Press \'Next line\' until the program finishes. Then tick the 2 true sentences.\nYou have: the program, its boxes, and 4 sentences.\nDone when: 2 sentences are ticked.\nCheck: press \'Check\' to see if both are right.\nYou\'ll learn: to follow code with shared lists, sort and sorted one line at a time.',
        th: 'กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ แล้วติ๊ก 2 ข้อที่ถูก\nสิ่งที่มีให้: โปรแกรม กล่องเก็บค่า และประโยค 4 ข้อ\nเสร็จเมื่อ: ติ๊กครบ 2 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกทั้ง 2 ข้อไหม\nสิ่งที่จะได้เรียนรู้: การไล่ดูโค้ดเรื่องลิสต์ที่ใช้ร่วมกัน sort และ sorted ทีละบรรทัด',
      },
      task: {
        chip: { en: 'Learn · one list, two names', th: 'เรียนรู้ · ลิสต์เดียว สองชื่อ' },
        look: 'next',
        goal: { en: 'Which 2 sentences are true for this program?', th: 'ประโยค 2 ข้อไหนที่ถูกกับโปรแกรมนี้' },
        steps: [
          { en: 'Press [Next line] until the end.', th: 'กด [บรรทัดถัดไป] จนจบ' },
          { en: 'Watch a, b and c in the boxes.', th: 'ดูค่า a, b และ c ในกล่อง' },
          { en: 'Tick 2, then press [Check].', th: 'ติ๊ก 2 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your 2 ticks match what the program did.', th: '2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำ' },
        why: { en: 'You\'ll see when two names share one list.', th: 'จะได้เห็นว่าเมื่อไรสองชื่อใช้ลิสต์เดียวกัน' },
      },
      hint: { en: 'Draw one box for each list. Which names point at the same box?', th: 'วาดกล่อง 1 กล่องต่อ 1 ลิสต์ ชื่อไหนชี้ไปที่กล่องเดียวกัน' },
      ask: {
        kind: 'choice',
        mode: 'true',
        many: true,
        count: 2,
        options: [
          {
            id: 'a',
            text: { en: 'b = a gives the same list a second name, so b shows the 1 too.', th: 'b = a ทำให้ลิสต์เดียวกันมีชื่อที่สอง b จึงมี 1 ด้วย' },
            note: { en: 'There is one list with two names: append through a shows through b.', th: 'มีลิสต์เดียวแต่มี 2 ชื่อ เพิ่มผ่าน a ก็เห็นผ่าน b' },
          },
          {
            id: 'b',
            text: { en: 'c = a[:] is another name for the same list, like b.', th: 'c = a[:] เป็นอีกชื่อของลิสต์เดียวกัน เหมือน b' },
            note: { en: 'a[:] makes a new list (a copy), so c has no 1: [4, 2, 7].', th: 'a[:] สร้างลิสต์ใหม่ (สำเนา) c จึงไม่มี 1: [4, 2, 7]' },
          },
          {
            id: 'c',
            text: { en: 'a.sort() gives back the sorted list, so the second print shows [1, 2, 4, 7].', th: 'a.sort() ส่งลิสต์ที่เรียงแล้วกลับมา print ที่สองจึงขึ้น [1, 2, 4, 7]' },
            note: { en: 'sort() gives back None, so the second print shows None.', th: 'sort() ส่ง None กลับมา print ที่สองจึงขึ้น None' },
          },
          {
            id: 'd',
            text: { en: 'After a.sort(), a itself is in order.', th: 'หลัง a.sort() ตัว a เองเรียงลำดับแล้ว' },
            note: { en: 'The last line prints [1, 2, 4, 7]: sort() changed a.', th: 'บรรทัดสุดท้ายพิมพ์ [1, 2, 4, 7] เพราะ sort() เปลี่ยน a แล้ว' },
          },
        ],
      },
    },
    {
      id: 'join-repeat',
      phase: 'practise',
      program: 'join-repeat',
      points: 2,
      prompt: {
        en: 'Work out what the code prints.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses shared lists, sort and sorted.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้ลิสต์ที่ใช้ร่วมกัน sort และ sorted',
      },
      task: {
        chip: { en: 'Practise · + and * on lists', th: 'ฝึก · + และ * กับลิสต์' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'Work out the * first, then the +.', th: 'คิด * ก่อน แล้วค่อยคิด +' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll see how + and * build a new list.', th: 'จะได้เห็นว่า + และ * สร้างลิสต์ใหม่ยังไง' },
      },
      hint: { en: 'On lists, + joins two lists and * repeats a list. * is done before +.', th: 'สำหรับลิสต์ + ต่อลิสต์ 2 ลิสต์ และ * ทำซ้ำลิสต์ โดยทำ * ก่อน +' },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '[2, 4, 0] 3', th: '[2, 4, 0] 3' },
            note: { en: '* on a list repeats the list; it does not double each number.', th: '* กับลิสต์คือการทำซ้ำลิสต์ ไม่ใช่การคูณเลขแต่ละตัว' },
          },
          {
            id: 'b',
            text: { en: '[1, 2, 0, 1, 2, 0] 6', th: '[1, 2, 0, 1, 2, 0] 6' },
            note: {
              en: 'That is (a + [0]) * 2. Without brackets, * comes before +.',
              th: 'นั่นคือ (a + [0]) * 2 แต่ถ้าไม่มีวงเล็บ * มาก่อน +',
            },
          },
          {
            id: 'c',
            text: { en: '[1, 2, 1, 2, 0] 5', th: '[1, 2, 1, 2, 0] 5' },
            note: { en: 'a * 2 is [1, 2, 1, 2]; + [0] joins one more item: 5 items.', th: 'a * 2 ได้ [1, 2, 1, 2] แล้ว + [0] ต่ออีก 1 ตัว รวม 5 ตัว' },
          },
          {
            id: 'd',
            text: { en: '[[1, 2], [1, 2], 0] 3', th: '[[1, 2], [1, 2], 0] 3' },
            note: { en: '* puts the repeated items side by side in one list, not lists inside a list.', th: '* วางสมาชิกที่ทำซ้ำเรียงกันในลิสต์เดียว ไม่ได้ใส่ลิสต์ไว้ในลิสต์' },
          },
          {
            id: 'e',
            text: { en: 'Error', th: 'Error' },
            note: { en: 'A list can be joined to a list with +, and repeated with * and a whole number.', th: 'ลิสต์ต่อกับลิสต์ด้วย + ได้ และทำซ้ำด้วย * กับจำนวนเต็มได้' },
          },
        ],
      },
    },
    {
      id: 'sort-names',
      phase: 'practise',
      program: 'sort-names',
      points: 2,
      prompt: {
        en: 'Work out what the code prints. Watch which names share one list.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses shared lists, sort and sorted.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา ดูให้ดีว่าชื่อไหนใช้ลิสต์เดียวกัน\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้ลิสต์ที่ใช้ร่วมกัน sort และ sorted',
      },
      task: {
        chip: { en: 'Practise · sort() on a shared list', th: 'ฝึก · sort() กับลิสต์ที่ใช้ร่วมกัน' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'Watch which names share one list.', th: 'ดูว่าชื่อไหนใช้ลิสต์เดียวกัน' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll see that sort() changes the list itself.', th: 'จะได้เห็นว่า sort() เปลี่ยนลิสต์เดิมเลย' },
      },
      hint: {
        en: 'sort() changes its own list; sorted() makes a new one. Which names share one list?',
        th: 'sort() เปลี่ยนลิสต์ของตัวเอง ส่วน sorted() สร้างลิสต์ใหม่ ชื่อไหนใช้ลิสต์เดียวกัน',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '[3, 5, 8] [8, 5, 3]', th: '[3, 5, 8] [8, 5, 3]' },
            note: {
              en: 'b is another name for a, so b.sort() puts a in order too. sorted(..., reverse=True) gives a new list from large to small.',
              th: 'b เป็นอีกชื่อของ a ดังนั้น b.sort() ทำให้ a เรียงด้วย และ sorted(..., reverse=True) ให้ลิสต์ใหม่ที่เรียงจากมากไปน้อย',
            },
          },
          {
            id: 'b',
            text: { en: '[5, 3, 8] [8, 5, 3]', th: '[5, 3, 8] [8, 5, 3]' },
            note: { en: 'That would need b = a[:] (a copy). Look again at b = a: is it a copy, or another name?', th: 'แบบนั้นต้องเป็น b = a[:] (สำเนา) ลองดู b = a อีกที เป็นสำเนา หรือเป็นอีกชื่อหนึ่ง' },
          },
          {
            id: 'c',
            text: { en: '[3, 5, 8] [3, 5, 8]', th: '[3, 5, 8] [3, 5, 8]' },
            note: { en: 'reverse=True sorts from large to small.', th: 'reverse=True เรียงจากมากไปน้อย' },
          },
          {
            id: 'd',
            text: { en: '[8, 5, 3] [8, 5, 3]', th: '[8, 5, 3] [8, 5, 3]' },
            note: { en: 'sorted() gives a new list and does not change a.', th: 'sorted() ให้ลิสต์ใหม่ และไม่เปลี่ยน a' },
          },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
        ],
      },
    },
    {
      id: 'fix',
      phase: 'fix',
      points: 5,
      prompt: {
        en: 'Fix the program. It should do this: Read one line of words. Print the words in A-Z order, then the words as they were typed.\nYou have: a program that tries to do this but has more than one bug.\nDone when: you enter oar box net and the screen shows [\'box\', \'net\', \'oar\'] on the first line and [\'oar\', \'box\', \'net\'] on the second.\nCheck: press \'Run\' first to see what goes wrong. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to find and fix bugs in code that uses shared lists, sort and sorted.',
        th: '{learner} ช่วยแก้โปรแกรมให้ทำงานแบบนี้: รับข้อความ 1 บรรทัดที่มีหลายคำ พิมพ์คำทั้งหมดเรียงตาม A-Z แล้วพิมพ์คำทั้งหมดตามลำดับที่ป้อน\nสิ่งที่มีให้: โปรแกรมที่พยายามทำงานนี้ แต่มีบั๊ก (จุดที่เขียนผิด) มากกว่า 1 ที่\nเสร็จเมื่อ: ป้อน oar box net แล้วจอขึ้น [\'box\', \'net\', \'oar\'] ในบรรทัดแรก และ [\'oar\', \'box\', \'net\'] ในบรรทัดที่สอง\nตรวจ: กด \'รัน\' ดูก่อนว่าผิดตรงไหน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การหาและแก้บั๊กในโค้ดที่ใช้ลิสต์ที่ใช้ร่วมกัน sort และ sorted',
      },
      task: {
        chip: { en: 'Fix · sorted words', th: 'แก้บั๊ก · เรียงคำ' },
        look: 'blocks',
        goal: { en: 'Print the words A-Z, then as typed.', th: 'พิมพ์คำเรียง A-Z แล้วพิมพ์ตามที่ป้อน' },
        steps: [
          { en: 'Press [Run] and enter \'oar box net\'.', th: 'กด [รัน] แล้วป้อน \'oar box net\'' },
          { en: 'Find and fix every bug.', th: 'หาและแก้บั๊กให้ครบทุกจุด' },
          { en: 'Press [Run] again, then [Check].', th: 'กด [รัน] อีกครั้ง แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Line 1: \'box net oar\', line 2: \'oar box net\'.', th: 'บรรทัดแรก \'box net oar\' บรรทัดสอง \'oar box net\'' },
        why: { en: 'You\'ll sort the words and still keep the typed order.', th: 'จะได้เรียงคำ โดยลำดับที่ป้อนไว้ยังอยู่ครบ' },
      },
      hint: {
        en: 'Press \'Run\' with oar box net: the first line shows None and the second line is sorted too. What does sort() give back, and is s a new list or another name for w?',
        th: 'กด \'รัน\' ด้วย oar box net บรรทัดแรกขึ้น None และบรรทัดที่สองก็เรียงไปด้วย sort() ส่งอะไรกลับมา และ s เป็นลิสต์ใหม่หรือเป็นอีกชื่อของ w',
      },
      ask: {
        kind: 'code',
        mode: 'fix',
        showHow: 'partial',
        starter: 'w = input().split()\ns = w\ns = s.sort()\nprint(s)\nprint(w)\n',
        visibleCases: [{ id: 'case-1', input: ['oar box net'], expected: ['[\'box\', \'net\', \'oar\']', '[\'oar\', \'box\', \'net\']'] }],
        skeleton: 'w = input().split()\n# a NEW sorted list, so w keeps the typed order\ns = ___(w)\nprint(s)\nprint(___)\n',
        skeletonTh: 'w = input().split()\n# ลิสต์ใหม่ที่เรียงแล้ว w จึงยังเรียงตามที่ป้อน\ns = ___(w)\nprint(s)\nprint(___)\n',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 5,
      prompt: {
        en: 'Write a program. Read one line of words. On the first line, print the first and the last word in A-Z order. On the second line, print all the words from Z to A.\nYou have: an editor with lines that start with #. They list the steps (these are notes, not code that runs).\nDone when: you enter net oar box and the screen shows box oar, then [\'oar\', \'net\', \'box\'].\nCheck: press \'Run\' to try the example. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to write a program that uses shared lists, sort and sorted.',
        th: '{learner} ช่วยเขียนโปรแกรม รับข้อความ 1 บรรทัดที่มีหลายคำ บรรทัดแรกให้พิมพ์คำแรกและคำสุดท้ายเมื่อเรียงตาม A-Z บรรทัดที่สองให้พิมพ์คำทั้งหมดเรียงจาก Z ไป A\nสิ่งที่มีให้: ช่องเขียนโค้ดที่มีบรรทัดขึ้นต้นด้วย # บอกขั้นตอนไว้ให้ (บรรทัดพวกนี้เป็นโน้ต ไม่ทำงาน)\nเสร็จเมื่อ: ป้อน net oar box แล้วจอขึ้น box oar แล้วตามด้วย [\'oar\', \'net\', \'box\']\nตรวจ: กด \'รัน\' ลองกับตัวอย่างก่อน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การเขียนโปรแกรมที่ใช้ลิสต์ที่ใช้ร่วมกัน sort และ sorted',
      },
      task: {
        chip: { en: 'Write · A to Z and back', th: 'เขียนเอง · เรียง A-Z และย้อนกลับ' },
        look: 'blocks',
        goal: { en: 'Print first and last A-Z, then all Z-A.', th: 'พิมพ์คำแรกกับคำท้ายตาม A-Z แล้วทุกคำจาก Z-A' },
        steps: [
          { en: 'Follow the # notes in the editor.', th: 'ทำตามโน้ต # ในช่องเขียนโค้ด' },
          { en: 'Press [Run] and enter \'net oar box\'.', th: 'กด [รัน] แล้วป้อน \'net oar box\'' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Line 1: \'box oar\', line 2: \'oar net box\'.', th: 'บรรทัดแรก \'box oar\' บรรทัดสอง \'oar net box\'' },
        why: { en: 'You\'ll use sorted() both ways, with reverse=True.', th: 'จะได้ใช้ sorted() ทั้งสองทาง ด้วย reverse=True' },
      },
      hint: {
        en: 'Sort once with sorted(): the first and last items are the smallest and the largest. sorted(..., reverse=True) goes from Z to A.',
        th: 'เรียงครั้งเดียวด้วย sorted() ตัวแรกและตัวสุดท้ายคือตัวที่น้อยที่สุดและมากที่สุด ส่วน sorted(..., reverse=True) เรียงจาก Z ไป A',
      },
      ask: {
        kind: 'code',
        mode: 'write',
        showHow: 'partial',
        starter: '# 1. Read the words\n\n# 2. Print the first and the last word in A-Z order\n\n# 3. Print all the words from Z to A\n',
        visibleCases: [{ id: 'case-1', input: ['net oar box'], expected: ['box oar', '[\'oar\', \'net\', \'box\']'] }],
        skeleton: 'w = input().split()\n# 1. A sorted copy\ns = ___(w)\n# 2. First and last in A-Z order\nprint(s[___], s[___])\n# 3. All words from Z to A\nprint(sorted(w, reverse=___))\n',
        skeletonTh: 'w = input().split()\n# 1. สำเนาที่เรียงแล้ว\ns = ___(w)\n# 2. คำแรกและคำสุดท้ายตาม A-Z\nprint(s[___], s[___])\n# 3. คำทั้งหมดจาก Z ไป A\nprint(sorted(w, reverse=___))\n',
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      program: 'challenge',
      points: 5,
      source: {
        en: 'HKICO Final Round 2023-2024 (Python), question 8: the code and the 5 choices as printed.',
        th: 'HKICO รอบชิงชนะเลิศ 2023-2024 (Python) ข้อ 8: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'Solve this challenge from a real HKICO paper. Watch which names share one list.\nWhich of the following is the output of the program below?\nYou have: the code, 5 answers to pick from, and \'Hint 1\' below if you get stuck.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to solve a real exam question on shared lists, sort and sorted.',
        th: 'ลองแก้โจทย์ท้าทายจากข้อสอบ HKICO จริงข้อนี้ ดูให้ดีว่าชื่อไหนใช้ลิสต์เดียวกัน\nWhich of the following is the output of the program below?\nข้อใดคือผลลัพธ์ของโปรแกรมนี้\nสิ่งที่มีให้: โค้ด คำตอบให้เลือก 5 ข้อ และ \'คำใบ้ 1\' ด้านล่างถ้าติด\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การแก้ข้อสอบจริงเรื่องลิสต์ที่ใช้ร่วมกัน sort และ sorted',
      },
      task: {
        chip: { en: 'Challenge · a real HKICO question', th: 'ท้าทาย · ข้อสอบ HKICO จริง' },
        look: 'blocks',
        goal: { en: 'Real HKICO question: what does it print?', th: 'ข้อสอบ HKICO จริง: โค้ดพิมพ์อะไรออกมา' },
        steps: [
          { en: 'Watch which names share one list.', th: 'ดูว่าชื่อไหนใช้ลิสต์เดียวกัน' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? [Hint 1] is free.', th: 'ติดอยู่ใช่ไหม เปิด [คำใบ้ 1] ได้ฟรี' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll solve a real exam question on shared lists.', th: 'จะได้แก้ข้อสอบจริงเรื่องลิสต์ที่ใช้ร่วมกัน' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '[1, 4]', th: '[1, 4]' },
            note: { en: 'That is list1[1]=4, which changes position 1. list1[0] is the first item.', th: 'นั่นคือ list1[1]=4 ที่เปลี่ยนตำแหน่ง 1 แต่ list1[0] คือตัวแรก' },
          },
          {
            id: 'b',
            text: { en: '[1, 3, 4]', th: '[1, 3, 4]' },
            note: { en: 'That is list1.append(4). list1[0]=4 replaces an item; it does not add one.', th: 'นั่นคือ list1.append(4) แต่ list1[0]=4 แทนที่สมาชิก ไม่ได้เพิ่มสมาชิก' },
          },
          {
            id: 'c',
            text: { en: '[4, 3]', th: '[4, 3]' },
            note: {
              en: 'list2=list1 gives the same list a second name, so changing list1[0] shows through list2.',
              th: 'list2=list1 ทำให้ลิสต์เดียวกันมีชื่อที่สอง การเปลี่ยน list1[0] จึงเห็นผ่าน list2 ด้วย',
            },
          },
          {
            id: 'd',
            text: { en: '[1, 3]', th: '[1, 3]' },
            note: {
              en: 'That would need list2 to be a copy, as list2=list1[:] makes. Check what list2=list1 does.',
              th: 'แบบนั้น list2 ต้องเป็นสำเนา เช่น list2=list1[:] ลองดูว่า list2=list1 ทำอะไร',
            },
          },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
        ],
      },
    },
  ],
  hints: [
    {
      en: 'Does list2=list1 make a new list, or a second name for the same list?',
      th: 'list2=list1 สร้างลิสต์ใหม่ หรือเป็นชื่อที่สองของลิสต์เดิม',
      math: [{ en: 'list2 = list1: one list, two names', th: 'list2 = list1: ลิสต์เดียว 2 ชื่อ' }],
    },
    {
      en: 'Line by line:',
      th: 'ทีละบรรทัด:',
      math: [
        { en: 'list1 and list2 name the same list [1, 3]', th: 'list1 และ list2 เป็นชื่อของลิสต์เดียวกัน [1, 3]' },
        { en: 'list1[0]=4 changes that list to [4, 3]', th: 'list1[0]=4 เปลี่ยนลิสต์นั้นเป็น [4, 3]' },
        { en: 'print(list2) shows [4, 3]. Answer: C', th: 'print(list2) ขึ้น [4, 3] ตอบข้อ C' },
      ],
    },
  ],
  recap: {
    en: 'b = a gives one list two names, so a change through one name shows through the other; a[:] makes a copy. a.sort() changes the list and gives back None; sorted(a) gives a new sorted list. On lists, * repeats and + joins, with * first.',
    th: 'b = a ทำให้ลิสต์เดียวมี 2 ชื่อ การเปลี่ยนผ่านชื่อหนึ่งจึงเห็นผ่านอีกชื่อ ส่วน a[:] สร้างสำเนา a.sort() เปลี่ยนลิสต์และส่ง None กลับมา ส่วน sorted(a) ให้ลิสต์ใหม่ที่เรียงแล้ว สำหรับลิสต์ * ทำซ้ำ และ + ต่อกัน โดยทำ * ก่อน',
  },
  notePrompt: { en: 'When does changing one list change another?', th: 'เมื่อไหร่ที่การเปลี่ยนลิสต์หนึ่งทำให้อีกลิสต์เปลี่ยนด้วย' },
  trap: {
    line: 2,
    code: 'list2=list1',
    habit: null,
    trap: { en: 'Thinking list2=list1 makes a copy, so list2 stays [1, 3].', th: 'คิดว่า list2=list1 สร้างสำเนา list2 จึงยังเป็น [1, 3]' },
    rule: {
      en: '= never copies a list: both names share it. A copy needs list1[:] or list(list1).',
      th: '= ไม่เคยคัดลอกลิสต์ ทั้งสองชื่อใช้ลิสต์เดียวกัน ถ้าต้องการสำเนาให้ใช้ list1[:] หรือ list(list1)',
    },
  },
};
