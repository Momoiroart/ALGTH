import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { MODEL_FILES } from '../../../apps/web/src/features/auth/journey/models.ts';

const runtime = new URL('../../../apps/web/src/features/auth/journey/assets/', import.meta.url);
const cutouts = new URL('../../../packages/lantern-art/assets/revised-stills/', import.meta.url);
const plates = new URL('signin-islands/', runtime);
const manifest = dir => JSON.parse(readFileSync(new URL('manifest.json', dir), 'utf8')).assets;
const sha = (file, dir) => createHash('sha256').update(readFileSync(new URL(file, dir))).digest('hex');

it.each(['wun', 'tumtum', 'tao', 'mok'])('%s fallback art is pinned to the live model and delivered bytes', friend => {
  const source = MODEL_FILES[friend];
  const hash = sha(source, runtime);
  const file = `${friend}.webp`;
  expect(manifest(cutouts).find(row => row.file === file)).toMatchObject({ source, sourceSha256: hash, sha256: sha(file, cutouts) });
  const plate = manifest(plates).find(row => row.friend === friend);
  expect(plate.sha256).toBe(sha(file, plates));
  expect(plate.capturedAssets).toContainEqual(expect.objectContaining({ file: source, sha256: hash }));
});
