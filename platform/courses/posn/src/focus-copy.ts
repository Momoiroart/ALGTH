import type { Locale, TraceTable } from './types.ts';

// {round} is the player's own round wording ("Round 2" / "Row 2", ctx.t.round), so a row table reads as rows.
export const focusCopy = {
  en: { guess: 'Guess', trace: 'Trace', handIn: 'Hand in', map: 'Lesson map', count: '{n} questions', round: '{round} of {total}', prompt: 'Trace {round}, then fill in the boxes below.', intermediate: 'Optional working: {vars}', intermediateNote: 'These boxes come from your saved table. Each one shows the value just after its line runs, not the value at the end. The Check button only checks the boxes above. It leaves these boxes as you wrote them.', afterCheck: 'After Check: watch which box changes.', right: 'Right!', notYet: 'Not yet', fit: 'These values match.', workingOff: 'This round’s boxes are right. Your working for {vars} does not match the code, so the path waits here. Fix it or clear it under Optional working, then check again.', reason: 'Check the marked boxes. Run this round’s lines in order: each line uses the values the lines before it left.', nextLine: 'Next line', back: 'Back to this row', check: 'Check this round', retry: 'Try again', why: 'See why', watch: 'Trace the code, then check this round.', and: ' and ' },
  th: { guess: 'ทาย', trace: 'ไล่ตาราง', handIn: 'ส่งคำตอบ', map: 'แผนที่บทเรียน', count: '{n} ข้อ', round: '{round} จาก {total}', prompt: 'ไล่โค้ด{round} แล้วเติมช่องด้านล่าง', intermediate: 'พื้นที่ทด (ไม่บังคับ): {vars}', intermediateNote: 'ช่องพวกนี้มาจากตารางที่บันทึกไว้ แต่ละช่องคือค่าตอนที่บรรทัดนั้นเพิ่งทำงานเสร็จ ยังไม่ใช่ค่าตอนจบ ปุ่มตรวจจะดูแค่ช่องด้านบน ส่วนช่องตรงนี้ยังเป็นค่าที่เขียนไว้เหมือนเดิม', afterCheck: 'หลังตรวจ: ดูว่ากล่องไหนเปลี่ยน', right: 'ถูกแล้ว!', notYet: 'ยังไม่ใช่', fit: 'ค่าเหล่านี้ตรงแล้ว', workingOff: 'ช่องของรอบนี้ถูกแล้ว แต่ที่ทดไว้ของ {vars} ยังไม่ตรงกับโค้ด เส้นทางเลยรอตรงนี้ก่อน แก้หรือลบในพื้นที่ทด แล้วกดตรวจอีกครั้ง', reason: 'ดูช่องที่ทำเครื่องหมายไว้ ลองไล่บรรทัดในรอบนี้ตามลำดับ แต่ละบรรทัดใช้ค่าที่บรรทัดก่อนหน้าทิ้งไว้', nextLine: 'บรรทัดถัดไป', back: 'กลับไปแถวนี้', check: 'ตรวจรอบนี้', retry: 'ลองอีกครั้ง', why: 'ดูว่าทำไม', watch: 'ไล่โค้ด แล้วตรวจรอบนี้', and: ' และ ' },
} as const;
type FocusKey = keyof typeof focusCopy.en;
/** Event rows (rowsWhen) and sequential loops (then) speak of rows, as playerCopy does. */
const focusRowCopy: Record<Locale, Partial<Record<FocusKey, string>>> = {
  en: { reason: 'Check the marked boxes. Run this row’s lines in order: each line uses the values the lines before it left.', check: 'Check this row', watch: 'Trace the code, then check this row.' },
  th: { reason: 'ดูช่องที่ทำเครื่องหมายไว้ ลองไล่บรรทัดในแถวนี้ตามลำดับ แต่ละบรรทัดใช้ค่าที่บรรทัดก่อนหน้าทิ้งไว้', check: 'ตรวจแถวนี้', watch: 'ไล่โค้ด แล้วตรวจแถวนี้' },
};
export const focusText = (locale: Locale, table: TraceTable): Record<FocusKey, string> =>
  ({ ...focusCopy[locale], ...(table.rowsWhen?.length || table.then ? focusRowCopy[locale] : {}) });
