// LOCAL DEVELOPMENT ONLY. Real two-connection races for migration 040000 (purge_roster_pupil and G7's purge mark,
// Relief 05:01 P3-1). Synthetic fixtures only.
//   node scripts/purge-member-race.mjs --db <scratch database>      (a clone with 040000 applied and the seeds loaded)
// The purge writes 'person.purged' rows to the append-only audit log, which no cleanup can remove, so this script
// refuses the shared 'postgres' database: run it on a scratch copy and drop that afterwards. Each run makes its own
// pupils (new ids), so a second run on the same copy starts clean. Every scenario checks that a waiting session is
// really blocked on a lock (pg_stat_activity), never sleeps for ordering, and removes its pupils afterwards.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { assertDemoTarget } from './demo-target.mjs';

const dbIndex = process.argv.indexOf('--db');
const db = dbIndex > 0 ? process.argv[dbIndex + 1] : '';
if (!db) throw new Error('Pass --db <scratch database>.');
if (db === 'postgres') throw new Error('The purge leaves append-only audit rows: run this on a scratch copy, never on the shared database.');
const docker = process.platform === 'win32' ? 'C:/Program Files/Docker/Docker/resources/bin/docker.exe' : 'docker';
const base = ['exec', '-i', 'supabase_db_algorithmics-thailand', 'psql', '-U', 'postgres', '-d', db, '-X', '-qAt'];
assertDemoTarget({ container: 'supabase_db_algorithmics-thailand', database: db });   // DATA_RULES rule 9
const org = '11111111-1111-4111-8111-111111111111';
const admin = '00000000-0000-4000-8000-000000000001';
const classA = 'c1000000-0000-4000-8000-000000000001';
const pupils = Array.from({ length: 5 }, () => randomUUID());
const prefix = `claude-purge-race-${process.pid}-`;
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
// Send one statement; resolves when psql has finished it (\echo runs only after the statement returns, and prints
// even inside an aborted transaction).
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

// Roster-only pupils as record_people_without_login leaves them: a no-login Auth user, the profile, the student row
// with no username, the student role and one old-system ref. No membership, no attendance.
const fixtures = pupils.map((id, i) => `
insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,phone,banned_until,created_at,updated_at) values
 ('00000000-0000-0000-0000-000000000000','${id}','authenticated','authenticated','${id}@nologin.algorithmics.invalid',
  '$2a$10$synthetic.race.hash',null,null,now()+interval '100 years',now(),now());
insert into public.profiles(id,org_id,display_name,status) values ('${id}','${org}','Race Pupil ${i + 1}','roster_only');
insert into public.student_profiles(user_id,org_id) values ('${id}','${org}');
insert into public.user_roles(user_id,org_id,role) values ('${id}','${org}','student');
insert into public.person_refs(org_id,source_ref,person_id) values ('${org}','reg:${id.replaceAll('-', '').slice(-16)}','${id}');`).join('\n');
// E7's Auth delete: cascades the profile, the student row, the role, refs and any membership.
const cleanup = () => sql(`delete from auth.users where id in (${pupils.map(id => `'${id}'`).join(',')});
select 'cleaned';`);
const purge = (pupil, reason, request) =>
  `select public.purge_roster_pupil('${admin}','${pupil}','${reason}',${request ? `'${request}'` : 'null'});`;
const adminAdd = pupil => `select set_config('request.jwt.claim.sub','${admin}',true); set local role authenticated;
insert into public.class_members(org_id,class_id,student_id) values ('${org}','${classA}','${pupil}');`;
const members = pupil => sql(`select count(*) from public.class_members where student_id='${pupil}';`);
const refs = pupil => sql(`select count(*) from public.person_refs where person_id='${pupil}';`);
// E7's retry, in a fresh session: the already_purged flag and the total.
const retry = pupil => sql(`set role service_role;
select (r->>'already_purged')||' '||(r->>'total') from (select public.purge_roster_pupil('${admin}','${pupil}','undo',null) as r) s;`);

const results = [];
try {
  sql(fixtures);

  // P1: a purge by request holds its locks; the admin's add waits on the pupil's profile (G7's FOR SHARE), and once
  // the purge commits G7's next statement sees the mark: refused, no membership.
  {
    const [p] = pupils;
    const a = client('p1-purge'), b = client('p1-add');
    await run(a, `begin; set local role service_role; ${purge(p, 'request', 'DR-2026-901')}`);
    const pending = run(b, `begin; ${adminAdd(p)}`);
    await blocked(b);
    await run(a, 'commit;');
    await pending; await run(b, 'rollback;');
    assert.deepEqual(errors(a), [], 'P1 purge succeeds');
    assert.match(errors(b).join(' '), /Pupil removed/, 'P1 the add that waited for the purge must be refused');
    assert.equal(members(p), '0', 'P1 no membership');
    results.push('P1 purge by request ∥ admin adds the pupil → the add waits, then is refused (Pupil removed)');
  }
  // P2: the same with an undo, then E7's retry: no membership came in, so the retry reports already_purged.
  {
    const p = pupils[1];
    const a = client('p2-undo'), b = client('p2-add');
    await run(a, `begin; set local role service_role; ${purge(p, 'undo', null)}`);
    const pending = run(b, `begin; ${adminAdd(p)}`);
    await blocked(b);
    await run(a, 'commit;');
    await pending; await run(b, 'commit;');
    assert.deepEqual(errors(a), [], 'P2 undo succeeds');
    assert.match(errors(b).join(' '), /Pupil removed/, 'P2 the add that waited for the undo must be refused');
    assert.equal(members(p), '0', 'P2 no membership');
    assert.equal(retry(p), 'true 0', 'P2 E7\'s retry reports already_purged with nothing deleted');
    results.push('P2 undo ∥ admin adds the pupil → the add is refused; E7\'s retry reports already_purged');
  }
  // P3: the other order. The admin's add comes first and holds the profile FOR SHARE; the undo waits, then sees the
  // committed membership under its locks and is refused (check 4), so the pupil keeps the class and the refs.
  {
    const p = pupils[2];
    const b = client('p3-add'), a = client('p3-undo');
    await run(b, `begin; ${adminAdd(p)}`);
    const pending = run(a, `begin; set local role service_role; ${purge(p, 'undo', null)}`);
    await blocked(a);
    await run(b, 'commit;');
    await pending; await run(a, 'rollback;');
    assert.deepEqual(errors(b), [], 'P3 the add succeeds');
    assert.match(errors(a).join(' '), /Purge blocked/, 'P3 the undo that waited for the add must be refused');
    assert.deepEqual([members(p), refs(p)], ['1', '1'], 'P3 membership and refs kept');
    results.push('P3 admin adds the pupil ∥ undo → the undo waits, then is refused (Purge blocked); nothing deleted');
  }
  // P4: REPEATABLE READ. The writer's snapshot is taken, the undo commits, then the writer adds the pupil. Its
  // snapshot cannot see the mark, so G7 refuses a roster_only pupil outside READ COMMITTED.
  {
    const p = pupils[3];
    const b = client('p4-add');
    await run(b, 'begin isolation level repeatable read; select 1;');
    sql(`set role service_role; ${purge(p, 'undo', null)}`);
    await run(b, `insert into public.class_members(org_id,class_id,student_id) values ('${org}','${classA}','${p}');`);
    await run(b, 'rollback;');
    assert.match(errors(b).join(' '), /Membership blocked/, 'P4 a REPEATABLE READ add after the purge must be refused');
    assert.equal(members(p), '0', 'P4 no membership');
    assert.equal(retry(p), 'true 0', 'P4 E7\'s retry reports already_purged');
    results.push('P4 REPEATABLE READ snapshot, undo commits, then the add → refused (Membership blocked)');
  }
  // P5: REPEATABLE READ, and the add waits for the purge's locks (a lock-only FOR UPDATE raises no serialization
  // error, so without the isolation rule the add would go through).
  {
    const p = pupils[4];
    const a = client('p5-undo'), b = client('p5-add');
    await run(b, 'begin isolation level repeatable read; select 1;');
    await run(a, `begin; set local role service_role; ${purge(p, 'undo', null)}`);
    const pending = run(b, `insert into public.class_members(org_id,class_id,student_id) values ('${org}','${classA}','${p}');`);
    await blocked(b);
    await run(a, 'commit;');
    await pending; await run(b, 'rollback;');
    assert.deepEqual(errors(a), [], 'P5 undo succeeds');
    assert.match(errors(b).join(' '), /Membership blocked/, 'P5 the REPEATABLE READ add that waited must be refused');
    assert.equal(members(p), '0', 'P5 no membership');
    results.push('P5 REPEATABLE READ add waits for the undo → refused after it commits (Membership blocked)');
  }
  for (const c of clients) assert.doesNotMatch(c.err, /deadlock detected/, `${c.name} deadlocked`);
  console.log(results.map(line => `PASS ${line}`).join('\n'));
} finally {
  for (const c of clients) { try { c.child.stdin.end('rollback;\n'); } catch {} }
  await sleep(300);
  try { sql(`select pg_terminate_backend(pid) from pg_stat_activity where application_name like '${prefix}%';`); } catch {}
  console.log(cleanup());
}
