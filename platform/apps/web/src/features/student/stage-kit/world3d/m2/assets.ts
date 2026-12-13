import * as THREE from 'three';
import type { StageAsset, StagePicture, StagePoint } from '../../types';

const worlds = {
  'ck-guardians': 'pass',
  'ck-frost': 'snow',
  'ck-castle': 'hall',
  'ck-dragon-tower': 'summit',
} as const;

export type M2Site = (typeof worlds)[keyof typeof worlds];

export function m2For(id: string): M2Site | undefined {
  return Object.hasOwn(worlds, id) ? worlds[id as keyof typeof worlds] : undefined;
}

const prop = (name: string): StageAsset => ({ group: 'props', name });
const character = (name: string): StageAsset => ({ group: 'characters', name });

// Verified G7 assets & reusable props/characters across Coding Knight M2 (L5-L8).
const existing = {
  guardian: character('ck-stone-guardian'),
  pads: prop('ck-guardian-steps'),
  ridge: prop('ck-frost-ridge'),
  pine: prop('ck-frost-snow-pine'),
  ice: prop('ck-frost-ice-intact'),
  cracked: prop('ck-frost-ice-cracked'),
  shards: prop('ck-frost-ice-broken'),
  key: prop('ck-castle-key-v2'),
  door: prop('ck-castle-twin-gate'),
  wall: prop('ck-castle-wall'),
  tower: prop('ck-dragon-sanctuary'),
  dragon: character('ck-lantern-dragon'),
  hearth: prop('ck-dragon-hearth'),
  crab: character('ck-cave-crab'),
  crate: prop('ck-court-crate'),
  lantern: { group: 'models', name: 'ck-lantern-g2' },
  sand: prop('ck-sand-rocks-g2'),
  basalt: prop('ck-cave-rocks-g2'),
} satisfies Record<string, StageAsset>;

export type M2Slot =
  | keyof typeof existing
  | 'column'
  | 'maple'
  | 'shrine'
  | 'stoneLamp'
  | 'outerLantern'
  | 'lodge'
  | 'pennant'
  | 'snowSign'
  | 'crystalBank'
  | 'window'
  | 'arcade'
  | 'chartDesk'
  | 'treasury'
  | 'armorStand'
  | 'brazier'
  | 'goldKey'
  | 'twinGate'
  | 'watchtower'
  | 'sanctuary'
  | 'spire'
  | 'signalBowl'
  | 'fgBrazier'
  | 'cloudBridge';

// Complete shipped & QA-verified M2-A (L5+L6) + M2-B (L7+L8) G7 deliverables in public/ck8-kit/.
export const approved: Partial<Record<M2Slot, StageAsset>> = {
  maple: prop('ck-pass-maple'),
  shrine: prop('ck-pass-shrine'),
  stoneLamp: prop('ck-pass-stone-lamp'),
  outerLantern: prop('ck-pass-outer-lantern'),
  lodge: prop('ck-frost-lodge'),
  pennant: prop('ck-frost-pennant'),
  snowSign: prop('ck-frost-sign'),
  crystalBank: prop('ck-frost-crystals'),
  arcade: prop('ck-castle-arcade'),
  watchtower: prop('ck-castle-watchtower'),
  chartDesk: prop('ck-castle-chart-desk'),
  treasury: prop('ck-castle-treasury'),
  armorStand: prop('ck-castle-armor-stand'),
  brazier: prop('ck-castle-brazier'),
  goldKey: prop('ck-castle-key-v2'),
  twinGate: prop('ck-castle-twin-gate'),
  sanctuary: prop('ck-dragon-sanctuary'),
  spire: prop('ck-dragon-spire'),
  signalBowl: prop('ck-dragon-signal-bowl'),
  fgBrazier: prop('ck-dragon-fg-brazier'),
  cloudBridge: prop('ck-dragon-cloud-bridge'),
};

export function actorAsset(slot: keyof typeof existing): StageAsset {
  return approved[slot] ?? existing[slot];
}

const scenery: Record<M2Site, M2Slot[]> = {
  pass: ['sand', 'column', 'maple', 'shrine', 'stoneLamp', 'outerLantern'],
  snow: ['basalt', 'lodge', 'pennant', 'snowSign', 'crystalBank'],
  hall: ['basalt', 'arcade', 'chartDesk', 'treasury', 'armorStand', 'brazier', 'watchtower'],
  summit: ['basalt', 'spire', 'signalBowl', 'fgBrazier', 'cloudBridge'],
};

export function m2Assets(site: M2Site) {
  return scenery[site].flatMap(slot => {
    const art = approved[slot] ?? (slot in existing ? existing[slot as keyof typeof existing] : undefined);
    return art ? [{ ...art, slot }] : [];
  });
}

export const dimensions = {
  kit: 1.32,
  flag: 1.18,
  guardian: 1.08,
  ice: 0.92,
  tree: 4.6,
  peak: 6.3,
  shrine: 4.15,
  stoneLamp: 1.31,
  outerLantern: 1.65,
  lodge: 2.96,
  pennant: 1.54,
  snowSign: 1.25,
  crystalBank: 1.2,
  arcade: 4.2,
  chartDesk: 1.08,
  treasury: 1.06,
  armorStand: 1.55,
  brazier: 1.38,
  key: 0.88,
  door: 1.18,
  cornerDoor: 0.78,
  watchtower: 5.6,
  sanctuary: 4.85,
  tower: 4.85,
  spire: 5.7,
  signalBowl: 1.35,
  fgBrazier: 1.08,
  cloudBridge: 2.9,
  dragonSpan: 1.64,
  torchTarget: 0.83,
  crab: 0.91,
  lantern: 0.86,
} as const;

export interface M2ContractSpec {
  readonly slot: M2Slot;
  readonly site: M2Site;
  readonly role: 'Landmark' | 'Gate' | 'Reward Object' | 'Story Prop' | 'Rest Space' | 'Feedback Object';
  readonly targetHeight: number;
  readonly maxTris: number;
  readonly anchor: 'XZ=0,0;minY=0';
  readonly plannedG0: string;
  readonly fallback: string;
}

// Authoritative 28-slot M2 socket contract (M2-A 14 + M2-B 15 = 29 G7 GLBs + reuse crab/crate).
export const m2ContractSpecs: readonly M2ContractSpec[] = [
  { slot: 'maple', site: 'pass', role: 'Landmark', targetHeight: dimensions.tree, maxTris: 3200, anchor: 'XZ=0,0;minY=0', plannedG0: 'ck-pass-maple (G7)', fallback: 'ck-pass-maple' },
  { slot: 'shrine', site: 'pass', role: 'Landmark', targetHeight: dimensions.shrine, maxTris: 5600, anchor: 'XZ=0,0;minY=0', plannedG0: 'ck-pass-shrine (G7)', fallback: 'ck-pass-shrine' },
  { slot: 'stoneLamp', site: 'pass', role: 'Feedback Object', targetHeight: dimensions.stoneLamp, maxTris: 600, anchor: 'XZ=0,0;minY=0', plannedG0: 'ck-pass-stone-lamp (G7)', fallback: 'ck-pass-stone-lamp' },
  { slot: 'outerLantern', site: 'pass', role: 'Story Prop', targetHeight: dimensions.outerLantern, maxTris: 520, anchor: 'XZ=0,0;minY=0', plannedG0: 'ck-pass-outer-lantern (G7)', fallback: 'ck-pass-outer-lantern' },
  { slot: 'guardian', site: 'pass', role: 'Gate', targetHeight: dimensions.guardian, maxTris: 4600, anchor: 'XZ=0,0;minY=0', plannedG0: 'ck-stone-guardian (G7)', fallback: 'ck-stone-guardian' },
  { slot: 'pine', site: 'snow', role: 'Landmark', targetHeight: dimensions.tree, maxTris: 1800, anchor: 'XZ=0,0;minY=0', plannedG0: 'ck-frost-snow-pine (G7)', fallback: 'ck-frost-snow-pine' },
  { slot: 'lodge', site: 'snow', role: 'Rest Space', targetHeight: dimensions.lodge, maxTris: 3100, anchor: 'XZ=0,0;minY=0', plannedG0: 'ck-frost-lodge (G7)', fallback: 'ck-frost-lodge' },
  { slot: 'pennant', site: 'snow', role: 'Story Prop', targetHeight: dimensions.pennant, maxTris: 260, anchor: 'XZ=0,0;minY=0', plannedG0: 'ck-frost-pennant (G7)', fallback: 'ck-frost-pennant' },
  { slot: 'snowSign', site: 'snow', role: 'Story Prop', targetHeight: dimensions.snowSign, maxTris: 400, anchor: 'XZ=0,0;minY=0', plannedG0: 'ck-frost-sign (G7)', fallback: 'ck-frost-sign' },
  { slot: 'crystalBank', site: 'snow', role: 'Story Prop', targetHeight: dimensions.crystalBank, maxTris: 480, anchor: 'XZ=0,0;minY=0', plannedG0: 'ck-frost-crystals (G7)', fallback: 'ck-frost-crystals' },
  { slot: 'ice', site: 'snow', role: 'Gate', targetHeight: dimensions.ice, maxTris: 750, anchor: 'XZ=0,0;minY=0', plannedG0: 'ck-frost-ice-intact (G7)', fallback: 'ck-frost-ice-intact' },
  { slot: 'ridge', site: 'snow', role: 'Landmark', targetHeight: dimensions.peak, maxTris: 950, anchor: 'XZ=0,0;minY=0', plannedG0: 'ck-frost-ridge (G7)', fallback: 'ck-frost-ridge' },
  { slot: 'arcade', site: 'hall', role: 'Landmark', targetHeight: dimensions.arcade, maxTris: 1700, anchor: 'XZ=0,0;minY=0', plannedG0: 'ck-castle-arcade (G7)', fallback: 'ck-castle-arcade' },
  { slot: 'chartDesk', site: 'hall', role: 'Story Prop', targetHeight: dimensions.chartDesk, maxTris: 1150, anchor: 'XZ=0,0;minY=0', plannedG0: 'ck-castle-chart-desk (G7)', fallback: 'ck-castle-chart-desk' },
  { slot: 'treasury', site: 'hall', role: 'Reward Object', targetHeight: dimensions.treasury, maxTris: 1160, anchor: 'XZ=0,0;minY=0', plannedG0: 'ck-castle-treasury (G7)', fallback: 'ck-castle-treasury' },
  { slot: 'armorStand', site: 'hall', role: 'Story Prop', targetHeight: dimensions.armorStand, maxTris: 1600, anchor: 'XZ=0,0;minY=0', plannedG0: 'ck-castle-armor-stand (G7)', fallback: 'ck-castle-armor-stand' },
  { slot: 'brazier', site: 'hall', role: 'Feedback Object', targetHeight: dimensions.brazier, maxTris: 820, anchor: 'XZ=0,0;minY=0', plannedG0: 'ck-castle-brazier (G7)', fallback: 'ck-castle-brazier' },
  { slot: 'goldKey', site: 'hall', role: 'Reward Object', targetHeight: dimensions.key, maxTris: 940, anchor: 'XZ=0,0;minY=0', plannedG0: 'ck-castle-key-v2 (G7)', fallback: 'ck-castle-key-v2' },
  { slot: 'twinGate', site: 'hall', role: 'Gate', targetHeight: dimensions.door, maxTris: 2400, anchor: 'XZ=0,0;minY=0', plannedG0: 'ck-castle-twin-gate (G7)', fallback: 'ck-castle-twin-gate' },
  { slot: 'watchtower', site: 'hall', role: 'Landmark', targetHeight: dimensions.watchtower, maxTris: 1450, anchor: 'XZ=0,0;minY=0', plannedG0: 'ck-castle-watchtower (G7)', fallback: 'ck-castle-watchtower' },
  { slot: 'sanctuary', site: 'summit', role: 'Landmark', targetHeight: dimensions.sanctuary, maxTris: 7700, anchor: 'XZ=0,0;minY=0', plannedG0: 'ck-dragon-sanctuary (G7)', fallback: 'ck-dragon-sanctuary' },
  { slot: 'dragon', site: 'summit', role: 'Reward Object', targetHeight: 1.28, maxTris: 7800, anchor: 'XZ=0,0;minY=0', plannedG0: 'ck-lantern-dragon (G7)', fallback: 'ck-lantern-dragon' },
  { slot: 'spire', site: 'summit', role: 'Landmark', targetHeight: dimensions.spire, maxTris: 1800, anchor: 'XZ=0,0;minY=0', plannedG0: 'ck-dragon-spire (G7)', fallback: 'ck-dragon-spire' },
  { slot: 'signalBowl', site: 'summit', role: 'Feedback Object', targetHeight: dimensions.signalBowl, maxTris: 750, anchor: 'XZ=0,0;minY=0', plannedG0: 'ck-dragon-signal-bowl (G7)', fallback: 'ck-dragon-signal-bowl' },
  { slot: 'fgBrazier', site: 'summit', role: 'Story Prop', targetHeight: dimensions.fgBrazier, maxTris: 700, anchor: 'XZ=0,0;minY=0', plannedG0: 'ck-dragon-fg-brazier (G7)', fallback: 'ck-dragon-fg-brazier' },
  { slot: 'hearth', site: 'summit', role: 'Feedback Object', targetHeight: dimensions.torchTarget, maxTris: 1050, anchor: 'XZ=0,0;minY=0', plannedG0: 'ck-dragon-hearth (G7)', fallback: 'ck-dragon-hearth' },
  { slot: 'crab', site: 'summit', role: 'Gate', targetHeight: dimensions.crab, maxTris: 3100, anchor: 'XZ=0,0;minY=0', plannedG0: 'ck-cave-crab (G7)', fallback: 'ck-cave-crab' },
  { slot: 'cloudBridge', site: 'summit', role: 'Story Prop', targetHeight: dimensions.cloudBridge, maxTris: 540, anchor: 'XZ=0,0;minY=0', plannedG0: 'ck-dragon-cloud-bridge (G7)', fallback: 'ck-dragon-cloud-bridge' },
];

/** Center XZ=(0,0), shift minY=0, and scale once to exact targetHeight (zero double-scaling on G7 swaps). */
export function normalizeProp(holder: THREE.Group, targetHeight: number): THREE.Group {
  holder.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(holder, true);
  const size = box.getSize(new THREE.Vector3());
  if (size.y > 0) {
    const k = targetHeight / size.y;
    const center = box.getCenter(new THREE.Vector3());
    for (const child of holder.children) {
      child.position.x -= center.x;
      child.position.y -= box.min.y;
      child.position.z -= center.z;
    }
    holder.scale.multiplyScalar(k);
    holder.updateMatrixWorld(true);
  }
  return holder;
}

/** GB03 L7: move the silhouettes apart, not the destination or hit test.
 * Looking from -X, an object two rows behind Kit projects to the left. */
export function rearMarker(first: StagePicture, p: StagePoint) {
  const start = first.spawn;
  return (
    !!start &&
    p.x === start.x &&
    start.y - p.y >= 2 &&
    !!(first.cells[p.y][p.x].castleKey || first.cells[p.y][p.x].flag)
  );
}

export function needsRearView(first: StagePicture) {
  const p = first.spawn;
  return !!p && p.y >= 2 && rearMarker(first, { x: p.x, y: p.y - 2 });
}
