import type { MarsSlug } from '@algorithmics/posn/mars';

// Place, question and a hint. Talk is a preview, never evidence that the mission was solved.
type Beats = readonly [string, string, string];
export const marsQuestCopy = {
  'mars-m1l1': {
    th: ['แบตรอไปที่ฐาน', 'ควรวางแบตตอนไหน?', 'ไปถึงแท่นก่อนวางแบต'],
    en: ['A battery for the base', 'When should we drop it?', 'Reach the dock first.'],
  },
  'mars-m1l2': {
    th: ['แผงโซลาร์รอพลังงาน', 'ช่วงไหนเดินซ้ำกัน?', 'ลองใช้บล็อกทำซ้ำ'],
    en: ['Power the solar panels', 'Which steps repeat?', 'Try a Repeat block.'],
  },
  'mars-m1l3': {
    th: ['กางแผนที่กัน', 'รถหันไปทางไหน?', 'หาจุดเลี้ยวก่อนขับ'],
    en: ['Plan the route', 'Which way do we face?', 'Spot the first turn.'],
  },
  'mars-m1l4': {
    th: ['ฐานรอสัญญาณ', 'แตะแล้วให้รถทำอะไร?', 'ต่อบล็อกใต้เหตุการณ์'],
    en: ['The base is listening', 'What happens on touch?', 'Code the touch event.'],
  },
  'mars-m1l5': {
    th: ['นิทรรศการของเรา', 'อยากเล่าเรื่องอะไร?', 'ให้สองป้ายเล่าคนละตอน'],
    en: ['Our Mars exhibition', 'Which story will you tell?', 'One part on each sign.'],
  },
} as const satisfies Record<MarsSlug, Record<'th' | 'en', Beats>>;
