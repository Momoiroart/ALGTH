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
};

export const auditPageEn = {
  filters: 'Filter changes',
  filtersOn: (n: number) => n === 1 ? '1 filter on' : `${n} filters on`,
};
export const auditPageTh: typeof auditPageEn = {
  filters: 'กรองการเปลี่ยนแปลง',
  filtersOn: (n) => `ใช้ตัวกรอง ${n} รายการ`,
};
