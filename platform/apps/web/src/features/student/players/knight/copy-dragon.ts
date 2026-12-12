import type { PlanCopy } from './copy-plan';
import { planCopy } from './copy-plan';

export const dragonCopy: Record<'th' | 'en', PlanCopy> = {
  en: {
    ...planCopy.en, title: 'Coding Knight · Lesson 8 · The dragon tower', level: 'Lesson 8 · The dragon tower',
    board: 'Dragon tower', trail: 'Tower steps', program: 'Drag here and hold to repeat',
    hint: stage => stage === 12 ? 'Light the hearth before crossing.' : 'Use Torch beside a fire crab.',
    say: {
      ...planCopy.en.say, start: 'Count the steps to the flag.',
      gap: 'A gap! Check where to turn.',
      won: (stars, steps) => `Flag reached! ${'★'.repeat(stars)} ${steps} steps`,
      allDone: 'The dragon tower is lit!',
    },
  },
  th: {
    ...planCopy.th, title: 'อัศวินนักโค้ด · บทที่ 8 · หอคอยมังกร', level: 'บทที่ 8 · หอคอยมังกร',
    board: 'หอคอยมังกร', trail: 'เส้นทางหอคอย', program: 'ลากมาค้างที่นี่เพื่อทำซ้ำ',
    hint: stage => stage === 12 ? 'จุดเตาผิงก่อนข้ามไป' : 'ใช้คบเพลิงข้างปูไฟ',
    say: {
      ...planCopy.th.say, start: 'นับก้าวไปถึงธง', gap: 'เจอช่องว่าง ลองดูจุดเลี้ยวใหม่',
      won: (stars, steps) => `ถึงธงแล้ว! ${'★'.repeat(stars)} ${steps} ก้าว`,
      allDone: 'หอคอยมังกรสว่างแล้ว!',
    },
  },
};

// Match the executable v1 programs. The old display strings for steps 1,
// 4, 5 and 8 undercounted one move. No edits to the authored task data.
export const towerIdeas: Record<string, { en: string; th: string }> = {
  'ck8-t1': { en: 'Repeat 6 steps right to reach the tower flag.', th: 'เดินขวาซ้ำ 6 ก้าวไปที่ธงหอคอย' },
  'ck8-t4': { en: 'Right 3, Torch beside the fire crab, then right 5.', th: 'ขวา 3 ก้าว ใช้คบเพลิงข้างปูไฟ แล้วขวาอีก 5 ก้าว' },
  'ck8-t5': { en: 'Left 3, Torch, then left 5 to the flag.', th: 'ซ้าย 3 ก้าว ใช้คบเพลิง แล้วซ้ายอีก 5 ก้าวถึงธง' },
  'ck8-t8': { en: 'Go right 8, then down 2 toward the summit.', th: 'ขวา 8 ก้าว แล้วลง 2 ก้าวสู่ยอดหอคอย' },
};
