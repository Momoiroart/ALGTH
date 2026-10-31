/** REWORK layout only (the Owner 30 Oct 20:42): the few words the mission band adds. The shared pysteps/copy.ts stays as it is. */
export const reworkCopy = {
  en: { checked: 'Checked', steps: 'Steps', lessons: 'Lessons', next: 'Next', back: 'Back', hide: 'Hide steps', stepDone: 'done', lesson: 'Lesson' },
  th: { checked: 'ตรวจแล้ว', steps: 'ขั้นตอน', lessons: 'บทเรียน', next: 'ต่อไป', back: 'ย้อนกลับ', hide: 'ซ่อนขั้นตอน', stepDone: 'ทำแล้ว', lesson: 'บทเรียน' },
} as const;

export type ReworkLocale = keyof typeof reworkCopy;
