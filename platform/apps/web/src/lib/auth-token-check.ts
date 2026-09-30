/**
 * Token checks the staff password page can cancel (C4, review of 3c59802).
 *
 * auth-js setSession checks the access token over the network (GET /auth/v1/user) before it saves the session and
 * announces SIGNED_IN, with no lock. When the staff page hands a probe's session to the app's client and that check
 * answers late, after Sign out or after another person signed in, auth-js would sign the staff account in again (and
 * overwrite the other person's session) before anything could take it back. So the page registers the handed-over
 * access token with a signal (cancelableTokenCheck), and the app's client sends every request through
 * withCancelableTokenChecks: a GET /auth/v1/user that carries that token is aborted as soon as the signal fires. auth-js
 * then reads the check as failed and neither saves nor announces anything. Every other request passes unchanged.
 */
const checks = new Map<string, AbortSignal>();

/** Lets `signal` cancel the token check of `accessToken`. Returns the release (call it once the check is over). */
export function cancelableTokenCheck(accessToken: string, signal: AbortSignal): () => void {
  checks.set(accessToken, signal);
  return () => { if (checks.get(accessToken) === signal) checks.delete(accessToken); };
}

function requestUrl(input: RequestInfo | URL): string {
  return typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
}

/** The signal registered for this request, if it is a GET /auth/v1/user with a registered access token. */
function signalFor(input: RequestInfo | URL, init: RequestInit | undefined): AbortSignal | undefined {
  if (checks.size === 0) return undefined;
  const request = typeof Request !== 'undefined' && input instanceof Request ? input : null;
  if ((init?.method ?? request?.method ?? 'GET').toUpperCase() !== 'GET') return undefined;
  let path: string;
  try { path = new URL(requestUrl(input)).pathname; } catch { return undefined; }
  if (!path.endsWith('/auth/v1/user')) return undefined;
  const authorization = new Headers(init?.headers ?? request?.headers).get('authorization') ?? '';
  return authorization.startsWith('Bearer ') ? checks.get(authorization.slice(7)) : undefined;
}

const cancelled = () => new DOMException('The token check was cancelled', 'AbortError');

/** `fetchImpl` for the app's client, with the registered token checks cancelable (see above). */
export function withCancelableTokenChecks(fetchImpl: typeof fetch): typeof fetch {
  return (input, init) => {
    const signal = signalFor(input, init);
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
