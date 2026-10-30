// PY7 L4: reading a line with split(), and a number's digits through str() (module 7, strings; my 24 Oct 16:38 START). Our
// own programs, fix and write code steps (Show me how full), and a challenge on the POSN camp 1 Bangkok end-of-camp test
// 2566 task 1 and its sample input (the Python and the 4 choices are ours), recorded with CPython
// (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/posn-py7-l4.json, not here.
import type { PyStepsLesson } from './types.ts';

export const posnPy7L4: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py7-l4', module: 'posn-py-strings', order: 4, time: 25, language: 'python',
  title: { en: 'Reading a line: split() and digits', th: 'อ่านทั้งบรรทัด: split() และหลักของตัวเลข' },
  story: {
    en: 'At the garden shop, Nana types a whole line of numbers at once. Pong wants the program to cut the line into pieces, and to read a big number one digit at a time, like letters in a word.',
    th: 'ที่ร้านในสวน นานาพิมพ์ตัวเลขทั้งบรรทัดในครั้งเดียว ป๋องอยากให้โปรแกรมตัดบรรทัดเป็นชิ้น ๆ และอ่านตัวเลขใหญ่ทีละหลัก เหมือนอ่านตัวอักษรในคำ',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'predict', points: 0,
      prompt: {
        en: 'split() cuts a text at the spaces and gives a list of the pieces. What shows on the screen? Pick 1, then press \'Check\'. Just guess, this one has no points.',
        th: 'split() ตัดข้อความตรงช่องว่าง แล้วให้ลิสต์ของชิ้นที่ตัดได้ จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ทายได้เลย ข้อนี้ไม่คิดคะแนน',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '3 7', th: '3 7' }, note: { en: 'Three pieces: "12", "7" and "30". t[1] is the second piece.', th: 'มี 3 ชิ้น: "12", "7" และ "30" t[1] คือชิ้นที่สอง' } },
        { id: 'b', text: { en: '2 7', th: '2 7' }, note: { en: 'len(t) counts the pieces, not the spaces between them.', th: 'len(t) นับจำนวนชิ้น ไม่ใช่จำนวนช่องว่างระหว่างชิ้น' } },
        { id: 'c', text: { en: '3 12', th: '3 12' }, note: { en: 'Indexes start at 0: t[0] is the first piece, so t[1] is the next one.', th: 'เลขตำแหน่งเริ่มที่ 0: t[0] คือชิ้นแรก t[1] จึงเป็นชิ้นถัดไป' } },
        { id: 'd', text: { en: '7 7', th: '7 7' }, note: { en: 'len(t) is how many pieces the list has, not the value of a piece.', th: 'len(t) คือจำนวนชิ้นในลิสต์ ไม่ใช่ค่าของชิ้นใดชิ้นหนึ่ง' } },
      ] },
    },
    {
      id: 'digits', phase: 'learn', program: 'digits', runner: 'digits', points: 2,
      prompt: {
        en: '1) Press \'Next line\' until the program finishes. Watch s and total. 2) Tick every true sentence (there may be more than one), then press \'Check\'.',
        th: '1) กด \'บรรทัดถัดไป\' จนโปรแกรมทำงานจบ ดูค่า s และ total 2) ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ) แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'str(n) turns the number into text, so each digit is one letter of it. int() turns a digit back into a number you can add.',
        th: 'str(n) เปลี่ยนตัวเลขเป็นข้อความ แต่ละหลักจึงเป็นตัวอักษร 1 ตัว ส่วน int() เปลี่ยนหลักกลับเป็นตัวเลขที่บวกได้',
        math: [{ en: '"4" + "0" → "40", int("4") + int("0") → 4', th: '"4" + "0" → "40", int("4") + int("0") → 4' }],
      },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'str(n) turns 4096 into the text "4096", so s[i] is one digit.', th: 'str(n) เปลี่ยน 4096 เป็นข้อความ "4096" s[i] จึงเป็นตัวเลข 1 หลัก' }, note: { en: 'Text has indexes, so s[0] is "4", s[1] is "0" and so on.', th: 'ข้อความมีเลขตำแหน่ง s[0] จึงเป็น "4" s[1] เป็น "0" ไปเรื่อย ๆ' } },
        { id: 'b', text: { en: 'int(s[i]) and s[i] are the same thing.', th: 'int(s[i]) กับ s[i] เป็นสิ่งเดียวกัน' }, note: { en: 's[i] is text, like "9". int(s[i]) is the number 9, which you can add.', th: 's[i] เป็นข้อความ เช่น "9" ส่วน int(s[i]) เป็นตัวเลข 9 ที่บวกได้' } },
        { id: 'c', text: { en: 'len(s) is the number of digits.', th: 'len(s) คือจำนวนหลักของตัวเลข' }, note: { en: 'Each digit is one letter of s, so len(s) counts them.', th: 'แต่ละหลักเป็นตัวอักษร 1 ตัวของ s len(s) จึงนับจำนวนหลัก' } },
        { id: 'd', text: { en: 'The loop reads the digits from the right.', th: 'ลูปอ่านหลักจากทางขวา' }, note: { en: 'i starts at 0, the first letter of s, so the loop reads from the left.', th: 'i เริ่มที่ 0 ซึ่งเป็นตัวอักษรตัวแรกของ s ลูปจึงอ่านจากทางซ้าย' } },
      ] },
    },
    {
      id: 'field', phase: 'practise', program: 'field', points: 2,
      prompt: {
        en: 'We enter 25 30 on one line. split() gives two pieces of text, a and b. What shows on the screen? Pick 1, then press \'Check\'.',
        th: 'ป้อน 25 30 ในบรรทัดเดียว split() ให้ข้อความ 2 ชิ้นคือ a และ b จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: '+ joins two texts side by side, but adds two numbers.',
        th: '+ ต่อข้อความสองชิ้นติดกัน แต่บวกตัวเลขสองตัว',
        math: [{ en: '"1" + "2" → "12", 1 + 2 → 3', th: '"1" + "2" → "12", 1 + 2 → 3' }],
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '55 55', th: '55 55' }, note: { en: 'a and b are text, so a + b joins them side by side.', th: 'a และ b เป็นข้อความ a + b จึงต่อทั้งคู่ติดกัน' } },
        { id: 'b', text: { en: '2530 55', th: '2530 55' }, note: { en: 'a + b joins the texts. int(a) + int(b) adds the numbers.', th: 'a + b ต่อข้อความ ส่วน int(a) + int(b) บวกตัวเลข' } },
        { id: 'c', text: { en: '2530 2530', th: '2530 2530' }, note: { en: 'int() turns the texts into numbers, and + adds numbers.', th: 'int() เปลี่ยนข้อความเป็นตัวเลข และ + บวกตัวเลข' } },
        { id: 'd', text: { en: '25 30 55', th: '25 30 55' }, note: { en: 'Joining texts puts no space between them.', th: 'การต่อข้อความไม่ใส่ช่องว่างคั่น' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: {
        en: 'One sign is missing on line 4 (the ____). Pick the sign that makes the screen show 5, the 2nd digit counting from 1. Then press \'Check\'. If it is not right, you will see what that sign really does, and you can try another.',
        th: 'บรรทัด 4 มีเครื่องหมายหายไป 1 ตัว (ตรง ____) {learner} เลือกเครื่องหมายที่ทำให้จอขึ้น 5 ซึ่งเป็นหลักที่ 2 เมื่อนับจาก 1 แล้วกด \'ตรวจคำตอบ\' ถ้ายังไม่ใช่ จะได้เห็นว่าเครื่องหมายนั้นทำให้เกิดอะไร แล้วลองตัวอื่นได้',
      },
      hint: {
        en: 'People count digits from 1, but Python counts places from 0.',
        th: 'คนนับหลักเริ่มจาก 1 แต่ Python นับตำแหน่งเริ่มจาก 0',
        math: [{ en: 'the 1st digit → s[0]', th: 'หลักที่ 1 → s[0]' }],
      },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'plus', text: { en: '+', th: '+' }, note: { en: 'x + 1 is 3, and "750" has places 0, 1 and 2 only, so s[3] is past the end: IndexError.', th: 'x + 1 ได้ 3 แต่ "750" มีแค่ตำแหน่ง 0, 1 และ 2 s[3] จึงเลยปลายข้อความ: IndexError' } },
        { id: 'minus', text: { en: '-', th: '-' }, note: { en: 'The 2nd digit counting from 1 is at place x - 1 counting from 0.', th: 'หลักที่ 2 เมื่อนับจาก 1 อยู่ที่ตำแหน่ง x - 1 เมื่อนับจาก 0' } },
        { id: 'times', text: { en: '*', th: '*' }, note: { en: 'x * 1 is still 2, and s[2] is the last digit.', th: 'x * 1 ยังเป็น 2 และ s[2] คือหลักสุดท้าย' } },
      ] },
    },
    {
      id: 'fix', phase: 'fix', points: 5,
      prompt: {
        en: 'Nana types prices on one line. The program should show how many prices there are and their total. In the example we enter 4 10 6, so the screen should show 3 20. Press \'Run\' first, fix the bugs, then press \'Check\'. Careful: there is more than one bug.',
        th: 'นานาพิมพ์ราคาในบรรทัดเดียว โปรแกรมควรแสดงจำนวนราคาและผลรวม ในตัวอย่าง ป้อน 4 10 6 จอจึงควรขึ้น 3 20 {learner} กด \'รัน\' ดูก่อน แก้บั๊กให้ถูก แล้วกด \'ตรวจคำตอบ\' ระวังนะ บั๊กมีมากกว่า 1 ที่',
      },
      hint: {
        en: 'Press \'Run\' and read the error. split without () is not called at all. And a piece of text cannot be added to a number until int() turns it into one.',
        th: 'กด \'รัน\' แล้วอ่านข้อความแจ้งข้อผิดพลาด split ที่ไม่มี () ยังไม่ถูกเรียกใช้เลย และข้อความบวกกับตัวเลขไม่ได้ จนกว่า int() จะเปลี่ยนเป็นตัวเลข',
        math: [
          { en: 'input().split() → a list of texts', th: 'input().split() → ลิสต์ของข้อความ' },
          { en: 'int("10") → 10', th: 'int("10") → 10' },
        ],
      },
      ask: { kind: 'code', mode: 'fix',
        starter: 't = input().split\ns = 0\ni = 0\nwhile i < len(t):\n    s = s + t[i]\n    i = i + 1\nprint(len(t), s)\n',
        visibleCases: [{ id: 'case-1', input: ['4 10 6'], expected: ['3 20'] }], skeleton: '# check: is split really called?\nt = input().___\ns = 0\ni = 0\nwhile i < len(t):\n    # check: can text be added to a number?\n    s = s + ___\n    i = i + 1\nprint(len(t), s)\n', skeletonTh: '# ตรวจดู: split ถูกเรียกใช้จริงไหม\nt = input().___\ns = 0\ni = 0\nwhile i < len(t):\n    # ตรวจดู: ข้อความบวกกับตัวเลขได้ไหม\n    s = s + ___\n    i = i + 1\nprint(len(t), s)\n' },
    },
    {
      id: 'write', phase: 'write', points: 5,
      prompt: {
        en: 'Write a program that reads a word and a number k on one line, then shows the k-th letter of the word, counting from 1. If the word has fewer than k letters, show _ instead. In the example we enter PYTHON 3, so the screen should show T. Press \'Run\' to try it, then press \'Check\'.',
        th: '{learner} ช่วยเขียนโปรแกรมที่รับคำและตัวเลข k ในบรรทัดเดียว แล้วแสดงตัวอักษรตัวที่ k ของคำ โดยนับจาก 1 ถ้าคำมีตัวอักษรน้อยกว่า k ตัว ให้แสดง _ แทน ในตัวอย่าง ป้อน PYTHON 3 จอควรขึ้น T กด \'รัน\' เพื่อลองดู แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'split() gives two texts. Turn k into a number with int(), check it against len(w), then remember that the 1st letter is w[0].',
        th: 'split() ให้ข้อความ 2 ชิ้น เปลี่ยน k เป็นตัวเลขด้วย int() เทียบกับ len(w) แล้วอย่าลืมว่าตัวอักษรตัวที่ 1 คือ w[0]',
        math: [{ en: 'the k-th letter → w[k - 1]', th: 'ตัวอักษรตัวที่ k → w[k - 1]' }],
      },
      ask: { kind: 'code', mode: 'write',
        starter: '# 1. Read the word and k\n\n# 2. Is the word long enough?\n\n# 3. Print the k-th letter, or _\n',
        visibleCases: [{ id: 'case-1', input: ['PYTHON 3'], expected: ['T'] }], skeleton: '# 1. Read the word and k\nw, k = input().split()\nk = ___\n# 2. Is the word long enough?\nif k > len(w):\n    print(___)\nelse:\n    # 3. The k-th letter, counting from 1\n    print(w[___])\n', skeletonTh: '# 1. รับคำและ k\nw, k = input().split()\nk = ___\n# 2. คำยาวพอไหม\nif k > len(w):\n    print(___)\nelse:\n    # 3. ตัวอักษรตัวที่ k เมื่อนับจาก 1\n    print(w[___])\n' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      source: { en: 'POSN camp 1 Bangkok end-of-camp test 2566, task 1: the task and its sample input as printed; the Python and the 4 choices are ours.', th: 'ข้อสอบปลายค่าย 1 สอวน. ศูนย์กรุงเทพฯ 2566 ข้อ 1: โจทย์และข้อมูลตัวอย่างตามที่พิมพ์ ส่วนโค้ด Python และตัวเลือกทั้ง 4 ข้อเป็นของเรา' },
      prompt: {
        en: 'Challenge from the POSN camp! The program reads a, b and x on three lines, multiplies a by b, and shows the x-th digit of the answer counting from 1, or _ if the answer is too short. We enter 3456, 986 and 5. What shows on the screen? Pick 1 card, then press \'Check\'. Stuck? Open \'Hint 1\' below.',
        th: 'โจทย์ท้าทายจากค่าย สอวน.! โปรแกรมรับ a, b และ x ทีละบรรทัด คูณ a กับ b แล้วแสดงหลักที่ x ของผลคูณเมื่อนับจาก 1 หรือ _ ถ้าผลคูณสั้นเกินไป ป้อน 3456, 986 และ 5 จอจะขึ้นอะไร {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\' ติดตรงไหน เปิด \'คำใบ้ 1\' ด้านล่างได้เลย',
      },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '7', th: '7' }, note: { en: 'Count the digits again from the left. The 1st digit is s[0].', th: 'ลองนับหลักใหม่จากทางซ้าย หลักที่ 1 คือ s[0]' } },
        { id: 'b', text: { en: '6', th: '6' }, note: { en: 'The product has 7 digits, so the program prints s[x - 1], the 5th digit.', th: 'ผลคูณมี 7 หลัก โปรแกรมจึงพิมพ์ s[x - 1] ซึ่งเป็นหลักที่ 5' } },
        { id: 'c', text: { en: '1', th: '1' }, note: { en: 'That is s[x]. The program prints s[x - 1], because places start at 0.', th: 'นั่นคือ s[x] โปรแกรมพิมพ์ s[x - 1] เพราะตำแหน่งเริ่มที่ 0' } },
        { id: 'd', text: { en: '_', th: '_' }, note: { en: '3456 * 986 has more than 5 digits, so x > len(s) is False.', th: '3456 * 986 มีมากกว่า 5 หลัก x > len(s) จึงเป็น False' } },
      ] },
    },
  ],
  hints: [
    { en: 'Work out a * b first, then turn it into text and count its digits from the left, starting at 1.', th: 'หา a * b ก่อน แล้วเปลี่ยนเป็นข้อความ และนับหลักจากทางซ้ายโดยเริ่มที่ 1',
      math: [{ en: 'a = 3456, b = 986, x = 5', th: 'a = 3456, b = 986, x = 5' }] },
    { en: 'Step by step:', th: 'คิดทีละขั้น:',
      math: [
        { en: '3456 * 986 = 3407616, so s = "3407616"', th: '3456 * 986 = 3407616 ดังนั้น s = "3407616"' },
        { en: 'len(s) = 7, and 5 > 7 is False', th: 'len(s) = 7 และ 5 > 7 เป็น False' },
        { en: 's[4] = 6. Answer: B (ข)', th: 's[4] = 6 (ข้อ ข)' },
      ] },
  ],
  recap: {
    en: 'input().split() cuts a line into a list of texts at the spaces. + joins texts but adds numbers, so use int() before you add. str(n) turns a number into text, so you can read its digits by index. People count from 1 and Python counts from 0: the k-th digit is s[k - 1].',
    th: 'input().split() ตัดบรรทัดตรงช่องว่างเป็นลิสต์ของข้อความ + ต่อข้อความแต่บวกตัวเลข จึงต้องใช้ int() ก่อนบวก str(n) เปลี่ยนตัวเลขเป็นข้อความ จึงอ่านแต่ละหลักด้วยเลขตำแหน่งได้ คนนับจาก 1 แต่ Python นับจาก 0: หลักที่ k คือ s[k - 1]',
  },
  notePrompt: { en: 'When do you need int(), and when do you need str()?', th: 'เมื่อไรต้องใช้ int() และเมื่อไรต้องใช้ str()' },
  trap: {
    line: 8, code: '    print(s[x - 1])', habit: null,
    trap: { en: 'Reading s[x] for the x-th digit, forgetting that places start at 0.', th: 'อ่าน s[x] เป็นหลักที่ x โดยลืมว่าตำแหน่งเริ่มที่ 0' },
    rule: { en: 'The x-th item counting from 1 is at place x - 1.', th: 'ตัวที่ x เมื่อนับจาก 1 อยู่ที่ตำแหน่ง x - 1' },
  },
};
