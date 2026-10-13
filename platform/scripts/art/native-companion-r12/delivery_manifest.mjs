// Record exact authored packages copied to the optional runtime delivery folder.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root = new URL('../../../', import.meta.url);
const delivery = new URL('apps/web/src/features/auth/journey/assets/earned-r12/', root);
const packages = {};
for (const name of ['wun', 'tumtum', 'mok', 'tao']) {
  const bytes = readFileSync(new URL(`${name}.glb`, delivery));
  const doc = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)));
  if (doc.images?.length || doc.animations?.length) throw Error(`Unexpected payload: ${name}`);
  packages[name] = { file: `${name}.glb`, bytes: bytes.length,
    sha256: createHash('sha256').update(bytes).digest('hex'),
    native: `art/native-companion-r12/${name}` };
}
writeFileSync(new URL('manifest.json', delivery), JSON.stringify({
  purpose: 'Optional canonical-completion display only; base-only guest login',
  sourceBranches: ['gpt/earned-forms-a2-revised', 'gpt/earned-accessories-a2@195f6312'],
  packages,
}, null, 2) + '\n');
