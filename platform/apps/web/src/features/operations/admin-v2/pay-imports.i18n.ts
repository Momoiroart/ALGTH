/** New admin view copy for the pay month and the imports (M4). */
export const payPageEn = {
  state: { done: 'Done', blocked: 'Needs attention', todo: 'Next' },
  waiting: (n: number) => n === 1 ? '1 report is waiting for approval.' : `${n} reports are waiting for approval.`,
  reviewed: 'All reports in this view are reviewed.',
  openQueue: 'Open the review queue',
  lockReady: 'Ready to lock.',
  lockAwaiting: 'Approve the waiting reports first.',
  lockScope: 'Show the whole period for all branches, teachers and classes to lock it.',
  lockUnpriced: 'Some classes have no pay rate yet. Add the course first.',
  downloadDraft: 'You can download now; the totals are final once the period is locked.',
  downloadReady: 'Download the payroll for this view.',
};
export const payPageTh: typeof payPageEn = {
  state: { done: 'เสร็จแล้ว', blocked: 'ต้องดำเนินการ', todo: 'ขั้นต่อไป' },
  waiting: (n) => `มีรายงาน ${n} รายการรออนุมัติ`,
  reviewed: 'ตรวจรายงานในมุมมองนี้ครบแล้ว',
  openQueue: 'เปิดคิวตรวจรายงาน',
  lockReady: 'พร้อมปิดรอบ',
  lockAwaiting: 'อนุมัติรายงานที่รออยู่ก่อน',
  lockScope: 'แสดงทั้งรอบ ทุกสาขา ทุกครู และทุกคลาส เพื่อปิดรอบ',
  lockUnpriced: 'บางคลาสยังไม่มีอัตราค่าสอน ให้เพิ่มคอร์สก่อน',
  downloadDraft: 'ดาวน์โหลดได้เลย ยอดจะเป็นยอดสุดท้ายเมื่อปิดรอบแล้ว',
  downloadReady: 'ดาวน์โหลดรายการค่าสอนของมุมมองนี้',
};
