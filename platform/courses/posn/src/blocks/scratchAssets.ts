// Desert C0: the one place the 3D desert stage gets its models, all byte copies in desert-assets/ (scratchAssets.test.ts
// checks them against their delivery manifests): the full model on High and Medium, the Low model on Low. The cast is the
// safari delivery (platform/art/safari-delivery); the scenery is GPT's C0 desert delivery (platform/art/desert-oasis,
// gpt/desert-art 7fbaf5a0, README.md is its contract). desert3d.ts draws simple stand-ins only until these have loaded.
import type { Tier } from '@algorithmics/stage3d';

export interface ModelUrls { full: string; low: string }
export interface CastModel extends ModelUrls {
  /** The height the stage scales the model to, in metres (1 grid cell is 1 m). */
  height: number;
  /** Clips tried in order while walking (GPT's in-place `walk` loop from 31701721; `hop` if a model lacks it). */
  travel: readonly string[];
}

export const CAST = {
  pong: {
    full: new URL('./desert-assets/pong.glb', import.meta.url).href,
    low: new URL('./desert-assets/pong-low.glb', import.meta.url).href,
    // README.md "Actors at runtime scale": Pong is 0.70 m, and Nana takes the same scale as Pong (x0.477 on Low), so she
    // keeps her proportion to him (1.40 m). Her height here is only the fallback for her speech bubble before she loads.
    height: 0.7, travel: ['walk', 'hop'],
  },
  nana: {
    full: new URL('./desert-assets/nana.glb', import.meta.url).href,
    low: new URL('./desert-assets/nana-low.glb', import.meta.url).href,
    height: 1.4, travel: ['idle'],
  },
} as const satisfies Record<'pong' | 'nana', CastModel>;

/**
 * GPT's C0 scenery (art/desert-oasis/README.md): the desert map with its sockets (`camp`, `actor-nana`), the oasis whose
 * origin is the goal point, and one footprint pair to instance along the trail (one file for every tier).
 */
export const SCENERY = {
  desert: {
    full: new URL('./desert-assets/desert.glb', import.meta.url).href,
    low: new URL('./desert-assets/desert-low.glb', import.meta.url).href,
  },
  oasis: {
    full: new URL('./desert-assets/oasis.glb', import.meta.url).href,
    low: new URL('./desert-assets/oasis-low.glb', import.meta.url).href,
  },
  trail: {
    full: new URL('./desert-assets/trail.glb', import.meta.url).href,
    low: new URL('./desert-assets/trail.glb', import.meta.url).href,
  },
} as const satisfies Record<'desert' | 'oasis' | 'trail', ModelUrls>;

/**
 * The scenery's node names (the delivery's contract; the stage looks each one up). The oasis is one skinned mesh and its
 * baked outline shell on the `oasis-rig` armature; water, grass, stake and the palms are its joints, which the stage scales
 * (the stake to 0 to hide it). `desert-outline` and `oasis-outline` are the baked cel outlines (never outline() these).
 */
export const SCENERY_NODES = {
  desert: { terrain: 'desert-terrain', camp: 'camp', nana: 'actor-nana', outline: 'desert-outline' },
  oasis: {
    mesh: 'oasis', outline: 'oasis-outline', rig: 'oasis-rig',
    water: 'oasis-water', grass: 'oasis-grass', stake: 'oasis-stake', palms: ['palm-1', 'palm-2', 'palm-3'],
  },
  trail: { prints: 'trail-footprints' },
} as const;

/**
 * The oasis' sizes at joint scale 1 (README.md "Oasis"), in metres: the water with its rim, the grass ring's outer edge (the
 * furthest anything reaches on the ground), and the stake's target ring on the water.
 */
export const OASIS_ART = { water: 0.11, ground: 0.172, ring: 0.066 } as const;

/** The model a tier loads. */
export const modelFor = (urls: ModelUrls, tier: Tier) => (tier === 'low' || tier === 'lite' ? urls.low : urls.full);

/** Plan §1.7: the Low tier's whole stage. */
export const LOW_BUDGET = { triangles: 60_000, calls: 60 } as const;
