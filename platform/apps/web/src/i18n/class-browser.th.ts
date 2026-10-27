import type { ClassBrowserCopy } from './class-browser.en';
export const classBrowserTh: ClassBrowserCopy = {
  title: 'ภาพรวมชั้นเรียน', help: 'เลือกสาขา ค้นหาชั้นเรียน แล้วเปิดรายชื่อและเครื่องมือจัดการ',
  results: 'ผลการค้นหาชั้นเรียน', status: 'สถานะ', teacher: 'ครู', allTeachers: 'ครูทั้งหมด',
  statuses: { all: 'ทุกสถานะ', active: 'เปิดสอน', paused: 'พักชั้นเรียน', archived: 'เก็บถาวร', review: 'รอตรวจสอบ', declined: 'ไม่อนุมัติ' },
  open: (name: string) => `เปิด ${name}`, back: 'กลับไปที่รายการชั้นเรียน',
  choose: 'เลือกชั้นเรียนที่ต้องการจัดการ', selected: 'ชั้นเรียนที่เลือก',
  searchPlaceholder: 'รหัสชั้นเรียน ชื่อชั้นเรียน หรือครู', noTeacher: 'ยังไม่ได้มอบหมายครู',
  pupils: (count: number) => `${count} นักเรียน`, branches: 'เลือกตามสาขา',
  previous: 'หน้าก่อนหน้า', next: 'หน้าถัดไป', page: (page: number, pages: number) => `หน้า ${page} จาก ${pages}`,
  range: (start: number, end: number, total: number) => `${start}–${end} จาก ${total} ชั้นเรียน`,
  emptyHelp: 'ลองเลือกสาขาอื่น หรือล้างตัวกรอง', clear: 'ล้างตัวกรอง',
  schedule: 'เวลาเรียนรายสัปดาห์', class: 'ชั้นเรียน', noCode: 'ยังไม่มีรหัส',
  moreFilters: (active) => active ? `ตัวกรองเพิ่มเติม (ใช้อยู่ ${active})` : 'ตัวกรองเพิ่มเติม',
};
