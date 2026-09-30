import { demoOrg, fixtureId, readLocalSql, removeFixtureSql, runLocalSql, seedPassword, studentAccountSql } from './local-db';

// Synthetic large-list fixture, shared by the functional gate and the review pictures.
// runLocalSql/readLocalSql enforce the local demo target and refuse the real-data marker.
// Cleanup always uses this runner/project's exact IDs, never class names or branch labels.
export const browserBranches = ['Samyan', 'Pinklao', 'Ekkamai'] as const;
export const browserTeacherName = 'Class Browser QA Teacher';
export const browserTeacherA = '00000000-0000-4000-8000-000000000002';
export const projectSlot = (name: string) => Math.max(0, ['desktop', 'tablet', 'phone'].indexOf(name));

export function largeClassFixture(project: string, kind: 'gate' | 'review') {
  const slot = projectSlot(project), suffix = 940 + slot;
  const base = kind === 'gate' ? 0xcb100000 : 0xcb200000;
  const teacher = fixtureId((base + 500).toString(16), suffix);
  const pupil = fixtureId((base + 501).toString(16), suffix);
  const label = kind === 'gate' ? 'cb' : 'rv';
  const items = Array.from({ length: 361 }, (_, index) => {
    const branchIndex = Math.floor(index / 120), number = index % 120;
    const branch = index === 360 ? '' : browserBranches[branchIndex];
    const slug = index === 360 ? 'no' : ['sy', 'pk', 'ek'][branchIndex];
    const id = fixtureId((base + index).toString(16), suffix);
    const code = `${label}${slug}${suffix}${String(number).padStart(3, '0')}`;
    const name = index === 360 ? 'Class browser without a branch' : number === 119
      ? `ชั้นเรียนทดลองไทย ${branch}` : number === 118
        ? `Class browser ${branch} with a long course name and a weekly project workshop for learners`
        : `Class browser ${branch} ${String(number).padStart(3, '0')}`;
    return { id, code, name, branch, number,
      status: number % 4 === 2 ? 'paused' : number % 4 === 3 ? 'archived' : 'active',
      teacher: number % 3 === 0 ? teacher : browserTeacherA,
      platform: number % 5 < 3 ? 'algonova' : 'ours',
      pending: index !== 360 && number % 4 === 0,
    };
  });
  const ids = items.map(row => `'${row.id}'`).join(',');
  const cleanup = () => runLocalSql(`
    delete from public.class_lesson_access where class_id in (${ids});
    delete from public.class_courses where class_id in (${ids});
    delete from public.class_members where class_id in (${ids});
    delete from public.classes where id in (${ids});
    ${removeFixtureSql(pupil)}
    delete from auth.refresh_tokens where user_id='${teacher}';
    delete from auth.users where id='${teacher}';`);
  const counts = () => JSON.parse(readLocalSql(`select coalesce(jsonb_object_agg(branch,n),'{}'::jsonb)::text
    from (select branch,count(*)::integer n from public.classes where org_id='${demoOrg}' group by branch) q;`)) as Record<string, number>;
  const create = () => {
    cleanup();
    // One disposable teacher and pupil make real teacher/roster facts visible without touching shared learners.
    runLocalSql(`insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,created_at,updated_at,confirmation_token,recovery_token,email_change_token_new,email_change)
      values('00000000-0000-0000-0000-000000000000','${teacher}','authenticated','authenticated','${label}.teacher.${suffix}@example.test',extensions.crypt('${seedPassword}',extensions.gen_salt('bf')),now(),'{}',now(),now(),'','','','');
      insert into public.profiles(id,org_id,display_name,status) values('${teacher}','${demoOrg}','${browserTeacherName}','active');
      insert into public.user_roles(user_id,org_id,role) values('${teacher}','${demoOrg}','teacher');
      ${studentAccountSql(pupil, `${label}.pupil.${suffix}`, 'Class Browser QA Pupil', false)}
      insert into public.classes(id,org_id,name,teacher_id,code,branch,status,learning_platform,needs_admin_review,weekly_pattern,starts_on,ends_on) values
      ${items.map(row => `('${row.id}','${demoOrg}','${row.name}','${row.teacher}','${row.code}','${row.branch}','${row.status}','${row.platform}',${row.pending},'[{"day":6,"start":"09:00","minutes":90}]','2026-10-01','2026-12-31')`).join(',')};
      insert into public.class_members(org_id,class_id,student_id,joined_at)
      select '${demoOrg}',id,'${pupil}','2026-01-01T00:00:00Z' from public.classes where id in (${ids}) and learning_platform='ours';`);
    return counts();
  };
  const fingerprint = () => readLocalSql(`select md5(string_agg(id::text||':'||status||':'||teacher_id::text||':'||needs_admin_review::text,'|' order by id))
    from public.classes where id in (${ids});`);
  return { items, teacher, pupil, create, cleanup, counts, fingerprint };
}
