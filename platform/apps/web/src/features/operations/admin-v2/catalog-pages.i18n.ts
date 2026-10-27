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
  needHint: 'Classes cannot be booked or paid until these are fixed.',
  allClear: 'Every active course can be booked and paid',
  allClearHint: 'New problems show here as soon as they appear.',
  problems: { catalog: 'Not in the catalog', teachers: 'No teacher can teach it', pay: 'No pay rate', lessons: 'No lessons yet' },
  usedBy: (n: number) => n === 1 ? 'Used by 1 class' : `Used by ${n} classes`,
  fix: { catalog: 'Add to catalog', teachers: 'Choose teachers', pay: 'Set pay', lessons: 'Choose lessons' },
  fixNamed: (action: string, name: string) => `${action}: ${name}`,
  more: (n: number) => `Show ${n} more`,
  columns: { course: 'Course', lessons: 'Lessons', pay: 'Pay', classes: 'Classes using it', teachers: 'Who can teach', actions: 'Actions' },
  noPay: 'No pay columns',
  noRate: 'No pay rate', noLessons: 'No lessons',
  lessonCount: (n: number) => n === 1 ? '1 lesson' : `${n} lessons`,
  classCount: (n: number) => n === 1 ? '1 class' : `${n} classes`,
  payLine: (kind: string, amount: string, minutes: number) => `${kind} · ${amount} per ${minutes} min`,
  payDiffers: (n: number) => `Pay differs on ${n === 1 ? '1 meeting' : `${n} meetings`} already booked`,
};
export const coursePageTh: typeof coursePageEn = {
  listLine: (courses, need) => `${courses} หลักสูตร · ${need ? `${need} รายการรอคุณ` : 'ไม่มีรายการรอ'}`,
  needYou: (n) => `${n} หลักสูตรรอคุณ`,
  needHint: 'ชั้นเรียนยังจองหรือคิดค่าสอนไม่ได้จนกว่าจะแก้รายการเหล่านี้',
  allClear: 'หลักสูตรที่ใช้งานอยู่ทุกหลักสูตรจองและคิดค่าสอนได้',
  allClearHint: 'ปัญหาใหม่จะแสดงที่นี่ทันทีที่เกิดขึ้น',
  problems: { catalog: 'ยังไม่อยู่ในรายการหลักสูตร', teachers: 'ยังไม่มีครูที่สอนได้', pay: 'ยังไม่มีอัตราค่าสอน', lessons: 'ยังไม่มีบทเรียน' },
  usedBy: (n) => `มี ${n} ชั้นเรียนใช้อยู่`,
  fix: { catalog: 'เพิ่มในรายการหลักสูตร', teachers: 'เลือกครู', pay: 'ตั้งค่าสอน', lessons: 'เลือกบทเรียน' },
  fixNamed: (action, name) => `${action}: ${name}`,
  more: (n) => `แสดงอีก ${n} รายการ`,
  columns: { course: 'หลักสูตร', lessons: 'บทเรียน', pay: 'ค่าสอน', classes: 'ชั้นเรียนที่ใช้', teachers: 'ใครสอนได้', actions: 'การทำงาน' },
  noPay: 'ไม่มีข้อมูลค่าสอน',
  noRate: 'ยังไม่มีอัตราค่าสอน', noLessons: 'ไม่มีบทเรียน',
  lessonCount: (n) => `${n} บทเรียน`,
  classCount: (n) => `${n} ชั้นเรียน`,
  payLine: (kind, amount, minutes) => `${kind} · ${amount} ต่อ ${minutes} นาที`,
  payDiffers: (n) => `ค่าสอนต่างจากนี้ใน ${n} คาบที่จองแล้ว`,
};
