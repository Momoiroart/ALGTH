import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const deps = process.env.HARBOR_RENDER_DEPENDENCIES || root;
const { build } = await import(pathToFileURL(path.join(deps, 'node_modules/vite/dist/node/index.js')));
await build({
  configFile: false,
  root: path.join(here, 'harness'),
  base: '/',
  publicDir: false,
  logLevel: 'warn',
  resolve: { alias: [
    { find: /^three\/addons\/(.*)$/, replacement: path.join(deps, 'apps/web/node_modules/three/examples/jsm/$1').replaceAll('\\', '/') },
    { find: 'three', replacement: path.join(deps, 'apps/web/node_modules/three/build/three.module.js') },
    { find: '@algorithmics/stage3d', replacement: path.join(root, 'packages/stage3d/src/index.ts') },
    { find: '@algorithmics/lantern-art/models', replacement: path.join(root, 'packages/lantern-art/src/models.ts') },
  ] },
  build: { outDir: path.join(process.env.HARNESS_OUT || path.join(here, '../../../../scratch-builds-quest'), 'module-dist'), emptyOutDir: true, assetsInlineLimit: 0, sourcemap: false, minify: false },
});
console.log('built');




