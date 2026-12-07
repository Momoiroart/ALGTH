// CP5 verify harness builder (heavy-slot step 1). Builds harness/main.tsx against THIS worktree's sources and public dir,
// so the captured stills/assets are the branch's own. Commands:
//   node platform/scripts/verify/mars-cp5/build-harness.mjs            (default out: <worktree>/evidence/cp5/harness-dist)
//   MARS_CP5_OUT=<dir> node ...build-harness.mjs                       (override)
// Requires the worktree's platform deps (pnpm install --offline) and RAM/CPU gates already checked by the Director.
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const platform = path.resolve(here, '../../..');            // <worktree>/platform
const repo = path.resolve(platform, '..');                  // <worktree>
const harness = path.join(here, 'harness');
const out = path.resolve(process.env.MARS_CP5_OUT ?? path.join(repo, 'evidence/cp5/harness-dist'));
const web = path.join(platform, 'apps/web');
const load = async (file) => import(pathToFileURL(file).href);

const { build } = await load(path.join(platform, 'node_modules/vite/dist/node/index.js'));
const react = (await load(path.join(web, 'node_modules/@vitejs/plugin-react/dist/index.js'))).default;
// Resolve the app's runtime deps from the worktree's own node_modules (same list the CP2 harness proved).
const names = ['react-dom/client', 'react/jsx-runtime', 'react/jsx-dev-runtime', 'react-dom', 'react', '@fontsource/nunito', '@fontsource/sarabun',
  '@algorithmics/course-sdk', '@algorithmics/stage3d', 'lucide-react'];
const posix = value => value.replaceAll('\\', '/');
await build({
  configFile: false, root: harness, base: '/', logLevel: 'warn',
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
  build: { outDir: out, emptyOutDir: true, assetsInlineLimit: 0, sourcemap: false, target: 'es2022' },
});
console.log(`built CP5 harness -> ${out}`);
