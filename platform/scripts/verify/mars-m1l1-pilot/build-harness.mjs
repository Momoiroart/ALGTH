// Mars M1L1 pilot harness builder (HEAVY: Vite build; only inside a Lead-granted slot). Builds harness/main.tsx against
// THIS worktree's sources, so the same script gives the "before" build (on 0ded0367) and the "after" build (rev 2 applied).
//   MARS_PILOT_OUT=<evidence dir>/<label> node platform/scripts/verify/mars-m1l1-pilot/build-harness.mjs
// Writes <out>/harness-dist and <out>/harness-dist.sha256 (one line per file, sorted).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const platform = path.resolve(here, '../../..');
const repo = path.resolve(platform, '..');
const out = path.resolve(process.env.MARS_PILOT_OUT ?? path.join(repo, 'evidence/m1l1-pilot/run'));
const dist = path.join(out, 'harness-dist');
const web = path.join(platform, 'apps/web');
const load = file => import(pathToFileURL(file).href);

const { build } = await load(path.join(platform, 'node_modules/vite/dist/node/index.js'));
const react = (await load(path.join(web, 'node_modules/@vitejs/plugin-react/dist/index.js'))).default;
const names = ['react-dom/client', 'react/jsx-runtime', 'react/jsx-dev-runtime', 'react-dom', 'react', '@fontsource/nunito', '@fontsource/sarabun',
  '@algorithmics/course-sdk', '@algorithmics/stage3d', 'lucide-react']; // same list the CP2/CP5 harnesses proved
const posix = value => value.replaceAll('\\', '/');
await build({
  configFile: false, root: path.join(here, 'harness'), base: '/', logLevel: 'warn',
  publicDir: path.join(web, 'public'),
  plugins: [react()],
  resolve: {
    alias: [
      ...names.map(name => ({ find: new RegExp(`^${name.replace('/', '\\/')}(?=$|/)`), replacement: posix(path.join(web, 'node_modules', name)) })),
      { find: /^three\/addons\/(.*)$/, replacement: posix(path.join(web, 'node_modules/three/examples/jsm/$1')) },
      { find: /^three$/, replacement: posix(path.join(web, 'node_modules/three/build/three.module.js')) },
    ],
    dedupe: ['react', 'react-dom'],
  },
  build: { outDir: dist, emptyOutDir: true, assetsInlineLimit: 0, sourcemap: false, target: 'es2022' },
});
const files = [];
const walk = dir => { for (const entry of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, entry.name); if (entry.isDirectory()) walk(p); else files.push(p); } };
walk(dist);
const lines = files.map(f => `${crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')}  ${posix(path.relative(dist, f))}`).sort();
fs.writeFileSync(path.join(out, 'harness-dist.sha256'), lines.join('\n') + '\n');
console.log(`built M1L1 pilot harness -> ${dist} (${files.length} files)`);
