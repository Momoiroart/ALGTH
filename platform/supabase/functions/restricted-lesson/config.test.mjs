// Focused local registration/auth regression. Synthetic requests only; no server, DB or network.
// node --test platform/supabase/functions/restricted-lesson/config.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRestrictedLessonHandler } from '../_shared/restricted-lesson.mjs';

const origin = 'http://127.0.0.1:5176';
const actor = '11111111-1111-4111-8111-111111111111';
const lesson = { resource: 'lesson', classId: '22222222-2222-4222-8222-222222222222',
  lessonId: '33333333-3333-4333-8333-333333333333',
  courseVersionId: '44444444-4444-4444-8444-444444444444' };

// This deliberately checks only the new section, not unrelated Supabase settings.
// Config parsing/actual gateway behavior remains Relief's local runtime gate.
test('restricted-lesson explicitly uses handler JWT verification in config.toml', () => {
  const config = readFileSync(new URL('../../config.toml', import.meta.url), 'utf8');
  const sections = [...config.matchAll(/^\[functions\.restricted-lesson\][ \t]*(?:#[^\r\n]*)?\r?$/gm)];
  assert.equal(sections.length, 1, 'register exactly one restricted-lesson section');
  const tail = config.slice(sections[0].index + sections[0][0].length);
  const section = tail.split(/^\s*\[/m, 1)[0];
  const settings = section.split(/\r?\n/).map(line => line.replace(/#.*$/, '').trim()).filter(Boolean);
  assert.deepEqual(settings, ['verify_jwt = false'], 'only this handler verifies its bearer via Auth.getUser');
});

function fixture(identity) {
  const calls = [];
  const handler = createRestrictedLessonHandler({
    auth: { getUser: async token => { calls.push(['auth', token]); return identity; } },
    rpc: async () => { calls.push(['rpc']); return { data: null, error: { message: 'synthetic denial' } }; },
    storage: { from: () => { calls.push(['storage']); throw new Error('must not reach storage'); } },
  }, { origins: origin });
  const request = (resource, authorization) => new Request('http://localhost/functions/v1/restricted-lesson', {
    method: 'POST', headers: { origin, 'content-type': 'application/json',
      ...(authorization ? { authorization } : {}) },
    body: JSON.stringify(resource === 'media' ? { ...lesson, resource, mediaId: 'synthetic-image' } : lesson),
  });
  return { calls, handler, request };
}

for (const resource of ['lesson', 'media']) {
  test(`${resource}: missing or rejected bearer cannot reach entitlement or private storage`, async () => {
    const f = fixture({ data: { user: null }, error: { message: 'synthetic invalid token' } });
    for (const authorization of [undefined, 'Bearer synthetic.invalid.token']) {
      const response = await f.handler(f.request(resource, authorization));
      assert.equal(response.status, 401);
      assert.deepEqual(await response.json(), { error: 'authentication_required' });
      assert.equal(response.headers.get('cache-control'), 'no-store');
    }
    assert.deepEqual(f.calls, [['auth', 'synthetic.invalid.token']]);
  });

  test(`${resource}: a verified user still needs fresh entitlement before private storage`, async () => {
    const f = fixture({ data: { user: { id: actor } }, error: null });
    const response = await f.handler(f.request(resource, 'Bearer synthetic.valid.token'));
    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), { error: 'lesson_unavailable' });
    assert.deepEqual(f.calls, [['auth', 'synthetic.valid.token'], ['rpc']]);
  });
}
