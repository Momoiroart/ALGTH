import { SHARED_MODEL_URLS } from '@algorithmics/lantern-art/models';
import { canWalk } from '../lib/world';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cue } from '@algorithmics/course-sdk';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { loadWorldAsset } from './worldAsset';
import { adoptWorldHardHat, bindWorldHardHat, createWorldEnvironment, disposeWorldAsset, pickWorldPart, tweenWorldPart, worldPartCentre } from './worldEnvironment';
import { antialiasFor, createRenderLoop, pageQuality } from '@algorithmics/stage3d';
import type { PartId, SceneState, Language } from '../types';
import type { Cosmetics, Hat, Prop } from '../lib/rewards';
import { crossingReach, dyeOf, HOME_X, reactionOf, runnerX, type Verdict } from '../lib/effects';

type TravelMode = 'build' | 'walk' | 'camera';
/** GPT's rigged explorer (assets/provenance.json), its height in the world (the figure it replaces stood about 2.95) and the island top it stands on. */
const EXPLORER_URL = SHARED_MODEL_URLS.traveller;
const EXPLORER_CLOTHING_URL = SHARED_MODEL_URLS.travellerClothing;
// Activate only after the native assets and their actual-camera/contact budgets qualify.
const WORLD_ENVIRONMENT_URL = new URL('./assets/world-r12.glb', import.meta.url).href;
const WORLD_HARD_HAT_URL = new URL('./assets/hardhat-r12.glb', import.meta.url).href;
const EXPLORER_HEIGHT = 2.95, ISLAND_TOP = .18;
/** The crossing's pace per busy frame: a walk a child can follow across the bridge (about three seconds). */
const WALK_PACE = .1;
type Clip = 'idle' | 'walk' | 'run';
/** The explorer's one-shot reactions (GPT's A1 clips in explorer.glb): each plays once and returns to idle. */
type Shot = 'focus' | 'act' | 'fits' | 'look' | 'celebrate' | 'wave';
type WorldApi = { beat: (object: PartId | null) => void; travel: (mode:TravelMode) => void; move:(direction:string,active:boolean)=>void; upgrades:(ids:readonly string[])=>void; home:()=>void; simulate: (metrics?: Record<string,number>) => void; verdict: (verdict: Verdict | null) => void; ready: (running: boolean) => void; face: (object: PartId) => void; update: (state: SceneState, selected: PartId) => void; reset: () => void; cosmetics: (c: Cosmetics) => void };
export function World({ state, selected, onSelect, resetKey, lang, cosmetics, placing, onPlace, metrics, freeRoam = false, upgrades = [], focus = null, verdict = null, running = false, children }: {
  /** A7: the run's verdict once it shows (after the replay), and whether a run is in flight: the explorer reacts to both. */
  verdict?: Verdict | null; running?: boolean; state: SceneState; selected: PartId;
  /** An overlay over the world's corner (the new look's Wun still), decorative. */
  children?: ReactNode;
  /** "Watch it build": the part the replay's step changes (a new step each time), null when no replay runs. */
  focus?: { object: PartId; step: number } | null; onSelect: (id: PartId) => void; resetKey: number; lang: Language; cosmetics: Cosmetics; freeRoam?:boolean; upgrades?: readonly string[]; metrics?: Record<string,number>; placing?: string | null; onPlace?: (id: string, x: number, z: number, rotation?: number) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<WorldApi | null>(null);
  const select = useRef(onSelect);
  select.current = onSelect;
  const placement = useRef({ placing, onPlace }); placement.current = { placing, onPlace };
  const [mode,setMode]=useState<TravelMode>('build');
  const [position,setPosition]=useState({x:-9,z:0});
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const container = host.current!;
    let renderer: THREE.WebGLRenderer;
    // The shared rules (student-side motion plan §3, Luau 1): the page's tier ceiling and its sharpness cap (set by the
    // loop below), drawing only when something moves, shadows on High and Medium only.
    try { renderer = new THREE.WebGLRenderer({ antialias: antialiasFor(), alpha: true }); }
    catch { setFailed(true); return; }
    renderer.shadowMap.enabled = pageQuality.tier !== 'low';
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.setClearColor('#dceef4', 1);
    renderer.domElement.setAttribute('aria-label', lang === 'en' ? 'Bridge scene. Select objects using Explorer below.' : 'ฉากสะพาน เลือกวัตถุได้จาก Explorer ด้านล่าง');
    container.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog('#dceef4', 42, 95);
    const camera = new THREE.PerspectiveCamera(37, 1, .1, 120);
    const home = new THREE.Vector3(19, 20, 26);
    camera.position.copy(home);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0, 0);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 18;
    controls.maxDistance = freeRoam ? 65 : 45;
    controls.maxPolarAngle = Math.PI / 2.3;
    controls.update();
    let orbiting = false;
    controls.addEventListener('start', () => { orbiting = true; busy(); });
    controls.addEventListener('end', () => { orbiting = false; });
    const skyLight=new THREE.HemisphereLight('#f4fbff', '#87aa76', 2.3);scene.add(skyLight);
    const sun = new THREE.DirectionalLight('#ffffff', 3);
    sun.position.set(-6, 18, 12); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18 });
    sun.shadow.normalBias = .05;
    scene.add(sun);
    const materials: THREE.Material[] = [];
    const geometries: THREE.BufferGeometry[] = [];
    const legacyEnvironment = new THREE.Group(); scene.add(legacyEnvironment);
    const abort = new AbortController();
    let environment: ReturnType<typeof createWorldEnvironment> | null = null;
    let authoredHat: ReturnType<typeof adoptWorldHardHat> | null = null;
    const cube = (w: number, h: number, d: number, color: string, x: number, y: number, z: number) => {
      const geometry = new THREE.BoxGeometry(w, h, d); geometries.push(geometry);
      const material = new THREE.MeshStandardMaterial({ color, roughness: .85 }); materials.push(material);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true;
      legacyEnvironment.add(mesh); return mesh;
    };
    const ground = cube(150, .3, 150, '#a9cbd3', 0, -4.8, 0);
    ground.castShadow = false;
    const grid = new THREE.GridHelper(120, 60, '#87aa76', '#94b7b7');
    grid.position.y = -4.6; scene.add(grid);
    // Floating islands and their inset tops.
    for (const x of [-9, 9]) {
      cube(6.5, 2.7, 7, '#887b67', x, -1.8, 0);
      cube(6.6, .65, 7.1, '#87aa76', x, -.15, 0);
      cube(5.3, 1.2, 5.7, '#665746', x + .3, -3.2, .2);
      for (const [dx, dz] of [[-2, 2], [2, -2.1], [1.7, 2.6]]) cube(.5, .25, .7, '#bed391', x + dx, .25, dz);
    }
    let pieces: Record<PartId, THREE.Object3D> = {
      Platform: cube(5.1, .65, 3.25, '#87aa76', -2.7, -.15, 0),
      Platform2: cube(5.1, .65, 3.25, '#87aa76', 2.7, -.15, 0),
      Gate: cube(.5, 3.2, 4.6, '#5e2036', 6.8, 1.15, 0),
    };
    for (const [id, mesh] of Object.entries(pieces)) mesh.userData.partId = id;
    // Platform seams visually communicate the path even when a piece is transparent.
    for (const x of [-2.7, 2.7]) {
      const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(5.15, .7, 3.3)); geometries.push(edges);
      const mat = new THREE.LineBasicMaterial({ color: '#887b67', transparent: true, opacity: .5 }); materials.push(mat);
      const wire = new THREE.LineSegments(edges, mat); wire.position.set(x, -.15, 0); legacyEnvironment.add(wire);
    }
    const ringGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(5.35, .86, 3.5)); geometries.push(ringGeo);
    const ringMat = new THREE.LineBasicMaterial({ color: '#d14673' }); materials.push(ringMat);
    const ring = new THREE.LineSegments(ringGeo, ringMat); scene.add(ring);
    // The child's explorer as a builder (the Owner chose look B, 11 Oct 16:51; it replaces the blocky Roblox-like figure):
    // a big round head with hair, cheeks and a smile, a soft body, and a hard hat; shirt and pants are the reward colours.
    const beforeAvatar = new Set(scene.children);
    const part = (geometry: THREE.BufferGeometry, color: string, x: number, y: number, z: number, roughness = .7) => {
      geometries.push(geometry); const material = new THREE.MeshStandardMaterial({ color, roughness }); materials.push(material);
      const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh); return mesh;
    };
    const SKIN = '#f1c9a5', INK = '#241a12';
    const legL = part(new THREE.CapsuleGeometry(.17, .45, 6, 12), cosmetics.pants, -9.22, .59, 0);
    const legR = part(new THREE.CapsuleGeometry(.17, .45, 6, 12), cosmetics.pants, -8.78, .59, 0);
    const torso = part(new THREE.CapsuleGeometry(.42, .45, 8, 16), cosmetics.shirt, -9, 1.32, 0, .6);
    const arms = [-1, 1].map(side => { const arm = part(new THREE.CapsuleGeometry(.13, .45, 6, 12), cosmetics.shirt, -9 + side * .55, 1.32, 0); arm.rotation.z = side * .35; part(new THREE.SphereGeometry(.14, 12, 8), SKIN, -9 + side * .68, .99, 0); return arm; });
    part(new THREE.SphereGeometry(.62, 32, 24), SKIN, -9, 2.32, 0, .6); // head
    const hair = part(new THREE.SphereGeometry(.64, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2.2), '#5a3b2a', -9, 2.37, -.04); hair.rotation.x = -.25;
    for (const side of [-1, 1]) {
      part(new THREE.SphereGeometry(.08, 16, 12), INK, -9 + side * .22, 2.35, .55, .3);
      part(new THREE.SphereGeometry(.03, 8, 6), '#ffffff', -9 + side * .22 + .025, 2.38, .61, .2);
      part(new THREE.SphereGeometry(.09, 12, 8), '#e98c86', -9 + side * .38, 2.17, .55).scale.set(1, .55, .4);
    }
    const smile = part(new THREE.TorusGeometry(.1, .025, 6, 16, Math.PI), INK, -9, 2.19, .6); smile.rotation.z = Math.PI;
    // The builder's hard hat, worn unless a reward hat is on.
    const hardHat = new THREE.Group(); hardHat.position.set(-9, 2.72, 0); scene.add(hardHat);
    { const dome = part(new THREE.SphereGeometry(.58, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), '#f3c94b', 0, 0, 0, .5); const brim = part(new THREE.CylinderGeometry(.72, .72, .06, 28), '#e0b23a', 0, .02, .06, .5); const rib = part(new THREE.TorusGeometry(.57, .04, 8, 24, Math.PI), '#e0b23a', 0, 0, 0, .5); rib.rotation.y = Math.PI / 2; hardHat.add(dome, brim, rib); }
    // Reward cosmetics: hat sits on the head, decor is scattered across the islands.
    const hatGroup = new THREE.Group(); hatGroup.position.set(-9, 2.88, 0); scene.add(hatGroup);
    const avatar = new THREE.Group();
    for (const child of [...scene.children]) if (!beforeAvatar.has(child)) avatar.add(child);
    scene.add(avatar);
    let avatarTargetX = 0, avatarTargetScale = 1;
    // The explorer model (the Owner 12 Oct: the player "use more effort than just sphere"): GPT's rigged Meshy explorer with
    // idle, walk and run, in place of the figure above, which stays as the fallback until (or unless) the model loads.
    // Walking plays walk and faces the way it goes; a run that moves the explorer plays run toward its place; otherwise
    // idle, facing the camera. The clips advance with the world's quiet life, so with reduced motion it holds a still pose.
    // Reward hats sit on its head. Shirt and pants colours stay on the fallback figure only (the model has one texture).
    const figure = [...avatar.children].filter(child => child !== hardHat && child !== hatGroup);
    const pivot = new THREE.Group(); pivot.position.set(-9, ISLAND_TOP, 0); avatar.add(pivot);
    let explorer: { root: THREE.Object3D; mixer: THREE.AnimationMixer; actions: Partial<Record<Clip, THREE.AnimationAction>>; shots: Partial<Record<Shot, THREE.AnimationAction>>; playing: Clip; shot: THREE.AnimationAction | null } | null = null;
    let hatY = 2.88, walkHeading = 0, lastMix = 0, disposed = false;
    // Step 4, the learner's colours on the model (GPT's mask contract, scripts/art/explorer-clothing/README.md): the mask's
    // R channel is the shirt and G the trousers and footwear. Read as data, nearest, no mipmaps, at the base map's own UV
    // (vMapUv carries its transform once). A dye keeps the paint's light and dark; with none the paint is untouched.
    const dye = { shirt: { value: new THREE.Color('#ffffff') }, pants: { value: new THREE.Color('#ffffff') }, on: { value: new THREE.Vector2(0, 0) }, mask: { value: null as THREE.Texture | null } };
    const setDye = (c: Cosmetics) => { const next = dyeOf(c); if (next.shirt) dye.shirt.value.set(next.shirt); if (next.pants) dye.pants.value.set(next.pants); dye.on.value.set(next.shirt ? 1 : 0, next.pants ? 1 : 0); };
    const dyeExplorer = (root: THREE.Object3D) => {
      const mask = new THREE.TextureLoader().load(EXPLORER_CLOTHING_URL, () => { if (!disposed) busy(); });
      mask.colorSpace = THREE.NoColorSpace; mask.flipY = false; mask.minFilter = THREE.NearestFilter; mask.magFilter = THREE.NearestFilter; mask.generateMipmaps = false;
      dye.mask.value = mask;
      root.traverse(child => {
        const material = (child as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
        if (!material || Array.isArray(material) || !material.map) return;
        material.onBeforeCompile = shader => {
          shader.uniforms.dyeShirt = dye.shirt; shader.uniforms.dyePants = dye.pants; shader.uniforms.dyeOn = dye.on; shader.uniforms.dyeMask = dye.mask;
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', '#include <common>\nuniform vec3 dyeShirt; uniform vec3 dyePants; uniform vec2 dyeOn; uniform sampler2D dyeMask;')
            .replace('#include <map_fragment>', `#include <map_fragment>
              #ifdef USE_MAP
                vec2 dyeWeight = texture2D( dyeMask, vMapUv ).rg * dyeOn;
                float dyeShade = clamp( dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) * 4.0, 0.25, 1.6 );
                diffuseColor.rgb = mix( diffuseColor.rgb, dyeShirt * dyeShade, dyeWeight.r );
                diffuseColor.rgb = mix( diffuseColor.rgb, dyePants * dyeShade, dyeWeight.g );
              #endif`);
        };
        material.customProgramCacheKey = () => 'explorer-dye'; material.needsUpdate = true;
      });
    };
    loadWorldAsset(EXPLORER_URL, abort.signal).then(gltf => {
      if (disposed) { disposeWorldAsset(gltf.scene); return; }
      const root = gltf.scene; const box = new THREE.Box3().setFromObject(root); const size = box.getSize(new THREE.Vector3());
      const scale = EXPLORER_HEIGHT / Math.max(size.y, 1e-6); root.scale.setScalar(scale);
      root.position.set(-(box.min.x + box.max.x) / 2 * scale, -box.min.y * scale, -(box.min.z + box.max.z) / 2 * scale);
      root.traverse(child => { const mesh = child as THREE.Mesh; if (mesh.isMesh) { mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; } });
      const mixer = new THREE.AnimationMixer(root); const actions: Partial<Record<Clip, THREE.AnimationAction>> = {};
      for (const name of ['idle', 'walk', 'run'] as const) { const clip = THREE.AnimationClip.findByName(gltf.animations, name); if (clip) actions[name] = mixer.clipAction(clip); }
      const shots: Partial<Record<Shot, THREE.AnimationAction>> = {};
      for (const name of ['focus', 'act', 'fits', 'look', 'celebrate', 'wave'] as const) { const clip = THREE.AnimationClip.findByName(gltf.animations, name); if (clip) { const action = mixer.clipAction(clip); action.setLoop(THREE.LoopOnce, 1); action.clampWhenFinished = true; shots[name] = action; } }
      // A reaction that has played hands back to the clip the explorer's state wants (idle, walk or run).
      mixer.addEventListener('finished', event => { if (explorer && event.action === explorer.shot) { const back = explorer.actions[explorer.playing]; if (back) { back.reset().play(); back.crossFadeFrom(event.action, .25, false); } explorer.shot = null; } });
      actions.idle?.play(); mixer.update(0);
      for (const child of figure) child.visible = false;
      const top = ISLAND_TOP + EXPLORER_HEIGHT; hardHat.position.y = top - .21; hatY = top - .1; hatGroup.position.y = hatY;
      dyeExplorer(root);
      pivot.add(root); bindWorldHardHat(root, hardHat); explorer = { root, mixer, actions, shots, playing: 'idle', shot: null }; busy();
    }).catch(() => { /* the figure stays */ });
    const decor = new THREE.Group(); scene.add(decor);
    const spawn = (parent: THREE.Object3D, geo: THREE.BufferGeometry, color: string, x: number, y: number, z: number) => {
      const material = new THREE.MeshStandardMaterial({ color, roughness: .78 });
      const mesh = new THREE.Mesh(geo, material);
      mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
    };
    const box = (parent: THREE.Object3D, w: number, h: number, d: number, color: string, x: number, y: number, z: number) => spawn(parent, new THREE.BoxGeometry(w, h, d), color, x, y, z);
    const clearGroup = (group: THREE.Group) => {
      group.traverse(child => { const mesh = child as THREE.Mesh; mesh.geometry?.dispose(); const mat = mesh.material; if (Array.isArray(mat)) mat.forEach(m => m.dispose()); else mat?.dispose(); });
      group.clear();
    };
    const buildHat = (hat: Hat | null) => {
      clearGroup(hatGroup);
      if (!hat) return;
      const { style, color } = hat;
      if (style === 'cap') { box(hatGroup, .9, .3, .86, color, 0, .02, 0); box(hatGroup, .55, .12, .5, color, 0, -.05, .42); }
      else if (style === 'crown') { box(hatGroup, .9, .3, .86, color, 0, .04, 0); for (const dx of [-.3, 0, .3]) box(hatGroup, .16, .24, .16, color, dx, .28, 0); }
      else if (style === 'party') { spawn(hatGroup, new THREE.ConeGeometry(.5, 1.05, 14), color, 0, .55, 0); spawn(hatGroup, new THREE.SphereGeometry(.14, 12, 12), '#ffe27a', 0, 1.12, 0); }
      else if (style === 'halo') { const g = spawn(hatGroup, new THREE.TorusGeometry(.42, .09, 10, 22), color, 0, .5, 0); g.rotation.x = Math.PI / 2; }
      else if (style === 'bow') { const l = box(hatGroup, .3, .34, .12, color, -.22, .12, 0); l.rotation.z = .5; const r = box(hatGroup, .3, .34, .12, color, .22, .12, 0); r.rotation.z = -.5; box(hatGroup, .16, .16, .16, color, 0, .12, 0); }
    };
    const buildProps = (props: Prop[]) => {
      clearGroup(decor);
      props.forEach(({ shape, color, id, position, rotation }) => {
        const group = new THREE.Group(); group.userData.itemId = id; group.userData.born = performance.now(); group.userData.baseY = 0;
        group.position.set(position?.[0] ?? -10, 0, position?.[1] ?? 2); group.rotation.y = rotation ?? 0; decor.add(group);
        const [x, y, z] = [0, shape === 'balloon' ? 2.2 : 1, 0];
        if (shape === 'balloon') { spawn(group, new THREE.SphereGeometry(.55, 18, 18), color, x, y, z); box(group, .04, 1.7, .04, '#7a5560', x, y - 1.05, z); }
        else if (shape === 'crystal') { const g = spawn(group, new THREE.OctahedronGeometry(.62), color, x, y, z); g.rotation.y = .5; }
        else if (shape === 'star') { const outline = new THREE.Shape(); for(let point=0;point<10;point++){const angle=Math.PI/2+point*Math.PI/5, radius=point%2?.25:.6; if(point===0)outline.moveTo(Math.cos(angle)*radius,Math.sin(angle)*radius);else outline.lineTo(Math.cos(angle)*radius,Math.sin(angle)*radius);} outline.closePath(); const g=spawn(group,new THREE.ExtrudeGeometry(outline,{depth:.2,bevelEnabled:false}),color,x,y,z);g.rotation.y=.5; }
        else if (shape === 'orb') spawn(group, new THREE.SphereGeometry(.5, 18, 18), color, x, y, z);
        else if (shape === 'gem') { const g = spawn(group, new THREE.IcosahedronGeometry(.5), color, x, y, z); g.rotation.set(.3, .6, 0); }
        else if (shape === 'tree') { const gy = Math.max(y, 1.1); box(group, .5, 2, .5, '#6d4b56', x, gy, z); box(group, 1.9, 1.9, 1.9, color, x, gy + 1.7, z); }
        else if (shape === 'lamp') { const gy = Math.max(y, 1.3); box(group, .22, 2.6, .22, '#94b7b7', x, gy, z); box(group, .55, .55, .55, color, x, gy + 1.45, z); }
      });
    };
    const expansion = new THREE.Group(); scene.add(expansion);
    let activeUpgrades: readonly string[] = [];
    let travelMode: TravelMode = 'build';
    const held = new Set<string>();
    const walkPosition = new THREE.Vector3(-9,0,0);
    const flowers: THREE.Mesh[] = [];
    const buildExpansion=(ids:readonly string[])=>{
      activeUpgrades=ids;clearGroup(expansion);flowers.length=0;
      if(environment){environment.setUpgrades(ids);return;}
      if(ids.includes('garden')){
        box(expansion,9,.65,5,'#87aa76',0,-.15,-8);
        // The path stops just behind the lesson platforms (they reach z = -1.625): never under them, so a lesson's
        // missing platform shows no path in its gap, and the two tops never fight at one height.
        box(expansion,2.8,.65,5.2,'#bbad88',0,-.15,-4.3);
        box(expansion,7,1.5,3.8,'#75634c',0,-1.2,-8);
        for(let i=0;i<8;i++){const x=(i%4-1.5)*1.6,z=-7-Math.floor(i/4)*1.8;box(expansion,.12,.6,.12,'#75634c',x,.45,z);flowers.push(spawn(expansion,new THREE.OctahedronGeometry(.35),i%2?'#fec8d2':'#d14673',x,.9,z));}
      }
      if(ids.includes('pond')){
        box(expansion,2.2,.15,2,'#657e76',-10.4,.25,-1.5);
        box(expansion,1.9,.08,1.7,'#61b8cb',-10.4,.35,-1.5);
        for(let i=0;i<4;i++)flowers.push(spawn(expansion,new THREE.OctahedronGeometry(.12),'#fec8d2',-11+i*.4,.5,-1.5+(i%2)*.4));
      }
      if(ids.includes('lookout')){
        for(const dx of [-.55,.55])for(const dz of [-.55,.55])box(expansion,.2,4,.2,'#75634c',10.5+dx,2,-2+dz);
        box(expansion,1.8,.3,1.8,'#87aa76',10.5,3.8,-2);
        flowers.push(spawn(expansion,new THREE.OctahedronGeometry(.7),'#fec8d2',10.5,5,-2));
      }
    };
    // Slow floating clouds and a few blossom petals give the world life without clutter.
    const ambience = new THREE.Group();scene.add(ambience);
    for(let i=0;i<5;i++)box(ambience,2+i%2,.5,1,'#f6fbff',-15+i*7,7+i%2,-10-i%3*2);
    const applyLighting=()=>{const dark=document.documentElement.dataset.theme==='dark';renderer.setClearColor(dark?'#142333':'#dceef4',1);(scene.fog as THREE.Fog).color.set(dark?'#142333':'#dceef4');sun.intensity=dark?1.5:3;skyLight.intensity=dark?1.3:2.3;ground.material.color.set(dark?'#203d4b':'#a9cbd3');};
    applyLighting();const themeObserver=new MutationObserver(applyLighting);themeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
    // Finish flag and a blossom tree.
    cube(.13, 4, .13, '#e7d3d9', 10.1, 2, .2);
    cube(1.4, .9, .09, '#d14673', 10.78, 3.45, .2);
    cube(.55, 2.3, .55, '#6d4b56', 10.4, 1.2, -2.2);
    cube(2.1, 2.1, 2.1, '#548569', 10.4, 3, -2.2);
    cube(1.5, 1, 1.5, '#8db583', 10.4, 4.2, -2.2);
    const ray = new THREE.Raycaster();
    let down = { x: 0, y: 0 };
    let dragged: THREE.Object3D | null = null;
    let original = new THREE.Vector3();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0,1,0), 0);
    function aim(event: PointerEvent) {
      const box = renderer.domElement.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2((event.clientX-box.left)/box.width*2-1, -(event.clientY-box.top)/box.height*2+1),camera);
    }
    function locationOnIsland(event: PointerEvent) {
      aim(event); const point = ray.ray.intersectPlane(groundPlane,new THREE.Vector3());
      if (!point) return null;
      const center = point.x < 0 ? -9 : 9;
      point.x = Math.max(center-2.5,Math.min(center+2.5,point.x)); point.z = Math.max(-2.8,Math.min(2.8,point.z)); return point;
    }
    const pointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || travelMode!=='build') return;
      down = { x: event.clientX, y: event.clientY }; aim(event);
      let hit: THREE.Object3D | undefined = ray.intersectObjects(decor.children,true)[0]?.object;
      while (hit && hit.parent !== decor) hit = hit.parent ?? undefined;
      if (hit) { dragged = hit; original.copy(hit.position); controls.enabled = false; renderer.domElement.setPointerCapture(event.pointerId); event.stopImmediatePropagation(); }
      else if (placement.current.placing) { controls.enabled = false; event.stopImmediatePropagation(); }
    };
    const pointerMove = (event: PointerEvent) => {
      if (!dragged) return; const point = locationOnIsland(event); if (point) { dragged.position.x = point.x; dragged.position.z = point.z; loop.wake(); }
    };
    const pointerUp = (event: PointerEvent) => {
      if(travelMode!=='build')return;
      // The canvas is no control the app hears, so its picks and placements send their own sound (Relief 13:22 P2 6).
      if (dragged) { cue('select'); placement.current.onPlace?.(dragged.userData.itemId,dragged.position.x,dragged.position.z,dragged.rotation.y); dragged = null; }
      else if (Math.hypot(event.clientX-down.x,event.clientY-down.y) < 6) {
        if (placement.current.placing) { const point = locationOnIsland(event); if (point) { cue('select'); placement.current.onPlace?.(placement.current.placing, point.x,point.z); } }
        else { aim(event); const id = pickWorldPart(ray, pieces); if (id) { cue('select'); select.current(id); } }
      }
      controls.enabled = true;
      if (renderer.domElement.hasPointerCapture(event.pointerId)) renderer.domElement.releasePointerCapture(event.pointerId);
    };
    const pointerCancel = () => { if (dragged) dragged.position.copy(original); dragged = null; controls.enabled = true; loop.wake(); };
    renderer.domElement.addEventListener('pointerdown',pointerDown,true);
    renderer.domElement.addEventListener('pointermove',pointerMove);
    renderer.domElement.addEventListener('pointerup',pointerUp);
    renderer.domElement.addEventListener('pointercancel',pointerCancel);
    const directionFor=(key:string)=>({w:'up',ArrowUp:'up',s:'down',ArrowDown:'down',a:'left',ArrowLeft:'left',d:'right',ArrowRight:'right',q:'rise',e:'sink'} as Record<string,string>)[key];
    const onKeyDown=(event:KeyboardEvent)=>{const direction=directionFor(event.key.length===1?event.key.toLowerCase():event.key);if(direction&&travelMode!=='build'){event.preventDefault();held.add(direction);busy();}};
    const onKeyUp=(event:KeyboardEvent)=>{const direction=directionFor(event.key.length===1?event.key.toLowerCase():event.key);if(direction)held.delete(direction);};
    const release=()=>held.clear();
    renderer.domElement.tabIndex=0;
    renderer.domElement.addEventListener('keydown',onKeyDown);renderer.domElement.addEventListener('keyup',onKeyUp);renderer.domElement.addEventListener('blur',release);window.addEventListener('blur',release);document.addEventListener('visibilitychange',release);
    // "Watch it build" as Director beats (motion plan §3, Luau 2), inside the replay's 400 ms step: highlight (the ring moves
    // to the part and pulses, 80 ms), act (the part takes its new colour and transparency and the camera leans in, 240 ms),
    // react (the builder hops, 80 ms). The same beat for every change: it shows what the code did, never a verdict.
    const BEAT = { highlight: 80, act: 240, react: 80 };
    let beatObject: PartId | null = null; let beatAt = -Infinity; let lastShown: { state: SceneState; selected: PartId } | null = null;
    const tweens = new Map<PartId, (progress: number) => void>();
    const leanFrom = new THREE.Vector3(), leanTo = new THREE.Vector3(); let leanAt = -Infinity; let leanMs = BEAT.act; let leaning = false;
    const lean = (to: THREE.Vector3, at: number, ms: number) => { leanFrom.copy(controls.target); leanTo.copy(to); leanAt = at; leanMs = ms; leaning = true; };
    const beatTick = (now: number) => {
      const t = (now - beatAt - BEAT.highlight) / BEAT.act; const e = Math.max(0, Math.min(1, t)); const smooth = e * e * (3 - 2 * e);
      for (const [id, tween] of tweens) {
        tween(smooth);
        if (e >= 1) tweens.delete(id);
      }
      const since = now - beatAt;
      ring.scale.multiplyScalar(1 / (ring.userData.pulse ?? 1)); ring.userData.pulse = since < BEAT.highlight ? 1 + .08 * Math.sin(since / BEAT.highlight * Math.PI) : 1; ring.scale.multiplyScalar(ring.userData.pulse);
      const beatHop = since - BEAT.highlight - BEAT.act; const cheer = now - hopAt;
      avatar.position.y = cheer >= 0 && cheer < hopMs ? Math.abs(Math.sin(cheer / hopMs * Math.PI * hopTimes)) * hopHeight : beatHop > 0 && beatHop < BEAT.react ? Math.sin(beatHop / BEAT.react * Math.PI) * .35 : 0;
      let settling = false;
      if (thunk) { const k = Math.min(1, (now - thunk.at) / 260); const rim = rims.get(thunk.id); if (rim) { rim.solid.scale.setScalar(1 + .12 * (1 - k) * (1 - k)); rim.solid.position.y = worldPartCentre(rim.of).y + .5 * (1 - k) * (1 - k); } if (k >= 1) thunk = null; else settling = true; }
      if (leaning) {
        const l = Math.min(1, Math.max(0, (now - leanAt) / leanMs)); const k = l * l * (3 - 2 * l);
        const next = leanFrom.clone().lerp(leanTo, k); camera.position.add(next.clone().sub(controls.target)); controls.target.copy(next);
        if (l >= 1) leaning = false;
      }
      return tweens.size > 0 || since < BEAT.highlight + BEAT.act + BEAT.react || leaning || settling || (cheer >= 0 && cheer < hopMs);
    };
    // A7, the explorer's reactions (A9's five moments for Luau), by the run's verdict only. A named clip plays once; a model
    // without it (or the fallback figure) hops instead. With reduced motion nothing moves: the page's own words say it.
    let hopAt = -Infinity, hopMs = 0, hopHeight = 0, hopTimes = 1;
    const hop = (height: number, ms: number, times = 1) => { hopAt = performance.now(); hopMs = ms * times; hopHeight = height; hopTimes = times; };
    const shotOf = (name: Shot) => {
      if (motion.matches) return false;
      const action = explorer?.shots[name]; if (!explorer || !action) return false;
      const from = explorer.shot ?? explorer.actions[explorer.playing]; action.reset().play(); if (from && from !== action) action.crossFadeFrom(from, .15, false);
      explorer.shot = action; busy(); return true;
    };
    const react = (name: Shot, height: number, times = 1) => { if (motion.matches) return; if (!shotOf(name)) hop(height, 420, times); else if (name === 'celebrate') hop(height, 460, times); busy(); };
    // Where the explorer looks while standing: the camera (null), or a part it turned to.
    let lookAt: THREE.Vector3 | null = null; let walking = false; let lastVerdict: Verdict | null = null; let lastMetrics: Record<string, number> | undefined;
    // The run's place for the explorer: the runner's own x when the code moved it (lib/effects runnerX), else the crossing
    // the final scene allows after a pass (crossingReach), else home.
    const place = () => {
      const moved = runnerX(lastMetrics);
      const reach = moved === undefined && lastShown ? crossingReach(lastShown.state, lastVerdict) : null;
      walking = reach !== null; avatarTargetX = (moved ?? reach ?? HOME_X) - HOME_X; avatarTargetScale = (lastMetrics?.health ?? 100) <= 0 ? .15 : 1; busy();
    };
    // CanCollide in the world (Relief 05:15: a rim, never opacity, so the learner's own Transparency and Color stay as
    // written): a solid part wears a firm dark rim, a pass-through part a light dashed one.
    const rims = new Map<PartId, { solid: THREE.LineSegments; ghost: THREE.LineSegments; of: THREE.Object3D }>();
    const rimSolid = new THREE.LineBasicMaterial({ color: '#3b2a1c' }); const rimGhost = new THREE.LineDashedMaterial({ color: '#ffffff', dashSize: .28, gapSize: .2, transparent: true, opacity: .9 }); materials.push(rimSolid, rimGhost);
    const rimFor = (id: PartId) => {
      const piece = pieces[id]; const made = rims.get(id); if (made?.of === piece) return made;
      if (made) { scene.remove(made.solid, made.ghost); }
      const size = new THREE.Box3().setFromObject(piece).getSize(new THREE.Vector3()).addScalar(.1);
      const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(size.x, size.y, size.z)); geometries.push(edges);
      const solid = new THREE.LineSegments(edges, rimSolid); const ghost = new THREE.LineSegments(edges, rimGhost); ghost.computeLineDistances();
      const centre = worldPartCentre(piece); solid.position.copy(centre); ghost.position.copy(centre); scene.add(solid, ghost);
      const next = { solid, ghost, of: piece }; rims.set(id, next); return next;
    };
    let thunk: { id: PartId; at: number } | null = null;
    api.current = {
      verdict: next => {
        const fresh = !!next && next.run !== lastVerdict?.run; lastVerdict = next; place();
        if (fresh && next) { const reaction = reactionOf(next); react(reaction, reaction === 'celebrate' ? .5 : reaction === 'fits' ? .3 : .12, reaction === 'celebrate' ? 2 : 1); }
      },
      // (b) Run pressed: a short ready pose, the same for any code.
      ready: now => { if (now) react('act', .1); },
      // (a) a part chosen: the explorer turns to it, the same for any part.
      face: object => { lookAt = worldPartCentre(pieces[object]).clone(); shotOf('focus'); busy(); },
      beat: object => {
        const now = performance.now();
        if (object) {
          beatObject = object; beatAt = now;
          // The camera leans a third of the way toward the part, keeping its angle and distance.
          if (!freeRoam) lean(new THREE.Vector3().lerp(worldPartCentre(pieces[object]), .35).setY(0), now + BEAT.highlight, BEAT.act);
        } else if (beatObject) {
          beatObject = null; beatAt = -Infinity; tweens.clear();
          if (lastShown) api.current?.update(lastShown.state, lastShown.selected);
          if (!freeRoam) lean(new THREE.Vector3(0, 0, 0), now, 400);
        }
        busy();
      },
      travel: mode=>{travelMode=mode;held.clear();controls.enabled=true;controls.enablePan=mode==='camera';controls.minDistance=mode==='build'?18:8;if(mode==='walk'){camera.position.add(walkPosition.clone().sub(controls.target));controls.target.copy(walkPosition);controls.update();}loop.wake();},
      move:(direction,active)=>{if(active){held.add(direction);busy();}else held.delete(direction);},
      home:()=>{held.clear();walkPosition.set(-9,0,0);avatarTargetX=0;avatar.position.set(0,0,0);camera.position.copy(home).multiplyScalar(Math.max(1,.95/camera.aspect));controls.target.set(0,0,0);controls.update();setPosition({x:-9,z:0});loop.wake();},
      upgrades:ids=>{buildExpansion(ids);loop.wake();},
      simulate: data => { lastMetrics = data; place(); },
      update: (values, selection) => {
        lastShown = { state: values, selected: selection };
        for (const id of Object.keys(pieces) as PartId[]) {
          const part = values[id];
          const beating = beatObject === id && performance.now() - beatAt < BEAT.highlight + BEAT.act;
          const tween = tweenWorldPart(pieces[id], part.Color, 1 - part.Transparency);
          const rim = rimFor(id); const was = rim.solid.visible; rim.solid.visible = part.CanCollide; rim.ghost.visible = !part.CanCollide;
          // A part that just turned solid settles with a small "thunk" (the rim drops into place).
          if (part.CanCollide && !was && beatObject === id && !motion.matches) thunk = { id, at: performance.now() };
          if (beating) tweens.set(id, tween);
          else { tweens.delete(id); tween(1); }
        }
        place();
        const ringed = beatObject ?? selection;
        ring.position.copy(worldPartCentre(pieces[ringed])); ring.userData.pulse = 1;
        ring.scale.set(ringed === 'Gate' ? .14 : 1, ringed === 'Gate' ? 4 : 1, ringed === 'Gate' ? 1.4 : 1);
        loop.wake();
      },
      reset: () => { camera.position.copy(home); controls.target.set(0, 0, 0); controls.update(); loop.wake(); },
      cosmetics: cos => {
        torso.material.color.set(cos.shirt); for (const arm of arms) arm.material.color.set(cos.shirt);
        legL.material.color.set(cos.pants); legR.material.color.set(cos.pants);
        setDye(cos);
        buildHat(cos.hat); hardHat.visible = !cos.hat; buildProps(cos.props);
        // A new item grows in over 350 ms.
        busy();
      },
    };
    let firstSize=true;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let lastPositionUpdate=0;
    // Walking or flying the camera with held keys; true while a key is held.
    const travel = (dt: number, now: number) => {
        if(freeRoam&&travelMode!=='build'&&held.size){
          const forward=new THREE.Vector3();camera.getWorldDirection(forward);forward.y=0;forward.normalize();
          const right=new THREE.Vector3().crossVectors(forward,new THREE.Vector3(0,1,0));
          const direction=new THREE.Vector3();if(held.has('up'))direction.add(forward);if(held.has('down'))direction.sub(forward);if(held.has('right'))direction.add(right);if(held.has('left'))direction.sub(right);
          if(direction.lengthSq()>0){direction.normalize().multiplyScalar(dt*(travelMode==='camera'?10:4));walkHeading=Math.atan2(direction.x,direction.z);}
          if(travelMode==='walk'){
            const next=walkPosition.clone().add(direction);if(canWalk(next.x,walkPosition.z,activeUpgrades))walkPosition.x=next.x;if(canWalk(walkPosition.x,next.z,activeUpgrades))walkPosition.z=next.z;
            avatarTargetX=walkPosition.x+9;avatar.position.z=walkPosition.z;
            camera.position.add(walkPosition.clone().sub(controls.target));controls.target.copy(walkPosition);
            if(now-lastPositionUpdate>150){setPosition({x:Math.round(walkPosition.x*10)/10,z:Math.round(walkPosition.z*10)/10});lastPositionUpdate=now;}
          }else{
            direction.y=(Number(held.has('rise'))-Number(held.has('sink')))*dt*6;
            const nextTarget=controls.target.clone().add(direction);nextTarget.x=THREE.MathUtils.clamp(nextTarget.x,-20,20);nextTarget.y=THREE.MathUtils.clamp(nextTarget.y,0,12);nextTarget.z=THREE.MathUtils.clamp(nextTarget.z,-15,10);
            camera.position.add(nextTarget.clone().sub(controls.target));controls.target.copy(nextTarget);
          }
          return true;
        }
        return false;
    };
    // The avatar eases to the run's place and size (at once with reduced motion); true while it still moves.
    const settle = () => {
      // A crossing is walked at a steady pace (the walk clip); the runner's own moves (a teleport, a fall) keep their ease.
      const gap = avatarTargetX-avatar.position.x;
      if (walking && !motion.matches) avatar.position.x += Math.sign(gap)*Math.min(Math.abs(gap), WALK_PACE);
      else avatar.position.x += gap*(motion.matches?1:.08);
      avatar.scale.y += (avatarTargetScale-avatar.scale.y)*(motion.matches?1:.08);
      if (Math.abs(avatarTargetX-avatar.position.x) < .002) avatar.position.x = avatarTargetX;
      if (Math.abs(avatarTargetScale-avatar.scale.y) < .002) avatar.scale.y = avatarTargetScale;
      return avatar.position.x !== avatarTargetX || avatar.scale.y !== avatarTargetScale;
    };
    // The world's quiet life (clouds, flowers, the hat, floating items, a new item growing in): none with reduced motion.
    const ambient = (now: number) => {
      if (motion.matches) return false;
      const time = now/1000;
      ambience.children.forEach((cloud,i)=>{cloud.position.x=-15+i*7+Math.sin(time*.1+i)*2;});
      flowers.forEach((flower,i)=>{flower.rotation.y=time*.5+i;});
      legL.rotation.x=freeRoam&&travelMode==='walk'&&held.size?Math.sin(time*10)*.15:0;legR.rotation.x=-legL.rotation.x;
      hatGroup.position.y = hatY + Math.sin(time*2)*.06;
      if (explorer) {
        const moving = Math.abs(avatarTargetX - avatar.position.x) > .01; const strolling = freeRoam && travelMode === 'walk' && held.size > 0, crossing = moving && walking, running = moving && !walking;
        const want: Clip = strolling || crossing ? 'walk' : running ? 'run' : 'idle';
        const to = explorer.actions[want], from = explorer.actions[explorer.playing];
        if (want !== explorer.playing && to) { if (explorer.shot) { explorer.shot.fadeOut(.15); explorer.shot = null; } to.reset().play(); if (from) to.crossFadeFrom(from, .2, false); explorer.playing = want; }
        // Standing, it faces the camera, or leans its look toward the part it turned to (never fully away from the child).
        const here = HOME_X + avatar.position.x;
        const facing = strolling ? walkHeading : moving ? (avatarTargetX > avatar.position.x ? Math.PI / 2 : -Math.PI / 2) : lookAt ? Math.atan2(lookAt.x - here, lookAt.z - avatar.position.z + 6) : 0;
        const turn = Math.atan2(Math.sin(facing - pivot.rotation.y), Math.cos(facing - pivot.rotation.y)); pivot.rotation.y += turn * .2;
        explorer.mixer.update(Math.min(.1, Math.max(0, time - lastMix)));
      }
      lastMix = time;
      let growing = false;
      decor.children.forEach((item,i) => {
        if (item === dragged) return;
        item.position.y = Math.sin(time*1.6+i)*.09;
        const age = Math.min(1,(now-item.userData.born)/350); if (age < 1) growing = true;
        item.scale.setScalar(.75+.25*Math.sin(age*Math.PI/2));
      });
      return growing;
    };
    const loop = createRenderLoop({
      canvas: renderer.domElement, renderer,
      draw: () => {
        // A step down to Low (or a Low ceiling) turns the shadows off; the materials rebuild once.
        const shadows = loop.tier === 'high' || loop.tier === 'medium';
        if (renderer.shadowMap.enabled !== shadows) { renderer.shadowMap.enabled = shadows; materials.forEach(each => { each.needsUpdate = true; }); scene.traverse(child => { const mat = (child as THREE.Mesh).material; if (mat) for (const each of Array.isArray(mat) ? mat : [mat]) each.needsUpdate = true; }); }
        renderer.render(scene, camera);
      },
      resize: (width, height) => {
        camera.aspect = width / Math.max(height, 1); camera.updateProjectionMatrix();
        if(firstSize&&freeRoam&&width>0&&height>0){camera.position.copy(home).multiplyScalar(Math.max(1,.95/camera.aspect));controls.update();firstSize=false;}
      },
      // The probe found the device too slow, or the context was lost: the page's text fallback.
      onLost: () => { renderer.domElement.hidden = true; setFailed(true); },
    });
    // One busy tick at a time: it runs every frame while keys are held, the pointer orbits, the damping settles, the avatar
    // eases or an item grows in, then the loop drops to the idle life (24 fps at most) or to nothing at all.
    let ticking = false;
    function busy() {
      if (ticking) return;
      ticking = true;
      loop.animate((gap, now) => {
        const dt = Math.min(.05, gap);
        const moving = travel(dt, now); const easing = settle(); const growing = ambient(now); const beating = beatTick(now); const orbit = controls.update();
        ticking = moving || easing || growing || beating || orbit || orbiting;
        return ticking;
      });
    }
    const idleLife = () => loop.idle(motion.matches ? null : () => ambient(performance.now()));
    // The first state, once the loop exists (its changes draw through it).
    api.current.upgrades(upgrades);
    api.current.simulate(metrics);
    api.current.update(state, selected);
    api.current.verdict(verdict);
    api.current.cosmetics(cosmetics);
    if (WORLD_ENVIRONMENT_URL) void loadWorldAsset(WORLD_ENVIRONMENT_URL, abort.signal).then(gltf => {
      if (disposed) { disposeWorldAsset(gltf.scene); return; }
      let adopted: ReturnType<typeof createWorldEnvironment>;
      try { adopted = createWorldEnvironment(gltf.scene); }
      catch (error) { disposeWorldAsset(gltf.scene); throw error; }
      environment = adopted; scene.add(adopted.root); pieces = adopted.parts;
      adopted.root.traverse(node => { const mesh = node as THREE.Mesh; if (mesh.isMesh) { mesh.castShadow = true; mesh.receiveShadow = true; } });
      legacyEnvironment.visible = false; grid.visible = false; ambience.visible = false;
      tweens.clear(); buildExpansion(activeUpgrades);
      if (lastShown) api.current?.update(lastShown.state, lastShown.selected);
      loop.wake();
    }).catch(() => {
      if (!disposed) { renderer.domElement.hidden = true; setFailed(true); }
    });
    if (WORLD_HARD_HAT_URL) void loadWorldAsset(WORLD_HARD_HAT_URL, abort.signal).then(gltf => {
      if (disposed) { disposeWorldAsset(gltf.scene); return; }
      try { authoredHat = adoptWorldHardHat(gltf.scene, hardHat); }
      catch (error) { disposeWorldAsset(gltf.scene); throw error; }
      loop.wake();
    }).catch(() => { /* retain the default hat until its qualified replacement loads */ });
    idleLife(); motion.addEventListener('change', idleLife);
    busy();
    return () => {
      motion.removeEventListener('change', idleLife); controls.dispose();
      disposed = true; abort.abort();
      environment?.dispose(); authoredHat?.dispose(); dye.mask.value?.dispose();
      if (explorer) { explorer.mixer.stopAllAction(); explorer.mixer.uncacheRoot(explorer.root); disposeWorldAsset(explorer.root); explorer = null; }
      renderer.domElement.removeEventListener('pointerdown', pointerDown, true);
      renderer.domElement.removeEventListener('pointerup', pointerUp);
      renderer.domElement.removeEventListener('pointermove', pointerMove);
      renderer.domElement.removeEventListener('pointercancel', pointerCancel);
      themeObserver.disconnect();clearGroup(expansion);clearGroup(ambience);
      renderer.domElement.removeEventListener('keydown',onKeyDown);renderer.domElement.removeEventListener('keyup',onKeyUp);renderer.domElement.removeEventListener('blur',release);window.removeEventListener('blur',release);document.removeEventListener('visibilitychange',release);
      clearGroup(hatGroup); clearGroup(decor);
      geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose());
      grid.geometry.dispose(); (grid.material as THREE.Material).dispose();
      loop.dispose(); renderer.domElement.remove(); api.current = null;
    };
  }, []);
  // The beat first, so the state it brings tweens in (effects run in order).
  useEffect(() => { api.current?.beat(focus?.object ?? null); }, [focus?.step, focus?.object]);
  useEffect(() => { api.current?.update(state, selected); }, [state, selected]);
  useEffect(() => { api.current?.cosmetics(cosmetics); }, [cosmetics]);
  useEffect(() => { api.current?.reset(); }, [resetKey]);
  useEffect(() => { api.current?.simulate(metrics); }, [metrics]);
  useEffect(() => { api.current?.verdict(verdict); }, [verdict]);
  useEffect(() => { api.current?.ready(running); }, [running]);
  // A part chosen on this visit (never the first one shown): the explorer turns to it.
  const chosen = useRef(selected);
  useEffect(() => { if (chosen.current !== selected) { chosen.current = selected; api.current?.face(selected); } }, [selected]);
  useEffect(()=>{api.current?.travel(mode);},[mode]);
  useEffect(()=>{host.current?.querySelector('canvas')?.setAttribute('aria-label',freeRoam?(lang==='en'?'World view. Choose Walk or Camera, then focus here to use WASD or arrow keys.':'มุมมองโลก เลือกเดินหรือกล้อง แล้วเลือกฉากเพื่อใช้ WASD หรือปุ่มลูกศร'):(lang==='en'?'Bridge scene. Select objects using Explorer below.':'ฉากสะพาน เลือกวัตถุใน Explorer ด้านล่าง'));},[lang,freeRoam]);
  useEffect(()=>{api.current?.upgrades(upgrades);},[upgrades]);
  useEffect(()=>{if(placing)setMode('build');},[placing]);
  useEffect(()=>{if(freeRoam)api.current?.home();},[resetKey]);
  const t=(en:string,th:string)=>lang==='en'?en:th;
  const moveButton=(direction:string,label:string)=><button key={direction} aria-label={label} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);e.currentTarget.focus();api.current?.move(direction,true);}} onPointerUp={()=>api.current?.move(direction,false)} onPointerCancel={()=>api.current?.move(direction,false)} onLostPointerCapture={()=>api.current?.move(direction,false)} onKeyDown={e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();api.current?.move(direction,true);}}} onKeyUp={()=>api.current?.move(direction,false)} onBlur={()=>api.current?.move(direction,false)}>{label}</button>;
  return <div className="world-shell"><div className="world-canvas" ref={host}>{failed && <div className="world-fallback">{lang === 'en' ? '3D preview is unavailable on this device. You can still run code and inspect every property below.' : 'อุปกรณ์นี้แสดงภาพ 3 มิติไม่ได้ แต่ยังรันโค้ดและดูค่าพร็อพเพอร์ตีด้านล่างได้'}</div>}</div>{children}{freeRoam&&<><div className="world-mode-controls" aria-label={t('World controls','ควบคุมโลก')}>{(['build','walk','camera'] as TravelMode[]).map(value=><button key={value} aria-pressed={mode===value} onClick={()=>setMode(value)}>{value==='build'?t('Build','สร้าง'):value==='walk'?t('Walk','เดิน'):t('Camera','กล้อง')}</button>)}<button onClick={()=>api.current?.home()}>{t('Home','กลับบ้าน')}</button></div><div className="world-control-help">{mode==='build'?t('Drag items to place. Drag empty space to orbit.','ลากของเพื่อวาง ลากพื้นที่ว่างเพื่อหมุนมุมมอง'):mode==='walk'?t('Focus the scene: WASD / arrows to walk. Stay on the paths.','แตะฉากแล้วใช้ WASD / ลูกศรเดิน เดินบนทางเชื่อม'):t('WASD / arrows to move camera · Q / E up and down. Drag to look.','WASD / ลูกศรย้ายกล้อง · Q / E ขึ้นลง ลากเพื่อมอง')}</div>{mode!=='build'&&<div className="world-movement"><div className="direction-pad">{moveButton('up',t('Forward','ไปหน้า'))}{moveButton('left',t('Left','ซ้าย'))}{moveButton('down',t('Back','ถอย'))}{moveButton('right',t('Right','ขวา'))}{mode==='camera'&&<>{moveButton('rise',t('Up','ขึ้น'))}{moveButton('sink',t('Down','ลง'))}</>}</div><output aria-live="off" aria-label={t('Character position','ตำแหน่งตัวละคร')}>X {position.x} · Z {position.z}</output></div>}</>}</div>;
}
