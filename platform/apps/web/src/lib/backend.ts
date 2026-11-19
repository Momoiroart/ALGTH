import { useQuery } from "@tanstack/react-query";
import { isAuthSettings, isLoopbackUrl, isPlatformHealth } from "./backend-config";
import { backendConfig as config, getSupabaseClient } from "./backend-client";
import { timedSignal } from "./timedSignal";

export const HEALTH_TIMEOUT_MS = 8_000;

/** One health check: the public Auth handshake for a hosted backend, platform_health on a local one. */
export async function checkHealth(backend: NonNullable<typeof config>, requestSignal: AbortSignal): Promise<unknown> {
  if (!isLoopbackUrl(backend.url)) {
    // A public Auth handshake checks credentials, not platform migrations.
    const response = await fetch(`${backend.url.replace(/\/$/, "")}/auth/v1/settings`, {
      headers: { apikey: backend.publicKey }, signal: requestSignal,
    });
    const data: unknown = await response.json();
    if (!response.ok || !isAuthSettings(data)) throw new Error("backend_unavailable");
    return data;
  }
  const supabase = await getSupabaseClient();
  const { data, error } = await supabase
    .rpc("platform_health")
    .abortSignal(requestSignal);
  // Do not present an arbitrary HTTP 200 response as a working database.
  if (error || !isPlatformHealth(data))
    throw new Error("backend_unavailable");
  return data;
}

/** The health query's function. Not AbortSignal.any / AbortSignal.timeout: an older school browser lacks them, the
 * call threw and the whole app looked offline (Relief 19 Nov 11:05). */
export async function healthQuery(
  backend: typeof config,
  { signal }: { signal: AbortSignal },
  timeoutMs = HEALTH_TIMEOUT_MS,
): Promise<unknown> {
  if (!backend) throw new Error("backend_configuration");
  const timed = timedSignal(signal, timeoutMs);
  try { return await checkHealth(backend, timed.signal); } finally { timed.done(); }
}

export function usePlatformHealth() {
  const query = useQuery({
    queryKey: ["platform-health"],
    enabled: config !== null,
    retry: false,
    queryFn: (context) => healthQuery(config, context),
  });
  const status = !config
    ? "misconfigured"
    : query.isPending
      ? "pending"
      : query.isError
        ? "unavailable"
        : "connected";

  return {
    status,
    checking: query.isFetching,
    retry: () => {
      if (config) void query.refetch();
    },
  } as const;
}
