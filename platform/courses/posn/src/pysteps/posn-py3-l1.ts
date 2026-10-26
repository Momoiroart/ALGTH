// PY3 L1: counter loops (module 3, while loops; the Owner-approved content checkpoint of 19 Oct). Our own programs, then
// fix and write code steps, and the challenge on POSN camp 1 selection test 2569 Q30 (its code, spacing as printed, and its
// 4 choices as printed), recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and
// model programs are in pysteps-keys/posn-py3-l1.json, not here.
import type { PyStepsLesson } from './types.ts';

export const posnPy3L1: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py3-l1', module: 'posn-py-loops', order: 1, time: 25, language: 'python',
  title: { en: 'Counter loops: one zebra at a time', th: 'นับรอบด้วย while: ม้าลายข้ามทีละตัว' },
  story: {
    en: 'The herd reaches Migration River. One zebra crosses each round, and Nana\'s counter clicks up by one. Pong pops up at every check: is the bank full yet? When the answer is no, the crossing stops.',
    th: 'ฝูงม้าลายมาถึงแม่น้ำแห่งการอพยพ แต่ละรอบม้าลายข้ามไปหนึ่งตัว ตัวนับของนานาเพิ่มขึ้นทีละหนึ่ง ป๋องโผล่มาทุกครั้งที่ตรวจเงื่อนไข: ฝั่งเต็มหรือยัง พอคำตอบเป็น "ไม่" การข้ามก็หยุด',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: {
        en: 'Guess what shows on the screen. Just guess, this one has no points.\nwhile asks its question again before every round. The indented line is the body, the part that repeats: it runs again and again while the answer is True.\nPick 1 card, then press \'Check\'.\nYou\'ll learn: how a while loop repeats its body.',
        th: 'ลองทายว่าจอจะขึ้นอะไร ทายได้เลย ข้อนี้ไม่คิดคะแนน\nwhile ถามคำถามซ้ำก่อนเริ่มทุกรอบ บรรทัดที่ย่อหน้าคือส่วนที่ทำซ้ำ ถ้าคำตอบยังเป็น True บรรทัดนี้ก็จะทำไปเรื่อย ๆ\n{learner} เลือก 1 การ์ด แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: while ทำบรรทัดที่ย่อหน้าซ้ำอย่างไร',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '1\n2\n3', th: '1\n2\n3' }, note: { en: 'print has no indent, so it is not in the loop: it runs once, after the loop. (With print indented, the screen would show 1, 2, 3.)', th: 'print ไม่ได้ย่อหน้า จึงไม่อยู่ในลูป (loop: ส่วนที่ทำซ้ำ) ทำงานครั้งเดียวหลังลูปจบ (ถ้า print ย่อหน้าอยู่ในลูป จอจะขึ้น 1, 2, 3)' } },
        { id: 'b', text: { en: '3', th: '3' }, note: { en: 'n goes 1, 2, 3. When n is 3, 3 < 3 is False, so the loop stops and print runs once.', th: 'n เป็น 1, 2, 3 พอ n เป็น 3 จะได้ 3 < 3 เป็น False ลูปจึงหยุด แล้ว print ทำงานครั้งเดียว' } },
        { id: 'c', text: { en: '2', th: '2' }, note: { en: 'When n is 2, 2 < 3 is still True, so there is one more round.', th: 'ตอน n เป็น 2 ยังได้ 2 < 3 เป็น True จึงมีอีกหนึ่งรอบ' } },
        { id: 'd', text: { en: '4', th: '4' }, note: { en: 'The loop stops at the first n that makes n < 3 False, and no round runs after that. Check which n that is.', th: 'ลูปหยุดที่ค่า n ตัวแรกที่ทำให้ n < 3 เป็น False และหลังจากนั้นไม่มีรอบไหนทำงานอีก ลองหาดูว่า n ตัวนั้นคือเท่าไร' } },
      ] },
    },
    {
      id: 'rounds', phase: 'learn', program: 'rounds', runner: 'rounds', points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch the arrow jump back up to the while line after every round.\n2) Tick every true sentence (there may be more than one), then press \'Check\'.\nYou\'ll learn: when while asks its question.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ ดูลูกศรกระโดดกลับขึ้นไปที่บรรทัด while หลังจบแต่ละรอบ\n2) {learner} ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: while ถามคำถามตอนไหน',
      },
      hint: {
        en: 'Count how many times the arrow lands on print("cross"), and how many times it lands on the while line.',
        th: 'นับว่าลูกศรไปที่ print("cross") กี่ครั้ง และไปที่บรรทัด while กี่ครั้ง',
        math: [{ en: 'start → check → body → update → check again …', th: 'ค่าเริ่มต้น → ตรวจ → ทำส่วนในลูป → อัปเดต (update: เปลี่ยนเป็นค่าใหม่) → ตรวจอีกครั้ง …' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'The condition is checked before every round, and one last time when it is False.', th: 'Python ตรวจเงื่อนไขก่อนทุกรอบ และตรวจอีกครั้งสุดท้ายตอนเป็น False' }, note: { en: 'Yes: crossed is 0, 1, 2 (True) and then 3 (False), so it is checked 4 times and the body runs 3 times.', th: 'ใช่ crossed เป็น 0, 1, 2 (True) แล้วเป็น 3 (False) จึงตรวจ 4 ครั้ง และทำส่วนในลูป 3 ครั้ง' } },
        { id: 'b', text: { en: 'The body runs 4 times.', th: 'ส่วนในลูปทำงาน 4 ครั้ง' }, note: { en: 'Count how many times cross shows on the screen: a check that is False does not start a round.', th: 'นับดูว่าจอขึ้น cross กี่ครั้ง การตรวจที่เป็น False จะไม่เริ่มรอบใหม่' } },
        { id: 'c', text: { en: 'crossed = crossed + 1 is the update: without it, crossed stays 0 and the loop never ends.', th: 'crossed = crossed + 1 คือการอัปเดต ถ้าไม่มี crossed จะเป็น 0 ตลอด และลูปไม่มีวันจบ' }, note: { en: 'Yes: the update moves the counter towards the stop.', th: 'ใช่ การอัปเดตพาตัวนับไปสู่จุดหยุด' } },
        { id: 'd', text: { en: 'print("bank:", crossed) runs once in every round.', th: 'print("bank:", crossed) ทำงานรอบละครั้ง' }, note: { en: 'It has no indent, so it is after the loop and runs once: bank: 3.', th: 'บรรทัดนี้ไม่ได้ย่อหน้า จึงอยู่หลังลูป และทำงานครั้งเดียว: bank: 3' } },
      ] },
    },
    {
      id: 'after', phase: 'practise', program: 'after', points: 2,
      prompt: {
        en: 'Work out what shows on the screen after the loop.\nk jumps by 4 in every round.\nPick 1 card, then press \'Check\'.\nYou\'ll learn: to find a box\'s value after the loop ends.',
        th: 'ลองคิดว่าหลังลูปจบ จอจะขึ้นอะไร\nk เพิ่มขึ้นทีละ 4 ทุกรอบ\n{learner} เลือก 1 การ์ด แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: หาค่าในกล่องหลังลูปจบ',
      },
      hint: {
        en: 'Write k after each round until k < 10 is False.',
        th: 'เขียนค่า k หลังจบแต่ละรอบ จนกว่า k < 10 จะเป็น False',
        math: [{ en: 'the value after the loop is the first value that makes the condition False', th: 'ค่าหลังลูปคือค่าแรกที่ทำให้เงื่อนไขเป็น False' }],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '9', th: '9' }, note: { en: '9 < 10 is still True, so the loop runs again. Keep going until k < 10 is False.', th: '9 < 10 ยังเป็น True ลูปจึงทำอีกรอบ ไล่ต่อไปจนกว่า k < 10 จะเป็น False' } },
        { id: 'b', text: { en: '10', th: '10' }, note: { en: 'k never equals 10: it jumps by 4. The value after the loop is the first one that fails k < 10.', th: 'k ไม่เคยเท่ากับ 10 เพราะกระโดดทีละ 4 ค่าหลังลูปคือค่าแรกที่ทำให้ k < 10 ไม่จริง' } },
        { id: 'c', text: { en: '13', th: '13' }, note: { en: 'k goes 1 → 5 → 9 → 13. 13 < 10 is False, so the loop stops, and 13 stays in k.', th: 'k เป็น 1 → 5 → 9 → 13 แล้ว 13 < 10 เป็น False ลูปจึงหยุด และ k ยังเป็น 13' } },
        { id: 'd', text: { en: '3', th: '3' }, note: { en: '3 is the number of rounds, but print shows k.', th: '3 คือจำนวนรอบ แต่ print แสดงค่า k' } },
      ] },
    },
    {
      id: 'countdown', phase: 'learn', program: 'countdown', runner: 'countdown', points: 2,
      prompt: {
        en: '1) Press \'Next line\' to the end. Watch the boxes x and count after every round.\n2) Tick every true sentence (there may be more than one), then press \'Check\'.\nYou\'ll learn: to follow two boxes that change in every round.',
        th: '1) กด \'บรรทัดถัดไป\' จนจบ ดูกล่อง x และ count หลังจบแต่ละรอบ\n2) {learner} ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'\nสิ่งที่จะได้เรียนรู้: ติดตามกล่อง 2 กล่องที่เปลี่ยนค่าทุกรอบ',
      },
      hint: {
        en: 'The condition asks about x, so follow x round by round, and count beside it.',
        th: 'เงื่อนไขถามถึง x ดังนั้นไล่ค่า x ทีละรอบ แล้วดู count ไปพร้อมกัน',
        math: [
          { en: 'x: 10 → 7 → 4 → 1 → -2', th: 'x: 10 → 7 → 4 → 1 → -2' },
          { en: 'count: 0 → 1 → 2 → 3 → 4', th: 'count: 0 → 1 → 2 → 3 → 4' },
        ],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'count tells how many rounds ran: 4.', th: 'count บอกว่าลูปทำงานกี่รอบ: 4 รอบ' }, note: { en: 'Yes: x goes 10 → 7 → 4 → 1 → -2, and count goes up once in each round.', th: 'ใช่ x เป็น 10 → 7 → 4 → 1 → -2 และ count เพิ่มขึ้นรอบละครั้ง' } },
        { id: 'b', text: { en: 'The loop stops exactly when x reaches 0.', th: 'ลูปหยุดตอน x เป็น 0 พอดี' }, note: { en: 'x jumps from 1 to -2 and never equals 0. The loop stops at the first value where x > 0 is False.', th: 'x กระโดดจาก 1 ไปเป็น -2 ไม่เคยเท่ากับ 0 ลูปหยุดที่ค่าแรกที่ทำให้ x > 0 เป็น False' } },
        { id: 'c', text: { en: 'x and count each change once per round.', th: 'x และ count เปลี่ยนค่ารอบละครั้งทั้งคู่' }, note: { en: 'Yes: both lines are in the body (the same indent).', th: 'ใช่ ทั้งสองบรรทัดอยู่ในส่วนที่ทำซ้ำ (ย่อหน้าเท่ากัน)' } },
        { id: 'd', text: { en: 'count = count + 1 is the line that makes this loop end.', th: 'count = count + 1 คือบรรทัดที่ทำให้ลูปนี้จบ' }, note: { en: 'The condition asks about x, so x = x - 3 is the update that ends it. count only keeps the log.', th: 'เงื่อนไขถามถึง x ดังนั้นบรรทัดที่ทำให้ลูปจบคือ x = x - 3 ส่วน count แค่จดจำนวนรอบ' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: {
        en: 'Pick the sign that makes the screen show 12.\nOne sign is missing on line 2 (the ____).\nPress \'Check\'. If it is not right, you will see what that sign really does, and you can try another.\nYou\'ll learn: how the sign in the while question decides when the loop stops.',
        th: 'เลือกเครื่องหมายที่ทำให้จอขึ้น 12\nบรรทัด 2 มีเครื่องหมายหายไป 1 ตัว (ตรง ____)\n{learner} กด \'ตรวจคำตอบ\' ถ้ายังไม่ใช่ จะได้เห็นว่าเครื่องหมายนั้นทำให้เกิดอะไร แล้วลองตัวอื่นได้\nสิ่งที่จะได้เรียนรู้: เครื่องหมายในคำถามของ while บอกว่าลูปจะหยุดเมื่อไร',
      },
      hint: {
        en: 'Write n at every check: 0, 4, 8, 12. Which sign stops the loop when n is 12?',
        th: 'เขียนค่า n ทุกครั้งที่ตรวจ: 0, 4, 8, 12 เครื่องหมายไหนทำให้ลูปหยุดตอน n เป็น 12',
        math: [{ en: 'the loop stops at the first check that is False', th: 'ลูปหยุดที่การตรวจครั้งแรกที่เป็น False' }],
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'le', text: { en: '<=', th: '<=' }, note: { en: '12 <= 12 is True, so there is one more round: 16.', th: '12 <= 12 เป็น True จึงมีอีกหนึ่งรอบ: 16' } },
        { id: 'lt', text: { en: '<', th: '<' }, note: { en: 'n: 0 → 4 → 8 → 12. 12 < 12 is False, so it stops at 12.', th: 'n: 0 → 4 → 8 → 12 แล้ว 12 < 12 เป็น False จึงหยุดที่ 12' } },
        { id: 'gt', text: { en: '>', th: '>' }, note: { en: '0 > 12 is False at the very first check, so the body never runs. (Lesson 2 comes back to this.)', th: '0 > 12 เป็น False ตั้งแต่การตรวจครั้งแรก ส่วนในลูปจึงไม่ได้ทำงานเลย (บทที่ 2 จะกลับมาดูเรื่องนี้)' } },
      ] },
    },
    {
      id: 'upto', phase: 'practise', program: 'upto', points: 3,
      prompt: {
        en: 'Work out in your head what this program shows on the screen, and type only that in the box.\nThe print inside the loop runs once per round, and the print after the loop runs once.\nType one line for each time print runs, in order, with no quotes. Don\'t copy the code.\nExample of the format: print(10, 20) then print(30) shows 10 20 on the first line and 30 on the next.\nPress \'Check\'. It compares each line you type with what the program really shows.\nYou\'ll learn: to run a loop in your head.',
        th: 'ลองคิดในใจว่าโปรแกรมนี้จะขึ้นอะไรบนจอ แล้วพิมพ์ลงช่องเฉพาะสิ่งนั้น\nprint ที่อยู่ในลูปทำงานรอบละครั้ง ส่วน print หลังลูปทำงานครั้งเดียว\nprint ทำงาน 1 ครั้ง = 1 บรรทัด พิมพ์เรียงตามลำดับ ไม่ต้องใส่เครื่องหมายคำพูด และไม่ต้องลอกโค้ด\nตัวอย่างรูปแบบ: print(10, 20) แล้ว print(30) จอขึ้น 10 20 ในบรรทัดแรก และ 30 ในบรรทัดถัดไป\n{learner} กด \'ตรวจคำตอบ\' ระบบจะเทียบทีละบรรทัดกับสิ่งที่โปรแกรมขึ้นบนจอจริง\nสิ่งที่จะได้เรียนรู้: ไล่ลูปในใจทีละรอบ',
      },
      hint: {
        en: 'Write x at every check, and say True or False for each one.',
        th: 'เขียนค่า x ทุกครั้งที่ตรวจ แล้วบอกว่าแต่ละครั้งเป็น True หรือ False',
        math: [
          { en: '<= counts 11 too: 11 <= 11 is True', th: '<= นับ 11 ด้วย: 11 <= 11 เป็น True' },
          { en: 'the value after the loop is the first one that fails', th: 'ค่าหลังลูปคือค่าแรกที่ไม่ผ่าน' },
        ],
      },
      ask: { kind: 'console' },
    },
    {
      id: 'fix', phase: 'fix', points: 5,
      prompt: {
        en: 'Fix this program so Nana can log the crossing. The program in the editor has more than one bug.\nRead: n, the zebras waiting (a whole number, at least 1).\nWork out: each zebra takes 3 minutes to cross.\nPrint one line: the number that crossed, then the total minutes.\nExample: we enter 4, so the screen should show 4 12.\nPress \'Run\' to see what happens now, then fix the bugs.\nPress \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to find and fix bugs in a while loop.',
        th: 'แก้โปรแกรมนี้ให้นานาจดบันทึกการข้ามแม่น้ำได้ โปรแกรมในช่องโค้ดมีบั๊ก (bug: จุดที่ผิดในโปรแกรม) มากกว่า 1 ที่\nรับค่า: n คือจำนวนม้าลายที่รออยู่ (เลขจำนวนเต็ม อย่างน้อย 1)\nคำนวณ: ม้าลายแต่ละตัวใช้เวลาข้าม 3 นาที\nแสดงผล: ให้จอขึ้น 1 บรรทัด คือจำนวนที่ข้ามไปแล้ว ตามด้วยเวลารวมเป็นนาที\nตัวอย่าง: เราป้อน 4 จอจึงควรขึ้น 4 12\n{learner} กด \'รัน\' ดูก่อนว่าตอนนี้เกิดอะไรขึ้น แล้วแก้บั๊กให้ครบ\nกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: หาและแก้บั๊กในลูป while',
      },
      hint: {
        en: 'Read the error first: which line stops? After each fix, press \'Run\' again. If the program then never finishes, look at which lines really belong to the loop.',
        th: 'อ่านข้อความแจ้งข้อผิดพลาดก่อนว่าหยุดที่บรรทัดไหน แก้แต่ละครั้งแล้วกด \'รัน\' ใหม่ ถ้าโปรแกรมทำงานไม่จบ ให้ดูว่าบรรทัดไหนอยู่ในลูปจริง ๆ',
        math: [
          { en: 'A while line ends with a colon :', th: 'บรรทัด while ต้องลงท้ายด้วยโคลอน :' },
          { en: 'The body = the lines with the same indent under while', th: 'ส่วนที่ทำซ้ำ = บรรทัดที่ย่อหน้าเท่ากันใต้ while' },
          { en: 'The update must be inside the body, or the counter never moves', th: 'บรรทัดอัปเดตต้องอยู่ในลูป ไม่อย่างนั้นตัวนับไม่ขยับเลย' },
        ],
      },
      ask: { kind: 'code', mode: 'fix',
        starter: 'n = int(input())\ncrossed = 0\nminutes = 0\nwhile crossed < n\n    minutes = minutes + 3\ncrossed = crossed + 1\nprint(crossed, minutes)\n',
        visibleCases: [{ id: 'case-1', input: ['4'], expected: ['4 12'] }], skeleton: 'n = int(input())\ncrossed = 0\nminutes = 0\n# check: what must a while line end with?\nwhile crossed < n___\n    minutes = minutes + 3\n# check: is this line inside the loop? Count the spaces in front of it.\n___crossed = crossed + 1\nprint(crossed, minutes)\n', skeletonTh: 'n = int(input())\ncrossed = 0\nminutes = 0\n# ตรวจดู: บรรทัด while ต้องลงท้ายด้วยอะไร\nwhile crossed < n___\n    minutes = minutes + 3\n# ตรวจดู: บรรทัดนี้อยู่ในลูปหรือเปล่า นับช่องว่างข้างหน้าดู\n___crossed = crossed + 1\nprint(crossed, minutes)\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: {
        en: 'Write a program that counts Pong\'s hops along the stepping stones, 4 stones at a time. The editor already has 3 comment lines (they start with #) that list the steps.\nRead: the start x (a whole number).\nWork out: add 4 to x until x is above 30, and count the rounds.\nPrint one line: the count, then x.\nExample: we enter 19, so the screen should show 3 31.\nPress \'Run\' to try it.\nPress \'Check\'. It also tries your program with other inputs you can\'t see.\nYou\'ll learn: to write a while loop that counts its rounds.',
        th: 'เขียนโปรแกรมนับว่าป๋องกระโดดไปตามก้อนหินกี่ครั้ง ครั้งละ 4 ก้อน ในช่องโค้ดมีบรรทัดที่ขึ้นต้นด้วย # บอกขั้นตอนไว้ 3 ขั้น\nรับค่า: ค่าเริ่มต้น x (เลขจำนวนเต็ม)\nคำนวณ: บวก 4 ให้ x ไปเรื่อย ๆ จนกว่า x จะเกิน 30 และนับจำนวนรอบไว้\nแสดงผล: ให้จอขึ้น 1 บรรทัด คือจำนวนรอบ ตามด้วยค่า x\nตัวอย่าง: เราป้อน 19 จอจึงควรขึ้น 3 31\n{learner} กด \'รัน\' เพื่อลองดู\nกด \'ตรวจคำตอบ\' ระบบจะลองโปรแกรมนี้กับข้อมูลอื่นที่มองไม่เห็นด้วย\nสิ่งที่จะได้เรียนรู้: เขียนลูป while ที่นับจำนวนรอบ',
      },
      hint: {
        en: 'Start a counter at 0 before the loop. The loop keeps going while x is not above 30 yet, and the print goes after it.',
        th: 'เริ่มตัวนับที่ 0 ก่อนลูป ถ้า x ยังไม่เกิน 30 ลูปก็ทำต่อไป และ print อยู่หลังลูป',
        math: [
          { en: 'until above 30 = keep going while x <= 30', th: 'จนกว่าจะเกิน 30 = ถ้า x <= 30 ยังจริง ก็ทำต่อไป' },
          { en: 'the count goes up by 1 in every round', th: 'ตัวนับเพิ่มขึ้น 1 ทุกรอบ' },
          { en: 'print after the loop, so it runs once', th: 'print หลังลูป จึงทำงานครั้งเดียว' },
        ],
      },
      ask: { kind: 'code', mode: 'write',
        starter: '# 1. Read the start x (a whole number)\n\n# 2. Add 4 to x until x is above 30, counting the rounds\n\n# 3. Print the count and x on one line\n',
        visibleCases: [{ id: 'case-1', input: ['19'], expected: ['3 31'] }], skeleton: '# 1. Read the start x\nx = int(input())\ncount = 0\n# 2. Keep going while x is not above 30 yet\nwhile x ___ 30:\n    x = x + ___\n    count = ___\n# 3. After the loop: the count, then x\nprint(count, x)\n', skeletonTh: '# 1. รับค่าเริ่มต้น x\nx = int(input())\ncount = 0\n# 2. ถ้า x ยังไม่เกิน 30 ก็ทำต่อไปเรื่อย ๆ\nwhile x ___ 30:\n    x = x + ___\n    count = ___\n# 3. หลังลูป: จำนวนรอบ แล้วตามด้วย x\nprint(count, x)\n' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 selection test 2569, question 30: the code (spacing as printed) and the 4 choices as printed.', th: 'ข้อสอบคัดเลือกค่าย 1 สอวน. 2569 ข้อ 30: โค้ด (เว้นวรรคตามที่พิมพ์) และตัวเลือกทั้ง 4 ข้อตามที่พิมพ์ในข้อสอบ' },
      prompt: {
        en: 'Work out what shows on the screen after the loop.\nThis challenge comes from a real POSN paper. Each round adds 1 to counter and 3 to x.\nPick 1 card, then press \'Check\'. Stuck? Open \'Hint 1\' below.\nYou\'ll learn: to follow two boxes through a loop from a real exam.',
        th: 'ลองคิดว่าหลังลูปจบ จอจะขึ้นอะไร\nโจทย์ท้าทายนี้มาจากข้อสอบ สอวน. จริง แต่ละรอบ counter เพิ่ม 1 และ x เพิ่ม 3\n{learner} เลือก 1 การ์ด แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย\nสิ่งที่จะได้เรียนรู้: ไล่ค่า 2 กล่องในลูปจากข้อสอบจริง',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '5 20', th: '5 20' }, note: { en: 'Count the rounds again: write x at every check and count the checks that are True.', th: 'ลองนับรอบใหม่: เขียนค่า x ทุกครั้งที่ตรวจ แล้วนับว่าเงื่อนไขเป็น True กี่ครั้ง' } },
        { id: 'b', text: { en: '5 23', th: '5 23' }, note: { en: 'Both numbers are off. Write x at every check, count the True checks, and see where < stops the loop.', th: 'ผิดทั้งสองค่า ลองเขียนค่า x ทุกครั้งที่ตรวจ นับครั้งที่เป็น True แล้วดูว่า < ทำให้ลูปหยุดตรงไหน' } },
        { id: 'c', text: { en: '6 20', th: '6 20' }, note: { en: 'Right: x goes 2 → 5 → 8 → 11 → 14 → 17 → 20 in 6 rounds. 20 < 20 is False, so the loop stops with x = 20.', th: 'ถูกต้อง: x เป็น 2 → 5 → 8 → 11 → 14 → 17 → 20 ใน 6 รอบ แล้ว 20 < 20 เป็น False ลูปจึงหยุดตอน x = 20' } },
        { id: 'd', text: { en: '6 23', th: '6 23' }, note: { en: 'That x needs one round too many. Check the last x the loop reaches: does x < 20 still let it run again?', th: 'ค่า x นี้ต้องทำเกินไป 1 รอบ ลองดูค่า x สุดท้ายที่ลูปไปถึง: x < 20 ยังให้ทำอีกรอบไหม' } },
      ] },
    },
  ],
  hints: [
    { en: 'Each round adds 1 to counter and 3 to x. The loop stops at the first x that fails x < 20.', th: 'แต่ละรอบ counter เพิ่ม 1 และ x เพิ่ม 3 ลูปหยุดที่ค่า x ตัวแรกที่ทำให้ x < 20 ไม่จริง',
      math: [
        { en: 'after k rounds: counter = k, x = 2 + 3k', th: 'หลัง k รอบ: counter = k และ x = 2 + 3k' },
        { en: 'after k rounds x = 2 + 3k; the loop stops the first time x < 20 is False', th: 'หลัง k รอบ x = 2 + 3k ลูปหยุดครั้งแรกที่ x < 20 เป็น False' },
      ] },
    { en: 'Round by round:', th: 'คิดทีละรอบ:',
      math: [
        { en: 'x: 2 → 5 → 8 → 11 → 14 → 17 → 20', th: 'x: 2 → 5 → 8 → 11 → 14 → 17 → 20' },
        { en: 'counter: 0 → 1 → 2 → 3 → 4 → 5 → 6', th: 'counter: 0 → 1 → 2 → 3 → 4 → 5 → 6' },
        { en: 'by the formula: 2 + 3k ≥ 20 → k ≥ 6 → k = 6, x = 2 + 18 = 20', th: 'คิดด้วยสูตร: 2 + 3k ≥ 20 → k ≥ 6 → k = 6, x = 2 + 18 = 20' },
        { en: '20 < 20 is False → print shows 6 20. Answer: C (ค)', th: '20 < 20 เป็น False → จอขึ้น 6 20 (ข้อ ค)' },
      ] },
  ],
  recap: {
    en: 'A while loop asks its question before every round. The indented body runs again while the answer is True. The update line inside the body moves the counter towards the stop; if it sits outside the body, the loop never ends. After the loop, the counter\'s box holds the first value that made the question False. \'Check\' only looks at the screen, so a program with no loop could print the same line. But this lesson is about the loop: it works for any number of zebras.',
    th: 'while ถามคำถามก่อนเริ่มทุกรอบ ถ้าคำตอบยังเป็น True ส่วนที่ย่อหน้าจะทำซ้ำไปเรื่อย ๆ บรรทัดอัปเดตที่อยู่ในลูปพาตัวนับไปหาจุดหยุด ถ้าบรรทัดนี้อยู่นอกลูป ลูปจะไม่มีวันจบ พอลูปจบ กล่องตัวนับจะเก็บค่าแรกที่ทำให้คำถามเป็น False ปุ่ม \'ตรวจคำตอบ\' ดูแค่สิ่งที่ขึ้นบนจอ โปรแกรมที่ไม่มีลูปก็อาจทำให้จอขึ้นแบบเดียวกันได้ แต่บทนี้ฝึกลูป เพราะลูปใช้ได้กับม้าลายกี่ตัวก็ได้',
  },
  notePrompt: { en: 'How do you find the value of x after a while loop?', th: 'หาค่า x หลังลูป while จบได้อย่างไร' },
  trap: {
    line: 3, code: 'while x < 20:', habit: null,
    trap: { en: 'Counting the rounds by eye gives 5, or the loop seems to run once more when x is 20, so x ends at 23.', th: 'นับรอบแล้วได้ 5 รอบ หรือคิดว่าตอน x เป็น 20 ลูปยังทำอีกรอบ จน x เป็น 23' },
    rule: { en: 'Write x at every check: 2, 5, 8, 11, 14, 17 pass (6 rounds), and 20 is the first value that makes x < 20 False. The loop stops there, and 20 stays in x.', th: 'เขียนค่า x ทุกครั้งที่ตรวจ: 2, 5, 8, 11, 14, 17 ผ่าน (6 รอบ) และ 20 คือค่าแรกที่ทำให้ x < 20 เป็น False ลูปหยุดตรงนั้น และ x ยังเป็น 20' },
  },
};
