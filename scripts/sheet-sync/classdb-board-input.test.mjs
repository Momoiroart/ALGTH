import test from 'node:test';
import assert from 'node:assert/strict';
import { createClassDbFixture } from './classdb-fixture.mjs';
import { mapSyntheticClassDb, previewSyntheticClassDbArchive } from './classdb-mapping.mjs';
import { createSyntheticBoardInput } from './classdb-board-input.mjs';

const cutoffDate = '2026-07-21';
const fixture = () => createClassDbFixture({ count: 12, cutoffDate });
const options = doc => ({ cutoffDate, completeTimetableClassIds: doc.rows.map(row => row[4]) });
const adapt = (doc, opts = options(doc)) => createSyntheticBoardInput(JSON.stringify(doc), opts);
const allSessions = result => Object.values(result.groups).flatMap(group => group.input.sessions);

test('reconciles all classes and meetings across current, archive and held groups', () => {
  const doc = createClassDbFixture({ count: 1200, cutoffDate });
  const opts = options(doc);
  opts.completeTimetableClassIds.pop();
  const result = adapt(doc, opts);
  const preview = previewSyntheticClassDbArchive(JSON.stringify(doc), opts);
  assert.equal(result.counts.inputClasses, 1200);
  assert.equal(result.counts.inputMeetings, 3600);
  assert.equal(Object.values(result.groups).reduce((sum, group) => sum + group.classCount, 0), 1200);
  assert.equal(allSessions(result).length, 3600);
  assert.equal(new Set(allSessions(result).map(row => row.id)).size, 3600);
  for (const [name, group] of Object.entries(result.groups)) {
    assert.deepEqual(group.input.classes.map(row => row.id).sort(), preview.groups[name].classIds.sort());
    assert.equal(group.meetingCount, group.classCount * 3);
  }
  assert.equal(result.counts.heldClasses, 1);
  assert.equal(result.counts.heldMeetings, 3);
  assert.equal(result.archiveCutoff.splitApplied, false);
});

test('propagates explicit cutoff boundaries rather than using start dates or wall clock', () => {
  const doc = fixture();
  const lastDate = mapSyntheticClassDb(JSON.stringify(doc)).records[2].sessions.at(-1).date;
  const opts = { ...options(doc), cutoffDate: lastDate };
  const atBoundary = adapt(doc, opts);
  assert.ok(atBoundary.groups.currentCandidate.input.classes.some(row => row.id === doc.rows[2][4]));
  opts.cutoffDate = '2026-07-08';
  const afterBoundary = adapt(doc, opts);
  assert.ok(afterBoundary.groups.archiveCandidate.input.classes.some(row => row.id === doc.rows[2][4]));
  assert.equal(afterBoundary.archiveCutoff.date, opts.cutoffDate);
  assert.equal(afterBoundary.archiveCutoff.basis, 'CUTOFF_BASIS_UNDECIDED');
});

test('missing completeness holds every class; no free-capacity or teacher-switch inference', () => {
  const result = adapt(fixture(), { cutoffDate });
  assert.equal(result.groups.currentCandidate.meetingCount, 0);
  assert.equal(result.groups.archiveCandidate.meetingCount, 0);
  assert.equal(result.groups.needsReview.meetingCount, 36);
  assert.deepEqual(result.periodOptions, { unavailable: true });
  assert.equal(result.availability, 'unknown');
  assert.equal(result.operationalSessionStatus, 'unavailable');
  for (const meeting of allSessions(result)) {
    assert.equal(Object.hasOwn(meeting, 'status'), false);
    assert.equal(Object.hasOwn(meeting, 'teacher_overlap_ok'), false);
    assert.equal(Object.hasOwn(meeting, 'room_shared'), false);
  }
  assert.equal(Object.hasOwn(result.periodOptions, 'coverage'), false);
});

test('class status is retained without pretending it is an operational session enum', () => {
  const result = adapt(fixture());
  assert.deepEqual(new Set(allSessions(result).map(row => row.sourceStatus)), new Set(['Archived', 'Active', 'Finished']));
  const doc = fixture();
  doc.rows[0][0] = 'Active';
  assert.ok(adapt(doc).groups.needsReview.input.classes.some(row => row.id === doc.rows[0][4]));
  doc.rows[1][5] = doc.rows[1][5].replace('รอบที่ 1 (', 'รอบที่ 1 (different ');
  assert.ok(adapt(doc).groups.needsReview.input.classes.some(row => row.id === doc.rows[1][4]));
});

test('stable joins and exact Bangkok dates/times work independent of host timezone', () => {
  const doc = fixture();
  const result = adapt(doc);
  const mapped = mapSyntheticClassDb(JSON.stringify(doc));
  for (const group of Object.values(result.groups)) {
    for (const meeting of group.input.sessions) {
      assert.ok(group.input.classes.some(row => row.id === meeting.class_id));
      assert.ok(group.input.profiles.some(row => row.id === meeting.teacher_id));
      assert.ok(group.input.rooms.some(row => row.id === meeting.room_id));
      const source = mapped.records.find(row => row.classCode === meeting.class_id).sessions
        .find(row => meeting.starts_at.startsWith(row.date));
      assert.equal(meeting.starts_at, `${source.date}T${source.start}:00+07:00`);
      assert.equal(meeting.ends_at, `${source.date}T${source.end}:00+07:00`);
      assert.equal((Date.parse(meeting.ends_at) - Date.parse(meeting.starts_at)) / 60000, source.durationMinutes);
      assert.equal(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit' }).format(new Date(meeting.starts_at)), '09:00');
    }
  }
  const reordered = structuredClone(doc);
  reordered.rows.reverse();
  assert.deepEqual(adapt(reordered), result);
});

test('strict projections exclude contacts, source labels, pupil counts and student references', () => {
  const doc = fixture();
  const canary = 'TEST-CONTACT-999';
  doc.rows[0][1] = canary;
  doc.rows[0][6] = 'EK97'; // A valid room code absent from the fixture.
  doc.rows[0][7] = canary;
  doc.rows[0][10] = canary;
  doc.lessonStudent = { username: 'PRIVATE-CANARY', notes: 'PRIVATE-CANARY' };
  const result = adapt(doc);
  const serialized = JSON.stringify(result);
  for (const forbidden of [canary, 'EK97', 'TEST-CONTACT-', 'PRIVATE-CANARY', 'adminContactsByClassId', 'pupilCount', 'lessonStudent', 'teacherLabel']) {
    assert.equal(serialized.includes(forbidden), false, forbidden);
  }
  for (const group of Object.values(result.groups)) {
    for (const row of group.input.sessions) assert.deepEqual(Object.keys(row).sort(),
      ['id', 'class_id', 'teacher_id', 'room_id', 'starts_at', 'ends_at', 'sourceStatus'].sort());
    for (const row of group.input.classes) assert.deepEqual(Object.keys(row).sort(), ['id', 'code', 'sourceStatus'].sort());
  }
});

test('readable synthetic labels are global across groups and stable under reordering', () => {
  const doc = fixture();
  for (const row of doc.rows) {
    row[1] = 'TEST-CONTACT-999';
    row[6] = 'EK97';
    row[7] = 'TEST-CONTACT-999';
  }
  const opts = options(doc);
  opts.completeTimetableClassIds.pop();
  const result = adapt(doc, opts);
  for (const group of Object.values(result.groups)) {
    assert.ok(group.classCount > 0);
    assert.deepEqual(group.input.profiles.map(row => row.display_name), ['Synthetic Teacher 001']);
    assert.deepEqual(group.input.rooms.map(row => row.name), ['Synthetic Room 001']);
    assert.deepEqual(group.input.rooms.map(row => row.branch), ['Synthetic Branch 001']);
  }
  assert.equal(JSON.stringify(result).includes('TEST-CONTACT-999'), false);
  assert.equal(JSON.stringify(result).includes('EK97'), false);
  doc.rows.reverse();
  assert.deepEqual(adapt(doc, opts), result);
  const multiple = adapt(fixture());
  const profiles = Object.values(multiple.groups).flatMap(group => group.input.profiles);
  for (const row of profiles) assert.match(row.display_name, /^Synthetic Teacher \d{3}$/);
  for (const row of profiles) assert.match(row.id, /^SYN-TEACHER-\d{3}$/);
  assert.equal(new Set(profiles.map(row => row.display_name)).size, new Set(profiles.map(row => row.id)).size);
  for (const group of Object.values(multiple.groups)) for (const row of group.input.rooms) {
    assert.match(row.name, /^Synthetic Room \d{3}$/);
    assert.match(row.branch, /^Synthetic Branch \d{3}$/);
  }
});

test('deterministic calls do not mutate input or options', () => {
  const doc = fixture(), opts = options(doc);
  const before = structuredClone({ doc, opts });
  Object.freeze(opts.completeTimetableClassIds);
  Object.freeze(opts);
  assert.deepEqual(adapt(doc, opts), adapt(doc, opts));
  assert.deepEqual({ doc, opts }, before);
});

test('invalid source is wholly held, with unknown rather than fabricated meeting counts', () => {
  const doc = fixture();
  doc.rows[3][5] = 'PRIVATE-CANARY';
  const result = adapt(doc);
  assert.equal(result.groups, null);
  assert.equal(result.counts.inputClasses, 12);
  assert.equal(result.counts.heldClasses, 12);
  assert.equal(result.counts.inputMeetings, null);
  assert.equal(result.counts.heldMeetings, null);
  assert.equal(JSON.stringify(result).includes('PRIVATE-CANARY'), false);
  assert.equal(createSyntheticBoardInput('bad json').groups, null);
});

test('invalid preview options hold validated records and preserve reconciled held counts', () => {
  const doc = fixture();
  for (const opts of [{}, { cutoffDate, completeTimetableClassIds: ['unknown'] },
    { cutoffDate, completeTimetableClassIds: [doc.rows[0][4], doc.rows[0][4]] }]) {
    const result = adapt(doc, opts);
    assert.equal(result.groups, null);
    assert.equal(result.counts.heldClasses, 12);
    assert.equal(result.counts.heldMeetings, 36);
  }
  assert.equal(adapt(doc, { cutoffDate: '2026-02-30' }).groups, null);
});

test('unknown status is wholly held rather than echoed into safe candidate records', () => {
  const doc = fixture();
  doc.rows[0][0] = 'TEST-CONTACT-999';
  const result = adapt(doc);
  assert.equal(result.groups, null);
  assert.equal(result.counts.heldClasses, 12);
  assert.equal(result.counts.heldMeetings, 36);
  assert.ok(result.issues.some(issue => issue.code === 'BOARD_SOURCE_STATUS'));
  assert.equal(JSON.stringify(result).includes('TEST-CONTACT-999'), false);
});
