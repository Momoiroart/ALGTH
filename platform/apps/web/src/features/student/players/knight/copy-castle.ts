import type { PlanCopy } from './copy-plan';
import { planCopy } from './copy-plan';

export const castleCopy: Record<'en' | 'th', PlanCopy> = {
  en: {
    ...planCopy.en, title: 'Coding Knight · Lesson 7 · The castle of keys', level: 'Lesson 7 · The castle of keys',
    partText: { done: 'Plan a route past the key.', check: 'Watch the door open.', learn: 'One key opens one door.' },
    have: keys => keys.join(', '),
    board: 'Castle courtyard', trail: 'Castle route', program: 'Drag here and hold to repeat',
    hint: stage => stage <= 6 ? 'Walk over the key before the lock.' : 'Each new door needs one key.',
    say: {
      ...planCopy.en.say, start: 'Collect a key, then walk through the door.',
      gap: 'The path turns here. Check the repeat count.',
      won: (stars, steps) => `Through the castle! ${'★'.repeat(stars)} ${steps} steps`,
      allDone: 'Castle complete!',
    },
  },
  th: {
    ...planCopy.th, title: 'อัศวินนักโค้ด · บทที่ 7 · ปราสาทแห่งกุญแจ', level: 'บทที่ 7 · ปราสาทแห่งกุญแจ',
    partText: { done: 'วางแผนเดินผ่านกุญแจ', check: 'ดูประตูเปิด', learn: 'กุญแจหนึ่งดอกเปิดได้หนึ่งประตู' },
    have: keys => keys.join(' '),
    board: 'ลานปราสาท', trail: 'ทางในปราสาท', program: 'ลากมาค้างที่นี่เพื่อทำซ้ำ',
    hint: stage => stage <= 6 ? 'เดินผ่านกุญแจก่อนถึงประตู' : 'แต่ละประตูใช้กุญแจหนึ่งดอก',
    say: {
      ...planCopy.th.say, start: 'เก็บกุญแจแล้วเดินเข้าประตู',
      gap: 'ทางเลี้ยวตรงนี้ ลองนับก้าวใหม่',
      won: (stars, steps) => `ผ่านปราสาทแล้ว! ${'★'.repeat(stars)} ${steps} ก้าว`,
      allDone: 'ผ่านปราสาทครบแล้ว!',
    },
  },
};

export function castleReading(locale: 'en' | 'th', keys: number, opened: number, total: number) {
  return locale === 'th' ? `มีกุญแจ ${keys} ดอก เปิดประตูแล้ว ${opened} จาก ${total} บาน`
    : `Keys held: ${keys}. Doors opened: ${opened} of ${total}.`;
}
