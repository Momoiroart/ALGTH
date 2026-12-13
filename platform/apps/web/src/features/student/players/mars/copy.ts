// Words of the Mars player (TH/EN). Mission words live with the missions (posn/src/mars/m1l1.ts).
import type { RoverRun } from '@algorithmics/posn/rover';

export const marsCopy = {
  en: {
    program: "Rover's program", stage: 'Mars stage', missions: 'Missions', cadet: 'Cadet Mina', rover: 'Rover', dock: 'Charging dock',
    run: 'Run program', reset: 'Reset', hint: 'Hint', next: 'Next mission', passedWord: 'done',
    blocks: 'Blocks', closeBlocks: 'Close blocks', openBlocks: 'Tap "Blocks" to open the blocks first.',
    blocksUsed: (n: number, max: number) => `${n} of ${max} blocks`,
    missionDone: 'The base lights up! Mission done.', builtIt: 'Your own route works. Lesson complete!',
    lessonDone: 'Lesson complete. XP saved.', saveFailed: 'Could not save. Check your connection and run again.',
    startAt: 'The Rover waits on the start tile.',
    where: (run: RoverRun) => `The Rover stopped at tile x ${run.end[0]}, y ${run.end[1]}${run.passed ? ', on the dock. Mission done.' : '.'}`,
    at: (n: number, of: number) => `Rover at tile ${n} of ${of}`, atDock: 'Rover at the dock',
    lap: (k: number, of: number) => `lap ${k} of ${of}`,
    planTitle: 'Your plan', planSteps: (tiles: number, turns: number) => `${tiles} tiles · ${turns} ${turns === 1 ? 'turn' : 'turns'}`,
    signal: 'Test the beacon',    intro: {
      drag: { title: 'Drag a block', caption: 'Cadet Mina: blocks are the Rover\'s orders. Drag one into the program.', say: 'Drag "drive forward 1" under "when clicked".' },
      flag: { title: 'The green flag', caption: 'Press Run and the program starts at the green flag, top to bottom.', say: 'Press Run program to send the Rover.' },
      drop: { title: 'Drop the battery', caption: 'At the dock, "drop battery" powers the base.', say: 'End your program with "drop battery".' },
      turn: { title: 'Turning', caption: 'The Rover turns on the spot: left or right, then drives on.', say: 'Drag "turn left" in where the road turns.' },
      fix: { title: 'Fix a bug', caption: 'Programs can be wrong. Run, watch where it stops, change one block.', say: 'Run the program first and see where the Rover stops.' },
      repeat: { title: 'Repeat it', caption: 'Instead of the same block again and again, "repeat N times" runs what is inside it N times.', say: 'Drag Repeat under the flag, set it to 5 and put Drive Forward inside.' },
      plan: { title: 'Plan first', caption: 'The ghost route shows the way before you run. Count the tiles and the turns, then write the blocks.', say: 'Trace the planned route on the stage, then build the program to match it.' },
      event: { title: 'Events', caption: 'An event is a second trigger beside the flag: "when Rover touches the beacon" runs its blocks at that moment.', say: 'Add the touch hat and put the drop battery block under it, not under the flag.' },
    },
  },
  th: {
    program: 'โปรแกรมของ Rover', stage: 'ฉากดาวอังคาร', missions: 'ภารกิจ', cadet: 'นักบินฝึกหัดมีนา', rover: 'Rover', dock: 'แท่นชาร์จ',
    run: 'เริ่มโปรแกรม', reset: 'เริ่มใหม่', hint: 'คำใบ้', next: 'ภารกิจถัดไป', passedWord: 'ผ่านแล้ว',
    blocks: 'บล็อก', closeBlocks: 'ปิดแถบบล็อก', openBlocks: 'แตะปุ่ม “บล็อก” เพื่อเปิดแถบบล็อกก่อน',
    blocksUsed: (n: number, max: number) => `ใช้ ${n} จาก ${max} บล็อก`,
    missionDone: 'ไฟฐานติดแล้ว! ภารกิจสำเร็จ', builtIt: 'เส้นทางของเธอใช้ได้ จบบทเรียนแล้ว!',
    lessonDone: 'จบบทเรียนแล้ว บันทึก XP แล้ว', saveFailed: 'บันทึกไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วกดเริ่มอีกครั้ง',
    startAt: 'Rover รออยู่ที่ช่องเริ่มต้น',
    where: (run: RoverRun) => `Rover หยุดที่ช่อง x ${run.end[0]}, y ${run.end[1]}${run.passed ? ' บนแท่นชาร์จ ภารกิจสำเร็จ' : ''}`,
    at: (n: number, of: number) => `Rover อยู่ที่ช่อง ${n} จาก ${of}`, atDock: 'Rover อยู่ที่แท่นชาร์จ',
    lap: (k: number, of: number) => `รอบ ${k}/${of}`,
    planTitle: 'แผนของเธอ', planSteps: (tiles: number, turns: number) => `${tiles} ช่อง · ${turns} จุดเลี้ยว`,
    signal: 'กดสัญญาณ',
    intro: {
      drag: { title: 'ลากบล็อก', caption: 'นักบินมีนา: บล็อกคือคำสั่งของ Rover ลากมาต่อเป็นโปรแกรม', say: 'ลาก “เดินหน้า 1 ช่อง” มาต่อใต้ “เมื่อคลิก”' },
      flag: { title: 'ธงเขียว', caption: 'กดเริ่ม แล้วโปรแกรมจะทำงานจากธงเขียว เรียงจากบนลงล่าง', say: 'กด เริ่มโปรแกรม เพื่อส่ง Rover ออกไป' },
      drop: { title: 'วางแบตเตอรี่', caption: 'ถึงแท่นแล้ว “วางแบตเตอรี่” จะทำให้ฐานมีไฟ', say: 'จบโปรแกรมด้วย “วางแบตเตอรี่”' },
      turn: { title: 'การเลี้ยว', caption: 'Rover เลี้ยวอยู่กับที่ ซ้ายหรือขวา แล้วค่อยเดินต่อ', say: 'ลาก “เลี้ยวซ้าย” มาใส่ตรงที่ทางเลี้ยว' },
      fix: { title: 'แก้บั๊ก', caption: 'โปรแกรมผิดได้ กดเริ่ม ดูว่าหยุดตรงไหน แล้วแก้ทีละบล็อก', say: 'กดเริ่มก่อน แล้วดูว่า Rover หยุดตรงไหน' },
      repeat: { title: 'ทำซ้ำ', caption: 'แทนที่จะวางบล็อกเดิมซ้ำ ๆ “ทำซ้ำ N ครั้ง” จะรันสิ่งที่อยู่ข้างในให้ครบ N รอบ', say: 'ต่อทำซ้ำใต้ธง เปลี่ยนเลขเป็น 5 แล้วใส่ “เดินหน้า 1 ช่อง” ไว้ข้างใน' },
      plan: { title: 'วางแผนก่อน', caption: 'เส้นทางรางจะบอกทางก่อนกดเริ่ม ลองนับช่องและจุดเลี้ยว แล้วค่อยเขียนบล็อก', say: 'ลากนิ้วตามเส้นทางรางบนฉาก แล้วต่อบล็อกให้ตรงกับแผน' },
      event: { title: 'เหตุการณ์', caption: 'เหตุการณ์คือตัวกระตุ้นอีกตัวที่วางข้างธงเขียว “เมื่อ Rover แตะสัญญาณ” จะรันบล็อกของมันตอนนั้น', say: 'ลากหมวกเหตุการณ์มาใส่ แล้วย้ายบล็อกวางแบตเตอรี่ไปไว้ใต้มัน ไม่ใช่ใต้ธง' },
    },
  },
};

/** What a missed run says: where it stopped first, kindly, in the lesson's words. */
export function missLine(locale: 'en' | 'th', run: RoverRun): string {
  const th = locale === 'th';
  switch (run.miss) {
    case 'no-flag': return th ? 'โปรแกรมต้องเริ่มจาก “เมื่อคลิก ธงเขียว” ลากบล็อกไปต่อใต้ธง' : 'A program starts at "when clicked". Put your blocks under the flag.';
    case 'off-path': return th ? 'Rover ไปต่อไม่ได้ ข้างหน้าไม่มีทาง ดูว่าต้องเลี้ยวตรงไหน' : 'The Rover cannot go on: no road ahead. Where should it turn?';
    case 'dropped-early': return th ? 'วางแบตก่อนถึงแท่น เดินให้ถึงแท่นก่อน แล้วค่อยวาง' : 'The battery dropped before the dock. Reach the dock first, then drop it.';
    case 'not-at-dock': return th ? 'Rover ยังไม่ถึงแท่นชาร์จ ต้องเดินอีกกี่ช่อง?' : 'The Rover has not reached the dock yet. How many more tiles?';
    case 'no-drop': return th ? 'ถึงแท่นแล้ว แต่ยังไม่ได้วางแบตเตอรี่' : 'You reached the dock, but the battery is still on the Rover.';
    case 'too-many': return th ? 'ถึงแล้ว แต่ใช้บล็อกเกินกำหนด ลองหาทางที่สั้นกว่านี้' : 'It works, but uses too many blocks. Try a shorter program.';
    case 'no-event': return th ? 'Rover ถึงแท่นแล้ว แต่ยังไม่มีเหตุการณ์ทำงาน ลองเพิ่มหมวก “เมื่อ Rover แตะสัญญาณ” แล้วย้ายการวางแบตเตอรี่ไปไว้ใต้มัน' : 'The Rover reached the dock, but no event fired. Add a "when Rover touches the beacon" hat.';
    default: return th ? 'โปรแกรมทำงานไม่สำเร็จ ลองใหม่อีกครั้ง' : 'The program could not run. Try again.';
  }
}
