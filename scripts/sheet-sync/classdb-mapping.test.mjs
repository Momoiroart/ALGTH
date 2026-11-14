import test from 'node:test';
import assert from 'node:assert/strict';
import { CLASSDB_COLUMNS, compareWithAcceptedClassDb, mapSyntheticClassDb, parseClassStartDate, parseClassTimetable, previewSyntheticClassDbArchive } from './classdb-mapping.mjs';
import { createClassDbFixture } from './classdb-fixture.mjs';

const course = 'หลักสูตรทดสอบ ไพทอน';
const schedule = `รอบที่ 2 (${course})\n1. Sat 24-Oct26 9.00-10.30\n2. Sat 31-Oct26 9.00-10.30`;
const row = () => ['กำลังเรียน', 'ครูสมมติ 001', 'SYN-COURSE-001', '17sep22', 'SYN-CLASS-000001',
  schedule, 'PK1', 'สาขาทดสอบ PK', course, '8', 'TEST-CONTACT-001'];
const doc = () => ({ synthetic: true, headers: CLASSDB_COLUMNS.map(c => c.header), rows: [row()],
  lessonStudent: { username: 'demo.student.ready', displayName: 'ผู้เรียนทดสอบ' } });
const mapped = value => mapSyntheticClassDb(JSON.stringify(value));

test('restricted projection preserves exact source/column correspondence; no Start/End columns', () => {
  assert.deepEqual(CLASSDB_COLUMNS.map(c => c.sourceColumn), [3,6,7,8,9,16,18,20,21,23,43]);
  const r = mapped(doc());
  assert.equal(r.publishable, true);
  assert.equal(r.sessionCount, 2);
  assert.equal(r.records[0].startDate, '2022-09-17');
  assert.equal(r.records[0].sessions[0].durationMinutes, 90);
});

test('dates require the specified shape and real calendar days', () => {
  assert.equal(parseClassStartDate('29feb24'), '2024-02-29');
  for (const v of ['17SEP22', '17Sep22', ' 17sep22 ']) assert.equal(parseClassStartDate(v), '2022-09-17', v);
  for (const v of ['29feb23','31apr26','17sep2022','17/09/22','17 sep22','00jan26','32jan26','17foo22']) {
    assert.equal(parseClassStartDate(v), null, v);
  }
});

test('timetable keeps local calendar dates independent of machine timezone', () => {
  const r = parseClassTimetable(schedule.replaceAll('\n','\r\n'), '2022-09-17');
  assert.equal(r.ok, true);
  assert.deepEqual(r.sessions[0], {number:1,date:'2026-10-24',start:'09:00',end:'10:30',durationMinutes:90});
});

for (const [name, changed, code, line] of [
  ['weekday mismatch', schedule.replace('Sat 24', 'Mon 24'), 'SESSION_WEEKDAY', 2],
  ['eleven-hour class', schedule.replace('9.00-10.30', '9.00-20.00'), 'SESSION_DURATION', 2],
  ['time reversal', schedule.replace('9.00-10.30', '10.30-9.00'), 'SESSION_DURATION', 2],
  ['bad minutes', schedule.replace('9.00-10.30', '9.60-10.30'), 'SESSION_TIME', 2],
  ['bad hours', schedule.replace('9.00-10.30', '24.00-25.00'), 'SESSION_TIME', 2],
  ['missing session number', schedule.replace('2. Sat', '3. Sat'), 'SESSION_SEQUENCE', 3],
  ['duplicate date', schedule.replace('31-Oct26', '24-Oct26'), 'SESSION_DATE_ORDER', 3],
  ['unknown month', schedule.replace('Oct26', 'Foo26'), 'SESSION_DATE', 2],
  ['invalid leap day', schedule.replace('24-Oct26', '29-Feb26'), 'SESSION_DATE', 2],
  ['four-digit year', schedule.replace('Oct26', 'Oct2026'), 'TIMETABLE_LINE', 2],
  ['bad heading', schedule.replace('รอบที่ 2', 'รอบ 2'), 'TIMETABLE_HEADING', 1],
]) {
  test(name, () => {
    const d = doc(); d.rows[0][5] = changed;
    const r = mapped(d);
    assert.equal(r.publishable, false);
    assert.deepEqual(r.records, []);
    assert.deepEqual(r.issues[0], {code,row:2,column:6,sourceColumn:16,line});
  });
}

test('duration boundaries are inclusive; before class start is held', () => {
  for (const time of ['9.00-9.30','9.00-13.00']) {
    assert.equal(parseClassTimetable(schedule.replaceAll('9.00-10.30', time), '2022-09-17').ok, true);
  }
  assert.equal(parseClassTimetable(schedule, '2026-10-25').issue.code, 'SESSION_DATE_ORDER');
});

test('changed or reordered headers fail before row mapping', () => {
  const d = doc(); [d.headers[1],d.headers[2]] = [d.headers[2],d.headers[1]];
  const r = mapped(d);
  assert.equal(r.issues[0].code, 'SOURCE_HEADER');
  assert.equal(r.issues[0].column, 2);
  assert.deepEqual(r.records, []);
});

test('all-or-nothing snapshot rejects duplicate keys and malformed later rows', () => {
  const d = doc(); d.rows.push(row());
  assert.equal(mapped(d).issues[0].code, 'CLASS_DUPLICATE');
  d.rows[1][4] = 'SYN-CLASS-000002'; d.rows[1][3] = 'bad';
  const r = mapped(d);
  assert.equal(r.publishable, false);
  assert.equal(r.validRows, 0);
  assert.deepEqual(r.records, []);
  assert.equal(r.issues[0].sourceColumn, 8);
});

test('contact-like values and error canaries cannot escape diagnostics', () => {
  const d = doc(), canary = 'PRIVATE_CANARY_DO_NOT_ECHO';
  d.rows[0][10] = canary; d.rows[0][5] = `รอบที่ ${canary}`;
  const r = mapped(d);
  assert.equal(r.publishable, false);
  assert.equal(JSON.stringify(r).includes(canary), false);
  assert.equal(r.issues.some(i => i.code === 'SYNTHETIC_CONTACT' && i.sourceColumn === 43), true);
  assert.equal(JSON.stringify(mapSyntheticClassDb(`{"${canary}"`)).includes(canary), false);
});

test('strict structural/size guards and empty reads never publish', () => {
  for (const value of [null, [], {}, {synthetic:false}, {...doc(), rows:[]}, {...doc(),rows:[null]},
    {...doc(),rows:[row().slice(0,10)]}, {...doc(),headers:[...doc().headers,'Start']},
    {...doc(),rows:[[...row().slice(0,10),{}]]}]) {
    assert.equal(mapped(value).publishable, false);
  }
  assert.equal(mapSyntheticClassDb({get rows(){throw Error('must not execute');}}).publishable, false);
  assert.equal(mapSyntheticClassDb(' '.repeat(8*1024*1024+1)).issues[0].code, 'SOURCE_SIZE');
});

test('malformed pupil count still holds while course mismatch is a coordinate-only warning', () => {
  const d = doc(); d.rows[0][8] = 'หลักสูตรอื่น'; d.rows[0][9] = '8 people';
  assert.deepEqual(mapped(d).issues.map(i=>i.code), ['PUPIL_COUNT']);
  assert.equal(mapped(d).warnings[0].code, 'COURSE_MISMATCH');
});

test('a pupil count with spaces around it maps', () => {
  const d = doc(); d.rows[0][9] = ' 8 ';
  assert.equal(mapped(d).records[0].pupilCount, 8);
});

test('room codes must be SY/PK/EK/Z plus a number, so swapped room and branch columns hold', () => {
  for (const room of ['SY1', 'PK4', 'EK3', 'Z8', 'Z12']) {
    const d = doc(); d.rows[0][6] = room;
    assert.equal(mapped(d).publishable, true, room);
  }
  for (const room of ['สาขาทดสอบ PK', 'PK', 'PK0', 'pk1', 'XX1', 'PK123', ' PK1']) {
    const d = doc(); d.rows[0][6] = room;
    const r = mapped(d);
    assert.equal(r.publishable, false, room);
    assert.deepEqual(r.issues, [{ code: 'ROOM_CODE', row: 2, column: 7, sourceColumn: 18, line: null }], room);
    assert.equal(JSON.stringify(r).includes(room), false, room);
  }
  const swapped = doc(); [swapped.rows[0][6], swapped.rows[0][7]] = [swapped.rows[0][7], swapped.rows[0][6]];
  assert.deepEqual(mapped(swapped).issues.map(i => i.code), ['ROOM_CODE']);
});

test('a snapshot losing half the last accepted classes is held, never published', () => {
  const d = createClassDbFixture({ count: 4 }), ids = d.rows.map(r => r[4]);
  assert.deepEqual(compareWithAcceptedClassDb(mapped(d), []),
    { publish: true, hold: null, acceptedCount: 0, removedCount: 0 });
  const smaller = structuredClone(d); smaller.rows.splice(0, 1);
  assert.equal(compareWithAcceptedClassDb(mapped(smaller), ids).publish, true);
  smaller.rows.splice(0, 1);
  const held = compareWithAcceptedClassDb(mapped(smaller), ids);
  assert.deepEqual(held, { publish: false, hold: 'LARGE_DELETION_REQUIRES_CONFIRMATION', acceptedCount: 4, removedCount: 2 });
  assert.equal(ids.some(id => JSON.stringify(held).includes(id)), false);
  assert.equal(compareWithAcceptedClassDb(mapped({ ...d, rows: [] }), ids).publish, false);
  for (const bad of [null, 'all', [42]]) {
    assert.deepEqual(compareWithAcceptedClassDb(mapped(d), bad).hold, 'ACCEPTED_SNAPSHOT');
  }
});


test('contacts are separated from ordinary records and discarded atomically on failure', () => {
  const d = doc();
  const r = mapped(d);
  assert.equal(JSON.stringify(r.records).includes('TEST-CONTACT'), false);
  assert.equal('contactPlaceholder' in r.records[0], false);
  assert.deepEqual(r.adminContactsByClassId, {'SYN-CLASS-000001': 'TEST-CONTACT-001'});
  d.rows.push(row());
  assert.deepEqual(mapped(d).adminContactsByClassId, {});
});

test('course-label differences remain reviewable without holding otherwise valid rows', () => {
  const d = doc(); d.rows[0][8] = 'Different synthetic label';
  const r = mapped(d);
  assert.equal(r.publishable, true);
  assert.equal(r.records[0].courseLabel, d.rows[0][8]);
  assert.deepEqual(r.warnings, [{code:'COURSE_MISMATCH', disposition:'needs-check', row:2,column:6,sourceColumn:16,line:1}]);
  assert.equal(JSON.stringify(r.warnings).includes(d.rows[0][8]), false);
});

test('timetable month casing is exactly Oct, never OCT or oct', () => {
  for (const month of ['OCT', 'oct', 'oCt']) {
    assert.equal(parseClassTimetable(schedule.replaceAll('Oct', month)).ok, false);
  }
});

const cutoffDate = '2026-07-21';
const acknowledge = d => ({ cutoffDate, completeTimetableClassIds: d.rows.map(r => r[4]) });
const preview = (d, options = acknowledge(d)) => previewSyntheticClassDbArchive(JSON.stringify(d), options);

for (const [last, group] of [
  ['Mon 20-Jul26', 'archiveCandidate'], ['Tue 21-Jul26', 'currentCandidate'],
  ['Wed 22-Jul26', 'currentCandidate'], ['Sat 24-Oct26', 'currentCandidate'],
]) {
  test(`candidate boundary is inclusive for ${last}`, () => {
    const d = doc(); d.rows[0][0] = 'Finished';
    d.rows[0][5] = `รอบที่ 2 (${course})\n1. ${last} 9.00-10.30`;
    const r = preview(d);
    assert.deepEqual(r.issues, []);
    assert.deepEqual(r.groups[group], {count:1, classIds:['SYN-CLASS-000001']});
    assert.equal(r.groups.needsReview.count, 0);
  });
}

test('preview preserves every mapped record, status and contact separation without mutating input', () => {
  const d = createClassDbFixture(), original = structuredClone(d);
  const before = mapped(d), r = preview(d);
  assert.deepEqual(d, original);
  assert.deepEqual(mapped(d), before);
  assert.deepEqual(r.archiveCutoff, {date:cutoffDate, basis:'CUTOFF_BASIS_UNDECIDED', splitApplied:false});
  assert.equal(r.endDateComparison, 'unavailable-no-end-date-column');
  assert.equal(r.completenessBasis, 'caller-acknowledgment-only');
  assert.equal(r.groups.archiveCandidate.count, 600);
  assert.equal(r.groups.currentCandidate.count, 600);
  const ids = Object.values(r.groups).flatMap(g => g.classIds);
  assert.equal(ids.length, 1200);
  assert.equal(new Set(ids).size, 1200);
  assert.deepEqual(new Set(ids), new Set(before.records.map(r => r.classCode)));
  for (const secret of [d.rows[0][1], d.rows[0][8], d.rows[0][10], d.lessonStudent.username]) {
    assert.equal(JSON.stringify(r).includes(secret), false);
  }
});

test('valid parsed dates do not establish completeness; absent or partial acknowledgment needs review', () => {
  const d = createClassDbFixture({count:4});
  assert.equal(preview(d, {cutoffDate}).groups.needsReview.count, 4);
  const r = preview(d, {cutoffDate, completeTimetableClassIds:[d.rows[0][4]]});
  assert.equal(r.groups.archiveCandidate.count, 1);
  assert.equal(r.groups.needsReview.count, 3);
});

test('status disagreements, unknown status and course warnings require review without losing rows', () => {
  const d = createClassDbFixture({count:4});
  d.rows[0][0] = 'Active'; // Old schedule versus active source status.
  d.rows[1][0] = 'Archived'; // Future schedule versus archived source status.
  d.rows[2][0] = 'PRIVATE_STATUS_CANARY';
  d.rows[3][8] = 'PRIVATE_COURSE_CANARY';
  const r = preview(d);
  assert.equal(r.groups.needsReview.count, 4);
  assert.equal(r.groups.archiveCandidate.count, 0);
  assert.equal(r.groups.currentCandidate.count, 0);
  assert.equal(JSON.stringify(r).includes('PRIVATE_'), false);
});

test('invalid, missing or conflicting timetable dates hold the whole preview', () => {
  for (const timetable of ['', schedule.replace('Sat 24', 'Mon 24'), schedule.replace('31-Oct26', '24-Oct26')]) {
    const d = doc(); d.rows[0][5] = timetable;
    assert.equal(preview(d).groups, null);
    assert.ok(preview(d).issues.length);
  }
  const d = createClassDbFixture({count:4}); d.rows[3][3] = 'bad';
  assert.equal(preview(d).groups, null);
  assert.equal(previewSyntheticClassDbArchive('{bad', {cutoffDate}).groups, null);
  d.synthetic = false;
  assert.equal(preview(d).groups, null);
});

test('preview requires explicit valid cutoff and validated known unique completeness IDs', () => {
  const d = doc();
  for (const boundary of [null, undefined, '2026-02-30', 'PRIVATE_CUTOFF_CANARY']) {
    const r = preview(d, {cutoffDate:boundary});
    assert.equal(r.groups, null);
    assert.ok(r.issues.length);
    assert.equal(JSON.stringify(r).includes('PRIVATE_'), false);
  }
  for (const ids of [null, 'all', [d.rows[0][4], d.rows[0][4]], ['PRIVATE_ACK_CANARY'], [42]]) {
    const r = preview(d, {cutoffDate, completeTimetableClassIds:ids});
    assert.equal(r.groups, null);
    assert.equal(r.issues[0].code, 'COMPLETENESS_ACKNOWLEDGMENT');
    assert.equal(JSON.stringify(r).includes('PRIVATE_'), false);
  }
});

test('cutoff option is validated and explicitly cannot partition before Owner basis decision', () => {
  const r = mapSyntheticClassDb(JSON.stringify(doc()), {cutoffDate:'2026-07-21'});
  assert.deepEqual(r.archiveCutoff, {date:'2026-07-21',basis:'CUTOFF_BASIS_UNDECIDED',splitApplied:false});
  assert.equal(r.records.length, 1);
  for (const cutoffDate of ['2026-02-30', '2026-13-01', 'PRIVATE_CANARY', 123]) {
    const bad = mapSyntheticClassDb(JSON.stringify(doc()), {cutoffDate});
    assert.equal(bad.publishable, false);
    assert.equal(bad.issues[0].code, 'CUTOFF_DATE');
    assert.equal(bad.archiveCutoff.date, null);
    assert.deepEqual(bad.adminContactsByClassId, {});
  }
});
