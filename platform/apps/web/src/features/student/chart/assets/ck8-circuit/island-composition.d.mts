import type { Group, Object3D } from 'three';
export function createCircuitIsland(powerTemplate: Object3D, bridgeTemplate: Object3D): { root: Group; powerNode: Group; relayNode: Group; bridge: Group };
