// payment-slip (rule 39): pure checks with a fake client. Synthetic values and tiny synthetic file bytes only; nothing
// is contacted.   node --test supabase/functions/_shared/payment-slip.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPaymentSlipHandler, sniffMime, MAX_BYTES } from './payment-slip.mjs';

const actor = '11111111-1111-4111-8111-111111111111';
const session = '22222222-2222-4222-8222-222222222222';
const student = '33333333-3333-4333-8333-333333333333';
const slip = '44444444-4444-4444-8444-444444444444';
const path = `55555555-5555-4555-8555-555555555555/${slip}.png`;
const origins = 'http://127.0.0.1:5175';
// Eight PNG signature bytes and four of padding: a synthetic "file", not an image of anything.
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);

function fixture({ rpc = {}, file = png, auth = true, signError = false, removeError = false } = {}) {
  const calls = []; const lines = [];
  const client = {
    auth: { getUser: async token => { calls.push(['getUser', token]); return auth ? { data: { user: { id: actor } }, error: null } : { data: { user: null }, error: { message: 'x' } }; } },
    rpc: async (name, args) => { calls.push(['rpc', name, args]); const reply = rpc[name]; return typeof reply === 'function' ? reply(args) : reply ?? { data: null, error: null }; },
    storage: { from: bucket => ({
      createSignedUploadUrl: async p => { calls.push(['signUpload', bucket, p]); return signError ? { data: null, error: { message: 'x' } } : { data: { token: 'synthetic-token', path: p, signedUrl: 'u' }, error: null }; },
      createSignedUrl: async (p, seconds) => { calls.push(['signView', bucket, p, seconds]); return signError ? { data: null, error: {} } : { data: { signedUrl: 'https://storage.example.test/signed' }, error: null }; },
      download: async p => { calls.push(['download', bucket, p]); return file ? { data: new Blob([file]), error: null } : { data: null, error: { message: 'missing' } }; },
      remove: async paths => { calls.push(['remove', bucket, paths]); return removeError ? { data: null, error: {} } : { data: [], error: null }; },
    }) },
  };
  const handler = createPaymentSlipHandler(client, { origins, log: line => lines.push(line) });
  return { calls, lines, send: async (body, headers = {}) => {
    const response = await handler(new Request('http://localhost/payment-slip', { method: 'POST', body: JSON.stringify(body),
      headers: { 'content-type': 'application/json', authorization: 'Bearer synthetic.jwt.token', origin: origins, ...headers } }));
    return { status: response.status, body: await response.json() };
  } };
}

test('sniffMime knows the four allowed types by their first bytes and nothing else', () => {
  assert.equal(sniffMime(png), 'image/png');
  assert.equal(sniffMime(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), 'image/jpeg');
  assert.equal(sniffMime(new Uint8Array([0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50])), 'image/webp');
  assert.equal(sniffMime(new TextEncoder().encode('%PDF-1.7')), 'application/pdf');
  assert.equal(sniffMime(new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"/>')), null);
  assert.equal(sniffMime(new Uint8Array([0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x41, 0x56, 0x49, 0x20])), null, 'a RIFF that is not WebP');
});

test('a signed-in caller is required; nothing else is called', async () => {
  const f = fixture({ auth: false });
  assert.deepEqual(await f.send({ action: 'view', slip_id: slip }), { status: 401, body: { error: 'authentication_required' } });
  assert.deepEqual(f.calls.map(call => call[0]), ['getUser']);
  const g = fixture();
  assert.equal((await g.send({ action: 'view', slip_id: slip }, { authorization: '' })).status, 401);
  assert.equal(g.calls.length, 0);
  assert.equal((await g.send({ action: 'view', slip_id: slip }, { origin: 'https://evil.example.test' })).status, 403);
});

test('prepare-upload checks the announcement, then the RPC, then signs an upload link for the returned path', async () => {
  const f = fixture({ rpc: { prepare_payment_slip: { data: { id: slip, path }, error: null } } });
  assert.deepEqual(await f.send({ action: 'prepare-upload', session_id: session, student_id: student, mime: 'image/png', size: 12 }),
    { status: 200, body: { ok: true, slip_id: slip, path, token: 'synthetic-token' } });
  assert.deepEqual(f.calls.slice(1), [['rpc', 'prepare_payment_slip', { p_actor: actor, p_session: session, p_student: student, p_mime: 'image/png', p_size: 12 }],
    ['signUpload', 'payment-slips', path]]);
  for (const bad of [{ mime: 'image/gif', size: 12 }, { mime: 'image/png', size: MAX_BYTES + 1 }, { mime: 'image/png', size: 0 }, { mime: 'image/png', size: 1.5 }]) {
    const g = fixture();
    assert.deepEqual(await g.send({ action: 'prepare-upload', session_id: session, student_id: student, ...bad }), { status: 400, body: { error: 'bad_file' } });
    assert.ok(!g.calls.some(call => call[0] === 'rpc'), 'no RPC for a bad announcement');
  }
});

test('database refusals map to fixed codes and never sign anything', async () => {
  for (const [code, status, error] of [['55000', 403, 'slips_off'], ['42501', 403, 'slip_access_denied'], ['53400', 429, 'too_many_slips'], ['XX000', 409, 'operation_failed']]) {
    const f = fixture({ rpc: { prepare_payment_slip: { data: null, error: { code, message: 'private database text' } } } });
    const reply = await f.send({ action: 'prepare-upload', session_id: session, student_id: student, mime: 'image/png', size: 12 });
    assert.deepEqual(reply, { status, body: { error } });
    assert.ok(!f.calls.some(call => call[0] === 'signUpload'));
  }
});

test('confirm submits a file whose bytes match, and removes one that does not', async () => {
  const f = fixture({ rpc: { payment_slip_upload_path: { data: path, error: null }, finish_payment_slip_upload: { data: true, error: null } } });
  assert.deepEqual(await f.send({ action: 'confirm', slip_id: slip }), { status: 200, body: { ok: true } });
  assert.deepEqual(f.calls.find(call => call[1] === 'finish_payment_slip_upload')[2], { p_actor: actor, p_slip: slip, p_mime: 'image/png', p_size: 12 });
  assert.ok(!f.calls.some(call => call[0] === 'remove'));

  const html = new TextEncoder().encode('<html>synthetic</html>');
  const g = fixture({ file: html, rpc: { payment_slip_upload_path: { data: path, error: null }, finish_payment_slip_upload: { data: false, error: null } } });
  assert.deepEqual(await g.send({ action: 'confirm', slip_id: slip }), { status: 422, body: { error: 'bad_file' } });
  assert.deepEqual(g.calls.find(call => call[1] === 'finish_payment_slip_upload')[2], { p_actor: actor, p_slip: slip, p_mime: null, p_size: html.length });
  assert.deepEqual(g.calls.at(-1), ['remove', 'payment-slips', [path]]);

  const h = fixture({ file: null, rpc: { payment_slip_upload_path: { data: path, error: null } } });
  assert.deepEqual(await h.send({ action: 'confirm', slip_id: slip }), { status: 409, body: { error: 'upload_missing' } });
  assert.ok(!h.calls.some(call => call[1] === 'finish_payment_slip_upload'));

  const i = fixture({ rpc: { payment_slip_upload_path: { data: null, error: { code: 'P0002' } } } });
  assert.deepEqual(await i.send({ action: 'confirm', slip_id: slip }), { status: 404, body: { error: 'not_found' } });
  assert.ok(!i.calls.some(call => call[0] === 'download'), 'nothing is read before the RPC allows it');
});

test('view returns a 60-second signed link only after the RPC allows it', async () => {
  const f = fixture({ rpc: { payment_slip_view_path: { data: path, error: null } } });
  assert.deepEqual(await f.send({ action: 'view', slip_id: slip }), { status: 200, body: { ok: true, url: 'https://storage.example.test/signed', expires_in: 60 } });
  assert.deepEqual(f.calls.at(-1), ['signView', 'payment-slips', path, 60]);
  const teacher = fixture({ rpc: { payment_slip_view_path: { data: null, error: { code: '42501' } } } });
  assert.deepEqual(await teacher.send({ action: 'view', slip_id: slip }), { status: 403, body: { error: 'slip_access_denied' } });
  assert.ok(!teacher.calls.some(call => call[0] === 'signView'));
  assert.deepEqual(await fixture().send({ action: 'view', slip_id: 'not-a-uuid' }), { status: 400, body: { error: 'invalid_request' } });
});

test('remove deletes the file after the RPC; a reviewed slip and a failed file removal are reported', async () => {
  const f = fixture({ rpc: { remove_payment_slip_record: { data: path, error: null } } });
  assert.deepEqual(await f.send({ action: 'remove', slip_id: slip }), { status: 200, body: { ok: true } });
  assert.deepEqual(f.calls.at(-1), ['remove', 'payment-slips', [path]]);
  const reviewed = fixture({ rpc: { remove_payment_slip_record: { data: null, error: { code: '40001' } } } });
  assert.deepEqual(await reviewed.send({ action: 'remove', slip_id: slip }), { status: 409, body: { error: 'already_reviewed' } });
  assert.ok(!reviewed.calls.some(call => call[0] === 'remove'));
  const stuck = fixture({ removeError: true, rpc: { remove_payment_slip_record: { data: path, error: null } } });
  assert.deepEqual(await stuck.send({ action: 'remove', slip_id: slip }), { status: 500, body: { error: 'file_cleanup_required' } });
  assert.deepEqual(stuck.lines, ['remove-file']);
});

test('an unknown action is 404 and no reply carries a path or a database text', async () => {
  assert.deepEqual(await fixture().send({ action: 'list' }), { status: 404, body: { error: 'unknown_operation' } });
  const f = fixture({ rpc: { payment_slip_view_path: { data: null, error: { code: '42501', message: `private ${path}` } } } });
  assert.ok(!JSON.stringify((await f.send({ action: 'view', slip_id: slip })).body).includes('private'));
});

test('sweep-orphans: an admin lists the school folder page by page and removes only the files the RPC names', async () => {
  const org = '55555555-5555-4555-8555-555555555555';
  const calls = [];
  const names = Array.from({ length: 1001 }, (_, i) => ({ id: `obj-${i}`, name: `${String(i).padStart(8, '0')}-0000-4000-8000-000000000000.png` }));
  const client = {
    auth: { getUser: async () => ({ data: { user: { id: actor } }, error: null }) },
    rpc: async (name, args) => { calls.push(['rpc', name, args]);
      return name === 'payment_slip_sweep_org' ? { data: org, error: null } : { data: [args.p_paths[0], args.p_paths[1000]], error: null }; },
    storage: { from: () => ({
      list: async (folder, options) => { calls.push(['list', folder, options]); return { data: [...names, { id: null, name: 'folder' }].slice(options.offset, options.offset + options.limit), error: null }; },
      remove: async paths => { calls.push(['remove', paths]); return { data: [], error: null }; },
    }) },
  };
  const handler = createPaymentSlipHandler(client, { origins, log: () => {} });
  const response = await handler(new Request('http://localhost/payment-slip', { method: 'POST', body: JSON.stringify({ action: 'sweep-orphans' }),
    headers: { 'content-type': 'application/json', authorization: 'Bearer synthetic.jwt.token', origin: origins } }));
  assert.deepEqual([response.status, await response.json()], [200, { ok: true, removed: 2 }]);
  assert.deepEqual(calls.filter(call => call[0] === 'list').map(call => call[2].offset), [0, 1000]);
  const sent = calls.find(call => call[1] === 'payment_slip_orphan_paths')[2];
  assert.equal(sent.p_paths.length, 1001, 'folder entries (no id) are skipped');
  assert.ok(sent.p_paths.every(p => p.startsWith(`${org}/`)));
  assert.deepEqual(calls.find(call => call[0] === 'remove')[1], [`${org}/${names[0].name}`, `${org}/${names[1000].name}`]);

  const refused = { ...client, rpc: async () => ({ data: null, error: { code: '42501' } }) };
  const r = await createPaymentSlipHandler(refused, { origins, log: () => {} })(new Request('http://localhost/payment-slip', { method: 'POST', body: JSON.stringify({ action: 'sweep-orphans' }),
    headers: { 'content-type': 'application/json', authorization: 'Bearer synthetic.jwt.token', origin: origins } }));
  assert.deepEqual([r.status, await r.json()], [403, { error: 'slip_access_denied' }], 'a non-admin lists and removes nothing');
});
