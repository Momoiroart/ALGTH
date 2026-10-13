// Actual delivered GLB material differential, no accounts or external services.
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
const out = process.env.ART_REVIEW_DIR || 'D:/prototype1/review/2026-10-12_quality-r11/material-differential';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
await page.route('**/*', route => /\/(auth|rest|functions|storage)\/v1\//.test(route.request().url()) ? route.abort() : route.continue());
const names=(process.env.CHARACTERS || 'tumtum,tao').split(',');
if (process.env.CANDIDATE_MODELS) await page.route(/characters-r2\/(tao|tumtum|mok)\.glb/, route => {
  if (new URL(route.request().url()).search) return route.continue();
  const name = new URL(route.request().url()).pathname.split('/').pop();
  if(!names.includes(name.replace('.glb','')))return route.continue();
  return route.fulfill({ contentType: 'model/gltf-binary', body: readFileSync(`${process.env.CANDIDATE_MODELS}/${name}`) });
});
await page.goto('http://127.0.0.1:5232/login');
await page.evaluate(async names => {
  const THREE = await import('/node_modules/.vite/deps/three.js');
  const { loadModels } = await import('/src/features/auth/journey/models.ts');
  document.body.replaceChildren(); document.body.style.margin = '0';
  const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setSize(1200, 900); renderer.setPixelRatio(1); renderer.setClearColor('#dce7e8');
  document.body.append(renderer.domElement);
  const models = await loadModels(renderer, names).promise;
  const scene = new THREE.Scene();
  const key = new THREE.DirectionalLight('#fff0d1', 2.4); key.position.set(-8, 20, 12);
  scene.add(key, new THREE.HemisphereLight('#d5e5f3', '#5c6c67', 2.2));
  const camera = new THREE.PerspectiveCamera(38, 4 / 3, .1, 100);
  window.renderSurface = (name, doubleSided) => {
    for (const model of Object.values(models)) scene.remove(model.scene);
    const model = models[name]; scene.add(model.scene);
    model.scene.traverse(node => { if (node.isMesh) { node.material.side = doubleSided ? THREE.DoubleSide : THREE.FrontSide; node.material.needsUpdate = true; } });
    const box = new THREE.Box3().setFromObject(model.scene), center = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
    camera.position.copy(center).add(new THREE.Vector3(size.y * .25, size.y * .08, size.y * 1.8)); camera.lookAt(center); renderer.render(scene, camera);
    return { name, doubleSided, triangles: renderer.info.render.triangles, calls: renderer.info.render.calls };
  };
},names);
const records=[];
for (const name of names) for (const doubleSided of [false, true]) {
  records.push(await page.evaluate(([name, side]) => window.renderSurface(name, side), [name, doubleSided]));
  await page.screenshot({ path: `${out}/${name}-${doubleSided ? 'double' : 'front'}.png` });
}
writeFileSync(`${out}/verification.json`, JSON.stringify(records, null, 2));
await browser.close();
