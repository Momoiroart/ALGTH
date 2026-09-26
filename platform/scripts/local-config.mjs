// Never pass native JSON/URL parser errors to the console: they can contain
// snippets of the CLI response, which includes private local credentials.
export function parseLocalStatus(stdout) {
  try {
    const value = JSON.parse(stdout);
    if (!value || typeof value !== "object" || Array.isArray(value))
      throw new Error();
    return value;
  } catch {
    throw new Error(
      "Unexpected local Supabase status format. No response contents were logged.",
    );
  }
}

export function safeLocalUrl(value) {
  try {
    if (typeof value !== "string") throw new Error();
    const url = new URL(value);
    if (
      !["http:", "https:"].includes(url.protocol) ||
      !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      url.pathname !== "/"
    )
      throw new Error();
    return url.origin;
  } catch {
    throw new Error("Refusing an invalid or nonlocal Supabase URL.");
  }
}

export function assertLoopbackPorts(ports) {
  for (const bindings of Object.values(ports ?? {})) {
    if (bindings === null) continue; // Exposed internally, not published.
    if (!Array.isArray(bindings) || bindings.some(binding =>
      !binding || !['127.0.0.1', '::1'].includes(binding.HostIp))) {
      throw new Error('Nonlocal Docker port binding. Run pnpm db:stop, then pnpm db:start.');
    }
  }
}
