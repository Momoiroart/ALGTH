// Owner #10775 / #11777: the one-step parent account against the real local Edge runtime, Auth and database.
// LOCAL ONLY, synthetic accounts only; never prints a token or password. Needs migration 20261206120000 on the local
// stack and `supabase functions serve` with SETUP_CLASS_DIRECT_PARENT_LINKS=true and PARENT_LINK_CONSENT_VERSION set.
// Run from platform/: node supabase/functions/link-parent.integration.mjs
// It makes one disposable pupil (provision-students into a demo class) and removes everything it made at the end.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { assertDemoTarget, supabaseCliArgs, supabaseCliEnv } from '../../scripts/demo-target.mjs';

const require = createRequire(new URL('../../package.json', import.meta.url));
const webRequire = createRequire(new URL('../../apps/web/package.json', import.meta.url));
const { createClient } = webRequire('@supabase/supabase-js');
const manifestPath = require.resolve('supabase/package.json'); const manifest = require(manifestPath);
const { stdout } = await promisify(execFile)(process.execPath, [join(dirname(manifestPath), manifest.bin.supabase), ...supabaseCliArgs(['status', '--output', 'json'])],
  { cwd: new URL('../..', import.meta.url), env: supabaseCliEnv(), windowsHide: true });
const info = JSON.parse(stdout.slice(stdout.indexOf('{')));
assert.ok(['127.0.0.1', 'localhost'].includes(new URL(info.API_URL).hostname), 'Local backend required');
assertDemoTarget({ apiUrl: info.API_URL });
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const service = createClient(info.API_URL, info.SERVICE_ROLE_KEY, opts);
const anon = () => createClient(info.API_URL, info.ANON_KEY, opts);
const asUser = (token) => createClient(info.API_URL, info.ANON_KEY, { ...opts, global: { headers: { Authorization: `Bearer ${token}` } } });
async function login(email, password = 'LocalDemo!2026') {
  const r = await anon().auth.signInWithPassword({ email, password });
  assert.ok(!r.error, `Synthetic login failed for ${email.split('@')[0]}`); return r.data.session.access_token;
}
async function call(name, token, body) {
  const r = await fetch(`${info.API_URL}/functions/v1/${name}`, { method: 'POST', headers: { apikey: info.ANON_KEY, authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return { status: r.status, data: await r.json().catch(() => ({})) };
}
let passed = 0; const check = (condition, label) => { assert.ok(condition, label); passed++; console.log(`ok ${passed} - ${label}`); };
const made = []; const suffix = Date.now().toString(36);
const parentEmail = `link-${suffix}@example.test`, uuid = () => crypto.randomUUID();
try {
  const admin = await login('demo.admin.a@example.test'), teacher = await login('demo.teacher.a@example.test');
  const adminId = (await anon().auth.getUser(admin)).data?.user?.id ?? (await asUser(admin).auth.getUser()).data.user.id;
  const org = (await service.from('profiles').select('org_id').eq('id', adminId).single()).data.org_id;
  const cls = (await service.from('classes').select('id').eq('org_id', org).eq('status', 'active').eq('learning_platform', 'ours').limit(1).single()).data.id;
  const pupil = await call('provision-students', admin, { class_id: cls, students: [{ username: `link.pupil.${suffix}`, display_name: 'Synthetic link pupil' }] });
  if (pupil.status !== 200) console.log(`provision-students answered ${pupil.status} ${pupil.data.error ?? ''}`);
  check(pupil.status === 200 && pupil.data.cards?.length === 1, 'a disposable synthetic pupil exists');
  const pupilId = pupil.data.cards[0].user_id; made.push(pupilId);

  const requestId = uuid();
  const refusedTeacher = await call('link-parent', teacher, { request_id: requestId, student_id: pupilId, email: parentEmail, consent: true });
  check(refusedTeacher.status === 403 && refusedTeacher.data.error === 'admin_required', 'a teacher cannot make a parent account (Q6 a)');
  const noTick = await call('link-parent', admin, { request_id: requestId, student_id: pupilId, email: parentEmail, consent: false });
  check(noTick.status === 400 && noTick.data.error === 'parent_consent_required', 'no consent tick, nothing made');
  const staff = await call('link-parent', admin, { request_id: uuid(), student_id: pupilId, email: 'demo.teacher.a@example.test', consent: true });
  check(staff.status === 409 && staff.data.error === 'parent_unavailable', 'a staff email cannot become a parent (generic refusal)');

  const first = await call('link-parent', admin, { request_id: requestId, student_id: pupilId, email: parentEmail, consent: true, name: 'Khun Synthetic', phone: '081-234-5678', line_id: 'synthetic.line' });
  check(first.status === 200 && first.data.created === true && first.data.card?.email === parentEmail && /^[A-Z2-9]{12}$/.test(first.data.card.temporary_password), 'one call makes the parent account and returns its card');
  const parentId = first.data.card.user_id; made.push(parentId);
  const password = first.data.card.temporary_password;
  const link = await service.from('guardian_links').select('verified_at').eq('guardian_id', parentId).eq('student_id', pupilId).single();
  check(!link.error && !!link.data.verified_at, 'the link is verified at once');
  const profile = await service.from('profiles').select('display_name,must_change_password').eq('id', parentId).single();
  check(profile.data.must_change_password === false && profile.data.display_name === 'Khun Synthetic', 'fixed account: no forced password change; the typed name shows');
  const contact = await service.from('parent_contacts').select('phone,line_id').eq('parent_id', parentId).single();
  check(contact.data?.phone === '081-234-5678' && contact.data?.line_id === 'synthetic.line', 'contact kept for the school (rule 42)');
  const audit = await service.from('audit_log').select('detail').eq('action', 'parent.direct_linked').eq('entity_id', pupilId);
  check(audit.data.length === 1 && !JSON.stringify(audit.data).includes('example.test') && !JSON.stringify(audit.data).includes(password), 'one audit row, with no email or password');

  const retry = await call('link-parent', admin, { request_id: requestId, student_id: pupilId, email: parentEmail, consent: true });
  check(retry.status === 200 && retry.data.already_linked === true && retry.data.card?.user_id === parentId, 'a retry after a lost reply reuses the same account');
  const newPassword = retry.data.card.temporary_password;
  const count = await service.from('guardian_links').select('student_id').eq('guardian_id', parentId);
  check(count.data.length === 1, 'still one link');

  const signIn = await anon().auth.signInWithPassword({ email: parentEmail, password: newPassword });
  check(!signIn.error, 'the parent signs in with the card at once');
  const parentDb = asUser(signIn.data.session.access_token);
  const children = await parentDb.from('guardian_links').select('student_id');
  check(!children.error && children.data.length === 1 && children.data[0].student_id === pupilId, '/family reads: the parent sees exactly the linked child');
  const seeContacts = await parentDb.from('parent_contacts').select('parent_id');
  check(!seeContacts.error && seeContacts.data.length === 0, 'the parent cannot read the school\'s contact rows');
  const teacherContacts = await asUser(teacher).from('parent_contacts').select('parent_id').eq('parent_id', parentId);
  check(!teacherContacts.error && teacherContacts.data.length === 0, 'a teacher cannot read parent contacts');
  const adminContacts = await asUser(admin).from('parent_contacts').select('phone').eq('parent_id', parentId);
  check(adminContacts.data?.length === 1, 'an admin reads the contact');

  const existing = await call('link-parent', admin, { request_id: uuid(), student_id: pupilId, email: 'demo.parent.a@example.test', consent: true });
  check(existing.status === 200 && existing.data.created === false && existing.data.card === null, 'an existing parent of the school is linked with no new password');
  const stillSigns = await anon().auth.signInWithPassword({ email: 'demo.parent.a@example.test', password: 'LocalDemo!2026' });
  check(!stillSigns.error, 'the existing parent\'s password is unchanged');
  const existingId = stillSigns.data.user.id;
  await service.from('guardian_links').delete().eq('guardian_id', existingId).eq('student_id', pupilId);
  await service.from('parent_link_consents').delete().eq('parent_id', existingId).eq('student_id', pupilId);

  const saved = await call('save-parent-contact', admin, { parent_id: parentId, name: 'Khun Renamed', phone: '02-123-4567' });
  check(saved.status === 200, 'admin saves a corrected contact');
  const teacherSave = await call('save-parent-contact', teacher, { parent_id: parentId, name: 'x' });
  check(teacherSave.status === 403, 'a teacher cannot change a contact');
} finally {
  // Remove everything this run made: links, contacts and consents go with the profiles (cascade) or are removed here.
  for (const id of made) {
    await service.from('parent_link_consents').delete().eq('parent_id', id);
    await service.from('parent_link_consents').delete().eq('student_id', id);
    await service.from('guardian_links').delete().eq('guardian_id', id);
    await service.from('guardian_links').delete().eq('student_id', id);
    await service.from('class_members').delete().eq('student_id', id);
    await service.auth.admin.deleteUser(id);
  }
  const left = await service.from('profiles').select('id').in('id', made.length ? made : [uuid()]);
  console.log(`cleanup: ${made.length} synthetic accounts removed, ${left.data?.length ?? '?'} profiles left`);
}
console.log(`link-parent integration: ${passed} passed`);
