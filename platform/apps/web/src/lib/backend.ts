import { useQuery } from "@tanstack/react-query";
import { isAuthSettings, isLoopbackUrl, isPlatformHealth } from "./backend-config";
import { backendConfig as config, getSupabaseClient } from "./backend-client";

export function usePlatformHealth() {
  const query = useQuery({
    queryKey: ["platform-health"],
    enabled: config !== null,
    retry: false,
    queryFn: async ({ signal }) => {
      if (!config) throw new Error("backend_configuration");
      const requestSignal = AbortSignal.any([signal, AbortSignal.timeout(8_000)]);
      if (!isLoopbackUrl(config.url)) {
        // A public Auth handshake checks credentials, not platform migrations.
        const response = await fetch(`${config.url.replace(/\/$/, "")}/auth/v1/settings`, {
          headers: { apikey: config.publicKey }, signal: requestSignal,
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
    },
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
