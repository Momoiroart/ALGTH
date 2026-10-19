export const bookingSummaryEn = {
  selected: (count: number) => `${count} ${count === 1 ? 'date' : 'dates'} selected`,
  noDates: 'Choose dates in the calendar below.',
  range: (first: string, last: string) => `${first} – ${last}`,
  draft: 'Draft · not booked',
  checked: 'Checked · review below before booking',
  issues: 'Needs attention · see details below',
  uncertain: 'Booking outcome uncertain · retry below to confirm',
  checking: 'Checking selected dates…',
  booking: 'Booking selected dates…',
  saved: (count: number) => `${count} ${count === 1 ? 'meeting' : 'meetings'} booked`,
};

export const bookingSummaryTh: typeof bookingSummaryEn = {
  selected: count => `เลือกแล้ว ${count} วัน`,
  noDates: 'เลือกวันที่จากปฏิทินด้านล่าง',
  range: (first, last) => `${first} – ${last}`,
  draft: 'แบบร่าง · ยังไม่ได้จอง',
  checked: 'ตรวจสอบแล้ว · ตรวจรายละเอียดด้านล่างก่อนจอง',
  issues: 'มีรายการที่ต้องตรวจสอบ · ดูรายละเอียดด้านล่าง',
  uncertain: 'ยังยืนยันผลการจองไม่ได้ · ลองอีกครั้งด้านล่างเพื่อยืนยัน',
  checking: 'กำลังตรวจสอบวันที่เลือก…',
  booking: 'กำลังจองวันที่เลือก…',
  saved: count => `จองแล้ว ${count} ครั้ง`,
};
