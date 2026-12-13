import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { guardianTasks } from './tasks-guardians';
import { frostTasks, unrollProgram } from './tasks-frost';
import { castleTasks } from './tasks-castle';
import { dragonTasks } from './tasks-dragon';
import { readBoard, startState, tap } from './rules';
import { GUARDIAN_THEME } from './guardianStage';
import { FROST_THEME } from './frostStage';
import { CASTLE_THEME, castlePicture } from './castleStage';
import { DRAGON_THEME, dragonPicture } from './dragonStage';
import { CASTLE_BEAT_MS, KEY_AT, KEY_BEAT_MS, OPEN_AT, OPEN_BEAT_MS, castleBeatMs, castleFrame } from '../../stage-kit/castleMotion';
import { RELAY_MS } from '../../stage-kit/dragonMotion';
import { approved, dimensions, m2ContractSpecs, needsRearView, normalizeProp, rearMarker } from '../../stage-kit/world3d/m2/assets';
import { createFantasyFloorPBR, createM2, createRoyalCarpetPBR, createSunSealPBR } from '../../stage-kit/world3d/m2';

function hexLuminance(hex: string) {
  const c = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map(i => {
    const v = parseInt(c.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(a: string, b: string) {
  const [l1, l2] = [hexLuminance(a), hexLuminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

describe('GB03 · M2-v2 routes, timings, contract & HUD contrast', () => {
  const tasks = [
    ...guardianTasks.map(task => ({ ...task, program: task.solution })),
    ...frostTasks,
    ...castleTasks,
    ...dragonTasks,
  ];

  it.each(tasks)('$id completes with only its declared dock actions', task => {
    const board = readBoard(task);
    let state = startState(board);
    const moves = unrollProgram(task.program);
    expect(moves).toEqual(task.solution);
    expect(moves).toHaveLength(task.fewest);
    for (const move of moves) {
      expect(task.keys).toContain(move);
      expect(state.won).toBe(false);
      state = tap(board, state, move).state;
    }
    expect(state.at).toEqual(board.flag);
    expect(state.won).toBe(true);
    expect(state.bumps).toBe(0);
  });

  it.each([5, 8])('separates the L7 rear marker from the starting helmet on task %i', n => {
    const board = readBoard(castleTasks[n - 1]);
    const first = castlePicture(board, startState(board), 'up', 0, []);
    expect(needsRearView(first)).toBe(true);
    expect(rearMarker(first, { x: 0, y: 0 })).toBe(true);
  });

  it.each([4, 5, 6, 7, 10, 11, 12])('maps L8 X correctly on task %i', n => {
    const board = readBoard(dragonTasks[n - 1]);
    const p = dragonPicture(board, startState(board), 'right', 0, []);
    const x = p.cells.flat().find(c => c.hearth || c.crab);
    expect(!!x?.hearth).toBe(n === 12);
    expect(!!x?.crab).toBe(n !== 12);
  });

  it('implements GB03-M2-v2 L7 key/door (850/1050ms) & L8 hearth relay (1100ms) timings', () => {
    expect(KEY_BEAT_MS).toBe(850);
    expect(OPEN_BEAT_MS).toBe(1050);
    expect(CASTLE_BEAT_MS).toBe(1050);
    expect(castleBeatMs('take')).toBe(850);
    expect(castleBeatMs('unlock')).toBe(1050);
    expect(RELAY_MS).toBe(1100);

    const midPick = castleFrame('take', KEY_AT + 220);
    expect(midPick.arc).toBeGreaterThan(0);
    expect(midPick.show).toBeGreaterThan(0);
    expect(castleFrame('take', KEY_BEAT_MS).show).toBe(0);

    const midOpen = castleFrame('unlock', OPEN_AT + 220);
    expect(midOpen.glow).toBeGreaterThan(0);
    expect(midOpen.swing).toBeGreaterThan(0.5);
    expect(castleFrame('unlock', OPEN_BEAT_MS).clear).toBe(1);
  });

  it('registers all 28 m2-asset-contract-v2 slots and normalizes G7 props without double scaling', () => {
    expect(m2ContractSpecs).toHaveLength(28);
    for (const spec of m2ContractSpecs) {
      expect(spec.targetHeight).toBeGreaterThan(0);
      expect(spec.maxTris).toBeGreaterThan(0);
      expect(spec.anchor).toBe('XZ=0,0;minY=0');
    }
    const raw = new THREE.Mesh(new THREE.BoxGeometry(2, 4, 2));
    raw.position.set(3, 5, -2);
    const holder = new THREE.Group();
    holder.add(raw);
    normalizeProp(holder, 4.6);
    const bounds = new THREE.Box3().setFromObject(holder, true);
    const center = bounds.getCenter(new THREE.Vector3());
    expect(bounds.max.y - bounds.min.y).toBeCloseTo(4.6, 4);
    expect(bounds.min.y).toBeCloseTo(0, 4);
    expect(center.x).toBeCloseTo(0, 4);
    expect(center.z).toBeCloseTo(0, 4);
  });

  it('points the L6 snow flag strictly inward (-X when on right edge)', () => {
    const board = readBoard(frostTasks[11]);
    const scene = new THREE.Scene();
    const sun = new THREE.DirectionalLight();
    const m2 = createM2('snow', {
      scene,
      cols: board.width,
      rows: board.height,
      sun,
      full: false,
      cave: false,
      kit: 1.32,
      cameraView: 'story',
      models: [],
      fit: () => ({ holder: new THREE.Group() }),
    });
    const flag = new THREE.Group();
    m2.placeFlag(flag, board.flag);
    expect(flag.rotation.y).toBeCloseTo(Math.PI / 2, 4);
  });

  it('QA Low #1: enforces WCAG >=4.5:1 key HUD chip contrast in LoopPicker.css', () => {
    const css = readFileSync(new URL('./LoopPicker.css', import.meta.url), 'utf8');
    const baseBlock = css.match(/\.ck-key-count\s*\{([^}]*)\}/)?.[1] ?? '';
    const heldBlock = css.match(/\.ck-key-count\[data-held\]\s*\{([^}]*)\}/)?.[1] ?? '';
    const bg = (block: string) => block.match(/(?:^|[;\s])background:\s*(#[0-9a-fA-F]{6})/)?.[1];
    const fg = (block: string) => block.match(/(?:^|[;\s])color:\s*(#[0-9a-fA-F]{6})/)?.[1];
    expect(bg(baseBlock) && fg(baseBlock)).toBeTruthy();
    expect(bg(heldBlock) && fg(heldBlock)).toBeTruthy();
    expect(contrastRatio(bg(baseBlock)!, fg(baseBlock)!)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(bg(heldBlock)!, fg(heldBlock)!)).toBeGreaterThanOrEqual(4.5);
  });

  it('mounts all 29/29 M2-A + M2-B G7 GLBs + reuse crab/crate with matching SHA-256 hashes', () => {
    const expected: Record<string, string> = {
      'characters/ck-stone-guardian.glb': '04e72ccf08f6dc8875e89dd015149de0bba628bb33894bfb7ab3d2be96f1b14b',
      'props/ck-pass-maple.glb': '942681a8cb3dda20a8b8a2b437a31542e87d78779db627b32b585b5c6197df98',
      'props/ck-pass-shrine.glb': '55de86b5542611419477e2600a199270e77a640b539e24d66764ff1aec7f37ec',
      'props/ck-pass-stone-lamp.glb': 'ae4a237892475b133cc8df779453a5c82c2e2585e1be41b7e8d2d91d47495049',
      'props/ck-pass-outer-lantern.glb': '5c34488390700156f3cf54f1ba2c7bfaf14d79afefa4d28c83377b6f7d881ba1',
      'props/ck-frost-snow-pine.glb': '0776f02ae1be7a292df6be54562b2d817470a8b35b08852e12c2f38861194057',
      'props/ck-frost-lodge.glb': '68f681c3dda08f22f908b90f29d154a3578f6f933de3569c1fe603b98474bf23',
      'props/ck-frost-pennant.glb': 'fa1b90662a11732ee69f3fe66a6ed2638bf4e6c60b17c10beb40dadc8a5a1db5',
      'props/ck-frost-sign.glb': '86c3677ad5c23e612806031792c8969db1fcdd40d9058cfff6c52887e610d461',
      'props/ck-frost-crystals.glb': '5118f1f8d2e83f54a53e70f43cc4ece33e8223ae3d9a72dfb43abc2522d3441f',
      'props/ck-frost-ice-intact.glb': 'ee1fa482ac60acbc77f0bcf0639ad048973e7d945be89187564cc08600166a73',
      'props/ck-frost-ice-cracked.glb': '89eba04df6bc76f74b0cee801af5ea67869e9c10a6eb18a2f5faf8fe126bc559',
      'props/ck-frost-ice-broken.glb': 'edd09f74f7db512fc3a0a8b10d29866ec01172595399129270cad7a841438707',
      'props/ck-frost-ridge.glb': '6c1418db55516544911b46c92f6c6d159a55ede86ee8a873ff5bb3d4d694ead0',
      'props/ck-castle-arcade.glb': '2b72e5bd72241617ed5bcd6c89c005dc35b0e7c4464f02ea653174635099dcc8',
      'props/ck-castle-watchtower.glb': '305c8a384ccc5178be0cd0e83e9eec443f2f53d793b561a1c2bc6bc6fb469703',
      'props/ck-castle-chart-desk.glb': '91feff050dd038c3ddf97ae16b10c7b14aa42d5e1fa06a5f0aa9a36143fc6f89',
      'props/ck-castle-treasury.glb': 'c790e1c8c1db61710293fbcc4258ba2bb295264f3474d0fd437f890990ac84d8',
      'props/ck-castle-armor-stand.glb': '085f922e544a720f179429827febed29f9ddcdd79d27102ea755193c569a5161',
      'props/ck-castle-brazier.glb': 'a017a95df5f78dc1ef8d9cb4c29ef3d8202fec28286f721357aa5a13ced6f627',
      'props/ck-castle-key-v2.glb': '0a612bd6c22cef5cefff2cef96b428a907ee8002f94b530eb325ac6145c726d8',
      'props/ck-castle-twin-gate.glb': '156a5d7e84a83824f17d0dfb410e9c2317c8339f77ac4362da2359a516fe0c76',
      'props/ck-dragon-sanctuary.glb': '9461885b8450c99b0fe959df04fde85217d7a9d3132cbff87f4d979db0ccae7b',
      'props/ck-dragon-spire.glb': '5a859a48d903c32fcd35020ba9bad924adbb83e24d6d6df917614f013f1bd180',
      'props/ck-dragon-signal-bowl.glb': 'd8ceefcbfac1726b3c79523a24cfadfc73ed969f8f782f3ef4b1949edae087b8',
      'props/ck-dragon-fg-brazier.glb': 'e8221b5c61fae01e78eef0fda29cac987392d53ea90517dd4299fcb245adb8bd',
      'props/ck-dragon-hearth.glb': 'e2517f6230b4d3c339e1c5f5bb0271a18b41fd2385ab4fa1dc0f7c4d40c048c8',
      'props/ck-dragon-cloud-bridge.glb': '1736d39dd23867f0afef42a4443eb9cde20e0c60d4e7772b71823631034051e1',
      'characters/ck-lantern-dragon.glb': 'd4a98ae2f5ea545127f073a8d36ec38c2ff2303672cbcac459b7e20dc29fbe23',
      'characters/ck-cave-crab.glb': '4aae4e45ced78c259284d6b5c52f4782bb695f9404eb7dcf6f0c8a0d8944a70f',
      'props/ck-court-crate.glb': '4bf9d600d12d558800e93a384df25b0810bd240bb839a1a3d26cf45f9b11baf7',
    };
    for (const [rel, sha] of Object.entries(expected)) {
      const bytes = readFileSync(new URL('../../../../../public/ck8-kit/' + rel, import.meta.url));
      const actual = createHash('sha256').update(bytes).digest('hex');
      expect(actual, rel).toBe(sha);
    }
    expect(Object.keys(approved).sort()).toEqual([
      'arcade', 'armorStand', 'brazier', 'chartDesk', 'cloudBridge', 'crystalBank',
      'fgBrazier', 'goldKey', 'lodge', 'maple', 'outerLantern', 'pennant', 'sanctuary',
      'shrine', 'signalBowl', 'snowSign', 'spire', 'stoneLamp', 'treasury', 'twinGate', 'watchtower',
    ]);
    expect(dimensions.fgBrazier).toBe(1.08);
    expect(GUARDIAN_THEME.block?.name).toBe('ck-court-crate');
    expect(FROST_THEME.frost?.wall.slice(0, 3).map(a => a.name)).toEqual([
      'ck-frost-ice-intact', 'ck-frost-ice-cracked', 'ck-frost-ice-broken',
    ]);
    expect(CASTLE_THEME.castle?.key.name).toBe('ck-castle-key-v2');
    expect(CASTLE_THEME.castle?.door.name).toBe('ck-castle-twin-gate');
    expect(DRAGON_THEME.tower?.tower.name).toBe('ck-dragon-sanctuary');
    expect(DRAGON_THEME.tower?.dragon.name).toBe('ck-lantern-dragon');
    expect(DRAGON_THEME.tower?.hearth.name).toBe('ck-dragon-hearth');
    expect(DRAGON_THEME.crab?.name).toBe('ck-cave-crab');
  });

  it.each(['pass', 'snow', 'hall', 'summit'] as const)('builds non-flat Stylized Fantasy PBR floor maps for %s', site => {
    const floor = createFantasyFloorPBR(site);
    expect(floor.map).toBeInstanceOf(THREE.Texture);
    expect(floor.normalMap).toBeInstanceOf(THREE.Texture);
    expect(floor.roughnessMap).toBeInstanceOf(THREE.Texture);
    expect(floor.stats.albedoStdDev).toBeGreaterThan(0.02);
    expect(floor.stats.normalXYDeviation).toBeGreaterThan(0.01);
    expect(floor.stats.roughnessStdDev).toBeGreaterThan(0.015);
    floor.map.dispose();
    floor.normalMap.dispose();
    floor.roughnessMap.dispose();
  });

  it('builds rich PBR materials for L7 Royal Carpet and L8 Sun-Dragon Medallion', () => {
    for (const pbr of [createRoyalCarpetPBR(), createSunSealPBR()]) {
      expect(pbr.stats.albedoStdDev).toBeGreaterThan(0.03);
      expect(pbr.stats.normalXYDeviation).toBeGreaterThan(0.01);
      expect(pbr.stats.roughnessStdDev).toBeGreaterThan(0.02);
      pbr.map.dispose();
      pbr.normalMap.dispose();
      pbr.roughnessMap.dispose();
    }
  });

  it.each([
    { site: 'pass' as const, task: guardianTasks[11], width: 390, height: 844 },
    { site: 'snow' as const, task: frostTasks[11], width: 390, height: 844 },
    { site: 'hall' as const, task: castleTasks[11], width: 390, height: 844 },
    { site: 'summit' as const, task: dragonTasks[11], width: 390, height: 844 },
    { site: 'snow' as const, task: frostTasks[11], width: 320, height: 640 },
    { site: 'hall' as const, task: castleTasks[11], width: 1440, height: 900 },
  ])('$site frames $width x $height cleanly at 17.3 deg with >=24px mobile clearance and edge-to-edge desktop floor', ({ site, task, width, height }) => {
    const board = readBoard(task);
    const scene = new THREE.Scene();
    const sun = new THREE.DirectionalLight();
    const m2 = createM2(site, {
      scene,
      cols: board.width,
      rows: board.height,
      sun,
      full: false,
      cave: false,
      kit: 1.32,
      cameraView: 'story',
      models: [],
      fit: () => ({ holder: new THREE.Group() }),
    });
    m2.markPits({
      at: board.start,
      spawn: board.start,
      facing: 'right',
      pose: 'idle',
      run: 0,
      bumpBeat: 0,
      won: false,
      walked: [],
      cells: Array.from({ length: board.height }, (_, y) =>
        Array.from({ length: board.width }, (_, x) => ({
          tile: true,
          flag: x === board.flag.x && y === board.flag.y,
        }))),
    });
    m2.resize(width, height);
    const cam = m2.camera;
    const pitchDeg = Math.asin(cam.position.y / cam.position.length()) * 180 / Math.PI;
    expect(pitchDeg).toBeCloseTo(17.3, 1);
    const ground = scene.getObjectByName('stage-shadow-ground') as THREE.Mesh;
    const groundMat = ground.material as THREE.MeshStandardMaterial;
    expect(groundMat.map).toBeTruthy();
    expect(groundMat.normalMap).toBeTruthy();
    expect(groundMat.roughnessMap).toBeTruthy();

    if (width < height) {
      const bottom = height - 164;
      let maxFrontY = -Infinity;
      const p = new THREE.Vector3();
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          p.set((sx * board.width) / 2, -0.21, (sz * board.height) / 2).project(cam);
          const sy = (1 - p.y) * 0.5 * height;
          if (sy > maxFrontY) maxFrontY = sy;
        }
      }
      const clearance = bottom - maxFrontY;
      expect(clearance).toBeGreaterThanOrEqual(24);
      expect(clearance).toBeLessThanOrEqual(125);
    } else {
      const bounds = new THREE.Box3().setFromObject(ground, true);
      expect(bounds.min.x).toBeLessThan(-50);
      expect(bounds.max.x).toBeGreaterThan(50);
    }
  });
});
