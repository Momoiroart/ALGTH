// Explicit local-only synthetic integration. Never prints tokens/passwords/provider errors.
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
const require=createRequire(new URL('../../package.json',import.meta.url));
const webRequire=createRequire(new URL('../../apps/web/package.json',import.meta.url));
const {createClient}=webRequire('@supabase/supabase-js');
const manifestPath=require.resolve('supabase/package.json');const manifest=require(manifestPath);
const {stdout}=await promisify(execFile)(process.execPath,[join(dirname(manifestPath),manifest.bin.supabase),'status','--output','json'],{cwd:new URL('../..',import.meta.url),windowsHide:true});
let info;try{info=JSON.parse(stdout)}catch{throw new Error('Local CLI status unavailable')}
assert.ok(['127.0.0.1','localhost','[::1]'].includes(new URL(info.API_URL).hostname),'Local backend required');
const publicKey=info.ANON_KEY;const service=createClient(info.API_URL,info.SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const client=()=>createClient(info.API_URL,publicKey,{auth:{persistSession:false,autoRefreshToken:false}});
async function login(email,password='LocalDemo!2026'){const c=client();const result=await c.auth.signInWithPassword({email,password});assert.ok(!result.error,'Synthetic login failed');return result.data.session.access_token}
async function call(name,token,body){const response=await fetch(`${info.API_URL}/functions/v1/${name}`,{method:'POST',headers:{apikey:publicKey,authorization:`Bearer ${token}`,'content-type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(20000)});let data;try{data=await response.json()}catch{throw new Error('Edge returned non-JSON')};return{status:response.status,data}}
const ids=[];let passed=0;const check=(condition,label)=>{assert.ok(condition,label);passed++};
try{
 const admin=await login('demo.admin.a@example.test');const teacher=await login('demo.teacher.other@example.test');const parent=await login('demo.parent.a@example.test');
 const suffix=Date.now().toString(36);const username=`edge-${suffix}`;const class_id='c1000000-0000-4000-8000-000000000001';
 let r=await call('provision-students',teacher,{class_id,students:[{username,display_name:'Synthetic Edge'}]});check(r.status===403,'Other teacher denied');
 r=await call('provision-students',admin,{class_id,students:[{username,display_name:'Synthetic Edge'}]});check(r.status===200&&r.data.cards.length===1,'Provision new student');
 const card=r.data.cards[0];ids.push(card.user_id);let student=await login(`${username}@students.algorithmics.invalid`,card.temporary_password);
 r=await call('change-student-password',student,{password:'12345'});check(r.status===400,'Short password denied');
 r=await call('change-student-password',student,{password:'SyntheticNew!2026'});check(r.status===200,'Student password changed');
 const flags=await service.from('student_profiles').select('must_change_password').eq('user_id',card.user_id).single();check(flags.data?.must_change_password===false,'Forced-change flag cleared after Auth success');
 const rollbackName=`rollback-${suffix}`;
 r=await call('provision-students',admin,{class_id,students:[{username:rollbackName,display_name:'Rollback fixture'},{username,display_name:'Duplicate fixture'}]});check(r.status===409,'Duplicate batch fails');
 const users=await service.auth.admin.listUsers({perPage:1000});check(!users.data.users.some(u=>u.email===`${rollbackName}@students.algorithmics.invalid`),'Earlier batch Auth account compensated');
 r=await call('invite-parent',admin,{student_id:card.user_id,email:'demo.parent.a@example.test'});check(r.status===200&&r.data.token,'Invite generated');const invite=r.data.token;
 const wrong=await login('demo.parent.b@example.test');r=await call('accept-parent-invite',wrong,{token:invite});check(r.status!==200,'Wrong email denied');
 r=await call('accept-parent-invite',parent,{token:invite});check(r.status===200,'Correct parent accepted');r=await call('accept-parent-invite',parent,{token:invite});check(r.status!==200,'Invite replay denied');
 r=await call('reset-student-password',admin,{student_id:card.user_id});check(r.status===200,'Reset generates temporary password');student=await login(`${username}@students.algorithmics.invalid`,r.data.temporary_password);
 r=await call('freeze-account',admin,{user_id:card.user_id,frozen:true});check(r.status===200,'Admin freeze succeeds');
 r=await call('change-student-password',student,{password:'CannotChange!2026'});check(r.status===401||r.status===403,'Frozen student denied');
 r=await call('freeze-account',admin,{user_id:card.user_id,frozen:false});check(r.status===200,'Admin unfreeze succeeds');
 console.log(`Edge integration: ${passed} synthetic assertions passed.`);
}finally{for(const id of ids){const result=await service.auth.admin.deleteUser(id);assert.ok(!result.error,'Synthetic cleanup failed')}}
