import { matchesClass, NO_FILTER, type ClassFilter } from './classFacts';
import type { Row } from './useOps';

export type BrowserStatus = 'all' | 'active' | 'paused' | 'archived' | 'review' | 'declined';
export type BrowserFilter = ClassFilter & { status: BrowserStatus; teacher: string };
export const NO_BROWSER_FILTER: BrowserFilter = { ...NO_FILTER, status: 'all', teacher: '' };
export const CLASS_PAGE_SIZE = 25;
export const CLASS_BRANCHES = ['Samyan', 'Pinklao', 'Ekkamai', 'Online'] as const;
export const NO_BRANCH = '__no_branch__';
export const NO_TEACHER = '__no_teacher__';

export function classStatus(row: Row): Exclude<BrowserStatus, 'all'> {
  return row.declined_at ? 'declined' : row.needs_admin_review ? 'review' : row.status ?? 'active';
}

/** Already-authorized rows only. Search is memory-only, including the teacher's display name. */
export function filterBrowserClasses(classes: readonly Row[], profiles: readonly Row[], filter: BrowserFilter, courseNames: ReadonlyMap<string, string> = new Map()): Row[] {
  const names = new Map(profiles.map(p => [p.id, p.display_name ?? '']));
  return classes.filter(c => {
    if (filter.branch === NO_BRANCH && c.branch) return false;
    if (filter.teacher === NO_TEACHER ? Boolean(c.teacher_id) : filter.teacher && c.teacher_id !== filter.teacher) return false;
    if (filter.status !== 'all' && classStatus(c) !== filter.status) return false;
    return matchesClass({ ...c, name: `${c.name ?? ''} ${names.get(c.teacher_id) ?? ''} ${courseNames.get(c.id) ?? ''}` }, {
      ...filter, branch: filter.branch === NO_BRANCH ? '' : filter.branch,
    });
  }).sort((a, b) => Number(classStatus(b) === 'review') - Number(classStatus(a) === 'review')
    || String(a.code || a.name || '').localeCompare(String(b.code || b.name || ''), 'th', { numeric: true })
    || String(a.id).localeCompare(String(b.id)));
}

/** Counts are independent of search/status. Missing branch metadata remains discoverable. */
export function branchCounts(classes: readonly Row[]): { branch: string; count: number }[] {
  const counts = new Map<string, number>(CLASS_BRANCHES.map(b => [b, 0]));
  for (const row of classes) {
    const branch = row.branch || NO_BRANCH;
    counts.set(branch, (counts.get(branch) ?? 0) + 1);
  }
  return [...counts].map(([branch, count]) => ({ branch, count }));
}

export function classPage(rows: readonly Row[], requested: number) {
  const pages = Math.max(1, Math.ceil(rows.length / CLASS_PAGE_SIZE));
  const page = Math.min(Math.max(1, requested), pages);
  return { page, pages, rows: rows.slice((page - 1) * CLASS_PAGE_SIZE, page * CLASS_PAGE_SIZE) };
}
