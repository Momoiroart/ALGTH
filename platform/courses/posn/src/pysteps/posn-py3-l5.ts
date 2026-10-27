// PY3 L5: endless loops (module 3, while loops; the Owner-approved content checkpoint of 19 Oct). Our own programs, then
// fix and write code steps, and the challenge on POSN camp 1 selection test 2569 Q41 (its four programs as printed).
// Recorded with CPython; a program still running after 5 s is recorded as a timeout (scripts/py-run-steps.py), and the
// player shows its timeout line for that card. Right answers in pysteps-keys/posn-py3-l5.json.
import type { PyStepsLesson } from './types.ts';

export const posnPy3L5: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py3-l5', module: 'posn-py-loops', order: 6, time: 25, language: 'python',
  title: { en: 'Endless loops: the herd that never stops', th: 'ลูปที่ไม่มีวันจบ: ฝูงที่ไม่ยอมหยุด' },
  story: {
    en: 'Dusk at Migration River. Every round, zebras cross and Pong pops up to check the counter. Nana logs each round. But one counter skips right past zero. The herd keeps coming, and Mok rolls in as a dust storm until the crew finds a question that is sure to turn False. Captain Tao keeps the rover\'s engine running, and Wun reads each loop question aloud.',
    th: 'ริมแม่น้ำแห่งการอพยพตอนพลบค่ำ ม้าลายข้ามแม่น้ำทีละรอบ ป๋องโผล่ขึ้นมาตรวจตัวนับทุกรอบ นานาจดบันทึกทุกรอบ แต่มีตัวนับหนึ่งที่กระโดดข้ามศูนย์ไป ฝูงจึงไม่ยอมหยุด และหมอกก็ม้วนตัวมาเป็นพายุฝุ่น จนกว่าทีมจะหาคำถามที่แน่ใจว่าจะกลายเป็น False ได้ กัปตันเต่าคอยติดเครื่องรถไว้ วุ้นอ่านคำถามของลูป (loop: ส่วนที่ทำซ้ำ) ให้ฟังทีละรอบ',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: {
        en: 'Guess what shows on the screen. Just guess, this one has no points.\nEach round 4 zebras cross. z is how many still wait.\nPick 1 card, then press \'Check\'.\nYou\'ll learn: to find the round where a while loop stops.',
        th: 'ลองทายว่าจอจะขึ้นอะไร ทายได้เลย ข้อนี้ไม่คิดคะแนน\nแต่ละรอบม้าลายข้ามไป 4 ตัว z คือจำนวนที่ยังรออยู่\n{learner} เลือก 1 การ์ด แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: หารอบที่ลูป while หยุด',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '8\n4', th: '8\n4' }, note: { en: 'print is after z = z - 4. Check what z holds the first time print runs.', th: 'print อยู่หลัง z = z - 4 ลองดูว่าตอน print ทำงานครั้งแรก z เก็บค่าอะไร' } },
        { id: 'b', text: { en: '4\n0', th: '4\n0' }, note: { en: '8 → 4 → 0. When z is 0, z != 0 is False and the herd stops. print comes after the update, so 8 never shows.', th: '8 → 4 → 0 พอ z เป็น 0 จะได้ z != 0 เป็น False ฝูงจึงหยุด print อยู่หลังการอัปเดต (update: เปลี่ยนเป็นค่าใหม่) 8 จึงไม่ขึ้นบนจอ' } },
        { id: 'c', text: { en: '4\n0\n-4', th: '4\n0\n-4' }, note: { en: 'The question is checked again after every round. Check z != 0 before you add a third round.', th: 'Python ตรวจคำถามอีกครั้งหลังทุกรอบ ลองตรวจ z != 0 ก่อนจะนับรอบที่สาม' } },
        { id: 'd', text: { en: 'It never stops', th: 'ไม่มีวันหยุด' }, note: { en: 'Write z after each round: does one of them make z != 0 False? (Step 4 shows a counter that skips its stop value.)', th: 'ลองเขียนค่า z หลังแต่ละรอบ: มีค่าไหนที่ทำให้ z != 0 เป็น False ไหม (ขั้นที่ 4 จะได้เห็นตัวนับที่กระโดดข้ามค่าที่ต้องหยุด)' } },
      ] },
    },
    {
      id: 'shrink', phase: 'learn', program: 'shrink', runner: 'shrink', points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch k at every check.\n2) Tick every true sentence (there may be more than one), then press \'Check\'.\nYou\'ll learn: to see when a shrinking box makes the while question False.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ ดูค่า k ทุกครั้งที่ตรวจ\n2) {learner} ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ดูว่าเมื่อไรค่าที่ลดลงทำให้คำถามของ while เป็น False',
      },
      hint: {
        en: 'A loop stops when its question turns False. Ask: does each round move k towards making it False?',
        th: 'ลูปหยุดเมื่อคำถามกลายเป็น False ลองถามว่าแต่ละรอบพา k เข้าใกล้ False ไหม',
        math: [{ en: 'while q: … stops ⇔ q becomes False', th: 'while q: … หยุด ⇔ q กลายเป็น False' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'The loop stops because k gets smaller every round, so k > 0 soon turns False.', th: 'ลูปหยุดได้เพราะ k ลดลงทุกรอบ k > 0 จึงกลายเป็น False ในไม่ช้า' }, note: { en: 'Yes: 9 > 0 → k = 5; 5 > 0 → k = 1; 1 > 0 → k = -3; -3 > 0 is False, so it stops and prints -3.', th: 'ใช่ 9 → 5 → 1 → -3 แล้ว -3 > 0 เป็น False ลูปจึงหยุด จอขึ้น -3' } },
        { id: 'b', text: { en: 'The loop stops only when k is exactly 0.', th: 'ลูปหยุดเมื่อ k เป็น 0 พอดีเท่านั้น' }, note: { en: 'Read the sign again: k > 0 is False for more than one value. Watch k at the last check.', th: 'อ่านเครื่องหมายอีกครั้ง: k > 0 เป็น False ได้มากกว่าค่าเดียว ลองดูค่า k ตอนตรวจครั้งสุดท้าย' } },
        { id: 'c', text: { en: 'If the line were k = k + 4, the loop would never stop.', th: 'ถ้าบรรทัดนั้นเป็น k = k + 4 ลูปจะไม่มีวันหยุด' }, note: { en: 'Yes: k would grow 9, 13, 17 … and stay above 0.', th: 'ใช่ k จะเพิ่มเป็น 9, 13, 17 … และมากกว่า 0 ตลอดไป' } },
        { id: 'd', text: { en: 'print(k) runs in every round.', th: 'print(k) ทำงานทุกรอบ' }, note: { en: 'It has no indent, so it runs once, after the loop.', th: 'บรรทัดนี้ไม่ได้ย่อหน้า จึงทำงานครั้งเดียวหลังลูป' } },
      ] },
    },
    {
      id: 'peel', phase: 'practise', program: 'peel', points: 2,
      prompt: {
        en: 'Work out what shows on the screen.\na // 3 keeps how many whole 3s fit in a.\nPick 1 card, then press \'Check\'.\nYou\'ll learn: what // does to a number in each round.',
        th: 'ลองคิดว่าจอจะขึ้นอะไร\na // 3 เก็บจำนวน 3 เต็ม ๆ ที่อยู่ใน a\n{learner} เลือก 1 การ์ด แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: // ทำอะไรกับตัวเลขในแต่ละรอบ',
      },
      hint: {
        en: 'Work out a // 3 round by round, then check a > 1.',
        th: 'คิด a // 3 ทีละรอบ แล้วตรวจ a > 1',
        math: [{ en: 'a // 3 = how many whole 3s fit in a', th: 'a // 3 = จำนวน 3 เต็ม ๆ ที่อยู่ใน a' }],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '13\n4\n1', th: '13\n4\n1' }, note: { en: '40 // 3 = 13, 13 // 3 = 4, 4 // 3 = 1, and 1 > 1 is False, so it stops.', th: '40 // 3 = 13, 13 // 3 = 4, 4 // 3 = 1 แล้ว 1 > 1 เป็น False ลูปจึงหยุด' } },
        { id: 'b', text: { en: '13\n4\n1\n0', th: '13\n4\n1\n0' }, note: { en: 'The question is checked again after every round. Check a > 1 before you add a 4th round.', th: 'Python ตรวจคำถามอีกครั้งหลังทุกรอบ ลองตรวจ a > 1 ก่อนจะนับรอบที่ 4' } },
        { id: 'c', text: { en: '40\n13\n4', th: '40\n13\n4' }, note: { en: 'print comes after the update, so 40 is never printed.', th: 'print อยู่หลังการอัปเดต 40 จึงไม่เคยขึ้นบนจอ' } },
        { id: 'd', text: { en: 'It never stops', th: 'ไม่มีวันหยุด' }, note: { en: '// keeps making a smaller. Follow a round by round and check a > 1 each time.', th: '// ทำให้ a เล็กลงเรื่อย ๆ ลองไล่ค่า a ทีละรอบ แล้วตรวจ a > 1 ทุกครั้ง' } },
      ] },
    },
    {
      id: 'land', phase: 'learn', program: 'land', runner: 'land', points: 2,
      prompt: {
        en: '1) Press \'Next line\' to the end. Watch n land on its stop value.\n2) Tick every true sentence (there may be more than one), then press \'Check\'.\nYou\'ll learn: to check that a loop can really reach its stop value.',
        th: '1) กด \'บรรทัดถัดไป\' จนจบ ดู n ลงที่ค่าที่ต้องหยุด\n2) {learner} ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ตรวจว่าลูปไปถึงค่าที่ต้องหยุดได้จริง',
      },
      hint: {
        en: '!= is a door that opens on one number only. Will the counter step exactly onto it?',
        th: '!= เหมือนประตูที่เปิดให้ตัวเลขเดียว ตัวนับจะก้าวไปตรงเลขนั้นพอดีไหม',
        math: [{ en: 'does n - 2 change whether n is odd or even? list the values n takes from 10', th: 'n - 2 เปลี่ยนเลขคู่หรือคี่ของ n หรือไม่ ลองไล่ค่า n ที่เริ่มจาก 10 ดู' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'while n != 1 stops only when n is exactly 1.', th: 'while n != 1 หยุดเมื่อ n เป็น 1 พอดีเท่านั้น' }, note: { en: 'Yes: 11 is odd, so steps of 2 land on 1: 11 → 9 → 7 → 5 → 3 → 1, and 1 != 1 is False.', th: 'ใช่ 11 เป็นเลขคี่ ลดทีละ 2 จึงลงที่ 1 พอดี: 11 → 9 → 7 → 5 → 3 → 1 แล้ว 1 != 1 เป็น False' } },
        { id: 'b', text: { en: 'If n started at 10, this loop would never stop.', th: 'ถ้า n เริ่มที่ 10 ลูปนี้จะไม่มีวันหยุด' }, note: { en: 'Yes: 10, 8, 6, 4, 2, 0, -2 … all even, so n jumps over 1 and is never 1.', th: 'ใช่ 10, 8, 6, 4, 2, 0, -2 … เป็นเลขคู่ทั้งหมด n จึงกระโดดข้าม 1 และไม่เคยเป็น 1' } },
        { id: 'c', text: { en: 'If n started at 10, Python would stop with an error once n goes past 1.', th: 'ถ้า n เริ่มที่ 10 Python จะหยุดและแจ้งข้อผิดพลาดเมื่อ n เลย 1 ไป' }, note: { en: 'Going past the target is not a mistake Python can see: every line is valid code. Check whether the condition ever turns False.', th: 'การที่ค่าเลยเป้าหมายไปไม่ใช่สิ่งที่ Python มองว่าผิด ทุกบรรทัดเขียนถูกต้อง ลองตรวจดูว่าเงื่อนไขจะกลายเป็น False ได้หรือไม่' } },
        { id: 'd', text: { en: 'If n started at 10, while n > 1 would never stop either.', th: 'ถ้า n เริ่มที่ 10 แล้วใช้ while n > 1 ก็จะไม่มีวันหยุดเหมือนกัน' }, note: { en: '> stops for anything not above 1: it prints 8, 6, 4, 2, 0 and stops.', th: '> หยุดได้ทุกค่าที่ไม่มากกว่า 1 จอขึ้น 8, 6, 4, 2, 0 แล้วหยุด' } },
      ] },
    },
    {
      id: 'stuck', phase: 'practise', program: 'stuck', points: 2,
      prompt: {
        en: 'Work out what happens when this program runs.\nIt halves with // in every round.\nPick 1 card, then press \'Check\'.\nYou\'ll learn: to follow what // does over many rounds.',
        th: 'ลองคิดว่าเมื่อโปรแกรมนี้ทำงาน จะเกิดอะไรขึ้น\nโปรแกรมแบ่งครึ่งด้วย // ทุกรอบ\n{learner} เลือก 1 การ์ด แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ติดตามว่า // ทำอะไรกับค่าเมื่อผ่านไปหลายรอบ',
      },
      hint: {
        en: 'Follow a down to 0, then do one more round in your head.',
        th: 'ไล่ค่า a ลงไปจนถึง 0 แล้วลองคิดอีกหนึ่งรอบในใจ',
        math: [{ en: '0 // 2 = 0, so halving never goes below 0', th: '0 // 2 = 0 การแบ่งครึ่งจึงไม่มีวันต่ำกว่า 0' }],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: 'bank full', th: 'bank full' }, note: { en: 'That line is after the loop, so it shows only if the loop ends. Follow a down to 0, then check a >= 0 again.', th: 'บรรทัดนั้นอยู่หลังลูป จะขึ้นบนจอก็ต่อเมื่อลูปจบ ลองไล่ค่า a ลงไปจนถึง 0 แล้วตรวจ a >= 0 อีกครั้ง' } },
        { id: 'b', text: { en: 'It never stops', th: 'ไม่มีวันหยุด' }, note: { en: '0 // 2 is 0, so a gets stuck at 0, and a >= 0 stays True forever: 20 → 10 → 5 → 2 → 1 → 0 → 0 → …, and print("bank full") is never reached.', th: '0 // 2 ได้ 0 ค่า a จึงติดอยู่ที่ 0 และ a >= 0 เป็น True ตลอดไป: 20 → 10 → 5 → 2 → 1 → 0 → 0 → … จึงไปไม่ถึง print("bank full")' } },
        { id: 'c', text: { en: '0', th: '0' }, note: { en: 'Nothing in the loop prints, so a value of a cannot show from inside it. Follow a and check a >= 0 every round.', th: 'ในลูปไม่มี print ค่า a จึงขึ้นบนจอจากในลูปไม่ได้ ลองไล่ค่า a แล้วตรวจ a >= 0 ทุกรอบ' } },
        { id: 'd', text: { en: 'An error', th: 'เกิดข้อผิดพลาด' }, note: { en: 'Each line on its own is fine Python. Follow a past 0 and check a >= 0 again.', th: 'แต่ละบรรทัดเขียนถูกตามหลัก Python ลองไล่ค่า a ต่อจาก 0 แล้วตรวจ a >= 0 อีกครั้ง' } },
      ] },
    },
    {
      id: 'two-herds', phase: 'practise', program: 'two-herds', points: 3,
      prompt: {
        en: 'Work out in your head what this program shows on the screen, and type only that in the box.\nThe two herds are two loops: the second loop starts after the first one ends.\nType one line for each time print runs, in order, with no quotes. Don\'t copy the code.\nExample of the format: print(10, 20) then print(30) shows 10 20 on the first line and 30 on the next.\nPress \'Check\'. It compares each line you type with what the program really shows.\nYou\'ll learn: to follow two loops in a row in your head.',
        th: 'ลองคิดในใจว่าโปรแกรมนี้จะขึ้นอะไรบนจอ แล้วพิมพ์ลงช่องเฉพาะสิ่งนั้น\nสองฝูงในที่นี้คือลูปสองลูป ลูปที่สองเริ่มหลังจากลูปแรกจบ\nprint ทำงาน 1 ครั้ง = 1 บรรทัด พิมพ์เรียงตามลำดับ ไม่ต้องใส่เครื่องหมายคำพูด และไม่ต้องลอกโค้ด\nตัวอย่างรูปแบบ: print(10, 20) แล้ว print(30) จอขึ้น 10 20 ในบรรทัดแรก และ 30 ในบรรทัดถัดไป\n{learner} กด \'ตรวจคำตอบ\' ระบบจะเทียบทีละบรรทัดกับสิ่งที่โปรแกรมขึ้นบนจอจริง\nสิ่งที่จะได้เรียนรู้: ไล่ลูปสองลูปที่ทำงานต่อกันในใจ',
      },
      hint: {
        en: 'Work out each loop on its own. Only the print inside a loop prints every round.',
        th: 'คิดทีละลูป มีแค่ print ที่อยู่ในลูปเท่านั้นที่ทำงานทุกรอบ',
        math: [
          { en: 'x = 5 + 5 × rounds, stops when x is exactly 15', th: 'x = 5 + 5 × จำนวนรอบ หยุดเมื่อ x เป็น 15 พอดี' },
          { en: 'y = 20 − 7 × rounds, stops as soon as y ≤ 0', th: 'y = 20 − 7 × จำนวนรอบ หยุดทันทีที่ y ≤ 0' },
        ],
      },
      ask: { kind: 'console' },
    },
    {
      id: 'fix', phase: 'fix', points: 5,
      prompt: {
        en: 'Fix this program so Nana can log each round. The program in the editor has one bug.\nRead: n, the zebras still on the bank.\nEach round: print n, then 2 zebras cross.\nAt the end: when no zebras are left, print done.\nExample: we enter 7, so the screen should show 7, 5, 3, 1, then done.\nPress \'Run\' first and watch what happens, then fix the bug.\nPress \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to find a bug by watching what the program really does.',
        th: 'แก้โปรแกรมนี้ให้นานาจดบันทึกทุกรอบได้ โปรแกรมในช่องโค้ดมีบั๊ก (bug: จุดที่ผิดในโปรแกรม) 1 ที่\nรับค่า: n คือจำนวนม้าลายที่ยังอยู่บนฝั่ง\nแต่ละรอบ: ให้จอขึ้น n แล้วม้าลายข้ามไป 2 ตัว\nตอนจบ: เมื่อไม่เหลือม้าลายแล้ว ให้จอขึ้น done\nตัวอย่าง: เราป้อน 7 จอจึงควรขึ้น 7, 5, 3, 1 แล้วตามด้วย done\n{learner} กด \'รัน\' ดูก่อนว่าตอนนี้เกิดอะไรขึ้น แล้วแก้บั๊ก\nกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: หาบั๊กจากการดูว่าโปรแกรมทำอะไรจริง',
      },
      hint: {
        en: 'Steps of 2 from an odd number skip 0. Which question turns False for 0 and for -1?',
        th: 'ลดทีละ 2 จากเลขคี่จะข้าม 0 ไป คำถามแบบไหนกลายเป็น False ทั้งตอน 0 และตอน -1',
        math: [
          { en: '7 → 5 → 3 → 1 → -1', th: '7 → 5 → 3 → 1 → -1' },
          { en: '-1 != 0 is True', th: '-1 != 0 เป็น True' },
        ],
      },
      ask: { kind: 'code', mode: 'fix', showHow: 'partial',
        starter: 'n = int(input())\nwhile n != 0:\n    print(n)\n    n = n - 2\nprint("done")\n',
        visibleCases: [{ id: 'case-1', input: ['7'], expected: ['7', '5', '3', '1', 'done'] }], skeleton: 'n = int(input())\n# check: 2 cross each round. Can n jump past 0? Which question stops for 0 and for -1 too?\nwhile n ___ 0:\n    print(n)\n    n = n - 2\nprint("done")\n', skeletonTh: 'n = int(input())\n# ตรวจดู: แต่ละรอบข้าม 2 ตัว n กระโดดข้าม 0 ได้ไหม คำถามแบบไหนหยุดทั้งตอน 0 และตอน -1\nwhile n ___ 0:\n    print(n)\n    n = n - 2\nprint("done")\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: {
        en: 'Write a program that counts Captain Tao\'s laps. The editor already has 3 comment lines (they start with #) that list the steps.\nRead: the fuel f, then the fuel one lap uses u (whole numbers, u is at least 1).\nWork out: the rover drives one more lap while it still has enough fuel for that lap.\nPrint: the number of laps on the first line, then the fuel left on the second.\nExample: we enter 20 and then 6, so the screen should show 3 on the first line and 2 on the second.\nPress \'Run\' to try it.\nPress \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to write a loop that stops when there is not enough left.',
        th: 'เขียนโปรแกรมนับรอบขับรถของกัปตันเต่า ในช่องโค้ดมีบรรทัดที่ขึ้นต้นด้วย # บอกขั้นตอนไว้ 3 ขั้น\nรับค่า: น้ำมัน f แล้วตามด้วยน้ำมันที่ใช้ต่อรอบ u (เลขจำนวนเต็ม u อย่างน้อย 1)\nคำนวณ: ถ้าน้ำมันยังพอสำหรับอีกรอบ รถสำรวจก็ขับต่ออีกรอบ\nแสดงผล: บรรทัดที่ 1 ให้จอขึ้นจำนวนรอบ บรรทัดที่ 2 ขึ้นน้ำมันที่เหลือ\nตัวอย่าง: เราป้อน 20 แล้วตามด้วย 6 จอจึงควรขึ้น 3 ในบรรทัดแรก และ 2 ในบรรทัดที่สอง\n{learner} กด \'รัน\' เพื่อลองดู\nกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: เขียนลูปที่หยุดเมื่อของที่เหลือไม่พอ',
      },
      hint: {
        en: 'Ask what must be true for one more lap: f must be at least u. Each lap uses u.',
        th: 'ลองถามตัวเองว่า จะขับได้อีกรอบต้องมีอะไรเป็นจริง: f ต้องมีอย่างน้อย u และแต่ละรอบใช้ไป u',
        math: [
          { en: 'at least u → f >= u', th: 'อย่างน้อย u → f >= u' },
          { en: 'f goes down by u ≥ 1 every lap, so the loop is sure to stop', th: 'f ลดลงทีละ u ≥ 1 ทุกรอบ ลูปจึงหยุดแน่นอน' },
        ],
      },
      ask: { kind: 'code', mode: 'write', showHow: 'partial',
        starter: '# 1. Read the fuel f, then the fuel one lap uses u (whole numbers, u is at least 1)\n\n# 2. Drive laps while there is enough fuel for one more lap\n\n# 3. Print the number of laps, then the fuel left\n',
        visibleCases: [{ id: 'case-1', input: ['20', '6'], expected: ['3', '2'] }], skeleton: '# 1. Read: fuel f, then fuel per lap u\nf = int(input())\nu = ___\nlaps = 0\n# 2. One more lap is possible while f is at least u; each lap uses u\nwhile f ___ u:\n    f = ___\n    laps = laps + 1\n# 3. Print: laps, then the fuel left\nprint(laps)\nprint(f)\n', skeletonTh: '# 1. รับค่า: น้ำมัน f แล้วตามด้วยน้ำมันต่อรอบ u\nf = int(input())\nu = ___\nlaps = 0\n# 2. ขับได้อีกรอบเมื่อ f มีอย่างน้อย u แต่ละรอบใช้ไป u\nwhile f ___ u:\n    f = ___\n    laps = laps + 1\n# 3. แสดงผล: จำนวนรอบ แล้วตามด้วยน้ำมันที่เหลือ\nprint(laps)\nprint(f)\n' },
    },
    {
      id: 'challenge', phase: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2569, question 41 (the four programs as printed).', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 41 (โปรแกรมทั้งสี่ตามที่พิมพ์ในข้อสอบ)' },
      prompt: {
        en: 'Find the 1 program whose loop never stops.\nThis challenge comes from a real POSN paper. Each card is a program, and each program is a herd crossing the river. Only one herd never stops.\nPick that program, then press \'Check\'. Stuck? Open \'Hint 1\' below.\nYou\'ll learn: to spot a loop that never ends.',
        th: 'หาโปรแกรม 1 โปรแกรมที่ลูปไม่มีวันหยุด\nโจทย์ท้าทายนี้มาจากข้อสอบ สอวน. จริง การ์ดแต่ละใบคือโปรแกรม 1 โปรแกรม และแต่ละโปรแกรมคือม้าลาย 1 ฝูงที่ข้ามแม่น้ำ มีฝูงเดียวที่ไม่มีวันหยุด\n{learner} เลือกโปรแกรมนั้น แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย\nสิ่งที่จะได้เรียนรู้: หาลูปที่ทำงานไม่จบ',
      },
      ask: { kind: 'choice', mode: 'program', options: [
        { id: 'a', text: { en: 'Program A', th: 'โปรแกรม ก' }, code: 'x = 10\nwhile x > 0:\n    print(x)\n    x =  x - 3', note: { en: '10 → 7 → 4 → 1 → -2, and -2 > 0 is False. > stops even though x jumps past 0.', th: '10 → 7 → 4 → 1 → -2 แล้ว -2 > 0 เป็น False ใช้ > จึงหยุดได้ แม้ x จะกระโดดข้าม 0' } },
        { id: 'b', text: { en: 'Program B', th: 'โปรแกรม ข' }, code: 'a = 5\nwhile a > 0:\n    print(a)\n    a = a // 2', note: { en: '5 // 2 = 2, 2 // 2 = 1, 1 // 2 = 0, and 0 > 0 is False.', th: '5 // 2 = 2, 2 // 2 = 1, 1 // 2 = 0 แล้ว 0 > 0 เป็น False' } },
        { id: 'c', text: { en: 'Program C', th: 'โปรแกรม ค' }, code: 'n = 10\nwhile n != 0:\n    print(n)\n    n = n - 3', note: { en: 'Right: 10, 7, 4, 1, -2 … n jumps from 1 to -2 and never equals 0, so n != 0 stays True forever.', th: 'ถูกต้อง: 10, 7, 4, 1, -2 … n กระโดดจาก 1 ไป -2 ไม่เคยเท่ากับ 0 เลย n != 0 จึงเป็น True ตลอดไป' } },
        { id: 'd', text: { en: 'Program D', th: 'โปรแกรม ง' }, code: 'k = 0\nwhile k < 5:\n    i = 0\n    while i <= 2:\n        k = k + 1\n        i  = i + 1\n    print(k)', note: { en: 'The inner loop adds 1 three times per round: k = 3, then 6, and 6 < 5 is False. Two loops are not the same as an endless loop.', th: 'ลูปข้างในบวก 1 สามครั้งต่อรอบ k = 3 แล้ว 6 และ 6 < 5 เป็น False ลูปซ้อนไม่ได้แปลว่าวนไม่จบ' } },
      ] },
    },
  ],
  hints: [
    { en: 'A loop stops when its question turns False. > and < stop for every value past the line; != stops on one exact value only.', th: 'ลูปหยุดเมื่อคำถามกลายเป็น False ส่วน > และ < หยุดได้ทุกค่าที่เลยเส้นไปแล้ว แต่ != หยุดที่ค่าเดียวเท่านั้น',
      math: [{ en: 'while n != 0 stops ⇔ n is exactly 0', th: 'while n != 0 หยุด ⇔ n เป็น 0 พอดี' }] },
    { en: 'Each program, one at a time:', th: 'คิดทีละโปรแกรม:',
      math: [
        { en: 'A: 10, 7, 4, 1, -2 → -2 > 0 is False → stops', th: 'ก: 10, 7, 4, 1, -2 → -2 > 0 เป็น False → หยุด' },
        { en: 'B: 5, 2, 1, 0 → 0 > 0 is False → stops', th: 'ข: 5, 2, 1, 0 → 0 > 0 เป็น False → หยุด' },
        { en: 'C: 10, 7, 4, 1, -2, -5 … (10 − 3t is never 0, because 10 is not a multiple of 3) → never stops', th: 'ค: 10, 7, 4, 1, -2, -5 … (10 − 3t ไม่มีวันเป็น 0 เพราะ 10 ไม่ใช่พหุคูณของ 3) → ไม่มีวันหยุด' },
        { en: 'D: k = 3 → print 3, k = 6 → print 6, 6 < 5 is False → stops. Answer: C (ค)', th: 'ง: k = 3 → จอขึ้น 3, k = 6 → จอขึ้น 6, 6 < 5 เป็น False → หยุด คำตอบ: ข้อ ค' },
      ] },
  ],
  recap: {
    en: 'A loop stops only when its question turns False. Check two things: does each round move towards False, and can it really get there? != stops on one value only, so a counter that jumps over it never stops; > and < also stop past the line. Halving with // gets stuck at 0.',
    th: 'ลูปหยุดเมื่อคำถามกลายเป็น False เท่านั้น ให้ตรวจสองอย่าง แต่ละรอบเข้าใกล้ False ไหม และไปถึงได้จริงไหม != หยุดที่ค่าเดียว ตัวนับที่กระโดดข้ามจึงไม่มีวันหยุด ส่วน > และ < หยุดได้แม้จะเลยเส้นไปแล้ว การแบ่งครึ่งด้วย // จะติดอยู่ที่ 0',
  },
  notePrompt: { en: 'How do you check that a loop will stop before you run it?', th: 'ก่อนรัน ตรวจอย่างไรว่าลูปจะหยุด' },
  trap: {
    line: 2, code: 'while n != 0:', habit: null,
    trap: { en: 'n goes down towards 0, so != 0 must stop it.', th: 'n ลดลงไปหา 0 เรื่อย ๆ จึงคิดว่า != 0 ต้องหยุดแน่' },
    rule: { en: '!= stops on one exact value only. If the counter can jump over that value (10, 7, 4, 1, -2), the loop never stops. Use > or < instead: they stop for every value past the line.', th: '!= หยุดได้ที่ค่าเดียวเท่านั้น ถ้าตัวนับกระโดดข้ามค่านั้นไปได้ (10, 7, 4, 1, -2) ลูปจะไม่มีวันหยุด ให้ใช้ > หรือ < แทน เพราะสองตัวนี้หยุดได้ทุกค่าที่เลยเส้นไปแล้ว' },
  },
};
