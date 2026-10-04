import { describe, expect, it } from 'vitest';
import { branchCounts, CLASS_PAGE_SIZE, classPage, classStatus, filterBrowserClasses, NO_BRANCH, NO_TEACHER, NO_BROWSER_FILTER } from './classBrowserModel';

const classes = ['Samyan', 'Pinklao', 'Ekkamai'].flatMap((branch, b) => Array.from({ length: 120 }, (_, i) => ({
  id: `${b}-${i}`, branch, code: `${branch.toLowerCase()}-${i + 1}`, name: `Synthetic ${i + 1}`, teacher_id: i % 2 ? 't1' : 't2',
  status: i % 7 ? 'active' : 'paused', needs_admin_review: i === 119, learning_platform: i % 2 ? 'ours' : 'algonova',
})));
const profiles = [{ id: 't1', display_name: 'Demo Teacher' }, { id: 't2', display_name: 'ครูทดลอง' }];

describe('branch class browser at hundreds-class volume', () => {
  it('finds unassigned classes within branch, status and text filters without treating a missing profile as unassigned', () => {
    const rows = [
      { id: 'a', name: 'Intro', branch: 'Samyan', status: 'active', teacher_id: null },
      { id: 'b', name: 'Intro', branch: 'Pinklao', status: 'active', teacher_id: null },
      { id: 'c', name: 'Intro', branch: 'Samyan', status: 'paused' },
      { id: 'd', name: 'Intro', branch: 'Samyan', status: 'active', teacher_id: 'missing-profile' },
    ];
    expect(filterBrowserClasses(rows, [], {...NO_BROWSER_FILTER, teacher: NO_TEACHER}).map(c=>c.id)).toEqual(['a','b','c']);
    expect(filterBrowserClasses(rows, [], {...NO_BROWSER_FILTER, teacher: NO_TEACHER, branch: 'Samyan', status: 'active', query: 'Intro'}).map(c=>c.id)).toEqual(['a']);
    expect(filterBrowserClasses(rows, [], {...NO_BROWSER_FILTER, teacher: 'missing-profile'}).map(c=>c.id)).toEqual(['d']);
    expect(filterBrowserClasses(rows, [], NO_BROWSER_FILTER)).toHaveLength(4);
  });
  it('finds only the selected branch, teacher and status while searching in memory', () => {
    const rows = filterBrowserClasses(classes, profiles, { ...NO_BROWSER_FILTER, branch: 'Samyan', query: 'teacher', teacher: 't1', status: 'active' });
    expect(rows.length).toBeGreaterThan(40);
    expect(rows.every(c => c.branch === 'Samyan' && c.teacher_id === 't1' && classStatus(c) === 'active')).toBe(true);
    expect(filterBrowserClasses(classes, profiles, { ...NO_BROWSER_FILTER, query: 'ครูทดลอง ekkamai' })).toHaveLength(60);
  });
  it('sorts pending review first then naturally by code, deterministically by ID on ties', () => {
    const rows = filterBrowserClasses(classes, profiles, { ...NO_BROWSER_FILTER, branch: 'Samyan' });
    expect(rows[0].id).toBe('0-119');
    expect(rows.slice(1, 4).map(c => c.code)).toEqual(['samyan-1', 'samyan-2', 'samyan-3']);
    expect(filterBrowserClasses([{ id: 'b', name: 'Same' }, { id: 'a', name: 'Same' }], [], NO_BROWSER_FILTER).map(c => c.id)).toEqual(['a', 'b']);
  });
  it('bounds rendering, resets externally on filters and clamps stale pages for count changes', () => {
    const rows = filterBrowserClasses(classes, profiles, { ...NO_BROWSER_FILTER, branch: 'Pinklao' });
    expect(classPage(rows, 1).rows).toHaveLength(CLASS_PAGE_SIZE);
    const last = classPage(rows, 99);
    expect(last.page).toBe(5); expect(last.pages).toBe(5); expect(last.rows).toHaveLength(20);
    expect(classPage(rows.slice(0, 27), last.page)).toMatchObject({ page: 2, pages: 2 });
    expect(classPage(rows.slice(0, 27), last.page - 1)).toMatchObject({ page: 2 });
    expect(classPage([], 9)).toEqual({ page: 1, pages: 1, rows: [] });
  });
  it('counts full branches, includes zero-count canonical branches and finds missing metadata', () => {
    const all = [...classes, { id: 'missing', branch: null }];
    expect(branchCounts(all)).toEqual([
      { branch: 'Samyan', count: 120 }, { branch: 'Pinklao', count: 120 }, { branch: 'Ekkamai', count: 120 },
      { branch: 'Online', count: 0 }, { branch: NO_BRANCH, count: 1 },
    ]);
    expect(filterBrowserClasses(all, [], { ...NO_BROWSER_FILTER, branch: NO_BRANCH }).map(c => c.id)).toEqual(['missing']);
  });
  it('keeps declined classes separate from reviews, normalizes missing platform, and handles empty filters', () => {
    expect(classStatus({ status: 'paused', needs_admin_review: true, declined_at: '2026-10-01' })).toBe('declined');
    expect(filterBrowserClasses([{ id: 'old', name: 'Legacy' }], [], { ...NO_BROWSER_FILTER, platform: 'ours' })).toHaveLength(1);
    expect(filterBrowserClasses(classes, profiles, { ...NO_BROWSER_FILTER, status: 'review' })).toHaveLength(3);
    expect(filterBrowserClasses(classes, profiles, { ...NO_BROWSER_FILTER, query: 'not-a-class' })).toEqual([]);
  });
});
