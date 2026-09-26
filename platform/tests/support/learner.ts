import { demoOrg, fixtureId, runLocalSql, studentAccountSql } from './local-db';

// A ready-to-learn student in a class of their own, set up the way a teacher would:
// the published Luau version is assigned, module 1 (Foundations) is open and the rest locked.
// Any earlier learning by this synthetic student is removed, so the test starts fresh.
const luauCourse = 'd1000000-0000-4000-8000-000000000001';
const luauVersion = 'd1000000-0000-4000-8000-000000000101';
const teacher = '00000000-0000-4000-8000-000000000003';

export function freshLearner(slot: number) {
  if (!Number.isInteger(slot) || slot < 0 || slot > 49) throw new Error('slot must be 0-49');
  const id = fixtureId('00000000', 950 + slot);
  const classId = fixtureId('c1000000', 950 + slot);
  const username = `demo.learner.${slot}`;
  const displayName = `Learner ${slot}`;
  const learning = ['world_placements', 'inventory', 'student_achievements', 'xp_ledger', 'activity_events', 'notebook_entries', 'code_snapshots', 'predictions', 'lesson_progress'];
  runLocalSql(`${studentAccountSql(id, username, displayName, false)}
${learning.map(table => `delete from public.${table} where student_id='${id}';`).join('\n')}
insert into public.classes(id,org_id,name,teacher_id) values('${classId}','${demoOrg}','Learner Class ${slot}','${teacher}') on conflict(id) do nothing;
insert into public.class_courses(org_id,class_id,course_id,version_id) values('${demoOrg}','${classId}','${luauCourse}','${luauVersion}') on conflict do nothing;
insert into public.class_members(org_id,class_id,student_id) values('${demoOrg}','${classId}','${id}') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state)
select '${demoOrg}','${classId}',l.course_id,l.id,case when m.slug='luau-module-1' then 'open' else 'locked' end
from public.lessons l join public.modules m on m.id=l.module_id
where l.course_id='${luauCourse}' and m.slug like 'luau-module-%'
on conflict(org_id,class_id,lesson_id) do update set state=excluded.state,open_at=null;`);
  return { username, displayName };
}
