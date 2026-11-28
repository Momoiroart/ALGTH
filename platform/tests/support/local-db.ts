import { execFileSync } from 'node:child_process';
import { assertDemoTarget } from '../../scripts/demo-target.mjs';

// LOCAL DEVELOPMENT ONLY. Runs SQL as the database owner inside the local Docker Supabase
// container, for browser-test fixtures. It can never reach the hosted project, and it refuses a
// database with the real-data marker or a container that is not the demo stack's (DATA_RULES rule 9).
const container = 'supabase_db_algorithmics-thailand';

export const seedPassword = 'LocalDemo!2026';
export const demoOrg = '11111111-1111-4111-8111-111111111111';

/**
 * Each test runner (its PW_PORT) gets its own fixture accounts, so two runs sharing the local
 * database (e.g. Claude and GPT at the same time) never reset each other's practice students.
 */
// The whole port, not port % 1000: 4175 and 5175 used to collide as "175" (found by GPT, 28 Sep).
export const runner = Number(process.env.PW_PORT || 5176);
/** A deterministic UUID in this runner's test-fixture range (`suffix` 900-999). */
export const fixtureId = (prefix: string, suffix: number) => `${prefix}-0000-4000-8000-${String(runner * 1000 + suffix).padStart(12, '0')}`;
export const fixtureUsername = (kind: string, slot: number) => `demo.${kind}.${runner}.${slot}`;

export function runLocalSql(sql: string) {
  assertDemoTarget({ container, database: 'postgres' });
  const env = { ...process.env };
  if (process.platform === 'win32') env.PATH = `C:\\Program Files\\Docker\\Docker\\resources\\bin;${env.PATH ?? ''}`;
  execFileSync('docker', ['exec', '-i', container, 'psql', '-U', 'postgres', '-d', 'postgres', '-q', '-v', 'ON_ERROR_STOP=1'], { input: `begin;\n${sql}\ncommit;`, env, stdio: ['pipe', 'ignore', 'pipe'] });
}

/** Reads one value (first column of the first row, as text) from the local database. Test assertions only. */
export function readLocalSql(sql: string) {
  assertDemoTarget({ container, database: 'postgres' });
  const env = { ...process.env };
  if (process.platform === 'win32') env.PATH = `C:\\Program Files\\Docker\\Docker\\resources\\bin;${env.PATH ?? ''}`;
  return execFileSync('docker', ['exec', '-i', container, 'psql', '-U', 'postgres', '-d', 'postgres', '-At', '-v', 'ON_ERROR_STOP=1'], { input: sql, env, encoding: 'utf8' }).trim().split('\n')[0] ?? '';
}

/** Creates or resets a synthetic student account in the demo organization. */
export function studentAccountSql(id: string, username: string, displayName: string, firstLogin: boolean) {
  const email = `${username}@students.algorithmics.invalid`;
  return `
insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,recovery_token,email_change_token_new,email_change)
values('00000000-0000-0000-0000-000000000000','${id}','authenticated','authenticated','${email}',extensions.crypt('${seedPassword}',extensions.gen_salt('bf')),now(),'{"provider":"email","providers":["email"]}',jsonb_build_object('display_name','${displayName}'),now(),now(),'','','','')
on conflict(id) do update set encrypted_password=excluded.encrypted_password,updated_at=now();
insert into auth.identities(id,user_id,identity_data,provider,provider_id,last_sign_in_at,created_at,updated_at)
values('${id}','${id}',jsonb_build_object('sub','${id}','email','${email}','email_verified',true),'email','${id}',now(),now(),now()) on conflict(provider_id,provider) do nothing;
delete from auth.refresh_tokens where user_id='${id}';
delete from auth.sessions where user_id='${id}';
insert into public.profiles(id,org_id,display_name,status) values('${id}','${demoOrg}','${displayName}','active') on conflict(id) do update set status='active';
insert into public.user_roles(user_id,org_id,role) values('${id}','${demoOrg}','student') on conflict do nothing;
insert into public.student_profiles(user_id,org_id,username,must_change_password,onboarding_complete,world_name)
values('${id}','${demoOrg}','${username}',${firstLogin},${!firstLogin},'${firstLogin ? '' : 'Lantern Garden'}')
on conflict(user_id) do update set must_change_password=excluded.must_change_password,onboarding_complete=excluded.onboarding_complete,world_name=excluded.world_name,avatar='{}';`;
}

const learnerTables = ['world_placements', 'inventory', 'student_achievements', 'xp_ledger', 'activity_events', 'notebook_entries', 'code_snapshots', 'predictions', 'lesson_progress', 'teacher_notes'];

/**
 * Removes a synthetic student (and optionally their fixture class) completely, so the seeded
 * demo school is left exactly as the seed created it. Deleting the auth user cascades to the
 * profile, roles, student profile, memberships, guardian links and invites.
 */
export function removeFixtureSql(studentId: string, classId?: string) {
  return `${learnerTables.map(table => `delete from public.${table} where student_id='${studentId}';`).join('\n')}
${classId ? `delete from public.class_lesson_access where class_id='${classId}';\ndelete from public.classes where id='${classId}';` : ''}
delete from auth.refresh_tokens where user_id='${studentId}';
delete from auth.users where id='${studentId}';`;
}

/** Clears learning written by a browser test for a seeded student (the seed itself has none). */
export function clearLearningSql(studentId: string) {
  return learnerTables.map(table => `delete from public.${table} where student_id='${studentId}';`).join('\n');
}
