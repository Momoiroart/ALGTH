// change-own-password (C4, K20) against the LOCAL stack: real Auth, real Edge runtime, real database.
// It creates Auth users, so it runs only in a coordinated writer window (W4 or later) after 20260930050000 is applied
// and change-own-password and reset-staff-password are served (reset-staff-password needs auth-core cardPassword, from
// relief/migration-edge; without it the function answers 500 server_configuration):
//   node supabase/functions/own-password.integration.mjs --local-exclusive
// Synthetic only. Never prints tokens, passwords or provider messages. Refuses a non-loopback backend. The disposable
// teacher is deleted at the end, also after a failure (its append-only audit rows stay, IDs only).
import assert from 'node:assert/strict';
import {execFile,execFileSync} from 'node:child_process';
import {promisify} from 'node:util';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
if(!process.argv.includes('--local-exclusive'))throw new Error('Pass --local-exclusive: this runner writes Auth users (writer window only)');
const require=createRequire(new URL('../../package.json',import.meta.url));
const webRequire=createRequire(new URL('../../apps/web/package.json',import.meta.url));
const {createClient}=webRequire('@supabase/supabase-js');
const manifestPath=require.resolve('supabase/package.json');const manifest=require(manifestPath);
const {stdout}=await promisify(execFile)(process.execPath,[join(dirname(manifestPath),manifest.bin.supabase),'status','--output','json'],{cwd:new URL('../..',import.meta.url),windowsHide:true});
let info;try{info=JSON.parse(stdout)}catch{throw new Error('Local CLI status unavailable')}
assert.ok(['127.0.0.1','localhost','[::1]'].includes(new URL(info.API_URL).hostname),'Local backend required');
const options={auth:{persistSession:false,autoRefreshToken:false}};
const service=createClient(info.API_URL,info.SERVICE_ROLE_KEY,options);
const client=()=>createClient(info.API_URL,info.ANON_KEY,options);
const authenticated=token=>createClient(info.API_URL,info.ANON_KEY,{...options,global:{headers:{Authorization:`Bearer ${token}`}}});
let passed=0;const check=(condition,label)=>{assert.ok(condition,label);passed++;console.log(`ok ${passed} - ${label}`)};
// The md5 of a person's Auth password hash, read as the database owner in the local container (never printed). It is
// what own_password_change_started keeps (Relief's 08:05 P2 #1), so the checks below compare it, never the hash.
const hashPrint=id=>{
 assert.ok(/^[0-9a-f-]{36}$/.test(id),'unexpected user ID');
 const env={...process.env};if(process.platform==='win32')env.PATH=`C:\\Program Files\\Docker\\Docker\\resources\\bin;${env.PATH??''}`;
 return execFileSync('docker',['exec','-i','supabase_db_algorithmics-thailand','psql','-U','postgres','-d','postgres','-At','-v','ON_ERROR_STOP=1','-c',
  `select md5(coalesce(encrypted_password,'')) from auth.users where id='${id}'`],{env,encoding:'utf8',windowsHide:true}).trim();
};
async function signIn(email,password){const c=client();const result=await c.auth.signInWithPassword({email,password});return{c,ok:!result.error&&!!result.data.session,session:result.data.session}}
async function call(token,body,name='change-own-password'){
 const response=await fetch(`${info.API_URL}/functions/v1/${name}`,{method:'POST',headers:{apikey:info.ANON_KEY,authorization:`Bearer ${token}`,'content-type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(20000)});
 let data;try{data=await response.json()}catch{throw new Error('Edge returned non-JSON')}return{status:response.status,data};
}
const suffix=`${Date.now().toString(36)}${Math.random().toString(36).slice(2,6)}`;
const address=`c4.teacher.${suffix}@example.test`;
const chosen=`river-lamp-${suffix}`;let teacherId;
try {
 const admin=await signIn('demo.admin.a@example.test','LocalDemo!2026');assert.ok(admin.ok,'Synthetic admin login failed');
 const created=await fetch(`${info.API_URL}/functions/v1/provision-teacher`,{method:'POST',headers:{apikey:info.ANON_KEY,authorization:`Bearer ${admin.session.access_token}`,'content-type':'application/json'},body:JSON.stringify({email:address,display_name:`C4 Synthetic ${suffix}`}),signal:AbortSignal.timeout(20000)}).then(r=>r.json());
 teacherId=created.card?.user_id;const card=created.card?.temporary_password;
 check(teacherId&&card,'the admin creates a disposable teacher and gets a card');
 const flag=async()=>(await service.from('profiles').select('must_change_password').eq('id',teacherId).single()).data?.must_change_password;
 check(await flag()===true,'the new teacher is flagged (provision_teacher_record)');
 const printAtStart=hashPrint(teacherId);check(/^[0-9a-f]{32}$/.test(printAtStart),'the Auth hash fingerprint can be read (local owner only)');
 const first=await signIn(address,card);check(first.ok,'the card password signs in');
 const own=await authenticated(first.session.access_token).from('profiles').select('must_change_password').eq('id',teacherId).single();
 check(!own.error&&own.data.must_change_password===true,'the teacher reads the own flag (the web gate)');
 const second=await signIn(address,card);check(second.ok,'a second device signs in with the card');
 // W4 (Relief's P2 #1): the fingerprint rule needs GoTrue to leave the hash alone at sign-in. It would rewrite it with
 // database encryption of Auth secrets on (re-encryption at sign-in); then the resend must be dropped (fail closed).
 check(hashPrint(teacherId)===printAtStart,'two sign-ins with the card leave the Auth password hash unchanged (no rehash at sign-in)');
 const token=first.session.access_token;
 let r=await call(token,{current_password:card,new_password:'garden-99'});
 check(r.status===422&&r.data.error==='weak_password'&&JSON.stringify(r.data.reasons)==='["length"]','9 characters: 422 weak_password [length]');
 r=await call(token,{current_password:card,new_password:card});check(r.status===422&&r.data.error==='same_password','the same password: 422 same_password');
 r=await call(token,{current_password:`${card}x`,new_password:chosen});check(r.status===403&&r.data.error==='current_password_incorrect','a wrong card password: 403');
 const rows=async action=>{const result=await service.from('audit_log').select('detail').eq('action',action).eq('entity_id',teacherId).order('id');assert.ok(!result.error,'audit read failed');return result.data};
 check((await rows('account.password_change_refused')).length===1,'one refusal row');
 // K20: the card sent as the new password with a wrong current one is a wrong current password, never a change.
 r=await call(token,{current_password:`${card}y`,new_password:card});check(r.status===403&&r.data.error==='current_password_incorrect','a wrong current password with the card as the new one: 403');
 check((await rows('account.password_change_refused')).length===2,'counted as a refusal');
 check(await flag()===true,'refusals leave the flag raised');
 check((await signIn(address,card)).ok,'the card still signs in (nothing was changed)');
 r=await call(token,{current_password:card,new_password:chosen});
 check(r.status===200&&r.data.ok===true&&typeof r.data.others_signed_out==='boolean','the card password and a new password: 200');
 check(await flag()===false,'the flag is cleared after Auth accepted the password');
 check((await rows('account.password_change_started')).length===1,'one started row, written before the Auth update');
 check(hashPrint(teacherId)!==printAtStart,'the change wrote a new Auth hash (what own_password_changed compares)');
 check((await rows('account.password_change_attempt')).length===3,'three requests reached the gate, and it wrote one try row for each (the two refusals and the change)');
 check(!(await signIn(address,card)).ok,'the card password no longer works');
 const again=await signIn(address,chosen);check(again.ok,'the new password works');
 const other=await second.c.auth.refreshSession();check(!!other.error,'the other device cannot refresh its session');
 // Pinned for the record (GoTrue's admin password update may end every session, the caller's too): the web signs in
 // again with the new password after a change, so this device stays signed in either way.
 const mine=await first.c.auth.refreshSession();console.log(`# the caller's own refresh after the change: ${mine.error?'refused':'accepted'}; others_signed_out=${r.data.others_signed_out}`);
 // The same form again after the change was recorded: nothing is waiting, so the card is simply a wrong current
 // password (the resend of a lost reply is covered by own-password.test.mjs and staff_first_password.test.sql).
 r=await call(again.session.access_token,{current_password:card,new_password:chosen});
 check(r.status===403&&r.data.error==='current_password_incorrect','the same form after a recorded change: 403, nothing recorded twice');
 check(JSON.stringify((await rows('account.password_changed')).map(row=>row.detail))==='[{"forced":true}]','one change, audited with forced only');
 const weak=await service.auth.admin.updateUserById(teacherId,{password:'garden-99'});
 check(weak.error?.code==='weak_password','GoTrue itself refuses a 9-character admin update (minimum 10 after the W4 restart)');
 const staffOnly=await call((await signIn('demo.student.ready@students.algorithmics.invalid','LocalDemo!2026')).session.access_token,{current_password:'LocalDemo!2026',new_password:chosen});
 check(staffOnly.status===403&&staffOnly.data.error==='adult_required','a student is refused (403 adult_required)');
 // reset-staff-password: an admin gives the teacher a new card (forgotten password, lost card).
 const reset=(token,body)=>call(token,body,'reset-staff-password');
 const demo=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
 r=await reset(again.session.access_token,{user_id:teacherId});check(r.status===403&&r.data.error==='admin_required','a teacher cannot reset (403 admin_required)');
 r=await reset(admin.session.access_token,{user_id:'not-a-uuid'});check(r.status===400&&r.data.error==='invalid_request','a malformed user_id: 400');
 for(const [label,target] of [['the admin itself',demo(1)],['a pupil',demo(5)],['a frozen admin',demo(7)],['an admin of school B',demo(8)],['an unknown ID','00000000-0000-4000-8000-0000000c4c4c']]){
  r=await reset(admin.session.access_token,{user_id:target});check(r.status===403&&r.data.error==='account_not_eligible',`${label}: 403 account_not_eligible`);
 }
 const adminB=await signIn('demo.admin.b@example.test','LocalDemo!2026');assert.ok(adminB.ok,'Synthetic admin B login failed');
 r=await reset(adminB.session.access_token,{user_id:teacherId});check(r.status===403&&r.data.error==='account_not_eligible','an admin of another school: 403 account_not_eligible');
 check((await rows('account.password_reset')).length===0,'the refusals wrote no reset row');
 check(await flag()===false,'the refusals left the flag cleared');
 r=await reset(admin.session.access_token,{user_id:teacherId});const newCard=r.data.card?.temporary_password;
 check(r.status===200&&r.data.ok===true&&r.data.card?.user_id===teacherId&&r.data.card?.email===address&&/^[A-HJ-NP-Z2-9]{12}$/.test(newCard??''),'the admin resets the teacher: 200 with a 12-character card');
 check(await flag()===true,'the reset raised the flag (mark_staff_password_temporary)');
 check(JSON.stringify((await rows('account.password_reset')).map(row=>row.detail))==='[{}]','one reset row, IDs only');
 const resets=await service.from('audit_log').select('id,action,detail').in('action',['account.password_reset','account.password_reset_done']).eq('entity_id',teacherId).order('id');
 check(!resets.error&&resets.data.length===2&&resets.data[1].action==='account.password_reset_done'&&resets.data[1].detail?.reset===resets.data[0].id,
  'the card reached Auth: one done row naming the reset, so the reset is no longer pending');
 check(!(await signIn(address,chosen)).ok,'the chosen password no longer signs in');
 const afterReset=await again.c.auth.refreshSession();check(!!afterReset.error,'the teacher session cannot refresh after the reset (GoTrue ended every session)');
 const fresh=await signIn(address,newCard);check(fresh.ok,'the new card signs in');
 r=await call(fresh.session.access_token,{current_password:newCard,new_password:`${chosen}-2`});
 check(r.status===200&&await flag()===false,'the forced change with the new card: 200, the flag cleared');
 check(JSON.stringify((await rows('account.password_changed')).map(row=>row.detail))==='[{"forced":true},{"forced":true}]','the second change is audited as forced');
 // A paused teacher gets a new card too (Claude's decision, TEAM_CHAT 30 Sep 07:50: a lost phone is paused, then New
 // card, then Resume). The reset sends the password only, so the pause's ban stays until Resume.
 r=await call(admin.session.access_token,{user_id:teacherId,frozen:true},'freeze-account');check(r.status===200,'the admin pauses the teacher');
 const bannedBefore=(await service.auth.admin.getUserById(teacherId)).data.user?.banned_until;
 check(!!bannedBefore&&Date.parse(bannedBefore)>Date.now(),'the pause bans the Auth user');
 r=await reset(admin.session.access_token,{user_id:teacherId});const pausedCard=r.data.card?.temporary_password;
 check(r.status===200&&/^[A-HJ-NP-Z2-9]{12}$/.test(pausedCard??''),'a paused teacher gets a new card: 200 with a 12-character card');
 check((await service.auth.admin.getUserById(teacherId)).data.user?.banned_until===bannedBefore,'the new card leaves the ban exactly as it was');
 check(await flag()===true,'the flag is raised for the paused teacher');
 check(!(await signIn(address,pausedCard)).ok,'while paused, the new card does not sign in');
 r=await call(admin.session.access_token,{user_id:teacherId,frozen:false},'freeze-account');check(r.status===200,'the admin resumes the teacher');
 const resumed=await signIn(address,pausedCard);check(resumed.ok,'after Resume the new card signs in');
 r=await call(resumed.session.access_token,{current_password:pausedCard,new_password:`${chosen}-3`});
 check(r.status===200&&await flag()===false,'the forced change with that card: 200, the flag cleared');
} finally {
 if(teacherId){const removed=await service.auth.admin.deleteUser(teacherId);if(removed.error)console.log('# cleanup failed: delete the disposable C4 teacher by hand');}
}
console.log(`# ${passed} passed`);
