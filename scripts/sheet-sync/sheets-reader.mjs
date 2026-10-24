import { createHash } from 'node:crypto';

const headers = ['classCode', 'courseCode', 'roomCode', 'day', 'time'];
const maximumBody = 1024 * 1024;
const validationCodes = new Set(['AUTH_REJECTED', 'SOURCE_HEADERS', 'SOURCE_ROWS', 'SOURCE_CHANGED', 'SOURCE_SIZE', 'SOURCE_JSON', 'SOURCE_RANGE', 'SOURCE_REVISION']);
const ownFailures = new WeakSet();
const failure = (code, row = null, column = null) => {
  const error = Object.assign(new Error(code), { code, transient: !validationCodes.has(code), row, column });
  ownFailures.add(error);
  return error;
};

/** Synthetic protocol adapter only: transport and token provider are mandatory fakes.
 * Async iterable bodies are capped before buffering. Strings exist for small fake fixtures only; no default fetch exists. */
export function createSheetsReader({ sources, auth, transport } = {}) {
  if (!Array.isArray(sources) || !sources.length || sources.length > 5 ||
    typeof auth?.getToken !== 'function' || typeof transport !== 'function') throw failure('READER_CONFIG');
  const registry = new Map();
  const files = new Set();
  for (const source of sources) {
    if (!source || !/^synthetic-[a-z0-9-]{1,40}$/.test(source.sourceId) ||
      !/^SYNTHETIC_[A-Z0-9_]{1,100}$/.test(source.fileId) || registry.has(source.sourceId) || files.has(source.fileId) ||
      JSON.stringify(source.headers) !== JSON.stringify(headers)) throw failure('READER_CONFIG');
    files.add(source.fileId);
    registry.set(source.sourceId, { fileId: source.fileId, revision: 0, hash: null, busy: false });
  }
  async function readSource(sourceId, { signal } = {}) {
    const entry = registry.get(sourceId);
    if (!entry) throw failure('SOURCE_UNKNOWN');
    if (entry.busy) throw failure('READ_BUSY');
    entry.busy = true;
    const checkAbort = () => { if (signal?.aborted) throw failure('READ_ABORTED'); };
    const wait = async promise => {
      if (!signal) return promise;
      let stop;
      try {
        return await Promise.race([promise, new Promise((_, reject) => {
          stop = () => reject(failure('READ_ABORTED'));
          signal.addEventListener('abort', stop, { once: true });
          if (signal.aborted) stop();
        })]);
      } finally { if (stop) signal.removeEventListener('abort', stop); }
    };
    try {
      checkAbort();
      const token = await wait(auth.getToken({ signal }));
      checkAbort();
      const url = `https://sheets.googleapis.com/v4/spreadsheets/${entry.fileId}/values/${encodeURIComponent("'SyntheticMirror'!A:E")}?majorDimension=ROWS&valueRenderOption=FORMATTED_VALUE`;
      async function read() {
        checkAbort();
        const response = await wait(transport({ url, method: 'GET', headers: { Authorization: `Bearer ${token}` },
          signal, maxBytes: maximumBody, redirect: 'error' }));
        checkAbort();
        if (response?.status === 429) throw failure('QUOTA');
        if (response?.status === 401) { auth.invalidate?.(); throw failure('ACCESS_REVOKED'); }
        if (response?.status === 403) throw failure('ACCESS_REVOKED');
        if (response?.status !== 200) throw failure('SOURCE_UNAVAILABLE');
        let body = response.body;
        if (body?.[Symbol.asyncIterator]) {
          const chunks = [];
          let size = 0;
          const iterator = body[Symbol.asyncIterator]();
          let finished = false;
          try {
            while (true) {
              const next = await wait(iterator.next());
              checkAbort();
              if (next.done) { finished = true; break; }
              if (typeof next.value !== 'string' && !(next.value instanceof Uint8Array)) throw failure('SOURCE_SIZE');
              size += typeof next.value === 'string' ? Buffer.byteLength(next.value, 'utf8') : next.value.byteLength;
              if (size > maximumBody) throw failure('SOURCE_SIZE');
              if (next.value.length) chunks.push(Buffer.from(next.value));
            }
            body = Buffer.concat(chunks, size).toString('utf8');
          } finally {
            // A broken producer must not hang cancellation or retain an open stream.
            if (!finished) { try { Promise.resolve(iterator.return?.()).catch(() => {}); } catch {} }
          }
        }
        if (typeof body !== 'string' || Buffer.byteLength(body, 'utf8') > maximumBody) throw failure('SOURCE_SIZE');
        let data;
        try { data = JSON.parse(body); } catch { throw failure('SOURCE_JSON'); }
        const range = /^(?:'SyntheticMirror'|SyntheticMirror)!A1:E([1-9]\d{0,3})$/.exec(data?.range);
        if (!range || Number(range[1]) > 1001) throw failure('SOURCE_RANGE');
        const values = data?.values;
        if (data?.majorDimension !== 'ROWS' || !Array.isArray(values) || values.length < 1) throw failure('SOURCE_HEADERS');
        if (values.length > 1001 || values.length > Number(range[1])) throw failure('SOURCE_ROWS');
        if (!Array.isArray(values[0])) throw failure('SOURCE_HEADERS', 1, 1);
        for (let column = 0; column < headers.length; column++) {
          if (values[0][column] !== headers[column]) throw failure('SOURCE_HEADERS', 1, column + 1);
        }
        if (values[0].length !== headers.length) throw failure('SOURCE_HEADERS', 1);
        const keys = new Set();
        const checks = [/^SYN-CLASS-\d{3}$/, /^SYN-COURSE-\d{3}$/, /^SYN-ROOM-\d{3}$/, /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)$/, /^([01]\d|2[0-3]):[0-5]\d$/];
        const rows = values.slice(1).map((cells, index) => {
          const row = index + 2;
          if (!Array.isArray(cells)) throw failure('SOURCE_ROWS', row, 1);
          for (let column = 0; column < headers.length; column++) {
            if (typeof cells[column] !== 'string' || !checks[column].test(cells[column])) throw failure('SOURCE_ROWS', row, column + 1);
          }
          if (cells.length !== headers.length) throw failure('SOURCE_ROWS', row);
          if (keys.has(cells[0])) throw failure('SOURCE_ROWS', row, 1);
          keys.add(cells[0]);
          return Object.fromEntries(headers.map((header, index) => [header, cells[index]]));
        });
        return rows.sort((a, b) => a.classCode.localeCompare(b.classCode));
      }
      const first = await read();
      const rows = await read();
      // Re-read detects observed changes, but cannot prove an atomic Google snapshot.
      if (JSON.stringify(first) !== JSON.stringify(rows)) throw failure('SOURCE_CHANGED');
      checkAbort();
      const hash = createHash('sha256').update(JSON.stringify(rows)).digest('hex');
      if (hash !== entry.hash) {
        if (!Number.isSafeInteger(entry.revision + 1)) throw failure('SOURCE_REVISION');
        entry.revision++;
        entry.hash = hash;
      }
      return { requestedSourceId: sourceId, fileId: entry.fileId, schemaVersion: 1, sourceId: 'synthetic-local-only', revision: entry.revision, complete: true, rows };
    } catch (error) {
      if (ownFailures.has(error)) throw error;
      const allowed = new Set(['READ_ABORTED', 'QUOTA', 'ACCESS_REVOKED', 'SOURCE_UNAVAILABLE', 'SOURCE_SIZE',
        'SOURCE_RANGE', 'SOURCE_JSON', 'SOURCE_HEADERS', 'SOURCE_ROWS', 'SOURCE_CHANGED', 'SOURCE_REVISION']);
      let code = 'SOURCE_UNAVAILABLE';
      try {
        const candidate = error?.code;
        if (allowed.has(candidate)) code = candidate;
        else if (candidate === 'AUTH_REVOKED') code = 'ACCESS_REVOKED';
        else if (candidate === 'AUTH_REJECTED') code = 'AUTH_REJECTED';
        else if (candidate === 'AUTH_QUOTA') code = 'QUOTA';
      } catch {}
      const mapped = failure(code);
      throw mapped;
    } finally { entry.busy = false; }
  }
  return { readSource };
}
