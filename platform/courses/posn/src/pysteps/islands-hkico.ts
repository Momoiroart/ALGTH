import type { Copy } from '../types.ts';
import type { StageFrame } from '../blocks/program.ts';
import type { PyRunnerStep } from './types.ts';

/** Presentation only: no answers, target coordinates, grading or progress rules. */
export interface HkicoIsland {
  /** coordinates: x/y only (sc1-l1). heading, repeat, variables: the reading also shows the sprite's direction (C3).
   * board: no stage; the lesson's own block runner and its variable boxes are the board, and the island is a story
   * card above the task (C4 Blockly, C5 Python, where the board is the line runner). */
  mechanic: 'coordinates' | 'heading' | 'repeat' | 'variables' | 'board';
  title: Copy;
  mission: Copy;
  locked: Copy;
  learn: Copy;
  /** C2: the island's story line above a fix or write code step; the step's own task text still says what to do.
   * C5: a module final has no code step, so it has no code lines. */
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
    title: { en: 'The lighthouse keeper’s lamp oil', th: 'น้ำมันตะเกียงของผู้ดูแลประภาคาร' },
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
    title: { en: 'The lighthouse keeper’s messages for ships', th: 'ข้อความถึงเรือของผู้ดูแลประภาคาร' },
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
    title: { en: 'The lighthouse keeper’s lamp at dusk', th: 'ตะเกียงยามพลบค่ำของผู้ดูแลประภาคาร' },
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
        en: 'The lighthouse keeper’s number test should say even or odd, but it picks the wrong word: run the blocks and watch what the test answers.',
        th: 'การทดสอบตัวเลขของผู้ดูแลประภาคารควรบอกว่าเป็นเลขคู่หรือเลขคี่ แต่เลือกคำผิด ลองรันบล็อกแล้วดูว่าการทดสอบตอบอะไรออกมา',
      },
      write: {
        en: 'Now build the lighthouse keeper’s age test yourself with compare and logic blocks. When you run your blocks, the board prints the way your ‘if’ takes.',
        th: 'ตอนนี้ลองสร้างการทดสอบอายุให้ผู้ดูแลประภาคารเองด้วยบล็อกเปรียบเทียบและบล็อกตรรกะ เมื่อรันบล็อก กระดานจะพิมพ์ทางที่ ‘if’ ของเราเลือก',
      },
    },
  },
  // C5: HKICO Python has no sprite either. Each lesson's own line runner and its boxes are the board, and the card uses
  // the lesson's own story people and places: Wun and the lighthouse keeper at the Beacon (module one), Wun and the
  // dock workers at the Dock (module two). A module final has no code step, so its card has no code lines.
  'hkico-py1-l1': {
    mechanic: 'board',
    title: { en: 'Counting with the lamp at the Beacon', th: 'นับด้วยตะเกียงที่ประภาคาร' },
    mission: {
      en: 'Wun counts with the lighthouse keeper’s lamp at the Beacon: ‘/’ shares out exactly, ‘//’ counts whole groups and ‘%’ keeps what is left. Follow the run one line at a time.',
      th: 'วุ้นนับด้วยตะเกียงของผู้ดูแลประภาคาร ‘/’ แบ่งได้ละเอียด ‘//’ นับกลุ่มเต็ม และ ‘%’ เก็บเศษที่เหลือ ลองดูการทำงานทีละบรรทัด',
    },
    locked: {
      en: 'Predict from the code what the lamp counts, then Check. When the run opens, watch each box one line at a time.',
      th: 'คาดเดาจากโค้ดว่าตะเกียงจะนับได้เท่าไร แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูค่าในกล่องทีละบรรทัด',
    },
    learn: {
      en: 'Compare each box before and after a line: ‘/’, ‘//’ and ‘%’ each give their own value. Use Check to check your answer; watching the run does not pass the task.',
      th: 'เปรียบเทียบค่าในแต่ละกล่องก่อนและหลังแต่ละบรรทัด ‘/’ ‘//’ และ ‘%’ ให้ค่าต่างกัน ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการทำงานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'The Beacon clock should turn minutes into whole hours and the minutes left over, but the output is not right: run the program and watch which operator gives each value.',
        th: 'นาฬิกาประภาคารควรเปลี่ยนนาทีเป็นชั่วโมงเต็มและนาทีที่เหลือ แต่ผลลัพธ์ออกมาไม่ถูก ลองรันโปรแกรมแล้วดูว่าตัวดำเนินการไหนให้ค่าแต่ละค่า',
      },
      write: {
        en: 'Now write it yourself: help Wun add up every digit of a number at the Beacon. Run your program and compare its output with the task.',
        th: 'ตอนนี้ลองเขียนเอง ช่วยวุ้นบวกเลขโดดทุกตัวของจำนวนที่ประภาคาร แล้วรันโปรแกรมและเทียบผลลัพธ์กับโจทย์',
      },
    },
  },
  'hkico-py1-l2': {
    mechanic: 'board',
    title: { en: 'When the Beacon lights', th: 'ประภาคารจะส่องแสงเมื่อไร' },
    mission: {
      en: 'The Beacon lights only when the lighthouse keeper’s checks say True. Wun reads each check aloud: watch what each comparison gives, one line at a time.',
      th: 'ประภาคารจะส่องแสงก็ต่อเมื่อการตรวจของผู้ดูแลประภาคารได้ True วุ้นอ่านการตรวจแต่ละข้อออกเสียง ลองดูว่าการเปรียบเทียบแต่ละอันให้ค่าอะไร ทีละบรรทัด',
    },
    locked: {
      en: 'Predict from the code whether each check says True or False, then Check. When the run opens, watch each check one line at a time.',
      th: 'คาดเดาจากโค้ดว่าการตรวจแต่ละข้อได้ True หรือ False แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูการตรวจทีละบรรทัด',
    },
    learn: {
      en: 'Compare each check with the boxes it reads: a comparison always gives True or False. Use Check to check your answer; watching the run does not pass the task.',
      th: 'เทียบการตรวจแต่ละข้อกับค่าในกล่องที่ใช้ การเปรียบเทียบให้ค่า True หรือ False เสมอ ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการทำงานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'The Beacon should light for every ship between the two marks, but the check does not come out right: run the program and watch what each part of the check gives.',
        th: 'ประภาคารควรส่องแสงให้เรือทุกลำที่อยู่ระหว่างเส้นทั้งสอง แต่การตรวจออกมาไม่ถูก ลองรันโปรแกรมแล้วดูว่าการตรวจแต่ละส่วนให้ค่าอะไร',
      },
      write: {
        en: 'Now write Wun’s leap year check yourself. Run your program and compare its True or False with the task.',
        th: 'ตอนนี้ลองเขียนการตรวจปีอธิกสุรทินของวุ้นเอง แล้วรันโปรแกรมและเทียบ True หรือ False ที่ได้กับโจทย์',
      },
    },
  },
  'hkico-py1-l3': {
    mechanic: 'board',
    title: { en: 'The Beacon’s row of signal lamps', th: 'แถวตะเกียงสัญญาณของประภาคาร' },
    mission: {
      en: 'The Beacon sends its signal as a row of lamps, each on or off: a number in base two. Wun reads the lamps and flips them with ‘^’. Follow the run one line at a time.',
      th: 'ประภาคารส่งสัญญาณเป็นแถวตะเกียงที่เปิดหรือปิด แถวตะเกียงนี้คือจำนวนในฐานสอง วุ้นอ่านแถวตะเกียงและสลับด้วย ‘^’ ลองดูการทำงานทีละบรรทัด',
    },
    locked: {
      en: 'Predict from the code which lamps are on, then Check. When the run opens, watch each box one line at a time.',
      th: 'คาดเดาจากโค้ดว่าตะเกียงดวงไหนเปิดอยู่ แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูค่าในกล่องทีละบรรทัด',
    },
    learn: {
      en: 'Write each box in base two and compare the lamps before and after a line: a bit operator works lamp by lamp. Use Check to check your answer; watching the run does not pass the task.',
      th: 'ลองเขียนค่าในแต่ละกล่องเป็นฐานสอง แล้วเทียบตะเกียงก่อนและหลังแต่ละบรรทัด ตัวดำเนินการบิตทำงานทีละดวง ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการทำงานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'The Beacon should show two signals made from the same two rows of lamps, but the output is not right: run the program and compare the lamps one by one.',
        th: 'ประภาคารควรแสดงสัญญาณสองแบบจากแถวตะเกียงสองแถวเดียวกัน แต่ผลลัพธ์ออกมาไม่ถูก ลองรันโปรแกรมแล้วเทียบตะเกียงทีละดวง',
      },
      write: {
        en: 'Now flip the Beacon’s lamps yourself: a second row says which lamps to flip. Run your program and read the new row of lamps.',
        th: 'ตอนนี้ลองสลับตะเกียงของประภาคารเอง อีกแถวหนึ่งบอกว่าต้องสลับดวงไหน แล้วรันโปรแกรมและอ่านแถวตะเกียงใหม่',
      },
    },
  },
  'hkico-py1-l4': {
    mechanic: 'board',
    title: { en: 'Signal words on the Beacon wall', th: 'คำสัญญาณบนผนังประภาคาร' },
    mission: {
      en: 'The lighthouse keeper paints signal words on the Beacon wall. Wun watches ‘+’ join words, ‘*’ repeat them and input() hand over text. Follow the run one line at a time.',
      th: 'ผู้ดูแลประภาคารทาสีคำสัญญาณบนผนังประภาคาร วุ้นดูว่า ‘+’ ต่อคำ ‘*’ ทำซ้ำคำ และ input() ให้ข้อความออกมา ลองดูการทำงานทีละบรรทัด',
    },
    locked: {
      en: 'Predict from the code what gets painted on the wall, then Check. When the run opens, watch the text in each box one line at a time.',
      th: 'คาดเดาจากโค้ดว่าบนผนังจะมีคำอะไร แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูข้อความในกล่องทีละบรรทัด',
    },
    learn: {
      en: 'Compare the text in each box before and after a line, and notice whether a box holds text or a number. Use Check to check your answer; watching the run does not pass the task.',
      th: 'เปรียบเทียบข้อความในแต่ละกล่องก่อนและหลังแต่ละบรรทัด และสังเกตว่ากล่องเก็บข้อความหรือตัวเลข ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการทำงานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'The lighthouse keeper wants a word painted again and again, then its length, but the output is not right: run the program and watch what each line hands over.',
        th: 'ผู้ดูแลประภาคารอยากทาสีคำเดิมซ้ำหลายครั้ง แล้วบอกความยาว แต่ผลลัพธ์ออกมาไม่ถูก ลองรันโปรแกรมแล้วดูว่าแต่ละบรรทัดให้อะไรออกมา',
      },
      write: {
        en: 'Now paint a name on the Beacon wall yourself: the surname in capitals, then the first name. Run your program and compare it with the task.',
        th: 'ตอนนี้ลองทาสีชื่อบนผนังประภาคารเอง นามสกุลเป็นตัวพิมพ์ใหญ่ แล้วตามด้วยชื่อ แล้วรันโปรแกรมและเทียบกับโจทย์',
      },
    },
  },
  'hkico-py1-l5': {
    mechanic: 'board',
    title: { en: 'Flags on the Beacon mast', th: 'ธงบนเสาประภาคาร' },
    mission: {
      en: 'Signal flags hang in a row on the Beacon mast, numbered from zero. Wun picks one flag, a run of flags and every second flag. Follow the run one line at a time.',
      th: 'ธงสัญญาณแขวนเรียงกันบนเสาประภาคาร เริ่มนับจากศูนย์ วุ้นเลือกธงหนึ่งผืน ธงหลายผืนติดกัน และธงเว้นผืน ลองดูการทำงานทีละบรรทัด',
    },
    locked: {
      en: 'Predict from the code which flags each line picks, then Check. When the run opens, watch each box one line at a time.',
      th: 'คาดเดาจากโค้ดว่าแต่ละบรรทัดเลือกธงผืนไหน แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูค่าในกล่องทีละบรรทัด',
    },
    learn: {
      en: 'Count the flags from zero, and check where each slice starts and stops. Use Check to check your answer; watching the run does not pass the task.',
      th: 'นับธงเริ่มจากศูนย์ และดูว่าการตัดแต่ละครั้งเริ่มและหยุดตรงไหน ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการทำงานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'Wun wants the first flags and the last flags on the mast, but the output is not right: run the program and watch which flags each slice picks.',
        th: 'วุ้นอยากได้ธงชุดแรกและธงชุดท้ายบนเสา แต่ผลลัพธ์ออกมาไม่ถูก ลองรันโปรแกรมแล้วดูว่าการตัดแต่ละครั้งเลือกธงผืนไหน',
      },
      write: {
        en: 'Now read the row of flags backwards yourself, and check whether it reads the same both ways. Run your program and compare it with the task.',
        th: 'ตอนนี้ลองอ่านแถวธงย้อนกลับเอง แล้วตรวจว่าอ่านได้เหมือนกันทั้งสองทางไหม แล้วรันโปรแกรมและเทียบกับโจทย์',
      },
    },
  },
  'hkico-py1-final': {
    mechanic: 'board',
    title: { en: 'Exam day at the Beacon', th: 'วันสอบที่ประภาคาร' },
    mission: {
      en: 'Everything from the Beacon comes together here: division, checks, lamps, signal words and flags. Wun reads each question line by line before choosing.',
      th: 'ทุกอย่างที่ประภาคารมารวมกันที่นี่ ทั้งการหาร การตรวจ แถวตะเกียง คำสัญญาณ และธง วุ้นอ่านโจทย์ทีละบรรทัดก่อนเลือกคำตอบ',
    },
    locked: {
      en: 'Work each question out from the code, line by line, on paper first. Then pick your answer and Check.',
      th: 'ไล่โค้ดทีละบรรทัดบนกระดาษก่อน แล้วเลือกคำตอบและกดตรวจคำตอบ',
    },
    learn: {
      en: 'Trace the boxes line by line on paper before you choose. Use Check to check your answer; reading the code again does not pass the question.',
      th: 'ไล่ค่าในกล่องทีละบรรทัดบนกระดาษก่อนเลือกคำตอบ ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การอ่านโค้ดซ้ำอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
  },
  'hkico-py2-l1': {
    mechanic: 'board',
    title: { en: 'Loading crates at the Dock', th: 'ขนลังสินค้าที่ท่าเรือ' },
    mission: {
      en: 'Wun loads cargo at the Dock. The crates stand in a row, each with a place numbered from zero. Watch how each list method changes the row, one line at a time.',
      th: 'วุ้นขนสินค้าที่ท่าเรือ ลังวางเรียงเป็นแถว แต่ละใบมีเลขตำแหน่งที่เริ่มจากศูนย์ ลองดูว่าเมธอดของลิสต์แต่ละอันเปลี่ยนแถวลังอย่างไร ทีละบรรทัด',
    },
    locked: {
      en: 'Predict from the code which crates are in the row, then Check. When the run opens, watch the list one line at a time.',
      th: 'คาดเดาจากโค้ดว่าในแถวมีลังใบไหนบ้าง แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูลิสต์ทีละบรรทัด',
    },
    learn: {
      en: 'Compare the list before and after each line, and notice which lines change the row of crates. Use Check to check your answer; watching the run does not pass the task.',
      th: 'เปรียบเทียบลิสต์ก่อนและหลังแต่ละบรรทัด และสังเกตว่าบรรทัดไหนเปลี่ยนแถวลัง ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการทำงานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'The Dock’s list of crates should get one more crate at the end, but the output is not right: run the program and watch the list after each line.',
        th: 'ลิสต์ลังของท่าเรือควรมีลังเพิ่มอีกใบที่ท้ายแถว แต่ผลลัพธ์ออกมาไม่ถูก ลองรันโปรแกรมแล้วดูลิสต์หลังแต่ละบรรทัด',
      },
      write: {
        en: 'Now read the crate labels yourself: the first word, the last word and the words in between. Run your program and compare it with the task.',
        th: 'ตอนนี้ลองอ่านป้ายลังเอง คำแรก คำสุดท้าย และคำที่อยู่ระหว่างกลาง แล้วรันโปรแกรมและเทียบกับโจทย์',
      },
    },
  },
  'hkico-py2-l2': {
    mechanic: 'board',
    title: { en: 'Two workers, one cargo list at the Dock', th: 'คนงานท่าเรือสองคน ลิสต์สินค้าเดียว' },
    mission: {
      en: 'Two dock workers at the Dock share one cargo list. When one changes it, the other sees the change too. Watch which names show the same list, one line at a time.',
      th: 'คนงานท่าเรือสองคนใช้ลิสต์สินค้าร่วมกัน พอคนหนึ่งแก้ลิสต์ อีกคนก็เห็นการเปลี่ยนแปลงด้วย ลองดูว่าชื่อไหนแสดงลิสต์เดียวกัน ทีละบรรทัด',
    },
    locked: {
      en: 'Predict from the code what each dock worker’s list holds, then Check. When the run opens, watch both names one line at a time.',
      th: 'คาดเดาจากโค้ดว่าลิสต์ของคนงานแต่ละคนมีอะไร แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูทั้งสองชื่อทีละบรรทัด',
    },
    learn: {
      en: 'Compare each name’s list before and after a line, and notice when two names show the same change. Use Check to check your answer; watching the run does not pass the task.',
      th: 'เปรียบเทียบลิสต์ของแต่ละชื่อก่อนและหลังแต่ละบรรทัด และสังเกตว่าเมื่อไรสองชื่อเห็นการเปลี่ยนแปลงเดียวกัน ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการทำงานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'The Dock wants the words in A-Z order and then as they were typed, but the output is not right: run the program and watch both lists after each line.',
        th: 'ท่าเรืออยากได้คำเรียงตาม A-Z แล้วตามด้วยคำตามลำดับที่พิมพ์ แต่ผลลัพธ์ออกมาไม่ถูก ลองรันโปรแกรมแล้วดูทั้งสองลิสต์หลังแต่ละบรรทัด',
      },
      write: {
        en: 'Now help the dock workers yourself: the first and last word in A-Z order, then every word from Z to A. Run your program and compare it with the task.',
        th: 'ตอนนี้ลองช่วยคนงานท่าเรือเอง คำแรกและคำสุดท้ายตามลำดับ A-Z แล้วตามด้วยทุกคำจาก Z ถึง A แล้วรันโปรแกรมและเทียบกับโจทย์',
      },
    },
  },
  'hkico-py2-l3': {
    mechanic: 'board',
    title: { en: 'Sealed crates and the Dock tally board', th: 'ลังปิดผนึกกับกระดานนับของที่ท่าเรือ' },
    mission: {
      en: 'At the Dock, some crates are sealed like a tuple, and the tally board is a set that lists each kind of crate once. Follow the run one line at a time.',
      th: 'ที่ท่าเรือ ลังบางใบปิดผนึกไว้เหมือนทูเพิล และกระดานนับของเป็นเซตที่เขียนสินค้าแต่ละชนิดไว้ครั้งเดียว ลองดูการทำงานทีละบรรทัด',
    },
    locked: {
      en: 'Predict from the code what the tally board lists, then Check. When the run opens, watch each box one line at a time.',
      th: 'คาดเดาจากโค้ดว่ากระดานนับของจะมีอะไร แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูค่าในกล่องทีละบรรทัด',
    },
    learn: {
      en: 'Compare the tally board before and after each line, and notice which names it keeps. Use Check to check your answer; watching the run does not pass the task.',
      th: 'เปรียบเทียบกระดานนับของก่อนและหลังแต่ละบรรทัด และสังเกตว่ากระดานเก็บชื่อไหนไว้ ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการทำงานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'The Dock counts the kinds of crates and looks for one name on the tally board, but the output is not right: run the program and watch the tally board.',
        th: 'ท่าเรือนับชนิดของลัง และหาชื่อหนึ่งบนกระดานนับของ แต่ผลลัพธ์ออกมาไม่ถูก ลองรันโปรแกรมแล้วดูกระดานนับของ',
      },
      write: {
        en: 'Now fill the tally board yourself: the different names in A-Z order, then how many names were repeats. Run your program and compare it with the task.',
        th: 'ตอนนี้ลองเขียนกระดานนับของเอง ชื่อที่ไม่ซ้ำกันเรียงตาม A-Z แล้วตามด้วยจำนวนชื่อที่ซ้ำ แล้วรันโปรแกรมและเทียบกับโจทย์',
      },
    },
  },
  'hkico-py2-l4': {
    mechanic: 'board',
    title: { en: 'Crate labels and counts at the Dock', th: 'ป้ายลังกับจำนวนลังที่ท่าเรือ' },
    mission: {
      en: 'Every crate at the Dock gets a label: the label is the key and the number of crates is the value. Watch each key get its value, one line at a time.',
      th: 'ลังทุกใบที่ท่าเรือมีป้าย ป้ายคือคีย์ และจำนวนลังคือค่า ลองดูแต่ละคีย์ได้ค่าของมัน ทีละบรรทัด',
    },
    locked: {
      en: 'Predict from the code what each label counts, then Check. When the run opens, watch the dictionary one line at a time.',
      th: 'คาดเดาจากโค้ดว่าแต่ละป้ายนับได้เท่าไร แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูดิกชันนารีทีละบรรทัด',
    },
    learn: {
      en: 'Compare the dictionary before and after each line: one label, one value. Use Check to check your answer; watching the run does not pass the task.',
      th: 'เปรียบเทียบดิกชันนารีก่อนและหลังแต่ละบรรทัด ป้ายหนึ่งมีค่าเดียว ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการทำงานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'The Dock wants a count for every crate label in A-Z order, but the output is not right: run the program and watch each count after each line.',
        th: 'ท่าเรืออยากได้จำนวนของป้ายลังทุกป้ายเรียงตาม A-Z แต่ผลลัพธ์ออกมาไม่ถูก ลองรันโปรแกรมแล้วดูจำนวนหลังแต่ละบรรทัด',
      },
      write: {
        en: 'Now count the crate labels yourself and look one label up, even one that is not there. Run your program and compare it with the task.',
        th: 'ตอนนี้ลองนับป้ายลังเอง แล้วค้นหาป้ายหนึ่งป้าย แม้จะเป็นป้ายที่ไม่มีอยู่ แล้วรันโปรแกรมและเทียบกับโจทย์',
      },
    },
  },
  'hkico-py2-final': {
    mechanic: 'board',
    title: { en: 'Exam day at the Dock', th: 'วันสอบที่ท่าเรือ' },
    mission: {
      en: 'Everything from the Dock comes together here: lists, tuples, sets and dictionaries. Wun reads each question line by line before choosing.',
      th: 'ทุกอย่างที่ท่าเรือมารวมกันที่นี่ ทั้งลิสต์ ทูเพิล เซต และดิกชันนารี วุ้นอ่านโจทย์ทีละบรรทัดก่อนเลือกคำตอบ',
    },
    locked: {
      en: 'Work each question out from the code, line by line, on paper first. Then pick your answer and Check.',
      th: 'ไล่โค้ดทีละบรรทัดบนกระดาษก่อน แล้วเลือกคำตอบและกดตรวจคำตอบ',
    },
    learn: {
      en: 'Trace the boxes line by line on paper before you choose. Use Check to check your answer; reading the code again does not pass the question.',
      th: 'ไล่ค่าในกล่องทีละบรรทัดบนกระดาษก่อนเลือกคำตอบ ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การอ่านโค้ดซ้ำอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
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
