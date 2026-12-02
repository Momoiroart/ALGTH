import * as T from 'three';

/**
 * Compose the original Circuit Isle terrain around the two loaded props.
 * Each prop is cloned from the caller's loaded scene. Drive it using the
 * existing state binding after creating the island.
 */
export function createCircuitIsland(powerTemplate,bridgeTemplate) {
 const subject = new T.Group();
 subject.name = 'Circuit Isle';
 const makeMaterial = (color, settings = {}) => new T.MeshStandardMaterial({color,roughness:.76,...settings});
 const material = {
  violet: makeMaterial(0x483b70), edge: makeMaterial(0xa99bc6), deep: makeMaterial(0x302640),
  stripe: makeMaterial(0x896c95), lilac: makeMaterial(0x70689a), copper: makeMaterial(0xbd8557,{metalness:.33}),
  mint: makeMaterial(0x8fe2c5,{emissive:0x398773,emissiveIntensity:.44}), quartz: makeMaterial(0xb799e5),
 };
 const box = new T.BoxGeometry();
 function put(parent,name,geometry,finish,x,y,z) {
  const item = new T.Mesh(geometry,finish);
  item.name = name;
  item.position.set(x,y,z);
  item.castShadow = true;
  item.receiveShadow = true;
  parent.add(item);
  return item;
 }
 function block(parent,name,finish,x,y,z,sx,sy,sz) {
  const item = put(parent,name,box,finish,x,y,z);
  item.scale.set(sx,sy,sz);
  return item;
 }
 function polygon(parent,name,finish,outline,scaleX,scaleZ,top,depth) {
  const face = new T.Shape();
  outline.forEach(([x,z],i)=>face[i===0?'moveTo':'lineTo'](x*scaleX,-z*scaleZ));
  face.closePath();
  const geom = new T.ExtrudeGeometry(face,{depth,bevelEnabled:true,bevelThickness:.055,bevelSize:.055,bevelSegments:2,steps:1});
  geom.rotateX(-Math.PI/2);
  return put(parent,name,geom,finish,0,top-depth,0);
 }
 function base(name, outline, x, z, sx, sz, yaw) {
  const root = new T.Group();
  root.name = name;
  root.position.set(x,0,z);
  root.rotation.y = yaw;
  subject.add(root);
  polygon(root,'Etched violet platform',material.violet,outline,sx,sz,0,.17);
  polygon(root,'Porcelain rim',material.edge,outline,sx*.98,sz*.98,-.16,.085);
  polygon(root,'Outer rock layer',material.deep,outline,sx*.946,sz*.946,-.245,.29);
  polygon(root,'Amethyst strata',material.stripe,outline,sx*.87,sz*.89,-.535,.1);
  polygon(root,'Larger floating rock base',material.deep,outline,sx*.78,sz*.78,-.625,.40);
  polygon(root,'Floating rock keel',material.lilac,outline,sx*.53,sz*.56,-1.02,.28);
  return root;
 }
 function circuit(parent, label, way, finish, thickness=.036) {
  for(let i=1;i<way.length;i++) {
   const [ax,az]=way[i-1]; const [bx,bz]=way[i];
   const line=block(parent,label+' '+i,finish,(ax+bx)/2,.062,(az+bz)/2,Math.hypot(bx-ax,bz-az)+thickness,.02,thickness);
   line.rotation.y=-Math.atan2(bz-az,bx-ax);
  }
 }
 const shape = [[-1.52,-1.24],[-.56,-1.62],[.93,-1.59],[1.53,-1.03],[1.64,.41],[1.06,1.32],[-.49,1.43],[-1.58,.83]];
 const front = base('Power terminal island',shape,.49,1.66,1.05,1.03,-.09);
 const back = base('Relay terminal island',shape,-.08,-1.69,.79,.78,.16);
 circuit(front,'Copper feed A',[[-1.0,-.6],[-1,.47],[-.7,.79],[-.25,.79],[.18,1.03],[.76,1.03]],material.copper);
 circuit(front,'Copper feed B',[[1.03,-.46],[1.1,.24],[.89,.48],[.58,.48]],material.copper);
 circuit(front,'Live route',[[-.87,-.56],[-.87,.35],[-.56,.67],[-.14,.67]],material.mint,.026);
 circuit(back,'Relay branch',[[.85,.28],[.65,.52],[.35,.52],[-.02,.89],[-.52,.89]],material.copper);
 circuit(back,'Active runway',[[-.61,.74],[-.25,.74],[.05,.44],[.26,.44]],material.mint,.027);
 for (const [i,x] of [-.78,-.60,-.42].entries()) {
  block(front,'Copper pin '+i,material.copper,x,.078,-1.08,.08,.05,.18);
 }
 for(const [parent,x,z,scale] of [[front,1.12,.65,.19],[front,-.98,.84,.14],[back,-.71,-.56,.16],[back,.66,-.61,.20]]) {
  const crystal=put(parent,'Amethyst outcrop',new T.OctahedronGeometry(scale),material.quartz,x,.24,z);
  crystal.scale.y=1.65;
  crystal.rotation.z=.15;
 }

 const main=powerTemplate.clone(true);
 main.position.set(.24,.069,.29);
 main.rotation.y=-.09;
 main.scale.setScalar(1.04);
 front.add(main);
 const relay=main.clone(true);
 relay.position.set(.03,.072,-.19);
 relay.rotation.y=.38;
 relay.scale.setScalar(.69);
 back.add(relay);
 const link=bridgeTemplate.clone(true);
 link.position.set(.20,.05,-.18);
 link.rotation.y=.11;
 link.scale.setScalar(1.08);
 subject.add(link);
 return {root:subject,powerNode:main,relayNode:relay,bridge:link};
}
