import type { Locale } from '../types.ts';
import { countSteps, type Replay, type Subject } from './practiceRun.ts';

type Issue = 'syntax' | 'name' | 'type' | 'loop' | 'print' | 'say' | 'block' | 'trace';
const notes: Record<Issue, Record<Locale, string>> = {
  syntax: { th: 'ลองดูวงเล็บกับเครื่องหมายคำพูดว่าครบคู่ไหม แล้วดูช่องว่างต้นบรรทัดด้วยนะ',
    en: 'Check the pairs of brackets and quotes, then check the spaces at the start of each line.' },
  name: { th: 'ลองเทียบชื่อตัวแปรตอนสร้างกับตอนใช้ ตัวพิมพ์เล็กและใหญ่ต้องตรงกันนะ',
    en: 'Compare the variable name with where you created it. Check capital letters too.' },
  type: { th: 'ลองดูค่าทีละตัวว่าเป็นตัวเลขหรือข้อความ แล้วเช็กว่าใช้ด้วยกันได้ไหม',
    en: 'Look at each value. Is it a number or text? Check whether the operation works with both.' },
  loop: { th: 'ลองลดจำนวนรอบ แล้วดูทีละขั้นว่าค่าไหนเปลี่ยนให้ลูปหยุดได้',
    en: 'Try fewer repeats. Step through and watch what changes to make the loop stop.' },
  print: { th: 'ยังไม่เห็นผลลัพธ์ ลองรัน print("Hi") แยกหนึ่งบรรทัดก่อนนะ',
    en: 'No output yet. Try running print("Hi") on its own first.' },
  say: { th: 'ลองต่อบล็อกพูดกับข้อความสั้น ๆ แล้วดูที่เวทีฝึกนะ',
    en: 'Try a Say block with a short message and watch the practice stage.' },
  block: { th: 'ลองต่อบล็อกแสดงผลกับข้อความสั้น ๆ แล้วรันอีกครั้ง',
    en: 'Connect a short message to a print block, then run it again.' },
  trace: { th: 'ลองกดทีละบรรทัด ดูว่าค่าเริ่มเปลี่ยนตรงไหน แล้วแก้ทีละจุดนะ',
    en: 'Try Step and watch where the values change. Adjust one thing at a time.' },
};

// Only the practice runner can supply this input. No code or error text is echoed.
export function practiceIssue({ result }: Replay, language: Subject): Issue | undefined {
  if (result.kind === 'timeout') return 'loop';
  if (result.kind === 'error') {
    const error = result.error ?? '';
    if (/SyntaxError|IndentationError|TabError/.test(error)) return 'syntax';
    if (/NameError/.test(error)) return 'name';
    if (/TypeError/.test(error)) return 'type';
    return 'trace';
  }
  // Scratch emits its stage coordinates even for an empty workspace.
  if (language === 'scratch') return countSteps(result) ? undefined : 'say';
  if (!result.out.trim()) return language === 'python' ? 'print' : 'block';
}

export type PracticeTip = { repeated: boolean; issue: Issue };
export const practiceTip = (tip: PracticeTip, locale: Locale) => notes[tip.issue][locale];
