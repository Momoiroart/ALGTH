import test from 'node:test';
import assert from 'node:assert/strict';
import {password,username,email,hash,secret,boundedJson,cors} from './auth-core.mjs';
import {createHandler} from './handler.mjs';
const id='11111111-1111-4111-8111-111111111111';
const settings={origins:'http://127.0.0.1:5175',studentDomain:'students.algorithmics.local'};
const request=(body={},headers={})=>new Request('http://localhost/function',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer synthetic',...headers},body:JSON.stringify(body)});
function fixture({roles=['student'],status='active',authError=false,updateError=false,rpcError=false}={}) {
 const calls=[];
 const client={auth:{getUser:async()=>authError?{error:{}}:{data:{user:{id,email:'parent@example.test',email_confirmed_at:'2026-01-01'}}},admin:{
 updateUserById:async(...args)=>{calls.push(['auth-update',...args]);return updateError?{error:{message:'private_provider_message'}}:{data:{user:{id}}}},
 createUser:async()=>{calls.push(['create']);return{data:{user:{id}}}},deleteUser:async(user)=>{calls.push(['delete',user]);return{data:{}}}}},
 rpc:async(name,args)=>{calls.push(['rpc',name,args]);return rpcError?{error:{}}:{data:null}},
 from:table=>{let operation='select';const query={select(){return query},eq(){return query},update(value){operation='update';calls.push([table,'update',value]);return query},insert(value){operation='insert';calls.push([table,'insert',value]);return query},single(){return Promise.resolve(queryResult())},then(resolve,reject){return Promise.resolve(queryResult()).then(resolve,reject)}};
 function queryResult(){if(operation!=='select')return{data:null};return{data:table==='profiles'?{id,org_id:id,status}:table==='user_roles'?roles.map(role=>({role})):table==='classes'?{id,org_id:id,status:'active',teacher_id:id}:table==='student_profiles'?{user_id:id,org_id:id}:[]}}return query}};
 return{client,calls};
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
