// Actual local Auth -> Edge HTTP -> Postgres integration. Use only in the coordinated writer window.
// node supabase/functions/staff-parent.integration.mjs --local-exclusive [--browser]
// Requires reviewed 080000/081000 installed and current local Edge runtime. No cloud fallback.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';

assert.ok(process.argv.includes('--local-exclusive'), 'A coordinated --local-exclusive database writer window is required');
const require = createRequire(new URL('../../package.json', import.meta.url));
const webRequire = createRequire(new URL('../../apps/web/package.json', import.meta.url));
const { createClient } = webRequire('@supabase/supabase-js');
const manifestPath = require.resolve('supabase/package.json');
const manifest = require(manifestPath);
const { stdout } = await promisify(execFile)(process.execPath, [join(dirname(manifestPath), manifest.bin.supabase), 'status', '--output', 'json'],
  { cwd: new URL('../..', import.meta.url), windowsHide: true });
const info = JSON.parse(stdout);
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(info.API_URL).hostname), 'Local backend required');
const settings = { auth: { persistSession: false, autoRefreshToken: false } };
const service = createClient(info.API_URL, info.SERVICE_ROLE_KEY, settings);
const org = '11111111-1111-4111-8111-111111111111';
const suffix = `${Date.now().toString(36)}-${process.pid}`;
const accounts = new Set();
const classId = crypto.randomUUID();
let classCreated = false, assertions = 0;
const check = (condition, label) => { assert.ok(condition, label); assertions++; };
const digest = token => createHash('sha256').update(token).digest('hex');
const ok = (result, label) => { assert.ok(!result.error, label); return result.data; };
async function signIn(email, password = 'LocalDemo!2026') {
  const client = createClient(info.API_URL, info.ANON_KEY, settings);
  const data = ok(await client.auth.signInWithPassword({ email, password }), 'Synthetic login failed');
  return { token: data.session.access_token, client, id: data.user.id };
}
async function call(action, actor, body) {
  const response = await fetch(`${info.API_URL}/functions/v1/${action}`, {
    method: 'POST', headers: { apikey: info.ANON_KEY, authorization: `Bearer ${actor.token}`, 'content-type': 'application/json' },
    body: JSON.stringify(body), signal: AbortSignal.timeout(20_000),
  });
  return { status: response.status, data: await response.json(), cache: response.headers.get('cache-control') };
}
async function createRecipient(email, role) {
  const password = `SyntheticPolicy!${suffix}`;
  const result = await service.auth.admin.createUser({ email, password, email_confirm: true });
  if (result.data?.user?.id) accounts.add(result.data.user.id);
  const data = ok(result, 'Synthetic recipient setup failed');
  if (role) {
    ok(await service.from('profiles').insert({ id: data.user.id, org_id: org, display_name: 'Synthetic policy admin' }), 'Synthetic staff profile failed');
    ok(await service.from('user_roles').insert({ user_id: data.user.id, org_id: org, role }), 'Synthetic staff role failed');
  }
  return signIn(email, password);
}
async function snapshot(recipient, token) {
  const values = await Promise.all([
    service.from('profiles').select('id,org_id,status,display_name').eq('id', recipient),
    service.from('user_roles').select('org_id,role').eq('user_id', recipient).order('org_id').order('role'),
    service.from('guardian_links').select('*').eq('guardian_id', recipient).order('student_id'),
    service.from('parent_invites').select('*').eq('token_hash', digest(token)),
  ]);
  return JSON.stringify(values.map(result => ok(result, 'Synthetic account snapshot failed')));
}

try {
  const admin = await signIn('demo.admin.a@example.test');
  const teacherEmail = `policy-teacher-${suffix}@example.test`;
  const teacherResult = await call('provision-teacher', admin, { email: teacherEmail, display_name: 'Synthetic policy teacher' });
  if (teacherResult.data.card?.user_id) accounts.add(teacherResult.data.card.user_id);
  check(teacherResult.status === 200 && teacherResult.data.card?.user_id, 'Admin creates the disposable teacher through Edge');
  const teacher = await signIn(teacherEmail, teacherResult.data.card.temporary_password);
  // Track the known UUID before sending: an interrupted response may follow a committed INSERT.
  classCreated = true;
  ok(await admin.client.from('classes').insert({ id: classId, org_id: org, teacher_id: teacher.id, name: `Synthetic policy class ${suffix}`, status: 'active' }), 'Synthetic class setup failed');
  const pupil = await call('provision-students', admin, { class_id: classId, students: [{ username: `policy-${suffix}`, display_name: 'Synthetic policy pupil' }] });
  for (const card of pupil.data.cards ?? []) if (card.user_id) accounts.add(card.user_id);
  check(pupil.status === 200 && pupil.data.cards?.length === 1, 'Admin creates the disposable pupil through Edge');
  const pupilId = pupil.data.cards[0].user_id;
  const parentEmail = `policy-parent-${suffix}@example.test`;
  const parent = await createRecipient(parentEmail);
  const adminEmail = `policy-admin-${suffix}@example.test`;
  const adminRecipient = await createRecipient(adminEmail, 'admin');

  async function invite(issuer, email) {
    const result = await call('invite-parent', issuer, { student_id: pupilId, email });
    check(result.status === 200 && /^[a-f0-9]{48}$/.test(result.data.token), 'Authorised issuer obtains an invitation');
    return result.data.token;
  }
  async function denied(recipient, token, expectedStatus, expectedError) {
    const before = await snapshot(recipient.id, token);
    const result = await call('accept-parent-invite', recipient, { token, user_id: admin.id });
    check(result.status === expectedStatus && JSON.stringify(result.data) === JSON.stringify({ error: expectedError }), 'Edge returns only the expected safe error');
    check(result.cache === 'no-store', 'Refused invitation response is not cached');
    check(await snapshot(recipient.id, token) === before, 'Refusal preserves recipient roles, profile, links and the invitation');
  }
  async function accepted(token) {
    const result = await call('accept-parent-invite', parent, { token });
    check(result.status === 200 && result.data.ok === true, 'Authorised recipient accepts through actual Edge HTTP');
    const invitation = ok(await service.from('parent_invites').select('accepted_at').eq('token_hash', digest(token)).single(), 'Invitation read failed');
    const link = ok(await service.from('guardian_links').select('verified_at').eq('guardian_id', parent.id).eq('student_id', pupilId).single(), 'Guardian link read failed');
    check(!!invitation.accepted_at && !!link.verified_at, 'Successful acceptance consumes the invitation and verifies the link');
  }

  // A fresh matching invitation is essential: random or wrong-recipient tokens correctly stay generic.
  await denied(teacher, await invite(admin, teacherEmail), 403, 'staff_account');
  await denied(adminRecipient, await invite(admin, adminEmail), 403, 'staff_account');

  const pendingToken = await invite(teacher, parentEmail);
  ok(await admin.client.from('classes').update({ needs_admin_review: true }).eq('id', classId), 'Pending transition failed');
  await denied(parent, pendingToken, 409, 'operation_failed');
  ok(await admin.client.from('classes').update({ needs_admin_review: false }).eq('id', classId), 'Synthetic confirmation failed');
  await accepted(pendingToken);
  await denied(parent, pendingToken, 409, 'operation_failed');

  const removedToken = await invite(teacher, parentEmail);
  ok(await admin.client.from('class_members').delete().eq('class_id', classId).eq('student_id', pupilId), 'Synthetic roster removal failed');
  await denied(parent, removedToken, 409, 'operation_failed');
  ok(await admin.client.from('class_members').insert({ org_id: org, class_id: classId, student_id: pupilId }), 'Synthetic roster restore failed');
  ok(await admin.client.from('classes').update({ status: 'paused' }).eq('id', classId), 'Synthetic pause failed');
  await accepted(removedToken);

  ok(await admin.client.from('classes').update({ needs_admin_review: true }).eq('id', classId), 'Synthetic pending transition failed');
  await accepted(await invite(admin, parentEmail)); // Admin authority deliberately does not depend on class review.
  if (process.argv.includes('--browser')) {
    const { chromium } = require('@playwright/test');
    const browser = await chromium.launch({ channel: 'msedge', headless: true });
    try {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      await page.goto('http://127.0.0.1:5176/login');
      await page.locator('.language-switch select').selectOption('en');
      await page.locator('.auth-kind button').nth(1).click();
      await page.locator('#login-identifier').fill(parentEmail);
      await page.locator('#login-password').fill(`SyntheticPolicy!${suffix}`);
      await page.locator('form .auth-primary').click();
      await page.waitForURL(/\/family$/);
      await page.goto('http://127.0.0.1:5176/invite');
      const browserToken = await invite(admin, parentEmail);
      await page.locator('.family-accept form input').fill(browserToken);
      const response = page.waitForResponse(r => r.url().endsWith('/functions/v1/accept-parent-invite') && r.request().method() === 'POST');
      await page.locator('.family-accept form button').click();
      const result = await response;
      check(result.status() === 200 && (await result.json()).ok === true, 'Actual browser origin accepts a valid invitation through Edge');
      await page.locator('.family-accept [role="status"] a[href="/family"]').waitFor();
      check(await page.locator('.family-accept form input').count() === 0, 'Successful UI clears the invitation form');
      check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Actual phone invitation success has no horizontal overflow');
      mkdirSync('.local/qa/core-browser-actual', { recursive: true });
      await page.screenshot({ path: '.local/qa/core-browser-actual/parent-success-phone.png', fullPage: false, animations: 'disabled' });
      writeFileSync('.local/qa/core-browser-actual/provenance.json', JSON.stringify({ origin: 'http://127.0.0.1:5176', actualAuth: true, actualEdge: true, actualDatabaseMutation: true, fixture: 'Disposable synthetic parent/pupil; invitation cleared before capture; cleanup in finally', viewport: { width: 390, height: 844 } }, null, 2));
    } finally { await browser.close(); }
  }
  console.log(`Staff-parent actual Edge integration: ${assertions} synthetic assertions passed.`);
} finally {
  const errors = [];
  if (classCreated) { const result = await service.from('classes').delete().eq('id', classId); if (result.error) errors.push('class'); }
  for (const id of [...accounts].reverse()) { const result = await service.auth.admin.deleteUser(id); if (result.error) errors.push('account'); }
  const leftovers = await service.from('profiles').select('id').in('id', [...accounts]);
  if (leftovers.error || leftovers.data.length) errors.push('profile cleanup verification');
  assert.equal(errors.length, 0, `Synthetic cleanup failed: ${errors.join(', ')}`);
}
