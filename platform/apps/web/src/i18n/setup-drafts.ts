// O35 part 3: saved class setups (drafts) on the Classes page.
export const setupDraftsEn = {
  title: (n: number) => n === 1 ? '1 setup not finished' : `${n} setups not finished`,
  step: (n: number, total: number) => `step ${n} of ${total}`,
  saved: (time: string) => `saved ${time}`,
  resume: 'Resume', remove: 'Delete draft', keep: 'Keep draft',
  removeAsk: (name: string) => `Delete the draft “${name}”? It cannot be brought back.`,
  expiry: 'Drafts are deleted after 14 days.',
  resumed: 'Setup resumed. Family ticks are not saved, so tick each family again on the Pupils step.',
  draftSaved: (time: string) => `Draft saved ${time}`,
  draftFailed: 'The draft was not saved. Your setup is still on this page.',
  tooMany: 'You already have 10 unfinished setups. Delete one to save this setup as a draft.',
  deleted: 'Draft deleted.', deleteFailed: 'The draft was not deleted. Try again.',
  loadFailed: 'Unfinished setups could not be loaded.',
};
export const setupDraftsTh: typeof setupDraftsEn = {
  title: n => `มีการตั้งค่าคลาสที่ยังไม่เสร็จ ${n} รายการ`,
  step: (n, total) => `ขั้นที่ ${n} จาก ${total}`,
  saved: time => `บันทึก ${time}`,
  resume: 'ทำต่อ', remove: 'ลบฉบับร่าง', keep: 'เก็บไว้',
  removeAsk: name => `ลบฉบับร่าง “${name}” ใช่ไหม ลบแล้วกู้คืนไม่ได้`,
  expiry: 'ฉบับร่างจะถูกลบหลัง 14 วัน',
  resumed: 'ทำการตั้งค่าต่อแล้ว ระบบไม่บันทึกการยืนยันครอบครัว ให้ติ๊กยืนยันแต่ละครอบครัวอีกครั้งในขั้นนักเรียน',
  draftSaved: time => `บันทึกฉบับร่างแล้ว ${time}`,
  draftFailed: 'ยังบันทึกฉบับร่างไม่ได้ ข้อมูลที่กรอกยังอยู่ในหน้านี้',
  tooMany: 'มีการตั้งค่าที่ยังไม่เสร็จครบ 10 รายการแล้ว ลบหนึ่งรายการก่อนเพื่อบันทึกฉบับร่างนี้',
  deleted: 'ลบฉบับร่างแล้ว', deleteFailed: 'ยังลบฉบับร่างไม่ได้ ลองอีกครั้ง',
  loadFailed: 'โหลดการตั้งค่าที่ยังไม่เสร็จไม่ได้',
};
