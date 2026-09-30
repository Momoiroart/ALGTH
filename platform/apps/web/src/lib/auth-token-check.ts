/**
 * Token checks the staff password page can cancel, and a sign-out that never waits on the network (C4, review of
 * 3c59802; Relief's 11:23 P3 #2).
 *
 * auth-js setSession checks the access token over the network (GET /auth/v1/user) before it saves the session and
 * announces SIGNED_IN, with no lock. When the staff page hands a probe's session to the app's client and that check
 * answers late, after Sign out or after another person signed in, auth-js would sign the staff account in again (and
 * overwrite the other person's session) before anything could take it back. So the page registers the handed-over
 * access token with a signal (cancelableTokenCheck), and the app's client sends every request through
 * withCancelableTokenChecks: a GET /auth/v1/user that carries that token is aborted as soon as the signal fires. auth-js
 * then reads the check as failed and neither saves nor announces anything.
 *
 * In the rare case where the check had already answered (see password.ts, handOver), the page takes the handover back
 * with signOut({scope: 'local'}) on the app's client. auth-js sends POST /auth/v1/logout first and removes the stored
 * session only after that answers, so a /logout that never answers would keep the session stored and announced. So the
 * page registers that token (signOutWithoutNetwork): its /logout on the app's client is refused at once, without the
 * network, and auth-js 2.117.2 removes the stored session and announces SIGNED_OUT anyway (it does so after any /logout
 * failure). The page ends that session on the server through the probe client, which holds the same session.
 *
 * Every other request passes unchanged.
 */
const checks = new Map<string, AbortSignal>();
const localSignOuts = new Map<string, number>();

/** Lets `signal` cancel the token check of `accessToken`. Returns the release (call it once the check is over). */
export function cancelableTokenCheck(accessToken: string, signal: AbortSignal): () => void {
  checks.set(accessToken, signal);
  return () => { if (checks.get(accessToken) === signal) checks.delete(accessToken); };
}

/** While registered, the app's client's POST /auth/v1/logout that carries `accessToken` is refused at once, so its
 * signOut clears the stored session without waiting on the network (see above). Returns the release. */
export function signOutWithoutNetwork(accessToken: string): () => void {
  localSignOuts.set(accessToken, (localSignOuts.get(accessToken) ?? 0) + 1);
  let released = false;
  return () => {
    if (released) return;
    released = true;
    const left = (localSignOuts.get(accessToken) ?? 1) - 1;
    if (left > 0) localSignOuts.set(accessToken, left); else localSignOuts.delete(accessToken);
  };
}

function requestUrl(input: RequestInfo | URL): string {
  return typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
}

/** An Auth request's method, path and Bearer token, or null when it is not one this module may stop. */
function authRequest(input: RequestInfo | URL, init: RequestInit | undefined): { method: string; path: string; token: string } | null {
  const request = typeof Request !== 'undefined' && input instanceof Request ? input : null;
  let path: string;
  try { path = new URL(requestUrl(input)).pathname; } catch { return null; }
  const authorization = new Headers(init?.headers ?? request?.headers).get('authorization') ?? '';
  if (!authorization.startsWith('Bearer ')) return null;
  return { method: (init?.method ?? request?.method ?? 'GET').toUpperCase(), path, token: authorization.slice(7) };
}

const cancelled = () => new DOMException('The token check was cancelled', 'AbortError');

/** `fetchImpl` for the app's client, with the registered token checks cancelable and the registered sign-outs local
 * (see above). */
export function withCancelableTokenChecks(fetchImpl: typeof fetch): typeof fetch {
  return (input, init) => {
    const auth = checks.size === 0 && localSignOuts.size === 0 ? null : authRequest(input, init);
    if (auth?.method === 'POST' && auth.path.endsWith('/auth/v1/logout') && localSignOuts.has(auth.token)) return Promise.reject(cancelled());
    const signal = auth?.method === 'GET' && auth.path.endsWith('/auth/v1/user') ? checks.get(auth.token) : undefined;
    if (!signal) return fetchImpl(input, init);
    if (signal.aborted) return Promise.reject(cancelled());
    return new Promise<Response>((resolve, reject) => {
      // The fetch gets the signal too (a real one stops the request); the page does not rely on it.
      const stop = () => { reject(cancelled()); };
      signal.addEventListener('abort', stop, { once: true });
      fetchImpl(input, { ...init, signal }).then(resolve, reject).finally(() => { signal.removeEventListener('abort', stop); });
    });
  };
}
