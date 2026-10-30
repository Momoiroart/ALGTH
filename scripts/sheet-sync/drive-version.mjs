// R3 (D3, Owner 26 Oct: "Drive file version"): the revision of a real sheet is its Drive file version, which only grows
// and survives a restart, so the mirror's high-water rule (SOURCE_ROLLBACK, SOURCE_VERSION_COLLISION) holds across runs.
export const DRIVE_METADATA_SCOPE = 'https://www.googleapis.com/auth/drive.metadata.readonly';
export const SHEETS_READONLY_SCOPE = 'https://www.googleapis.com/auth/spreadsheets.readonly';
export const FILE_ID = /^[A-Za-z0-9_-]{20,100}$/;
const SHEET_TYPE = 'application/vnd.google-apps.spreadsheet';
const METADATA_BYTES = 4096;
const VALIDATION = new Set(['AUTH_REJECTED', 'SOURCE_HEADERS', 'SOURCE_ROWS', 'SOURCE_CHANGED', 'SOURCE_SIZE', 'SOURCE_JSON',
  'SOURCE_RANGE', 'SOURCE_REVISION', 'SOURCE_NOT_SHEET', 'SOURCE_TRASHED', 'SOURCE_MISSING']);
const OWN = new WeakSet();

/** A reader failure: a code, whether a later retry may help, and the one-based sheet row and column it names. */
export function failure(code, row = null, column = null) {
  const error = Object.assign(new Error(code), { code, transient: !VALIDATION.has(code), row, column });
  OWN.add(error);
  return error;
}

/** Any error as a reader failure with a known code; the original message never travels on. */
export function asFailure(error) {
  if (OWN.has(error)) return error;
  const mapped = { AUTH_REVOKED: 'ACCESS_REVOKED', AUTH_QUOTA: 'QUOTA', AUTH_REJECTED: 'AUTH_REJECTED', AUTH_ABORTED: 'READ_ABORTED',
    READ_ABORTED: 'READ_ABORTED', SOURCE_SIZE: 'SOURCE_SIZE', SOURCE_JSON: 'SOURCE_JSON' }[error?.code];
  return failure(mapped ?? 'SOURCE_UNAVAILABLE');
}

/** One GET through the reader transport, as parsed JSON. 401 drops the cached token. */
export async function getJson({ transport, auth, token, url, maxBytes, signal }) {
  if (signal?.aborted) throw failure('READ_ABORTED');
  const response = await transport({ url, method: 'GET', headers: { Authorization: `Bearer ${token}` }, signal, maxBytes, redirect: 'error' });
  if (signal?.aborted) throw failure('READ_ABORTED');
  if (response?.status === 400) throw failure('SOURCE_RANGE'); // a bad tab or range name: retrying cannot help
  if (response?.status === 401) { auth.invalidate?.(); throw failure('ACCESS_REVOKED'); }
  if (response?.status === 403) throw failure('ACCESS_REVOKED');
  if (response?.status === 404) throw failure('SOURCE_MISSING');
  if (response?.status === 429) throw failure('QUOTA');
  if (response?.status !== 200 || typeof response.body !== 'string') throw failure('SOURCE_UNAVAILABLE');
  try { return JSON.parse(response.body); } catch { throw failure('SOURCE_JSON'); }
}

/** The Drive version of one spreadsheet file. Only version, type and trashed are asked for, never the name. */
export async function readDriveVersion({ transport, auth, token, fileId, signal }) {
  if (!FILE_ID.test(fileId ?? '')) throw failure('SOURCE_UNKNOWN');
  const url = `https://www.googleapis.com/drive/v3/files/${fileId}?fields=version%2CmimeType%2Ctrashed&supportsAllDrives=true`;
  const data = await getJson({ transport, auth, token, url, maxBytes: METADATA_BYTES, signal });
  if (data?.mimeType !== SHEET_TYPE) throw failure('SOURCE_NOT_SHEET');
  if (data.trashed !== false) throw failure('SOURCE_TRASHED');
  const version = /^[1-9]\d{0,14}$/.test(data.version ?? '') ? Number(data.version) : NaN;
  if (!Number.isSafeInteger(version)) throw failure('SOURCE_REVISION');
  return version;
}
