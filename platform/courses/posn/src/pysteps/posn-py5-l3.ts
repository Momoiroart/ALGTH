// PY5 L3: doubling loops (module 5, nested loops; the content checkpoint of 24 Oct 01:32, built on its recommended picks
// under the Owner's 11:40 rule). Our own programs, fix and write code steps (Show me how partial), and the challenge on
// POSN camp 1 selection test 2569 Q40 (its code, indents drawn by position written as 4 spaces, and its 4 choices as
// printed), recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how"
// plans are in pysteps-keys/posn-py5-l3.json, not here.
import type { PyStepsLesson } from './types.ts';

export const posnPy5L3: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py5-l3', module: 'posn-py-nested', order: 3, time: 25, language: 'python',
  title: { en: 'Doubling loops: Captain Tao\'s fence', th: 'ลูปที่คูณ 2: เสารั้วของกัปตันเต่า' },
  story: {
    en: 'Captain Tao sets fence posts that double their distance each time, and Nana\'s jumps along each fence double too. Doubling loops are short: few rounds, even for big numbers.',
    th: 'กัปตันเต่าปักเสารั้วโดยระยะห่างเพิ่มเป็น 2 เท่าทุกครั้ง และการกระโดดของนานาตามรั้วแต่ละแนวก็เพิ่มเป็น 2 เท่าเช่นกัน ลูปที่คูณ 2 ทุกรอบสั้นมาก แม้ตัวเลขจะใหญ่ก็มีไม่กี่รอบ',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: {
        en: 'Both loops double: i is 1, 2, 4, and in each row j jumps 1, 2, 4, … What shows on the screen? Pick 1, then press \'Check\'. Just guess, this one has no points.',
        th: 'ลูปทั้งสองคูณ 2: i เป็น 1, 2, 4 และในแต่ละแถว j กระโดด 1, 2, 4, … จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ทายได้เลย ข้อนี้ไม่คิดคะแนน',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '3', th: '3' }, note: { en: '3 is the number of rows (1, 2, 4). c goes up in every inner round.', th: '3 คือจำนวนแถว (1, 2, 4) แต่ c เพิ่มในทุกรอบของลูปใน' } },
        { id: 'b', text: { en: '6', th: '6' }, note: { en: 'Row 1 has j = 1; row 2 has 1, 2; row 4 has 1, 2, 4: 1 + 2 + 3 = 6 rounds.', th: 'แถว 1 มี j = 1 แถว 2 มี 1, 2 แถว 4 มี 1, 2, 4: 1 + 2 + 3 = 6 รอบ' } },
        { id: 'c', text: { en: '7', th: '7' }, note: { en: 'That is j going up by 1: row 4 would have 4 rounds. j doubles, so row 4 has 3.', th: 'นั่นคือ j เพิ่มทีละ 1 แถว 4 จะมี 4 รอบ แต่ j คูณ 2 แถว 4 จึงมี 3 รอบ' } },
        { id: 'd', text: { en: '8', th: '8' }, note: { en: '8 is i after the loop. print shows c.', th: '8 คือค่า i หลังลูป แต่ print แสดงค่า c' } },
      ] },
    },
    {
      id: 'jumps', phase: 'learn', program: 'jumps', runner: 'jumps', points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch i in every round. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ ดูค่า i ในทุกรอบ 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Write i in each round: it is multiplied, not added to.',
        th: 'เขียนค่า i ในแต่ละรอบ i ถูกคูณ ไม่ได้ถูกบวก',
        math: [{ en: '1 → 3 → 9 → 27 → 81', th: '1 → 3 → 9 → 27 → 81' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'The loop runs 4 rounds.', th: 'ลูปนี้ทำงาน 4 รอบ' }, note: { en: 'i is 1, 3, 9 and 27 inside the loop.', th: 'ในลูป i เป็น 1, 3, 9 และ 27' } },
        { id: 'b', text: { en: 'i goes up by 3 each round.', th: 'i เพิ่มขึ้นทีละ 3 ทุกรอบ' }, note: { en: 'i = i * 3 multiplies: 1, 3, 9, 27, not 1, 4, 7, 10.', th: 'i = i * 3 คือการคูณ: 1, 3, 9, 27 ไม่ใช่ 1, 4, 7, 10' } },
        { id: 'c', text: { en: 'After the loop, i is 81.', th: 'หลังลูปจบ i เป็น 81' }, note: { en: 'The round with i = 27 prints 27, then i becomes 81, and 81 < 30 is False.', th: 'รอบที่ i = 27 พิมพ์ 27 แล้ว i เป็น 81 และ 81 < 30 เป็น False' } },
        { id: 'd', text: { en: '27 is not printed, because 27 is close to 30.', th: '27 ไม่ถูกพิมพ์ เพราะ 27 ใกล้ 30' }, note: { en: '27 < 30 is True, so the round with 27 runs and prints it.', th: '27 < 30 เป็น True รอบที่ i = 27 จึงทำงานและพิมพ์ 27' } },
      ] },
    },
    {
      id: 'double', phase: 'practise', program: 'double', points: 2,
      prompt: {
        en: 'j doubles each round, and c adds every j. What shows on the screen? Pick 1, then press \'Check\'.',
        th: 'j คูณ 2 ทุกรอบ และ c บวก j ทุกตัว จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Write the values of j that are at most 10, then add them.',
        th: 'เขียนค่า j ที่ไม่เกิน 10 แล้วบวกกัน',
        math: [{ en: 'j = 1, 2, 4, 8, then 16 <= 10 is False', th: 'j = 1, 2, 4, 8 แล้ว 16 <= 10 เป็น False' }],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '4', th: '4' }, note: { en: '4 is the number of rounds. c adds j, not 1.', th: '4 คือจำนวนรอบ แต่ c บวก j ไม่ใช่บวก 1' } },
        { id: 'b', text: { en: '15', th: '15' }, note: { en: '1 + 2 + 4 + 8 = 15.', th: '1 + 2 + 4 + 8 = 15' } },
        { id: 'c', text: { en: '31', th: '31' }, note: { en: 'That adds 16 too. 16 is bigger than 10, so it is not added.', th: 'นั่นคือบวก 16 ด้วย แต่ 16 มากกว่า 10 จึงไม่ถูกบวก' } },
        { id: 'd', text: { en: '55', th: '55' }, note: { en: 'That is 1 + 2 + … + 10, j going up by 1. j doubles.', th: 'นั่นคือ 1 + 2 + … + 10 ที่ j เพิ่มทีละ 1 แต่ j คูณ 2' } },
      ] },
    },
    {
      id: 'grow', phase: 'learn', program: 'grow', runner: 'grow', points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch i and j. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ ดูค่า i และ j 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Write the rows first (i = 1, 4, 16, …), then the j values in each row.',
        th: 'เขียนแถวก่อน (i = 1, 4, 16, …) แล้วค่อยเขียนค่า j ในแต่ละแถว',
        math: [{ en: 'row i: j = 1, 2, 4, … up to i', th: 'แถว i: j = 1, 2, 4, … ไม่เกิน i' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'The inner loop runs i times in row i.', th: 'ลูปในทำงาน i รอบในแถว i' }, note: { en: 'j doubles, so row 4 has 3 rounds (1, 2, 4), not 4.', th: 'j คูณ 2 แถว 4 จึงมี 3 รอบ (1, 2, 4) ไม่ใช่ 4 รอบ' } },
        { id: 'b', text: { en: 'The outer loop runs 3 rounds: i = 1, 4 and 16.', th: 'ลูปนอกทำงาน 3 รอบ: i = 1, 4 และ 16' }, note: { en: 'Then i becomes 64, and 64 < 20 is False.', th: 'แล้ว i เป็น 64 และ 64 < 20 เป็น False' } },
        { id: 'c', text: { en: '64 is the last row.', th: '64 เป็นแถวสุดท้าย' }, note: { en: '64 < 20 is False, so row 64 never runs; 16 is the last row.', th: '64 < 20 เป็น False แถว 64 จึงไม่ทำงาน แถวสุดท้ายคือ 16' } },
        { id: 'd', text: { en: 'Row 16 prints 5 lines.', th: 'แถว 16 พิมพ์ 5 บรรทัด' }, note: { en: 'j is 1, 2, 4, 8 and 16 in that row.', th: 'ในแถวนั้น j เป็น 1, 2, 4, 8 และ 16' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: {
        en: 'One number is missing on line 8 (the ____). Pick the number that makes the screen show 9, then press \'Check\'. If it is not right, you will see what that number really does, and you can try another.',
        th: 'บรรทัด 8 มีตัวเลขหายไป 1 ตัว (ตรง ____) {learner} เลือกตัวเลขที่ทำให้จอขึ้น 9 แล้วกด \'ตรวจคำตอบ\' ถ้ายังไม่ใช่ จะได้เห็นว่าตัวเลขนั้นทำให้เกิดอะไร แล้วลองตัวอื่นได้',
      },
      hint: {
        en: 'For each number, write the rows, then count the doubling jumps in each row.',
        th: 'ลองแต่ละตัวเลข เขียนแถวทั้งหมด แล้วนับการกระโดดแบบคูณ 2 ในแต่ละแถว',
        math: [{ en: 'row i has one round for each of 1, 2, 4, … up to i', th: 'แถว i มีหนึ่งรอบต่อ 1, 2, 4, … ที่ไม่เกิน i' }],
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'two', text: { en: '2', th: '2' }, note: { en: 'Rows 1, 2, 4, 8, 16 have 1, 2, 3, 4, 5 rounds.', th: 'แถว 1, 2, 4, 8, 16 มี 1, 2, 3, 4, 5 รอบ' } },
        { id: 'three', text: { en: '3', th: '3' }, note: { en: 'Rows 1, 3, 9 have 1, 2 and 4 rounds; 27 is past 16.', th: 'แถว 1, 3, 9 มี 1, 2 และ 4 รอบ ส่วน 27 เกิน 16' } },
        { id: 'four', text: { en: '4', th: '4' }, note: { en: 'Rows 1, 4, 16 have 1, 3 and 5 rounds: 1 + 3 + 5 = 9.', th: 'แถว 1, 4, 16 มี 1, 3 และ 5 รอบ: 1 + 3 + 5 = 9' } },
      ] },
    },
    {
      id: 'console', phase: 'practise', program: 'console', points: 3,
      prompt: {
        en: 'Don\'t copy the code. The print sits after the inner loop, so it runs once per row. Work out in your head what shows on the screen, and type only that: one line for each print, no quotes.',
        th: 'ไม่ต้องลอกโค้ด print อยู่หลังลูปใน จึงทำงานหนึ่งครั้งต่อหนึ่งแถว ลองคิดในใจว่าจอจะขึ้นอะไร แล้วพิมพ์ลงช่องเฉพาะสิ่งนั้น print 1 ครั้ง = 1 บรรทัด ไม่ต้องใส่เครื่องหมายคำพูด',
      },
      hint: {
        en: 'The inner loop only doubles j; it stops at the first j that is not below i.',
        th: 'ลูปในแค่คูณ j ด้วย 2 และหยุดที่ j ตัวแรกที่ไม่น้อยกว่า i',
        math: [{ en: 'i = 3, 6, 12, then 24 <= 12 is False', th: 'i = 3, 6, 12 แล้ว 24 <= 12 เป็น False' }],
      },
      ask: { kind: 'console' },
    },
    {
      id: 'fix', phase: 'fix', points: 5,
      prompt: {
        en: 'Captain Tao\'s fence posts stand at 1, 2, 4, 8, … metres: each post is twice as far as the one before. At post i, Nana jumps 1, 2, 4, … metres, each jump twice the last, while the jump is at most i, and the tally counts every jump. Read n (a whole number, at least 1). Count the jumps at every post up to n metres and print the count. In the example we enter 8, so the screen should show 10. Press \'Run\' first, fix the bugs, then press \'Check\'. Careful: there is more than one bug.',
        th: 'เสารั้วของกัปตันเต่าปักไว้ที่ 1, 2, 4, 8, … เมตร เสาแต่ละต้นอยู่ไกลเป็นสองเท่าของต้นก่อนหน้า ที่เสา i นานากระโดด 1, 2, 4, … เมตร แต่ละครั้งไกลเป็นสองเท่าของครั้งก่อน ตราบที่ระยะกระโดดไม่เกิน i และกระดานนับทุกครั้งที่กระโดด รับค่า n (เลขจำนวนเต็ม อย่างน้อย 1) นับการกระโดดที่เสาทุกต้นที่ไม่เกิน n เมตร แล้วพิมพ์จำนวนที่นับได้ ในตัวอย่าง ป้อน 8 จอจึงควรขึ้น 10 {learner} กด \'รัน\' ดูก่อน แก้บั๊กให้ถูก แล้วกด \'ตรวจคำตอบ\' ระวังนะ บั๊กมีมากกว่า 1 ที่',
      },
      hint: {
        en: 'Press \'Run\' with 8: the posts it visits are 1, 3, 5, 7. Which two lines should double instead of add?',
        th: 'กด \'รัน\' ด้วย 8 เสาที่ไปคือ 1, 3, 5, 7 บรรทัดไหนสองบรรทัดที่ควรคูณ 2 แทนการบวก',
        math: [
          { en: 'posts 1, 2, 4, 8 → i = i * 2', th: 'เสา 1, 2, 4, 8 → i = i * 2' },
          { en: 'jumps 1, 2, 4 → j = j * 2', th: 'กระโดด 1, 2, 4 → j = j * 2' },
        ],
      },
      ask: { kind: 'code', mode: 'fix', showHow: 'partial',
        starter: 'n = int(input())\nc = 0\ni = 1\nwhile i <= n:\n    j = 1\n    while j <= i:\n        c = c + 1\n        j = j + 1\n    i = i + 2\nprint(c)\n',
        visibleCases: [{ id: 'case-1', input: ['8'], expected: ['10'] }], skeleton: 'n = int(input())\nc = 0\ni = 1\nwhile i <= n:\n    j = 1\n    while j <= i:\n        c = c + 1\n        # check: Nana\'s jump doubles\n        j = j ___\n    # check: the post doubles too\n    i = i ___\nprint(c)\n', skeletonTh: 'n = int(input())\nc = 0\ni = 1\nwhile i <= n:\n    j = 1\n    while j <= i:\n        c = c + 1\n        # ตรวจดู: ระยะกระโดดของนานาเพิ่มเป็นสองเท่า\n        j = j ___\n    # ตรวจดู: เสาก็เพิ่มเป็นสองเท่าเหมือนกัน\n    i = i ___\nprint(c)\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: {
        en: 'The far fence has posts at 1, 3, 9, 27, … metres: each post is three times as far as the one before. Write a program. Read n (a whole number, at least 1). For every post up to n metres, print how many jumps Nana makes there (jumps of 1, 2, 4, … metres while the jump is at most the post\'s distance), one number per line. In the example we enter 30, so the screen should show 1, 2, 4 and 5. Press \'Run\' to try it, then press \'Check\'.',
        th: 'รั้วไกลมีเสาที่ 1, 3, 9, 27, … เมตร เสาแต่ละต้นอยู่ไกลเป็นสามเท่าของต้นก่อนหน้า {learner} ช่วยเขียนโปรแกรม รับค่า n (เลขจำนวนเต็ม อย่างน้อย 1) สำหรับเสาทุกต้นที่ไม่เกิน n เมตร ให้พิมพ์ว่านานากระโดดที่เสานั้นกี่ครั้ง (กระโดด 1, 2, 4, … เมตร ตราบที่ระยะกระโดดไม่เกินระยะของเสา) บรรทัดละหนึ่งตัว ในตัวอย่าง ป้อน 30 จอควรขึ้น 1, 2, 4 และ 5 กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'One outer round per post. Set the count back to 0 for each post, count the doubling jumps, then print the count after the inner loop.',
        th: 'ลูปนอกวนหนึ่งรอบต่อหนึ่งเสา ตั้งตัวนับกลับเป็น 0 ทุกเสา นับการกระโดดแบบคูณ 2 แล้วพิมพ์ตัวนับหลังลูปใน',
        math: [
          { en: 'posts 1, 3, 9 → i = i * 3', th: 'เสา 1, 3, 9 → i = i * 3' },
          { en: 'one line per post → print after the inner loop', th: 'หนึ่งบรรทัดต่อหนึ่งเสา → print หลังลูปใน' },
        ],
      },
      ask: { kind: 'code', mode: 'write', showHow: 'partial',
        starter: '# 1. Read n (a whole number, at least 1)\n\n# 2. For i = 1, 3, 9, 27, ... while i <= n: count the jumps j = 1, 2, 4, ... with j <= i\n\n# 3. Print that count once for every i\n',
        visibleCases: [{ id: 'case-1', input: ['30'], expected: ['1', '2', '4', '5'] }], skeleton: '# 1. Read n\nn = int(input())\ni = 1\n# 2. One outer round per post: i = 1, 3, 9, ...\nwhile i <= n:\n    c = ___\n    j = 1\n    while j <= i:\n        c = c + 1\n        j = j ___\n    # 3. One line per post\n    print(___)\n    i = i ___\n', skeletonTh: '# 1. รับค่า n\nn = int(input())\ni = 1\n# 2. ลูปนอกวนหนึ่งรอบต่อหนึ่งเสา: i = 1, 3, 9, ...\nwhile i <= n:\n    c = ___\n    j = 1\n    while j <= i:\n        c = c + 1\n        j = j ___\n    # 3. หนึ่งบรรทัดต่อหนึ่งเสา\n    print(___)\n    i = i ___\n' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2569, question 40: the code and the 4 choices as printed (indents drawn by position, written as 4 spaces per level).', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 40: โค้ดและตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ (การย่อหน้าในข้อสอบวาดตามตำแหน่ง จึงเขียนเป็น 4 ช่องว่างต่อหนึ่งชั้น)' },
      prompt: {
        en: 'Challenge from a real POSN paper! i is multiplied by 4 each row, and in each row j doubles while c adds every j. What shows on the screen? Pick 1 card, then press \'Check\'. Stuck? Open \'Hint 1\' below.',
        th: 'โจทย์ท้าทายจากข้อสอบ สอวน. จริง! i คูณ 4 ทุกแถว และในแต่ละแถว j คูณ 2 ขณะที่ c บวก j ทุกตัว จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '166', th: '166' }, note: { en: 'The rows i = 1, 4, 16, 64 add 1, 7, 31 and 127: 1 + 7 + 31 + 127 = 166.', th: 'แถว i = 1, 4, 16, 64 บวก 1, 7, 31 และ 127: 1 + 7 + 31 + 127 = 166' } },
        { id: 'b', text: { en: '677', th: '677' }, note: { en: 'Too big: there are 4 rows, and the biggest, i = 64, adds only 1 + 2 + … + 64 = 127. 4 × 127 is less than 677.', th: 'มากเกินไป มีแค่ 4 แถว และแถวที่ใหญ่ที่สุด i = 64 บวกแค่ 1 + 2 + … + 64 = 127 และ 4 × 127 ยังน้อยกว่า 677' } },
        { id: 'c', text: { en: '4096', th: '4096' }, note: { en: '4096 is 64 × 64, as if row 64 added 64 sixty-four times. j doubles, so row 64 has only 7 rounds.', th: '4096 คือ 64 × 64 เหมือนแถว 64 บวก 64 ถึง 64 ครั้ง แต่ j คูณ 2 แถว 64 จึงมีแค่ 7 รอบ' } },
        { id: 'd', text: { en: '4099', th: '4099' }, note: { en: 'Too big: row 64, the biggest, adds only 127, and the other 3 rows add less.', th: 'มากเกินไป แถว 64 ซึ่งใหญ่ที่สุดบวกแค่ 127 และอีก 3 แถวบวกน้อยกว่านั้น' } },
      ] },
    },
  ],
  hints: [
    { en: 'Write the rows: i = 1, 4, 16, 64, then 256 < 199 is False. In row i, add the doubling j values up to i.', th: 'เขียนแถว: i = 1, 4, 16, 64 แล้ว 256 < 199 เป็น False ในแถว i ให้บวกค่า j ที่คูณ 2 ไปเรื่อย ๆ จนไม่เกิน i',
      math: [{ en: '1 + 2 + 4 + … + 2ᵏ = 2ᵏ⁺¹ − 1', th: '1 + 2 + 4 + … + 2ᵏ = 2ᵏ⁺¹ − 1' }] },
    { en: 'Row by row:', th: 'คิดทีละแถว:',
      math: [
        { en: 'i = 1: c = 1', th: 'i = 1: c = 1' },
        { en: 'i = 4: c = 1 + (1 + 2 + 4) = 8', th: 'i = 4: c = 1 + (1 + 2 + 4) = 8' },
        { en: 'i = 16: c = 8 + (1 + 2 + 4 + 8 + 16) = 39', th: 'i = 16: c = 8 + (1 + 2 + 4 + 8 + 16) = 39' },
        { en: 'i = 64: c = 39 + (1 + 2 + … + 64) = 39 + 127 = 166', th: 'i = 64: c = 39 + (1 + 2 + … + 64) = 39 + 127 = 166' },
        { en: 'i = 256: 256 < 199 is False → print(c) shows 166. Answer: A (ก)', th: 'i = 256: 256 < 199 เป็น False → จอขึ้น 166 (ข้อ ก)' },
      ] },
  ],
  recap: {
    en: 'A loop variable can be multiplied each round: 1, 2, 4, 8, … Such a loop has few rounds, even for a big limit. An inner doubling loop with j <= i runs once for every power of 2 up to i, not i times. Adding the doubling values gives one less than the next power of 2: 1 + 2 + 4 + 8 = 15. When both loops multiply, write the rows first, then each row\'s values.',
    th: 'ตัวแปรของลูปถูกคูณได้ทุกรอบ: 1, 2, 4, 8, … ลูปแบบนี้มีไม่กี่รอบ แม้ขีดจำกัดจะใหญ่ ลูปในที่คูณ 2 และใช้ j <= i จะทำงานหนึ่งรอบต่อกำลังของ 2 ทุกตัวที่ไม่เกิน i ไม่ใช่ i รอบ ผลบวกของค่าที่คูณ 2 ไปเรื่อย ๆ จะน้อยกว่ากำลังของ 2 ตัวถัดไปอยู่ 1: 1 + 2 + 4 + 8 = 15 ถ้าทั้งสองลูปใช้การคูณ ให้เขียนแถวก่อน แล้วค่อยเขียนค่าในแต่ละแถว',
  },
  notePrompt: { en: 'How do you count the rounds of a loop that doubles?', th: 'นับจำนวนรอบของลูปที่คูณ 2 ทุกรอบอย่างไร' },
  trap: {
    line: 7, code: '        j = j * 2', habit: null,
    trap: { en: 'Treating the inner loop as if it ran i times and added every number up to i.', th: 'คิดว่าลูปในทำงาน i รอบ และบวกเลขทุกตัวจนถึง i' },
    rule: { en: 'j doubles, so row i adds only 1, 2, 4, … up to i. Write the rows first, then add each row\'s doubling values.', th: 'j คูณ 2 แถว i จึงบวกแค่ 1, 2, 4, … ที่ไม่เกิน i ให้เขียนแถวก่อน แล้วบวกค่าที่คูณ 2 ของแต่ละแถว' },
  },
};
