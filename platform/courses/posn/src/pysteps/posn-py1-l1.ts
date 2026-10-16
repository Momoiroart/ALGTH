// PY1 L1 (stepping stone, no paper question): boxes, text and the input surprise. Our own programs, recorded with
// CPython (scripts/py-run-steps.py); the right answers are in pysteps-keys/posn-py1-l1.json, not here.
import type { PyStepsLesson } from './types.ts';

export const posnPy1L1: PyStepsLesson = {
  format: 'py-steps', id: 'posn-py1-l1', module: 'posn-py-values', order: 1, time: 15, language: 'python',
  title: { en: 'Boxes, text and the input surprise', th: 'กล่อง ข้อความ และเรื่องแปลกของ input' },
  story: {
    en: 'Wun wants a program that adds two ages. Let us see what Python really does with what we type.',
    th: 'วุ่นอยากได้โปรแกรมบวกอายุสองคน มาดูกันว่า Python ทำอะไรกับสิ่งที่เราพิมพ์จริง ๆ',
  },
  steps: [
    {
      id: 'predict', phase: 'predict', program: 'ages', points: 0,
      prompt: { en: 'The program asks for two ages. We type 5, then 7. What does it print?', th: 'โปรแกรมถามอายุสองครั้ง เราพิมพ์ 5 แล้วพิมพ์ 7 โปรแกรมพิมพ์อะไรออกมา' },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: '12', th: '12' }, note: { en: 'That would be number adding. Look at what input() hands back.', th: 'แบบนั้นคือการบวกตัวเลข ลองดูว่า input() ส่งค่าอะไรกลับมา' } },
        { id: 'b', text: { en: '57', th: '57' }, note: { en: 'input() gives text, and + on two texts joins them: "5" then "7".', th: 'input() ให้ค่าเป็นข้อความ และ + กับข้อความสองอันคือการต่อกัน: "5" ต่อด้วย "7"' } },
        { id: 'c', text: { en: '5 7', th: '5 7' }, note: { en: 'Joining text adds no space between the parts.', th: 'การต่อข้อความไม่ได้เติมช่องว่างให้' } },
        { id: 'd', text: { en: 'An error', th: 'เกิดข้อผิดพลาด' }, note: { en: 'Two texts can be joined with +, so nothing goes wrong here.', th: 'ข้อความสองอันใช้ + ต่อกันได้ จึงไม่มีข้อผิดพลาด' } },
      ] },
    },
    {
      id: 'boxes', phase: 'learn', program: 'ages', runner: 'ages', points: 2,
      prompt: { en: 'Step through the program and watch the boxes. Tick every true sentence.', th: 'กดดูโปรแกรมทีละบรรทัด แล้วสังเกตกล่อง เลือกทุกข้อที่ถูก' },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'input() always hands back text.', th: 'input() ส่งค่ากลับมาเป็นข้อความเสมอ' }, note: { en: 'Yes: the box shows \'5\' with quotes, so it is text.', th: 'ใช่ กล่องแสดง \'5\' มีเครื่องหมายคำพูด จึงเป็นข้อความ' } },
        { id: 'b', text: { en: 'Box a holds the number 5.', th: 'กล่อง a เก็บตัวเลข 5' }, note: { en: 'The quotes in the box say it is the text \'5\', not the number.', th: 'เครื่องหมายคำพูดในกล่องบอกว่าเป็นข้อความ \'5\' ไม่ใช่ตัวเลข' } },
        { id: 'c', text: { en: '+ on two texts joins them.', th: '+ กับข้อความสองอันคือการต่อกัน' }, note: { en: 'Yes: \'5\' + \'7\' is \'57\'.', th: 'ใช่ \'5\' + \'7\' ได้ \'57\'' } },
        { id: 'd', text: { en: 'print adds the numbers before it prints.', th: 'print บวกตัวเลขให้ก่อนพิมพ์' }, note: { en: 'print only shows a value; the joining happened in a + b.', th: 'print แค่แสดงค่า การต่อเกิดขึ้นตอน a + b แล้ว' } },
      ] },
    },
    {
      id: 'repeat', phase: 'practise', program: 'repeat', points: 2,
      prompt: { en: 'Text can be repeated too. What does this print?', th: 'ข้อความคูณได้ด้วย โปรแกรมนี้พิมพ์อะไร' },
      ask: { kind: 'choice', mode: 'output', options: [
        { id: 'a', text: { en: 'ha3', th: 'ha3' }, note: { en: '* does not glue the number on; it repeats the text.', th: '* ไม่ได้เอาตัวเลขไปต่อท้าย แต่ทำซ้ำข้อความ' } },
        { id: 'b', text: { en: 'ha ha ha', th: 'ha ha ha' }, note: { en: 'Repeating adds no spaces between the copies.', th: 'การทำซ้ำไม่ได้เติมช่องว่างระหว่างแต่ละชุด' } },
        { id: 'c', text: { en: 'hahaha', th: 'hahaha' }, note: { en: 'Text * 3 is the text three times, side by side.', th: 'ข้อความ * 3 คือข้อความนั้นสามครั้งติดกัน' } },
        { id: 'd', text: { en: 'An error', th: 'เกิดข้อผิดพลาด' }, note: { en: 'Text times a whole number is allowed in Python.', th: 'ใน Python ข้อความคูณจำนวนเต็มได้' } },
      ] },
    },
    {
      id: 'fix', phase: 'learn', program: 'ages-int', runner: 'ages-int', points: 2,
      prompt: { en: 'Wun says: now really add them! Step through the fixed program and watch the boxes. Tick every true sentence.', th: 'วุ่นบอกว่า: คราวนี้บวกจริง ๆ นะ! กดดูโปรแกรมที่แก้แล้วทีละบรรทัด สังเกตกล่อง แล้วเลือกทุกข้อที่ถูก' },
      ask: { kind: 'choice', mode: 'true', many: true, count: 2, options: [
        { id: 'a', text: { en: 'int(\'7\') gives the number 7.', th: 'int(\'7\') ได้ตัวเลข 7' }, note: { en: 'Yes: the box shows 7 with no quotes now.', th: 'ใช่ ตอนนี้กล่องแสดง 7 ไม่มีเครื่องหมายคำพูด' } },
        { id: 'b', text: { en: 'int() changes what we typed on the screen.', th: 'int() เปลี่ยนสิ่งที่เราพิมพ์บนหน้าจอ' }, note: { en: 'We still type 7; int() only changes the value the program keeps.', th: 'เรายังพิมพ์ 7 เหมือนเดิม int() แค่เปลี่ยนค่าที่โปรแกรมเก็บไว้' } },
        { id: 'c', text: { en: 'With both boxes numbers, a + b adds.', th: 'เมื่อทั้งสองกล่องเป็นตัวเลข a + b คือการบวก' }, note: { en: 'Yes: numbers add, texts join.', th: 'ใช่ ตัวเลขบวกกัน ข้อความต่อกัน' } },
        { id: 'd', text: { en: 'int() works on any text, like int(\'ab\').', th: 'int() ใช้กับข้อความอะไรก็ได้ เช่น int(\'ab\')' }, note: { en: 'Only text that looks like a whole number can become one; int(\'ab\') is an error.', th: 'แปลงได้เฉพาะข้อความที่เป็นจำนวนเต็ม int(\'ab\') จะเกิดข้อผิดพลาด' } },
      ] },
    },
    {
      id: 'tile', phase: 'practise', program: 'tile', points: 2,
      prompt: { en: 'Pick the word for the gap on line 2 so the program prints 12. Check shows what your pick really does.', th: 'เลือกคำเติมช่องว่างในบรรทัด 2 ให้โปรแกรมพิมพ์ 12 แล้วกดตรวจคำตอบเพื่อดูว่าคำที่เลือกทำอะไรจริง ๆ' },
      ask: { kind: 'choice', mode: 'tile', options: [
        { id: 'str', text: { en: 'str', th: 'str' }, note: { en: 'str keeps it text, and a number + text is a TypeError.', th: 'str ทำให้ยังเป็นข้อความ และตัวเลข + ข้อความจะเกิด TypeError' } },
        { id: 'int', text: { en: 'int', th: 'int' }, note: { en: 'int turns the text \'7\' into the number 7, so 5 + 7 is 12.', th: 'int เปลี่ยนข้อความ \'7\' เป็นตัวเลข 7 จึงได้ 5 + 7 = 12' } },
        { id: 'len', text: { en: 'len', th: 'len' }, note: { en: 'len counts characters: \'7\' has 1, so it prints 5 + 1.', th: 'len นับจำนวนตัวอักษร \'7\' มี 1 ตัว จึงพิมพ์ 5 + 1' } },
        { id: 'print', text: { en: 'print', th: 'print' }, note: { en: 'print shows the 7 but gives back nothing (None), and 5 + None is a TypeError.', th: 'print แสดง 7 แต่ไม่ส่งค่ากลับ (None) และ 5 + None เกิด TypeError' } },
      ] },
    },
    {
      id: 'name', phase: 'practise', program: 'name', points: 3,
      prompt: { en: 'Type every line this program prints, exactly.', th: 'พิมพ์ทุกบรรทัดที่โปรแกรมนี้พิมพ์ออกมา ให้ตรงทุกตัว' },
      ask: { kind: 'console' },
    },
    {
      id: 'challenge', phase: 'challenge', program: 'challenge', points: 5,
      prompt: { en: 'The challenge. We type ab, then 3. Type every line it prints.', th: 'โจทย์ท้าทาย เราพิมพ์ ab แล้วพิมพ์ 3 พิมพ์ทุกบรรทัดที่โปรแกรมพิมพ์ออกมา' },
      ask: { kind: 'console' },
    },
  ],
  hints: [
    { en: 'Find each box\'s type first: which input stays text and which becomes a number?', th: 'ดูชนิดของแต่ละกล่องก่อน: input ไหนยังเป็นข้อความ และอันไหนกลายเป็นตัวเลข',
      math: [
        { en: 'text * n = the text n times in a row, e.g. \'xy\' * 2 = \'xyxy\'', th: 'ข้อความ * n = ข้อความนั้น n ครั้งต่อกัน เช่น \'xy\' * 2 = \'xyxy\'' },
        { en: 'len(text) = how many characters it has', th: 'len(ข้อความ) = จำนวนตัวอักษร' },
        { en: 'text + str(n) joins the digits of n on the end', th: 'ข้อความ + str(n) คือเอาตัวเลข n ไปต่อท้ายแบบข้อความ' },
      ] },
    { en: 'Work line by line: a is \'ab\' (text) and b is 3 (a number).', th: 'ทำทีละบรรทัด: a คือ \'ab\' (ข้อความ) และ b คือ 3 (ตัวเลข)',
      math: [
        { en: '\'ab\' * 3 = \'ab\' + \'ab\' + \'ab\' = ababab', th: '\'ab\' * 3 = \'ab\' + \'ab\' + \'ab\' = ababab' },
        { en: 'len(\'ababab\') = 6', th: 'len(\'ababab\') = 6' },
        { en: '\'ab\' + str(3) = \'ab\' + \'3\' = ab3', th: '\'ab\' + str(3) = \'ab\' + \'3\' = ab3' },
      ] },
  ],
  recap: {
    en: 'input() always gives text. + joins texts and * repeats them; int() turns text into a number before you add.',
    th: 'input() ให้ค่าเป็นข้อความเสมอ + คือการต่อข้อความ * คือการทำซ้ำ ถ้าจะบวกเลขต้องใช้ int() แปลงก่อน',
  },
  notePrompt: { en: 'What surprised you about input()?', th: 'อะไรเกี่ยวกับ input() ที่ทำให้แปลกใจ' },
  trap: {
    line: 3, code: 'print(a + b)', habit: null,
    trap: { en: 'Two inputs look like numbers, so it seems + adds them.', th: 'input สองค่าดูเหมือนตัวเลข เลยคิดว่า + จะบวกกัน' },
    rule: { en: 'input() gives text: convert with int() before adding.', th: 'input() ให้ข้อความ ต้องแปลงด้วย int() ก่อนบวก' },
  },
};
