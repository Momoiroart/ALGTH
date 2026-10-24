// Asset-only handoff viewer. No application/auth/database/lesson imports.
import * as T from '../../../apps/web/node_modules/three/build/three.module.js';
import { GLTFLoader } from '../../../apps/web/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../../../apps/web/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';
const dialog=document.querySelector('dialog'), host=document.querySelector('#stage');
const status=document.querySelector('#status'), select=document.querySelector('#clip');
const play=document.querySelector('#play'), angle=document.querySelector('#angle');
let renderer,scene,camera,mixer,object,frame=0,last=0,active=false,trigger,token=0,center,size;
function disposeModel(model) {
  model.traverse(o=>{o.geometry?.dispose();for(const m of [].concat(o.material||[])){for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose();}});
}
function release() {
  active=false;cancelAnimationFrame(frame);mixer?.stopAllAction();
  if(object)disposeModel(object);
  renderer?.dispose();renderer?.forceContextLoss();host.replaceChildren();renderer=scene=camera=mixer=object=null;
}
function position() {
  if(!camera)return;const views={front:[0,.3,1],side:[1,.3,0],back:[0,.3,-1],top:[0,1,.001],quarter:[.65,.55,1]};
  const direction=new T.Vector3(...views[angle.value]).normalize();camera.position.copy(center).addScaledVector(direction,size*2.25);camera.lookAt(center);
}
function resize() {
  if(!renderer)return;const w=host.clientWidth,h=host.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
}
function draw(now) {
  if(!dialog.open)return;frame=requestAnimationFrame(draw);if(document.hidden||now-last<1000/24)return;
  const dt=Math.min(.1,(now-last)/1000);last=now;if(active)mixer?.update(dt);renderer?.render(scene,camera);
}
function animateClip() {
  mixer.stopAllAction();const clip=object.userData.clips.find(c=>c.name===select.value);
  if(clip)mixer.clipAction(clip).play();mixer.setTime(0);
}
async function open(button) {
  token++;const ticket=token;trigger=button;release();document.querySelector('#title').textContent=button.dataset.name;
  dialog.showModal();status.textContent='Loading model…';select.replaceChildren();play.disabled=true;
  try {
    const dusk=button.dataset.file.startsWith('environment/');
    renderer=new T.WebGLRenderer({alpha:false,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setClearColor(dusk?'#c1d1e0':'#e5f3f1');
    const canvas=renderer.domElement;
    canvas.addEventListener('webglcontextlost',()=>{if(!dialog.open||canvas!==renderer?.domElement)return;active=false;cancelAnimationFrame(frame);play.disabled=true;status.textContent='3D preview stopped. Close and reopen the model to try again; its angle sheet is also available.';});
    host.append(renderer.domElement);renderer.domElement.setAttribute('role','img');renderer.domElement.setAttribute('aria-label',button.dataset.name+' 3D model');
    scene=new T.Scene();camera=new T.PerspectiveCamera(35,1,.01,1000);scene.add(new T.HemisphereLight(dusk?'#aac5ee':'#fff8e7',dusk?'#586980':'#789c93',dusk?2:2.7));
    const sun=new T.DirectionalLight(dusk?'#ffce91':'#fff3db',3);sun.position.set(-3,5,4);scene.add(sun);
    const asset=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(button.dataset.file);
    if(ticket!==token||!dialog.open){disposeModel(asset.scene);return;}
    object=asset.scene;object.userData.clips=asset.animations;scene.add(object);mixer=new T.AnimationMixer(object);
    const box=new T.Box3().setFromObject(object);center=box.getCenter(new T.Vector3());size=Math.max(...box.getSize(new T.Vector3()).toArray());
    for(const clip of asset.animations){const opt=document.createElement('option');opt.textContent=clip.name;opt.value=clip.name;select.append(opt);}
    select.disabled=!asset.animations.length;play.disabled=!asset.animations.length;angle.value='quarter';position();resize();
    active=asset.animations.length>0&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(asset.animations.length)animateClip();play.textContent=active?'Pause animation':'Play animation';
    status.textContent=asset.animations.length?'Choose an angle or animation.':'Static scenery model; choose an angle.';last=performance.now();frame=requestAnimationFrame(draw);
  } catch(error) {status.textContent='3D preview could not load. The angle sheet remains available below.';release();}
}
for(const b of document.querySelectorAll('[data-file]'))b.addEventListener('click',()=>open(b));
document.querySelector('#close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>{token++;release();trigger?.focus();});
select.addEventListener('change',()=>{if(mixer)animateClip();});angle.addEventListener('change',position);
play.addEventListener('click',()=>{active=!active;play.textContent=active?'Pause animation':'Play animation';});
new ResizeObserver(resize).observe(host);
