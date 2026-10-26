import * as nodeFs from 'node:fs';
import { dirname, isAbsolute, join, parse } from 'node:path';
import { columnNumber } from './column-reader.mjs';
import { FILE_ID } from './drive-version.mjs';

// R5: the Owner's private settings file and the read-only key it names (DATA_RULES rules 2, 8, 40f, 40k). Both live
// outside every git checkout and every synced folder, are read only by this process, and never print: every problem
// is a code with the place in the structure, never a value.
const SETTINGS_BYTES = 65_536;
const KEY_BYTES = 16_384;
const SOURCE_ID = /^[a-z0-9][a-z0-9-]{2,39}$/;
const FIELD = /^[A-Za-z][A-Za-z0-9_]{0,39}$/;
const PLAIN = /^[^\p{Cc}\p{Cf}]{1,200}$/u;
// Rule 2 and handbook: the Owner's secrets folder is the only allowed place (an allowlist, so no synced folder can slip in).
export const SECRETS_ROOT = 'D:\\algth-secrets';
const UNC = /^[\\/]{2}/;
// Rule 40l: TID (phone numbers) only with the Show-phone reveal, its audit and the PDPA check; none exist yet, so refuse it.
const REFUSED_HEADER = /^(?:\d+\s*\.\s*)?TID$/i;
const invalid = (at = null) => Object.assign(new Error('SETTINGS_INVALID'), { code: 'SETTINGS_INVALID', at });
const refused = () => Object.assign(new Error('PRIVATE_PATH'), { code: 'PRIVATE_PATH' });

/** Refuses a path that is relative, a network (UNC) path, whose real place (after every link and junction) is not inside
 * SECRETS_ROOT, or that is inside a git checkout (any folder up to the drive root holding .git); returns the real path. */
export function privatePath(path, { fs = nodeFs } = {}) {
  if (typeof path !== 'string' || !isAbsolute(path) || UNC.test(path)) throw refused();
  let real;
  try { real = fs.realpathSync.native(path); } catch { throw Object.assign(new Error('PRIVATE_MISSING'), { code: 'PRIVATE_MISSING' }); }
  // Whole folder names, any letter case: D:\algth-secrets-old is not inside D:\algth-secrets.
  if (UNC.test(real) || !real.replaceAll('/', '\\').toLowerCase().startsWith(`${SECRETS_ROOT.toLowerCase()}\\`)) throw refused();
  for (let folder = dirname(real); ; folder = dirname(folder)) {
    if (fs.existsSync(join(folder, '.git'))) throw refused();
    if (folder === parse(folder).root || dirname(folder) === folder) break;
  }
  return real;
}

function readPrivateJson(path, maxBytes, fs) {
  const real = privatePath(path, { fs });
  let text;
  try {
    if (fs.statSync(real).size > maxBytes) throw new Error();
    text = fs.readFileSync(real, 'utf8');
  } catch { throw Object.assign(new Error('PRIVATE_READ'), { code: 'PRIVATE_READ' }); }
  try { return JSON.parse(text); } catch { throw Object.assign(new Error('PRIVATE_JSON'), { code: 'PRIVATE_JSON' }); }
}

/** One source: the sheet, its tab and header row, and each approved column (letter, exact header, mirror field). */
function checkSource(source, at) {
  const has = (value, test) => value !== undefined && test(value);
  if (!source || typeof source !== 'object') throw invalid(at);
  if (!has(source.sourceId, v => SOURCE_ID.test(v))) throw invalid(`${at}.sourceId`);
  if (!has(source.fileId, v => FILE_ID.test(v))) throw invalid(`${at}.fileId`);
  if (!has(source.tab, v => typeof v === 'string' && PLAIN.test(v) && v.length <= 100)) throw invalid(`${at}.tab`);
  const headerRow = source.headerRow ?? 1;
  if (!Number.isSafeInteger(headerRow) || headerRow < 1 || headerRow > 20) throw invalid(`${at}.headerRow`);
  if (!Number.isSafeInteger(source.mappingVersion) || source.mappingVersion < 1) throw invalid(`${at}.mappingVersion`);
  if (!Number.isSafeInteger(source.maxRows) || source.maxRows < 1 || source.maxRows > 50_000) throw invalid(`${at}.maxRows`);
  if (!Array.isArray(source.columns) || !source.columns.length || source.columns.length > 40) throw invalid(`${at}.columns`);
  const letters = new Set(), fields = new Set(), headers = new Set();
  const columns = source.columns.map((column, index) => {
    const here = `${at}.columns[${index}]`;
    if (!column || !has(column.column, v => columnNumber(v) !== null) || letters.has(column.column)) throw invalid(`${here}.column`);
    if (!has(column.header, v => typeof v === 'string' && PLAIN.test(v.trim()) && v.length <= 200) || headers.has(column.header.trim()))
      throw invalid(`${here}.header`);
    if (REFUSED_HEADER.test(column.header.trim()))
      throw Object.assign(new Error('COLUMN_REFUSED'), { code: 'COLUMN_REFUSED', at: `${here}.header` });
    if (!has(column.field, v => FIELD.test(v)) || fields.has(column.field)) throw invalid(`${here}.field`);
    letters.add(column.column); headers.add(column.header.trim()); fields.add(column.field);
    return { column: column.column, header: column.header, field: column.field };
  });
  if (!fields.has(source.keyField)) throw invalid(`${at}.keyField`);
  return { sourceId: source.sourceId, fileId: source.fileId, tab: source.tab, headerRow, columns, keyField: source.keyField,
    mappingVersion: source.mappingVersion, maxRows: source.maxRows };
}

/** The settings file: { schemaVersion: 1, keyFile, sources: [...] } with one to five sources. */
export function loadPrivateSettings(path, { fs = nodeFs } = {}) {
  const data = readPrivateJson(path, SETTINGS_BYTES, fs);
  if (data?.schemaVersion !== 1) throw invalid('schemaVersion');
  if (typeof data.keyFile !== 'string' || !isAbsolute(data.keyFile)) throw invalid('keyFile');
  if (!Array.isArray(data.sources) || !data.sources.length || data.sources.length > 5) throw invalid('sources');
  const sources = data.sources.map((source, index) => checkSource(source, `sources[${index}]`));
  for (const key of ['sourceId', 'fileId']) {
    if (new Set(sources.map(source => source[key])).size !== sources.length) throw invalid(`sources.${key}`);
  }
  return { keyFile: data.keyFile, sources };
}

/** The service account key: only its email and private key are kept. */
export function loadServiceAccount(path, { fs = nodeFs } = {}) {
  const data = readPrivateJson(path, KEY_BYTES, fs);
  if (data?.type !== 'service_account' || typeof data.client_email !== 'string'
    || !/^[a-z0-9-]{1,63}@[a-z0-9-]{1,63}\.iam\.gserviceaccount\.com$/.test(data.client_email)
    || typeof data.private_key !== 'string' || !data.private_key.startsWith('-----BEGIN PRIVATE KEY-----'))
    throw Object.assign(new Error('KEY_INVALID'), { code: 'KEY_INVALID' });
  return { client_email: data.client_email, private_key: data.private_key };
}
