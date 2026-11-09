// HKICO PY4 L2: Default and keyword arguments, several return values (HKICO Python module 4, functions; the Owner-approved
// module 4 plan). Our own HKICO-style steps with 5 cards (A-E), fix and write code steps, and the challenge on
// HKICO Python sample question paper 0.1, question 15 with its code and 5 choices as printed.
// Recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/hkico-py4-l2.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoPy4L2: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-py4-l2',
  module: 'hkico-py-functions',
  order: 2,
  time: 20,
  language: 'python',
  title: { en: 'Default and keyword arguments, several return values', th: 'ค่าเริ่มต้น อาร์กิวเมนต์แบบระบุชื่อ และการคืนหลายค่า' },
  story: {
    en: 'At the workshop each machine has knobs with a usual setting. Pong turns a knob only when the usual setting is not right, and some machines hand back two parts at once.',
    th: 'ในโรงช่าง เครื่องแต่ละเครื่องมีปุ่มที่ตั้งค่าปกติไว้แล้ว ป๋องหมุนปุ่มเฉพาะเมื่อค่าปกติไม่เหมาะ และบางเครื่องส่งชิ้นงานกลับมา 2 ชิ้นพร้อมกัน',
  },
  steps: [
    {
      id: 'predict',
      phase: 'predict',
      program: 'predict',
      points: 0,
      prompt: {
        en: 'Read the code and guess what it prints. This one has no points.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if your guess was right.\nYou\'ll learn: how much you already know about default and keyword arguments and several return values.',
        th: 'อ่านโค้ด แล้วลองทายว่าจอจะพิมพ์อะไร ข้อนี้ไม่คิดคะแนน\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: {learner} เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าทายถูกไหม\nสิ่งที่จะได้เรียนรู้: {learner} รู้เรื่องค่าเริ่มต้น อาร์กิวเมนต์แบบระบุชื่อ และการคืนหลายค่ามากแค่ไหนแล้ว',
      },
      task: {
        chip: { en: 'Guess · default values', th: 'ลองทาย · ค่าเริ่มต้น' },
        look: 'blocks',
        goal: { en: 'What does this code print? Have a guess.', th: 'โค้ดนี้พิมพ์อะไร ลองทายดู' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'You picked 1 card and pressed [Check].', th: 'เลือก 1 ข้อและกด [ตรวจคำตอบ] แล้ว' },
        why: { en: 'You\'ll find out what you already know about defaults and return.', th: 'จะได้รู้ว่าตอนนี้รู้เรื่องค่าเริ่มต้นและการคืนค่าแค่ไหนแล้ว' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '3\n2 0', th: '3\n2 0' },
            note: { en: 'tea(3) leaves sugar out. Check what sugar gets then, and what print shows.', th: 'tea(3) ไม่ได้ส่ง sugar มา ลองเช็กว่าตอนนั้น sugar ได้ค่าอะไร และ print แสดงอะไรบ้าง' },
          },
          {
            id: 'b',
            text: { en: '3 1\n2 0', th: '3 1\n2 0' },
            note: {
              en: 'tea(3) uses the default sugar = 1; tea(2, 0) gives sugar the 0, so the default is not used.',
              th: 'tea(3) ใช้ค่าเริ่มต้น sugar = 1 ส่วน tea(2, 0) ส่ง 0 ให้ sugar จึงไม่ใช้ค่าเริ่มต้น',
            },
          },
          {
            id: 'c',
            text: { en: '3 1\n2 1', th: '3 1\n2 1' },
            note: {
              en: 'That is tea(2). A default is used only when the call leaves that argument out: check the second call again.',
              th: 'นั่นคือ tea(2) ค่าเริ่มต้นใช้เฉพาะเมื่อการเรียกไม่ได้ส่งอาร์กิวเมนต์ (argument: ค่าที่ส่งให้ฟังก์ชันตอนเรียก) นั้นมา ลองดูการเรียกครั้งที่สองอีกที',
            },
          },
          {
            id: 'd',
            text: { en: '1 3\n0 2', th: '1 3\n0 2' },
            note: { en: 'That is print(sugar, cups). print shows cups first.', th: 'นั่นคือ print(sugar, cups) แต่ข้อนี้พิมพ์ cups ก่อน' },
          },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'Python can run this program without an error.', th: 'Python รันโปรแกรมนี้ได้โดยไม่มีข้อผิดพลาด' } },
        ],
      },
    },
    {
      id: 'knobs',
      phase: 'learn',
      program: 'knobs',
      runner: 'knobs',
      points: 2,
      prompt: {
        en: 'Press \'Next line\' until the program finishes. Then tick the 2 true sentences.\nYou have: the program, its boxes, and 4 sentences.\nDone when: 2 sentences are ticked.\nCheck: press \'Check\' to see if both are right.\nYou\'ll learn: to follow default arguments, keyword arguments and a function that returns several values, one line at a time.',
        th: 'กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ แล้วติ๊ก 2 ข้อที่ถูก\nสิ่งที่มีให้: โปรแกรม กล่องเก็บค่า และประโยค 4 ข้อ\nเสร็จเมื่อ: ติ๊กครบ 2 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกทั้ง 2 ข้อไหม\nสิ่งที่จะได้เรียนรู้: การไล่ดูโค้ดเรื่องค่าเริ่มต้น อาร์กิวเมนต์แบบระบุชื่อ และการคืนหลายค่าทีละบรรทัด',
      },
      task: {
        chip: { en: 'Learn · defaults and names', th: 'เรียนรู้ · ค่าเริ่มต้นและการระบุชื่อ' },
        look: 'next',
        goal: { en: 'Which 2 sentences are true for this program?', th: 'ประโยค 2 ข้อไหนที่ถูกกับโปรแกรมนี้' },
        steps: [
          { en: 'Press [Next line] until the end.', th: 'กด [บรรทัดถัดไป] จนจบ' },
          { en: 'Watch w, h and fill in the boxes.', th: 'ดูค่า w, h และ fill ในกล่อง' },
          { en: 'Tick 2, then press [Check].', th: 'ติ๊ก 2 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your 2 ticks match what the program did.', th: '2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำ' },
        why: { en: 'You\'ll follow default and keyword arguments one line at a time.', th: 'จะได้ไล่ดูค่าเริ่มต้นและการส่งค่าแบบระบุชื่อทีละบรรทัด' },
      },
      hint: {
        en: 'For each call, write down w, h and fill before working out the result.',
        th: 'สำหรับการเรียกแต่ละครั้ง ให้เขียน w, h และ fill ก่อน แล้วค่อยคำนวณผลลัพธ์',
        math: [{ en: 'fill * w repeats the text w times; str(h) turns h into text', th: 'fill * w คือข้อความซ้ำ w ครั้ง และ str(h) เปลี่ยน h เป็นข้อความ' }],
      },
      ask: {
        kind: 'choice',
        mode: 'true',
        many: true,
        count: 2,
        options: [
          {
            id: 'a',
            text: { en: 'box(3) uses h = 2 and fill = \'#\', so it prints ###2.', th: 'box(3) ใช้ h = 2 และ fill = \'#\' จึงพิมพ์ ###2' },
            note: { en: 'Only w is given; h and fill keep their defaults: \'#\' * 3 + \'2\'.', th: 'ส่งมาแค่ w ส่วน h และ fill ใช้ค่าเริ่มต้น: \'#\' * 3 + \'2\'' },
          },
          {
            id: 'b',
            text: { en: 'box(2, fill=\'*\') sets h to \'*\'.', th: 'box(2, fill=\'*\') ทำให้ h เป็น \'*\'' },
            note: { en: 'fill=\'*\' is matched by name, so it goes into fill, not into h.', th: 'fill=\'*\' จับคู่ตามชื่อ จึงเข้าไปใน fill ไม่ใช่ h' },
          },
          {
            id: 'c',
            text: { en: 'box(h=5, w=1) is an error, because w comes first in the def.', th: 'box(h=5, w=1) เกิดข้อผิดพลาด เพราะ w มาก่อนใน def' },
            note: { en: 'Keyword arguments are matched by name, so their order in the call does not matter.', th: 'อาร์กิวเมนต์แบบระบุชื่อจับคู่ตามชื่อ ลำดับในการเรียกจึงไม่สำคัญ' },
          },
          {
            id: 'd',
            text: { en: 'The last line printed is #5.', th: 'บรรทัดสุดท้ายที่พิมพ์คือ #5' },
            note: { en: 'w = 1, h = 5 and fill keeps \'#\': \'#\' * 1 + \'5\'.', th: 'w = 1, h = 5 และ fill ยังเป็น \'#\': \'#\' * 1 + \'5\'' },
          },
        ],
      },
    },
    {
      id: 'two-values',
      phase: 'practise',
      program: 'two-values',
      points: 2,
      prompt: {
        en: 'Work out what the code prints.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses default and keyword arguments and several return values.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: {learner} เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้ค่าเริ่มต้น อาร์กิวเมนต์แบบระบุชื่อ และการคืนหลายค่า',
      },
      task: {
        chip: { en: 'Practise · two return values', th: 'ฝึก · คืนค่า 2 ค่า' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'Look at what return hands back.', th: 'ดูว่า return ส่งอะไรกลับมา' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll see what return a, b hands back.', th: 'จะได้รู้ว่า return a, b ส่งอะไรกลับมา' },
      },
      hint: {
        en: 'return with two values separated by a comma hands back one thing. What kind of thing is it, and how does print show it?',
        th: 'return ที่มี 2 ค่าคั่นด้วยจุลภาคส่งกลับมา 1 สิ่ง สิ่งนั้นเป็นชนิดอะไร และ print แสดงอย่างไร',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '1 9', th: '1 9' },
            note: {
              en: 'That is what two names would give: lo, hi = min_max(...) and print(lo, hi). Here one name, r, gets what return hands back.',
              th: 'นั่นคือผลของการใช้ 2 ชื่อ: lo, hi = min_max(...) แล้ว print(lo, hi) แต่ข้อนี้ชื่อเดียวคือ r รับสิ่งที่ return ส่งกลับมา',
            },
          },
          {
            id: 'b',
            text: { en: '[1, 9]', th: '[1, 9]' },
            note: { en: 'return a, b does not make a list. Check what a comma in return makes.', th: 'return a, b ไม่ได้สร้างลิสต์ ลองเช็กว่าจุลภาคใน return สร้างอะไร' },
          },
          {
            id: 'c',
            text: { en: '1', th: '1' },
            note: { en: 'return hands back both values at once; it does not stop after the first.', th: 'return ส่งกลับทั้งสองค่าพร้อมกัน ไม่ได้หยุดหลังค่าแรก' },
          },
          {
            id: 'd',
            text: { en: '(1, 9)', th: '(1, 9)' },
            note: {
              en: 'min gives 1 and max gives 9; return 1, 9 hands back the tuple (1, 9), and print(r) shows it with brackets.',
              th: 'min ให้ 1 และ max ให้ 9 แล้ว return 1, 9 ส่งทูเพิล (1, 9) กลับมา print(r) จึงแสดงพร้อมวงเล็บ',
            },
          },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'Python can run this program without an error.', th: 'Python รันโปรแกรมนี้ได้โดยไม่มีข้อผิดพลาด' } },
        ],
      },
    },
    {
      id: 'star-args',
      phase: 'practise',
      program: 'star-args',
      points: 2,
      prompt: {
        en: 'Work out what the code prints. Careful: one call has no arguments at all.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses default and keyword arguments and several return values.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา ระวัง มีการเรียกครั้งหนึ่งที่ไม่ส่งอาร์กิวเมนต์เลย\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: {learner} เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้ค่าเริ่มต้น อาร์กิวเมนต์แบบระบุชื่อ และการคืนหลายค่า',
      },
      task: {
        chip: { en: 'Practise · *nums', th: 'ฝึก · *nums' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'One call sends no values at all.', th: 'มีครั้งหนึ่งที่เรียกโดยไม่ส่งค่าเลย' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll see what *nums collects in each call.', th: 'จะได้รู้ว่า *nums เก็บอะไรไว้ในแต่ละการเรียก' },
      },
      hint: {
        en: '*nums collects every positional argument of a call into one tuple. How many items does it hold in each call?',
        th: '*nums รวบอาร์กิวเมนต์ตามตำแหน่งทุกตัวของการเรียกไว้ในทูเพิลเดียว แต่ละการเรียกมีสมาชิกกี่ตัว',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '3 15\n0 0', th: '3 15\n0 0' },
            note: {
              en: 'The first call packs (4, 5, 6): 3 items, sum 15. total() packs an empty tuple: 0 items, sum 0.',
              th: 'การเรียกแรกได้ (4, 5, 6): 3 ตัว ผลรวม 15 ส่วน total() ได้ทูเพิลว่าง: 0 ตัว ผลรวม 0',
            },
          },
          {
            id: 'b',
            text: { en: '1 15\n0 0', th: '1 15\n0 0' },
            note: { en: 'nums is one tuple holding every argument. Check what len counts in it.', th: 'nums เป็นทูเพิลเดียวที่เก็บอาร์กิวเมนต์ทุกตัว ลองเช็กว่า len นับอะไรในนั้น' },
          },
          {
            id: 'c',
            text: { en: '3 15', th: '3 15' },
            note: {
              en: 'total() is called too. Check what nums holds when a call has no arguments.',
              th: 'โค้ดเรียก total() ด้วย ลองเช็กว่า nums เก็บอะไรเมื่อการเรียกไม่มีอาร์กิวเมนต์',
            },
          },
          {
            id: 'd',
            text: { en: '(4, 5, 6) 15\n() 0', th: '(4, 5, 6) 15\n() 0' },
            note: { en: 'That is print(nums, sum(nums)). Here len(nums) counts the items.', th: 'นั่นคือ print(nums, sum(nums)) แต่ข้อนี้ len(nums) นับจำนวนสมาชิก' },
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
        en: 'Fix the program. It should do this: The workshop shop takes 5 off a price; with the code VIP it takes 20 off instead (not 25). Read a whole-number price and a code on two lines, and print the price to pay, using pay(price, discount=5).\nYou have: a program that tries to do this but has more than one bug.\nDone when: you enter 50 and VIP, and the screen shows 30.\nCheck: press \'Run\' first to see what goes wrong. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to find and fix bugs in code that uses default and keyword arguments and several return values.',
        th: '{learner} ช่วยแก้โปรแกรมให้ทำงานแบบนี้: ร้านของโรงช่างลดราคา 5 แต่ถ้ารหัสคือ VIP จะลด 20 แทน (ไม่ใช่ 25) รับราคาเป็นจำนวนเต็มและรหัส คนละบรรทัด แล้วพิมพ์ราคาที่ต้องจ่าย โดยใช้ pay(price, discount=5)\nสิ่งที่มีให้: โปรแกรมที่พยายามทำงานนี้ แต่มีบั๊ก (จุดที่เขียนผิด) มากกว่า 1 ที่\nเสร็จเมื่อ: ป้อน 50 และ VIP แล้วจอขึ้น 30\nตรวจ: กด \'รัน\' ดูก่อนว่าผิดตรงไหน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การหาและแก้บั๊กในโค้ดที่ใช้ค่าเริ่มต้น อาร์กิวเมนต์แบบระบุชื่อ และการคืนหลายค่า',
      },
      task: {
        chip: { en: 'Fix · a discount', th: 'แก้บั๊ก · ส่วนลด' },
        look: 'blocks',
        goal: { en: 'Print the price: 5 off, or 20 off for VIP.', th: 'พิมพ์ราคาที่ลด 5 หรือลด 20 ถ้าเป็น VIP' },
        steps: [
          { en: 'Press [Run], enter 50 and VIP.', th: 'กด [รัน] แล้วป้อน 50 และ VIP' },
          { en: 'Find and fix every bug.', th: 'หาและแก้บั๊กให้ครบทุกจุด' },
          { en: 'Press [Run] again, then [Check].', th: 'กด [รัน] อีกครั้ง แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Enter 50 and VIP: it shows 30.', th: 'ป้อน 50 และ VIP จอขึ้น 30' },
        why: { en: 'You\'ll find and fix bugs in a function with a default.', th: 'จะได้หาและแก้บั๊กในฟังก์ชันที่มีค่าเริ่มต้น' },
      },
      hint: {
        en: 'Press \'Run\' with 50 and VIP: which argument goes into price? Then try a code that is not VIP: which default does discount have?',
        th: 'กด \'รัน\' ด้วย 50 และ VIP อาร์กิวเมนต์ไหนเข้าไปใน price แล้วลองรหัสที่ไม่ใช่ VIP ดูว่า discount มีค่าเริ่มต้นเท่าไร',
      },
      ask: {
        kind: 'code',
        mode: 'fix',
        showHow: 'partial',
        starter: 'def pay(price, discount=0):\n    return price - discount\n\nprice = int(input())\ncode = input()\nif code == \'VIP\':\n    print(pay(20, price))\nelse:\n    print(pay(price))\n',
        visibleCases: [{ id: 'case-1', input: ['50', 'VIP'], expected: ['30'] }],
        skeleton: 'def pay(price, discount=___):\n    return price - discount\n\nprice = int(input())\ncode = input()\nif code == \'VIP\':\n    # the price goes first; name the discount\n    print(pay(___, discount=___))\nelse:\n    print(pay(price))\n',
        skeletonTh: 'def pay(price, discount=___):\n    return price - discount\n\nprice = int(input())\ncode = input()\nif code == \'VIP\':\n    # ราคามาก่อน แล้วระบุชื่อ discount\n    print(pay(___, discount=___))\nelse:\n    print(pay(price))\n',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 5,
      prompt: {
        en: 'Write a function stats(a, b, c) that returns two values: the total of the three numbers and the largest of them. Read three whole numbers on three lines, then print the total and the largest on one line.\nYou have: an editor with lines that start with #. They list the steps (these are notes, not code that runs).\nDone when: you enter 4, 9 and 2, and the screen shows 15 9.\nCheck: press \'Run\' to try the example. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to write a program that uses default and keyword arguments and several return values.',
        th: '{learner} ช่วยเขียนฟังก์ชัน stats(a, b, c) ที่คืนค่า 2 ค่า คือผลรวมของตัวเลขทั้งสามและตัวที่มากที่สุด รับจำนวนเต็ม 3 ตัว บรรทัดละตัว แล้วพิมพ์ผลรวมและตัวที่มากที่สุดในบรรทัดเดียว\nสิ่งที่มีให้: ช่องเขียนโค้ดที่มีบรรทัดขึ้นต้นด้วย # บอกขั้นตอนไว้ให้ (บรรทัดพวกนี้เป็นโน้ต ไม่ทำงาน)\nเสร็จเมื่อ: ป้อน 4, 9 และ 2 แล้วจอขึ้น 15 9\nตรวจ: กด \'รัน\' ลองกับตัวอย่างก่อน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การเขียนโปรแกรมที่ใช้ค่าเริ่มต้น อาร์กิวเมนต์แบบระบุชื่อ และการคืนหลายค่า',
      },
      task: {
        chip: { en: 'Write · two return values', th: 'เขียนเอง · คืนค่า 2 ค่า' },
        look: 'blocks',
        goal: { en: 'Return the total and the max from stats().', th: 'ให้ stats() คืนผลรวมและค่าที่มากที่สุด' },
        steps: [
          { en: 'Follow the # notes in the editor.', th: 'ทำตามโน้ต # ในช่องเขียนโค้ด' },
          { en: 'Press [Run], enter 4, 9 and 2.', th: 'กด [รัน] แล้วป้อน 4, 9 และ 2' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Enter 4, 9, 2: it shows 15 9.', th: 'ป้อน 4, 9 และ 2 จอขึ้น 15 9' },
        why: { en: 'You\'ll write a function that hands back two values.', th: 'จะได้เขียนฟังก์ชันที่คืนค่า 2 ค่า' },
      },
      hint: {
        en: 'return can hand back two values separated by a comma, and two names on the left of = take them apart again.',
        th: 'return ส่งกลับ 2 ค่าที่คั่นด้วยจุลภาคได้ และ 2 ชื่อทางซ้ายของ = จะแยกค่าทั้งสองออกจากกันอีกครั้ง',
        math: [{ en: 'total = a + b + c; largest = max(a, b, c)', th: 'ผลรวม = a + b + c และตัวที่มากที่สุด = max(a, b, c)' }],
      },
      ask: {
        kind: 'code',
        mode: 'write',
        showHow: 'partial',
        starter: '# 1. def stats(a, b, c): return the total and the largest\n\n# 2. Read three numbers, call stats, print both results on one line\n',
        visibleCases: [{ id: 'case-1', input: ['4', '9', '2'], expected: ['15 9'] }],
        skeleton: 'def stats(a, b, c):\n    # two values, separated by a comma\n    return ___, ___\n\na = int(input())\nb = int(input())\nc = int(input())\nt, big = stats(a, b, c)\nprint(t, big)\n',
        skeletonTh: 'def stats(a, b, c):\n    # 2 ค่า คั่นด้วยจุลภาค\n    return ___, ___\n\na = int(input())\nb = int(input())\nc = int(input())\nt, big = stats(a, b, c)\nprint(t, big)\n',
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      program: 'challenge',
      points: 5,
      source: {
        en: 'HKICO Python sample question paper 0.1, question 15: the code and the 5 choices as printed.',
        th: 'ข้อสอบตัวอย่าง HKICO Python ชุด 0.1 ข้อ 15: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'Solve this challenge from a real HKICO paper. Look at what the return line hands back.\nWhat is the output of the add() function call\nYou have: the code, 5 answers to pick from, and \'Hint 1\' below if you get stuck.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to solve a real exam question on default and keyword arguments and several return values.',
        th: 'ลองแก้โจทย์ท้าทายจากข้อสอบ HKICO จริงข้อนี้ ดูว่าบรรทัด return ส่งอะไรกลับมา\nWhat is the output of the add() function call\nเรียก add() แบบนี้แล้วได้ผลลัพธ์อะไร\nสิ่งที่มีให้: โค้ด คำตอบให้เลือก 5 ข้อ และ \'คำใบ้ 1\' ด้านล่างถ้าติด\nเสร็จเมื่อ: {learner} เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การแก้ข้อสอบจริงเรื่องค่าเริ่มต้น อาร์กิวเมนต์แบบระบุชื่อ และการคืนหลายค่า',
      },
      task: {
        chip: { en: 'Challenge · a real HKICO question', th: 'ท้าทาย · ข้อสอบ HKICO จริง' },
        look: 'blocks',
        goal: { en: 'Real HKICO question: what does it print?', th: 'ข้อสอบ HKICO จริง: โค้ดพิมพ์อะไรออกมา' },
        steps: [
          { en: 'Look at what return hands back.', th: 'ดูว่า return ส่งอะไรกลับมา' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? [Hint 1] is free.', th: 'ติดอยู่ใช่ไหม เปิด [คำใบ้ 1] ได้ฟรี' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll solve a real exam question on return values.', th: 'จะได้แก้ข้อสอบจริงเรื่องการคืนค่า' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '8', th: '8' },
            note: { en: 'return hands back both values, a+5 and b+5, not only the first.', th: 'return ส่งกลับทั้งสองค่า คือ a+5 และ b+5 ไม่ใช่แค่ค่าแรก' },
          },
          {
            id: 'b',
            text: { en: '15', th: '15' },
            note: { en: 'The two values are not added together. Check what the comma between them makes.', th: 'โค้ดไม่ได้บวกสองค่านี้เข้าด้วยกัน ลองเช็กว่าจุลภาคระหว่างสองค่าสร้างอะไร' },
          },
          {
            id: 'c',
            text: { en: '(8, 7)', th: '(8, 7)' },
            note: {
              en: 'a = 3 and b = 2, so return a+5, b+5 hands back the tuple (8, 7), and print(result) shows it with brackets.',
              th: 'a = 3 และ b = 2 ดังนั้น return a+5, b+5 ส่งทูเพิล (8, 7) กลับมา และ print(result) แสดงพร้อมวงเล็บ',
            },
          },
          {
            id: 'd',
            text: { en: 'Syntax Error', th: 'Syntax Error' },
            note: { en: 'A return with two values separated by a comma is allowed in Python.', th: 'return ที่มี 2 ค่าคั่นด้วยจุลภาคเขียนได้ใน Python' },
          },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above (ไม่มีข้อใดถูก)' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
        ],
      },
    },
  ],
  hints: [
    {
      en: 'Work out a+5 and b+5 for add(3, 2). What does a comma between two returned values make?',
      th: 'คำนวณ a+5 และ b+5 สำหรับ add(3, 2) จุลภาคระหว่าง 2 ค่าที่คืนกลับสร้างอะไร',
      math: [{ en: 'return x, y hands back the tuple (x, y)', th: 'return x, y ส่งทูเพิล (x, y) กลับมา' }],
    },
    {
      en: 'Step by step:',
      th: 'ทีละขั้น:',
      math: [
        { en: 'add(3, 2): a = 3, b = 2', th: 'add(3, 2): a = 3, b = 2' },
        { en: 'return a+5, b+5 → (8, 7), one tuple', th: 'return a+5, b+5 → (8, 7) ทูเพิลเดียว' },
        { en: 'print(result) shows (8, 7). Answer: C', th: 'print(result) แสดง (8, 7) ตอบข้อ C' },
      ],
    },
  ],
  recap: {
    en: 'A default (b=2 in the def) is used only when the call does not send that value. A keyword argument is a value sent with its name, like b=5. It finds its place by name, so the order does not matter. Values sent without a name (positional arguments) must come first. *nums puts all the values sent without a name into one tuple. return x, y sends back one tuple, and p, q = f() splits it into two names.',
    th: 'ค่าเริ่มต้น (b=2 ใน def) จะใช้ก็ต่อเมื่อตอนเรียกไม่ได้ส่งค่านั้นมา อาร์กิวเมนต์แบบระบุชื่อคือค่าที่ส่งไปพร้อมชื่อ เช่น b=5 ค่าแบบนี้จะไปลงช่องตามชื่อ จึงสลับลำดับได้ แต่ค่าที่ไม่มีชื่อ (อาร์กิวเมนต์ตามตำแหน่ง) ต้องเขียนไว้ก่อน *nums รวบค่าที่ไม่มีชื่อทั้งหมดไว้ในทูเพิลเดียว return x, y ส่งทูเพิลกลับมา 1 ตัว แล้ว p, q = f() แยกออกเป็น 2 ชื่อ',
  },
  notePrompt: { en: 'When does Python use the default value, and when does it not?', th: 'Python ใช้ค่าเริ่มต้นตอนไหน และตอนไหนที่ไม่ใช้' },
  trap: {
    line: 2,
    code: 'return a+5, b+5',
    habit: null,
    trap: { en: 'Thinking return stops after the first value, or adds the two values.', th: 'คิดว่า return หยุดหลังค่าแรก หรือบวกสองค่าเข้าด้วยกัน' },
    rule: { en: 'return x, y hands back one tuple (x, y); print shows it with round brackets.', th: 'return x, y ส่งทูเพิลเดียว (x, y) กลับมา และ print แสดงพร้อมวงเล็บโค้ง' },
  },
};
