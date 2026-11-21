import type { Copy } from '../types.ts';
import type { StageFrame } from '../blocks/program.ts';
import type { PyRunnerStep } from './types.ts';
import type { TrekPlace } from './trek.ts';
import type { CampGame } from './games/camp.ts';
import type { TentGame } from './games/tent.ts';
import type { OasisGame } from './games/oasis.ts';
import type { WorkshopGame } from './games/workshop.ts';
import type { ShipyardGame } from './games/shipyard.ts';
import type { YardGame } from './games/yard.ts';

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
  /** Q7 (Owner 10 Nov 00:14): the lesson's game. trail: Pong's desert trail (pysteps/trek.ts) in the lesson scene, ending
   * at `place`. Switched on lesson by lesson, each part gated (G1: bl1-l1; G3: bl1-l2 to bl1-l4, all on the oasis trail;
   * G4: Python module 1 to camp, module 2 to the supply tent; G5: module 3 to the oasis;
   * G6: module 4 to Nana's workshop, module 5 to the sand-boat yard). */
  game?: 'trail';
  place?: TrekPlace;
  /** P2 (Owner 14 Nov 07:20 "game need to be real"): the stage zone plays a real game instead of the run picture.
   * lookup: "Logbook first" (pysteps/games/logbookFirst.ts, kit LookupGame), the instance-then-class lookup.
   * jugs, lantern, lamps, sign, flags: the camp games of module 1 (pysteps/games/camp.ts, kit PlayGame).
   * desk, crates, sorter, bundles, shelf: the supply tent games (pysteps/games/tent.ts, kit PlayGame).
   * tentExam, range, tally, signals, dawn: the oasis night watch games (pysteps/games/oasis.ts, kit PlayGame).
   * tower, loopExam, recipes, knobs, drawers: the workshop and loop games (pysteps/games/workshop.ts, kit PlayGame).
   * belt, nested, funExam, blueprints, fleet: the shipyard and function games (pysteps/games/shipyard.ts, kit PlayGame).
   * special, ferry, yardExam: the sand-boat yard games (pysteps/games/yard.ts, kit PlayGame). */
  play?: 'lookup' | CampGame | TentGame | OasisGame | WorkshopGame | ShipyardGame | YardGame;
}
const islands: Readonly<Record<string, HkicoIsland>> = {
  'hkico-sc1-l1': {
    mechanic: 'coordinates',
    title: { en: 'Pong’s desert expedition', th: 'ป๋องออกสำรวจทะเลทราย' },
    mission: {
      en: 'Pong sets out from camp across the desert. Help Pong read the route: each block changes the position or reports it. Follow the replay one block at a time.',
      th: 'ป๋องออกเดินทางจากแคมป์ข้ามทะเลทราย ช่วยป๋องอ่านเส้นทาง แต่ละบล็อกจะเปลี่ยนตำแหน่งหรือบอกตำแหน่ง ลองดูการทำงานทีละบล็อก',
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
        en: 'Pong is the sprite (a character on the stage). Pong’s route across the sand stops in the wrong place: run the blocks and watch where Pong walks and stops.',
        th: 'ป๋องคือตัวละคร (sprite) บนเวทีนี้ เส้นทางข้ามผืนทรายของป๋องไปหยุดผิดที่ ลองรันบล็อกแล้วดูว่าป๋องเดินไปหยุดที่ไหน',
      },
      write: {
        en: 'Pong is the sprite (a character on the stage). Now plan Pong’s desert route yourself: when you run your blocks, Pong walks them on the stage.',
        th: 'ป๋องคือตัวละคร (sprite) บนเวทีนี้ ตอนนี้ลองวางเส้นทางในทะเลทรายให้ป๋องเอง เมื่อรันบล็อก ป๋องจะเดินตามบล็อกของเราบนเวที',
      },
    },
  },
  // C3: the other Scratch lessons keep their own 2D worlds (world.ts); C9 (Owner 9 Nov) tells them as Pong's desert trip.
  // C3 r2: the island stage gets no goal or step, so this copy promises only what it draws: Pong's sprite, its walk
  // (lit on 'path'), and the position and direction readings. C9: it names the trail, not the scenery, because the 2D
  // stage still draws its own world until it gets a desert one.
  'hkico-sc1-l2': {
    mechanic: 'heading',
    title: { en: 'Pong’s trail walk', th: 'ป๋องเดินตามเส้นทาง' },
    mission: {
      en: 'Follow Pong, the sprite, along the expedition trail. ‘move’ walks Pong the way it points, and each turn changes where it points. Follow the replay one block at a time.',
      th: 'ตามป๋อง (sprite) เดินไปตามเส้นทางสำรวจ ‘move’ พาเดินไปทางที่หันอยู่ และทุกครั้งที่หมุน ทิศที่หันก็เปลี่ยน ลองดูการทำงานทีละบล็อก',
    },
    locked: {
      en: 'Predict from the blocks, then Check. When the replay opens, watch which way Pong, the sprite, points before each move.',
      th: 'คาดเดาจากบล็อกแล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูว่าป๋อง (sprite) หันไปทางไหนก่อนเดินแต่ละครั้ง',
    },
    learn: {
      en: 'Compare the direction before and after each turn, and the position after each move. Use Check to check your answer; watching the walk does not pass the task.',
      th: 'เปรียบเทียบทิศทางก่อนและหลังการหมุน และตำแหน่งหลังการเดินแต่ละครั้ง ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการเดินอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'Pong, the sprite, should walk out along the trail and come back, but one turn sends Pong the wrong way: run the blocks and watch where Pong points after the turn.',
        th: 'ป๋อง (sprite) ควรเดินไปตามเส้นทางแล้วเดินกลับมา แต่มีการหมุนครั้งหนึ่งที่ทำให้หันผิดทาง ลองรันบล็อกแล้วดูว่าหลังหมุนป๋องหันไปทางไหน',
      },
      write: {
        en: 'Now steer Pong, the sprite, yourself: point, walk, turn and walk again. When you run your blocks, Pong walks them along the trail.',
        th: 'ตอนนี้ลองบังคับป๋อง (sprite) เอง หันทิศ เดิน หมุน แล้วเดินอีกครั้ง เมื่อรันบล็อก ป๋องจะเดินตามบล็อกของเราไปตามเส้นทาง',
      },
    },
  },
  'hkico-sc1-l3': {
    mechanic: 'repeat',
    title: { en: 'Pong’s glowing trail', th: 'รอยทางที่สว่างขึ้นของป๋อง' },
    mission: {
      en: 'Wherever Pong, the sprite, walks, the path lights up behind Pong. Watch the blocks inside ‘repeat’ run again on every round. Follow the replay one block at a time.',
      th: 'ป๋อง (sprite) เดินไปทางไหน ทางเดินข้างหลังก็สว่างขึ้น ลองดูบล็อกข้างใน ‘repeat’ ทำงานซ้ำในทุกรอบ ดูการทำงานทีละบล็อก',
    },
    locked: {
      en: 'Predict from the blocks, then Check. When the replay opens, count each round of ‘repeat’ as Pong, the sprite, walks it.',
      th: 'คาดเดาจากบล็อกแล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองนับรอบของ ‘repeat’ ขณะที่ป๋อง (sprite) เดิน',
    },
    learn: {
      en: 'Count the rounds, and watch which blocks run in each one. Use Check to check your answer; watching the walk does not pass the task.',
      th: 'ลองนับรอบดู และสังเกตว่าบล็อกไหนได้ทำงานในแต่ละรอบ ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการเดินอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'Pong, the sprite, should walk a whole square and come back to where it started, but Pong stops short: run the blocks and count the corners Pong turns.',
        th: 'ป๋อง (sprite) ควรเดินครบรอบสี่เหลี่ยมแล้วกลับมาที่เดิม แต่หยุดก่อนครบ ลองรันบล็อกแล้วนับว่าป๋องเลี้ยวไปกี่มุม',
      },
      write: {
        en: 'Now use ‘repeat’ to give Pong, the sprite, a pattern to walk. When you run your blocks, Pong walks every round and the path lights up behind Pong.',
        th: 'ตอนนี้ลองใช้ ‘repeat’ สร้างรูปแบบให้ป๋อง (sprite) เดิน เมื่อรันบล็อก ป๋องจะเดินครบทุกรอบ และทางเดินข้างหลังจะสว่างขึ้น',
      },
    },
  },
  'hkico-sc1-l4': {
    mechanic: 'variables',
    title: { en: 'Pong’s numbers at dusk', th: 'ตัวเลขยามพลบค่ำของป๋อง' },
    mission: {
      en: 'Variables keep numbers for the blocks that move Pong, the sprite. Watch each block use a variable’s value at the moment it runs.',
      th: 'ตัวแปรเก็บตัวเลขไว้ให้บล็อกที่สั่งป๋อง (sprite) หยิบไปใช้ ลองดูว่าแต่ละบล็อกใช้ค่าในตัวแปรตอนที่บล็อกนั้นทำงาน',
    },
    locked: {
      en: 'Predict from the blocks, then Check. When the replay opens, watch which variable each block uses to move Pong, the sprite.',
      th: 'คาดเดาจากบล็อกแล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูว่าบล็อกที่สั่งป๋อง (sprite) แต่ละอันใช้ค่าจากตัวแปรไหน',
    },
    learn: {
      en: 'Compare a variable’s value with what the sprite does next. Use Check to check your answer; watching the walk does not pass the task.',
      th: 'เทียบค่าในตัวแปรกับสิ่งที่ตัวละครทำต่อจากนั้น ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการเดินอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'A variable should send Pong, the sprite, up, but Pong does not walk up: run the blocks and watch which way the variable points Pong.',
        th: 'ค่าในตัวแปรควรพาป๋อง (sprite) เดินขึ้นบน แต่ป๋องไม่ได้เดินขึ้น ลองรันบล็อกแล้วดูว่าตัวแปรทำให้ป๋องหันไปทางไหน',
      },
      write: {
        en: 'Now set the variables yourself and let the blocks that move Pong, the sprite, use them. When you run your blocks, Pong moves by the numbers in your variables.',
        th: 'ตอนนี้ลองตั้งค่าตัวแปรเอง แล้วให้บล็อกที่สั่งป๋อง (sprite) หยิบไปใช้ เมื่อรันบล็อก ป๋องจะเคลื่อนที่ตามตัวเลขในตัวแปรของเรา',
      },
    },
  },
  // C4: Blockly has no sprite. Each lesson's own runner and its boxes are the board; C9 (Owner 9 Nov): it is Pong's
  // board at camp on the desert expedition.
  'hkico-bl1-l1': {
    mechanic: 'board',
    game: 'trail', place: 'oasis',
    title: { en: 'Pong’s camp board', th: 'กระดานที่แคมป์ของป๋อง' },
    mission: {
      en: 'Watch Pong’s board at camp: each block sets, changes or prints a box, one at a time from the top. Follow the run one block at a time.',
      th: 'ดูกระดานที่แคมป์ของป๋อง แต่ละบล็อกตั้งค่า เปลี่ยนค่า หรือพิมพ์ค่าในกล่อง ทีละอันจากบนลงล่าง ลองดูการทำงานทีละบล็อก',
    },
    locked: {
      en: 'Predict from the blocks what the camp board shows, then Check. When the run opens, watch the board one block at a time.',
      th: 'คาดเดาจากบล็อกว่ากระดานที่แคมป์จะแสดงอะไร แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูกระดานทีละบล็อก',
    },
    learn: {
      en: 'Compare each box before and after a block. Use Check to check your answer; watching the board does not pass the task.',
      th: 'เปรียบเทียบค่าในแต่ละกล่องก่อนและหลังแต่ละบล็อก ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูกระดานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'Pong’s score should get its bonus, but the board prints the wrong score: run the blocks and watch which box each block changes.',
        th: 'คะแนนของป๋องควรได้โบนัสเพิ่ม แต่กระดานพิมพ์คะแนนผิด ลองรันบล็อกแล้วดูว่าแต่ละบล็อกเปลี่ยนค่าในกล่องไหน',
      },
      write: {
        en: 'Now build Pong’s camp board yourself: print a box, change it, and print it again. When you run your blocks, the board shows each value.',
        th: 'ตอนนี้ลองสร้างกระดานที่แคมป์ของป๋องเอง พิมพ์ค่าในกล่อง เปลี่ยนค่า แล้วพิมพ์อีกครั้ง เมื่อรันบล็อก กระดานจะแสดงค่าแต่ละค่าออกมา',
      },
    },
  },
  'hkico-bl1-l2': {
    mechanic: 'board',
    game: 'trail', place: 'oasis',
    title: { en: 'Pong’s water from the oasis', th: 'ป๋องแบ่งน้ำจากโอเอซิส' },
    mission: {
      en: 'Pong shares out water from the oasis with math blocks. Watch the inside block work out its value first, then the block around it.',
      th: 'ป๋องแบ่งน้ำจากโอเอซิสด้วยบล็อกคณิตศาสตร์ ลองดูว่าบล็อกข้างในคิดค่าเสร็จก่อน แล้วบล็อกที่ครอบอยู่จึงคิดต่อ',
    },
    locked: {
      en: 'Predict each share from the blocks, then Check. When the run opens, watch the value each math block gives.',
      th: 'คาดเดาจากบล็อกว่าแต่ละส่วนได้เท่าไร แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูว่าบล็อกคณิตศาสตร์แต่ละอันให้ค่าอะไร',
    },
    learn: {
      en: 'Compare the boxes before and after each math block, and see which block gives each value. Use Check to check your answer; watching the board does not pass the task.',
      th: 'เปรียบเทียบค่าในกล่องก่อนและหลังบล็อกคณิตศาสตร์แต่ละอัน และดูว่าค่าแต่ละค่ามาจากบล็อกไหน ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูกระดานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'Pong wants a fair average of the water, but the board prints the wrong share: run the blocks and watch the value each math block gives.',
        th: 'ป๋องอยากได้ค่าเฉลี่ยของน้ำที่ถูกต้อง แต่กระดานพิมพ์ส่วนแบ่งผิด ลองรันบล็อกแล้วดูว่าบล็อกคณิตศาสตร์แต่ละอันให้ค่าอะไร',
      },
      write: {
        en: 'Now share out Pong’s walking time yourself with math blocks: whole hours, then the minutes left over. When you run your blocks, the board prints each part.',
        th: 'ตอนนี้ลองแบ่งเวลาเดินทางของป๋องเองด้วยบล็อกคณิตศาสตร์ ชั่วโมงเต็มก่อน แล้วตามด้วยนาทีที่เหลือ เมื่อรันบล็อก กระดานจะพิมพ์แต่ละส่วนออกมา',
      },
    },
  },
  'hkico-bl1-l3': {
    mechanic: 'board',
    game: 'trail', place: 'oasis',
    title: { en: 'Pong’s messages along the trail', th: 'ข้อความระหว่างทางของป๋อง' },
    mission: {
      en: 'Pong writes messages for passing caravans with text blocks. Watch each block join, count or cut the words.',
      th: 'ป๋องเขียนข้อความถึงกองคาราวานที่เดินทางผ่านด้วยบล็อกข้อความ ลองดูว่าแต่ละบล็อกต่อคำ นับตัวอักษร หรือตัดคำอย่างไร',
    },
    locked: {
      en: 'Predict the message from the blocks, then Check. When the run opens, watch the message change one block at a time.',
      th: 'คาดเดาจากบล็อกว่าข้อความจะออกมาเป็นอย่างไร แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูข้อความเปลี่ยนไปทีละบล็อก',
    },
    learn: {
      en: 'Compare the message before and after each text block, and see which letters each block takes. Use Check to check your answer; watching the board does not pass the task.',
      th: 'เปรียบเทียบข้อความก่อนและหลังบล็อกข้อความแต่ละอัน และดูว่าแต่ละบล็อกหยิบตัวอักษรไหนไป ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูกระดานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'Pong’s message should reach the caravan with a space between each word, but it does not come out right: run the blocks and watch what each join adds.',
        th: 'ข้อความของป๋องควรส่งถึงกองคาราวานโดยมีช่องว่างคั่นทุกคำ แต่ข้อความออกมาไม่ถูก ลองรันบล็อกแล้วดูว่าการต่อคำแต่ละครั้งเพิ่มอะไรเข้าไป',
      },
      write: {
        en: 'Now write Pong’s word check yourself: the first letter of a word, then how many letters it has. When you run your blocks, the board prints both.',
        th: 'ตอนนี้ลองต่อบล็อกตรวจคำให้ป๋องเอง หยิบตัวอักษรตัวแรกของคำ แล้วตามด้วยจำนวนตัวอักษร เมื่อรันบล็อก กระดานจะพิมพ์ทั้งสองอย่างออกมา',
      },
    },
  },
  'hkico-bl1-l4': {
    mechanic: 'board',
    game: 'trail', place: 'oasis',
    title: { en: 'Pong’s sandstorm check at dusk', th: 'ป๋องเช็กพายุทรายยามพลบค่ำ' },
    mission: {
      en: 'At dusk Pong checks for a sandstorm with true or false tests. Watch what each test answers, and which way the ‘if’ takes.',
      th: 'ตอนพลบค่ำ ป๋องเช็กพายุทรายด้วยการทดสอบที่ตอบ true หรือ false ลองดูคำตอบของแต่ละการทดสอบ และดูว่า ‘if’ เลือกทางไหน',
    },
    locked: {
      en: 'Predict which way the blocks go, then Check. When the run opens, watch each test answer true or false.',
      th: 'คาดเดาจากบล็อกว่าโปรแกรมจะไปทางไหน แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูว่าแต่ละการทดสอบตอบ true หรือ false',
    },
    learn: {
      en: 'Compare each test’s answer with the way the ‘if’ takes, and notice which blocks run. Use Check to check your answer; watching the board does not pass the task.',
      th: 'เทียบคำตอบของแต่ละการทดสอบกับทางที่ ‘if’ เลือก และสังเกตว่าบล็อกไหนได้ทำงาน ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูกระดานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'Pong’s number test should say even or odd, but it picks the wrong word: run the blocks and watch what the test answers.',
        th: 'การทดสอบตัวเลขของป๋องควรบอกว่าเป็นเลขคู่หรือเลขคี่ แต่เลือกคำผิด ลองรันบล็อกแล้วดูว่าการทดสอบตอบอะไรออกมา',
      },
      write: {
        en: 'Now build Pong’s age test yourself with compare and logic blocks. When you run your blocks, the board prints the way your ‘if’ takes.',
        th: 'ตอนนี้ลองสร้างการทดสอบอายุให้ป๋องเองด้วยบล็อกเปรียบเทียบและบล็อกตรรกะ เมื่อรันบล็อก กระดานจะพิมพ์ทางที่ ‘if’ ของเราเลือก',
      },
    },
  },
  // C5: HKICO Python has no sprite either. Each lesson's own line runner and its boxes are the board, and the card uses
  // the places of Pong's desert expedition (C9, Owner 9 Nov): camp (module one), the supply tent (module two), the
  // oasis (module three), Nana's workshop (module four) and the sand-boat yard (module five), with Pong and Nana.
  // A module final has no code step, so its card has no code lines.
  'hkico-py1-l1': {
    mechanic: 'board',
    game: 'trail', place: 'camp', play: 'jugs',
    title: { en: 'Counting water at camp', th: 'นับน้ำที่แคมป์' },
    mission: {
      en: 'Pong counts water bottles with Nana at camp: ‘/’ shares out exactly, ‘//’ counts whole groups and ‘%’ keeps what is left. Follow the run one line at a time.',
      th: 'ที่แคมป์ ป๋องนับขวดน้ำกับนานา ‘/’ แบ่งได้ละเอียด ‘//’ นับกลุ่มเต็ม และ ‘%’ เก็บเศษที่เหลือ ลองดูการทำงานทีละบรรทัด',
    },
    locked: {
      en: 'Predict from the code what the count gives, then Check. When the run opens, watch each box one line at a time.',
      th: 'คาดเดาจากโค้ดว่าจะนับได้เท่าไร แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูค่าในกล่องทีละบรรทัด',
    },
    learn: {
      en: 'Compare each box before and after a line, and notice which operator gives each value. Use Check to check your answer; watching the run does not pass the task.',
      th: 'เปรียบเทียบค่าในแต่ละกล่องก่อนและหลังแต่ละบรรทัด และสังเกตว่าตัวดำเนินการไหนให้ค่าแต่ละค่า ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการทำงานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'The camp clock should turn minutes into whole hours and the minutes left over, but the output is not right: run the program and watch which operator gives each value.',
        th: 'นาฬิกาที่แคมป์ควรเปลี่ยนนาทีเป็นชั่วโมงเต็มและนาทีที่เหลือ แต่ผลลัพธ์ออกมาไม่ถูก ลองรันโปรแกรมแล้วดูว่าตัวดำเนินการไหนให้ค่าแต่ละค่า',
      },
      write: {
        en: 'Now write it yourself: at camp, help Pong add up all the digits of a number. Run your program and compare its output with the task.',
        th: 'ตอนนี้ลองเขียนเอง ที่แคมป์ ช่วยป๋องบวกเลขโดดทุกตัวของจำนวนหนึ่ง แล้วรันโปรแกรมและเทียบผลลัพธ์กับโจทย์',
      },
    },
  },
  'hkico-py1-l2': {
    mechanic: 'board',
    game: 'trail', place: 'camp', play: 'lantern',
    title: { en: 'When the lantern lights at camp', th: 'ตะเกียงที่แคมป์จะติดเมื่อไร' },
    mission: {
      en: 'The lantern at camp lights only when Nana’s checks say True. Pong reads each check aloud: watch what each comparison gives, one line at a time.',
      th: 'ตะเกียงที่แคมป์จะติดก็ต่อเมื่อการตรวจของนานาได้ True ป๋องอ่านการตรวจแต่ละข้อออกเสียง ลองดูว่าการเปรียบเทียบแต่ละอันให้ค่าอะไร ทีละบรรทัด',
    },
    locked: {
      en: 'Predict from the code whether each check says True or False, then Check. When the run opens, watch each check one line at a time.',
      th: 'คาดเดาจากโค้ดว่าการตรวจแต่ละข้อได้ True หรือ False แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูการตรวจทีละบรรทัด',
    },
    learn: {
      en: 'Compare each check with the boxes it reads, and notice what each comparison gives. Use Check to check your answer; watching the run does not pass the task.',
      th: 'เทียบการตรวจแต่ละข้อกับค่าในกล่องที่ใช้ และสังเกตว่าการเปรียบเทียบแต่ละอันให้ค่าอะไร ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการทำงานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'The lantern should light for every camel between the two marks, but the program stops with an error: run it, read what happens, and watch what each part of the check gives.',
        th: 'ตะเกียงควรสว่างขึ้นสำหรับอูฐทุกตัวที่อยู่ระหว่างเส้นทั้งสอง แต่โปรแกรมหยุดพร้อมข้อผิดพลาด ลองรันแล้วอ่านว่าเกิดอะไรขึ้น และดูว่าการตรวจแต่ละส่วนให้ค่าอะไร',
      },
      write: {
        en: 'Now write Pong’s leap year check yourself. Run your program and compare its True or False with the task.',
        th: 'ตอนนี้ลองเขียนการตรวจปีอธิกสุรทินของป๋องเอง แล้วรันโปรแกรมและเทียบ True หรือ False ที่ได้กับโจทย์',
      },
    },
  },
  'hkico-py1-l3': {
    mechanic: 'board',
    game: 'trail', place: 'camp', play: 'lamps',
    title: { en: 'Signal lamps in a row at camp', th: 'แถวตะเกียงสัญญาณที่แคมป์' },
    mission: {
      en: 'At camp, Nana sends a signal as a row of lamps, each on or off: a number in base two. Pong reads the lamps and flips them with ‘^’. Follow the run one line at a time.',
      th: 'ที่แคมป์ นานาส่งสัญญาณเป็นแถวตะเกียงที่เปิดหรือปิด แถวตะเกียงนี้คือจำนวนในฐานสอง ป๋องอ่านแถวตะเกียงและสลับด้วย ‘^’ ลองดูการทำงานทีละบรรทัด',
    },
    locked: {
      en: 'Predict from the code which lamps are on, then Check. When the run opens, watch each box one line at a time.',
      th: 'คาดเดาจากโค้ดว่าตะเกียงดวงไหนเปิดอยู่ แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูค่าในกล่องทีละบรรทัด',
    },
    learn: {
      en: 'Write each box in base two and compare the lamps before and after each line. Use Check to check your answer; watching the run does not pass the task.',
      th: 'ลองเขียนค่าในแต่ละกล่องเป็นฐานสอง แล้วเทียบตะเกียงก่อนและหลังแต่ละบรรทัด ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการทำงานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'Nana should show two signals made from the same two rows of lamps, but the output is not right: run the program and compare the lamps one by one.',
        th: 'นานาควรแสดงสัญญาณสองแบบจากแถวตะเกียงสองแถวเดียวกัน แต่ผลลัพธ์ออกมาไม่ถูก ลองรันโปรแกรมแล้วเทียบตะเกียงทีละดวง',
      },
      write: {
        en: 'Now flip the camp lamps yourself: a second row says which lamps to flip. Run your program and read the new row of lamps.',
        th: 'ตอนนี้ลองสลับตะเกียงที่แคมป์เอง อีกแถวหนึ่งบอกว่าต้องสลับดวงไหน แล้วรันโปรแกรมและอ่านแถวตะเกียงใหม่',
      },
    },
  },
  'hkico-py1-l4': {
    mechanic: 'board',
    game: 'trail', place: 'camp', play: 'sign',
    title: { en: 'Signal words on the camp sign', th: 'คำสัญญาณบนป้ายที่แคมป์' },
    mission: {
      en: 'Nana paints signal words on a sign at camp. Pong watches ‘+’ join words, ‘*’ repeat them and input() hand over text. Follow the run one line at a time.',
      th: 'นานาทาสีคำสัญญาณบนป้ายที่แคมป์ ป๋องดูว่า ‘+’ ต่อคำ ‘*’ ทำซ้ำคำ และ input() ให้ข้อความออกมา ลองดูการทำงานทีละบรรทัด',
    },
    locked: {
      en: 'Predict from the code what gets painted on the sign, then Check. When the run opens, watch the text in each box one line at a time.',
      th: 'คาดเดาจากโค้ดว่าบนป้ายจะมีคำอะไร แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูข้อความในกล่องทีละบรรทัด',
    },
    learn: {
      en: 'Compare the text in each box before and after a line, and notice whether a box holds text or a number. Use Check to check your answer; watching the run does not pass the task.',
      th: 'เปรียบเทียบข้อความในแต่ละกล่องก่อนและหลังแต่ละบรรทัด และสังเกตว่ากล่องเก็บข้อความหรือตัวเลข ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการทำงานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'Nana wants a word painted again and again, then its length, but the program stops with an error: run it, read what happens, and watch what each line hands over.',
        th: 'นานาอยากทาสีคำเดิมซ้ำหลายครั้ง แล้วบอกความยาว แต่โปรแกรมหยุดพร้อมข้อผิดพลาด ลองรันแล้วอ่านว่าเกิดอะไรขึ้น และดูว่าแต่ละบรรทัดให้อะไรออกมา',
      },
      write: {
        en: 'Now paint a name on the camp board yourself: the surname in capitals, then the first name. Run your program and compare it with the task.',
        th: 'ตอนนี้ลองทาสีชื่อบนกระดานที่แคมป์เอง นามสกุลเป็นตัวพิมพ์ใหญ่ แล้วตามด้วยชื่อ แล้วรันโปรแกรมและเทียบกับโจทย์',
      },
    },
  },
  'hkico-py1-l5': {
    mechanic: 'board',
    game: 'trail', place: 'camp', play: 'flags',
    title: { en: 'Flags on the pole at camp', th: 'ธงบนเสาที่แคมป์' },
    mission: {
      en: 'Signal flags hang in a row on the pole at camp, numbered from zero. Pong picks one flag, a run of flags and every second flag. Follow the run one line at a time.',
      th: 'ธงสัญญาณแขวนเรียงกันบนเสาที่แคมป์ เริ่มนับจากศูนย์ ป๋องเลือกธงหนึ่งผืน ธงหลายผืนติดกัน และธงเว้นผืน ลองดูการทำงานทีละบรรทัด',
    },
    locked: {
      en: 'Predict from the code which flags each line picks, then Check. When the run opens, watch each box one line at a time.',
      th: 'คาดเดาจากโค้ดว่าแต่ละบรรทัดเลือกธงผืนไหน แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูค่าในกล่องทีละบรรทัด',
    },
    learn: {
      en: 'Watch which flags each line picks, and where each slice starts and stops. Use Check to check your answer; watching the run does not pass the task.',
      th: 'ดูว่าแต่ละบรรทัดเลือกธงผืนไหน และการตัดแต่ละครั้งเริ่มและหยุดตรงไหน ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการทำงานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'Pong wants the first flags and the last flags on the pole, but the output is not right: run the program and watch which flags each slice picks.',
        th: 'ป๋องอยากได้ธงชุดแรกและธงชุดท้ายบนเสา แต่ผลลัพธ์ออกมาไม่ถูก ลองรันโปรแกรมแล้วดูว่าการตัดแต่ละครั้งเลือกธงผืนไหน',
      },
      write: {
        en: 'Now read the row of flags backwards yourself, and check whether it reads the same both ways. Run your program and compare it with the task.',
        th: 'ตอนนี้ลองอ่านแถวธงย้อนกลับเอง แล้วตรวจว่าอ่านได้เหมือนกันทั้งสองทางไหม แล้วรันโปรแกรมและเทียบกับโจทย์',
      },
    },
  },
  'hkico-py1-final': {
    mechanic: 'board',
    game: 'trail', place: 'camp', play: 'desk',
    title: { en: 'Exam day at camp', th: 'วันสอบที่แคมป์' },
    mission: {
      en: 'Everything learned at camp comes together in this lesson: division, checks, lamps, signal words and flags. Pong reads each question line by line before choosing.',
      th: 'ทุกเรื่องที่เรียนที่แคมป์มารวมอยู่ในบทนี้ ทั้งการหาร การตรวจ แถวตะเกียง คำสัญญาณ และธง ป๋องอ่านโจทย์ทีละบรรทัดก่อนเลือกคำตอบ',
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
    game: 'trail', place: 'tent', play: 'crates',
    title: { en: 'Loading crates at the supply tent', th: 'ขนลังที่เต็นท์เสบียง' },
    mission: {
      en: 'Pong loads crates at the supply tent. The crates stand in a row, each with a place numbered from zero. Watch how each list method changes the row, one line at a time.',
      th: 'ป๋องขนลังที่เต็นท์เสบียง ลังวางเรียงเป็นแถว แต่ละใบมีเลขตำแหน่งที่เริ่มจากศูนย์ ลองดูว่าเมธอดของลิสต์แต่ละอันเปลี่ยนแถวลังอย่างไร ทีละบรรทัด',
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
        en: 'The supply tent’s list of crates should get one more crate at the end, but the program stops with an error: run it, read what happens, and watch the list after each line.',
        th: 'ลิสต์ลังของเต็นท์เสบียงควรมีลังเพิ่มอีกใบที่ท้ายแถว แต่โปรแกรมหยุดพร้อมข้อผิดพลาด ลองรันแล้วอ่านว่าเกิดอะไรขึ้น และดูลิสต์หลังแต่ละบรรทัด',
      },
      write: {
        en: 'Now read the crate labels yourself: the first word, the last word and the words in between. Run your program and compare it with the task.',
        th: 'ตอนนี้ลองอ่านป้ายลังเอง คำแรก คำสุดท้าย และคำที่อยู่ระหว่างกลาง แล้วรันโปรแกรมและเทียบกับโจทย์',
      },
    },
  },
  'hkico-py2-l2': {
    mechanic: 'board',
    game: 'trail', place: 'tent', play: 'sorter',
    title: { en: 'Two helpers, one list at the supply tent', th: 'ผู้ช่วยสองคนกับลิสต์เดียวที่เต็นท์เสบียง' },
    mission: {
      en: 'Two workers at the supply tent share one supply list. When one changes it, the other sees the change too. Watch which names show the same list, one line at a time.',
      th: 'ที่เต็นท์เสบียง คนงานสองคนใช้ลิสต์เสบียงร่วมกัน พอคนหนึ่งแก้ลิสต์ อีกคนก็เห็นการเปลี่ยนแปลงด้วย ลองดูว่าชื่อไหนแสดงลิสต์เดียวกัน ทีละบรรทัด',
    },
    locked: {
      en: 'Predict from the code what each worker’s list holds, then Check. When the run opens, watch both names one line at a time.',
      th: 'คาดเดาจากโค้ดว่าลิสต์ของคนงานแต่ละคนมีอะไร แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูทั้งสองชื่อทีละบรรทัด',
    },
    learn: {
      en: 'Compare each name’s list before and after a line, and notice when two names show the same change. Use Check to check your answer; watching the run does not pass the task.',
      th: 'เปรียบเทียบลิสต์ของแต่ละชื่อก่อนและหลังแต่ละบรรทัด และสังเกตว่าเมื่อไรสองชื่อเห็นการเปลี่ยนแปลงเดียวกัน ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการทำงานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'Nana wants the words in A-Z order and then as they were typed, but the output is not right: run the program and watch both lists after each line.',
        th: 'นานาอยากได้คำเรียงตาม A-Z แล้วตามด้วยคำตามลำดับที่พิมพ์ แต่ผลลัพธ์ออกมาไม่ถูก ลองรันโปรแกรมแล้วดูทั้งสองลิสต์หลังแต่ละบรรทัด',
      },
      write: {
        en: 'Now help the supply tent workers yourself: the first and last word in A-Z order, then every word from Z to A. Run your program and compare it with the task.',
        th: 'ตอนนี้ลองช่วยคนงานที่เต็นท์เสบียงเอง คำแรกและคำสุดท้ายตามลำดับ A-Z แล้วตามด้วยทุกคำจาก Z ถึง A แล้วรันโปรแกรมและเทียบกับโจทย์',
      },
    },
  },
  'hkico-py2-l3': {
    mechanic: 'board',
    game: 'trail', place: 'tent', play: 'bundles',
    title: { en: 'Sealed crates and the tally board at the supply tent', th: 'ลังปิดผนึกกับกระดานนับของที่เต็นท์เสบียง' },
    mission: {
      en: 'At the supply tent, some crates are sealed like a tuple, and the tally board is a set that lists each kind of crate once. Follow the run one line at a time.',
      th: 'ที่เต็นท์เสบียง ลังบางใบปิดผนึกไว้เหมือนทูเพิล และกระดานนับของเป็นเซตที่เขียนเสบียงแต่ละชนิดไว้ครั้งเดียว ลองดูการทำงานทีละบรรทัด',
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
        en: 'Nana counts the kinds of crates and looks for one name on the tally board, but the program stops with an error: run it, read what happens, and watch the tally board.',
        th: 'นานานับชนิดของลัง และหาชื่อหนึ่งบนกระดานนับของ แต่โปรแกรมหยุดพร้อมข้อผิดพลาด ลองรันแล้วอ่านว่าเกิดอะไรขึ้น และดูกระดานนับของ',
      },
      write: {
        en: 'Now fill the tally board yourself: the different names in A-Z order, then how many names were repeats. Run your program and compare it with the task.',
        th: 'ตอนนี้ลองเขียนกระดานนับของเอง ชื่อที่ไม่ซ้ำกันเรียงตาม A-Z แล้วตามด้วยจำนวนชื่อที่ซ้ำ แล้วรันโปรแกรมและเทียบกับโจทย์',
      },
    },
  },
  'hkico-py2-l4': {
    mechanic: 'board',
    game: 'trail', place: 'tent', play: 'shelf',
    title: { en: 'Crate labels and counts at the supply tent', th: 'ป้ายลังกับจำนวนลังที่เต็นท์เสบียง' },
    mission: {
      en: 'Every crate at the supply tent gets a label: the label is the key and the number of crates is the value. Watch each key get its value, one line at a time.',
      th: 'ลังทุกใบที่เต็นท์เสบียงมีป้าย ป้ายคือคีย์ และจำนวนลังคือค่า ลองดูทีละบรรทัดว่าแต่ละคีย์ได้ค่าอะไร',
    },
    locked: {
      en: 'Predict from the code what each label counts, then Check. When the run opens, watch the dictionary one line at a time.',
      th: 'คาดเดาจากโค้ดว่าแต่ละป้ายนับได้เท่าไร แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูดิกชันนารีทีละบรรทัด',
    },
    learn: {
      en: 'Compare the dictionary before and after each line, and notice what each label holds. Use Check to check your answer; watching the run does not pass the task.',
      th: 'เปรียบเทียบดิกชันนารีก่อนและหลังแต่ละบรรทัด และสังเกตว่าแต่ละป้ายเก็บค่าอะไร ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการทำงานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'Pong wants a count for every crate label in A-Z order, but the output is not right: run the program and watch each count after each line.',
        th: 'ป๋องอยากได้จำนวนของป้ายลังทุกป้ายเรียงตาม A-Z แต่ผลลัพธ์ออกมาไม่ถูก ลองรันโปรแกรมแล้วดูจำนวนหลังแต่ละบรรทัด',
      },
      write: {
        en: 'Now count the crate labels yourself and look one label up, even one that is not there. Run your program and compare it with the task.',
        th: 'ตอนนี้ลองนับป้ายลังเอง แล้วค้นหาป้ายหนึ่งป้าย แม้จะเป็นป้ายที่ไม่มีอยู่ แล้วรันโปรแกรมและเทียบกับโจทย์',
      },
    },
  },
  'hkico-py2-final': {
    mechanic: 'board',
    game: 'trail', place: 'tent', play: 'tentExam',
    title: { en: 'Exam day at the supply tent', th: 'วันสอบที่เต็นท์เสบียง' },
    mission: {
      en: 'Everything learned at the supply tent comes together in this lesson: lists, tuples, sets and dictionaries. Pong reads each question line by line before choosing.',
      th: 'ทุกเรื่องที่เรียนที่เต็นท์เสบียงมารวมอยู่ในบทนี้ ทั้งลิสต์ ทูเพิล เซต และดิกชันนารี ป๋องอ่านโจทย์ทีละบรรทัดก่อนเลือกคำตอบ',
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
  // C6: module three is Pong's night watch at the oasis (loops, round by round); module four is Nana's workshop
  // (functions as little machines). Same board card as C5: the line runner and its boxes, no stage.
  'hkico-py3-l1': {
    mechanic: 'board',
    game: 'trail', place: 'oasis', play: 'range',
    title: { en: 'Night watch rounds at the oasis', th: 'รอบเฝ้ายามกลางคืนที่โอเอซิส' },
    mission: {
      en: 'On night watch at the oasis, Pong flashes a lantern in rounds, and range counts the rounds for the loop. Follow the run one line at a time and watch the round box change.',
      th: 'ตอนเฝ้ายามกลางคืนที่โอเอซิส ป๋องส่งสัญญาณไฟจากตะเกียงเป็นรอบ ๆ และ range นับรอบให้ลูป ลองดูการทำงานทีละบรรทัด และดูค่าในกล่องรอบที่เปลี่ยนไป',
    },
    locked: {
      en: 'Predict from the code what the program does, then Check. When the run opens, watch each box one line at a time.',
      th: 'คาดเดาจากโค้ดว่าโปรแกรมจะทำอะไร แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูค่าในกล่องทีละบรรทัด',
    },
    learn: {
      en: 'Watch where range starts and where it stops, and compare the loop box on each round. Use Check to check your answer; watching the run does not pass the task.',
      th: 'ดูว่า range เริ่มที่ไหนและหยุดที่ไหน และเทียบค่าในกล่องของลูปในแต่ละรอบ ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการทำงานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'Pong should count down before the lantern turns on, but the program stops with an error: run it, read what happens, and watch which rounds the loop really makes.',
        th: 'ป๋องควรนับถอยหลังก่อนจุดตะเกียง แต่โปรแกรมหยุดพร้อมข้อผิดพลาด ลองรันแล้วอ่านว่าเกิดอะไรขึ้น และดูว่าลูปทำงานรอบไหนบ้างจริง ๆ',
      },
      write: {
        en: 'Now write it yourself: Pong calls out a word round by round, each time after the round’s number. Run your program and compare it with the task.',
        th: 'ตอนนี้ลองเขียนเอง ป๋องขานคำหนึ่งคำทีละรอบ โดยมีหมายเลขรอบนำหน้าทุกครั้ง แล้วรันโปรแกรมและเทียบกับโจทย์',
      },
    },
  },
  'hkico-py3-l2': {
    mechanic: 'board',
    game: 'trail', place: 'oasis', play: 'tally',
    title: { en: 'The watch that lasts all night at the oasis', th: 'การเฝ้ายามทั้งคืนที่โอเอซิส' },
    mission: {
      en: 'Pong keeps watch at the oasis while the night lasts: a while loop checks its condition before every round and keeps a running total. Follow the run one line at a time.',
      th: 'ป๋องเฝ้ายามตลอดคืนที่โอเอซิส ลูป while ตรวจเงื่อนไขก่อนทุกรอบ และเก็บผลรวมสะสมไว้ ลองดูการทำงานทีละบรรทัด',
    },
    locked: {
      en: 'Predict from the code what the program does, then Check. When the run opens, watch the condition and each box one line at a time.',
      th: 'คาดเดาจากโค้ดว่าโปรแกรมจะทำอะไร แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูเงื่อนไขและค่าในกล่องทีละบรรทัด',
    },
    learn: {
      en: 'Watch the condition at the top of each round, and the boxes it reads. Use Check to check your answer; watching the run does not pass the task.',
      th: 'ดูเงื่อนไขที่ต้นรอบแต่ละรอบ และค่าในกล่องที่เงื่อนไขใช้ ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการทำงานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'Pong counts the camels that come to drink and adds them up until the night ends, but the output is not right: run the program and watch the count and the total after each round.',
        th: 'ป๋องนับอูฐที่มากินน้ำและรวมค่าไปจนจบคืน แต่ผลลัพธ์ออกมาไม่ถูก ลองรันโปรแกรมแล้วดูจำนวนและผลรวมหลังแต่ละรอบ',
      },
      write: {
        en: 'Now write Pong’s halving watch yourself: keep halving while the number is big enough, and count the halvings. Run your program and compare it with the task.',
        th: 'ตอนนี้ลองเขียนการเฝ้าแบบแบ่งครึ่งของป๋องเอง แบ่งครึ่งไปเรื่อย ๆ ตราบที่จำนวนยังใหญ่พอ และนับจำนวนครั้ง แล้วรันโปรแกรมและเทียบกับโจทย์',
      },
    },
  },
  'hkico-py3-l3': {
    mechanic: 'board',
    game: 'trail', place: 'oasis', play: 'signals',
    title: { en: 'Caravans and dust on the watch at the oasis', th: 'กองคาราวานกับฝุ่นระหว่างเฝ้ายามที่โอเอซิส' },
    mission: {
      en: 'Pong watches the dunes from the oasis: break ends the watch at once, and continue skips one round and goes on. Follow the run one line at a time.',
      th: 'ป๋องเฝ้ามองเนินทรายอยู่ที่โอเอซิส break เลิกเฝ้าทันที ส่วน continue ข้ามรอบนั้นแล้วเฝ้าต่อ ลองดูการทำงานทีละบรรทัด',
    },
    locked: {
      en: 'Predict from the code which rounds print, then Check. When the run opens, watch each line one at a time.',
      th: 'คาดเดาจากโค้ดว่ารอบไหนจะพิมพ์ แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูทีละบรรทัด',
    },
    learn: {
      en: 'Watch the line the run jumps to after break and after continue. Use Check to check your answer; watching the run does not pass the task.',
      th: 'ดูว่าหลัง break และหลัง continue การทำงานกระโดดไปบรรทัดไหน ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการทำงานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'Pong reads caravan names until the closing word and skips the notes, but the list is not right: run the program and watch which lines each round reaches.',
        th: 'ป๋องอ่านชื่อกองคาราวานจนถึงคำปิดท้าย และข้ามบันทึก แต่ลิสต์ออกมาไม่ถูก ลองรันโปรแกรมแล้วดูว่าแต่ละรอบทำงานถึงบรรทัดไหน',
      },
      write: {
        en: 'Now write Pong’s search yourself: try one number after another and stop at the first one that divides. Run your program and compare it with the task.',
        th: 'ตอนนี้ลองเขียนการค้นหาของป๋องเอง ลองทีละจำนวน และหยุดที่จำนวนแรกที่หารลงตัว แล้วรันโปรแกรมและเทียบกับโจทย์',
      },
    },
  },
  'hkico-py3-l4': {
    mechanic: 'board',
    game: 'trail', place: 'oasis', play: 'dawn',
    title: { en: 'The dawn report at the oasis', th: 'รายงานตอนเช้าที่โอเอซิส' },
    mission: {
      en: 'At dawn Pong writes the watch report at the oasis: if the watch ended early with break, the report says so; if the whole loop ran, the else line runs. Follow the run one line at a time.',
      th: 'ตอนเช้าป๋องเขียนรายงานการเฝ้ายามที่โอเอซิส ถ้าเลิกเฝ้าก่อนด้วย break รายงานก็บอกแบบนั้น ถ้าลูปทำงานครบ บรรทัด else จะทำงาน ลองดูการทำงานทีละบรรทัด',
    },
    locked: {
      en: 'Predict from the code whether the else line runs, then Check. When the run opens, watch each line one at a time.',
      th: 'คาดเดาจากโค้ดว่าบรรทัด else จะทำงานหรือไม่ แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูทีละบรรทัด',
    },
    learn: {
      en: 'Watch how the loop ends, and whether the else line runs. Use Check to check your answer; watching the run does not pass the task.',
      th: 'ดูว่าลูปจบแบบไหน และบรรทัด else ทำงานหรือไม่ ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการทำงานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'Pong checks a camel’s number for a divisor, but the report is not right: run the program and watch when the loop ends and whether else runs.',
        th: 'ป๋องตรวจหาตัวหารของหมายเลขอูฐ แต่รายงานออกมาไม่ถูก ลองรันโปรแกรมแล้วดูว่าลูปจบเมื่อไร และ else ทำงานหรือไม่',
      },
      write: {
        en: 'Now write Pong’s vowel search yourself, with the loop’s else for a word with no vowel. Run your program and compare it with the task.',
        th: 'ตอนนี้ลองเขียนการหาสระของป๋องเอง โดยใช้ else ของลูปสำหรับคำที่ไม่มีสระ แล้วรันโปรแกรมและเทียบกับโจทย์',
      },
    },
  },
  'hkico-py3-l5': {
    mechanic: 'board',
    game: 'trail', place: 'oasis', play: 'tower',
    title: { en: 'Floor by floor up the stone tower at the oasis', th: 'ไล่ขึ้นหอคอยหินที่โอเอซิสทีละชั้น' },
    mission: {
      en: 'The stone tower at the oasis has floors, and every floor has windows. Pong checks floor by floor and, on each floor, every window: a loop inside a loop. Follow the run one line at a time.',
      th: 'หอคอยหินที่โอเอซิสมีหลายชั้น และแต่ละชั้นมีหลายหน้าต่าง ป๋องตรวจทีละชั้น และในแต่ละชั้นก็ตรวจทุกหน้าต่าง คือลูปซ้อนอยู่ในลูป ลองดูการทำงานทีละบรรทัด',
    },
    locked: {
      en: 'Predict from the code what the two loops print, then Check. When the run opens, watch both loop boxes one line at a time.',
      th: 'คาดเดาจากโค้ดว่าลูปทั้งสองจะพิมพ์อะไร แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูค่าในกล่องของลูปทั้งสองทีละบรรทัด',
    },
    learn: {
      en: 'Watch both loop boxes, and notice when each one changes. Use Check to check your answer; watching the run does not pass the task.',
      th: 'ดูค่าในกล่องของลูปทั้งสอง และสังเกตว่าแต่ละกล่องเปลี่ยนเมื่อไร ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการทำงานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'Pong should list the tower’s window numbers floor by floor, but the output is not right: run the program and watch the floor box and the window box.',
        th: 'ป๋องควรทำลิสต์หมายเลขหน้าต่างของหอคอยทีละชั้น แต่ผลลัพธ์ออกมาไม่ถูก ลองรันโปรแกรมแล้วดูกล่องชั้นและกล่องหน้าต่าง',
      },
      write: {
        en: 'Now build Pong’s staircase of numbers yourself, one line for each step. Run your program and compare it with the task.',
        th: 'ตอนนี้ลองสร้างบันไดตัวเลขของป๋องเอง หนึ่งบรรทัดต่อหนึ่งขั้น แล้วรันโปรแกรมและเทียบกับโจทย์',
      },
    },
  },
  'hkico-py3-final': {
    mechanic: 'board',
    game: 'trail', place: 'oasis', play: 'loopExam',
    title: { en: 'Loop exam at the oasis', th: 'สอบเรื่องลูปที่โอเอซิส' },
    mission: {
      en: 'Every loop learned on the night watch at the oasis comes together in this lesson: for, while, break, continue, else and loops inside loops. Pong reads each question line by line before choosing.',
      th: 'ลูปทุกแบบที่เรียนตอนเฝ้ายามที่โอเอซิสมารวมอยู่ในบทนี้ ทั้ง for while break continue else และลูปซ้อนลูป ป๋องอ่านโจทย์ทีละบรรทัดก่อนเลือกคำตอบ',
    },
    locked: {
      en: 'Work each question out from the code, line by line, on paper first. Then pick your answer and Check.',
      th: 'ไล่โค้ดทีละบรรทัดบนกระดาษก่อน แล้วเลือกคำตอบและกดตรวจคำตอบ',
    },
    learn: {
      en: 'Trace each loop box round by round on paper before you choose. Use Check to check your answer; reading the code again does not pass the question.',
      th: 'ไล่ค่าในกล่องของลูปทีละรอบบนกระดาษก่อนเลือกคำตอบ ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การอ่านโค้ดซ้ำอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
  },
  'hkico-py4-l1': {
    mechanic: 'board',
    game: 'trail', place: 'nana', play: 'recipes',
    title: { en: 'Recipe cards in Nana’s workshop', th: 'การ์ดสูตรในโรงช่างของนานา' },
    mission: {
      en: 'In Nana’s workshop, Pong writes a recipe card for a little machine with def. The machine works only when it is called, and return hands its result back. Follow the run one line at a time.',
      th: 'ในโรงช่างของนานา ป๋องเขียนการ์ดสูตรของเครื่องจักรเล็ก ๆ ด้วย def เครื่องจะทำงานก็ต่อเมื่อถูกเรียกใช้ และ return ส่งผลลัพธ์กลับมา ลองดูการทำงานทีละบรรทัด',
    },
    locked: {
      en: 'Predict from the code what the machine hands back, then Check. When the run opens, watch the call and each box one line at a time.',
      th: 'คาดเดาจากโค้ดว่าเครื่องจะส่งอะไรกลับมา แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูการเรียกใช้และค่าในกล่องทีละบรรทัด',
    },
    learn: {
      en: 'Watch which line runs when, and what the call hands back. Use Check to check your answer; watching the run does not pass the task.',
      th: 'ดูว่าบรรทัดไหนทำงานเมื่อไร และการเรียกใช้ส่งอะไรกลับมา ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการทำงานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'The workshop’s squaring machine should hand its result back to the program, but the program stops with an error: run it, read what happens, and watch what the call gives back.',
        th: 'เครื่องยกกำลังสองของโรงช่างควรส่งผลลัพธ์กลับให้โปรแกรม แต่โปรแกรมหยุดพร้อมข้อผิดพลาด ลองรันแล้วอ่านว่าเกิดอะไรขึ้น และดูว่าการเรียกใช้ส่งอะไรกลับมา',
      },
      write: {
        en: 'Now build the workshop’s perimeter machine yourself and call it. Run your program and compare it with the task.',
        th: 'ตอนนี้ลองสร้างเครื่องหาเส้นรอบรูปของโรงช่างเองและเรียกใช้ จากนั้นรันโปรแกรมและเทียบกับโจทย์',
      },
    },
  },
  'hkico-py4-l2': {
    mechanic: 'board',
    game: 'trail', place: 'nana', play: 'knobs',
    title: { en: 'Knobs on the machines in Nana’s workshop', th: 'ปุ่มหมุนบนเครื่องในโรงช่างของนานา' },
    mission: {
      en: 'In Nana’s workshop each machine has knobs with a usual setting, its default. Pong turns a knob by its name only when needed, and some machines hand back two parts at once. Follow the run one line at a time.',
      th: 'ในโรงช่างของนานา เครื่องแต่ละเครื่องมีปุ่มหมุนที่ตั้งค่าปกติไว้แล้ว คือค่าเริ่มต้น ป๋องหมุนปุ่มหมุนโดยเรียกชื่อเฉพาะเมื่อจำเป็น และบางเครื่องส่งชิ้นงานกลับมาสองชิ้นพร้อมกัน ลองดูการทำงานทีละบรรทัด',
    },
    locked: {
      en: 'Predict from the code which setting each knob gets, then Check. When the run opens, watch each box one line at a time.',
      th: 'คาดเดาจากโค้ดว่าปุ่มหมุนแต่ละอันได้ค่าอะไร แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูค่าในกล่องทีละบรรทัด',
    },
    learn: {
      en: 'Watch each knob’s box when the machine starts, and which knobs the call names. Use Check to check your answer; watching the run does not pass the task.',
      th: 'ดูค่าในกล่องของปุ่มหมุนแต่ละอันตอนเครื่องเริ่มทำงาน และดูว่าการเรียกใช้เรียกชื่อปุ่มหมุนไหนบ้าง ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการทำงานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'The workshop’s price machine uses its usual discount unless another one is named, but the price is not right: run the program and watch which discount the machine gets.',
        th: 'เครื่องคิดราคาของโรงช่างใช้ส่วนลดปกติ เว้นแต่จะเรียกชื่อส่วนลดอื่น แต่ราคาออกมาไม่ถูก ลองรันโปรแกรมแล้วดูว่าเครื่องได้ส่วนลดแบบไหน',
      },
      write: {
        en: 'Now build Pong’s stats machine yourself: it hands back two values at once. Run your program and compare it with the task.',
        th: 'ตอนนี้ลองสร้างเครื่องสถิติของป๋องเอง เครื่องนี้ส่งค่ากลับมาสองค่าพร้อมกัน แล้วรันโปรแกรมและเทียบกับโจทย์',
      },
    },
  },
  'hkico-py4-l3': {
    mechanic: 'board',
    game: 'trail', place: 'nana', play: 'drawers',
    title: { en: 'Drawers and shared lists in Nana’s workshop', th: 'ลิ้นชักกับลิสต์ที่ใช้ร่วมกันในโรงช่างของนานา' },
    mission: {
      en: 'In Nana’s workshop each machine has its own drawer of names. A name made inside a machine stays in its drawer, but a list handed to a machine is the same list, so the machine can change it. Follow the run one line at a time.',
      th: 'ในโรงช่างของนานา เครื่องแต่ละเครื่องมีลิ้นชักชื่อของตัวเอง ชื่อที่ตั้งในเครื่องจะอยู่ในลิ้นชักนั้น แต่ลิสต์ที่ส่งให้เครื่องเป็นลิสต์เดียวกัน เครื่องจึงแก้ลิสต์นั้นได้ ลองดูการทำงานทีละบรรทัด',
    },
    locked: {
      en: 'Predict from the code which names and lists change, then Check. When the run opens, watch each box one line at a time.',
      th: 'คาดเดาจากโค้ดว่าชื่อและลิสต์ไหนเปลี่ยนไป แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูค่าในกล่องทีละบรรทัด',
    },
    learn: {
      en: 'Compare the list box outside the machine before and after the call. Use Check to check your answer; watching the run does not pass the task.',
      th: 'เปรียบเทียบกล่องลิสต์นอกเครื่องก่อนและหลังการเรียกใช้ ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการทำงานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'Pong logs the water drops from the workshop tap, but the program stops with an error: run it, read what happens, and watch the list box and the total box after each call.',
        th: 'ป๋องจดจำนวนหยดน้ำจากก๊อกในโรงช่าง แต่โปรแกรมหยุดพร้อมข้อผิดพลาด ลองรันแล้วอ่านว่าเกิดอะไรขึ้น และดูกล่องลิสต์และกล่องผลรวมหลังการเรียกใช้แต่ละครั้ง',
      },
      write: {
        en: 'Now build the workshop’s doubling machine yourself: it changes the list it is given and hands nothing back. Run your program and compare it with the task.',
        th: 'ตอนนี้ลองสร้างเครื่องคูณสองของโรงช่างเอง เครื่องนี้แก้ลิสต์ที่ได้รับโดยไม่ส่งค่ากลับ แล้วรันโปรแกรมและเทียบกับโจทย์',
      },
    },
  },
  'hkico-py4-l4': {
    mechanic: 'board',
    game: 'trail', place: 'nana', play: 'belt',
    title: { en: 'The conveyor belt in Nana’s workshop', th: 'สายพานในโรงช่างของนานา' },
    mission: {
      en: 'On the belt in Nana’s workshop, a lambda is a tiny tool with no name: map uses it on every part, filter keeps the parts it says yes to, and sorted lines them up by its measure. Follow the run one line at a time.',
      th: 'บนสายพานในโรงช่างของนานา lambda คือเครื่องมือจิ๋วที่ไม่มีชื่อ map ใช้เครื่องมือนั้นกับชิ้นงานทุกชิ้น filter เก็บชิ้นที่เครื่องมือตอบว่าใช่ และ sorted เรียงชิ้นงานตามค่าที่เครื่องมือวัดได้ ลองดูการทำงานทีละบรรทัด',
    },
    locked: {
      en: 'Predict from the code what the program does, then Check. When the run opens, watch each box one line at a time.',
      th: 'คาดเดาจากโค้ดว่าโปรแกรมจะทำอะไร แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูค่าในกล่องทีละบรรทัด',
    },
    learn: {
      en: 'Compare the parts before and after each tool. Use Check to check your answer; watching the run does not pass the task.',
      th: 'เปรียบเทียบชิ้นงานก่อนและหลังเครื่องมือแต่ละอัน ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการทำงานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'The belt should keep the even parts and square them, in the order they came, but the list is not right: run the program and watch what each tool does to the parts.',
        th: 'สายพานควรเก็บชิ้นงานที่เป็นเลขคู่และยกกำลังสอง ตามลำดับที่เข้ามา แต่ลิสต์ออกมาไม่ถูก ลองรันโปรแกรมแล้วดูว่าเครื่องมือแต่ละอันทำอะไรกับชิ้นงาน',
      },
      write: {
        en: 'Now line the parts up yourself with sorted and a lambda that measures each one. Run your program and compare it with the task.',
        th: 'ตอนนี้ลองเรียงชิ้นงานเองด้วย sorted และ lambda ที่วัดค่าของแต่ละชิ้น แล้วรันโปรแกรมและเทียบกับโจทย์',
      },
    },
  },
  'hkico-py4-l5': {
    mechanic: 'board',
    game: 'trail', place: 'nana', play: 'nested',
    title: { en: 'Crates inside crates in Nana’s workshop', th: 'ลังซ้อนลังในโรงช่างของนานา' },
    mission: {
      en: 'In Nana’s workshop the crates are nested. To count them, Pong opens one and asks the same question about the smaller crate inside, until the last crate is empty: a function that calls itself. Follow the run one line at a time.',
      th: 'ในโรงช่างของนานามีลังซ้อนกัน เพื่อจะนับลัง ป๋องเปิดลังหนึ่งใบแล้วถามคำถามเดิมกับลังที่เล็กกว่าข้างใน จนถึงลังใบสุดท้ายที่ว่างเปล่า คือฟังก์ชันที่เรียกตัวเอง ลองดูการทำงานทีละบรรทัด',
    },
    locked: {
      en: 'Predict from the code what the first call hands back, then Check. When the run opens, watch each call one line at a time.',
      th: 'คาดเดาจากโค้ดว่าการเรียกครั้งแรกจะส่งอะไรกลับมา แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูการเรียกแต่ละครั้งทีละบรรทัด',
    },
    learn: {
      en: 'Watch each call start, and the value each call hands back. Use Check to check your answer; watching the run does not pass the task.',
      th: 'ดูการเรียกแต่ละครั้งตอนเริ่ม และค่าที่การเรียกแต่ละครั้งส่งกลับ ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการทำงานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'The workshop adds up the crates with a function that calls itself, but the program stops with an error: run it, read what happens, and watch each call and what it hands back.',
        th: 'โรงช่างบวกจำนวนลังด้วยฟังก์ชันที่เรียกตัวเอง แต่โปรแกรมหยุดพร้อมข้อผิดพลาด ลองรันแล้วอ่านว่าเกิดอะไรขึ้น และดูการเรียกแต่ละครั้งและค่าที่ส่งกลับ',
      },
      write: {
        en: 'Now write the digit counter yourself as a function that calls itself. Run your program and compare it with the task.',
        th: 'ตอนนี้ลองเขียนเครื่องนับจำนวนหลักเองเป็นฟังก์ชันที่เรียกตัวเอง แล้วรันโปรแกรมและเทียบกับโจทย์',
      },
    },
  },
  'hkico-py4-final': {
    mechanic: 'board',
    game: 'trail', place: 'nana', play: 'funExam',
    title: { en: 'Function exam in Nana’s workshop', th: 'สอบเรื่องฟังก์ชันในโรงช่างของนานา' },
    mission: {
      en: 'Every machine built in Nana’s workshop comes together in this lesson: def and return, defaults, scope, lambda and recursion. Pong reads each question line by line before choosing.',
      th: 'เครื่องทุกเครื่องที่สร้างในโรงช่างของนานามารวมอยู่ในบทนี้ ทั้ง def และ return ค่าเริ่มต้น ขอบเขตตัวแปร lambda และการเรียกตัวเอง ป๋องอ่านโจทย์ทีละบรรทัดก่อนเลือกคำตอบ',
    },
    locked: {
      en: 'Work each question out from the code, line by line, on paper first. Then pick your answer and Check.',
      th: 'ไล่โค้ดทีละบรรทัดบนกระดาษก่อน แล้วเลือกคำตอบและกดตรวจคำตอบ',
    },
    learn: {
      en: 'Trace each call and the value it hands back on paper before you choose. Use Check to check your answer; reading the code again does not pass the question.',
      th: 'ไล่การเรียกใช้แต่ละครั้งและค่าที่ส่งกลับบนกระดาษก่อนเลือกคำตอบ ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การอ่านโค้ดซ้ำอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
  },
  // C7: module five is the sand-boat yard (classes): a class is the yard's plan, and each boat built from it is an
  // object with its own boxes. Same board card as C5 and C6: the line runner and its boxes, no stage.
  'hkico-py5-l1': {
    mechanic: 'board',
    game: 'trail', place: 'yard', play: 'blueprints',
    title: { en: 'Boat plans at the sand-boat yard', th: 'แบบเรือที่อู่เรือทราย' },
    mission: {
      en: 'At the sand-boat yard, a class is the plan for a boat. Each boat built from it is an object, and __init__ gives it its own name and other values. Follow the run one line at a time.',
      th: 'ที่อู่เรือทราย class คือแบบของเรือ เรือแต่ละลำที่สร้างจากแบบคือออบเจกต์ และ __init__ ใส่ชื่อและค่าอื่นให้เรือลำนั้นเอง ลองดูการทำงานทีละบรรทัด',
    },
    locked: {
      en: 'Predict from the code what each boat holds after each line, then Check. When the run opens, watch each box one line at a time.',
      th: 'คาดเดาจากโค้ดว่าเรือแต่ละลำเก็บค่าอะไรไว้หลังแต่ละบรรทัด แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูค่าในกล่องทีละบรรทัด',
    },
    learn: {
      en: 'Watch self in __init__ and follow which boat’s boxes each later line changes. Use Check to check your answer; watching the run does not pass the task.',
      th: 'ดู self ใน __init__ แล้วตามดูว่าแต่ละบรรทัดต่อจากนั้นเปลี่ยนกล่องของเรือลำไหน ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการทำงานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'The sand-boat yard works out the sail cloth for a new boat, but the program stops with an error: run it, read which line fails, and watch what __init__ stores on the boat.',
        th: 'อู่เรือทรายคำนวณผ้าใบสำหรับเรือลำใหม่ แต่โปรแกรมหยุดพร้อมข้อผิดพลาด ลองรันแล้วอ่านว่าบรรทัดไหนผิดพลาด และดูว่า __init__ เก็บอะไรไว้ในเรือ',
      },
      write: {
        en: 'Now write the sand-boat yard’s crate plan yourself: a class whose __init__ stores the rows and columns. Run your program and compare it with the task.',
        th: 'ตอนนี้ลองเขียนแบบลังของอู่เรือทรายเอง เป็น class ที่ __init__ เก็บจำนวนแถวและคอลัมน์ไว้ แล้วรันโปรแกรมและเทียบกับโจทย์',
      },
    },
  },
  'hkico-py5-l2': {
    mechanic: 'board',
    game: 'trail', place: 'yard', play: 'fleet',
    title: { en: 'The fleet list at the sand-boat yard', th: 'ลิสต์กองเรือที่อู่เรือทราย' },
    mission: {
      en: 'At the sand-boat yard, a method is something a boat can do, and it works on that boat through self. Many boats can wait in one list, the fleet. Follow the run one line at a time.',
      th: 'ที่อู่เรือทราย เมธอดคือสิ่งที่เรือทำได้ และทำงานกับเรือลำนั้นผ่าน self เรือหลายลำรออยู่ในลิสต์เดียวกันได้ คือกองเรือ ลองดูการทำงานทีละบรรทัด',
    },
    locked: {
      en: 'Predict from the code what each method call changes, then Check. When the run opens, watch each box one line at a time.',
      th: 'คาดเดาจากโค้ดว่าการเรียกเมธอดแต่ละครั้งเปลี่ยนอะไร แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูค่าในกล่องทีละบรรทัด',
    },
    learn: {
      en: 'Watch what self is each time sail runs, and which box changes. Use Check to check your answer; watching the run does not pass the task.',
      th: 'ดูว่า self คืออะไรทุกครั้งที่ sail ทำงาน และกล่องไหนเปลี่ยน ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการทำงานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'Pong keeps the yard’s coins in a purse with a put method, but the program stops with an error: run it, read which call fails, and watch the purse box after each call.',
        th: 'ป๋องเก็บเหรียญของอู่เรือทรายไว้ในกระเป๋าที่มีเมธอด put แต่โปรแกรมหยุดพร้อมข้อผิดพลาด ลองรันแล้วอ่านว่าการเรียกครั้งไหนผิดพลาด และดูกล่องกระเป๋าหลังการเรียกแต่ละครั้ง',
      },
      write: {
        en: 'Now finish the yard’s program yourself: look through the fleet list and find the longest boat. Run your program and compare it with the task.',
        th: 'ตอนนี้ลองเขียนโปรแกรมของอู่เรือทรายให้เสร็จเอง ไล่ดูลิสต์กองเรือแล้วหาเรือที่ยาวที่สุด แล้วรันโปรแกรมและเทียบกับโจทย์',
      },
    },
  },
  'hkico-py5-l3': {
    mechanic: 'board',
    game: 'trail', place: 'yard', play: 'lookup',
    title: { en: 'The shared ticket counter at the sand-boat yard', th: 'ตัวนับตั๋วที่ใช้ร่วมกันที่อู่เรือทราย' },
    mission: {
      en: 'At the sand-boat yard, a class attribute is one box the whole plan shares, like a ticket counter, and an instance attribute belongs to one object only. Follow the run one line at a time.',
      th: 'ที่อู่เรือทราย แอตทริบิวต์ของคลาสคือกล่องเดียวที่เก็บไว้กับแบบเรือ เหมือนตัวนับตั๋วที่ใช้ร่วมกัน ส่วนแอตทริบิวต์ของออบเจกต์เป็นของออบเจกต์ตัวนั้นตัวเดียว ลองดูการทำงานทีละบรรทัด',
    },
    locked: {
      en: 'Predict from the code which boxes are shared and which belong to one object, then Check. When the run opens, watch each box one line at a time.',
      th: 'คาดเดาจากโค้ดว่ากล่องไหนใช้ร่วมกัน และกล่องไหนเป็นของออบเจกต์เดียว แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูค่าในกล่องทีละบรรทัด',
    },
    learn: {
      en: 'Watch which box each lamp reads after each line: its own box or the class box. Use Check to check your answer; watching the run does not pass the task.',
      th: 'ดูว่าหลังแต่ละบรรทัด หลอดไฟแต่ละดวงอ่านค่าจากกล่องของตัวเองหรือจากกล่องของคลาส ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการทำงานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'The yard’s ticket office gives each ticket the next number, but the numbers and the total are not right: run the program and watch the shared counter box.',
        th: 'ห้องขายตั๋วของอู่เรือทรายให้หมายเลขถัดไปกับตั๋วแต่ละใบ แต่หมายเลขและยอดรวมออกมาไม่ถูก ลองรันโปรแกรมแล้วดูกล่องตัวนับที่ใช้ร่วมกัน',
      },
      write: {
        en: 'Now write the yard’s vote yourself: every vote adds to the counts the class shares. Run your program and compare it with the task.',
        th: 'ตอนนี้ลองเขียนการโหวตของอู่เรือทรายเอง ทุกโหวตเพิ่มค่าในตัวนับที่คลาสใช้ร่วมกัน แล้วรันโปรแกรมและเทียบกับโจทย์',
      },
    },
  },
  'hkico-py5-l4': {
    mechanic: 'board',
    game: 'trail', place: 'yard', play: 'special',
    title: { en: 'Name plates and matching parts at the sand-boat yard', th: 'ป้ายชื่อกับชิ้นส่วนที่เข้าคู่กันที่อู่เรือทราย' },
    mission: {
      en: 'At the sand-boat yard, special methods teach an object how to act: __str__ writes its name plate for print, and __eq__ decides when two objects count as equal. Follow the run one line at a time.',
      th: 'ที่อู่เรือทราย เมธอดพิเศษสอนออบเจกต์ว่าต้องทำอย่างไร __str__ เขียนป้ายชื่อให้ print ใช้ และ __eq__ ตัดสินว่าเมื่อไรออบเจกต์สองชิ้นนับว่าเท่ากัน ลองดูการทำงานทีละบรรทัด',
    },
    locked: {
      en: 'Predict from the code what print shows and which objects count as equal, then Check. When the run opens, watch each line one at a time.',
      th: 'คาดเดาจากโค้ดว่า print จะแสดงอะไร และออบเจกต์ไหนนับว่าเท่ากัน แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูทีละบรรทัด',
    },
    learn: {
      en: 'Count the objects the lines build, and watch which names point to the same object. Use Check to check your answer; watching the run does not pass the task.',
      th: 'นับออบเจกต์ที่บรรทัดต่าง ๆ สร้างขึ้น และดูว่าชื่อไหนชี้ไปที่ออบเจกต์ตัวเดียวกัน ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการทำงานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'The sand-boat yard’s fraction plate should print a top and a bottom with a slash, but the program stops with an error: run it, read what happens, and watch what __str__ hands back.',
        th: 'ป้ายเศษส่วนของอู่เรือทรายควรพิมพ์ตัวเศษกับตัวส่วนคั่นด้วยเครื่องหมายทับ แต่โปรแกรมหยุดพร้อมข้อผิดพลาด ลองรันแล้วอ่านว่าเกิดอะไรขึ้น และดูว่า __str__ ส่งอะไรกลับมา',
      },
      write: {
        en: 'Now write the sand-boat yard’s matching pair yourself, with an __eq__ that does not care about order. Run your program and compare it with the task.',
        th: 'ตอนนี้ลองเขียนคู่ชิ้นส่วนของอู่เรือทรายเอง โดยมี __eq__ ที่ไม่สนใจลำดับ แล้วรันโปรแกรมและเทียบกับโจทย์',
      },
    },
  },
  'hkico-py5-l5': {
    mechanic: 'board',
    game: 'trail', place: 'yard', play: 'ferry',
    title: { en: 'Passenger boats built from boat plans at the sand-boat yard (Ferry in the code)', th: 'เรือโดยสารที่ต่อจากแบบเรือที่อู่เรือทราย (Ferry ในโค้ด)' },
    mission: {
      en: 'At the sand-boat yard, a passenger boat is a boat with seats: the child class takes everything from its parent plan, and super() lets the parent set up its part first. Follow the run one line at a time.',
      th: 'ที่อู่เรือทราย เรือโดยสารคือเรือที่มีที่นั่ง คลาสลูกได้ทุกอย่างจากแบบของคลาสแม่ และ super() ให้คลาสแม่จัดเตรียมส่วนของตัวเองก่อน ลองดูการทำงานทีละบรรทัด',
    },
    locked: {
      en: 'Predict from the code which plan each method comes from, then Check. When the run opens, watch each box one line at a time.',
      th: 'คาดเดาจากโค้ดว่าเมธอดแต่ละอันมาจากแบบไหน แล้วกดตรวจคำตอบ เมื่อเปิดดูการทำงานได้แล้ว ลองดูค่าในกล่องทีละบรรทัด',
    },
    learn: {
      en: 'Watch where the run goes at each call, and which class each method it runs comes from. Use Check to check your answer; watching the run does not pass the task.',
      th: 'ดูว่าการเรียกแต่ละครั้งพาการทำงานไปที่ไหน และเมธอดที่ทำงานมาจากคลาสไหน ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การดูการทำงานอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
    },
    code: {
      fix: {
        en: 'The yard’s passenger boat (Ferry in the code) is a boat that also has seats, but the program stops with an error: run it, read what happens, and watch which __init__ runs.',
        th: 'เรือโดยสาร (Ferry ในโค้ด) ของอู่เรือทรายคือเรือที่มีที่นั่งด้วย แต่โปรแกรมหยุดพร้อมข้อผิดพลาด ลองรันแล้วอ่านสิ่งที่เกิดขึ้น และดูว่า __init__ ตัวไหนทำงาน',
      },
      write: {
        en: 'Now write the sand-boat yard’s square plan yourself, as a child of the rectangle plan whose __init__ uses super(). Run your program and compare it with the task.',
        th: 'ตอนนี้ลองเขียนแบบสี่เหลี่ยมจัตุรัสของอู่เรือทรายเอง เป็นคลาสลูกของแบบสี่เหลี่ยมผืนผ้า ที่ __init__ ใช้ super() แล้วรันโปรแกรมและเทียบกับโจทย์',
      },
    },
  },
  'hkico-py5-final': {
    mechanic: 'board',
    game: 'trail', place: 'yard', play: 'yardExam',
    title: { en: 'Class exam at the sand-boat yard', th: 'สอบเรื่องคลาสที่อู่เรือทราย' },
    mission: {
      en: 'Every plan learned at the sand-boat yard comes together in this lesson: classes, methods, shared boxes, special methods and inheritance. Pong reads each question line by line before choosing.',
      th: 'แบบเรือทุกแบบที่เรียนที่อู่เรือทรายมารวมอยู่ในบทนี้ ทั้งคลาส เมธอด กล่องที่ใช้ร่วมกัน เมธอดพิเศษ และการสืบทอดคลาส ป๋องอ่านโจทย์ทีละบรรทัดก่อนเลือกคำตอบ',
    },
    locked: {
      en: 'Work each question out from the code, object by object, on paper first. Then pick your answer and Check.',
      th: 'ไล่โค้ดของแต่ละข้อทีละออบเจกต์บนกระดาษก่อน แล้วเลือกคำตอบและกดตรวจคำตอบ',
    },
    learn: {
      en: 'Trace each object’s boxes and every method call on paper before you choose. Use Check to check your answer; reading the code again does not pass the question.',
      th: 'ไล่ค่าในกล่องของแต่ละออบเจกต์และการเรียกเมธอดทุกครั้งบนกระดาษก่อนเลือกคำตอบ ใช้ปุ่มตรวจคำตอบเพื่อตรวจงาน การอ่านโค้ดซ้ำอย่างเดียวไม่ได้ทำให้ผ่านข้อนี้',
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
