import test from 'node:test';
import assert from 'node:assert/strict';
import { loadPrivateSettings, loadServiceAccount, privatePath } from './private-settings.mjs';

// The allowed folder name only; these fake files never exist on disk.
const SETTINGS = 'D:\\algth-secrets\\synthetic-settings.json';
const KEY = 'D:\\algth-secrets\\synthetic-key.json';
const source = (more = {}) => ({ sourceId: 'synthetic-real', fileId: 'SYNTHETIC_FILE_ID_0000000001', tab: 'Synthetic', mappingVersion: 1, maxRows: 100,
  keyField: 'classCode', columns: [{ column: 'B', header: 'Synthetic Code', field: 'classCode' }, { column: 'D', header: 'Synthetic Room', field: 'roomCode' }], ...more });
/** A fake file system: files by path, links (path to real place), and the folders that hold a .git entry. */
function fakeFs(files, { git = [], links = {} } = {}) {
  return {
    realpathSync: { native: path => { if (path in links) return links[path]; if (!(path in files)) throw new Error('missing'); return path; } },
    existsSync: path => git.some(folder => path === `${folder}\\.git`),
    statSync: path => ({ size: Buffer.byteLength(files[path]) }),
    readFileSync: path => files[path],
  };
}
const code = (expected, at) => error => error.code === expected && error.message === expected && (at === undefined || error.at === at);
const load = (data, options) => loadPrivateSettings(SETTINGS, { fs: fakeFs({ [SETTINGS]: JSON.stringify(data) }, options) });

test('a valid file gives the key path and each source with header row 1 by default', () => {
  const settings = load({ schemaVersion: 1, keyFile: KEY, sources: [source()] });
  assert.equal(settings.keyFile, KEY);
  assert.deepEqual(settings.sources, [{ ...source(), headerRow: 1 }]);
});

test('only a real place inside D:\\algth-secrets is allowed: relative, network, linked-out, look-alike and checked-in paths are refused', () => {
  const outside = ['D:\\repo\\inside\\s.json', 'C:\\Users\\x\\Downloads\\s.json', 'C:\\Users\\x\\OneDrive - School\\s.json', 'D:\\algth-secrets-old\\s.json',
    'D:\\algth-secretsX.json', '\\\\server\\share\\algth-secrets\\s.json', '//server/share/s.json', 'D:\\algth-secrets\\repo\\s.json'];
  const fs = fakeFs({ [SETTINGS]: '{}', 'd:\\ALGTH-SECRETS\\upper.json': '{}', ...Object.fromEntries(outside.map(path => [path, '{}'])) }, {
    git: ['D:\\repo', 'D:\\algth-secrets\\repo'],
    // A junction inside the folder that leads to a synced folder or a network share.
    links: { 'D:\\algth-secrets\\to-onedrive.json': 'C:\\Users\\x\\OneDrive\\s.json', 'D:\\algth-secrets\\to-share.json': '\\\\server\\share\\s.json' } });
  assert.throws(() => privatePath('sheet-settings.json', { fs }), code('PRIVATE_PATH'));
  assert.throws(() => privatePath('D:\\algth-secrets\\nowhere.json', { fs }), code('PRIVATE_MISSING'));
  for (const path of [...outside, 'D:\\algth-secrets\\to-onedrive.json', 'D:\\algth-secrets\\to-share.json'])
    assert.throws(() => privatePath(path, { fs }), code('PRIVATE_PATH'), path);
  assert.equal(privatePath(SETTINGS, { fs }), SETTINGS);
  assert.equal(privatePath('d:\\ALGTH-SECRETS\\upper.json', { fs }), 'd:\\ALGTH-SECRETS\\upper.json');
});

test('a large or broken file is refused without showing its contents', () => {
  assert.throws(() => loadPrivateSettings(SETTINGS, { fs: fakeFs({ [SETTINGS]: ' '.repeat(65_537) }) }), code('PRIVATE_READ'));
  assert.throws(() => loadPrivateSettings(SETTINGS, { fs: fakeFs({ [SETTINGS]: '{secret' }) }), error => code('PRIVATE_JSON')(error) && !error.message.includes('secret'));
});

test('each wrong setting names its place, never its value', () => {
  const base = { schemaVersion: 1, keyFile: KEY };
  const cases = [
    [{ ...base, schemaVersion: 2, sources: [source()] }, 'schemaVersion'],
    [{ ...base, keyFile: 'key.json', sources: [source()] }, 'keyFile'],
    [{ ...base, sources: [] }, 'sources'],
    [{ ...base, sources: [source({ sourceId: 'Bad_Id' })] }, 'sources[0].sourceId'],
    [{ ...base, sources: [source({ fileId: 'https://docs.google.com/x' })] }, 'sources[0].fileId'],
    [{ ...base, sources: [source({ tab: 'tab\u0000' })] }, 'sources[0].tab'],
    [{ ...base, sources: [source({ headerRow: 0 })] }, 'sources[0].headerRow'],
    [{ ...base, sources: [source({ maxRows: 50_001 })] }, 'sources[0].maxRows'],
    [{ ...base, sources: [source({ mappingVersion: 0 })] }, 'sources[0].mappingVersion'],
    [{ ...base, sources: [source({ keyField: 'roomName' })] }, 'sources[0].keyField'],
    [{ ...base, sources: [source({ columns: [{ column: 'b', header: 'H', field: 'classCode' }] })] }, 'sources[0].columns[0].column'],
    [{ ...base, sources: [source({ columns: [{ column: 'B', header: 'H', field: 'classCode' }, { column: 'B', header: 'I', field: 'x' }] })] }, 'sources[0].columns[1].column'],
    [{ ...base, sources: [source({ columns: [{ column: 'B', header: 'H', field: 'classCode' }, { column: 'C', header: ' H ', field: 'x' }] })] }, 'sources[0].columns[1].header'],
    [{ ...base, sources: [source({ columns: [{ column: 'B', header: 'H', field: 'class-code' }] })] }, 'sources[0].columns[0].field'],
    [{ ...base, sources: [source(), source({ sourceId: 'synthetic-two' })] }, 'sources.fileId'],
  ];
  for (const [data, at] of cases) assert.throws(() => load(data), code('SETTINGS_INVALID', at), at);
});

test('a TID column is refused, with or without its number, until the rule 40l reveal exists', () => {
  for (const header of ['TID', ' tid ', '43. TID', '43.TID']) {
    const columns = [...source().columns, { column: 'K', header, field: 'contact' }];
    assert.throws(() => load({ schemaVersion: 1, keyFile: KEY, sources: [source({ columns })] }), code('COLUMN_REFUSED', 'sources[0].columns[2].header'), header);
  }
  const columns = [...source().columns, { column: 'K', header: 'TID Notes', field: 'notes' }];
  assert.equal(load({ schemaVersion: 1, keyFile: KEY, sources: [source({ columns })] }).sources[0].columns.length, 3);
});

test('the key file keeps only the service account email and private key', () => {
  const key = { type: 'service_account', client_email: 'reader@synthetic-project.iam.gserviceaccount.com', private_key: '-----BEGIN PRIVATE KEY-----\nsynthetic', private_key_id: 'drop' };
  assert.deepEqual(loadServiceAccount(KEY, { fs: fakeFs({ [KEY]: JSON.stringify(key) }) }), { client_email: key.client_email, private_key: key.private_key });
  for (const bad of [{ ...key, type: 'authorized_user' }, { ...key, client_email: 'person@gmail.com' }, { ...key, private_key: 'x' }])
    assert.throws(() => loadServiceAccount(KEY, { fs: fakeFs({ [KEY]: JSON.stringify(bad) }) }), code('KEY_INVALID'));
});
