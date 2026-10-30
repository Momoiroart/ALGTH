// PY6 L4: rotating a list (module 6, lists; my 24 Oct 15:54 START, built on its recommendation under the Owner's 11:40
// rule). Our own programs, fix and write code steps (Show me how full: lists are new), and the challenge on POSN camp 1
// selection test 2568 Q43 (its code, spacing as printed, and its 4 choices as printed), recorded with CPython
// (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/posn-py6-l4.json, not here.
import type { PyStepsLesson } from './types.ts';

export const posnPy6L4: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py6-l4', module: 'posn-py-lists', order: 4, time: 25, language: 'python',
  title: { en: 'The lantern ring: rotating a list', th: 'วงโคมไฟ: หมุนลิสต์' },
  story: {
    en: 'Nana hangs a ring of lanterns around the boat. Every evening Pong turns the ring one place: each lantern moves to the next hook, and the last lantern comes round to the first hook.',
    th: 'นานาแขวนโคมไฟเป็นวงรอบเรือ ทุกเย็นป๋องหมุนวงโคมไฟไปหนึ่งตำแหน่ง: โคมแต่ละดวงย้ายไปที่ตะขอถัดไป และโคมดวงสุดท้ายวนกลับมาที่ตะขอแรก',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: {
        en: 'a[0] = a[2] copies one cell into another. What shows on the screen? Pick 1, then press \'Check\'. Just guess, this one has no points.',
        th: 'a[0] = a[2] คัดลอกค่าจากช่องหนึ่งไปใส่อีกช่องหนึ่ง จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ทายได้เลย ข้อนี้ไม่คิดคะแนน',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '[7, 8, 7]', th: '[7, 8, 7]' }, note: { en: 'That copies the other way. The cell on the left of = is the one that changes, a[0].', th: 'นั่นคือการคัดลอกกลับด้าน ช่องที่อยู่ทางซ้ายของ = คือช่องที่เปลี่ยน คือ a[0]' } },
        { id: 'b', text: { en: '[9, 8, 7]', th: '[9, 8, 7]' }, note: { en: 'That would be a swap. One = copies one value, and a[2] keeps its own value.', th: 'นั่นคือการสลับค่า แต่ = หนึ่งครั้งคัดลอกค่าเดียว และ a[2] ยังเก็บค่าเดิมของมัน' } },
        { id: 'c', text: { en: '[9, 8, 9]', th: '[9, 8, 9]' }, note: { en: 'a[0] gets the value of a[2], 9, and a[2] keeps its 9: the 7 is gone.', th: 'a[0] ได้ค่าของ a[2] คือ 9 และ a[2] ยังเป็น 9: เลข 7 หายไป' } },
        { id: 'd', text: { en: '[9, 8]', th: '[9, 8]' }, note: { en: 'Copying a value does not remove a cell. The list still has 3 cells.', th: 'การคัดลอกค่าไม่ได้ลบช่องออก ลิสต์ยังมี 3 ช่อง' } },
      ] },
    },
    {
      id: 'shift', phase: 'learn', program: 'shift', runner: 'shift', points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch a after every copy. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ ดูลิสต์ a หลังการคัดลอกทุกครั้ง 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Write the list after each round of the loop. Which value would be lost if temp did not keep it?',
        th: 'เขียนลิสต์หลังแต่ละรอบของลูป แล้วดูว่าค่าไหนจะหายไปถ้า temp ไม่เก็บไว้',
        math: [{ en: 'j = 3, 2, 1 → a[j] = a[j − 1]', th: 'j = 3, 2, 1 → a[j] = a[j − 1]' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'temp keeps the last value, because the loop writes over a[3] first.', th: 'temp เก็บค่าสุดท้ายไว้ เพราะลูปเขียนทับ a[3] เป็นช่องแรก' }, note: { en: 'The first copy is a[3] = a[2]. Without temp, the old a[3] would be gone.', th: 'การคัดลอกครั้งแรกคือ a[3] = a[2] ถ้าไม่มี temp ค่าเดิมของ a[3] จะหายไป' } },
        { id: 'b', text: { en: 'The loop starts at the left end and moves to the right.', th: 'ลูปเริ่มจากปลายด้านซ้ายแล้วไล่ไปทางขวา' }, note: { en: 'j starts at 3 and goes down. Going from right to left copies each value before its cell is written over.', th: 'j เริ่มที่ 3 แล้วลดลง การไล่จากขวาไปซ้ายทำให้คัดลอกแต่ละค่าออกไปก่อนที่ช่องของมันจะถูกเขียนทับ' } },
        { id: 'c', text: { en: 'Partway through, two cells side by side hold the same value.', th: 'ระหว่างทาง มีสองช่องที่อยู่ติดกันเก็บค่าเดียวกัน' }, note: { en: 'After a[3] = a[2], cells 2 and 3 both hold 3, until the next copy moves on.', th: 'หลัง a[3] = a[2] ช่อง 2 และ 3 เก็บเลข 3 ทั้งคู่ จนกว่าการคัดลอกครั้งถัดไปจะทำงาน' } },
        { id: 'd', text: { en: 'a[0] = temp runs once in every round of the loop.', th: 'a[0] = temp ทำงานหนึ่งครั้งในทุกรอบของลูป' }, note: { en: 'a[0] = temp has no indent, so it is after the loop and runs once, at the end.', th: 'a[0] = temp ไม่มีย่อหน้า จึงอยู่หลังลูปและทำงานครั้งเดียวตอนจบ' } },
      ] },
    },
    {
      id: 'field', phase: 'practise', program: 'field', points: 2,
      prompt: {
        en: 'Now temp keeps a[0], j goes up, and a[j] takes the value of a[j + 1]. What shows on the screen? Pick 1, then press \'Check\'.',
        th: 'รอบนี้ temp เก็บ a[0] ไว้ j เพิ่มขึ้น และ a[j] รับค่าของ a[j + 1] จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Write the list after each copy, then do the last line.',
        th: 'เขียนลิสต์หลังการคัดลอกแต่ละครั้ง แล้วจึงทำบรรทัดสุดท้าย',
        math: [{ en: 'j = 0, 1, 2 → a[j] = a[j + 1]; then a[3] = temp', th: 'j = 0, 1, 2 → a[j] = a[j + 1]; แล้ว a[3] = temp' }],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '[8, 5, 6, 7]', th: '[8, 5, 6, 7]' }, note: { en: 'That is a turn to the right. Here each cell takes the value on its right, so the values move left.', th: 'นั่นคือการหมุนไปทางขวา แต่ที่นี่แต่ละช่องรับค่าจากช่องทางขวาของมัน ค่าจึงเลื่อนไปทางซ้าย' } },
        { id: 'b', text: { en: '[6, 7, 8, 5]', th: '[6, 7, 8, 5]' }, note: { en: 'Each value moves one cell left, and the saved 5 goes into a[3].', th: 'แต่ละค่าเลื่อนไปทางซ้ายหนึ่งช่อง และเลข 5 ที่เก็บไว้ไปอยู่ที่ a[3]' } },
        { id: 'c', text: { en: '[6, 7, 8, 8]', th: '[6, 7, 8, 8]' }, note: { en: 'Do not forget the last line: a[3] = temp puts the saved first value at the end.', th: 'อย่าลืมบรรทัดสุดท้าย: a[3] = temp นำค่าแรกที่เก็บไว้ไปใส่ท้ายลิสต์' } },
        { id: 'd', text: { en: '[5, 6, 7, 8]', th: '[5, 6, 7, 8]' }, note: { en: 'The loop does change the list: each round copies a value one cell to the left.', th: 'ลูปเปลี่ยนลิสต์จริง: แต่ละรอบคัดลอกค่าไปทางซ้ายหนึ่งช่อง' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: {
        en: 'One index is missing on line 5 (the ____). Pick the index that makes the screen show [4, 1, 2, 3], then press \'Check\'. If it is not right, you will see what that index really does, and you can try another.',
        th: 'บรรทัด 5 มีเลขตำแหน่งหายไป 1 ค่า (ตรง ____) {learner} เลือกเลขตำแหน่งที่ทำให้จอขึ้น [4, 1, 2, 3] แล้วกด \'ตรวจคำตอบ\' ถ้ายังไม่ใช่ จะได้เห็นว่าค่านั้นทำให้เกิดอะไร แล้วลองค่าอื่นได้',
      },
      hint: {
        en: 'j starts at 3. Which cell should a[3] copy from, so that every value moves one cell right?',
        th: 'j เริ่มที่ 3 แล้ว a[3] ควรคัดลอกจากช่องไหน เพื่อให้ทุกค่าเลื่อนไปทางขวาหนึ่งช่อง',
        math: [{ en: 'indexes of [1, 2, 3, 4]: 0 … 3', th: 'เลขตำแหน่งของ [1, 2, 3, 4]: 0 … 3' }],
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'right', text: { en: 'j + 1', th: 'j + 1' }, note: { en: 'With j = 3, a[4] is past the last cell, so Python stops with an IndexError.', th: 'เมื่อ j = 3 a[4] อยู่เลยช่องสุดท้าย Python จึงหยุดพร้อม IndexError' } },
        { id: 'left', text: { en: 'j - 1', th: 'j - 1' }, note: { en: 'Each cell takes the value on its left, from the end back to cell 1. Then the saved 4 goes into a[0].', th: 'แต่ละช่องรับค่าจากช่องทางซ้าย ไล่จากท้ายกลับมาถึงช่อง 1 แล้วเลข 4 ที่เก็บไว้ไปอยู่ที่ a[0]' } },
        { id: 'same', text: { en: 'j', th: 'j' }, note: { en: 'a[j] = a[j] copies a cell onto itself, so only a[0] = temp changes the list.', th: 'a[j] = a[j] คัดลอกช่องลงบนตัวเอง จึงมีแค่ a[0] = temp ที่เปลี่ยนลิสต์' } },
      ] },
    },
    {
      id: 'fix', phase: 'fix', points: 5,
      prompt: {
        en: 'The ring has 5 lanterns, a = [1, 2, 3, 4, 5]. Each turn moves every lantern one cell right, and the last one comes round to the front. Read k, turn the ring k times, then print the list. In the example we enter 1, so the screen should show [5, 1, 2, 3, 4]. Press \'Run\' first, fix the bugs, then press \'Check\'. Careful: there is more than one bug.',
        th: 'วงนี้มีโคมไฟ 5 ดวง a = [1, 2, 3, 4, 5] การหมุนแต่ละครั้งทำให้โคมทุกดวงเลื่อนไปทางขวาหนึ่งช่อง และดวงสุดท้ายวนมาอยู่หน้าสุด รับค่า k หมุนวง k ครั้ง แล้วพิมพ์ลิสต์ ในตัวอย่าง ป้อน 1 จอจึงควรขึ้น [5, 1, 2, 3, 4] {learner} กด \'รัน\' ดูก่อน แก้บั๊กให้ถูก แล้วกด \'ตรวจคำตอบ\' ระวังนะ บั๊กมีมากกว่า 1 ที่',
      },
      hint: {
        en: 'Press \'Run\' with 1: the 5 is lost and a value shows twice. Which value is written over first, so it must be saved? And does the inner loop reach a[1]?',
        th: 'กด \'รัน\' แล้วป้อน 1: เลข 5 หายไป และมีค่าหนึ่งขึ้นซ้ำสองครั้ง ค่าไหนถูกเขียนทับก่อน จึงต้องเก็บไว้ และลูปในไปถึง a[1] หรือไม่',
        math: [
          { en: 'the first copy writes over a[n − 1]', th: 'การคัดลอกครั้งแรกเขียนทับ a[n − 1]' },
          { en: 'j = n − 1 … 1 → every cell but a[0]', th: 'j = n − 1 … 1 → ทุกช่องยกเว้น a[0]' },
        ],
      },
      ask: { kind: 'code', mode: 'fix',
        starter: 'k = int(input())\na = [1, 2, 3, 4, 5]\nn = len(a)\ni = 0\nwhile i < k:\n    temp = a[0]\n    j = n - 1\n    while j > 1:\n        a[j] = a[j - 1]\n        j = j - 1\n    a[0] = temp\n    i = i + 1\nprint(a)\n',
        visibleCases: [{ id: 'case-1', input: ['1'], expected: ['[5, 1, 2, 3, 4]'] }], skeleton: 'k = int(input())\na = [1, 2, 3, 4, 5]\nn = len(a)\ni = 0\nwhile i < k:\n    # check: which cell is written over first?\n    temp = a[___]\n    j = n - 1\n    # check: does the loop reach a[1]?\n    while j > ___:\n        a[j] = a[j - 1]\n        j = j - 1\n    a[0] = temp\n    i = i + 1\nprint(a)\n', skeletonTh: 'k = int(input())\na = [1, 2, 3, 4, 5]\nn = len(a)\ni = 0\nwhile i < k:\n    # ตรวจดู: ช่องไหนถูกเขียนทับก่อน\n    temp = a[___]\n    j = n - 1\n    # ตรวจดู: ลูปไปถึง a[1] หรือไม่\n    while j > ___:\n        a[j] = a[j - 1]\n        j = j - 1\n    a[0] = temp\n    i = i + 1\nprint(a)\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: {
        en: 'Write a program. Start with a = [6, 7, 8, 9]. Read k, and turn the list k times to the left: each turn, every value moves one cell left and the first value goes round to the end. Print the list. In the example we enter 1, so the screen should show [7, 8, 9, 6]. Press \'Run\' to try it, then press \'Check\'.',
        th: '{learner} ช่วยเขียนโปรแกรม เริ่มจาก a = [6, 7, 8, 9] รับค่า k แล้วหมุนลิสต์ไปทางซ้าย k ครั้ง: แต่ละครั้งทุกค่าเลื่อนไปทางซ้ายหนึ่งช่อง และค่าแรกวนไปอยู่ท้ายสุด แล้วพิมพ์ลิสต์ ในตัวอย่าง ป้อน 1 จอควรขึ้น [7, 8, 9, 6] กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'It is the mirror of a turn to the right. Save a[0] first. Then j goes up and a[j] takes a[j + 1]; stop while a[j + 1] is still inside the list. Last, put the saved value in the last cell.',
        th: 'เป็นภาพกลับด้านของการหมุนไปทางขวา เก็บ a[0] ไว้ก่อน แล้วให้ j เพิ่มขึ้น และ a[j] รับค่าของ a[j + 1] หยุดในขณะที่ a[j + 1] ยังอยู่ในลิสต์ สุดท้ายนำค่าที่เก็บไว้ไปใส่ช่องสุดท้าย',
        math: [
          { en: 'j = 0 … n − 2 → a[j] = a[j + 1]', th: 'j = 0 … n − 2 → a[j] = a[j + 1]' },
          { en: 'a[n − 1] = temp; repeat k times', th: 'a[n − 1] = temp; ทำซ้ำ k ครั้ง' },
        ],
      },
      ask: { kind: 'code', mode: 'write',
        starter: '# 1. Read k; the list is a = [6, 7, 8, 9]\n\n# 2. k times: save the first value, move the rest left, put it at the end\n\n# 3. Print the list\n',
        visibleCases: [{ id: 'case-1', input: ['1'], expected: ['[7, 8, 9, 6]'] }], skeleton: '# 1. Read k\nk = int(input())\na = [6, 7, 8, 9]\nn = len(a)\ni = 0\nwhile i < k:\n    # 2. Save the first value\n    temp = a[___]\n    j = 0\n    while j < ___:\n        a[j] = a[j + 1]\n        j = j + 1\n    a[___] = temp\n    i = i + 1\n# 3. The list\nprint(a)\n', skeletonTh: '# 1. รับค่า k\nk = int(input())\na = [6, 7, 8, 9]\nn = len(a)\ni = 0\nwhile i < k:\n    # 2. เก็บค่าแรกไว้\n    temp = a[___]\n    j = 0\n    while j < ___:\n        a[j] = a[j + 1]\n        j = j + 1\n    a[___] = temp\n    i = i + 1\n# 3. ลิสต์\nprint(a)\n' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2568, question 43: the code (spacing as printed) and the 4 choices as printed.', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2568 ข้อ 43: โค้ด (เว้นวรรคตามที่พิมพ์) และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ' },
      prompt: {
        en: 'Challenge from a real POSN paper! The inner loop is the turn to the right you met above, and the outer loop repeats it k times. What shows on the screen? Pick 1 card, then press \'Check\'. Stuck? Open \'Hint 1\' below.',
        th: 'โจทย์ท้าทายจากข้อสอบ สอวน. จริง! ลูปในคือการหมุนไปทางขวาที่เจอมาแล้วด้านบน และลูปนอกทำซ้ำ k ครั้ง จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '[10, 20, 30, 40, 50, 60]', th: '[10, 20, 30, 40, 50, 60]' }, note: { en: 'The loops do change data: each outer round moves every value one cell, and the last value wraps round to the front.', th: 'ลูปเปลี่ยน data จริง: ลูปนอกแต่ละรอบเลื่อนทุกค่าไปหนึ่งช่อง และค่าสุดท้ายวนมาอยู่หน้าสุด' } },
        { id: 'b', text: { en: '[60, 50, 40, 30, 20, 10]', th: '[60, 50, 40, 30, 20, 10]' }, note: { en: 'A turn does not reverse the list. The values keep their order around the ring; only where the ring starts changes.', th: 'การหมุนไม่ได้กลับลำดับลิสต์ ค่ายังเรียงลำดับเดิมรอบวง เปลี่ยนแค่จุดเริ่มของวง' } },
        { id: 'c', text: { en: '[40, 50, 60, 10, 20, 30]', th: '[40, 50, 60, 10, 20, 30]' }, note: { en: 'That is 3 turns. The outer loop runs while i < k, and k = 2.', th: 'นั่นคือการหมุน 3 ครั้ง แต่ลูปนอกทำงานขณะที่ i < k และ k = 2' } },
        { id: 'd', text: { en: '[50, 60, 10, 20, 30, 40]', th: '[50, 60, 10, 20, 30, 40]' }, note: { en: 'Each turn brings the last value to the front: after turn 1, 60 is first; after turn 2, 50 is first.', th: 'แต่ละครั้งนำค่าสุดท้ายมาไว้หน้าสุด: หลังครั้งที่ 1 เลข 60 อยู่หน้าสุด หลังครั้งที่ 2 เลข 50 อยู่หน้าสุด' } },
      ] },
    },
  ],
  hints: [
    { en: 'One round of the outer loop is one turn to the right: the last value goes to the front and all the others move one cell right. k = 2, so there are 2 turns.', th: 'ลูปนอกหนึ่งรอบคือการหมุนไปทางขวาหนึ่งครั้ง: ค่าสุดท้ายไปอยู่หน้าสุด และค่าอื่นทั้งหมดเลื่อนไปทางขวาหนึ่งช่อง k = 2 จึงหมุน 2 ครั้ง',
      math: [
        { en: 'data = [10, 20, 30, 40, 50, 60], n = 6, k = 2', th: 'data = [10, 20, 30, 40, 50, 60], n = 6, k = 2' },
        { en: 'one turn: temp = data[5]; j = 5 … 1; data[0] = temp', th: 'หมุนหนึ่งครั้ง: temp = data[5]; j = 5 … 1; data[0] = temp' },
      ] },
    { en: 'Turn by turn:', th: 'คิดทีละครั้ง:',
      math: [
        { en: 'turn 1: [60, 10, 20, 30, 40, 50]', th: 'ครั้งที่ 1: [60, 10, 20, 30, 40, 50]' },
        { en: 'turn 2: [50, 60, 10, 20, 30, 40]', th: 'ครั้งที่ 2: [50, 60, 10, 20, 30, 40]' },
        { en: 'i = 2: 2 < 2 is False → print(data) shows the list after turn 2. Answer: D (ง)', th: 'i = 2: 2 < 2 เป็น False → จอขึ้นลิสต์หลังการหมุนครั้งที่ 2 (ข้อ ง)' },
      ] },
  ],
  recap: {
    en: 'To turn a list one step right, save the last value in temp, then copy from the end back to the front (j goes down) so each cell takes the value on its left, and put the saved value in a[0]. Copying in the other direction spreads one value into every cell. A turn to the left is the mirror: save a[0], copy with j going up, and put the saved value at the end. An outer loop repeats the turn k times.',
    th: 'การหมุนลิสต์ไปทางขวาหนึ่งครั้ง ให้เก็บค่าสุดท้ายไว้ใน temp แล้วคัดลอกจากท้ายย้อนมาหน้า (j ลดลง) ให้แต่ละช่องรับค่าจากช่องทางซ้าย แล้วนำค่าที่เก็บไว้ไปใส่ a[0] ถ้าคัดลอกกลับทิศ ค่าเดียวจะกระจายไปทุกช่อง การหมุนไปทางซ้ายคือภาพกลับด้าน: เก็บ a[0] คัดลอกโดยให้ j เพิ่มขึ้น แล้วนำค่าที่เก็บไว้ไปใส่ท้ายลิสต์ และใช้ลูปนอกทำซ้ำการหมุน k ครั้ง',
  },
  notePrompt: { en: 'Why must the turn to the right save the last value before the loop starts?', th: 'ทำไมการหมุนไปทางขวาต้องเก็บค่าสุดท้ายไว้ก่อนลูปเริ่ม' },
  trap: {
    line: 6, code: '   temp = data[n-1]', habit: null,
    trap: { en: 'Turning the list the wrong way, or turning it 3 times instead of k = 2 times.', th: 'หมุนลิสต์ผิดทิศ หรือหมุน 3 ครั้งแทนที่จะเป็น k = 2 ครั้ง' },
    rule: { en: 'One outer round brings the last value to the front. Write the list after each round, and stop when i reaches k.', th: 'ลูปนอกหนึ่งรอบนำค่าสุดท้ายมาไว้หน้าสุด เขียนลิสต์หลังแต่ละรอบ แล้วหยุดเมื่อ i ถึง k' },
  },
};
