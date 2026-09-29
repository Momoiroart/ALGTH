import test from 'node:test';
import assert from 'node:assert/strict';
import {password,username,email,hash,secret,boundedJson,cors,NOLOGIN_EMAIL_DOMAIN,inEmailDomain} from './auth-core.mjs';
import {createHandler} from './handler.mjs';
const id='11111111-1111-4111-8111-111111111111';
const settings={origins:'http://127.0.0.1:5175',studentDomain:'students.algorithmics.local'};
const request=(body={},headers={})=>new Request('http://localhost/function',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer synthetic',...headers},body:JSON.stringify(body)});
function fixture({roles=['student'],status='active',authError=false,updateError=false,rpcError=false,createError=false,cleanupError=false,cleanupThrows=false,createdUserId=id,classStatus='active',classOrg=id,classTeacher=id,classNeedsReview=false,extraClasses=[],targetOrg=id,targetRoles=['student'],member=true,memberStudent='33333333-3333-4333-8333-333333333333',targetStatus='active',classPlatform='ours',auditError=false}={}) {
 const calls=[];const target={status:targetStatus};
 const classRecord={id,org_id:classOrg,status:classStatus,teacher_id:classTeacher,needs_admin_review:classNeedsReview,learning_platform:classPlatform};
 const client={auth:{getUser:async()=>authError?{error:{}}:{data:{user:{id,email:'parent@example.test',email_confirmed_at:'2026-01-01'}}},admin:{
 updateUserById:async(...args)=>{calls.push(['auth-update',...args]);return updateError?{error:{message:'private_provider_message'}}:{data:{user:{id}}}},
 createUser:async(value)=>{calls.push(['create',value]);return createError?{error:{message:'private_duplicate_provider_message'},data:{user:{id:createdUserId}}}:{data:{user:{id:createdUserId}}}},deleteUser:async(user)=>{calls.push(['delete',user]);if(cleanupThrows)throw new Error('private_cleanup_provider_message');return cleanupError?{error:{message:'private_cleanup_provider_message'}}:{data:{}}}}},
 rpc:async(name,args)=>{calls.push(['rpc',name,args]);return rpcError?{error:{}}:{data:null}},
 from:table=>{let operation='select',selection='*',change;const filters=new Map();const query={select(columns='*'){selection=columns;return query},eq(key,value){filters.set(key,[value]);return query},in(key,values){filters.set(key,values);return query},update(value){operation='update';change=value;selection=null;calls.push([table,'update',value]);return query},insert(value){operation='insert';calls.push([table,'insert',value]);return query},single(){return Promise.resolve(queryResult(true))},then(resolve,reject){return Promise.resolve(queryResult(false)).then(resolve,reject)}};
 function queryResult(single){
  const one=key=>filters.get(key)?.[0];
  // Any profile other than the actor is the target; a conditional update changes it only when all filters match.
  if(table==='profiles'&&operation==='update'){
   target.where=Object.fromEntries([...filters].map(([key,values])=>[key,values[0]]));
   const hit=filters.has('id')&&(one('org_id')??targetOrg)===targetOrg&&(one('status')??target.status)===target.status;if(hit)target.status=change.status;
   return{data:selection&&(hit?[{id:one('id')}]:[])};
  }
  if(table==='audit_log'&&auditError)return{error:{message:'private_audit_provider_message'}};
  if(operation!=='select')return{data:null};
  if(table==='profiles')return{data:one('id')===id?{id,org_id:id,status}:{id:one('id'),org_id:targetOrg,status:target.status}};
  if(table==='user_roles')return{data:(filters.get('user_id')?.[0]===id?roles:targetRoles).map(role=>({role}))};
  if(table==='student_profiles')return{data:{user_id:filters.get('user_id')?.[0]??id,org_id:targetOrg}};
  if(table==='class_members'){
   const membership={class_id:id,org_id:targetOrg,student_id:memberStudent};
   return{data:member&&[...filters].every(([key,values])=>values.includes(membership[key]))?[{class_id:id}]:[]};
  }
  if(table==='classes'){
   const rows=[classRecord,...extraClasses].filter(row=>[...filters].every(([key,values])=>values.includes(row[key])));
   const projected=rows.map(row=>selection==='*'?{...row}:Object.fromEntries(selection.split(',').map(key=>[key,row[key]])));
   return{data:single?projected[0]:projected};
  }
  return{data:[]};
 }return query}};
 return{client,calls,classRecord,target};
}
test('password bounds and username normalization are explicit',()=>{assert.equal(password('123456'),'123456');for(const v of ['12345','x'.repeat(129),'abc\nxyz'])assert.throws(()=>password(v));assert.equal(username('child-01'),'child-01');for(const v of ['Xchild','a','x@y'])assert.throws(()=>username(v));assert.equal(email(' PARENT@example.test '),'parent@example.test')});
test('tokens are random and only SHA256 digest is stored',async()=>{const one=secret(),two=secret();assert.match(one,/^[a-f0-9]{48}$/);assert.notEqual(one,two);assert.match(await hash(one),/^[a-f0-9]{64}$/);assert.notEqual(await hash(one),one)});
test('CORS exact match rejects suffix and reflects only configured origin',()=>{assert.equal(cors(request({}, {origin:settings.origins}),settings.origins)['Access-Control-Allow-Origin'],settings.origins);assert.throws(()=>cors(request({}, {origin:settings.origins+'.evil'}),settings.origins))});
test('JSON body bounds reject oversized input without echo',async()=>{await assert.rejects(boundedJson(request({text:'x'.repeat(33000)})),/request_too_large/);await assert.rejects(boundedJson(new Request('http://local',{method:'POST',headers:{'content-type':'application/json'},body:'private invalid json'})),/invalid_json/)});
test('JWT is verified before any data mutation',async()=>{const f=fixture({authError:true});const res=await createHandler('change-student-password',f.client,settings)(request({password:'abcdef'}));assert.equal(res.status,401);assert.deepEqual(f.calls,[])});
test('frozen account cannot change password',async()=>{const f=fixture({status:'frozen'});assert.equal((await createHandler('change-student-password',f.client,settings)(request({password:'abcdef'}))).status,403);assert.deepEqual(f.calls,[])});
test('successful password update precedes clearing forced-change flag',async()=>{const f=fixture();assert.equal((await createHandler('change-student-password',f.client,settings)(request({password:'abcdef'}))).status,200);assert.equal(f.calls[0][0],'auth-update');assert.deepEqual(f.calls[1],['student_profiles','update',{must_change_password:false}])});
test('failed Auth update never clears flag or returns provider details',async()=>{const f=fixture({updateError:true});const res=await createHandler('change-student-password',f.client,settings)(request({password:'abcdef'}));assert.equal(res.status,409);assert.equal(f.calls.length,1);assert.deepEqual(await res.json(),{error:'operation_failed'})});
test('student cannot provision class accounts',async()=>{const f=fixture();assert.equal((await createHandler('provision-students',f.client,settings)(request({class_id:id,students:[{username:'child-01',display_name:'Synthetic'}]}))).status,403);assert.deepEqual(f.calls,[])});
test('provision failure compensates Auth user creation',async()=>{const f=fixture({roles:['admin'],rpcError:true});const res=await createHandler('provision-students',f.client,settings)(request({class_id:id,students:[{username:'child-01',display_name:'Synthetic'}]}));assert.equal(res.status,409);assert.equal(f.calls[0][0],'create');assert.equal(f.calls.at(-1)[0],'delete')});
test('bulk duplicate names fail before user creation',async()=>{const f=fixture({roles:['admin']});const row={username:'child-01',display_name:'Synthetic'};const res=await createHandler('provision-students',f.client,settings)(request({class_id:id,students:[row,row]}));assert.equal(res.status,400);assert.deepEqual(f.calls,[])});
test('parent acceptance sends only hash and server-verified identity to transaction',async()=>{const f=fixture();const token=secret();const res=await createHandler('accept-parent-invite',f.client,settings)(request({token,user_id:'forged'}));assert.equal(res.status,200);assert.deepEqual(f.calls,[['rpc','accept_parent_token',{p_user:id,p_hash:await hash(token)}]])});
test('teacher cannot freeze accounts',async()=>{const f=fixture({roles:['teacher']});assert.equal((await createHandler('freeze-account',f.client,settings)(request({user_id:id,frozen:true}))).status,403);assert.deepEqual(f.calls,[])});
test('admin cannot freeze themselves',async()=>{const f=fixture({roles:['admin']});assert.equal((await createHandler('freeze-account',f.client,settings)(request({user_id:id,frozen:true}))).status,400);assert.deepEqual(f.calls,[])});
test('admin cannot freeze themselves through an upper-case copy of their id',async()=>{
 const self='abcdef01-2345-4678-89ab-cdef01234567';const f=fixture({roles:['admin'],targetRoles:['admin']});
 f.client.auth.getUser=async()=>({data:{user:{id:self,email:'admin@example.test',email_confirmed_at:'2026-01-01'}}});
 const response=await createHandler('freeze-account',f.client,settings)(request({user_id:self.toUpperCase(),frozen:true}));
 assert.equal(response.status,400);assert.deepEqual(f.calls,[]);
});

test('parent acceptance maps the exact database staff refusal to a safe 403 code',async()=>{
 const f=fixture();const token=secret();
 f.client.rpc=async(name,args)=>{f.calls.push(['rpc',name,args]);return{error:{code:'42501',message:'Staff accounts cannot be parents',details:'private_database_detail',hint:'private_database_hint'}}};
 const response=await createHandler('accept-parent-invite',f.client,settings)(request({token,user_id:'forged'},{origin:settings.origins}));
 assert.equal(response.status,403);
 assert.deepEqual(await response.json(),{error:'staff_account'});
 assert.equal(response.headers.get('Cache-Control'),'no-store');
 assert.equal(response.headers.get('Access-Control-Allow-Origin'),settings.origins);
 assert.deepEqual(f.calls,[['rpc','accept_parent_token',{p_user:id,p_hash:await hash(token)}]]);
});

test('parent acceptance preserves generic errors unless both database code and message match',async()=>{
 for(const error of [
  {code:'42501',message:'Invalid invitation'},
  {code:'23514',message:'Staff accounts cannot be parents'},
  {code:'42501',message:'Staff accounts cannot be parents: private detail'},
  {message:'Staff accounts cannot be parents'},
  {code:'42501'},
 ]) {
  const f=fixture();const token=secret();
  f.client.rpc=async(name,args)=>{f.calls.push(['rpc',name,args]);return{error}};
  const response=await createHandler('accept-parent-invite',f.client,settings)(request({token,error:'staff_account'}));
  assert.equal(response.status,409);
  assert.deepEqual(await response.json(),{error:'operation_failed'});
  assert.deepEqual(f.calls,[['rpc','accept_parent_token',{p_user:id,p_hash:await hash(token)}]]);
 }
});

test('parent acceptance keeps thrown transport failures generic without exposing their message',async()=>{
 const f=fixture();const token=secret();
 f.client.rpc=async(name,args)=>{f.calls.push(['rpc',name,args]);throw new Error('Staff accounts cannot be parents')};
 const response=await createHandler('accept-parent-invite',f.client,settings)(request({token}));
 assert.equal(response.status,500);
 assert.deepEqual(await response.json(),{error:'operation_failed'});
 assert.deepEqual(f.calls,[['rpc','accept_parent_token',{p_user:id,p_hash:await hash(token)}]]);
});

const teacherBody={email:'new.teacher@example.test',display_name:'Synthetic Teacher'};
const newTeacherId='22222222-2222-4222-8222-222222222222';
test('teacher provisioning permits only an active authenticated admin',async()=>{
 for(const roles of [['student'],['parent'],['teacher']]) {
  const f=fixture({roles});const response=await createHandler('provision-teacher',f.client,settings)(request(teacherBody));
  assert.equal(response.status,403);assert.deepEqual(await response.json(),{error:'admin_required'});assert.deepEqual(f.calls,[]);
 }
 const frozen=fixture({roles:['admin'],status:'frozen'});
 assert.equal((await createHandler('provision-teacher',frozen.client,settings)(request(teacherBody))).status,403);
 assert.deepEqual(frozen.calls,[]);
 const invalidJwt=fixture({roles:['admin'],authError:true});
 assert.equal((await createHandler('provision-teacher',invalidJwt.client,settings)(request(teacherBody))).status,401);
 assert.deepEqual(invalidJwt.calls,[]);
});
test('teacher inputs are bounded before Auth user creation',async()=>{
 for(const body of [{...teacherBody,email:'broken'},{...teacherBody,display_name:' '},{...teacherBody,display_name:'x'.repeat(101)},{...teacherBody,email:`child@${settings.studentDomain}`}]) {
  const f=fixture({roles:['admin']});assert.equal((await createHandler('provision-teacher',f.client,settings)(request(body))).status,400);assert.deepEqual(f.calls,[]);
 }
});
test('new teacher identity and admin actor come from verified server values, never foreign request IDs',async()=>{
 const f=fixture({roles:['admin'],createdUserId:newTeacherId});
 const response=await createHandler('provision-teacher',f.client,settings)(request({...teacherBody,email:' NEW.TEACHER@example.test ',display_name:' Synthetic Teacher ',org_id:newTeacherId,user_id:id,p_actor:newTeacherId}));
 assert.equal(response.status,200);const body=await response.json();
 assert.equal(body.card.user_id,newTeacherId);assert.equal(body.card.email,'new.teacher@example.test');assert.match(body.card.temporary_password,/^[a-f0-9]{24}$/);
 assert.equal(f.calls[0][0],'create');assert.equal(f.calls[0][1].email,'new.teacher@example.test');assert.equal(f.calls[0][1].email_confirm,true);
 assert.equal(f.calls[0][1].password,body.card.temporary_password);
 assert.deepEqual(f.calls[1],['rpc','provision_teacher_record',{p_actor:id,p_user:newTeacherId,p_name:'Synthetic Teacher'}]);
 assert.equal(f.calls.some(call=>call[0]==='delete'),false);
});
test('foreign-org or other rejected teacher-record transaction compensates only the fresh Auth identity',async()=>{
 const f=fixture({roles:['admin'],createdUserId:newTeacherId,rpcError:true});
 const response=await createHandler('provision-teacher',f.client,settings)(request({...teacherBody,user_id:id}));
 assert.equal(response.status,409);assert.deepEqual(await response.json(),{error:'operation_failed'});
 assert.deepEqual(f.calls.at(-1),['delete',newTeacherId]);
 assert.equal(f.calls.some(call=>call[0]==='delete'&&call[1]===id),false);
});
test('duplicate existing teacher email failure never deletes or resets that existing Auth account',async()=>{
 const f=fixture({roles:['admin'],createError:true,createdUserId:id});
 const response=await createHandler('provision-teacher',f.client,settings)(request(teacherBody));
 assert.equal(response.status,409);assert.deepEqual(await response.json(),{error:'operation_failed'});
 assert.equal(f.calls.length,1);assert.equal(f.calls[0][0],'create');
});
test('teacher compensation failure is explicit and does not disclose provider secrets',async()=>{
 for(const cleanupOption of [{cleanupError:true},{cleanupThrows:true}]) {
  const f=fixture({roles:['admin'],createdUserId:newTeacherId,rpcError:true,...cleanupOption});
  const response=await createHandler('provision-teacher',f.client,settings)(request(teacherBody));
  assert.equal(response.status,500);assert.deepEqual(await response.json(),{error:'provision_cleanup_required'});
 }
});
test('teacher endpoint enforces exact CORS before provisioning',async()=>{
 const f=fixture({roles:['admin']});
 const response=await createHandler('provision-teacher',f.client,settings)(request(teacherBody,{origin:`${settings.origins}.evil`}));
 assert.equal(response.status,403);assert.deepEqual(f.calls,[]);
});

const pauseStudent='33333333-3333-4333-8333-333333333333';
const pausedRequests=[
 ['provision-students',{class_id:id,students:[{username:'pause-child',display_name:'Synthetic Pause Child'}]}],
 ['reset-student-password',{student_id:pauseStudent}],
 ['invite-parent',{student_id:pauseStudent,email:'pause.parent@example.test'}],
];
test('an admin can provision students in a paused class',async()=>{
 const f=fixture({roles:['admin'],classStatus:'paused',createdUserId:pauseStudent});
 const response=await createHandler('provision-students',f.client,settings)(request(pausedRequests[0][1]));
 assert.equal(response.status,200);const body=await response.json();assert.equal(body.cards[0].user_id,pauseStudent);
 assert.equal(f.calls[0][0],'create');
 assert.deepEqual(f.calls[1],['rpc','provision_student_record',{p_actor:id,p_class:id,p_user:pauseStudent,p_username:'pause-child',p_name:'Synthetic Pause Child'}]);
});

test('pupil provisioning is admin-only before Auth or database mutations in every class state',async()=>{
 for(const roles of [['teacher'],['parent'],['student']]) for(const classStatus of ['active','paused','archived']) for(const classNeedsReview of [false,true]) {
  const f=fixture({roles,classStatus,classNeedsReview,createdUserId:pauseStudent});
  const body={...pausedRequests[0][1],role:'admin',p_actor:newTeacherId};
  const response=await createHandler('provision-students',f.client,settings)(request(body));
  assert.equal(response.status,403);
  assert.deepEqual(await response.json(),{error:'admin_required'});
  assert.deepEqual(f.calls,[],'a non-admin must be denied before Auth create, compensation or provisioning RPC');
 }
});

test('admin pupil provisioning preserves pending and other-teacher access while enforcing school and active-class boundaries',async()=>{
 for(const roles of [['admin'],['admin','teacher']]) for(const classNeedsReview of [false,true]) {
  const f=fixture({roles,classNeedsReview,classTeacher:newTeacherId,createdUserId:pauseStudent});
  const response=await createHandler('provision-students',f.client,settings)(request(pausedRequests[0][1]));
  assert.equal(response.status,200);assert.equal(f.calls[0][0],'create');
  assert.deepEqual(f.calls[1],['rpc','provision_student_record',{p_actor:id,p_class:id,p_user:pauseStudent,p_username:'pause-child',p_name:'Synthetic Pause Child'}]);
 }
 for(const boundary of [{classOrg:newTeacherId},{classStatus:'archived'},{status:'frozen'}]) {
  const f=fixture({roles:['admin'],...boundary});
  assert.equal((await createHandler('provision-students',f.client,settings)(request(pausedRequests[0][1]))).status,403);
  assert.deepEqual(f.calls,[]);
 }
});
test('paused class membership still permits scoped teacher password reset and parent invite',async()=>{
 for(const [action,body] of pausedRequests.slice(1)) {
  const f=fixture({roles:['teacher'],classStatus:'paused'});
  const response=await createHandler(action,f.client,settings)(request(body));
  assert.equal(response.status,200);
  if(action==='reset-student-password'){
   assert.equal(f.calls[0][0],'student_profiles');assert.equal(f.calls[1][0],'auth-update');assert.equal(f.calls[1][1],pauseStudent);
  } else {
   assert.equal(f.calls[0][0],'parent_invites');assert.equal(f.calls[0][2].created_by,id);assert.equal(f.calls[0][2].student_id,pauseStudent);
  }
 }
});
test('archived classes remain unavailable for teacher password reset and parent invite',async()=>{
 for(const [action,body] of pausedRequests.slice(1)) {
  const f=fixture({roles:['teacher'],classStatus:'archived'});
  const response=await createHandler(action,f.client,settings)(request(body));
  assert.equal(response.status,403);assert.deepEqual(f.calls,[]);
 }
});
test('pausing a class does not bypass organization, current teacher or active actor boundaries',async()=>{
 for(const [action,body] of pausedRequests.slice(1)) {
  for(const boundary of [
   {classOrg:newTeacherId,targetOrg:newTeacherId},
   {classTeacher:newTeacherId},
   {status:'frozen'},
   {roles:['parent']},
  ]) {
   const f=fixture({roles:['teacher'],classStatus:'paused',...boundary});
   const response=await createHandler(action,f.client,settings)(request(body));
   assert.equal(response.status,403);assert.deepEqual(f.calls,[]);
  }
 }
 for(const [action,body] of pausedRequests.slice(1)) {
  const f=fixture({roles:['teacher'],classStatus:'paused',targetRoles:['student','admin']});
  assert.equal((await createHandler(action,f.client,settings)(request(body))).status,403);assert.deepEqual(f.calls,[]);
 }
});

for(const [action,body] of pausedRequests.slice(1)) test(`pending class cannot authorize teacher ${action}, even with an existing member`,async()=>{
 const f=fixture({roles:['teacher'],classNeedsReview:true,member:true,createdUserId:pauseStudent});
 const denied=await createHandler(action,f.client,settings)(request(body));
 assert.equal(denied.status,403);
 assert.deepEqual(await denied.json(),{error:'student_access_denied'});
 assert.deepEqual(f.calls,[],'pending-class authorization must fail before any Auth, profile, invite or RPC mutation');

 // Existing-pupil reset/invite unlock after review; provisioning stays admin-only.
 f.classRecord.needs_admin_review=false;
 const allowed=await createHandler(action,f.client,settings)(request(body));
 assert.equal(allowed.status,200);
 assert.ok(f.calls.length>0);
});

test('a reviewed class elsewhere does not authorize a pupil who belongs only to a pending class',async()=>{
 const reviewed={id:newTeacherId,org_id:id,status:'active',teacher_id:id,needs_admin_review:false};
 for(const [action,body] of pausedRequests.slice(1)) {
  const f=fixture({roles:['teacher'],classNeedsReview:true,member:true,extraClasses:[reviewed]});
  const response=await createHandler(action,f.client,settings)(request(body));
  assert.equal(response.status,403);assert.deepEqual(f.calls,[]);
 }
});

test('a reviewed class member does not authorize access to a different pupil in the same school',async()=>{
 for(const [action,body] of pausedRequests.slice(1)) {
  const f=fixture({roles:['teacher'],memberStudent:newTeacherId});
  const response=await createHandler(action,f.client,settings)(request(body));
  assert.equal(response.status,403);assert.deepEqual(f.calls,[]);
 }
});

test('pending class review does not remove administrator account-management authority',async()=>{
 for(const [action,body] of [...pausedRequests,['freeze-account',{user_id:pauseStudent,frozen:true}]]) {
  const f=fixture({roles:['admin'],classNeedsReview:true,createdUserId:pauseStudent});
  const response=await createHandler(action,f.client,settings)(request(body));
  assert.equal(response.status,200);assert.ok(f.calls.length>0);
 }
});

test('pending and reviewed class teachers still cannot freeze accounts',async()=>{
 for(const classNeedsReview of [true,false]) {
  const f=fixture({roles:['teacher'],classNeedsReview});
  const response=await createHandler('freeze-account',f.client,settings)(request({user_id:pauseStudent,frozen:true}));
  assert.equal(response.status,403);assert.deepEqual(await response.json(),{error:'admin_required'});assert.deepEqual(f.calls,[]);
 }
});

// K17 (migration plan section 6) and 7.5: status first, one actor audit row, then Auth.
const freeze=(f,frozen)=>createHandler('freeze-account',f.client,settings)(request({user_id:pauseStudent,frozen}));
const audit=action=>['audit_log','insert',{org_id:id,actor_id:id,action,entity:'profiles',entity_id:pauseStudent,detail:{}}];
test('freeze moves the status from active first, then writes the actor audit row, then bans',async()=>{
 const f=fixture({roles:['admin']});const response=await freeze(f,true);
 assert.equal(response.status,200);assert.deepEqual(await response.json(),{ok:true});
 assert.deepEqual(f.target.where,{id:pauseStudent,org_id:id,status:'active'});assert.equal(f.target.status,'frozen');
 assert.deepEqual(f.calls,[['profiles','update',{status:'frozen'}],audit('account.frozen'),['auth-update',pauseStudent,{ban_duration:'876000h'}]]);
});
test('unfreeze moves the status from frozen before it lifts the ban',async()=>{
 const f=fixture({roles:['admin'],targetStatus:'frozen'});const response=await freeze(f,false);
 assert.equal(response.status,200);assert.deepEqual(await response.json(),{ok:true});
 assert.deepEqual(f.target.where,{id:pauseStudent,org_id:id,status:'frozen'});assert.equal(f.target.status,'active');
 assert.deepEqual(f.calls,[['profiles','update',{status:'active'}],audit('account.unfrozen'),['auth-update',pauseStudent,{ban_duration:'none'}]]);
});
test('no-login and history-only people are never frozen, unfrozen, audited or sent to Auth',async()=>{
 for(const targetStatus of ['roster_only','history_only']) for(const frozen of [true,false]) {
  const f=fixture({roles:['admin'],targetStatus});const response=await freeze(f,frozen);
  assert.equal(response.status,409);assert.deepEqual(await response.json(),{error:'account_not_eligible'});
  assert.deepEqual(f.calls,[['profiles','update',{status:frozen?'frozen':'active'}]],'only the unmatched conditional update may run');
  assert.equal(f.target.status,targetStatus);
 }
});
test('a retry that finds the requested status finishes the audit and Auth steps',async()=>{
 for(const [targetStatus,frozen,ban,action] of [['frozen',true,'876000h','account.frozen'],['active',false,'none','account.unfrozen']]) {
  const f=fixture({roles:['admin'],targetStatus});const response=await freeze(f,frozen);
  assert.equal(response.status,200);assert.equal(f.target.status,targetStatus);
  assert.deepEqual(f.calls.slice(1),[audit(action),['auth-update',pauseStudent,{ban_duration:ban}]]);
 }
});
test('a failed Auth or audit step after the status write fails closed without provider text',async()=>{
 for(const frozen of [true,false]) {
  const targetStatus=frozen?'active':'frozen';
  const auth=fixture({roles:['admin'],targetStatus,updateError:true});const failed=await freeze(auth,frozen);
  assert.equal(failed.status,409);assert.deepEqual(await failed.json(),{error:'operation_failed'});
  assert.deepEqual(auth.calls.map(call=>call[0]),['profiles','audit_log','auth-update']);
  const logged=fixture({roles:['admin'],targetStatus,auditError:true});const refused=await freeze(logged,frozen);
  assert.equal(refused.status,409);assert.deepEqual(await refused.json(),{error:'operation_failed'});
  assert.equal(logged.calls.some(call=>call[0]==='auth-update'),false,'no ban change without its audit row');
 }
});
test('password reset and parent invite refuse frozen and no-login pupils before any write',async()=>{
 for(const [action,body] of pausedRequests.slice(1)) for(const targetStatus of ['frozen','roster_only']) {
  for(const roles of [['admin'],['teacher']]) {
   const f=fixture({roles,targetStatus});const response=await createHandler(action,f.client,settings)(request(body));
   assert.equal(response.status,409);assert.deepEqual(await response.json(),{error:'account_not_eligible'});assert.deepEqual(f.calls,[]);
  }
  const outsider=fixture({roles:['teacher'],targetStatus,classTeacher:newTeacherId});
  assert.equal((await createHandler(action,outsider.client,settings)(request(body))).status,403,'no status hint without access');assert.deepEqual(outsider.calls,[]);
 }
});
test('teacher provisioning refuses the student login domain, its subdomains and a trailing dot before createUser',async()=>{
 for(const address of ['x@students.algorithmics.local','x@a.students.algorithmics.local','x@students.algorithmics.local.']) {
  const f=fixture({roles:['admin']});const response=await createHandler('provision-teacher',f.client,settings)(request({...teacherBody,email:address}));
  assert.equal(response.status,400);assert.deepEqual(await response.json(),{error:'adult_email_required'});assert.deepEqual(f.calls,[]);
 }
});
test('teacher provisioning refuses the no-login domain and its subdomains before createUser',async()=>{
 assert.equal(NOLOGIN_EMAIL_DOMAIN,'nologin.algorithmics.invalid');
 assert.equal(inEmailDomain('x@notnologin.algorithmics.invalid',NOLOGIN_EMAIL_DOMAIN),false);
 for(const address of ['x@nologin.algorithmics.invalid','X@NOLOGIN.Algorithmics.INVALID','x@staff.nologin.algorithmics.invalid','x@nologin.algorithmics.invalid.']) {
  const f=fixture({roles:['admin']});const response=await createHandler('provision-teacher',f.client,settings)(request({...teacherBody,email:address}));
  assert.equal(response.status,400);assert.deepEqual(await response.json(),{error:'adult_email_required'});assert.deepEqual(f.calls,[]);
 }
});
test('pupil provisioning refuses an algonova class before createUser; an ours class still provisions',async()=>{
 const f=fixture({roles:['admin'],classPlatform:'algonova'});
 const response=await createHandler('provision-students',f.client,settings)(request(pausedRequests[0][1]));
 assert.equal(response.status,409);assert.deepEqual(await response.json(),{error:'class_external_platform'});assert.deepEqual(f.calls,[]);
 const ours=fixture({roles:['admin'],classPlatform:'ours',createdUserId:pauseStudent});
 assert.equal((await createHandler('provision-students',ours.client,settings)(request(pausedRequests[0][1]))).status,200);
 assert.deepEqual(ours.calls.map(call=>call[0]),['create','rpc']);
});
