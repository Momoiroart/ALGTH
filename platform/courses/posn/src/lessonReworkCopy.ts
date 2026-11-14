/** REWORK layout only (the Owner 30 Oct 20:42): the few words the mission band adds. The shared pysteps/copy.ts stays as it is. */
export const reworkCopy = {
  en: { checked: 'Checked', steps: 'Steps', lessons: 'Lessons', next: 'Next', back: 'Back', hide: 'Hide steps', stepDone: 'done', lesson: 'Lesson',
    // The lesson's progress pills (Relief 31 Oct 07:02, should): one short word a child of 6 can read for each part.
    pill: { predict: 'Guess', learn: 'Watch', practise: 'Try', fix: 'Fix', write: 'Write', challenge: 'Star' } },
  th: { checked: 'ตรวจแล้ว', steps: 'ขั้นตอน', lessons: 'บทเรียน', next: 'ต่อไป', back: 'ย้อนกลับ', hide: 'ซ่อนขั้นตอน', stepDone: 'ทำแล้ว', lesson: 'บทเรียน',
    pill: { predict: 'ทาย', learn: 'ดู', practise: 'ลอง', fix: 'แก้', write: 'เขียน', challenge: 'ดาว' } },
} as const;

export type ReworkLocale = keyof typeof reworkCopy;
