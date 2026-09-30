import type { SupabaseClient, SupabaseClientOptions } from "@supabase/supabase-js";
import { readBackendConfig } from "./backend-config";
import { withCancelableTokenChecks } from "./auth-token-check";

export const backendConfig = readBackendConfig(import.meta.env);
let client: Promise<SupabaseClient> | undefined;

/** The app's client sends every request through withCancelableTokenChecks, so the staff password page can cancel a
 * handover's token check (C4, review of 3c59802; auth-token-check.ts). Every other request is sent unchanged, and
 * globalThis.fetch is looked up at each call. */
export const appClientGlobal = { fetch: withCancelableTokenChecks((input, init) => globalThis.fetch(input, init)) };

export function getSupabaseClient(): Promise<SupabaseClient> {
  if (!backendConfig) return Promise.reject(new Error("backend_configuration"));
  const config = backendConfig;
  client ??= import("@supabase/supabase-js").then(({ createClient }) =>
    createClient(config.url, config.publicKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: "pkce",
      },
      global: appClientGlobal,
    }),
  );
  return client;
}

let probes = 0;
/**
 * The Auth options of a throwaway sign-in probe (C4, Relief's 09:18 P1). auth-js signInWithPassword saves the session
 * it gets and announces SIGNED_IN whenever the reply comes, with no lock and no check, and the app loads any session an
 * event brings. So the staff password page never signs in on the app's client: it probes on one of these, which keeps
 * nothing (persistSession false: memory only, and no BroadcastChannel to other tabs), runs no refresh timer, never reads
 * the URL, and has its own storage key (no "Multiple GoTrueClient instances" warning, no shared storage). A reply that
 * comes after the page stopped waiting lands here and is dropped with the client; password.ts hands a session to the
 * app's client only when it came in time and the same person is still signed in there.
 */
export function probeAuthOptions(): NonNullable<SupabaseClientOptions<"public">["auth"]> {
  probes += 1;
  const memory = new Map<string, string>();
  return {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
    storageKey: `algth-sign-in-probe-${probes}`,
    // Not used while persistSession is false (auth-js then keeps its own memory store); set so that no default storage
    // could ever be shared, whatever a later auth-js does with it.
    storage: {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => { memory.set(key, value); },
      removeItem: (key: string) => { memory.delete(key); },
    },
  };
}

/** A new throwaway client for one sign-in probe (see probeAuthOptions). */
export function createProbeClient(): Promise<SupabaseClient> {
  if (!backendConfig) return Promise.reject(new Error("backend_configuration"));
  const config = backendConfig;
  return import("@supabase/supabase-js").then(({ createClient }) =>
    createClient(config.url, config.publicKey, { auth: probeAuthOptions() }),
  );
}
