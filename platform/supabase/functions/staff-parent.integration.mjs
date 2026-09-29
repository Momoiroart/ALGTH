// Actual local Auth -> Edge HTTP -> Postgres integration. Use only in the coordinated writer window.
// node supabase/functions/staff-parent.integration.mjs --local-exclusive [--browser]
// Requires reviewed 080000/081000 installed and current local Edge runtime. No cloud fallback.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';
import { assertDemoTarget, supabaseCliArgs, supabaseCliEnv } from '../../scripts/demo-target.mjs';

// Auth provision may commit even if Edge loses its response. Discover exact,
// unique per-run emails rather than trusting a returned card for cleanup.
async function discoverSyntheticAccounts(authAdmin, emails, accounts) {
  const missing = new Set(emails);
  for (let page = 1; page <= 100; page++) {
    const result = await authAdmin.listUsers({ page, perPage: 1000 });
    assert.ok(!result.error, 'Synthetic Auth inventory failed');
    for (const user of result.data.users) {
      if (missing.delete(user.email)) accounts.add(user.id);
    }
    if (!missing.size || result.data.users.length < 1000) return;
  }
  throw new Error('Synthetic Auth inventory exceeded test limit');
}

async function deleteSyntheticAccounts(authAdmin, emails, accounts) {
  const errors = [];
  try { await discoverSyntheticAccounts(authAdmin, emails, accounts); }
  catch { errors.push('Auth discovery'); }
  for (const id of [...accounts].reverse()) {
    const result = await authAdmin.deleteUser(id);
    if (result.error) errors.push('account');
  }
  try {
    const remaining = new Set();
    await discoverSyntheticAccounts(authAdmin, emails, remaining);
    if (remaining.size) errors.push('Auth cleanup verification');
  } catch { errors.push('Auth cleanup verification'); }
  return errors;
}

// Publication is deliberately outside finally: failed assertions or cleanup must
// never leave a success record, even if the browser already produced a capture.
async function runWithVerifiedCleanup(run, cleanup, publish, emails = [], reportFailure = console.error) {
  try {
    try { await run(); }
    finally { await cleanup(); }
    await publish();
  } catch (error) {
    if (emails.length) reportFailure([
      'Synthetic run failed. Check these exact accounts for manual cleanup:',
      ...emails,
      'An Edge request may still commit late, after cleanup checks. Re-check these addresses after late completion; this diagnostic does not fix that race.',
    ].join('\n'));
    throw error;
  }
}

if (process.argv.includes('--cleanup-self-test')) {
  // No Supabase status, HTTP request or database access in this deterministic
  // lost-response regression. The untracked identity sits on Auth page two.
  const email = 'policy-lost-response@example.test';
  const tracked = new Set();
  const deleted = [];
  let present = true;
  const authAdmin = {
    async listUsers({ page }) {
      const users = page === 1
        ? Array.from({ length: 1000 }, (_, id) => ({ id: `unrelated-${id}`, email: `unrelated-${id}@example.test` }))
        : present ? [{ id: 'committed-without-card', email }] : [];
      return { data: { users }, error: null };
    },
    async deleteUser(id) { deleted.push(id); present = false; return { error: null }; },
  };
  const errors = await deleteSyntheticAccounts(authAdmin, [email], tracked);
  assert.deepEqual(errors, []);
  assert.deepEqual(deleted, ['committed-without-card']);
  assert.deepEqual([...tracked], ['committed-without-card']);
  const events = [];
  await runWithVerifiedCleanup(async () => events.push('run'), async () => events.push('cleanup'), async () => events.push('publish'));
  assert.deepEqual(events, ['run', 'cleanup', 'publish']);
  events.length = 0;
  await assert.rejects(runWithVerifiedCleanup(async () => { events.push('run'); throw new Error('Synthetic run failure'); },
    async () => events.push('cleanup'), async () => events.push('publish')), /Synthetic run failure/);
  assert.deepEqual(events, ['run', 'cleanup']);
  events.length = 0;
  await assert.rejects(runWithVerifiedCleanup(async () => events.push('run'),
    async () => { events.push('cleanup'); throw new Error('Synthetic cleanup failure'); }, async () => events.push('publish')), /Synthetic cleanup failure/);
  assert.deepEqual(events, ['run', 'cleanup']);
  const diagnosticEmails = [
    'policy-teacher-self-test@example.test', 'policy-self-test@students.algorithmics.invalid',
    'policy-parent-self-test@example.test', 'policy-admin-self-test@example.test',
  ];
  const diagnostics = [];
  const reportFailure = message => diagnostics.push(message);
  await runWithVerifiedCleanup(async () => {}, async () => {}, async () => {}, diagnosticEmails, reportFailure);
  assert.deepEqual(diagnostics, [], 'Successful runs must not emit cleanup diagnostics');
  for (const phase of ['provisioning', 'cleanup', 'run-and-cleanup', 'publication']) {
    diagnostics.length = 0;
    const failure = new Error(`Synthetic ${phase} failure`);
    await assert.rejects(runWithVerifiedCleanup(
      async () => { if (phase === 'provisioning' || phase === 'run-and-cleanup') throw failure; },
      async () => { if (phase === 'cleanup' || phase === 'run-and-cleanup') throw failure; },
      async () => { if (phase === 'publication') throw failure; },
      diagnosticEmails, reportFailure), error => error === failure);
    assert.equal(diagnostics.length, 1, `${phase}: one cleanup diagnostic is required`);
    assert.deepEqual(diagnostics[0].split('\n').filter(line => line.includes('@')), diagnosticEmails,
      `${phase}: every exact synthetic email must be reported`);
    assert.match(diagnostics[0], /may still commit late/i, 'Diagnostic must disclose the remaining late-commit possibility');
  }
  console.log('Lost-response Auth cleanup, success-publication and four failure-diagnostic self-tests passed (no backend contact).');
  process.exit(0);
}

assert.ok(process.argv.includes('--local-exclusive'), 'A coordinated --local-exclusive database writer window is required');
const require = createRequire(new URL('../../package.json', import.meta.url));
const webRequire = createRequire(new URL('../../apps/web/package.json', import.meta.url));
const { createClient } = webRequire('@supabase/supabase-js');
const manifestPath = require.resolve('supabase/package.json');
const manifest = require(manifestPath);
// Explicit workdir, no SUPABASE_ variable: the CLI reports the stack config.toml names.
const { stdout } = await promisify(execFile)(process.execPath, [join(dirname(manifestPath), manifest.bin.supabase), ...supabaseCliArgs(['status', '--output', 'json'])],
  { cwd: new URL('../..', import.meta.url), env: supabaseCliEnv(), windowsHide: true });
const info = JSON.parse(stdout);
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(info.API_URL).hostname), 'Local backend required');
assertDemoTarget({ apiUrl: info.API_URL });   // demo stack only, no real-data marker (DATA_RULES rule 9)
const settings = { auth: { persistSession: false, autoRefreshToken: false } };
const service = createClient(info.API_URL, info.SERVICE_ROLE_KEY, settings);
const org = '11111111-1111-4111-8111-111111111111';
const startedAt = new Date().toISOString();
const suffix = `${Date.now().toString(36)}-${process.pid}`;
const artifactDir = fileURLToPath(new URL(`../../.local/qa/core-browser-actual/${suffix}/`, import.meta.url));
let browserCapture = null, browserVersion = null, cleanupVerifiedAt = null;
const accounts = new Set();
const teacherEmail = `policy-teacher-${suffix}@example.test`;
const pupilUsername = `policy-${suffix}`;
const pupilEmail = `${pupilUsername}@students.algorithmics.invalid`;
const parentEmail = `policy-parent-${suffix}@example.test`;
const adminEmail = `policy-admin-${suffix}@example.test`;
const syntheticEmails = [teacherEmail, pupilEmail, parentEmail, adminEmail];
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

await runWithVerifiedCleanup(async () => {
  const admin = await signIn('demo.admin.a@example.test');
  const teacherResult = await call('provision-teacher', admin, { email: teacherEmail, display_name: 'Synthetic policy teacher' });
  if (teacherResult.data.card?.user_id) accounts.add(teacherResult.data.card.user_id);
  await discoverSyntheticAccounts(service.auth.admin, [teacherEmail], accounts);
  check(teacherResult.status === 200 && teacherResult.data.card?.user_id, 'Admin creates the disposable teacher through Edge');
  const teacher = await signIn(teacherEmail, teacherResult.data.card.temporary_password);
  // Track the known UUID before sending: an interrupted response may follow a committed INSERT.
  classCreated = true;
  ok(await admin.client.from('classes').insert({ id: classId, org_id: org, teacher_id: teacher.id, name: `Synthetic policy class ${suffix}`, status: 'active' }), 'Synthetic class setup failed');
  const pupil = await call('provision-students', admin, { class_id: classId, students: [{ username: pupilUsername, display_name: 'Synthetic policy pupil' }] });
  for (const card of pupil.data.cards ?? []) if (card.user_id) accounts.add(card.user_id);
  await discoverSyntheticAccounts(service.auth.admin, [pupilEmail], accounts);
  check(pupil.status === 200 && pupil.data.cards?.length === 1, 'Admin creates the disposable pupil through Edge');
  const pupilId = pupil.data.cards[0].user_id;
  const parent = await createRecipient(parentEmail);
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
  const confirmationAudit = ok(await service.from('audit_log').select('id').eq('entity_id', classId).eq('action', 'class.urgent_confirmed'), 'Synthetic confirmation audit read failed');
  check(confirmationAudit.length === 1, 'Exactly one append-only confirmation audit row is left by design');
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
      check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Actual 390x844 headless Edge invitation success has no horizontal overflow');
      // Hold the capture in memory. No success artifact is written until every
      // assertion and the authoritative cleanup checks below have passed.
      browserCapture = await page.screenshot({ fullPage: false, animations: 'disabled' });
      browserVersion = browser.version();
    } finally { await browser.close(); }
  }
}, async () => {
  const errors = [];
  try { await discoverSyntheticAccounts(service.auth.admin, syntheticEmails, accounts); }
  catch { errors.push('Auth discovery'); }
  if (classCreated) { const result = await service.from('classes').delete().eq('id', classId); if (result.error) errors.push('class'); }
  errors.push(...await deleteSyntheticAccounts(service.auth.admin, syntheticEmails, accounts));
  if (accounts.size) {
    const leftovers = await service.from('profiles').select('id').in('id', [...accounts]);
    if (leftovers.error || leftovers.data.length) errors.push('profile cleanup verification');
  }
  assert.equal(errors.length, 0, `Synthetic cleanup failed: ${errors.join(', ')}`);
  cleanupVerifiedAt = new Date().toISOString();
}, async () => {
  if (browserCapture) {
    mkdirSync(artifactDir, { recursive: true });
    writeFileSync(join(artifactDir, 'parent-success-headless-edge.png'), browserCapture, { flag: 'wx' });
    writeFileSync(join(artifactDir, 'provenance.json'), JSON.stringify({
      status: 'passed', runSuffix: suffix, assertions, startedAt,
      cleanupVerifiedAt, completedAt: new Date().toISOString(), cleanupVerified: true,
      origin: 'http://127.0.0.1:5176', actualAuth: true, actualEdge: true, actualDatabaseMutation: true,
      fixture: 'Disposable synthetic accounts and class removed; invitation cleared before capture; verified cleanup completed before publication',
      browser: { channel: 'msedge', version: browserVersion, headless: true },
      device: '390\u00d7844 headless Edge viewport emulation; not a physical phone',
      viewport: { width: 390, height: 844 },
    }, null, 2), { flag: 'wx' });
    console.log(`Verified browser evidence: ${artifactDir}`);
  }
  console.log(`Staff-parent actual Edge integration: ${assertions} synthetic assertions passed; cleanup verified.`);
}, syntheticEmails);
