// SCRATCH DATABASE ONLY: composed integration for the GPT ClassesTab upsert contract.
// node scripts/check-core-followup-access.mjs --db gpt_core_<scratch-name>
// Coordinate with the clone owner. This never connects to the live postgres DB.
// Every fixture, mutation and audit is inside one transaction that only rolls back.
// ON_ERROR_STOP disconnects/rolls back on SQL failure; server timeouts bound interrupted runs.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { assertDemoTarget } from './demo-target.mjs';

const args = process.argv.slice(2);
assert.ok(args.length === 2 && args[0] === '--db', 'Use --db <scratch database>; there is no default.');
const database = args[1];
assert.match(database, /^(?:gpt|codex|scratch|test)_[a-z0-9_]{1,48}$/, 'Only explicitly named scratch databases are allowed.');
assert.ok(!['postgres', 'template0', 'template1'].includes(database), 'Live/system databases are forbidden.');
const docker = process.platform === 'win32' ? 'C:/Program Files/Docker/Docker/resources/bin/docker.exe' : 'docker';
const dockerArgs = ['exec', '-i', 'supabase_db_algorithmics-thailand', 'psql', '-U', 'postgres', '-d', database, '-X', '-qAt', '-v', 'ON_ERROR_STOP=1'];
assertDemoTarget({ container: 'supabase_db_algorithmics-thailand', database });   // DATA_RULES rule 9
const id = (group, n) => `cf81${group}00-0000-4000-8000-${String(n).padStart(12, '0')}`;
const orgA = id('00', 1), orgB = id('00', 2);
const admin = id('01', 1), teacher = id('01', 2), otherTeacher = id('01', 3);
const courseA = id('02', 1), courseB = id('02', 2), moduleA = id('03', 1), moduleB = id('03', 2);
const lessonA = id('04', 1), nextLessonA = id('04', 2), lessonB = id('04', 3);
const pending = id('05', 1), active = id('05', 2), paused = id('05', 3), declined = id('05', 4), foreign = id('05', 5);
const actor = who => `reset role; select set_config('request.jwt.claim.sub','${who}',true); set local role authenticated;`;
const access = (classId, lessonId = lessonA, state = 'open', org = orgA, course = courseA) =>
  `insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state,open_at) values('${org}','${classId}','${course}','${lessonId}','${state}','2030-01-02 03:00Z')`;
// Same columns/conflict key as ClassesTab's supabase.from(...).upsert(...).
const upsert = (classId, lessonId = lessonA, org = orgA, course = courseA) =>
  `${access(classId, lessonId, 'open', org, course)} on conflict(org_id,class_id,lesson_id) do update set course_id=excluded.course_id,state=excluded.state,open_at=excluded.open_at`;
const snapshot = classId => `(select jsonb_agg(to_jsonb(a) order by a.lesson_id) from public.class_lesson_access a where class_id='${classId}')`;
const chunks = [];
let assertions = 0;
const statement = sql => chunks.push(sql);
const check = sql => { assertions++; statement(`select ${sql};`); };
const denied = (sql, description) => check(`throws_ok($test$${sql}$test$,'42501',null,'${description}')`);
const affected = sql => `pg_temp.affected($test$${sql}$test$)`;

statement(actor(teacher));
check(`is((select count(*) from public.class_lesson_access where class_id='${pending}'),1::bigint,'pending access remains readable: 081 changes writes only')`);
check(`is(${affected(`update public.class_lesson_access set state='open' where class_id='${pending}'`)},0::bigint,'pending teacher UPDATE affects no existing row')`);
check(`is(${affected(`delete from public.class_lesson_access where class_id='${pending}'`)},0::bigint,'pending teacher DELETE affects no existing row')`);
denied(upsert(pending), 'pending teacher UI-shaped UPSERT is refused');
denied(access(pending, nextLessonA), 'pending teacher INSERT is refused');
statement('reset role;');
check(`is(${snapshot(pending)},(select data from before_access where class_id='${pending}'),'all pending access fields are unchanged after denied writes')`);

statement(actor(admin));
check(`lives_ok($test$${upsert(pending)}$test$,'admin UI-shaped UPSERT works on pending class')`);
check(`lives_ok($test$${access(pending, nextLessonA)}$test$,'admin inserts a second pending-class access row')`);
check(`is(${affected(`update public.class_lesson_access set state='hidden' where class_id='${pending}' and lesson_id='${lessonA}'`)},1::bigint,'admin pending UPDATE changes the existing row')`);
check(`is(${affected(`delete from public.class_lesson_access where class_id='${pending}' and lesson_id='${nextLessonA}'`)},1::bigint,'admin pending DELETE removes the inserted row')`);
check(`is((select state||'|'||open_at::text from public.class_lesson_access where class_id='${pending}'),'hidden|2030-01-02 03:00:00+00','admin pending writes persisted inside the test transaction')`);

statement(actor(teacher));
check(`lives_ok($test$${upsert(active)}$test$,'confirmed active teacher UI-shaped UPSERT succeeds')`);
check(`is((select state||'|'||open_at::text from public.class_lesson_access where class_id='${active}'),'open|2030-01-02 03:00:00+00','confirmed active upsert changes state and scheduled-open time')`);
check(`lives_ok($test$${access(active, nextLessonA)}$test$,'confirmed active teacher INSERT succeeds')`);
check(`is(${affected(`delete from public.class_lesson_access where class_id='${active}' and lesson_id='${nextLessonA}'`)},1::bigint,'confirmed active teacher can delete the inserted row')`);
check(`lives_ok($test$${upsert(paused)}$test$,'confirmed paused teacher UI-shaped UPSERT still succeeds')`);
check(`is((select state||'|'||open_at::text from public.class_lesson_access where class_id='${paused}'),'open|2030-01-02 03:00:00+00','paused class keeps the actual lesson-access change')`);

check(`is((select count(*) from public.class_lesson_access where class_id='${foreign}'),0::bigint,'other-school access rows are not readable')`);
check(`is(${affected(`update public.class_lesson_access set state='open' where class_id='${foreign}'`)},0::bigint,'teacher cannot UPDATE other-school access')`);
check(`is(${affected(`delete from public.class_lesson_access where class_id='${foreign}'`)},0::bigint,'teacher cannot DELETE other-school access')`);
denied(upsert(foreign, lessonB, orgB, courseB), 'teacher cannot UPSERT other-school access');
statement('reset role;');
check(`is(${snapshot(foreign)},(select data from before_access where class_id='${foreign}'),'other-school full access snapshot is unchanged')`);

statement(actor(admin));
check(`lives_ok($test$select public.decline_urgent_class('${declined}','Synthetic integration decline')$test$,'real operations wrapper declines a pending class with lesson rows')`);
statement(actor(teacher));
check(`is((select decline_reason from public.classes where id='${declined}'),'Synthetic integration decline','teacher retains the declined class history row')`);
check(`is((select count(*) from public.class_lesson_access where class_id='${declined}'),0::bigint,'history visibility does not expose declined lesson access')`);
check(`is(${affected(`update public.class_lesson_access set state='open' where class_id='${declined}'`)},0::bigint,'declined teacher UPDATE affects no lesson rows')`);
check(`is(${affected(`delete from public.class_lesson_access where class_id='${declined}'`)},0::bigint,'declined teacher DELETE affects no lesson rows')`);
denied(upsert(declined), 'declined teacher UI-shaped UPSERT is refused');
denied(access(declined, nextLessonA), 'declined teacher INSERT is refused');
statement('reset role;');
check(`is(${snapshot(declined)},(select data from before_access where class_id='${declined}'),'decline and denied writes preserve the full lesson-access history')`);
assert.equal(assertions, 30, 'Update the explicit contract assertion count when intentionally changing coverage.');

const sql = `
begin;
set local application_name='gpt-core-access-${process.pid}';
set local statement_timeout='20s';
set local lock_timeout='5s';
set local idle_in_transaction_session_timeout='5s';
set local timezone='UTC';
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
do $guard$ begin
 if current_database()<>'${database}' or current_database() in ('postgres','template0','template1') then raise exception 'Scratch database mismatch'; end if;
 if to_regprocedure('public.assert_no_staff_parent_conflicts()') is null or to_regprocedure('public.decline_urgent_class(uuid,text)') is null
  or not exists(select 1 from pg_policies where schemaname='public' and tablename='class_lesson_access' and policyname='access_manage' and qual like '%teacher_manages_roster%') then raise exception 'Composed 080/081/082/083 required'; end if;
 if exists(select 1 from public.orgs where id in ('${orgA}','${orgB}'))
  or exists(select 1 from auth.users where id in ('${admin}','${teacher}','${otherTeacher}')) then raise exception 'Synthetic fixture IDs already exist; refusing to touch them'; end if;
end $guard$;
select plan(${assertions});
insert into public.orgs(id,name) values('${orgA}','Synthetic core-access A'),('${orgB}','Synthetic core-access B');
insert into auth.users(instance_id,id,aud,role,email,email_confirmed_at,created_at,updated_at)
 select '00000000-0000-0000-0000-000000000000'::uuid,x.id::uuid,'authenticated','authenticated',x.email,now(),now(),now()
 from (values('${admin}','synthetic.core.admin@example.test'),('${teacher}','synthetic.core.teacher@example.test'),('${otherTeacher}','synthetic.core.other@example.test')) x(id,email);
insert into public.profiles(id,org_id,display_name) values('${admin}','${orgA}','Synthetic Admin'),('${teacher}','${orgA}','Synthetic Teacher'),('${otherTeacher}','${orgB}','Synthetic Other Teacher');
insert into public.user_roles(user_id,org_id,role) values('${admin}','${orgA}','admin'),('${teacher}','${orgA}','teacher'),('${otherTeacher}','${orgB}','teacher');
insert into public.courses(id,org_id,slug,title) values('${courseA}','${orgA}','synthetic-access','{"en":"Synthetic access"}'),('${courseB}','${orgB}','synthetic-access','{"en":"Synthetic access"}');
insert into public.course_versions(id,org_id,course_id,version) values('${courseA}','${orgA}','${courseA}','synthetic-v1'),('${courseB}','${orgB}','${courseB}','synthetic-v1');
insert into public.modules(id,org_id,course_id,slug,title,sort_order) values('${moduleA}','${orgA}','${courseA}','synthetic','{"en":"Synthetic"}',0),('${moduleB}','${orgB}','${courseB}','synthetic','{"en":"Synthetic"}',0);
insert into public.lessons(id,org_id,course_id,module_id,slug,title,sort_order) values
 ('${lessonA}','${orgA}','${courseA}','${moduleA}','first','{"en":"Synthetic first"}',0),
 ('${nextLessonA}','${orgA}','${courseA}','${moduleA}','next','{"en":"Synthetic next"}',1),
 ('${lessonB}','${orgB}','${courseB}','${moduleB}','first','{"en":"Synthetic first"}',0);
insert into public.classes(id,org_id,name,teacher_id,status,needs_admin_review) values
 ('${pending}','${orgA}','Synthetic pending','${teacher}','active',true),
 ('${active}','${orgA}','Synthetic confirmed','${teacher}','active',false),
 ('${paused}','${orgA}','Synthetic paused','${teacher}','paused',false),
 ('${declined}','${orgA}','Synthetic decline target','${teacher}','active',true),
 ('${foreign}','${orgB}','Synthetic other school','${otherTeacher}','active',false);
insert into public.class_courses(org_id,class_id,course_id,version_id)
 select org_id,id,case when org_id='${orgA}' then '${courseA}'::uuid else '${courseB}'::uuid end,case when org_id='${orgA}' then '${courseA}'::uuid else '${courseB}'::uuid end from public.classes where org_id in ('${orgA}','${orgB}');
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state,open_at)
 select org_id,class_id,course_id,case when org_id='${orgA}' then '${lessonA}'::uuid else '${lessonB}'::uuid end,'locked','2030-01-01 03:00Z' from public.class_courses where org_id in ('${orgA}','${orgB}');
create temp table before_access as select class_id,jsonb_agg(to_jsonb(a) order by lesson_id) as data from public.class_lesson_access a where org_id in ('${orgA}','${orgB}') group by class_id;
create function pg_temp.affected(query text) returns bigint language plpgsql as $fn$ declare n bigint; begin execute query; get diagnostics n=row_count; return n; end $fn$;
${chunks.join('\n')}
select * from finish();
rollback;
select 'ROLLBACK_CONFIRMED|'||(
 (select count(*) from public.orgs where id in ('${orgA}','${orgB}'))+
 (select count(*) from auth.users where id in ('${admin}','${teacher}','${otherTeacher}'))+
 (select count(*) from public.audit_log where org_id in ('${orgA}','${orgB}'))
);
`;

let output;
try {
  output = execFileSync(docker, dockerArgs, { input: sql, encoding: 'utf8', windowsHide: true, timeout: 60_000, maxBuffer: 2_000_000, stdio: ['pipe','pipe','pipe'] });
} catch (error) {
  process.stderr.write(String(error.stdout ?? ''));
  process.stderr.write(String(error.stderr ?? error.message));
  throw new Error('Scratch integration SQL failed; connection close rolls back its uncommitted transaction.');
}
process.stdout.write(output);
assert.doesNotMatch(output, /^not ok\b|^Bail out!/m, 'All pgTAP assertions must pass.');
assert.match(output, /^1\.\.30$/m, 'Expected the explicit 30-assertion pgTAP plan.');
assert.equal((output.match(/^ok \d+\b/gm) ?? []).length, assertions, 'pgTAP result count must match the plan.');
assert.match(output, /^ROLLBACK_CONFIRMED\|0$/m, 'Synthetic orgs/accounts/audit rows must be absent after rollback.');
console.log(`Core-followup access integration: ${assertions}/${assertions} passed on scratch ${database}; rollback verified.`);
