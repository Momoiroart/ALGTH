import { ApiError, requireValue, text, uuid, username, email, hash, CARD_ALPHABET, NOLOGIN_EMAIL_DOMAIN, inEmailDomain, discardedPassword } from './auth-core.mjs';
const checked = result => {
 if (result.error) {
  const code = result.error.code === '55P03' ? 'setup_busy' : result.error.code === '40001' ? 'setup_changed' : 'operation_failed';
  throw new ApiError(409, code);
 }
 return result.data;
};
const id = value => uuid(value).toLowerCase();
function card(value) {
 requireValue(typeof value === 'string' && value.length === 12 && [...value].every(c => CARD_ALPHABET.includes(c)) && /[A-Z]/.test(value) && /[2-9]/.test(value));
 return value;
}
const date = value => { requireValue(value == null || value === '' || typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value))); return value || null; };
/** Canonical input is also the retry contract. Secrets stay in memory; only a SHA-256 digest is persisted. */
export function normalizeSetup(body, settings) {
 requireValue(body.class && typeof body.class === 'object' && !Array.isArray(body.class));
 const raw = body.class, platform = raw.learning_platform;
 requireValue(['ours', 'algonova'].includes(platform));
 const cls = { id: id(raw.id), name: text(raw.name,1,120), teacher_id: raw.teacher_id ? id(raw.teacher_id) : null,
  code: raw.code ? text(raw.code,1,60).toLowerCase() : null, branch: raw.branch || '', learning_platform: platform,
  starts_on: date(raw.starts_on), ends_on: date(raw.ends_on) };
 requireValue(!cls.code || /^[a-z0-9][a-z0-9._-]*$/.test(cls.code));
 requireValue(['','Samyan','Pinklao','Ekkamai','Online'].includes(cls.branch));
 requireValue(!cls.starts_on || !cls.ends_on || cls.starts_on <= cls.ends_on);
 requireValue(Array.isArray(body.pupils) && body.pupils.length <= 25);
 requireValue(/^[a-z0-9.-]+$/.test(settings.studentDomain),500,'server_configuration');
 const parents = new Map();
 const pupils = body.pupils.map(row => {
  requireValue(row && typeof row === 'object' && !Array.isArray(row));
  requireValue(typeof row.row_id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(row.row_id));
  const name = text(row.display_name,1,100); requireValue(!/[\u0000-\u001f\u007f-\u009f]/.test(name));
  const address = row.parent_email ? email(row.parent_email) : '';
  if (address) {
   requireValue(settings.directParentLinks === true && typeof settings.parentConsentVersion === 'string' && settings.parentConsentVersion.length > 0 && settings.parentConsentVersion.length <= 100,409,'direct_parent_link_disabled');
   requireValue(!inEmailDomain(address,settings.studentDomain) && !inEmailDomain(address,NOLOGIN_EMAIL_DOMAIN),400,'adult_email_required');
  }
  const parentPassword = address ? card(row.parent_password) : undefined;
  requireValue(!address || !parents.has(address) || parents.get(address) === parentPassword);
  if (address) parents.set(address,parentPassword);
  return { row_id:id(row.row_id), display_name:name, username:platform === 'ours' ? username(row.username) : '',
   ...(platform === 'ours' ? { temporary_password:card(row.temporary_password) } : {}), parent_email:address,
   ...(address ? {parent_password:parentPassword} : {}) };
 });
 requireValue(new Set(pupils.map(row=>row.row_id)).size === pupils.length);
 requireValue(platform !== 'ours' || new Set(pupils.map(row=>row.username)).size === pupils.length);
 // Consent names each family and its exact children; the legacy aggregate flag is not evidence.
 const expectedFamilies = new Map();
 for (const row of pupils) {
  if (!row.parent_email) continue;
  if (!expectedFamilies.has(row.parent_email)) expectedFamilies.set(row.parent_email,new Set());
  expectedFamilies.get(row.parent_email).add(row.row_id);
 }
 const consents = body.family_consents === undefined ? [] : body.family_consents;
 const consentRequired = condition => requireValue(condition,400,'parent_consent_required');
 consentRequired(Array.isArray(consents) && consents.length === expectedFamilies.size);
 const seenFamilies = new Set();
 const family_consents = consents.map(consent => {
  consentRequired(consent && typeof consent === 'object' && !Array.isArray(consent)
   && typeof consent.parent_email === 'string' && consent.confirmed === true && Array.isArray(consent.row_ids));
  const address = consent.parent_email.trim().toLowerCase();
  const expectedRows = expectedFamilies.get(address);
  consentRequired(expectedRows && !seenFamilies.has(address));
  seenFamilies.add(address);
  consentRequired(consent.row_ids.length === expectedRows.size);
  const seenRows = new Set();
  const row_ids = consent.row_ids.map(rowId => {
   consentRequired(typeof rowId === 'string');
   const canonicalId = rowId.toLowerCase();
   consentRequired(expectedRows.has(canonicalId) && !seenRows.has(canonicalId));
   seenRows.add(canonicalId);
   return canonicalId;
  }).sort();
  return {parent_email:address,row_ids,confirmed:true};
 }).sort((a,b) => a.parent_email < b.parent_email ? -1 : a.parent_email > b.parent_email ? 1 : 0);
 return {request_id:id(body.request_id),class:cls,pupils,family_consents,parent_consent_confirmed:family_consents.length > 0,
  consent_version:family_consents.length ? settings.parentConsentVersion : null};
}
export async function setupClass(client, actor, body, settings) {
 if (body.mode === 'release') {
  const released = checked(await client.rpc('release_class_setup_orphans',{p_actor:actor.id,p_request:id(body.request_id)}));
  requireValue(released && Array.isArray(released.user_ids) && released.user_ids.length <= 50,500,'operation_failed');
  let incomplete = released.pending_count > 0;
  for (const userId of released.user_ids) {
   // The RPC tombstones the expired request before returning proven, unprofiled
   // identities. Old workers can no longer finalize them. Completed people stay.
   try {
    const result = await client.auth.admin.deleteUser(id(userId));
    if (result.error && result.error.status !== 404 && result.error.code !== 'user_not_found') incomplete = true;
   } catch { incomplete = true; }
  }
  requireValue(!incomplete,409,'setup_release_incomplete');
  return {ok:true,class_id:released.class_id,completed_count:released.completed_count};
 }
 const input = normalizeSetup(body,settings), lease = crypto.randomUUID();
 const base = {p_actor:actor.id,p_request:input.request_id,p_lease:lease};
 // Persist only the digest, never raw input, passwords, email addresses or names.
 const payloadHash = await hash(JSON.stringify(input));
 const accounts = [];
 for (const row of input.pupils) {
  if (input.class.learning_platform === 'ours') accounts.push({row_id:row.row_id,email:`${row.username}@${settings.studentDomain}`,key:'pupil:'+row.row_id,parent:false});
  if (row.parent_email) accounts.push({row_id:row.row_id,email:row.parent_email,key:'parent:'+await hash(row.parent_email),parent:true});
 }
 const preflight = checked(await client.rpc('preflight_class_setup',{p_actor:actor.id,p_request:input.request_id,p_hash:payloadHash,p_class:input.class,p_accounts:accounts}));
 requireValue(preflight && typeof preflight.ok === 'boolean',500,'operation_failed');
 if (!preflight.ok) throw new ApiError(409,'setup_validation_failed',{rows:preflight.rows ?? [],code:preflight.code ?? 'accounts_unavailable'});
 const receipt = checked(await client.rpc('begin_class_setup',{...base,p_hash:payloadHash,p_class:{...input.class,setup_row_count:input.pupils.length}}));
 const completed = new Map((receipt.rows || []).map(row=>[row.row_id,row]));
 const rows = [];
 const owned = key => ({class_setup_request:input.request_id,class_setup_actor:actor.id,class_setup_org:actor.org_id,class_setup_key:key});
 async function account(address,key,parent,password,noLogin=false) {
  const args = {...base,p_email:address,p_key:key,p_parent:parent};
  let found = checked(await client.rpc('class_setup_account',args));
  if (found) return found;
  // Deterministic addresses + Auth's email uniqueness prevent parallel duplicates, even if an old lease times out.
  // Recovery accepts only server-owned metadata (or an already eligible same-school parent), never email alone.
  try {
   const created = await client.auth.admin.createUser({email:address,password,email_confirm:!noLogin,
    ...(noLogin ? {ban_duration:'876000h'} : {}),app_metadata:{...owned(key),...(noLogin?{account_kind:'nonlogin'}:{})}});
   if (created.error || !created.data?.user?.id) throw new Error('create_failed');
  } catch {
   found = checked(await client.rpc('class_setup_account',args));
   if (found) return found;
   throw new ApiError(409,'account_create_failed');
  }
  found = checked(await client.rpc('class_setup_account',args));
  requireValue(found,409,'account_create_failed');
  return found;
 }
 try {
  // Each family's tick is stored before any account exists; the database refuses a parent link without it.
  if (input.family_consents.length) checked(await client.rpc('record_class_setup_consents',{...base,p_version:input.consent_version,
   p_consents:await Promise.all(input.family_consents.map(async consent=>({parent_key:'parent:'+await hash(consent.parent_email),row_ids:consent.row_ids})))}));
  for (const row of input.pupils) {
   if (completed.has(row.row_id)) {rows.push(completed.get(row.row_id));continue;}
   try {
    // Parent conflicts are resolved first, before making the pupil account for that row.
    const parentKey = row.parent_email ? 'parent:'+await hash(row.parent_email) : null;
    const parent = row.parent_email ? await account(row.parent_email,parentKey,true,row.parent_password) : null;
    const noLogin = input.class.learning_platform === 'algonova';
    const address = noLogin ? `${row.row_id}@${NOLOGIN_EMAIL_DOMAIN}` : `${row.username}@${settings.studentDomain}`;
    const pupil = await account(address,'pupil:'+row.row_id,false,noLogin?discardedPassword():row.temporary_password,noLogin);
    rows.push(checked(await client.rpc('finish_class_setup_row',{...base,p_row:row.row_id,p_student:pupil.user_id,p_name:row.display_name,
     p_username:noLogin?null:row.username,p_parent:parent?.user_id??null,p_parent_key:parentKey,p_consent:input.consent_version})));
   } catch(error) {
    rows.push({row_id:row.row_id,status:'failed',code:error instanceof ApiError?error.message:'operation_failed',parent_status:row.parent_email?'failed':'none'});
   }
  }
  return {ok:rows.every(row=>row.status==='complete'),class_id:receipt.class_id,rows};
 } finally {
  // A lost release leaves only a short lease. It never changes/deletes completed data or an existing account.
  try {await client.rpc('end_class_setup',base);} catch { /* Retry after the lease expires. */ }
 }
}
