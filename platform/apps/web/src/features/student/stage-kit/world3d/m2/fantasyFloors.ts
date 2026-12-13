import * as T from 'three';
import type { M2Site } from './assets';

export interface FloorPBRStats {
  albedoStdDev: number;
  normalXYDeviation: number;
  roughnessStdDev: number;
}

export interface FloorPBRSet {
  map: T.Texture;
  normalMap: T.Texture;
  roughnessMap: T.Texture;
  repeatScale: number;
  roughness: number;
  normalScale: number;
  stats: FloorPBRStats;
}

const SIZE = 256;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);

function hash2(ix: number, iy: number, period: number, seed: number) {
  const px = ((ix % period) + period) % period;
  const py = ((iy % period) + period) % period;
  let n = Math.imul(px + Math.imul(py, 57) + Math.imul(seed, 131), 374761393);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function periodicNoise(u: number, v: number, freq: number, seed: number) {
  const x = u * freq;
  const y = v * freq;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = smooth(x - x0);
  const fy = smooth(y - y0);
  const a = hash2(x0, y0, freq, seed);
  const b = hash2(x0 + 1, y0, freq, seed);
  const c = hash2(x0, y0 + 1, freq, seed);
  const d = hash2(x0 + 1, y0 + 1, freq, seed);
  return lerp(lerp(a, b, fx), lerp(c, d, fx), fy);
}

function fbm(u: number, v: number, baseFreq: number, seed: number, octaves = 3) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let f = baseFreq;
  for (let o = 0; o < octaves; o++) {
    sum += amp * periodicNoise(u, v, f, seed + o * 17);
    norm += amp;
    amp *= 0.5;
    f *= 2;
  }
  return sum / norm;
}

function hexRgb(hex: number): [number, number, number] {
  return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
}

function mixRgb(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
  const k = clamp01(t);
  return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
}

function packTexture(rgba: Uint8Array, size: number, srgb: boolean, wrapRepeat: boolean): T.Texture {
  const doc = typeof document !== 'undefined' ? document : undefined;
  const canvas = doc?.createElement?.('canvas') as HTMLCanvasElement | undefined;
  const ctx = canvas?.getContext?.('2d');
  let tex: T.Texture;
  if (canvas && ctx && typeof ctx.createImageData === 'function' && typeof ctx.putImageData === 'function') {
    canvas.width = size;
    canvas.height = size;
    const img = ctx.createImageData(size, size);
    img.data.set(rgba);
    ctx.putImageData(img, 0, 0);
    const canvasTex = new T.CanvasTexture(canvas);
    canvasTex.anisotropy = 4;
    tex = canvasTex;
  } else {
    const dataTex = new T.DataTexture(rgba, size, size, T.RGBAFormat);
    dataTex.magFilter = T.LinearFilter;
    dataTex.minFilter = T.LinearFilter;
    dataTex.generateMipmaps = false;
    tex = dataTex;
  }
  const wrap = wrapRepeat ? T.RepeatWrapping : T.ClampToEdgeWrapping;
  tex.wrapS = wrap;
  tex.wrapT = wrap;
  tex.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildPBRTextures(
  size: number,
  sample: (u: number, v: number) => { rgb: [number, number, number]; h: number; rough: number },
  strength: number,
  repeatScale: number,
  roughness: number,
  normalScale: number,
  wrapRepeat = true
): FloorPBRSet {
  const n = size * size;
  const height = new Float32Array(n);
  const albedo = new Uint8Array(n * 4);
  const roughBuf = new Uint8Array(n * 4);
  const normBuf = new Uint8Array(n * 4);

  let lumSum = 0;
  let lumSq = 0;
  let rSum = 0;
  let rSq = 0;

  for (let y = 0; y < size; y++) {
    const v = (y + 0.5) / size;
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      const idx = y * size + x;
      const { rgb, h, rough } = sample(u, v);
      height[idx] = h;

      const r = clamp01(rgb[0]);
      const g = clamp01(rgb[1]);
      const b = clamp01(rgb[2]);
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      lumSum += lum;
      lumSq += lum * lum;

      const p = idx * 4;
      albedo[p] = Math.round(r * 255);
      albedo[p + 1] = Math.round(g * 255);
      albedo[p + 2] = Math.round(b * 255);
      albedo[p + 3] = 255;

      const rc = clamp01(rough);
      rSum += rc;
      rSq += rc * rc;
      const rb = Math.round(rc * 255);
      roughBuf[p] = rb;
      roughBuf[p + 1] = rb;
      roughBuf[p + 2] = rb;
      roughBuf[p + 3] = 255;
    }
  }

  let xyDev = 0;
  const hAt = (x: number, y: number) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return height[wy * size + wx];
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = hAt(x - 1, y - 1);
      const t = hAt(x, y - 1);
      const tr = hAt(x + 1, y - 1);
      const l = hAt(x - 1, y);
      const ri = hAt(x + 1, y);
      const bl = hAt(x - 1, y + 1);
      const b = hAt(x, y + 1);
      const br = hAt(x + 1, y + 1);
      const dx = (tr + 2 * ri + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const len = Math.hypot(dx, dy, 1);
      const nx = -dx / len;
      const ny = -dy / len;
      const nz = 1 / len;
      xyDev += Math.hypot(nx, ny);
      const p = (y * size + x) * 4;
      normBuf[p] = Math.round((nx * 0.5 + 0.5) * 255);
      normBuf[p + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      normBuf[p + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      normBuf[p + 3] = 255;
    }
  }

  const meanLum = lumSum / n;
  const meanR = rSum / n;
  return {
    map: packTexture(albedo, size, true, wrapRepeat),
    normalMap: packTexture(normBuf, size, false, wrapRepeat),
    roughnessMap: packTexture(roughBuf, size, false, wrapRepeat),
    repeatScale,
    roughness,
    normalScale,
    stats: {
      albedoStdDev: Math.sqrt(Math.max(0, lumSq / n - meanLum * meanLum)),
      normalXYDeviation: xyDev / n,
      roughnessStdDev: Math.sqrt(Math.max(0, rSq / n - meanR * meanR)),
    },
  };
}

/** Staggered stone masonry bond with rounded chamfer and mortar distance. */
function stoneBond(u: number, v: number, rows: number, cols: number, seed: number) {
  const rv = v * rows;
  const row = Math.floor(rv);
  const fy = rv - row;
  const shift = (row & 1) * 0.5;
  const cu = u * cols + shift;
  const col = Math.floor(cu);
  const fx = cu - col;
  const id = hash2(col, row, Math.max(rows, cols) * 4, seed);
  const warp = (periodicNoise(u, v, 16, seed + 5) - 0.5) * 0.03;
  const ex = Math.min(fx, 1 - fx) + warp;
  const ey = Math.min(fy, 1 - fy) + warp;
  const edgeDist = Math.min(ex * 1.15, ey);
  const mortar = 1 - smooth(clamp01((edgeDist - 0.032) / 0.055));
  const bevel = smooth(clamp01((edgeDist - 0.03) / 0.14));
  return { row, col, id, mortar, bevel, fx, fy };
}

export function createFantasyFloorPBR(site: M2Site): FloorPBRSet {
  if (site === 'pass') {
    const stoneA = hexRgb(0xb27e60);
    const stoneB = hexRgb(0x9a674d);
    const stoneC = hexRgb(0xc08c6a);
    const mortarC = hexRgb(0x5d3d30);
    const mossC = hexRgb(0x5c7549);
    const leafR = hexRgb(0xc85336);
    const leafG = hexRgb(0xdf8840);
    return buildPBRTextures(
      SIZE,
      (u, v) => {
        const b = stoneBond(u, v, 5, 4, 11);
        const grain = fbm(u, v, 12, 23, 3);
        const micro = periodicNoise(u, v, 32, 41);
        let rgb = mixRgb(stoneB, b.id > 0.65 ? stoneC : stoneA, 0.35 + 0.65 * b.id);
        rgb = mixRgb(rgb, stoneB, grain * 0.36);
        // Subtle moss creeps along some shadowed mortar joints
        const mossMask = b.mortar * smooth(clamp01((fbm(u, v, 8, 71, 2) - 0.44) / 0.25));
        const jointCol = mixRgb(mortarC, mossC, mossMask * 0.72);
        rgb = mixRgb(rgb, jointCol, b.mortar * 0.88);
        // Scattered autumn maple leaves (storybook warmth)
        const lx = u * 4 - Math.floor(u * 4) - 0.5;
        const ly = v * 4 - Math.floor(v * 4) - 0.5;
        const lId = hash2(Math.floor(u * 4), Math.floor(v * 4), 4, 97);
        const lDist = Math.hypot(lx - (lId - 0.5) * 0.45, ly - (((lId * 7) % 1) - 0.5) * 0.45);
        const hasLeaf = lId > 0.58 && lDist < 0.085;
        let rough = lerp(0.84 + micro * 0.09, 0.96, b.mortar);
        let h = b.bevel * 0.75 + grain * 0.18 + micro * 0.07 - b.mortar * 0.42;
        if (hasLeaf) {
          rgb = mixRgb(rgb, lId > 0.78 ? leafR : leafG, 0.72);
          rough = 0.74;
          h += 0.06;
        }
        return { rgb, h, rough };
      },
      2.6,
      0.34,
      0.94,
      0.9
    );
  }

  if (site === 'snow') {
    const crest = hexRgb(0xd2e3f1);
    const mid = hexRgb(0xb2cde2);
    const hollow = hexRgb(0x88aecb);
    const pebble = hexRgb(0x5c7186);
    const iceSheen = hexRgb(0xc5ebf7);
    return buildPBRTextures(
      SIZE,
      (u, v) => {
        const drift = fbm(u * 1 + v * 0.25, v, 4, 31, 3);
        const ripple = 0.5 + 0.5 * Math.sin((u * 3 + v * 2) * Math.PI * 2 + drift * 2.2);
        const sparkle = periodicNoise(u, v, 32, 53);
        let rgb = mixRgb(hollow, mid, smooth(clamp01(drift * 1.15)));
        rgb = mixRgb(rgb, crest, smooth(clamp01((drift + ripple * 0.25 - 0.45) / 0.45)));
        // Glazed ice patches give gentle specular sparkle without bleaching white
        const glaze = smooth(clamp01((sparkle - 0.74) / 0.22));
        rgb = mixRgb(rgb, iceSheen, glaze * 0.28);
        // Scattered frost-washed highland pebbles near drift troughs
        const cellX = Math.floor(u * 6);
        const cellY = Math.floor(v * 6);
        const pid = hash2(cellX, cellY, 6, 83);
        const dPebble = Math.hypot((u * 6 - cellX) - (0.3 + pid * 0.4), (v * 6 - cellY) - (0.3 + ((pid * 5) % 1) * 0.4));
        const stone = pid > 0.76 && dPebble < 0.095 ? 1 - dPebble / 0.095 : 0;
        rgb = mixRgb(rgb, pebble, stone * 0.75);
        const h = drift * 0.65 + ripple * 0.2 + stone * 0.25;
        const rough = lerp(0.88 - glaze * 0.36, 0.82, stone);
        return { rgb, h, rough };
      },
      2.1,
      0.28,
      0.86,
      0.75
    );
  }

  if (site === 'hall') {
    const sapphireSlate = hexRgb(0x374166);
    const coolSlate = hexRgb(0x464e70);
    const warmSlate = hexRgb(0x524c66);
    const mortarDark = hexRgb(0x23263d);
    const goldInlay = hexRgb(0x9e814d);
    return buildPBRTextures(
      SIZE,
      (u, v) => {
        const b = stoneBond(u, v, 4, 4, 67);
        const chiselled = fbm(u, v, 16, 101, 3);
        const fine = periodicNoise(u, v, 32, 113);
        let rgb = b.id > 0.64 ? warmSlate : b.id > 0.28 ? coolSlate : sapphireSlate;
        rgb = mixRgb(rgb, chiselled > 0.5 ? warmSlate : sapphireSlate, Math.abs(chiselled - 0.5) * 0.75);
        // Satin bronze-gold border inlay frames selected major ashlar courses
        const inlayBand = ((b.row + b.col) % 2 === 0)
          ? smooth(1 - Math.abs(b.mortar - 0.52) / 0.22)
          : 0;
        rgb = mixRgb(rgb, mortarDark, b.mortar * 0.92);
        rgb = mixRgb(rgb, goldInlay, inlayBand * 0.72);
        const h = b.bevel * 0.72 + chiselled * 0.16 + fine * 0.08 - b.mortar * 0.48 + inlayBand * 0.1;
        const rough = lerp(lerp(0.84 + fine * 0.07, 0.96, b.mortar), 0.42, inlayBand * 0.8);
        return { rgb, h, rough };
      },
      2.8,
      0.38,
      0.88,
      0.95
    );
  }

  // 'summit' (L8): Warm cloud-temple travertine marble & golden sandstone pavers
  const marbleCream = hexRgb(0xcfb89c);
  const sandstoneGold = hexRgb(0xbc916c);
  const roseBorder = hexRgb(0xa47469);
  const mortarWarm = hexRgb(0x694847);
  const goldRosette = hexRgb(0xdca955);
  return buildPBRTextures(
    SIZE,
    (u, v) => {
      const b = stoneBond(u, v, 4, 4, 139);
      const swirl = fbm(u * 2 + fbm(u, v, 6, 151, 2) * 0.35, v * 2, 8, 163, 3);
      const checker = (b.row + b.col) & 1;
      let rgb = mixRgb(marbleCream, sandstoneGold, checker ? 0.62 : 0.18 + b.id * 0.25);
      rgb = mixRgb(rgb, roseBorder, (1 - swirl) * 0.26);
      // Small carved corner rosettes at tile intersections
      const cornerD = Math.hypot(Math.min(b.fx, 1 - b.fx), Math.min(b.fy, 1 - b.fy));
      const rosette = cornerD < 0.13 ? smooth(1 - cornerD / 0.13) : 0;
      rgb = mixRgb(rgb, mortarWarm, b.mortar * 0.86);
      rgb = mixRgb(rgb, goldRosette, rosette * 0.78);
      const h = b.bevel * 0.7 + swirl * 0.14 - b.mortar * 0.45 + rosette * 0.14;
      const rough = lerp(lerp(0.79 + swirl * 0.11, 0.95, b.mortar), 0.4, rosette * 0.85);
      return { rgb, h, rough };
    },
    2.5,
    0.36,
    0.88,
    0.88
  );
}

/** L7 Woven Royal Cobalt & Gold Damask Carpet PBR. */
export function createRoyalCarpetPBR(): FloorPBRSet {
  const indigoVelvet = hexRgb(0x21397a);
  const cobaltWeave = hexRgb(0x344e99);
  const goldThread = hexRgb(0xf1be56);
  const ivorySilk = hexRgb(0xf5e8c8);
  return buildPBRTextures(
    SIZE,
    (u, v) => {
      const edgeU = Math.min(u, 1 - u);
      const edgeV = Math.min(v, 1 - v);
      const weave = 0.5 + 0.5 * Math.sin(u * Math.PI * 160) * Math.sin(v * Math.PI * 220);
      const nap = fbm(u, v, 12, 211, 2);
      const borderBand = (edgeU > 0.035 && edgeU < 0.088) || (edgeV > 0.02 && edgeV < 0.052) ? 1 : 0;
      const trimLine = (edgeU > 0.108 && edgeU < 0.125) ? 1 : 0;
      // 3 repeating center royal diamonds
      const repV = ((v - 0.12) / 0.76) * 3;
      const inMid = v > 0.12 && v < 0.88;
      const dv = (repV - Math.floor(repV)) - 0.5;
      const du = (u - 0.5) * 1.65;
      const diamond = inMid ? Math.abs(du) + Math.abs(dv) : 9;
      const motif = diamond < 0.28 && diamond > 0.2 ? 1 : diamond < 0.1 ? 0.65 : 0;
      let rgb = mixRgb(indigoVelvet, cobaltWeave, 0.3 + weave * 0.35 + nap * 0.25);
      if (borderBand || trimLine) rgb = mixRgb(goldThread, ivorySilk, trimLine * 0.45);
      if (motif > 0) rgb = mixRgb(rgb, motif > 0.8 ? goldThread : cobaltWeave, motif);
      const metallicMask = Math.max(borderBand, trimLine, motif > 0.8 ? 1 : 0);
      const h = 0.35 + weave * 0.25 + metallicMask * 0.35;
      const rough = lerp(0.84 + nap * 0.08, 0.46, metallicMask);
      return { rgb, h, rough };
    },
    2.2,
    1,
    0.85,
    0.7,
    false
  );
}

/** L8 Carved Bas-Relief Sun-Dragon Courtyard Medallion PBR. */
export function createSunSealPBR(): FloorPBRSet {
  const marbleBase = hexRgb(0xd0b99c);
  const darkEnamel = hexRgb(0x463961);
  const roseEnamel = hexRgb(0x9a5a66);
  const goldRelief = hexRgb(0xf0bd58);
  return buildPBRTextures(
    SIZE,
    (u, v) => {
      const dx = (u - 0.5) * 2;
      const dy = (v - 0.5) * 2;
      const r = Math.hypot(dx, dy);
      const theta = Math.atan2(dy, dx);
      const rayMask = Math.pow(0.5 + 0.5 * Math.cos(theta * 8), 4);
      const grain = fbm(u, v, 10, 251, 3);
      let rgb = mixRgb(marbleBase, roseEnamel, grain * 0.22);
      let h = 0.35 + grain * 0.12;
      let rough = 0.84;

      if (r > 0.9 && r < 0.97) {
        rgb = roseEnamel;
        h = 0.22;
      } else if (r >= 0.83 && r <= 0.9) {
        rgb = goldRelief;
        h = 0.72;
        rough = 0.42;
      } else if (r > 0.73 && r < 0.83) {
        rgb = darkEnamel;
        h = 0.24;
      } else if (r >= 0.57 && r <= 0.64) {
        rgb = goldRelief;
        h = 0.75;
        rough = 0.4;
      } else if (r < 0.57 && r > 0.2) {
        const tip = 1 - Math.abs(r - 0.38) / 0.19;
        const flare = smooth(clamp01(rayMask * tip * 1.4));
        rgb = mixRgb(rgb, goldRelief, flare);
        h = lerp(h, 0.82, flare);
        rough = lerp(rough, 0.42, flare);
      } else if (r <= 0.2) {
        rgb = mixRgb(darkEnamel, goldRelief, r > 0.15 ? 0.9 : 0.2);
        h = r > 0.15 ? 0.82 : 0.48;
      }
      return { rgb, h, rough };
    },
    2.6,
    1,
    0.85,
    0.85,
    false
  );
}
