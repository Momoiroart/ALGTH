import path from 'node:path';
import { fileURLToPath } from 'node:url';
const directory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(directory, '../..');
const deps = process.env.HARBOR_RENDER_DEPENDENCIES || root;
const three = path.join(deps, 'apps/web/node_modules/three').replaceAll('\\', '/');
export default {
  root,
  cacheDir: path.join(directory, 'test-cache'),
  resolve: { alias: [
    { find: /^three\/addons\/(.*)$/, replacement: three + '/examples/jsm/$1' },
    { find: 'three', replacement: three + '/build/three.module.js' },
    { find: '@algorithmics/stage3d', replacement: path.join(root, 'packages/stage3d/src/index.ts') },
    { find: '@algorithmics/lantern-art/models', replacement: path.join(root, 'packages/lantern-art/src/models.ts') },
  ] },
  test: { include: ['apps/web/src/features/student/harbor/bannerScene.test.ts'], maxWorkers: 1 },
};
