// Offline synthetic mapping only. This is not connected to the gated five-column reader.
export const CLASSDB_COLUMNS = Object.freeze([
  [3, 'C.Class Status'], [6, 'Teacher'], [7, 'Course'], [8, 'Start Date'],
  [9, '9cid'], [16, 'ตารางเรียน (ล่าสุด)'], [18, 'Branch/Room'],
  [20, 'Full-BranchName'], [21, 'ชื่อหลักสูตร'], [23, 'จำนวนนักเรียน'], [43, 'TID'],
].map(([sourceColumn, header], index) => Object.freeze({ sourceColumn, header, column: index + 1 })));

export const CUTOFF_BASIS_UNDECIDED = 'CUTOFF_BASIS_UNDECIDED';

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MAX_ROWS = 10_000;
const MAX_BYTES = 8 * 1024 * 1024;

function dateParts(day, month, year) {
  const m = MONTHS.indexOf(month.toLowerCase());
  if (m < 0) return null;
  // The approved example 17sep22 means 2022. This offline slice uses 20YY only.
  const d = new Date(Date.UTC(2000 + Number(year), m, Number(day)));
  if (d.getUTCMonth() !== m || d.getUTCDate() !== Number(day)) return null;
  return { date: d.toISOString().slice(0, 10), weekday: DAYS[d.getUTCDay()] };
}

export function parseClassStartDate(value) {
  if (typeof value !== 'string') return null;
  const m = /^(\d{2})([a-z]{3})(\d{2})$/i.exec(value.trim());
  return m ? dateParts(m[1], m[2], m[3])?.date ?? null : null;
}

export function parseClassTimetable(value, startDate) {
  const fail = (code, line) => ({ ok: false, issue: { code, line } });
  if (typeof value !== 'string' || value.length > 65_536) return fail('TIMETABLE_SIZE', 1);
  const lines = value.replace(/\r\n/g, '\n').trim().split('\n');
  if (lines.length < 2 || lines.length > 1001) return fail('TIMETABLE_LINES', 1);
  const heading = /^รอบที่ ([1-9]\d{0,3}) \(([^()\r\n]{1,120})\)$/.exec(lines[0]);
  if (!heading) return fail('TIMETABLE_HEADING', 1);
  const sessions = [];
  let previousDate = null;
  for (let i = 1; i < lines.length; i++) {
    const m = /^([1-9]\d{0,3})\. (Sun|Mon|Tue|Wed|Thu|Fri|Sat) (\d{2})-([A-Z][a-z]{2})(\d{2}) ([0-9]{1,2})\.([0-9]{2})-([0-9]{1,2})\.([0-9]{2})$/.exec(lines[i]);
    if (!m) return fail('TIMETABLE_LINE', i + 1);
    if (Number(m[1]) !== i) return fail('SESSION_SEQUENCE', i + 1);
    const parsed = dateParts(m[3], m[4], m[5]);
    if (!parsed) return fail('SESSION_DATE', i + 1);
    if (parsed.weekday !== m[2]) return fail('SESSION_WEEKDAY', i + 1);
    if ((previousDate && parsed.date <= previousDate) || (startDate && parsed.date < startDate)) {
      return fail('SESSION_DATE_ORDER', i + 1);
    }
    const [sh, sm, eh, em] = m.slice(6).map(Number);
    if (sh > 23 || eh > 23 || sm > 59 || em > 59) return fail('SESSION_TIME', i + 1);
    const durationMinutes = eh * 60 + em - sh * 60 - sm;
    if (durationMinutes < 30 || durationMinutes > 240) return fail('SESSION_DURATION', i + 1);
    sessions.push({ number: i, date: parsed.date, start: `${String(sh).padStart(2, '0')}:${m[7]}`,
      end: `${String(eh).padStart(2, '0')}:${m[9]}`, durationMinutes });
    previousDate = parsed.date;
  }
  return { ok: true, round: Number(heading[1]), courseLabel: heading[2], sessions };
}

/** Candidate IDs only; caller acknowledgment is not independently verified completeness evidence. */
export function previewSyntheticClassDbArchive(json, { cutoffDate = null, completeTimetableClassIds = [] } = {}) {
  const mapped = mapSyntheticClassDb(json, { cutoffDate });
  const result = {
    mode: 'synthetic-only', archiveCutoff: mapped.archiveCutoff,
    candidateBasis: 'last-scheduled-session',
    completenessBasis: 'caller-acknowledgment-only',
    endDateComparison: 'unavailable-no-end-date-column',
    issues: [...mapped.issues], groups: null,
  };
  if (!mapped.publishable) return result;
  if (cutoffDate === null) {
    result.issues.push({ code: 'CUTOFF_DATE_REQUIRED' });
    return result;
  }
  const knownIds = new Set(mapped.records.map(record => record.classCode));
  if (!Array.isArray(completeTimetableClassIds) || completeTimetableClassIds.length > MAX_ROWS
      || completeTimetableClassIds.some(id => typeof id !== 'string' || !knownIds.has(id))
      || new Set(completeTimetableClassIds).size !== completeTimetableClassIds.length) {
    result.issues.push({ code: 'COMPLETENESS_ACKNOWLEDGMENT' });
    return result;
  }
  const complete = new Set(completeTimetableClassIds);
  const warningRows = new Set(mapped.warnings.map(warning => warning.row));
  const groups = { archiveCandidate: [], currentCandidate: [], needsReview: [] };
  mapped.records.forEach((record, index) => {
    const beforeCutoff = record.sessions.at(-1).date < cutoffDate;
    const statusAgrees = beforeCutoff
      ? ['Finished', 'Archived'].includes(record.status)
      : ['Active', 'Finished'].includes(record.status);
    const group = !complete.has(record.classCode) || warningRows.has(index + 2) || !statusAgrees
      ? 'needsReview' : beforeCutoff ? 'archiveCandidate' : 'currentCandidate';
    groups[group].push(record.classCode);
  });
  result.groups = Object.fromEntries(Object.entries(groups).map(([name, classIds]) =>
    [name, { count: classIds.length, classIds }]));
  return result;
}

/** Rule 40h: a mapped snapshot is compared with the last accepted class IDs before it may publish. */
export function compareWithAcceptedClassDb(mapped, acceptedClassIds = []) {
  const result = { publish: false, hold: null, acceptedCount: 0, removedCount: 0 };
  if (!mapped?.publishable) return result;
  if (!Array.isArray(acceptedClassIds) || acceptedClassIds.length > MAX_ROWS
      || acceptedClassIds.some(id => typeof id !== 'string')) return { ...result, hold: 'ACCEPTED_SNAPSHOT' };
  const next = new Set(mapped.records.map(record => record.classCode));
  const accepted = new Set(acceptedClassIds);
  result.acceptedCount = accepted.size;
  result.removedCount = [...accepted].filter(id => !next.has(id)).length;
  // Same conservative synthetic threshold as synthetic-sync; an empty read already fails as SOURCE_EMPTY.
  if (accepted.size && result.removedCount / accepted.size >= 0.5) result.hold = 'LARGE_DELETION_REQUIRES_CONFIRMATION';
  result.publish = result.hold === null;
  return result;
}

/** Accept JSON text only: no source objects, getters, file paths, network or credentials. */
export function mapSyntheticClassDb(json, { cutoffDate = null } = {}) {
  const issues = [], warnings = [], adminContactsByClassId = {};
  const archiveCutoff = { date: cutoffDate, basis: CUTOFF_BASIS_UNDECIDED, splitApplied: false };
  function issue(code, row = null, column = null, line = null) {
    issues.push({ code, row, column, sourceColumn: CLASSDB_COLUMNS[column - 1]?.sourceColumn ?? null, line });
  }
  const result = (records = [], inputRows = 0) => ({
    mode: 'synthetic-only', mappingVersion: 3, publishable: issues.length === 0,
    inputRows, validRows: issues.length ? 0 : records.length,
    sessionCount: issues.length ? 0 : records.reduce((n, r) => n + r.sessions.length, 0),
    records: issues.length ? [] : records, issues, warnings, archiveCutoff,
    adminContactsByClassId: issues.length ? {} : adminContactsByClassId,
  });
  if (cutoffDate !== null && (typeof cutoffDate !== 'string' || !/^20\d{2}-\d{2}-\d{2}$/.test(cutoffDate)
      || !Number.isFinite(Date.parse(cutoffDate)) || new Date(cutoffDate).toISOString().slice(0, 10) !== cutoffDate)) {
    archiveCutoff.date = null; issue('CUTOFF_DATE'); return result();
  }
  if (typeof json !== 'string' || Buffer.byteLength(json, 'utf8') > MAX_BYTES) {
    issue('SOURCE_SIZE'); return result();
  }
  let doc;
  try { doc = JSON.parse(json); } catch { issue('SOURCE_JSON'); return result(); }
  if (!doc || typeof doc !== 'object' || Array.isArray(doc) || doc.synthetic !== true
      || Object.keys(doc).some(k => !['synthetic', 'headers', 'rows', 'lessonStudent'].includes(k))) {
    issue('SOURCE_SHAPE'); return result();
  }
  if (!Array.isArray(doc.headers) || doc.headers.length !== CLASSDB_COLUMNS.length) {
    issue('SOURCE_HEADERS'); return result();
  }
  for (const { header, column } of CLASSDB_COLUMNS) {
    if (doc.headers[column - 1] !== header) issue('SOURCE_HEADER', 1, column);
  }
  if (issues.length) return result();
  if (!Array.isArray(doc.rows) || doc.rows.length > MAX_ROWS) {
    issue('SOURCE_ROWS'); return result();
  }
  if (!doc.rows.length) { issue('SOURCE_EMPTY'); return result(); }
  const records = [], keys = new Set();
  for (let index = 0; index < doc.rows.length; index++) {
    const cells = doc.rows[index], row = index + 2, before = issues.length;
    if (!Array.isArray(cells) || cells.length !== 11) { issue('ROW_WIDTH', row); continue; }
    for (let i = 0; i < cells.length; i++) {
      if (typeof cells[i] !== 'string' || cells[i].length > (i === 5 ? 65_536 : 256)
          || cells[i].includes('\0')) issue('CELL_SHAPE', row, i + 1);
    }
    if (issues.length !== before) continue;
    const [status, teacherLabel, courseCode, rawStart, classCode, timetable, roomCode,
      branchLabel, courseLabel, pupils, contact] = cells;
    if (!/^SYN-CLASS-\d{6}$/.test(classCode)) issue('SYNTHETIC_CLASS_KEY', row, 5);
    else if (keys.has(classCode)) issue('CLASS_DUPLICATE', row, 5);
    else keys.add(classCode);
    if (!/^SYN-COURSE-\d{3}$/.test(courseCode)) issue('SYNTHETIC_COURSE_KEY', row, 3);
    if (!/^(?:TEST-CONTACT-\d{3})?$/.test(contact)) issue('SYNTHETIC_CONTACT', row, 11);
    for (const [v, col] of [[status, 1], [teacherLabel, 2], [roomCode, 7], [branchLabel, 8], [courseLabel, 9]]) {
      if (!v.trim() || /[\r\n]/.test(v)) issue('REQUIRED_LABEL', row, col);
    }
    // A branch label swapped into the room column fails here instead of mapping as a room.
    if (roomCode.trim() && !/^(?:SY|PK|EK|Z)[1-9]\d?$/.test(roomCode)) issue('ROOM_CODE', row, 7);
    if (!/^(0|[1-9]\d{0,3})$/.test(pupils.trim())) issue('PUPIL_COUNT', row, 10);
    const startDate = parseClassStartDate(rawStart);
    if (!startDate) issue('START_DATE', row, 4);
    const schedule = parseClassTimetable(timetable, startDate);
    if (!schedule.ok) issue(schedule.issue.code, row, 6, schedule.issue.line);
    else if (schedule.courseLabel !== courseLabel) warnings.push({
      code: 'COURSE_MISMATCH', disposition: 'needs-check', row, column: 6, sourceColumn: 16, line: 1,
    });
    if (issues.length !== before) continue;
    records.push({ classCode, status, teacherLabel, courseCode, courseLabel, startDate, roomCode,
      branchLabel, pupilCount: Number(pupils), round: schedule.round, sessions: schedule.sessions });
    // Separate admin-only input for future Show phone + audit; never a class/board field.
    if (contact) adminContactsByClassId[classCode] = contact;
  }
  return result(records, doc.rows.length);
}
