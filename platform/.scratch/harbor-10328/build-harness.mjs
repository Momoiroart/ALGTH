// Builds the scratch harness into .scratch/harbor-10328/harness-dist (a static build, no server).
import { build } from 'vite';
import { fileURLToPath } from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url));
await build({ configFile: false, root: `${here}harness`, base: '/', publicDir: false, logLevel: 'warn',
  build: { outDir: `${here}harness-dist`, emptyOutDir: true, assetsInlineLimit: 0, sourcemap: false, minify: false } });
console.log('built');
