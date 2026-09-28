import type { DenseCalendarCopy } from './denseCalendar.en';

export const denseCalendarTh: DenseCalendarCopy = {
  title: 'คลาสในวันนี้', sessions: 'คาบเรียน', classes: 'คลาส', cancelled: 'ยกเลิก',
  search: 'ค้นหาคลาส', searchPlaceholder: 'ชื่อคลาส รหัส ครู หรือห้องเรียน',
  branch: 'สาขา', allBranches: 'ทุกสาขา', unassigned: 'ยังไม่ได้ระบุสาขา',
  branchNames: { 'branch:samyan': 'สามย่าน', 'branch:pinklao': 'ปิ่นเกล้า', 'branch:eakamai': 'เอกมัย' },
  showing: 'แสดง', of: 'จาก', classId: 'รหัสคลาส', classCode: 'รหัสประจำคลาส',
  teacher: 'ครู', room: 'ห้องเรียน', course: 'หลักสูตร', sharedRoom: 'ห้องเรียนใช้ร่วมกัน',
  missingClass: 'ไม่สามารถแสดงข้อมูลคลาสได้', missingTeacher: 'ไม่สามารถแสดงข้อมูลครูได้',
  missingRoom: 'ยังไม่ได้กำหนดห้องเรียน', scheduled: 'ตามกำหนด', details: 'ดูรายละเอียดคาบเรียน',
  noSessions: 'ไม่มีคาบเรียนในวันนี้', noMatches: 'ไม่มีคลาสตรงกับตัวกรองที่เลือก', clearFilters: 'แสดงทุกคลาส',
  timezone: 'เวลาประเทศไทย · UTC+7',
  previousDay: 'วันก่อนหน้า', laterDay: 'วันถัดไป',
  manageRoom: 'เลือกห้องที่ต้องการจัดการ', saveRoom: 'บันทึกห้องเรียน',
  exportMonth: 'ส่งออกตารางเดือนนี้',
  allowSharing: 'อนุญาตให้หลายคลาสใช้ห้องนี้พร้อมกัน',
  sharingHelp: 'ครูคนละคนสามารถใช้ห้องร่วมกันในเวลาเดียวกันได้ แต่ครูแต่ละคนสอนได้ทีละคลาสเท่านั้น',
  sharingConflict: 'ย้ายหรือยกเลิกคลาสที่เวลาซ้อนกันก่อนปิดการใช้ห้องร่วมกัน ข้อมูลห้องยังไม่เปลี่ยนแปลง',
};
