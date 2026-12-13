import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { StageBedKind, StagePicture } from '../types';
import type { WorldOptions } from './index';
import { approved, fieldAssets, fieldFiles, type Field, type Slot } from './fieldAssets';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { terrain, SOIL } from './terrain';
import { stageSun } from './lighting';
import { stageLens } from './camera';
import { skyline } from './skyline';
import { buildCourtyard } from './courtyardScenery';
import { ceramic } from './tiles';

function fieldModels(field: Field, models: GLTF[]) {
  const manifest = fieldAssets(field);
  const byName = new Map(manifest.map((spec, i) => [spec.name, models[i].scene]));
  function prop(name: string) {
    const model = byName.get(name);
    if (!model) throw new Error('Missing field prop ' + name);
    const root = model.clone(true);
    root.traverse(node => {
      if (node instanceof THREE.Mesh) node.castShadow = node.receiveShadow = true;
    });
    return root;
  }
  function optional(slot: Slot) { return approved.has(slot) ? prop(fieldFiles[slot]) : undefined; }

  function planting(kind: StageBedKind) {
    const well = kind === 'well', palm = kind === 'palm';
    const base = optional(well ? 'well' : palm ? 'dateBed' : 'roseBed');
    const plant = well ? undefined : optional(palm ? 'date' : 'rose');
    if (!base || (!well && !plant)) return;
    const dry = new THREE.Group(), grown = new THREE.Group();
    // Clone whole scenes to keep author transforms, especially the water's Y.
    const soil = base.clone(true);
    const select = (root: THREE.Object3D, name: string, hidden: string) => {
      const shown = root.getObjectByName(name), other = root.getObjectByName(hidden);
      if (!shown || !other) throw new Error('Missing bed state in ' + root.name);
      shown.visible = true;
      other.visible = false;
    };
    const empty = well ? 'well_empty' : palm ? 'palm_dry' : 'flower_dry';
    const filled = well ? 'well_filled' : palm ? 'palm_soil' : 'flower_soil';
    select(base, empty, filled);
    select(soil, filled, empty);
    dry.add(base);
    if (well) grown.add(base.clone(true), soil);
    else if (plant) grown.add(soil, plant);
    return { dry, grown, sprout: plant ?? soil };
  }
  return { prop, optional, planting };
}

// GB02. Tile coordinates are shared with the rules. Nothing outside the grid is a destination.
export function createField(kind: Field, options: WorldOptions) {
  const { scene, cols, rows, full, sun, models } = options;
  const oasis = kind === 'oasis';
  const lens = stageLens(scene, cols, rows, options.kit, false, full, options.cameraView, kind);
  const ground = terrain(scene, cols, rows, false, kind);
  const assets = fieldModels(kind, models);
  stageSun(sun, cols, rows);
  sun.shadow.autoUpdate = false;
  const stone = oasis ? assets.prop('ck-sand-rocks-g2') : undefined;
  const cliffs = assets.prop('ck-mesa-g2');
  if (!oasis) {
    cliffs.traverse(node => {
      if (node instanceof THREE.Mesh && node.material instanceof THREE.MeshStandardMaterial) {
        node.material = node.material.clone();
        node.material.color.setHex(0xc9ab8d);
        node.material.roughness = .92;
        node.material.map = null;
      }
    });
    if (scene.fog instanceof THREE.Fog) scene.fog.color.setHex(0xffe8cc);
  }
  skyline(scene, false, oasis ? -1.5 : -14, cliffs, true);
  if (!oasis) {
    const baseHeight = Math.max(.01, new THREE.Box3().setFromObject(cliffs).getSize(new THREE.Vector3()).y);
    for (const [x, z, height, yaw] of [
      [17.5, -24.5, 4.1, .35], [22, -26, 4.8, -.28], [26.5, -24, 3.6, .52], [31, -27, 4.4, -.4], [20.5, -29.5, 5.1, .18],
    ] as const) {
      const rock = cliffs.clone();
      rock.traverse(node => { if (node instanceof THREE.Mesh) node.castShadow = false; });
      rock.scale.setScalar(height / baseHeight);
      rock.rotation.y = yaw;
      rock.position.set(x, Math.min(-.35, ground.height(x, z) - .35), z);
      scene.add(rock);
    }
  }
  const paints = new Map<number, THREE.MeshStandardMaterial>();
  const mesh = (geometry: THREE.BufferGeometry, color: number) => {
    if (!paints.has(color)) paints.set(color, new THREE.MeshStandardMaterial({ color, roughness: .84 }));
    const part = new THREE.Mesh(geometry, paints.get(color));
    part.castShadow = part.receiveShadow = true;
    return part;
  };
  function box(parent: THREE.Object3D, color: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    const part = mesh(new RoundedBoxGeometry(w, h, d, 1, Math.min(.04, Math.min(w, h, d) / 5)), color);
    part.position.set(x, y, z);
    parent.add(part);
    return part;
  }
  function place(root: THREE.Object3D, x: number, z: number, burial: number, scale = 1, yaw = 0) {
    root.position.set(x, ground.height(x, z) - burial, z);
    root.scale.setScalar(scale);
    root.rotation.y = yaw;
    scene.add(root);
    return root;
  }
  if (oasis && stone) {
    for (const [x, z, height] of [[-5.5, -2.25, 1.42], [5.1, -2.05, 1.42], [-5.8, .65, .51], [5.95, .46, .51]]) {
      place(stone.clone(), x, z, .045, height / 1.42, x * .27);
      ground.contact(x, z, height * .66, height * .5);
    }
  }
  const moving: ((seconds: number) => void)[] = [];
  if (oasis) {
    // The shoreline stays behind even the four-row board. Pale sand to teal water.
    const pool = new THREE.Group();
    pool.position.set(0, SOIL, -4.85);
    scene.add(pool);
    for (const [rx, rz, y, color] of [[5.28,2.31,.008,0xffda91],[5.12,2.17,.014,0x80dbbb],[4.86,1.95,.019,0x28b6ae],[4.32,1.62,.023,0x1194a6]]) {
      const disc = mesh(new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2), color);
      disc.scale.set(rx, 1, rz); disc.position.y = y;
      disc.castShadow = false; pool.add(disc);
    }
    for (let i = 0; i < 10; i++) {
      const wave = mesh(new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2), 0xa2f6e6);
      const x = Math.cos(i * 2.14) * 3.7;
      wave.scale.set(.12 + (i % 4) * .05, 1, .024);
      wave.position.set(x, .03, Math.sin(i * 4.14) * .99);
      wave.castShadow = false; pool.add(wave);
      moving.push(time => { wave.position.x = x + .15 * Math.sin(i + time * .82); });
    }
    for (const [x,z,height] of [[-4.1,-3.3,4.2],[3.95,-4.6,4.8],[5.75,-3.5,4.35]]) {
      const island = mesh(new THREE.CylinderGeometry(.63,.91,.2,14),0xecc47e);
      island.position.set(x,SOIL-.026,z); scene.add(island);
      const palm = place(assets.prop('ck-palm-g2'),x,z,-.064,1,x*.32);
      // Keep the fronds out of the neighbouring crown and the base on its island.
      palm.scale.set(1.12, height / 3.1, 1.12);
      ground.contact(x,z,.83,.65);
    }
    for (let i = 0; i < 13; i++) {
      const angle = Math.PI * 2 * i / 13;
      const x = Math.cos(angle) * 5.13, z = -4.85 + Math.sin(angle) * 2.14;
      const reeds = assets.optional('reeds') ?? new THREE.Group();
      if (!reeds.children.length) {
        for (let j = -2; j <= 2; j++) {
          const frond = mesh(new THREE.ConeGeometry(.048, .45 - Math.abs(j) * .06, 5), j % 2 ? 0x427b46 : 0x91bd45);
          frond.position.set(j*.066,.21-Math.abs(j)*.033,0); frond.rotation.z = -j*.25; reeds.add(frond);
        }
      }
      place(reeds,x,z,.025,1,angle);
      moving.push(time => { reeds.rotation.z = .058 * Math.sin(time*1.4 + i); });
    }
    for (const [x,z] of [[-11,-13],[-5,-17],[5,-14],[12,-16]]) place(cliffs.clone(),x,z,.27,1,x*.23);
    // Warm desert foreground rim outcrops (4 authored boulder + reed + base-clustered scree groups, z >= rows / 2 + 0.88).
    const front = rows / 2;
    const clusters = [
      { bx: -(cols / 2 + .45), bz: front + .90, bh: .48, byaw: .55, rx: .52, rz: .10, rs: .95, ryaw: .35 },
      { bx: cols / 2 + .48, bz: front + .88, bh: .46, byaw: -.62, rx: -.50, rz: .10, rs: .90, ryaw: -.42 },
      { bx: -2.55, bz: front + 2.18, bh: .36, byaw: 1.15, rx: .48, rz: .08, rs: .82, ryaw: .75 },
      { bx: 2.75, bz: front + 2.15, bh: .34, byaw: -.95, rx: -.46, rz: .08, rs: .85, ryaw: -.68 },
    ] as const;
    clusters.forEach((c, ci) => {
      if (stone) {
        place(stone.clone(), c.bx, c.bz, .035, c.bh / 1.42, c.byaw);
        ground.contact(c.bx, c.bz, c.bh * .64, c.bh * .48);
      }
      const tuft = assets.optional('reeds');
      if (tuft) {
        place(tuft, c.bx + c.rx, c.bz + c.rz, .025, c.rs, c.ryaw);
        moving.push(time => { tuft.rotation.z = .052 * Math.sin(time * 1.45 + ci + 3); });
      }
    });
    const pebbleGeo = new THREE.DodecahedronGeometry(.062, 0);
    const pebbles = new THREE.InstancedMesh(pebbleGeo,
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .92, flatShading: true }), clusters.length * 7);
    pebbles.receiveShadow = true;
    const pMat = new THREE.Matrix4(), pRot = new THREE.Quaternion(), pPos = new THREE.Vector3(), pScale = new THREE.Vector3();
    const pColor = new THREE.Color(), pEuler = new THREE.Euler();
    const tones = [0xd68c54, 0xc97b45, 0xe0a169, 0xbfa078] as const;
    let pIdx = 0;
    clusters.forEach((c, ci) => {
      for (let k = 0; k < 7; k++) {
        const angle = (k / 7) * Math.PI * 2 + ci * .85 + (k % 2) * .22;
        const radius = .32 + (k % 3) * .17 + (ci % 2) * .04;
        const px = c.bx + Math.cos(angle) * radius;
        const pz = c.bz + Math.sin(angle) * (radius * .78);
        pPos.set(px, ground.height(px, pz) - .008, pz);
        pEuler.set((k % 5) * .24, angle, (k % 3) * .19);
        pRot.setFromEuler(pEuler);
        const rScale = .56 + (k % 4) * .20;
        pScale.set(rScale * 1.25, rScale * .50, rScale * .95);
        pMat.compose(pPos, pRot, pScale);
        pebbles.setMatrixAt(pIdx, pMat);
        pebbles.setColorAt(pIdx++, pColor.setHex(tones[(ci + k) % tones.length]!));
      }
    });
    pebbles.instanceMatrix.needsUpdate = true;
    if (pebbles.instanceColor) pebbles.instanceColor.needsUpdate = true;
    pebbleGeo.addEventListener('dispose', () => pebbles.dispose());
    scene.add(pebbles);
  }
  const court = oasis ? undefined : buildCourtyard({ scene, ground, optional: assets.optional, full });
  ground.finish();

  // One batch per ground state; only update matrices when planting or resetting.
  const cap = (grass: boolean) => {
    const top = new THREE.InstancedMesh(ceramic(false, grass ? 'grass' : kind),
      new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.85 }),cols*rows);
    top.name = grass ? 'Oasis grass' : 'Ceramic path';
    top.receiveShadow=top.castShadow=true;
    top.count = 0; top.frustumCulled=false; scene.add(top);
    top.geometry.addEventListener('dispose',()=>top.dispose());
    return top;
  };
  const path=cap(false), grass=oasis ? cap(true) : undefined;
  const matrix=new THREE.Matrix4();
  const loc = (x:number,y:number) => new THREE.Vector3(x-(cols-1)/2,0,y-(rows-1)/2);
  function markPits(first: StagePicture) {
    first.cells.forEach((row,y)=>row.forEach((cell,x)=>{
      const pos=loc(x,y);
      if (cell.rock && stone) {
        const boulder = stone.clone();
        boulder.position.copy(pos); boulder.position.y = -.29;
        boulder.scale.setScalar(.66 / 1.42);
        // The sand cluster is 2.09 wide. Leave the bevel visible around the rock.
        if (oasis) boulder.scale.x = boulder.scale.z = .76 / 2.09;
        scene.add(boulder);
      }
      if (!cell.bridge) return;
      const socket = new THREE.Group();
      socket.name = cell.bridge.pit ? 'Round pit' : 'Broken span';
      socket.position.copy(pos);
      if (cell.bridge.pit) {
        const hole = mesh(new THREE.CylinderGeometry(.44, .44, .17, 36), 0x242b36);
        hole.position.y = -.119; socket.add(hole);
        const rim = mesh(new THREE.TorusGeometry(.431, .043, 6, 32), 0xffc466);
        rim.rotation.x = Math.PI / 2; rim.position.y = -.05; socket.add(rim);
      } else {
        box(socket, 0x242b36, 0, -.135, 0, .985, .14, .98);
        for (const side of [-1, 1]) {
          box(socket, 0x536573, 0, -.082, side * .453, .98, .11, .083);
          for (const i of [-1, 0, 1]) box(socket, 0xffc466, i * .28, -.022, side * .453, .135, .01, .065);
        }
      }
      scene.add(socket);
    }));
  }
  let previous: StagePicture | undefined, lastShadow = -1;
  const update = (now: StagePicture, time: number, canvas: HTMLCanvasElement) => {
    // Keep one intermediate view even when a late frame spans the whole 360 ms turn.
    lens.tickCamera(.5);
    if(previous !== now) {
      path.count=0;
      if(grass)grass.count=0;
      let planted = 0;
      now.cells.forEach((row,y)=>row.forEach((cell,x)=>{
        if(!cell.tile)return;
        if (cell.bed && cell.bed.state !== 'dry') planted++;
        const target=grass&&cell.ground==='grass'?grass:path;
        target.setMatrixAt(target.count++,matrix.makeTranslation(x-(cols-1)/2,0,y-(rows-1)/2));
      }));
      path.instanceMatrix.needsUpdate=true;
      if (grass) {
        grass.instanceMatrix.needsUpdate = true;
        canvas.dataset.grass = String(grass.count);
        canvas.dataset.planted = String(planted);
      }
      previous=now;sun.shadow.needsUpdate=true;
    }
    if (full) for (const tick of moving) tick(time);
    court?.update(now, time, canvas);
    if (!full || now.pose!=='idle' || time-lastShadow>.14) { sun.shadow.needsUpdate=true;lastShadow=time; }
  };
  return {camera:lens.camera,resize:lens.resize,setCameraView:lens.setCameraView,markPits,update,planting:assets.planting};
}
