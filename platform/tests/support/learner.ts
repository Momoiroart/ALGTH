import { readFileSync } from 'node:fs';
import { demoOrg, fixtureId, fixtureUsername, removeFixtureSql, runLocalSql, studentAccountSql } from './local-db';

// A ready-to-learn student in a class of their own, set up the way a teacher would:
// the published Luau version is assigned, module 1 (Foundations) is open and the rest locked.
// Any earlier copy of this synthetic student and class is removed first, so the test starts fresh;
// call remove() when the test ends so the demo school is left as the seed made it.
const luauCourse = 'd1000000-0000-4000-8000-000000000001';
const luauVersion = 'd1000000-0000-4000-8000-000000000101';
const teacher = '00000000-0000-4000-8000-000000000003';

export function freshLearner(slot: number) {
  if (!Number.isInteger(slot) || slot < 0 || slot > 399) throw new Error('slot must be 0-399');
  const id = fixtureId('00000000', 500 + slot);
  const classId = fixtureId('c1000000', 500 + slot);
  const username = fixtureUsername('learner', slot);
  const displayName = `Learner ${slot}`;
  runLocalSql(`${removeFixtureSql(id, classId)}
${studentAccountSql(id, username, displayName, false)}
insert into public.classes(id,org_id,name,teacher_id) values('${classId}','${demoOrg}','Learner Class ${slot}','${teacher}') on conflict(id) do nothing;
insert into public.class_courses(org_id,class_id,course_id,version_id) values('${demoOrg}','${classId}','${luauCourse}','${luauVersion}') on conflict do nothing;
insert into public.class_members(org_id,class_id,student_id) values('${demoOrg}','${classId}','${id}') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state)
select '${demoOrg}','${classId}',l.course_id,l.id,case when m.slug='luau-module-1' then 'open' else 'locked' end
from public.lessons l join public.modules m on m.id=l.module_id
where l.course_id='${luauCourse}' and m.slug like 'luau-module-%'
on conflict(org_id,class_id,lesson_id) do update set state=excluded.state,open_at=null;`);
  return { id, classId, username, displayName, remove: () => runLocalSql(removeFixtureSql(id, classId)) };
}

// The POSN written-test course (seed 20_learning.sql) and its first lesson, theory2560 page 2 question 1.
export const posnCourse = 'd1000000-0000-4000-8000-000000000003';
export const posnVersion = 'd1000000-0000-4000-8000-000000000103';
export const posnLesson = 'f1300000-0000-4000-8000-000025600001';

/** A seeded POSN lesson's ids by slug, read from supabase/seed/20_learning.sql (the one source of lesson UUIDs). */
export function posnSeeded(slug: string): { lesson: string; unit: string } {
  const seed = readFileSync(new URL('../../supabase/seed/20_learning.sql', import.meta.url), 'utf8');
  const row = seed.split('\n').find(line => line.startsWith('insert into public.lessons') && line.includes(`,'${slug}',`));
  const ids = row?.match(/'[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'/g)?.map(id => id.slice(1, -1)) ?? [];
  if (ids.length < 4) throw new Error(`no seeded POSN lesson ${slug}`);
  return { lesson: ids[0], unit: ids[3] };
}

/** Assigns the POSN course to a fixture class with one lesson (default: 2560 Q1) locked, as a teacher would. Removed with the class. */
export function pinPosn(classId: string, lessonId = posnLesson) {
  runLocalSql(`insert into public.class_courses(org_id,class_id,course_id,version_id) values('${demoOrg}','${classId}','${posnCourse}','${posnVersion}') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state) values('${demoOrg}','${classId}','${posnCourse}','${lessonId}','locked')
on conflict(org_id,class_id,lesson_id) do update set state='locked',open_at=null;`);
}
