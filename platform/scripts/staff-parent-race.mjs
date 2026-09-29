// LOCAL DEVELOPMENT ONLY. Real two-connection races for migration 080000 (staff accounts are never parents;
// invitations need a still-authorised issuer). Synthetic fixtures only.
//   node scripts/staff-parent-race.mjs --db <scratch database>      (a clone with 080000 applied)
//   node scripts/staff-parent-race.mjs --db postgres --local-exclusive   (only inside your own DB writer window)
// Every scenario checks that a waiting session is really blocked on a lock (pg_stat_activity), never sleeps
// for ordering, and removes its fixtures afterwards.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { assertDemoTarget } from './demo-target.mjs';

const dbIndex = process.argv.indexOf('--db');
const db = dbIndex > 0 ? process.argv[dbIndex + 1] : '';
if (!db) throw new Error('Pass --db <database>.');
if (db === 'postgres' && !process.argv.includes('--local-exclusive')) throw new Error('The shared database needs --local-exclusive (your own writer window).');
const docker = process.platform === 'win32' ? 'C:/Program Files/Docker/Docker/resources/bin/docker.exe' : 'docker';
const base = ['exec', '-i', 'supabase_db_algorithmics-thailand', 'psql', '-U', 'postgres', '-d', db, '-X', '-qAt'];
assertDemoTarget({ container: 'supabase_db_algorithmics-thailand', database: db });   // DATA_RULES rule 9
const org = '11111111-1111-4111-8111-111111111111';
const admin = '00000000-0000-4000-8000-000000000001';
const teacherA = '00000000-0000-4000-8000-000000000002';
const parentA = '00000000-0000-4000-8000-000000000006';
const pupil4 = '00000000-0000-4000-8000-000000000004';
const pupil5 = '00000000-0000-4000-8000-000000000005';
const classA = 'c1000000-0000-4000-8000-000000000001';
const x1 = '00000000-0000-4000-8000-0000000009b1';
const x2 = '00000000-0000-4000-8000-0000000009b2';
const prefix = `claude-race-${process.pid}-`;
const clients = [];

const sql = statement => execFileSync(docker, [...base, '-v', 'ON_ERROR_STOP=1'], { input: statement, encoding: 'utf8' }).trim();
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function client(name) {
  const child = spawn(docker, [...base, '-v', 'ON_ERROR_STOP=0'], { stdio: ['pipe', 'pipe', 'pipe'] });
  const c = { name: prefix + name, child, out: '', err: '', marks: 0 };
  child.stdout.on('data', d => { c.out += d; });
  child.stderr.on('data', d => { c.err += d; });
  clients.push(c);
  child.stdin.write(`set application_name='${c.name}';\n`);
  return c;
}
// Send one statement; resolves when psql has finished it. psql runs \echo only after the statement returns,
// and \echo prints even inside an aborted transaction (a marker SELECT would be ignored there).
function run(c, statement) {
  const mark = `__mark_${++c.marks}__`;
  c.child.stdin.write(`${statement}\n\\echo ${mark}\n`);
  return (async () => { const end = Date.now() + 20_000; while (!c.out.includes(mark)) { if (Date.now() > end) throw new Error(`${c.name} did not finish: ${statement}`); await sleep(25); } })();
}
async function blocked(c) {
  const end = Date.now() + 10_000;
  for (;;) {
    const state = sql(`select coalesce(wait_event_type,'') from pg_stat_activity where application_name='${c.name}';`);
    if (state === 'Lock') return;
    if (Date.now() > end) throw new Error(`${c.name} is not waiting on a lock (state '${state}')`);
    await sleep(25);
  }
}
const errors = c => c.err.split('\n').filter(line => line.includes('ERROR:'));

const fixtures = `
insert into auth.users(instance_id,id,aud,role,email,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at) values
 ('00000000-0000-0000-0000-000000000000','${x1}','authenticated','authenticated','race.one@example.test',now(),'{"provider":"email","providers":["email"]}','{}',now(),now()),
 ('00000000-0000-0000-0000-000000000000','${x2}','authenticated','authenticated','race.two@example.test',now(),'{"provider":"email","providers":["email"]}','{}',now(),now())
 on conflict do nothing;
insert into public.parent_invites(id,org_id,student_id,created_by,token_hash,recipient_email,expires_at) values
 ('a9b00000-0000-4000-8000-000000000001','${org}','${pupil4}','${teacherA}',repeat('1',64),'demo.parent.a@example.test',now()+interval '1 hour'),
 ('a9b00000-0000-4000-8000-000000000002','${org}','${pupil4}','${teacherA}',repeat('2',64),'demo.parent.a@example.test',now()+interval '1 hour'),
 ('a9b00000-0000-4000-8000-000000000003','${org}','${pupil5}','${admin}',repeat('3',64),'race.one@example.test',now()+interval '1 hour'),
 ('a9b00000-0000-4000-8000-000000000004','${org}','${pupil5}','${admin}',repeat('4',64),'race.two@example.test',now()+interval '1 hour')
 on conflict do nothing;`;
const cleanup = () => sql(`
delete from public.parent_invites where id::text like 'a9b00000-%';
delete from public.guardian_links where guardian_id in ('${x1}','${x2}');
delete from public.user_roles where user_id in ('${x1}','${x2}');
delete from public.profiles where id in ('${x1}','${x2}');
delete from auth.users where id in ('${x1}','${x2}');
insert into public.class_members(org_id,class_id,student_id) values('${org}','${classA}','${pupil4}') on conflict do nothing;
select 'cleaned';`);

const results = [];
try {
  cleanup(); sql(fixtures);
  const before = sql(`select verified_at from public.guardian_links where guardian_id='${parentA}' and student_id='${pupil4}';`);

  // R1: a revocation that commits while acceptance waits for the recipient lock is seen: acceptance fails.
  {
    const h = client('r1-hold'), a = client('r1-accept'), r = client('r1-revoke');
    await run(h, `begin; select public.lock_account_roles('${parentA}');`);
    const pending = run(a, `begin; select public.accept_parent_token('${parentA}',repeat('1',64));`);
    await blocked(a);
    await run(r, `delete from public.class_members where class_id='${classA}' and student_id='${pupil4}';`);
    await run(h, 'commit;');
    await pending; await run(a, 'rollback;');
    assert.match(errors(a).join(' '), /Invalid invitation/, 'R1 acceptance must fail after the issuer lost the pupil');
    assert.equal(sql(`select accepted_at is null from public.parent_invites where token_hash=repeat('1',64);`), 't');
    assert.equal(sql(`select verified_at from public.guardian_links where guardian_id='${parentA}' and student_id='${pupil4}';`), before, 'R1 link unchanged');
    sql(`insert into public.class_members(org_id,class_id,student_id) values('${org}','${classA}','${pupil4}') on conflict do nothing;`);
    results.push('R1 revoke while acceptance waits → acceptance refused (Invalid invitation)');
  }
  // R2: once acceptance has checked the issuer, a revocation waits for it (FOR SHARE held to commit).
  {
    const h = client('r2-hold'), a = client('r2-accept'), r = client('r2-revoke');
    await run(h, `begin; select 1 from public.guardian_links where guardian_id='${parentA}' and student_id='${pupil4}' for update;`);
    const pending = run(a, `begin; select public.accept_parent_token('${parentA}',repeat('2',64));`);
    await blocked(a);
    await run(r, `set lock_timeout='800ms'; delete from public.class_members where class_id='${classA}' and student_id='${pupil4}';`);
    assert.match(errors(r).join(' '), /lock timeout/, 'R2 revocation must wait for the acceptance that already checked the issuer');
    await run(h, 'commit;');
    await pending; await run(a, 'commit;');
    assert.deepEqual(errors(a), [], 'R2 acceptance succeeds');
    assert.equal(sql(`select accepted_at is not null from public.parent_invites where token_hash=repeat('2',64);`), 't');
    await run(r, `set lock_timeout=0; delete from public.class_members where class_id='${classA}' and student_id='${pupil4}';`);
    assert.equal(sql(`select count(*) from public.class_members where class_id='${classA}' and student_id='${pupil4}';`), '0', 'R2 revocation applies after the acceptance');
    sql(`insert into public.class_members(org_id,class_id,student_id) values('${org}','${classA}','${pupil4}') on conflict do nothing;`);
    results.push('R2 revoke after the issuer check → revocation waits (lock timeout), acceptance commits, revocation then applies');
  }
  // R3: teacher provisioning first, acceptance second, same account → no deadlock, acceptance refused.
  {
    const p = client('r3-provision'), a = client('r3-accept');
    await run(p, `begin; select public.provision_teacher_record('${admin}','${x1}','Race Teacher');`);
    const pending = run(a, `begin; select public.accept_parent_token('${x1}',repeat('3',64));`);
    await blocked(a);
    await run(p, 'commit;');
    await pending; await run(a, 'rollback;');
    assert.deepEqual(errors(p), [], 'R3 provisioning succeeds');
    assert.match(errors(a).join(' '), /Staff accounts cannot be parents/);
    results.push('R3 provision teacher ∥ accept → no deadlock; the later acceptance is refused (staff)');
  }
  // R4: acceptance first, teacher provisioning second, same account → no deadlock, provisioning refused.
  {
    const a = client('r4-accept'), p = client('r4-provision');
    await run(a, `begin; select public.accept_parent_token('${x2}',repeat('4',64));`);
    const pending = run(p, `begin; select public.provision_teacher_record('${admin}','${x2}','Race Teacher');`);
    await blocked(p);
    await run(a, 'commit;');
    await pending; await run(p, 'rollback;');
    assert.deepEqual(errors(a), [], 'R4 acceptance succeeds');
    assert.match(errors(p).join(' '), /Parent accounts cannot be staff/);
    results.push('R4 accept ∥ provision teacher → no deadlock; the later provisioning is refused (parent)');
  }
  for (const c of clients) assert.doesNotMatch(c.err, /deadlock detected/, `${c.name} deadlocked`);
  console.log(results.map(line => `PASS ${line}`).join('\n'));
} finally {
  for (const c of clients) { try { c.child.stdin.end('rollback;\n'); } catch {} }
  await sleep(300);
  try { sql(`select pg_terminate_backend(pid) from pg_stat_activity where application_name like '${prefix}%';`); } catch {}
  console.log(cleanup());
}
