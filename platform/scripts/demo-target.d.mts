// Types for demo-target.mjs (imported by the TypeScript browser-test support).
export type DemoConfig = { projectId: string; apiPort: number; dbPort: number; container: string };
export type DemoTarget = { container?: string; database?: string; apiUrl?: string };
export type DockerRunner = (args: string[], input?: string) => string;
export declare const MARKER_SQL: string;
export declare class DemoTargetError extends Error {
  constructor(reason: string);
}
export declare function parseDemoConfig(text: string): DemoConfig;
export declare function checkApiUrl(apiUrl: string, config: DemoConfig): void;
export declare function checkDbPorts(ports: unknown, config: DemoConfig): void;
export declare function createDemoTargetGuard(deps?: { readConfig?: () => string; docker?: DockerRunner }): (target?: DemoTarget) => void;
export declare function assertDemoTarget(target?: DemoTarget): void;
