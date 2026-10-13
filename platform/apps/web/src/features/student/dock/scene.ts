import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { antialiasFor, pageQuality, createRenderLoop, type RenderLoop, type Tier } from '@algorithmics/stage3d';
import { loadModels, outlineCharacter, type ModelName } from '../../auth/journey/models';
import { fitHeight } from '../../auth/journey/stationLife';
import { lifePose } from './life';
import { requestEarnedCompanion } from '../chart/companion3d';
import { celShade, lookRenderer, pageLook, softRamp, stylizeScene } from '@algorithmics/stage3d/look';
import { freeLook, livingWorld, type LivingWorld } from '@algorithmics/stage3d/world';

type Friend = 'wun' | 'tumtum' | 'tao';
export type DockScene = { setPaused: (paused: boolean) => void; point: (x: number, y: number) => void; dispose: () => void };
/** Decorative dock, no learning state. Shared stage owns tiers, visibility, size and disposal. */
export function mountDock(host: HTMLElement, friend: Friend, ready: () => void, failed: () => void, earned = false): DockScene {
  const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: antialiasFor() || pageQuality.tier==='medium', alpha: false, powerPreference: 'low-power' });
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setClearColor('#92bfcb');
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  // The cel look (?look=cel, the Owner 13 Oct): AgX colour, the soft toon, the living world around the dock and the free look.
  const style = pageLook(); lookRenderer(renderer, style);
  const ramp = style === 'cel' ? softRamp() : null; const made: { dispose(): void }[] = []; let living: LivingWorld | undefined;
  let yaw = 0, pitch = 0; const up = new THREE.Vector3(0, 1, 0);
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#92bfcb');
  let environment:THREE.WebGLRenderTarget|undefined;
  if(pageQuality.tier!=='low' && pageQuality.tier!=='lite') {
    const studio=new RoomEnvironment(),pmrem=new THREE.PMREMGenerator(renderer);
    try {environment=pmrem.fromScene(studio,.04,.1,100,{size:128});scene.environment=environment.texture;scene.environmentIntensity=.35;}
    catch { /* Direct lighting remains available if the optional reflection bake fails. */ }
    finally {studio.dispose();pmrem.dispose();}
  }
  const camera = new THREE.PerspectiveCamera(40, 1, .1, 100);
  const key = new THREE.DirectionalLight('#fff0d1', 2.7); key.position.set(-5, 12, 9);
  key.castShadow=true;key.target.position.set(-1.2,.5,.9);key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-3,right:3,top:3,bottom:-3,near:.5,far:30});
  key.shadow.bias=-.0002;key.shadow.normalBias=.025;
  const fill=new THREE.DirectionalLight('#c9e2ff',.4);fill.position.set(6,5,-5);
  scene.add(key,key.target,fill,new THREE.HemisphereLight('#e3f0ff', '#68776a', .45));
  const waterGeo = new THREE.PlaneGeometry(180, 180), waterMat = new THREE.MeshBasicMaterial({ color: '#92bfcb', toneMapped:false });
  const water = new THREE.Mesh(waterGeo, waterMat); water.rotation.x = -Math.PI / 2; water.position.y = -.2; scene.add(water);
  const world = new THREE.Group(); scene.add(world);
  host.appendChild(canvas);
  let loop: RenderLoop | undefined, disposed = false, paused = false, seconds = 0;
  let boat: THREE.Object3D | undefined, actor: THREE.Object3D | undefined, mixer: THREE.AnimationMixer | undefined;
  let character: THREE.Object3D | undefined;
  const aim = new THREE.Vector2(), view = new THREE.Vector2(), cameraTarget = new THREE.Vector3(0, 1, -1);
  const names: ModelName[] = ['dock', 'boat', friend, friend === 'tumtum' ? 'garden' : friend === 'tao' ? 'train' : 'meadow'];
  const request = (()=>{try{return loadModels(renderer,names);}catch(error){waterGeo.dispose();waterMat.dispose();key.shadow.dispose();environment?.dispose();renderer.forceContextLoss();renderer.dispose();canvas.remove();throw error;}})();
  let idle:THREE.AnimationAction|undefined,activity:THREE.AnimationAction|undefined,working=false,nextActivity=3;
  const stop = () => { if (disposed) return; failed(); dispose(); };
  const timeout = setTimeout(stop, 20_000);
  const drawLife = (delta: number) => {
    if(paused||disposed)return;
    seconds += Math.min(delta, .1);
    const pose = lifePose(seconds);
    if (boat) { boat.position.y = .05 + pose.bob; boat.rotation.z = pose.bob * .2; }
    if (actor) { actor.rotation.y = pose.glance+.28; }
    if(activity && !working && seconds>=nextActivity) {
      working=true;activity.reset().play();if(idle)activity.crossFadeFrom(idle,.5,false);
    }
    mixer?.update(Math.min(delta, .1));
    canvas.dataset.activity=working?'greeting':'idle';
    view.lerp(aim, .12);
    living?.tick(Math.min(delta, .1));
    placeCamera();
  };
  // A very small camera drift, never a scroll- or pointer-controlled route; the cel look's free look turns it round the dock.
  const placeCamera = () => {
    camera.position.x = 5.6 + view.x * .16; camera.position.y = 5 - view.y * .1; camera.position.z = camera.aspect < 1.2 ? 17 : 13;
    if (yaw || pitch) camera.position.sub(cameraTarget).applyAxisAngle(up, yaw).add(cameraTarget);
    camera.lookAt(cameraTarget.x, cameraTarget.y + Math.tan(pitch) * camera.position.distanceTo(cameraTarget), cameraTarget.z);
  };
  const looking = style === 'cel' ? freeLook(canvas, (turn, tilt) => { yaw = turn; pitch = tilt; placeCamera(); loop?.wake(); }) : null;
  function dispose() {
    if (disposed) return; disposed = true; clearTimeout(timeout);
    mixer?.stopAllAction(); if (character) mixer?.uncacheRoot(character);
    waterGeo.dispose(); waterMat.dispose();key.shadow.dispose();environment?.dispose();
    looking?.dispose(); living?.dispose(); made.forEach(each => each.dispose()); ramp?.dispose();
    earnedRequest?.dispose(); request.dispose(); loop?.dispose();
    if (!loop) { renderer.forceContextLoss(); renderer.dispose(); }
    canvas.remove();
  }
  let earnedRequest: ReturnType<typeof requestEarnedCompanion> | undefined;
  request.promise.then(async models => {
    if (disposed) return;
    clearTimeout(timeout);
    const dock = models.dock!.scene; world.add(dock);
    dock.traverse(node=>{if(node instanceof THREE.Mesh)node.receiveShadow=true;});
    const islandName = friend === 'tumtum' ? 'garden' : friend === 'tao' ? 'train' : 'meadow';
    const island = models[islandName]!.scene; island.position.set(-2, -.15, -8.5); island.scale.setScalar(.85); world.add(island);
    boat = new THREE.Group(); boat.position.set(3.7, .05, 1.1); boat.rotation.y = -.4;
    models.boat!.scene.scale.setScalar(.8); boat.add(models.boat!.scene); world.add(boat);
    actor = new THREE.Group(); actor.position.set(-1.2, .27, .9);
    const asset = models[friend]!; character = asset.scene;
      if (earned) {
        earnedRequest = requestEarnedCompanion(renderer, character, friend, true);
        await earnedRequest.promise; if (disposed) return;
      }
    character.traverse(node=>{if(node instanceof THREE.Mesh)node.castShadow=true;});
    fitHeight(character, 2.1); const outlines = earnedRequest ? earnedRequest.withoutAccessory(() => outlineCharacter(character!)) : outlineCharacter(character);
    outlines.forEach(hull=>{hull.castShadow=false;});actor.add(character); world.add(actor);
    const applyTier = (tier: Tier) => {
      const detailed=tier==='high'||tier==='medium';
      outlines.forEach(hull => { hull.visible = detailed; });renderer.shadowMap.enabled=detailed;
    };
    mixer = new THREE.AnimationMixer(character);
    const clip = asset.animations.find(clip => clip.name === 'idle') ?? asset.animations[0];
    if (clip) idle=mixer.clipAction(clip).play();
    const greeting=asset.animations.find(clip=>clip.name==='wave');
    if(greeting){activity=mixer.clipAction(greeting).setLoop(THREE.LoopOnce,1);activity.clampWhenFinished=true;}
    mixer.addEventListener('finished',event=>{if(event.action===activity&&activity){idle?.reset().play().crossFadeFrom(activity,.6,false);working=false;nextActivity=seconds+9;}});
    const resize = (width: number, height: number) => {
      camera.aspect = width / height; camera.updateProjectionMatrix();
      camera.position.set(5.6, 5, camera.aspect < 1.2 ? 17 : 13); camera.lookAt(cameraTarget);
    };
    resize(canvas.clientWidth || 640, canvas.clientHeight || 350);
    loop = createRenderLoop({ canvas, renderer, draw: () => renderer.render(scene, camera), resize, deferProbe: true,
      onReady: ready, onLost: stop, onTier: applyTier });
    applyTier(loop.tier);
    if (ramp) {
      // The dock's own lights and shadow stay; the cel pass restyles its materials and sky, the kit's sea replaces the flat water.
      made.push(...stylizeScene(scene, color => { const toon = celShade(new THREE.MeshToonMaterial({ color, gradientMap: ramp })); made.push(toon); return toon; }, false, false));
      water.visible = false;
      living = livingWorld({ centre: new THREE.Vector3(-1, 0, -3), radius: 9, tier: loop.tier, camera, sea: -.2, seed: 0xd0c, still: matchMedia('(prefers-reduced-motion: reduce)').matches });
      scene.add(living.group);
    }
    loop.idle(paused ? null : drawLife); loop.probe();
  }).catch(() => { if (!disposed) stop(); });
  return { setPaused(value) { paused = value; loop?.idle(value ? null : drawLife); }, point(x, y) { aim.set(x, y); }, dispose };
}
