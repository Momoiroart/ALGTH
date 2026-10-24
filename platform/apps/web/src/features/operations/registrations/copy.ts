import { useAuth } from '../../auth/AuthProvider';

// Rule 38: the admin inbox of the parent registration form.
export const inboxEn = {
  tab: 'Registrations', title: 'Registration requests', intro: 'Requests from the public form. Matching is only a suggestion: check before linking.',
  status: 'Status', statuses: { new: 'New', in_review: 'In review', linked: 'Linked', declined: 'Declined', spam: 'Spam' },
  loading: 'Loading requests…', loadError: 'Requests could not be loaded.', retry: 'Retry', empty: 'No requests with this status.',
  received: 'Received', email: 'Email', course: 'Course', noCourse: 'Not chosen', children: 'Children', born: 'born', known: 'Known parent',
  weekdays: 'Weekdays', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], time: 'Time of day', bands: { morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening', any: 'Any time' }, deleteAfter: 'Deleted after',
  pick: 'Choose a request to see its details.', open: 'Open request',
  showContact: 'Show contact', contactLogged: 'Each time the contact is shown, it is recorded in the audit history.', contactName: 'Contact name', phone: 'Phone',
  checkMatches: 'Check matches', matchNone: 'No parent account uses this email.', parent: 'Matching parent', active: 'In an active class',
  returning: (date: string | null) => date ? `Returning, last class ended ${date}` : 'Returning, no past class found', noChildren: 'No children linked to this parent yet.',
  candidates: 'Possible pupil', noCandidate: 'No pupil with this nickname', earlier: 'Earlier requests', sameEmail: 'same email', samePhone: 'same phone', noEarlier: 'No earlier requests.',
  setStatus: 'Change status', delete: 'Delete request', deleteConfirm: 'Delete this request and its contact details? This cannot be undone.',
  link: 'Link to parent', linkParent: 'Parent', linkChild: (n: string) => `Pupil for ${n}`, noPupil: 'Not linked yet', linkHelp: 'Linking removes the stored contact details. Create or find the parent and pupils in class setup first.',
  done: { status: 'Status changed.', deleted: 'Request deleted.', linked: 'Request linked.' },
  errors: { denied: 'Only an admin can do this.', missing: 'This request is no longer there (deleted or expired).', changed: 'This request was already linked. The list has been refreshed.', invalid: 'That choice is not valid for this request.', failed: 'Something went wrong. Please try again.' },
};
export type InboxCopy = typeof inboxEn;
export const inboxTh: InboxCopy = {
  tab: 'ใบสมัคร', title: 'คำขอสมัครเรียน', intro: 'คำขอจากแบบฟอร์มสาธารณะ ผลการจับคู่เป็นเพียงคำแนะนำ ตรวจสอบก่อนเชื่อมโยง',
  status: 'สถานะ', statuses: { new: 'ใหม่', in_review: 'กำลังตรวจ', linked: 'เชื่อมโยงแล้ว', declined: 'ปฏิเสธ', spam: 'สแปม' },
  loading: 'กำลังโหลดคำขอ…', loadError: 'โหลดคำขอไม่สำเร็จ', retry: 'ลองอีกครั้ง', empty: 'ไม่มีคำขอในสถานะนี้',
  received: 'ได้รับเมื่อ', email: 'อีเมล', course: 'คอร์ส', noCourse: 'ไม่ได้เลือก', children: 'เด็ก', born: 'เกิด', known: 'ผู้ปกครองที่มีบัญชีแล้ว',
  weekdays: 'วัน', days: ['จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.', 'อา.'], time: 'ช่วงเวลา', bands: { morning: 'ช่วงเช้า', afternoon: 'ช่วงบ่าย', evening: 'ช่วงเย็น', any: 'เวลาใดก็ได้' }, deleteAfter: 'ลบหลังวันที่',
  pick: 'เลือกคำขอเพื่อดูรายละเอียด', open: 'เปิดคำขอ',
  showContact: 'แสดงข้อมูลติดต่อ', contactLogged: 'ทุกครั้งที่แสดงข้อมูลติดต่อ ระบบจะบันทึกในประวัติการเปลี่ยนแปลง', contactName: 'ชื่อผู้ติดต่อ', phone: 'เบอร์โทรศัพท์',
  checkMatches: 'ตรวจการจับคู่', matchNone: 'ไม่มีบัญชีผู้ปกครองที่ใช้อีเมลนี้', parent: 'ผู้ปกครองที่ตรงกัน', active: 'อยู่ในชั้นเรียนที่เปิดอยู่',
  returning: (date: string | null) => date ? `กลับมาเรียนอีกครั้ง ชั้นเรียนล่าสุดจบเมื่อ ${date}` : 'กลับมาเรียนอีกครั้ง ไม่พบชั้นเรียนที่ผ่านมา', noChildren: 'ยังไม่มีเด็กที่เชื่อมกับผู้ปกครองนี้',
  candidates: 'นักเรียนที่อาจตรงกัน', noCandidate: 'ไม่มีนักเรียนที่ใช้ชื่อเล่นนี้', earlier: 'คำขอก่อนหน้า', sameEmail: 'อีเมลเดียวกัน', samePhone: 'เบอร์เดียวกัน', noEarlier: 'ไม่มีคำขอก่อนหน้า',
  setStatus: 'เปลี่ยนสถานะ', delete: 'ลบคำขอ', deleteConfirm: 'ลบคำขอนี้และข้อมูลติดต่อหรือไม่ การลบย้อนกลับไม่ได้',
  link: 'เชื่อมโยงกับผู้ปกครอง', linkParent: 'ผู้ปกครอง', linkChild: (n: string) => `นักเรียนสำหรับ ${n}`, noPupil: 'ยังไม่เชื่อมโยง', linkHelp: 'การเชื่อมโยงจะลบข้อมูลติดต่อที่เก็บไว้ สร้างหรือค้นหาผู้ปกครองและนักเรียนในการตั้งค่าชั้นเรียนก่อน',
  done: { status: 'เปลี่ยนสถานะแล้ว', deleted: 'ลบคำขอแล้ว', linked: 'เชื่อมโยงคำขอแล้ว' },
  errors: { denied: 'เฉพาะผู้ดูแลระบบเท่านั้นที่ทำได้', missing: 'ไม่พบคำขอนี้แล้ว (ถูกลบหรือหมดอายุ)', changed: 'คำขอนี้ถูกเชื่อมโยงไปแล้ว รายการได้รับการรีเฟรช', invalid: 'ตัวเลือกนี้ใช้กับคำขอนี้ไม่ได้', failed: 'เกิดข้อผิดพลาด กรุณาลองอีกครั้ง' },
};

export const useInboxCopy = () => useAuth().locale === 'en' ? inboxEn : inboxTh;
