// LOCAL DEVELOPMENT ONLY. Coordinate an exclusive local database writer window.
// node scripts/unscheduled-guard-race.mjs --local-exclusive [--expect-vulnerable] [--cleanup-only]
// --expect-vulnerable records the old withdrawal failure before the corrective
// migration. Default mode requires the corrected guard. No cloud credentials.
// --cleanup-only recovers this helper's synthetic fixtures/orphaned backends;
// use it only in an exclusive window with no live run of this helper. SIGKILL,
// forced Windows termination and machine failure cannot run signal handlers.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { assertDemoTarget } from './demo-target.mjs';

if (!process.argv.includes('--local-exclusive')) throw new Error('An exclusive local QA window is required.');
const vulnerable = process.argv.includes('--expect-vulnerable');
const docker = process.platform === 'win32' ? 'C:/Program Files/Docker/Docker/resources/bin/docker.exe' : 'docker';
const args = ['exec', '-i', 'supabase_db_algorithmics-thailand', 'psql', '-U', 'postgres', '-d', 'postgres', '-X', '-qAt', '-v', 'ON_ERROR_STOP=1', '-v', 'VERBOSITY=verbose'];
assertDemoTarget({ container: 'supabase_db_algorithmics-thailand', database: 'postgres' });   // DATA_RULES rule 9
const org = '11111111-1111-4111-8111-111111111111';
const admin = '00000000-0000-4000-8000-000000000001';
const teacher = 'bb920000-0000-4000-8000-000000000001';
const classroom = 'ca920000-0000-4000-8000-000000000001';
const room = 'b1920000-0000-4000-8000-000000000001';
const session = '5e920000-0000-4000-8000-000000000001';
const reportSession = '5e920000-0000-4000-8000-000000000002';
const applicationPrefix = 'algo-unscheduled-race-';
const nonce = `${process.pid}-${Date.now().toString(36)}`;
const clients = [];
let created = false;

const cleanupOnly = process.argv.includes('--cleanup-only');
let interrupted = '';
let cleanupPromise;
function checkRunning() {
  if (interrupted) throw new Error(`Interrupted by ${interrupted}`);
}
function send(client, statement, end = false) {
  checkRunning();
  if (end) client.child.stdin.end(statement); else client.child.stdin.write(statement);
}
const readyToFinish = '__race_statement_finished__';
function startWaiter(client, statement) {
  // Never pre-feed COMMIT to a blocked worker. The parent must still be alive
  // and uninterrupted before allowing a successful statement to finish.
  send(client, `${statement}\nselect '${readyToFinish}';\n`);
}
async function finishWaiter(client, commit = false) {
  const deadline = Date.now() + 15_000;
  while (!client.result && !client.stdout.includes(readyToFinish)) {
    checkRunning();
    if (Date.now() > deadline) throw new Error('Waiter did not finish its statement.');
    await sleep(40);
  }
  checkRunning();
  if (!client.result) send(client, commit ? 'commit;\n' : 'rollback;\n', true);
  return client.done;
}
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) {
  process.on(signal, () => {
    if (interrupted) return;
    interrupted = signal;
    process.exitCode = signal === 'SIGINT' ? 130 : 143;
    void cleanup().catch(error => {
      process.exitCode = 1;
      console.error('Cleanup failed. In the next exclusive local QA window rerun with --local-exclusive --cleanup-only.', error.message);
    });
  });
}
function cleanup() {
  // Defer execution until the cached promise is assigned. Signals, normal exit
  // and a concurrent finally all share exactly one cleanup operation.
  return cleanupPromise ??= Promise.resolve().then(async () => {
    const names = clients.map(client => `'${client.name}'`).join(',');
    const selector = cleanupOnly ? `application_name like '${applicationPrefix}%'` : names ? `application_name in (${names})` : 'false';
    try {
      if (cleanupOnly || clients.length) {
        sql(`select pg_terminate_backend(pid) from pg_stat_activity where ${selector} and usename='postgres' and backend_type='client backend' and pid<>pg_backend_pid();`, true);
      }
    } finally {
      // Closing only docker.exe can leave its server-side psql alive; terminate
      // the named PostgreSQL backends first, then drain/close the local clients.
      for (const client of clients) client.child.stdin.destroy();
      let timer;
      const drained = await Promise.race([
        Promise.allSettled(clients.map(client => client.done)).then(() => true),
        new Promise(resolve => { timer = setTimeout(() => resolve(false), 2_000); }),
      ]);
      clearTimeout(timer);
      if (!drained) for (const client of clients) if (!client.result) client.child.kill();
    }
    if (created || cleanupOnly) cleanupFixtures();
  });
}


function sql(statement, duringCleanup = false) {
  if (!duringCleanup) checkRunning();
  return execFileSync(docker, args, { input: `set statement_timeout='15s'; set lock_timeout='10s';\n${statement}\n`, encoding: 'utf8', windowsHide: true, timeout: 20_000, stdio: ['pipe', 'pipe', 'pipe'], maxBuffer: 1_000_000 }).trim();
}

function cleanupFixtures() {
  sql(`begin; select public.lock_room_schedule('${org}');
    do $$ begin
      if exists(select 1 from auth.users where id='${teacher}' and email is distinct from 'synthetic.unscheduled.race@example.test')
        or exists(select 1 from public.profiles where id='${teacher}' and (org_id<>'${org}' or display_name<>'Synthetic unscheduled race teacher'))
        or exists(select 1 from public.classes where id='${classroom}' and (org_id<>'${org}' or name<>'Synthetic unscheduled race class' or teacher_id is distinct from '${teacher}'::uuid))
        or exists(select 1 from public.rooms where id='${room}' and (org_id<>'${org}' or name<>'Synthetic unscheduled race room'))
        or (exists(select 1 from public.pay_periods where org_id='${org}' and start_date='1996-02-01') and not exists(select 1 from public.classes where id='${classroom}' and org_id='${org}'))
      then raise exception 'Fixture identity mismatch; inspect before cleanup'; end if;
    end $$;
    delete from public.teaching_logs where author_id='${teacher}' and org_id='${org}' and session_id in (select id from public.sessions where class_id='${classroom}');
    delete from public.sessions where org_id='${org}' and class_id='${classroom}';
    delete from public.classes where org_id='${org}' and id='${classroom}';
    delete from public.rooms where org_id='${org}' and id='${room}';
    delete from public.pay_periods where org_id='${org}' and start_date='1996-02-01';
    delete from auth.users where id='${teacher}'; commit;`, true);
  assert.equal(sql(`select (select count(*) from auth.users where id='${teacher}')+(select count(*) from public.classes where id='${classroom}')+(select count(*) from public.rooms where id='${room}')+(select count(*) from public.pay_periods where org_id='${org}' and start_date='1996-02-01');`, true), '0');
  console.log('PASS cleanup: dedicated fixtures removed; seeded accounts and audit history preserved.');
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
function connect(suffix, actor) {
  checkRunning();
  const name = `${applicationPrefix}${nonce}-${suffix}`.slice(0, 63);
  const child = spawn(docker, args, { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
  const client = { name, child, stdout: '', stderr: '', result: null };
  child.stdout.on('data', chunk => { client.stdout += chunk; });
  child.stderr.on('data', chunk => { client.stderr += chunk; });
  child.stdin.on('error', () => {});
  client.done = new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('close', code => { client.result = { code, stdout: client.stdout, stderr: client.stderr }; resolve(client.result); });
  });
  clients.push(client);
  send(client, `set application_name='${name}'; begin; set local statement_timeout='15s'; set local lock_timeout='10s'; set local role authenticated; select set_config('request.jwt.claim.sub','${actor}',true);\n`);
  return client;
}
async function marker(client, text) {
  const deadline = Date.now() + 10_000;
  while (!client.stdout.includes(text)) {
    checkRunning();
    if (client.result) throw new Error(`Connection exited before ${text}: ${client.stderr}`);
    if (Date.now() > deadline) throw new Error(`Connection never reached ${text}`);
    await sleep(40);
  }
}
async function blocked(client, advisory = true) {
  const deadline = Date.now() + 8_000;
  while (Date.now() < deadline) {
    checkRunning();
    if (client.result) throw new Error(`Waiter exited without serializing: ${client.stderr}`);
    if (sql(`select count(*) from pg_stat_activity where application_name='${client.name}' and wait_event_type='Lock' ${advisory ? "and wait_event='advisory'" : ''};`) === '1') return;
    await sleep(50);
  }
  throw new Error('Expected transaction did not wait on its competing writer.');
}
function expectRejected(result, message) {
  assert.notEqual(result.code, 0, 'Waiter unexpectedly committed');
  assert.match(result.stderr, new RegExp(message));
  assert.doesNotMatch(result.stderr, /40P01|deadlock detected|lock timeout|statement timeout/, 'Expected a domain guard, not deadlock or timeout');
}

try {
 if (!cleanupOnly) {
  assert.equal(sql(`select
    (select count(*) from auth.users where id='${teacher}')+
    (select count(*) from public.classes where id='${classroom}')+
    (select count(*) from public.rooms where id='${room}')+
    (select count(*) from public.pay_periods where org_id='${org}' and start_date='1996-02-01');`), '0', 'Fixture IDs or target period already exist; inspect before rerunning.');
  created = true;
  sql(`begin;
    insert into auth.users(id,email) values('${teacher}','synthetic.unscheduled.race@example.test');
    insert into public.profiles(id,org_id,display_name,status) values('${teacher}','${org}','Synthetic unscheduled race teacher','active');
    insert into public.user_roles(user_id,org_id,role) values('${teacher}','${org}','teacher');
    insert into public.classes(id,org_id,name,teacher_id) values('${classroom}','${org}','Synthetic unscheduled race class','${teacher}');
    insert into public.rooms(id,org_id,name,branch,capacity) values('${room}','${org}','Synthetic unscheduled race room','Samyan',8);
    insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at,unscheduled,created_by) values
      ('${session}','${org}','${classroom}','${teacher}','1996-01-08 03:00Z','1996-01-08 04:00Z',true,'${teacher}'),
      ('${reportSession}','${org}','${classroom}','${teacher}','1996-03-08 03:00Z','1996-03-08 04:00Z',true,'${teacher}');
    commit;`);

  // The admin holds the school mutex while the teacher begins withdrawal. The
  // admin then moves the meeting and closes its new pay period before releasing.
  const move = connect('move-holder', admin);
  send(move, `select (public.save_room('${room}','Synthetic unscheduled race room','Samyan',8,false)).id; select 'move-held';\n`);
  await marker(move, 'move-held');
  const withdraw = connect('withdraw-waiter', teacher);
  startWaiter(withdraw, `select (public.withdraw_unscheduled_session('${session}')).status;`);
  await blocked(withdraw);
  send(move, `select (public.update_session('${session}','1996-02-08 03:00Z','1996-02-08 04:00Z',null,'${teacher}')).id;
    select count(*) from public.lock_pay_period('1996-02-08'); commit;\n`, true);
  const [moved, withdrawn] = await Promise.all([move.done, finishWaiter(withdraw, vulnerable)]);
  assert.equal(moved.code, 0, moved.stderr);
  if (vulnerable) {
    assert.equal(withdrawn.code, 0, withdrawn.stderr);
    assert.equal(sql(`select status from public.sessions where id='${session}';`), 'cancelled');
    console.log('REPRODUCED stale-period bug: withdrawal cancelled a session after its new pay period was locked.');
  } else {
    expectRejected(withdrawn, '42501.*Pay period is locked');
    assert.equal(sql(`select status from public.sessions where id='${session}';`), 'scheduled');
    console.log('PASS moved-period race: withdrawal re-read the moved session and rejected its locked current period.');
  }

  // A real submit RPC holds its transaction open. Withdrawal must wait and see
  // the submitted status, rather than cancel the meeting beneath that report.
  sql(`begin; set local role authenticated; select set_config('request.jwt.claim.sub','${teacher}',true);
    select (public.save_teaching_log('${reportSession}','{}','[]',1,'Synthetic race report',false,false)).id; commit;`);
  const submit = connect('submit-holder', teacher);
  send(submit, `select (public.submit_teaching_log((select id from public.teaching_logs where session_id='${reportSession}'))).status; select 'submitted-held';\n`);
  await marker(submit, 'submitted-held');
  const laterWithdrawal = connect('submitted-withdraw-waiter', teacher);
  startWaiter(laterWithdrawal, `select (public.withdraw_unscheduled_session('${reportSession}')).status;`);
  await blocked(laterWithdrawal, false);
  send(submit, 'commit;\n', true);
  const [submitted, guarded] = await Promise.all([submit.done, finishWaiter(laterWithdrawal)]);
  assert.equal(submitted.code, 0, submitted.stderr);
  expectRejected(guarded, '42501.*Session has a submitted log');
  assert.equal(sql(`select s.status||'|'||l.status from public.sessions s join public.teaching_logs l on l.session_id=s.id where s.id='${reportSession}';`), 'scheduled|submitted');
  console.log('PASS submit-first race: withdrawal waited and preserved the submitted report.');

  // Exactly 19 recent claims. Two concurrent creates contend for slot 20; only
  // one may commit, and the losing writer must see the newly committed count.
  sql(`begin; insert into public.sessions(org_id,class_id,teacher_id,starts_at,ends_at,unscheduled,created_by,status,cancel_reason)
    select '${org}','${classroom}','${teacher}','1996-04-01 03:00Z'::timestamptz+w*interval '1 day','1996-04-01 04:00Z'::timestamptz+w*interval '1 day',true,'${teacher}','cancelled','Synthetic cap claim'
    from generate_series(1,17) w; commit;`);
  assert.equal(sql(`select count(*) from public.sessions where created_by='${teacher}' and unscheduled;`), '19');
  const capFirst = connect('cap-holder', teacher);
  send(capFirst, `select (public.create_unscheduled_session('${classroom}','1996-05-01 03:00Z',60)).id; select 'cap-held';\n`);
  await marker(capFirst, 'cap-held');
  const capSecond = connect('cap-waiter', teacher);
  startWaiter(capSecond, `select (public.create_unscheduled_session('${classroom}','1996-05-02 03:00Z',60)).id;`);
  await blocked(capSecond);
  send(capFirst, 'commit;\n', true);
  const [twentieth, twentyFirst] = await Promise.all([capFirst.done, finishWaiter(capSecond)]);
  assert.equal(twentieth.code, 0, twentieth.stderr);
  expectRejected(twentyFirst, '22023.*Too many unscheduled sessions today');
  assert.equal(sql(`select count(*) from public.sessions where created_by='${teacher}' and unscheduled;`), '20');
  console.log('PASS cap race: the 20th claim committed; the concurrent 21st claim was rejected.');
 }
} catch (error) {
  if (!interrupted) throw error;
} finally {
  await cleanup();
}
