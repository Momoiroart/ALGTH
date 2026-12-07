import { setupClass } from './setup-class.mjs';
import { ApiError, requireValue, text, uuid, username, password, weakReasons, email, secret, hash, boundedJson, cors, NOLOGIN_EMAIL_DOMAIN, inEmailDomain, cardPassword, discardedPassword } from './auth-core.mjs';
const checked = result => { if (result.error) throw new ApiError(409, 'operation_failed'); return result.data; };
// True only when Auth answers that the user does not exist (a lookup failure is not proof of anything).
const authUserGone = async (client, userId) => {
 try { const found = await client.auth.admin.getUserById(userId); return !!found?.error && (found.error.status === 404 || found.error.code === 'user_not_found'); }
 catch { return false; }
};
// Shapes the migration service functions accept (K11, K6, K14), checked here before any call. K11 as amended (Claude
// 23:47): 'new:' is the opaque ref an "Add pupil (no login)" form draws once, next to the keyed reg: and app: refs.
const PERSON_REF=/^(reg|app|new):[0-9a-f]{16}$/, CLASS_REF=/^classdb:[a-z0-9][a-z0-9._-]{0,59}$/;
const JOINED_AT=/^[0-9]{4}-[0-9]{2}-[0-9]{2}([T ][0-9]{2}:[0-9]{2}(:[0-9]{2}(\.[0-9]{1,6})?)?(Z|[+-][0-9]{2}(:?[0-9]{2})?))?$/;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const matching=(value,pattern)=>{requireValue(typeof value==='string'&&pattern.test(value));return value;};
const exactKeys=(value,keys)=>requireValue(value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(key=>Object.hasOwn(value,key)));
// K12: the database records a no-login Auth user only while it is banned for more than 50 years.
const banned=user=>Date.parse(user?.banned_until)>Date.now()+50*365.25*86400000;
export function createHandler(action, client, settings) {
 return async request => {
  let headers = {'Content-Type':'application/json','Cache-Control':'no-store'};
  try {
   headers = cors(request, settings.origins);
   if (request.method === 'OPTIONS') return new Response(null,{status:204,headers});
   requireValue(request.method === 'POST',405,'method_not_allowed');
   const authorization = request.headers.get('authorization') || '';
   requireValue(/^Bearer [^\s]+$/.test(authorization),401,'authentication_required');
   const identity = await client.auth.getUser(authorization.slice(7));
   requireValue(!identity.error && identity.data?.user,401,'authentication_required');
   const user = identity.data.user;
   const body = await boundedJson(request);
   // Invite acceptance permits a verified Auth user who has not joined an org yet.
   if (action === 'accept-parent-invite') {
    requireValue(user.email_confirmed_at && user.email,403,'verified_email_required');
    requireValue(typeof body.token === 'string' && /^[a-f0-9]{48}$/.test(body.token));
    const accepted=await client.rpc('accept_parent_token',{p_user:user.id,p_hash:await hash(body.token)});
    if(accepted.error?.code==='42501' && accepted.error.message==='Staff accounts cannot be parents') {
     throw new ApiError(403,'staff_account');
    }
    checked(accepted);
    return Response.json({ok:true},{headers});
   }
   const actor = checked(await client.from('profiles').select('id,org_id,status').eq('id',user.id).single());
   requireValue(actor?.status === 'active',403,'active_account_required');
   const roles = checked(await client.from('user_roles').select('role').eq('user_id',user.id).eq('org_id',actor.org_id)).map(row=>row.role);
   const admin = roles.includes('admin');
   const manageClass = async classId => {
    const record = checked(await client.from('classes').select('id,org_id,status,learning_platform').eq('id',uuid(classId)).single());
    requireValue(record.org_id === actor.org_id && ['active','paused'].includes(record.status),403,'class_access_denied');
    // K16: an algonova class learns elsewhere and its pupils get no login. The database
    // refuses too; this stops the batch before any Auth user exists (fail closed).
    requireValue(record.learning_platform === 'ours',409,'class_external_platform');return record;
   };
   // P3: the invite email, sent by Auth only after the invite row is saved. The link goes back to the app that asked
   // (its Origin, already checked against the allowlist by cors) at /invite?code=<token>; the email template adds
   // token_hash and type=invite. Best effort: the code works either way, so a failure is a reason, never a 4xx/5xx,
   // and the provider's text is never passed on. An address that already has an Auth user (a second child, a staff
   // account) gets no email: GoTrue answers 422 email_exists, and the school shares the code instead.
   // Relief 00:22 #2: that case and a failed email answer the same reason, "not_emailed", so the reply never says
   // whether an address has an account; which one it was goes to the server log, without the address.
   const inviteEmail = async (recipient, token) => {
    const origin = request.headers.get('origin');
    if (!origin) return {emailed:false,reason:'no_origin'};
    const log = settings.log ?? (line => console.error(line));
    const notEmailed = cause => { log(`invite-parent: email not sent (${cause})`); return {emailed:false,reason:'not_emailed'}; };
    try {
     const sent = await client.auth.admin.inviteUserByEmail(recipient,{redirectTo:`${origin}/invite?code=${token}`});
     if (!sent?.error) return {emailed:true};
     return notEmailed(sent.error.code==='email_exists'||sent.error.status===422?'existing_account':'email_failed');
    } catch { return notEmailed('email_failed'); }
   };
   const manageStudent = async studentId => {
    uuid(studentId);
    // maybeSingle: a missing pupil and another school's pupil both answer 403, so the reply says nothing about
    // whether an ID exists (Claude 22:28 P3 #11).
    const target = checked(await client.from('student_profiles').select('user_id,org_id').eq('user_id',studentId).maybeSingle());
    requireValue(target && target.org_id === actor.org_id,403,'student_access_denied');
    // A teacher must never reset an administrator's credentials through a dual-role account.
    const targetRoles=checked(await client.from('user_roles').select('role').eq('user_id',studentId));
    requireValue(admin || targetRoles.every(row=>row.role==='student'),403,'student_access_denied');
    if (!admin) {
     requireValue(roles.includes('teacher'),403,'student_access_denied');
     const memberships=checked(await client.from('class_members').select('class_id').eq('student_id',studentId).eq('org_id',actor.org_id));
     // The service-role client bypasses RLS, so a pending urgent class must
     // never grant account control, even if an admin has added its pupils.
     let allowed=false;
     for(const membership of memberships){
      const access=checked(await client.rpc('class_teacher_access',{p_class:membership.class_id,p_actor:user.id}));
      if(access===true){allowed=true;break;}
     }
     requireValue(allowed,403,'student_access_denied');
    }
    // K17: only an active pupil gets a new password or a parent link. Checked after
    // authorization, so a caller without access still sees 403, not the status.
    const profile=checked(await client.from('profiles').select('status').eq('id',studentId).eq('org_id',actor.org_id).single());
    requireValue(profile?.status==='active',409,'account_not_eligible');
    return target;
   };
   let result={ok:true};
   if(action==='setup-class') {
    requireValue(admin,403,'admin_required');
    result=await setupClass(client,actor,body,settings);
   } else if(action==='change-student-password') {
    requireValue(roles.includes('student'),403,'student_required');
    const student=checked(await client.from('student_profiles').select('user_id,org_id').eq('user_id',user.id).eq('org_id',actor.org_id).single());
    requireValue(student?.user_id===user.id,403,'student_required');
    const next=password(body.password);
    // GoTrue's own refusal of a weak password (hosted: the leaked-password check) goes back as 422 with its known
    // reasons only, never the provider's text (Claude, 30 Sep 03:27 REQUEST 1); the flag stays set.
    const updated=await client.auth.admin.updateUserById(user.id,{password:next});
    if(updated.error&&(updated.error.code==='weak_password'||updated.error.name==='AuthWeakPasswordError'))
     throw new ApiError(422,'weak_password',{reasons:weakReasons(updated.error.reasons)});
    checked(updated);
    checked(await client.from('student_profiles').update({must_change_password:false}).eq('user_id',user.id).eq('org_id',actor.org_id));
   } else if(action==='provision-teacher') {
    requireValue(admin,403,'admin_required');
    const address=email(body.email);
    const displayName=text(body.display_name,1,100);
    requireValue(!inEmailDomain(address,settings.studentDomain),400,'adult_email_required');
    // K12: no-login addresses belong only to people recorded without a login.
    requireValue(!inEmailDomain(address,NOLOGIN_EMAIL_DOMAIN),400,'adult_email_required');
    const temporary=cardPassword();
    let createdId;
    try {
     // createUser never looks up or resets an existing email identity. A
     // duplicate fails before an ID is eligible for compensation.
     const auth=checked(await client.auth.admin.createUser({email:address,password:temporary,email_confirm:true}));
     requireValue(auth.user?.id,500,'operation_failed');createdId=auth.user.id;
     checked(await client.rpc('provision_teacher_record',{p_actor:user.id,p_user:createdId,p_name:displayName}));
    } catch(error) {
     if(createdId) {
      try {const cleanup=await client.auth.admin.deleteUser(createdId);if(cleanup.error)throw new Error('cleanup');}
      catch {throw new ApiError(500,'provision_cleanup_required');}
     }
     throw error;
    }
    result={ok:true,card:{user_id:createdId,email:address,temporary_password:temporary}};
   } else if(action==='provision-students') {
    // Only admins create pupil accounts. Reject before even resolving the
    // target class, especially before Auth creation needs compensation.
    requireValue(admin,403,'admin_required');
    const cls=await manageClass(body.class_id);
    requireValue(Array.isArray(body.students)&&body.students.length>0&&body.students.length<=25);
    const entries=body.students.map(entry=>{requireValue(entry && typeof entry==='object' && !Array.isArray(entry));return {username:username(entry.username),display_name:text(entry.display_name,1,100)};});
    requireValue(new Set(entries.map(entry=>entry.username)).size===entries.length);
    requireValue(/^[a-z0-9.-]+$/.test(settings.studentDomain),500,'server_configuration');
    const created=[]; const cards=[];
    try {
     for(const entry of entries) {
      const temporary=cardPassword();
      const auth=checked(await client.auth.admin.createUser({email:`${entry.username}@${settings.studentDomain}`,password:temporary,email_confirm:true}));
      requireValue(auth.user?.id,500,'operation_failed');created.push(auth.user.id);
      checked(await client.rpc('provision_student_record',{p_actor:user.id,p_class:cls.id,p_user:auth.user.id,p_username:entry.username,p_name:entry.display_name}));
      cards.push({user_id:auth.user.id,username:entry.username,temporary_password:temporary});
     }
    } catch(error) {
     let failed=false;
     for(const id of created) {try {const cleanup=await client.auth.admin.deleteUser(id);if(cleanup.error)failed=true;}catch{failed=true;}}
     if(failed) throw new ApiError(500,'provision_cleanup_required');
     throw error;
    }
    result={ok:true,cards};
   } else if(action==='reset-student-password') {
    await manageStudent(body.student_id);const temporary=cardPassword();
    // Fail closed: the gate is raised before changing Auth; leave it raised on failure.
    checked(await client.from('student_profiles').update({must_change_password:true,onboarding_complete:false}).eq('user_id',body.student_id).eq('org_id',actor.org_id));
    checked(await client.auth.admin.updateUserById(body.student_id,{password:temporary}));
    result={ok:true,temporary_password:temporary};
   } else if(action==='invite-parent') {
    await manageStudent(body.student_id);const recipient=email(body.email);
    // A pupil's or a no-login address can never be a parent's sign-in: refused before any write or email.
    requireValue(!inEmailDomain(recipient,NOLOGIN_EMAIL_DOMAIN)&&!(settings.studentDomain&&inEmailDomain(recipient,settings.studentDomain)));
    const token=secret();
    checked(await client.from('parent_invites').insert({org_id:actor.org_id,student_id:body.student_id,created_by:user.id,recipient_email:recipient,token_hash:await hash(token),expires_at:new Date(Date.now()+72*3600000).toISOString()}));
    result={ok:true,token,expires_in_seconds:72*3600,...await inviteEmail(recipient,token)};
   } else if(action==='link-parent') {
    // Owner #10775 / #11777 (Admin Q1-Q7): an admin makes the parent's account (or finds the school's existing parent
    // account for that email) and links it to the pupil in one call. No invite code, no email round trip. A new account
    // is a fixed account: its card password works at once and is never forced to change (migration 20261206120000).
    // Admin only (Q6 a); the same server switch and consent version as the class wizard's direct link (Q1 a, Q2 a).
    requireValue(admin,403,'admin_required');
    requireValue(settings.directParentLinks===true&&typeof settings.parentConsentVersion==='string'&&settings.parentConsentVersion.length>0&&settings.parentConsentVersion.length<=100,409,'direct_parent_link_disabled');
    const requestId=uuid(body.request_id).toLowerCase(), studentId=uuid(body.student_id).toLowerCase();
    requireValue(body.consent===true,400,'parent_consent_required');
    const recipient=email(body.email);
    requireValue(!inEmailDomain(recipient,NOLOGIN_EMAIL_DOMAIN)&&!(settings.studentDomain&&inEmailDomain(recipient,settings.studentDomain)),400,'adult_email_required');
    const optional=(value,max)=>value==null||value===''?null:text(value,1,max);
    const contactName=optional(body.name,100), phone=optional(body.phone,30), line=optional(body.line_id,50);
    requireValue(!contactName||!/[\u0000-\u001f\u007f-\u009f]/.test(contactName));
    requireValue(!phone||/^[0-9+() -]{6,30}$/.test(phone),400,'invalid_contact');
    requireValue(!line||/^[A-Za-z0-9._@-]{1,50}$/.test(line),400,'invalid_contact');
    await manageStudent(studentId);
    // One refusal for staff, pupils, other schools, paused or unconfirmed accounts, so the reply never says which.
    const lookup=async()=>{
     const found=await client.rpc('admin_parent_lookup',{p_actor:user.id,p_email:recipient,p_request:requestId});
     if(found.error?.code==='42501') throw new ApiError(409,'parent_unavailable');
     return checked(found);
    };
    let found=await lookup(), madeNow=null, card=null;
    if(!found) {
     card=cardPassword();
     try {
      const made=await client.auth.admin.createUser({email:recipient,password:card,email_confirm:true,
       app_metadata:{parent_link_request:requestId,parent_link_actor:user.id,parent_link_org:actor.org_id}});
      if(made.error||!made.data?.user?.id) throw new Error('create');
      madeNow=made.data.user.id;
      found={user_id:madeNow,created:true};
     } catch {
      // Another tab may have made it a moment ago: read again, and give up only if there is still nothing to use.
      card=null;
      found=await lookup();
      requireValue(found,409,'account_create_failed');
     }
    }
    // A retry after a lost reply finds the account this request made: its card was never seen, so it gets a new one.
    if(found.created&&!madeNow) {
     card=cardPassword();
     checked(await client.auth.admin.updateUserById(found.user_id,{password:card}));
    }
    let linked;
    try {
     linked=checked(await client.rpc('admin_link_parent',{p_actor:user.id,p_request:requestId,p_student:studentId,p_parent:found.user_id,
      p_name:contactName,p_phone:phone,p_line:line,p_consent:settings.parentConsentVersion}));
    } catch(error) {
     // Only an account made by this very call is removed: nothing can have linked it yet.
     if(madeNow) {
      try {const gone=await client.auth.admin.deleteUser(madeNow);if(gone.error)throw new Error('cleanup');}
      catch {throw new ApiError(500,'provision_cleanup_required');}
     }
     throw error;
    }
    result={ok:true,parent_id:found.user_id,created:found.created===true,already_linked:linked?.already_linked===true,
     card:found.created===true&&card?{user_id:found.user_id,email:recipient,temporary_password:card}:null};
   } else if(action==='save-parent-contact') {
    // Owner #11777 Q7 b: the admin keeps or corrects a parent's name, phone and LINE ID (Families record). Admin only.
    requireValue(admin,403,'admin_required');
    const parentId=uuid(body.parent_id).toLowerCase();
    const optional=(value,max)=>value==null||value===''?null:text(value,1,max);
    const contactName=optional(body.name,100), phone=optional(body.phone,30), line=optional(body.line_id,50);
    requireValue(!contactName||!/[\u0000-\u001f\u007f-\u009f]/.test(contactName));
    requireValue(!phone||/^[0-9+() -]{6,30}$/.test(phone),400,'invalid_contact');
    requireValue(!line||/^[A-Za-z0-9._@-]{1,50}$/.test(line),400,'invalid_contact');
    const saved=await client.rpc('admin_save_parent_contact',{p_actor:user.id,p_parent:parentId,p_name:contactName,p_phone:phone,p_line:line});
    if(saved.error?.code==='42501') throw new ApiError(403,'parent_unavailable');
    checked(saved);
   } else if(action==='freeze-account') {
    requireValue(admin,403,'admin_required');
    // UUIDs compare case-insensitively downstream, so the self check and every write use one lower-case form.
    const targetId=uuid(body.user_id).toLowerCase();
    requireValue(targetId!==user.id.toLowerCase() && typeof body.frozen==='boolean',400,'invalid_request');
    const target=checked(await client.from('profiles').select('org_id').eq('id',targetId).single());
    requireValue(target.org_id===actor.org_id,403,'account_access_denied');
    // Owner decision (a), 30 Sep: an admin is never paused or resumed here, in either direction; only the Owner does
    // that, in the Supabase dashboard. The panel shows an 'Admin' badge with no buttons for such a row.
    const targetRoles=checked(await client.from('user_roles').select('role').eq('user_id',targetId).eq('org_id',actor.org_id).eq('role','admin'));
    requireValue(!(targetRoles??[]).some(row=>row?.role==='admin'),403,'admin_target');
    // K17: the status moves first in both directions (active<->frozen, one row), so an
    // unban can never reopen a no-login (roster_only, history_only) or still-frozen account.
    const next=body.frozen?'frozen':'active', from=body.frozen?'active':'frozen';
    const changed=checked(await client.from('profiles').update({status:next}).eq('id',targetId).eq('org_id',actor.org_id).eq('status',from).select('id'));
    const moved=changed?.length===1;
    if(!moved) {
     // A retry finds the requested status and finishes the Auth step and the audit row.
     const current=checked(await client.from('profiles').select('status').eq('id',targetId).eq('org_id',actor.org_id).single());
     requireValue(!changed?.length && current?.status===next,409,'account_not_eligible');
    }
    // Fail closed (Claude 23:49 P2 #1). A freeze whose ban fails keeps 'frozen': the status alone already shuts the
    // account out (current_org() admits only 'active'), and a retry that finds 'frozen' repeats the ban and the audit
    // row. Only an unfreeze puts the status back: its unban failed, so the still-banned account returns to 'frozen'
    // (if that write fails too, the account stays banned and a retry completes it).
    const auth=await client.auth.admin.updateUserById(targetId,{ban_duration:body.frozen?'876000h':'none'}).catch(()=>({error:true}));
    if(auth.error) {
     if(moved&&!body.frozen) await Promise.resolve(client.from('profiles').update({status:from}).eq('id',targetId).eq('org_id',actor.org_id).eq('status',next)).catch(()=>{});
     throw new ApiError(409,'operation_failed');
    }
    // The status is read again after the Auth step, both ways, because a concurrent call may have moved it after ours.
    const after=checked(await client.from('profiles').select('status').eq('id',targetId).eq('org_id',actor.org_id).single());
    if(!body.frozen && after?.status!=='active') {
     // An unbanned account must be active: ban it again and report the conflict (Claude 22:28 P3 #9).
     checked(await client.auth.admin.updateUserById(targetId,{ban_duration:'876000h'}));
     throw new ApiError(409,'account_not_eligible');
    }
    if(body.frozen && after?.status!=='frozen') {
     // A banned account must be frozen: an unfreeze won the race, so lift our ban and report it (Claude 01:06 P3).
     checked(await client.auth.admin.updateUserById(targetId,{ban_duration:'none'}));
     throw new ApiError(409,'account_not_eligible');
    }
    checked(await client.from('audit_log').insert({org_id:actor.org_id,actor_id:user.id,action:body.frozen?'account.frozen':'account.unfrozen',entity:'profiles',entity_id:targetId,detail:{}}));
   } else if(action==='bulk-people') {
    // E5 (MIGRATION_PLAN 7.5): no-login pupils by old-system ref. Admin only; all input is checked before any call.
    requireValue(admin,403,'admin_required');
    requireValue(Array.isArray(body.people)&&body.people.length>0&&body.people.length<=25);
    const people=body.people.map(row=>{
     exactKeys(row,['source_ref','display_name']);const name=text(row.display_name,1,100);
     requireValue(!/[\u0000-\u001f\u007f-\u009f]/.test(name));return {source_ref:matching(row.source_ref,PERSON_REF),display_name:name};
    });
    requireValue(new Set(people.map(row=>row.source_ref)).size===people.length);
    const members=body.members??[];
    requireValue(Array.isArray(members)&&members.length<=100);
    for(const row of members) {exactKeys(row,['class_ref','person_ref','joined_at']);matching(row.class_ref,CLASS_REF);matching(row.person_ref,PERSON_REF);matching(row.joined_at,JOINED_AT);}
    const runId=body.run_id==null?null:uuid(body.run_id);
    const known=checked(await client.rpc('lookup_person_refs',{p_actor:user.id,p_refs:people.map(row=>row.source_ref)}));
    requireValue(Array.isArray(known),500,'operation_failed');
    const found=new Map(known.map(row=>[row.source_ref,row]));
    const fresh=people.filter(row=>!found.has(row.source_ref));
    const created=[];const pending=new Set();let outcome=new Map();let added=0;
    // Compensation as in provision-students: every Auth user made here that is not recorded is deleted.
    const release=async()=>{for(const id of pending){try{const gone=await client.auth.admin.deleteUser(id);if(!gone.error)pending.delete(id);}catch{}}return pending.size===0;};
    try {
     for(const row of fresh) {
      // K12: a random uuid v4 address in the no-login domain, unconfirmed, banned, with a password nobody keeps.
      const auth=checked(await client.auth.admin.createUser({email:`${crypto.randomUUID()}@${NOLOGIN_EMAIL_DOMAIN}`,password:discardedPassword(),email_confirm:false,ban_duration:'876000h',app_metadata:{account_kind:'nonlogin'}}));
      requireValue(auth.user?.id,500,'operation_failed');created.push(auth.user.id);pending.add(auth.user.id);
      // Auth ignored the ban: ban once more, and give up (with compensation) if it still does not hold.
      if(!banned(auth.user)) requireValue(banned(checked(await client.auth.admin.updateUserById(auth.user.id,{ban_duration:'876000h'}))?.user),500,'operation_failed');
     }
     if(fresh.length) {
      const rows=checked(await client.rpc('record_people_without_login',{p_actor:user.id,p_rows:fresh.map((row,i)=>({user_id:created[i],kind:'student',display_name:row.display_name,source_ref:row.source_ref}))}));
      requireValue(Array.isArray(rows),500,'operation_failed');
      outcome=new Map(rows.map(row=>[row.source_ref,row]));
      // created=false: the ref was recorded meanwhile, so that spare Auth user stays pending and is deleted.
      fresh.forEach((row,i)=>{if(outcome.get(row.source_ref)?.created===true)pending.delete(created[i]);});
      requireValue(fresh.every(row=>typeof outcome.get(row.source_ref)?.created==='boolean'),500,'operation_failed');
     }
     const recorded=created.filter(id=>!pending.has(id));
     // The run learns of its people before the memberships, so a refused membership row never leaves
     // recorded people that undo_migration_run cannot hand to remove-nologin-people. Known no-login people of this
     // call are sent too, so a retry after a lost response still records the people the first attempt created (the
     // insert is idempotent). The database keeps only this run's people: record_migration_run_items skips anyone who
     // is an item of another run that is not undone, or whose profile is older than the run (Claude 23:49 P2 #2).
     const inRun=[...recorded,...known.filter(row=>row.status==='roster_only').map(row=>row.person_id)];
     if(runId&&inRun.length) checked(await client.rpc('record_migration_run_items',{p_actor:user.id,p_run:runId,p_entity:'person',p_ids:inRun}));
     if(members.length) added=checked(await client.rpc('add_class_members_by_ref',{p_actor:user.id,p_rows:members}));
    } catch(error) {
     if(!await release()) throw new ApiError(500,'provision_cleanup_required');
     throw error;
    }
    requireValue(await release(),500,'provision_cleanup_required');
    const list=people.map(row=>{const hit=found.get(row.source_ref)??outcome.get(row.source_ref);return {source_ref:row.source_ref,person_id:hit.person_id,created:hit.created===true};});
    const made=list.filter(row=>row.created).length;
    result={ok:true,created:made,existing:list.length-made,members_added:added,people:list};
   } else if(action==='sweep-nologin-orphans') {
    // No-login Auth users with no profile after 1 hour (E5 stopped between createUser and record).
    requireValue(admin,403,'admin_required');
    const orphans=checked(await client.rpc('nologin_orphans',{p_actor:user.id}));
    requireValue(Array.isArray(orphans),500,'operation_failed');
    // PostgREST returns setof uuid as a flat array; the one-column object form is accepted too.
    const ids=orphans.slice(0,100).map(row=>typeof row==='string'?row:row?.nologin_orphans);
    requireValue(ids.every(value=>typeof value==='string'&&UUID.test(value)),500,'operation_failed');
    let deleted=0;const failed=[];
    for(const orphan of ids) {try{const gone=await client.auth.admin.deleteUser(orphan);if(gone.error)throw new Error('auth');deleted++;}catch{failed.push(orphan);}}
    result={ok:true,deleted,failed};
   } else if(action==='remove-nologin-people') {
    // E7: undo and deletion requests. K19's purge (roster_only pupils only) must succeed before the Auth user goes.
    requireValue(admin,403,'admin_required');
    requireValue(Array.isArray(body.user_ids)&&body.user_ids.length>0&&body.user_ids.length<=25);
    const ids=body.user_ids.map(value=>uuid(value).toLowerCase());const reference=body.request??null;
    requireValue(new Set(ids).size===ids.length&&['undo','request'].includes(body.reason));
    // A request purge carries its deletion-request number, DR-YYYY-NNN (the runbook's format, also checked by the
    // database); an undo carries none (Claude 02:18 Edge P3).
    requireValue(reference===null?body.reason==='undo':body.reason==='request'&&typeof reference==='string'&&/^DR-[0-9]{4}-[0-9]{3}$/.test(reference));
    const removed=[];const failed=[];
    // Each id stands alone: a failure is listed by id and the rest continue, so the caller retries by id.
    for(const target of ids) {
     try {checked(await client.rpc('purge_roster_pupil',{p_actor:user.id,p_user:target,p_reason:body.reason,p_request:reference}));}
     catch {
      // A retry after a lost reply: the purge refuses a pupil who is gone, and Auth no longer knows the user either.
      if(await authUserGone(client,target)) removed.push(target); else failed.push({id:target,code:'purge_failed'});
      continue;
     }
     try {const gone=await client.auth.admin.deleteUser(target);if(gone.error)throw new Error('auth');removed.push(target);}
     catch {failed.push({id:target,code:'auth_delete_failed'});}
    }
    result={ok:failed.length===0,removed,failed};
   } else throw new ApiError(404,'unknown_operation');
   return Response.json(result,{headers});
  } catch(error) {
   return Response.json({error:error instanceof ApiError ? error.message : 'operation_failed',...(error instanceof ApiError ? error.detail : undefined)},{status:error instanceof ApiError ? error.status : 500,headers});
  }
 };
}
