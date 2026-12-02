// Attach after GLTFLoader.loadAsync(url). Bind once per instance, then drive from game state.
const LOOK = {
 idle: [0xbd98d2,0x5f32a3,.22],
 activate: [0xffc17e,0xff8f43,1.05],
 complete: [0xc0f7e0,0x43af83,.68]
};
const SIGNAL = /^(Node_(?:Emitter_Ring|Status_LED_\d+)|Bridge_[AB]_(?:Trace_LED_\d+|Progress_LED_\d+))$/;
const SMOOTH = x => x*x*(3-2*x);
export function bindCircuitState(root) {
 const core = root.getObjectByName('Node_Core_Lift');
 const hinges = ['A','B'].map(side => root.getObjectByName('Bridge_'+side+'_Hinge'));
 if(!core && !hinges.every(Boolean)) throw new Error('Expected an original Circuit Isle prop');
 const height = core?.position.y ?? 0;
 const lights = [];
 root.traverse(o => {
  if(!o.isMesh || !SIGNAL.test(o.name)) return;
  const original = o.material;
  const controlled = original.clone();
  o.material = controlled;
  lights.push({o,original,controlled});
 });
 if(!lights.length) throw new Error('Circuit prop missing controllable signal meshes');
 return {
  set(mode, seconds=0, reducedMotion=false) {
   if(!Object.hasOwn(LOOK,mode)) throw new Error('Unknown circuit state: '+mode);
   const time = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
   const progress = reducedMotion ? 1 : Math.min(1,time/.46);
   const eased = SMOOTH(progress);
   const [color,emissive,strength] = LOOK[mode];
   const pulse = reducedMotion ? 0 : Math.sin(time*2.55);
   const lift = mode==='idle' ? (reducedMotion ? 0 : .011*(pulse+1)) : mode==='activate' ? .17*eased + .048*Math.sin(Math.PI*eased) : .17;
   if(core) core.position.y = height+lift;
   const deckAngle = .145*(mode==='idle' ? 1 : mode==='activate' ? 1-eased : 0);
   if(hinges[0]) hinges[0].rotation.z = deckAngle;
   if(hinges[1]) hinges[1].rotation.z = -deckAngle;
   const visibility = mode==='activate' ? .36+.64*eased : mode==='idle' ? 1+.13*pulse : 1;
   for(const {controlled} of lights) {
    controlled.color.setHex(color);controlled.emissive.setHex(emissive);
    controlled.emissiveIntensity=strength*visibility;
   }
  },
  dispose() {
   for(const {o,original,controlled} of lights) {o.material=original;controlled.dispose();}
  }
 };
}
