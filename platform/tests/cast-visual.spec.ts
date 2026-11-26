import { test, expect } from '@playwright/test';

test('verifies redesigned Tumtum and Mok are served and parseable over HTTP', async ({ request }) => {
  const [tumRes, mokRes] = await Promise.all([
    request.get('/src/features/auth/journey/assets/characters-r2/tumtum-redesign.glb'),
    request.get('/src/features/auth/journey/assets/characters-r2/mok-redesign.glb'),
  ]);

  expect(tumRes.status()).toBe(200);
  expect(mokRes.status()).toBe(200);

  const tumBuf = await tumRes.body();
  const mokBuf = await mokRes.body();

  expect(tumBuf.toString('ascii', 0, 4)).toBe('glTF');
  expect(mokBuf.toString('ascii', 0, 4)).toBe('glTF');
  expect(tumBuf.readUInt32LE(8)).toBe(tumBuf.length);
  expect(mokBuf.readUInt32LE(8)).toBe(mokBuf.length);
});
