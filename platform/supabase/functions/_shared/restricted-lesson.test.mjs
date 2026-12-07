// Synthetic dependency-injected handler tests only. No network, DB, real Auth or exam content.
// node --test platform/supabase/functions/_shared/restricted-lesson.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRestrictedLessonHandler, MAX_LESSON_BYTES, MAX_MEDIA_BYTES } from './restricted-lesson.mjs';

const actor = '11111111-1111-4111-8111-111111111111';
const classId = '22222222-2222-4222-8222-222222222222';
const lessonId = '33333333-3333-4333-8333-333333333333';
const courseVersionId = '44444444-4444-4444-8444-444444444444';
const origin = 'http://127.0.0.1:5176';
const token = 'synthetic.jwt.token';
const body = { resource: 'lesson', classId, lessonId, courseVersionId };
const mediaBody = { ...body, resource: 'media', mediaId: 'invented-diagram' };
const payload = JSON.stringify({ schemaVersion: 1, lesson: { id: 'invented-fixture', steps: [] } });
const webp = new Uint8Array([82,73,70,70,4,0,0,0,87,69,66,80]);
const descriptor = resource => ({ bucket: 'restricted-lessons',
  object_path: resource === 'lesson' ? `payload/${'a'.repeat(64)}.json` : `media/${'b'.repeat(64)}.webp`,
  content_type: resource === 'lesson' ? 'application/json' : 'image/webp' });

function fixture(options = {}) {
  const calls = [];
  const client = {
    auth: { getUser: async jwt => {
      calls.push(['auth', jwt]);
      if (options.authThrow) throw new Error('PRIVATE_AUTH_PROVIDER_MESSAGE');
      if (typeof options.identity === 'function') return options.identity(jwt);
      return options.identity ?? { data: { user: { id: actor } }, error: null };
    } },
    rpc: async (name, args) => {
      calls.push(['rpc', name, args]);
      if (options.rpcThrow) throw new Error('PRIVATE_SQL_MESSAGE');
      if (options.authorize) return options.authorize(args);
      return Object.hasOwn(options, 'reply') ? options.reply : { data: descriptor(args.p_resource), error: null };
    },
    storage: { from: bucket => ({ download: async path => {
      calls.push(['download', bucket, path]);
      if (options.storageThrow) throw new Error('PRIVATE_STORAGE_MESSAGE');
      if (options.download) return options.download;
      const image = path.endsWith('.webp');
      return { data: new Blob([image ? webp : payload], { type: image ? 'image/webp' : 'application/json' }), error: null };
    } }) },
  };
  const handler = createRestrictedLessonHandler(client, { origins: origin });
  function request(value = body, headers = {}, method = 'POST', url = 'http://localhost/functions/v1/restricted-lesson') {
    return new Request(url, { method, ...(method === 'POST' ? { body: typeof value === 'string' ? value : JSON.stringify(value) } : {}),
      headers: { origin, authorization: `Bearer ${token}`, 'content-type': 'application/json', ...headers } });
  }
  return { calls, handler, request, send: (value = body, headers = {}, method = 'POST', url) => handler(request(value, headers, method, url)) };
}
function safeHeaders(response) {
  for (const key of ['cache-control', 'cdn-cache-control', 'surrogate-control']) assert.equal(response.headers.get(key), 'no-store');
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
  assert.equal(response.headers.get('vary'), 'Origin, Authorization');
  for (const key of ['etag', 'location', 'set-cookie', 'content-location']) assert.equal(response.headers.get(key), null);
}
async function denied(response, status, code) {
  assert.equal(response.status, status); safeHeaders(response);
  assert.deepEqual(await response.json(), { error: code });
}

test('RL-V1-CAMEL JSON success authenticates verified actor then exact RPC then private object stream', async () => {
  const f = fixture(); const response = await f.send();
  assert.equal(response.status, 200); safeHeaders(response);
  assert.equal(response.headers.get('access-control-allow-origin'), origin);
  assert.equal(response.headers.get('content-type'), 'application/json');
  assert.equal(await response.text(), payload);
  assert.deepEqual(f.calls, [['auth', token], ['rpc', 'authorize_restricted_lesson', {
    p_actor: actor, p_class_id: classId, p_course_version_id: courseVersionId,
    p_lesson_id: lessonId, p_resource: 'lesson', p_media_id: null,
  }], ['download', 'restricted-lessons', descriptor('lesson').object_path]]);
});

// HKICO (Director 13:56): no class is a JSON null; the RPC then allows only a class-free scope of a lesson open to the org.
test('a class-free request passes p_class_id null and still authenticates and reauthorises', async () => {
  const f = fixture(); const response = await f.send({ ...body, classId: null });
  assert.equal(response.status, 200);
  assert.deepEqual(f.calls[1], ['rpc', 'authorize_restricted_lesson', {
    p_actor: actor, p_class_id: null, p_course_version_id: courseVersionId, p_lesson_id: lessonId, p_resource: 'lesson', p_media_id: null,
  }]);
});

test('media makes its own auth + mapping RPC, returns bytes not public/signed URL', async () => {
  const f = fixture(); const response = await f.send(mediaBody);
  assert.equal(response.status, 200); safeHeaders(response);
  assert.equal(response.headers.get('content-type'), 'image/webp');
  assert.deepEqual(new Uint8Array(await response.arrayBuffer()), webp);
  assert.equal(f.calls[1][2].p_media_id, 'invented-diagram');
  assert.equal(f.calls[1][2].p_resource, 'media');
  assert.equal(f.calls[2][2], descriptor('media').object_path);
});

test('no auth/cache reuse: revoking between JSON and media blocks second download', async () => {
  let allowed = true;
  const f = fixture({ authorize: args => allowed ? { data: descriptor(args.p_resource), error: null } : { data: null, error: null } });
  assert.equal((await f.send()).status, 200); allowed = false;
  await denied(await f.send(mediaBody), 403, 'lesson_unavailable');
  assert.equal(f.calls.filter(c => c[0] === 'auth').length, 2);
  assert.equal(f.calls.filter(c => c[0] === 'rpc').length, 2);
  assert.equal(f.calls.filter(c => c[0] === 'download').length, 1);
});

test('OPTIONS only returns CORS; arbitrary allowed-origin/no-origin requests still require auth', async () => {
  const f = fixture(); const response = await f.send(body, {}, 'OPTIONS');
  assert.equal(response.status, 204); safeHeaders(response); assert.equal(f.calls.length, 0);
  assert.equal(response.headers.get('access-control-allow-methods'), 'POST, OPTIONS');
  assert.equal(response.headers.get('access-control-allow-headers'), 'authorization, apikey, content-type, x-client-info');
  const request = new Request('http://localhost/restricted-lesson', { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } });
  await denied(await f.handler(request), 401, 'authentication_required');
  assert.equal(f.calls.length, 0);
});

test('disallowed origins, GET/HEAD and URL parameters stop before Auth', async () => {
  for (const [headers, method, url, status, code] of [
    [{ origin: 'https://evil.example.test' }, 'POST', undefined, 403, 'origin_not_allowed'],
    [{ origin: `${origin}.evil.example.test` }, 'POST', undefined, 403, 'origin_not_allowed'],
    [{ origin: 'null' }, 'POST', undefined, 403, 'origin_not_allowed'],
    [{}, 'GET', undefined, 405, 'method_not_allowed'],
    [{}, 'HEAD', undefined, 405, 'method_not_allowed'],
    [{}, 'POST', 'http://localhost/restricted-lesson?class_id=arbitrary', 400, 'invalid_request'],
  ]) {
    const f = fixture(); const response = await f.send(body, headers, method, url);
    if (headers.origin && headers.origin !== origin) assert.equal(response.headers.get('access-control-allow-origin'), null);
    await denied(response, status, code); assert.equal(f.calls.length, 0);
  }
});

test('missing/malformed Authorization never reaches identity/RPC/storage', async () => {
  for (const authorization of ['', 'Basic abc', 'Bearer a b', 'Bearer']) {
    const f = fixture(); const response = await f.send(body, { authorization });
    await denied(response, 401, 'authentication_required'); assert.equal(f.calls.length, 0);
  }
  // Local syntax is not authentication: an opaque invalid token must go to real getUser.
  const f = fixture({ identity: { data: { user: null }, error: { message: 'invalid token' } } });
  await denied(await f.send(body, { authorization: 'Bearer a,b' }), 401, 'authentication_required');
  assert.deepEqual(f.calls, [['auth', 'a,b']]);
});

test('invalid or missing real getUser user fails closed and exposes no provider message', async () => {
  for (const identity of [
    { data: { user: null }, error: { message: 'PRIVATE_AUTH' } },
    { data: { user: { id: actor } }, error: { message: 'PRIVATE_AUTH' } },
    { data: { user: { id: 'not-uuid' } }, error: null },
    { data: null, error: null },
  ]) {
    const f = fixture({ identity }); await denied(await f.send(), 401, 'authentication_required');
    assert.deepEqual(f.calls, [['auth', token]]);
  }
});

test('malformed JSON/type/length and missing/extra keys never reach authorization', async () => {
  for (const [value, headers, status, code] of [
    ['{broken', {}, 400, 'invalid_json'], ['[]', {}, 400, 'invalid_json'], ['null', {}, 400, 'invalid_json'],
    [body, { 'content-type': 'text/plain' }, 415, 'json_required'],
    [body, { 'content-length': '32769' }, 413, 'request_too_large'],
    [' '.repeat(32769), {}, 413, 'request_too_large'],
    [{ ...body, actor }, {}, 400, 'invalid_request'],
    [{ ...body, bucket: 'public' }, {}, 400, 'invalid_request'],
    [{ ...body, object_path: 'anything' }, {}, 400, 'invalid_request'],
    [{ ...body, mediaId: 'extra-on-lesson' }, {}, 400, 'invalid_request'],
    [{ ...body, courseVersionId: undefined }, {}, 400, 'invalid_request'],
    [{ ...body, resource: 'upload' }, {}, 400, 'invalid_request'],
    [{ ...body, resource: 'media' }, {}, 400, 'invalid_request'],
    [{ action: 'lesson', class_id: classId, lesson_id: lessonId, content_version: 'old' }, {}, 400, 'invalid_request'],
  ]) {
    const f = fixture(); await denied(await f.send(value, headers), status, code);
    assert.deepEqual(f.calls, [['auth', token]]);
  }
});

test('UUID/media inputs reject URL, traversal, extensions and oversized ids', async () => {
  for (const key of ['classId', 'lessonId', 'courseVersionId']) {
    for (const value of ['../other', '', ...(key === 'classId' ? [] : [null]), {}, `${classId}/x`, ` ${classId}`]) {
      const f = fixture(); await denied(await f.send({ ...body, [key]: value }), 400, 'invalid_request');
      assert.equal(f.calls.length, 1);
    }
  }
  for (const mediaId of ['../other', '%2e%2e', 'https://example.test/a', 'image.webp', 'bad_id', 'a'.repeat(81), '', null]) {
    const f = fixture(); await denied(await f.send({ ...mediaBody, mediaId }), 400, 'invalid_request');
    assert.equal(f.calls.length, 1);
  }
});

test('verified actor and caller UUID scopes normalize actual uppercase hex', async () => {
  const id = 'abcdefab-abcd-4abc-8abc-abcdefabcdef';
  const f = fixture({ identity: { data: { user: { id: id.toUpperCase() } }, error: null } });
  assert.equal((await f.send({ ...body, classId: id.toUpperCase(), lessonId: id.toUpperCase(), courseVersionId: id.toUpperCase() })).status, 200);
  assert.deepEqual(f.calls[1][2], { p_actor: id, p_class_id: id, p_lesson_id: id, p_course_version_id: id,
    p_resource: 'lesson', p_media_id: null });
});

test('all SQL refusals/errors are uniform and never download; mock labels are NOT RLS proof', async () => {
  for (const refusal of ['parent', 'staff', 'wrong-class', 'wrong-version', 'unassigned', 'foreign-org', 'future', 'locked', 'hidden', 'archived', 'revoked']) {
    const f = fixture({ reply: { data: null, error: { code: '42501', message: refusal } } });
    await denied(await f.send(), 403, 'lesson_unavailable');
    assert.equal(f.calls.length, 2);
  }
  for (const reply of [{ data: null, error: null }, { data: false, error: null },
    { data: descriptor('lesson'), error: { code: 'XX000', message: 'PRIVATE_SQL' } }]) {
    const f = fixture({ reply }); await denied(await f.send(), 403, 'lesson_unavailable'); assert.equal(f.calls.length, 2);
  }
});

test('malformed/untrusted descriptor cannot choose bucket, URL, path, extension or MIME', async () => {
  const good = descriptor('lesson');
  for (const data of [[], [good], {}, { ...good, extra: true }, { ...good, bucket: 'public' },
    ...['/payload/a.json', '../a.json', 'payload//a.json', 'payload/%2e%2e/a.json', 'payload\\a.json', 'https://example.test/a.json',
      `media/${'a'.repeat(64)}.webp`, `payload/${'A'.repeat(64)}.json`, `payload/${'a'.repeat(64)}.json?token=x`]
      .map(object_path => ({ ...good, object_path })),
    { ...good, content_type: 'text/html' }, { ...good, content_type: 'image/svg+xml' },
  ]) {
    const f = fixture({ reply: { data, error: null } }); await denied(await f.send(), 403, 'lesson_unavailable');
    assert.equal(f.calls.length, 2);
  }
  const f = fixture({ reply: { data: descriptor('lesson'), error: null } });
  await denied(await f.send(mediaBody), 403, 'lesson_unavailable'); assert.equal(f.calls.length, 2);
});

test('storage error, missing/empty/oversized/wrong MIME objects fail closed without leaking paths', async () => {
  for (const [request, data, error] of [
    [body, null, { message: 'PRIVATE_STORAGE' }],
    [body, new Blob([], { type: 'application/json' }), null],
    [body, new Blob(['<html/>'], { type: 'text/html' }), null],
    [body, new Blob([payload]), null],
    [body, new Blob([new Uint8Array(MAX_LESSON_BYTES + 1)], { type: 'application/json' }), null],
    [mediaBody, new Blob([new Uint8Array(MAX_MEDIA_BYTES + 1)], { type: 'image/webp' }), null],
    [mediaBody, new Blob([webp], { type: 'image/svg+xml' }), null],
    [body, { stream: () => null, size: 4, type: 'application/json' }, null],
  ]) {
    const f = fixture({ download: { data, error } }); await denied(await f.send(request), 403, 'lesson_unavailable');
    assert.equal(f.calls.length, 3);
  }
});

test('unexpected Auth/RPC/storage exceptions expose only fixed error with no-store', async () => {
  for (const key of ['authThrow', 'rpcThrow', 'storageThrow']) {
    const f = fixture({ [key]: true }); await denied(await f.send(), 500, 'operation_failed');
  }
});

test('two callers use distinct verified identities and fresh authorization results', async () => {
  const secondActor = '55555555-5555-4555-8555-555555555555';
  const f = fixture({ identity: jwt => ({ data: { user: { id: jwt === token ? actor : secondActor } }, error: null }),
    authorize: args => ({ data: args.p_actor === actor ? descriptor(args.p_resource) : null, error: null }) });
  assert.equal((await f.send()).status, 200);
  await denied(await f.send(mediaBody, { authorization: 'Bearer second.synthetic.jwt' }), 403, 'lesson_unavailable');
  assert.deepEqual(f.calls.filter(c => c[0] === 'auth'), [['auth', token], ['auth', 'second.synthetic.jwt']]);
  assert.deepEqual(f.calls.filter(c => c[0] === 'rpc').map(c => c[2].p_actor), [actor, secondActor]);
  assert.equal(f.calls.filter(c => c[0] === 'download').length, 1);
});

test('missing Origin does not bypass authentication or suppress successful private delivery', async () => {
  const f = fixture(); const request = f.request(); request.headers.delete('origin');
  const response = await f.handler(request);
  assert.equal(response.status, 200); safeHeaders(response);
  assert.equal(response.headers.get('access-control-allow-origin'), null);
  assert.equal(await response.text(), payload); assert.equal(f.calls.length, 3);
});

test('exact object-size limits and both opaque media-id boundary lengths are accepted', async () => {
  for (const [value, size, type] of [[body, MAX_LESSON_BYTES, 'application/json'],
    [{ ...mediaBody, mediaId: 'a' }, MAX_MEDIA_BYTES, 'image/webp'],
    [{ ...mediaBody, mediaId: 'a'.repeat(80) }, MAX_MEDIA_BYTES, 'image/webp']]) {
    const f = fixture({ download: { data: new Blob([new Uint8Array(size)], { type }), error: null } });
    const response = await f.send(value); assert.equal(response.status, 200); safeHeaders(response);
    assert.equal((await response.arrayBuffer()).byteLength, size);
  }
});

test('empty POST and unsupported MIME descriptors fail before private download', async () => {
  const f = fixture();
  const request = new Request('http://localhost/restricted-lesson', { method: 'POST', headers: {
    origin, authorization: `Bearer ${token}`, 'content-type': 'application/json',
  } });
  await denied(await f.handler(request), 400, 'invalid_request'); assert.equal(f.calls.length, 1);
  for (const content_type of ['image/png', 'application/octet-stream', 'image/webp; charset=utf-8']) {
    const image = fixture({ reply: { data: { ...descriptor('media'), content_type }, error: null } });
    await denied(await image.send(mediaBody), 403, 'lesson_unavailable'); assert.equal(image.calls.length, 2);
  }
});
