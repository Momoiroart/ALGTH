import {defineConfig} from 'vitest/config';
import {fileURLToPath} from 'node:url';
export default defineConfig({resolve:{alias:{'@algorithmics/lantern-art/models':fileURLToPath(new URL('../../../packages/lantern-art/src/models.ts',import.meta.url))}},test:{environment:'node',include:['scripts/art/characters-r2/assets.test.mjs','packages/lantern-art/src/tumtum.test.ts'],maxWorkers:2}});
