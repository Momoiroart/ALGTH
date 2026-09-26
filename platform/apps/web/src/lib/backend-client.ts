import type { SupabaseClient } from "@supabase/supabase-js";
import { readBackendConfig } from "./backend-config";

export const backendConfig = readBackendConfig(import.meta.env);
let client: Promise<SupabaseClient> | undefined;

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
    }),
  );
  return client;
}
