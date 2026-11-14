import test from 'node:test';
import assert from 'node:assert/strict';
import { authTransport, createFetchTransport, readerTransport } from './fetch-transport.mjs';
import { createSheetsReader } from './sheets-reader.mjs';

const SHEETS = 'https://sheets.googleapis.com/v4/spreadsheets/SYNTHETIC_FIXTURE/values/x';
const code = expected => error => error.code === expected && error.message === expected;
/** A body that never ends: it counts how many chunks were pulled and whether it was cancelled. */
function endless(chunkBytes) {
  const seen = { pulls: 0, cancelled: false };
  const stream = new ReadableStream({
    pull(controller) { seen.pulls++; controller.enqueue(new Uint8Array(chunkBytes)); },
    cancel() { seen.cancelled = true; },
  }, { highWaterMark: 0 });
  return { seen, stream };
}

test('refuses anything but https to the three Google hosts on their own paths, before any request', async () => {
  let calls = 0;
  const request = createFetchTransport({ fetch: async () => { calls++; return new Response('{}'); } });
  for (const url of ['http://sheets.googleapis.com/x', 'https://sheets.googleapis.com.evil.invalid/x', 'https://example.invalid/x',
    'https://sheets.googleapis.com:8443/x', 'https://user:pw@oauth2.googleapis.com/token', 'not a url',
    'https://sheets.googleapis.com/x', 'https://oauth2.googleapis.com/token/x', 'https://www.googleapis.com/upload/drive/v3/files/x',
    'https://www.googleapis.com/drive/v2/files/x', 'https://oauth2.googleapis.com/v4/spreadsheets/x']) {
    await assert.rejects(request(url, { maxBytes: 10 }), code('TRANSPORT_URL'));
  }
  await assert.rejects(request(SHEETS, {}), code('TRANSPORT_CONFIG'));
  assert.equal(calls, 0);
  await request('https://www.googleapis.com/drive/v3/files/SYNTHETIC_FIXTURE?fields=version', { maxBytes: 10 });
  assert.equal(calls, 1);
  for (const bad of [{ fetch: null }, { timeoutMs: 0 }, { timeoutMs: 60_001 }, { timeoutMs: 1.5 }]) assert.throws(() => createFetchTransport(bad), code('TRANSPORT_CONFIG'));
});

test('always refuses redirects and returns the status with the body as text', async () => {
  const seen = [];
  const request = createFetchTransport({ fetch: async (url, init) => { seen.push([String(url), init]); return new Response('{"ok":1}', { status: 403 }); } });
  assert.deepEqual(await request(SHEETS, { method: 'GET', headers: { Authorization: 'Bearer synthetic' }, maxBytes: 100, redirect: 'follow' }), { status: 403, body: '{"ok":1}' });
  assert.equal(seen[0][0], SHEETS);
  assert.equal(seen[0][1].redirect, 'error');
  assert.equal(seen[0][1].headers.Authorization, 'Bearer synthetic');
  assert.ok(seen[0][1].signal instanceof AbortSignal);
});

test('stops an endless body at the cap while streaming and cancels it', async () => {
  const { seen, stream } = endless(600 * 1024);
  const request = createFetchTransport({ fetch: async () => new Response(stream) });
  await assert.rejects(request(SHEETS, { maxBytes: 1024 * 1024 }), code('SOURCE_SIZE'));
  assert.ok(seen.pulls <= 3, `pulled ${seen.pulls} chunks`);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(seen.cancelled, true);
});

test('refuses a declared length over the cap without reading the body', async () => {
  const { seen, stream } = endless(10);
  const request = createFetchTransport({ fetch: async () => new Response(stream, { headers: { 'content-length': '2000' } }) });
  await assert.rejects(request(SHEETS, { maxBytes: 1000 }), code('SOURCE_SIZE'));
  assert.equal(seen.pulls, 0);
});

test('a timeout is a transient failure, a caller abort is READ_ABORTED, and no error text leaks', async () => {
  const hang = async (url, { signal }) => new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error(`secret ${url}`))));
  await assert.rejects(createFetchTransport({ fetch: hang, timeoutMs: 20 })(SHEETS, { maxBytes: 10 }), code('SOURCE_UNAVAILABLE'));
  const controller = new AbortController();
  const pending = createFetchTransport({ fetch: hang })(SHEETS, { maxBytes: 10, signal: controller.signal });
  controller.abort();
  await assert.rejects(pending, code('READ_ABORTED'));
  await assert.rejects(createFetchTransport({ fetch: async () => { throw new TypeError('redirect secret'); } })(SHEETS, { maxBytes: 10 }), code('SOURCE_UNAVAILABLE'));
});

test('a timeout while the body streams is caught too', async () => {
  const stalled = new ReadableStream({ pull: () => new Promise(() => {}) }, { highWaterMark: 0 });
  await assert.rejects(createFetchTransport({ fetch: async () => new Response(stalled), timeoutMs: 20 })(SHEETS, { maxBytes: 10 }), code('SOURCE_UNAVAILABLE'));
});

test('refuses a body that is not UTF-8', async () => {
  const request = createFetchTransport({ fetch: async () => new Response(new Uint8Array([0x7b, 0xff, 0x7d])) });
  await assert.rejects(request(SHEETS, { maxBytes: 10 }), code('SOURCE_JSON'));
});

test('adapters fit the reader and the token exchange shapes', async () => {
  const headers = ['classCode', 'courseCode', 'roomCode', 'day', 'time'];
  const values = [headers, ['SYN-CLASS-001', 'SYN-COURSE-001', 'SYN-ROOM-001', 'Mon', '09:00']];
  const caps = [];
  const fake = async () => new Response(JSON.stringify({ range: "'SyntheticMirror'!A1:E1001", majorDimension: 'ROWS', values }));
  const request = createFetchTransport({ fetch: fake });
  const spy = (url, init) => { caps.push(init.maxBytes); return request(url, init); };
  const reader = createSheetsReader({ sources: [{ sourceId: 'synthetic-local-only', fileId: 'SYNTHETIC_FIXTURE', headers }],
    auth: { getToken: async () => 'synthetic-access-token' }, transport: readerTransport(spy) });
  const result = await reader.readSource('synthetic-local-only');
  assert.deepEqual(result.rows, [Object.fromEntries(headers.map((header, index) => [header, values[1][index]]))]);
  assert.deepEqual(caps, [1024 * 1024, 1024 * 1024]);
  await authTransport(spy)('https://oauth2.googleapis.com/token', { method: 'POST', body: 'x' });
  assert.equal(caps.at(-1), 16_384);
});
