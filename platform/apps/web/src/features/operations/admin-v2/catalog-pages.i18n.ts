/** New admin view copy for the class register and the course catalog (M2). */
export const registerPageEn = {
  statusHelp: 'What do these statuses mean?',
  about: 'What this record includes',
  close: 'Close record',
  columns: { class: 'Class', teacher: 'Teacher and schedule', dates: 'Class dates', status: 'Status' },
};
export const registerPageTh: typeof registerPageEn = {
  statusHelp: 'สถานะเหล่านี้หมายความว่าอย่างไร',
  about: 'ประวัตินี้มีข้อมูลอะไรบ้าง',
  close: 'ปิดประวัติ',
  columns: { class: 'ชั้นเรียน', teacher: 'ครูและตารางสอน', dates: 'วันที่เรียน', status: 'สถานะ' },
};

export const coursePageEn = {
  listLine: (courses: number, need: number) => `${courses === 1 ? '1 course' : `${courses} courses`} · ${need ? `${need} need you` : 'nothing waiting'}`,
  needYou: (n: number) => n === 1 ? '1 course needs you' : `${n} courses need you`,
  needHint: 'Active courses that cannot be booked or paid yet.',
  allClear: 'Every active course can be booked and paid',
  allClearHint: 'New problems show here as soon as they appear.',
  problems: { teachers: 'No teacher can teach it', pay: 'Pay type has no confirmed rate' },
  fix: { teachers: 'Choose teachers', pay: 'Set pay' },
  fixNamed: (action: string, name: string) => `${action}: ${name}`,
  more: (n: number) => `Show ${n} more`,
  columns: { course: 'Course', teachers: 'Who can teach', pay: 'Pay', actions: 'Actions' },
  noPay: 'No pay columns',
};
export const coursePageTh: typeof coursePageEn = {
  listLine: (courses, need) => `${courses} หลักสูตร · ${need ? `${need} รายการรอคุณ` : 'ไม่มีรายการรอ'}`,
  needYou: (n) => `${n} หลักสูตรรอคุณ`,
  needHint: 'หลักสูตรที่ใช้งานอยู่แต่ยังจองหรือคิดค่าสอนไม่ได้',
  allClear: 'หลักสูตรที่ใช้งานอยู่ทุกหลักสูตรจองและคิดค่าสอนได้',
  allClearHint: 'ปัญหาใหม่จะแสดงที่นี่ทันทีที่เกิดขึ้น',
  problems: { teachers: 'ยังไม่มีครูที่สอนได้', pay: 'ประเภทค่าสอนยังไม่มีอัตราที่ยืนยัน' },
  fix: { teachers: 'เลือกครู', pay: 'ตั้งค่าสอน' },
  fixNamed: (action, name) => `${action}: ${name}`,
  more: (n) => `แสดงอีก ${n} รายการ`,
  columns: { course: 'หลักสูตร', teachers: 'ใครสอนได้', pay: 'ค่าสอน', actions: 'การทำงาน' },
  noPay: 'ไม่มีข้อมูลค่าสอน',
};
