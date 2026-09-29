// Migration CLI (MIGRATION_PLAN 7.7): `node scripts/migration/cli.ts project ...`. R8 adds `apply` and `verify`.
// Only the handler is imported statically, so even a failure while loading prints a mapped code (rule 25).
import { runMain } from './handler.ts';

await runMain(async io => {
  const [command, ...args] = process.argv.slice(2);
  const { MigrationError } = await import('./errors.ts');
  if (command !== 'project') throw new MigrationError('usage');
  const { projectCommand } = await import('./commands.ts');
  await projectCommand(io, args);
});
