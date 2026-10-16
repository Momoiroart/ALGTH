// The coding player's words (B2), English and Thai, on top of the step player's (intro cards, hints, recap, notebook
// share them). Glossary as pysteps/copy.ts: ขึ้นบนจอ = shows on the screen, ป้อน = enter (input), พิมพ์ลงช่อง = type in
// the box, buttons in quotes. {learner} is the child's display name.
import { pyCopy } from '../pysteps/copy.ts';

export const pyCodeCopy = {
  en: {
    ...pyCopy.en,
    stepOf: 'Step {n} of 3 · {name}', stepsWrite: ['Learn', 'Write', 'Done'], stepsFix: ['Learn', 'Fix', 'Done'],
    fixTask: 'This program has a bug. Run it to see what goes wrong, then fix it.', writeTask: 'Write the program in the editor, run it, then check it.',
    editorHelp: 'Write Python here. Ctrl+Enter (or Cmd+Enter) runs it.', exampleInput: 'Run enters this for the program', noInput: 'Run enters nothing',
    run: 'Run', running: 'Running…', loading: 'Python is loading… (only the first time)', screen: 'What shows on the screen',
    wrongFirst: 'This is what the buggy program shows now', errorAt: 'Python stopped with an error on line {n}', errorPlain: 'Python stopped with an error',
    timeout: 'Your program ran too long (over 2 seconds). Is there a loop that never ends?', cut: 'The screen output was too long, so only the start is shown.',
    pyUnavailable: 'Python could not start on this device. Try again, or try another browser.', checkUnavailable: 'Checking is not available here yet.',
    casesTitle: 'Each test', caseVisible: 'Example {n}', caseHidden: 'Hidden test {n}', casePass: 'right', caseFail: 'not right yet',
    caseLine: 'line {n} of the screen is the first one that is different', caseLines: 'the screen should show {k} lines',
    allRight: 'Every test is right, {learner}!', allRightPlain: 'Every test is right!', someWrong: '{x} of {y} tests are right. Look at the ones that are not right yet.',
    caseError: 'Your program could not finish this test', nudgeCode: "Run your program and compare the screen with what the task asks for, one line at a time. Check where the input goes into a box.",
    modelTitle: 'One way to write it', modelPlanTitle: 'A plan and the key lines', modelPoints: 'This lesson gives half its points for this part.',
  },
  th: {
    ...pyCopy.th,
    stepOf: 'ขั้นที่ {n} จาก 3 · {name}', stepsWrite: ['เรียนรู้', 'เขียนโปรแกรม', 'เสร็จ'], stepsFix: ['เรียนรู้', 'แก้บั๊ก', 'เสร็จ'],
    fixTask: 'โปรแกรมนี้มีบั๊ก กดรันดูก่อนว่าผิดตรงไหน แล้วแก้ให้ถูก', writeTask: 'เขียนโปรแกรมลงในช่องเขียนโค้ด กดรัน แล้วกดตรวจคำตอบ',
    editorHelp: 'เขียน Python ตรงนี้ กด Ctrl+Enter (หรือ Cmd+Enter) เพื่อรัน', exampleInput: 'เมื่อกดรัน เราป้อนสิ่งนี้ให้โปรแกรม', noInput: 'เมื่อกดรัน ไม่มีสิ่งที่ป้อน',
    run: 'รัน', running: 'กำลังรัน…', loading: 'กำลังโหลด Python… (ครั้งแรกเท่านั้น)', screen: 'สิ่งที่ขึ้นบนจอ',
    wrongFirst: 'นี่คือสิ่งที่โปรแกรมที่มีบั๊กแสดงตอนนี้', errorAt: 'Python หยุดเพราะเกิดข้อผิดพลาดที่บรรทัด {n}', errorPlain: 'Python หยุดเพราะเกิดข้อผิดพลาด',
    timeout: 'โปรแกรมทำงานนานเกินไป (เกิน 2 วินาที) มีลูปที่ไม่มีวันจบหรือเปล่า', cut: 'สิ่งที่ขึ้นบนจอยาวเกินไป จึงแสดงแค่ส่วนแรก',
    pyUnavailable: 'เครื่องนี้เปิด Python ไม่ได้ ลองอีกครั้ง หรือลองเบราว์เซอร์อื่น', checkUnavailable: 'ตอนนี้ยังตรวจคำตอบที่นี่ไม่ได้',
    casesTitle: 'ผลแต่ละชุด', caseVisible: 'ตัวอย่างที่ {n}', caseHidden: 'ชุดที่ซ่อนไว้ {n}', casePass: 'ถูก', caseFail: 'ยังไม่ถูก',
    caseLine: 'บรรทัดที่ {n} บนจอเป็นบรรทัดแรกที่ไม่ตรง', caseLines: 'จอควรขึ้น {k} บรรทัด',
    allRight: 'ถูกทุกชุดเลย {learner}!', allRightPlain: 'ถูกทุกชุดเลย!', someWrong: 'ถูก {x} จาก {y} ชุด ลองดูชุดที่ยังไม่ถูก',
    caseError: 'โปรแกรมทำชุดนี้ไม่จบ', nudgeCode: "กดรันแล้วเทียบสิ่งที่ขึ้นบนจอกับสิ่งที่โจทย์ต้องการทีละบรรทัด ดูว่าสิ่งที่ป้อนเข้าไปอยู่ในกล่องไหน",
    modelTitle: 'ตัวอย่างวิธีเขียน', modelPlanTitle: 'แผนการเขียนและบรรทัดสำคัญ', modelPoints: 'ส่วนนี้ของบทเรียนได้คะแนนครึ่งหนึ่ง',
  },
};
export type PyCodeCopy = typeof pyCodeCopy.en;
