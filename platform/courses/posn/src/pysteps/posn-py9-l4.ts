// PY9 L4: running totals and the best so far (module 9, functions and toolkit; my 24 Oct START). Our own programs, fix and
// write code steps (Show me how full), and our own challenge in the POSN paper's style, labelled as ours, recorded with
// CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/posn-py9-l4.json, not here.
import type { PyStepsLesson } from './types.ts';

export const posnPy9L4: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py9-l4', module: 'posn-py-functions', order: 4, time: 25, language: 'python',
  title: { en: 'Running totals', th: 'ผลรวมสะสม' },
  story: {
    en: 'At the end of each day Nana adds that day\'s sales to the total so far. A running total, and a box that keeps the best value so far, are two tools that come up again and again in POSN questions.',
    th: 'ทุกสิ้นวัน นานาบวกยอดขายของวันนั้นเข้ากับยอดรวมที่มีอยู่ ผลรวมสะสม และกล่องที่เก็บค่าที่ดีที่สุดเท่าที่เจอ เป็นเครื่องมือ 2 อย่างที่เจอบ่อยมากในโจทย์ สอวน.',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: {
        en: 'run keeps the total so far, and each new total goes into the list s. What shows on the screen? Pick 1, then press \'Check\'. Just guess, this one has no points.',
        th: 'run เก็บผลรวมเท่าที่บวกมา และผลรวมใหม่แต่ละครั้งถูกใส่ลงในรายการ s จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ทายได้เลย ข้อนี้ไม่คิดคะแนน',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '[3, 1, 4]', th: '[3, 1, 4]' }, note: { en: 's gets run, the total so far, not the value from a.', th: 's ได้ค่า run ซึ่งเป็นผลรวมเท่าที่บวกมา ไม่ใช่ค่าจาก a' } },
        { id: 'b', text: { en: '[8]', th: '[8]' }, note: { en: 'append is inside the loop, so s gets a new total each time round.', th: 'append อยู่ในลูป s จึงได้ผลรวมใหม่ทุกรอบ' } },
        { id: 'c', text: { en: '[0, 3, 4]', th: '[0, 3, 4]' }, note: { en: 'run adds a[i] before the append, so the first value in s is not 0.', th: 'run บวก a[i] ก่อน append ค่าแรกใน s จึงไม่ใช่ 0' } },
        { id: 'd', text: { en: '[3, 4, 8]', th: '[3, 4, 8]' }, note: { en: 'The totals so far are 3, 3 + 1 = 4 and 4 + 4 = 8.', th: 'ผลรวมเท่าที่บวกมาคือ 3, 3 + 1 = 4 และ 4 + 4 = 8' } },
      ] },
    },
    {
      id: 'best', phase: 'learn', program: 'best', runner: 'best', points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch the box best. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ ดูกล่อง best 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'best only changes when a new value is bigger than it.',
        th: 'best เปลี่ยนก็ต่อเมื่อเจอค่าใหม่ที่มากกว่ามันเท่านั้น',
        math: [{ en: 'best = 5, t[i] = 3 → 3 > 5 is False → best stays 5', th: 'best = 5, t[i] = 3 → 3 > 5 เป็น False → best ยังเป็น 5' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'best can go down when a smaller value comes.', th: 'best ลดลงได้เมื่อเจอค่าที่น้อยกว่า' }, note: { en: 'When 6 comes after 8, best stays 8.', th: 'เมื่อ 6 มาหลัง 8 best ยังเป็น 8' } },
        { id: 'b', text: { en: 'best keeps the biggest value seen so far.', th: 'best เก็บค่าที่มากที่สุดเท่าที่เจอมา' }, note: { en: 'The screen shows 5, 8, 8, 9: it never goes down.', th: 'จอขึ้น 5, 8, 8, 9 ไม่เคยลดลงเลย' } },
        { id: 'c', text: { en: 'The loop starts at i = 1 because best already holds t[0].', th: 'ลูปเริ่มที่ i = 1 เพราะ best เก็บ t[0] ไว้แล้ว' }, note: { en: 'Line 2 puts t[0] in best, so place 0 is already done.', th: 'บรรทัด 2 ใส่ t[0] ลงใน best ช่องที่ 0 จึงทำไปแล้ว' } },
        { id: 'd', text: { en: 'The program prints 5 values, one for each place in t.', th: 'โปรแกรมพิมพ์ 5 ค่า ช่องละ 1 ค่า' }, note: { en: 'The loop starts at i = 1, so print runs one time fewer than the 5 places.', th: 'ลูปเริ่มที่ i = 1 print จึงทำงานน้อยกว่า 5 ช่องอยู่ 1 ครั้ง' } },
      ] },
    },
    {
      id: 'field', phase: 'practise', program: 'field', points: 2,
      prompt: {
        en: 'Pong keeps every running total in a list p that starts with 0, then takes one total from another. What shows on the screen? Pick 1, then press \'Check\'.',
        th: 'ป๋องเก็บผลรวมสะสมทุกครั้งไว้ในรายการ p ที่เริ่มด้วย 0 แล้วเอาผลรวมตัวหนึ่งลบอีกตัว จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Write p after each time round. p[i] is the total of the first i values of a.',
        th: 'เขียน p หลังจบแต่ละรอบ p[i] คือผลรวมของค่า i ตัวแรกใน a',
        math: [{ en: 'a = [1, 2] → p = [0, 1, 3]', th: 'a = [1, 2] → p = [0, 1, 3]' }],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '7', th: '7' }, note: { en: 'p starts with 0, so p[3] is the total of the first 3 values.', th: 'p เริ่มด้วย 0 ดังนั้น p[3] คือผลรวมของค่า 3 ตัวแรก' } },
        { id: 'b', text: { en: '1', th: '1' }, note: { en: 'Use p, the list of totals, not a.', th: 'ใช้ p ซึ่งเป็นรายการผลรวม ไม่ใช่ a' } },
        { id: 'c', text: { en: '6', th: '6' }, note: { en: 'p is [0, 2, 7, 8, 14], so 8 - 2 is 6: the total of 5 and 1.', th: 'p คือ [0, 2, 7, 8, 14] 8 - 2 จึงเป็น 6 ซึ่งเท่ากับ 5 + 1' } },
        { id: 'd', text: { en: '14', th: '14' }, note: { en: '14 is the last total. The print takes p[1] away from p[3].', th: '14 เป็นผลรวมตัวสุดท้าย แต่ print เอา p[3] ลบด้วย p[1]' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: {
        en: 'One sign is missing on line 5 (the ____). Pick the sign that makes the screen show 10, the total of a. Then press \'Check\'. If it is not right, you will see what that sign really does, and you can try another.',
        th: 'บรรทัด 5 มีเครื่องหมายหายไป 1 ตัว (ตรง ____) {learner} เลือกเครื่องหมายที่ทำให้จอขึ้น 10 ซึ่งเป็นผลรวมของ a แล้วกด \'ตรวจคำตอบ\' ถ้ายังไม่ใช่ จะได้เห็นว่าเครื่องหมายนั้นทำให้เกิดอะไร แล้วลองตัวอื่นได้',
      },
      hint: {
        en: 'Each new total is the total before it with the next value of a.',
        th: 'ผลรวมใหม่แต่ละตัว คือผลรวมตัวก่อนหน้ารวมกับค่าถัดไปของ a',
        math: [{ en: 'p starts as [0]', th: 'p เริ่มเป็น [0]' }],
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'plus', text: { en: '+', th: '+' }, note: { en: 'p becomes [0, 3, 4, 8, 10], so p[4] is 10.', th: 'p กลายเป็น [0, 3, 4, 8, 10] ดังนั้น p[4] คือ 10' } },
        { id: 'times', text: { en: '*', th: '*' }, note: { en: 'p starts with 0, and 0 times any number is 0, so every total is 0.', th: 'p เริ่มด้วย 0 และ 0 คูณเลขอะไรก็เป็น 0 ผลรวมทุกตัวจึงเป็น 0' } },
        { id: 'minus', text: { en: '-', th: '-' }, note: { en: '- takes each value away, so the totals go down to -10.', th: '- เอาแต่ละค่าไปลบ ผลรวมจึงลดลงจนเป็น -10' } },
      ] },
    },
    {
      id: 'fix', phase: 'fix', points: 5,
      prompt: {
        en: 'Nana enters the day\'s sales on one line, and the program should show the running total after each sale. In the example we enter 3 1 4, so the screen should show 3, 4 and 8, one on each line. Press \'Run\' first, fix the bugs, then press \'Check\'. Careful: there is more than one bug.',
        th: 'นานาป้อนยอดขายของวันในบรรทัดเดียว โปรแกรมควรแสดงผลรวมสะสมหลังการขายแต่ละครั้ง ในตัวอย่าง ป้อน 3 1 4 จอจึงควรขึ้น 3, 4 และ 8 บรรทัดละ 1 ตัว {learner} กด \'รัน\' ดูก่อน แก้บั๊กให้ถูก แล้วกด \'ตรวจคำตอบ\' ระวังนะ บั๊กมีมากกว่า 1 ที่',
      },
      hint: {
        en: 'Press \'Run\' and read the error. Where does run go back to 0? And what is the last place in t?',
        th: 'กด \'รัน\' แล้วอ่านข้อความแจ้งข้อผิดพลาด run กลับไปเป็น 0 ตรงไหน และช่องสุดท้ายของ t คือช่องที่เท่าไร',
        math: [
          { en: 't = ["3", "1", "4"] → places 0, 1, 2', th: 't = ["3", "1", "4"] → ช่อง 0, 1, 2' },
          { en: 'run = 0 inside the loop → the total starts again each time', th: 'run = 0 อยู่ในลูป → ผลรวมเริ่มใหม่ทุกรอบ' },
        ],
      },
      ask: { kind: 'code', mode: 'fix',
        starter: 't = input().split()\ni = 0\nwhile i <= len(t):\n    run = 0\n    run = run + int(t[i])\n    print(run)\n    i = i + 1\n',
        visibleCases: [{ id: 'case-1', input: ['3 1 4'], expected: ['3', '4', '8'] }], skeleton: 't = input().split()\n# check: where should the total start?\n___\ni = 0\n# check: what is the last place in t?\nwhile ___:\n    run = run + int(t[i])\n    print(run)\n    i = i + 1\n', skeletonTh: 't = input().split()\n# ตรวจดู: ผลรวมควรเริ่มตรงไหน\n___\ni = 0\n# ตรวจดู: ช่องสุดท้ายของ t คือช่องไหน\nwhile ___:\n    run = run + int(t[i])\n    print(run)\n    i = i + 1\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: {
        en: 'The shop has a sales goal. Write a program that reads the goal on the first line and the sales for each day on the second line, and prints the first day (counting from 1) on which the running total reaches the goal, or -1 if it never does. In the example we enter 10, then 3 4 5 2, so the screen should show 3. Press \'Run\' to try it, then press \'Check\'.',
        th: 'ร้านมีเป้ายอดขาย {learner} ช่วยเขียนโปรแกรมที่รับเป้าในบรรทัดแรก และยอดขายแต่ละวันในบรรทัดที่สอง แล้วพิมพ์วันแรก (นับจาก 1) ที่ผลรวมสะสมถึงเป้า หรือพิมพ์ -1 ถ้าไม่ถึงเลย ในตัวอย่าง ป้อน 10 แล้ว 3 4 5 2 จอควรขึ้น 3 กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Keep a running total. Remember the day only the first time the total is at least the goal, so a box day that starts at -1 helps.',
        th: 'เก็บผลรวมสะสมไว้ จำวันไว้เฉพาะครั้งแรกที่ผลรวมมากกว่าหรือเท่ากับเป้า กล่อง day ที่เริ่มด้วย -1 จึงช่วยได้',
        math: [{ en: 'goal 5, sales 2 2 2 → totals 2, 4, 6 → day 3', th: 'เป้า 5 ยอดขาย 2 2 2 → ผลรวม 2, 4, 6 → วันที่ 3' }],
      },
      ask: { kind: 'code', mode: 'write',
        starter: '# 1. Read goal and the sales\n\n# 2. Keep a running total, day by day\n\n# 3. Only the first time it reaches goal; days count from 1\n',
        visibleCases: [{ id: 'case-1', input: ['10', '3 4 5 2'], expected: ['3'] }], skeleton: '# 1. Read goal and the sales\ngoal = int(input())\nt = input().split()\nrun = 0\nday = -1\ni = 0\n# 2. Keep a running total, day by day\nwhile i < len(t):\n    run = run + ___\n    # 3. Only the first time it reaches goal; days count from 1\n    if run >= goal and day == -1:\n        day = ___\n    i = i + 1\nprint(day)\n', skeletonTh: '# 1. รับเป้าและยอดขาย\ngoal = int(input())\nt = input().split()\nrun = 0\nday = -1\ni = 0\n# 2. เก็บผลรวมสะสมทีละวัน\nwhile i < len(t):\n    run = run + ___\n    # 3. เฉพาะครั้งแรกที่ถึงเป้า และวันเริ่มนับจาก 1\n    if run >= goal and day == -1:\n        day = ___\n    i = i + 1\nprint(day)\n' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'Our own question in the style of the POSN camp 1 selection test (functions). It is not from a paper.', th: 'โจทย์ของเราเอง เขียนตามแนวข้อสอบคัดเลือกค่าย 1 สอวน. (หัวข้อฟังก์ชัน) ไม่ได้มาจากข้อสอบจริง' },
      prompt: {
        en: 'Challenge in the POSN style! run is a running total that can go down, and best keeps the biggest total so far. What shows on the screen? Pick 1 card, then press \'Check\'. Stuck? Open \'Hint 1\' below.',
        th: 'โจทย์ท้าทายแนว สอวน.! run เป็นผลรวมสะสมที่ลดลงได้ และ best เก็บผลรวมที่มากที่สุดเท่าที่เจอ จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '4 5', th: '4 5' }, note: { en: 'best keeps a total so far, not one value of a.', th: 'best เก็บผลรวมเท่าที่บวกมา ไม่ใช่ค่าตัวเดียวใน a' } },
        { id: 'b', text: { en: '4 7', th: '4 7' }, note: { en: 'run ends at 4, and its biggest total on the way was 7.', th: 'run จบที่ 4 และผลรวมที่มากที่สุดระหว่างทางคือ 7' } },
        { id: 'c', text: { en: '7 7', th: '7 7' }, note: { en: 'run keeps changing after it reaches its biggest total.', th: 'run ยังเปลี่ยนต่อหลังจากถึงผลรวมที่มากที่สุดแล้ว' } },
        { id: 'd', text: { en: '4 4', th: '4 4' }, note: { en: 'best does not go down when run goes down.', th: 'best ไม่ลดลงตอนที่ run ลดลง' } },
      ] },
    },
  ],
  hints: [
    { en: 'Write run after each time round, then best next to it.', th: 'เขียนค่า run หลังจบแต่ละรอบ แล้วเขียน best ไว้ข้าง ๆ',
      math: [{ en: 'a = [4, -2, 5, -6, 3]', th: 'a = [4, -2, 5, -6, 3]' }] },
    { en: 'Round by round:', th: 'คิดทีละรอบ:',
      math: [
        { en: 'run: 4, 2, 7, 1, 4', th: 'run: 4, 2, 7, 1, 4' },
        { en: 'best: 4, 4, 7, 7, 7', th: 'best: 4, 4, 7, 7, 7' },
        { en: 'print(run, best) shows 4 7. Answer: B (ข)', th: 'print(run, best) จอขึ้น 4 7 (ข้อ ข)' },
      ] },
  ],
  recap: {
    en: 'A running total starts once, before the loop, and adds one value each time round. To keep the best so far, start with a first value and only replace it when a bigger one comes. Keeping every total in a list p that starts with 0 lets you find the total of a stretch with one take-away.',
    th: 'ผลรวมสะสมเริ่มครั้งเดียวก่อนลูป แล้วบวกค่าเพิ่มรอบละ 1 ค่า ถ้าจะเก็บค่าที่ดีที่สุดเท่าที่เจอ ให้เริ่มด้วยค่าแรก แล้วแทนที่ก็ต่อเมื่อเจอค่าที่มากกว่า การเก็บผลรวมทุกครั้งไว้ในรายการ p ที่เริ่มด้วย 0 ทำให้หาผลรวมของช่วงหนึ่งได้ด้วยการลบครั้งเดียว',
  },
  notePrompt: { en: 'Why must run = 0 go before the loop and not inside it?', th: 'ทำไม run = 0 ต้องอยู่ก่อนลูป ไม่ใช่ในลูป' },
  trap: {
    line: 7, code: '    if run > best:', habit: null,
    trap: { en: 'Thinking best goes down with run, or that run stops at its biggest total.', th: 'คิดว่า best ลดลงตาม run หรือคิดว่า run หยุดที่ผลรวมที่มากที่สุด' },
    rule: { en: 'run keeps the total so far; best only changes when run is bigger than it.', th: 'run เก็บผลรวมเท่าที่บวกมา ส่วน best เปลี่ยนก็ต่อเมื่อ run มากกว่ามัน' },
  },
};
