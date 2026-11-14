import test from 'node:test';
import assert from 'node:assert/strict';
import { setupClass, normalizeSetup } from './setup-class.mjs';
const key = n => `87161000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const actor={id:key(1),org_id:key(2)}, settings={studentDomain:'students.example.test',directParentLinks:true,parentConsentVersion:'synthetic-v1'};
test('release deletes only scoped RPC orphan IDs and preserves completed rows',async()=>{
 const calls=[];const client={rpc:async(name,args)=>{calls.push([name,args]);return {data:{user_ids:[key(90)],class_id:key(4),completed_count:1,pending_count:0}};},auth:{admin:{deleteUser:async user=>{calls.push(['deleteUser',user]);return {data:{}};}}}};
 const result=await setupClass(client,actor,{mode:'release',request_id:key(3)},settings);
 assert.deepEqual(calls,[['release_class_setup_orphans',{p_actor:actor.id,p_request:key(3)}],['deleteUser',key(90)]]);
 assert.deepEqual(result,{ok:true,class_id:key(4),completed_count:1});
});
test('release remains retryable when young accounts or deletion failures remain',async()=>{
 for(const pending of [true,false]){
  const client={rpc:async()=>({data:{user_ids:pending?[]:[key(90)],class_id:key(4),completed_count:0,pending_count:pending?1:0}}),auth:{admin:{deleteUser:async()=>({error:{status:500}})}}};
  await assert.rejects(setupClass(client,actor,{mode:'release',request_id:key(3)},settings),/setup_release_incomplete/);
 }
});
test('release busy or unauthorized never deletes accounts',async()=>{
 for(const code of ['55P03','42501']){
  let deleted=false;const client={rpc:async()=>({error:{code}}),auth:{admin:{deleteUser:async()=>{deleted=true;}}}};
  await assert.rejects(setupClass(client,actor,{mode:'release',request_id:key(3)},settings));assert.equal(deleted,false);
 }
});
const body=()=>({request_id:key(3),class:{id:key(4),name:'Synthetic class',teacher_id:null,learning_platform:'ours',branch:'Samyan'},parent_consent_confirmed:true,
 family_consents:[{parent_email:'parent@example.test',row_ids:[key(5)],confirmed:true}],
 pupils:[{row_id:key(5),display_name:'Synthetic pupil',username:'synthetic.pupil',temporary_password:'ABCDEFGH2345',parent_email:'parent@example.test',parent_password:'ABCDEFGH2346'}]});
function fixture({lostCreate=false,lostFinish=false,conflict=false}={}) {
 const calls=[],users=new Map(),done=new Map();let creates=0,firstFinish=lostFinish;
 const client={rpc:async(name,args)=>{
  calls.push([name,args]);
  if(name==='preflight_class_setup')return {data:{ok:true}};
  if(name==='begin_class_setup')return {data:{class_id:key(4),rows:[...done.values()]}};
  if(name==='class_setup_account')return conflict?{error:{code:'42501'}}:{data:users.get(args.p_email)??null};
  if(name==='finish_class_setup_row'){
   const row={row_id:args.p_row,student_id:args.p_student,status:'complete',parent_status:args.p_parent?'created':'none'};done.set(args.p_row,row);
   if(firstFinish){firstFinish=false;throw new Error('lost response');}return {data:row};
  }
  if(name==='record_class_setup_consents')return {data:null};
  if(name==='end_class_setup')return {data:null};
  throw new Error('unexpected RPC');
 },auth:{admin:{createUser:async args=>{
  calls.push(['createUser',args]);creates++;const user={id:key(100+creates)};users.set(args.email,{user_id:user.id,created:true});
  if(lostCreate)throw new Error('lost Auth response');return {data:{user}};
 }}}};return {client,calls,done,users,get creates(){return creates;}};
}
test('default-off parent feature fails before any side effect',async()=>{
 const f=fixture();await assert.rejects(setupClass(f.client,actor,body(),{studentDomain:settings.studentDomain}),/direct_parent_link_disabled/);assert.equal(f.calls.length,0);
});
test('parent consent and configured version are mandatory',()=>{
 assert.throws(()=>normalizeSetup({...body(),family_consents:undefined},settings),/parent_consent_required/);
 assert.throws(()=>normalizeSetup(body(),{...settings,parentConsentVersion:''}),/direct_parent_link_disabled/);
});
function familiesBody() {
 const b=body();
 b.pupils.push({...b.pupils[0],row_id:key(6),username:'synthetic.sibling'},
  {...b.pupils[0],row_id:key(7),username:'synthetic.other',parent_email:'other@example.test'},
  {...b.pupils[0],row_id:key(8),username:'synthetic.unlinked',parent_email:''});
 b.family_consents=[{parent_email:'parent@example.test',row_ids:[key(5),key(6)],confirmed:true},
  {parent_email:'other@example.test',row_ids:[key(7)],confirmed:true}];
 return b;
}
test('each family explicitly confirms its exact children without needing the legacy flag',()=>{
 const b=familiesBody();delete b.parent_consent_confirmed;
 const normalized=normalizeSetup(b,settings);
 assert.equal(normalized.parent_consent_confirmed,true);
 assert.equal(normalized.family_consents.length,2);
 b.parent_consent_confirmed=false;b.consent_version='client-forged';b.parentConsentVersion='client-forged';
 assert.deepEqual(normalizeSetup(b,settings),normalized);
 assert.equal(normalized.consent_version,settings.parentConsentVersion);
});
test('malformed or incomplete family consent fails before any RPC or Auth side effect',async()=>{
 const mutations=[
  b=>delete b.family_consents,
  b=>b.family_consents=[],
  b=>b.family_consents=null,
  b=>b.family_consents={},
  b=>b.family_consents.pop(),
  b=>b.family_consents.push({...b.family_consents[0]}),
  b=>b.family_consents[1]={...b.family_consents[0],parent_email:' PARENT@EXAMPLE.TEST '},
  b=>b.family_consents[1].parent_email='unknown@example.test',
  b=>b.family_consents[0].parent_email='',
  b=>b.family_consents[0].parent_email=42,
  b=>b.family_consents[0]=null,
  b=>b.family_consents[0]=[],
  b=>delete b.family_consents[0].confirmed,
  b=>b.family_consents[0].confirmed=false,
  b=>b.family_consents[0].confirmed='true',
  b=>b.family_consents[0].confirmed=1,
  b=>delete b.family_consents[0].row_ids,
  b=>b.family_consents[0].row_ids=key(5),
  b=>b.family_consents[0].row_ids=[],
  b=>b.family_consents[0].row_ids=[key(5)],
  b=>b.family_consents[0].row_ids=[key(5),key(6),key(7)],
  b=>b.family_consents[0].row_ids=[key(5),key(5)],
  b=>b.family_consents[0].row_ids=[key(5),key(7)],
  b=>b.family_consents[0].row_ids=[key(5),key(8)],
  b=>b.family_consents[0].row_ids=[key(5),key(99)],
  b=>b.family_consents[0].row_ids=[key(5),null],
  b=>b.family_consents[0].row_ids=[key(5),` ${key(6)} `],
 ];
 for (const [index,mutate] of mutations.entries()) {
  const b=familiesBody(),f=fixture();mutate(b);
  await assert.rejects(setupClass(f.client,actor,b,settings),error=>error.message==='parent_consent_required' && error.status===400,`case ${index}`);
  assert.equal(f.calls.length,0,`case ${index}`);
 }
});
test('consent ordering and email casing normalize to the same retry digest',async()=>{
 const b=familiesBody(),f=fixture();await setupClass(f.client,actor,b,settings);
 const original=normalizeSetup(b,settings);
 b.family_consents.reverse();b.family_consents[1].row_ids.reverse();
 b.family_consents.forEach(c=>{c.parent_email=` ${c.parent_email.toUpperCase()} `;});
 b.pupils[0].parent_email=' PARENT@EXAMPLE.TEST ';
 assert.deepEqual(normalizeSetup(b,settings),original);
 assert.deepEqual(original.family_consents.map(c=>c.parent_email),['other@example.test','parent@example.test']);
 assert.deepEqual(original.family_consents[1].row_ids,[key(5),key(6)]);
 const g=fixture();await setupClass(g.client,actor,b,settings);
 assert.equal(g.calls.find(([n])=>n==='begin_class_setup')[1].p_hash,f.calls.find(([n])=>n==='begin_class_setup')[1].p_hash);
});
test('family ticks are stored by email digest before any account is made',async()=>{
 const f=fixture();await setupClass(f.client,actor,familiesBody(),settings);
 const names=f.calls.map(([n])=>n),recorded=f.calls.find(([n])=>n==='record_class_setup_consents');
 assert(names.indexOf('record_class_setup_consents')>names.indexOf('begin_class_setup'));
 assert(names.indexOf('record_class_setup_consents')<names.indexOf('createUser'));
 assert.equal(names.filter(n=>n==='record_class_setup_consents').length,1);
 assert.equal(recorded[1].p_version,settings.parentConsentVersion);assert.equal(recorded[1].p_actor,actor.id);
 assert.equal(recorded[1].p_consents.length,2);
 assert(!JSON.stringify(recorded[1]).includes('@'));
 const finishKeys=new Set(f.calls.filter(([n,a])=>n==='finish_class_setup_row'&&a.p_parent_key).map(([,a])=>a.p_parent_key));
 assert.deepEqual(new Set(recorded[1].p_consents.map(c=>c.parent_key)),finishKeys);
 assert.deepEqual(recorded[1].p_consents.find(c=>c.row_ids.length===2).row_ids,[key(5),key(6)]);
});
test('no family tick call without parents, and a refused tick makes no accounts',async()=>{
 const f=fixture(),b=body();b.pupils[0].parent_email='';delete b.pupils[0].parent_password;b.family_consents=[];
 await setupClass(f.client,actor,b,settings);assert(!f.calls.some(([n])=>n==='record_class_setup_consents'));
 const g=fixture(),rpc=g.client.rpc;g.client.rpc=async(name,args)=>name==='record_class_setup_consents'?(g.calls.push([name,args]),{error:{code:'40001'}}):rpc(name,args);
 await assert.rejects(setupClass(g.client,actor,body(),settings),/setup_changed/);
 assert.equal(g.creates,0);assert(g.calls.some(([n])=>n==='end_class_setup'));
});
test('no-parent setup permits only omitted or empty consent and never trusts the aggregate',()=>{
 for (const pupils of [[],[{...body().pupils[0],parent_email:''}]]) {
  for (const consents of [undefined,[]]) {
   const b={...body(),pupils,family_consents:consents};
   const normalized=normalizeSetup(b,{studentDomain:settings.studentDomain});
   assert.deepEqual(normalized.family_consents,[]);
   assert.equal(normalized.parent_consent_confirmed,false);assert.equal(normalized.consent_version,null);
  }
  assert.throws(()=>normalizeSetup({...body(),pupils},settings),/parent_consent_required/);
 }
});
test('cards must have exactly twelve approved characters and both character kinds',()=>{
 for(const pass of ['short','abcdefghijkl','ABCDEFGHIJKL','234567892345','ABCDEFGH234!']){
  const b=body();b.pupils[0].temporary_password=pass;assert.throws(()=>normalizeSetup(b,settings),/invalid_request/);
 }
});
test('duplicate row IDs and different sibling parent passwords fail before calls',()=>{
 const b=body();b.pupils.push({...b.pupils[0],username:'pupil.other'});assert.throws(()=>normalizeSetup(b,settings));
 b.pupils[1].row_id=key(7);b.pupils[1].parent_password='ABCDEFGH2347';assert.throws(()=>normalizeSetup(b,settings));
});
test('lost Auth create response recovers through private ownership lookup',async()=>{
 const f=fixture({lostCreate:true}),b=body();const result=await setupClass(f.client,actor,b,settings);
 assert.equal(result.ok,true);assert.equal(f.creates,2);
 const calls=f.calls.filter(([name])=>name==='createUser');
 assert.equal(calls[0][1].app_metadata.class_setup_actor,actor.id);
 assert.equal(calls[1][1].app_metadata.class_setup_key,`pupil:${key(5)}`);
 assert(!JSON.stringify(result).includes('ABCDEFGH'));
 const begin=f.calls.find(([name])=>name==='begin_class_setup')[1];assert.match(begin.p_hash,/^[a-f0-9]{64}$/);assert(!JSON.stringify(begin).includes('ABCDEFGH'));
});
test('lost SQL finalization response returns failure then retry reuses complete row without Auth reset',async()=>{
 const f=fixture({lostFinish:true}),b=body();const first=await setupClass(f.client,actor,b,settings);assert.equal(first.ok,false);
 const count=f.creates;const retry=await setupClass(f.client,actor,b,settings);assert.equal(retry.ok,true);assert.equal(f.creates,count);assert.equal(retry.rows[0].parent_status,'created');
});
test('existing eligible parent is reused without credential mutation',async()=>{
 const f=fixture();f.users.set('parent@example.test',{user_id:key(80),created:false});
 await setupClass(f.client,actor,body(),settings);assert.equal(f.creates,1);
 assert(f.calls.filter(([n])=>n==='createUser').every(([,args])=>args.email!=='parent@example.test'));
});
test('unknown/conflicting parent is not adopted and no pupil Auth is created',async()=>{
 const f=fixture({conflict:true});const r=await setupClass(f.client,actor,body(),settings);assert.equal(r.ok,false);assert.equal(f.creates,0);assert.equal(r.rows[0].code,'operation_failed');
});
test('no-login pupils use stable owned addresses, discarded passwords and a long ban',async()=>{
 const f=fixture(),b=body();b.class.learning_platform='algonova';b.family_consents=[];b.pupils[0].parent_email='';delete b.pupils[0].parent_password;
 const result=await setupClass(f.client,actor,b,settings);assert.equal(result.ok,true);
 const args=f.calls.find(([n])=>n==='createUser')[1];assert.equal(args.email_confirm,false);assert.equal(args.ban_duration,'876000h');
 assert.equal(args.app_metadata.account_kind,'nonlogin');assert(!args.email.includes('synthetic.pupil'));assert.notEqual(args.password,b.pupils[0].temporary_password);
});
test('busy or changed claim is not converted into partial row success',async()=>{
 for(const [code,message] of [['55P03','setup_busy'],['40001','setup_changed']]){
  let calls=0;const client={rpc:async()=>{calls++;return {error:{code}};}};
  await assert.rejects(setupClass(client,actor,body(),settings),new RegExp(message));assert.equal(calls,1);
 }
});
test('parent feature is not required for class-only setup',async()=>{
 const f=fixture(),b=body();b.pupils=[];b.family_consents=[];assert.equal((await setupClass(f.client,actor,b,{studentDomain:settings.studentDomain})).ok,true);assert.equal(f.creates,0);
});

test('preflight conflict is a structured safe-to-edit error before class or Auth creation',async()=>{
 const calls=[];const client={rpc:async(name)=>{calls.push(name);return {data:{ok:false,rows:[{row_id:key(5),code:'username_unavailable'}]}};}};
 await assert.rejects(setupClass(client,actor,body(),settings),error=>error.message==='setup_validation_failed' && error.detail.rows[0].row_id===key(5));
 assert.deepEqual(calls,['preflight_class_setup']);
});

test('setup handler rejects teachers before setup RPC or Auth creation',async()=>{
 const {createHandler}=await import('./handler.mjs');let calls=0;
 const client={auth:{getUser:async()=>({data:{user:{id:actor.id}}})},from:table=>{
  const q={select(){return q;},eq(){return q;},single:async()=>({data:{...actor,status:'active'}}),then:resolve=>resolve({data:table==='user_roles'?[{role:'teacher'}]:null})};return q;
 },rpc:async()=>{calls++;throw new Error('must not call');}};
 const response=await createHandler('setup-class',client,{...settings,origins:'http://example.test'})(new Request('http://example.test',{method:'POST',headers:{authorization:'Bearer synthetic','content-type':'application/json'},body:JSON.stringify(body())}));
 assert.equal(response.status,403);assert.deepEqual(await response.json(),{error:'admin_required'});assert.equal(calls,0);
});
test('request hashes differ when an in-memory temporary credential changes',async()=>{
 const f=fixture(),b=body();await setupClass(f.client,actor,b,settings);const first=f.calls.find(([n])=>n==='begin_class_setup')[1].p_hash;
 b.pupils[0].temporary_password='ABCDEFGH2348';const g=fixture();await setupClass(g.client,actor,b,settings);
 assert.notEqual(g.calls.find(([n])=>n==='begin_class_setup')[1].p_hash,first);
});


test('receipt receives the validated row count including class-only setup',async()=>{
 for (const count of [0,1]) {
  const f=fixture(),b=body();if(count===0){b.pupils=[];b.family_consents=[];}
  b.class.setup_row_count=25;
  await setupClass(f.client,actor,b,settings);
  const begin=f.calls.find(([name])=>name==='begin_class_setup')[1];
  assert.equal(begin.p_class.setup_row_count,count);
 }
});
