// Isolated original/control/paint comparison; no account APIs or runtime adoption.
import { chromium } from '@playwright/test';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const base = process.env.TRAVELLER_REVIEW_DIR || 'D:/prototype1/review/2026-10-13_traveller-surface-r12';
const out = `${base}/paint-comparison`; mkdirSync(out, { recursive: true });
const files = {
  current: `${base}/approved.glb`,
  control: `${base}/paint-candidate/control.glb`,
  paint: `${base}/paint-candidate/paint.glb`,
  noMip: `${base}/paint-candidate/no-mip.glb`,
};
let selected = 'current';
const browser = await chromium.launch({ channel: 'msedge' });
try {
  const page = await browser.newPage({ viewport: { width: 1000, height: 900 } });
  const forbidden = [];
  await page.route('**/*', route => {
    if (/\/(auth|rest|functions|storage)\/v1\//.test(route.request().url())) { forbidden.push(route.request().url()); return route.abort(); }
    return route.continue();
  });
  await page.route('**/traveller-normal-r12', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><html><body style="margin:0"></body></html>' }));
  await page.route(/traveller\/traveller\.glb/, route => new URL(route.request().url()).search ? route.continue() :
    route.fulfill({ contentType: 'model/gltf-binary', body: readFileSync(files[selected]) }));
  await page.goto(`${process.env.DIAGNOSTIC_URL || 'http://127.0.0.1:5232'}/traveller-normal-r12`);
  await page.evaluate(async () => {
    const THREE = await import('/node_modules/.vite/deps/three.js');
    const { loadModels, outlineCharacter } = await import('/src/features/auth/journey/models.ts');
    const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setSize(1000, 900); renderer.setPixelRatio(1); renderer.setClearColor('#dce7e8');
    document.body.append(renderer.domElement);
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1000 / 900, .1, 100);
    const key = new THREE.DirectionalLight('#fff0d1', 2.4); key.position.set(-8, 20, 12);
    scene.add(key, new THREE.HemisphereLight('#d5e5f3', '#5c6c67', 2.2));
    let request, model, hulls, parts = [], temporary = [];
    window.loadTraveller = async () => {
      if (model) scene.remove(model.scene);
      temporary.forEach(material => material.dispose()); temporary = []; parts = [];
      request?.dispose(); request = loadModels(renderer, ['traveller']); model = (await request.promise).traveller;
      model.scene.traverse(node => { if (node.isMesh) parts.push({ node, painted: node.material }); });
      scene.add(model.scene); hulls = outlineCharacter(model.scene);
      return { clips: model.animations.map(a => a.name) };
    };
    window.renderTraveller = (mode, angle, small = false) => {
      for (const { node, painted } of parts) {
        if (mode === 'paint') node.material = painted;
        else {
          const material = mode === 'clay' ? new THREE.MeshStandardMaterial({ color: '#b8c4c5', roughness: .8, side: painted.side }) :
            new THREE.MeshBasicMaterial({ color: painted.color, map: painted.map, side: painted.side });
          temporary.push(material); node.material = material;
        }
      }
      hulls.forEach(hull => { hull.visible = small && mode === 'paint'; });
      model.scene.rotation.y = angle;
      const box = new THREE.Box3().setFromObject(model.scene), center = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
      camera.position.copy(center).add(new THREE.Vector3(size.y * .1, size.y * .06, size.y * (small ? 4.8 : 1.8))); camera.lookAt(center);
      renderer.render(scene, camera);
      return { triangles: renderer.info.render.triangles, calls: renderer.info.render.calls };
    };
  });
  const records = [];
  for (const name of Object.keys(files)) {
    selected = name; const details = await page.evaluate(() => window.loadTraveller());
    for (const mode of ['paint', 'unlit']) for (const [view, angle, small] of [['front', 0, false], ['quarter', -.7, false], ['back', Math.PI, false], ['ui-scale', -.7, true]]) {
      const data = await page.evaluate(args => window.renderTraveller(...args), [mode, angle, small]);
      const file = `${name}-${mode}-${view}.png`; await page.screenshot({ path: `${out}/${file}` });
      records.push({ name, mode, view, file, ...details, ...data });
    }
  }
  if (forbidden.length) throw new Error('Unexpected account API traffic');
  writeFileSync(`${out}/verification.json`, JSON.stringify({ scope: 'Three-way texture diagnostic: current approved normals, same-codec no-paint control, and native selective paint candidate. No geometry or normal difference. Not shipped-build, role, gameplay or whole-world acceptance.',
    lighting: 'Unchanged key2.4/hemi2.2; same camera/pose; no global normal recompute.',
    assets: Object.fromEntries(Object.entries(files).map(([key, path]) => [key, { path, sha256: createHash('sha256').update(readFileSync(path)).digest('hex'), bytes: readFileSync(path).length }])), records }, null, 2));
} finally { await browser.close(); }
