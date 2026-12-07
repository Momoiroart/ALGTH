export type Ck8KitAssetGroup = 'models' | 'props' | 'characters';

// These assets are fetched by the scene that needs them. Opening the Lobby never downloads the kit.
// A model is a .glb, or a .gltf with its .bin and textures beside it (Art-Director batches, same-origin under the CSP).
export function ck8KitAssetUrl(group: Ck8KitAssetGroup, model: string, format: 'glb' | 'gltf' = 'glb'): string {
  if (!/^[a-z0-9-]+$/.test(model)) throw new Error('Invalid CK8 model name');
  return `${import.meta.env.BASE_URL}ck8-kit/${group}/${model}.${format}`;
}
