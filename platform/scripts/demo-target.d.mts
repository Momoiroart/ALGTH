// Types for demo-target.mjs (imported by the TypeScript browser-test support).
export type DemoConfig = { projectId: string; apiPort: number; dbPort: number; container: string };
export type DemoTarget = { container?: string; database?: string; apiUrl?: string; everyDatabase?: boolean };
export type DockerRunner = (args: string[], input?: string) => string;
export type DemoGuardDeps = { readConfig?: () => string; docker?: DockerRunner; readCliEnvFiles?: () => string[] };
export declare const PLATFORM_ROOT: string;
export declare const MARKER_SQL: string;
export declare const LIST_DATABASES_SQL: string;
export declare class DemoTargetError extends Error {
  constructor(reason: string);
}
export declare function parseDemoConfig(text: string): DemoConfig;
export declare function checkApiUrl(apiUrl: string, config: DemoConfig): void;
export declare function checkDbPorts(ports: unknown, config: DemoConfig): void;
export declare function checkOtherStacks(names: unknown, config: DemoConfig): void;
export declare function envFileSetsSupabase(text: string): boolean;
export declare function supabaseCliEnv(base?: Record<string, string | undefined>): Record<string, string>;
export declare function supabaseCliArgs(args: string[]): string[];
export declare function createDemoGuards(deps?: DemoGuardDeps): { assertDemoTarget: (target?: DemoTarget) => void; assertDemoStartAllowed: () => void };
export declare function createDemoTargetGuard(deps?: DemoGuardDeps): (target?: DemoTarget) => void;
export declare function assertDemoTarget(target?: DemoTarget): void;
export declare function assertDemoStartAllowed(): void;
