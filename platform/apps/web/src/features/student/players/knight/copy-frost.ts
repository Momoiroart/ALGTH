import type { PlanCopy } from './copy-plan';
import { guardianCopy } from './copy-guardians';

export const frostCopy: Record<'th' | 'en', PlanCopy> = {
  en: {
    ...guardianCopy.en, title: 'Coding Knight · Lesson 6 · Snowy peaks', level: 'Lesson 6 · Snowy peaks', board: 'Snowy peaks', trail: 'Snow trail', program: 'Drag here and hold to repeat',
    hint: stage => stage < 7 ? 'Hold an arrow to count steps.' : 'Stop next to the ice, then add Sword.',
    say: {
      ...guardianCopy.en.say, gap: 'Check the path.', start: 'Hold an arrow to repeat.',
      noGuardian: 'Stop beside the ice first.', guardianCleared: () => 'Ice cleared! Walk across.',
      gateClosed: () => 'Clear the ice to open the pass.',
      won: (stars, count) => `Summit reached! ${'★'.repeat(stars)} ${count} steps`,
      allDone: 'Snow trail complete!',
    },
  },
  th: {
    ...guardianCopy.th, title: 'อัศวินนักโค้ด · บทที่ 6 · ยอดเขาหิมะ', level: 'บทที่ 6 · ยอดเขาหิมะ', board: 'ยอดเขาหิมะ', trail: 'เส้นทางหิมะ', program: 'ลากมาค้างที่นี่เพื่อทำซ้ำ',
    hint: stage => stage < 7 ? 'กดลูกศรค้างเพื่อนับก้าว' : 'หยุดข้างน้ำแข็ง แล้วใส่คำสั่งดาบ',
    say: {
      ...guardianCopy.th.say, gap: 'ลองดูเส้นทางอีกครั้ง', start: 'กดลูกศรค้างเพื่อทำซ้ำ',
      noGuardian: 'หยุดข้างน้ำแข็งก่อนนะ', guardianCleared: () => 'น้ำแข็งแตกแล้ว เดินผ่านได้เลย',
      gateClosed: () => 'ทำให้น้ำแข็งแตกก่อนเปิดทาง',
      won: (stars, count) => `ถึงยอดเขาแล้ว! ${'★'.repeat(stars)} ${count} ก้าว`,
      allDone: 'ผ่านเส้นทางหิมะแล้ว!',
    },
  },
};
