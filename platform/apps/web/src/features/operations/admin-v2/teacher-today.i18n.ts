/** Teacher home in the school look (M5): what needs the teacher, today, reports, classes. */
export const teacherTodayEn = {
  needYou: (n: number) => n === 1 ? '1 thing needs you' : `${n} things need you`,
  toWrite: (n: number) => n === 1 ? '1 past meeting has no report' : `${n} past meetings have no report`,
  oldest: (name: string, date: string) => `Oldest: ${name} · ${date}`,
  writeReports: 'Write reports',
  sentBack: (n: number) => n === 1 ? '1 report was sent back' : `${n} reports were sent back`,
  reason: (text: string) => `Reason: ${text}`,
  fixReports: 'Fix and send again',
  allClear: 'Your reports are up to date',
  allClearHint: 'Nothing is waiting for you. Plan your next teaching day in the calendar.',
  reports: 'My reports', openReports: 'Open reports',
  toWriteKpi: 'To write', waitingKpi: 'Waiting for admin', sentBackKpi: 'Sent back',
  myClasses: 'My classes', goTo: 'Go to', filters: 'Filters',
  listLine: (write: number, back: number) => `${write} to write · ${back} sent back`, open: 'Open',
  // Card 13: the office's in-app ask, shown until each asked report is written.
  officeAsked: (n: number) => n === 1 ? 'The office asked you to write this report' : `The office asked you to write these ${n} reports`,
};
export const teacherTodayTh: typeof teacherTodayEn = {
  needYou: (n) => `มี ${n} เรื่องที่รอคุณ`,
  toWrite: (n) => `มีคาบที่ผ่านไปแล้ว ${n} คาบที่ยังไม่มีรายงาน`,
  oldest: (name, date) => `เก่าที่สุด: ${name} · ${date}`,
  writeReports: 'เขียนรายงาน',
  sentBack: (n) => `มีรายงาน ${n} รายการถูกส่งกลับ`,
  reason: (text) => `เหตุผล: ${text}`,
  fixReports: 'แก้ไขแล้วส่งอีกครั้ง',
  allClear: 'รายงานของคุณครบแล้ว',
  allClearHint: 'ไม่มีงานที่รอคุณ วางแผนวันสอนถัดไปได้ในปฏิทิน',
  reports: 'รายงานของฉัน', openReports: 'เปิดรายงาน',
  toWriteKpi: 'ต้องเขียน', waitingKpi: 'รอผู้ดูแลตรวจ', sentBackKpi: 'ถูกส่งกลับ',
  myClasses: 'ชั้นเรียนของฉัน', goTo: 'ไปที่', filters: 'ตัวกรอง',
  listLine: (write, back) => `ต้องเขียน ${write} · ส่งกลับมาแก้ ${back}`, open: 'เปิด',
  officeAsked: (n) => n === 1 ? 'ฝ่ายธุรการขอให้คุณเขียนรายงานนี้' : `ฝ่ายธุรการขอให้คุณเขียนรายงาน ${n} รายการนี้`,
};
