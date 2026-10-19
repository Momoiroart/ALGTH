/** Room branches are administrative data, not inferred from class names. */
export const denseCanonicalBranches = ['Samyan', 'Pinklao', 'Ekkamai', 'Online'] as const;
export const denseUnassignedBranch = 'unassigned';
type DataRow = Record<string, any>;

export interface DenseDayInput {
  sessions: DataRow[];
  classes: DataRow[];
  rooms: DataRow[];
  profiles: DataRow[];
  selectedDate: string;
  locale?: 'en' | 'th';
}

export interface DenseDayEntry {
  session: DataRow;
  classId: string;
  className: string;
  classCode: string;
  teacherId: string;
  teacherName: string;
  roomName: string;
  roomColour?: string;
  branchKey: string;
  branchName: string;
  sharedRoom: boolean;
  courseName: string;
  startTime: string;
  endTime: string;
  startsBeforeDay: boolean;
  endsOnLaterDay: boolean;
  searchText: string;
}

export interface DenseBranchGroup {
  key: string;
  name: string;
  entries: DenseDayEntry[];
  sessionCount: number;
  classCount: number;
}

export interface DenseDayFilters {
  branchKey?: string;
  query?: string;
  teacherId?: string;
  status?: string;
}

const text = (value: unknown) => typeof value === 'string' ? value.trim() : '';
const normalize = (value: string) => value.normalize('NFKC').toLocaleLowerCase().replace(/\s+/g, ' ').trim();
const localText = (value: unknown, locale: 'en' | 'th') => typeof value === 'string' ? value.trim()
  : value && typeof value === 'object' ? text((value as DataRow)[locale] ?? (value as DataRow).en) : '';
const bangkokClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
const bangkokTime = (value: string) => bangkokClock.format(new Date(value));

export function denseBranchIdentity(value: unknown): { key: string; name: string } {
  const raw = text(value);
  const name = normalize(raw) === 'eakamai' ? 'Ekkamai' : raw;
  if (!name) return { key: denseUnassignedBranch, name: '' };
  const canonical = denseCanonicalBranches.find((branch) => normalize(branch) === normalize(name));
  return { key: `branch:${normalize(canonical ?? name)}`, name: canonical ?? name };
}

/** Retains all meetings, including concurrent meetings and cancellations. */
export function buildDenseDay(input: DenseDayInput): DenseDayEntry[] {
  const locale = input.locale ?? 'en';
  const classes = new Map(input.classes.map((row) => [row.id, row]));
  const rooms = new Map(input.rooms.map((row) => [row.id, row]));
  const profiles = new Map(input.profiles.map((row) => [row.id, row]));
  const dayStart = new Date(`${input.selectedDate}T00:00:00+07:00`).getTime();
  const dayEnd = dayStart + 24 * 60 * 60 * 1000;
  const seen = new Set<string>();
  return input.sessions.filter((session) => {
    const start = new Date(session.starts_at).getTime();
    const end = new Date(session.ends_at).getTime();
    const id = String(session.id);
    if (!Number.isFinite(dayStart) || !Number.isFinite(start) || !Number.isFinite(end)
      || end <= start || start >= dayEnd || end <= dayStart || seen.has(id)) return false;
    seen.add(id);
    return true;
  })
    .map((session): DenseDayEntry => {
      const classroom = classes.get(session.class_id);
      const room = rooms.get(session.room_id);
      const teacher = profiles.get(session.teacher_id);
      const branch = denseBranchIdentity(room?.branch);
      const classId = text(session.class_id);
      const className = localText(classroom?.name, locale);
      const classCode = text(classroom?.class_code) || text(classroom?.code);
      const teacherName = text(teacher?.display_name);
      const roomName = text(room?.name);
      const courseName = localText(session.course_name ?? classroom?.course_name, locale);
      const startTime = bangkokTime(session.starts_at);
      const endTime = Number.isFinite(new Date(session.ends_at).getTime()) ? bangkokTime(session.ends_at) : '';
      return {
        session, classId, className, classCode, teacherId: text(session.teacher_id), teacherName,
        roomName, branchKey: branch.key, branchName: branch.name,
        sharedRoom: session.room_shared === true || room?.allow_shared === true,
        courseName, startTime, endTime,
        startsBeforeDay: new Date(session.starts_at).getTime() < dayStart,
        endsOnLaterDay: new Date(session.ends_at).getTime() >= dayEnd,
        searchText: normalize([classId, className, classCode, teacherName, roomName, branch.name, courseName, startTime, endTime].join(' ')),
      };
    }).sort((a, b) => new Date(a.session.starts_at).getTime() - new Date(b.session.starts_at).getTime()
      || a.className.localeCompare(b.className, locale) || a.classId.localeCompare(b.classId)
      || String(a.session.id).localeCompare(String(b.session.id)));
}

export function filterDenseDay(entries: DenseDayEntry[], filters: DenseDayFilters): DenseDayEntry[] {
  const words = normalize(filters.query ?? '').split(' ').filter(Boolean);
  return entries.filter((entry) => (!filters.branchKey || entry.branchKey === filters.branchKey)
    && (!filters.teacherId || entry.teacherId === filters.teacherId)
    && (!filters.status || entry.session.status === filters.status)
    && words.every((word) => entry.searchText.includes(word)));
}

export function countDenseClasses(entries: DenseDayEntry[]): number {
  // An unavailable class still has its real class_id. Do not collapse those
  // meetings into one invented "unknown class" record.
  return new Set(entries.map((entry) => entry.classId || `session:${entry.session.id}`)).size;
}

export function groupDenseDay(entries: DenseDayEntry[]): DenseBranchGroup[] {
  const groups = new Map<string, DenseBranchGroup>();
  for (const entry of entries) {
    const group = groups.get(entry.branchKey) ?? {
      key: entry.branchKey, name: entry.branchName, entries: [], sessionCount: 0, classCount: 0,
    };
    group.entries.push(entry);
    groups.set(entry.branchKey, group);
  }
  const rank = (key: string) => {
    const canonical = denseCanonicalBranches.findIndex((name) => denseBranchIdentity(name).key === key);
    return canonical >= 0 ? canonical : key === denseUnassignedBranch ? Number.MAX_SAFE_INTEGER : denseCanonicalBranches.length;
  };
  return [...groups.values()].map((group) => ({ ...group,
    sessionCount: group.entries.length, classCount: countDenseClasses(group.entries),
  })).sort((a, b) => rank(a.key) - rank(b.key) || a.name.localeCompare(b.name));
}

/** Visual shorthand only; full class IDs remain searchable and accessible. */
export function denseShortClassId(id: string): string {
  return id.length <= 16 ? id : `${id.slice(0, 4)}…${id.slice(-8)}`;
}
