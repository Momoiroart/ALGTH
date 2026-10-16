// Fixed-camera actual-asset comparison; blank page, no account/API traffic.
import { chromium } from '@playwright/test';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
const base = process.env.TRAVELLER_REVIEW_DIR || 'D:/prototype1/review/2026-10-12_traveller-r12';
const out = `${base}/comparison`; mkdirSync(out, { recursive: true });
const files = {
  baseline: `${base}/baseline/traveller.glb`, source: `${base}/source.glb`,
  'webp-384': `${base}/webp-384.glb`, 'webp-512': `${base}/webp-512.glb`, 'webp-1024': `${base}/webp-1024.glb`,
};
for (const name of (process.env.TRAVELLER_VARIANTS || '').split(',').filter(Boolean)) files[name] = `${base}/${name}.glb`;
let selected = 'baseline';
const browser = await chromium.launch({ channel: 'msedge' });
try {
  const page = await browser.newPage({ viewport: { width: 1000, height: 900 } });
  await page.route('**/*', route => /\/(auth|rest|functions|storage)\/v1\//.test(route.request().url()) ? route.abort() : route.continue());
  await page.route('**/traveller-surface-r12', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><html><body style="margin:0"></body></html>' }));
  await page.route(/traveller\/traveller\.glb/, route => new URL(route.request().url()).search ? route.continue() :
    route.fulfill({ contentType: 'model/gltf-binary', body: readFileSync(files[selected]) }));
  await page.goto('http://127.0.0.1:5232/traveller-surface-r12');
  await page.evaluate(async () => {
    const THREE = await import('/node_modules/.vite/deps/three.js');
    const { loadModels, outlineCharacter } = await import('/src/features/auth/journey/models.ts');
    const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setSize(1000, 900); renderer.setPixelRatio(1); renderer.setClearColor('#dce7e8');
    document.body.append(renderer.domElement);
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1000/900, .1, 100);
    const key = new THREE.DirectionalLight('#fff0d1', 2.4); key.position.set(-8, 20, 12);
    scene.add(key, new THREE.HemisphereLight('#d5e5f3', '#5c6c67', 2.2));
    let request, model, hulls;
    window.loadTraveller = async () => {
      if (model) scene.remove(model.scene); request?.dispose();
      request = loadModels(renderer, ['traveller']); model = (await request.promise).traveller;
      scene.add(model.scene); hulls = outlineCharacter(model.scene);
      return { clips: model.animations.map(a => a.name) };
    };
    window.renderTraveller = (outlined, angle, small = false) => {
      hulls.forEach(hull => { hull.visible = outlined; });
      model.scene.rotation.y = angle;
      const box = new THREE.Box3().setFromObject(model.scene), center = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
      camera.position.copy(center).add(new THREE.Vector3(size.y * .1, size.y * .06, size.y * (small ? 4.8 : 1.8))); camera.lookAt(center);
      renderer.render(scene, camera);
      return { triangles: renderer.info.render.triangles, calls: renderer.info.render.calls };
    };
  });
  const records = [];
  for (const name of Object.keys(files)) {
    selected = name;
    const details = await page.evaluate(() => window.loadTraveller());
    for (const [view, outlined, angle, small] of [['front',false,0,false],['front-outline',true,0,false],['quarter',false,-.7,false],['ui-scale',true,-.7,true]]) {
      const data = await page.evaluate(args => window.renderTraveller(...args), [outlined,angle,small]);
      const file = `${name}-${view}.png`; await page.screenshot({ path: `${out}/${file}` });
      records.push({ name, view, file, ...details, ...data });
    }
  }
  writeFileSync(`${out}/verification.json`, JSON.stringify({ scope:'Blank-page actual GLBs; fixed light/camera. No role/API or runtime scene acceptance.',
    assets:Object.fromEntries(Object.entries(files).map(([key,path])=>[key,{path:resolve(path),sha256:createHash('sha256').update(readFileSync(path)).digest('hex'),bytes:readFileSync(path).length}])),records },null,2));
} finally { await browser.close(); }
