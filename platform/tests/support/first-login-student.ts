import { execFileSync } from 'node:child_process';

// LOCAL DEVELOPMENT ONLY. Recreates a synthetic first-login student in the local Docker
// database so the first-password and onboarding flow can run again on every test run.
// Each slot gets its own account, so parallel Playwright projects never share one.
const container = 'supabase_db_algorithmics-thailand';
const org = '11111111-1111-4111-8111-111111111111';
const demoClass = 'c1000000-0000-4000-8000-000000000001';

export const seedPassword = 'LocalDemo!2026';

export function freshFirstLoginStudent(slot: number) {
  if (!Number.isInteger(slot) || slot < 0 || slot > 99) throw new Error('slot must be 0-99');
  const id = `00000000-0000-4000-8000-${String(900 + slot).padStart(12, '0')}`;
  const username = `demo.firstlogin.${slot}`;
  const displayName = `First Login ${slot}`;
  const email = `${username}@students.algorithmics.invalid`;
  const sql = `
begin;
insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,recovery_token,email_change_token_new,email_change)
values('00000000-0000-0000-0000-000000000000','${id}','authenticated','authenticated','${email}',extensions.crypt('${seedPassword}',extensions.gen_salt('bf')),now(),'{"provider":"email","providers":["email"]}',jsonb_build_object('display_name','${displayName}'),now(),now(),'','','','')
on conflict(id) do update set encrypted_password=excluded.encrypted_password,updated_at=now();
insert into auth.identities(id,user_id,identity_data,provider,provider_id,last_sign_in_at,created_at,updated_at)
values('${id}','${id}',jsonb_build_object('sub','${id}','email','${email}','email_verified',true),'email','${id}',now(),now(),now()) on conflict(provider_id,provider) do nothing;
delete from auth.refresh_tokens where user_id='${id}';
delete from auth.sessions where user_id='${id}';
insert into public.profiles(id,org_id,display_name,status) values('${id}','${org}','${displayName}','active') on conflict(id) do update set status='active';
insert into public.user_roles(user_id,org_id,role) values('${id}','${org}','student') on conflict do nothing;
insert into public.student_profiles(user_id,org_id,username,must_change_password,onboarding_complete,world_name)
values('${id}','${org}','${username}',true,false,'')
on conflict(user_id) do update set must_change_password=true,onboarding_complete=false,world_name='',avatar='{}';
insert into public.class_members(org_id,class_id,student_id) values('${org}','${demoClass}','${id}') on conflict do nothing;
commit;`;
  const env = { ...process.env };
  if (process.platform === 'win32') env.PATH = `C:\\Program Files\\Docker\\Docker\\resources\\bin;${env.PATH ?? ''}`;
  execFileSync('docker', ['exec', '-i', container, 'psql', '-U', 'postgres', '-d', 'postgres', '-q', '-v', 'ON_ERROR_STOP=1'], { input: sql, env, stdio: ['pipe', 'ignore', 'pipe'] });
  return { username, displayName };
}
