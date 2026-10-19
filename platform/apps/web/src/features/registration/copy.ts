import { useAuth } from '../auth/AuthProvider';

// Rule 38. Thai parent copy uses no pronouns. The notice is a placeholder until the Owner approves the wording (38h).
export const registrationEn = {
  title: 'Ask for a place', intro: 'Tell the school which course a child would like. An admin reviews every request and replies by email or phone. This form creates no account.',
  loading: 'Loading the form…', closed: 'Registration is not open yet', closedHelp: 'Please check back later.',
  parent: 'Parent', email: 'Parent email', contactName: 'Contact name', phone: 'Phone', phoneHelp: 'Thai mobile, for example 081-234-5678',
  children: 'Children', child: (n: number) => `Child ${n}`, nickname: 'Nickname', nicknameHelp: 'Nickname only, no full name', birthYear: 'Birth year', chooseYear: 'Choose a year',
  addChild: 'Add another child', removeChild: (n: number) => `Remove child ${n}`,
  course: 'Course wanted', anyCourse: 'Not sure yet', when: 'Preferred times', weekdays: 'Weekdays',
  days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  timeBand: 'Time of day', bands: { morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening', any: 'Any time' },
  noticeTitle: 'Notice and consent', draftMark: 'DRAFT – wording awaiting the Owner\'s approval',
  notice: 'The school keeps this request to contact the parent about a place. Contact details are seen only by school admins. A request that does not become a booking is deleted within 180 days. Ask the school at any time to see or delete it.',
  consent: 'I have read the notice and agree that the school may contact me about this request.',
  check: 'Security check', checkHelp: 'Complete the check before sending.',
  send: 'Send request', sending: 'Sending…',
  thanks: 'Thank you. The request has arrived', thanksHelp: 'An admin will be in touch. If nothing arrives within a few days, please contact the school.',
  invalid: 'The request could not be sent. Please check the answers and try again.', unavailable: 'The service is not available right now. Please try again later.',
  errors: { email: 'Enter an email address like name@example.com.', contact_name: 'Enter a contact name.', phone: 'Enter a phone number like 081-234-5678.', nickname: 'Enter a nickname.', birth_year: 'Choose a birth year.', consent: 'Tick the box to agree before sending.', token: 'Complete the security check.' },
  fixFirst: 'Please fix the marked answers.', required: 'required',
};
export type RegistrationCopy = typeof registrationEn;

export const registrationTh: RegistrationCopy = {
  title: 'ขอที่เรียน', intro: 'แจ้งโรงเรียนว่าเด็กอยากเรียนคอร์สไหน ผู้ดูแลจะตรวจทุกคำขอและติดต่อกลับทางอีเมลหรือโทรศัพท์ แบบฟอร์มนี้ไม่สร้างบัญชีใด ๆ',
  loading: 'กำลังโหลดแบบฟอร์ม…', closed: 'ยังไม่เปิดรับสมัคร', closedHelp: 'กรุณากลับมาตรวจอีกครั้งภายหลัง',
  parent: 'ผู้ปกครอง', email: 'อีเมลผู้ปกครอง', contactName: 'ชื่อผู้ติดต่อ', phone: 'เบอร์โทรศัพท์', phoneHelp: 'เบอร์มือถือไทย เช่น 081-234-5678',
  children: 'เด็ก', child: (n: number) => `เด็กคนที่ ${n}`, nickname: 'ชื่อเล่น', nicknameHelp: 'ชื่อเล่นเท่านั้น ไม่ต้องใส่ชื่อจริง', birthYear: 'ปีเกิด (ค.ศ.)', chooseYear: 'เลือกปี',
  addChild: 'เพิ่มเด็กอีกคน', removeChild: (n: number) => `ลบเด็กคนที่ ${n}`,
  course: 'คอร์สที่สนใจ', anyCourse: 'ยังไม่แน่ใจ', when: 'เวลาที่สะดวก', weekdays: 'วันในสัปดาห์',
  days: ['วันจันทร์', 'วันอังคาร', 'วันพุธ', 'วันพฤหัสบดี', 'วันศุกร์', 'วันเสาร์', 'วันอาทิตย์'],
  timeBand: 'ช่วงเวลา', bands: { morning: 'ช่วงเช้า', afternoon: 'ช่วงบ่าย', evening: 'ช่วงเย็น', any: 'เวลาใดก็ได้' },
  noticeTitle: 'ประกาศและความยินยอม', draftMark: 'ฉบับร่าง – ข้อความรอเจ้าของอนุมัติ',
  notice: 'โรงเรียนเก็บคำขอนี้ไว้เพื่อติดต่อผู้ปกครองเรื่องที่เรียน ข้อมูลติดต่อเห็นได้เฉพาะผู้ดูแลของโรงเรียน คำขอที่ไม่ได้กลายเป็นการจองจะถูกลบภายใน 180 วัน ขอดูหรือขอลบได้ทุกเมื่อโดยติดต่อโรงเรียน',
  consent: 'อ่านประกาศแล้ว และยินยอมให้โรงเรียนติดต่อกลับเรื่องคำขอนี้',
  check: 'การตรวจสอบความปลอดภัย', checkHelp: 'ทำการตรวจสอบให้เสร็จก่อนส่ง',
  send: 'ส่งคำขอ', sending: 'กำลังส่ง…',
  thanks: 'ขอบคุณ ได้รับคำขอแล้ว', thanksHelp: 'ผู้ดูแลจะติดต่อกลับ หากไม่ได้รับการติดต่อภายในไม่กี่วัน กรุณาติดต่อโรงเรียน',
  invalid: 'ส่งคำขอไม่สำเร็จ กรุณาตรวจคำตอบแล้วลองอีกครั้ง', unavailable: 'ระบบยังไม่พร้อมใช้งานในขณะนี้ กรุณาลองใหม่ภายหลัง',
  errors: { email: 'ใส่อีเมล เช่น name@example.com', contact_name: 'ใส่ชื่อผู้ติดต่อ', phone: 'ใส่เบอร์โทรศัพท์ เช่น 081-234-5678', nickname: 'ใส่ชื่อเล่น', birth_year: 'เลือกปีเกิด', consent: 'ทำเครื่องหมายยินยอมก่อนส่ง', token: 'ทำการตรวจสอบความปลอดภัยให้เสร็จ' },
  fixFirst: 'กรุณาแก้คำตอบที่มีเครื่องหมาย', required: 'จำเป็น',
};

export const useRegistrationCopy = () => useAuth().locale === 'en' ? registrationEn : registrationTh;
