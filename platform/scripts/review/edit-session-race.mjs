// Exclusive local synthetic QA only. Reuses the passing transaction fixture,
// commits its isolated school, then verifies real competing PostgreSQL clients.
import {spawn,execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {assertDemoTarget,PLATFORM_ROOT} from '../demo-target.mjs';
import {join,resolve} from 'node:path';
assertDemoTarget();
const docker='C:/Program Files/Docker/Docker/resources/bin/docker.exe';
const args=['exec','-i','supabase_db_algorithmics-thailand','psql','-U','postgres','-d','postgres','-XqAt','-v','ON_ERROR_STOP=1'];
const k=n=>`89070000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const sql=s=>execFileSync(docker,args,{input:s,encoding:'utf8',windowsHide:true,stdio:['pipe','pipe','pipe'],timeout:30000}).trim();
const clients=[],checks=[];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn){const end=Date.now()+10000;while(!fn()){if(Date.now()>end)throw Error('Race barrier timed out');await sleep(40);}}
function client(label){
 const name=`mixed-qa-${process.pid}-${label}`,child=spawn(docker,args,{windowsHide:true,stdio:['pipe','pipe','pipe']});
 const c={name,child,out:'',err:'',code:null,ended:false};clients.push(c);
 child.stdout.on('data',b=>c.out+=b);child.stderr.on('data',b=>c.err+=b);child.stdin.on('error',()=>{});
 c.done=new Promise((resolve,reject)=>{child.on('error',reject);child.on('close',code=>{c.code=code;c.ended=true;resolve(c);});});
 child.stdin.write(`set application_name='${name}';begin;set local statement_timeout='20s';set local lock_timeout='15s';set local role authenticated;select set_config('request.jwt.claim.sub','${k(2)}',true);\n`);
 return c;
}
async function race(label,first,second,fails=false){
 const a=client(label+'-a');a.child.stdin.write(`${first};select 'held';\n`);
 await until(()=>a.out.includes('held')||a.ended);assert(!a.ended,a.err);
 const b=client(label+'-b');b.child.stdin.write(`${second};select 'finished';\n`);
 await until(()=>b.ended||sql(`select count(*) from pg_stat_activity where application_name='${b.name}' and wait_event_type='Lock' and wait_event='advisory';`)==='1');
 assert(!b.ended,b.err);a.child.stdin.end('commit;\n');await a.done;assert.equal(a.code,0,a.err);
 await until(()=>b.out.includes('finished')||b.ended);
 if(!b.ended)b.child.stdin.end('commit;\n');await b.done;
 if(fails){assert.notEqual(b.code,0);assert.match(b.err,/Session edit changed/);}else assert.equal(b.code,0,b.err);
 checks.push(label);console.log('PASS '+label);
}
let seeded=false;
try{
 assert.equal(sql(`select count(*) from public.classes where org_id='${k(1)}';`),'0');
 const test=readFileSync(join(PLATFORM_ROOT,'supabase/tests/database/mixed_session_edit.test.sql'),'utf8').replaceAll('8e070000','89070000');
 const prelude=test.slice(0,test.indexOf('create temporary table plans')).replace("values(pg_temp.k(1),'Synthetic mixed booking school');","values(pg_temp.k(1),'Synthetic mixed booking school') on conflict(id) do nothing;");
 sql(prelude+'\ncommit;');seeded=true;
 const preview=n=>JSON.parse(sql(`begin;set local role authenticated;select set_config('request.jwt.claim.sub','${k(2)}',true);select public.preview_session_edit('${k(n)}','2026-09-10 09:30+07','2026-09-10 11:00+07','${k(20)}','${k(3)}',true,'highest');rollback;`).split('\n').at(-1));
 const plans=[preview(40),preview(41)];assert(plans.every(p=>p.issues.length===0));
 const save=(n,request,plan)=>`select public.save_session_edit('${k(request)}','${k(n)}','2026-09-10 09:30+07','2026-09-10 11:00+07','${k(20)}','${k(3)}',true,'highest',$json$${JSON.stringify(plan.settings)}$json$::jsonb,true)`;
 await race('competing-edit-previews',save(40,100,plans[0]),save(41,101,plans[1]),true);
 assert.equal(sql(`select count(*) from public.sessions where org_id='${k(1)}' and mixed_group_id is not null;`),'2');
 assert.equal(sql(`select count(*) from public.session_booking_batches where org_id='${k(1)}';`),'1');
 await race('same-edit-receipt-replay',save(40,100,plans[0]),save(40,100,plans[0]));
 assert.equal(sql(`select count(*) from public.audit_log where org_id='${k(1)}' and action='session.edited';`),'1');
}finally{
 for(const c of clients){if(!c.ended){sql(`select pg_terminate_backend(pid) from pg_stat_activity where application_name='${c.name}';`);c.child.stdin.destroy();await c.done;}}
 if(seeded){
 sql(`begin;delete from public.payouts where org_id='${k(1)}';delete from public.pay_periods where org_id='${k(1)}';delete from public.teaching_logs where org_id='${k(1)}';delete from public.session_booking_batches where org_id='${k(1)}';delete from public.sessions where org_id='${k(1)}';delete from public.classes where org_id='${k(1)}';delete from public.rooms where org_id='${k(1)}';delete from public.pay_rates where org_id='${k(1)}';delete from auth.users where id in('${k(2)}','${k(3)}','${k(4)}');commit;`);
 assert.equal(sql(`select count(*) from public.classes where org_id='${k(1)}';`),'0');}
 writeFileSync(resolve(PLATFORM_ROOT,'../../../review/2026-10-07_0250_edit-mixed-session/checks/edit-races.json'),JSON.stringify({checks,cleaned:seeded},null,2));
}
