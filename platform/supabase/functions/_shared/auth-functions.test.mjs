import test from 'node:test';
import assert from 'node:assert/strict';
import {password,username,email,hash,secret,boundedJson,cors,NOLOGIN_EMAIL_DOMAIN,inEmailDomain,CARD_ALPHABET,cardPassword,discardedPassword} from './auth-core.mjs';
import {createHandler} from './handler.mjs';
const id='11111111-1111-4111-8111-111111111111';
const settings={origins:'http://127.0.0.1:5175',studentDomain:'students.algorithmics.local'};
const request=(body={},headers={})=>new Request('http://localhost/function',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer synthetic',...headers},body:JSON.stringify(body)});
// E5-E7 options: createdUserIds gives each createUser its own id, rpcResults answers an rpc by name (an object
// or a function of the args), deleteErrors fails deleteUser for those ids, and the ignore*Ban options drop the
// GoTrue-style banned_until (microseconds, about 100 years ahead) from the createUser or updateUserById reply.
const banUntil=new Date(Date.now()+876000*3600000).toISOString().replace('Z','456Z');
function fixture({roles=['student'],status='active',authError=false,updateError=false,weakPassword=false,rpcError=false,createError=false,cleanupError=false,cleanupThrows=false,createdUserId=id,classStatus='active',classOrg=id,classTeacher=id,classNeedsReview=false,extraClasses=[],targetOrg=id,targetRoles=['student'],member=true,memberStudent='33333333-3333-4333-8333-333333333333',targetStatus='active',targetMissing=false,classPlatform='ours',auditError=false,createdUserIds=null,rpcResults={},deleteErrors=[],ignoreCreateBan=false,ignoreUpdateBan=false,invite=undefined,insertError=null}={}) {
 const calls=[];const target={status:targetStatus};let made=0;
 const classRecord={id,org_id:classOrg,status:classStatus,teacher_id:classTeacher,needs_admin_review:classNeedsReview,learning_platform:classPlatform};
 const client={auth:{getUser:async()=>authError?{error:{}}:{data:{user:{id,email:'parent@example.test',email_confirmed_at:'2026-01-01'}}},admin:{
 updateUserById:async(...args)=>{calls.push(['auth-update',...args]);if(weakPassword)return{data:null,error:{name:'AuthWeakPasswordError',code:'weak_password',message:'private_provider_message',reasons:['pwned','private_reason','pwned']}};return updateError?{error:{message:'private_provider_message'}}:{data:{user:{id,...(args[1]?.ban_duration==='876000h'&&!ignoreUpdateBan?{banned_until:banUntil}:{})}}}},
 // P3: the invite email. `invite` is the reply (or a function that throws); the default is GoTrue's success shape.
 inviteUserByEmail:async(...args)=>{calls.push(['auth-invite',...args]);return typeof invite==='function'?invite(...args):invite??{data:{user:{id:'44444444-4444-4444-8444-444444444444'}},error:null}},
 createUser:async(value)=>{calls.push(['create',value]);const user={id:createdUserIds?createdUserIds[made++]:createdUserId,...(value.ban_duration==='876000h'&&!ignoreCreateBan?{banned_until:banUntil}:{})};return createError?{error:{message:'private_duplicate_provider_message'},data:{user}}:{data:{user}}},deleteUser:async(user)=>{calls.push(['delete',user]);if(cleanupThrows)throw new Error('private_cleanup_provider_message');return cleanupError||deleteErrors.includes(user)?{error:{message:'private_cleanup_provider_message'}}:{data:{}}}}},
 rpc:async(name,args)=>{if(name==='class_teacher_access'){const reply=rpcResults[name];return typeof reply==='function'?reply(args):reply??{data:!rpcError&&roles.includes('teacher')&&classRecord.org_id===id&&classRecord.teacher_id===id&&!classRecord.needs_admin_review&&['active','paused'].includes(classRecord.status)}};calls.push(['rpc',name,args]);if(rpcError)return{error:{}};const reply=rpcResults[name];return typeof reply==='function'?reply(args):reply??{data:null}},
 from:table=>{let operation='select',selection='*',change;const filters=new Map();const query={select(columns='*'){selection=columns;return query},eq(key,value){filters.set(key,[value]);return query},in(key,values){filters.set(key,values);return query},update(value){operation='update';change=value;selection=null;calls.push([table,'update',value]);return query},insert(value){operation='insert';calls.push([table,'insert',value]);return query},single(){return Promise.resolve(queryResult(true))},maybeSingle(){return Promise.resolve(queryResult(true)).then(result=>result.error?{data:null}:result)},then(resolve,reject){return Promise.resolve(queryResult(false)).then(resolve,reject)}};
 function queryResult(single){
  const one=key=>filters.get(key)?.[0];
  // Any profile other than the actor is the target; a conditional update changes it only when all filters match.
  if(table==='profiles'&&operation==='update'){
   target.where=Object.fromEntries([...filters].map(([key,values])=>[key,values[0]]));
   const hit=filters.has('id')&&(one('org_id')??targetOrg)===targetOrg&&(one('status')??target.status)===target.status;if(hit)target.status=change.status;
   return{data:selection&&(hit?[{id:one('id')}]:[])};
  }
  if(table==='audit_log'&&auditError)return{error:{message:'private_audit_provider_message'}};
  if(table===insertError&&operation==='insert')return{error:{message:'private_insert_provider_message'}};
  if(operation!=='select')return{data:null};
  if(table==='profiles')return{data:one('id')===id?{id,org_id:id,status}:{id:one('id'),org_id:targetOrg,status:target.status}};
  if(table==='user_roles')return{data:(filters.get('user_id')?.[0]===id?roles:targetRoles).map(role=>({role}))};
  if(table==='student_profiles')return targetMissing?(single?{error:{code:'PGRST116'},data:null}:{data:[]}):{data:{user_id:filters.get('user_id')?.[0]??id,org_id:targetOrg}};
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
test('password bounds and username normalization are explicit',()=>{assert.equal(password('1234567890'),'1234567890');assert.equal(password('ก'.repeat(24)),'ก'.repeat(24));assert.throws(()=>password('x'.repeat(9)),error=>error.status===422&&error.message==='weak_password'&&error.detail.reasons[0]==='length');for(const v of ['ก'.repeat(25),'x'.repeat(73),'abcdefghij\nxyz',42])assert.throws(()=>password(v),error=>error.status===400);assert.equal(username('child-01'),'child-01');for(const v of ['Xchild','a','x@y'])assert.throws(()=>username(v));assert.equal(email(' PARENT@example.test '),'parent@example.test')});
test('tokens are random and only SHA256 digest is stored',async()=>{const one=secret(),two=secret();assert.match(one,/^[a-f0-9]{48}$/);assert.notEqual(one,two);assert.match(await hash(one),/^[a-f0-9]{64}$/);assert.notEqual(await hash(one),one)});
test('CORS exact match rejects suffix and reflects only configured origin',()=>{assert.equal(cors(request({}, {origin:settings.origins}),settings.origins)['Access-Control-Allow-Origin'],settings.origins);assert.throws(()=>cors(request({}, {origin:settings.origins+'.evil'}),settings.origins))});
test('JSON body bounds reject oversized input without echo',async()=>{await assert.rejects(boundedJson(request({text:'x'.repeat(33000)})),/request_too_large/);await assert.rejects(boundedJson(new Request('http://local',{method:'POST',headers:{'content-type':'application/json'},body:'private invalid json'})),/invalid_json/)});
test('JWT is verified before any data mutation',async()=>{const f=fixture({authError:true});const res=await createHandler('change-student-password',f.client,settings)(request({password:'abcdefghij'}));assert.equal(res.status,401);assert.deepEqual(f.calls,[])});
test('frozen account cannot change password',async()=>{const f=fixture({status:'frozen'});assert.equal((await createHandler('change-student-password',f.client,settings)(request({password:'abcdefghij'}))).status,403);assert.deepEqual(f.calls,[])});
test('successful password update precedes clearing forced-change flag',async()=>{const f=fixture();assert.equal((await createHandler('change-student-password',f.client,settings)(request({password:'abcdefghij'}))).status,200);assert.equal(f.calls[0][0],'auth-update');assert.deepEqual(f.calls[1],['student_profiles','update',{must_change_password:false}])});
test('failed Auth update never clears flag or returns provider details',async()=>{const f=fixture({updateError:true});const res=await createHandler('change-student-password',f.client,settings)(request({password:'abcdefghij'}));assert.equal(res.status,409);assert.equal(f.calls.length,1);assert.deepEqual(await res.json(),{error:'operation_failed'})});
test('a short password, or GoTrue refusing a weak one, is 422 weak_password with known reasons only, and the flag stays',async()=>{
 const short=fixture();const res=await createHandler('change-student-password',short.client,settings)(request({password:'abcdefghi'}));
 assert.equal(res.status,422);assert.deepEqual(await res.json(),{error:'weak_password',reasons:['length']});assert.equal(short.calls.filter(call=>call[0]==='auth-update').length,0);
 const weak=fixture({weakPassword:true});const refused=await createHandler('change-student-password',weak.client,settings)(request({password:'abcdefghij'}));
 assert.equal(refused.status,422);const body=await refused.json();assert.deepEqual(body,{error:'weak_password',reasons:['pwned']});assert.doesNotMatch(JSON.stringify(body),/private/);
 assert.equal(weak.calls.filter(call=>call[1]==='update').length,0);
});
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
 assert.equal(body.card.user_id,newTeacherId);assert.equal(body.card.email,'new.teacher@example.test');assert.match(body.card.temporary_password,/^[A-HJ-NP-Z2-9]{12}$/);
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
// P3: the school's invite email. The parent gets a link to <the calling app>/invite?code=<token>; the email template
// adds token_hash and type=invite, and the web turns that into a session (verifyOtp) and a "Set your password" step.
const inviteBody={student_id:pauseStudent,email:'new.parent@example.test'};
test('a parent invite emails the parent a link back to the calling app, after the invite row is saved',async()=>{
 const f=fixture({roles:['teacher']});
 const response=await createHandler('invite-parent',f.client,settings)(request(inviteBody,{origin:settings.origins}));
 assert.equal(response.status,200);const body=await response.json();
 assert.match(body.token,/^[a-f0-9]{48}$/);assert.equal(body.expires_in_seconds,72*3600);assert.equal(body.emailed,true);assert.equal(body.reason,undefined);
 assert.deepEqual(f.calls.map(call=>call[0]),['parent_invites','auth-invite']);
 assert.deepEqual(f.calls[1],['auth-invite','new.parent@example.test',{redirectTo:`${settings.origins}/invite?code=${body.token}`}]);
});
// Relief 00:22 #2: an existing account and a failed email answer the SAME reason, so the reply never tells a teacher
// whether an address (of any school) has an account. The detail goes to the server log only, without the address.
test('an existing account and a failed email both answer "not_emailed"; only the server log tells them apart',async()=>{
 const cases=[
  [{data:{user:null},error:{status:422,code:'email_exists',message:'private_provider_message'}},'invite-parent: email not sent (existing_account)'],
  [{data:{user:null},error:{status:422,message:'private_provider_message'}},'invite-parent: email not sent (existing_account)'],
  [{data:{user:null},error:{status:500,message:'private_provider_message'}},'invite-parent: email not sent (email_failed)'],
  [()=>{throw new Error('private_network_message')},'invite-parent: email not sent (email_failed)'],
 ];
 for(const [invite,logged] of cases) {
  const f=fixture({roles:['admin'],invite});const lines=[];
  const response=await createHandler('invite-parent',f.client,{...settings,log:line=>lines.push(line)})(request(inviteBody,{origin:settings.origins}));
  assert.equal(response.status,200);const body=await response.json();
  assert.deepEqual(Object.keys(body).sort(),['emailed','expires_in_seconds','ok','reason','token']);
  assert.equal(body.emailed,false);assert.equal(body.reason,'not_emailed');assert.match(body.token,/^[a-f0-9]{48}$/);
  assert.doesNotMatch(JSON.stringify(body),/private|existing|exists|failed/);
  assert.deepEqual(lines,[logged]);assert.doesNotMatch(lines.join(),/new\.parent|example\.test|private/);
 }
});
test('a sent invite email writes no log line',async()=>{
 const f=fixture({roles:['admin']});const lines=[];
 await createHandler('invite-parent',f.client,{...settings,log:line=>lines.push(line)})(request(inviteBody,{origin:settings.origins}));
 assert.deepEqual(lines,[]);
});
test('with no calling app (no Origin) there is no link to send, so no email',async()=>{
 const f=fixture({roles:['teacher']});
 const response=await createHandler('invite-parent',f.client,settings)(request(inviteBody));
 assert.equal(response.status,200);const body=await response.json();
 assert.equal(body.emailed,false);assert.equal(body.reason,'no_origin');assert.deepEqual(f.calls.map(call=>call[0]),['parent_invites']);
});
test('no email goes out when the invite row cannot be saved',async()=>{
 const f=fixture({roles:['teacher'],insertError:'parent_invites'});
 const response=await createHandler('invite-parent',f.client,settings)(request(inviteBody,{origin:settings.origins}));
 assert.equal(response.status,409);assert.deepEqual(await response.json(),{error:'operation_failed'});
 assert.equal(f.calls.filter(call=>call[0]==='auth-invite').length,0);
});
test('a parent invite to a student or no-login address is refused before any write or email',async()=>{
 for(const address of [`kid@${settings.studentDomain}`,`kid@school.${settings.studentDomain}`,`kid@${NOLOGIN_EMAIL_DOMAIN}`,`KID@${NOLOGIN_EMAIL_DOMAIN.toUpperCase()}.`]) {
  const f=fixture({roles:['admin']});
  const response=await createHandler('invite-parent',f.client,settings)(request({...inviteBody,email:address},{origin:settings.origins}));
  assert.equal(response.status,400,address);assert.deepEqual(await response.json(),{error:'invalid_request'});
  assert.deepEqual(f.calls.filter(call=>call[0]==='parent_invites'||call[0]==='auth-invite'),[]);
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
test('freeze moves the status from active first, then bans, then writes the actor audit row',async()=>{
 const f=fixture({roles:['admin']});const response=await freeze(f,true);
 assert.equal(response.status,200);assert.deepEqual(await response.json(),{ok:true});
 assert.deepEqual(f.target.where,{id:pauseStudent,org_id:id,status:'active'});assert.equal(f.target.status,'frozen');
 assert.deepEqual(f.calls,[['profiles','update',{status:'frozen'}],['auth-update',pauseStudent,{ban_duration:'876000h'}],audit('account.frozen')]);
});
test('unfreeze moves the status from frozen before it lifts the ban, re-checks it, then audits',async()=>{
 const f=fixture({roles:['admin'],targetStatus:'frozen'});const response=await freeze(f,false);
 assert.equal(response.status,200);assert.deepEqual(await response.json(),{ok:true});
 assert.deepEqual(f.target.where,{id:pauseStudent,org_id:id,status:'frozen'});assert.equal(f.target.status,'active');
 assert.deepEqual(f.calls,[['profiles','update',{status:'active'}],['auth-update',pauseStudent,{ban_duration:'none'}],audit('account.unfrozen')]);
});
test('an unfreeze that races a freeze bans again and reports the conflict (review P3 #9)',async()=>{
 const f=fixture({roles:['admin'],targetStatus:'frozen'});
 // The concurrent freeze lands between our unban and our re-check.
 const update=f.client.auth.admin.updateUserById;
 f.client.auth.admin.updateUserById=async(...args)=>{const result=await update(...args);if(args[1].ban_duration==='none')f.target.status='frozen';return result;};
 const response=await freeze(f,false);
 assert.equal(response.status,409);assert.deepEqual(await response.json(),{error:'account_not_eligible'});
 assert.deepEqual(f.calls.filter(call=>call[0]==='auth-update').map(call=>call[2].ban_duration),['none','876000h']);
 assert.equal(f.calls.some(call=>call[0]==='audit_log'),false);
});
test('a freeze that races an unfreeze lifts its ban again and reports the conflict (Claude 01:06 P3)',async()=>{
 const f=fixture({roles:['admin']});
 // The concurrent unfreeze lands between our status write and our ban, so the account is active again.
 const update=f.client.auth.admin.updateUserById;
 f.client.auth.admin.updateUserById=async(...args)=>{const result=await update(...args);if(args[1].ban_duration==='876000h')f.target.status='active';return result;};
 const response=await freeze(f,true);
 assert.equal(response.status,409);assert.deepEqual(await response.json(),{error:'account_not_eligible'});
 assert.deepEqual(f.calls.filter(call=>call[0]==='auth-update').map(call=>call[2].ban_duration),['876000h','none']);
 assert.equal(f.calls.some(call=>call[0]==='audit_log'),false);
});
test('no-login and history-only people are never frozen, unfrozen, audited or sent to Auth',async()=>{
 for(const targetStatus of ['roster_only','history_only']) for(const frozen of [true,false]) {
  const f=fixture({roles:['admin'],targetStatus});const response=await freeze(f,frozen);
  assert.equal(response.status,409);assert.deepEqual(await response.json(),{error:'account_not_eligible'});
  assert.deepEqual(f.calls,[['profiles','update',{status:frozen?'frozen':'active'}]],'only the unmatched conditional update may run');
  assert.equal(f.target.status,targetStatus);
 }
});
test('a retry that finds the requested status finishes the Auth step and the audit row',async()=>{
 for(const [targetStatus,frozen,ban,action] of [['frozen',true,'876000h','account.frozen'],['active',false,'none','account.unfrozen']]) {
  const f=fixture({roles:['admin'],targetStatus});const response=await freeze(f,frozen);
  assert.equal(response.status,200);assert.equal(f.target.status,targetStatus);
  assert.deepEqual(f.calls.slice(1),[['auth-update',pauseStudent,{ban_duration:ban}],audit(action)]);
 }
});
test('a freeze whose ban fails stays frozen with no audit row and no provider text; the retry bans and audits (review P2 #1)',async()=>{
 for(const throws of [false,true]) {
  const f=fixture({roles:['admin']});const update=f.client.auth.admin.updateUserById;let fail=true;
  f.client.auth.admin.updateUserById=async(...args)=>{
   if(!fail) return update(...args);
   f.calls.push(['auth-update',...args]);
   if(throws) throw new Error('private_provider_message');
   return {error:{message:'private_provider_message'}};
  };
  const failed=await freeze(f,true);
  assert.equal(failed.status,409);assert.deepEqual(await failed.json(),{error:'operation_failed'});
  assert.equal(f.target.status,'frozen','fail closed: the status stays frozen');
  assert.deepEqual(f.calls,[['profiles','update',{status:'frozen'}],['auth-update',pauseStudent,{ban_duration:'876000h'}]],'no write-back and no audit row');
  fail=false;f.calls.length=0;
  const retried=await freeze(f,true);
  assert.equal(retried.status,200);assert.deepEqual(await retried.json(),{ok:true});assert.equal(f.target.status,'frozen');
  assert.deepEqual(f.calls,[['profiles','update',{status:'frozen'}],['auth-update',pauseStudent,{ban_duration:'876000h'}],audit('account.frozen')]);
 }
});
test('an unfreeze whose unban fails ends frozen, the only direction that puts the status back (review P2 #1)',async()=>{
 const f=fixture({roles:['admin'],targetStatus:'frozen',updateError:true});const response=await freeze(f,false);
 assert.equal(response.status,409);assert.deepEqual(await response.json(),{error:'operation_failed'});
 assert.equal(f.target.status,'frozen');
 assert.deepEqual(f.calls,[['profiles','update',{status:'active'}],['auth-update',pauseStudent,{ban_duration:'none'}],['profiles','update',{status:'frozen'}]],'no audit row');
 assert.deepEqual(f.target.where,{id:pauseStudent,org_id:id,status:'active'},'the put-back only undoes the status this call wrote');
});
test('a failed audit row is reported without provider text, and a freeze still stays frozen',async()=>{
 for(const frozen of [true,false]) {
  const f=fixture({roles:['admin'],targetStatus:frozen?'active':'frozen',auditError:true});const response=await freeze(f,frozen);
  assert.equal(response.status,409);assert.deepEqual(await response.json(),{error:'operation_failed'});
  if(frozen) assert.equal(f.target.status,'frozen');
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

// DATA_RULES 26 and MIGRATION_PLAN 7.5: card passwords.
const cardShape=/^[A-HJ-NP-Z2-9]{12}$/;
test('card passwords are 12 unambiguous symbols, drawn fresh each time',()=>{
 assert.equal(CARD_ALPHABET,'ABCDEFGHJKLMNPQRSTUVWXYZ23456789');assert.equal(new Set(CARD_ALPHABET).size,32);
 const draws=Array.from({length:200},()=>cardPassword());
 for(const value of draws) assert.match(value,cardShape);
 assert.equal(new Set(draws).size,draws.length);assert.equal(new Set(draws.join('')).size,32,'every symbol appears across 2400 characters');
});
test('teacher, pupil and reset cards carry card passwords, and Auth receives the same value',async()=>{
 const teacher=fixture({roles:['admin'],createdUserId:newTeacherId});
 const card=(await (await createHandler('provision-teacher',teacher.client,settings)(request(teacherBody))).json()).card;
 assert.match(card.temporary_password,cardShape);assert.equal(teacher.calls[0][1].password,card.temporary_password);
 const pupils=fixture({roles:['admin'],createdUserId:pauseStudent});
 const cards=(await (await createHandler('provision-students',pupils.client,settings)(request(pausedRequests[0][1]))).json()).cards;
 assert.match(cards[0].temporary_password,cardShape);assert.equal(pupils.calls[0][1].password,cards[0].temporary_password);
 const reset=fixture({roles:['admin']});
 const body=await (await createHandler('reset-student-password',reset.client,settings)(request({student_id:pauseStudent}))).json();
 assert.match(body.temporary_password,cardShape);assert.deepEqual(reset.calls.find(call=>call[0]==='auth-update'),['auth-update',pauseStudent,{password:body.temporary_password}]);
});
test('a no-login password is 48 random bytes as 64 base64url characters, inside the 72-byte bcrypt limit',()=>{
 const one=discardedPassword(),two=discardedPassword();
 assert.match(one,/^[A-Za-z0-9_-]{64}$/);assert.equal(Buffer.from(one,'base64url').length,48);assert.notEqual(one,two);
});

// E5 bulk-people (MIGRATION_PLAN 7.5, K12, K14). Refs, ids and names are synthetic.
const refA='reg:0123456789abcdef',refB='reg:00112233445566ff',refC='app:a1b2c3d4e5f60718';
const personA='44444444-4444-4444-8444-444444444444',personC='55555555-5555-4555-8555-555555555555';
const userB='66666666-6666-4666-8666-666666666666',userC='77777777-7777-4777-8777-777777777777';
const runId='88888888-8888-4888-8888-888888888888';
const nologinAddress=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}@nologin\.algorithmics\.invalid$/;
const pupil=(source_ref,display_name='Synthetic Pupil')=>({source_ref,display_name});
const joined={class_ref:'classdb:ab12',person_ref:refA,joined_at:'2026-09-01'};
const knownA={lookup_person_refs:{data:[{source_ref:refA,person_id:personA,status:'roster_only'}]}};
const recordAll=args=>({data:args.p_rows.map(row=>({source_ref:row.source_ref,person_id:row.user_id,created:true}))});
const bulkFixture=(options={})=>fixture({roles:['admin'],...options,rpcResults:{lookup_person_refs:{data:[]},record_people_without_login:recordAll,...options.rpcResults}});
const bulk=(f,body)=>createHandler('bulk-people',f.client,settings)(request(body));
const steps=f=>f.calls.map(call=>call[0]==='rpc'?call[1]:call[0]);

test('bulk-people refuses every non-admin before any database or Auth call',async()=>{
 for(const roles of [['teacher'],['student'],['parent'],['teacher','student']]) {
  const f=bulkFixture({roles});const response=await bulk(f,{people:[pupil(refB)]});
  assert.equal(response.status,403);assert.deepEqual(await response.json(),{error:'admin_required'});assert.deepEqual(f.calls,[]);
 }
});
test('bulk-people refuses malformed people, members and run ids before any call',async()=>{
 const many=Array.from({length:26},(_,i)=>pupil(`reg:${i.toString(16).padStart(16,'0')}`));
 const one=[pupil(refA)];
 for(const body of [
  {},{people:[]},{people:many},{people:[pupil(refA),pupil(refA)]},{people:pupil(refA)},{people:['reg:0123456789abcdef']},
  {people:[pupil('reg:0123')]},{people:[pupil('reg:0123456789ABCDEF')]},{people:[pupil('REG:0123456789abcdef')]},{people:[pupil('pid:0123456789abcdef')]},{people:[pupil(` ${refA}`)]},
  {people:[pupil(refA,' ')]},{people:[pupil(refA,'x'.repeat(101))]},{people:[pupil(refA,'Synthetic\tPupil')]},{people:[pupil(refA,42)]},
  {people:[{...pupil(refA),kind:'teacher'}]},{people:[{source_ref:refA}]},
  {people:one,members:{}},{people:one,members:Array(101).fill(joined)},{people:one,members:[null]},
  {people:one,members:[{...joined,extra:true}]},{people:one,members:[{class_ref:joined.class_ref,person_ref:refA}]},
  {people:one,members:[{...joined,class_ref:'ab12'}]},{people:one,members:[{...joined,class_ref:'classdb:AB12'}]},{people:one,members:[{...joined,class_ref:`classdb:${'a'.repeat(61)}`}]},
  {people:one,members:[{...joined,person_ref:'reg:xyz'}]},
  {people:one,members:[{...joined,joined_at:'1 Sep 2026'}]},{people:one,members:[{...joined,joined_at:'2026-09-01T10:00'}]},{people:one,members:[{...joined,joined_at:20260901}]},
  {people:one,run_id:'run-1'},{people:one,run_id:42},
 ]) {
  const f=bulkFixture();const response=await bulk(f,body);
  assert.equal(response.status,400,JSON.stringify(body).slice(0,120));assert.deepEqual(await response.json(),{error:'invalid_request'});assert.deepEqual(f.calls,[]);
 }
});
test('bulk-people accepts the K11 new: ref kind for people and members, and refuses look-alikes (Claude 23:47)',async()=>{
 const refN='new:0f1e2d3c4b5a6978';
 const f=bulkFixture({createdUserIds:[userB],rpcResults:{add_class_members_by_ref:{data:1}}});
 const members=[{...joined,person_ref:refN}];
 const response=await bulk(f,{people:[pupil(refN)],members});
 assert.equal(response.status,200);
 assert.deepEqual(await response.json(),{ok:true,created:1,existing:0,members_added:1,people:[{source_ref:refN,person_id:userB,created:true}]});
 assert.deepEqual(f.calls[0],['rpc','lookup_person_refs',{p_actor:id,p_refs:[refN]}]);
 assert.equal(f.calls.find(call=>call[1]==='record_people_without_login')[2].p_rows[0].source_ref,refN);
 assert.deepEqual(f.calls.find(call=>call[1]==='add_class_members_by_ref')[2].p_rows,members);
 for(const ref of ['NEW:0f1e2d3c4b5a6978','new:0F1E2D3C4B5A6978','new:0f1e2d3c4b5a697','new:0f1e2d3c4b5a69780','news:0f1e2d3c4b5a6978','new-0f1e2d3c4b5a6978']) {
  for(const body of [{people:[pupil(ref)]},{people:[pupil(refA)],members:[{...joined,person_ref:ref}]}]) {
   const g=bulkFixture();const refused=await bulk(g,body);
   assert.equal(refused.status,400,ref);assert.deepEqual(await refused.json(),{error:'invalid_request'});assert.deepEqual(g.calls,[]);
  }
 }
});
test('bulk-people skips known refs, creates K12 no-login users for new refs, records them in one call, then run items and members',async()=>{
 const f=bulkFixture({createdUserIds:[userB,userC],rpcResults:{...knownA,record_migration_run_items:{data:2},add_class_members_by_ref:{data:2}}});
 const members=[joined,{class_ref:'classdb:ab12',person_ref:refB,joined_at:'2026-09-01T10:00:00+07:00'}];
 const response=await bulk(f,{people:[pupil(refA,'Synthetic A'),pupil(refB,' Synthetic B '),pupil(refC,'Synthetic C')],members,run_id:runId,p_actor:newTeacherId,org_id:newTeacherId});
 assert.equal(response.status,200);const body=await response.json();
 assert.deepEqual(body,{ok:true,created:2,existing:1,members_added:2,people:[{source_ref:refA,person_id:personA,created:false},{source_ref:refB,person_id:userB,created:true},{source_ref:refC,person_id:userC,created:true}]});
 assert.deepEqual(steps(f),['lookup_person_refs','create','create','record_people_without_login','record_migration_run_items','add_class_members_by_ref']);
 assert.deepEqual(f.calls[0],['rpc','lookup_person_refs',{p_actor:id,p_refs:[refA,refB,refC]}]);
 const creates=f.calls.filter(call=>call[0]==='create').map(call=>call[1]);
 for(const value of creates) {
  assert.deepEqual(Object.keys(value).sort(),['app_metadata','ban_duration','email','email_confirm','password']);
  assert.match(value.email,nologinAddress);assert.equal(value.email_confirm,false);assert.equal(value.ban_duration,'876000h');
  assert.deepEqual(value.app_metadata,{account_kind:'nonlogin'});assert.match(value.password,/^[A-Za-z0-9_-]{64}$/);
 }
 assert.notEqual(creates[0].email,creates[1].email);assert.notEqual(creates[0].password,creates[1].password);
 assert.deepEqual(f.calls.slice(3),[
  ['rpc','record_people_without_login',{p_actor:id,p_rows:[{user_id:userB,kind:'student',display_name:'Synthetic B',source_ref:refB},{user_id:userC,kind:'student',display_name:'Synthetic C',source_ref:refC}]}],
  ['rpc','record_migration_run_items',{p_actor:id,p_run:runId,p_entity:'person',p_ids:[userB,userC,personA]}],
  ['rpc','add_class_members_by_ref',{p_actor:id,p_rows:members}],
 ]);
 const reply=JSON.stringify(body);
 for(const value of creates) {assert.equal(reply.includes(value.password),false);assert.equal(reply.includes(value.email),false);}
 assert.equal(reply.includes('@'),false);assert.equal(reply.includes('password'),false);
});
test('bulk-people with only known refs creates no Auth user and puts the known no-login people in the run',async()=>{
 const f=bulkFixture({rpcResults:{...knownA,record_migration_run_items:{data:1},add_class_members_by_ref:{data:1}}});
 const response=await bulk(f,{people:[pupil(refA)],members:[joined],run_id:runId});
 assert.equal(response.status,200);
 assert.deepEqual(await response.json(),{ok:true,created:0,existing:1,members_added:1,people:[{source_ref:refA,person_id:personA,created:false}]});
 // A retry after a failed run-items step or a lost response closes the gap: the insert is idempotent, and the database
 // drops a known person who is not this run's (another standing run's, or older than the run).
 assert.deepEqual(steps(f),['lookup_person_refs','record_migration_run_items','add_class_members_by_ref']);
 assert.deepEqual(f.calls.find(call=>call[1]==='record_migration_run_items')[2].p_ids,[personA]);
});
test('bulk-people bans once more when Auth ignored the ban, and compensates when the ban still does not hold',async()=>{
 const f=bulkFixture({createdUserIds:[userB],ignoreCreateBan:true});
 assert.equal((await bulk(f,{people:[pupil(refB)]})).status,200);
 assert.deepEqual(steps(f),['lookup_person_refs','create','auth-update','record_people_without_login']);
 assert.deepEqual(f.calls[2],['auth-update',userB,{ban_duration:'876000h'}]);
 for(const [option,status] of [[{updateError:true},409],[{ignoreUpdateBan:true},500]]) {
  const g=bulkFixture({createdUserIds:[userB],ignoreCreateBan:true,...option});const response=await bulk(g,{people:[pupil(refB)]});
  assert.equal(response.status,status);assert.deepEqual(await response.json(),{error:'operation_failed'});
  assert.deepEqual(steps(g),['lookup_person_refs','create','auth-update','delete']);assert.deepEqual(g.calls.at(-1),['delete',userB]);
 }
});
test('bulk-people deletes the spare Auth user of a ref recorded meanwhile and reports that person as existing',async()=>{
 const f=bulkFixture({createdUserIds:[userB,userC],rpcResults:{record_people_without_login:{data:[{source_ref:refB,person_id:userB,created:true},{source_ref:refC,person_id:personC,created:false}]}}});
 const response=await bulk(f,{people:[pupil(refB),pupil(refC)],run_id:runId});
 assert.equal(response.status,200);
 assert.deepEqual(await response.json(),{ok:true,created:1,existing:1,members_added:0,people:[{source_ref:refB,person_id:userB,created:true},{source_ref:refC,person_id:personC,created:false}]});
 assert.deepEqual(f.calls.filter(call=>call[0]==='delete'),[['delete',userC]]);
 assert.deepEqual(f.calls.find(call=>call[1]==='record_migration_run_items'),['rpc','record_migration_run_items',{p_actor:id,p_run:runId,p_entity:'person',p_ids:[userB]}]);
 const stuck=bulkFixture({createdUserIds:[userB,userC],deleteErrors:[userC],rpcResults:{record_people_without_login:{data:[{source_ref:refB,person_id:userB,created:true},{source_ref:refC,person_id:personC,created:false}]}}});
 const response2=await bulk(stuck,{people:[pupil(refB),pupil(refC)],run_id:runId});
 assert.equal(response2.status,500);assert.deepEqual(await response2.json(),{error:'provision_cleanup_required'});
 assert.ok(steps(stuck).includes('record_migration_run_items'),'the recorded person is still tracked before the spare cleanup is reported');
});
test('bulk-people compensates every unrecorded Auth user when recording fails, and says so when cleanup fails',async()=>{
 for(const failing of [{error:{message:'private_database_detail'}},{data:null},{data:[{source_ref:refB,person_id:userB,created:true}]}]) {
  const f=bulkFixture({createdUserIds:[userB,userC],rpcResults:{record_people_without_login:failing}});
  const response=await bulk(f,{people:[pupil(refB),pupil(refC)]});
  assert.equal(response.status,failing.error?409:500);assert.deepEqual(await response.json(),{error:'operation_failed'});
  const expected=failing.data?.length?[['delete',userC]]:[['delete',userB],['delete',userC]];
  assert.deepEqual(f.calls.filter(call=>call[0]==='delete'),expected,'only users the database did not record are deleted');
 }
 for(const option of [{cleanupError:true},{cleanupThrows:true},{deleteErrors:[userC]}]) {
  const f=bulkFixture({createdUserIds:[userB,userC],rpcResults:{record_people_without_login:{error:{message:'private_database_detail'}}},...option});
  const response=await bulk(f,{people:[pupil(refB),pupil(refC)]});
  assert.equal(response.status,500);assert.deepEqual(await response.json(),{error:'provision_cleanup_required'});
 }
 const refused=bulkFixture({createError:true,createdUserIds:[userB,userC]});
 const response=await bulk(refused,{people:[pupil(refB),pupil(refC)]});
 assert.equal(response.status,409);assert.deepEqual(steps(refused),['lookup_person_refs','create'],'a failed createUser has no id to compensate');
});
test('bulk-people makes no Auth user when the lookup fails',async()=>{
 for(const lookup of [{error:{message:'private_database_detail'}},{data:null}]) {
  const f=bulkFixture({rpcResults:{lookup_person_refs:lookup}});const response=await bulk(f,{people:[pupil(refB)]});
  assert.equal(response.status,lookup.error?409:500);assert.deepEqual(await response.json(),{error:'operation_failed'});
  assert.deepEqual(steps(f),['lookup_person_refs']);
 }
});
test('bulk-people keeps recorded people when a later step fails, and tracks them in the run before memberships',async()=>{
 for(const failing of ['record_migration_run_items','add_class_members_by_ref']) {
  const f=bulkFixture({createdUserIds:[userB],rpcResults:{[failing]:{error:{message:'private_database_detail'}}}});
  const response=await bulk(f,{people:[pupil(refB)],members:[{...joined,person_ref:refB}],run_id:runId});
  assert.equal(response.status,409);assert.deepEqual(await response.json(),{error:'operation_failed'});
  assert.equal(f.calls.some(call=>call[0]==='delete'),false,'a recorded person is never compensated');
  const expected=['lookup_person_refs','create','record_people_without_login','record_migration_run_items'];
  assert.deepEqual(steps(f),failing==='record_migration_run_items'?expected:[...expected,'add_class_members_by_ref']);
 }
});

// Orphan sweep (MIGRATION_PLAN 7.5, K14 nologin_orphans).
const sweep=f=>createHandler('sweep-nologin-orphans',f.client,settings)(request({}));
test('orphan sweep is admin-only before any call',async()=>{
 for(const roles of [['teacher'],['student'],['parent']]) {
  const f=fixture({roles,rpcResults:{nologin_orphans:{data:[userB]}}});const response=await sweep(f);
  assert.equal(response.status,403);assert.deepEqual(await response.json(),{error:'admin_required'});assert.deepEqual(f.calls,[]);
 }
});
test('orphan sweep deletes every orphan id and lists failures by id only',async()=>{
 const f=fixture({roles:['admin'],deleteErrors:[userC],rpcResults:{nologin_orphans:{data:[userB,userC,personC]}}});
 const response=await sweep(f);
 assert.equal(response.status,200);assert.deepEqual(await response.json(),{ok:true,deleted:2,failed:[userC]});
 assert.deepEqual(f.calls,[['rpc','nologin_orphans',{p_actor:id}],['delete',userB],['delete',userC],['delete',personC]]);
 const thrown=fixture({roles:['admin'],cleanupThrows:true,rpcResults:{nologin_orphans:{data:[userB]}}});
 assert.deepEqual(await (await sweep(thrown)).json(),{ok:true,deleted:0,failed:[userB]});
});
test('orphan sweep deletes at most 100 per call and refuses a malformed orphan list',async()=>{
 const many=Array.from({length:101},(_,i)=>`00000000-0000-4000-8000-${String(i).padStart(12,'0')}`);
 const f=fixture({roles:['admin'],rpcResults:{nologin_orphans:{data:many}}});
 assert.deepEqual(await (await sweep(f)).json(),{ok:true,deleted:100,failed:[]});
 assert.deepEqual(f.calls.filter(call=>call[0]==='delete').map(call=>call[1]),many.slice(0,100));
 const objects=fixture({roles:['admin'],rpcResults:{nologin_orphans:{data:[{nologin_orphans:userB}]}}});
 assert.deepEqual(await (await sweep(objects)).json(),{ok:true,deleted:1,failed:[]});
 for(const reply of [{data:null},{data:[{id:userB}]},{data:['not-a-uuid']},{error:{message:'private_database_detail'}}]) {
  const g=fixture({roles:['admin'],rpcResults:{nologin_orphans:reply}});const response=await sweep(g);
  assert.equal(response.status,reply.error?409:500);assert.deepEqual(await response.json(),{error:'operation_failed'});
  assert.deepEqual(steps(g),['nologin_orphans']);
 }
});

// E7 remove-nologin-people (MIGRATION_PLAN 7.5, K19).
const remove=(f,body)=>createHandler('remove-nologin-people',f.client,settings)(request(body));
const letteredUser='abcdef01-2345-4678-89ab-cdef01234567';
test('remove-nologin-people is admin-only and checks every input before any call',async()=>{
 for(const roles of [['teacher'],['student'],['parent']]) {
  const f=fixture({roles});const response=await remove(f,{user_ids:[userB],reason:'undo'});
  assert.equal(response.status,403);assert.deepEqual(await response.json(),{error:'admin_required'});assert.deepEqual(f.calls,[]);
 }
 const many=Array.from({length:26},(_,i)=>`00000000-0000-4000-8000-${String(i).padStart(12,'0')}`);
 for(const body of [
  {reason:'undo'},{user_ids:[],reason:'undo'},{user_ids:many,reason:'undo'},{user_ids:userB,reason:'undo'},{user_ids:['not-a-uuid'],reason:'undo'},
  {user_ids:[letteredUser,letteredUser.toUpperCase()],reason:'undo'},{user_ids:[userB]},{user_ids:[userB],reason:'purge'},
  {user_ids:[userB],reason:'request'},{user_ids:[userB],reason:'request',request:''},{user_ids:[userB],reason:'request',request:'DSR 1'},{user_ids:[userB],reason:'request',request:'Somchai.Testname'},{user_ids:[userB],reason:'request',request:'DR-26-001'},{user_ids:[userB],reason:'request',request:'dr-2026-001'},
  {user_ids:[userB],reason:'request',request:'x'.repeat(41)},{user_ids:[userB],reason:'undo',request:42},{user_ids:[userB],reason:'undo',request:'DR-2026-001'},
 ]) {
  const f=fixture({roles:['admin']});const response=await remove(f,body);
  assert.equal(response.status,400,JSON.stringify(body).slice(0,120));assert.deepEqual(await response.json(),{error:'invalid_request'});assert.deepEqual(f.calls,[]);
 }
});
test('remove-nologin-people purges, then deletes, each id in order',async()=>{
 const f=fixture({roles:['admin']});
 const response=await remove(f,{user_ids:[userB,letteredUser.toUpperCase()],reason:'request',request:'DR-2026-001'});
 assert.equal(response.status,200);assert.deepEqual(await response.json(),{ok:true,removed:[userB,letteredUser],failed:[]});
 assert.deepEqual(f.calls,[
  ['rpc','purge_roster_pupil',{p_actor:id,p_user:userB,p_reason:'request',p_request:'DR-2026-001'}],['delete',userB],
  ['rpc','purge_roster_pupil',{p_actor:id,p_user:letteredUser,p_reason:'request',p_request:'DR-2026-001'}],['delete',letteredUser],
 ]);
 const undo=fixture({roles:['admin']});assert.equal((await remove(undo,{user_ids:[userB],reason:'undo'})).status,200);
 assert.deepEqual(undo.calls,[['rpc','purge_roster_pupil',{p_actor:id,p_user:userB,p_reason:'undo',p_request:null}],['delete',userB]]);
});
test('remove-nologin-people lists each failure by id, never deletes after a failed purge, and keeps going',async()=>{
 const f=fixture({roles:['admin'],deleteErrors:[personC],rpcResults:{purge_roster_pupil:args=>args.p_user===userB?{error:{message:'private_database_detail'}}:{data:null}}});
 const response=await remove(f,{user_ids:[userB,userC,personC],reason:'undo'});
 assert.equal(response.status,200);
 assert.deepEqual(await response.json(),{ok:false,removed:[userC],failed:[{id:userB,code:'purge_failed'},{id:personC,code:'auth_delete_failed'}]});
 assert.deepEqual(f.calls.map(call=>call[0]==='rpc'?`purge ${call[2].p_user}`:`delete ${call[1]}`),[`purge ${userB}`,`purge ${userC}`,`delete ${userC}`,`purge ${personC}`,`delete ${personC}`]);
 const thrown=fixture({roles:['admin'],cleanupThrows:true});
 f.client.rpc=async()=>{throw new Error('private_transport_detail')};
 assert.deepEqual(await (await remove(f,{user_ids:[userB],reason:'undo'})).json(),{ok:false,removed:[],failed:[{id:userB,code:'purge_failed'}]});
 assert.deepEqual(await (await remove(thrown,{user_ids:[userB],reason:'undo'})).json(),{ok:false,removed:[],failed:[{id:userB,code:'auth_delete_failed'}]});
});

test('remove-nologin-people counts a pupil who is already gone as removed, and only on a clear not-found (R15b P3)',async()=>{
 const refuse={rpcResults:{purge_roster_pupil:()=>({error:{message:'private_database_detail'}})}};
 const gone=fixture({roles:['admin'],...refuse});gone.client.auth.admin.getUserById=async()=>({error:{status:404,code:'user_not_found'}});
 assert.deepEqual(await (await remove(gone,{user_ids:[userB],reason:'undo'})).json(),{ok:true,removed:[userB],failed:[]});
 assert.equal(gone.calls.some(call=>call[0]==='delete'),false,'nothing is deleted twice');
 for(const lookup of [async()=>({data:{user:{id:userB}}}),async()=>({error:{status:500}}),async()=>{throw new Error('private_transport_detail')}]) {
  const kept=fixture({roles:['admin'],...refuse});kept.client.auth.admin.getUserById=lookup;
  assert.deepEqual(await (await remove(kept,{user_ids:[userB],reason:'undo'})).json(),{ok:false,removed:[],failed:[{id:userB,code:'purge_failed'}]});
 }
});
test('a missing pupil and a pupil of another school get the same 403, so the reply says nothing about an ID (review P3 #11)',async()=>{
 for(const roles of [['teacher'],['admin']]) for(const [action,body] of pausedRequests.slice(1)) {
  const missing=fixture({roles,targetMissing:true});const elsewhere=fixture({roles,targetOrg:'22222222-2222-4222-8222-222222222222'});
  for(const f of [missing,elsewhere]) {
   const response=await createHandler(action,f.client,settings)(request(body));
   assert.equal(response.status,403);assert.deepEqual(await response.json(),{error:'student_access_denied'});
  }
 }
});
test('an admin cannot pause or resume another admin: 403 admin_target, and nothing is written (Owner decision (a), 30 Sep)',async()=>{
 for(const [frozen,targetStatus] of [[true,'active'],[false,'frozen']]){
  const f=fixture({roles:['admin'],targetRoles:['admin','teacher'],targetStatus});
  const response=await createHandler('freeze-account',f.client,settings)(request({user_id:pauseStudent,frozen}));
  assert.equal(response.status,403);
  assert.equal((await response.json()).error,'admin_target');
  assert.deepEqual(f.calls,[]);
 }
 // A teacher target is still paused as before.
 const f=fixture({roles:['admin'],targetRoles:['teacher']});
 assert.equal((await createHandler('freeze-account',f.client,settings)(request({user_id:pauseStudent,frozen:true}))).status,200);
});


test('teacher account actions use server effective-date authority for the linked class',async()=>{
 for(const allowed of [true,false]) {
  let checks=0;
  const f=fixture({roles:['teacher'],classTeacher:newTeacherId,rpcResults:{class_teacher_access:args=>{
   checks++;assert.equal(args.p_actor,id);assert.equal(args.p_class,id);return {data:allowed};
  }}});
  const response=await createHandler('reset-student-password',f.client,settings)(request({student_id:pauseStudent}));
  assert.equal(response.status,allowed?200:403);assert.equal(checks,1);
  if(!allowed)assert.deepEqual(f.calls,[]);
 }
});
