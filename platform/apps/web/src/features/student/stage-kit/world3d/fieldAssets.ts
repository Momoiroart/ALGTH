import type { StageAsset } from '../types';

// GB02 slots are published as groups only after Art + independent G7 verification.
// An incomplete pair must never mix the G7 plant with an earlier generation of soil.
export const fieldFiles = {
  dateBed: 'ck-oasis-date-bed', date: 'ck-oasis-date-palm', roseBed: 'ck-oasis-rose-bed',
  rose: 'ck-oasis-rose', well: 'ck-oasis-well', reeds: 'ck-oasis-reeds',
  crate: 'ck-court-crate', wall: 'ck-court-wall', tower: 'ck-court-tower', banner: 'ck-court-banner',
  keep: 'ck-court-keep', cart: 'ck-court-supply-cart', barrel: 'ck-court-barrel',
  dummy: 'ck-court-dummy', rack: 'ck-court-shield-rack', brazier: 'ck-court-brazier',
  planter: 'ck-court-planter',
} as const;
export type Slot = keyof typeof fieldFiles;
export const M1_CORE_SLOTS = [
  'dateBed', 'date', 'roseBed', 'rose', 'well', 'reeds', 'crate', 'wall', 'tower', 'banner',
] as const satisfies readonly Slot[];
export const COURT_RICHNESS_SLOTS = [
  'keep', 'cart', 'barrel', 'dummy', 'rack', 'brazier', 'planter',
] as const satisfies readonly Slot[];
export const approved: ReadonlySet<Slot> = new Set<Slot>(['dateBed', 'date', 'roseBed', 'rose', 'well', 'reeds', 'crate', 'wall', 'tower', 'banner', 'keep', 'cart', 'barrel', 'dummy', 'rack', 'brazier', 'planter']);
export const crateAsset: StageAsset = { group: 'props', name: approved.has('crate') ? fieldFiles.crate : 'ck-courtyard-block' };
export type Field = 'oasis' | 'court';
// The approved date model ships at this height, with a centred root on the tile.
export const DATE_HEIGHT = 1.75;
export const fieldFor = (id: string): Field | undefined =>
  id === 'ck-oasis-meadow' ? 'oasis' : id === 'ck-courtyard' ? 'court' : undefined;

export function fieldAssets(field: Field): StageAsset[] {
  const entries: StageAsset[] = [{ group: 'props', name: 'ck-mesa-g2' }];
  if (field === 'oasis') {
    entries.unshift({ group: 'props', name: 'ck-sand-rocks-g2' });
    entries.push({ group: 'models', name: 'ck-palm-g2' });
  }
  const slots: readonly Slot[] = field === 'oasis'
    ? ['dateBed', 'date', 'roseBed', 'rose', 'well', 'reeds']
    : ['wall', 'tower', 'banner', ...COURT_RICHNESS_SLOTS];
  for (const slot of slots) if (approved.has(slot)) entries.push({ group: 'props', name: fieldFiles[slot] });
  return entries;
}

const bedSlots: Slot[] = ['dateBed', 'date', 'roseBed', 'rose', 'well'];
export const needOldBeds = () => !bedSlots.every(name => approved.has(name));
