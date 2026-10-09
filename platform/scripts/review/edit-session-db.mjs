// One-time Owner-approved local QA. No reset, remote connection or real data.
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {assertDemoTarget,parseDemoConfig,PLATFORM_ROOT} from '../demo-target.mjs';
const docker='C:/Program Files/Docker/Docker/resources/bin/docker.exe';
const config=parseDemoConfig(readFileSync(join(PLATFORM_ROOT,'supabase/config.toml'),'utf8'));
const backup=resolve(PLATFORM_ROOT,'../../../backups/20261007-0250-edit-mixed-session');
const checks=resolve(PLATFORM_ROOT,'../../../review/2026-10-07_0250_edit-mixed-session/checks');
const tables=['classes','rooms','sessions','class_members','class_lesson_access','teaching_logs','attendance','lesson_progress','code_snapshots','predictions','notebook_entries','xp_ledger','inventory','world_placements','student_achievements','teacher_notes','guardian_links','user_roles','pay_rates','pay_periods','payouts','session_booking_batches','class_operations_details'];
export function sql(input){assertDemoTarget();return execFileSync(docker,['exec','-i',config.container,'psql','-U','postgres','-d','postgres','-X','-q','-At','-v','ON_ERROR_STOP=1'],{input,encoding:'utf8',windowsHide:true,timeout:120000,maxBuffer:20000000,stdio:['pipe','pipe','pipe']});}
function fingerprints(){return Object.fromEntries(tables.map(table=>[table,sql(`select count(*)||'|'||md5(coalesce(string_agg(j::text,E'\n' order by j::text),'')) from (select to_jsonb(t)-array['room_share_requested','mixed_group_id','mixed_pay_mode'] as j from public.${table} t) q;`).trim()]));}
function testSql(name){if(!/^[a-zA-Z0-9_-]+\.test\.sql$/.test(name))throw Error('Invalid test name');return readFileSync(join(PLATFORM_ROOT,'supabase/tests/database',name),'utf8');}
const action=process.argv[2];
try {
 assertDemoTarget();mkdirSync(checks,{recursive:true});
 if(action==='backup'){
  if(existsSync(join(backup,'demo.dump')))throw Error('Backup already exists');mkdirSync(backup,{recursive:true});
  const dump=execFileSync(docker,['exec',config.container,'pg_dump','-U','postgres','-d','postgres','-Fc'],{windowsHide:true,maxBuffer:100000000,stdio:['ignore','pipe','pipe']});
  let listing;
  try { listing=execFileSync(docker,['exec','-i',config.container,'pg_restore','--list'],{input:dump,encoding:'utf8',windowsHide:true,maxBuffer:2000000,stdio:['pipe','pipe','pipe']}); }
  catch(error) { // Windows can report pipe EOF after pg_restore has successfully read the TOC and exited early.
   if(error.code!=='EOF'||error.status!==0||error.stderr?.length||!error.stdout?.length)throw error;
   listing=error.stdout.toString();
  }
  if(!listing.includes('TABLE DATA public code_snapshots'))throw Error('Archive readback failed');
  writeFileSync(join(backup,'demo.dump'),dump);writeFileSync(join(backup,'backup.json'),JSON.stringify({bytes:dump.length,sha256:createHash('sha256').update(dump).digest('hex'),readback:true},null,2));
  writeFileSync(join(backup,'domain-before.json'),JSON.stringify(fingerprints(),null,2));console.log('Guarded demo archive/readback and 23 domain fingerprints saved');

 }else if(action==='validate'||action==='apply'){
  if(!existsSync(join(backup,'demo.dump')))throw Error('Backup required');
  const name='20261007030000_mixed_session_edit.sql',body=readFileSync(join(PLATFORM_ROOT,'supabase/migrations',name),'utf8');
  const hash=createHash('sha256').update(body).digest('hex'),gate=join(checks,'edit-gate.json');
  if(action==='validate'){
   const test=testSql('mixed_session_edit.test.sql').replace(/^begin;\s*$/m,'').replace(/^rollback;\s*$/m,'');
   const out=sql('begin;\n'+body+'\n'+test+'\nrollback;');writeFileSync(join(checks,'preapply.log'),out);
   if(/(^|\n)(not ok|Bail out!)/m.test(out))throw Error('Edit rollback gate failed');
   writeFileSync(gate,JSON.stringify({hash,passed:true}));console.log(out);
  }else{
   const prior=JSON.parse(readFileSync(gate,'utf8'));if(!prior.passed||prior.hash!==hash)throw Error('Exact passing edit gate required');
   sql('begin;\n'+body+`\ninsert into supabase_migrations.schema_migrations(version,name,statements) values('20261007030000','mixed_session_edit',array[$body$${body}$body$]);notify pgrst,'reload schema';commit;`);console.log('Checked edit migration installed');
  }
 }else if(action==='test'){
  for(const name of process.argv.slice(3)){const out=sql(testSql(name));writeFileSync(join(checks,name+'.log'),out);if(/(^|\n)(not ok|Bail out!)/m.test(out))throw Error('pgTAP failed: '+name);console.log(name+': '+out.match(/1\.\.\d+/g)?.at(-1));}
 }else if(action==='preserve'){
  const before=JSON.parse(readFileSync(join(backup,'domain-before.json'),'utf8')),after=fingerprints();writeFileSync(join(backup,'domain-after.json'),JSON.stringify(after,null,2));
  const changed=tables.filter(t=>before[t]!==after[t]);writeFileSync(join(checks,'preservation.json'),JSON.stringify({tables:tables.length,changed},null,2));if(changed.length)throw Error('Changed domains: '+changed.join(','));console.log('All 23 original domain fingerprints unchanged');
 }else if(action)throw Error('Unknown action');
}catch(error){if(error.stdout)writeFileSync(join(checks,'failure.stdout.log'),error.stdout);if(error.stderr)writeFileSync(join(checks,'failure.stderr.log'),error.stderr);console.error(error.status!==undefined?'Local SQL failed; inspect synthetic failure receipts':error.message);process.exitCode=1;}
