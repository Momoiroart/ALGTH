// LOCAL DEVELOPMENT ONLY. Run during an exclusive database QA window:
// node scripts/room-sharing-race.mjs --local-exclusive [--cleanup-only]
// Hard-bound to the local Docker container; never reads cloud credentials.
// --cleanup-only recovers this helper's synthetic fixtures/orphaned backends;
// use it only in an exclusive window with no live run of this helper. SIGKILL,
// forced Windows termination and machine failure cannot run signal handlers.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { assertDemoTarget } from './demo-target.mjs';

if (!process.argv.includes('--local-exclusive')) {
  throw new Error('Requires --local-exclusive after coordinating an exclusive local database QA window.');
}
const docker = process.platform === 'win32' ? 'C:/Program Files/Docker/Docker/resources/bin/docker.exe' : 'docker';
const container = 'supabase_db_algorithmics-thailand';
const args = ['exec', '-i', container, 'psql', '-U', 'postgres', '-d', 'postgres', '-X', '-qAt', '-v', 'ON_ERROR_STOP=1', '-v', 'VERBOSITY=verbose'];
assertDemoTarget({ container, database: 'postgres' });   // no real-data marker, demo stack only (DATA_RULES rule 9)
const org = '11111111-1111-4111-8111-111111111111';
const admin = '00000000-0000-4000-8000-000000000001';
const teacherA = '00000000-0000-4000-8000-000000000002';
const teacherB = '00000000-0000-4000-8000-000000000003';
const classA = 'ca8c0000-0000-4000-8000-000000000001';
const classB = 'ca8c0000-0000-4000-8000-000000000002';
// Catalog rooms are fixed (SY1-3, PK1-4, EK1-3, Z1-8), so the race borrows two
// existing Online rooms and restores their capacity/sharing afterwards.
const roomAName = 'Z7';
const roomBName = 'Z8';
let roomA = '';
let roomB = '';
let roomSnapshot = ''; // "id|capacity|allow_shared" rows captured before the run
const sessionA = '5e8c0000-0000-4000-8000-000000000001';
const sessionB = '5e8c0000-0000-4000-8000-000000000002';
const applicationPrefix = 'algo-room-race-';
let runStartedAt;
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
  return execFileSync(docker, args, {
    input: `set statement_timeout='15s'; set lock_timeout='10s';\n${statement}\n`,
    encoding: 'utf8', windowsHide: true, timeout: 20_000,
    stdio: ['pipe', 'pipe', 'pipe'], maxBuffer: 1_000_000,
  }).trim();
}

function cleanupFixtures() {
  sql(`begin; select public.lock_room_schedule('${org}');
    do $$ begin
      if exists(select 1 from public.classes where id in ('${classA}','${classB}') and
        (org_id<>'${org}' or name<>case id when '${classA}' then 'Synthetic sharing race A' else 'Synthetic sharing race B' end or teacher_id is distinct from case id when '${classA}' then '${teacherA}'::uuid else '${teacherB}'::uuid end))
      then raise exception 'Fixture identity mismatch; inspect before cleanup'; end if;
    end $$;
    delete from public.sessions where org_id='${org}' and class_id in ('${classA}','${classB}');
    delete from public.classes where org_id='${org}' and id in ('${classA}','${classB}');
    ${roomSnapshot.split(';').filter(Boolean).map(row => { const [id, capacity, shared] = row.split('|');
      return `update public.rooms set capacity=${Number(capacity)},allow_shared=${shared === 'true'} where org_id='${org}' and id='${id}';`; }).join(' ')}
    commit;`, true);
  assert.equal(sql(`select
    (select count(*) from public.classes where id in ('${classA}','${classB}'))+
    (select count(*) from public.sessions where class_id in ('${classA}','${classB}'));`, true), '0', 'Race fixtures were not completely removed.');
  if (roomSnapshot) assert.equal(sql(`select string_agg(id||'|'||capacity||'|'||allow_shared,';' order by name) from public.rooms where org_id='${org}' and name in ('${roomAName}','${roomBName}');`, true), roomSnapshot, 'Borrowed catalog rooms were not restored.');
  else console.log(`NOTE cleanup-only: check ${roomAName}/${roomBName} capacity and sharing by hand; no snapshot from the interrupted run.`);
  console.log('PASS cleanup: only dedicated fixtures removed, borrowed rooms restored; audit history retained.');
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
function connect(suffix) {
  checkRunning();
  const name = `${applicationPrefix}${nonce}-${suffix}`.slice(0, 63);
  const child = spawn(docker, args, { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
  const client = { name, child, stdout: '', stderr: '', result: null };
  child.stdout.on('data', chunk => { client.stdout += chunk; });
  child.stderr.on('data', chunk => { client.stderr += chunk; });
  child.stdin.on('error', () => {}); // ON_ERROR_STOP can close a failed waiter.
  client.done = new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('close', code => { client.result = { code, stdout: client.stdout, stderr: client.stderr }; resolve(client.result); });
  });
  clients.push(client);
  send(client, `set application_name='${name}'; begin; set local statement_timeout='15s'; set local lock_timeout='10s'; set local role authenticated; select set_config('request.jwt.claim.sub','${admin}',true);\n`);
  return client;
}
async function marker(client, text) {
  const deadline = Date.now() + 10_000;
  while (!client.stdout.includes(text)) {
    checkRunning();
    if (client.result) throw new Error(`Holder exited before ${text}: ${client.stderr}`);
    if (Date.now() > deadline) throw new Error(`Holder never reached ${text}`);
    await sleep(40);
  }
}
async function blocked(client) {
  const deadline = Date.now() + 8_000;
  while (Date.now() < deadline) {
    checkRunning();
    if (client.result) throw new Error(`Waiter exited instead of serializing: ${client.stderr}`);
    const waiting = sql(`select count(*) from pg_stat_activity where application_name='${client.name}' and wait_event_type='Lock' and wait_event='advisory';`);
    if (waiting === '1') return;
    await sleep(60);
  }
  throw new Error('Waiter did not block on the organization scheduling mutex.');
}
function schedule(room, offset) {
  return `select count(*) from public.schedule_sessions('${classB}','${room}','${teacherB}',date_trunc('day',now())+interval '100 years ${offset} hours',60,1);`;
}
function privateRoom(room, name) {
  const capacity = roomSnapshot.split(';').find(row => row.startsWith(`${room}|`)).split('|')[1];
  return `select (public.save_room('${room}','${name}','Online',${Number(capacity)},false)).allow_shared;`;
}
async function race(suffix, holderStatement, waiterStatement) {
  const holder = connect(`${suffix}-holder`);
  const ready = `held-${suffix}`;
  send(holder, `${holderStatement}\nselect '${ready}';\n`);
  await marker(holder, ready);
  const waiter = connect(`${suffix}-waiter`);
  startWaiter(waiter, waiterStatement);
  await blocked(waiter);
  send(holder, 'commit;\n', true);
  const [first, second] = await Promise.all([holder.done, finishWaiter(waiter)]);
  assert.equal(first.code, 0, `holder failed: ${first.stderr}`);
  assert.notEqual(second.code, 0, 'conflicting waiter unexpectedly committed');
  assert.match(second.stderr, /23P01/, 'waiter must fail the exclusion constraint after the earlier transaction commits');
}

try {
 if (!cleanupOnly) {
  runStartedAt = sql('select clock_timestamp();');
  roomSnapshot = sql(`select string_agg(id||'|'||capacity||'|'||allow_shared,';' order by name) from public.rooms where org_id='${org}' and name in ('${roomAName}','${roomBName}') and active;`);
  [roomA, roomB] = roomSnapshot.split(';').map(row => row.split('|')[0]);
  assert.ok(roomA && roomB, `Active catalog rooms ${roomAName}/${roomBName} are missing.`);
  // Refuse to claim/remove any fixture left by a different/incomplete run, or to
  // borrow rooms that already carry other bookings (they would skew the race).
  assert.equal(sql(`select
    (select count(*) from public.classes where id in ('${classA}','${classB}'))+
    (select count(*) from public.sessions where id in ('${sessionA}','${sessionB}') or room_id in ('${roomA}','${roomB}'));`), '0', 'Race fixture IDs exist or the borrowed rooms have bookings; inspect them before rerunning.');
  created = true;
  sql(`begin;
    insert into public.classes(id,org_id,name,teacher_id) values
      ('${classA}','${org}','Synthetic sharing race A','${teacherA}'),
      ('${classB}','${org}','Synthetic sharing race B','${teacherB}');
    update public.rooms set allow_shared=true where org_id='${org}' and id in ('${roomA}','${roomB}');
    insert into public.sessions(id,org_id,class_id,room_id,teacher_id,starts_at,ends_at) values
      ('${sessionA}','${org}','${classA}','${roomA}','${teacherA}',date_trunc('day',now())+interval '100 years 2 hours',date_trunc('day',now())+interval '100 years 3 hours'),
      ('${sessionB}','${org}','${classA}','${roomB}','${teacherA}',date_trunc('day',now())+interval '100 years 4 hours',date_trunc('day',now())+interval '100 years 5 hours');
    commit;`);

  await race('toggle-first', privateRoom(roomA, roomAName), schedule(roomA, 2));
  assert.equal(sql(`select allow_shared||'|'||(select count(*) from public.sessions where room_id='${roomA}')||'|'||(select count(*) from public.sessions where room_id='${roomA}' and room_shared) from public.rooms where id='${roomA}';`), 'false|1|0');
  console.log('PASS toggle-first: booking waited, then failed 23P01; private room and one private booking remain.');

  await race('book-first', schedule(roomB, 4), privateRoom(roomB, roomBName));
  assert.equal(sql(`select allow_shared||'|'||(select count(*) from public.sessions where room_id='${roomB}')||'|'||(select count(*) from public.sessions where room_id='${roomB}' and room_shared) from public.rooms where id='${roomB}';`), 'true|2|2');
  assert.equal(sql(`select count(*) from public.audit_log where action='room.updated' and entity_id='${roomB}' and created_at>='${runStartedAt}'::timestamptz;`), '0', 'failed private toggle left a success audit');
  console.log('PASS book-first: private toggle waited, then failed 23P01; two approved shared bookings remain.');
 }
} catch (error) {
  if (!interrupted) throw error;
} finally {
  await cleanup();
}
