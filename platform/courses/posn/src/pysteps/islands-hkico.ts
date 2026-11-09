import type { Copy } from '../types.ts';
import type { StageFrame } from '../blocks/program.ts';
import type { PyRunnerStep } from './types.ts';

/** Presentation only: no answers, target coordinates, grading or progress rules. */
export interface HkicoIsland {
  /** coordinates: x/y only (sc1-l1). heading, repeat, variables: the reading also shows the sprite's direction (C3). */
  mechanic: 'coordinates' | 'heading' | 'repeat' | 'variables';
  title: Copy;
  mission: Copy;
  locked: Copy;
  learn: Copy;
  /** C2: the island's story line above a fix or write code step; the step's own task text still says what to do. */
  code?: Readonly<Record<'fix' | 'write', Copy>>;
}
const islands: Readonly<Record<string, HkicoIsland>> = {
  'hkico-sc1-l1': {
    mechanic: 'coordinates',
    title: { en: 'Pong’s coordinate expedition', th: 'ป๋องสำรวจพิกัด' },
    mission: {
      en: 'Help Pong read the route. Each block changes the position or reports it. Follow the replay one block at a time.',
      th: 'ช่วยป๋องอ่านเส้นทาง แต่ละบล็อกจะเปลี่ยนตำแหน่งหรือบอกตำแหน่ง ลองดูการทำงานทีละบล็อก',
    },
    locked: {
      en: 'Predict from the blocks, then Check. Open the replay when it becomes available to follow the route.',
      th: 'คาดเดาจากบล็อกแล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองติดตามเส้นทางทีละบล็อก',
    },
    learn: {
      en: 'Compare x and y before and after a block. Use Check to check your answer; watching the route does not pass the task.',
      th: 'เปรียบเทียบ x และ y ก่อนและหลังแต่ละบล็อก ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูเส้นทางอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'Pong is the sprite on this stage. Pong’s route stops in the wrong place: run the blocks and watch where Pong walks and stops.',
        th: 'ป๋องคือตัวละครบนเวทีนี้ เส้นทางของป๋องไปหยุดผิดที่ ลองรันบล็อกแล้วดูว่าป๋องเดินไปหยุดที่ไหน',
      },
      write: {
        en: 'Pong is the sprite on this stage. Now plan Pong’s route yourself: when you run your blocks, Pong walks them on the stage.',
        th: 'ป๋องคือตัวละครบนเวทีนี้ ตอนนี้ลองวางเส้นทางให้ป๋องเอง เมื่อรันบล็อก ป๋องจะเดินตามบล็อกของเราบนเวที',
      },
    },
  },
  // C3: the other Scratch lessons keep their own 2D worlds on the Beacon's coast (world.ts) and their own story's keeper.
  'hkico-sc1-l2': {
    mechanic: 'heading',
    title: { en: 'The keeper’s walk to the dock', th: 'ทางเดินไปท่าเรือของผู้ดูแล' },
    mission: {
      en: 'Follow the keeper’s sprite to the dock. ‘move’ walks the way it points, and each turn changes where it points. Follow the replay one block at a time.',
      th: 'ตามตัวละครของผู้ดูแลไปที่ท่าเรือ ‘move’ พาเดินไปทางที่หันอยู่ และทุกครั้งที่หมุน ทิศที่หันก็เปลี่ยน ลองดูการทำงานทีละบล็อก',
    },
    locked: {
      en: 'Predict from the blocks, then Check. When the replay opens, watch which way the sprite points before each move.',
      th: 'คาดเดาจากบล็อกแล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูว่าตัวละครหันไปทางไหนก่อนเดินแต่ละครั้ง',
    },
    learn: {
      en: 'Compare the direction before and after each turn, and the position after each move. Use Check to check your answer; watching the walk does not pass the task.',
      th: 'เปรียบเทียบทิศทางก่อนและหลังการหมุน และตำแหน่งหลังการเดินแต่ละครั้ง ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการเดินอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'The keeper’s sprite should walk out and come back, but one turn sends it the wrong way: run the blocks and watch where it points after the turn.',
        th: 'ตัวละครของผู้ดูแลควรเดินออกไปแล้วเดินกลับมา แต่มีการหมุนครั้งหนึ่งที่ทำให้หันผิดทาง ลองรันบล็อกแล้วดูว่าหลังหมุนตัวละครหันไปทางไหน',
      },
      write: {
        en: 'Now steer the keeper’s sprite yourself: point it, walk, turn and walk again. When you run your blocks, the sprite walks them by the dock.',
        th: 'ตอนนี้ลองบังคับตัวละครของผู้ดูแลเอง หันทิศ เดิน หมุน แล้วเดินอีกครั้ง เมื่อรันบล็อก ตัวละครจะเดินตามบล็อกของเราข้างท่าเรือ',
      },
    },
  },
  'hkico-sc1-l3': {
    mechanic: 'repeat',
    title: { en: 'The lit path round the lamp', th: 'ทางเดินสว่างรอบตะเกียง' },
    mission: {
      en: 'Every walk round the lamp lights the path. Watch the blocks inside ‘repeat’ run again on every round. Follow the replay one block at a time.',
      th: 'ทุกครั้งที่เดินรอบตะเกียง ทางเดินจะสว่างขึ้น ลองดูบล็อกข้างใน ‘repeat’ ทำงานซ้ำในทุกรอบ ดูการทำงานทีละบล็อก',
    },
    locked: {
      en: 'Predict from the blocks, then Check. When the replay opens, count each round of the repeat as the sprite walks it.',
      th: 'คาดเดาจากบล็อกแล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองนับรอบของ repeat ขณะที่ตัวละครเดิน',
    },
    learn: {
      en: 'Count the rounds: the same blocks run again each time. Use Check to check your answer; watching the walk does not pass the task.',
      th: 'ลองนับรอบดู บล็อกชุดเดิมจะทำงานซ้ำทุกรอบ ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการเดินอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'The keeper’s sprite should walk a whole square round the lamp and come back, but it stops short: run the blocks and count the corners it turns.',
        th: 'ตัวละครของผู้ดูแลควรเดินครบรอบสี่เหลี่ยมรอบตะเกียงแล้วกลับมาที่เดิม แต่หยุดก่อนครบ ลองรันบล็อกแล้วนับว่าตัวละครเลี้ยวไปกี่มุม',
      },
      write: {
        en: 'Now build the keeper’s sprite a pattern with repeat. When you run your blocks, the sprite walks every round and lights the path.',
        th: 'ตอนนี้ลองสร้างรูปแบบซ้ำให้ตัวละครของผู้ดูแลด้วย repeat เมื่อรันบล็อก ตัวละครจะเดินครบทุกรอบและทางเดินจะสว่างขึ้น',
      },
    },
  },
  'hkico-sc1-l4': {
    mechanic: 'variables',
    title: { en: 'The keeper’s number cards', th: 'การ์ดตัวเลขของผู้ดูแล' },
    mission: {
      en: 'The keeper’s cards keep numbers in variables, and the sprite blocks use them. Watch each block use a card’s value at the moment it runs.',
      th: 'การ์ดของผู้ดูแลเก็บตัวเลขไว้ในตัวแปร และบล็อกของตัวละครหยิบไปใช้ ลองดูว่าแต่ละบล็อกใช้ค่าบนการ์ดในตอนที่บล็อกนั้นทำงาน',
    },
    locked: {
      en: 'Predict from the blocks, then Check. When the replay opens, watch which card value each sprite block uses.',
      th: 'คาดเดาจากบล็อกแล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูว่าบล็อกของตัวละครแต่ละอันใช้ค่าจากการ์ดใบไหน',
    },
    learn: {
      en: 'Compare a variable’s value with what the sprite does next. Use Check to check your answer; watching the walk does not pass the task.',
      th: 'เทียบค่าในตัวแปรกับสิ่งที่ตัวละครทำต่อจากนั้น ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการเดินอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'A number card should send the keeper’s sprite up, but the sprite does not walk up: run the blocks and watch which way the card points it.',
        th: 'การ์ดตัวเลขควรพาตัวละครของผู้ดูแลเดินขึ้นบน แต่ตัวละครไม่ได้เดินขึ้น ลองรันบล็อกแล้วดูว่าการ์ดทำให้ตัวละครหันไปทางไหน',
      },
      write: {
        en: 'Now fill the keeper’s number cards yourself and let the sprite blocks use them. When you run your blocks, the sprite moves by the numbers on your cards.',
        th: 'ตอนนี้ลองใส่ตัวเลขบนการ์ดของผู้ดูแลเอง แล้วให้บล็อกของตัวละครหยิบไปใช้ เมื่อรันบล็อก ตัวละครจะเคลื่อนที่ตามตัวเลขบนการ์ดของเรา',
      },
    },
  },
};
export const hkicoIsland = (lesson: string): HkicoIsland | undefined =>
  Object.hasOwn(islands, lesson) ? islands[lesson] : undefined;

/** A before-block frame, not a guessed position reconstructed from printed variables.
 * Fail closed if the visible runner and runtime are not the same sequence. */
export function islandFrame(
  frames: readonly StageFrame[], runtime: readonly PyRunnerStep[], visible: readonly PyRunnerStep[], at: number,
): StageFrame | undefined {
  if (!Number.isInteger(at) || at < 0 || at >= visible.length || frames.length !== runtime.length ||
      runtime.length !== visible.length || runtime.some((step, i) => step.line !== visible[i]?.line)) return undefined;
  return frames[at];
}

export const islandCopy = {
  en: { loading: 'Loading the route…', unavailable: 'The route is unavailable. You can still use the blocks and replay.',
    replayFailed: 'The replay could not load. Try opening it again. You can still answer and use Check.',
    before: 'Before this block', end: 'End of this run', position: 'Position', change: 'Change since the previous frame',
    direction: 'Direction', x: 'x', y: 'y' },
  th: { loading: 'กำลังเตรียมเส้นทาง…', unavailable: 'ยังแสดงเส้นทางไม่ได้ แต่ยังอ่านบล็อกและดูการทำงานได้',
    replayFailed: 'ยังโหลดการทำงานไม่ได้ ลองเปิดอีกครั้ง ยังเลือกคำตอบและกดตรวจคำตอบได้ตามปกติ',
    before: 'ก่อนบล็อกนี้ทำงาน', end: 'เมื่อรอบนี้ทำงานจบ', position: 'ตำแหน่ง', change: 'การเปลี่ยนแปลงจากภาพก่อนหน้า',
    direction: 'ทิศทาง', x: 'x', y: 'y' },
};
