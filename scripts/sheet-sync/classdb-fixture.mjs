/** Invented ClassDB rows only; no I/O, real contacts, or operational writes.
 * Restricted source positions: 3, 6, 7, 8, 9, 16, 18, 20, 21, 23, 43.
 */
const HEADERS = [
  'C.Class Status', 'Teacher', 'Course', 'Start Date', '9cid',
  'ตารางเรียน (ล่าสุด)', 'Branch/Room', 'Full-BranchName',
  'ชื่อหลักสูตร', 'จำนวนนักเรียน', 'TID',
];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const ROOMS = ['SY1', 'SY2', 'SY3', 'PK1', 'PK2', 'PK3', 'PK4', 'EK1', 'EK2', 'EK3', 'Z1', 'Z2', 'Z3', 'Z4', 'Z5', 'Z6', 'Z7', 'Z8'];
const COURSES = [
  ['SYN-COURSE-001', 'หลักสูตรทดสอบ สร้างเกมด้วยลูอาว'],
  ['SYN-COURSE-002', 'หลักสูตรทดสอบ เขียนโปรแกรมไพทอน'],
  ['SYN-COURSE-003', 'หลักสูตรทดสอบ สร้างเกมด้วยสแครตช์'],
  ['SYN-COURSE-004', 'หลักสูตรทดสอบ ออกแบบเว็บไซต์'],
  ['SYN-COURSE-005', 'หลักสูตรทดสอบ หุ่นยนต์'],
  ['SYN-COURSE-006', 'หลักสูตรทดสอบ เตรียมสอบคอมพิวเตอร์'],
];
const TEACHER_NAMES = ['กอไผ่', 'ใบหญ้า', 'เมฆขาว', 'ฟ้าใส', 'ต้นข้าว', 'สายรุ้ง', 'ดอกแก้ว', 'น้ำค้าง', 'แสงดาว', 'ลมเย็น', 'ใบบัว', 'ต้นสน'];
const pad = n => String(n).padStart(2, '0');

export function createClassDbFixture({ count = 1200, cutoffDate = '2026-07-21' } = {}) {
  if (typeof cutoffDate !== 'string' || !/^20\d{2}-\d{2}-\d{2}$/.test(cutoffDate)
      || !Number.isFinite(Date.parse(cutoffDate)) || new Date(cutoffDate).toISOString().slice(0, 10) !== cutoffDate) {
    throw new RangeError('Synthetic cutoff must be a valid 20YY-MM-DD date');
  }
  if (!Number.isSafeInteger(count) || count < 0 || count > 10_000) {
    throw new RangeError('Synthetic fixture count must be an integer from 0 to 10000');
  }
  const rows = Array.from({ length: count }, (_, i) => {
    const teacher = i % 120;
    const [courseCode, courseLabel] = COURSES[i % COURSES.length];
    const room = ROOMS[i % ROOMS.length];
    const date = new Date(i % 4 === 0 ? Date.UTC(2022, 8, 17) : Date.UTC(2026, 9, 24));
    date.setUTCDate(date.getUTCDate() + (Math.floor(i / 120) % 12) * 7);
    // Finished examples straddle the proposed boundary; status is fixture data, not a derived policy.
    if (i % 4 === 2 || i % 4 === 3) {
      date.setTime(Date.parse(cutoffDate));
      date.setUTCDate(date.getUTCDate() + (i % 4 === 2 ? -28 : 7));
    }
    const start = `${pad(date.getUTCDate())}${MONTHS[date.getUTCMonth()].toLowerCase()}${String(date.getUTCFullYear()).slice(-2)}`;
    const lessons = Array.from({ length: 3 }, (_, lesson) => {
      const day = new Date(date);
      day.setUTCDate(day.getUTCDate() + lesson * 7);
      return `${lesson + 1}. ${DAYS[day.getUTCDay()]} ${pad(day.getUTCDate())}-${MONTHS[day.getUTCMonth()]}${String(day.getUTCFullYear()).slice(-2)} 9.00-10.30`;
    });
    return [
      ['Archived', 'Active', 'Finished', 'Finished'][i % 4],
      `ครูทดสอบ${TEACHER_NAMES[teacher % TEACHER_NAMES.length]} ${String(teacher + 1).padStart(3, '0')}`,
      courseCode,
      start,
      `SYN-CLASS-${String(i + 1).padStart(6, '0')}`,
      `รอบที่ 1 (${courseLabel})\n${lessons.join('\n')}`,
      room,
      `สาขาทดสอบ ${room.replace(/\d+$/, '')}`,
      courseLabel,
      String(4 + i % 9),
      `TEST-CONTACT-${String(teacher + 1).padStart(3, '0')}`,
    ];
  });
  return {
    synthetic: true,
    headers: [...HEADERS],
    rows,
    lessonStudent: { username: 'demo.student.ready', displayName: 'ผู้เรียนทดสอบ' },
  };
}

export function createMalformedClassDbFixture() {
  const fixture = createClassDbFixture({ count: 6 });
  fixture.rows[0][5] = fixture.rows[0][5].replace('1. Sat', '1. Mon');
  fixture.rows[1][5] = fixture.rows[1][5].replace('9.00-10.30', '9.00-9.00');
  fixture.rows[3][4] = fixture.rows[2][4];
  fixture.rows[4][5] = fixture.rows[4][5].replace('2. Sat', '4. Sat');
  fixture.rows[5][5] = fixture.rows[5][5].replace('-Oct26', '-Foo26');
  return fixture;
}
