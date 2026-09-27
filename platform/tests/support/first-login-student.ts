import { demoOrg, fixtureId, fixtureUsername, removeFixtureSql, runLocalSql, studentAccountSql } from './local-db';

export { seedPassword } from './local-db';

// Recreates a synthetic first-login student so the first-password and onboarding flow can
// run again on every test run. Each slot gets its own account, so parallel projects never share one.
const demoClass = 'c1000000-0000-4000-8000-000000000001';

export function freshFirstLoginStudent(slot: number) {
  if (!Number.isInteger(slot) || slot < 0 || slot > 49) throw new Error('slot must be 0-49');
  const id = fixtureId('00000000', 900 + slot);
  const username = fixtureUsername('firstlogin', slot);
  const displayName = `First Login ${slot}`;
  runLocalSql(`${removeFixtureSql(id)}
${studentAccountSql(id, username, displayName, true)}
insert into public.class_members(org_id,class_id,student_id) values('${demoOrg}','${demoClass}','${id}') on conflict do nothing;`);
  return { username, displayName, remove: () => runLocalSql(removeFixtureSql(id)) };
}
