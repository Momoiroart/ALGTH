import type { Copy } from '../types.ts';
import type { StageFrame } from '../blocks/program.ts';
import type { PyRunnerStep } from './types.ts';

/** Presentation only: no answers, target coordinates, grading or progress rules. */
export interface HkicoIsland {
  /** coordinates: x/y only (sc1-l1). heading, repeat, variables: the reading also shows the sprite's direction (C3).
   * board: no stage; the lesson's own block runner and its variable boxes are the board, and the island is a story
   * card above the task (C4 Blockly). */
  mechanic: 'coordinates' | 'heading' | 'repeat' | 'variables' | 'board';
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
  // C3 r2: the island stage gets no goal or step, so this copy promises only what it draws: the coast and lighthouse,
  // the lighthouse keeper's sprite, its walk (lit on 'path'), and the position and direction readings.
  'hkico-sc1-l2': {
    mechanic: 'heading',
    title: { en: 'The lighthouse keeper’s coast walk', th: 'ทางเดินเลียบชายฝั่งของผู้ดูแลประภาคาร' },
    mission: {
      en: 'Follow the lighthouse keeper’s sprite along the coast. ‘move’ walks the way it points, and each turn changes where it points. Follow the replay one block at a time.',
      th: 'ตามตัวละครของผู้ดูแลประภาคารเดินเลียบชายฝั่ง ‘move’ พาเดินไปทางที่หันอยู่ และทุกครั้งที่หมุน ทิศที่หันก็เปลี่ยน ลองดูการทำงานทีละบล็อก',
    },
    locked: {
      en: 'Predict from the blocks, then Check. When the replay opens, watch which way the lighthouse keeper’s sprite points before each move.',
      th: 'คาดเดาจากบล็อกแล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูว่าตัวละครของผู้ดูแลประภาคารหันไปทางไหนก่อนเดินแต่ละครั้ง',
    },
    learn: {
      en: 'Compare the direction before and after each turn, and the position after each move. Use Check to check your answer; watching the walk does not pass the task.',
      th: 'เปรียบเทียบทิศทางก่อนและหลังการหมุน และตำแหน่งหลังการเดินแต่ละครั้ง ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการเดินอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'The lighthouse keeper’s sprite should walk out along the coast and come back, but one turn sends it the wrong way: run the blocks and watch where it points after the turn.',
        th: 'ตัวละครของผู้ดูแลประภาคารควรเดินเลียบชายฝั่งออกไปแล้วเดินกลับมา แต่มีการหมุนครั้งหนึ่งที่ทำให้หันผิดทาง ลองรันบล็อกแล้วดูว่าหลังหมุนตัวละครหันไปทางไหน',
      },
      write: {
        en: 'Now steer the lighthouse keeper’s sprite yourself: point it, walk, turn and walk again. When you run your blocks, it walks them along the coast.',
        th: 'ตอนนี้ลองบังคับตัวละครของผู้ดูแลประภาคารเอง หันทิศ เดิน หมุน แล้วเดินอีกครั้ง เมื่อรันบล็อก ตัวละครจะเดินตามบล็อกของเราเลียบชายฝั่ง',
      },
    },
  },
  'hkico-sc1-l3': {
    mechanic: 'repeat',
    title: { en: 'The lighthouse keeper’s lit path', th: 'ทางเดินสว่างของผู้ดูแลประภาคาร' },
    mission: {
      en: 'Wherever the lighthouse keeper’s sprite walks, the path lights up behind it. Watch the blocks inside ‘repeat’ run again on every round. Follow the replay one block at a time.',
      th: 'ตัวละครของผู้ดูแลประภาคารเดินไปทางไหน ทางเดินข้างหลังก็สว่างขึ้น ลองดูบล็อกข้างใน ‘repeat’ ทำงานซ้ำในทุกรอบ ดูการทำงานทีละบล็อก',
    },
    locked: {
      en: 'Predict from the blocks, then Check. When the replay opens, count each round of ‘repeat’ as the lighthouse keeper’s sprite walks it.',
      th: 'คาดเดาจากบล็อกแล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองนับรอบของ ‘repeat’ ขณะที่ตัวละครของผู้ดูแลประภาคารเดิน',
    },
    learn: {
      en: 'Count the rounds: the same blocks run again each time. Use Check to check your answer; watching the walk does not pass the task.',
      th: 'ลองนับรอบดู บล็อกชุดเดิมจะทำงานซ้ำทุกรอบ ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการเดินอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'The lighthouse keeper’s sprite should walk a whole square and come back to where it started, but it stops short: run the blocks and count the corners it turns.',
        th: 'ตัวละครของผู้ดูแลประภาคารควรเดินครบรอบสี่เหลี่ยมแล้วกลับมาที่เดิม แต่หยุดก่อนครบ ลองรันบล็อกแล้วนับว่าตัวละครเลี้ยวไปกี่มุม',
      },
      write: {
        en: 'Now use ‘repeat’ to give the lighthouse keeper’s sprite a pattern to walk. When you run your blocks, it walks every round and the path lights up behind it.',
        th: 'ตอนนี้ลองใช้ ‘repeat’ สร้างรูปแบบให้ตัวละครของผู้ดูแลประภาคารเดิน เมื่อรันบล็อก ตัวละครจะเดินครบทุกรอบ และทางเดินข้างหลังจะสว่างขึ้น',
      },
    },
  },
  'hkico-sc1-l4': {
    mechanic: 'variables',
    title: { en: 'The lighthouse keeper’s numbers at dusk', th: 'ตัวเลขยามพลบค่ำของผู้ดูแลประภาคาร' },
    mission: {
      en: 'Variables keep numbers for the blocks that move the lighthouse keeper’s sprite. Watch each block use a variable’s value at the moment it runs.',
      th: 'ตัวแปรเก็บตัวเลขไว้ให้บล็อกที่สั่งตัวละครของผู้ดูแลประภาคารหยิบไปใช้ ลองดูว่าแต่ละบล็อกใช้ค่าในตัวแปรตอนที่บล็อกนั้นทำงาน',
    },
    locked: {
      en: 'Predict from the blocks, then Check. When the replay opens, watch which variable each block that moves the lighthouse keeper’s sprite uses.',
      th: 'คาดเดาจากบล็อกแล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูว่าบล็อกที่สั่งตัวละครของผู้ดูแลประภาคารแต่ละอันใช้ค่าจากตัวแปรไหน',
    },
    learn: {
      en: 'Compare a variable’s value with what the sprite does next. Use Check to check your answer; watching the walk does not pass the task.',
      th: 'เทียบค่าในตัวแปรกับสิ่งที่ตัวละครทำต่อจากนั้น ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการเดินอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'A variable should send the lighthouse keeper’s sprite up, but the sprite does not walk up: run the blocks and watch which way the variable points it.',
        th: 'ค่าในตัวแปรควรพาตัวละครของผู้ดูแลประภาคารเดินขึ้นบน แต่ตัวละครไม่ได้เดินขึ้น ลองรันบล็อกแล้วดูว่าตัวแปรทำให้ตัวละครหันไปทางไหน',
      },
      write: {
        en: 'Now set the variables yourself and let the blocks that move the lighthouse keeper’s sprite use them. When you run your blocks, the sprite moves by the numbers in your variables.',
        th: 'ตอนนี้ลองตั้งค่าตัวแปรเอง แล้วให้บล็อกที่สั่งตัวละครของผู้ดูแลประภาคารหยิบไปใช้ เมื่อรันบล็อก ตัวละครจะเคลื่อนที่ตามตัวเลขในตัวแปรของเรา',
      },
    },
  },
  // C4: Blockly has no sprite. Each lesson's own runner and its boxes are the lighthouse keeper's board at the Beacon.
  'hkico-bl1-l1': {
    mechanic: 'board',
    title: { en: 'The lighthouse keeper’s signal board', th: 'กระดานสัญญาณของผู้ดูแลประภาคาร' },
    mission: {
      en: 'Watch the lighthouse keeper’s signal board: each block sets, changes or prints a box, one at a time from the top. Follow the run one block at a time.',
      th: 'ดูกระดานสัญญาณของผู้ดูแลประภาคาร แต่ละบล็อกตั้งค่า เปลี่ยนค่า หรือพิมพ์ค่าในกล่อง ทีละอันจากบนลงล่าง ลองดูการทำงานทีละบล็อก',
    },
    locked: {
      en: 'Predict from the blocks what the signal board shows, then Check. When the run opens, watch the board one block at a time.',
      th: 'คาดเดาจากบล็อกว่ากระดานสัญญาณจะแสดงอะไร แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูกระดานทีละบล็อก',
    },
    learn: {
      en: 'Compare each box before and after a block. Use Check to check your answer; watching the board does not pass the task.',
      th: 'เปรียบเทียบค่าในแต่ละกล่องก่อนและหลังแต่ละบล็อก ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูกระดานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'The lighthouse keeper’s score should get its bonus, but the board prints the wrong score: run the blocks and watch which box each block changes.',
        th: 'คะแนนของผู้ดูแลประภาคารควรได้โบนัสเพิ่ม แต่กระดานพิมพ์คะแนนผิด ลองรันบล็อกแล้วดูว่าแต่ละบล็อกเปลี่ยนค่าในกล่องไหน',
      },
      write: {
        en: 'Now build a signal board yourself: print a box, change it, and print it again. When you run your blocks, the board shows each value.',
        th: 'ตอนนี้ลองสร้างกระดานสัญญาณเอง พิมพ์ค่าในกล่อง เปลี่ยนค่า แล้วพิมพ์อีกครั้ง เมื่อรันบล็อก กระดานจะแสดงค่าแต่ละค่าออกมา',
      },
    },
  },
  'hkico-bl1-l2': {
    mechanic: 'board',
    title: { en: 'Sharing out the lamp oil', th: 'แบ่งน้ำมันตะเกียง' },
    mission: {
      en: 'The lighthouse keeper shares out lamp oil with math blocks. Watch the inside block work out its value first, then the block around it.',
      th: 'ผู้ดูแลประภาคารแบ่งน้ำมันตะเกียงด้วยบล็อกคณิตศาสตร์ ลองดูว่าบล็อกข้างในคิดค่าเสร็จก่อน แล้วบล็อกที่ครอบอยู่จึงคิดต่อ',
    },
    locked: {
      en: 'Predict each share from the blocks, then Check. When the run opens, watch the value each math block gives.',
      th: 'คาดเดาจากบล็อกว่าแต่ละส่วนได้เท่าไร แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูว่าบล็อกคณิตศาสตร์แต่ละอันให้ค่าอะไร',
    },
    learn: {
      en: 'Compare the boxes before and after each math block: divide, remainder and round each give their own value. Use Check to check your answer; watching the board does not pass the task.',
      th: 'เปรียบเทียบค่าในกล่องก่อนและหลังบล็อกคณิตศาสตร์แต่ละอัน การหาร การหาเศษ และการปัดเศษให้ค่าต่างกัน ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูกระดานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'The lighthouse keeper wants a fair average of the oil, but the board prints the wrong share: run the blocks and watch the value each math block gives.',
        th: 'ผู้ดูแลประภาคารอยากได้ค่าเฉลี่ยของน้ำมันที่ถูกต้อง แต่กระดานพิมพ์ส่วนแบ่งผิด ลองรันบล็อกแล้วดูว่าบล็อกคณิตศาสตร์แต่ละอันให้ค่าอะไร',
      },
      write: {
        en: 'Now share out the lighthouse keeper’s time yourself with math blocks: whole hours, then the minutes left over. When you run your blocks, the board prints each part.',
        th: 'ตอนนี้ลองแบ่งเวลาของผู้ดูแลประภาคารเองด้วยบล็อกคณิตศาสตร์ ชั่วโมงเต็มก่อน แล้วตามด้วยนาทีที่เหลือ เมื่อรันบล็อก กระดานจะพิมพ์แต่ละส่วนออกมา',
      },
    },
  },
  'hkico-bl1-l3': {
    mechanic: 'board',
    title: { en: 'Messages for passing ships', th: 'ข้อความถึงเรือที่แล่นผ่าน' },
    mission: {
      en: 'The lighthouse keeper writes messages for passing ships with text blocks. Watch each block join, count or cut the words.',
      th: 'ผู้ดูแลประภาคารเขียนข้อความถึงเรือด้วยบล็อกข้อความ ลองดูว่าแต่ละบล็อกต่อคำ นับตัวอักษร หรือตัดคำอย่างไร',
    },
    locked: {
      en: 'Predict the message from the blocks, then Check. When the run opens, watch the message change one block at a time.',
      th: 'คาดเดาจากบล็อกว่าข้อความจะออกมาเป็นอย่างไร แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูข้อความเปลี่ยนไปทีละบล็อก',
    },
    learn: {
      en: 'Compare the message before and after each text block, and count letters from the first one, as Blockly does. Use Check to check your answer; watching the board does not pass the task.',
      th: 'เปรียบเทียบข้อความก่อนและหลังบล็อกข้อความแต่ละอัน และนับตัวอักษรตั้งแต่ตัวแรกแบบที่ Blockly นับ ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูกระดานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'The lighthouse keeper’s message should reach the ship with a space between each word, but it does not come out right: run the blocks and watch what each join adds.',
        th: 'ข้อความของผู้ดูแลประภาคารควรส่งถึงเรือโดยมีช่องว่างคั่นทุกคำ แต่ข้อความออกมาไม่ถูก ลองรันบล็อกแล้วดูว่าการต่อคำแต่ละครั้งเพิ่มอะไรเข้าไป',
      },
      write: {
        en: 'Now write the lighthouse keeper’s word check yourself: the first letter of a word, then how many letters it has. When you run your blocks, the board prints both.',
        th: 'ตอนนี้ลองต่อบล็อกตรวจคำให้ผู้ดูแลประภาคารเอง หยิบตัวอักษรตัวแรกของคำ แล้วตามด้วยจำนวนตัวอักษร เมื่อรันบล็อก กระดานจะพิมพ์ทั้งสองอย่างออกมา',
      },
    },
  },
  'hkico-bl1-l4': {
    mechanic: 'board',
    title: { en: 'Which lamp to light at dusk', th: 'จุดตะเกียงดวงไหนตอนพลบค่ำ' },
    mission: {
      en: 'At dusk the lighthouse keeper picks a lamp with true or false tests. Watch what each test answers, and which way the ‘if’ takes.',
      th: 'ตอนพลบค่ำ ผู้ดูแลประภาคารเลือกตะเกียงด้วยการทดสอบที่ตอบ true หรือ false ลองดูคำตอบของแต่ละการทดสอบ และดูว่า ‘if’ เลือกทางไหน',
    },
    locked: {
      en: 'Predict which way the blocks go, then Check. When the run opens, watch each test answer true or false.',
      th: 'คาดเดาจากบล็อกว่าโปรแกรมจะไปทางไหน แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูว่าแต่ละการทดสอบตอบ true หรือ false',
    },
    learn: {
      en: 'Compare each test’s answer with the way the ‘if’ takes: only the first true test runs its blocks. Use Check to check your answer; watching the board does not pass the task.',
      th: 'เทียบคำตอบของแต่ละการทดสอบกับทางที่ ‘if’ เลือก มีแค่ทางแรกที่เป็นจริงเท่านั้นที่ได้ทำงาน ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูกระดานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'The lighthouse keeper’s lamp test should say even or odd, but it picks the wrong word: run the blocks and watch what the test answers.',
        th: 'การทดสอบของผู้ดูแลประภาคารควรบอกว่าเป็นเลขคู่หรือเลขคี่ แต่เลือกคำผิด ลองรันบล็อกแล้วดูว่าการทดสอบตอบอะไรออกมา',
      },
      write: {
        en: 'Now build the lighthouse keeper’s age test yourself with compare and logic blocks. When you run your blocks, the board prints the way your ‘if’ takes.',
        th: 'ตอนนี้ลองสร้างการทดสอบอายุให้ผู้ดูแลประภาคารเองด้วยบล็อกเปรียบเทียบและบล็อกตรรกะ เมื่อรันบล็อก กระดานจะพิมพ์ทางที่ ‘if’ ของเราเลือก',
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
