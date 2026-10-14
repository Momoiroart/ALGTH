import type { DenseCalendarCopy } from './denseCalendar.en';

export const denseCalendarTh: DenseCalendarCopy = {
  title: 'ชั้นเรียนในวันนี้', sessions: 'คาบเรียน', classes: 'ชั้นเรียน', cancelled: 'ยกเลิกแล้ว',
  search: 'ค้นหาชั้นเรียน', searchPlaceholder: 'ชื่อชั้นเรียน รหัส ครู หรือห้องเรียน',
  branch: 'สาขา', allBranches: 'ทุกสาขา', unassigned: 'ยังไม่ได้ระบุสาขา',
  branchNames: { 'branch:samyan': 'สามย่าน', 'branch:pinklao': 'ปิ่นเกล้า', 'branch:ekkamai': 'เอกมัย', 'branch:eakamai': 'เอกมัย', 'branch:online': 'ออนไลน์' },
  showing: 'แสดง', of: 'จาก', classId: 'รหัสชั้นเรียน', classCode: 'รหัสประจำชั้นเรียน',
  teacher: 'ครู', room: 'ห้องเรียน', course: 'หลักสูตร', sharedRoom: 'ห้องเรียนใช้ร่วมกัน',
  missingClass: 'ไม่สามารถแสดงข้อมูลชั้นเรียนได้', missingTeacher: 'ไม่สามารถแสดงข้อมูลครูได้',
  missingRoom: 'ยังไม่ได้กำหนดห้องเรียน', scheduled: 'ตามกำหนด', details: 'ดูรายละเอียดคาบเรียน',
  noSessions: 'ไม่มีคาบเรียนในวันที่เลือก', noMatches: 'ไม่พบคาบเรียนตามตัวกรอง', clearFilters: 'แสดงทุกชั้นเรียน',
  timezone: 'เวลาประเทศไทย · UTC+7',
  previousDay: 'วันก่อนหน้า', laterDay: 'วันถัดไป',
  manageRoom: 'เลือกห้องที่ต้องการจัดการ', saveRoom: 'บันทึกห้องเรียน',
  exportMonth: 'ส่งออกตารางเดือนนี้',
  allowSharing: 'อนุญาตให้หลายชั้นเรียนใช้ห้องนี้พร้อมกัน',
  sharingHelp: 'ครูคนละคนสามารถใช้ห้องร่วมกันในเวลาเดียวกันได้ แต่ครูแต่ละคนสอนได้ทีละชั้นเรียนเท่านั้น',
  sharingConflict: 'ย้ายหรือยกเลิกชั้นเรียนที่เวลาซ้อนกันก่อนปิดการใช้ห้องร่วมกัน ข้อมูลห้องยังไม่เปลี่ยนแปลง',
};
