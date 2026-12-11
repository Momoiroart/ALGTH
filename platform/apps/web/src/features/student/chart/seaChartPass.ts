// The sea chart (the Owner 13 Oct: "a sea map for kids to select where to heading"): the live 3D world drawn as a
// hand-made chart on parchment. A last screen pass, so the islands, the boat and the living world are the real scene:
// ink outlines from the picture's edges, land in faded sepia watercolour, the sea as a teal wash, a 6 x 4 grid
// (the overlay letters it A-F and 1-4), paper grain, stains and a burnt edge. `amount` 0 is the plain scene, 1 the chart.
import * as THREE from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { CHART_GRID } from './chartGrid';

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** How much a picture colour (sRGB 0..1) counts as sea in the chart pass. The GLSL below is generated from the same numbers. */
export const SEA_MASK = { blue: [.04, .13], green: [.08, .16] } as const;
export const seaMask = ([r, g, b]: readonly [number, number, number]) =>
  smooth(SEA_MASK.blue[0], SEA_MASK.blue[1], b - r) * smooth(SEA_MASK.green[0], SEA_MASK.green[1], g - r);
const SEA_MASK_GLSL = `smoothstep(${SEA_MASK.blue[0].toFixed(2)}, ${SEA_MASK.blue[1].toFixed(2)}, c.b - c.r) * smoothstep(${SEA_MASK.green[0].toFixed(2)}, ${SEA_MASK.green[1].toFixed(2)}, c.g - c.r)`;

export function seaChartPass(): ShaderPass {
  return new ShaderPass({
    uniforms: { tDiffuse: { value: null }, amount: { value: 1 }, grid: { value: 1 }, resolution: { value: new THREE.Vector2(1, 1) } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform float amount; uniform float grid; uniform vec2 resolution; varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y); }
      float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int k = 0; k < 4; k++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
      float lum(vec2 at) { return dot(texture2D(tDiffuse, at).rgb, vec3(0.299, 0.587, 0.114)); }
      void main() {
        vec4 source = texture2D(tDiffuse, vUv); vec3 c = source.rgb;
        if (amount <= 0.001) { gl_FragColor = source; return; }
        // Ink: a Sobel on brightness, sampled 2 px apart so grass speckle stays out of the line work.
        vec2 px = 2.0 / resolution;
        float tl = lum(vUv + px * vec2(-1.0, 1.0)), tc = lum(vUv + px * vec2(0.0, 1.0)), tr = lum(vUv + px * vec2(1.0, 1.0));
        float ml = lum(vUv + px * vec2(-1.0, 0.0)), mr = lum(vUv + px * vec2(1.0, 0.0));
        float bl = lum(vUv + px * vec2(-1.0, -1.0)), bc = lum(vUv + px * vec2(0.0, -1.0)), br = lum(vUv + px * vec2(1.0, -1.0));
        float gx = (tr + 2.0 * mr + br) - (tl + 2.0 * ml + bl), gy = (tl + 2.0 * tc + tr) - (bl + 2.0 * bc + br);
        float ink = smoothstep(0.22, 0.5, length(vec2(gx, gy)));
        // Parchment: grain, a few soft stains.
        vec2 grainAt = vUv * resolution / 160.0;
        vec3 paper = vec3(0.95, 0.89, 0.75) * (0.9 + 0.12 * fbm(grainAt));
        paper *= 1.0 - 0.09 * smoothstep(0.55, 0.9, fbm(vUv * 3.0 + 7.0));
        // The sea (the bluish part of the picture) becomes a teal wash; land a faded sepia watercolour on the paper.
        // bca20099: the sea is teal (blue AND green above red). Blue alone took Knight's violet roof and blue-grey rock
        // (53% of its pixels) for water; #19525a still scores 1.0, knight.glb's colours 0.0 (seaChartPass.test.ts).
        float sea = ${SEA_MASK_GLSL};
        float tone = dot(c, vec3(0.299, 0.587, 0.114));
        vec3 wash = mix(vec3(tone), c, 0.6); wash = mix(wash, vec3(0.62, 0.47, 0.3), 0.22);
        vec3 land = paper * (0.5 + 0.62 * wash);
        // The wash sits over the paper (not multiplied by its yellow), so the sea stays a light teal, never sage.
        vec3 water = mix(paper, vec3(0.55, 0.77, 0.8), 0.62 + 0.12 * fbm(vUv * 9.0));
        // Part 2 fix pass 3: the islands keep half their own colour under the wash, so the 3D chart and the 2D chart (and
        // each course's coloured Toybox island) read as one map; the grid, the ink and the burnt edge stay full.
        // Fix pass 7 (Impeccable A r10): at 0.55 the chart read as a teal sea under a grey wash; the paper carries 72% now.
        vec3 chart = mix(c, mix(land, water, sea), 0.72);
        // The grid, thin ink lines on the 6 x 4 cells.
        vec2 cells = vec2(${CHART_GRID.columns.toFixed(1)}, ${CHART_GRID.rows.toFixed(1)});
        vec2 toLine = abs(fract(vUv * cells + 0.5) - 0.5) / cells * resolution;
        // The lines belong to the chart's north-up frame: they go (with their letters) while the map is turned.
        float line = 1.0 - smoothstep(0.4, 1.4, min(toLine.x, toLine.y));
        vec3 gridInk = vec3(0.45, 0.28, 0.14);
        chart = mix(chart, gridInk, line * 0.4 * grid);
        chart = mix(chart, vec3(0.24, 0.16, 0.1), ink * 0.85);
        // A burnt, uneven edge.
        vec2 d = vUv - 0.5; float edge = smoothstep(0.78, 0.38, length(d * vec2(1.0, 1.15)) + 0.09 * fbm(vUv * 6.0));
        // A light burnt edge (fix pass 4: 0.58 made the light-mode chart murky beside the target's light parchment).
        chart *= mix(0.86, 1.0, edge);
        gl_FragColor = vec4(mix(c, chart, amount), source.a);
      }`,
  });
}
