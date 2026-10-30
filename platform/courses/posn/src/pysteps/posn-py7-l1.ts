// PY7 L1: indexes and slices (module 7, strings; my 24 Oct 16:38 START, built on its recommendation under the Owner's 11:40
// rule). The course plan marks this lesson (S): our own programs, fix and write code steps (Show me how full: strings are
// new), and our own challenge in the POSN paper's style, labelled as ours, recorded with CPython (scripts/py-run-steps.py);
// the right answers, code cases, references and "Show me how" plans are in pysteps-keys/posn-py7-l1.json, not here.
import type { PyStepsLesson } from './types.ts';

export const posnPy7L1: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py7-l1', module: 'posn-py-strings', order: 1, time: 25, language: 'python',
  title: { en: 'The letter strip: indexes and slices', th: 'แถบตัวอักษร: เลขตำแหน่งและการตัดช่วง' },
  story: {
    en: 'Pong paints a word on a long paper strip, one letter in each box. The boxes are numbered from 0, like the jars on the shelf. Nana reads letters by their numbers and builds new words from them.',
    th: 'ป๋องเขียนคำลงบนแถบกระดาษยาว ช่องละ 1 ตัวอักษร ช่องต่าง ๆ มีเลขเริ่มจาก 0 เหมือนโหลบนชั้นวาง นานาอ่านตัวอักษรตามเลขช่อง แล้วสร้างคำใหม่จากตัวอักษรเหล่านั้น',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: {
        en: 'A string is text, and s[1] reads one letter, just like a list cell. len(s) counts the letters. What shows on the screen? Pick 1, then press \'Check\'. Just guess, this one has no points.',
        th: 'สตริงคือข้อความ และ s[1] อ่านตัวอักษร 1 ตัว เหมือนอ่านช่องของลิสต์ ส่วน len(s) นับจำนวนตัวอักษร จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ทายได้เลย ข้อนี้ไม่คิดคะแนน',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: 'M 5', th: 'M 5' }, note: { en: 'M is the first letter, s[0]. Counting from 0, s[1] is the second letter.', th: 'M เป็นตัวอักษรแรก คือ s[0] ถ้านับจาก 0 s[1] คือตัวอักษรตัวที่สอง' } },
        { id: 'b', text: { en: 'A 5', th: 'A 5' }, note: { en: 's[0] is M and s[1] is A, and MANGO has 5 letters.', th: 's[0] คือ M และ s[1] คือ A ส่วน MANGO มี 5 ตัวอักษร' } },
        { id: 'c', text: { en: 'A 4', th: 'A 4' }, note: { en: 'len counts the letters, not the last index. Count M, A, N, G, O.', th: 'len นับจำนวนตัวอักษร ไม่ใช่เลขตำแหน่งสุดท้าย ลองนับ M, A, N, G, O' } },
        { id: 'd', text: { en: 'N 5', th: 'N 5' }, note: { en: 'N is the third letter, s[2]. The number in the brackets says which box.', th: 'N เป็นตัวอักษรตัวที่สาม คือ s[2] เลขในวงเล็บบอกว่าเป็นช่องไหน' } },
      ] },
    },
    {
      id: 'walk', phase: 'learn', program: 'walk', runner: 'walk', points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch i, the letter s[i] and t. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ ดูค่า i ตัวอักษร s[i] และ t 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Watch t after each round. Where does the new letter go, in front or at the end?',
        th: 'ดู t หลังจบแต่ละรอบ ตัวอักษรใหม่ไปอยู่ข้างหน้าหรือข้างท้าย',
        math: [{ en: 'len("RIVER") = 5; indexes 0 … 4', th: 'len("RIVER") = 5 เลขตำแหน่ง 0 … 4' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'len(s) is 5, so i takes 0 to 4 inside the loop.', th: 'len(s) เป็น 5 ในลูป i จึงมีค่า 0 ถึง 4' }, note: { en: 'When i reaches 5, 5 < 5 is False, so the loop stops before reading.', th: 'เมื่อ i ถึง 5 เงื่อนไข 5 < 5 เป็น False ลูปจึงหยุดก่อนอ่าน' } },
        { id: 'b', text: { en: 't = s[i] + t puts the new letter at the end of t.', th: 't = s[i] + t ใส่ตัวอักษรใหม่ไว้ท้าย t' }, note: { en: 'The new letter is on the left of +, so it goes in front of t.', th: 'ตัวอักษรใหม่อยู่ทางซ้ายของ + จึงไปอยู่หน้า t' } },
        { id: 'c', text: { en: 'At the end, t holds the letters of s in reverse order.', th: 'ตอนจบ t เก็บตัวอักษรของ s เรียงกลับหลัง' }, note: { en: 'Each letter goes in front, so the last letter read ends up first.', th: 'ตัวอักษรแต่ละตัวไปอยู่ข้างหน้า ตัวที่อ่านทีหลังสุดจึงอยู่หน้าสุด' } },
        { id: 'd', text: { en: 'Reading s[i] takes the letter out of s.', th: 'การอ่าน s[i] ทำให้ตัวอักษรนั้นหายออกไปจาก s' }, note: { en: 'Reading only looks at the letter. Watch s in the boxes: it stays the same to the end.', th: 'การอ่านแค่ดูตัวอักษร ลองดู s ในกล่องตัวแปร s ยังเหมือนเดิมจนจบ' } },
      ] },
    },
    {
      id: 'field', phase: 'practise', program: 'field', points: 2,
      prompt: {
        en: 's[a:b] cuts out the letters from index a up to, but not including, index b. s[4:] goes on to the end, and s[-1] is the last letter. What shows on the screen? Pick 1, then press \'Check\'.',
        th: 's[a:b] ตัดตัวอักษรตั้งแต่เลขตำแหน่ง a ไปจนถึงก่อนเลขตำแหน่ง b (ไม่รวม b) ส่วน s[4:] ไปจนสุดท้าย และ s[-1] คือตัวอักษรตัวสุดท้าย จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Write the indexes under PINEAPPLE first: P is 0.',
        th: 'เขียนเลขตำแหน่งใต้ PINEAPPLE ก่อน: P คือ 0',
        math: [{ en: 's[a:b] → indexes a … b − 1', th: 's[a:b] → เลขตำแหน่ง a … b − 1' }],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: 'PINE APPLE E', th: 'PINE APPLE E' }, note: { en: 's[0:4] is s[0] to s[3], s[4:] starts at index 4, and s[-1] is the last letter.', th: 's[0:4] คือ s[0] ถึง s[3] ส่วน s[4:] เริ่มที่เลขตำแหน่ง 4 และ s[-1] คือตัวอักษรตัวสุดท้าย' } },
        { id: 'b', text: { en: 'PINEA PPLE E', th: 'PINEA PPLE E' }, note: { en: 's[0:4] stops before index 4, so it has 4 letters.', th: 's[0:4] หยุดก่อนเลขตำแหน่ง 4 จึงมี 4 ตัวอักษร' } },
        { id: 'c', text: { en: 'PINE APPLE P', th: 'PINE APPLE P' }, note: { en: 'A minus index counts from the end: s[-1] is the last letter, not the first.', th: 'เลขตำแหน่งติดลบนับจากท้าย s[-1] คือตัวอักษรตัวสุดท้าย ไม่ใช่ตัวแรก' } },
        { id: 'd', text: { en: 'PINE PPLE E', th: 'PINE PPLE E' }, note: { en: 's[4:] starts at index 4 itself, the letter right after s[0:4] stops.', th: 's[4:] เริ่มที่เลขตำแหน่ง 4 เอง ซึ่งเป็นตัวอักษรถัดจากที่ s[0:4] หยุด' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: {
        en: 'One slice is missing on line 2 (the ____). Pick the slice that makes the screen show ANG, then press \'Check\'. If it is not right, you will see what that slice really does, and you can try another.',
        th: 'บรรทัด 2 มีช่วงที่ตัดหายไป (ตรง ____) {learner} เลือกช่วงที่ทำให้จอขึ้น ANG แล้วกด \'ตรวจคำตอบ\' ถ้ายังไม่ใช่ จะได้เห็นว่าช่วงนั้นทำให้เกิดอะไร แล้วลองช่วงอื่นได้',
      },
      hint: {
        en: 'Which index is the A? And the end number of a slice is not included.',
        th: 'A อยู่ที่เลขตำแหน่งอะไร และเลขท้ายของช่วงไม่ถูกรวมด้วย',
        math: [{ en: 's[a:b] has b − a letters', th: 's[a:b] มี b − a ตัวอักษร' }],
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'a13', text: { en: '1:3', th: '1:3' }, note: { en: 'It stops before index 3, so only 2 letters come out.', th: 'ช่วงนี้หยุดก่อนเลขตำแหน่ง 3 จึงได้แค่ 2 ตัวอักษร' } },
        { id: 'a14', text: { en: '1:4', th: '1:4' }, note: { en: 's[1], s[2] and s[3]: A, N and G.', th: 's[1], s[2] และ s[3]: A, N และ G' } },
        { id: 'a25', text: { en: '2:5', th: '2:5' }, note: { en: 'It starts at the N. Counting from 0, the A comes one box earlier.', th: 'ช่วงนี้เริ่มที่ N ถ้านับจาก 0 ตัว A อยู่ก่อนหน้านั้นหนึ่งช่อง' } },
      ] },
    },
    {
      id: 'fix', phase: 'fix', points: 5,
      prompt: {
        en: 'Nana wants the first and the last letter of a word, with a space between. In the example we enter BANANA, so the screen should show B A. Press \'Run\' first, fix the bugs, then press \'Check\'. Careful: there is more than one bug.',
        th: 'นานาอยากได้ตัวอักษรตัวแรกและตัวสุดท้ายของคำ คั่นด้วยช่องว่าง ในตัวอย่าง ป้อน BANANA จอจึงควรขึ้น B A {learner} กด \'รัน\' ดูก่อน แก้บั๊กให้ถูก แล้วกด \'ตรวจคำตอบ\' ระวังนะ บั๊กมีมากกว่า 1 ที่',
      },
      hint: {
        en: 'Press \'Run\': Python stops with an IndexError. Ask two questions: which index is the first letter, and which is the last?',
        th: 'กด \'รัน\' Python หยุดพร้อม IndexError ลองถามสองข้อ: ตัวอักษรตัวแรกมีเลขตำแหน่งอะไร และตัวสุดท้ายมีเลขอะไร',
        math: [
          { en: 'first letter → index 0', th: 'ตัวอักษรตัวแรก → เลขตำแหน่ง 0' },
          { en: 'last letter → index len(w) − 1', th: 'ตัวอักษรตัวสุดท้าย → เลขตำแหน่ง len(w) − 1' },
        ],
      },
      ask: { kind: 'code', mode: 'fix',
        starter: 'w = input()\nprint(w[1], w[len(w)])\n',
        visibleCases: [{ id: 'case-1', input: ['BANANA'], expected: ['B A'] }], skeleton: 'w = input()\n# check: which index is the first letter?\n# check: is index len(w) a real letter?\nprint(w[___], w[___])\n', skeletonTh: 'w = input()\n# ตรวจดู: ตัวอักษรตัวแรกมีเลขตำแหน่งอะไร\n# ตรวจดู: เลขตำแหน่ง len(w) มีตัวอักษรอยู่จริงไหม\nprint(w[___], w[___])\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: {
        en: 'Write a program. Read a word and print it backwards. In the example we enter LEMON, so the screen should show NOMEL. Press \'Run\' to try it, then press \'Check\'.',
        th: '{learner} ช่วยเขียนโปรแกรม รับคำมา 1 คำ แล้วพิมพ์คำนั้นแบบกลับหลัง ในตัวอย่าง ป้อน LEMON จอควรขึ้น NOMEL กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Start with an empty t. Put each letter in front of t, so the last letter read ends up first.',
        th: 'เริ่มด้วย t ที่ว่างเปล่า ใส่ตัวอักษรแต่ละตัวไว้หน้า t ตัวที่อ่านทีหลังสุดจึงอยู่หน้าสุด',
        math: [{ en: 't = letter + t → the letter goes in front', th: 't = ตัวอักษร + t → ตัวอักษรไปอยู่ข้างหน้า' }],
      },
      ask: { kind: 'code', mode: 'write',
        starter: '# 1. Read the word\n\n# 2. Build t, putting each letter in front\n\n# 3. Print t\n',
        visibleCases: [{ id: 'case-1', input: ['LEMON'], expected: ['NOMEL'] }], skeleton: '# 1. Read the word\nw = input()\nt = ""\ni = 0\n# 2. Each letter goes in front of t\nwhile i < ___:\n    t = ___ + t\n    i = i + 1\n# 3. The word backwards\nprint(t)\n', skeletonTh: '# 1. รับคำ\nw = input()\nt = ""\ni = 0\n# 2. ตัวอักษรแต่ละตัวไปอยู่หน้า t\nwhile i < ___:\n    t = ___ + t\n    i = i + 1\n# 3. คำแบบกลับหลัง\nprint(t)\n' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'Our own question in the style of the POSN camp 1 selection test (strings). It is not from a paper.', th: 'โจทย์ของเราเอง เขียนตามแนวข้อสอบคัดเลือกค่าย 1 สอวน. (หัวข้อสตริง) ไม่ได้มาจากข้อสอบจริง' },
      prompt: {
        en: 'Challenge in the POSN style! i starts at the last letter and jumps back 3 each round, and t gains the letter s[i] at its end. What shows on the screen? Pick 1 card, then press \'Check\'. Stuck? Open \'Hint 1\' below.',
        th: 'โจทย์ท้าทายแนว สอวน.! i เริ่มที่ตัวอักษรตัวสุดท้าย แล้วถอยหลังทีละ 3 ทุกรอบ และ t ได้ตัวอักษร s[i] ต่อท้าย จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: 'AOT', th: 'AOT' }, note: { en: 'i starts at len(s) - 1, the last letter, and goes down. The word is read from the back.', th: 'i เริ่มที่ len(s) - 1 ซึ่งเป็นตัวอักษรตัวสุดท้าย แล้วลดลง คำจึงถูกอ่านจากท้าย' } },
        { id: 'b', text: { en: 'HRL', th: 'HRL' }, note: { en: 'len(s) - 1 is the index of the last letter itself. Write the indexes under ALGORITHM and check where i starts.', th: 'len(s) - 1 คือเลขตำแหน่งของตัวอักษรตัวสุดท้ายเอง ลองเขียนเลขตำแหน่งใต้ ALGORITHM แล้วดูว่า i เริ่มที่ไหน' } },
        { id: 'c', text: { en: 'MIG', th: 'MIG' }, note: { en: 'i is 8, 5 and 2: s[8], s[5] and s[2]. Then i is -1 and the loop stops.', th: 'i เป็น 8, 5 และ 2: s[8], s[5] และ s[2] จากนั้น i เป็น -1 และลูปหยุด' } },
        { id: 'd', text: { en: 'MTRGA', th: 'MTRGA' }, note: { en: 'i = i - 3 jumps back 3 letters each round, not 2.', th: 'i = i - 3 ถอยหลังทีละ 3 ตัวอักษร ไม่ใช่ 2' } },
      ] },
    },
  ],
  hints: [
    { en: 'Write the index under each letter of ALGORITHM first. Then list the values i takes, from the last index down, 3 at a time.', th: 'เขียนเลขตำแหน่งใต้ตัวอักษรแต่ละตัวของ ALGORITHM ก่อน แล้วเขียนค่าที่ i เป็น เริ่มจากเลขตำแหน่งสุดท้าย ลดลงทีละ 3',
      math: [
        { en: 'A L G O R I T H M → indexes 0 … 8', th: 'A L G O R I T H M → เลขตำแหน่ง 0 … 8' },
        { en: 'i starts at len(s) − 1 = 8', th: 'i เริ่มที่ len(s) − 1 = 8' },
      ] },
    { en: 'Round by round:', th: 'คิดทีละรอบ:',
      math: [
        { en: 'i = 8: t = "M"', th: 'i = 8: t = "M"' },
        { en: 'i = 5: t = "MI"', th: 'i = 5: t = "MI"' },
        { en: 'i = 2: t = "MIG"', th: 'i = 2: t = "MIG"' },
        { en: 'i = -1: -1 >= 0 is False → print(t) shows MIG. Answer: C (ค)', th: 'i = -1: -1 >= 0 เป็น False → จอขึ้น MIG (ข้อ ค)' },
      ] },
  ],
  recap: {
    en: 'A string is a row of letters with indexes from 0, like a list: s[0] is the first letter, s[len(s) - 1] (or s[-1]) the last, and len(s) counts the letters. s[a:b] cuts out indexes a to b - 1. Reading a letter never changes s; to build a new word, join letters with +, and the side of + decides whether the letter goes in front or at the end.',
    th: 'สตริงคือตัวอักษรเรียงกันที่มีเลขตำแหน่งเริ่มจาก 0 เหมือนลิสต์ s[0] คือตัวอักษรตัวแรก s[len(s) - 1] (หรือ s[-1]) คือตัวสุดท้าย และ len(s) นับจำนวนตัวอักษร s[a:b] ตัดเลขตำแหน่ง a ถึง b - 1 การอ่านตัวอักษรไม่ทำให้ s เปลี่ยน ถ้าจะสร้างคำใหม่ ให้ต่อตัวอักษรด้วย + และฝั่งของ + บอกว่าตัวอักษรไปอยู่ข้างหน้าหรือข้างท้าย',
  },
  notePrompt: { en: 'How do you find the last letter of a word without counting all its letters?', th: 'หาตัวอักษรตัวสุดท้ายของคำอย่างไร โดยไม่ต้องนับตัวอักษรทุกตัว' },
  trap: {
    line: 6, code: '    i = i - 3', habit: null,
    trap: { en: 'Jumping back 1 or 2 letters instead of 3, or starting at len(s), one past the last letter.', th: 'ถอยหลังทีละ 1 หรือ 2 ตัวอักษรแทนที่จะเป็น 3 หรือเริ่มที่ len(s) ซึ่งเลยตัวอักษรตัวสุดท้ายไปหนึ่งช่อง' },
    rule: { en: 'Write the index under each letter first. Start at len(s) - 1 and jump back 3 each round until i is below 0.', th: 'เขียนเลขตำแหน่งใต้ตัวอักษรแต่ละตัวก่อน เริ่มที่ len(s) - 1 แล้วถอยหลังทีละ 3 จนกว่า i จะน้อยกว่า 0' },
  },
};
