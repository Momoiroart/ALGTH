import { DRIVE_METADATA_SCOPE, SHEETS_READONLY_SCOPE } from './drive-version.mjs';

// R4 (D4, Owner 26 Oct: "Official library"): the token comes from Google's google-auth-library JWT client with the two
// read-only scopes. Same contract as the synthetic model (google-auth.mjs): getToken({ signal }) and invalidate(), and
// codes only; no library message, key or token text is passed on.
const failure = code => Object.assign(new Error(code), { code });
export const READ_SCOPES = [SHEETS_READONLY_SCOPE, DRIVE_METADATA_SCOPE];

function codeFor(error) {
  const status = Number(error?.response?.status ?? error?.status);
  if (status === 400) return 'AUTH_REJECTED';
  if (status === 401 || status === 403) return 'AUTH_REVOKED';
  if (status === 429) return 'AUTH_QUOTA';
  if (status >= 500 && status <= 599) return 'AUTH_TRANSIENT';
  return 'AUTH_UNAVAILABLE';
}

/** JWT is injectable for tests; by default the library is loaded on first use, so the tests never need it. */
export function createOfficialAuth({ credentials, JWT, scopes = READ_SCOPES, timeoutMs = 15_000 } = {}) {
  if (typeof credentials?.client_email !== 'string' || typeof credentials?.private_key !== 'string'
    || (JWT !== undefined && typeof JWT !== 'function') || !Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 60_000)
    throw failure('AUTH_CONFIG');
  let client = null;
  async function open() {
    const Client = JWT ?? (await import('google-auth-library')).JWT;
    client ??= new Client({ email: credentials.client_email, key: credentials.private_key, scopes });
    return client;
  }
  async function getToken({ signal } = {}) {
    if (signal?.aborted) throw failure('AUTH_ABORTED');
    let stop, timer;
    try {
      const jwt = await open();
      // shortcut: the library call cannot be cancelled, so a stop or timeout only stops waiting; its answer is dropped.
      const answer = await Promise.race([jwt.getAccessToken(), new Promise((_, reject) => {
        timer = setTimeout(() => reject(failure('AUTH_TIMEOUT')), timeoutMs);
        stop = () => reject(failure('AUTH_ABORTED'));
        if (signal?.aborted) stop(); // a stop while the client was loading
        else signal?.addEventListener('abort', stop, { once: true });
      })]);
      if (typeof answer?.token !== 'string' || !answer.token) throw failure('AUTH_RESPONSE');
      return answer.token;
    } catch (error) {
      if (['AUTH_TIMEOUT', 'AUTH_ABORTED', 'AUTH_RESPONSE'].includes(error?.code) && error.message === error.code) throw error;
      throw failure(codeFor(error));
    } finally {
      clearTimeout(timer);
      if (stop) signal?.removeEventListener('abort', stop);
    }
  }
  // The next getToken asks Google for a new token instead of reusing the cached one.
  const invalidate = () => { if (client) client.credentials = {}; };
  return { getToken, invalidate };
}
