// The Python step player's own words (fastx phase 1), English and Thai. {learner} is the child's display name.
export const pyCopy = {
  en: {
    steps: ['Predict', 'Learn', 'Practise', 'Challenge', 'Done'], stepsLabel: 'Lesson steps', stepOf: 'Step {n} of 5 · {name}', notNeeded: 'not needed',
    stepDone: 'done', task: 'Step {n} of {total}', code: 'The program', input: 'What we type', output: 'What it prints', noOutput: '(nothing printed yet)',
    boxes: 'Boxes', boxesEmpty: 'No boxes yet', back: 'Back', forward: 'Next line', line: 'Line {n} runs next', end: 'The program has finished',
    check: 'Check', checking: 'Checking…', pickOne: 'Pick one answer', pickMany: 'Tick every true sentence', typeLines: 'Type every printed line, one per line',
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
    check: 'ตรวจคำตอบ', checking: 'กำลังตรวจ…', pickOne: 'เลือกหนึ่งคำตอบ', pickMany: 'เลือกทุกข้อที่ถูก', typeLines: 'พิมพ์ทุกบรรทัดที่พิมพ์ออกมา บรรทัดละหนึ่ง',
    spaces: 'แสดงช่องว่าง', right: 'ถูกต้อง {learner}!', rightPlain: 'ถูกต้อง!', look: 'ลองดูอีกครั้ง', run: 'รันคำตอบที่เลือก', runTitle: 'สิ่งที่คำตอบที่เลือกทำจริง ๆ',
    runError: 'โปรแกรมหยุดเพราะเกิดข้อผิดพลาด', next: 'ข้อต่อไป', points: '+{n} คะแนนฝึก', pointsLater: '+{n} คะแนนฝึก (ยังไม่ได้บันทึก)',
    unavailable: 'ตอนนี้ตรวจคำตอบไม่ได้ ลองใหม่อีกครั้งนะ', hints: 'คำใบ้', hint1: 'คำใบ้ 1: แนวคิด', hint2: 'คำใบ้ 2: วิธีทำเต็ม',
    hint2Warn: 'คำใบ้ 2 แสดงคำตอบ บทเรียนนี้จึงได้คะแนนครึ่งหนึ่ง (ถ้าฝึกอีกครั้งโดยไม่ดูคำตอบ จะได้คะแนนเต็มคืน)',
    mathLinks: 'บทเรียนคณิตศาสตร์ที่เกี่ยวข้อง', doneTitle: 'ทำได้แล้ว!', recap: 'สิ่งที่ควรจำ', trapTitle: 'กับดัก', noteTitle: 'ความคิดที่อยากเก็บไว้',
    again: 'ฝึกอีกครั้ง', saving: 'กำลังบันทึก…', saveError: 'คำตอบถูกแล้ว แต่บันทึกไม่ได้ ลองอีกครั้งนะ', retrySave: 'บันทึกอีกครั้ง', savePending: 'คำตอบโจทย์ท้าทายถูกแล้ว แต่บทเรียนยังไม่ได้บันทึก',
  },
};
export type PyCopy = typeof pyCopy.en;
