// PY9 L3: the toolkit, sorted(), min(), max() and sum() (module 9, functions and toolkit; my 24 Oct START). Our own
// programs, fix and write code steps (Show me how full), and our own challenge in the POSN paper's style, labelled as
// ours, recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how"
// plans are in pysteps-keys/posn-py9-l3.json, not here.
import type { PyStepsLesson } from './types.ts';

export const posnPy9L3: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py9-l3', module: 'posn-py-functions', order: 3, time: 25, language: 'python',
  title: { en: 'The toolkit: sorted(), min(), max() and sum()', th: 'กล่องเครื่องมือ: sorted(), min(), max() และ sum()' },
  story: {
    en: 'Python comes with some defs already written. Nana uses them to look after the shop\'s list of prices: the cheapest, the dearest, the total, and the list in order.',
    th: 'Python มี def ที่เขียนไว้ให้แล้วอยู่หลายตัว นานาใช้มันดูแลรายการราคาของร้าน หาราคาถูกที่สุด แพงที่สุด ราคารวม และเรียงรายการตามลำดับ',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: {
        en: 'sorted(a) gives back a new list in order, from small to big. What shows on the screen? Pick 1, then press \'Check\'. Just guess, this one has no points.',
        th: 'sorted(a) ส่งรายการใหม่ที่เรียงจากน้อยไปมากกลับมา จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ทายได้เลย ข้อนี้ไม่คิดคะแนน',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '[2, 5, 8] [2, 5, 8]', th: '[2, 5, 8] [2, 5, 8]' }, note: { en: 'sorted makes a new list. The list in a is not changed.', th: 'sorted สร้างรายการใหม่ รายการใน a ไม่ได้เปลี่ยน' } },
        { id: 'b', text: { en: '[2, 5, 8] [5, 2, 8]', th: '[2, 5, 8] [5, 2, 8]' }, note: { en: 'sorted(a) is a new list in order, and a keeps its old order.', th: 'sorted(a) เป็นรายการใหม่ที่เรียงแล้ว ส่วน a ยังเรียงแบบเดิม' } },
        { id: 'c', text: { en: '[5, 2, 8] [5, 2, 8]', th: '[5, 2, 8] [5, 2, 8]' }, note: { en: 'sorted does put its new list in order, from small to big.', th: 'sorted เรียงรายการใหม่ของมันจากน้อยไปมากจริง' } },
        { id: 'd', text: { en: '[8, 5, 2] [5, 2, 8]', th: '[8, 5, 2] [5, 2, 8]' }, note: { en: 'sorted puts the small numbers first.', th: 'sorted เอาตัวเลขน้อยไว้ก่อน' } },
      ] },
    },
    {
      id: 'tools', phase: 'learn', program: 'tools', runner: 'tools', points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch the list p. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ ดูรายการ p 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'min, max and sum each hand back one number. p.sort() works on p itself.',
        th: 'min, max และ sum ส่งตัวเลขกลับมาตัวละ 1 ตัว ส่วน p.sort() เรียงกล่อง p เอง',
        math: [{ en: 'sum([1, 2, 3]) → 6', th: 'sum([1, 2, 3]) → 6' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'min(p), max(p) and sum(p) give back the smallest value, the biggest value and the total.', th: 'min(p), max(p) และ sum(p) ส่งค่าที่น้อยที่สุด ค่าที่มากที่สุด และผลรวมกลับมา' }, note: { en: 'Line 2 shows 10 30 75.', th: 'บรรทัด 2 แสดง 10 30 75' } },
        { id: 'b', text: { en: 'sum(p) / len(p) always gives a whole number.', th: 'sum(p) / len(p) ให้จำนวนเต็มเสมอ' }, note: { en: '/ can leave a part after the point. Look at the last line on the screen.', th: '/ อาจมีเศษหลังจุดทศนิยม ดูบรรทัดสุดท้ายบนจอ' } },
        { id: 'c', text: { en: 'p.sort() changes p itself. sorted(p) makes a new list instead.', th: 'p.sort() เปลี่ยนกล่อง p เอง ส่วน sorted(p) สร้างรายการใหม่แทน' }, note: { en: 'After line 3, p is [10, 10, 25, 30].', th: 'หลังบรรทัด 3 p เป็น [10, 10, 25, 30]' } },
        { id: 'd', text: { en: 'min(p) gives the place of the smallest value.', th: 'min(p) ให้ตำแหน่งของค่าที่น้อยที่สุด' }, note: { en: 'min gives back the value itself, not where it is.', th: 'min ส่งตัวค่าเองกลับมา ไม่ใช่ตำแหน่งของมัน' } },
      ] },
    },
    {
      id: 'field', phase: 'practise', program: 'field', points: 2,
      prompt: {
        en: 'Pong sorts a list into t, then uses the first and the last place. What shows on the screen? Pick 1, then press \'Check\'.',
        th: 'ป๋องเรียงรายการไว้ใน t แล้วใช้ช่องแรกกับช่องสุดท้าย จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Write t in order first. t[0] is the first place and t[-1] is the last.',
        th: 'เขียน t ที่เรียงแล้วออกมาก่อน t[0] คือช่องแรก และ t[-1] คือช่องสุดท้าย',
        math: [{ en: 'sorted([4, 1, 3]) → [1, 3, 4]', th: 'sorted([4, 1, 3]) → [1, 3, 4]' }],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '8 4', th: '8 4' }, note: { en: 'Use t, the sorted list, not s.', th: 'ใช้ t ซึ่งเป็นรายการที่เรียงแล้ว ไม่ใช่ s' } },
        { id: 'b', text: { en: '10 3', th: '10 3' }, note: { en: 'len counts every place in the list.', th: 'len นับทุกช่องในรายการ' } },
        { id: 'c', text: { en: '0 4', th: '0 4' }, note: { en: 't[-1] is the last place of t. It is not a minus number.', th: 't[-1] คือช่องสุดท้ายของ t ไม่ใช่เลขติดลบ' } },
        { id: 'd', text: { en: '10 4', th: '10 4' }, note: { en: 't is [1, 3, 7, 9], so 1 + 9 is 10, and t has 4 places.', th: 't คือ [1, 3, 7, 9] 1 + 9 จึงเป็น 10 และ t มี 4 ช่อง' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: {
        en: 'One number is missing on line 2 (the ____). Pick the number that makes the screen show 20, the second smallest. Then press \'Check\'. If it is not right, you will see what that number really does, and you can try another.',
        th: 'บรรทัด 2 มีตัวเลขหายไป 1 ตัว (ตรง ____) {learner} เลือกตัวเลขที่ทำให้จอขึ้น 20 ซึ่งน้อยเป็นอันดับ 2 แล้วกด \'ตรวจคำตอบ\' ถ้ายังไม่ใช่ จะได้เห็นว่าตัวเลขนั้นทำให้เกิดอะไร แล้วลองตัวอื่นได้',
      },
      hint: {
        en: 'Write the sorted list, then count its places from 0.',
        th: 'เขียนรายการที่เรียงแล้ว แล้วนับช่องโดยเริ่มจาก 0',
        math: [{ en: 'sorted([40, 15, 30, 20]) → [15, 20, 30, 40]', th: 'sorted([40, 15, 30, 20]) → [15, 20, 30, 40]' }],
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'k1', text: { en: '1', th: '1' }, note: { en: 'Place 1 of [15, 20, 30, 40] is 20.', th: 'ช่องที่ 1 ของ [15, 20, 30, 40] คือ 20' } },
        { id: 'k2', text: { en: '2', th: '2' }, note: { en: 'Places start at 0, so place 2 is the third value, 30.', th: 'ช่องเริ่มนับจาก 0 ช่องที่ 2 จึงเป็นค่าที่ 3 คือ 30' } },
        { id: 'km1', text: { en: '-1', th: '-1' }, note: { en: 'Place -1 is the last value, the biggest, 40.', th: 'ช่องที่ -1 คือค่าสุดท้าย ซึ่งมากที่สุด คือ 40' } },
      ] },
    },
    {
      id: 'fix', phase: 'fix', points: 5,
      prompt: {
        en: 'Nana weighs some melons and wants the middle weight. The program should read the weights on one line, sort them, and show the one in the middle place. In the example we enter 9 10 3, so the screen should show 9. Press \'Run\' first, fix the bugs, then press \'Check\'. Careful: there is more than one bug.',
        th: 'นานาชั่งแตงโมหลายลูก แล้วอยากรู้น้ำหนักตรงกลาง โปรแกรมควรรับน้ำหนักในบรรทัดเดียว เรียงลำดับ แล้วแสดงค่าที่อยู่ช่องตรงกลาง ในตัวอย่าง ป้อน 9 10 3 จอจึงควรขึ้น 9 {learner} กด \'รัน\' ดูก่อน แก้บั๊กให้ถูก แล้วกด \'ตรวจคำตอบ\' ระวังนะ บั๊กมีมากกว่า 1 ที่',
      },
      hint: {
        en: 'Press \'Run\' and read the error. a.sort() sorts a and gives back None. And texts sort like words, so turn each one into a number.',
        th: 'กด \'รัน\' แล้วอ่านข้อความแจ้งข้อผิดพลาด a.sort() เรียงกล่อง a แล้วส่ง None กลับมา และข้อความเรียงแบบคำ จึงต้องเปลี่ยนแต่ละตัวเป็นตัวเลขก่อน',
        math: [
          { en: 'sorted(["9", "10", "3"]) → ["10", "3", "9"]', th: 'sorted(["9", "10", "3"]) → ["10", "3", "9"]' },
          { en: 'a.sort() → None', th: 'a.sort() → None' },
        ],
      },
      ask: { kind: 'code', mode: 'fix',
        starter: 't = input().split()\na = []\ni = 0\nwhile i < len(t):\n    a.append(t[i])\n    i = i + 1\na = a.sort()\nprint(a[len(a) // 2])\n',
        visibleCases: [{ id: 'case-1', input: ['9 10 3'], expected: ['9'] }], skeleton: 't = input().split()\na = []\ni = 0\nwhile i < len(t):\n    # check: is each weight a number?\n    a.append(___)\n    i = i + 1\n# check: what does a.sort() give back?\n___\nprint(a[len(a) // 2])\n', skeletonTh: 't = input().split()\na = []\ni = 0\nwhile i < len(t):\n    # ตรวจดู: น้ำหนักแต่ละตัวเป็นตัวเลขไหม\n    a.append(___)\n    i = i + 1\n# ตรวจดู: a.sort() ส่งอะไรกลับมา\n___\nprint(a[len(a) // 2])\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: {
        en: 'In a contest, the judges drop the lowest score and the highest score once each, and add up the rest. Write a program that reads the scores on one line and prints that total. In the example we enter 7 9 4 8, so the screen should show 15. Press \'Run\' to try it, then press \'Check\'.',
        th: 'ในการแข่งขัน กรรมการตัดคะแนนต่ำสุดและคะแนนสูงสุดออกอย่างละครั้ง แล้วรวมคะแนนที่เหลือ {learner} ช่วยเขียนโปรแกรมที่รับคะแนนในบรรทัดเดียว แล้วพิมพ์ผลรวมนั้น ในตัวอย่าง ป้อน 7 9 4 8 จอควรขึ้น 15 กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Put the scores into a list of numbers. The total without the lowest and the highest is sum minus min minus max.',
        th: 'ใส่คะแนนลงในรายการตัวเลข ผลรวมที่ไม่มีคะแนนต่ำสุดและสูงสุด คือ sum ลบ min ลบ max',
        math: [{ en: '[2, 6, 3] → 11 - 2 - 6 = 3', th: '[2, 6, 3] → 11 - 2 - 6 = 3' }],
      },
      ask: { kind: 'code', mode: 'write',
        starter: '# 1. Read the scores into a list of numbers\n\n# 2. The total, minus the lowest and the highest once each\n',
        visibleCases: [{ id: 'case-1', input: ['7 9 4 8'], expected: ['15'] }], skeleton: '# 1. Read the scores into a list of numbers\nt = input().split()\na = []\ni = 0\nwhile i < len(t):\n    a.append(int(t[i]))\n    i = i + 1\n# 2. The total, minus the lowest and the highest once each\nprint(sum(a) - ___ - ___)\n', skeletonTh: '# 1. รับคะแนนลงในรายการตัวเลข\nt = input().split()\na = []\ni = 0\nwhile i < len(t):\n    a.append(int(t[i]))\n    i = i + 1\n# 2. ผลรวม ลบคะแนนต่ำสุดและสูงสุดอย่างละครั้ง\nprint(sum(a) - ___ - ___)\n' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'Our own question in the style of the POSN camp 1 selection test (functions). It is not from a paper.', th: 'โจทย์ของเราเอง เขียนตามแนวข้อสอบคัดเลือกค่าย 1 สอวน. (หัวข้อฟังก์ชัน) ไม่ได้มาจากข้อสอบจริง' },
      prompt: {
        en: 'Challenge in the POSN style! b is a sorted copy of a, and the print uses both lists. What shows on the screen? Pick 1 card, then press \'Check\'. Stuck? Open \'Hint 1\' below.',
        th: 'โจทย์ท้าทายแนว สอวน.! b เป็นรายการ a ที่เรียงแล้ว และ print ใช้ทั้งสองรายการ จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '6 7', th: '6 7' }, note: { en: 'a[1] is 2 and b[1] is 4, so 6. Then 9 - 2 is 7.', th: 'a[1] คือ 2 และ b[1] คือ 4 จึงเป็น 6 แล้ว 9 - 2 เป็น 7' } },
        { id: 'b', text: { en: '8 7', th: '8 7' }, note: { en: 'sorted does not change a, so a[1] is still the 2 from the old order.', th: 'sorted ไม่ได้เปลี่ยน a ดังนั้น a[1] ยังเป็น 2 ตามลำดับเดิม' } },
        { id: 'c', text: { en: '4 7', th: '4 7' }, note: { en: 'The first value adds a[1] and b[1] together.', th: 'ค่าแรกบวก a[1] กับ b[1] เข้าด้วยกัน' } },
        { id: 'd', text: { en: '6 5', th: '6 5' }, note: { en: 'min(b) is the smallest value in the list, the one at place 0.', th: 'min(b) คือค่าที่น้อยที่สุดในรายการ ซึ่งอยู่ช่องที่ 0' } },
      ] },
    },
  ],
  hints: [
    { en: 'Write both lists. a keeps its order; b is a new list in order.', th: 'เขียนทั้งสองรายการ a ยังเรียงแบบเดิม ส่วน b เป็นรายการใหม่ที่เรียงแล้ว',
      math: [{ en: 'a = [6, 2, 9, 4], b = [2, 4, 6, 9]', th: 'a = [6, 2, 9, 4], b = [2, 4, 6, 9]' }] },
    { en: 'Step by step:', th: 'คิดทีละขั้น:',
      math: [
        { en: 'a[1] + b[1] = 2 + 4 = 6', th: 'a[1] + b[1] = 2 + 4 = 6' },
        { en: 'max(a) - min(b) = 9 - 2 = 7', th: 'max(a) - min(b) = 9 - 2 = 7' },
        { en: 'The screen shows 6 7. Answer: A (ก)', th: 'จอขึ้น 6 7 (ข้อ ก)' },
      ] },
  ],
  recap: {
    en: 'Python\'s own defs save work: min, max and sum each hand back one number, and sorted hands back a new list in order, from small to big. a.sort() is different: it puts a itself in order and hands back None. Turn texts into numbers before sorting, because texts sort like words.',
    th: 'def ที่ Python มีให้ช่วยประหยัดแรง min, max และ sum ส่งตัวเลขกลับมาตัวละ 1 ตัว ส่วน sorted ส่งรายการใหม่ที่เรียงจากน้อยไปมากกลับมา a.sort() ต่างออกไป มันเรียงกล่อง a เองแล้วส่ง None กลับมา และต้องเปลี่ยนข้อความเป็นตัวเลขก่อนเรียง เพราะข้อความเรียงแบบคำ',
  },
  notePrompt: { en: 'When would you use sorted(a), and when a.sort()?', th: 'เมื่อไรควรใช้ sorted(a) และเมื่อไรควรใช้ a.sort()' },
  trap: {
    line: 2, code: 'b = sorted(a)', habit: null,
    trap: { en: 'Thinking sorted(a) puts a itself in order, so a[1] is 4.', th: 'คิดว่า sorted(a) เรียงกล่อง a เอง a[1] จึงเป็น 4' },
    rule: { en: 'sorted(a) makes a new list; a.sort() changes a.', th: 'sorted(a) สร้างรายการใหม่ ส่วน a.sort() เปลี่ยนกล่อง a' },
  },
};
