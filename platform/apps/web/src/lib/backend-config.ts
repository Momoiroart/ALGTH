export interface BackendConfig {
  url: string;
  publicKey: string;
}

export type PlatformHealth = {
  service: "algorithmics-thailand";
  status: "ok";
  phase: 0;
};

export function isLoopbackUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      ["http:", "https:"].includes(url.protocol) &&
      ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      url.pathname === "/"
    );
  } catch {
    return false;
  }
}

export function isBackendUrl(value: string): boolean {
  if (isLoopbackUrl(value)) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && /^[a-z0-9-]+\.supabase\.co$/.test(url.hostname)
      && !url.port && !url.username && !url.password && !url.search && !url.hash
      && url.pathname === "/";
  } catch {
    return false;
  }
}

export function isPublicKey(value: string): boolean {
  if (/^sb_publishable_[A-Za-z0-9_-]{16,}$/.test(value)) return true;
  try {
    const parts = value.split(".");
    if (parts.length !== 3 || !parts.every(Boolean)) return false;
    const payload = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload)).role === "anon";
  } catch {
    return false;
  }
}

export function readBackendConfig(
  env: Record<string, unknown>,
): BackendConfig | null {
  const url =
    typeof env.VITE_SUPABASE_URL === "string"
      ? env.VITE_SUPABASE_URL.trim()
      : "";
  const publicKey =
    typeof env.VITE_SUPABASE_PUBLISHABLE_KEY === "string"
      ? env.VITE_SUPABASE_PUBLISHABLE_KEY.trim()
      : "";
  return isBackendUrl(url) && isPublicKey(publicKey)
    ? { url, publicKey }
    : null;
}

export function assertSafeBrowserEnv(env: Record<string, unknown>): void {
  const allowed = new Set([
    "VITE_SUPABASE_URL",
    "VITE_SUPABASE_PUBLISHABLE_KEY",
    "VITE_DEVBLOG_URL",
  ]);
  for (const name of Object.keys(env)) {
    if (!allowed.has(name))
      throw new Error(
        "Unreviewed VITE_ variable. Only the backend URL and public key are allowed.",
      );
  }
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (key && (typeof key !== "string" || !isPublicKey(key))) {
    throw new Error(
      "Only a public Supabase key may be exposed by Vite.",
    );
  }
  const url = env.VITE_SUPABASE_URL;
  if (url && (typeof url !== "string" || !isBackendUrl(url))) {
    throw new Error("Use a local backend URL or an HTTPS Supabase project URL.");
  }
}

export function isAuthSettings(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const external = (value as Record<string, unknown>).external;
  return !!external && typeof external === "object" && !Array.isArray(external)
    && typeof (external as Record<string, unknown>).email === "boolean";
}

export function isPlatformHealth(value: unknown): value is PlatformHealth {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return (
    Object.keys(record).length === 3 &&
    record.service === "algorithmics-thailand" &&
    record.status === "ok" &&
    record.phase === 0
  );
}
