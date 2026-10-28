import type { QuickClassPayload } from './classDetails';

export type SetupPupil = { row_id: string; display_name: string; username: string; parent_email: string };
export type FamilyConsent = { parent_email: string; row_ids: string[]; confirmed: true };
export type SetupRequest = { request_id: string; parent_consent_confirmed: boolean; family_consents: FamilyConsent[]; class: Omit<QuickClassPayload, 'org_id'>; pupils: (SetupPupil & { temporary_password?: string; parent_password?: string })[] };
export type SetupResult = { ok: boolean; class_id: string; rows: { row_id: string; student_id?: string; status: 'complete' | 'failed'; code?: string; parent_status: 'created' | 'existing' | 'none' | 'failed' }[] };
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function newPassword() {
  for (;;) {
    const value = Array.from(crypto.getRandomValues(new Uint8Array(12)), byte => alphabet[byte % 32]).join('');
    if (/[A-Z]/.test(value) && /[2-9]/.test(value)) return value;
  }
}
export const newSetupPupil = (): SetupPupil => ({ row_id: crypto.randomUUID(), display_name: '', username: '', parent_email: '' });
export type SetupPupilIssue = {row_id:string;code:string;field?:'display_name'|'username'|'parent_email'};
export function setupPupilIssues(rows:SetupPupil[],platform:string):SetupPupilIssue[]{
  const usernames=rows.map(row=>row.username.trim().toLowerCase());
  return rows.flatMap(row=>{
    const issues:SetupPupilIssue[]=[];
    if(!row.display_name.trim()||row.display_name.trim().length>100||/[\u0000-\u001f\u007f-\u009f]/.test(row.display_name))issues.push({row_id:row.row_id,field:'display_name',code:'name_invalid'});
    const username=row.username.trim().toLowerCase();
    if(platform==='ours'&&!/^[a-z0-9][a-z0-9._-]{2,39}$/.test(username))issues.push({row_id:row.row_id,field:'username',code:'username_invalid'});
    else if(platform==='ours'&&usernames.filter(value=>value===username).length>1)issues.push({row_id:row.row_id,field:'username',code:'username_duplicate'});
    if(row.parent_email.trim().length>254||(row.parent_email.trim()&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.parent_email.trim())))issues.push({row_id:row.row_id,field:'parent_email',code:'parent_email_invalid'});
    return issues;
  });
}
export function validSetupPupils(rows: SetupPupil[], platform: string) {
  const usernames = rows.map(row => row.username.trim().toLowerCase());
  return rows.length <= 25 && rows.every(row => row.display_name.trim().length > 0 && row.display_name.trim().length <= 100 &&
    !/[\u0000-\u001f\u007f-\u009f]/.test(row.display_name) && row.parent_email.trim().length <= 254 &&
    (!row.parent_email.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.parent_email.trim()))) &&
    (platform !== 'ours' || usernames.every(name => /^[a-z0-9][a-z0-9._-]{2,39}$/.test(name)) && new Set(usernames).size === rows.length);
}
/** Held in component memory only: retries reuse identities and credentials, never regenerate them.
 * `consent` is true only after every family was ticked on screen; each family is then sent with its exact children. */
export function makeSetupRequest(payload: QuickClassPayload, pupils: SetupPupil[], consent = false): SetupRequest {
  const { org_id: _org, ...classInput } = payload;
  const parents = new Map<string, string>(), families = new Map<string, string[]>();
  const rows = pupils.map(row => {
    const parent_email = row.parent_email.trim().toLowerCase();
    if (parent_email && !parents.has(parent_email)) parents.set(parent_email, newPassword());
    if (parent_email) families.set(parent_email, [...(families.get(parent_email) ?? []), row.row_id]);
    return { ...row, display_name: row.display_name.trim(), username: payload.learning_platform === 'ours' ? row.username.trim().toLowerCase() : '', parent_email,
      ...(payload.learning_platform === 'ours' ? { temporary_password: newPassword() } : {}),
      ...(parent_email ? { parent_password: parents.get(parent_email)! } : {}) };
  });
  const family_consents = consent ? [...families].map(([parent_email, row_ids]): FamilyConsent => ({ parent_email, row_ids, confirmed: true })) : [];
  return { request_id: crypto.randomUUID(), parent_consent_confirmed: family_consents.length > 0, family_consents, class: classInput, pupils: rows };
}
export function isSetupResult(value: unknown, request: SetupRequest): value is SetupResult {
  if (!value || typeof value !== 'object') return false;
  const result = value as SetupResult;
  return typeof result.ok === 'boolean' && result.class_id === request.class.id && Array.isArray(result.rows) &&
    result.rows.length === request.pupils.length && result.rows.every(row => row && typeof row === 'object') && new Set(result.rows.map(row => row.row_id)).size === result.rows.length &&
    result.rows.every(row => request.pupils.some(pupil => pupil.row_id === row.row_id) && ['complete','failed'].includes(row.status) &&
      ['created','existing','none','failed'].includes(row.parent_status)) && (!result.ok || result.rows.every(row => row.status === 'complete'));
}
