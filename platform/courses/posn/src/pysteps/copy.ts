// The Python step player's own words (fastx phase 1), English and Thai. {learner} is the child's display name.
// Thai follows the clarity glossary (Relief 16 Oct §0): ขึ้นบนจอ = shows on the screen, ป้อน = enter (input), พิมพ์ลงช่อง =
// the child types, buttons in quotes, ช่อง ____ for the gap, การ์ด for tiles.
export const pyCopy = {
  en: {
    steps: ['Predict', 'Learn', 'Practise', 'Challenge', 'Done'], stepsLabel: 'Lesson steps', stepOf: 'Step {n} of 5 · {name}', notNeeded: 'not needed',
    stepDone: 'done', task: 'Question {n} of {total}', code: 'The program', input: 'What we enter', output: 'What shows on the screen', noOutput: '(nothing on the screen yet)',
    boxes: 'Boxes', boxesEmpty: 'No boxes yet', back: 'Back', forward: 'Next line', line: 'Line {n} runs next', end: 'The program has finished',
    check: 'Check', checking: 'Checking…', pickOne: 'Pick one answer', pickMany: 'Tick every true sentence (there may be more than one)', pickCount: 'Tick the {n} true sentences',
    typeLines: 'Type only what shows on the screen, not the code (one line per print). Example: print("hi" * 2) shows hihi, so you type hihi.', answerPlaceholder: 'line 1\nline 2',
    nudgeTitle: 'Stuck? Try this', nudge: { output: 'Run the program in your head, one line at a time, and write down what each box holds.', true: "Exactly {n} sentences are true. Press 'Next line' through the program again and check each sentence against the boxes.", tile: "Your card is run when you press 'Check': compare what shows on the screen with what the step asks for, then try another card.", program: "Your pick is run when you press 'Check': compare what shows on the screen with what the step asks for.", console: 'Type only what shows on the screen, not the code. Work line by line: what does each print show?' },
    spaces: 'Show my spaces as ·', right: 'Right, {learner}!', rightPlain: 'Right!', look: 'Look again', run: 'Run your pick', runTitle: 'What your pick really does',
    runError: 'It stops with an error', next: 'Next step', points: '+{n} practice points', pointsLater: '+{n} practice points (not saved yet)',
    unavailable: 'The check cannot be reached right now. Try again in a moment.', hints: 'Hints', hint1: 'Hint 1: the idea', hint2: 'Hint 2: the full working',
    hint2Warn: 'Hint 2 shows the answer, so this lesson then gives half points (a clean Practise again brings them back).',
    mathLinks: 'Related maths lessons', doneTitle: 'You did it!', recap: 'What to remember', trapTitle: 'The trap', noteTitle: 'A thought worth keeping',
    again: 'Practise again', saving: 'Saving…', saveError: 'Your answer was right, but it could not be saved. Try again.', retrySave: 'Save again', showMe: 'Show me how', shownLine: 'Here is the answer and why. This step gives half its practice points.', shownPoints: '+{n} practice points (half)', savePending: 'Your challenge answer was right, but the lesson was not saved yet.',
    // The clarity pass (Relief 16 Oct §3-§4): intro cards, the console reminder and the stuck rescue.
    checkWhyPick: 'Pick an answer first', checkWhyType: 'Type your answer first', runFirst: "Press 'Next line' to the end first.",
    rescueTitle: 'A little help', rescueTicks: '{x} ticks are right, {y} need another look', rescueLine: 'Line {n} is not right yet', rescueLines: 'The screen shows {k} lines',
    stepHint: 'Hint', introAgain: 'Show the intro again', introCard: 'See the intro card again', introOpen: 'Open', introNext: 'Next', introDone: 'Got it', introPanel: '{n} of {total}',
    introNothing: 'nothing', remind: 'Type what the screen shows, not the code', picked: 'picked', differs: 'different line',
  },
  th: {
    steps: ['ทายก่อน', 'เรียนรู้', 'ฝึก', 'โจทย์ท้าทาย', 'เสร็จ'], stepsLabel: 'ขั้นตอนบทเรียน', stepOf: 'ขั้นที่ {n} จาก 5 · {name}', notNeeded: 'ไม่ต้องทำ',
    stepDone: 'เสร็จแล้ว', task: 'ข้อ {n} จาก {total}', code: 'โปรแกรม', input: 'สิ่งที่เราป้อน', output: 'สิ่งที่ขึ้นบนจอ', noOutput: '(จอยังว่างอยู่)',
    boxes: 'กล่อง', boxesEmpty: 'ยังไม่มีกล่อง', back: 'ย้อนกลับ', forward: 'บรรทัดถัดไป', line: 'บรรทัด {n} จะทำงานต่อไป', end: 'โปรแกรมทำงานจบแล้ว',
    check: 'ตรวจคำตอบ', checking: 'กำลังตรวจ…', pickOne: 'เลือก 1 ข้อ', pickMany: 'ติ๊กทุกข้อที่ถูก (อาจถูกหลายข้อ)', pickCount: 'ติ๊ก {n} ข้อที่ถูก',
    typeLines: 'พิมพ์ลงช่องเฉพาะสิ่งที่ขึ้นบนจอ ไม่ต้องลอกโค้ด (print 1 ครั้ง = 1 บรรทัด) ตัวอย่าง: print("hi" * 2) จอขึ้น hihi จึงพิมพ์ลงช่องว่า hihi', answerPlaceholder: 'บรรทัดที่ 1\nบรรทัดที่ 2',
    nudgeTitle: 'ติดอยู่ใช่ไหม ลองแบบนี้', nudge: { output: 'ลองรันโปรแกรมในใจทีละบรรทัด แล้วจดว่าแต่ละกล่องเก็บค่าอะไร', true: "มีข้อที่ถูก {n} ข้อพอดี กด 'บรรทัดถัดไป' ดูโปรแกรมอีกครั้ง แล้วเทียบแต่ละข้อกับค่าในกล่อง", tile: "เมื่อกด 'ตรวจคำตอบ' การ์ดที่เลือกจะถูกรันให้ดู ให้เทียบสิ่งที่ขึ้นบนจอกับสิ่งที่โจทย์ต้องการ แล้วลองการ์ดอื่น", program: "เมื่อกด 'ตรวจคำตอบ' โปรแกรมที่เลือกจะถูกรันให้ดู ให้เทียบสิ่งที่ขึ้นบนจอกับสิ่งที่โจทย์ต้องการ", console: 'พิมพ์ลงช่องเฉพาะสิ่งที่ขึ้นบนจอ ไม่ต้องลอกโค้ด ทำทีละบรรทัด: print แต่ละครั้งทำให้จอขึ้นอะไร' },
    spaces: 'แสดงช่องว่างที่พิมพ์เป็น ·', right: 'ถูกต้อง {learner}!', rightPlain: 'ถูกต้อง!', look: 'ลองดูอีกครั้ง', run: 'รันคำตอบที่เลือก', runTitle: 'สิ่งที่คำตอบที่เลือกทำจริง ๆ',
    runError: 'โปรแกรมหยุดเพราะเกิดข้อผิดพลาด', next: 'ข้อต่อไป', points: '+{n} คะแนนฝึก', pointsLater: '+{n} คะแนนฝึก (ยังไม่ได้บันทึก)',
    unavailable: 'ตอนนี้ตรวจคำตอบไม่ได้ ลองใหม่อีกครั้งนะ', hints: 'คำใบ้', hint1: 'คำใบ้ 1: แนวคิด', hint2: 'คำใบ้ 2: วิธีทำเต็ม',
    hint2Warn: 'คำใบ้ 2 แสดงคำตอบ บทเรียนนี้จึงได้คะแนนครึ่งหนึ่ง (ถ้าฝึกอีกครั้งโดยไม่ดูคำตอบ จะได้คะแนนเต็มคืน)',
    mathLinks: 'บทเรียนคณิตศาสตร์ที่เกี่ยวข้อง', doneTitle: 'ทำได้แล้ว!', recap: 'สิ่งที่ควรจำ', trapTitle: 'กับดัก', noteTitle: 'ความคิดที่อยากเก็บไว้',
    again: 'ฝึกอีกครั้ง', saving: 'กำลังบันทึก…', saveError: 'คำตอบถูกแล้ว แต่บันทึกไม่ได้ ลองอีกครั้งนะ', retrySave: 'บันทึกอีกครั้ง', showMe: 'ดูเฉลยพร้อมวิธีคิด', shownLine: 'นี่คือเฉลยพร้อมเหตุผล ข้อนี้ได้คะแนนฝึกครึ่งหนึ่ง', shownPoints: '+{n} คะแนนฝึก (ครึ่งหนึ่ง)', savePending: 'คำตอบโจทย์ท้าทายถูกแล้ว แต่บทเรียนยังไม่ได้บันทึก',
    checkWhyPick: 'เลือกคำตอบก่อน', checkWhyType: 'พิมพ์คำตอบลงช่องก่อน', runFirst: "กด 'บรรทัดถัดไป' จนจบก่อนนะ",
    rescueTitle: 'ตัวช่วย', rescueTicks: 'ถูกแล้ว {x} ข้อ ยังต้องดูใหม่ {y} ข้อ', rescueLine: 'บรรทัดที่ {n} ยังไม่ตรง', rescueLines: 'จอขึ้น {k} บรรทัด',
    stepHint: 'คำใบ้', introAgain: 'ดูการ์ดแนะนำอีกครั้ง', introCard: 'ดูการ์ดแนะนำอีกครั้ง', introOpen: 'เปิดดู', introNext: 'ถัดไป', introDone: 'เข้าใจแล้ว', introPanel: '{n} จาก {total}',
    introNothing: 'จอไม่ขึ้นอะไร', remind: 'พิมพ์สิ่งที่ขึ้นบนจอ ไม่ใช่ลอกโค้ด', picked: 'เลือกแล้ว', differs: 'บรรทัดที่ต่างกัน',
  },
};
export type PyCopy = typeof pyCopy.en;
