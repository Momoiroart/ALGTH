import type { RunResult, SceneState } from '../types';
export function executeCode(source: string, initial: SceneState): Promise<RunResult>;
