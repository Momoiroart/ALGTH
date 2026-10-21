// HKICO PY5 final: module 5's closing lesson is five real HKICO questions on classes and objects, each with its code and its 5
// choices (A-E) as printed: four practise steps with one hint each, then the challenge with the lesson's hint pair
// (the Owner-approved module 5 plan).
// Recorded with CPython (scripts/py-run-steps.py); the right answers, code cases, references and "Show me how" plans are in
// pysteps-keys/hkico-py5-final.json, not here.
import type { PyStepsLesson } from './types.ts';

export const hkicoPy5Final: PyStepsLesson = {
  format: 'py-steps',
  id: 'hkico-py5-final',
  module: 'hkico-py-classes',
  order: 6,
  time: 10,
  language: 'python',
  title: { en: 'Module 5 challenge: real HKICO questions', th: 'โจทย์ท้าทายท้ายบทที่ 5: ข้อสอบ HKICO จริง' },
  story: {
    en: 'Exam day at the shipyard. Five real HKICO questions on classes and objects, each with five cards A to E.',
    th: 'วันสอบที่อู่ต่อเรือ ข้อสอบ HKICO จริง 5 ข้อ เรื่องคลาสและออบเจกต์ แต่ละข้อมีตัวเลือก A ถึง E',
  },
  steps: [
    {
      id: 'q1',
      phase: 'practise',
      program: 'q1',
      points: 2,
      source: {
        en: 'HKICO Final Round 2024-2025 (Python), question 16: the code and the 5 choices as printed.',
        th: 'HKICO รอบชิงชนะเลิศ 2024-2025 (Python) ข้อ 16: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'From a real HKICO paper! Which of the following will be printed after the execution of the following script? Pick 1, then press \'Check\'.',
        th: 'จากข้อสอบ HKICO จริง! Which of the following will be printed after the execution of the following script? {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'B and C have no __str__ of their own. Where does print find one, and does print show the quotes of a str?',
        th: 'B และ C ไม่มี __str__ ของตัวเอง print ไปเจอ __str__ ที่ไหน และ print แสดงเครื่องหมายคำพูดของ str ไหม',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '1 1 1', th: '1 1 1' },
            note: {
              en: 'B and C get __str__ from A (C → B → A), so all three objects print as the text 1, without quotes.',
              th: 'B และ C ได้ __str__ มาจาก A (C → B → A) ออบเจกต์ทั้งสามจึงพิมพ์เป็นข้อความ 1 โดยไม่มีเครื่องหมายคำพูด',
            },
          },
          {
            id: 'b',
            text: { en: '1 2 3', th: '1 2 3' },
            note: { en: 'B and C have no __str__ of their own. Check where print finds one.', th: 'B และ C ไม่มี __str__ ของตัวเอง ลองดูว่า print ไปเจอ __str__ ที่ไหน' },
          },
          {
            id: 'c',
            text: { en: '‘1’ ‘1’ ‘1’', th: '‘1’ ‘1’ ‘1’' },
            note: { en: 'Check whether print shows the quote marks of a str.', th: 'ลองดูว่า print แสดงเครื่องหมายคำพูดของ str ด้วยไหม' },
          },
          {
            id: 'd',
            text: { en: '‘1’ ‘2’ ‘3’', th: '‘1’ ‘2’ ‘3’' },
            note: { en: 'Re-check two things: does print show the quote marks, and which __str__ do B and C use?', th: 'ลองตรวจ 2 อย่าง print แสดงเครื่องหมายคำพูดไหม และ B กับ C ใช้ __str__ ตัวไหน' },
          },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
        ],
      },
    },
    {
      id: 'q2',
      phase: 'practise',
      program: 'q2',
      points: 2,
      source: {
        en: 'HKICO Final Round 2019-2020 mock paper (Python), question 9: the code and the 5 choices as printed.',
        th: 'ข้อสอบจำลอง HKICO รอบชิงชนะเลิศ 2019-2020 (Python) ข้อ 9: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'From a real HKICO paper! The output of the following code is? Pick 1, then press \'Check\'.',
        th: 'จากข้อสอบ HKICO จริง! The output of the following code is? {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'A.func = func puts the function on the class, so it works like a method: a.func() passes a in as the first argument. Which x does a have?',
        th: 'A.func = func ใส่ฟังก์ชันไว้ในคลาส จึงทำงานเหมือนเมธอด: a.func() ส่ง a เข้าไปเป็นอาร์กิวเมนต์ตัวแรก แล้ว a มี x ตัวไหน',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '2', th: '2' },
            note: {
              en: 'a.x = 2 gives a its own x, which hides the class x = 3. a.func() calls func(a), which prints a.x: 2.',
              th: 'a.x = 2 ให้ a มี x ของตัวเอง ซึ่งบัง x = 3 ของคลาส a.func() เรียก func(a) ซึ่งพิมพ์ a.x ได้ 2',
            },
          },
          {
            id: 'b',
            text: { en: '3', th: '3' },
            note: { en: 'That is the class x. Check whether a has an x of its own.', th: 'นั่นคือ x ของคลาส ลองดูว่า a มี x ของตัวเองไหม' },
          },
          {
            id: 'c',
            text: { en: 'runtime error', th: 'runtime error' },
            note: {
              en: 'A function put on a class works as a method, so a.func() passes a as the parameter a.',
              th: 'ฟังก์ชันที่ใส่ไว้ในคลาสทำงานเป็นเมธอด a.func() จึงส่ง a เป็นพารามิเตอร์ a',
            },
          },
          {
            id: 'd',
            text: { en: 'None', th: 'None' },
            note: { en: 'func prints a.x; nothing prints what func returns.', th: 'func พิมพ์ a.x และไม่มีอะไรพิมพ์ค่าที่ func ส่งกลับ' },
          },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
        ],
      },
    },
    {
      id: 'q3',
      phase: 'practise',
      program: 'q3',
      points: 2,
      source: {
        en: 'HKICO Heat Round 2019-2020 mock paper (Python), question 6: the code and the 5 choices as printed.',
        th: 'ข้อสอบจำลอง HKICO รอบแรก 2019-2020 (Python) ข้อ 6: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'From a real HKICO paper! What is the output of the following program? Pick 1, then press \'Check\'.',
        th: 'จากข้อสอบ HKICO จริง! What is the output of the following program? {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Read C().b().c from left to right. Which object does b() return, and what is c on that object?',
        th: 'อ่าน C().b().c จากซ้ายไปขวา b() ส่งออบเจกต์ตัวไหนกลับมา และ c ของออบเจกต์ตัวนั้นคืออะไร',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '5', th: '5' },
            note: {
              en: 'b sets c = 5 on the first object. Check which object b returns, and read .c from that one.',
              th: 'b ตั้ง c = 5 ให้ออบเจกต์ตัวแรก ลองดูว่า b ส่งออบเจกต์ตัวไหนกลับมา แล้วอ่าน .c จากตัวนั้น',
            },
          },
          {
            id: 'b',
            text: { en: '0', th: '0' },
            note: { en: 'No line sets c to 0. Check what c is on the object that b returns.', th: 'ไม่มีบรรทัดไหนตั้ง c เป็น 0 ลองดูว่า c ของออบเจกต์ที่ b ส่งกลับมาคืออะไร' },
          },
          {
            id: 'c',
            text: { en: 'None', th: 'None' },
            note: {
              en: 'C() builds an object with c = None; .b() sets that object\'s c to 5 but returns a new C(), whose __init__ sets c = None; .c reads it: None.',
              th: 'C() สร้างออบเจกต์ที่มี c = None แล้ว .b() ตั้ง c ของตัวนั้นเป็น 5 แต่ส่ง C() ตัวใหม่กลับมา ซึ่ง __init__ ตั้ง c = None และ .c อ่านค่านั้นได้ None',
            },
          },
          {
            id: 'd',
            text: { en: '<__main__.C object at 0x7ff2ac534190>', th: '<__main__.C object at 0x7ff2ac534190>' },
            note: {
              en: 'print gets .c of the returned object, not the object itself. (An object with no __str__ would print with an address that changes every run.)',
              th: 'print ได้ .c ของออบเจกต์ที่ส่งกลับมา ไม่ใช่ตัวออบเจกต์ (ออบเจกต์ที่ไม่มี __str__ จะพิมพ์พร้อมที่อยู่ที่เปลี่ยนทุกครั้งที่รัน)',
            },
          },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
        ],
      },
    },
    {
      id: 'q4',
      phase: 'practise',
      program: 'q4',
      points: 2,
      source: {
        en: 'HKICO Final Round 2024-2025 (Python), question 9: the code and the 5 choices as printed.',
        th: 'HKICO รอบชิงชนะเลิศ 2024-2025 (Python) ข้อ 9: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'From a real HKICO paper! Which of the following will be printed after the execution of the following script? Pick 1, then press \'Check\'.',
        th: 'จากข้อสอบ HKICO จริง! Which of the following will be printed after the execution of the following script? {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      hint: {
        en: 'Truth defines no special method that could make an object count as false. What does bool() give for an ordinary object?',
        th: 'Truth ไม่ได้กำหนดเมธอดพิเศษที่ทำให้ออบเจกต์นับเป็นเท็จ แล้ว bool() ให้ค่าอะไรกับออบเจกต์ธรรมดา',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: 'True', th: 'True' },
            note: {
              en: 'An object counts as true unless its class says otherwise (with __bool__ or __len__). Truth says nothing, so bool(x) is True.',
              th: 'ออบเจกต์นับเป็นจริง เว้นแต่คลาสจะกำหนดไว้เป็นอย่างอื่น (ด้วย __bool__ หรือ __len__) และ Truth ไม่ได้กำหนดอะไร bool(x) จึงเป็น True',
            },
          },
          {
            id: 'b',
            text: { en: 'False', th: 'False' },
            note: {
              en: 'An empty class body is not like an empty list. Check what could make an object count as false.',
              th: 'ตัวคลาสที่ว่างไม่เหมือนลิสต์ว่าง ลองดูว่าอะไรทำให้ออบเจกต์นับเป็นเท็จได้',
            },
          },
          {
            id: 'c',
            text: { en: 'pass', th: 'pass' },
            note: { en: 'pass is a statement meaning "nothing here", and it is never printed.', th: 'pass คือคำสั่งที่หมายถึง "ไม่มีอะไร" และไม่ถูกพิมพ์ออกมา' },
          },
          {
            id: 'd',
            text: { en: 'Runtime Error', th: 'Runtime Error' },
            note: { en: 'A class with only pass is allowed, and bool() works on any object.', th: 'คลาสที่มีแค่ pass เขียนได้ และ bool() ใช้กับออบเจกต์ใดก็ได้' },
          },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
        ],
      },
    },
    {
      id: 'challenge',
      phase: 'challenge',
      program: 'challenge',
      points: 5,
      source: {
        en: 'HKICO Final Round 2024-2025 (Python), question 14: the code and the 5 choices as printed.',
        th: 'HKICO รอบชิงชนะเลิศ 2024-2025 (Python) ข้อ 14: โค้ดและตัวเลือกทั้ง 5 ข้อตามที่พิมพ์ในข้อสอบ',
      },
      prompt: {
        en: 'From a real HKICO paper! Which of the following will be printed after the execution of the following script? Pick 1, then press \'Check\'.',
        th: 'จากข้อสอบ HKICO จริง! Which of the following will be printed after the execution of the following script? {learner} เลือก 1 ข้อ แล้วกด \'ตรวจคำตอบ\'',
      },
      ask: {
        kind: 'choice',
        mode: 'output',
        options: [
          {
            id: 'a',
            text: { en: '2 7', th: '2 7' },
            note: {
              en: 'That treats B\'s self.__i as the same attribute as A\'s. Check how Python renames a name with two underscores in each class.',
              th: 'นั่นคิดว่า self.__i ของ B เป็นแอตทริบิวต์เดียวกับของ A ลองดูว่า Python เปลี่ยนชื่อที่ขึ้นต้นด้วยขีดล่าง 2 ตัวในแต่ละคลาสอย่างไร',
            },
          },
          {
            id: 'b',
            text: { en: '1 5', th: '1 5' },
            note: { en: 'Check j again: it has no underscores, so is there one j or two?', th: 'ลองดู j อีกครั้ง j ไม่มีขีดล่าง แล้วมี j ตัวเดียวหรือ 2 ตัว' },
          },
          {
            id: 'c',
            text: { en: '1 7', th: '1 7' },
            note: {
              en: 'Inside A, self.__i is stored as _A__i = 1; inside B, self.__i is a separate _B__i = 2. display (written in A) reads _A__i = 1. j is one plain attribute, last set to 7.',
              th: 'ใน A ตัว self.__i ถูกเก็บเป็น _A__i = 1 ส่วนใน B ตัว self.__i เป็น _B__i = 2 แยกกัน display (เขียนใน A) อ่าน _A__i = 1 และ j เป็นแอตทริบิวต์ธรรมดาตัวเดียวที่ถูกตั้งเป็น 7 ล่าสุด',
            },
          },
          {
            id: 'd',
            text: { en: '2 5', th: '2 5' },
            note: { en: 'Both parts need another look: whose __i does display read, and what is j set to last?', th: 'ต้องดูใหม่ทั้งสองส่วน display อ่าน __i ของใคร และ j ถูกตั้งเป็นค่าอะไรล่าสุด' },
          },
          { id: 'e', text: { en: 'None of the above', th: 'None of the above' }, note: { en: 'One of the cards above is right. Walk through the code once more, line by line.', th: 'ข้อข้างบนข้อหนึ่งถูกแล้ว ลองไล่โค้ดทีละบรรทัดอีกรอบ' } },
        ],
      },
    },
  ],
  hints: [
    {
      en: 'Inside a class, a name that starts with two underscores (self.__i) is renamed with that class name. display is written in class A: whose __i does it read? And j has no underscores.',
      th: 'ในคลาส ชื่อที่ขึ้นต้นด้วยขีดล่าง 2 ตัว (self.__i) จะถูกเปลี่ยนชื่อโดยเติมชื่อคลาสนั้น display เขียนไว้ในคลาส A จึงอ่าน __i ของใคร และ j ไม่มีขีดล่าง',
      math: [{ en: 'in class A, self.__i means self._A__i; in class B, it means self._B__i', th: 'ในคลาส A ตัว self.__i หมายถึง self._A__i และในคลาส B หมายถึง self._B__i' }],
    },
    {
      en: 'Step by step:',
      th: 'ทีละขั้น:',
      math: [
        { en: 'c = B(): super().__init__() sets _A__i = 1 and j = 5', th: 'c = B(): super().__init__() ตั้ง _A__i = 1 และ j = 5' },
        { en: 'then B sets _B__i = 2 (a different attribute) and j = 7', th: 'จากนั้น B ตั้ง _B__i = 2 (คนละแอตทริบิวต์) และ j = 7' },
        { en: 'display, written in A, prints _A__i and j → 1 7. Answer: C', th: 'display ที่เขียนใน A พิมพ์ _A__i และ j → 1 7 ตอบข้อ C' },
      ],
    },
  ],
  recap: {
    en: 'Exam habits for classes: self.attr is stored on the object, and a plain name in a method is local; obj.x looks on the object first, then on the class, then on the parent classes; a method runs only when called; print(obj) uses __str__, == uses __eq__, + uses __add__; a child method overrides the parent one, and super().__init__ sets the parent part; self.__x is renamed per class. A card showing an address like 0x7ff2... can never be the printed output. In the real paper a wrong answer costs 1 point and a blank costs 0.',
    th: 'นิสัยในห้องสอบเรื่องคลาส: self.attr เก็บไว้ในออบเจกต์ และชื่อธรรมดาในเมธอดเป็นชื่อภายใน obj.x ดูที่ออบเจกต์ก่อน แล้วจึงคลาส แล้วจึงคลาสแม่ เมธอดทำงานเมื่อถูกเรียกเท่านั้น print(obj) ใช้ __str__ ส่วน == ใช้ __eq__ และ + ใช้ __add__ เมธอดของคลาสลูกใช้แทนของคลาสแม่ และ super().__init__ ตั้งค่าส่วนของคลาสแม่ ชื่อ self.__x ถูกเปลี่ยนชื่อตามคลาส ตัวเลือกที่แสดงที่อยู่อย่าง 0x7ff2... ไม่มีทางเป็นผลลัพธ์ที่พิมพ์ได้ตรงกัน ในข้อสอบจริง ตอบผิดเสีย 1 คะแนน เว้นว่างได้ 0 คะแนน',
  },
  notePrompt: { en: 'Which class trap from module 5 do you most need to watch for?', th: 'กับดักเรื่องคลาสข้อไหนในบทที่ 5 ที่ต้องระวังมากที่สุด' },
  trap: {
    line: 10,
    code: 'self.__i = 2',
    habit: null,
    trap: { en: 'Thinking B\'s self.__i = 2 replaces A\'s __i, as it does for j.', th: 'คิดว่า self.__i = 2 ของ B แทนที่ __i ของ A เหมือนที่เกิดกับ j' },
    rule: {
      en: 'A name with two leading underscores is renamed per class (_A__i, _B__i); a plain name like j is shared.',
      th: 'ชื่อที่ขึ้นต้นด้วยขีดล่าง 2 ตัวถูกเปลี่ยนชื่อตามคลาส (_A__i และ _B__i) ส่วนชื่อธรรมดาอย่าง j เป็นตัวเดียวกัน',
    },
  },
};
