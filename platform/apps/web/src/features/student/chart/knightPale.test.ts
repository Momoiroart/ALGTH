// bca20099 (AppSheet, Director 7274b626; Art KNIGHT-PALE-DIAGNOSIS 12 Dec): the Coding Knight island looked faded in Full.
// (1) chart/scene.ts washed every material of the stop's islands 32% toward the stop tint, and Knight's look still had the
// generic lilac #9366ea, so knight.glb's rock / sand / grass went grey-lilac in both 3D views (Lite is untinted).
// (2) The course chart's parchment pass took any bluer-than-red pixel for sea: Knight's violet roof and blue-grey rock.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { KNIGHT_WORLD_REGISTRY } from '../assets/assetRegistry';
import { DESERT_MODELS, islandTint } from './desertPlaces';
import { courseLook } from './islandLooks';
import { SEA_MASK, seaChartPass, seaMask } from './seaChartPass';

/** knight.glb's own materials (glTF baseColorFactor, linear) read from the shipped file. */
function knightMaterials() {
  const glb = readFileSync(new URL('./assets/sea-map-r1/knight.glb', import.meta.url));
  const json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString('utf8')) as { materials: { name: string; pbrMetallicRoughness?: { baseColorFactor?: number[] } }[] };
  return json.materials.map(material => ({ name: material.name, linear: (material.pbrMetallicRoughness?.baseColorFactor ?? [1, 1, 1, 1]).slice(0, 3) as [number, number, number] }));
}
const toSrgb = (c: number) => (c <= .0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - .055);
const hex = (value: string) => [1, 3, 5].map(i => parseInt(value.slice(i, i + 2), 16) / 255) as [number, number, number];

describe('Knight keeps knight.glb\'s own colours under its stop tint (bca20099 cause 1)', () => {
  it('Knight still has the lilac look (flag, generic fallback), so the tint does reach the island code', () => {
    expect(courseLook('coding-knight').tint).toBe('#9366ea');
    expect(KNIGHT_WORLD_REGISTRY.some(world => world.island.models.includes('knight') && world.island.tint)).toBe(true);
  });

  it('the island wash skips every authored model and keeps it for the generic islands', () => {
    for (const name of DESERT_MODELS) expect(islandTint(name, '#9366ea'), name).toBeUndefined();
    for (const name of ['beacon', 'meadow', 'dock', 'garden', 'train']) expect(islandTint(name, '#9366ea'), name).toBe('#9366ea');
    expect(islandTint('meadow', undefined)).toBeUndefined();
  });

  it('scene.ts asks islandTint before washing a model, so knight.glb materials are used as loaded', () => {
    const scene = readFileSync(new URL('./scene.ts', import.meta.url), 'utf8');
    expect(scene).toMatch(/const islandModel = \(name[^)]*\) => \{[\s\S]{0,400}if \(!islandTint\(name, tint\)\) return base;/);
    expect(scene).toMatch(/coloured\.color\?\.lerp\(wash, \.32\)/);
    // What the old wash did to the shipped colours (Art's numbers): rock 170,181,197 -> ~163,161,210, a visible shift.
    const rock = knightMaterials().find(material => material.name === 'ck_rock')!;
    const before = new THREE.Color().setRGB(...rock.linear), after = before.clone().lerp(new THREE.Color('#9366ea'), .32);
    expect(before.getHexString()).not.toBe(after.getHexString());
  });
});

describe('the parchment pass reads only teal as sea (bca20099 cause 2)', () => {
  it('the real sea is still sea', () => {
    expect(seaMask(hex('#19525a'))).toBeCloseTo(1, 5);
  });

  it('none of knight.glb\'s colours is taken for sea (the old blue-only test took rock, roof and amethyst)', () => {
    const materials = knightMaterials();
    expect(materials.length).toBeGreaterThanOrEqual(10);
    const old = (c: readonly number[]) => { const t = Math.min(1, Math.max(0, (c[2]! - c[0]! - .04) / .09)); return t * t * (3 - 2 * t); };
    const wasSea = materials.filter(material => old(material.linear.map(toSrgb)) > .5).map(material => material.name);
    expect(wasSea).toEqual(expect.arrayContaining(['ck_rock', 'ck_roof', 'ck_amethyst']));
    for (const material of materials) expect(seaMask(material.linear.map(toSrgb) as [number, number, number]), material.name).toBe(0);
  });

  it('the shader uses the same thresholds as seaMask', () => {
    const shader = seaChartPass().material.fragmentShader;
    const f = (n: number) => n.toFixed(2);
    expect(shader).toContain(`float sea = smoothstep(${f(SEA_MASK.blue[0])}, ${f(SEA_MASK.blue[1])}, c.b - c.r) * smoothstep(${f(SEA_MASK.green[0])}, ${f(SEA_MASK.green[1])}, c.g - c.r);`);
  });
});
