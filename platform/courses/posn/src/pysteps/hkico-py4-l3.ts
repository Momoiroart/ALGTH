// HKICO PY4 L3: Scope and changing a list (HKICO Python module 4, functions; the Owner-approved
// module 4 plan). Our own HKICO-style steps with 5 cards (A-E), fix and write code steps, and the challenge on
// HKICO Python Preliminary Round 2021-2022 sample paper (0.2), question 13 with its code and 5 choices as printed.
// Recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/hkico-py4-l3.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoPy4L3: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-py4-l3',
  module: 'hkico-py-functions',
  order: 3,
  time: 20,
  language: 'python',
  title: { en: 'Scope and changing a list', th: 'ขอบเขตตัวแปรและการแก้ลิสต์' },
  story: {
    en: 'Pong sees that each machine in the workshop has its own drawer of names. A name put in the drawer inside a machine stays there; but a list handed to a machine is the same list, so the machine can change it.',
    th: 'ป๋องเห็นว่าเครื่องแต่ละเครื่องในโรงช่างมีลิ้นชักชื่อของตัวเอง ชื่อที่ตั้งไว้ในเครื่องจะอยู่ในลิ้นชักนั้น แต่ลิสต์ (list: รายการของหลายค่า) ที่ส่งให้เครื่องเป็นลิสต์เดียวกัน เครื่องจึงแก้ลิสต์นั้นได้',
  },
  steps: [
    {
      id: 'predict',
      phase: 'predict',
      program: 'predict',
      points: 0,
      prompt: {
        en: 'Read the code and guess what it prints. This one has no points.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if your guess was right.\nYou\'ll learn: how much you already know about scope and changing a list.',
        th: 'อ่านโค้ด แล้วลองทายว่าจอจะพิมพ์อะไร ข้อนี้ไม่คิดคะแนน\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าทายถูกไหม\nสิ่งที่จะได้เรียนรู้: ตัวเองรู้เรื่องขอบเขตตัวแปรและการแก้ลิสต์มากแค่ไหนแล้ว',
      },
      task: {
        chip: { en: 'Guess · scope', th: 'ลองทาย · ขอบเขตตัวแปร' },
        look: 'blocks',
        goal: { en: 'What does this code print? Have a guess.', th: 'โค้ดนี้พิมพ์อะไร ลองทายดู' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'You picked 1 card and pressed [Check].', th: 'เลือก 1 ข้อและกด [ตรวจคำตอบ] แล้ว' },
        why: { en: 'You\'ll find out what you already know about scope.', th: 'จะได้รู้ว่าตอนนี้รู้เรื่องขอบเขตตัวแปรแค่ไหนแล้ว' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '9\n9', th: '9\n9' },
            note: {
              en: 'That needs global x inside change. Without it, x = 9 makes a new local x.',
              th: 'แบบนั้นต้องมี global x ใน change ถ้าไม่มี x = 9 จะสร้าง x ตัวใหม่ที่เป็นตัวแปรภายใน',
            },
          },
          {
            id: 'b',
            text: { en: '5\n5', th: '5\n5' },
            note: { en: 'Inside change, x = 9 runs before print(x). Check which print runs first.', th: 'ใน change บรรทัด x = 9 ทำงานก่อน print(x) ลองเช็กว่า print ไหนทำงานก่อน' },
          },
          {
            id: 'c',
            text: { en: '5\n9', th: '5\n9' },
            note: {
              en: 'change() prints first, before the last line runs. Check what x is printed inside change, and what is printed after.',
              th: 'change() พิมพ์ก่อนบรรทัดสุดท้าย ลองเช็กว่าใน change พิมพ์ x ตัวไหน และหลังจากนั้นพิมพ์อะไร',
            },
          },
          {
            id: 'd',
            text: { en: '9\n5', th: '9\n5' },
            note: {
              en: 'x = 9 inside change makes a local x, printed as 9. The global x is untouched, so the last line is 5.',
              th: 'x = 9 ใน change สร้าง x ภายในและพิมพ์ 9 ส่วน x ด้านนอกไม่ถูกแตะ บรรทัดสุดท้ายจึงเป็น 5',
            },
          },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'Python can run this program without an error.', th: 'Python รันโปรแกรมนี้ได้โดยไม่มีข้อผิดพลาด' } },
        ],
      },
    },
    {
      id: 'same-list',
      phase: 'learn',
      program: 'same-list',
      runner: 'same-list',
      points: 2,
      prompt: {
        en: 'Press \'Next line\' until the program finishes. Then tick the 2 true sentences.\nYou have: the program, its boxes, and 4 sentences.\nDone when: 2 sentences are ticked.\nCheck: press \'Check\' to see if both are right.\nYou\'ll learn: to follow code with scope and changing a list one line at a time.',
        th: 'กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ แล้วติ๊ก 2 ข้อที่ถูก\nสิ่งที่มีให้: โปรแกรม กล่องเก็บค่า และประโยค 4 ข้อ\nเสร็จเมื่อ: ติ๊กครบ 2 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกทั้ง 2 ข้อไหม\nสิ่งที่จะได้เรียนรู้: การไล่ดูโค้ดเรื่องขอบเขตตัวแปรและการแก้ลิสต์ทีละบรรทัด',
      },
      task: {
        chip: { en: 'Learn · one list, two names', th: 'เรียนรู้ · ลิสต์เดียว สองชื่อ' },
        look: 'next',
        goal: { en: 'Which 2 sentences are true for this program?', th: 'ประโยค 2 ข้อไหนที่ถูกกับโปรแกรมนี้' },
        steps: [
          { en: 'Press [Next line] until the end.', th: 'กด [บรรทัดถัดไป] จนจบ' },
          { en: 'Watch p and q in the boxes.', th: 'ดูค่า p และ q ในกล่อง' },
          { en: 'Tick 2, then press [Check].', th: 'ติ๊ก 2 ข้อ แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your 2 ticks match what the program did.', th: '2 ข้อที่ติ๊กตรงกับสิ่งที่โปรแกรมทำ' },
        why: { en: 'You\'ll see when a function changes the caller\'s list.', th: 'จะได้เห็นว่าเมื่อไรฟังก์ชันแก้ลิสต์ของผู้เรียก' },
      },
      hint: {
        en: 'Ask for each line: does it change the list itself, or does it make a new list and point the name at it?',
        th: 'ถามทุกบรรทัดว่า แก้ตัวลิสต์เอง หรือสร้างลิสต์ใหม่แล้วให้ชื่อชี้ไปที่ลิสต์ใหม่',
      },
      ask: {
        kind: 'choice',
        mode: 'true',
        many: true,
        count: 2,
        options: [
          {
            id: 'a',
            text: { en: 'a and p are two different lists.', th: 'a กับ p เป็นลิสต์คนละลิสต์' },
            note: { en: 'The call makes a a second name for the same list as p.', th: 'การเรียกทำให้ a เป็นอีกชื่อหนึ่งของลิสต์เดียวกับ p' },
          },
          {
            id: 'b',
            text: { en: 'b = b + [4] changes q.', th: 'b = b + [4] ทำให้ q เปลี่ยน' },
            note: { en: 'b + [4] builds a new list and only b points at it; q is untouched.', th: 'b + [4] สร้างลิสต์ใหม่ และมีแค่ b ที่ชี้ไปที่ลิสต์นั้น q ไม่ถูกแตะ' },
          },
          {
            id: 'c',
            text: { en: 'a.append(4) changes p.', th: 'a.append(4) ทำให้ p เปลี่ยน' },
            note: { en: 'a and p name the same list, so appending through a changes p.', th: 'a กับ p เป็นชื่อของลิสต์เดียวกัน การเติมผ่าน a จึงทำให้ p เปลี่ยน' },
          },
          {
            id: 'd',
            text: { en: 'The program prints [1, 4] [1].', th: 'โปรแกรมพิมพ์ [1, 4] [1]' },
            note: { en: 'p was changed by append; q was not.', th: 'append แก้ p แต่ไม่มีอะไรแก้ q' },
          },
        ],
      },
    },
    {
      id: 'global-count',
      phase: 'practise',
      program: 'global-count',
      points: 2,
      prompt: {
        en: 'Work out what the code prints.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses scope and changing a list.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้ขอบเขตตัวแปรและการแก้ลิสต์',
      },
      task: {
        chip: { en: 'Practise · global', th: 'ฝึก · global' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'Read the code from top to bottom.', th: 'อ่านโค้ดจากบนลงล่าง' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll see what global lets a function change.', th: 'จะได้เห็นว่า global ทำให้ฟังก์ชันแก้อะไรได้' },
      },
      hint: { en: 'What does the global line let tick do? Count the calls.', th: 'บรรทัด global ทำให้ tick ทำอะไรได้ แล้วนับจำนวนครั้งที่เรียก' },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '0', th: '0' },
            note: {
              en: 'global count lets tick change the global count. (Without the global line, count = count + 1 would stop with UnboundLocalError, not print 0.)',
              th: 'global count ทำให้ tick แก้ count ด้านนอกได้ (ถ้าไม่มีบรรทัด global บรรทัด count = count + 1 จะหยุดพร้อม UnboundLocalError ไม่ได้พิมพ์ 0)',
            },
          },
          { id: 'b', text: { en: '1', th: '1' }, note: { en: 'Count how many times tick() is called in the program.', th: 'ลองนับดูว่าในโปรแกรมมีการเรียก tick() ทั้งหมดกี่ครั้ง' } },
          {
            id: 'c',
            text: { en: '2', th: '2' },
            note: { en: 'With global count, each call adds 1 to the global count: 0 → 1 → 2.', th: 'เมื่อมี global count การเรียกแต่ละครั้งบวก 1 ให้ count ด้านนอก: 0 → 1 → 2' },
          },
          {
            id: 'd',
            text: { en: 'None', th: 'None' },
            note: { en: 'print(count) prints the global number count, not what tick returns.', th: 'print(count) พิมพ์ตัวเลข count ด้านนอก ไม่ใช่ค่าที่ tick คืนมา' },
          },
          { id: 'e', text: { en: 'Error', th: 'Error' }, note: { en: 'Python can run this program without an error.', th: 'Python รันโปรแกรมนี้ได้โดยไม่มีข้อผิดพลาด' } },
        ],
      },
    },
    {
      id: 'plus-equals',
      phase: 'practise',
      program: 'plus-equals',
      points: 2,
      prompt: {
        en: 'Work out what the code prints. Careful: one line changes the list, the next one does not.\nWhat is the output of the following code?\nYou have: the code and 5 answers to pick from.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to read code that uses scope and changing a list.',
        th: 'คิดดูว่าโค้ดนี้พิมพ์อะไรออกมา ระวัง บรรทัดหนึ่งแก้ลิสต์ แต่อีกบรรทัดไม่ได้แก้\nWhat is the output of the following code?\nผลลัพธ์ของโค้ดนี้คืออะไร\nสิ่งที่มีให้: โค้ด และคำตอบให้เลือก 5 ข้อ\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การอ่านโค้ดที่ใช้ขอบเขตตัวแปรและการแก้ลิสต์',
      },
      task: {
        chip: { en: 'Practise · += on a list', th: 'ฝึก · += กับลิสต์' },
        look: 'blocks',
        goal: { en: 'What is the output of this code?', th: 'โค้ดนี้พิมพ์อะไรออกมา' },
        steps: [
          { en: 'Only one line changes the list itself.', th: 'มีบรรทัดเดียวที่แก้ลิสต์เดิม' },
          { en: 'Pick 1 card.', th: 'เลือก 1 ข้อ' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'Your card matches what the code prints.', th: 'ข้อที่เลือกตรงกับที่โค้ดพิมพ์' },
        why: { en: 'You\'ll see how += and = differ for a list.', th: 'จะได้เห็นว่า += กับ = ต่างกันยังไงกับลิสต์' },
      },
      hint: { en: 'For a list, += adds to the same list. What does nums = [9] do to data?', th: 'สำหรับลิสต์ += เติมลงในลิสต์เดิม แล้ว nums = [9] ทำอะไรกับ data' },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '[9]', th: '[9]' },
            note: {
              en: 'nums = [9] only points the local name nums at a new list; data still names the first list.',
              th: 'nums = [9] แค่ทำให้ชื่อ nums ภายในชี้ไปที่ลิสต์ใหม่ data ยังเป็นชื่อของลิสต์เดิม',
            },
          },
          {
            id: 'b',
            text: { en: '[7, 8, 0]', th: '[7, 8, 0]' },
            note: {
              en: 'nums += [0] adds 0 to the very list data names; nums = [9] then only moves the local name, so data is [7, 8, 0].',
              th: 'nums += [0] เติม 0 ลงในลิสต์เดียวกับที่ data ชี้อยู่ แล้ว nums = [9] แค่ย้ายชื่อภายใน data จึงเป็น [7, 8, 0]',
            },
          },
          {
            id: 'c',
            text: { en: '[7, 8]', th: '[7, 8]' },
            note: {
              en: 'That is nums = nums + [0], which builds a new list. For a list, += changes the list itself.',
              th: 'นั่นคือ nums = nums + [0] แบบนั้นสร้างลิสต์ใหม่ แต่สำหรับลิสต์ += แก้ตัวลิสต์เอง',
            },
          },
          {
            id: 'd',
            text: { en: '[7, 8, 0, 9]', th: '[7, 8, 0, 9]' },
            note: { en: 'nums = [9] does not add 9; it points nums at a new list and leaves data alone.', th: 'nums = [9] ไม่ได้เติม 9 แต่ทำให้ nums ชี้ไปที่ลิสต์ใหม่ และไม่แตะ data' },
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
        en: 'Fix the program. It should do this: Pong logs the water drops from the workshop tap. Read whole numbers, one per line, until 0. The function log(n) must keep every number in the list seen and add it to total. At the end print how many numbers were logged and their total.\nYou have: a program that tries to do this but has more than one bug.\nDone when: you enter 3, 4 and 0, and the screen shows 2 7.\nCheck: press \'Run\' first to see what goes wrong. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to find and fix bugs in code that uses scope and changing a list.',
        th: '{learner} ช่วยแก้โปรแกรมให้ทำงานแบบนี้: ป๋องจดจำนวนหยดน้ำจากก๊อกในโรงช่าง รับจำนวนเต็มบรรทัดละตัวจนกว่าจะเจอ 0 ฟังก์ชัน log(n) ต้องเก็บทุกตัวไว้ในลิสต์ seen และบวกเข้า total ตอนจบให้พิมพ์จำนวนตัวเลขที่บันทึกและผลรวม\nสิ่งที่มีให้: โปรแกรมที่พยายามทำงานนี้ แต่มีบั๊ก (จุดที่เขียนผิด) มากกว่า 1 ที่\nเสร็จเมื่อ: ป้อน 3, 4 และ 0 แล้วจอขึ้น 2 7\nตรวจ: กด \'รัน\' ดูก่อนว่าผิดตรงไหน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การหาและแก้บั๊กในโค้ดที่ใช้ขอบเขตตัวแปรและการแก้ลิสต์',
      },
      task: {
        chip: { en: 'Fix · the drop log', th: 'แก้บั๊ก · บันทึกหยดน้ำ' },
        look: 'blocks',
        goal: { en: 'Log numbers until 0; print count and total.', th: 'บันทึกเลขจนเจอ 0 แล้วพิมพ์จำนวนตัวและผลรวม' },
        steps: [
          { en: 'Press [Run] and enter 3, 4, then 0.', th: 'กด [รัน] แล้วป้อน 3, 4 แล้ว 0' },
          { en: 'Find and fix every bug.', th: 'หาและแก้บั๊กให้ครบทุกจุด' },
          { en: 'Press [Run] again, then [Check].', th: 'กด [รัน] อีกครั้ง แล้วกด [ตรวจคำตอบ]' },
        ],
        done: { en: 'It shows 2 7.', th: 'จอขึ้น 2 7' },
        why: { en: 'You\'ll fix a function that changes a list and a total.', th: 'จะได้แก้ฟังก์ชันที่แก้ลิสต์และผลรวม' },
      },
      hint: {
        en: 'Press \'Run\' and read the error: assigning to a name inside a function makes it local. Which name should change the list itself, and which name needs the global line?',
        th: 'กด \'รัน\' แล้วอ่านข้อผิดพลาด การกำหนดค่าให้ชื่อในฟังก์ชันทำให้ชื่อนั้นเป็นตัวแปรภายใน ชื่อไหนควรแก้ตัวลิสต์เอง และชื่อไหนต้องใช้บรรทัด global',
      },
      ask: {
        kind: 'code',
        mode: 'fix',
        showHow: 'partial',
        starter: 'seen = []\ntotal = 0\ndef log(n):\n    seen = seen + [n]\n    total = total + n\n\nn = int(input())\nwhile n != 0:\n    log(n)\n    n = int(input())\nprint(len(seen), total)\n',
        visibleCases: [{ id: 'case-1', input: ['3', '4', '0'], expected: ['2 7'] }],
        skeleton: 'seen = []\ntotal = 0\ndef log(n):\n    # total is assigned here, so it must be declared global\n    ___ total\n    # change the list itself instead of making a new one\n    seen.___(n)\n    total = total + n\n\nn = int(input())\nwhile n != 0:\n    log(n)\n    n = int(input())\nprint(len(seen), total)\n',
        skeletonTh: 'seen = []\ntotal = 0\ndef log(n):\n    # total ถูกกำหนดค่าตรงนี้ จึงต้องประกาศว่าเป็น global\n    ___ total\n    # แก้ตัวลิสต์เอง แทนการสร้างลิสต์ใหม่\n    seen.___(n)\n    total = total + n\n\nn = int(input())\nwhile n != 0:\n    log(n)\n    n = int(input())\nprint(len(seen), total)\n',
      },
    },
    {
      id: 'write',
      phase: 'write',
      points: 5,
      prompt: {
        en: 'Write a function double_all(nums) that doubles every number in the list it is given, changing that list itself (it returns nothing).\nYou have: a starter where double_all is still empty. It already reads whole numbers on one line, calls double_all and prints the list.\nDone when: you enter 3 1 4 and the screen shows [6, 2, 8].\nCheck: press \'Run\' to try the example. Then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to write a program that uses scope and changing a list.',
        th: '{learner} ช่วยเขียนฟังก์ชัน double_all(nums) ที่คูณ 2 ให้ทุกตัวในลิสต์ที่ได้รับ โดยแก้ลิสต์นั้นเอง (ไม่ต้องคืนค่า)\nสิ่งที่มีให้: โค้ดเริ่มต้นที่ double_all ข้างในยังว่าง ส่วนที่รับจำนวนเต็มในบรรทัดเดียว เรียก double_all แล้วพิมพ์ลิสต์ มีให้แล้ว\nเสร็จเมื่อ: ป้อน 3 1 4 แล้วจอขึ้น [6, 2, 8]\nตรวจ: กด \'รัน\' ลองกับตัวอย่างก่อน แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: การเขียนโปรแกรมที่ใช้ขอบเขตตัวแปรและการแก้ลิสต์',
      },
      task: {
        chip: { en: 'Write · double the list', th: 'เขียนเอง · คูณสองทั้งลิสต์' },
        look: 'blocks',
        goal: { en: 'double_all(nums) doubles the list itself.', th: 'double_all(nums) คูณสองทุกตัวในลิสต์เดิม' },
        steps: [
          { en: 'Follow the # notes in the editor.', th: 'ทำตามโน้ต # ในช่องเขียนโค้ด' },
          { en: 'Press [Run] and enter \'3 1 4\'.', th: 'กด [รัน] แล้วป้อน \'3 1 4\'' },
          { en: 'Press [Check].', th: 'กด [ตรวจคำตอบ]' },
        ],
        done: { en: 'It shows a list of 6, 2, 8.', th: 'จอขึ้น ลิสต์ของ 6, 2, 8' },
        why: { en: 'You\'ll change a list from inside a function.', th: 'จะได้แก้ลิสต์จากในฟังก์ชัน' },
      },
      hint: {
        en: 'Making a new list inside the function (nums = [...]) does not touch the list outside. Change the old list one place at a time instead.',
        th: 'ถ้าสร้างลิสต์ใหม่ในฟังก์ชัน (nums = [...]) ลิสต์ข้างนอกจะไม่เปลี่ยนเลย ให้แก้ลิสต์เดิมทีละตำแหน่งแทน',
        math: [{ en: 'positions 0 to len(nums) - 1: range(len(nums))', th: 'ตำแหน่ง 0 ถึง len(nums) - 1: range(len(nums))' }],
      },
      ask: {
        kind: 'code',
        mode: 'write',
        showHow: 'partial',
        starter: 'def double_all(nums):\n    # change every item of nums in place\n    pass\n\nnums = [int(t) for t in input().split()]\ndouble_all(nums)\nprint(nums)\n',
        visibleCases: [{ id: 'case-1', input: ['3 1 4'], expected: ['[6, 2, 8]'] }],
        skeleton: 'def double_all(nums):\n    # visit every position and store the doubled value there\n    for i in range(___):\n        nums[i] = ___\n\nnums = [int(t) for t in input().split()]\ndouble_all(nums)\nprint(nums)\n',
        skeletonTh: 'def double_all(nums):\n    # ไปทุกตำแหน่ง แล้วเก็บค่าที่คูณ 2 แล้วไว้ที่ตำแหน่งนั้น\n    for i in range(___):\n        nums[i] = ___\n\nnums = [int(t) for t in input().split()]\ndouble_all(nums)\nprint(nums)\n',
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      program: 'challenge',
      points: 5,
      source: {
        en: 'HKICO Python Preliminary Round 2021-2022 sample paper (0.2), question 13: the code and the 5 choices as printed.',
        th: 'ข้อสอบตัวอย่าง HKICO Python รอบคัดเลือก 2021-2022 (ชุด 0.2) ข้อ 13: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'Solve this challenge from a real HKICO paper. Look at the line inside myfunc that assigns x.\nWhat is the output of the following variable assignment\nYou have: the code, 5 answers to pick from, and \'Hint 1\' below if you get stuck.\nDone when: you have picked 1 answer.\nCheck: press \'Check\' to see if it is right.\nYou\'ll learn: to solve a real exam question on scope and changing a list.',
        th: 'ลองแก้โจทย์ท้าทายจากข้อสอบ HKICO จริงข้อนี้ ดูบรรทัดใน myfunc ที่กำหนดค่าให้ x\nWhat is the output of the following variable assignment\nหลังให้ค่าตัวแปรแบบนี้ ผลลัพธ์คืออะไร\nสิ่งที่มีให้: โค้ด คำตอบให้เลือก 5 ข้อ และ \'คำใบ้ 1\' ด้านล่างถ้าติด\nเสร็จเมื่อ: เลือกคำตอบแล้ว 1 ข้อ\nตรวจ: กด \'ตรวจคำตอบ\' เพื่อดูว่าถูกไหม\nสิ่งที่จะได้เรียนรู้: การแก้ข้อสอบจริงเรื่องขอบเขตตัวแปรและการแก้ลิสต์',
      },
      task: {
        chip: { en: 'Challenge · a real HKICO question', th: 'ท้าทาย · ข้อสอบ HKICO จริง' },
        look: 'blocks',
        goal: { en: 'Real HKICO question: what does it print?', th: 'ข้อสอบ HKICO จริง: โค้ดพิมพ์อะไรออกมา' },
        steps: [
          { en: 'Read the line in myfunc that sets x.', th: 'ดูบรรทัดใน myfunc ที่กำหนดค่า x' },
          { en: 'Pick 1 card, then press [Check].', th: 'เลือก 1 ข้อ แล้วกด [ตรวจคำตอบ]' },
          { en: 'Stuck? [Hint 1] is free.', th: 'ติดอยู่ใช่ไหม เปิด [คำใบ้ 1] ได้ฟรี' },
        ],
        done: { en: 'Your card matches what happens when it runs.', th: 'ข้อที่เลือกตรงกับที่เกิดขึ้นตอนรัน' },
        why: { en: 'You\'ll solve a real exam question on scope.', th: 'จะได้แก้ข้อสอบจริงเรื่องขอบเขตตัวแปร' },
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'Error', th: 'Error' },
            note: {
              en: 'x = x + 1 assigns x inside myfunc, so x is local in the whole function; reading it on the right before it has a value stops Python with UnboundLocalError: cannot access local variable \'x\' where it is not associated with a value.',
              th: 'x = x + 1 กำหนดค่า x ใน myfunc ทำให้ x เป็นตัวแปรภายในทั้งฟังก์ชัน การอ่าน x ทางขวาก่อนที่จะมีค่าจึงทำให้ Python หยุดพร้อม UnboundLocalError: cannot access local variable \'x\' where it is not associated with a value',
            },
          },
          {
            id: 'b',
            text: { en: '76', th: '76' },
            note: {
              en: 'That would need global x in myfunc. Without it, the x on the right is the local x, which has no value yet.',
              th: 'แบบนั้นต้องมี global x ใน myfunc ถ้าไม่มี x ทางขวาคือ x ภายในที่ยังไม่มีค่า',
            },
          },
          {
            id: 'c',
            text: { en: '1', th: '1' },
            note: {
              en: 'A local name does not get 0 automatically. Check if the local x has been given any value yet.',
              th: 'ตัวแปรภายในไม่ได้ค่า 0 โดยอัตโนมัติ ลองดูว่า x ภายในได้ค่าแล้วหรือยัง',
            },
          },
          {
            id: 'd',
            text: { en: '75', th: '75' },
            note: {
              en: 'Check what happens inside myfunc before print(x) at the end can run.',
              th: 'ลองดูว่าเกิดอะไรขึ้นใน myfunc ก่อนที่ print(x) ท้ายสุดจะได้ทำงาน',
            },
          },
          {
            id: 'e',
            text: { en: 'None', th: 'None' },
            note: {
              en: 'Check whether myfunc can finish running the line x = x + 1.',
              th: 'ลองเช็กดูว่า myfunc ทำงานบรรทัด x = x + 1 จนจบได้หรือไม่',
            },
          },
        ],
      },
    },
  ],
  hints: [
    {
      en: 'Inside myfunc, x is assigned. What does that make x for the whole function, and does that x have a value when x + 1 is worked out?',
      th: 'ใน myfunc มีบรรทัดที่กำหนดค่าให้ x บรรทัดนี้ทำให้ x เป็นอะไรทั้งฟังก์ชัน และ x ตัวนั้นมีค่าแล้วหรือยังตอนคำนวณ x + 1',
      math: [
        {
          en: 'assigning a name anywhere in a function makes it local there (unless global is used)',
          th: 'การกำหนดค่าให้ชื่อตรงไหนก็ได้ในฟังก์ชัน ทำให้ชื่อนั้นเป็นตัวแปรภายใน (ยกเว้นใช้ global)',
        },
      ],
    },
    {
      en: 'Step by step:',
      th: 'ทีละขั้น:',
      math: [
        { en: 'x = x + 1 makes x local in myfunc', th: 'x = x + 1 ทำให้ x เป็นตัวแปรภายในของ myfunc' },
        { en: 'x + 1 reads the local x, which has no value yet → UnboundLocalError', th: 'x + 1 อ่าน x ภายในที่ยังไม่มีค่า → UnboundLocalError' },
        { en: 'the program stops; nothing is printed. Answer: A', th: 'โปรแกรมหยุด ไม่มีอะไรพิมพ์ออกมา ตอบข้อ A' },
      ],
    },
  ],
  recap: {
    en: 'If a function gives a name a value, that name belongs to the function only. It covers up the outside name with the same spelling and is gone when the call ends. Using it before it has a value gives UnboundLocalError. global x lets the function change the outside x. A list sent in is the same list, so append, changing one place, and += change it outside too. nums = ... only points the inside name at a new list.',
    th: 'ถ้าฟังก์ชันให้ค่ากับชื่อไหน ชื่อนั้นจะเป็นของฟังก์ชันเท่านั้น ชื่อนี้จะทับชื่อเดียวกันข้างนอกไว้ และหายไปเมื่อเรียกเสร็จ ถ้าเอาไปใช้ก่อนมีค่าจะเจอ UnboundLocalError ส่วน global x ทำให้ฟังก์ชันเปลี่ยน x ข้างนอกได้ ลิสต์ที่ส่งเข้าไปเป็นลิสต์เดียวกัน append การแก้ทีละตำแหน่ง และ += จึงเปลี่ยนลิสต์ข้างนอกด้วย แต่ nums = ... แค่ให้ชื่อข้างในไปชี้ลิสต์ใหม่',
  },
  notePrompt: { en: 'Why does nums.append(1) change the caller\'s list while nums = nums + [1] does not?', th: 'ทำไม nums.append(1) แก้ลิสต์ของผู้เรียก แต่ nums = nums + [1] ไม่แก้' },
  trap: {
    line: 3,
    code: 'x = x + 1',
    habit: null,
    trap: { en: 'Reading x on the right as the global 75.', th: 'อ่าน x ทางขวาว่าเป็น 75 จากด้านนอก' },
    rule: {
      en: 'An assignment anywhere in a function makes that name local for the whole function; use global to change the outer one.',
      th: 'การกำหนดค่าที่ไหนก็ได้ในฟังก์ชันทำให้ชื่อนั้นเป็นตัวแปรภายในทั้งฟังก์ชัน ถ้าจะแก้ตัวด้านนอกให้ใช้ global',
    },
  },
};
