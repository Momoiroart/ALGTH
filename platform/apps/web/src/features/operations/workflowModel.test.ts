import { describe, expect, it } from 'vitest';
import { liveSchool, reportsToWrite, workspaceSessions } from './workflowModel';
import type { OpsData } from './useOps';
describe('workspace snapshot', () => {
  const now = Date.parse('2026-09-28T03:00:00Z');
  const sessions = [{id:'a',class_id:'a',teacher_id:'me',status:'scheduled',starts_at:'2026-09-28T02:00:00Z',ends_at:'2026-09-28T04:00:00Z'},
    {id:'b',class_id:'b',teacher_id:'other',status:'scheduled',starts_at:'2026-09-28T03:00:00Z',ends_at:'2026-09-28T04:00:00Z'},
    {id:'c',class_id:'c',teacher_id:'free',status:'cancelled',starts_at:'2026-09-28T02:00:00Z',ends_at:'2026-09-28T04:00:00Z'},
    {id:'past',class_id:'a',teacher_id:'me',status:'scheduled',starts_at:'2026-09-28T01:00:00Z',ends_at:'2026-09-28T03:00:00Z'}];
  it('counts concurrent classes and distinct students, excluding ended/cancelled sessions and frozen teachers', () => {
    const data = {sessions,class_members:[{class_id:'a',student_id:'s'},{class_id:'b',student_id:'s'},{class_id:'b',student_id:'t'}],profiles:[{id:'me',status:'active'},{id:'other',status:'active'},{id:'free',status:'active'},{id:'frozen',status:'frozen'}],user_roles:['me','other','free','frozen'].map(user_id=>({user_id,role:'teacher'}))} as unknown as OpsData;
    expect(liveSchool(data,now)).toEqual({classes:2,students:2,available:1});
  });
  it('keeps dual-role teacher view scoped and missing reports limited to ended assigned sessions', () => {
    expect(workspaceSessions(sessions,'me',false).map(s=>s.id)).toEqual(['a','past']);
    expect(reportsToWrite(sessions,[],'me',now).map(s=>s.id)).toEqual(['past']);
    expect(reportsToWrite(sessions,[{session_id:'past',author_id:'other'}],'me',now).map(s=>s.id)).toEqual(['past']);
    expect(reportsToWrite(sessions,[{session_id:'past',author_id:'me'}],'me',now)).toEqual([]);
  });
});
