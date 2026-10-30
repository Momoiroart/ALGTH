// PY5 L5: reset the inner counter (module 5, nested loops; the content checkpoint of 24 Oct 01:32, built on its
// recommended picks under the Owner's 11:40 rule). Our own programs, fix and write code steps (Show me how partial), and
// two POSN camp 1 selection test 2569 items: Q46 (programs ก, ข and ค as printed; ง is the same as ก character for
// character) and the challenge on Q51 (its code with one line added to read N, and its 4 choices as printed), recorded
// with CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/posn-py5-l5.json, not here.
import type { PyStepsLesson } from './types.ts';

export const posnPy5L5: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py5-l5', module: 'posn-py-nested', order: 5, time: 25, language: 'python',
  title: { en: 'Reset the inner counter: Pong\'s counter', th: 'ตั้งตัวนับกลับ: ตัวนับของป๋อง' },
  story: {
    en: 'Pong forgets to rewind his counter. After the first row it is stuck at the end, so every later row is skipped. Nana finds the line that must sit inside the outer loop.',
    th: 'ป๋องลืมหมุนตัวนับกลับไปที่จุดเริ่ม หลังแถวแรก ตัวนับค้างอยู่ที่ปลาย ทุกแถวต่อจากนั้นจึงถูกข้ามไป นานาหาบรรทัดที่ต้องอยู่ข้างในลูปนอก',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: {
        en: 'Pong starts his counter j once, before both loops. How many times does count go up? Pick 1, then press \'Check\'. Just guess, this one has no points.',
        th: 'ป๋องตั้งตัวนับ j ครั้งเดียว ก่อนลูปทั้งสองชั้น count จะเพิ่มกี่ครั้ง {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ทายได้เลย ข้อนี้ไม่คิดคะแนน',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '1', th: '1' }, note: { en: 'count goes up once per burrow, not once per row: row 1 alone adds 3.', th: 'count เพิ่มหนึ่งครั้งต่อโพรง ไม่ใช่ต่อแถว แค่แถวที่ 1 ก็เพิ่ม 3 แล้ว' } },
        { id: 'b', text: { en: '3', th: '3' }, note: { en: 'Row 1 counts 3 burrows and leaves j at 4. Nothing sets j back, so rows 2 and 3 skip the inner loop.', th: 'แถวที่ 1 นับ 3 โพรง แล้ว j ค้างอยู่ที่ 4 ไม่มีบรรทัดไหนตั้ง j กลับ แถวที่ 2 และ 3 จึงข้ามลูปใน' } },
        { id: 'c', text: { en: '6', th: '6' }, note: { en: 'Row 2 does not count anything: row 1 left j at 4, so the inner test is False from the start.', th: 'แถวที่ 2 ไม่ได้นับอะไรเลย เพราะแถวที่ 1 ทิ้ง j ไว้ที่ 4 เงื่อนไขของลูปในจึงเป็น False ตั้งแต่ต้น' } },
        { id: 'd', text: { en: '9', th: '9' }, note: { en: '3 rows × 3 burrows needs j = 1 inside the outer loop, just above the inner loop. Here it runs once.', th: '3 แถว × 3 โพรง ต้องมี j = 1 อยู่ในลูปนอก ก่อนลูปใน แต่ในโปรแกรมนี้บรรทัดนั้นทำแค่ครั้งเดียว' } },
      ] },
    },
    {
      id: 'stuck', phase: 'learn', program: 'stuck', runner: 'stuck', points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch j at the start of every row. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ ดูค่า j ตอนเริ่มทุกแถว 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Follow j. What is j when row 1 ends? Does any line set it back?',
        th: 'ตามดูค่า j เมื่อจบแถวที่ 1 j มีค่าเท่าไร มีบรรทัดไหนตั้งค่า j กลับไหม',
        math: [{ en: 'after row 1: j = 4; 4 <= 3 → False', th: 'หลังแถวที่ 1: j = 4; 4 <= 3 → False' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'The outer loop runs once.', th: 'ลูปนอกทำงานรอบเดียว' }, note: { en: 'It runs 3 rounds (i = 1, 2, 3); only the inner loop is skipped in rows 2 and 3.', th: 'ลูปนอกทำ 3 รอบ (i = 1, 2, 3) แค่ลูปในถูกข้ามในแถวที่ 2 และ 3' } },
        { id: 'b', text: { en: 'Each outer round prints 3 lines.', th: 'ลูปนอกแต่ละรอบพิมพ์ 3 บรรทัด' }, note: { en: 'Only row 1 prints; rows 2 and 3 print nothing.', th: 'มีแค่แถวที่ 1 ที่พิมพ์ แถวที่ 2 และ 3 ไม่พิมพ์อะไร' } },
        { id: 'c', text: { en: 'Only the first outer round prints pairs.', th: 'มีแค่รอบแรกของลูปนอกที่พิมพ์คู่ออกมา' }, note: { en: 'Every pair on the screen has i = 1.', th: 'ทุกคู่บนจอมี i = 1' } },
        { id: 'd', text: { en: 'j is still 4 when i is 2.', th: 'j ยังเป็น 4 ตอนที่ i เป็น 2' }, note: { en: 'Row 1 ends with j = 4, and nothing sets it back.', th: 'แถวที่ 1 จบด้วย j = 4 และไม่มีบรรทัดไหนตั้งค่ากลับ' } },
      ] },
    },
    {
      id: 'reset', phase: 'practise', program: 'reset', points: 2,
      prompt: {
        en: 'Now j = 1 sits inside the outer loop, and s adds the burrow number j. What shows on the screen? Pick 1, then press \'Check\'.',
        th: 'คราวนี้ j = 1 อยู่ในลูปนอก และ s บวกเลขโพรง j จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'j = 1 runs at the start of every row, so every row adds the same burrow numbers.',
        th: 'j = 1 ทำงานตอนเริ่มทุกแถว ทุกแถวจึงบวกเลขโพรงชุดเดียวกัน',
        math: [{ en: 'one row adds 1 + 2 + 3', th: 'หนึ่งแถวบวก 1 + 2 + 3' }],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '3', th: '3' }, note: { en: '3 is the last j added in a row. s keeps every value.', th: '3 คือ j ตัวสุดท้ายที่บวกในแต่ละแถว แต่ s เก็บทุกค่าไว้' } },
        { id: 'b', text: { en: '6', th: '6' }, note: { en: 'That is one row only, as when j = 1 sits above both loops. Here j starts again in every row.', th: 'นั่นคือแถวเดียว เหมือนตอนที่ j = 1 อยู่ก่อนลูปทั้งสองชั้น แต่ในโปรแกรมนี้ j เริ่มใหม่ทุกแถว' } },
        { id: 'c', text: { en: '9', th: '9' }, note: { en: '9 is the number of inner rounds. s adds j, not 1.', th: '9 คือจำนวนรอบของลูปใน แต่ s บวก j ไม่ใช่บวก 1' } },
        { id: 'd', text: { en: '18', th: '18' }, note: { en: 'Each of the 3 rows adds 1 + 2 + 3 = 6: 6 + 6 + 6 = 18.', th: '3 แถว แต่ละแถวบวก 1 + 2 + 3 = 6: 6 + 6 + 6 = 18' } },
      ] },
    },
    {
      id: 'zero', phase: 'learn', program: 'zero', runner: 'zero', points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch i and j. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ ดูค่า i และ j 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Both counters start at 0 and stop before 3. Which rows run the inner loop?',
        th: 'ตัวนับทั้งสองเริ่มที่ 0 และหยุดก่อน 3 แถวไหนบ้างที่ได้ทำลูปใน',
        math: [{ en: 'row i = 0: j = 0, 1, 2; then j = 3 and 3 < 3 → False', th: 'แถว i = 0: j = 0, 1, 2; จากนั้น j = 3 และ 3 < 3 → False' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'It prints 0 2, 1 1 and 2 0.', th: 'พิมพ์ 0 2, 1 1 และ 2 0' }, note: { en: 'That needs j = 0 inside the outer loop. Here only 0 2 prints.', th: 'ต้องมี j = 0 อยู่ในลูปนอกถึงจะได้แบบนั้น โปรแกรมนี้พิมพ์แค่ 0 2' } },
        { id: 'b', text: { en: 'After row i = 0, j stays 3.', th: 'หลังแถว i = 0 j ค้างอยู่ที่ 3' }, note: { en: 'j is never set back, so rows i = 1 and 2 skip the inner loop.', th: 'ไม่มีการตั้ง j กลับ แถว i = 1 และ 2 จึงข้ามลูปใน' } },
        { id: 'c', text: { en: 'The if is checked 3 times.', th: 'if ถูกตรวจ 3 ครั้ง' }, note: { en: 'Only row i = 0 runs the inner loop, 3 rounds.', th: 'มีแค่แถว i = 0 ที่ทำลูปใน 3 รอบ' } },
        { id: 'd', text: { en: 'i stops at 0.', th: 'i หยุดที่ 0' }, note: { en: 'The outer loop still runs i = 0, 1, 2; only the inner loop is skipped.', th: 'ลูปนอกยังทำ i = 0, 1, 2 ครบ แค่ลูปในถูกข้าม' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: {
        en: 'The start of the inner counter is missing on line 4 (the ____). Pick the start that makes the screen show 6, then press \'Check\'. If it is not right, you will see what that start really does, and you can try another.',
        th: 'บรรทัด 4 ไม่มีค่าเริ่มต้นของตัวนับในลูปใน (ตรง ____) {learner} เลือกค่าเริ่มต้นที่ทำให้จอขึ้น 6 แล้วกด \'ตรวจคำตอบ\' ถ้ายังไม่ใช่ จะได้เห็นว่าค่าเริ่มต้นนั้นทำให้เกิดอะไร แล้วลองค่าอื่นได้',
      },
      hint: {
        en: 'For each start, count the rounds in each row: j goes from the start up to i.',
        th: 'ลองทีละค่าเริ่มต้น นับรอบในแต่ละแถว j วิ่งจากค่าเริ่มต้นขึ้นไปถึง i',
        math: [{ en: 'rounds in row i = i − start + 1', th: 'จำนวนรอบในแถว i = i − ค่าเริ่มต้น + 1' }],
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'one', text: { en: '1', th: '1' }, note: { en: 'Row i has i rounds: 1 + 2 + 3.', th: 'แถว i มี i รอบ: 1 + 2 + 3' } },
        { id: 'i', text: { en: 'i', th: 'i' }, note: { en: 'Each row starts at its own end: 1 round per row.', th: 'แต่ละแถวเริ่มที่ปลายของแถวนั้นเอง ได้แถวละ 1 รอบ' } },
        { id: 'zero', text: { en: '0', th: '0' }, note: { en: 'j = 0 adds one round to every row: 2 + 3 + 4.', th: 'j = 0 ทำให้ทุกแถวมีรอบเพิ่มอีก 1 รอบ: 2 + 3 + 4' } },
      ] },
    },
    {
      id: 'q46', phase: 'practise', points: 2,
      source: { en: 'POSN camp 1 selection test 2569, question 46: three of the four programs as printed (the fourth is the same as the first).', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 46: โปรแกรม 3 ใน 4 โปรแกรมตามที่พิมพ์ในข้อสอบ (โปรแกรมที่สี่เหมือนโปรแกรมแรกทุกตัวอักษร)' },
      prompt: {
        en: 'From a real POSN paper! Which program shows the sum of (i + 2 × j) for every i from 1 to 10 and every j from 10 to 50? Pick 1 program, then press \'Check\'.',
        th: 'จากข้อสอบ สอวน. จริง! โปรแกรมไหนแสดงผลบวกของ (i + 2 × j) สำหรับทุก i ตั้งแต่ 1 ถึง 10 และทุก j ตั้งแต่ 10 ถึง 50 {learner} เลือก 1 โปรแกรม แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Check two things in each program: does ans keep what it had, and which values of j are added?',
        th: 'ตรวจสองอย่างในแต่ละโปรแกรม: ans เก็บค่าเดิมไว้ไหม และค่า j ที่ถูกบวกคือค่าไหนบ้าง',
        math: [{ en: 'j = j + 1 before the add → the j used is one more than the j checked', th: 'j = j + 1 ก่อนบวก → j ที่ใช้มากกว่า j ที่ตรวจอยู่ 1' }],
      },
      ask: { kind: 'choice', mode: 'program', options: [
        { id: 'a', text: { en: 'Program A', th: 'โปรแกรม ก' }, code: 'ans=0\ni = 1\nwhile i <= 10:\n     j = 10\n     while j<=50:\n           ans = ans + i +2*j\n           j = j+1\n     i = i+1\nprint(ans)', note: { en: 'ans keeps growing, j = 10 starts again in every row, and j is used before it goes up: j = 10 to 50.', th: 'ans เพิ่มขึ้นเรื่อย ๆ j = 10 เริ่มใหม่ทุกแถว และใช้ j ก่อนเพิ่มค่า: j = 10 ถึง 50' } },
        { id: 'b', text: { en: 'Program B', th: 'โปรแกรม ข' }, code: 'ans=0\ni = 1\nwhile i <= 10:\n     j = 10\n     while j<=50:\n           ans = i +2*j\n           j = j+1\n     i = i+1\nprint(ans)', note: { en: 'ans = i +2*j replaces ans every round instead of adding, so only the last value, 10 + 2 × 50, is left.', th: 'ans = i +2*j แทนค่า ans ใหม่ทุกรอบแทนที่จะบวกเพิ่ม จึงเหลือแค่ค่าสุดท้ายคือ 10 + 2 × 50' } },
        { id: 'c', text: { en: 'Program C', th: 'โปรแกรม ค' }, code: 'ans=0\ni = 1\nwhile i <= 10:\n     j = 10\n     while j<=50:\n           j = j+1\n           ans = ans + i +2*j\n     i = i+1\nprint(ans)', note: { en: 'j goes up before it is added, so the j used runs 11 to 51, not 10 to 50.', th: 'j เพิ่มก่อนถูกบวก j ที่ใช้จึงเป็น 11 ถึง 51 ไม่ใช่ 10 ถึง 50' } },
      ] },
    },
    {
      id: 'fix', phase: 'fix', points: 5,
      prompt: {
        en: 'Nana\'s burrow total: for every row i from 1 to n and every burrow j from 1 to n, add i × j to s, then print s. Read n (a whole number, at least 1). In the example we enter 3, so the screen should show 36. Press \'Run\' first, fix the bugs, then press \'Check\'. Careful: there is more than one bug.',
        th: 'ผลรวมของนานา: สำหรับทุกแถว i ตั้งแต่ 1 ถึง n และทุกโพรง j ตั้งแต่ 1 ถึง n ให้บวก i × j เข้าไปใน s แล้วพิมพ์ s รับค่า n (เลขจำนวนเต็ม อย่างน้อย 1) ในตัวอย่าง ป้อน 3 จอจึงควรขึ้น 36 {learner} กด \'รัน\' ดูก่อน แก้บั๊กให้ถูก แล้วกด \'ตรวจคำตอบ\' ระวังนะ บั๊กมีมากกว่า 1 ที่',
      },
      hint: {
        en: 'Press \'Run\' with 3: the board shows 0, not 36. Which value must start again in every row, and which must keep growing to the very end?',
        th: 'กด \'รัน\' ด้วย 3 กระดานขึ้น 0 ไม่ใช่ 36 ค่าไหนต้องเริ่มใหม่ทุกแถว และค่าไหนต้องเพิ่มต่อไปจนจบ',
        math: [
          { en: 'j: back to 1 in every row → inside the outer loop', th: 'j: กลับไปเป็น 1 ทุกแถว → อยู่ในลูปนอก' },
          { en: 's: one total for all rows → above both loops', th: 's: ผลรวมเดียวของทุกแถว → อยู่ก่อนลูปทั้งสองชั้น' },
        ],
      },
      ask: { kind: 'code', mode: 'fix', showHow: 'partial',
        starter: 'n = int(input())\nj = 1\ni = 1\nwhile i <= n:\n    s = 0\n    while j <= n:\n        s = s + i * j\n        j = j + 1\n    i = i + 1\nprint(s)\n',
        visibleCases: [{ id: 'case-1', input: ['3'], expected: ['36'] }], skeleton: 'n = int(input())\n# check: which value must keep growing through every round?\n___\ni = 1\nwhile i <= n:\n    # check: which value must start again in every row?\n    ___\n    while j <= n:\n        s = s + i * j\n        j = j + 1\n    i = i + 1\nprint(s)\n', skeletonTh: 'n = int(input())\n# ตรวจดู: ค่าไหนต้องเพิ่มต่อไปเรื่อย ๆ ตลอดทุกรอบ\n___\ni = 1\nwhile i <= n:\n    # ตรวจดู: ค่าไหนต้องเริ่มใหม่ในทุกแถว\n    ___\n    while j <= n:\n        s = s + i * j\n        j = j + 1\n    i = i + 1\nprint(s)\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: {
        en: 'Captain Tao has seed bags of 2 seeds and of 3 seeds, at most five of each kind. Write a program. Read N (a whole number, at least 1). For every i and j from 0 to 5, when 2 × i + 3 × j == N, print i and j on one line (i bags of 2, j bags of 3), i from small to big. If no pair works, print NO. In the example we enter 6, so the screen should show 0 2 and then 3 0. Press \'Run\' to try it, then press \'Check\'.',
        th: 'กัปตันเต่ามีถุงเมล็ดพันธุ์ถุงละ 2 เมล็ดและถุงละ 3 เมล็ด มีไม่เกินห้าถุงต่อชนิด {learner} ช่วยเขียนโปรแกรม รับค่า N (เลขจำนวนเต็ม อย่างน้อย 1) สำหรับทุก i และ j ตั้งแต่ 0 ถึง 5 เมื่อ 2 × i + 3 × j == N ให้พิมพ์ i และ j ในบรรทัดเดียวกัน (ถุงละ 2 จำนวน i ถุง ถุงละ 3 จำนวน j ถุง) เรียง i จากน้อยไปมาก ถ้าไม่มีคู่ไหนได้ ให้พิมพ์ NO ในตัวอย่าง ป้อน 6 จอควรขึ้น 0 2 แล้วตามด้วย 3 0 กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Two loops try every pair. found remembers that a pair was printed: False before the loops, True when a pair prints. After both loops, print NO if found is still False.',
        th: 'ลูปสองชั้นลองทุกคู่ found จำว่ามีคู่ที่พิมพ์ไปแล้วหรือยัง: เป็น False ก่อนลูป และเป็น True เมื่อพิมพ์คู่ออกไป หลังจบทั้งสองลูป ถ้า found ยังเป็น False ให้พิมพ์ NO',
        math: [{ en: 'j starts again at 0 for every i → j = 0 inside the outer loop', th: 'j เริ่มใหม่ที่ 0 ทุกครั้งที่ i เปลี่ยน → j = 0 อยู่ในลูปนอก' }],
      },
      ask: { kind: 'code', mode: 'write', showHow: 'partial',
        starter: '# 1. Read N (a whole number)\n\n# 2. For every i and j from 0 to 5: when 2 * i + 3 * j == N, print i and j\n\n# 3. If no pair was printed, print NO\n',
        visibleCases: [{ id: 'case-1', input: ['6'], expected: ['0 2', '3 0'] }], skeleton: '# 1. Read N\nN = int(input())\nfound = ___\ni = 0\nwhile i <= 5:\n    # 2. j starts again for every i\n    j = ___\n    while j <= 5:\n        if 2 * i + 3 * j == N:\n            print(i, j)\n            found = ___\n        j = j + 1\n    i = i + 1\n# 3. After both loops\nif found == False:\n    print(___)\n', skeletonTh: '# 1. รับค่า N\nN = int(input())\nfound = ___\ni = 0\nwhile i <= 5:\n    # 2. j เริ่มใหม่ทุกครั้งที่ i เปลี่ยน\n    j = ___\n    while j <= 5:\n        if 2 * i + 3 * j == N:\n            print(i, j)\n            found = ___\n        j = j + 1\n    i = i + 1\n# 3. หลังจบทั้งสองลูป\nif found == False:\n    print(___)\n' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2569, question 51: the code as printed, with one line added at the top to read N, and the 4 choices as printed.', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 51: โค้ดตามที่พิมพ์ในข้อสอบ เพิ่มบรรทัดแรก 1 บรรทัดเพื่อรับค่า N และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ' },
      prompt: {
        en: 'Challenge from a real POSN paper! Try each card as N. Which N makes the program print YES? Pick 1 card, then press \'Check\'. Stuck? Open \'Hint 1\' below.',
        th: 'โจทย์ท้าทายจากข้อสอบ สอวน. จริง! ลองแต่ละข้อเป็นค่า N ค่า N ข้อไหนทำให้โปรแกรมพิมพ์ YES {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย',
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'v1776', text: { en: '1776', th: '1776' }, note: { en: 'Only row i = 0 runs the inner loop, so the test is N == 222 × j for j = 0 to 19, and 1776 = 222 × 8.', th: 'มีแค่แถว i = 0 ที่ทำลูปใน เงื่อนไขจึงเป็น N == 222 × j สำหรับ j = 0 ถึง 19 และ 1776 = 222 × 8' } },
        { id: 'v1976', text: { en: '1976', th: '1976' }, note: { en: '1976 is not a multiple of 222 (222 × 9 is already 1998), and only row i = 0 runs the inner loop.', th: '1976 ไม่ใช่พหุคูณของ 222 (222 × 9 ก็เป็น 1998 แล้ว) และมีแค่แถว i = 0 ที่ทำลูปใน' } },
        { id: 'v1984', text: { en: '1984', th: '1984' }, note: { en: '1984 is not a multiple of 222. Rows i = 1 and up never run the inner loop, so no 22s are ever added.', th: '1984 ไม่ใช่พหุคูณของ 222 และแถว i = 1 ขึ้นไปไม่เคยทำลูปใน จึงไม่มีการบวก 22 เพิ่ม' } },
        { id: 'v2444', text: { en: '2444', th: '2444' }, note: { en: '2444 = 222 × 11 + 2, not 222 × j.', th: '2444 = 222 × 11 + 2 ไม่ใช่ 222 × j' } },
      ] },
    },
  ],
  hints: [
    { en: 'Find the line that starts j. Does it run again when i changes? Then work out which rows run the inner loop.', th: 'หาบรรทัดที่ตั้งค่าเริ่มต้นของ j บรรทัดนั้นทำงานอีกครั้งตอน i เปลี่ยนไหม แล้วหาว่าแถวไหนบ้างที่ได้ทำลูปใน',
      math: [{ en: 'row i = 0: 22 × 0 + 222 × j = 222 × j', th: 'แถว i = 0: 22 × 0 + 222 × j = 222 × j' }] },
    { en: 'Step by step:', th: 'คิดทีละขั้น:',
      math: [
        { en: 'j = 0 runs once, before both loops', th: 'j = 0 ทำงานครั้งเดียวก่อนลูปทั้งสองชั้น' },
        { en: 'row i = 0: j = 0 … 19, the test is N == 222 × j', th: 'แถว i = 0 เท่านั้นที่ตรวจ N == 222 × j' },
        { en: 'then j = 20, so rows i = 1 … 19 skip the inner loop', th: 'จากนั้น j = 20 แถว i = 1 … 19 จึงข้ามลูปใน' },
        { en: '1776 = 222 × 8 → YES; 1976, 1984 and 2444 are not 222 × j → NO. Answer: A (ก)', th: '1776 = 222 × 8 (ข้อ ก)' },
      ] },
  ],
  recap: {
    en: 'Where a line sits decides how often it runs. The line that starts the inner counter belongs inside the outer loop, just above the inner loop, so every row starts again. Leave it above both loops and only the first row runs the inner loop: the outer loop still turns, but every later row is skipped. A total for the whole grid starts once, above both loops. To check whether anything passed, set a flag to False before the loops, set it to True inside, and read it after.',
    th: 'ตำแหน่งของบรรทัดเป็นตัวกำหนดว่าบรรทัดนั้นทำงานบ่อยแค่ไหน บรรทัดที่ตั้งค่าเริ่มต้นของตัวนับลูปในต้องอยู่ในลูปนอก ก่อนลูปใน ทุกแถวจึงเริ่มใหม่ ถ้าวางไว้ก่อนลูปทั้งสองชั้น จะมีแค่แถวแรกที่ทำลูปใน ลูปนอกยังหมุนต่อ แต่แถวต่อจากนั้นถูกข้ามทั้งหมด ผลรวมของทั้งตารางเริ่มครั้งเดียวก่อนลูปทั้งสองชั้น ถ้าจะดูว่ามีอะไรผ่านเงื่อนไขไหม ให้ตั้งตัวแปรบอกสถานะเป็น False ก่อนลูป ตั้งเป็น True ข้างในลูป แล้วอ่านค่าหลังลูป',
  },
  notePrompt: { en: 'How do you check that the inner counter starts again in every row?', th: 'ตรวจอย่างไรว่าตัวนับของลูปในเริ่มใหม่ทุกแถว' },
  trap: {
    line: 3, code: 'j = 0', habit: null,
    trap: { en: 'Thinking that every row tries j = 0 to 19, when j = 0 runs only once.', th: 'คิดว่าทุกแถวลอง j = 0 ถึง 19 แต่ j = 0 ทำงานแค่ครั้งเดียว' },
    rule: { en: 'Find where the inner counter starts. Above both loops means only the first row runs the inner loop.', th: 'หาว่าตัวนับของลูปในเริ่มที่ไหน ถ้าอยู่ก่อนลูปทั้งสองชั้น จะมีแค่แถวแรกที่ทำลูปใน' },
  },
};
