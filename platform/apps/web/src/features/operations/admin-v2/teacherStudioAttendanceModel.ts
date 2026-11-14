import type { Row } from '../useOps';

export type AttendanceStatus = 'present' | 'late' | 'absent' | 'excused';
export type MasteryLevel = 'mastered' | 'progressing' | 'needs_support';

export interface ConflictFreeStudent {
  id: string;
  displayName: string;
  username?: string;
  joinedAt: string;
  status: AttendanceStatus;
  mastery?: MasteryLevel;
  comment: string;
  stars?: number; // 1 to 5
}

export interface AttendanceSummary {
  total: number;
  present: number;
  late: number;
  absent: number;
  excused: number;
  attendanceRate: number;
  hasAttendance: boolean;
}

const LATE_TAG = '[Late]';
const EXCUSED_TAG = '[Excused]';
const MASTERY_TAG_REGEX = /\[Mastery:\s*(mastered|progressing|needs_support)\]/i;
const STARS_TAG_REGEX = /\[Stars:\s*([1-5])\]/i;

/**
 * Parses raw stored comment to recover structured status modifier, mastery level, and clean feedback body.
 */
export function parseStoredComment(rawComment: string | null | undefined): {
  statusModifier?: 'late' | 'excused';
  mastery?: MasteryLevel;
  stars?: number;
  cleanComment: string;
} {
  if (!rawComment || typeof rawComment !== 'string') {
    return { cleanComment: '' };
  }

  let text = rawComment.trim();
  let statusModifier: 'late' | 'excused' | undefined;
  let mastery: MasteryLevel | undefined;
  let stars: number | undefined;

  if (text.startsWith(LATE_TAG)) {
    statusModifier = 'late';
    text = text.slice(LATE_TAG.length).trim();
  } else if (text.startsWith(EXCUSED_TAG)) {
    statusModifier = 'excused';
    text = text.slice(EXCUSED_TAG.length).trim();
  }

  const masteryMatch = text.match(MASTERY_TAG_REGEX);
  if (masteryMatch) {
    mastery = masteryMatch[1].toLowerCase() as MasteryLevel;
    text = text.replace(masteryMatch[0], '').trim();
  }

  const starsMatch = text.match(STARS_TAG_REGEX);
  if (starsMatch) {
    stars = Number.parseInt(starsMatch[1], 10);
    text = text.replace(starsMatch[0], '').trim();
  }

  return { statusModifier, mastery, stars, cleanComment: text };
}

/**
 * Serializes status, mastery, and user feedback into a single backend comment string (max 1000 chars).
 */
export function formatStoredComment(
  status: AttendanceStatus,
  cleanComment: string,
  mastery?: MasteryLevel,
  stars?: number,
): string {
  const parts: string[] = [];

  if (status === 'late') {
    parts.push(LATE_TAG);
  } else if (status === 'excused') {
    parts.push(EXCUSED_TAG);
  }

  if (mastery) {
    parts.push(`[Mastery: ${mastery}]`);
  }

  if (stars && Number.isInteger(stars) && stars >= 1 && stars <= 5) {
    parts.push(`[Stars: ${stars}]`);
  }

  const trimmedComment = cleanComment.trim();
  if (trimmedComment) {
    parts.push(trimmedComment);
  }

  return parts.join(' ').trim().slice(0, 1000);
}

/**
 * Builds a deduplicated, conflict-free student roster for a class session.
 * - Excludes pupils who enrolled after session end time (`joined_at > sessionEndsAt`).
 * - Resolves duplicates by student_id cleanly (latest joined_at wins).
 * - Matches display_name and username from profiles.
 * - Initializes attendance status and feedback from existing log rows if present.
 * - Sorts by Thai/English collation on displayName.
 */
export function buildConflictFreeRoster(
  classMembers: readonly Row[],
  profiles: readonly Row[],
  sessionEndsAt: string,
  existingAttendance: readonly Row[] = [],
): ConflictFreeStudent[] {
  const sessionEndTime = sessionEndsAt ? new Date(sessionEndsAt).getTime() : Number.POSITIVE_INFINITY;

  // Filter members who joined before or at session end
  const validMembers = classMembers.filter((m) => {
    if (!m.student_id) return false;
    if (!m.joined_at) return true;
    const joinedTime = new Date(m.joined_at).getTime();
    return Number.isNaN(joinedTime) || joinedTime <= sessionEndTime;
  });

  // Deduplicate by student_id keeping the latest membership record
  const deduplicatedMap = new Map<string, Row>();
  for (const member of validMembers) {
    const existing = deduplicatedMap.get(member.student_id);
    if (!existing) {
      deduplicatedMap.set(member.student_id, member);
    } else {
      const existingTime = existing.joined_at ? new Date(existing.joined_at).getTime() : 0;
      const newTime = member.joined_at ? new Date(member.joined_at).getTime() : 0;
      if (newTime >= existingTime) {
        deduplicatedMap.set(member.student_id, member);
      }
    }
  }

  const attendanceMap = new Map<string, Row>();
  for (const a of existingAttendance) {
    if (a.student_id) {
      attendanceMap.set(a.student_id, a);
    }
  }

  const roster: ConflictFreeStudent[] = [];

  for (const [studentId, member] of deduplicatedMap.entries()) {
    const profile = profiles.find((p) => p.id === studentId);
    const displayName = (profile?.display_name || member.display_name || studentId).trim();
    const username = profile?.username || undefined;
    const attendanceRow = attendanceMap.get(studentId);

    let status: AttendanceStatus = 'present';
    let mastery: MasteryLevel | undefined;
    let stars: number | undefined;
    let cleanComment = '';

    if (attendanceRow) {
      const isPresent = attendanceRow.present === true;
      const parsed = parseStoredComment(attendanceRow.comment);
      cleanComment = parsed.cleanComment;
      mastery = parsed.mastery;
      stars = parsed.stars;

      if (isPresent) {
        status = parsed.statusModifier === 'late' ? 'late' : 'present';
      } else {
        status = parsed.statusModifier === 'excused' ? 'excused' : 'absent';
      }
    }

    roster.push({
      id: studentId,
      displayName,
      username,
      joinedAt: member.joined_at || '',
      status,
      mastery,
      stars,
      comment: cleanComment,
    });
  }

  // Sort alphabetically by displayName using Thai/English aware collation
  return roster.sort((a, b) => a.displayName.localeCompare(b.displayName, ['th', 'en'], { sensitivity: 'base' }));
}

/**
 * Calculates real-time attendance statistics and percentage.
 */
export function calculateAttendanceSummary(
  students: readonly ConflictFreeStudent[],
  guests = 0,
): AttendanceSummary {
  const total = students.length;
  let present = 0;
  let late = 0;
  let absent = 0;
  let excused = 0;

  for (const s of students) {
    switch (s.status) {
      case 'present':
        present++;
        break;
      case 'late':
        late++;
        break;
      case 'absent':
        absent++;
        break;
      case 'excused':
        excused++;
        break;
    }
  }

  const attendingCount = present + late;
  const attendanceRate = total > 0 ? Math.round((attendingCount / total) * 100) : 0;
  const hasAttendance = attendingCount + Math.max(0, guests) > 0;

  return {
    total,
    present,
    late,
    absent,
    excused,
    attendanceRate,
    hasAttendance,
  };
}

/**
 * Serializes students into database attendance rows matching `save_teaching_log` RPC signature:
 * `{ student_id: string, present: boolean, comment: string }[]`
 */
export function serializeAttendanceRows(
  students: readonly ConflictFreeStudent[],
): Array<{ student_id: string; present: boolean; comment: string }> {
  return students.map((s) => ({
    student_id: s.id,
    present: s.status === 'present' || s.status === 'late',
    comment: formatStoredComment(s.status, s.comment, s.mastery, s.stars),
  }));
}
