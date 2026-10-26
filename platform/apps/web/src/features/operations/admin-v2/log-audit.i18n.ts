/** New admin view copy for the class log review and the audit history (M3). */
export const logPageEn = {
  line: (waiting: number, ready: number) => waiting ? `${waiting === 1 ? '1 report' : `${waiting} reports`} waiting · ${ready} ready to approve` : 'Nothing waiting',
  filter: 'Show reports',
  groups: { all: 'All', clean: 'Ready to approve', check: 'Check first' },
  clearHint: 'New reports show here as soon as teachers send them.',
  noneInGroup: 'No reports in this group.',
};
export const logPageTh: typeof logPageEn = {
  line: (waiting, ready) => waiting ? `${waiting} รายงานรอตรวจ · พร้อมอนุมัติ ${ready}` : 'ไม่มีรายงานรอตรวจ',
  filter: 'แสดงรายงาน',
  groups: { all: 'ทั้งหมด', clean: 'พร้อมอนุมัติ', check: 'ตรวจก่อน' },
  clearHint: 'รายงานใหม่จะแสดงที่นี่ทันทีที่ครูส่ง',
  noneInGroup: 'ไม่มีรายงานในกลุ่มนี้',
};

export const auditPageEn = {
  filters: 'Filter changes',
  filtersOn: (n: number) => n === 1 ? '1 filter on' : `${n} filters on`,
};
export const auditPageTh: typeof auditPageEn = {
  filters: 'กรองการเปลี่ยนแปลง',
  filtersOn: (n) => `ใช้ตัวกรอง ${n} รายการ`,
};
