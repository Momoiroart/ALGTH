import { denseUnassignedBranch, type DenseDayEntry } from '../denseDayModel';

/** A branch scope: empty means every branch. */
export type BranchKeys = readonly string[];
export const toBranchKeys = (value: string | BranchKeys | undefined): BranchKeys =>
  typeof value === 'string' ? (value ? [value] : []) : value ?? [];
export const inBranchScope = (keys: BranchKeys, key: string) => !keys.length || keys.includes(key);

/** `?branches=pinklao,online` <-> ['branch:pinklao', 'branch:online']. Unknown tokens are kept; the board drops branches it does not have. */
export const parseBranchParam = (value: string | null): string[] => [...new Set((value ?? '').split(',')
  .map(token => token.trim().toLowerCase()).filter(Boolean)
  .map(token => token === denseUnassignedBranch ? token : `branch:${token}`))];
export const branchParam = (keys: BranchKeys) => keys.map(key => key.replace(/^branch:/, '')).join(',');

export const ONLINE_BRANCH = 'branch:online';
/** Gap between two physical branches below which the teacher has no time to travel. */
export const TRAVEL_MINUTES = 30;

export interface BranchLink {
  id: string;
  /** overlap: same teacher at the same time; backToBack: next class starts on time and one side is Online; travel: two physical branches too close together. */
  kind: 'overlap' | 'backToBack' | 'travel';
  teacherId: string;
  teacherName: string;
  entries: [DenseDayEntry, DenseDayEntry];
  /** Overlap length for overlap, otherwise the gap between the two classes. */
  minutes: number;
  /** Minutes after midnight where the link sits on the time axis. */
  at: number;
  /** An overlap the school already allowed (teacher_overlap_ok). */
  approved: boolean;
}
export interface CrossBranchTeacher {
  teacherId: string;
  teacherName: string;
  branches: string[];
  entries: DenseDayEntry[];
  links: BranchLink[];
  overlapMinutes: number;
}
export interface BranchCompare { teachers: CrossBranchTeacher[]; links: BranchLink[]; overlaps: number }

/** Teachers who teach in two or more of the shown branches on one day, with the overlaps and tight changes between them. */
export function buildBranchCompare(entries: DenseDayEntry[], selectedDate: string): BranchCompare {
  const midnight = Date.parse(`${selectedDate}T00:00:00+07:00`);
  const minute = (value: string) => (Date.parse(value) - midnight) / 60000;
  const byTeacher = new Map<string, DenseDayEntry[]>();
  for (const entry of entries) {
    if (entry.session.status !== 'scheduled' || !entry.teacherId) continue;
    byTeacher.set(entry.teacherId, [...byTeacher.get(entry.teacherId) ?? [], entry]);
  }
  const teachers: CrossBranchTeacher[] = [];
  for (const [teacherId, own] of byTeacher) {
    const branches = [...new Set(own.map(entry => entry.branchKey))];
    if (branches.length < 2) continue;
    const sorted = [...own].sort((a, b) => minute(a.session.starts_at) - minute(b.session.starts_at) || String(a.session.id).localeCompare(String(b.session.id)));
    const links: BranchLink[] = [];
    for (let i = 0; i < sorted.length; i++) {
      for (let j = i + 1; j < sorted.length; j++) {
        const a = sorted[i], b = sorted[j];
        if (a.branchKey === b.branchKey) continue;
        const aEnd = minute(a.session.ends_at), bStart = minute(b.session.starts_at);
        const from = Math.max(minute(a.session.starts_at), bStart), to = Math.min(aEnd, minute(b.session.ends_at));
        const pair = [a, b].map(entry => String(entry.session.id));
        const id = (kind: string) => `${kind}:${pair.join(':')}`;
        const base = { teacherId, teacherName: a.teacherName, entries: [a, b] as [DenseDayEntry, DenseDayEntry] };
        if (from < to) {
          const approved = !!(a.session.teacher_overlap_ok || b.session.teacher_overlap_ok);
          links.push({ ...base, id: id('overlap'), kind: 'overlap', minutes: to - from, at: (from + to) / 2, approved });
          continue;
        }
        const gap = bStart - aEnd;
        // Only the next class matters for a change of branch; later ones are covered by their own neighbour.
        if (gap < 0 || gap > TRAVEL_MINUTES || sorted.slice(i + 1, j).some(entry => minute(entry.session.starts_at) < bStart)) continue;
        const online = a.branchKey === ONLINE_BRANCH || b.branchKey === ONLINE_BRANCH;
        links.push({ ...base, id: id(online ? 'backToBack' : 'travel'), kind: online ? 'backToBack' : 'travel', minutes: gap, at: (aEnd + bStart) / 2, approved: false });
      }
    }
    teachers.push({ teacherId, teacherName: sorted[0].teacherName, branches, entries: sorted, links,
      overlapMinutes: links.filter(link => link.kind === 'overlap' && !link.approved).reduce((sum, link) => sum + link.minutes, 0) });
  }
  const rank = (teacher: CrossBranchTeacher) => teacher.overlapMinutes ? 0 : teacher.links.some(link => link.kind === 'travel') ? 1 : 2;
  teachers.sort((a, b) => rank(a) - rank(b) || minute(a.entries[0].session.starts_at) - minute(b.entries[0].session.starts_at) || a.teacherName.localeCompare(b.teacherName));
  const links = teachers.flatMap(teacher => teacher.links);
  return { teachers, links, overlaps: links.filter(link => link.kind === 'overlap' && !link.approved).length };
}
