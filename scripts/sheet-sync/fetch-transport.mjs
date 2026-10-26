// Each Google host serves one API here: Sheets values, the token exchange, and Drive file metadata (the revision, D3).
const HOSTS = new Map([['sheets.googleapis.com', '/v4/spreadsheets/'], ['oauth2.googleapis.com', '/token'],
  ['www.googleapis.com', '/drive/v3/files/']]);
const TOKEN_BYTES = 16_384;
const failure = code => Object.assign(new Error(code), { code });

/** HTTP for the Sheets reader, the Drive version read and the token exchange: https to the three Google hosts only,
 * each on its own path, no redirects, a timeout, and the byte cap enforced while streaming, before the body is
 * buffered (SHEETS_PULL_REHEARSAL). Returns { status, body } with the body as UTF-8 text. Error codes only; no URL,
 * header or body text leaves here. */
export function createFetchTransport({ fetch = globalThis.fetch, timeoutMs = 10_000 } = {}) {
  if (typeof fetch !== 'function' || !Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 60_000) throw failure('TRANSPORT_CONFIG');
  return async function request(url, { method = 'GET', headers, body, signal, maxBytes } = {}) {
    let target;
    try { target = new URL(url); } catch { throw failure('TRANSPORT_URL'); }
    const path = HOSTS.get(target.hostname);
    if (target.protocol !== 'https:' || !path || target.port || target.username || target.password
      || !(path.endsWith('/') ? target.pathname.startsWith(path) : target.pathname === path)) throw failure('TRANSPORT_URL');
    if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) throw failure('TRANSPORT_CONFIG');
    const timeout = AbortSignal.timeout(timeoutMs);
    const stop = signal ? AbortSignal.any([signal, timeout]) : timeout;
    const lost = () => failure(signal?.aborted ? 'READ_ABORTED' : 'SOURCE_UNAVAILABLE');
    let response;
    // The caller's redirect setting is ignored: a redirect is always an error.
    try { response = await fetch(target, { method, headers, body, signal: stop, redirect: 'error' }); } catch { throw lost(); }
    const stream = response.body?.getReader();
    const chunks = [];
    let size = 0;
    // A stop cancels the body itself, so a stalled stream cannot outlive the timeout; a cut-off body is never returned.
    const cancel = () => { stream?.cancel().catch(() => {}); };
    stop.addEventListener('abort', cancel, { once: true });
    try {
      if (Number(response.headers?.get('content-length')) > maxBytes) throw failure('SOURCE_SIZE');
      while (stream) {
        const { done, value } = await stream.read();
        if (stop.aborted) throw lost();
        if (done) break;
        size += value.byteLength;
        if (size > maxBytes) throw failure('SOURCE_SIZE');
        chunks.push(value);
      }
    } catch (error) {
      cancel();
      throw error?.code === 'SOURCE_SIZE' ? error : lost();
    } finally { stop.removeEventListener('abort', cancel); }
    let text;
    try { text = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks, size)); } catch { throw failure('SOURCE_JSON'); }
    return { status: response.status, body: text };
  };
}

/** The reader calls transport({ url, ...init }) with its own maxBytes. */
export const readerTransport = request => ({ url, ...init }) => request(url, init);
/** The token exchange calls transport(url, init); a token response is small, so it gets its own cap. */
export const authTransport = request => (url, init) => request(url, { ...init, maxBytes: TOKEN_BYTES });
