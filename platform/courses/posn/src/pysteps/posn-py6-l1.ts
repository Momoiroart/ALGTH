// PY6 L1: cells and indexes (module 6, lists; my 24 Oct 15:54 START, built on its recommendation under the Owner's 11:40
// rule). Our own programs, fix and write code steps (Show me how full: lists are new), and the challenge on POSN camp 1
// selection test 2569 Q38 (its code, spacing as printed, and its 4 choices as printed), recorded with CPython
// (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/posn-py6-l1.json, not here.
import type { PyStepsLesson } from './types.ts';

export const posnPy6L1: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py6-l1', module: 'posn-py-lists', order: 1, time: 25, language: 'python',
  title: { en: 'The jar shelf: cells and indexes', th: 'ชั้นวางโหล: ช่องและเลขตำแหน่ง' },
  story: {
    en: 'Nana keeps her seeds in a row of jars on one long shelf. Each jar has a number painted under it, and the first jar is number 0. Pong reads the jars one by one and adds up the seeds.',
    th: 'นานาเก็บเมล็ดพันธุ์ไว้ในโหลที่เรียงกันบนชั้นยาวชั้นเดียว ใต้โหลแต่ละใบมีเลขเขียนไว้ และโหลใบแรกคือเลข 0 ป๋องอ่านโหลทีละใบแล้วรวมจำนวนเมล็ด',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: {
        en: 'A list keeps several values in a row of cells, and a[2] reads one cell. What shows on the screen? Pick 1, then press \'Check\'. Just guess, this one has no points.',
        th: 'ลิสต์เก็บค่าหลายค่าไว้ในช่องที่เรียงกัน และ a[2] อ่านค่าจากช่องหนึ่งช่อง จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ทายได้เลย ข้อนี้ไม่คิดคะแนน',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '4', th: '4' }, note: { en: '4 sits in the first cell, a[0]. The number in the brackets says which cell.', th: '4 อยู่ในช่องแรก a[0] เลขในวงเล็บบอกว่าเป็นช่องไหน' } },
        { id: 'b', text: { en: '7', th: '7' }, note: { en: '7 is the second value. Counting from 0, the second cell is a[1].', th: '7 คือค่าตัวที่สอง ถ้านับจาก 0 ช่องที่สองคือ a[1]' } },
        { id: 'c', text: { en: '1', th: '1' }, note: { en: 'Indexes start at 0: a[0] is 4, a[1] is 7, a[2] is 1.', th: 'เลขตำแหน่งเริ่มที่ 0: a[0] คือ 4, a[1] คือ 7, a[2] คือ 1' } },
        { id: 'd', text: { en: '9', th: '9' }, note: { en: '9 is the last cell, a[3]: a list of 4 cells has indexes 0 to 3.', th: '9 อยู่ในช่องสุดท้าย a[3] ลิสต์ 4 ช่องมีเลขตำแหน่ง 0 ถึง 3' } },
      ] },
    },
    {
      id: 'cells', phase: 'learn', program: 'cells', runner: 'cells', points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch i and the cell a[i] it reads. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ ดูค่า i และช่อง a[i] ที่ถูกอ่าน 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Write i under each cell: 0, 1, 2. When does i < len(a) become False?',
        th: 'เขียนค่า i ใต้แต่ละช่อง: 0, 1, 2 แล้วดูว่า i < len(a) เป็น False เมื่อไร',
        math: [{ en: 'len(a) = number of cells; indexes 0 … len(a) − 1', th: 'len(a) = จำนวนช่อง เลขตำแหน่ง 0 … len(a) − 1' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'len(a) is 3, so i takes 0, 1 and 2 inside the loop.', th: 'len(a) เป็น 3 ในลูป i จึงมีค่า 0, 1 และ 2' }, note: { en: 'The test i < 3 is True for 0, 1 and 2.', th: 'เงื่อนไข i < 3 เป็น True เมื่อ i เป็น 0, 1 และ 2' } },
        { id: 'b', text: { en: 'The last round reads a[3].', th: 'รอบสุดท้ายอ่าน a[3]' }, note: { en: 'When i reaches 3, 3 < 3 is False, so the loop stops before reading. A list of 3 cells has no a[3].', th: 'เมื่อ i ถึง 3 เงื่อนไข 3 < 3 เป็น False ลูปจึงหยุดก่อนอ่าน ลิสต์ 3 ช่องไม่มี a[3]' } },
        { id: 'c', text: { en: 'Each round, s gains the value in cell a[i].', th: 'ในแต่ละรอบ s เพิ่มขึ้นเท่ากับค่าในช่อง a[i]' }, note: { en: 's = s + a[i] adds the cell\'s value, not its index.', th: 's = s + a[i] บวกค่าในช่อง ไม่ได้บวกเลขตำแหน่ง' } },
        { id: 'd', text: { en: 'Reading a[i] takes the value out of the list.', th: 'การอ่าน a[i] ทำให้ค่านั้นหายออกไปจากลิสต์' }, note: { en: 'Reading only looks at the cell. Watch a in the boxes: it stays the same to the end.', th: 'การอ่านแค่ดูค่าในช่อง ลองดู a ในกล่องตัวแปร ลิสต์ยังเหมือนเดิมจนจบ' } },
      ] },
    },
    {
      id: 'field', phase: 'practise', program: 'field', points: 2,
      prompt: {
        en: 'Now i starts at 1 and jumps by 2. What shows on the screen? Pick 1, then press \'Check\'.',
        th: 'รอบนี้ i เริ่มที่ 1 และกระโดดทีละ 2 จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'List the values i takes, then the cells they read.',
        th: 'เขียนค่าที่ i เป็น แล้วดูว่าอ่านช่องไหน',
        math: [{ en: 'i = 1, 3, 5 … while i < 4', th: 'i = 1, 3, 5 … ขณะที่ i < 4' }],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '30', th: '30' }, note: { en: 'That adds every cell. i goes up by 2, so it skips some.', th: 'นั่นคือการบวกทุกช่อง แต่ i เพิ่มทีละ 2 จึงข้ามบางช่อง' } },
        { id: 'b', text: { en: '18', th: '18' }, note: { en: 'i is 1 then 3: a[1] + a[3] = 6 + 12 = 18.', th: 'i เป็น 1 แล้วเป็น 3: a[1] + a[3] = 6 + 12 = 18' } },
        { id: 'c', text: { en: '12', th: '12' }, note: { en: 'That starts at a[0], the 3. Here i starts at 1.', th: 'นั่นคือการเริ่มที่ a[0] ซึ่งเป็น 3 แต่ที่นี่ i เริ่มที่ 1' } },
        { id: 'd', text: { en: '6', th: '6' }, note: { en: 'That stops after one cell. i = 3 is still below len(a), so the loop runs again.', th: 'นั่นคือการหยุดหลังช่องเดียว แต่ i = 3 ยังน้อยกว่า len(a) ลูปจึงทำงานอีกรอบ' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: {
        en: 'One sign is missing on line 4 (the ____). Pick the sign that makes the screen show 20, then press \'Check\'. If it is not right, you will see what that sign really does, and you can try another.',
        th: 'บรรทัด 4 มีเครื่องหมายหายไป 1 ตัว (ตรง ____) {learner} เลือกเครื่องหมายที่ทำให้จอขึ้น 20 แล้วกด \'ตรวจคำตอบ\' ถ้ายังไม่ใช่ จะได้เห็นว่าเครื่องหมายนั้นทำให้เกิดอะไร แล้วลองตัวอื่นได้',
      },
      hint: {
        en: 'With each sign, what is the last i the loop lets in? Does that cell exist?',
        th: 'ถ้าใช้แต่ละเครื่องหมาย i ตัวสุดท้ายที่เข้าลูปได้คือเท่าไร และช่องนั้นมีอยู่จริงไหม',
        math: [{ en: '4 cells → indexes 0 … 3', th: '4 ช่อง → เลขตำแหน่ง 0 … 3' }],
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'le', text: { en: '<=', th: '<=' }, note: { en: 'i = 4 gets in too, and a[4] is past the last cell.', th: 'i = 4 ก็เข้าลูปได้ด้วย แต่ a[4] อยู่เลยช่องสุดท้ายไปแล้ว' } },
        { id: 'lt', text: { en: '<', th: '<' }, note: { en: 'i runs 0 to 3, every cell once: 2 + 4 + 6 + 8 = 20.', th: 'i วิ่ง 0 ถึง 3 ครบทุกช่องช่องละครั้ง: 2 + 4 + 6 + 8 = 20' } },
        { id: 'gt', text: { en: '>', th: '>' }, note: { en: '0 > 4 is False at the start, so the loop never runs.', th: '0 > 4 เป็น False ตั้งแต่ต้น ลูปจึงไม่ทำงานเลย' } },
      ] },
    },
    {
      id: 'fix', phase: 'fix', points: 5,
      prompt: {
        en: 'Pong types the seeds in each jar on one line, with spaces between. input().split() turns that line into a list, and int(a[i]) makes one cell a number. Add up every jar and print the total. In the example we enter 4 7 1 9, so the screen should show 21. Press \'Run\' first, fix the bugs, then press \'Check\'. Careful: there is more than one bug.',
        th: 'ป๋องพิมพ์จำนวนเมล็ดในแต่ละโหลไว้ในบรรทัดเดียว คั่นด้วยช่องว่าง input().split() เปลี่ยนบรรทัดนั้นเป็นลิสต์ และ int(a[i]) ทำให้ช่องหนึ่งช่องเป็นตัวเลข รวมเมล็ดของทุกโหลแล้วพิมพ์ผลรวม ในตัวอย่าง ป้อน 4 7 1 9 จอจึงควรขึ้น 21 {learner} กด \'รัน\' ดูก่อน แก้บั๊กให้ถูก แล้วกด \'ตรวจคำตอบ\' ระวังนะ บั๊กมีมากกว่า 1 ที่',
      },
      hint: {
        en: 'Press \'Run\': Python stops with an IndexError. Ask two questions: which index is the first jar, and which is the last?',
        th: 'กด \'รัน\' Python หยุดพร้อม IndexError ลองถามสองข้อ: โหลใบแรกมีเลขตำแหน่งอะไร และใบสุดท้ายมีเลขอะไร',
        math: [
          { en: 'first cell → index 0', th: 'ช่องแรก → เลขตำแหน่ง 0' },
          { en: 'last cell → index len(a) − 1', th: 'ช่องสุดท้าย → เลขตำแหน่ง len(a) − 1' },
        ],
      },
      ask: { kind: 'code', mode: 'fix',
        starter: 'a = input().split()\ns = 0\ni = 1\nwhile i <= len(a):\n    s = s + int(a[i])\n    i = i + 1\nprint(s)\n',
        visibleCases: [{ id: 'case-1', input: ['4 7 1 9'], expected: ['21'] }], skeleton: 'a = input().split()\ns = 0\n# check: which index is the first jar?\ni = ___\n# check: is i = len(a) a real cell?\nwhile i ___ len(a):\n    s = s + int(a[i])\n    i = i + 1\nprint(s)\n', skeletonTh: 'a = input().split()\ns = 0\n# ตรวจดู: โหลใบแรกมีเลขตำแหน่งอะไร\ni = ___\n# ตรวจดู: i = len(a) เป็นช่องที่มีอยู่จริงไหม\nwhile i ___ len(a):\n    s = s + int(a[i])\n    i = i + 1\nprint(s)\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: {
        en: 'Write a program. Read the seeds in each jar on one line, with spaces between (a = input().split()). Add up only the jars at even indexes, 0, 2, 4 and so on, and print the total. In the example we enter 3 6 9 12 15, so the screen should show 27. Press \'Run\' to try it, then press \'Check\'.',
        th: '{learner} ช่วยเขียนโปรแกรม รับจำนวนเมล็ดในแต่ละโหลในบรรทัดเดียว คั่นด้วยช่องว่าง (a = input().split()) รวมเฉพาะโหลที่มีเลขตำแหน่งเป็นเลขคู่ คือ 0, 2, 4 ไปเรื่อย ๆ แล้วพิมพ์ผลรวม ในตัวอย่าง ป้อน 3 6 9 12 15 จอควรขึ้น 27 กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Start i at the first jar and make it jump over one jar each round. Keep the loop inside the list.',
        th: 'เริ่ม i ที่โหลใบแรก แล้วให้กระโดดข้ามไปหนึ่งใบทุกรอบ และให้ลูปอยู่ในลิสต์เสมอ',
        math: [
          { en: 'i = 0, 2, 4 …', th: 'i = 0, 2, 4 …' },
          { en: 'a cell is text: int(a[i]) makes it a number', th: 'ค่าในช่องเป็นข้อความ int(a[i]) ทำให้เป็นตัวเลข' },
        ],
      },
      ask: { kind: 'code', mode: 'write',
        starter: '# 1. Read the jars into a list\n\n# 2. Add the jars at indexes 0, 2, 4 ...\n\n# 3. Print the total\n',
        visibleCases: [{ id: 'case-1', input: ['3 6 9 12 15'], expected: ['27'] }], skeleton: '# 1. Read the jars into a list\na = input().split()\ns = 0\ni = ___\n# 2. Every second jar, while i is still inside the list\nwhile i < ___:\n    s = s + int(a[i])\n    i = i + ___\n# 3. The total\nprint(s)\n', skeletonTh: '# 1. รับจำนวนเมล็ดในโหลเป็นลิสต์\na = input().split()\ns = 0\ni = ___\n# 2. เว้นทีละหนึ่งโหล ขณะที่ i ยังอยู่ในลิสต์\nwhile i < ___:\n    s = s + int(a[i])\n    i = i + ___\n# 3. ผลรวม\nprint(s)\n' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2569, question 38: the code (spacing as printed) and the 4 choices as printed.', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 38: โค้ด (เว้นวรรคตามที่พิมพ์) และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ' },
      prompt: {
        en: 'Challenge from a real POSN paper! i jumps by 2, and in each row j reads the cells a[0] up to a[i]. Each cell adds its remainder after dividing by 4. What shows on the screen? Pick 1 card, then press \'Check\'. Stuck? Open \'Hint 1\' below.',
        th: 'โจทย์ท้าทายจากข้อสอบ สอวน. จริง! i กระโดดทีละ 2 และในแต่ละแถว j อ่านช่อง a[0] ถึง a[i] แต่ละช่องบวกเศษที่ได้จากการหารด้วย 4 จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '12', th: '12' }, note: { en: 'Work out a[j] % 4 for every cell first. 3 % 4 and 7 % 4 leave 3, because 4 does not fit into 3.', th: 'หา a[j] % 4 ของทุกช่องก่อน 3 % 4 และ 7 % 4 เหลือเศษ 3 เพราะ 4 หาร 3 ไม่ได้' } },
        { id: 'b', text: { en: '13', th: '13' }, note: { en: 'i jumps by 2, so the rows are i = 0, 2 and 4, and every row starts j again at 0.', th: 'i กระโดดทีละ 2 แถวจึงเป็น i = 0, 2 และ 4 และทุกแถว j เริ่มใหม่ที่ 0' } },
        { id: 'c', text: { en: '14', th: '14' }, note: { en: 'j <= i lets j reach i, so row 4 reads 5 cells, a[0] to a[4].', th: 'j <= i ทำให้ j ไปถึง i ได้ แถว 4 จึงอ่าน 5 ช่อง คือ a[0] ถึง a[4]' } },
        { id: 'd', text: { en: '15', th: '15' }, note: { en: 'The remainders are 1, 3, 1, 3, 1. Row 0 adds 1, row 2 adds 1 + 3 + 1, row 4 adds 1 + 3 + 1 + 3 + 1: 1 + 5 + 9 = 15.', th: 'เศษคือ 1, 3, 1, 3, 1 แถว 0 บวก 1 แถว 2 บวก 1 + 3 + 1 แถว 4 บวก 1 + 3 + 1 + 3 + 1: 1 + 5 + 9 = 15' } },
      ] },
    },
  ],
  hints: [
    { en: 'Write the remainder a[j] % 4 under each cell first. Then i takes 0, 2 and 4, and row i adds the remainders of a[0] to a[i].', th: 'เขียนเศษ a[j] % 4 ไว้ใต้แต่ละช่องก่อน จากนั้น i เป็น 0, 2 และ 4 และแถว i บวกเศษของ a[0] ถึง a[i]',
      math: [
        { en: 'a = [1, 3, 5, 7, 9] → remainders 1, 3, 1, 3, 1', th: 'a = [1, 3, 5, 7, 9] → เศษ 1, 3, 1, 3, 1' },
        { en: 'row i adds i + 1 cells (j = 0 … i)', th: 'แถว i บวก i + 1 ช่อง (j = 0 … i)' },
      ] },
    { en: 'Row by row:', th: 'คิดทีละแถว:',
      math: [
        { en: 'i = 0: s = 1', th: 'i = 0: s = 1' },
        { en: 'i = 2: s = 1 + (1 + 3 + 1) = 6', th: 'i = 2: s = 1 + (1 + 3 + 1) = 6' },
        { en: 'i = 4: s = 6 + (1 + 3 + 1 + 3 + 1) = 15', th: 'i = 4: s = 6 + (1 + 3 + 1 + 3 + 1) = 15' },
        { en: 'i = 6: 6 < 5 is False → print(s) shows 15. Answer: D (ง)', th: 'i = 6: 6 < 5 เป็น False → จอขึ้น 15 (ข้อ ง)' },
      ] },
  ],
  recap: {
    en: 'A list keeps values in cells numbered from 0, so a list of n cells has indexes 0 to n − 1, and len(a) is n. A loop with i < len(a) visits every cell once; i <= len(a) runs off the end and Python stops with an IndexError. The step decides which cells: i = i + 2 visits every second one. Write the cells and their indexes before you trace.',
    th: 'ลิสต์เก็บค่าไว้ในช่องที่มีเลขตำแหน่งเริ่มจาก 0 ลิสต์ n ช่องจึงมีเลขตำแหน่ง 0 ถึง n − 1 และ len(a) คือ n ลูปที่ใช้ i < len(a) ไปทุกช่องช่องละครั้ง ส่วน i <= len(a) จะเลยท้ายลิสต์และ Python หยุดพร้อม IndexError ระยะก้าวของ i บอกว่าไปช่องไหนบ้าง i = i + 2 ไปทุกช่องเว้นช่อง เขียนค่าในช่องและเลขตำแหน่งก่อนเริ่มไล่โค้ด',
  },
  notePrompt: { en: 'How do you find the last index of a list without counting from 1?', th: 'หาเลขตำแหน่งสุดท้ายของลิสต์อย่างไร โดยไม่ต้องนับจาก 1' },
  trap: {
    line: 7, code: '        s = s + (a[j] % 4)', habit: null,
    trap: { en: 'Moving i by 1 instead of 2, or stopping j one cell early as if the test were j < i.', th: 'ให้ i เพิ่มทีละ 1 แทนที่จะเป็น 2 หรือหยุด j ก่อนหนึ่งช่องเหมือนเงื่อนไขเป็น j < i' },
    rule: { en: 'Write each cell\'s remainder first. Then for each row i, add the cells a[0] to a[i]: j <= i includes cell i.', th: 'เขียนเศษของแต่ละช่องก่อน แล้วในแต่ละแถว i ให้บวกช่อง a[0] ถึง a[i] เพราะ j <= i รวมช่อง i ด้วย' },
  },
};
