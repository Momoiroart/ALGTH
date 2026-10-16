// The Python step player's own words (fastx phase 1), English and Thai. {learner} is the child's display name.
export const pyCopy = {
  en: {
    steps: ['Predict', 'Learn', 'Practise', 'Challenge', 'Done'], stepsLabel: 'Lesson steps', stepOf: 'Step {n} of 5 · {name}', notNeeded: 'not needed',
    stepDone: 'done', task: 'Step {n} of {total}', code: 'The program', input: 'What we type', output: 'What it prints', noOutput: '(nothing printed yet)',
    boxes: 'Boxes', boxesEmpty: 'No boxes yet', back: 'Back', forward: 'Next line', line: 'Line {n} runs next', end: 'The program has finished',
    check: 'Check', checking: 'Checking…', pickOne: 'Pick one answer', pickMany: 'Tick every true sentence', pickCount: 'Tick the {n} true sentences', typeLines: 'Type what the program shows on the screen when it runs (its output), not the code. One printed line per line. Example: print("hi" * 2) shows hihi, so you type hihi.',
    nudgeTitle: 'Stuck? Try this', nudge: { output: 'Run the program in your head, one line at a time, and write down what each box holds.', true: 'Exactly {n} sentences are true. Step through the program again and check each sentence against the boxes.', tile: 'Your pick is run when you press Check: compare what it printed with what the step asks for, then try another.', program: 'Your pick is run when you press Check: compare its output with what the step asks for.', console: 'Type only what appears on the screen, not the code. Work line by line: what does each print show?' },
    spaces: 'Show spaces', right: 'Right, {learner}!', rightPlain: 'Right!', look: 'Look again', run: 'Run your pick', runTitle: 'What your pick really does',
    runError: 'It stops with an error', next: 'Next step', points: '+{n} practice points', pointsLater: '+{n} practice points (not saved yet)',
    unavailable: 'The check cannot be reached right now. Try again in a moment.', hints: 'Hints', hint1: 'Hint 1: the idea', hint2: 'Hint 2: the full working',
    hint2Warn: 'Hint 2 shows the answer, so this lesson then gives half points (a clean Practise again brings them back).',
    mathLinks: 'Related maths lessons', doneTitle: 'You did it!', recap: 'What to remember', trapTitle: 'The trap', noteTitle: 'A thought worth keeping',
    again: 'Practise again', saving: 'Saving…', saveError: 'Your answer was right, but it could not be saved. Try again.', retrySave: 'Save again', savePending: 'Your challenge answer was right, but the lesson was not saved yet.',
  },
  th: {
    steps: ['ทายก่อน', 'เรียนรู้', 'ฝึก', 'โจทย์ท้าทาย', 'เสร็จ'], stepsLabel: 'ขั้นตอนบทเรียน', stepOf: 'ขั้นที่ {n} จาก 5 · {name}', notNeeded: 'ไม่ต้องทำ',
    stepDone: 'เสร็จแล้ว', task: 'ข้อ {n} จาก {total}', code: 'โปรแกรม', input: 'สิ่งที่เราพิมพ์', output: 'สิ่งที่โปรแกรมพิมพ์', noOutput: '(ยังไม่มีอะไรพิมพ์ออกมา)',
    boxes: 'กล่อง', boxesEmpty: 'ยังไม่มีกล่อง', back: 'ย้อนกลับ', forward: 'บรรทัดถัดไป', line: 'บรรทัด {n} จะทำงานต่อไป', end: 'โปรแกรมทำงานจบแล้ว',
    check: 'ตรวจคำตอบ', checking: 'กำลังตรวจ…', pickOne: 'เลือกหนึ่งคำตอบ', pickMany: 'เลือกทุกข้อที่ถูก', pickCount: 'เลือก {n} ข้อที่ถูก', typeLines: 'พิมพ์สิ่งที่โปรแกรมแสดงบนหน้าจอเมื่อรัน (ผลลัพธ์) ไม่ใช่ตัวโค้ด บรรทัดละหนึ่งบรรทัดตามที่พิมพ์ออกมา ตัวอย่าง: print("hi" * 2) แสดง hihi จึงพิมพ์ hihi',
    nudgeTitle: 'ติดอยู่ใช่ไหม ลองแบบนี้', nudge: { output: 'ลองรันโปรแกรมในหัวทีละบรรทัด แล้วจดว่าแต่ละกล่องเก็บค่าอะไร', true: 'มีข้อที่ถูก {n} ข้อพอดี กดดูโปรแกรมทีละบรรทัดอีกครั้ง แล้วเทียบแต่ละข้อกับค่าในกล่อง', tile: 'เมื่อกดตรวจคำตอบ คำที่เลือกจะถูกรัน ให้เทียบสิ่งที่พิมพ์ออกมากับสิ่งที่โจทย์ต้องการ แล้วลองคำอื่น', program: 'เมื่อกดตรวจคำตอบ โปรแกรมที่เลือกจะถูกรัน ให้เทียบผลลัพธ์กับสิ่งที่โจทย์ต้องการ', console: 'พิมพ์เฉพาะสิ่งที่แสดงบนหน้าจอ ไม่ใช่ตัวโค้ด ทำทีละบรรทัด: print แต่ละบรรทัดแสดงอะไร' },
    spaces: 'แสดงช่องว่าง', right: 'ถูกต้อง {learner}!', rightPlain: 'ถูกต้อง!', look: 'ลองดูอีกครั้ง', run: 'รันคำตอบที่เลือก', runTitle: 'สิ่งที่คำตอบที่เลือกทำจริง ๆ',
    runError: 'โปรแกรมหยุดเพราะเกิดข้อผิดพลาด', next: 'ข้อต่อไป', points: '+{n} คะแนนฝึก', pointsLater: '+{n} คะแนนฝึก (ยังไม่ได้บันทึก)',
    unavailable: 'ตอนนี้ตรวจคำตอบไม่ได้ ลองใหม่อีกครั้งนะ', hints: 'คำใบ้', hint1: 'คำใบ้ 1: แนวคิด', hint2: 'คำใบ้ 2: วิธีทำเต็ม',
    hint2Warn: 'คำใบ้ 2 แสดงคำตอบ บทเรียนนี้จึงได้คะแนนครึ่งหนึ่ง (ถ้าฝึกอีกครั้งโดยไม่ดูคำตอบ จะได้คะแนนเต็มคืน)',
    mathLinks: 'บทเรียนคณิตศาสตร์ที่เกี่ยวข้อง', doneTitle: 'ทำได้แล้ว!', recap: 'สิ่งที่ควรจำ', trapTitle: 'กับดัก', noteTitle: 'ความคิดที่อยากเก็บไว้',
    again: 'ฝึกอีกครั้ง', saving: 'กำลังบันทึก…', saveError: 'คำตอบถูกแล้ว แต่บันทึกไม่ได้ ลองอีกครั้งนะ', retrySave: 'บันทึกอีกครั้ง', savePending: 'คำตอบโจทย์ท้าทายถูกแล้ว แต่บทเรียนยังไม่ได้บันทึก',
  },
};
export type PyCopy = typeof pyCopy.en;
