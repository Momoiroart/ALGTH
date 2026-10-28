// PY1 L1: boxes, text and the input surprise. Our own programs, plus a challenge from POSN 2568 Q36 (the first round of its
// loop written out), recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and model
// programs are in pysteps-keys/posn-py1-l1.json, not here.
import type { PyStepsLesson } from './types.ts';

export const posnPy1L1: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py1-l1', module: 'posn-py-values', order: 1, time: 25, language: 'python',
  title: { en: 'Boxes, text and the input surprise', th: 'กล่อง ข้อความ และเรื่องแปลกของ input' },
  story: {
    en: 'Help Wun turn input into numbers. Start by adding two ages, then use what you learn to calculate a rectangle’s area and perimeter.',
    th: 'ช่วยวุ้นเปลี่ยนข้อมูลที่ป้อนให้เป็นตัวเลข เริ่มจากบวกอายุสองคน แล้วนำสิ่งที่เรียนรู้ไปคำนวณพื้นที่และความยาวรอบรูปของสี่เหลี่ยมผืนผ้า',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'ages', points: 0, intro: 'AT-1',
      prompt: {
        en: 'Guess what shows on the screen.\nYou have a short program with 2 input() and 4 cards. input() waits for you to enter something. First you enter 5 and press Enter. Then you enter 7 and press Enter.\nYou\'re done when you have picked 1 card. Just guess, this one has no points.\nPress \'Check\'.\nYou\'ll learn: what input() gives back.',
        th: 'ทายดูว่าจอจะขึ้นอะไร\nในหน้านี้มีโปรแกรมสั้น ๆ ที่มี input() 2 ตัว และตัวเลือก 4 ข้อ input() คือคำสั่งที่รอให้เราป้อนข้อมูล ครั้งแรกเราป้อน 5 แล้วกด Enter ครั้งที่สองป้อน 7 แล้วกด Enter\nเสร็จเมื่อเลือกได้ 1 ข้อ ทายได้เลย ข้อนี้ไม่คิดคะแนน\nกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: input() ให้ค่าแบบไหนกลับมา',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '12', th: '12' }, note: { en: 'That would be number adding. Look at what input() hands back.', th: 'แบบนั้นคือการบวกตัวเลข ลองดูว่า input() ส่งค่าอะไรกลับมา' } },
        { id: 'b', text: { en: '57', th: '57' }, note: { en: 'input() gives text, and + on two texts joins them: "5" then "7".', th: 'input() ให้ค่าเป็นข้อความ และ + กับข้อความสองอันคือการต่อกัน: "5" ต่อด้วย "7"' } },
        { id: 'c', text: { en: '5 7', th: '5 7' }, note: { en: 'Joining text adds no space between the parts.', th: 'การต่อข้อความไม่ได้เติมช่องว่างให้' } },
        { id: 'd', text: { en: 'An error', th: 'เกิดข้อผิดพลาด' }, note: { en: 'Two texts can be joined with +, so nothing goes wrong here.', th: 'ข้อความสองอันใช้ + ต่อกันได้ จึงไม่มีข้อผิดพลาด' } },
      ] },
    },
    {
      id: 'boxes', phase: 'learn', program: 'ages', runner: 'ages', points: 2, intro: 'AT-2',
      prompt: {
        en: 'Press \'Next line\' until the program finishes, then tick every true sentence.\nYou have the same program (we enter 5, then 7), the \'Boxes\' panel and 4 sentences. In the Boxes, a value inside quotes (\'hi\' or "hi") is text. A value with no quotes is a number.\nYou\'re done when you have ticked every true sentence. There may be more than one.\nPress \'Check\'.\nYou\'ll learn: what kind of value input() puts in a box.',
        th: 'กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ แล้วติ๊กทุกข้อที่ถูก\nในหน้านี้มีโปรแกรมเดิม (เราป้อน 5 แล้วป้อน 7) ช่อง \'กล่อง\' และประโยค 4 ข้อ ในช่อง \'กล่อง\' ค่าที่มีเครื่องหมายคำพูดล้อมอยู่ เช่น \'hi\' หรือ "hi" คือข้อความ ค่าที่ไม่มีคือตัวเลข\nเสร็จเมื่อติ๊กครบทุกข้อที่ถูก (อาจถูกหลายข้อ)\nกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: input() ใส่ค่าแบบไหนลงในกล่อง',
      },
      hint: {
        en: 'Check each sentence against the Boxes after the last line: does box a show quotes? Then look at what a + b put on the screen.',
        th: 'เทียบแต่ละข้อกับช่อง \'กล่อง\' หลังบรรทัดสุดท้าย: กล่อง a มีเครื่องหมายคำพูดไหม แล้วดูว่า a + b ทำให้จอขึ้นอะไร',
        math: [{ en: 'quotes around a value = text, no quotes = number', th: 'ค่าที่มีเครื่องหมายคำพูด = ข้อความ ไม่มี = ตัวเลข' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'input() always hands back text.', th: 'input() ส่งค่ากลับมาเป็นข้อความเสมอ' }, note: { en: 'Yes: the box shows \'5\' with quotes, so it is text.', th: 'ใช่ กล่องแสดง \'5\' มีเครื่องหมายคำพูด จึงเป็นข้อความ' } },
        { id: 'b', text: { en: 'Box a holds the number 5.', th: 'กล่อง a เก็บตัวเลข 5' }, note: { en: 'The quotes in the box say it is the text \'5\', not the number.', th: 'เครื่องหมายคำพูดในกล่องบอกว่าเป็นข้อความ \'5\' ไม่ใช่ตัวเลข' } },
        { id: 'c', text: { en: '+ on two texts joins them.', th: '+ กับข้อความสองอันคือการต่อกัน' }, note: { en: 'Yes: \'5\' + \'7\' is \'57\'.', th: 'ใช่ \'5\' + \'7\' ได้ \'57\'' } },
        { id: 'd', text: { en: 'print adds the numbers before it shows them on the screen.', th: 'print บวกตัวเลขให้ก่อนขึ้นบนจอ' }, note: { en: 'print only shows a value; it does no maths. Look at the line before it.', th: 'print แค่แสดงค่า ไม่ได้คำนวณอะไร ลองดูบรรทัดก่อนหน้านั้น' } },
      ] },
    },
    {
      id: 'repeat', phase: 'practise', program: 'repeat', points: 2,
      prompt: {
        en: 'Work out what shows on the screen, then pick that card.\nYou have 2 lines of code: word = "ha", then print(word * 3). * also works with text: it repeats the text. Read every choice carefully.\nYou\'re done when you have picked 1 card.\nPress \'Check\'.\nYou\'ll learn: what * does to text.',
        th: 'คิดว่าจอจะขึ้นอะไร แล้วเลือกข้อนั้น\nในหน้านี้มีโค้ด 2 บรรทัด คือ word = "ha" แล้วตามด้วย print(word * 3) เครื่องหมาย * ใช้กับข้อความได้ด้วย จะเป็นการทำข้อความซ้ำ อ่านทุกตัวเลือกให้ดี\nเสร็จเมื่อเลือกได้ 1 ข้อ\nกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: * ทำอะไรกับข้อความ',
      },
      hint: {
        en: 'Text * a whole number makes copies of the text. Count how many copies, then compare each choice with the text letter by letter.',
        th: 'ข้อความ * จำนวนเต็ม คือการทำสำเนาข้อความนั้น นับว่าได้กี่ชุด แล้วเทียบแต่ละตัวเลือกกับข้อความทีละตัวอักษร',
        math: [{ en: 'text * n = the text, n times', th: 'ข้อความ * n = ข้อความนั้น n ครั้ง' }],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: 'ha3', th: 'ha3' }, note: { en: '* does not glue the number on; it repeats the text.', th: '* ไม่ได้เอาตัวเลขไปต่อท้าย แต่ทำซ้ำข้อความ' } },
        { id: 'b', text: { en: 'ha ha ha', th: 'ha ha ha' }, note: { en: 'Repeating adds no spaces between the copies.', th: 'การทำซ้ำไม่ได้เติมช่องว่างระหว่างแต่ละชุด' } },
        { id: 'c', text: { en: 'hahaha', th: 'hahaha' }, note: { en: 'Text * 3 is the text three times, side by side.', th: 'ข้อความ * 3 คือข้อความนั้นสามครั้งติดกัน' } },
        { id: 'd', text: { en: 'An error', th: 'เกิดข้อผิดพลาด' }, note: { en: 'Text times a whole number is allowed in Python.', th: 'ใน Python ข้อความคูณจำนวนเต็มได้' } },
      ] },
    },
    {
      id: 'int-boxes', phase: 'learn', program: 'ages-int', runner: 'ages-int', points: 2,
      prompt: {
        en: 'Press \'Next line\' to the end, then tick every true sentence.\nYou have Wun\'s new program: int( ) now sits around input(). We enter 5, then 7, like before. You also have the \'Boxes\' panel and 4 sentences. See how boxes a and b look different from last time.\nYou\'re done when you have ticked every true sentence. There may be more than one.\nPress \'Check\'.\nYou\'ll learn: what int( ) does to the text from input().',
        th: 'กด \'บรรทัดถัดไป\' จนจบ แล้วติ๊กทุกข้อที่ถูก\nในหน้านี้มีโปรแกรมใหม่ของวุ้น คราวนี้วุ้นใส่ int( ) ครอบ input() ไว้ เราป้อน 5 แล้วป้อน 7 เหมือนเดิม มีช่อง \'กล่อง\' และประโยค 4 ข้อ ลองดูว่ากล่อง a กับ b ต่างจากเมื่อกี้ตรงไหน\nเสร็จเมื่อติ๊กครบทุกข้อที่ถูก (อาจถูกหลายข้อ)\nกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: int( ) ทำอะไรกับข้อความที่ได้จาก input()',
      },
      hint: {
        en: 'Put this run next to the last one: are there quotes around the values in boxes a and b now? Then look at what a + b put on the screen this time.',
        th: 'เทียบรอบนี้กับรอบที่แล้ว: ค่าในกล่อง a กับ b ยังมีเครื่องหมายคำพูดไหม แล้วดูว่ารอบนี้ a + b ทำให้จอขึ้นอะไร',
        math: [{ en: 'number + number adds, text + text joins', th: 'ตัวเลข + ตัวเลข คือการบวก ข้อความ + ข้อความ คือการต่อกัน' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'int(\'7\') gives the number 7.', th: 'int(\'7\') ได้ตัวเลข 7' }, note: { en: 'Yes: the box shows 7 with no quotes now.', th: 'ใช่ ตอนนี้กล่องแสดง 7 ไม่มีเครื่องหมายคำพูด' } },
        { id: 'b', text: { en: 'int() changes the 5 and 7 we enter on the screen.', th: 'int() ทำให้ 5 กับ 7 ที่เราป้อนเข้าไปบนจอเปลี่ยนไป' }, note: { en: 'We still enter 5 and 7; int() only changes the value the program keeps in the box.', th: 'เรายังป้อน 5 กับ 7 เหมือนเดิม int() แค่เปลี่ยนค่าที่โปรแกรมเก็บไว้ในกล่อง' } },
        { id: 'c', text: { en: 'With both boxes numbers, a + b adds.', th: 'เมื่อทั้งสองกล่องเป็นตัวเลข a + b คือการบวก' }, note: { en: 'Yes: numbers add, texts join.', th: 'ใช่ ตัวเลขบวกกัน ข้อความต่อกัน' } },
        { id: 'd', text: { en: 'The screen still shows 57, like last time.', th: 'จอยังขึ้น 57 เหมือนเมื่อกี้' }, note: { en: 'Step to the end and look at the screen again: the boxes are not text any more.', th: 'กดจนจบแล้วดูจออีกครั้ง ตอนนี้ค่าในกล่องไม่ใช่ข้อความแล้ว' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2, intro: 'AT-3',
      prompt: {
        en: 'Pick the word for the gap ____ on line 2 so the screen shows 12.\nYou have a 3-line program with one gap, and 4 word cards. We enter 5, then 7, like before.\nYou\'re done when the screen shows 12. If it is not right, you will see what that word really does, and you can try another.\nPress \'Check\'. It runs the program with your word.\nYou\'ll learn: how to read a number with input().',
        th: 'เลือกคำมาเติมช่อง ____ ในบรรทัด 2 ให้จอขึ้น 12\nในหน้านี้มีโปรแกรม 3 บรรทัดที่มีช่องว่าง 1 ช่อง และการ์ดคำ 4 ใบ เราป้อน 5 แล้วป้อน 7 เหมือนเดิม\nเสร็จเมื่อจอขึ้น 12 ถ้ายังไม่ใช่ จะได้เห็นว่าคำนั้นทำให้จอขึ้นอะไร แล้วลองคำอื่นได้\nกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมกับคำที่เลือก\nสิ่งที่จะได้เรียนรู้: วิธีรับตัวเลขด้วย input()',
      },
      hint: {
        en: 'For the screen to show 12, a + b must add two numbers. input() hands back text, so the word in the gap has to turn the text \'7\' into the number 7.',
        th: 'จอจะขึ้น 12 ได้ a + b ต้องเป็นการบวกตัวเลขสองตัว แต่ input() ให้ค่าเป็นข้อความ คำในช่อง ____ จึงต้องเปลี่ยนข้อความ \'7\' ให้เป็นตัวเลข 7',
        math: [{ en: 'number + number: 5 + 7 = 12', th: 'ตัวเลข + ตัวเลข: 5 + 7 = 12' }],
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'str', text: { en: 'str', th: 'str' }, note: { en: 'str keeps it text, and a number + text is a TypeError.', th: 'str ทำให้ยังเป็นข้อความ และตัวเลข + ข้อความจะเกิด TypeError' } },
        { id: 'int', text: { en: 'int', th: 'int' }, note: { en: 'int turns the text \'7\' into the number 7, so 5 + 7 is 12.', th: 'int เปลี่ยนข้อความ \'7\' เป็นตัวเลข 7 จึงได้ 5 + 7 = 12' } },
        { id: 'len', text: { en: 'len', th: 'len' }, note: { en: 'len counts characters: \'7\' has 1, so 5 + 1 = 6 and the screen shows 6.', th: 'len นับจำนวนตัวอักษร \'7\' มี 1 ตัว จึงได้ 5 + 1 = 6 จอจึงขึ้น 6' } },
        { id: 'print', text: { en: 'print', th: 'print' }, note: { en: 'print shows the 7 but gives back nothing (None), and 5 + None is a TypeError.', th: 'print แสดง 7 แต่ไม่ส่งค่ากลับ (None) และ 5 + None เกิด TypeError' } },
      ] },
    },
    {
      id: 'name', phase: 'practise', program: 'name', points: 3, intro: 'AT-4',
      prompt: {
        en: 'Work out in your head what shows on the screen, and type only that. Don\'t copy the code.\nYou have 4 lines of code and an empty answer box. len( ) counts how many letters there are.\nYou\'re done when the box has one line for each print, no quotes, capitals exactly as in the code. Example: for print("hi") then print(5), you type:\nhi\n5\nPress \'Check\'.\nYou\'ll learn: what *, len( ) and + do with text.',
        th: 'คิดในใจว่าจอจะขึ้นอะไร แล้วพิมพ์ลงช่องเฉพาะสิ่งนั้น ไม่ต้องลอกโค้ด\nในหน้านี้มีโค้ด 4 บรรทัดและช่องให้พิมพ์คำตอบ ส่วน len( ) คือการนับว่ามีกี่ตัวอักษร\nเสร็จเมื่อในช่องมี 1 บรรทัดต่อ print 1 ครั้ง ไม่ต้องใส่เครื่องหมายคำพูด ตัวพิมพ์ใหญ่-เล็กให้ตรงกับในโค้ด ตัวอย่าง: ถ้าโค้ดคือ print("hi") แล้ว print(5) ให้พิมพ์ลงช่องว่า\nhi\n5\nกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: *, len( ) และ + ทำอะไรกับข้อความ',
      },
      hint: {
        en: 'Go one print at a time and keep what is in box name in mind. * with text repeats it, len( ) counts the letters, and + with two texts joins them.',
        th: 'คิดทีละ print โดยจำไว้ว่ากล่อง name เก็บอะไร * กับข้อความคือทำซ้ำ len( ) คือนับตัวอักษร และ + กับข้อความสองอันคือต่อกัน',
        math: [
          { en: 'text * n = the text, n times', th: 'ข้อความ * n = ข้อความนั้น n ครั้ง' },
          { en: 'len(text) = how many letters it has', th: 'len(ข้อความ) = จำนวนตัวอักษร' },
        ],
      },
      ask: { kind: 'console' },
    },
    {
      id: 'fix', phase: 'fix', points: 5,
      prompt: {
        en: 'Fix the bug in Wun\'s program.\nYou have Wun\'s program. It reads 2 whole numbers: first the coins Wun has, then the coins a friend gives. It should show 2 lines: all the coins together, then the coins left after Wun buys a kite for 5 coins.\nYou\'re done when we enter 12, then 8, and the screen shows 20 on the first line and 15 on the second.\nPress \'Run\' to see what happens now. When it works, press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: how to read an error message and fix a bug.',
        th: 'แก้บั๊ก (bug: จุดที่ผิดในโปรแกรม) ในโปรแกรมของวุ้น\nในหน้านี้มีโปรแกรมของวุ้น รับเลขจำนวนเต็ม 2 ตัว ตัวแรกคือเหรียญที่วุ้นมี ตัวที่สองคือเหรียญที่เพื่อนให้ จอควรขึ้น 2 บรรทัด: เหรียญทั้งหมดรวมกัน แล้วตามด้วยเหรียญที่เหลือหลังวุ้นซื้อว่าวราคา 5 เหรียญ\nเสร็จเมื่อเราป้อน 12 แล้วตามด้วย 8 แล้วจอขึ้น 20 ในบรรทัดแรก และ 15 ในบรรทัดที่สอง\n{learner} กด \'รัน\' ดูก่อนว่าตอนนี้เกิดอะไรขึ้น พอแก้เสร็จแล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: วิธีอ่านข้อความแจ้งข้อผิดพลาดแล้วแก้บั๊ก',
      },
      hint: {
        en: 'Read the error first: which line stops? Look at what kind of value each box holds when that line runs.',
        th: 'อ่านข้อความแจ้งข้อผิดพลาดก่อน ว่าหยุดที่บรรทัดไหน แล้วดูว่าตอนบรรทัดนั้นทำงาน แต่ละกล่องเก็บค่าแบบไหน',
        math: [
          { en: 'input() always gives text; int() turns the text into a whole number', th: 'input() ให้ค่าเป็นข้อความเสมอ int() เปลี่ยนข้อความเป็นจำนวนเต็ม' },
          { en: 'text + number is a TypeError; number + number adds', th: 'ข้อความ + ตัวเลข เกิด TypeError ตัวเลข + ตัวเลข คือการบวก' },
          { en: 'total = coins + gift', th: 'เหรียญทั้งหมด = เหรียญที่มี + เหรียญที่เพื่อนให้' },
          { en: 'left = total − 5', th: 'เหรียญที่เหลือ = เหรียญทั้งหมด − 5' },
        ],
      },
      ask: { kind: 'code', mode: 'fix', showHow: 'partial',
        starter: 'coins = input()\ngift = int(input())\ntotal = coins + gift\nprint(total)\nprint(total - 5)\n',
        visibleCases: [{ id: 'case-1', input: ['12', '8'], expected: ['20', '15'] }], skeleton: '# check: input() gives text; can text be added to a number?\ncoins = ___\ngift = int(input())\ntotal = coins + gift\nprint(total)\nprint(total - 5)\n', skeletonTh: '# ตรวจดู: input() ให้ค่าเป็นข้อความ ข้อความบวกกับตัวเลขได้ไหม\ncoins = ___\ngift = int(input())\ntotal = coins + gift\nprint(total)\nprint(total - 5)\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: {
        en: 'Write a program for Wun\'s rectangle-shaped garden.\nYou have a starter with a # note for each of the 3 parts.\nRead: 2 whole numbers, first the length of the garden, then its width (in metres).\nWork out: the area and the perimeter (the fence along all 4 sides).\nPrint: the area on the first line, then the perimeter on the second line.\nYou\'re done when we enter 4, then 3, and the screen shows 12 on the first line and 14 on the second.\nPress \'Run\' to try it, then press \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: how to read numbers, work out two answers and print each one.',
        th: '{learner} ช่วยวุ้นเขียนโปรแกรมให้สวนรูปสี่เหลี่ยมผืนผ้า\nในหน้านี้มีโค้ดตั้งต้นที่มีบรรทัด # บอกไว้ทั้ง 3 ส่วน\nส่วนรับค่า: รับเลขจำนวนเต็ม 2 ตัว ตัวแรกคือความยาวของสวน ตัวที่สองคือความกว้าง (หน่วยเป็นเมตร)\nส่วนคำนวณ: หาพื้นที่และความยาวรอบรูป (ความยาวรั้วทั้ง 4 ด้าน)\nส่วนแสดงผล: ให้จอขึ้นพื้นที่ในบรรทัดแรก แล้วขึ้นความยาวรอบรูปในบรรทัดที่สอง\nเสร็จเมื่อเราป้อน 4 แล้วตามด้วย 3 แล้วจอขึ้น 12 ในบรรทัดแรก และ 14 ในบรรทัดที่สอง\nกด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: รับตัวเลข คำนวณสองค่า แล้วแสดงทีละบรรทัด',
      },
      hint: {
        en: 'Read each number into a separate box with int(input()). Then use the two formulas, and print each answer with a separate print.',
        th: 'รับเลขแต่ละตัวใส่กล่องแยกกันด้วย int(input()) แล้วใช้สูตร 2 สูตรนี้ จากนั้นใช้ print แยกกัน คำตอบละ 1 ครั้ง',
        math: [
          { en: 'area = length × width', th: 'พื้นที่ = ความยาว × ความกว้าง' },
          { en: 'perimeter = 2 × (length + width)', th: 'ความยาวรอบรูป = 2 × (ความยาว + ความกว้าง)' },
        ],
      },
      ask: { kind: 'code', mode: 'write',
        starter: '# 1. Read the length, then the width (whole numbers)\n\n# 2. Work out the area and the perimeter\n\n# 3. Print the area, then the perimeter\n',
        visibleCases: [{ id: 'case-1', input: ['4', '3'], expected: ['12', '14'] }], skeleton: '# 1. Read: the length, then the width (whole numbers)\nlength = int(input())\nwidth = ___\n# 2. Work out: area = length × width, perimeter = 2 × (length + width)\narea = ___\nperimeter = ___\n# 3. Print: the area, then the perimeter\nprint(___)\nprint(___)\n', skeletonTh: '# 1. รับค่า: ความยาว แล้วตามด้วยความกว้าง (จำนวนเต็ม)\nlength = int(input())\nwidth = ___\n# 2. คำนวณ: พื้นที่ = ความยาว × ความกว้าง, ความยาวรอบรูป = 2 × (ความยาว + ความกว้าง)\narea = ___\nperimeter = ___\n# 3. แสดงผล: พื้นที่ แล้วตามด้วยความยาวรอบรูป\nprint(___)\nprint(___)\n' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2568, question 36 (the first round of its loop written out, lines as printed; the last two prints are ours).', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2568 ข้อ 36 (เขียนรอบแรกของส่วนที่ทำซ้ำออกมาทีละบรรทัด บรรทัดตามที่พิมพ์ในข้อสอบ ส่วน print สองบรรทัดสุดท้ายเราเพิ่มเอง)' },
      prompt: {
        en: 'Work out what shows on the screen, and type only that. Don\'t copy the code.\nYou have a program from a real POSN paper! It has no input. print(a, b) shows a, then one space, then b.\nYou\'re done when the box has one line for each print. Example: print("hi", 5) shows hi 5.\nPress \'Check\'. Stuck? Open \'Hint 1\' first (\'Hint 2\' shows the answer and halves your points).\nYou\'ll learn: how boxes change, and how print(a, b), str( ) and * show values.',
        th: 'คิดว่าจอจะขึ้นอะไร แล้วพิมพ์ลงช่องเฉพาะสิ่งนั้น ไม่ต้องลอกโค้ด\nในหน้านี้มีโจทย์ท้าทายจากข้อสอบ สอวน. จริง! โปรแกรมนี้ไม่มีการป้อนข้อมูล print(a, b) จะแสดง a เว้น 1 ช่อง แล้วตามด้วย b\nเสร็จเมื่อในช่องมี 1 บรรทัดต่อ print 1 ครั้ง ตัวอย่าง: print("hi", 5) จอขึ้น hi 5\nกด \'ตรวจคำตอบ\' ถ้าติด เปิด \'คำใบ้ 1\' ก่อน (คำใบ้ 2 จะเฉลย คะแนนเหลือครึ่งเดียว)\nสิ่งที่จะได้เรียนรู้: ค่าในกล่องเปลี่ยนอย่างไร และ print(a, b), str( ) กับ * แสดงค่าอย่างไร',
      },
      ask: { kind: 'console' },
    },
  ],
  hints: [
    { en: 'Go line by line and keep the boxes a and b in mind: each new value replaces the old one.', th: 'ทำทีละบรรทัด โดยจำค่าในกล่อง a กับ b ไว้ ค่าใหม่จะแทนที่ค่าเดิม',
      math: [
        { en: 'a = a - 15: the new a is the old a minus 15', th: 'a = a - 15: a ใหม่ = a เดิม − 15' },
        { en: 'b = b + 2: the new b is the old b plus 2', th: 'b = b + 2: b ใหม่ = b เดิม + 2' },
        { en: 'str(n) turns a number into text; text + text joins, text * n repeats', th: 'str(n) เปลี่ยนตัวเลขเป็นข้อความ ข้อความ + ข้อความ คือการต่อกัน ข้อความ * n คือการทำซ้ำ' },
      ] },
    { en: 'Work line by line, one statement each:', th: 'ทำทีละบรรทัด บรรทัดละ 1 คำสั่ง:',
      math: [
        { en: 'a = 95', th: 'a = 95' },
        { en: 'b = 0', th: 'b = 0' },
        { en: 'a = 95 − 15 = 80', th: 'a = 95 − 15 = 80' },
        { en: 'b = 0 + 2 = 2', th: 'b = 0 + 2 = 2' },
        { en: 'print(a, b) shows 80 2', th: 'print(a, b) แสดง 80 2' },
        { en: 'str(80) + str(2) = \'80\' + \'2\' = 802', th: 'str(80) + str(2) = \'80\' + \'2\' = 802' },
        { en: 'str(2) * 3 = \'2\' * 3 = 222', th: 'str(2) * 3 = \'2\' * 3 = 222' },
      ] },
  ],
  recap: {
    en: 'input() always gives text. + joins texts and * repeats them; int() turns text into a number before you add. Most programs have 3 parts: read, work out, print.',
    th: 'input() ให้ค่าเป็นข้อความเสมอ + คือการต่อข้อความ * คือการทำซ้ำ ถ้าจะบวกเลขต้องใช้ int() แปลงก่อน โปรแกรมส่วนใหญ่มี 3 ส่วน: รับค่า คำนวณ แล้วแสดงผล',
  },
  notePrompt: { en: 'What surprised you about input()?', th: 'อะไรเกี่ยวกับ input() ที่ทำให้แปลกใจ' },
  trap: {
    line: 3, code: 'print(a + b)', habit: null,
    trap: { en: 'Two inputs look like numbers, so it seems + adds them.', th: 'input สองค่าดูเหมือนตัวเลข เลยคิดว่า + จะบวกกัน' },
    rule: { en: 'input() gives text: convert with int() before adding.', th: 'input() ให้ข้อความ ต้องแปลงด้วย int() ก่อนบวก' },
  },
};
