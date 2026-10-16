import { describe, expect, it } from 'vitest';
import { parentPasswordRows, parentPasswordIdentity } from './parentPasswordRows';
import type { OpsData } from './useOps';
const rows = (role = 'parent', org = 'school', status = 'active', extra: object[] = []) => ({
  profiles: [{id: 'parent', org_id: org, status}], user_roles: [{user_id: 'parent', org_id: org, role}, ...extra],
}) as unknown as OpsData;
describe('parent replacement card visibility', () => {
  it('includes same-school active and paused parents', () => {
    for (const status of ['active', 'frozen']) expect(parentPasswordRows(rows('parent', 'school', status), 'admin', 'school')).toHaveLength(1);
  });
  it('excludes self, absent actor, other schools, no-login profiles and mixed roles', () => {
    expect(parentPasswordRows(rows(), 'parent', 'school')).toEqual([]);
    expect(parentPasswordRows(rows(), undefined, 'school')).toEqual([]);
    expect(parentPasswordRows(rows(), 'admin', 'other')).toEqual([]);
    expect(parentPasswordRows(rows('parent', 'school', 'roster_only'), 'admin', 'school')).toEqual([]);
    for (const role of ['teacher', 'student', 'admin']) expect(parentPasswordRows(rows('parent', 'school', 'active', [{user_id:'parent',org_id:'other',role}]), 'admin', 'school')).toEqual([]);
  });
});

it('identifies parents only by verified same-school children and their class labels', () => {
  const data = {profiles:[{id:'child',org_id:'school',display_name:'Mali'}], class_members:[{student_id:'child',class_id:'class',org_id:'school'}], classes:[{id:'class',org_id:'school',code:'PY01'}]} as unknown as OpsData;
  const link = {guardian_id:'parent',student_id:'child',org_id:'school',verified_at:'2026-10-16'};
  expect(parentPasswordIdentity(data,[link],'parent','school')).toBe('Mali (PY01)');
  for (const bad of [{...link,verified_at:null},{...link,org_id:'other'},{...link,student_id:'missing'},{...link,guardian_id:'other'}]) expect(parentPasswordIdentity(data,[bad],'parent','school')).toBeNull();
});
