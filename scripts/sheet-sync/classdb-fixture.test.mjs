import test from 'node:test';
import assert from 'node:assert/strict';
import { createClassDbFixture, createMalformedClassDbFixture } from './classdb-fixture.mjs';
import { mapSyntheticClassDb } from './classdb-mapping.mjs';

test('default fixture has deterministic school-scale synthetic rows and exact restricted headers', () => {
  const fixture = createClassDbFixture();
  assert.deepEqual(fixture, createClassDbFixture());
  assert.equal(fixture.synthetic, true);
  assert.deepEqual(fixture.headers, ['C.Class Status', 'Teacher', 'Course', 'Start Date', '9cid', 'ตารางเรียน (ล่าสุด)', 'Branch/Room', 'Full-BranchName', 'ชื่อหลักสูตร', 'จำนวนนักเรียน', 'TID']);
  assert.equal(fixture.rows.length, 1200);
  for (const row of fixture.rows) {
    assert.equal(row.length, 11);
    assert.ok(row.every(value => typeof value === 'string'));
    assert.match(row[4], /^SYN-CLASS-\d{6}$/);
    assert.match(row[10], /^TEST-CONTACT-\d{3}$/);
  }
  assert.equal(new Set(fixture.rows.map(row => row[1])).size, 120);
  assert.equal(new Set(fixture.rows.map(row => row[6])).size, 18);
  assert.equal(new Set(fixture.rows.map(row => row[2])).size, 6);
  assert.equal(new Set(fixture.rows.map(row => row[4])).size, 1200);
  assert.deepEqual(fixture.lessonStudent, { username: 'demo.student.ready', displayName: 'ผู้เรียนทดสอบ' });
});

test('every timetable has valid matching weekday, increasing weekly dates and start date', () => {
  const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const years = new Set();
  for (const row of createClassDbFixture().rows) {
    const lines = row[5].split('\n');
    assert.equal(lines[0], `รอบที่ 1 (${row[8]})`);
    assert.equal(lines.length, 4);
    let previous;
    for (const [index, line] of lines.slice(1).entries()) {
      const match = /^(\d+)\. (\w+) (\d{2})-([A-Za-z]{3})(\d{2}) 9\.00-10\.30$/.exec(line);
      assert.ok(match);
      const [, sequence, weekday, day, month, year] = match;
      assert.equal(Number(sequence), index + 1);
      const date = new Date(Date.UTC(2000 + Number(year), months.indexOf(month.toLowerCase()), Number(day)));
      assert.equal(date.getUTCDate(), Number(day));
      assert.equal(weekdays[date.getUTCDay()], weekday);
      if (previous !== undefined) assert.equal(date.getTime() - previous, 7 * 86400_000);
      else assert.equal(row[3], `${day}${month.toLowerCase()}${year}`);
      previous = date.getTime();
      years.add(date.getUTCFullYear());
    }
  }
  assert.ok(years.has(2022) && years.has(2026));
});

test('fixture supports empty/small sets, rejects unsafe counts and returns fresh mutable copies', () => {
  assert.equal(createClassDbFixture({ count: 0 }).rows.length, 0);
  assert.equal(createClassDbFixture({ count: 1 }).rows.length, 1);
  for (const count of [-1, 0.5, NaN, Infinity, '1200', 10001]) {
    assert.throws(() => createClassDbFixture({ count }), RangeError);
  }
  const a = createClassDbFixture({ count: 1 });
  a.headers[0] = 'changed'; a.rows[0][1] = 'changed'; a.lessonStudent.displayName = 'changed';
  const b = createClassDbFixture({ count: 1 });
  assert.equal(b.headers[0], 'C.Class Status');
  assert.match(b.rows[0][1], /^ครูทดสอบ/);
  assert.equal(b.lessonStudent.displayName, 'ผู้เรียนทดสอบ');
});

test('malformed fixture isolates five parser failure cases without adding real contacts', () => {
  const bad = createMalformedClassDbFixture();
  assert.match(bad.rows[0][5], /1\. Mon/);
  assert.match(bad.rows[1][5], /9\.00-9\.00/);
  assert.equal(bad.rows[2][4], bad.rows[3][4]);
  assert.match(bad.rows[4][5], /4\. Sat/);
  assert.match(bad.rows[5][5], /-Foo26/);
  assert.ok(bad.rows.every(row => /^TEST-CONTACT-\d{3}$/.test(row[10])));
  assert.notDeepEqual(bad.rows, createClassDbFixture({ count: 6 }).rows);
});

test('full school-scale fixture maps atomically to 1200 classes and 3600 sessions', () => {
  const result = mapSyntheticClassDb(JSON.stringify(createClassDbFixture()));
  assert.deepEqual(result.issues, []);
  assert.equal(result.publishable, true);
  assert.equal(result.inputRows, 1200);
  assert.equal(result.validRows, 1200);
  assert.equal(result.records.length, 1200);
  assert.equal(result.sessionCount, 3600);
  assert.ok(result.records.every(record => record.sessions.length === 3));
});

test('malformed fixture holds the whole mapping, including otherwise valid rows', () => {
  const result = mapSyntheticClassDb(JSON.stringify(createMalformedClassDbFixture()));
  assert.equal(result.publishable, false);
  assert.equal(result.validRows, 0);
  assert.equal(result.sessionCount, 0);
  assert.deepEqual(result.records, []);
  assert.deepEqual(new Set(result.issues.map(issue => issue.code)), new Set([
    'SESSION_WEEKDAY', 'SESSION_DURATION', 'CLASS_DUPLICATE', 'SESSION_SEQUENCE', 'SESSION_DATE',
  ]));
});

test('empty fixture is held rather than published as an empty school', () => {
  const result = mapSyntheticClassDb(JSON.stringify(createClassDbFixture({ count: 0 })));
  assert.equal(result.publishable, false);
  assert.equal(result.validRows, 0);
  assert.equal(result.sessionCount, 0);
  assert.deepEqual(result.records, []);
  assert.deepEqual(result.issues.map(issue => issue.code), ['SOURCE_EMPTY']);
});


test('history examples span statuses and both sides of an explicit cutoff without filtering', () => {
  const cutoffDate = '2026-07-21';
  const fixture = createClassDbFixture({count:1200, cutoffDate});
  const r = mapSyntheticClassDb(JSON.stringify(fixture), {cutoffDate});
  assert.equal(r.publishable, true);
  assert.deepEqual(new Set(r.records.map(r=>r.status)), new Set(['Archived','Active','Finished']));
  const finished = r.records.filter(r=>r.status === 'Finished');
  assert.ok(finished.some(r=>r.sessions.at(-1).date < cutoffDate));
  assert.ok(finished.some(r=>r.sessions.at(-1).date > cutoffDate));
  assert.equal(r.records.length,1200);
  assert.equal(r.archiveCutoff.splitApplied,false);
  assert.notDeepEqual(createClassDbFixture({count:4,cutoffDate:'2026-08-21'}).rows, fixture.rows.slice(0,4));
  for (const cutoffDate of ['2026-02-30','garbage',null]) assert.throws(()=>createClassDbFixture({cutoffDate}),RangeError);
});
