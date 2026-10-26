// PY2 L2: elif and nested if (module 2, Decisions; the Owner-approved content checkpoint of 18 Oct). Our own programs, then
// fix and write code steps, and the challenge on POSN 2568 Q42 (the code as printed, indents written as 4 and 8 spaces, with
// x = -3 and y = -3 so the nested branch runs), recorded with CPython; right answers in pysteps-keys/posn-py2-l2.json.
import type { PyStepsLesson } from './types.ts';

export const posnPy2L2: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py2-l2', module: 'posn-py-decisions', order: 2, time: 25, language: 'python',
  title: { en: 'elif and nested if: the first true sign wins', th: 'elif และ if ซ้อน: ป้ายแรกที่เป็นจริงชนะ' },
  story: {
    en: 'A three-way junction at the water\'s edge. Nana reads the signs top to bottom, and the first true sign wins.',
    th: 'ทางแยกสามทางริมน้ำ นานาอ่านป้ายจากบนลงล่าง ป้ายแรกที่เป็นจริงชนะ',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'weather', points: 0,
      prompt: {
        en: 'elif means "else, if": Python checks it only when every sign above it was False. What shows on the screen? Pick 1, then press \'Check\'. Just guess, this one has no points.',
        th: 'elif แปลว่า "ไม่อย่างนั้น ถ้า" Python จะตรวจ elif ก็ต่อเมื่อทุกป้ายข้างบนเป็น False จอจะขึ้นอะไร เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ทายได้เลย ข้อนี้ไม่คิดคะแนน',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: 'hot', th: 'hot' }, note: { en: '35 > 30 is True, so hot prints and the rest of the chain is skipped.', th: '35 > 30 เป็น True จึงขึ้น hot แล้วข้ามป้ายที่เหลือทั้งหมด' } },
        { id: 'b', text: { en: 'hot\nwarm', th: 'hot\nwarm' }, note: { en: 'A chain prints one line at most: Python checks an elif only when every sign above it was False.', th: 'ชุดป้ายขึ้นได้อย่างมากบรรทัดเดียว เพราะ Python จะตรวจ elif ก็ต่อเมื่อทุกป้ายข้างบนเป็น False เท่านั้น' } },
        { id: 'c', text: { en: 'warm', th: 'warm' }, note: { en: 'Start at the top: is the first sign, t > 30, True or False?', th: 'เริ่มจากบนสุด ป้ายแรก t > 30 เป็น True หรือ False' } },
        { id: 'd', text: { en: 'cool', th: 'cool' }, note: { en: 'else runs only when no sign is True.', th: 'else ทำงานเมื่อไม่มีป้ายไหนเป็น True เท่านั้น' } },
      ] },
    },
    {
      id: 'chain', phase: 'learn', program: 'chain', runner: 'chain', points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch which signs the arrow checks, and where it stops checking. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ ดูว่าลูกศรตรวจป้ายไหนบ้าง และหยุดตรวจที่ไหน 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Read the signs from the top with s = 72. Which is the first one that is True? Did the arrow visit any sign below it?',
        th: 'อ่านป้ายจากบนลงล่างโดยใช้ s = 72 ป้ายไหนเป็น True ป้ายแรก แล้วลูกศรไปที่ป้ายข้างล่างจากนั้นอีกไหม',
        math: [{ en: 'if / elif / elif / else: the first true sign runs, the rest are skipped', th: 'if / elif / elif / else: ป้ายแรกที่เป็นจริงทำงาน Python ข้ามป้ายที่เหลือไป' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'Only one branch of the chain runs.', th: 'มีแค่ทางเดียวในชุดป้ายนี้ที่ทำงาน' }, note: { en: 'Yes: s >= 70 is the first true sign, so only B prints.', th: 'ใช่ s >= 70 เป็นป้ายแรกที่เป็นจริง จึงขึ้นแค่ B' } },
        { id: 'b', text: { en: 's >= 60 is True too, so C also prints.', th: 's >= 60 ก็เป็น True จึงขึ้น C ด้วย' }, note: { en: 'It is True, but watch the arrow: does it ever reach the s >= 60 sign?', th: 'เป็น True จริง แต่ลองดูว่าลูกศรไปถึงป้าย s >= 60 บ้างไหม' } },
        { id: 'c', text: { en: 'else runs only when none of the signs is True.', th: 'else ทำงานเมื่อไม่มีป้ายไหนเป็น True เท่านั้น' }, note: { en: 'Yes: else catches whatever the signs missed.', th: 'ใช่ else รับทุกกรณีที่ป้ายข้างบนไม่ได้รับ' } },
        { id: 'd', text: { en: 'Python checks every sign, then picks the last true one.', th: 'Python ตรวจทุกป้าย แล้วเลือกป้ายสุดท้ายที่เป็นจริง' }, note: { en: 'Watch the arrow again: after a sign is True, does it check the signs below?', th: 'ดูลูกศรอีกครั้ง พอเจอป้ายที่เป็น True แล้ว ลูกศรยังไปตรวจป้ายข้างล่างต่อไหม' } },
      ] },
    },
    {
      id: 'order', phase: 'practise', program: 'order', points: 2,
      prompt: {
        en: 'Nana wrote the signs in a new order. Read them from the top. What shows on the screen? Pick 1, then press \'Check\'.',
        th: 'นานาเขียนป้ายเรียงใหม่ อ่านจากบนลงล่าง จอจะขึ้นอะไร เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Check the signs in the order they are written, not in the order you expect. The first true one wins.',
        th: 'ตรวจป้ายตามลำดับที่เขียน ไม่ใช่ตามลำดับที่คิดไว้ ป้ายแรกที่เป็นจริงชนะ',
        math: [{ en: 'a number that is 90 or more is also 50 or more', th: 'เลขที่มีค่า 90 ขึ้นไป ก็มีค่า 50 ขึ้นไปด้วย' }],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: 'star', th: 'star' }, note: { en: '95 >= 90 is True, but is it the first true sign? Check the sign above it.', th: '95 >= 90 เป็น True ก็จริง แต่เป็นป้ายแรกที่เป็นจริงไหม ลองดูป้ายที่อยู่ข้างบน' } },
        { id: 'b', text: { en: 'pass', th: 'pass' }, note: { en: 's >= 50 is checked first and is True. Any score of 90 or more is also 50 or more, so the star sign can never run here.', th: 'Python ตรวจ s >= 50 ก่อน และได้ True คะแนน 90 ขึ้นไปก็มีค่า 50 ขึ้นไปด้วย ป้าย star จึงไม่มีทางได้ทำงานเลย' } },
        { id: 'c', text: { en: 'pass\nstar', th: 'pass\nstar' }, note: { en: 'Only one branch of a chain runs.', th: 'ชุดป้าย if / elif ทำงานแค่ทางเดียว' } },
        { id: 'd', text: { en: 'try again', th: 'try again' }, note: { en: 'else runs only when every sign is False.', th: 'else ทำงานเมื่อทุกป้ายเป็น False เท่านั้น' } },
      ] },
    },
    {
      id: 'nested', phase: 'learn', program: 'nested', runner: 'nested', points: 2,
      prompt: {
        en: 'An if can sit inside another if. 1) Press \'Next line\' to the end. Look at the spaces: which else lines up with which if? 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: 'if อยู่ข้างใน if อีกตัวได้ 1) กด \'บรรทัดถัดไป\' จนจบ ดูช่องว่างหน้าบรรทัดว่า else ตัวไหนตรงกับ if ตัวไหน 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'An else belongs to the if with exactly the same indent. Follow the arrow: is a > 0? Then is b > 0?',
        th: 'else เป็นของ if ที่ย่อหน้าเท่ากันพอดี ตามลูกศรไป: a > 0 ไหม แล้ว b > 0 ไหม',
        math: [{ en: 'same indent = same sign: if and its else line up', th: 'ย่อหน้าเท่ากัน = ป้ายเดียวกัน: if กับ else ที่คู่กันอยู่ตรงแนวเดียวกัน' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'The inner else belongs to the outer if.', th: 'else ตัวในเป็นของ if ตัวนอก' }, note: { en: 'Count the spaces in front of that else: which if does it line up with?', th: 'ลองนับช่องว่างหน้า else ตัวนั้น ว่าตรงแนวกับ if ตัวไหน' } },
        { id: 'b', text: { en: 'The inner else pairs with the inner if, because they have the same indent.', th: 'else ตัวในคู่กับ if ตัวใน เพราะย่อหน้าเท่ากัน' }, note: { en: 'Yes: b > 0 is False, so the inner else prints only a.', th: 'ใช่ b > 0 เป็น False จึงไปทาง else ตัวในและขึ้น only a' } },
        { id: 'c', text: { en: 'The inner if is checked only because a > 0 is True.', th: 'Python ตรวจ if ตัวใน เพราะ a > 0 เป็น True เท่านั้น' }, note: { en: 'Yes: the inner if lives inside the outer if\'s block.', th: 'ใช่ if ตัวในอยู่ข้างในส่วนของ if ตัวนอก' } },
        { id: 'd', text: { en: 'a not positive prints too, because b is negative.', th: 'a not positive ขึ้นด้วย เพราะ b ติดลบ' }, note: { en: 'b does not decide that line. Which if does that else belong to, and did the arrow go there?', th: 'b ไม่ได้ตัดสินบรรทัดนั้น else ตัวนั้นเป็นของ if ตัวไหน แล้วลูกศรไปถึงตรงนั้นไหม' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: {
        en: 'One word is missing on line 4 (the ____). n is 5. Pick the word that makes the screen show plus and nothing else, then press \'Check\'. If it is not right, you will see what that word really does, and you can try another.',
        th: 'บรรทัด 4 มีคำหายไป 1 คำ (ตรง ____) n คือ 5 เลือกคำที่ทำให้จอขึ้น plus อย่างเดียว แล้วกด \'ตรวจคำตอบ\' ถ้ายังไม่ใช่ จะได้เห็นว่าคำนั้นทำให้จอขึ้นอะไร แล้วลองคำอื่นได้',
      },
      hint: {
        en: 'For only plus to show, the three branches must be one chain. Which word joins a sign to the chain above it?',
        th: 'จะขึ้น plus อย่างเดียวได้ ทั้งสามทางต้องอยู่ในชุดป้ายเดียวกัน คำไหนเชื่อมป้ายเข้ากับชุดป้ายข้างบน',
        math: [
          { en: 'elif: part of the chain above', th: 'elif: เป็นส่วนหนึ่งของชุดป้ายข้างบน' },
          { en: 'a second if: a new sign, checked on its own', th: 'if ตัวที่สอง: ป้ายใหม่ ตรวจแยกกัน' },
        ],
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'elif', text: { en: 'elif', th: 'elif' }, note: { en: 'elif joins the chain: n > 0 is True, so the rest is skipped and only plus prints.', th: 'elif เชื่อมเข้ากับชุดป้าย n > 0 เป็น True จึงข้ามที่เหลือ และขึ้นแค่ plus' } },
        { id: 'if', text: { en: 'if', th: 'if' }, note: { en: 'A second if starts a new sign. n == 0 is False, so its else runs too: plus, then minus.', th: 'if ตัวที่สองคือป้ายใหม่ n == 0 เป็น False จึงไปทาง else ของป้ายใหม่นี้ด้วย: plus แล้วตามด้วย minus' } },
        { id: 'else', text: { en: 'else', th: 'else' }, note: { en: 'else never has a question. Python stops with SyntaxError: expected \':\'.', th: 'else ไม่มีคำถามเลย Python จึงหยุดด้วย SyntaxError: expected \':\'' } },
      ] },
    },
    {
      id: 'tie', phase: 'practise', program: 'tie', points: 3,
      prompt: {
        en: 'Don\'t copy the code. First a chain, then an if inside an if. Work out in your head what shows on the screen, and type only that: one line for each print, no quotes.',
        th: 'ไม่ต้องลอกโค้ด ส่วนแรกเป็นชุดป้าย if / elif ส่วนที่สองเป็น if ซ้อนใน if ลองคิดในใจว่าจอจะขึ้นอะไร แล้วพิมพ์ลงช่องเฉพาะสิ่งนั้น print 1 ครั้ง = 1 บรรทัด ไม่ต้องใส่เครื่องหมายคำพูด',
      },
      hint: {
        en: 'x and y are both 7. In the chain, find the first true sign. In the nested part, check the outer if first, then the inner one.',
        th: 'x กับ y เป็น 7 ทั้งคู่ ในชุดป้ายให้หาป้ายแรกที่เป็นจริง ส่วน if ซ้อนให้ตรวจ if ตัวนอกก่อน แล้วค่อยตรวจตัวใน',
        math: [
          { en: 'odd: n % 2 == 1; even: n % 2 == 0', th: 'เลขคี่: n % 2 == 1 เลขคู่: n % 2 == 0' },
          { en: 'an else pairs with the if of the same indent', th: 'else คู่กับ if ที่ย่อหน้าเท่ากัน' },
        ],
      },
      ask: { kind: 'console' },
    },
    {
      id: 'fix', phase: 'fix', points: 5,
      prompt: {
        en: 'Nana\'s sign reads the water depth d in cm (a whole number). The screen should show one word:\nswim if d is at least 100, wade if it is at least 30, otherwise walk.\nExample: we enter 120, so the screen should show swim.\nPress \'Run\' to see what happens now, fix the bugs, then press \'Check\'. Careful: there is more than one bug.',
        th: 'ป้ายของนานารับความลึกของน้ำ d หน่วยเป็นเซนติเมตร (เลขจำนวนเต็ม) แล้วจอควรขึ้น 1 คำ:\nswim ถ้า d มีค่าอย่างน้อย 100, wade ถ้ามีค่าอย่างน้อย 30 ไม่อย่างนั้นขึ้น walk\nตัวอย่าง: เราป้อน 120 จอจึงควรขึ้น swim\n{learner} กด \'รัน\' ดูก่อนว่าตอนนี้เกิดอะไรขึ้น แก้บั๊ก (bug: จุดที่ผิดในโปรแกรม) ให้ถูก แล้วกด \'ตรวจคำตอบ\' ระวังนะ บั๊กมีมากกว่า 1 ที่',
      },
      hint: {
        en: 'Read the error first: which line stops? When it runs, try 120 again: which sign is True first?',
        th: 'อ่านข้อความแจ้งข้อผิดพลาดก่อนว่าหยุดที่บรรทัดไหน พอโปรแกรมทำงานได้แล้ว ลอง 120 อีกครั้ง: ป้ายไหนเป็น True ก่อน',
        math: [
          { en: 'the lines inside if, elif and else are indented by 4 spaces', th: 'บรรทัดข้างใน if, elif และ else ต้องย่อหน้า 4 ช่อง' },
          { en: 'a chain stops at the first true sign: put the check with the biggest number first', th: 'ชุดป้ายหยุดที่ป้ายแรกที่เป็นจริง: ให้ป้ายที่ใช้เลขมากที่สุดอยู่ก่อน' },
        ],
      },
      ask: { kind: 'code', mode: 'fix',
        starter: 'd = int(input())\nif d >= 30:\n    print("wade")\nelif d >= 100:\n    print("swim")\nelse:\nprint("walk")\n',
        visibleCases: [{ id: 'case-1', input: ['120'], expected: ['swim'] }], skeleton: 'd = int(input())\n# check: which depth must be tested first?\nif d >= ___:\n    print("swim")\nelif d >= ___:\n    print("wade")\nelse:\n    # check: the line under else: needs its 4 spaces\n    print(___)\n', skeletonTh: 'd = int(input())\n# ตรวจดู: ต้องเช็กความลึกไหนก่อน\nif d >= ___:\n    print("swim")\nelif d >= ___:\n    print("wade")\nelse:\n    # ตรวจดู: บรรทัดใต้ else: ต้องย่อหน้า 4 ช่อง\n    print(___)\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: {
        en: 'Which herd is bigger? Write a program.\nRead: 2 whole numbers, herd a, then herd b.\nPrint: first if a is bigger, second if b is bigger, or same.\nOn the next line, print the difference: the bigger number minus the smaller one (0 when they are the same).\nExample: we enter 7 and then 3. The screen should show first on the first line and 4 on the second.\nPress \'Run\' to try it, then press \'Check\'.',
        th: 'ฝูงไหนใหญ่กว่ากัน {learner} ช่วยเขียนโปรแกรม\nส่วนรับค่า: รับเลขจำนวนเต็ม 2 ตัว ฝูง a แล้วตามด้วยฝูง b\nส่วนแสดงผล: ให้จอขึ้น first ถ้า a มากกว่า, second ถ้า b มากกว่า หรือ same ถ้าเท่ากัน\nบรรทัดถัดไปให้ขึ้นผลต่าง: เลขที่มากกว่าลบเลขที่น้อยกว่า (ถ้าเท่ากันได้ 0)\nตัวอย่าง: เราป้อน 7 แล้วตามด้วย 3 จอควรขึ้น first ในบรรทัดแรก และ 4 ในบรรทัดที่สอง\nกด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'One if / elif / else chain with three branches. Each branch has two prints: the word, then the difference.',
        th: 'ใช้ชุดป้าย if / elif / else ชุดเดียว มี 3 ทาง แต่ละทางมี print 2 บรรทัด: คำ แล้วตามด้วยผลต่าง',
        math: [
          { en: 'a > b → first; b > a → second; otherwise → same', th: 'a > b → first, b > a → second ไม่อย่างนั้น → same' },
          { en: 'difference = bigger − smaller, so it is never negative', th: 'ผลต่าง = เลขที่มากกว่า − เลขที่น้อยกว่า จึงไม่ติดลบ' },
        ],
      },
      ask: { kind: 'code', mode: 'write',
        starter: '# 1. Read a, then b (whole numbers)\n\n# 2. first, second or same, then the difference on the next line\n',
        visibleCases: [{ id: 'case-1', input: ['7', '3'], expected: ['first', '4'] }], skeleton: '# 1. Read: a, then b\na = int(input())\nb = ___\n# 2. One chain, so only one branch runs\nif a > b:\n    print("first")\n    print(___)\nelif ___:\n    print("second")\n    print(b - a)\nelse:\n    print("same")\n    print(___)\n', skeletonTh: '# 1. รับค่า: a แล้วตามด้วย b\na = int(input())\nb = ___\n# 2. ชุดป้ายชุดเดียว จึงทำงานแค่ทางเดียว\nif a > b:\n    print("first")\n    print(___)\nelif ___:\n    print("second")\n    print(b - a)\nelse:\n    print("same")\n    print(___)\n' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2568, question 42 (the code as printed, indents written as 4 and 8 spaces; the values x = -3 and y = -3 are ours).', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2568 ข้อ 42 (โค้ดตามที่พิมพ์ในข้อสอบ เขียนย่อหน้าเป็น 4 และ 8 ช่อง ส่วนค่า x = -3 และ y = -3 เราเปลี่ยนเอง)' },
      prompt: {
        en: 'Challenge from a real POSN paper! What does the program show? Pick 1 card, then press \'Check\'. Stuck? Open \'Hint 1\' below.',
        th: 'โจทย์ท้าทายจากข้อสอบ สอวน. จริง! โปรแกรมนี้จะขึ้นอะไรบนจอ {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '9', th: '9' }, note: { en: 'Right: both are -3, so the outer if is True, the inner if is False, and the inner else runs: (-3) × (-3) = 9.', th: 'ถูกต้อง: ทั้งคู่เป็น -3 if ตัวนอกจึงเป็น True ส่วน if ตัวในเป็น False จึงไปทาง else ตัวใน: (-3) × (-3) = 9' } },
        { id: 'b', text: { en: '-6', th: '-6' }, note: { en: 'x+y needs y>0 and x>0 to be True, and and needs both sides. Check each side with the boxes.', th: 'x+y ต้องให้ y>0 and x>0 เป็น True และ and ต้องจริงทั้งสองฝั่ง ลองเช็กทีละฝั่งด้วยค่าในกล่อง' } },
        { id: 'c', text: { en: '0', th: '0' }, note: { en: 'x-y and y-x only run when x==y is False. Check x==y with the values in the boxes.', th: 'x-y กับ y-x ทำงานเมื่อ x==y เป็น False เท่านั้น ลองเช็ก x==y ด้วยค่าในกล่อง' } },
        { id: 'd', text: { en: 'Nothing is printed', th: 'ไม่มีอะไรขึ้นบนจอ' }, note: { en: 'The inner if has its own else, so one of its prints always runs.', th: 'if ตัวในมี else ของตัวเอง จึงมี print หนึ่งตัวที่ทำงานเสมอ' } },
      ] },
    },
  ],
  hints: [
    { en: 'Start at the outer if: is x==y? Only when it is True do you look at the inner if. and needs both sides True.', th: 'เริ่มที่ if ตัวนอก: x==y ไหม ถ้าเป็น True จึงค่อยดู if ตัวใน ส่วน and ต้องจริงทั้งสองฝั่ง',
      math: [
        { en: 'x==y → the inner if/else; x>y → x-y; otherwise → y-x', th: 'x==y → if/else ตัวใน, x>y → x-y ไม่อย่างนั้น → y-x' },
        { en: 'p and q is True only when p and q are both True', th: 'p and q เป็นจริงเมื่อ p และ q จริงทั้งคู่เท่านั้น' },
      ] },
    { en: 'The boxes first, then each sign:', th: 'ดูค่าในกล่องก่อน แล้วคิดทีละป้าย:',
      math: [
        { en: 'x = -3, y = -3', th: 'x = -3, y = -3' },
        { en: 'x==y: -3 == -3 → True, so the elif and else are skipped', th: 'x==y: -3 == -3 → True จึงข้าม elif และ else' },
        { en: 'y>0 and x>0: -3 > 0 is False → False', th: 'y>0 and x>0: -3 > 0 เป็น False → False' },
        { en: 'inner else: x*y = (-3) × (-3) = 9', th: 'else ตัวใน: x*y = (-3) × (-3) = 9' },
        { en: 'print shows 9', th: 'print ขึ้น 9' },
      ] },
  ],
  recap: {
    en: 'An if / elif / else chain checks its signs from the top and runs only the first true one; else catches the rest. In a nested if, the indent decides which else belongs to which if. A second if starts a new sign.',
    th: 'ชุดป้าย if / elif / else ตรวจจากบนลงล่าง และทำงานแค่ป้ายแรกที่เป็นจริง ส่วน else รับกรณีที่เหลือ ใน if ซ้อน การย่อหน้าบอกว่า else ตัวไหนเป็นของ if ตัวไหน และ if ตัวที่สองคือป้ายใหม่',
  },
  notePrompt: { en: 'When would you use elif instead of a second if?', th: 'เมื่อไหร่ควรใช้ elif แทน if ตัวที่สอง' },
  trap: {
    line: 4, code: 'elif s >= 90:', habit: null,
    trap: { en: '95 >= 90 is True, so the star sign seems to light up.', th: '95 >= 90 เป็น True เลยดูเหมือนป้าย star จะติด' },
    rule: { en: 'A chain stops at the first true sign, so put the sign that is hardest to pass at the top.', th: 'ชุดป้ายหยุดที่ป้ายแรกที่เป็นจริง จึงต้องเอาป้ายที่ผ่านยากที่สุดไว้บนสุด' },
  },
};
