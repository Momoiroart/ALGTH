/** New admin view copy for the class log review and the audit history (M3). */
export const logPageEn = {
  line: (waiting: number, ready: number) => waiting ? `${waiting === 1 ? '1 report' : `${waiting} reports`} waiting · ${ready} ready to approve` : 'Nothing waiting',
  filter: 'Show reports',
  groups: { all: 'All', clean: 'Ready to approve', check: 'Check first' },
  clearHint: 'New reports show here as soon as teachers send them.',
  noneInGroup: 'No reports in this group.',
  // Step 1 (Owner deck a1): three groups, one period and teacher filter, the admin's own form behind one button.
  waiting: (n: number) => `Waiting for you · ${n}`,
  notWritten: (n: number) => `Not written · ${n === 1 ? '1 teacher' : `${n} teachers`}`,
  notWrittenHint: 'Oldest first. One row per teacher.',
  missingLine: (n: number, oldest: string) => `${n === 1 ? '1 report' : `${n} reports`} · oldest ${oldest}`,
  openClass: 'Open class',
  sentBack: (n: number) => `Sent back · ${n}`,
  sentBackHint: 'Waiting for the teacher to fix.',
  sentAgo: (days: number) => days === 0 ? 'Sent back today' : days === 1 ? 'Sent back 1 day ago' : `Sent back ${days} days ago`,
  noneHere: 'Nothing here for these dates and teachers.',
  dates: 'Dates', allDates: 'All dates', earlier: 'Earlier dates', later: 'Later dates',
  teachers: 'Teacher', allTeachers: 'All teachers',
  ownReport: 'Write my own report',
  // Card 13: Copy reminder, pasted by the admin into their own chat; the app sends nothing.
  copyReminder: 'Copy reminder', copyAgain: 'Copy again', close: 'Close', textIn: 'Text language', reminderLabel: 'Reminder text',
  reminderHelp: 'Paste it into your own chat with this teacher. The app sends nothing.',
  reminderCopied: 'Copied. Paste it into your chat with this teacher.',
  reminderSelect: 'Copying did not work. The text is selected: press Ctrl+C, or hold it and choose Copy.',
  reminderOff: 'Copy reminder is switched off.',
  reminderDenied: 'Only admins can copy a reminder.',
  reminderFailed: 'The reminder could not be made. Try again.',
};
export const logPageTh: typeof logPageEn = {
  line: (waiting, ready) => waiting ? `${waiting} รายงานรอตรวจ · พร้อมอนุมัติ ${ready}` : 'ไม่มีรายงานรอตรวจ',
  filter: 'แสดงรายงาน',
  groups: { all: 'ทั้งหมด', clean: 'พร้อมอนุมัติ', check: 'ตรวจก่อน' },
  clearHint: 'รายงานใหม่จะแสดงที่นี่ทันทีที่ครูส่ง',
  noneInGroup: 'ไม่มีรายงานในกลุ่มนี้',
  waiting: n => `รอคุณตรวจ · ${n}`,
  notWritten: n => `ยังไม่เขียน · ครู ${n} คน`,
  notWrittenHint: 'เก่าสุดก่อน ครูหนึ่งคนต่อหนึ่งแถว',
  missingLine: (n, oldest) => `${n} รายงาน · เก่าสุด ${oldest}`,
  openClass: 'เปิดคลาส',
  sentBack: n => `ส่งกลับให้แก้ · ${n}`,
  sentBackHint: 'รอครูแก้ไข',
  sentAgo: days => days === 0 ? 'ส่งกลับวันนี้' : `ส่งกลับเมื่อ ${days} วันก่อน`,
  noneHere: 'ไม่มีรายการในช่วงวันที่และครูที่เลือก',
  dates: 'ช่วงวันที่', allDates: 'ทุกวันที่', earlier: 'ช่วงก่อนหน้า', later: 'ช่วงถัดไป',
  teachers: 'ครู', allTeachers: 'ครูทุกคน',
  ownReport: 'เขียนรายงานของฉัน',
  copyReminder: 'คัดลอกข้อความเตือน', copyAgain: 'คัดลอกอีกครั้ง', close: 'ปิด', textIn: 'ภาษาของข้อความ', reminderLabel: 'ข้อความเตือน',
  reminderHelp: 'วางในแชตของคุณกับครูท่านนี้เอง แอปไม่ส่งอะไร',
  reminderCopied: 'คัดลอกแล้ว วางในแชตกับครูท่านนี้ได้เลย',
  reminderSelect: 'คัดลอกไม่สำเร็จ ข้อความถูกเลือกไว้แล้ว กด Ctrl+C หรือกดค้างแล้วเลือกคัดลอก',
  reminderOff: 'ปุ่มคัดลอกข้อความเตือนปิดอยู่',
  reminderDenied: 'เฉพาะแอดมินเท่านั้นที่คัดลอกข้อความเตือนได้',
  reminderFailed: 'สร้างข้อความเตือนไม่สำเร็จ ลองอีกครั้ง',
};

export const auditPageEn = {
  filters: 'Filter changes',
  filtersOn: (n: number) => n === 1 ? '1 filter on' : `${n} filters on`,
};
export const auditPageTh: typeof auditPageEn = {
  filters: 'กรองการเปลี่ยนแปลง',
  filtersOn: (n) => `ใช้ตัวกรอง ${n} รายการ`,
};
