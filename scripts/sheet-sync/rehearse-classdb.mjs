// Install the shared guard before loading any fixture or command code.
import { runMain } from '../../platform/scripts/migration/handler.ts';

if (import.meta.main) {
  await runMain(async io => {
    const { rehearseClassDb } = await import('./rehearse-classdb-command.mjs');
    await rehearseClassDb(io, process.argv.slice(2));
  });
}
