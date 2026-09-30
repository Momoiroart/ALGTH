// W3 (Relief R7; MIGRATION_PLAN 7.5, V1/V2, K12): explicit local-only synthetic integration of the migration Edge
// functions on the demo stack, once W4 has installed C1-C3, R5/R6 and C5. Never prints tokens, passwords, addresses or
// provider errors. Run: node supabase/functions/migration.integration.mjs (from platform/, with functions served). Needs
// Claude's C6 (scripts/demo-target.mjs): until C6 merges the import fails, so the script cannot run anywhere.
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
async function login(email,password='LocalDemo!2026'){const c=client();const result=await c.auth.signInWithPassword({email,password});assert.ok(!result.error,'Synthetic login failed');return result.data.session.access_token}
async function call(name,token,body){const response=await fetch(`${info.API_URL}/functions/v1/${name}`,{method:'POST',headers:{apikey:publicKey,authorization:`Bearer ${token}`,'content-type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(20000)});let data;try{data=await response.json()}catch{throw new Error('Edge returned non-JSON')};return{status:response.status,data}}
let passed=0;const check=(condition,label)=>{assert.ok(condition,label);passed++};
const hex=()=>crypto.randomUUID().replaceAll('-','').slice(0,16);
const NOLOGIN=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}@nologin\.algorithmics\.invalid$/;
const METADATA_KEYS=new Set(['account_kind','sub','email','email_verified','phone_verified']);
const leftovers=new Set();let admin=null;

/** V1/V2: a no-login placeholder fails every way in, and a link made for it by the server never yields a session. */
async function assertNoWayIn(user){
 const password=await client().auth.signInWithPassword({email:user.email,password:`Synthetic-${hex()}-9`});
 check(password.error&&!password.data?.session,'Password sign-in fails for a no-login placeholder');
 const upper=await client().auth.signInWithPassword({email:user.email.toUpperCase(),password:`Synthetic-${hex()}-9`});
 check(upper.error&&!upper.data?.session,'Password sign-in fails whatever the address case');
 const otp=await client().auth.signInWithOtp({email:user.email,options:{shouldCreateUser:false}});
 check(!otp.data?.session,'An e-mail code request never returns a session');
 for(const type of ['magiclink','recovery']) {
  const link=await service.auth.admin.generateLink({type,email:user.email});
  if(link.error){check(true,`No ${type} link is issued for a banned placeholder`);continue;}
  const verified=await client().auth.verifyOtp({type:type==='magiclink'?'magiclink':'recovery',token_hash:link.data.properties.hashed_token});
  check(verified.error&&!verified.data?.session,`A ${type} link made for a placeholder never signs it in (banned)`);
 }
}

try{
 admin=await login('demo.admin.a@example.test');const teacher=await login('demo.teacher.a@example.test');
 const people=[{source_ref:`reg:${hex()}`,display_name:'Synthetic W3 one'},{source_ref:`new:${hex()}`,display_name:'Synthetic W3 two'}];
 // E5: admins only; two pupils without a login; a repeat is idempotent.
 let r=await call('bulk-people',teacher,{people});check(r.status===403&&r.data.error==='admin_required','A teacher cannot record pupils');
 r=await call('bulk-people',admin,{people});
 check(r.status===200&&r.data.created===2&&r.data.existing===0,'An admin records two pupils without a login (reg: and new: refs)');
 const ids=r.data.people.map(row=>row.person_id);ids.forEach(id=>leftovers.add(id));
 r=await call('bulk-people',admin,{people});check(r.status===200&&r.data.created===0&&r.data.existing===2,'Sending the same people again creates nobody');
 // K10-K12: roster_only, no username, and an Auth user that is the placeholder shape: unconfirmed, no phone, banned.
 const profiles=await service.from('profiles').select('id,status').in('id',ids);
 check(!profiles.error&&profiles.data.length===2&&profiles.data.every(row=>row.status==='roster_only'),'Both are roster_only');
 const learners=await service.from('student_profiles').select('user_id,username').in('user_id',ids);
 check(!learners.error&&learners.data.length===2&&learners.data.every(row=>row.username===null),'Neither has a username');
 for(const id of ids){
  const found=await service.auth.admin.getUserById(id);assert.ok(!found.error,'Synthetic Auth read failed');const user=found.data.user;
  check(NOLOGIN.test(user.email),'The Auth address is a random uuid in the no-login domain');
  check(!user.email_confirmed_at&&!user.phone,'GoTrue leaves the admin-created placeholder unconfirmed, with no phone');
  check(user.banned_until&&new Date(user.banned_until).getTime()>Date.now()+50*365*86400000,'The placeholder is banned for more than 50 years');
  const metadata=user.user_metadata??{};
  check(Object.keys(metadata).every(key=>METADATA_KEYS.has(key)),'User metadata holds only the keys verify accepts');
  check((metadata.sub===undefined||metadata.sub===id)&&(metadata.email===undefined||metadata.email===user.email)
   &&[metadata.email_verified,metadata.phone_verified].every(flag=>flag===undefined||flag===false),'User metadata values are the placeholder\'s own');
  await assertNoWayIn(user);
 }
 // E1-E4 refuse a pupil without a login.
 for(const [name,body] of [['freeze-account',{user_id:ids[0],frozen:true}],['reset-student-password',{student_id:ids[0]}],['invite-parent',{student_id:ids[0],email:'demo.parent.a@example.test'}]]){
  r=await call(name,admin,body);check(r.status===409&&r.data.error==='account_not_eligible',`${name} refuses a pupil without a login`);
 }
 // The sweep leaves a fresh orphan alone (only orphans older than an hour go).
 const orphan=await service.auth.admin.createUser({email:`${crypto.randomUUID()}@nologin.algorithmics.invalid`,password:`Synthetic-${hex()}-9`,email_confirm:false,ban_duration:'876000h'});
 assert.ok(!orphan.error,'Synthetic orphan setup failed');leftovers.add(orphan.data.user.id);
 r=await call('sweep-nologin-orphans',teacher,{});check(r.status===403,'A teacher cannot sweep');
 r=await call('sweep-nologin-orphans',admin,{});check(r.status===200&&!r.data.failed.length,'The sweep runs for an admin');
 check(!(await service.auth.admin.getUserById(orphan.data.user.id)).error,'A fresh orphan is left alone');
 // E7: admins only; both pupils go, profile and Auth user; a repeat reports them as failed, never as removed twice.
 r=await call('remove-nologin-people',teacher,{user_ids:ids,reason:'undo'});check(r.status===403,'A teacher cannot remove pupils');
 r=await call('remove-nologin-people',admin,{user_ids:ids,reason:'undo'});
 check(r.status===200&&r.data.ok===true&&r.data.removed.length===2,'An admin removes both pupils (purge, then the Auth user)');
 ids.forEach(id=>leftovers.delete(id));
 const gone=await service.from('profiles').select('id').in('id',ids);check(!gone.error&&gone.data.length===0,'No profile is left');
 for(const id of ids) check((await service.auth.admin.getUserById(id)).error,'No Auth user is left');
 r=await call('remove-nologin-people',admin,{user_ids:ids,reason:'undo'});check(r.status===200&&r.data.removed.length===0,'Removing them again removes nothing');
 console.log(`Migration Edge integration: ${passed} synthetic assertions passed.`);
}finally{
 // A leftover pupil goes the way E7 takes it (purge, then Auth); anything else by its Auth user alone.
 const cleanupErrors=[];
 if(admin&&leftovers.size){const pupils=[...leftovers].filter(Boolean);await call('remove-nologin-people',admin,{user_ids:pupils,reason:'undo'}).catch(()=>null);}
 for(const id of leftovers){if((await service.auth.admin.getUserById(id)).error)continue;const result=await service.auth.admin.deleteUser(id);if(result.error)cleanupErrors.push('account')}
 assert.ok(cleanupErrors.length===0,`Synthetic cleanup failed (${cleanupErrors.join(', ')})`);
}
