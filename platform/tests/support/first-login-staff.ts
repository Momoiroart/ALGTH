import { demoOrg, fixtureId, removeFixtureSql, runLocalSql, runner, seedPassword } from './local-db';

export { seedPassword } from './local-db';

// C4 (K20): a synthetic teacher who still has the card password (profiles.must_change_password), recreated for every
// test run so the forced first change can run again. The card password is the public demo password. Each slot (and
// each runner, by PW_PORT) gets its own account, so parallel projects never share one. Removing the Auth user cascades
// to the profile and the role; the append-only audit rows of the change stay (IDs only).
export function freshFirstLoginTeacher(slot: number) {
  if (!Number.isInteger(slot) || slot < 0 || slot > 49) throw new Error('slot must be 0-49');
  const id = fixtureId('c4057aff', 900 + slot);
  const email = `demo.teacher.first.${runner}.${slot}@example.test`;
  const displayName = `First Teacher ${slot}`;
  runLocalSql(`${removeFixtureSql(id)}
insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,recovery_token,email_change_token_new,email_change)
values('00000000-0000-0000-0000-000000000000','${id}','authenticated','authenticated','${email}',extensions.crypt('${seedPassword}',extensions.gen_salt('bf')),now(),'{"provider":"email","providers":["email"]}',jsonb_build_object('display_name','${displayName}'),now(),now(),'','','','');
insert into auth.identities(id,user_id,identity_data,provider,provider_id,last_sign_in_at,created_at,updated_at)
values('${id}','${id}',jsonb_build_object('sub','${id}','email','${email}','email_verified',true),'email','${id}',now(),now(),now());
insert into public.profiles(id,org_id,display_name,status,must_change_password) values('${id}','${demoOrg}','${displayName}','active',true);
insert into public.user_roles(user_id,org_id,role) values('${id}','${demoOrg}','teacher');`);
  return { id, email, displayName, remove: () => runLocalSql(removeFixtureSql(id)) };
}
