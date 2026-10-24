// Diagnostic only: actual packed characters, fixed pose/light/camera, outline A/B.
// Run against a local Vite server. No account endpoints are contacted.
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
const out = process.env.ART_REVIEW_DIR || 'D:/prototype1/review/2026-10-12_quality-r11/diagnostic';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
await page.route('**/*', route => /\/(auth|rest|functions|storage)\/v1\//.test(route.request().url()) ? route.abort() : route.continue());
await page.route('**/diagnostic/*-source.glb', route => {
  const name = new URL(route.request().url()).pathname.split('/').pop();
  if (!['tumtum-source.glb', 'tao-source.glb'].includes(name)) return route.abort();
  return route.fulfill({ contentType: 'model/gltf-binary', body: readFileSync('D:/prototype1/review/2026-10-12_character-quality-r2/derived/'+name) });
});
if (process.env.REFINED_MODELS) await page.route(/characters-r2\/(tao|tumtum)\.glb/, route => {
  if (new URL(route.request().url()).search) return route.continue();
  const name = new URL(route.request().url()).pathname.split('/').pop();
  return route.fulfill({ contentType: 'model/gltf-binary', body: readFileSync('D:/prototype1/review/2026-10-12_quality-r11/refined/'+name) });
});
await page.route('**/render-diagnostic', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><html><body></body></html>' }));
await page.goto('http://127.0.0.1:5232/render-diagnostic');
await page.evaluate(async () => {
  const THREE = await import('/node_modules/.vite/deps/three.js');
  const { loadModels, outlineCharacter } = await import('/src/features/auth/journey/models.ts');
  document.body.replaceChildren();
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(1200, 900); renderer.setPixelRatio(1); renderer.setClearColor('#dce7e8');
  document.body.append(renderer.domElement); document.body.style.margin = '0';
  const models = await loadModels(renderer, ['wun', 'tumtum', 'tao', 'mok']).promise;
  const { GLTFLoader } = await import('/node_modules/.vite/deps/three_addons_loaders_GLTFLoader__js.js');
  for (const name of ['tumtum','tao']) models[name+'-source'] = await new GLTFLoader().loadAsync('/diagnostic/'+name+'-source.glb');
  const scene = new THREE.Scene();
  const key = new THREE.DirectionalLight('#fff0d1', 2.4); key.position.set(-8, 20, 12);
  scene.add(key, new THREE.HemisphereLight('#d5e5f3', '#5c6c67', 2.2));
  const camera = new THREE.PerspectiveCamera(38, 4 / 3, .1, 100);
  window.renderCharacter = (name, outlined, smooth = false) => {
    for (const model of Object.values(models)) scene.remove(model.scene);
    const model = models[name]; scene.add(model.scene);
    if (smooth && !model.scene.userData.smoothed) {
      model.scene.traverse(node => { if (node.isMesh) {
        const g = node.geometry, p = g.attributes.position, normals = g.attributes.normal;
        g.computeVertexNormals();
        const sums = new Map();
        const key = i => [p.getX(i),p.getY(i),p.getZ(i)].map(v => v.toFixed(5)).join(',');
        for (let i=0;i<p.count;i++) { const k=key(i), n=sums.get(k)||new THREE.Vector3(); n.add(new THREE.Vector3().fromBufferAttribute(normals,i)); sums.set(k,n); }
        for (let i=0;i<p.count;i++) { const n=sums.get(key(i)).normalize(); normals.setXYZ(i,n.x,n.y,n.z); } normals.needsUpdate=true;
      }});
      model.scene.userData.smoothed = true;
    }
    if (!model.scene.userData.hulls) model.scene.userData.hulls = outlineCharacter(model.scene);
    model.scene.userData.hulls.forEach(hull => { hull.visible = outlined; });
    const box = new THREE.Box3().setFromObject(model.scene), center = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
    camera.position.copy(center).add(new THREE.Vector3(size.y * .25, size.y * .08, size.y * 1.8)); camera.lookAt(center);
    renderer.render(scene, camera);
    return { name, outlined, height: size.y, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
  };
});
const records = [];
for (const name of ['tumtum-source','tao-source']) {
  await page.evaluate(name => window.renderCharacter(name, false), name);
  await page.screenshot({ path: `${out}/${name}.png` });
}
for (const name of ['wun', 'tumtum', 'tao', 'mok']) for (const outlined of [true, false]) {
  records.push(await page.evaluate(([name, outlined]) => window.renderCharacter(name, outlined), [name, outlined]));
  await page.screenshot({ path: `${out}/${name}-${outlined ? 'outline' : 'clean'}.png` });
}
for (const name of process.env.NORMALS_EXPERIMENT ? ['wun','tumtum','tao','mok'] : []) {
  await page.evaluate(name => window.renderCharacter(name, false, true), name);
  await page.screenshot({ path: `${out}/${name}-smooth.png` });
}
writeFileSync(`${out}/verification.json`, JSON.stringify({ scope: 'Actual packed GLBs with fixed lighting/camera; no auth. Diagnostic, not runtime UI gate.', records }, null, 2));
await browser.close();
process.exit(0);
