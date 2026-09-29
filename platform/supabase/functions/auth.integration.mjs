// Explicit local-only synthetic integration. Never prints tokens/passwords/provider errors.
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
import {assertDemoTarget,supabaseCliArgs,supabaseCliEnv} from '../../scripts/demo-target.mjs';
const require=createRequire(new URL('../../package.json',import.meta.url));
const webRequire=createRequire(new URL('../../apps/web/package.json',import.meta.url));
const {createClient}=webRequire('@supabase/supabase-js');
const manifestPath=require.resolve('supabase/package.json');const manifest=require(manifestPath);
const {stdout}=await promisify(execFile)(process.execPath,[join(dirname(manifestPath),manifest.bin.supabase),...supabaseCliArgs(['status','--output','json'])],{cwd:new URL('../..',import.meta.url),env:supabaseCliEnv(),windowsHide:true});// config.toml's stack only
let info;try{info=JSON.parse(stdout)}catch{throw new Error('Local CLI status unavailable')}
assert.ok(['127.0.0.1','localhost','[::1]'].includes(new URL(info.API_URL).hostname),'Local backend required');
assertDemoTarget({apiUrl:info.API_URL});// demo stack only, no real-data marker (DATA_RULES rule 9)
const publicKey=info.ANON_KEY;const service=createClient(info.API_URL,info.SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const client=()=>createClient(info.API_URL,publicKey,{auth:{persistSession:false,autoRefreshToken:false}});
const authenticated=token=>createClient(info.API_URL,publicKey,{global:{headers:{Authorization:`Bearer ${token}`}},auth:{persistSession:false,autoRefreshToken:false}});
async function login(email,password='LocalDemo!2026'){const c=client();const result=await c.auth.signInWithPassword({email,password});assert.ok(!result.error,'Synthetic login failed');return result.data.session.access_token}
async function call(name,token,body){const response=await fetch(`${info.API_URL}/functions/v1/${name}`,{method:'POST',headers:{apikey:publicKey,authorization:`Bearer ${token}`,'content-type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(20000)});let data;try{data=await response.json()}catch{throw new Error('Edge returned non-JSON')};return{status:response.status,data}}
const ids=[];const classIds=[];const sessionIds=[];let passed=0;const check=(condition,label)=>{assert.ok(condition,label);passed++};
const rememberCards=result=>{for(const card of result.data.cards??[])if(card.user_id&&!ids.includes(card.user_id))ids.push(card.user_id)};
async function findSyntheticAuth(email){
 for(let page=1;page<=100;page++){
  const result=await service.auth.admin.listUsers({page,perPage:1000});assert.ok(!result.error,'Synthetic Auth inventory failed');
  const match=result.data.users.find(user=>user.email===email);if(match)return match;
  if(result.data.users.length<1000)return null;
 }
 throw new Error('Synthetic Auth inventory exceeded test limit');
}
async function assertTeacherProvisionDenied(teacher,classId,username){
 const provision=await call('provision-students',teacher,{class_id:classId,students:[{username,display_name:'Synthetic denied child'}]});rememberCards(provision);
 // Inspect all Auth pages before asserting denial, so a mistakenly created identity is still cleaned up.
 const orphan=await findSyntheticAuth(`${username}@students.algorithmics.invalid`);if(orphan&&!ids.includes(orphan.id))ids.push(orphan.id);
 check(provision.status===403,'Only admins can provision pupil accounts');
 check(provision.data.error==='admin_required','Teacher provisioning is denied by the Edge role guard before its provisioning transaction');
 check(!orphan,'Denied provisioning leaves no orphan Auth identity');
 const blockedProfile=await service.from('student_profiles').select('user_id').eq('username',username);
 check(!blockedProfile.error&&blockedProfile.data.length===0,'Denied provisioning leaves no pupil profile');
}
async function pendingClassAccountCases(admin,teacher,teacherId,suffix){
 const org='11111111-1111-4111-8111-111111111111';const adminClient=authenticated(admin);const teacherClient=authenticated(teacher);
 const before=await teacherClient.from('classes').select('id').eq('teacher_id',teacherId);
 check(!before.error&&before.data.length===0,'Disposable teacher starts with no assigned class');
 const created=await teacherClient.rpc('create_unscheduled_class_session',{p_name:`Synthetic pending Edge ${suffix}`,p_starts_at:'2025-04-12T03:00:00Z',p_minutes:60,p_room:null});
 if(created.data?.id)sessionIds.push(created.data.id);if(created.data?.class_id)classIds.push(created.data.class_id);
 check(!created.error&&created.data?.id&&created.data?.class_id,'Classless teacher creates urgent class and meeting through actual RPC');
 const pendingId=created.data.class_id;
 const pending=await service.from('classes').select('org_id,teacher_id,needs_admin_review').eq('id',pendingId).single();
 check(!pending.error&&pending.data.org_id===org&&pending.data.teacher_id===teacherId&&pending.data.needs_admin_review===true,'Urgent RPC marks the owned class pending review');
 const username=`pending-${suffix}`;const address=`${username}@students.algorithmics.invalid`;
 const child=await call('provision-students',admin,{class_id:pendingId,students:[{username,display_name:'Synthetic pending child'}]});rememberCards(child);
 check(child.status===200&&child.data.cards?.length===1,'Admin can provision a pupil into a pending class');
 const childId=child.data.cards[0].user_id;
 const membership=await service.from('class_members').select('class_id').eq('student_id',childId);
 check(!membership.error&&membership.data.length===1&&membership.data[0].class_id===pendingId,'Disposable pupil belongs only to pending class');
 const student=await login(address,child.data.cards[0].temporary_password);let preservedPassword='SyntheticPending!2026';
 const ownPassword=await call('change-student-password',student,{password:preservedPassword});check(ownPassword.status===200,'Disposable pupil chooses a password before denied resets');
 async function snapshot(){
  const flags=await service.from('student_profiles').select('must_change_password,onboarding_complete').eq('user_id',childId).single();
  const profile=await service.from('profiles').select('status').eq('id',childId).single();
  const invites=await service.from('parent_invites').select('id').eq('student_id',childId).order('id');
  assert.ok(!flags.error&&!profile.error&&!invites.error,'Synthetic account state read failed');
  return JSON.stringify({flags:flags.data,status:profile.data.status,invites:invites.data.map(row=>row.id)});
 }
 async function assertPendingDenied(stage){
  const state=await snapshot();const blockedUsername=`blocked-${stage}-${suffix}`;
  await assertTeacherProvisionDenied(teacher,pendingId,blockedUsername);
  const reset=await call('reset-student-password',teacher,{student_id:childId});check(reset.status===403,'Pending membership cannot authorize teacher password reset');
  const invite=await call('invite-parent',teacher,{student_id:childId,email:`pending-parent-${suffix}@example.test`});check(invite.status===403,'Pending membership cannot authorize teacher parent invitation');
  const freeze=await call('freeze-account',teacher,{user_id:childId,frozen:true});check(freeze.status===403,'Teacher cannot freeze pending pupil');
  check(await snapshot()===state,'Denied operations preserve account flags, status and invitations');
  await login(address,preservedPassword);check(true,'Denied reset preserves the disposable pupil password');
 }
 await assertPendingDenied('only');
 const adminReset=await call('reset-student-password',admin,{student_id:childId});check(adminReset.status===200&&adminReset.data.temporary_password,'Admin can reset a pupil in a pending class');
 preservedPassword=adminReset.data.temporary_password;await login(address,preservedPassword);check(true,'Admin reset on pending class produces a usable credential');
 const adminInvite=await call('invite-parent',admin,{student_id:childId,email:`pending-parent-${suffix}@example.test`});check(adminInvite.status===200&&adminInvite.data.token,'Admin can invite a parent while class is pending');
 const reviewedId=crypto.randomUUID();classIds.push(reviewedId);
 const reviewed=await adminClient.from('classes').insert({id:reviewedId,org_id:org,name:`Synthetic reviewed Edge ${suffix}`,teacher_id:teacherId,status:'active'}).select('needs_admin_review').single();
 check(!reviewed.error&&reviewed.data.needs_admin_review===false,'Authenticated admin assigns an unrelated reviewed class');
 await assertPendingDenied('other');
 const confirmed=await adminClient.from('classes').update({needs_admin_review:false}).eq('id',pendingId).select('teacher_id,needs_admin_review').single();
 check(!confirmed.error&&confirmed.data.teacher_id===teacherId&&confirmed.data.needs_admin_review===false,'Authenticated admin confirms the pending class');
 await assertTeacherProvisionDenied(teacher,pendingId,`confirmed-${suffix}`);
 const allowed=await call('provision-students',admin,{class_id:pendingId,students:[{username:`confirmed-${suffix}`,display_name:'Synthetic confirmed child'}]});rememberCards(allowed);
 check(allowed.status===200&&allowed.data.cards?.length===1,'Admin can provision after class confirmation using the denied teacher-request username');
 const reset=await call('reset-student-password',teacher,{student_id:childId});check(reset.status===200&&reset.data.temporary_password,'Same teacher can reset admin-added pupil after confirmation');
 await login(address,reset.data.temporary_password);check(true,'Confirmed-class teacher reset produces a usable credential');
 const invite=await call('invite-parent',teacher,{student_id:childId,email:`pending-parent-${suffix}@example.test`});check(invite.status===200&&invite.data.token,'Same teacher can invite admin-added pupil parent after confirmation');
}
try{
 const admin=await login('demo.admin.a@example.test');const teacher=await login('demo.teacher.other@example.test');const parent=await login('demo.parent.a@example.test');
 const suffix=Date.now().toString(36);const username=`edge-${suffix}`;const class_id='c1000000-0000-4000-8000-000000000001';
 const teacherEmail=`teacher-${suffix}@example.test`;
 let staff=await call('provision-teacher',teacher,{email:teacherEmail,display_name:'Synthetic teacher'});check(staff.status===403,'Teacher cannot create staff');
 staff=await call('provision-teacher',parent,{email:teacherEmail,display_name:'Synthetic teacher'});check(staff.status===403,'Parent cannot create staff');
 staff=await call('provision-teacher',admin,{email:teacherEmail,display_name:'Synthetic teacher'});check(staff.status===200&&staff.data.card?.user_id,'Admin creates teacher');
 ids.push(staff.data.card.user_id);const newTeacher=await login(teacherEmail,staff.data.card.temporary_password);check(true,'Created teacher can sign in');
 const role=await service.from('user_roles').select('role,org_id').eq('user_id',staff.data.card.user_id);check(role.data?.length===1&&role.data[0].role==='teacher'&&role.data[0].org_id==='11111111-1111-4111-8111-111111111111','New teacher has only own-org teacher role');
 const duplicate=await call('provision-teacher',admin,{email:teacherEmail,display_name:'Duplicate'});check(duplicate.status===409,'Duplicate teacher email not changed');await login(teacherEmail,staff.data.card.temporary_password);check(true,'Duplicate attempt preserves teacher password');
 await pendingClassAccountCases(admin,newTeacher,staff.data.card.user_id,suffix);
 const pausedClass=crypto.randomUUID();const pausedSetup=await service.from('classes').insert({id:pausedClass,org_id:'11111111-1111-4111-8111-111111111111',name:'Synthetic paused Edge class',teacher_id:'00000000-0000-4000-8000-000000000003',status:'paused'});assert.ok(!pausedSetup.error,'Paused fixture setup');classIds.push(pausedClass);
 await assertTeacherProvisionDenied(teacher,pausedClass,`paused-${suffix}`);
 const pausedChild=await call('provision-students',admin,{class_id:pausedClass,students:[{username:`paused-${suffix}`,display_name:'Synthetic paused child'}]});rememberCards(pausedChild);check(pausedChild.status===200&&pausedChild.data.cards?.length===1,'Admin provisions paused class using the denied teacher-request username');
 const pausedReset=await call('reset-student-password',teacher,{student_id:pausedChild.data.cards[0].user_id});check(pausedReset.status===200,'Assigned teacher resets paused child');
 const pausedInvite=await call('invite-parent',teacher,{student_id:pausedChild.data.cards[0].user_id,email:'demo.parent.a@example.test'});check(pausedInvite.status===200,'Assigned teacher invites paused child parent');
 const archivedSetup=await service.from('classes').update({status:'archived'}).eq('id',pausedClass);assert.ok(!archivedSetup.error,'Archive fixture setup');
 const archivedReset=await call('reset-student-password',teacher,{student_id:pausedChild.data.cards[0].user_id});check(archivedReset.status===403,'Archived class does not grant teacher account access');
 await assertTeacherProvisionDenied(teacher,class_id,username);
 let r=await call('provision-students',admin,{class_id,students:[{username,display_name:'Synthetic Edge'}]});check(r.status===200&&r.data.cards.length===1,'Provision new student');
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
}finally{
 // Sessions/classes must go before their disposable teacher; pupils before their teacher-created invitations.
 // Audit history is append-only and intentionally retained with synthetic entity IDs.
 const cleanupErrors=[];
 for(const id of sessionIds){const result=await service.from('sessions').delete().eq('id',id);if(result.error)cleanupErrors.push('session')}
 for(const id of classIds){const result=await service.from('classes').delete().eq('id',id);if(result.error)cleanupErrors.push('class')}
 for(const id of [...ids].reverse()){const result=await service.auth.admin.deleteUser(id);if(result.error)cleanupErrors.push('account')}
 assert.ok(cleanupErrors.length===0,`Synthetic cleanup failed (${cleanupErrors.join(', ')})`);
}
