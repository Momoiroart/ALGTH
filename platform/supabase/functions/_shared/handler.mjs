import { ApiError, requireValue, text, uuid, username, password, email, secret, hash, boundedJson, cors, NOLOGIN_EMAIL_DOMAIN, inEmailDomain } from './auth-core.mjs';
const checked = result => { if (result.error) throw new ApiError(409, 'operation_failed'); return result.data; };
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
   const manageStudent = async studentId => {
    uuid(studentId);
    const target = checked(await client.from('student_profiles').select('user_id,org_id').eq('user_id',studentId).single());
    requireValue(target.org_id === actor.org_id,403,'student_access_denied');
    // A teacher must never reset an administrator's credentials through a dual-role account.
    const targetRoles=checked(await client.from('user_roles').select('role').eq('user_id',studentId));
    requireValue(admin || targetRoles.every(row=>row.role==='student'),403,'student_access_denied');
    if (!admin) {
     requireValue(roles.includes('teacher'),403,'student_access_denied');
     const memberships=checked(await client.from('class_members').select('class_id').eq('student_id',studentId).eq('org_id',actor.org_id));
     // The service-role client bypasses RLS, so a pending urgent class must
     // never grant account control, even if an admin has added its pupils.
     const classes=checked(await client.from('classes').select('id').eq('org_id',actor.org_id).eq('teacher_id',user.id).eq('needs_admin_review',false).in('status',['active','paused']));
     requireValue(classes.some(c=>memberships.some(m=>m.class_id===c.id)),403,'student_access_denied');
    }
    // K17: only an active pupil gets a new password or a parent link. Checked after
    // authorization, so a caller without access still sees 403, not the status.
    const profile=checked(await client.from('profiles').select('status').eq('id',studentId).eq('org_id',actor.org_id).single());
    requireValue(profile?.status==='active',409,'account_not_eligible');
    return target;
   };
   let result={ok:true};
   if(action==='change-student-password') {
    requireValue(roles.includes('student'),403,'student_required');
    const student=checked(await client.from('student_profiles').select('user_id,org_id').eq('user_id',user.id).eq('org_id',actor.org_id).single());
    requireValue(student?.user_id===user.id,403,'student_required');
    const next=password(body.password);
    checked(await client.auth.admin.updateUserById(user.id,{password:next}));
    checked(await client.from('student_profiles').update({must_change_password:false}).eq('user_id',user.id).eq('org_id',actor.org_id));
   } else if(action==='provision-teacher') {
    requireValue(admin,403,'admin_required');
    const address=email(body.email);
    const displayName=text(body.display_name,1,100);
    requireValue(!inEmailDomain(address,settings.studentDomain),400,'adult_email_required');
    // K12: no-login addresses belong only to people recorded without a login.
    requireValue(!inEmailDomain(address,NOLOGIN_EMAIL_DOMAIN),400,'adult_email_required');
    const temporary=secret(12);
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
      const temporary=secret(12);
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
    await manageStudent(body.student_id);const temporary=secret(12);
    // Fail closed: the gate is raised before changing Auth; leave it raised on failure.
    checked(await client.from('student_profiles').update({must_change_password:true,onboarding_complete:false}).eq('user_id',body.student_id).eq('org_id',actor.org_id));
    checked(await client.auth.admin.updateUserById(body.student_id,{password:temporary}));
    result={ok:true,temporary_password:temporary};
   } else if(action==='invite-parent') {
    await manageStudent(body.student_id);const recipient=email(body.email);const token=secret();
    checked(await client.from('parent_invites').insert({org_id:actor.org_id,student_id:body.student_id,created_by:user.id,recipient_email:recipient,token_hash:await hash(token),expires_at:new Date(Date.now()+72*3600000).toISOString()}));
    result={ok:true,token,expires_in_seconds:72*3600};
   } else if(action==='freeze-account') {
    requireValue(admin,403,'admin_required');
    // UUIDs compare case-insensitively downstream, so the self check and every write use one lower-case form.
    const targetId=uuid(body.user_id).toLowerCase();
    requireValue(targetId!==user.id.toLowerCase() && typeof body.frozen==='boolean',400,'invalid_request');
    const target=checked(await client.from('profiles').select('org_id').eq('id',targetId).single());
    requireValue(target.org_id===actor.org_id,403,'account_access_denied');
    // K17: the status moves first in both directions (active<->frozen, one row), so an
    // unban can never reopen a no-login (roster_only, history_only) or still-frozen account.
    const next=body.frozen?'frozen':'active';
    const changed=checked(await client.from('profiles').update({status:next}).eq('id',targetId).eq('org_id',actor.org_id).eq('status',body.frozen?'active':'frozen').select('id'));
    if(changed?.length!==1) {
     // A retry after an Auth failure finds the requested status and finishes the Auth step.
     const current=checked(await client.from('profiles').select('status').eq('id',targetId).eq('org_id',actor.org_id).single());
     requireValue(!changed?.length && current?.status===next,409,'account_not_eligible');
    }
    // Fail closed: without the audit row nothing is banned or unbanned.
    checked(await client.from('audit_log').insert({org_id:actor.org_id,actor_id:user.id,action:body.frozen?'account.frozen':'account.unfrozen',entity:'profiles',entity_id:targetId,detail:{}}));
    checked(await client.auth.admin.updateUserById(targetId,{ban_duration:body.frozen?'876000h':'none'}));
   } else throw new ApiError(404,'unknown_operation');
   return Response.json(result,{headers});
  } catch(error) {
   return Response.json({error:error instanceof ApiError ? error.message : 'operation_failed'},{status:error instanceof ApiError ? error.status : 500,headers});
  }
 };
}
