// Rule 39i slip QR check: pure checks with a fake database client, a fake image decoder and a fake EasySlip client.
// Synthetic payloads are built here (bank code 999, made-up references, CRC computed below); nothing is contacted.
//   node --test supabase/functions/_shared/slip-qr.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPaymentSlipHandler } from './payment-slip.mjs';
import { crc16, parseSlipPayload, qrHash, createEasySlipClient, mapEasySlip, createQrDecoder } from './slip-qr.mjs';

const actor = '11111111-1111-4111-8111-111111111111';
const slip = '44444444-4444-4444-8444-444444444444';
const earlier = '66666666-6666-4666-8666-666666666666';
const path = `55555555-5555-4555-8555-555555555555/${slip}.png`;
const origins = 'http://127.0.0.1:5175';
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const hashKey = 'synthetic-hash-key-for-tests-only-0000';

const tag = (id, value) => id + String(value.length).padStart(2, '0') + value;
/** A synthetic slip mini-QR text: API type 000001, a made-up bank code and reference, TH, and its CRC. */
function slipPayload(bank = '999', ref = 'SYNTH0000000001') {
  const body = `${tag('00', tag('00', '000001') + tag('01', bank) + tag('02', ref)) + tag('51', 'TH')}9104`;
  return body + crc16(body);
}
const PAYLOAD = slipPayload();
// Fields a processor reply carries that must never be kept, logged or sent anywhere.
const SECRET_BITS = ['Synthetic Sender', 'Synthetic Receiver', 'xxx-x-x1234-x', 'SYNTH0000000001', 'REF-ONE'];
const validReply = { status: 200, body: { success: true, data: { matchedAccount: { bank: { account: 'xxx-x-x1234-x' } }, rawSlip: {
  payload: PAYLOAD, transRef: 'SYNTH0000000001', date: '2026-11-07T10:15:00+07:00', amount: { amount: 1500, local: { amount: 0, currency: '' } }, fee: 0,
  ref1: 'REF-ONE', sender: { account: { name: { th: 'Synthetic Sender' }, bank: { account: 'xxx-x-x1234-x' } } },
  receiver: { account: { name: { th: 'Synthetic Receiver' } } } } } } };

function fixture({ start = { data: { path, mime: 'image/png' }, error: null }, reusedOf = null, decode = () => PAYLOAD, verify = async () => validReply, qr = true, file = png } = {}) {
  const calls = [], lines = [], decoded = [], sent = [];
  const client = {
    auth: { getUser: async () => ({ data: { user: { id: actor } }, error: null }) },
    rpc: async (name, args) => {
      calls.push([name, args]);
      if (name === 'payment_slip_upload_path') return { data: path, error: null };
      if (name === 'finish_payment_slip_upload') return { data: true, error: null };
      if (name === 'payment_slip_qr_start') return start;
      if (name === 'record_payment_slip_qr_check') return { data: { reused_of: args.p_hash ? reusedOf : null }, error: null };
      return { data: null, error: { code: 'XX000' } };
    },
    storage: { from: () => ({ download: async () => { calls.push(['download']); return file ? { data: new Blob([file]), error: null } : { data: null, error: {} }; } }) },
  };
  const settings = { origins, log: line => lines.push(line) };
  if (qr) settings.qr = { hashKey, decode: (bytes, mime) => { decoded.push([bytes.length, mime]); return decode(bytes, mime); }, verify: async payload => { sent.push(payload); return verify(payload); } };
  const handler = createPaymentSlipHandler(client, settings);
  return { calls, lines, decoded, sent, records: () => calls.filter(call => call[0] === 'record_payment_slip_qr_check').map(call => call[1]),
    send: async body => {
      const response = await handler(new Request('http://localhost/payment-slip', { method: 'POST', body: JSON.stringify(body),
        headers: { 'content-type': 'application/json', authorization: 'Bearer synthetic.jwt.token', origin: origins } }));
      return { status: response.status, body: await response.json() };
    } };
}

test('crc16 is CRC-16/CCITT-FALSE and the parser accepts only a well-formed slip QR', () => {
  assert.equal(crc16('123456789'), '29B1', 'the standard check value');
  assert.deepEqual(parseSlipPayload(PAYLOAD), { bank: '999', ref: 'SYNTH0000000001' });
  assert.deepEqual(parseSlipPayload(PAYLOAD.slice(0, -4) + (PAYLOAD.endsWith('0000') ? '0001' : '0000')), { problem: 'bad_checksum' });
  assert.deepEqual(parseSlipPayload('https://example.test/not-a-slip'), { problem: 'unsupported_qr' });
  const other = `${tag('00', tag('00', '000002') + tag('01', '999') + tag('02', 'SYNTH1'))}${tag('51', 'TH')}9104`;
  assert.deepEqual(parseSlipPayload(other + crc16(other)), { problem: 'unsupported_qr' }, 'another API type');
  assert.deepEqual(parseSlipPayload('9'.repeat(129)), { problem: 'unsupported_qr' });
  assert.deepEqual(parseSlipPayload(null), { problem: 'unsupported_qr' });
});

test('the keyed hash is 64 hex digits, stable for one QR, and changes with the key or the reference', async () => {
  const one = await qrHash(hashKey, '999', 'SYNTH0000000001');
  assert.match(one, /^[0-9a-f]{64}$/);
  assert.equal(await qrHash(hashKey, '999', 'SYNTH0000000001'), one);
  assert.notEqual(await qrHash('another-synthetic-key-000000000000000', '999', 'SYNTH0000000001'), one);
  assert.notEqual(await qrHash(hashKey, '999', 'SYNTH0000000002'), one);
});

test('the EasySlip client sends only the QR text and the receiver-match flag (no amount, fee, remark or duplicate flag)', async () => {
  const seen = [];
  const verify = createEasySlipClient({ apiKey: 'synthetic-key', fetch: async (url, init) => { seen.push([url, init]); return new Response(JSON.stringify({ success: true }), { status: 200 }); } });
  assert.deepEqual(await verify(PAYLOAD), { status: 200, body: { success: true } });
  const [url, init] = seen[0];
  assert.equal(url, 'https://api.easyslip.com/v2/verify/bank');
  assert.equal(init.method, 'POST');
  assert.equal(init.headers.Authorization, 'Bearer synthetic-key');
  assert.deepEqual(JSON.parse(init.body), { payload: PAYLOAD, matchAccount: true });
  assert.ok(init.signal, 'every call has a time limit');
});

test('a reply maps to the kept fields only; names, accounts and references are dropped', () => {
  const kept = mapEasySlip(validReply);
  assert.deepEqual(kept, { verdict: 'valid', reason: null, amount: 1500, transferred_at: '2026-11-07T03:15:00.000Z', receiver_match: true });
  for (const bit of SECRET_BITS) assert.ok(!JSON.stringify(kept).includes(bit), bit);
  assert.equal(mapEasySlip({ status: 200, body: { success: true, data: { matchedAccount: null, rawSlip: { amount: { amount: 10 } } } } }).receiver_match, false);
  assert.equal(mapEasySlip({ status: 200, body: { success: true, data: { rawSlip: { amount: { amount: 10 } } } } }).receiver_match, null, 'no match answer: unknown');
  const cases = [[{ status: 404, body: { error: { code: 'SLIP_NOT_FOUND' } } }, 'not_found', null], [{ status: 403, body: { error: { code: 'QUOTA_EXCEEDED' } } }, 'not_checked', 'quota'],
    [{ status: 429, body: null }, 'not_checked', 'rate_limited'], [{ status: 401, body: null }, 'not_checked', 'vendor_auth'], [{ status: 503, body: null }, 'not_checked', 'vendor_down'],
    [{ status: 400, body: { error: { code: 'INVALID_PAYLOAD' } } }, 'invalid', 'vendor_rejected'], [{ status: 418, body: 'odd' }, 'not_checked', 'vendor_error']];
  for (const [reply, verdict, reason] of cases) assert.deepEqual(mapEasySlip(reply), { verdict, reason, amount: null, transferred_at: null, receiver_match: null }, JSON.stringify(reply));
});

test('the decoder hands RGBA pixels to jsQR and decodes only JPEG and PNG', () => {
  const seen = [];
  const decode = createQrDecoder({ jsQR: (data, width, height) => { seen.push([data.constructor.name, data.length, width, height]); return { data: PAYLOAD }; },
    decodeJpeg: () => ({ width: 2, height: 1, data: new Uint8Array(8) }), decodePng: () => ({ width: 1, height: 1, data: new Uint8Array(4) }) });
  assert.equal(decode(png, 'image/png'), PAYLOAD);
  assert.equal(decode(png, 'image/jpeg'), PAYLOAD);
  assert.equal(decode(png, 'image/webp'), null);
  assert.deepEqual(seen, [['Uint8ClampedArray', 4, 1, 1], ['Uint8ClampedArray', 8, 2, 1]]);
});

test('after confirm: start, mark started, decode the stored bytes, send only the QR text, record the kept fields and hash', async () => {
  const f = fixture();
  assert.deepEqual(await f.send({ action: 'confirm', slip_id: slip }), { status: 200, body: { ok: true } });
  assert.deepEqual(f.calls.find(call => call[0] === 'payment_slip_qr_start')[1], { p_actor: actor, p_slip: slip, p_recheck: false });
  assert.deepEqual(f.decoded, [[png.length, 'image/png']], 'the bytes the confirm step read; no second download');
  assert.equal(f.calls.filter(call => call[0] === 'download').length, 1);
  assert.deepEqual(f.sent, [PAYLOAD], 'the processor gets the QR string and nothing else');
  const [first, last] = f.records();
  assert.equal(first.p_verdict, 'not_checked'); assert.equal(first.p_reason, 'incomplete'); assert.equal(first.p_hash, null);
  assert.deepEqual(last, { p_actor: actor, p_slip: slip, p_recheck: false, p_verdict: 'valid', p_reason: null, p_amount: 1500,
    p_transferred_at: '2026-11-07T03:15:00.000Z', p_amount_match: null, p_receiver_match: true, p_hash: await qrHash(hashKey, '999', 'SYNTH0000000001') });
  const everything = JSON.stringify([f.calls, f.lines]);
  for (const bit of SECRET_BITS) assert.ok(!everything.includes(bit), `${bit} is never stored or logged`);
  assert.ok(!everything.includes(PAYLOAD), 'the QR text is not stored or logged either');
});

test('a reused QR: the database links the earlier slip and the admin re-check reports it', async () => {
  const f = fixture({ reusedOf: earlier });
  const reply = await f.send({ action: 'qr-check', slip_id: slip });
  assert.deepEqual(reply, { status: 200, body: { ok: true, verdict: 'valid', reason: null, reused_of: earlier } });
  assert.deepEqual(f.calls.find(call => call[0] === 'payment_slip_qr_start')[1], { p_actor: actor, p_slip: slip, p_recheck: true });
  assert.ok(f.calls.some(call => call[0] === 'download'), 'a re-check reads the stored file');
  const g = fixture();
  await g.send({ action: 'confirm', slip_id: slip });
  assert.equal(f.records().at(-1).p_hash, g.records().at(-1).p_hash, 'the same QR gives the same hash on another slip');
});

test('vendor down, timeout, quota and an unreadable QR record "not checked" and the slip stays submitted', async () => {
  const timeout = Object.assign(new Error('t'), { name: 'TimeoutError' });
  for (const [options, reason] of [[{ verify: async () => { throw new Error('network'); } }, 'vendor_down'], [{ verify: async () => { throw timeout; } }, 'timeout'],
    [{ verify: async () => ({ status: 403, body: { error: { code: 'QUOTA_EXCEEDED' } } }) }, 'quota'], [{ decode: () => null }, 'unreadable'],
    [{ decode: () => { throw new Error('corrupt'); } }, 'unreadable'], [{ decode: () => 'https://example.test/x' }, 'unsupported_qr']]) {
    const f = fixture(options);
    assert.deepEqual(await f.send({ action: 'confirm', slip_id: slip }), { status: 200, body: { ok: true } }, reason);
    assert.equal(f.records().at(-1).p_verdict, 'not_checked'); assert.equal(f.records().at(-1).p_reason, reason);
    assert.ok(!f.calls.some(call => call[0] === 'review_payment_slip'), 'the check never reviews');
  }
  const unreadable = fixture({ decode: () => null });
  await unreadable.send({ action: 'confirm', slip_id: slip });
  assert.deepEqual(unreadable.sent, [], 'nothing is sent without a slip QR');
});

test('PDF and WebP slips are not decoded or sent', async () => {
  for (const [mime, reason] of [['application/pdf', 'pdf'], ['image/webp', 'unsupported_format']]) {
    const f = fixture({ start: { data: { path, mime }, error: null } });
    await f.send({ action: 'confirm', slip_id: slip });
    assert.deepEqual([f.decoded, f.sent], [[], []]);
    assert.equal(f.records().at(-1).p_reason, reason);
  }
});

test('switches off or keys missing: no decode, no processor call, no record', async () => {
  const off = fixture({ start: { data: null, error: { code: '55000' } } });
  assert.deepEqual(await off.send({ action: 'confirm', slip_id: slip }), { status: 200, body: { ok: true } });
  assert.deepEqual([off.decoded, off.sent, off.records()], [[], [], []]);
  const noKeys = fixture({ qr: false });
  assert.deepEqual(await noKeys.send({ action: 'confirm', slip_id: slip }), { status: 200, body: { ok: true } });
  assert.ok(!noKeys.calls.some(call => call[0] === 'payment_slip_qr_start'), 'without the keys the database is not even asked');
  assert.deepEqual(await noKeys.send({ action: 'qr-check', slip_id: slip }), { status: 403, body: { error: 'qr_check_off' } });
});

test('"Check again" refusals map to fixed codes and read nothing', async () => {
  for (const [code, status, error] of [['55000', 403, 'qr_check_off'], ['42501', 403, 'slip_access_denied'], ['P0002', 404, 'not_found'], ['XX000', 409, 'operation_failed']]) {
    const f = fixture({ start: { data: null, error: { code, message: 'private database text' } } });
    assert.deepEqual(await f.send({ action: 'qr-check', slip_id: slip }), { status, body: { error } });
    assert.deepEqual([f.decoded, f.sent, f.records()], [[], [], []]);
  }
});
