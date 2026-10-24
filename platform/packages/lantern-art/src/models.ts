// Shared across login, charts and lesson packages. No renderer is imported.
export const SHARED_MODEL_URLS = {
  engine: new URL('../assets/models/engine.glb', import.meta.url).href,
  carriage: new URL('../assets/models/cart.glb', import.meta.url).href,
  traveller: new URL('../assets/models/explorer.glb', import.meta.url).href,
  /** The explorer's clothing data mask (GPT, scripts/art/explorer-clothing): R shirt, G trousers and footwear. */
  travellerClothing: new URL('../assets/models/explorer-clothing-mask.png', import.meta.url).href,
} as const;
