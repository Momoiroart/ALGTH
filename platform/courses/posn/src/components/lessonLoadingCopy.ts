// P1-B (PLAN_NOW sec 8, the Owner 13 Nov GO): the lesson's loading words, English and Thai. A loader only says what it
// is waiting for: it never claims a draft was saved and never shows a made-up percentage. The zone titles come from the
// player's own copy (pysteps/copy.ts flow), so the skeleton frame and the loaded lesson show the same words.
import { pyCopy } from '../pysteps/copy.ts';

const zones = (flow: typeof pyCopy.en.flow) => ({
  workspace: flow.workspace, traceZone: flow.traceZone, codeZone: flow.codeZone, taskZone: flow.taskZone, stageZone: flow.stageZone,
});

export const lessonLoadingCopy = {
  en: {
    lesson: 'Opening your lesson…',
    runtime: 'Getting the code runner ready…',
    stage: 'Getting Pong’s desert ready…',
    slow: 'Still loading. This can take longer on a slow connection. You can go back and open the lesson again.',
    loadingTrace: 'Loading the code',
    loadingTask: 'Loading the task',
    loadingStage: 'Loading Pong’s stage',
    loadingTitle: 'Loading the lesson name',
    tips: [
      'Pong walks one step of the trail for each step you get right.',
      'A wrong try is safe. Pong just waits for you.',
      'Read the task first: what should the program show?',
    ],
    ...zones(pyCopy.en.flow),
  },
  th: {
    lesson: 'กำลังเปิดบทเรียน…',
    runtime: 'กำลังเตรียมตัวรันโค้ด…',
    stage: 'กำลังเตรียมทะเลทรายของป๋อง…',
    slow: 'ยังโหลดอยู่ ถ้าเน็ตช้าอาจใช้เวลานานหน่อย กลับไปแล้วเปิดบทเรียนใหม่อีกครั้งก็ได้นะ',
    loadingTrace: 'กำลังโหลดโค้ด',
    loadingTask: 'กำลังโหลดโจทย์',
    loadingStage: 'กำลังโหลดเวทีของป๋อง',
    loadingTitle: 'กำลังโหลดชื่อบทเรียน',
    tips: [
      'ทุกขั้นที่ทำถูก ป๋องจะเดินไปข้างหน้าหนึ่งช่อง',
      'ตอบผิดก็ไม่เป็นไร ป๋องจะรอเราอยู่ตรงนั้น',
      'อ่านโจทย์ก่อนนะ โปรแกรมควรแสดงอะไรออกมา',
    ],
    ...zones(pyCopy.th.flow),
  },
} as const;
export type LessonLoadingCopy = typeof lessonLoadingCopy.en;
