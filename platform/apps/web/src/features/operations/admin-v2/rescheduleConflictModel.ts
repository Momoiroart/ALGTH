import type { Row } from '../useOps';

export type ConflictType = 'room' | 'teacher' | 'travel' | 'student';

export interface RescheduleConflict {
  type: ConflictType;
  severity: 'blocking' | 'warning';
  titleEn: string;
  titleTh: string;
  detailEn: string;
  detailTh: string;
  conflictingSessionId?: string;
  conflictingClassName?: string;
  entityId?: string;
  entityName?: string;
}

export interface ProposedRescheduleSlot {
  startsAt: string;
  endsAt: string;
  roomId?: string;
  teacherId?: string;
}

export interface RescheduleConflictResult {
  hasConflict: boolean;
  hasBlockingConflict: boolean;
  conflicts: RescheduleConflict[];
}

export interface RescheduleSlotSuggestion {
  startsAt: string;
  endsAt: string;
  roomId?: string;
  roomName?: string;
  teacherId?: string;
  teacherName?: string;
  labelEn: string;
  labelTh: string;
}

const DEFAULT_TRAVEL_MINUTES = 30;

function isTimeOverlap(startA: number, endA: number, startB: number, endB: number): boolean {
  return Math.max(startA, startB) < Math.min(endA, endB);
}

/**
 * Checks for room, teacher, travel-buffer, and student conflicts when rescheduling a session.
 */
export function checkRescheduleConflicts(
  targetSession: Row,
  proposed: ProposedRescheduleSlot,
  allSessions: readonly Row[],
  allClasses: readonly Row[],
  allRooms: readonly Row[] = [],
  allClassMembers: readonly Row[] = [],
  allProfiles: readonly Row[] = [],
  travelMinutes = DEFAULT_TRAVEL_MINUTES,
): RescheduleConflictResult {
  const proposedStart = new Date(proposed.startsAt).getTime();
  const proposedEnd = new Date(proposed.endsAt).getTime();

  if (Number.isNaN(proposedStart) || Number.isNaN(proposedEnd) || proposedStart >= proposedEnd) {
    return {
      hasConflict: true,
      hasBlockingConflict: true,
      conflicts: [
        {
          type: 'room',
          severity: 'blocking',
          titleEn: 'Invalid time range',
          titleTh: 'ช่วงเวลาไม่ถูกต้อง',
          detailEn: 'End time must be after start time.',
          detailTh: 'เวลาสิ้นสุดต้องอยู่หลังเวลาเริ่มต้น',
        },
      ],
    };
  }

  const conflicts: RescheduleConflict[] = [];

  const classMap = new Map(allClasses.map((c) => [c.id, c]));
  const roomMap = new Map(allRooms.map((r) => [r.id, r]));
  const profileMap = new Map(allProfiles.map((p) => [p.id, p]));

  const targetClass = classMap.get(targetSession.class_id);
  const targetBranch = (targetClass?.branch || '').toLowerCase();

  const teacherId = proposed.teacherId || targetSession.teacher_id;
  const roomId = proposed.roomId !== undefined ? proposed.roomId : targetSession.room_id;

  const teacherName = profileMap.get(teacherId)?.display_name || teacherId || 'Teacher';
  const roomName = roomMap.get(roomId)?.name || roomId || 'Room';

  // 1. Room Conflict Check
  if (roomId) {
    for (const session of allSessions) {
      if (session.id === targetSession.id || session.status === 'cancelled') continue;
      if (session.room_id !== roomId) continue;

      const otherStart = new Date(session.starts_at).getTime();
      const otherEnd = new Date(session.ends_at).getTime();

      if (isTimeOverlap(proposedStart, proposedEnd, otherStart, otherEnd)) {
        const otherClass = classMap.get(session.class_id);
        const otherClassName = otherClass?.name || session.class_id || 'Another Class';

        conflicts.push({
          type: 'room',
          severity: 'blocking',
          titleEn: `Room Conflict: ${roomName}`,
          titleTh: `ห้องเรียนซ้ำซ้อน: ${roomName}`,
          detailEn: `Room "${roomName}" is already occupied by "${otherClassName}" (${session.starts_at.slice(11, 16)} - ${session.ends_at.slice(11, 16)}).`,
          detailTh: `ห้อง "${roomName}" ถูกใช้งานโดย "${otherClassName}" (${session.starts_at.slice(11, 16)} - ${session.ends_at.slice(11, 16)})`,
          conflictingSessionId: session.id,
          conflictingClassName: otherClassName,
          entityId: roomId,
          entityName: roomName,
        });
        break; // One room collision is sufficient
      }
    }
  }

  // 2. Teacher Conflict & Travel Time Check
  if (teacherId) {
    for (const session of allSessions) {
      if (session.id === targetSession.id || session.status === 'cancelled') continue;
      if (session.teacher_id !== teacherId) continue;

      const otherStart = new Date(session.starts_at).getTime();
      const otherEnd = new Date(session.ends_at).getTime();
      const otherClass = classMap.get(session.class_id);
      const otherClassName = otherClass?.name || 'Another Class';
      const otherBranch = (otherClass?.branch || '').toLowerCase();

      // Direct time overlap
      if (isTimeOverlap(proposedStart, proposedEnd, otherStart, otherEnd)) {
        conflicts.push({
          type: 'teacher',
          severity: 'blocking',
          titleEn: `Teacher Overlap: ${teacherName}`,
          titleTh: `ครูผู้สอนซ้ำซ้อน: ${teacherName}`,
          detailEn: `${teacherName} is already assigned to "${otherClassName}" at this time.`,
          detailTh: `${teacherName} มีตารางสอนวิชา "${otherClassName}" ในช่วงเวลานี้แล้ว`,
          conflictingSessionId: session.id,
          conflictingClassName: otherClassName,
          entityId: teacherId,
          entityName: teacherName,
        });
        continue;
      }

      // Physical branch travel buffer check
      const isDifferentPhysicalBranch =
        targetBranch &&
        otherBranch &&
        targetBranch !== otherBranch &&
        targetBranch !== 'online' &&
        otherBranch !== 'online';

      if (isDifferentPhysicalBranch) {
        const gapBefore = (proposedStart - otherEnd) / 60000;
        const gapAfter = (otherStart - proposedEnd) / 60000;

        if ((gapBefore >= 0 && gapBefore < travelMinutes) || (gapAfter >= 0 && gapAfter < travelMinutes)) {
          const gap = gapBefore >= 0 ? gapBefore : gapAfter;
          conflicts.push({
            type: 'travel',
            severity: 'warning',
            titleEn: `Insufficient Travel Time: ${teacherName}`,
            titleTh: `เวลาเดินทางไม่เพียงพอ: ${teacherName}`,
            detailEn: `Teacher has only ${Math.round(gap)}m to travel between "${otherBranch}" and "${targetBranch}" (minimum ${travelMinutes}m recommended).`,
            detailTh: `ครูมีเวลาเดินทางระหว่างสาขา "${otherBranch}" และ "${targetBranch}" เพียง ${Math.round(gap)} นาที (ควรมีอย่างน้อย ${travelMinutes} นาที)`,
            conflictingSessionId: session.id,
            conflictingClassName: otherClassName,
            entityId: teacherId,
            entityName: teacherName,
          });
        }
      }
    }
  }

  // 3. Student Overlap Check
  const classStudents = allClassMembers
    .filter((m) => m.class_id === targetSession.class_id)
    .map((m) => m.student_id);

  if (classStudents.length > 0) {
    const studentSet = new Set(classStudents);

    // Find other classes attended by these students
    const otherClassIds = new Set(
      allClassMembers
        .filter((m) => m.class_id !== targetSession.class_id && studentSet.has(m.student_id))
        .map((m) => m.class_id),
    );

    for (const session of allSessions) {
      if (session.id === targetSession.id || session.status === 'cancelled') continue;
      if (!otherClassIds.has(session.class_id)) continue;

      const otherStart = new Date(session.starts_at).getTime();
      const otherEnd = new Date(session.ends_at).getTime();

      if (isTimeOverlap(proposedStart, proposedEnd, otherStart, otherEnd)) {
        const otherClass = classMap.get(session.class_id);
        const otherClassName = otherClass?.name || 'Concurrent Class';

        // Find which students overlap
        const collidingStudents = allClassMembers
          .filter((m) => m.class_id === session.class_id && studentSet.has(m.student_id))
          .map((m) => profileMap.get(m.student_id)?.display_name || m.student_id);

        conflicts.push({
          type: 'student',
          severity: 'warning',
          titleEn: `Student Schedule Conflict (${collidingStudents.length} student${collidingStudents.length > 1 ? 's' : ''})`,
          titleTh: `นักเรียนมีตารางเรียนชนกัน (${collidingStudents.length} คน)`,
          detailEn: `${collidingStudents.slice(0, 3).join(', ')}${collidingStudents.length > 3 ? '...' : ''} enrolled in "${otherClassName}" during this slot.`,
          detailTh: `${collidingStudents.slice(0, 3).join(', ')}${collidingStudents.length > 3 ? '...' : ''} ลงเรียนวิชา "${otherClassName}" ในช่วงเวลาเดียวกัน`,
          conflictingSessionId: session.id,
          conflictingClassName: otherClassName,
        });
        break; // Single summary is cleaner than multiple rows
      }
    }
  }

  const hasBlockingConflict = conflicts.some((c) => c.severity === 'blocking');

  return {
    hasConflict: conflicts.length > 0,
    hasBlockingConflict,
    conflicts,
  };
}

/**
 * Searches for conflict-free candidate alternative slots when a proposed reschedule hits a conflict.
 */
export function suggestAlternativeSlots(
  targetSession: Row,
  proposed: ProposedRescheduleSlot,
  allSessions: readonly Row[],
  allClasses: readonly Row[],
  allRooms: readonly Row[] = [],
  allClassMembers: readonly Row[] = [],
  allProfiles: readonly Row[] = [],
  maxSuggestions = 3,
): RescheduleSlotSuggestion[] {
  const suggestions: RescheduleSlotSuggestion[] = [];
  const durationMs =
    new Date(proposed.endsAt).getTime() - new Date(proposed.startsAt).getTime();

  if (durationMs <= 0) return [];

  const baseDate = new Date(proposed.startsAt);
  const roomId = proposed.roomId !== undefined ? proposed.roomId : targetSession.room_id;
  const teacherId = proposed.teacherId || targetSession.teacher_id;

  const roomMap = new Map(allRooms.map((r) => [r.id, r]));
  const profileMap = new Map(allProfiles.map((p) => [p.id, p]));

  const roomName = roomMap.get(roomId)?.name || roomId;
  const teacherName = profileMap.get(teacherId)?.display_name || teacherId;

  // Candidate offsets to test:
  // 1. Same day + durationMs (e.g. next period)
  // 2. Next day same time (+24h)
  // 3. Next day + durationMs (+24h + duration)
  // 4. Same day next week (+7 days)
  const candidateOffsets: { offsetMs: number; labelEn: string; labelTh: string }[] = [
    {
      offsetMs: durationMs,
      labelEn: 'Later same day',
      labelTh: 'ช่วงเวลาถัดไปในวันเดียวกัน',
    },
    {
      offsetMs: 24 * 60 * 60 * 1000,
      labelEn: 'Tomorrow at same time',
      labelTh: 'วันพรุ่งนี้ในเวลาเดิม',
    },
    {
      offsetMs: 24 * 60 * 60 * 1000 + durationMs,
      labelEn: 'Tomorrow next slot',
      labelTh: 'วันพรุ่งนี้ช่วงเวลาถัดไป',
    },
    {
      offsetMs: 7 * 24 * 60 * 60 * 1000,
      labelEn: 'Next week same day & time',
      labelTh: 'สัปดาห์ถัดไปวันและเวลาเดิม',
    },
  ];

  for (const candidate of candidateOffsets) {
    if (suggestions.length >= maxSuggestions) break;

    const candStart = new Date(baseDate.getTime() + candidate.offsetMs);
    const candEnd = new Date(candStart.getTime() + durationMs);

    // Operating hours check: 08:00 to 20:00 Bangkok local time
    const startHour = candStart.getUTCHours() + 7; // Bangkok is UTC+7
    if (startHour < 8 || startHour >= 20) continue;

    const candSlot: ProposedRescheduleSlot = {
      startsAt: candStart.toISOString(),
      endsAt: candEnd.toISOString(),
      roomId,
      teacherId,
    };

    const conflictResult = checkRescheduleConflicts(
      targetSession,
      candSlot,
      allSessions,
      allClasses,
      allRooms,
      allClassMembers,
      allProfiles,
    );

    if (!conflictResult.hasBlockingConflict) {
      suggestions.push({
        startsAt: candSlot.startsAt,
        endsAt: candSlot.endsAt,
        roomId,
        roomName,
        teacherId,
        teacherName,
        labelEn: candidate.labelEn,
        labelTh: candidate.labelTh,
      });
    }
  }

  // Also check if an alternative room in the same branch is free at the proposed time
  if (suggestions.length < maxSuggestions && roomId) {
    const currentRoom = roomMap.get(roomId);
    const branch = currentRoom?.branch;

    if (branch) {
      const alternativeRooms = allRooms.filter(
        (r) => r.id !== roomId && r.branch === branch,
      );

      for (const altRoom of alternativeRooms) {
        if (suggestions.length >= maxSuggestions) break;

        const candSlot: ProposedRescheduleSlot = {
          startsAt: proposed.startsAt,
          endsAt: proposed.endsAt,
          roomId: altRoom.id,
          teacherId,
        };

        const conflictResult = checkRescheduleConflicts(
          targetSession,
          candSlot,
          allSessions,
          allClasses,
          allRooms,
          allClassMembers,
          allProfiles,
        );

        if (!conflictResult.hasBlockingConflict) {
          suggestions.push({
            startsAt: candSlot.startsAt,
            endsAt: candSlot.endsAt,
            roomId: altRoom.id,
            roomName: altRoom.name,
            teacherId,
            teacherName,
            labelEn: `Move to ${altRoom.name} (Same branch & time)`,
            labelTh: `เปลี่ยนเป็นห้อง ${altRoom.name} (สาขาและเวลาเดิม)`,
          });
        }
      }
    }
  }

  return suggestions;
}
