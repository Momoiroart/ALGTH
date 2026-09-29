// LOCAL DEVELOPMENT ONLY. Coordinate an exclusive local database writer window.
// node scripts/check-class-decline-races.mjs --local-exclusive [--cleanup-only]
// Requires 082000 + 083000 installed. No cloud credentials, no reset.
// SIGINT/TERM/HUP/BREAK terminate only this run's named PostgreSQL backends and
// remove only verified synthetic fixtures. Forced Windows termination/SIGKILL
// cannot run handlers: recover with --cleanup-only in a later exclusive window.
// All races use an observed lock or a completed-statement marker, not a sleep
// chosen to guess which writer won. COMMIT is never pre-fed to a blocked worker.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { assertDemoTarget } from './demo-target.mjs';

if (!process.argv.includes('--local-exclusive')) throw new Error('Requires a coordinated --local-exclusive database writer window.');
const cleanupOnly = process.argv.includes('--cleanup-only');
const docker = process.platform === 'win32' ? 'C:/Program Files/Docker/Docker/resources/bin/docker.exe' : 'docker';
const args = ['exec', '-i', 'supabase_db_algorithmics-thailand', 'psql', '-U', 'postgres', '-d', 'postgres', '-X', '-qAt', '-v', 'ON_ERROR_STOP=1', '-v', 'VERBOSITY=verbose'];
assertDemoTarget({ container: 'supabase_db_algorithmics-thailand', database: 'postgres' });   // DATA_RULES rule 9
const org = '11111111-1111-4111-8111-111111111111';
const admin = '00000000-0000-4000-8000-000000000001';
const teacherA = 'bb83cafe-0000-4000-8000-000000000001';
const teacherB = 'bb83cafe-0000-4000-8000-000000000002';
const classId = n => `ca83cafe-0000-4000-8000-${String(n).padStart(12, '0')}`;
const sessionId = n => `5e83cafe-0000-4000-8000-${String(n).padStart(12, '0')}`;
const className = n => `Synthetic class-decline race ${n}`;
const classIds = Array.from({ length: 12 }, (_, i) => classId(i + 1));
const classesSql = classIds.map(id => `'${id}'`).join(',');
const teachersSql = `'${teacherA}','${teacherB}'`;
const date = (n, day = 8) => `1993-${String(n).padStart(2, '0')}-${String(day).padStart(2, '0')} 03:00Z`;
const applicationPrefix = 'algo-decline-race-';
const nonce = `${process.pid}-${Date.now().toString(36)}`;
const clients = [];
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let created = false, interrupted = '', cleanupPromise, runStartedAt;

function running() { if (interrupted) throw new Error(`Interrupted by ${interrupted}`); }
function sql(statement, duringCleanup = false) {
  if (!duringCleanup) running();
  return execFileSync(docker, args, {
    input: `set statement_timeout='25s'; set lock_timeout='20s';\n${statement}\n`,
    encoding: 'utf8', windowsHide: true, timeout: 30_000,
    stdio: ['pipe', 'pipe', 'pipe'], maxBuffer: 1_000_000,
  }).trim();
}
const asActor = (actor, statement) => `begin; set local role authenticated; select set_config('request.jwt.claim.sub','${actor}',true); ${statement} commit;`;
const decline = n => `select public.decline_urgent_class('${classId(n)}','Synthetic decline race ${n}');`;
const schedule = n => `select count(*) from public.schedule_sessions('${classId(n)}',null,null,'${date(n, 9)}',60,1);`;
const urgent = n => `select (public.create_unscheduled_session('${classId(n)}','${date(n, 9)}',60)).id;`;
const logQuery = n => `(select id from public.teaching_logs where session_id='${sessionId(n)}' and author_id='${teacherA}')`;
const save = n => `select (public.save_teaching_log('${sessionId(n)}','{}','[]',1,'Synthetic class-decline race report',false,false)).id;`;
const submit = n => `select (public.submit_teaching_log(${logQuery(n)})).status;`;
const auditCount = (n, action) => sql(`select count(*) from public.audit_log where org_id='${org}' and entity='classes' and entity_id='${classId(n)}' and action='${action}' and created_at>='${runStartedAt}'::timestamptz;`);

function connect(suffix, actor = admin, privileged = false) {
  running();
  const name = `${applicationPrefix}${nonce}-${suffix}`.slice(0, 63);
  const child = spawn(docker, args, { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
  const client = { name, child, stdout: '', stderr: '', result: null };
  child.stdout.on('data', chunk => { client.stdout += chunk; });
  child.stderr.on('data', chunk => { client.stderr += chunk; });
  child.stdin.on('error', () => {}); // ON_ERROR_STOP closes rejected waiters.
  client.done = new Promise(resolve => {
    const finish = code => { if (!client.result) { client.result = { code, stdout: client.stdout, stderr: client.stderr }; resolve(client.result); } };
    child.once('error', error => { client.stderr += error.message; finish(1); });
    child.once('close', finish);
  });
  clients.push(client);
  send(client, `set application_name='${name}'; begin; set local statement_timeout='25s'; set local lock_timeout='20s'; ${privileged ? '' : 'set local role authenticated;'} select set_config('request.jwt.claim.sub','${actor}',true);\n`);
  return client;
}
function send(client, statement, end = false) {
  running();
  if (end) client.child.stdin.end(statement); else client.child.stdin.write(statement);
}
async function marker(client, text) {
  const deadline = Date.now() + 15_000;
  while (!client.stdout.includes(text)) {
    running();
    if (client.result) throw new Error(`Client exited before ${text}: ${client.stderr}`);
    if (Date.now() > deadline) throw new Error(`Missing transaction marker ${text}`);
    await sleep(40);
  }
}
async function held(client, statement) {
  send(client, `${statement}\nselect '__holder_ready__';\n`);
  await marker(client, '__holder_ready__');
}
function startWaiter(client, statement) { send(client, `${statement}\nselect '__waiter_ready__';\n`); }
async function finishWaiter(client, commit = false) {
  const deadline = Date.now() + 25_000;
  while (!client.result && !client.stdout.includes('__waiter_ready__')) {
    running();
    if (Date.now() > deadline) throw new Error(`Waiter did not finish: ${client.name}`);
    await sleep(40);
  }
  running();
  if (!client.result) send(client, commit ? 'commit;\n' : 'rollback;\n', true);
  return client.done;
}
async function blocked(client, advisory = true) {
  const deadline = Date.now() + 12_000;
  while (Date.now() < deadline) {
    running();
    if (client.result || client.stdout.includes('__waiter_ready__')) throw new Error(`Waiter failed to serialize: ${client.stderr}`);
    if (sql(`select count(*) from pg_stat_activity where application_name='${client.name}' and wait_event_type='Lock' ${advisory ? "and wait_event='advisory'" : ''};`) === '1') return;
    await sleep(50);
  }
  throw new Error(`No competing lock observed for ${client.name}`);
}
async function commit(client) { send(client, 'commit;\n', true); const result = await client.done; assert.equal(result.code, 0, result.stderr); }
function rejected(result, pattern) {
  assert.notEqual(result.code, 0, 'A forbidden operation unexpectedly succeeded');
  assert.match(result.stderr, pattern);
  assert.doesNotMatch(result.stderr, /40P01|deadlock detected|lock timeout|statement timeout/, 'A domain rejection or immediate NOWAIT refusal is required');
}
const classState = n => sql(`select status||'|'||needs_admin_review::text||'|'||(declined_at is not null)::text from public.classes where id='${classId(n)}';`);
const sessionStates = n => sql(`select count(*)||'|'||(count(*) filter(where status='cancelled')) from public.sessions where class_id='${classId(n)}';`);
async function mutexRace(label, holder, waiter, expected, commitWinner = false) {
  await blocked(waiter);
  await commit(holder);
  const result = await finishWaiter(waiter, commitWinner);
  if (expected) rejected(result, expected); else assert.equal(result.code, 0, result.stderr);
  console.log(`PASS ${label}`);
}

function cleanupFixtures() {
  sql(`begin; select public.lock_room_schedule('${org}');
    do $$ begin
      if exists(select 1 from auth.users where id in (${teachersSql}) and email is distinct from case id when '${teacherA}' then 'synthetic.decline.race.a@example.test' else 'synthetic.decline.race.b@example.test' end)
        or exists(select 1 from public.profiles where id in (${teachersSql}) and (org_id<>'${org}' or display_name<>case id when '${teacherA}' then 'Synthetic decline race teacher A' else 'Synthetic decline race teacher B' end))
        or exists(select 1 from public.classes where id in (${classesSql}) and (org_id<>'${org}' or teacher_id not in (${teachersSql}) or name<>'Synthetic class-decline race '||right(id::text,12)::integer::text))
        or exists(select 1 from public.sessions where class_id in (${classesSql}) and (org_id<>'${org}' or teacher_id not in (${teachersSql})))
        or exists(select 1 from public.teaching_logs where session_id in (select id from public.sessions where class_id in (${classesSql})) and (org_id<>'${org}' or author_id not in (${teachersSql})))
        or exists(select 1 from public.pay_periods where org_id='${org}' and start_date='1993-07-01' and (locked_by is distinct from '${admin}'::uuid or end_date<>'1993-07-15' or not exists(select 1 from public.classes where id='${classId(7)}' and org_id='${org}')))
        or exists(select 1 from public.sessions where org_id='${org}' and public.bangkok_date(starts_at) between '1993-07-01' and '1993-07-15' and class_id not in (${classesSql}))
      then raise exception 'Synthetic fixture identity mismatch; inspect before cleanup'; end if;
    end $$;
    delete from public.attendance where org_id='${org}' and log_id in (select id from public.teaching_logs where session_id in (select id from public.sessions where class_id in (${classesSql})));
    delete from public.payouts where org_id='${org}' and teacher_id in (${teachersSql});
    delete from public.teaching_logs where org_id='${org}' and session_id in (select id from public.sessions where class_id in (${classesSql}));
    delete from public.sessions where org_id='${org}' and class_id in (${classesSql});
    delete from public.classes where org_id='${org}' and id in (${classesSql});
    delete from public.pay_periods where org_id='${org}' and start_date='1993-07-01';
    delete from auth.users where id in (${teachersSql}); commit;`, true);
  assert.equal(sql(`select
    (select count(*) from auth.users where id in (${teachersSql}))+
    (select count(*) from public.profiles where id in (${teachersSql}))+
    (select count(*) from public.classes where id in (${classesSql}))+
    (select count(*) from public.sessions where class_id in (${classesSql}))+
    (select count(*) from public.pay_periods where org_id='${org}' and start_date='1993-07-01');`, true), '0');
  console.log('PASS cleanup: dedicated identities/classes/meetings/period removed; Owner data and append-only audit history retained.');
}
function cleanup() {
  return cleanupPromise ??= Promise.resolve().then(async () => {
    const names = clients.map(client => `'${client.name}'`).join(',');
    const selector = cleanupOnly ? `application_name like '${applicationPrefix}%'` : names ? `application_name in (${names})` : 'false';
    try {
      if (cleanupOnly || clients.length) sql(`select pg_terminate_backend(pid) from pg_stat_activity where ${selector} and usename='postgres' and backend_type='client backend' and pid<>pg_backend_pid();`, true);
    } finally {
      for (const client of clients) client.child.stdin.destroy();
      let timer;
      const drained = await Promise.race([Promise.allSettled(clients.map(client => client.done)).then(() => true), new Promise(resolve => { timer = setTimeout(() => resolve(false), 2_000); })]);
      clearTimeout(timer);
      if (!drained) for (const client of clients) if (!client.result) client.child.kill();
    }
    if (created || cleanupOnly) cleanupFixtures();
  });
}
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) process.on(signal, () => {
  if (interrupted) return;
  interrupted = signal; process.exitCode = signal === 'SIGINT' ? 130 : 143;
  void cleanup().catch(error => { process.exitCode = 1; console.error('Cleanup failed. Recover with --local-exclusive --cleanup-only in an exclusive window.', error.message); });
});

try {
 if (!cleanupOnly) {
  assert.equal(sql(`select (to_regprocedure('public.decline_urgent_class(uuid,text)') is not null and to_regprocedure('public.decline_urgent_class_for_current_admin(uuid,text)') is not null)::text;`), 'true', 'Install082000+083000 before running.');
  assert.equal(sql(`select
    (select count(*) from auth.users where id in (${teachersSql}))+
    (select count(*) from public.classes where id in (${classesSql}))+
    (select count(*) from public.sessions where id in (${Array.from({length:12},(_,i)=>`'${sessionId(i+1)}'`).join(',')}))+
    (select count(*) from public.pay_periods where org_id='${org}' and start_date between '1993-01-01' and '1993-12-31')+
    (select count(*) from public.sessions where org_id='${org}' and public.bangkok_date(starts_at) between '1993-07-01' and '1993-07-15');`), '0', 'Fixture identifiers or reserved pay periods already exist; inspect before running.');
  runStartedAt = sql('select clock_timestamp();');
  created = true;
  sql(`begin;
    insert into auth.users(id,email) values('${teacherA}','synthetic.decline.race.a@example.test'),('${teacherB}','synthetic.decline.race.b@example.test');
    insert into public.profiles(id,org_id,display_name,status) values('${teacherA}','${org}','Synthetic decline race teacher A','active'),('${teacherB}','${org}','Synthetic decline race teacher B','active');
    insert into public.user_roles(user_id,org_id,role) values('${teacherA}','${org}','teacher'),('${teacherB}','${org}','teacher');
    ${Array.from({length:12},(_,i)=>{const n=i+1;return `insert into public.classes(id,org_id,name,teacher_id,needs_admin_review) values('${classId(n)}','${org}','${className(n)}','${teacherA}',true);
    insert into public.sessions(id,org_id,class_id,teacher_id,starts_at,ends_at) values('${sessionId(n)}','${org}','${classId(n)}','${teacherA}','${date(n)}','${date(n)}'::timestamptz+interval '1 hour');`;}).join('\n')}
    commit;`);
  for (const n of [4,5,6,7]) sql(asActor(teacherA, save(n)));
  sql(asActor(teacherA, submit(6)));

  // 1. A scheduled create blocked behind decline must re-read archived state.
  const d1=connect('schedule-decline-first'); await held(d1,decline(1));
  const s1=connect('schedule-waiter'); startWaiter(s1,schedule(1));
  await mutexRace('schedule after decline rejects the fresh archived class',d1,s1,/42501.*Class access denied/);
  assert.equal(classState(1),'archived|true|true'); assert.equal(sessionStates(1),'1|1');

  // 2. A scheduler cannot derive the default teacher before its mutex wait.
  const change=connect('teacher-holder',admin,true);
  await held(change,`select public.lock_room_schedule('${org}'); update public.classes set teacher_id='${teacherB}' where id='${classId(2)}';`);
  const s2=connect('teacher-waiter'); startWaiter(s2,schedule(2));
  await mutexRace('schedule reads the latest default teacher after its mutex wait',change,s2,null,true);
  assert.equal(sql(`select teacher_id from public.sessions where class_id='${classId(2)}' and starts_at='${date(2,9)}';`),teacherB);

  // 3. Urgent creates take the same mutex and must also observe decline.
  const d3=connect('urgent-decline-first'); await held(d3,decline(3));
  const u3=connect('urgent-waiter',teacherA); startWaiter(u3,urgent(3));
  await mutexRace('urgent create after decline cannot restore the class',d3,u3,/42501.*Class access denied/);
  assert.equal(sessionStates(3),'1|1');

  // 4. A real save holds session SHARE, period and log UPDATE until commit.
  const saving=connect('save-holder',teacherA); await held(saving,save(4));
  const d4=connect('save-decline'); startWaiter(d4,decline(4));
  rejected(await finishWaiter(d4),/55P03/); await commit(saving);
  assert.equal(classState(4),'active|true|false'); assert.equal(auditCount(4,'class.urgent_declined'),'0');
  sql(asActor(admin,decline(4))); assert.equal(sessionStates(4),'1|1');
  assert.equal(sql(`select status from public.teaching_logs where session_id='${sessionId(4)}';`),'draft');
  console.log('PASS save-first: decline returns55P03 without deadlock, then retry preserves the draft and cancels the meeting.');

  // 5. Hold submit's FIRST lock before it requests the session lock. Decline
  // takes the session but must fail immediately on the already-held log row.
  const submitting=connect('submit-log-holder',teacherA,true);
  await held(submitting,`select id from public.teaching_logs where id=${logQuery(5)} for update;`);
  const d5=connect('submit-decline'); startWaiter(d5,decline(5));
  rejected(await finishWaiter(d5),/55P03/);
  send(submitting,`set local role authenticated; ${submit(5)} commit;\n`,true);
  const submitted=await submitting.done; assert.equal(submitted.code,0,submitted.stderr);
  assert.equal(classState(5),'active|true|false'); assert.equal(auditCount(5,'class.urgent_declined'),'0');
  sql(asActor(admin,decline(5)));
  assert.equal(sql(`select s.status||'|'||l.status||'|'||l.review_reason from public.sessions s join public.teaching_logs l on l.session_id=s.id where s.id='${sessionId(5)}';`),'cancelled|rejected|Synthetic decline race 5');
  console.log('PASS submit log-first:55P03 releases decline locks, real submit finishes, retry rejects the submitted log atomically.');

  // 6. Real approval owns the log before the competing decline snapshots it.
  const approving=connect('approve-holder');
  await held(approving,`select (public.review_teaching_log(${logQuery(6)},true,'Synthetic approval race')).status;`);
  const d6=connect('approve-decline'); startWaiter(d6,decline(6));
  rejected(await finishWaiter(d6),/55P03/); await commit(approving);
  const approved=sql(`select to_jsonb(l)::text from public.teaching_logs l where session_id='${sessionId(6)}';`);
  sql(asActor(admin,decline(6)));
  assert.equal(sessionStates(6),'1|0');
  assert.equal(sql(`select to_jsonb(l)::text from public.teaching_logs l where session_id='${sessionId(6)}';`),approved);
  assert.equal(auditCount(6,'class.urgent_declined'),'1');
  console.log('PASS approve-first: retry preserves the approved meeting and every captured log/pay field.');

  // 7. Period close wins while decline waits; class and draft must roll back.
  const closing=connect('period-holder'); await held(closing,`select count(*) from public.lock_pay_period('1993-07-08');`);
  const d7=connect('period-decline'); startWaiter(d7,decline(7));
  await mutexRace('pay-period close makes decline roll back atomically',closing,d7,/42501.*Pay period is locked/);
  assert.equal(classState(7),'active|true|false'); assert.equal(sessionStates(7),'1|0');
  assert.equal(sql(`select status from public.teaching_logs where session_id='${sessionId(7)}';`),'draft');
  assert.equal(auditCount(7,'class.urgent_declined'),'0');

  // 8/9. Actual ordinary confirmation and decline serialize on the class row.
  const confirming=connect('confirm-holder'); await held(confirming,`update public.classes set needs_admin_review=false where id='${classId(8)}';`);
  const d8=connect('confirm-decline'); startWaiter(d8,decline(8)); await blocked(d8,false);
  await commit(confirming); rejected(await finishWaiter(d8),/55000.*Class is not waiting for review/);
  assert.equal(classState(8),'active|false|false'); assert.equal(sessionStates(8),'1|0');
  assert.equal(auditCount(8,'class.urgent_confirmed'),'1'); assert.equal(auditCount(8,'class.urgent_declined'),'0');
  console.log('PASS confirm-first: competing decline cannot cancel the confirmed class.');
  const d9=connect('decline-holder'); await held(d9,decline(9));
  const c9=connect('confirm-waiter'); startWaiter(c9,`update public.classes set needs_admin_review=false where id='${classId(9)}';`); await blocked(c9,false);
  await commit(d9); rejected(await finishWaiter(c9),/55000.*Declined class is closed/);
  assert.equal(classState(9),'archived|true|true'); assert.equal(auditCount(9,'class.urgent_confirmed'),'0'); assert.equal(auditCount(9,'class.urgent_declined'),'1');
  console.log('PASS decline-first: waiting confirmation cannot reopen or mis-audit the declined class.');

  // 10. Duplicate clicks/callers must produce exactly one committed class audit.
  const d10a=connect('duplicate-holder'); await held(d10a,decline(10));
  const d10b=connect('duplicate-waiter'); startWaiter(d10b,decline(10));
  await mutexRace('duplicate decline produces one committed class event',d10a,d10b,/55000.*Class already declined/);
  assert.equal(auditCount(10,'class.urgent_declined'),'1'); assert.equal(sessionStates(10),'1|1');

  // 11/12. Opposite order: a create committed first belongs to decline's
  // snapshot too; neither scheduled nor urgent meetings can be orphaned active.
  for(const n of [11,12]) {
    const creator=connect(`create-${n}-holder`,n===11?admin:teacherA); await held(creator,n===11?schedule(n):urgent(n));
    const decliner=connect(`create-${n}-decline`); startWaiter(decliner,decline(n));
    await mutexRace(`${n===11?'scheduled':'urgent'} create-first is included in the decline snapshot`,creator,decliner,null,true);
    assert.equal(sessionStates(n),'2|2'); assert.equal(auditCount(n,'class.urgent_declined'),'1');
  }
  console.log('PASS all12 deterministic class-decline races.');
 }
} catch(error) {
  if(!interrupted) throw error;
} finally {
  await cleanup();
}
