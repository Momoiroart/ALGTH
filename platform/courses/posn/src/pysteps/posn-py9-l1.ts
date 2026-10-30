// PY9 L1: naming a job with def and calling it (module 9, functions and toolkit; my 24 Oct START, built on its
// recommendation under the Owner's 11:40 rule). Our own programs, fix and write code steps (Show me how full: functions
// are new), and our own challenge in the POSN paper's style, labelled as ours (the papers have no function question),
// recorded with CPython (scripts/py-run-steps.py, which traces each call as its own frame); the right answers, code cases,
// references and "Show me how" plans are in pysteps-keys/posn-py9-l1.json, not here.
import type { PyStepsLesson } from './types.ts';

export const posnPy9L1: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py9-l1', module: 'posn-py-functions', order: 1, time: 25, language: 'python',
  title: { en: 'Naming a job: def and calling it', th: 'ตั้งชื่อให้งาน: def และการเรียกใช้' },
  story: {
    en: 'At the garden shop, Pong is tired of writing the same lines again and again. Nana shows him a trick: give the job a name once with def, then call it by its name whenever it is needed.',
    th: 'ที่ร้านในสวน ป๋องเบื่อที่ต้องเขียนบรรทัดเดิมซ้ำแล้วซ้ำอีก นานาจึงสอนเคล็ดลับ: ตั้งชื่อให้งานครั้งเดียวด้วย def แล้วเรียกชื่องานนั้นทุกครั้งที่ต้องใช้',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: {
        en: 'def gives a job a name. What shows on the screen? Pick 1, then press \'Check\'. Just guess, this one has no points.',
        th: 'def ตั้งชื่อให้งาน จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ทายได้เลย ข้อนี้ไม่คิดคะแนน',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: 'Hi', th: 'Hi' }, note: { en: 'Look at the last line: it is not inside the def, so it runs.', th: 'ดูบรรทัดสุดท้าย: บรรทัดนั้นไม่ได้อยู่ใน def จึงทำงาน' } },
        { id: 'b', text: { en: 'Hi, then A on the next line', th: 'Hi แล้ว A ในบรรทัดถัดไป' }, note: { en: 'A def does not run when Python reads it. It waits until a line calls it.', th: 'def ไม่ทำงานตอนที่ Python อ่านเจอ แต่รอจนมีบรรทัดเรียกใช้' } },
        { id: 'c', text: { en: 'A', th: 'A' }, note: { en: 'def only names the job. No line calls hello(), so only print("A") runs.', th: 'def แค่ตั้งชื่อให้งาน ไม่มีบรรทัดไหนเรียก hello() จึงมีแค่ print("A") ที่ทำงาน' } },
        { id: 'd', text: { en: 'NameError', th: 'NameError' }, note: { en: 'Naming a job is fine even if no line calls it.', th: 'ตั้งชื่องานไว้ได้ แม้ไม่มีบรรทัดไหนเรียกใช้' } },
      ] },
    },
    {
      id: 'greet', phase: 'learn', program: 'greet', runner: 'greet', points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch where Python jumps, and the box name. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ ดูว่า Python กระโดดไปที่ไหน และดูกล่อง name 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'A call like greet("Nana") jumps to the def and puts "Nana" in name. When the def ends, Python goes back to the line after the call.',
        th: 'การเรียกอย่าง greet("Nana") กระโดดไปที่ def และใส่ "Nana" ในกล่อง name เมื่อ def ทำงานจบ Python กลับไปที่บรรทัดถัดจากบรรทัดที่เรียก',
        math: [{ en: 'greet("Nana") → name = "Nana"', th: 'greet("Nana") → name = "Nana"' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'Each call greet(...) jumps into the def, and name holds the text in its brackets.', th: 'การเรียก greet(...) แต่ละครั้งกระโดดเข้าไปใน def และกล่อง name เก็บข้อความในวงเล็บ' }, note: { en: 'First name is "Nana", then on the second call it is "Pong".', th: 'ครั้งแรก name เป็น "Nana" พอเรียกครั้งที่สองก็เป็น "Pong"' } },
        { id: 'b', text: { en: 'Python runs line 2 first, before line 3.', th: 'Python ทำบรรทัด 2 ก่อนบรรทัด 3' }, note: { en: 'Line 1 only names the job. Python goes to line 2 only when line 3 calls greet.', th: 'บรรทัด 1 แค่ตั้งชื่องาน Python ไปบรรทัด 2 ก็ต่อเมื่อบรรทัด 3 เรียก greet' } },
        { id: 'c', text: { en: 'The lines in the def run twice, because greet is called twice.', th: 'บรรทัดใน def ทำงาน 2 รอบ เพราะเรียก greet 2 ครั้ง' }, note: { en: 'Every call runs the def again, with its own name.', th: 'การเรียกทุกครั้งทำให้ def ทำงานใหม่ โดยมี name ของตัวเอง' } },
        { id: 'd', text: { en: 'name still holds "Pong" after the program ends.', th: 'กล่อง name ยังเก็บ "Pong" อยู่หลังโปรแกรมจบ' }, note: { en: 'name is a box of the call. When the call ends, the box is gone.', th: 'name เป็นกล่องของการเรียกครั้งนั้น พอการเรียกจบ กล่องก็หายไป' } },
      ] },
    },
    {
      id: 'field', phase: 'practise', program: 'field', points: 2,
      prompt: {
        en: 'Nana packs 17 apples into 5 boxes, the same number in each box. What shows on the screen? Pick 1, then press \'Check\'.',
        th: 'นานาแบ่งแอปเปิล 17 ลูกใส่กล่อง 5 ใบ ใบละเท่า ๆ กัน จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'The values in the call go into the def\'s names in order: the first value to the first name.',
        th: 'ค่าในวงเล็บตอนเรียกเข้าไปอยู่ในชื่อของ def ตามลำดับ: ค่าแรกไปที่ชื่อแรก',
        math: [{ en: 'pack(10, 3) → apples = 10, boxes = 3', th: 'pack(10, 3) → apples = 10, boxes = 3' }],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '17 5', th: '17 5' }, note: { en: 'The def gets 17 and 5, but it prints apples // boxes and apples % boxes.', th: 'def ได้ 17 และ 5 มา แต่พิมพ์ apples // boxes และ apples % boxes' } },
        { id: 'b', text: { en: '3 2', th: '3 2' }, note: { en: '17 // 5 is 3 apples in each box, and 17 % 5 is 2 left over.', th: '17 // 5 คือกล่องละ 3 ลูก และ 17 % 5 คือเหลือ 2 ลูก' } },
        { id: 'c', text: { en: '2 3', th: '2 3' }, note: { en: 'print shows apples // boxes first, then apples % boxes.', th: 'print แสดง apples // boxes ก่อน แล้วจึงแสดง apples % boxes' } },
        { id: 'd', text: { en: '3.4', th: '3.4' }, note: { en: '// gives whole apples in each box, and % gives what is left over.', th: '// ให้จำนวนเต็มต่อกล่อง และ % ให้ส่วนที่เหลือ' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: {
        en: 'One value is missing on line 3 (the ____). Pick the card that makes the screen show *** (3 stars). Then press \'Check\'. If it is not right, you will see what that card really does, and you can try another.',
        th: 'บรรทัด 3 มีค่าหายไป 1 ค่า (ตรง ____) {learner} เลือกการ์ดที่ทำให้จอขึ้น *** (ดาว 3 ดวง) แล้วกด \'ตรวจคำตอบ\' ถ้ายังไม่ใช่ จะได้เห็นว่าการ์ดนั้นทำให้เกิดอะไร แล้วลองใบอื่นได้',
      },
      hint: {
        en: 'Text times a whole number repeats the text. The value in row(...) goes into n.',
        th: 'ข้อความคูณจำนวนเต็มคือการทำข้อความซ้ำ ค่าใน row(...) จะไปอยู่ในกล่อง n',
        math: [{ en: '"*" * 2 → "**"', th: '"*" * 2 → "**"' }],
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'k3', text: { en: '3', th: '3' }, note: { en: 'row(3) puts 3 in n, and "*" * 3 repeats the star 3 times.', th: 'row(3) ใส่ 3 ในกล่อง n และ "*" * 3 ทำดาวซ้ำ 3 ครั้ง' } },
        { id: 'kstr', text: { en: '"3"', th: '"3"' }, note: { en: '"3" is text. Text times text is not allowed: TypeError.', th: '"3" เป็นข้อความ ข้อความคูณข้อความไม่ได้: TypeError' } },
        { id: 'kn', text: { en: 'n', th: 'n' }, note: { en: 'n only exists inside the def, while a call runs. Out here, Python has no box called n: NameError.', th: 'n มีอยู่แค่ใน def ระหว่างที่การเรียกทำงาน ข้างนอกนี้ Python ไม่มีกล่องชื่อ n: NameError' } },
      ] },
    },
    {
      id: 'fix', phase: 'fix', points: 5,
      prompt: {
        en: 'Nana enters a price, then how many. The program should show the total. In the example we enter 12 and 3, so the screen should show 36. Press \'Run\' first, fix the bugs, then press \'Check\'. Careful: there is more than one bug.',
        th: 'นานาป้อนราคา แล้วป้อนจำนวนชิ้น โปรแกรมควรแสดงราคารวม ในตัวอย่าง ป้อน 12 และ 3 จอจึงควรขึ้น 36 {learner} กด \'รัน\' ดูก่อน แก้บั๊กให้ถูก แล้วกด \'ตรวจคำตอบ\' ระวังนะ บั๊กมีมากกว่า 1 ที่',
      },
      hint: {
        en: 'Press \'Run\' and read the error. A def line ends with a colon, like if and while. And a call gives one value for each name in the def\'s brackets.',
        th: 'กด \'รัน\' แล้วอ่านข้อความแจ้งข้อผิดพลาด บรรทัด def ต้องจบด้วยโคลอน เหมือน if และ while และตอนเรียกต้องให้ค่า 1 ค่าต่อชื่อ 1 ชื่อในวงเล็บของ def',
        math: [
          { en: 'def total(price, qty):', th: 'def total(price, qty):' },
          { en: 'total(p, q) → price = p, qty = q', th: 'total(p, q) → price = p, qty = q' },
        ],
      },
      ask: { kind: 'code', mode: 'fix',
        starter: 'def total(price, qty)\n    print(price * qty)\np = int(input())\nq = int(input())\ntotal(p)\n',
        visibleCases: [{ id: 'case-1', input: ['12', '3'], expected: ['36'] }], skeleton: '# check: how does a def line end?\ndef total(price, qty)___\n    print(price * qty)\np = int(input())\nq = int(input())\n# check: does total get a value for each name?\ntotal(p___)\n', skeletonTh: '# ตรวจดู: บรรทัด def จบด้วยอะไร\ndef total(price, qty)___\n    print(price * qty)\np = int(input())\nq = int(input())\n# ตรวจดู: total ได้ค่าครบทุกชื่อไหม\ntotal(p___)\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: {
        en: 'Write a program that reads a number n, then shows a line of n = signs, the word SHOP, and the same line again. Put the line in a def called line(n), so you write it once and call it twice. In the example we enter 4, so the screen should show ====, SHOP and ==== on three lines. Press \'Run\' to try it, then press \'Check\'.',
        th: '{learner} ช่วยเขียนโปรแกรมที่รับตัวเลข n แล้วแสดงเส้นเครื่องหมาย = จำนวน n ตัว คำว่า SHOP และเส้นเดิมอีกครั้ง ให้เขียนเส้นไว้ใน def ชื่อ line(n) จะได้เขียนครั้งเดียวแล้วเรียกใช้ 2 ครั้ง ในตัวอย่าง ป้อน 4 จอควรขึ้น ====, SHOP และ ==== ใน 3 บรรทัด กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Text times a number repeats the text. Put that print in a def, then call it before and after SHOP.',
        th: 'ข้อความคูณตัวเลขคือการทำข้อความซ้ำ ใส่ print นั้นไว้ใน def แล้วเรียกใช้ก่อนและหลัง SHOP',
        math: [{ en: '"=" * 2 → "=="', th: '"=" * 2 → "=="' }],
      },
      ask: { kind: 'code', mode: 'write',
        starter: '# 1. Name the job: a def that prints n = signs\n\n# 2. Read n\n\n# 3. Line, SHOP, line\n',
        visibleCases: [{ id: 'case-1', input: ['4'], expected: ['====', 'SHOP', '===='] }], skeleton: '# 1. Name the job: a def that prints n = signs\ndef line(n):\n    print(___)\n# 2. Read n\nn = int(input())\n# 3. Line, SHOP, line\nline(___)\nprint("SHOP")\nline(___)\n', skeletonTh: '# 1. ตั้งชื่องาน: def ที่พิมพ์เครื่องหมาย = จำนวน n ตัว\ndef line(n):\n    print(___)\n# 2. รับ n\nn = int(input())\n# 3. เส้น, SHOP, เส้น\nline(___)\nprint("SHOP")\nline(___)\n' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'Our own question in the style of the POSN camp 1 selection test (functions). It is not from a paper.', th: 'โจทย์ของเราเอง เขียนตามแนวข้อสอบคัดเลือกค่าย 1 สอวน. (หัวข้อฟังก์ชัน) ไม่ได้มาจากข้อสอบจริง' },
      prompt: {
        en: 'Challenge in the POSN style! The names a and b are used both outside f and inside it, and the call sends them in the other order. What shows on the screen? Pick 1 card, then press \'Check\'. Stuck? Open \'Hint 1\' below.',
        th: 'โจทย์ท้าทายแนว สอวน.! ชื่อ a และ b ใช้ทั้งข้างนอก f และข้างใน f และตอนเรียกส่งค่าไปสลับลำดับกัน จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '2 1', th: '2 1' }, note: { en: 'Look at the call: values go in by place, not by name.', th: 'ดูตอนเรียก: ค่าเข้าไปตามลำดับ ไม่ใช่ตามชื่อ' } },
        { id: 'b', text: { en: '1 1', th: '1 1' }, note: { en: 'f\'s a and b are two different boxes, each with its own value.', th: 'a และ b ของ f เป็นกล่อง 2 ใบที่ต่างกัน แต่ละใบมีค่าของตัวเอง' } },
        { id: 'c', text: { en: '2 2', th: '2 2' }, note: { en: 'Each name in the def gets one value from the call, in order.', th: 'แต่ละชื่อใน def ได้ค่า 1 ค่าจากตอนเรียก ตามลำดับ' } },
        { id: 'd', text: { en: '1 2', th: '1 2' }, note: { en: 'f(b, a) is f(2, 1): f\'s a is 2 and f\'s b is 1, and print(b, a) shows f\'s b first.', th: 'f(b, a) คือ f(2, 1): a ของ f เป็น 2 และ b ของ f เป็น 1 แล้ว print(b, a) แสดง b ของ f ก่อน' } },
      ] },
    },
  ],
  hints: [
    { en: 'Values go into a def by place: the first value in the call goes to the first name in the def. Write the call with numbers first.', th: 'ค่าเข้าไปใน def ตามลำดับ: ค่าแรกตอนเรียกไปที่ชื่อแรกของ def ลองเขียนตอนเรียกเป็นตัวเลขก่อน',
      math: [{ en: 'b = 2, a = 1 → f(b, a) is f(2, 1)', th: 'b = 2, a = 1 → f(b, a) คือ f(2, 1)' }] },
    { en: 'Step by step:', th: 'คิดทีละขั้น:',
      math: [
        { en: 'Inside f: a = 2, b = 1', th: 'ใน f: a = 2, b = 1' },
        { en: 'print(b, a) → print(1, 2) shows 1 2. Answer: D (ง)', th: 'print(b, a) → print(1, 2) จอขึ้น 1 2 (ข้อ ง)' },
      ] },
  ],
  recap: {
    en: 'def name(...): gives a job a name. Its lines wait until a call runs them, and every call runs them again. The values in a call go into the def\'s names by place, not by name, and those names are boxes of that call only.',
    th: 'def ชื่อ(...): ตั้งชื่อให้งาน บรรทัดข้างในรอจนมีการเรียกจึงทำงาน และการเรียกทุกครั้งทำให้ทำงานใหม่ ค่าตอนเรียกเข้าไปอยู่ในชื่อของ def ตามลำดับ ไม่ใช่ตามชื่อ และชื่อเหล่านั้นเป็นกล่องของการเรียกครั้งนั้นเท่านั้น',
  },
  notePrompt: { en: 'Which lines of a program would you put in a def, and why?', th: 'บรรทัดไหนในโปรแกรมที่ควรใส่ไว้ใน def และเพราะอะไร' },
  trap: {
    line: 5, code: 'f(b, a)', habit: null,
    trap: { en: 'Matching values by name, as if f\'s a always gets the a from outside.', th: 'จับคู่ค่าตามชื่อ เหมือนว่า a ของ f ได้ค่า a จากข้างนอกเสมอ' },
    rule: { en: 'Values go in by place: the first value in the call goes to the first name in the def.', th: 'ค่าเข้าไปตามลำดับ: ค่าแรกตอนเรียกไปที่ชื่อแรกของ def' },
  },
};
