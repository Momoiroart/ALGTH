// A demo coding lesson for unit tests only (B2): never in the catalog or pyCodeLessons.
import type { PyCodeLesson } from './types.ts';

export const pyCodeDemo: PyCodeLesson = {
  format: 'py-code', id: 'posn-pycode-demo', module: 'posn-py-demo', order: 1, time: 10, language: 'python', mode: 'fix',
  title: { en: 'Add two numbers', th: 'บวกเลขสองจำนวน' },
  story: { en: 'Wun wants the sum of two numbers, {learner}.', th: 'วุ่นอยากได้ผลบวกของเลขสองจำนวน {learner}' },
  prompt: { en: 'We enter 2 and 3. The screen should show 5.', th: 'เราป้อน 2 และ 3 จอควรขึ้น 5' },
  starter: 'a = input()\nb = input()\nprint(a + b)',
  visibleCases: [{ id: 'v1', input: ['2', '3'] }],
  hints: [
    { en: 'input() always gives text. Text + text joins the two texts.', th: 'input() ให้ค่าเป็นข้อความเสมอ ข้อความ + ข้อความ คือการต่อข้อความ' },
    { en: 'Turn each input into a number with int(): a = int(input()).', th: 'เปลี่ยนสิ่งที่ป้อนเป็นตัวเลขด้วย int(): a = int(input())', math: [{ en: '2 + 3 = 5', th: '2 + 3 = 5' }] },
  ],
  recap: { en: 'int() turns text into a number, so + adds instead of joining.', th: 'int() เปลี่ยนข้อความเป็นตัวเลข + จึงบวกแทนการต่อข้อความ' },
  notePrompt: { en: 'What did input() give you?', th: 'input() ให้ค่าแบบไหน' },
};
