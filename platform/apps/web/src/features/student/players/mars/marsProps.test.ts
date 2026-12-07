import { describe, expect, it, vi } from 'vitest';
import { Group, Mesh, MeshBasicMaterial, MeshStandardMaterial } from 'three';
import { instantiateMarsProp, loadMarsProp, tileLighting } from './marsProps';

function prop(...names: string[]) {
  const root = new Group();
  for (const name of names) { const mesh = new Mesh(undefined, new MeshStandardMaterial()); mesh.name = name; root.add(mesh); }
  return root;
}

describe('Mars optional props', () => {
  it('returns no model on a missing or broken file, so the scene uses its stand-in', async () => {
    const load = vi.fn().mockRejectedValue(new Error('not found'));
    expect(await loadMarsProp('tile', load)).toBeNull();
    expect(load).toHaveBeenCalledWith('mars-tile.glb');
  });

  it('rejects missing, duplicate, non-mesh or incompatible named parts', async () => {
    for (const root of [prop('TileTop'), prop('TileTop', 'EdgeLight', 'EdgeLight')]) {
      expect(await loadMarsProp('tile', async () => root)).toBeNull();
    }
    const dock = prop('RingLight');
    const group = new Group(); group.name = 'BatterySlot'; dock.add(group);
    expect(await loadMarsProp('dock', async () => dock)).toBeNull();
    dock.remove(group);
    const basic = new Mesh(undefined, new MeshBasicMaterial()); basic.name = 'BatterySlot'; dock.add(basic);
    expect(await loadMarsProp('dock', async () => dock)).toBeNull();
  });

  it('clones a valid tile and enables shadows without changing the source', async () => {
    const root = prop('EdgeLight');
    const top = prop('Top', 'Side', 'Trim'); top.name = 'TileTop'; root.add(top);
    expect(await loadMarsProp('tile', async () => root)).toBe(root);
    const tile = instantiateMarsProp('tile', root)!;
    expect(tile.surfaces.map(mesh => mesh.name)).toEqual(['Top', 'Side', 'Trim']);
    expect(tile.surfaces.every(mesh => mesh.castShadow) && tile.ring.receiveShadow).toBe(true);
    expect(top.children[0]!.castShadow).toBe(false);
    const original = tile.surfaces.map(mesh => mesh.material);
    const originalRing = tile.ring.material;
    const lit = { top: new MeshStandardMaterial(), ring: new MeshStandardMaterial() };
    const setLighting = tileLighting(tile.surfaces, tile.ring);
    setLighting(lit);
    expect(tile.surfaces.every(mesh => mesh.material === lit.top)).toBe(true);
    expect(tile.ring.material).toBe(lit.ring);
    setLighting();
    expect(tile.surfaces.every((mesh, i) => mesh.material === original[i])).toBe(true);
    expect(tile.ring.material).toBe(originalRing);
  });

  it('gives the two docks independent slot colors and emissive states', async () => {
    const root = prop('RingLight', 'BatterySlot');
    const load = vi.fn(async () => root);
    expect(await loadMarsProp('dock', load)).toBe(root);
    expect(load).toHaveBeenCalledWith('mars-dock-v1.gltf');
    const first = instantiateMarsProp('dock', root)!;
    const second = instantiateMarsProp('dock', root)!;
    first.slotMaterial.color.set('#e8fbff');
    first.slotMaterial.emissive.set('#9fe3f7');
    expect(second.slotMaterial.color.getHexString()).toBe('ffffff');
    expect(second.slotMaterial.emissive.getHexString()).toBe('000000');
    expect(first.slot.material).toBe(first.slotMaterial);
    expect(second.slot.material).toBe(second.slotMaterial);
  });
});
