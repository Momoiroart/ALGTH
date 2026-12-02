import type { Object3D } from 'three';
export function bindCircuitState(root: Object3D): { set(mode: 'idle' | 'activate' | 'complete', seconds?: number, reducedMotion?: boolean): void; dispose(): void };
