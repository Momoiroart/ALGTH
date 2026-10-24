import { createHash } from 'node:crypto';
import { mapSyntheticClassDb, previewSyntheticClassDbArchive } from './classdb-mapping.mjs';

// Session IDs hash only class code, round and date; no person or place text.
const id = (kind, value) => `SYN-${kind}-${createHash('sha256').update(value).digest('hex')}`;

/** Offline candidates, not operational sessions or a complete availability snapshot. */
export function createSyntheticBoardInput(json, options = {}) {
  const mapped = mapSyntheticClassDb(json, options);
  const preview = previewSyntheticClassDbArchive(json, options);
  const result = {
    mode: 'synthetic-only', archiveCutoff: preview.archiveCutoff,
    candidateBasis: preview.candidateBasis, completenessBasis: preview.completenessBasis,
    endDateComparison: preview.endDateComparison,
    issues: [...preview.issues],
    // No session-level status or complete board-read evidence exists in ClassDB.
    periodOptions: { unavailable: true },
    availability: 'unknown', operationalSessionStatus: 'unavailable',
    groups: null,
    counts: { inputClasses: mapped.inputRows, inputMeetings: mapped.publishable ? mapped.sessionCount : null,
      heldClasses: mapped.inputRows, heldMeetings: mapped.publishable ? mapped.sessionCount : null },
  };
  if (!mapped.publishable || !preview.groups) return result;
  if (mapped.records.some(row => !['Active', 'Finished', 'Archived'].includes(row.status))) {
    result.issues.push({ code: 'BOARD_SOURCE_STATUS' });
    return result;
  }
  // Plain ordinals over sorted keys (stable under row order); a hash of a name could be reversed by guessing.
  const ordinals = (kind, keys) => new Map([...new Set(keys)].sort().map((key, index) => {
    const n = String(index + 1).padStart(3, '0');
    return [key, { id: `SYN-${kind.toUpperCase()}-${n}`, label: `Synthetic ${kind} ${n}` }];
  }));
  const roomKey = row => JSON.stringify([row.branchLabel, row.roomCode]);
  const teachers = ordinals('Teacher', mapped.records.map(row => row.teacherLabel));
  const roomIds = ordinals('Room', mapped.records.map(roomKey));
  const branches = ordinals('Branch', mapped.records.map(row => row.branchLabel));
  const byCode = new Map(mapped.records.map(row => [row.classCode, row]));
  result.groups = Object.fromEntries(Object.entries(preview.groups).map(([name, group]) => {
    const classes = [], sessions = [], rooms = new Map(), profiles = new Map();
    for (const code of group.classIds) {
      const row = byCode.get(code);
      const teacher = teachers.get(row.teacherLabel), room = roomIds.get(roomKey(row));
      const teacherId = teacher.id, roomId = room.id;
      // Global ordinals stay consistent across candidate groups without exposing source text.
      profiles.set(teacherId, { id: teacherId, display_name: teacher.label });
      rooms.set(roomId, { id: roomId, name: room.label, branch: branches.get(row.branchLabel).label });
      classes.push({ id: code, code, sourceStatus: row.status });
      for (const meeting of row.sessions) sessions.push({
        id: id('SESSION', JSON.stringify([code, row.round, meeting.number, meeting.date])),
        class_id: code, teacher_id: teacherId, room_id: roomId,
        starts_at: `${meeting.date}T${meeting.start}:00+07:00`,
        ends_at: `${meeting.date}T${meeting.end}:00+07:00`,
        sourceStatus: row.status,
      });
    }
    const sort = rows => rows.sort((a, b) => a.id.localeCompare(b.id));
    return [name, { classCount: classes.length, meetingCount: sessions.length,
      input: { classes: sort(classes), sessions: sort(sessions), rooms: sort([...rooms.values()]), profiles: sort([...profiles.values()]) } }];
  }));
  result.counts.heldClasses = result.groups.needsReview.classCount;
  result.counts.heldMeetings = result.groups.needsReview.meetingCount;
  return result;
}
